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

test('Final check sends the shaft lines to the pod', async () => {
  const { stepOfCheck, GUIDE_STEPS } = await import('../src/guide.ts');
  for (const t of ["The motor's shaft runs into the front axle", 'The motor’s shaft sticks out past the chassis', 'The pinion runs off the end of the shaft', 'Motor shaft 16.0 mm out of the can'])
    assert.equal(GUIDE_STEPS[stepOfCheck(t)].id, 'pod', t);
});

test('a second shaft out of the endbell: drawn, kept free, measured either way, and checked', async () => {
  const { backShaft } = await import('../src/model.ts');
  const d = newDesign('1/24');
  assert.equal(backShaft(d), null);
  assert.equal(partsLayout(d).back, undefined);
  d.drivetrain.backLen = 6;
  const m = motorOf(d), p = partsLayout(d), b = p.back!;
  // Inline: it runs forward from the endbell, 6 mm.
  assert.ok(Math.abs(b.x0 - (p.motor.x - m.length / 2)) < 1e-9 && Math.abs(b.x1 - (b.x0 - 6)) < 1e-9);
  d.drivetrain.shaftFrom = 'back';
  assert.ok(Math.abs(backShaft(d)!.out - (6 + find(d.pod, 'motorSeat')!.params.wall)) < 1e-9);
  d.drivetrain.shaftFrom = 'can';
  const e = cleanDesign(JSON.parse(JSON.stringify(d)));
  assert.equal(e.drivetrain.backLen, 6);
  // Nothing of the pod or the chassis stands in its way.
  const built = engine.build(d), r = m.shaftD / 2, z = b.z;
  for (const mesh of [built.pod!, built.chassis!]) assert.ok(!anyIn(mesh, [b.x1 + 0.2, b.y1 - r, z - r, b.x0 - 0.3, b.y1 + r, z + r]), 'the back shaft runs free');
  // The seat's back wall has a hole round it: corners on the channel's surface, where the wall stands. (On a
  // motor whose rear boss is smaller than the shaft's room; a larger boss's own hole already lets the shaft through.)
  const small = newDesign('1/24');
  small.custom = { ...(small.custom ?? {}), motor: { small: { ...MOTORS.fk180, name: 'Small boss', endD: 1 } } } as Design['custom'];
  Object.assign(small.drivetrain, { motor: 'small', backLen: 6 });
  const R = r + d.drivetrain.tipRoom, pos = engine.build(small).pod!.positions;
  let onSurface = 0;
  for (let i = 0; i < pos.length; i += 3) if (pos[i] < b.x0 + 0.01 && pos[i] > b.x1 - 1 && Math.abs(Math.hypot(pos[i + 1] - b.y1, pos[i + 2] - z) - R) < 0.05) onSurface++;
  assert.ok(onSurface > 8, `a hole through the seat's back wall (${onSurface})`);
  assert.ok(checks(d).some((c) => c.ok && /back shaft 6\.0 mm/.test(c.title)));
  // Long enough to reach the front axle, which sits level with the shaft.
  d.drivetrain.backLen = 60;
  assert.ok(titles(d).some((t) => /back shaft runs into the front axle/.test(t)) || checks(d).some((c) => /back shaft sticks out/.test(c.title)), titles(d).join(' | '));
  // Sidewinder: away from the gear, towards the far wheel.
  const s = newDesign('1/24');
  s.drivetrain.layout = 'sidewinder';
  s.drivetrain.backLen = 30;
  assert.ok(titles(s).some((t) => /back shaft reaches the rear wheel/.test(t)), titles(s).join(' | '));
  // Four-wheel drive by shaft has its own second shaft.
  const f = newDesign('1/24');
  Object.assign(f.drivetrain, { driven: 'both', fourBy: 'shaft', backLen: 5 });
  assert.equal(backShaft(f), null);
});
