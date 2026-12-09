// The guide's braid clips swing free of the plate, and the inline crown gear's slot can be set.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, find, cleanDesign, crownSlot, gearOf, guideSwing } from '../src/model.ts';
import { outlineProblems, pullBack, snapPoint } from '../src/outline-edit.ts';
import type { Design } from '../src/model.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);

function inPlate(rings: number[][][], x: number, y: number) {
  let inside = false;
  for (const ring of rings)
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
  return inside;
}
const guide = (d: Design) => find(d.chassis, 'guide')!.params;
// A closed plate with a wide, square nose that reaches well past the guide.
function boxed(half = 25) {
  const d = newDesign();
  find(d.chassis, 'fill')!.params.style = 'closed';
  find(d.chassis, 'kickup')!.enabled = false;
  Object.assign(find(d.chassis, 'outline')!.params, { round: 0, points: [[-32, 0], [-32, half], [100, half], [100, 0]] });
  return d;
}

// Where the feeder's middle is, `r` from the post, turned `deg` (+ to the left of straight ahead).
const at = (g: ReturnType<typeof guide>, r: number, deg: number) => [g.along - r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)] as const;

test('a new design keeps the braid feeder free: an opening ahead of the guide post, a ring round it', () => {
  const d = boxed(), g = guide(d);
  assert.equal(g.free, 'window');
  const top = engine.build(d).top.chassis, mid = g.clipR + g.clipL / 2;
  for (const deg of [0, g.clipTurn, -g.clipTurn]) assert.ok(!inPlate(top, ...at(g, mid, deg)), `no plate where the feeder goes (${deg}°)`);
  assert.ok(inPlate(top, ...at(g, g.clipR - 0.6, 0)), 'the ring between the post and the feeder');
  assert.ok(inPlate(top, g.along + 4, 0) && inPlate(top, g.along, 12), 'plate behind and beside the post');
  assert.ok(inPlate(top, ...at(g, mid + g.clipL + 2, 0)), 'plate ahead of the opening');
  g.free = 'none';
  assert.ok(inPlate(engine.build(d).top.chassis, ...at(g, mid, 0)), 'not kept free: the plate as drawn');
});

test('held at the nose, the chassis ends at a ring round the guide post', () => {
  const d = boxed(), g = guide(d);
  g.free = 'nose';
  const out = engine.build(d), top = out.top.chassis;
  assert.ok(!inPlate(top, g.along - 4, 15) && !inPlate(top, -30, 0) && !inPlate(top, ...at(g, g.clipR + 1, 0)), 'nothing ahead of the post but the ring');
  assert.ok(inPlate(top, g.along - g.clipR + 0.6, 0), 'the ring in front of the post');
  assert.ok(inPlate(top, g.along + 1, 12), 'the plate right behind the post, full width');
  assert.ok(!out.notes.some((n) => n.title.startsWith('The braid feeder')), 'the ring is joined on, and clear');
});

test('a narrow nose keeps a ring round the guide post; with an opening, the tip it cuts off is left off, and said so', () => {
  const d = boxed(), g = guide(d), cut = 'The braid feeder’s room cuts the plate apart';
  find(d.chassis, 'outline')!.params.points = [[-30, 0], [-30, 1.5], [-10, 1.5], [-5, 25], [100, 25], [100, 0]];
  const out = engine.build(d);
  assert.ok(inPlate(out.top.chassis, g.along, g.clipR - 0.6), 'a ring round the post, wider than the nose');
  assert.ok(!out.notes.some((n) => n.title === cut) && out.notes.some((n) => n.ok && n.title === 'The nose ends at the guide'), 'the tip ahead of the feeder is left off');
  assert.ok(!inPlate(out.top.chassis, -28, 0), 'no tip');
  g.free = 'nose';
  const nose = engine.build(d);
  assert.ok(!nose.notes.some((n) => n.title === cut) && !inPlate(nose.top.chassis, -28, 0), 'held at the nose: no tip, nothing cut off');
  g.clipTurn = 90;
  assert.ok(inPlate(engine.build(d).top.chassis, g.along + 2, 0), 'turned all the way, still joined on behind the post');
});

test('the outline editor keeps the nose behind a guide held at the nose', () => {
  const d = boxed(), g = guide(d);
  assert.equal(outlineProblems(d).guideAhead, 0);
  assert.equal(snapPoint(d, 0, -30, 0, 0).x, -30, 'with an opening, the nose goes anywhere');
  g.free = 'nose';
  assert.equal(outlineProblems(d).guideAhead, 13);
  const sn = snapPoint(d, 0, -30, 0, 1);
  assert.equal(sn.x, g.along);
  assert.equal(sn.to.x, 'The guide holder');
  assert.ok(pullBack(d) > 0);
  assert.equal(find(d.chassis, 'outline')!.params.points[0][0], g.along);
  assert.equal(outlineProblems(d).guideAhead, 0);
  assert.ok(find(d.chassis, 'outline')!.params.points.length >= 3);
});

test('old designs keep the clips free; HO cars, with a pin, do not', () => {
  const raw = JSON.parse(JSON.stringify(newDesign()));
  const g = raw.chassis.features.find((f: { type: string }) => f.type === 'guide');
  for (const k of ['free', 'clipR', 'clipL', 'clipW', 'clipTurn']) delete g.params[k];
  assert.equal(guide(cleanDesign(raw)).free, 'window');
  assert.equal(guide(newDesign('1/64')).free, 'none');
  const d = newDesign();
  guide(d).holds = 'plate';
  assert.equal(guideSwing(d), null, 'a guide plate is left as it was');
});

test('the crown gear slot starts inside the pinion, as far in as you set', () => {
  const d = newDesign(), g = gearOf(d);
  assert.deepEqual(crownSlot(d), { from: g.pinionD / 2 - 1.5, to: g.pinionD / 2 - 1.5 + 5.9, room: 0.8 });
  Object.assign(d.drivetrain, { slotIn: 2.5, slotW: 4, slotRoom: 1.2 });
  assert.deepEqual(crownSlot(d), { from: g.pinionD / 2 - 2.5, to: g.pinionD / 2 + 1.5, room: 1.2 });
  const raw = JSON.parse(JSON.stringify(d));
  assert.equal(cleanDesign(raw).drivetrain.slotIn, 2.5);
  delete raw.drivetrain.slotIn;
  assert.equal(cleanDesign(raw).drivetrain.slotIn, 1.5);
});

test('in a frame, a rail runs round the feeder opening, so the rails it cuts stay joined', () => {
  const d = newDesign(), g = guide(d);
  find(d.chassis, 'kickup')!.enabled = false;
  const top = engine.build(d).top.chassis, far = Math.hypot(g.clipR + g.clipL, g.clipW / 2);
  assert.ok(!inPlate(top, ...at(g, g.clipR + g.clipL / 2, 0)), 'the opening');
  assert.ok(inPlate(top, ...at(g, far + 0.8, 0)), 'the rail round it');
});
