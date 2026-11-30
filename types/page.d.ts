// What the page gets from outside its own modules: the version Vite writes in, and the desktop bridge
// (desktop/preload.cts).
declare const __FRAME_VERSION__: string;

/** A reply from the desktop shell: the value, or why it failed. */
interface DesktopReply<T = unknown> {
  value?: T;
  ok?: boolean;
  error?: string;
}

interface SlotforgeDesktop {
  desktop: true;
  platform: string;
  library(action: string, payload?: unknown): Promise<DesktopReply<any>>;
  updateCheck(action: string, payload?: unknown): Promise<DesktopReply<any>>;
  onUpdateChange(callback: () => void): void;
}

interface Window {
  slotforgeDesktop?: SlotforgeDesktop;
  slotforgeFrame?: any;
}
