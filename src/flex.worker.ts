import { flexTest, lighten, type FlexAsk, type LightAsk } from './flex.ts';

// The flex test, and lightening a plate, in a thread of their own, so they never hold up the building of the chassis.
onmessage = ({ data }: MessageEvent<{ id: number; ask?: FlexAsk; light?: LightAsk }>) => {
  try { postMessage({ id: data.id, value: data.light ? lighten(data.light, (done, of) => postMessage({ id: data.id, done, of })) : flexTest(data.ask!) }); } catch (e) { postMessage({ id: data.id, error: (e as Error)?.message ?? String(e) }); }
};
