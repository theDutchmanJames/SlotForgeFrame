// Rear wings since 0.21: older wings stay as they were, and the new shapes, legs, fixings, tails and prints are sound.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { cleanDesign, encodeProject, newDesign, type Check } from '../src/model.ts';
import * as W from '../src/wings.ts';
import type { Ground, Wing } from '../src/wings.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
const build = (wing: Wing, ground: Ground | null = null, nozzle = 0.4) => engine.wing({ wing, nozzle, maxWidth: 200, ground });
const bad = (n: Check[]) => n.filter((c) => !c.ok && !c.soft).map((c) => c.title);
type Mesh = { positions: ArrayLike<number>; indices: ArrayLike<number>; volume: number };
function sign(m: Mesh) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < m.positions.length; i++) { lo[i % 3] = Math.min(lo[i % 3], m.positions[i]); hi[i % 3] = Math.max(hi[i % 3], m.positions[i]); }
  return [m.indices.length / 3, m.volume, ...lo, ...hi];
}
const GOLD: Record<string, { wing: object } & Record<'built' | 'one' | 'kit' | 'parts' | 'template', number[]>> = JSON.parse(readFileSync(new URL('./data/wings-0.20.4.json', import.meta.url), 'utf8'));

test('a wing from 0.20.4 is built, printed and drilled for exactly as it was', () => {
  for (const [name, was] of Object.entries(GOLD)) {
    const w = W.cleanWing(was.wing, name.includes('1/24') ? '1/24' : '1/32');
    assert.ok(W.isPlain(w), `${name} uses nothing new`);
    const now = { built: build(w).mesh, one: engine.wingPrint({ wing: { ...w, printAs: 'one' } }).mesh, kit: engine.wingPrint({ wing: { ...w, printAs: 'kit' } }).mesh, parts: engine.wingPrint({ wing: { ...w, printAs: 'parts' } }).mesh, template: engine.wingTemplate({ wing: w }).mesh };
    for (const k of Object.keys(now) as (keyof typeof now)[]) {
      const s = sign(now[k]);
      assert.equal(s[0], was[k][0], `${name}, ${k}: triangles`);
      s.forEach((v, i) => assert.ok(Math.abs(v - was[k][i]) < 0.002, `${name}, ${k}: ${v} was ${was[k][i]}`));
    }
  }
});

test('an older file has its wing on the car only when that wing had been changed', () => {
  const gt3 = GOLD['GT3 swan neck 1/32'].wing, lmp = GOLD['LMP 1/32'].wing;
  assert.equal(W.cleanWing(gt3).on, false);
  assert.equal(W.cleanWing(lmp).on, true);
  assert.equal(newDesign().wing.on, false, 'a new design starts without one');
  const d = JSON.parse(encodeProject(newDesign('1/24')));
  d.wing = GOLD['GT3 swan neck 1/24'].wing;
  assert.equal(cleanDesign(d).wing.on, false);
});

test('every starting wing prints in every way, and each part is its own file', () => {
  for (const name of Object.keys(W.WING_PRESETS)) {
    for (const printAs of Object.keys(W.PRINT_WAYS)) {
      const w = { ...W.wingPreset(name), printAs, inner: true }, p = engine.wingPrint({ wing: w });
      assert.equal(p.pieces, p.files!.length, `${name}, ${printAs}: as many pieces as files`);
      assert.ok(sign(p.mesh)[4] > -0.001, `${name}, ${printAs}: nothing below the bed`);
    }
    for (const scale of ['1/32', '1/24']) {
      const out = build(W.wingPreset(name, scale));
      assert.equal(out.pieces, 1, `${name} ${scale}`);
      assert.deepEqual(bad(out.notes), [], `${name} ${scale}`);
    }
  }
});

test('the starting wings are thick enough to print in 1/43 and 1/64', () => {
  for (const scale of ['1/43', '1/64']) for (const name of Object.keys(W.WING_PRESETS)) {
    const out = build(W.wingPreset(name, scale));
    assert.equal(out.pieces, 1, `${name} ${scale}`);
    assert.deepEqual(out.notes.filter((c: Check) => !c.ok).map((c: Check) => c.title), [], `${name} ${scale}`);
  }
});

