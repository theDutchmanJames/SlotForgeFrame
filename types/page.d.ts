// What the page gets from outside its own modules: the version Vite writes in, and the desktop bridge
// (desktop/preload.cts).
declare const __FRAME_VERSION__: string;

/** A reply from the desktop shell: the value, or why it failed. */
interface DesktopReply<T = unknown> {
  value?: T;
  ok?: boolean;
  error?: string;
}

// The replies are any: what comes back over IPC is checked by the page where it is used.
interface SlotforgeDesktop {
  desktop: true;
  platform: string;
  library(action: string, payload?: unknown): Promise<DesktopReply<any>>;
  updateCheck(action: string, payload?: unknown): Promise<DesktopReply<any>>;
  onUpdateChange(callback: () => void): void;
}

interface Window {
  slotforgeDesktop?: SlotforgeDesktop;
  // The app's live state, for the tests (set at the end of src/main.ts); any on purpose.
  slotforgeFrame?: any;
}
