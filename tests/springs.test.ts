import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, newShape, find, checks, cleanDesign, decodeProject, encodeProject, fileVersion, gearsFor, gearOf, meshCentre, podSideways, podLayout, type Design, type Scale, type Check } from '../src/model.ts';
import { newRally } from '../src/rally.ts';
import { coilRate, coilSolid, magnetPush, podSprings, shockRoom, shockShape, stripRate, toShocks, fromShocks, type PodSpringParams } from '../src/springs.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
type Tri = { positions: Float32Array; indices: Uint32Array };
type Built = { print: { chassis: Tri; pod: Tri }; extras: { name: string; mesh: Tri; own?: boolean }[]; notes: Check[] };
const build = (d: Design) => engine.build(d) as unknown as Built;
const solidOf = (m: Tri) => new wasm.Manifold(new wasm.Mesh({ numProp: 3, vertProperties: Float32Array.from(m.positions), triVerts: Uint32Array.from(m.indices) }));
const faults = (d: Design, b = build(d)) => [...b.notes, ...checks(d)].filter((n) => !n.ok && !/test-fit/.test(n.title) && !(d.scale === '1/24' && d.drivetrain.layout === 'sidewinder' && /solder tab|motor runs into the rear axle/.test(n.title))).map((n) => n.title);
const part = (b: Built, name: string) => solidOf(b.extras.find((e) => e.name === name)!.mesh);
const car = (scale: Scale, layout = 'inline') => {
  const d = newDesign(scale);
  if (layout !== 'inline') { d.drivetrain.layout = layout as 'sidewinder'; d.drivetrain.gear = gearsFor(d)[0].id; d.drivetrain.centre = meshCentre(gearOf(d), d.drivetrain.layout); find(d.pod, 'base')!.params.sideways = podSideways(d); }
  return d;
};
const sprung = (d: Design, p: Partial<PodSpringParams> = {}) => { const f = find(d.chassis, 'podSprings')!; f.enabled = true; Object.assign(f.params, p); return d; };
const shocks = (d: Design) => { toShocks(d); return d; };

test('coil springs, strips and magnets against known answers', () => {
  // 0.5 wire, 5 across the middle of the wire, 5 turns: 79000 x 0.0625 / (8 x 125 x 5) = 0.9875 N/mm.
  assert.ok(Math.abs(coilRate(0.5, 5.5, 5) * 0.00981 - 0.9875) < 1e-6);
  assert.equal(coilSolid(0.5, 5), 3.5);
  assert.ok(Math.abs(stripRate(15, 5, 0.8, 2100) - 40.6) < 0.5);
  // The strip in the flex test: twice as long is eight times as soft.
  assert.ok(Math.abs(stripRate(10, 5, 1, 2100) / stripRate(20, 5, 1, 2100) - 8) < 1e-9);
  // Slot.it's size, calculated three ways: 231, 121 and 70 g.
  for (const [gap, g] of [[1, 231], [2, 121], [3, 70]]) assert.ok(Math.abs(magnetPush(6, 1.5, gap) - g) < 0.05 * g, `${gap}: ${magnetPush(6, 1.5, gap)}`);
  assert.ok(magnetPush(4, 1, 2.5) < 40);
});

test('the pod stops where it is set: at the sleeve', () => {
  for (const travel of [0.5, 1, 1.6]) {
    const d = sprung(car('1/32'), { spTravel: travel }), b = build(d), pod = solidOf(b.print.pod), s = part(b, 'pod sleeves');
    assert.ok(pod.intersect(s).volume() < 0.02, 'free at rest');
    assert.ok(pod.translate([0, 0, travel - 0.05]).intersect(s).volume() < 0.05, 'free just before');
    assert.ok(pod.translate([0, 0, travel + 0.08]).intersect(s).volume() > 0.05, 'stopped just past it');
  }
});