test('the wing follows its shape across the car', () => {
  const w: Wing = { ...W.wingPreset('GT3 swan neck'), plate: 'none', count: 1, taper: 60, sweep: 4, arch: 3, twist: 5 }, mid = W.wingSide(w, 0), tip = W.wingSide(w, w.span / 2);
  const long = (s: W.Section) => Math.hypot(s.te[0] - s.pts[0][0], s.te[1] - s.pts[0][1]);
  assert.ok(Math.abs(long(tip.main) / long(mid.main) - 0.6) < 0.01, 'the tip chord');
  assert.ok(Math.abs(tip.main.pts[0][0] - mid.main.pts[0][0] - 4) < 0.05, 'the sweep');
  assert.ok(Math.abs(mid.main.pts[0][1] - tip.main.pts[0][1] - 3) < 0.05, 'the tips hang lower');
  assert.equal(W.placeAt(w, 7).k, W.placeAt(w, -7).k, 'both halves alike');
  // The solid really goes there.
  const box = sign(build(w).mesh);
  assert.ok(Math.abs(box[6] - w.span / 2) < 0.02 && Math.abs(box[3] + w.span / 2) < 0.02, 'as wide as its span');
  // Stations taken from a named shape keep it.
  const spoon: Wing = { ...w, taper: 100, sweep: 0, arch: 0, twist: 0, dip: 2, dipW: 40, dipEase: 30 }, st: Wing = { ...spoon, stations: W.stationsOf(spoon) };
  for (const y of [0, 5, 28]) assert.ok(Math.abs(W.placeAt(spoon, y).up - W.placeAt(st, y).up) < 0.05, `at ${y} mm`);
});

test('stations from a file are put in order and kept in range', () => {
  const s = W.cleanWing({ ...W.newWing(), stations: [{ at: 80, chord: 900 }, { at: 10, up: 'x' }, { at: 10.2 }, null] }).stations!;
  assert.deepEqual(s.map((q) => q.at), [0, 100]);
  assert.equal(s[1].chord, 250);
  assert.equal(W.cleanWing({ ...W.newWing(), stations: [{ at: 0 }] }).stations, null, 'one station is no shape');
});

test('every kind of leg and fixing makes one sound piece', () => {
  for (const legs of Object.keys(W.LEG_KINDS)) for (const fix of Object.keys(W.FIXINGS)) for (const count of [1, 3, 4]) {
    const w: Wing = { ...W.wingPreset('GT3 on posts'), legs, fix, count, splay: 6, toe: 4, spacing2: 44, legW: 2.4, plateT: legs === 'plates' ? 1.6 : 0.8, crown: 2 };
    const out = build(w);
    assert.equal(out.pieces, 1, `${legs}, ${fix}, ${count}`);
  }
});

test('a hole for wire or a screw is there, and a peg is wider under the wall', () => {
  const w: Wing = { ...W.wingPreset('GT3 on posts'), pinD: 1.2 }, vol = (x: Partial<Wing>) => build({ ...w, ...x }).volume;
  assert.ok(vol({ fix: 'screw', holeUp: 2.4 }) < vol({ fix: 'screw', holeUp: 0.5 }) - 2, 'a deeper hole takes more away');
  const mesh = build({ ...w, fix: 'peg', wall: 1 }).mesh, z = W.groundZ(w, W.legPose(w, 13).foot[0], 13);
  let widest = 0;
  for (let i = 0; i < mesh.positions.length; i += 3) if (mesh.positions[i + 2] < z - 1.02 && mesh.positions[i + 1] > 0) widest = Math.max(widest, mesh.positions[i + 1] - 13);
  assert.ok(Math.abs(widest - (0.6 + w.barb)) < 0.03, `the head reaches ${widest}`);
});

// A body to stand on: a shell with a slope along the car and a curve across it, 1.2 mm thick.
const shape = (x: number, y: number) => 30 - (x - 80) * 0.12 - (y * y) / 90;
function shell(x0 = 60, x1 = 110, half = 32) {
  const nx = 100, ny = 128, pos: number[] = [], idx: number[] = [];
  for (const t of [0, 1.2]) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = x0 + ((x1 - x0) * i) / nx, y = -half + (2 * half * j) / ny; pos.push(x, y, shape(x, y) - t); }
  const N = (nx + 1) * (ny + 1);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (const o of [0, N]) { const a = o + j * (nx + 1) + i; idx.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); }
  return { positions: new Float32Array(pos), indices: new Uint32Array(idx) };
}

