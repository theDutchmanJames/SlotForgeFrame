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

test('a new design keeps the braid clips free, one opening each side of the guide post', () => {
  const d = boxed(), g = guide(d);
  assert.equal(g.free, 'window');
  const top = engine.build(d).top.chassis;
  for (const s of [1, -1]) assert.ok(!inPlate(top, g.along, s * g.clipR), 'no plate where a clip sits');
  // ...nor where it swings to as the guide turns.
  const a = ((90 - g.clipTurn) * Math.PI) / 180;
  assert.ok(!inPlate(top, g.along + g.clipR * Math.cos(a), g.clipR * Math.sin(a)), 'nor where it turns to');
  assert.ok(inPlate(top, g.along - 3, 0) && inPlate(top, g.along + 3, 0), 'plate ahead of and behind the post');
  assert.ok(inPlate(top, g.along, g.clipR + 6), 'plate beyond the clips');
  g.free = 'none';
  assert.ok(inPlate(engine.build(d).top.chassis, g.along, g.clipR), 'not kept free: the plate as drawn');
});

test('held at the nose, the chassis ends at a ring round the guide post', () => {
  const d = boxed(), g = guide(d);
  g.free = 'nose';
  const out = engine.build(d), top = out.top.chassis;
  assert.ok(!inPlate(top, g.along - 3, 15) && !inPlate(top, -30, 0), 'nothing ahead of the post but the ring');
  assert.ok(inPlate(top, g.along - 4.5, 0), 'the ring in front of the post');
  assert.ok(!out.notes.some((n) => n.title.startsWith('The braid clips')), 'the ring is joined on');
});

test('a narrow nose passes between the clips, and the holder keeps its ring past the outline', () => {
  const d = boxed(), g = guide(d);
  find(d.chassis, 'outline')!.params.points = [[-30, 0], [-30, 2.5], [-10, 2.5], [-5, 25], [100, 25], [100, 0]];
  const out = engine.build(d), top = out.top.chassis;
  assert.ok(inPlate(top, g.along, 3.5) && !inPlate(top, g.along, g.clipR), 'a ring round the post, wider than the nose; the clips free');
  assert.ok(!out.notes.some((n) => n.title === 'The braid clips’ room cuts the nose off'));
  // A nose as wide as the clips, cut across: said so.
  find(d.chassis, 'outline')!.params.points = [[-30, 0], [-30, 7], [-10, 7], [-5, 25], [100, 25], [100, 0]];
  g.clipR = 5; g.clipW = 6; g.clipTurn = 90;
  assert.ok(engine.build(d).notes.some((n) => n.title === 'The braid clips’ room cuts the nose off'));
});

test('the outline editor keeps the nose behind a guide held at the nose', () => {
  const d = boxed(), g = guide(d);
  assert.equal(outlineProblems(d).guideAhead, 0);
  assert.equal(snapPoint(d, 0, -30, 0, 0).x, -30, 'in a window, the nose goes anywhere');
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
  for (const k of ['free', 'clipR', 'clipW', 'clipAt', 'clipTurn']) delete g.params[k];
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

test('in a frame, a rail runs round each clip opening, so the rails it cuts stay joined', () => {
  const d = newDesign(), g = guide(d);
  find(d.chassis, 'kickup')!.enabled = false;
  const top = engine.build(d).top.chassis, rout = Math.hypot(g.clipR + g.clipW / 2, g.clipW / 2);
  for (const s of [1, -1]) {
    assert.ok(!inPlate(top, g.along, s * g.clipR), 'the opening');
    assert.ok(inPlate(top, g.along, s * (rout + 0.8)), 'the rail round it');
  }
});