test('a printed spring: thin, free on three sides, and its stop leaves the travel', () => {
  const d = sprung(car('1/32'), { spFront: 'strip' }), b = build(d), p = podSprings(d)!, c = solidOf(b.print.chassis), [x, y] = podLayout(d).points[0], z0 = d.car.clearance;
  const at = (px: number, py: number) => { const q = c.intersect(wasm.Manifold.cylinder(20, 0.15, 0.15).translate([px, py, 0])); return q.isEmpty() ? 0 : q.boundingBox().max[2] - z0; };
  assert.ok(Math.abs(at(x - 10, y) - p.stT) < 0.02);
  for (const s of [1, -1]) assert.equal(at(x - 10, y + s * (p.stW / 2 + p.stSlot / 2)), 0, 'a slot beside it');
  assert.ok(at(x - p.stL - 1.5, y) > 1.4, 'its root is in the plate');
  const stop = part(b, 'spring stops');
  assert.ok(stop.intersect(c).volume() < 0.05);
});

test('the axle runs free in its towers from all the way down to all the way up', () => {
  for (const d of [shocks(car('1/32')), shocks(car('1/24')), shocks(newRally('r32r')), shocks(newRally('r24r')), shocks(newRally('r32t'))]) {
    const b = build(d), q = shockShape(d), p = q.p, c = solidOf(b.print.chassis), caps = part(b, 'shock caps'), bar = (z: number, r: number) => wasm.Manifold.cylinder(p.spread + p.bThick, r, r, 48, true).rotate([90, 0, 0]).translate([p.along, 0, z]);
    assert.deepEqual(faults(d, b), []);
    for (const z of [q.floor + 0.02, q.zc, q.zc + p.shRise - 0.02]) { const a = bar(z, d.car.axleD / 2); assert.ok(c.intersect(a).volume() < 0.05, `${d.scale} ${z}`); assert.ok(caps.intersect(a).volume() < 0.05); }
    assert.ok(caps.intersect(c).volume() < 0.1);
    // The saddles meet the caps when the axle is all the way up, and not before.
    const s = part(b, 'shock saddles');
    assert.ok(s.translate([0, 0, p.shRise - 0.05]).intersect(caps).volume() < 0.05);
    assert.ok(s.translate([0, 0, p.shRise + 0.1]).intersect(caps).volume() > 0.05);
  }
});

test('what cannot work is said', () => {
  const cases: [string, Partial<PodSpringParams>, RegExp][] = [
    ['too short', { spFree: 3 }, /do not press/], ['squashed', { spRoom: 2.8, spTravel: 1.5 }, /squashed solid/], ['too narrow', { spOD: 4.4 }, /do not fit round/], ['weak', { spLoad: 200 }, /sags/],
    ['bent', { spFront: 'strip', stL: 10 }, /bend too far/], ['close', { spFront: 'magnet', mgGap: 1 }, /touch before the stop/], ['strong', { spFront: 'magnet', mgD: 6, mgT: 1.5 }, /press .* on the pod/], ['no stop', { spWide: 3.6 }, /no stop/],
  ];
  for (const [name, p, title] of cases) assert.ok(checks(sprung(car('1/32'), p)).some((n) => !n.ok && title.test(n.title)), name);
  const low = sprung(car('1/32'), { spTravel: 2 });
  assert.ok(checks(low).some((n) => /off the track/.test(n.title)));
  const s = shocks(car('1/32')), fa = find(s.chassis, 'frontAxle')!.params;
  assert.ok(shockRoom(s).guide < 0.5 && shockRoom(s).nose > 1);
  fa.shRise = 3;
  assert.ok(checks(s).some((n) => /nose touches/.test(n.title)));
  Object.assign(fa, { shRise: 0.8, shFree: 2.5 });
  assert.ok(checks(s).some((n) => /squashed/.test(n.title)));
  const r = sprung(car('1/32'), { spFront: 'strip' }), rib = newShape('rib', r);
  rib.params.points = [[12, 10], [22, 10]];
  r.chassis.features.push(rib);
  assert.ok(faults(r).includes('Something stands on a printed spring'));
});

