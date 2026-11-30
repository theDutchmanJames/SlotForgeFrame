// 1/64 (HO): the scale's starting sizes, its rules, the pickup shoes, the guide pin and the magnets over the rails.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.js';
import { newDesign, cleanDesign, find, checks, summary, partsLayout, frontAxleD, SCALES, HO_MIN_WHEELBASE } from '../src/model.js';
import { MOTORS, GEARS, BEARINGS, GUIDES, RULESETS } from '../src/components.js';
import { cleanItem } from '../src/library-core.js';
import { cleanPart } from '../src/model.js';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
const hard = (notes) => notes.filter((n) => !n.ok && !n.soft).map((n) => n.title);

test('a new 1/64 chassis starts with HO sizes, parts and rules', () => {
  assert.ok(SCALES.includes('1/64'));
  const d = newDesign('1/64');
  assert.equal(d.car.wheelbase, 38.1);
  assert.equal(d.car.axleD, 1.59);
  assert.equal(frontAxleD(d), 1.2, 'a thinner front axle');
  assert.equal(frontAxleD(newDesign('1/32')), newDesign('1/32').car.axleD, 'at 1/32 the front axle is the rear one');
  assert.deepEqual([d.rules.maxWidth, d.rules.maxLength], [33.3, 76.2]);
  assert.equal(d.drivetrain.motor, 'n20');
  assert.equal(d.drivetrain.gear, 'ho-in-25-7');
  assert.equal(find(d.chassis, 'guide').params.guide, 'pin');
  assert.equal(find(d.pod, 'uprights').params.bearing, 'ho116');
  assert.ok(find(d.pod, 'base').params.builtIn, 'one part, the motor mount built in');
  assert.equal(d.printer.nozzle, 0.25);
  assert.ok(MOTORS.n20 && MOTORS.n30 && BEARINGS.ho116 && BEARINGS.ho116b && GUIDES.pin && RULESETS.hopra64);
  assert.ok(GEARS.inline.some((g) => g.id === 'ho-in-23-7'));
  // Shoes on the rails, two magnets over them, clip tabs instead of body posts.
  const shoes = find(d.chassis, 'shoes');
  assert.ok(shoes.enabled);
  assert.equal(shoes.params.side, d.track.rail);
  const magnets = d.chassis.features.filter((f) => f.type === 'holder');
  assert.equal(magnets.length, 1);
  assert.equal(magnets[0].params.side, d.track.rail);
  assert.ok(magnets[0].params.mirror);
  assert.equal(find(d.chassis, 'bodyMounts').enabled, false);
  assert.equal(d.chassis.features.filter((f) => f.type === 'tab').length, 2);
  // Other scales keep no shoes, and no length limit.
  assert.equal(find(newDesign('1/32').chassis, 'shoes').enabled, false);
  assert.equal(newDesign('1/32').rules.maxLength, 0);
});

test('the 1/64 chassis builds as one part that passes its checks and the rules', () => {
  const d = newDesign('1/64'), out = engine.build(d);
  assert.deepEqual(hard(out.notes), []);
  assert.deepEqual(hard(checks(d)), []);
  assert.equal(out.pod, null, 'no separate pod');
  const s = summary(d);
  assert.ok(s.width <= 33.3 && s.length <= 76.2, `${s.width} × ${s.length}`);
  // It goes through a file and comes back the same.
  const back = cleanDesign(JSON.parse(JSON.stringify(d)));
  assert.equal(back.scale, '1/64');
  assert.deepEqual(back.track, d.track);
  assert.equal(back.car.frontAxleD, 1.2);
  assert.deepEqual(back.chassis.features.map((f) => f.type), d.chassis.features.map((f) => f.type));
});

test('pickup shoes cut their recess, window, spring pocket and lead hole, and say when they are off the rails', () => {
  const d = newDesign('1/64'), withShoes = engine.build(d).volume ?? null;
  const bare = structuredClone(d);
  find(bare.chassis, 'shoes').enabled = false;
  const a = engine.build(d), b = engine.build(bare);
  const vol = (o) => o.volume;
  assert.ok(Number.isFinite(vol(a)) && Number.isFinite(vol(b)));
  assert.notEqual(vol(a), vol(b), 'the shoes change the chassis');
  assert.ok(withShoes === null || Number.isFinite(withShoes));
  // The 3D and top views show them on the rails.
  const lay = partsLayout(d);
  assert.equal(lay.shoes.length, 2);
  assert.deepEqual(lay.shoes.map((s) => s.y), [d.track.rail, -d.track.rail]);
  assert.equal(partsLayout(bare).shoes.length, 0);
  // A track with its rails further out.
  const wide = structuredClone(d);
  wide.track.rail = 6;
  assert.ok(engine.build(wide).notes.some((n) => n.title === 'The pickup shoes are off the rails' && n.soft));
  const into = structuredClone(d);
  find(into.chassis, 'shoes').params.side = 1;
  assert.ok(hard(engine.build(into).notes).includes('The pickup shoes run into each other'));
});

test('a length limit and HO\'s shortest wheelbase are checked', () => {
  const d = newDesign('1/64');
  d.rules.maxLength = 50;
  assert.ok(checks(d).some((n) => n.title.startsWith('Length') && !n.ok));
  const short = newDesign('1/64');
  short.car.wheelbase = 30;
  assert.ok(checks(short).some((n) => n.title.startsWith('Wheelbase') && !n.ok), `under ${HO_MIN_WHEELBASE}`);
  const coarse = newDesign('1/64');
  coarse.printer.nozzle = 0.4;
  assert.ok(checks(coarse).some((n) => n.title === 'A finer nozzle suits 1/64' && n.soft));
  assert.ok(!checks(newDesign('1/32')).some((n) => n.title.startsWith('Length')), 'no length limit unless set');
});

test('files from before 1/64 get a track, no front axle of their own and no length limit', () => {
  const old = JSON.parse(JSON.stringify(newDesign('1/32')));
  delete old.track; delete old.rules.maxLength; delete old.car.frontAxleD;
  old.chassis.features = old.chassis.features.filter((f) => f.type !== 'shoes');
  const d = cleanDesign(old);
  assert.ok(d.track.rail > 0);
  assert.equal(d.car.frontAxleD, 0);
  assert.equal(d.rules.maxLength, 0);
  assert.equal(find(d.chassis, 'shoes').enabled, false);
});

test('a 1/64 chassis is kept as 1/64 in the library', () => {
  const d = newDesign('1/64');
  const item = cleanItem({ kind: 'chassis', name: 'HO', scale: '1/64', data: { car: d.car, rules: d.rules, features: d.chassis.features } }, cleanPart);
  assert.equal(item.scale, '1/64');
});
