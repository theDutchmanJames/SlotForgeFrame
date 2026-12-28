'use strict';
// SlotForge Frame desktop shell. Frame is a single offline page
// (dist/index.html, built by Vite); this shows it in its own window.
// Based on SlotForge Anvil's shell, with the SlotForge update check
// (desktop/update-check.cts).
import type { BrowserWindow as Window, IpcMainInvokeEvent, MenuItemConstructorOptions } from 'electron';
import type { LibraryModule } from './library.cts';
import type { SaveFilesModule } from './save-files.cts';
import type { UpdateCheckModule } from './update-check.cts';
const { app, BrowserWindow, Menu, dialog, shell, session, ipcMain, net }: typeof import('electron') = require('electron');
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const { randomUUID }: typeof import('node:crypto') = require('node:crypto');

const { Library }: LibraryModule = require('./library.cts');
const { SaveFiles }: SaveFilesModule = require('./save-files.cts');
const { UpdateCheck }: UpdateCheckModule = require('./update-check.cts');

const ROOT = path.resolve(__dirname, '..');
const HOMEPAGE: string = require('../package.json').homepage;
const PAGE = path.join(ROOT, 'dist', 'index.html');

app.setAppUserModelId('nl.slotforge.frame');

// Start-up test (desktop/smoke.cts): SLOTFORGE_DESKTOP_SMOKE names a file to
// write what the page showed to, then the app quits. --portable-data-dir keeps
// the test's data in a throwaway folder.
const SMOKE = process.env.SLOTFORGE_DESKTOP_SMOKE || '';
const dataDir = process.argv.find((a) => a.startsWith('--portable-data-dir='))?.slice(20);
if (dataDir) app.setPath('userData', path.resolve(dataDir, 'app-profile'));
// The start-up test never reaches the user's own things: no browser, folder or file windows, and no
// message boxes that would wait for a click. What was asked for goes into the report instead.
const asked: string[] = [];
if (SMOKE) {
  const note = (what: string) => (...args: unknown[]) => {
    asked.push(`${what}(${args.filter((a) => typeof a === 'string').join(', ')})`);
  };
  Object.assign(shell, { openExternal: async (...a: unknown[]) => note('openExternal')(...a), openPath: async (...a: unknown[]) => (note('openPath')(...a), ''), showItemInFolder: note('showItemInFolder') });
  Object.assign(dialog, {
    showErrorBox: note('showErrorBox'),
    showMessageBox: async (...a: unknown[]) => (note('showMessageBox')(...a), { response: 0, checkboxChecked: false }),
    showMessageBoxSync: (...a: unknown[]) => (note('showMessageBoxSync')(...a), 0),
    showOpenDialog: async (...a: unknown[]) => (note('showOpenDialog')(...a), { canceled: true, filePaths: [] }),
    showOpenDialogSync: (...a: unknown[]) => (note('showOpenDialogSync')(...a), undefined),
    showSaveDialog: async (...a: unknown[]) => (note('showSaveDialog')(...a), { canceled: true, filePath: '' }),
    showSaveDialogSync: (...a: unknown[]) => (note('showSaveDialogSync')(...a), ''),
  });
}