test('what the review found: parts that meet, holes that do not hold, and switching back', () => {
  const has = (d: Design, re: RegExp, name: string) => assert.ok(faults(d).some((t) => re.test(t)), `${name}: ${faults(d).join('; ')}`);
  const split = sprung(car('1/32'));
  find(split.chassis, 'split')!.enabled = true;
  has(split, /left out/, 'split');
  const plate = sprung(car('1/32'));
  find(plate.chassis, 'bodyPlate')!.enabled = true;
  has(plate, /into the body plate/, 'body plate');
  has(sprung(car('1/32'), { spFront: 'magnet', mgY: 20 }), /not over the pod/, 'magnets beside the pod');
  has(sprung(car('1/32'), { spFront: 'none', spRear: 'none' }), /Nothing is sprung/, 'nothing');
  has(sprung(car('1/32'), { spFront: 'strip', stL: 10, stT: 0.5, spTravel: 0.5 }), /does not move free|run into/, 'short strips');
  const big = sprung(car('1/32'));
  find(big.chassis, 'podMounts')!.params.hole = 2.4;
  has(big, /nothing to bite in/, 'a wide hole');
  const post = shocks(car('1/32')), sp = find(post.chassis, 'frontAxle')!.params;
  find(post.chassis, 'bodyMounts')!.params.height = 14;
  find(post.chassis, 'bodyMounts')!.params.posts = [{ along: -7, side: sp.spread / 2 - 1 }];
  has(post, /shock caps run into the chassis/, 'a tall mount');
  const wide = shocks(car('1/32'));
  Object.assign(find(wide.chassis, 'frontAxle')!.params, { shOD: 6, shWire: 0.35, shFree: 6 });
  has(wide, /wider than the slots/, 'a wide spring');
  const shim = shocks(car('1/32'));
  find(shim.chassis, 'frontAxle')!.params.shShim = 3;
  has(shim, /shims are thicker/, 'shims');
  const low = shocks(car('1/32')), was = shockRoom(low).nose;
  find(low.chassis, 'frontAxle')!.params.raise = 1;
  assert.ok(shockRoom(low).nose < was - 0.9);
  // On and off again: the front axle as it was.
  for (const make of [() => car('1/32'), () => car('1/24'), () => newRally('r32r')]) {
    const d = make(), a = structuredClone(find(d.chassis, 'frontAxle')!.params);
    toShocks(d);
    fromShocks(d);
    const b = find(d.chassis, 'frontAxle')!.params;
    for (const k of ['mount', 'spread', 'bThick', 'flange', 'seat', 'wall'] as const) assert.equal(b[k], a[k], k);
  }
});

test('raised mounts: the lugs over printed springs still rest on the plate', () => {
  const d = sprung(car('1/32'), { spFront: 'strip' });
  find(d.chassis, 'podMounts')!.params.padH = 1.5;
  const b = build(d), c = solidOf(b.print.chassis);
  assert.ok(solidOf(b.print.pod).translate([0, 0, -0.1]).intersect(c).volume() > 0.5);
});

test('loose parts are exported flat on the bed, each by itself', () => {
  for (const d of [shocks(car('1/32')), sprung(car('1/32'), { spFront: 'strip' }), sprung(car('1/32'), { spFront: 'magnet' })]) for (const e of (build(d) as unknown as { extras: { name: string; own?: boolean; print?: Tri }[] }).extras) if (/shock|sleeves|stops|bridge/.test(e.name) && !e.own) {
    for (const q of solidOf(e.print!).decompose()) { assert.ok(Math.abs(q.boundingBox().min[2]) < 0.01, e.name); assert.ok(q.slice(0.1).area() > 4, `${e.name} stands on its flat side`); }
  }
});

test('files: version 5, and older designs keep their plain mounts', () => {
  const plain = newDesign('1/32'), a = sprung(car('1/32')), b = shocks(car('1/32'));
  assert.deepEqual([fileVersion(plain), fileVersion(a), fileVersion(b)], [1, 5, 5]);
  for (const d of [a, b]) for (const k of ['podSprings', 'frontAxle'] as const) assert.deepEqual(find(cleanDesign(decodeProject(encodeProject(d))).chassis, k)!.params, find(d.chassis, k)!.params);
  const old = JSON.parse(encodeProject(plain));
  old.chassis.features = old.chassis.features.filter((f: { type: string }) => f.type !== 'podSprings');
  const q = decodeProject(JSON.stringify(old));
  assert.equal(find(q.chassis, 'podSprings')!.enabled, false);
  const raw = JSON.parse(encodeProject(a)), p = raw.chassis.features.find((f: { type: string }) => f.type === 'podSprings').params;
  Object.assign(p, { spFront: '<b>', spTravel: 1e9, spWire: 'x' });
  const z = find(decodeProject(JSON.stringify(raw)).chassis, 'podSprings')!.params;
  assert.deepEqual([z.spFront, z.spTravel, z.spWire], ['coil', 5, 0.3]);
});
