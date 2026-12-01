// 1/64 (HO): the scale's starting sizes, its rules, the pickup shoes, the guide pin and the magnets over the rails.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, cleanDesign, find, checks, summary, partsLayout, frontAxleD, SCALES, HO_MIN_WHEELBASE } from '../src/model.ts';
import { MOTORS, GEARS, BEARINGS, GUIDES, RULESETS } from '../src/components.ts';
import { cleanItem } from '../src/library-core.ts';
import { cleanPart } from '../src/model.ts';
import type { Check, Feature } from '../src/model.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
type BuildOut = ReturnType<typeof engine.build>;
// A 1/64 chassis is built in one part, with the motor mount built in: that build gives its volume.
type OnePart = Extract<BuildOut, { volume: number }>;
const hard = (notes: Check[]) => notes.filter((n) => !n.ok && !n.soft).map((n) => n.title);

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
  assert.equal(find(d.chassis, 'guide')!.params.guide, 'pin');
  assert.equal(find(d.pod, 'uprights')!.params.bearing, 'ho116');
  assert.ok(find(d.pod, 'base')!.params.builtIn, 'one part, the motor mount built in');
  assert.equal(d.printer.nozzle, 0.25);
  assert.ok(MOTORS.n20 && MOTORS.n30 && BEARINGS.ho116 && BEARINGS.ho116b && GUIDES.pin && RULESETS.hopra64);
  assert.ok(GEARS.inline.some((g) => g.id === 'ho-in-23-7'));
  // Shoes on the rails, two magnets over them, clip tabs instead of body posts.
  const shoes = find(d.chassis, 'shoes')!;
  assert.ok(shoes.enabled);
  assert.equal(shoes.params.side, d.track.rail);
  const magnets = d.chassis.features.filter((f) => f.type === 'holder');
  assert.equal(magnets.length, 1);
  assert.equal(magnets[0].params.side, d.track.rail);
  assert.ok(magnets[0].params.mirror);
  assert.equal(find(d.chassis, 'bodyMounts')!.enabled, false);
  assert.equal(d.chassis.features.filter((f) => f.type === 'tab').length, 2);
  // Other scales keep no shoes, and no length limit.
  assert.equal(find(newDesign('1/32').chassis, 'shoes')!.enabled, false);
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
  const d = newDesign('1/64'), withShoes = (engine.build(d) as OnePart).volume ?? null;
  const bare = structuredClone(d);
  find(bare.chassis, 'shoes')!.enabled = false;
  const a = engine.build(d), b = engine.build(bare);
  const vol = (o: BuildOut) => (o as OnePart).volume;
  assert.ok(Number.isFinite(vol(a)) && Number.isFinite(vol(b)));
  assert.notEqual(vol(a), vol(b), 'the shoes change the chassis');
  assert.ok(withShoes === null || Number.isFinite(withShoes));
  // The 3D and top views show them on the rails.
  const lay = partsLayout(d);
  assert.equal(lay.shoes!.length, 2);
  assert.deepEqual(lay.shoes!.map((s) => s.y), [d.track.rail, -d.track.rail]);
  assert.equal(partsLayout(bare).shoes!.length, 0);
  // A track with its rails further out.
  const wide = structuredClone(d);
  wide.track.rail = 6;
  assert.ok(engine.build(wide).notes.some((n) => n.title === 'The pickup shoes are off the rails' && n.soft));
  const into = structuredClone(d);
  find(into.chassis, 'shoes')!.params.side = 1;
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
  old.chassis.features = old.chassis.features.filter((f: Feature) => f.type !== 'shoes');
  const d = cleanDesign(old);
  assert.ok(d.track.rail > 0);
  assert.equal(d.car.frontAxleD, 0);
  assert.equal(d.rules.maxLength, 0);
  assert.equal(find(d.chassis, 'shoes')!.enabled, false);
});

test('a 1/64 chassis is kept as 1/64 in the library', () => {
  const d = newDesign('1/64');
  const item = cleanItem({ kind: 'chassis', name: 'HO', scale: '1/64', data: { car: d.car, rules: d.rules, features: d.chassis.features } }, cleanPart);
  assert.equal(item.scale, '1/64');
});

test('the car\'s height without its body is held to the rule set\'s limit', () => {
  const d = newDesign('1/64');
  assert.equal(d.rules.maxHeight, 19);
  const note = engine.build(d).notes.find((n) => n.title.startsWith('Height'));
  assert.ok(note?.ok, note?.title);
  const high = Number(note.title.match(/[\d.]+/)![0]);
  assert.ok(high >= d.car.rear.tyreD && high < 19, `${high}`);
  d.rules.maxHeight = 8;
  assert.ok(hard(engine.build(d).notes).some((t: string) => t.startsWith('Height')));
  assert.ok(!engine.build(newDesign('1/32')).notes.some((n) => n.title.startsWith('Height')), 'no limit unless set');
});

test('traction magnets are counted against the rule set, and neodymium is flagged at 1/64', () => {
  const d = newDesign('1/64');
  assert.equal(d.rules.maxMagnets, 2);
  assert.ok(checks(d).find((n) => n.title === '2 traction magnets')?.ok);
  const more = structuredClone(d), extra = structuredClone(more.chassis.features.find((f) => f.type === 'holder')!);
  extra.id = 'extra'; extra.params.along = 30; extra.params.mirror = false;
  more.chassis.features.push(extra);
  assert.ok(checks(more).some((n) => n.title === '3 traction magnets' && !n.ok));
  // A weight is not a magnet.
  extra.params.what = 'weight';
  assert.ok(checks(more).find((n) => n.title === '2 traction magnets')?.ok);
  const neo = structuredClone(d);
  neo.chassis.features.find((f) => f.type === 'holder')!.params.what = 'neo';
  assert.ok(checks(neo).some((n) => n.title === 'Neodymium magnets' && n.soft));
  assert.equal(cleanDesign(JSON.parse(JSON.stringify(neo))).chassis.features.find((f) => f.type === 'holder')!.params.what, 'neo');
});

test('axle holes can be printed small, to drill to size', () => {
  const d = newDesign('1/64'), exact = engine.build(d) as OnePart;
  const small = structuredClone(d);
  small.car.drillUnder = 0.2;
  const out = engine.build(small) as OnePart;
  assert.ok(out.volume > exact.volume, 'less taken out for the holes');
  assert.ok(out.notes.some((n) => n.title === 'Axle holes printed 0.2 mm small' && n.soft));
  assert.equal(cleanDesign(JSON.parse(JSON.stringify(small))).car.drillUnder, 0.2);
});

test('with pickup shoes the underside has to pass over the rails', () => {
  const d = newDesign('1/64');
  assert.ok(checks(d).find((n) => n.title.endsWith('over the rails'))?.ok);
  d.track.railH = 0.7;
  assert.ok(checks(d).some((n) => n.title.endsWith('over the rails') && !n.ok));
  assert.ok(!checks(newDesign('1/32')).some((n) => n.title.endsWith('over the rails')), 'only with shoes');
});
