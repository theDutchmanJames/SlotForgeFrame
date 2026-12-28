'use strict';
// Saving what the page exports. The page offers a file the browser's way (a download); this asks where it
// goes, starting in the folder that was used last, also after a restart. The page never learns the folder.
import type { SaveDialogOptions, SaveDialogReturnValue } from 'electron';
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');

const KINDS: Record<string, string> = {
  '.stl': 'STL model', '.frame': 'SlotForge Frame design', '.framelib': 'SlotForge Frame parts', '.anvilchassis': 'Chassis for SlotForge Anvil',
};
const isFolder = (dir: unknown): dir is string => {
  try { return typeof dir === 'string' && path.isAbsolute(dir) && fs.statSync(dir).isDirectory(); } catch { return false; }
};

interface SaveOptions {
  /** The app's data folder, where the last folder is kept. */
  profile: string;
  /** Where to start when there is no last folder, or it is gone. */
  downloads: string;
  ask(options: SaveDialogOptions): Promise<SaveDialogReturnValue>;
  failed(name: string, message: string): void;
}

class SaveFiles {
  declare file: string;
  declare options: SaveOptions;
  declare last: unknown;
  /** One window at a time: an export of several files asks for each in turn. */
  declare queue: Promise<void>;

  constructor(options: SaveOptions) {
    this.options = options;
    this.file = path.join(options.profile, 'save-folder.json');
    this.queue = Promise.resolve();
    try { this.last = JSON.parse(fs.readFileSync(this.file, 'utf8'))?.folder; } catch {}
  }

  folder() {
    return isFolder(this.last) ? this.last : this.options.downloads;
  }

  remember(folder: string) {
    if (folder === this.last) return;
    this.last = folder;
    // Not being able to keep it only means that the next start begins in Downloads.
    try { fs.writeFileSync(this.file, JSON.stringify({ folder })); } catch {}
  }

  /** Asks where `temp` goes and puts it there. `temp` is always removed. */
  save(temp: string, name: string) {
    this.queue = this.queue.then(async () => {
      try {
        const ext = path.extname(name).toLowerCase(), all = { name: 'All files', extensions: ['*'] };
        const { canceled, filePath } = await this.options.ask({
          defaultPath: path.join(this.folder(), name),
          filters: KINDS[ext] ? [{ name: KINDS[ext], extensions: [ext.slice(1)] }, all] : [all],
          properties: ['showOverwriteConfirmation'],
        });
        if (canceled || !filePath) return;
        fs.copyFileSync(temp, filePath);
        this.remember(path.dirname(filePath));
      } catch (e) {
        this.options.failed(name, (e as Error).message);
      } finally {
        fs.rmSync(temp, { force: true });
      }
    });
    return this.queue;
  }
}

/** What `require('./save-files.cts')` returns. */
export type SaveFilesModule = { SaveFiles: typeof SaveFiles };
module.exports = { SaveFiles };
