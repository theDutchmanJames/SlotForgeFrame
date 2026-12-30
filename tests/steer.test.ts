import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, newShape, find, checks, cleanDesign, decodeProject, encodeProject, fileVersion, type Design, type FrontAxleParams, type Scale, type Check } from '../src/model.ts';
import { newRally } from '../src/rally.ts';
import type { AreaInfo } from '../src/plate-areas.ts';
import { fromShocks, toSteer } from '../src/springs.ts';
import { TIGHTEST, curveAngles, steerBlocked, steerError, steerPoints, steerShape, wheelAngle } from '../src/steer.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
type Tri = { positions: Float32Array; indices: Uint32Array; volume?: number };
type Built = { print: { chassis: Tri; pod: Tri }; extras: { name: string; mesh: Tri; own?: boolean; print?: Tri }[]; notes: Check[]; top: { areas: AreaInfo } };
const build = (d: Design) => engine.build(d) as unknown as Built;
const solidOf = (m: Tri) => new wasm.Manifold(new wasm.Mesh({ numProp: 3, vertProperties: Float32Array.from(m.positions), triVerts: Uint32Array.from(m.indices) }));
const pieces = (m: Tri) => solidOf(m).decompose().filter((q) => q.volume() > 0.05).length;
const faults = (d: Design, b = build(d)) => [...b.notes, ...checks(d)].filter((n) => !n.ok && !/test-fit/.test(n.title)).map((n) => n.title);
const steerCar = (scale: Scale) => { const d = newDesign(scale); toSteer(d); return d; };

test('steering: the wheels follow the curves, the inner one more', () => {
  for (const scale of ['1/32', '1/24'] as Scale[]) {
    const d = steerCar(scale), p = find(d.chassis, 'frontAxle')!.params, gx = find(d.chassis, 'guide')!.params.along;
    assert.ok(steerError(d) < 2.5, `${scale}: ${steerError(d)}`);
    for (const R of [TIGHTEST, 300, 525]) {
      const a = curveAngles(d, R);
      assert.ok(a.inner > a.outer && a.guide > a.outer);
      // The car turns about a point on its rear axle's line, R from the slot measured at the guide.
      const y = Math.sqrt(R * R - (d.car.wheelbase - gx) ** 2);
      assert.ok(Math.abs(Math.tan((a.guide * Math.PI) / 180) - (d.car.wheelbase - gx) / y) < 1e-9);
      assert.ok(wheelAngle(p, gx, a.guide, -1) > 0 && Math.abs(wheelAngle(p, gx, a.guide, -1) + wheelAngle(p, gx, -a.guide, 1)) < 1e-6, 'the same both ways');
    }
    // The rods keep their length.
    const long = (g: number) => { const q = steerPoints(d, g, 1); return Math.hypot(q.pin[0] - q.joint[0], q.pin[1] - q.joint[1]); };
    for (const g of [-p.stMax, -10, 20, p.stMax]) assert.ok(Math.abs(long(g) - long(0)) < 0.01);
  }
});

for (const scale of ['1/32', '1/24'] as Scale[]) test(`${scale} steering: whole and free in every filling, and back again`, () => {
  for (const style of ['frame', 'closed'] as const) {
    const d = newDesign(scale), was = structuredClone(find(d.chassis, 'frontAxle')!.params);
    find(d.chassis, 'fill')!.params.style = style;
    toSteer(d);
    const b = build(d);
    assert.deepEqual(faults(d, b), [], style);
    assert.equal(pieces(b.print.chassis), 1);
    const k = b.extras.find((e) => e.name === 'steering knuckles')!;
    assert.equal(pieces(k.mesh), 2);
    for (const q of solidOf(k.print!).decompose()) assert.ok(Math.abs(q.boundingBox().min[2]) < 0.01);
    assert.ok(b.extras.find((e) => e.name === 'steering rods and pins')!.own);
    assert.equal(fileVersion(d), 5);
    assert.deepEqual(find(cleanDesign(decodeProject(encodeProject(d))).chassis, 'frontAxle')!.params, find(d.chassis, 'frontAxle')!.params);
    fromShocks(d);
    for (const key of ['mount', 'spread', 'bThick', 'flange'] as const) assert.equal(find(d.chassis, 'frontAxle')!.params[key], was[key]);
  }
});

