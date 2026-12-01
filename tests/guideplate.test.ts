// The guide plate: the guide in a slotted plate of its own that slides along the chassis.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, find, guidePlate, cleanDesign, summary } from '../src/model.ts';
import type { Check, Design, Scale, FillParams } from '../src/model.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
// A two-part design's build, the kind that carries extras (a one-piece build has none).
type Parted = Extract<ReturnType<typeof engine.build>, { extras: unknown }>;
const build = (d: Design) => engine.build(d) as Parted;
const fails = (r: { notes: Check[] }) => r.notes.filter((n) => !n.ok && !n.soft).map((n) => n.title);
// The body mount on the centre line ahead of the axle stands where the plate lies: moved out to the sides.
const plated = (scale: Scale) => {
  const d = newDesign(scale);
  find(d.chassis, 'guide')!.params.holds = 'plate';
  find(d.chassis, 'bodyMounts')!.params.posts[0]!.side = scale === '1/24' ? 14 : 11;
  return d;
};

test('a guide plate builds at both scales, in every fill, and is exported as a part of its own', () => {
  for (const scale of ['1/32', '1/24'] as Scale[]) for (const style of ['frame', 'closed', 'lattice'] as FillParams['style'][]) {
    const d = plated(scale);
    find(d.chassis, 'fill')!.params.style = style;
    const r = build(d), gp = guidePlate(d)!;
    assert.deepEqual(fails(r), [], `${scale} ${style}`);
    assert.equal(r.extras.length, 1);
    assert.equal(r.extras[0]!.name, 'guide plate');
    // As long as asked for, as thick as asked for: from round the guide's hole to its square rear end.
    assert.ok(Math.abs(r.extras[0]!.mesh.volume! - (gp.p.plateL - gp.p.plateW / 2) * gp.p.plateW * gp.p.plateT) < gp.p.plateW * gp.p.plateL * gp.p.plateT * 0.25);
    assert.ok(r.notes.some((n) => n.ok && /^The guide slides .* back and .* forward$/.test(n.title)), 'it says how far the guide slides');
  }
});

test('how far the guide slides follows the slot and the holes', () => {
  const d = plated('1/24'), gp = guidePlate(d)!, p = gp.p;
  assert.ok(gp.fits && !gp.steps);
  const travel = p.plateSlot - p.plateSlotW + (p.plateHoles - 1) * p.platePitch;
  assert.ok(Math.abs(gp.back - travel / 2) < 1e-6 && Math.abs(gp.forward - travel / 2) < 1e-6, 'the holes start centred under the slot');
  p.plateHoleFrom = 40;
  assert.equal(guidePlate(d)!.fits, false);
  assert.ok(fails(engine.build(d)).some((t: string) => /No screw hole lines up with the guide plate/.test(t)));
});

test('it warns when the plate sits on something, its slot is narrow, or its holes are off the chassis', () => {
  const d = newDesign('1/24'), p = find(d.chassis, 'guide')!.params;
  p.holds = 'plate';
  assert.ok(fails(engine.build(d)).some((t: string) => t === 'The guide plate sits on something'), 'the centre body mount stands in its way');
  find(d.chassis, 'bodyMounts')!.params.posts[0]!.side = 14;
  p.plateSlotW = 1.6;
  assert.ok(fails(engine.build(d)).some((t: string) => /slot is too narrow/.test(t)));
  p.plateSlotW = 2.2; p.along = -36; p.plateHoleFrom = -12;
  assert.ok(fails(engine.build(d)).some((t: string) => /screw hole is off the chassis|No screw hole/.test(t)));
});

test('a boss as before, and the plate kept in the file', () => {
  const d = newDesign('1/24');
  assert.equal(guidePlate(d), null);
  assert.equal(build(d).extras.length, 0);
  const e = plated('1/24'), p = find(e.chassis, 'guide')!.params;
  p.plateL = 20; p.plateHoles = 2;
  const back = find(cleanDesign(JSON.parse(JSON.stringify(e))).chassis, 'guide')!.params;
  assert.equal(back.holds, 'plate');
  assert.equal(back.plateL, 20);
  assert.equal(back.plateHoles, 2);
  assert.equal(find(cleanDesign({ ...JSON.parse(JSON.stringify(e)), chassis: { features: [{ type: 'guide', params: { holds: 'glue' } }] } }).chassis, 'guide')!.params.holds, 'boss');
  // The guide lead is where the guide is now.
  assert.ok(Math.abs(summary(e).guideLead! - (e.car.wheelbase - p.along)) < 1e-9);
});

test('a guide plate on a sliding front end goes with the front', () => {
  const d = plated('1/24');
  find(d.chassis, 'frontEnd')!.enabled = true;
  const r = build(d);
  assert.deepEqual(fails(r), []);
  assert.ok(r.split && r.extras.length === 1);
});
