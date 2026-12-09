// The motor's shaft as fitted: its length, where it is measured from, the pinion on it, and the room past it.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, cleanDesign, find, checks, partsLayout, motorOf, motorPlace, shaftTail, shaftMeasured } from '../src/model.ts';
import { MOTORS } from '../src/components.ts';
import type { Design } from '../src/model.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
const titles = (d: Design) => checks(d).filter((c) => !c.ok).map((c) => c.title);
// Does any corner of the mesh lie inside the box?
const anyIn = (m: { positions: ArrayLike<number> }, [x0, y0, z0, x1, y1, z1]: number[]) => {
  for (let i = 0; i < m.positions.length; i += 3) { const [x, y, z] = [m.positions[i], m.positions[i + 1], m.positions[i + 2]]; if (x > x0 && x < x1 && y > y0 && y < y1 && z > z0 && z < z1) return true; }
  return false;
};

test('old files keep the library shaft, with the pinion at its end; the settings survive a save', () => {
  const d = cleanDesign({ scale: '1/32', drivetrain: { layout: 'inline', motor: 'ff050' } });
  assert.equal(d.drivetrain.shaftLen, null);
  assert.equal(d.drivetrain.pinionOn, null);
  assert.equal(d.drivetrain.shaftFrom, 'can');
  const m = motorOf(d), p = partsLayout(d);
  assert.equal(m.shaftOut, MOTORS.ff050.shaftOut);
  assert.ok(Math.abs(p.shaft.x1 - 2.5 - p.pinion.x) < 1e-9);
  assert.equal(shaftTail(d), null);
  assert.deepEqual(titles(d).filter((t) => /shaft|pinion/i.test(t)), []);
  Object.assign(d.drivetrain, { shaftLen: 12.2, shaftFrom: 'back', pinionOn: 6, tipRoom: 0.6 });
  const e = cleanDesign(JSON.parse(JSON.stringify(d)));
  assert.deepEqual([e.drivetrain.shaftLen, e.drivetrain.shaftFrom, e.drivetrain.pinionOn, e.drivetrain.tipRoom], [12.2, 'back', 6, 0.6]);
});

test('measured from the back of the bulkhead, the shaft is longer by the wall', () => {
  const d = newDesign('1/32'), wall = find(d.pod, 'motorSeat')!.params.wall;
  Object.assign(d.drivetrain, { motor: 'ff050', shaftLen: 12 });
  assert.equal(motorOf(d).shaftOut, 12);
  d.drivetrain.shaftFrom = 'back';
  assert.ok(Math.abs(motorOf(d).shaftOut - (12 + wall)) < 1e-9);
  assert.ok(Math.abs(shaftMeasured(d) - 12) < 1e-9);
});

test('a longer shaft with the pinion where it was: only the shaft end moves, and the pod keeps room for it', () => {
  const d = newDesign('1/24');
  Object.assign(d.drivetrain, { layout: 'sidewinder', gear: 'si-sw-34-11' });
  const before = partsLayout(d), place = motorPlace(d), lib = motorOf(d).shaftOut;
  Object.assign(d.drivetrain, { shaftLen: lib + 3, pinionOn: lib - 2.5 });
  const after = partsLayout(d);
  assert.deepEqual(motorPlace(d), place);
  assert.ok(Math.abs(after.pinion.y - before.pinion.y) < 1e-9 && Math.abs(after.pinion.x - before.pinion.x) < 1e-9);
  assert.ok(Math.abs(Math.hypot(after.shaft.x1 - before.shaft.x1, after.shaft.y1 - before.shaft.y1) - 3) < 1e-6);
  const tail = shaftTail(d)!;
  assert.ok(Math.abs(tail.to - tail.from - 3) < 1e-6);
  // Nothing of the pod or the chassis stands in the shaft's way past the pinion.
  const built = engine.build(d), r = motorOf(d).shaftD / 2, s = after.shaft, z = s.z;
  const ys = [after.pinion.y + 3, s.y1].sort((a, b) => a - b);
  for (const mesh of [built.pod!, built.chassis!]) assert.ok(!anyIn(mesh, [s.x1 - r, ys[0], z - r, s.x1 + r, ys[1], z + r]), 'the shaft end runs free');
});

test('with the pinion at its end, a sidewinder motor moves back from the gear as the shaft grows', () => {
  const d = newDesign('1/24');
  d.drivetrain.layout = 'sidewinder';
  const y0 = motorPlace(d).y, lib = motorOf(d).shaftOut;
  d.drivetrain.shaftLen = lib + 2;
  // (The uprights spread a little for the longer motor-and-pinion, so the gear moves out too.)
  assert.ok(y0 - motorPlace(d).y > 1.5, `${y0} → ${motorPlace(d).y}`);
  assert.equal(shaftTail(d), null);
  assert.ok(!titles(d).some((t) => /pinion|gear|shaft/i.test(t)), titles(d).join(' | '));
});

test('Final check: the shaft into the axle, the pinion off the shaft', () => {
  const d = newDesign('1/32');
  Object.assign(d.drivetrain, { motor: 'ff050l' });
  // The long shaft with the pinion pressed on where the short one put it: the end runs on into the axle.
  d.drivetrain.pinionOn = MOTORS.ff050.shaftOut - 2.5;
  assert.ok(titles(d).some((t) => /runs into the rear axle/.test(t)), titles(d).join(' | '));
  // Moved forward by the extra length, with the pinion at the end, it clears.
  d.drivetrain.pinionOn = null;
  d.drivetrain.faceGap += MOTORS.ff050l.shaftOut - MOTORS.ff050.shaftOut;
  assert.ok(!titles(d).some((t) => /axle|pinion/i.test(t)), titles(d).join(' | '));
  d.drivetrain.pinionOn = MOTORS.ff050l.shaftOut;
  assert.ok(titles(d).includes('The pinion runs off the end of the shaft'));
  d.drivetrain.pinionOn = 0.5;
  assert.ok(titles(d).includes('The pinion is pressed against the motor'));
});

test('the library has a long-shaft slimline', () => {
  assert.equal(MOTORS.ff050l.shaftOut, 14.2);
  assert.equal(MOTORS.ff050l.confirmed, false);
  assert.equal(MOTORS.ff050l.length, MOTORS.ff050.length);
});
