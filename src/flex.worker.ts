import { flexTest, type FlexAsk } from './flex.ts';

// The flex test in a thread of its own, so it never holds up the building of the chassis.
onmessage = ({ data }: MessageEvent<{ id: number; ask: FlexAsk }>) => {
  try { postMessage({ id: data.id, value: flexTest(data.ask) }); } catch (e) { postMessage({ id: data.id, error: (e as Error)?.message ?? String(e) }); }
};
