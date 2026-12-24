// Rear wings: what a review of 0.21 found, so that it stays put right.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import type { Check } from '../src/model.ts';
import * as W from '../src/wings.ts';
import type { Ground, Wing } from '../src/wings.ts';
import { dragWing } from '../src/wing-ui.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
type Mesh = { positions: ArrayLike<number>; indices: ArrayLike<number> };
const build = (wing: Wing, ground: Ground | null = null) => engine.wing({ wing, nozzle: 0.4, maxWidth: 200, ground });
const part = (wing: Wing, name: string) => engine.wingPrint({ wing }).files!.find((f) => f.name.startsWith(name))!.mesh as Mesh;
const reach = (m: Mesh, axis: number, side: 1 | -1) => { let v = -side * 1e9; for (let i = axis; i < m.positions.length; i += 3) v = side > 0 ? Math.max(v, m.positions[i]) : Math.min(v, m.positions[i]); return v; };
// How much of a part lies on the bed, in mm².
function onBed(m: Mesh) {
  let sum = 0; const p = m.positions, t = m.indices, low = reach(m, 2, -1);
  for (let i = 0; i < t.length; i += 3) {
    const [a, b, c] = [t[i] * 3, t[i + 1] * 3, t[i + 2] * 3];
    if ([a, b, c].every((k) => p[k + 2] < low + 0.02)) sum += Math.abs((p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[c] - p[a]) * (p[b + 1] - p[a + 1])) / 2;
  }
  return sum;
}
const titles = (n: Check[]) => n.filter((c) => !c.ok).map((c) => c.title);
const flatBody = (z: (x: number, y: number) => number): Ground => { const nx = 161, ny = 201, out: number[] = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) out.push(z(-30 + i * 0.5, -50 + j * 0.5)); return { x0: -30, y0: -50, step: 0.5, nx, ny, z: out }; };

test('an older wing keeps its typed slope and wall; the first new wing stands on the body', () => {
  const old: Record<string, unknown> = { ...W.wingPreset('LMP'), deck: 3 };
  for (const k of Object.keys(W.MORE)) delete old[k];
  const w = W.cleanWing(old);
  assert.equal(w.seat, false);
  assert.equal(W.swapWing({ ...w, on: false }, W.wingPreset('LMP')).seat, true);
  assert.equal(W.swapWing({ ...w, on: true }, W.wingPreset('GT4')).seat, false);
});

test('splayed legs leave nothing under the body', () => {
  for (const splay of [-30, -25, 25, 30]) for (const crown of [0, 15]) {
    const w = { ...W.wingPreset('GT3 on posts'), splay, crown, pins: 0, fix: 'glue', spacing: 20 }, out = build(w);
    assert.equal(out.pieces, 1, `${splay}° ${crown}`);
    assert.ok(reach(out.mesh, 2, -1) > -crown - 3, `${splay}° ${crown}: ${reach(out.mesh, 2, -1)}`);
  }
});

test('printed all apart, every part with a flat side lies on it', () => {
  const area = (w: Wing) => w.span * w.chord;
  for (const [name, flat] of [['GT3 on posts', 'under'], ['GT3 swan neck', 'top']]) {
    const w = { ...W.wingPreset(name), flat, gurney: 0, printAs: 'parts' };
    assert.ok(onBed(part(w, 'blade')) > area(w) * 0.8, `${name}: ${onBed(part(w, 'blade'))}`);
  }
  const bi = { ...W.wingPreset('Biplane'), flat: 'under', gurney: 0, printAs: 'parts' };
  for (const f of engine.wingPrint({ wing: bi }).files!.filter((q) => q.name.startsWith('blade'))) assert.ok(onBed(f.mesh as Mesh) > 200, `${f.name}: ${onBed(f.mesh as Mesh)}`);
  const tail = { ...W.wingPreset('Group C long tail'), printAs: 'parts', plateEdge: 0 };
  assert.ok(onBed(part(tail, 'endplate right')) > 60, `${onBed(part(tail, 'endplate right'))}`);
  assert.ok(titles(build({ ...W.wingPreset('GT3 swan neck'), printAs: 'parts', plateFootW: -1.5 }).notes).includes('The endplates do not lie flat on the bed'));
  assert.ok(titles(build({ ...W.wingPreset('Ducktail'), fix: 'melt', pins: 1 }).notes).includes('The tail prints standing on its pins'));
});

test('on a body, the endplates are measured against that body', () => {
  const w = { ...W.wingPreset('GT3 on posts'), below: 8 };
  assert.ok(titles(build({ ...w, height: 6 }).notes).includes('The endplates reach into the body'));
  assert.ok(!titles(build({ ...w, height: 6 }, flatBody((_, y) => -0.02 * y * y)).notes).includes('The endplates reach into the body'));
});