test('on a body, the slope, the wall and the shape of the feet come from it', () => {
  const w: Wing = { ...W.wingPreset('GT3 on posts'), px: 4, fix: 'glue', pins: 0, on: true }, seat = W.seatWing(w, shell(), 80);
  assert.ok(seat.read && !seat.missing);
  assert.ok(Math.abs(seat.wing.deck - (Math.atan(0.12) * 180) / Math.PI) < 0.3, `slope ${seat.wing.deck}`);
  assert.ok(Math.abs(seat.wall! - 1.2) < 0.05, `wall ${seat.wall}`);
  const out = build(seat.wing, seat.ground);
  assert.equal(out.pieces, 1);
  // Every lowest corner of a foot lies on the body.
  const p = out.mesh.positions, foot = W.legPose(seat.wing, 13).foot;
  let n = 0;
  for (let i = 0; i < p.length; i += 3) {
    if (Math.hypot(p[i] - foot[0], p[i + 1] - foot[1]) > 3) continue;
    const gap = p[i + 2] + seat.z - shape(80 + w.px + p[i], p[i + 1]);
    assert.ok(gap > -0.05, `a corner ${gap} mm inside the body`);
    if (Math.abs(gap) < 0.05) n++;
  }
  assert.ok(n > 40, `${n} corners on the body`);
});

test('off the body, or half over its edge, it says so', () => {
  const w: Wing = { ...W.wingPreset('GT3 on posts'), on: true }, car = { rear: 80, tyreD: 20, tyreIn: 20, tyreOut: 31, maxHeight: 0, maxLength: 0, front: -20 };
  const far = W.seatWing({ ...w, px: 60 }, shell(), 80);
  assert.equal(far.read, false);
  assert.ok(W.wingCarChecks({ ...w, px: 60 }, far, car).some((c) => c.title === 'The rear wing has no body under it'));
  const edge = W.seatWing({ ...w, px: 26.5 }, shell(), 80);
  assert.ok(edge.missing > 0 && W.wingCarChecks({ ...w, px: 26.5 }, edge, car).some((c) => /partly over a hole or an edge/.test(c.title)));
  const on = W.seatWing({ ...w, px: 5 }, shell(), 80), rows = (over: Partial<typeof car>, more: Partial<Wing> = {}) => W.wingCarChecks({ ...w, px: 5, ...more }, on, { ...car, ...over }).filter((c) => !c.ok).map((c) => c.title);
  assert.deepEqual(rows({}), []);
  assert.ok(rows({ maxHeight: 30 }).includes('The rear wing is higher than the rules allow'));
  assert.ok(rows({ maxLength: 60 }).includes('With the rear wing the car is longer than the rules allow'));
  assert.ok(W.wingCarChecks({ ...w, px: 25, maxPast: 1 }, W.seatWing({ ...w, px: 25 }, shell(), 80), car).some((c) => c.title === 'The rear wing reaches too far past the tail' && c.fix!.path === 'wing.px'));
});

test('a tail lies on the body all over', () => {
  for (const name of ['Ducktail', 'Whale tail']) {
    const w: Wing = { ...W.wingPreset(name), px: 8 }, seat = W.seatWing(w, shell(), 80), out = build(seat.wing, seat.ground), p = out.mesh.positions;
    assert.equal(out.pieces, 1, name);
    let low = Infinity;
    for (let i = 0; i < p.length; i += 3) low = Math.min(low, p[i + 2] + seat.z - shape(88 + p[i], p[i + 1]));
    assert.ok(Math.abs(low) < 0.06, `${name}: ${low}`);
  }
});

test('one click puts right what a check says', () => {
  const base = W.wingPreset('GT3 on posts');
  const cases: Partial<Wing>[] = [{ legW: 0.5, pinD: 0.8 }, { fix: 'melt', pins: 0 }, { thick: 6 }, { below: 9 }, { below: 0, height: 0.6 }, { plate: 'none', element2: true }, { slotN: 3, slotGap: 0.7 }, { fix: 'screw', bossD: 1.5 }, { pins: 2, legD: 2 }, { kind: 'biplane', plate: 'none' }];
  for (const c of cases) {
    let w: Wing = { ...base, ...c }, n = 0;
    const wrong = () => W.wingChecks(w).filter((q) => !q.ok && !q.soft);
    assert.ok(wrong().length, JSON.stringify(c));
    for (let q = wrong().find((r) => r.fix); q && n < 6; q = wrong().find((r) => r.fix), n++) w = W.cleanWing({ ...w, [q.fix!.path.slice(5)]: q.fix!.value });
    assert.deepEqual(wrong().map((r) => r.title), [], JSON.stringify(c));
  }
});

test('a test piece is one leg and the piece of the wing it fits', () => {
  const p = engine.wingPrint({ wing: W.wingPreset('GT3 curved'), test: true });
  assert.deepEqual(p.files!.map((f) => f.name), ['piece of the wing', 'leg']);
  assert.equal(p.pieces, 2);
  assert.throws(() => engine.wingPrint({ wing: W.wingPreset('Ducktail'), test: true }), /legs of their own/);
});
