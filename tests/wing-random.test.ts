// Rear wings with settings nobody would think of: each builds cleanly, or says why not.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import * as W from '../src/wings.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);

test('wings with any settings build cleanly, or say why not', () => {
  // The same "random" wings every time.
  let seed = 7;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), between = (a: number, b: number) => Math.round((a + (b - a) * r()) * 100) / 100, pick = <T>(l: T[]) => l[Math.floor(r() * l.length)], yes = () => r() < 0.4;
  for (let i = 0; i < 40; i++) {
    const w = W.cleanWing({
      ...W.wingPreset(pick(Object.keys(W.WING_PRESETS))), taper: between(40, 150), sweep: between(-5, 6), sweepCurve: yes(), arch: between(-4, 5), twist: between(-10, 10), dip: yes() ? between(-3, 3) : 0, tipR: yes() ? between(0, 6) : 0,
      profile: pick(['race', 'flat']), element2: yes(), element3: yes(), flapW: pick([100, 60]), ribs: pick([0, 2, 3]), gurneyW: pick([100, 50]), plate: pick(['gt3', 'corners', 'round', 'none']), plateEdge: between(0, 0.5), plateLean: pick([0, 12, -8]), plateToe: pick([0, 4]),
      slotN: pick([0, 3]), notchL: pick([0, 2]), notchH: 2, plateFootW: pick([0, 1.5, -1.5]), legs: pick(Object.keys(W.LEG_KINDS)), count: pick([1, 2, 3, 4]), legEdge: between(0, 0.5), splay: between(-15, 15), toe: between(-10, 10), legTop: between(50, 130), crown: between(-2, 6), deck: between(-5, 20),
      fix: pick(Object.keys(W.FIXINGS)), pins: pick([0, 1, 2]), inner: yes(), padL: pick([0, 4]), printAs: pick(Object.keys(W.PRINT_WAYS)), copies: pick([1, 2]),
    });
    const text = `wing ${i}: ${JSON.stringify(w)}`, out = engine.wing({ wing: w, nozzle: 0.4, maxWidth: 200 });
    assert.ok(out.volume > 20, text);
    if (out.pieces !== 1) assert.ok(out.notes.some((c) => !c.ok && !c.soft), text);
    const p = engine.wingPrint({ wing: w });
    assert.ok(p.pieces >= 1 && p.mesh.volume > 20, text);
    assert.ok(engine.wingTemplate({ wing: { ...w, templateShaped: yes() } }).mesh.volume > 1, text);
  }
});