test('taking hold of the angle handle changes nothing until it moves', () => {
  const own: [number, number][] = [[1, 0.02], [0.5, 0.1], [0, 0], [0.5, -0.02]];
  for (const more of [{}, { profile: 'flat' }, { profile: 'own', profileOwn: own }, { twist: 6, taper: 70 }]) {
    const was = { ...W.wingPreset('DTM two element'), ...more } as Wing, w = structuredClone(was);
    for (const h of ['angle', 'angle2']) dragWing(w, h, 0, [5, 5], was, [5, 5], true, W.seatWing(was, null, 80));
    for (const k of ['chord', 'angle', 'chord2', 'angle2'] as const) assert.ok(Math.abs(w[k] - was[k]) < 0.06, `${JSON.stringify(more)} ${k}: ${w[k]} was ${was[k]}`);
  }
});

test('the buttons that put pegs right come to an end', () => {
  for (const scale of ['1/32', '1/43', '1/64']) for (const name of Object.keys(W.WING_PRESETS)) {
    let w = { ...W.wingPreset(name, scale), fix: 'peg', pins: 1 };
    const peg = () => W.wingChecks(w).find((c) => !c.ok && c.fix && /peg|pin/i.test(c.title) && !/standing/.test(c.title));
    let n = 0;
    for (let c = peg(); c; c = peg()) { assert.ok(++n < 6, `${name} ${scale}: ${c.title}`); w = { ...w, [c.fix!.path.slice(5)]: c.fix!.value }; }
  }
  assert.ok(!titles(W.wingChecks({ ...W.wingPreset('GT3 on posts'), fix: 'peg', pins: 1, legMaterial: 'tpu' })).includes('The pegs are too thin for their slot'));
});

test('the drilling template marks the middle of the car, not of the wing', () => {
  for (const seat of [null, flatBody(() => 0)]) {
    const w = W.wingPreset('GT3 swan neck'), a = engine.wingTemplate({ wing: w, ground: seat }), b = engine.wingTemplate({ wing: { ...w, py: 25 }, ground: seat });
    assert.ok(b.size[1] > a.size[1] + 5);
    assert.ok(Math.abs(reach(b.mesh as Mesh, 1, -1) + 30) < 0.01);
  }
});

test('Final check knows how high, how wide and how far back the wing really is', () => {
  const car = { rear: 80, tyreD: 20, tyreIn: 20, tyreOut: 30, maxHeight: 1, maxLength: 0, front: -20 };
  for (const more of [{}, { deck: 10 }, { deck: 20, angle: 10 }, { deck: -10, tailOver: 3 }]) for (const name of ['Whale tail', 'Ducktail']) {
    const w = { ...W.wingPreset(name), ...more, pz: 20, seat: false }, top = 20 + reach(build(w).mesh, 2, 1);
    const said = +/Its top is ([\d.]+)/.exec(W.wingCarChecks(w, W.seatWing(w, null, 80), car).map((c) => c.text).join(' '))![1];
    assert.ok(Math.abs(said - top) < 0.25, `${name} ${JSON.stringify(more)}: ${said}, is ${top}`);
  }
  for (const more of [{}, { plateLean: 20 }, { plateToe: 15 }, { plateFootW: -4 }]) {
    const w = { ...W.wingPreset('GT3 on posts'), ...more }, m = build(w).mesh, wide = reach(m, 1, 1) - reach(m, 1, -1);
    assert.ok(Math.abs(W.wingWidth(w) - wide) < 0.3, `${JSON.stringify(more)}: ${W.wingWidth(w)}, is ${wide}`);
  }
  assert.ok(titles(W.wingChecks({ ...W.wingPreset('GT3 on posts'), py: 10 }, { maxWidth: 62 })).includes('The wing is wider than the rules allow'));
  const taco = { ...W.wingPreset('Taco'), sweep: 6, pz: 20, seat: false }, back = 80 + taco.px + reach(build(taco).mesh, 0, 1);
  const long = /([\d.]+) mm from the nose/.exec(W.wingCarChecks(taco, W.seatWing(taco, null, 80), { ...car, maxLength: 1 }).map((c) => c.text).join(' '))!;
  assert.ok(Math.abs(+long[1] - 20 - back) < 0.6, `${long[1]}, is ${back + 20}`);
});

test('a wing that moves over a body is read the same as one put there at once', () => {
  const at = (x0: number, x1: number, z: number) => [[x0, -40, z], [x1, -40, z - (x1 - x0) * 0.1], [x1, 40, z - (x1 - x0) * 0.1], [x0, 40, z]];
  const positions: number[] = [], indices: number[] = [];
  for (let x = 40; x < 160; x += 4) { const n = positions.length / 3; positions.push(...at(x, x + 4, 40 - (x - 40) * 0.1).flat()); indices.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  const body = () => ({ positions: new Float32Array(positions), indices: new Uint32Array(indices) }), one = body();
  for (const px of [10, 12, 45, 5]) {
    const w = { ...W.wingPreset('GT3 swan neck'), px }, moved = W.seatWing(w, one as never, 80), fresh = W.seatWing(w, body() as never, 80);
    assert.deepEqual(moved, fresh, `${px}`);
  }
  const w = { ...W.wingPreset('GT3 swan neck'), px: 10 }, more = { ...w, above: 6, plateLean: 5 };
  assert.equal(W.seatKey(w), W.seatKey(more));
  assert.deepEqual(W.reseat(W.seatWing(w, one as never, 80), more), W.seatWing(more, one as never, 80));
});
