// The sliding front end: the front axle on a part of its own that slides on two slotted arms.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, find, frontEnd, cleanDesign, moveRear } from '../src/model.ts';
import type { Check, BuiltMesh, Scale, FillParams } from '../src/model.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
const fails = (r: { notes: Check[] }) => r.notes.filter((n) => !n.ok && !n.soft).map((n) => n.title);
const box = ({ positions }: BuiltMesh) => {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], positions[i + k]); hi[k] = Math.max(hi[k], positions[i + k]); }
  return { lo, hi };
};

test('switched on as it comes, at both scales and in every fill, the front end gives two whole parts', () => {
  for (const scale of ['1/32', '1/24'] as Scale[]) for (const style of ['frame', 'closed', 'lattice'] as FillParams['style'][]) {
    const d = newDesign(scale);
    find(d.chassis, 'fill')!.params.style = style;
    assert.equal(engine.build(d).split, null, 'not unless asked for');
    find(d.chassis, 'frontEnd')!.enabled = true;
    const r = engine.build(d), fe = frontEnd(d)!, p = fe.p;
    assert.deepEqual(fails(r), [], `${scale} ${style}`);
    assert.ok(r.split, `${scale} ${style}: two parts`);
    const f = box(r.split!.front), b = box(r.split!.rear);
    // The front ends at the gap, its arms reaching back over the chassis; the chassis starts at the cut.
    assert.ok(Math.abs(f.hi[0] - (p.along + p.armLen)) < 0.05, 'the arms reach back armLen behind the cut');
    assert.ok(Math.abs(b.lo[0] - p.along) < 0.05, 'the chassis starts at the cut');
    assert.ok(r.notes.some((n) => n.ok && n.title.startsWith(`Wheelbase ${(d.car.wheelbase - p.gap).toFixed(1)} to`)), 'it says how far it slides');
    // The two parts do not overlap, and the whole is both together.
    assert.ok(Math.abs(r.chassis.volume! - r.split!.front.volume! - r.split!.rear.volume!) < 0.5);
  }
});

test('how far it slides follows the gap, the slots and the holes', () => {
  const d = newDesign('1/24');
  find(d.chassis, 'frontEnd')!.enabled = true;
  const fe = frontEnd(d)!, p = fe.p;
  assert.equal(fe.shorter, p.gap, 'back until it meets the chassis');
  // One screw travels slotLen − slotW in its slot, plus the holes' spread.
  // The holes start centred under the slots: forward, a screw travels half its slot plus half the holes' spread.
  assert.ok(Math.abs(fe.longer - (p.slotLen - p.slotW + (p.holes - 1) * p.pitch) / 2) < 1e-6);
  assert.ok(fe.fits && !fe.steps);
  // Holes further apart than a slot is long leave steps.
  p.holeFrom = 2; p.pitch = 25;
  assert.ok(frontEnd(d)!.steps);
  // Holes the slots cannot reach at this wheelbase fail.
  p.pitch = 8; p.holeFrom = 60;
  assert.equal(frontEnd(d)!.fits, false);
  assert.ok(fails(engine.build(d)).some((t: string) => /No screw hole lines up/.test(t)));
});

test('it warns when the cut, the arms or the screws are wrong', () => {
  const d = newDesign('1/24'), p = find(d.chassis, 'frontEnd')!.params;
  find(d.chassis, 'frontEnd')!.enabled = true;
  p.along = 3;
  assert.ok(fails(engine.build(d)).some((t: string) => /cut runs through the front axle mounts/.test(t)));
  p.along = 12; p.slotW = 1.5;
  assert.ok(fails(engine.build(d)).some((t: string) => /slots are too narrow/.test(t)));
  p.slotW = 2.2; p.armLen = 70;
  assert.ok(fails(engine.build(d)).some((t: string) => /arms reach the pod opening|run into something/.test(t)));
  // With a split as well, the split is left out.
  p.armLen = 28;
  find(d.chassis, 'split')!.enabled = true;
  const r = engine.build(d);
  assert.ok(r.notes.some((n) => n.title === 'Not split' && n.soft));
  assert.ok(Math.abs(box(r.split!.front).hi[0] - (p.along + p.armLen)) < 0.05, 'the parts are the front end\'s');
});

test('with the motor mount built in, the chassis behind the front carries it', () => {
  const d = newDesign('1/24');
  find(d.pod, 'base')!.params.builtIn = true;
  find(d.chassis, 'frontEnd')!.enabled = true;
  const r = engine.build(d);
  assert.deepEqual(fails(r), []);
  assert.ok(r.split && box(r.split.rear).hi[2] > 8, 'the rear part has the motor mount');
});

test('the front end is kept in the file, and stays at the front when the wheelbase changes', () => {
  const d = newDesign('1/24'), p = find(d.chassis, 'frontEnd')!.params;
  find(d.chassis, 'frontEnd')!.enabled = true;
  p.armW = 8.5; p.holes = 4;
  const back = cleanDesign(JSON.parse(JSON.stringify(d))), q = find(back.chassis, 'frontEnd')!;
  assert.equal(q.enabled, true);
  assert.equal(q.params.armW, 8.5);
  assert.equal(q.params.holes, 4);
  const old = JSON.parse(JSON.stringify(d));
  old.chassis.features = old.chassis.features.filter((f: { type: string }) => f.type !== 'frontEnd');
  assert.equal(find(cleanDesign(old).chassis, 'frontEnd')!.enabled, false, 'an older file gets it switched off');
  const along = p.along;
  moveRear(d, d.car.wheelbase, d.car.wheelbase + 10);
  assert.equal(find(d.chassis, 'frontEnd')!.params.along, along);
});