test('steering: what does not go with it, and what is wrong, is said', () => {
  assert.ok(steerBlocked(newRally('r32r')).length >= 2);
  const arm = steerCar('1/32');
  find(arm.chassis, 'guide')!.params.holds = 'arm';
  assert.ok(faults(arm).some((t) => /left out, so nothing holds/.test(t)));
  const cases: [Partial<FrontAxleParams>, RegExp][] = [
    [{ kpY: 20 }, /too close to the tyres/], [{ kpAhead: 1.6 }, /into the stub axles/], [{ gpBack: 3.5 }, /too close to its boss/], [{ stMax: 20 }, /cannot turn far enough/], [{ armL: 5 }, /arms are too short|lock/],
  ];
  for (const [p, re] of cases) { const d = steerCar('1/32'); Object.assign(find(d.chassis, 'frontAxle')!.params, p); assert.ok(checks(d).some((n) => !n.ok && re.test(n.title)), String(re)); }
  const d = steerCar('1/32');
  find(d.chassis, 'bodyMounts')!.params.posts[0].along = -6;
  assert.ok(faults(d).includes('The steering does not turn free'), 'a mount among the rods');
});

test('steering: what the review found', () => {
  const has = (d: Design, re: RegExp, name: string) => assert.ok(faults(d).some((q) => re.test(q)), `${name}: ${faults(d).join('; ')}`);
  const post = steerCar('1/32');
  find(post.chassis, 'bodyMounts')!.params.posts.push({ along: 10, side: 20 });
  has(post, /where the front wheels turn/, 'a mount under a turned tyre');
  const weight = steerCar('1/32'), h = newShape('holder', weight);
  Object.assign(h.params, { along: 10, side: 19 });
  weight.chassis.features.push(h);
  has(weight, /turned front wheels cut through/, 'a weight there');
  const plate = steerCar('1/32'), bp = find(plate.chassis, 'bodyPlate')!;
  bp.enabled = true;
  Object.assign(bp.params, { along: 5, width: 36, length: 30, mountX: 22, mountY: 28 });
  has(plate, /does not turn free/, 'a body plate over it');
  // The slots of printed springs stay open.
  const spring = steerCar('1/32'), sp = find(spring.chassis, 'podSprings')!;
  find(spring.chassis, 'fill')!.params.style = 'closed';
  sp.enabled = true;
  Object.assign(sp.params, { spFront: 'strip', stL: 22 });
  const plain = structuredClone(spring);
  find(plain.chassis, 'frontAxle')!.params.mount = 'bracket';
  assert.ok(solidOf(build(spring).print.chassis).trimByPlane([1, 0, 0], 8).subtract(solidOf(build(plain).print.chassis)).trimByPlane([0, 0, -1], -(spring.car.clearance + 1.4)).volume() < 0.5);
  // The axle's height counts, and a guide spacer makes the pin longer.
  const up = steerCar('1/32'), z = steerShape(up).zc;
  find(up.chassis, 'frontAxle')!.params.raise = 1;
  assert.ok(Math.abs(steerShape(up).zc - z - 1) < 1e-9);
  const low = steerCar('1/32');
  find(low.chassis, 'guide')!.params.spacerH = 2;
  const pin = build(low).extras.find((e) => e.name === 'steering rods and pins')!;
  assert.ok(solidOf(pin.mesh).boundingBox().min[2] < low.car.clearance - 3.4);
  // Off again: the body mounts and the axle's place come back.
  const d = newDesign('1/32'), was = JSON.stringify(find(d.chassis, 'bodyMounts')!.params.posts);
  find(d.chassis, 'frontAxle')!.params.along = 1.5;
  toSteer(d);
  assert.notEqual(JSON.stringify(find(d.chassis, 'bodyMounts')!.params.posts), was);
  fromShocks(d);
  assert.equal(JSON.stringify(find(d.chassis, 'bodyMounts')!.params.posts), was);
  assert.equal(find(d.chassis, 'frontAxle')!.params.along, 1.5);
});
