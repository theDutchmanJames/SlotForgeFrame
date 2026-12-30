import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, find, fileVersion, type Design, type Check } from '../src/model.ts';
import { flexAsk, postsOffCentre } from '../src/centre.ts';
import { flexTest, lighten } from '../src/flex.ts';
import { toSteer } from '../src/springs.ts';
import { cellsOf, lightenBlocked, ownPlate, plateWith, platePlan, reallyOpen, withPlate } from '../src/lighten.ts';
import type { AreaInfo } from '../src/plate-areas.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
type Tri = { positions: Float32Array; indices: Uint32Array; volume?: number };
type Built = { print: { chassis: Tri; pod: Tri }; extras: { name: string; mesh: Tri; own?: boolean; print?: Tri }[]; notes: Check[]; top: { areas: AreaInfo } };
const build = (d: Design) => engine.build(d) as unknown as Built;
const solidOf = (m: Tri) => new wasm.Manifold(new wasm.Mesh({ numProp: 3, vertProperties: Float32Array.from(m.positions), triVerts: Uint32Array.from(m.indices) }));
const pieces = (m: Tri) => solidOf(m).decompose().filter((q) => q.volume() > 0.05).length;

test('lightening: Frame\'s choice beats holes at random, is what the finished chassis has, and stays in one piece', () => {
  const d = newDesign('1/32'), p = platePlan(d, 'fine', false), first = build(withPlate(d, p)), cells = cellsOf(d, p, first.top.areas), ids = cells.map((q) => q.id), shut = withPlate(d, plateWith(p, ids, [])), sb = build(shut), ask = flexAsk(shut, sb as never, 'whole', 2100, 2);
  assert.ok(cells.length > 20);
  for (const c of cells) { const ys = c.rings.flat().map((q) => q[1]); assert.ok(Math.min(...ys) < 0 && Math.max(...ys) > 0, 'both sides together'); }
  const r = lighten({ ask, cells, keep: 0.8, steps: 8, fine: 1.5 }), pick = r.steps[r.pick];
  assert.ok(pick.open > 5 && r.checked.twist >= 0.8 * r.steps[0].twist - 1e-9);
  for (let i = 1; i < r.steps.length; i++) assert.ok(r.steps[i].volume < r.steps[i - 1].volume);
  const done = withPlate(d, plateWith(p, ids, r.order.slice(0, pick.open))), b = build(done), real = flexTest(flexAsk(done, b as never, 'whole', 2100, 1.5));
  assert.ok(Math.abs(real.twist / r.checked.twist - 1) < 0.03, `${real.twist} against ${r.checked.twist}`);
  assert.ok(Math.abs((sb.print.chassis.volume! - b.print.chassis.volume!) / (r.steps[0].volume - pick.volume) - 1) < 0.08, 'the weight it says');
  assert.equal(pieces(b.print.chassis), 1);
  // At the weight of the usual frame it is far stiffer than that.
  const frame = build(d), stiff = flexTest(flexAsk(d, frame as never, 'whole', 2100, 1.5)).twist, off = sb.print.chassis.volume! - r.steps[0].volume, same = r.steps.find((s) => s.volume + off <= frame.print.chassis.volume!);
  assert.ok(same && same.twist > 1.4 * stiff, `${same?.twist} against ${stiff}`);
  const mixed = ids.map((id, i) => [(i * 7919) % ids.length, id] as const).sort((a, c) => a[0] - c[0]).slice(0, pick.open).map((q) => q[1]), e = withPlate(d, plateWith(p, ids, mixed));
  assert.ok(flexTest(flexAsk(e, build(e) as never, 'whole', 2100, 1.5)).twist < 0.95 * real.twist);
  // An older Frame reads it: opened cells are nothing new.
  assert.equal(fileVersion(done), 2);
});

test('lightening: a closed nose and tail stay closed, a pattern of your own can be used, and what it is not for', () => {
  const d = newDesign('1/32'), p = platePlan(d, 'triangle', true), b = build(withPlate(d, p));
  assert.deepEqual(p.areas.map((a) => a.fill), ['closed', 'lattice', 'closed']);
  for (const c of cellsOf(d, p, b.top.areas)) for (const q of c.rings.flat()) assert.ok(q[0] > 3 && q[0] < d.car.wheelbase + 14);
  assert.equal(ownPlate(d), null);
  assert.ok(ownPlate(withPlate(d, p)));
  assert.equal(lightenBlocked(d), null);
  assert.ok(lightenBlocked(newDesign('1/64')));
  const c = newDesign('1/32');
  find(c.chassis, 'centre')!.enabled = true;
  postsOffCentre(c);
  assert.match(lightenBlocked(c)!, /first/);
});

test('lightening beside steering: cells the forks close are not promised', () => {
  const d = newDesign('1/32');
  toSteer(d);
  const p = platePlan(d, 'fine', false), b = build(withPlate(d, p)) as Built & { top: { chassis: number[][][] } }, all = cellsOf(d, p, b.top.areas), cells = all.filter((q) => reallyOpen(q.rings, b.top.chassis));
  assert.ok(cells.length < all.length && cells.length > 5);
  const ids = cells.map((q) => q.id), shut = withPlate(d, plateWith(p, ids, [])), sb = build(shut), r = lighten({ ask: flexAsk(shut, sb as never, 'whole', 2100, 2), cells, keep: 0.5, steps: 3, fine: 2 });
  assert.ok(Math.abs((sb.print.chassis.volume! - b.print.chassis.volume!) / (r.steps[0].volume - r.steps.at(-1)!.volume) - 1) < 0.08, 'the weight it says');
});
