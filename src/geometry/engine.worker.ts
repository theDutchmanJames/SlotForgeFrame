import Module from 'manifold-3d';
import wasmURL from 'manifold-3d/manifold.wasm?url&inline';
import { createEngine } from './engine.ts';
import type { TriMesh } from './stl-read.ts';

// The geometry engine in its own thread, so the window stays responsive.
const ready = (async () => {
  const wasmBinary = await (await fetch(wasmURL)).arrayBuffer();
  // (manifold-3d's types leave out the Emscripten options, such as wasmBinary.)
  const wasm = await Module({ wasmBinary, locateFile: () => wasmURL } as Parameters<typeof Module>[0]);
  wasm.setup();
  postMessage({ ready: true });
  return createEngine(wasm);
})();
ready.catch((e: unknown) => postMessage({ failed: (e as Error)?.message ?? String(e) }));

// A message from the page: { id, method, args }.
onmessage = async ({ data }: MessageEvent) => {
  const { id, method, args } = data;
  try {
    const engine = await ready;
    // args are whatever the page sent.
    const value = (engine[method as keyof typeof engine] as (args: any) => unknown)(args) as { chassis?: TriMesh; pod?: TriMesh } | null | undefined;
    const transfers: Transferable[] = [];
    for (const part of [value?.chassis, value?.pod]) if (part) transfers.push(part.positions.buffer, part.indices.buffer);
    // The worker's postMessage (the dom library only knows the window's).
    (postMessage as (message: unknown, transfer: Transferable[]) => void)({ id, value }, transfers);
  } catch (e) {
    postMessage({ id, error: (e as Error)?.message ?? String(e) });
  }
};
