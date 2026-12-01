// What the page's script files share on the window: the update card and window (src/update-ui.ts).

/** What the desktop side reports about updates (status() in desktop/update-check.cts). */
interface UpdateUIStatus {
  enabled: boolean;
  automatic: boolean;
  current: string;
  kind: 'setup' | 'portable' | 'mac' | 'appimage' | 'deb' | null;
  kindLabel: string | null;
  latest: {
    version: string;
    publishedAt: number | null;
    notes: { title?: string; text: string }[];
    file: { name: string; size: number } | null;
  } | null;
  upToDate: boolean;
  notify: boolean;
  lastCheck: number | null;
  lastError: string | null;
  checking: boolean;
  download: {
    state: 'idle' | 'downloading' | 'done' | 'failed';
    name?: string;
    received?: number;
    total?: number;
    error?: string | null;
  };
}

/** UpdateUI.start: where the Updates card goes, how to tell the user, and the words it uses. */
interface UpdateUIStartOptions {
  settings?: HTMLElement;
  before?: Node | null;
  say?: (message: string, error?: boolean) => void;
  appName?: string; // the app's name in the window ("Circuit")
  keeps?: string; // what an update leaves alone
}

/** window.UpdateUI, set by src/update-ui.ts. */
declare var UpdateUI: { start(options?: UpdateUIStartOptions): void } | undefined;