function smokeTest(win: Window) {
  const errors: string[] = [];
  win.webContents.on('console-message', (e) => {
    if (e.level === 'error') errors.push(e.message);
  });
  const write = (data: object) => {
    fs.writeFileSync(SMOKE, JSON.stringify({ version: app.getVersion(), profile: app.getPath('userData'), packaged: app.isPackaged, errors, asked, ...data }));
    app.exit(0);
  };
  const fail = (e: unknown) => write({ failed: true, message: String((e as Error)?.stack || e) });
  setTimeout(() => fail('The page did not finish loading within 60 s.'), 60_000);
  win.webContents.once('did-finish-load', () =>
    setTimeout(
      () =>
        win.webContents
          .executeJavaScript(
            `(async () => ({ href: location.href, brand: document.querySelector('.brand')?.getAttribute('aria-label'),
                menus: document.querySelectorAll('#menus [data-act=menu]').length,
                pictures: [...document.querySelectorAll('img')].map((i) => i.complete && i.naturalWidth > 0),
                engine: window.slotforgeFrame?.ready() === true,
                built: !!window.slotforgeFrame?.state.built, error: window.slotforgeFrame?.state.error,
                triangles: (window.slotforgeFrame?.state.built?.chassis.indices.length ?? 0) / 3,
                plate: document.querySelectorAll('#topview path.plate').length,
                desktop: window.slotforgeDesktop?.desktop === true,
                updates: !!window.UpdateUI && typeof window.slotforgeDesktop?.updateCheck === 'function',
                settings: !!document.querySelector('#top [data-act=settings]:not([hidden])'),
                library: await window.slotforgeDesktop.library('list').then((r) => Array.isArray(r.value)),
                home: !!document.querySelector('#home'),
                designs: await window.slotforgeDesktop.library('designs').then((r) => Array.isArray(r.value)) }))()`,
          )
          .then((page: unknown) => write({ page }), fail),
      4000,
    ),
  );
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  let win: Window | null = null;
  const pageUrl = new URL('file:' + (process.platform === 'win32' ? '///' : '//') + PAGE.replaceAll('\\', '/'));
  const sameFile = (url: string) => {
    try {
      const u = new URL(url);
      return u.protocol === 'file:' && decodeURIComponent(u.pathname) === decodeURIComponent(pageUrl.pathname);
    } catch {
      return false;
    }
  };
  const external = (url: string) => {
    try {
      if (['https:', 'http:', 'mailto:'].includes(new URL(url).protocol)) shell.openExternal(url);
    } catch {}
  };

  // The parts library: one SQLite file in the data folder, opened when first asked for.
  // Only Frame's own page may ask: the sender must be the main frame of the window showing that file.
  let lib: InstanceType<LibraryModule['Library']> | null = null;
  const ownPage = (event: IpcMainInvokeEvent) => !!win && event.sender === win.webContents && event.senderFrame === win.webContents.mainFrame && sameFile(event.senderFrame.url);
  // action and payload come from the page: untrusted input, checked here and in library.cts.
  ipcMain.handle('library:action', (event, action: unknown, payload: any) => {
    if (!ownPage(event)) return { error: 'Unknown page.' };
    try {
      lib ??= new Library(app.getPath('userData'));
      if (action === 'list') return { value: lib.list() };
      if (action === 'all') return { value: lib.all() };
      if (action === 'get') return { value: lib.get(payload?.id) };
      if (action === 'put') return { value: lib.put(payload?.item) };
      if (action === 'remove') return { value: lib.remove(payload?.id) };
      if (action === 'designs') return { value: lib.listDesigns() };
      if (action === 'design') return { value: lib.getDesign(payload?.id) };
      if (action === 'putdesign') return { value: lib.putDesign(payload?.design) };
      if (action === 'removedesign') return { value: lib.removeDesign(payload?.id) };
      throw Error('Unknown library action.');
    } catch (e) {
      return { error: (e as Error).message };
    }
  });
  app.on('before-quit', () => {
    try { lib?.close(); } catch {}
  });

  // What the page exports goes to a temporary file first; then a save window asks where to put it,
  // starting in the folder used last (desktop/save-files.cts).
  const saver = new SaveFiles({
    profile: app.getPath('userData'),
    downloads: app.getPath('downloads'),
    ask: (options) => (win ? dialog.showSaveDialog(win, options) : dialog.showSaveDialog(options)),
    failed: (name, message) => dialog.showErrorBox('The file could not be saved', name + '\n\n' + message),
  });
  const saveDownloads = () =>
    session.defaultSession.on('will-download', (_event, item) => {
      const name = item.getFilename(), temp = path.join(app.getPath('temp'), `slotforge-frame-${randomUUID()}.tmp`);
      item.setSavePath(temp);
      item.once('done', (_e, state) => {
        if (state === 'completed') return void saver.save(temp, name);
        fs.rmSync(temp, { force: true });
        if (state === 'interrupted') dialog.showErrorBox('The file could not be saved', name);
      });
    });

  // "A new version is available": installed and portable apps ask GitHub once,
  // a few seconds after start; a newer version opens a window with What's new,
  // Skip and Download. Development copies, automated runs and
  // SLOTFORGE_NO_UPDATE_CHECK only check when asked in Settings.
  const updateCheck = new UpdateCheck({
    profile: app.getPath('userData'),
    current: app.getVersion(),
    homepage: HOMEPAGE,
    appName: 'Frame',
    artifactPrefix: 'SlotForgeFrame',
    userAgent: 'SlotForge-Frame',
    fetch: (url: string, init: RequestInit) => net.fetch(url, init),
    automatic: app.isPackaged && !SMOKE && !process.env.SLOTFORGE_NO_UPDATE_CHECK,
    // Which file replaces this copy: the portable app and an AppImage say so through these.
    edition: {
      platform: process.platform,
      arch: process.arch,
      portable: !!process.env.PORTABLE_EXECUTABLE_FILE,
      appImage: !!process.env.APPIMAGE,
    },
    downloads: app.getPath('downloads'),
    onChange: () => {
      if (win && !win.isDestroyed()) win.webContents.send('update:changed');
    },
  });
  const updateTimer = setTimeout(() => void updateCheck.startupCheck(), 5 * 1000);
  updateTimer.unref();
  // Untrusted input from the page, as for the library.
  ipcMain.handle('update:action', async (event, action: unknown, payload: any) => {
    if (!ownPage(event)) return { error: 'Unknown page.' };
    try {
      if (action === 'status') return { ok: true, value: updateCheck.status() };
      if (action === 'check') return { ok: true, value: await updateCheck.check() };
      if (action === 'enable') return { ok: true, value: updateCheck.setEnabled(payload?.enabled) };
      if (action === 'skip') return { ok: true, value: updateCheck.skip(payload?.version) };
      if (action === 'download') {
        // Not awaited: progress and the result reach the window through update:changed.
        updateCheck.startDownload().catch(() => {});
        return { ok: true, value: updateCheck.status() };
      }
      if (action === 'cancel') return { ok: true, value: updateCheck.cancelDownload() };
      if (action === 'show') {
        shell.showItemInFolder(updateCheck.downloadedFile());
        return { ok: true, value: { shown: true } };
      }
      if (action === 'open') {
        await shell.openExternal(updateCheck.releaseUrl());
        return { ok: true, value: { opened: true } };
      }
      throw Error('Unknown update action.');
    } catch (e) {
      return { error: (e as Error).message, code: (e as Error & { code?: string }).code };
    }
  });
  app.on('before-quit', () => {
    clearTimeout(updateTimer);
    updateCheck.stop(); // abandons a check or download in progress
  });

  app.on('second-instance', () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  app.on('window-all-closed', () => app.quit());

  function openWindow() {
    session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) =>
      callback(permission === 'clipboard-sanitized-write'),
    );
    win = new BrowserWindow({
      width: 1500,
      height: 920,
      minWidth: 1100,
      minHeight: 680,
      show: false,
      title: 'SlotForge Frame',
      backgroundColor: '#171b21',
      icon: path.join(ROOT, 'desktop', 'build', process.platform === 'win32' ? 'icon.ico' : 'icon.png'),
      autoHideMenuBar: true,
      webPreferences: {
        preload: path.join(__dirname, 'preload.cjs'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        spellcheck: false,
      },
    });
    win.webContents.setWindowOpenHandler(({ url }) => {
      external(url);
      return { action: 'deny' };
    });
    win.webContents.on('will-navigate', (event, url) => {
      if (!sameFile(url)) {
        event.preventDefault();
        external(url);
      }
    });
    if (SMOKE) smokeTest(win);
    win.once('ready-to-show', () => win!.show());
    win.on('closed', () => {
      win = null;
    });
    win.loadFile(PAGE);
  }

  function menu() {
    const mac = process.platform === 'darwin';
    const template: MenuItemConstructorOptions[] = [
        ...((mac ? [{ role: 'appMenu' }] : [{ label: 'File', submenu: [{ role: 'quit' }] }]) as MenuItemConstructorOptions[]),
        { role: 'editMenu' },
        {
          label: 'View',
          submenu: [
            { role: 'reload' },
            { type: 'separator' },
            { role: 'resetZoom' },
            { role: 'zoomIn' },
            { role: 'zoomOut' },
            { type: 'separator' },
            { role: 'togglefullscreen' },
            { role: 'toggleDevTools' },
          ],
        },
        { role: 'windowMenu' },
        {
          label: 'Help',
          submenu: [
            { label: 'SlotForge Frame on GitHub', click: () => shell.openExternal(HOMEPAGE) },
            { label: 'Report a problem', click: () => shell.openExternal(HOMEPAGE + '/issues') },
            { type: 'separator' },
            { label: 'Show data folder', click: () => shell.openPath(app.getPath('userData')) },
          ],
        },
    ];
    Menu.setApplicationMenu(Menu.buildFromTemplate(template));
  }

  app
    .whenReady()
    .then(() => {
      if (!fs.existsSync(PAGE)) {
        dialog.showErrorBox('SlotForge Frame is incomplete', 'The app page is missing:\n' + PAGE + '\n\nRun npm run build first.');
        return app.exit(1);
      }
      menu();
      saveDownloads();
      openWindow();
    })
    .catch((e: Error) => {
      dialog.showErrorBox('SlotForge Frame could not start', e.stack || e.message);
      app.exit(1);
    });
}
