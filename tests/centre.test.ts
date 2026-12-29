import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, newShape, newOnePieceDesign, find, checks, cleanDesign, decodeProject, encodeProject, fileVersion, gearsFor, gearOf, meshCentre, podSideways, FEATURE_NAMES, type Design, type Scale, type Check } from '../src/model.ts';
import { layoutPlan, type LayoutId } from '../src/plate-areas.ts';
import { centreBlocked, centreOf, centreTurn, flexAsk, postsOffCentre, railMost, railStrain, tailOn, turnMesh, type CentreInfo } from '../src/centre.ts';
import { flexTest } from '../src/flex.ts';
import { encodeShare } from '../src/library-core.ts';
import { carreraParts } from '../src/carrera.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
type Tri = { positions: Float32Array; indices: Uint32Array };
type Built = { print: { chassis: Tri; pod: Tri }; chassis: Tri; pod: Tri; extras: { name: string; mesh: Tri; show?: boolean }[]; notes: Check[]; centre?: CentreInfo; flex?: Tri | null; poses?: { front: Tri; rear: Tri; rails: Tri } | null; top: { chassis: number[][][] } };
const build = (d: Design) => engine.build(d) as unknown as Built;
const solidOf = (m: Tri) => new wasm.Manifold(new wasm.Mesh({ numProp: 3, vertProperties: Float32Array.from(m.positions), triVerts: Uint32Array.from(m.indices) }));
const faults = (d: Design, b = build(d)) => [...b.notes, ...checks(d)].filter((n) => !n.ok && !/test-fit/.test(n.title)).map((n) => n.title);
const inner = (b: Built) => b.extras.find((e) => e.name === 'moving centre')!.mesh;
const make = (scale: Scale, layout: string, fill: string, kind: 'across' | 'twist' | null) => {
  const d = newDesign(scale);
  if (layout !== 'inline') {
    d.drivetrain.layout = layout as 'sidewinder';
    d.drivetrain.gear = gearsFor(d)[0].id;
    d.drivetrain.centre = meshCentre(gearOf(d), d.drivetrain.layout);
    find(d.pod, 'base')!.params.sideways = podSideways(d);
  }
  const f = find(d.chassis, 'fill')!.params;
  if (fill === 'closed') f.style = 'closed'; else if (fill !== 'frame') f.areas = layoutPlan(d, fill as LayoutId);
  if (kind) { const c = find(d.chassis, 'centre')!; c.enabled = true; c.params.cKind = kind; postsOffCentre(d); }
  return cleanDesign(JSON.parse(JSON.stringify(d))) as Design;
};

test('the guide rises to the stop and no further, and drops free', () => {
  for (const scale of ['1/32', '1/24'] as Scale[]) for (const rise of [0.8, 1.6]) {
    const d = make(scale, 'inline', 'frame', 'across');
    find(d.chassis, 'centre')!.params.cRise = rise;
    const b = build(d), c = b.centre!, wb = d.car.wheelbase, at = (up: number) => {
      const q = centreTurn(d, c, up), A = solidOf(turnMesh(inner(b), wb, 5, q.inner)), B = solidOf(turnMesh(b.print.chassis, 0, 5, q.outer));
      return A.intersect(B).volume();
    };
    assert.ok(at(rise - 0.06) < 0.3, `${scale}: free just before the stop: ${at(rise - 0.06)}`);
    assert.ok(at(rise + 0.06) > 0.3, `${scale}: against the bar just past it: ${at(rise + 0.06)}`);
    assert.ok(at(-find(d.chassis, 'centre')!.params.cDrop) < 0.3, 'free all the way down');
  }
});

test('the pins stay together when both parts turn', () => {
  const d = make('1/32', 'inline', 'frame', 'across'), c = build(d).centre!, q = centreTurn(d, c, -3), g = find(d.chassis, 'guide')!.params.along, wb = d.car.wheelbase, pt = (x: number, about: number, deg: number) => turnMesh({ positions: new Float32Array([x, 0, 4]), indices: [] }, about, 4, deg).positions[2] - 4;
  assert.ok(Math.abs(pt(c.x, wb, q.inner) - pt(c.x, 0, q.outer)) < 0.02);
  assert.ok(Math.abs(pt(g, wb, q.inner) + 3) < 0.02, 'the guide is 3 mm down');
});

test('the body, the front axle and the guide each go with the right part', () => {
  const d = make('1/32', 'inline', 'closed', 'across'), b = build(d), g = find(d.chassis, 'guide')!.params, tall = (m: Tri, x: number, y: number, r: number) => { let z = -9; for (let i = 0; i < m.positions.length; i += 3) if (Math.hypot(m.positions[i] - x, Math.abs(m.positions[i + 1]) - y) < r) z = Math.max(z, m.positions[i + 2]); return z; };
  assert.ok(tall(inner(b), g.along, 0, 4) > 6);
  for (const q of find(d.chassis, 'bodyMounts')!.params.posts) { assert.ok(tall(b.print.chassis, q.along, q.side, 4) > 5); assert.ok(tall(inner(b), q.along, q.side, 1.5) < 0); }
  assert.ok(tall(b.print.chassis, 0, find(d.chassis, 'frontAxle')!.params.spread / 2, 4) > 8);
  // The top view shows the gap: more loose outlines than one plate has.
  assert.ok(b.top.chassis.length > 2);
  // A mount put back on the nose is reported, with a button.
  find(d.chassis, 'bodyMounts')!.params.posts[0] = { along: -9.5, side: 0 };
  const n = build(d).notes.find((x) => /body mount stands on the inner/i.test(x.title));
  assert.equal(n?.act?.act, 'centremounts');
});

test('the tail goes with the outer part only where there is room past the tyres', () => {
  const d = make('1/24', 'inline', 'closed', 'across'), e = make('1/32', 'inline', 'closed', 'across');
  assert.equal(tailOn(d), 'outer');
  assert.equal(tailOn(e), 'inner');
  const far = (m: Tri) => { let x = 0; for (let i = 0; i < m.positions.length; i += 3) x = Math.max(x, m.positions[i]); return x; };
  assert.ok(far(build(d).print.chassis) > d.car.wheelbase + 10);
  const b = build(e);
  assert.ok(far(b.print.chassis) < e.car.wheelbase && far(inner(b)) > e.car.wheelbase + 10);
});

test('the twisting version stops at its angle, and says when its rails bend too far', () => {
  for (const turn of [3, 5]) {
    const d = make('1/32', 'inline', 'frame', 'twist');
    find(d.chassis, 'centre')!.params.twTurn = turn;
    const b = build(d), { front, rear } = b.poses!, z = b.centre!.z, hit = (deg: number) => solidOf(rear).translate([0, 0, -z]).rotate([deg, 0, 0]).translate([0, 0, z]).intersect(solidOf(front).trimByPlane([-1, 0, 0], -b.centre!.cut![0] + 0.5)).volume();
    assert.ok(hit(turn * 0.95) < 0.4 && hit(-turn * 0.95) < 0.4, `${turn}: free before its stop`);
    assert.ok(hit(turn * 1.25) > 0.4 && hit(-turn * 1.25) > 0.4, `${turn}: against the bar past it`);
  }
  const d = make('1/32', 'inline', 'frame', 'twist'), p = centreOf(d)!;
  assert.ok(Math.abs(railStrain(p, 1.5, 16, railMost(p, 1.5, 16)) - 1) < 0.01);
  assert.ok(Math.abs(railMost(p, 1.5, 16) - 6.1) < 0.1);
  find(d.chassis, 'centre')!.params.twTurn = 8;
  assert.ok(faults(d).some((t) => /bend too far/.test(t)));
});

test('it is left out, with the reason, where it cannot go', () => {
  const cases: [string, (d: Design) => void, RegExp][] = [
    ['drop arm', (d) => { find(d.chassis, 'guide')!.params.holds = 'arm'; }, /hinged arm/],
    ['split', (d) => { find(d.chassis, 'split')!.enabled = true; }, /split/],
    ['front end', (d) => { find(d.chassis, 'frontEnd')!.enabled = true; }, /sliding front end/],
    ['built in', (d) => { Object.assign(find(d.pod, 'base')!.params, { own: false, builtIn: true }); }, /built into/],
    ['four-wheel drive', (d) => { d.drivetrain.driven = 'both'; }, /rear-wheel/],
    ['no guide', (d) => { find(d.chassis, 'guide')!.enabled = false; }, /guide holder/],
  ];
  for (const [name, change, why] of cases) {
    const d = make('1/32', 'inline', 'frame', 'across');
    change(d);
    assert.ok(centreBlocked(d).some((t) => why.test(t)), name);
    assert.equal(centreOf(d), null);
    const b = build(d);
    assert.ok(!b.centre && !b.extras.some((e) => e.name === 'moving centre'), name);
    assert.ok([...b.notes, ...checks(d)].some((n) => /left out/.test(n.title) && !n.ok), name);
  }
  for (const s of ['1/43', '1/64'] as Scale[]) { const d = newDesign(s), c = find(d.chassis, 'centre'); if (c) { c.enabled = true; assert.equal(centreOf(d), null, s); } }
  assert.equal(centreOf(newOnePieceDesign()), null);
});

test('files: older versions refuse a moving centre, and hostile values are kept in range', () => {
  const plain = newDesign('1/32'), d = make('1/32', 'inline', 'frame', 'twist');
  assert.equal(fileVersion(plain), 1);
  assert.equal(fileVersion(d), 5);
  assert.equal(carreraParts(d), true, 'Anvil gets a finished model');
  assert.deepEqual(find(decodeProject(encodeProject(d)).chassis, 'centre')!.params, find(d.chassis, 'centre')!.params);
  const old = JSON.parse(encodeProject(plain));
  old.chassis.features = old.chassis.features.filter((f: { type: string }) => f.type !== 'centre');
  assert.equal(find(decodeProject(JSON.stringify(old)).chassis, 'centre')!.enabled, false);
  const raw = JSON.parse(encodeProject(d)), c = raw.chassis.features.find((f: { type: string }) => f.type === 'centre').params;
  Object.assign(c, { cKind: '<b>', cTail: 5, cutL: 1e9, cGap: 'x', twAt: -4 });
  const q = find(decodeProject(JSON.stringify(raw)).chassis, 'centre')!.params;
  assert.deepEqual([q.cKind, q.cTail, q.cutL, q.cGap, q.twAt], ['across', 'auto', 60, 0.8, 4]);
  const share = (e: Design) => JSON.parse(encodeShare([{ kind: 'chassis', name: 'x', scale: '1/32', source: '', note: '', updated: 1, thumb: '', data: e.chassis } as never])).version;
  assert.deepEqual([share(plain), share(d)], [1, 3]);
  assert.equal(FEATURE_NAMES.centre, 'Moving centre');
});

test('the flex test: each part by itself, the twisting one far softer than the plain chassis', () => {
  const plain = make('1/32', 'inline', 'frame', null), a = make('1/32', 'inline', 'frame', 'across'), t = make('1/32', 'inline', 'frame', 'twist'), run = (d: Design, part: 'whole' | 'inner' | 'outer') => flexTest(flexAsk(d, build(d) as never, part, 2100, 2));
  const w = run(plain, 'whole'), s = run(t, 'whole');
  assert.ok(w.twist > 5 && w.twist < 10, String(w.twist));
  assert.ok(s.twist < w.twist / 2, String(s.twist));
  for (const part of ['inner', 'outer'] as const) { const r = run(a, part); assert.ok(r.twist > 0.2 && Number.isFinite(r.bend) && r.bend > 0, part); }
});

test('holes and pockets stay open: the braid feeder\'s room, the screw heads under the mounts, a window', () => {
  for (const kind of ['across', 'twist'] as const) {
    const d = make('1/32', 'inline', 'closed', kind);
    d.chassis.features.push(newShape('window', d));
    const plain = structuredClone(d);
    find(plain.chassis, 'centre')!.enabled = false;
    const b = build(d), whole = solidOf(build(plain).print.chassis), both = kind === 'across' ? solidOf(b.print.chassis).add(solidOf(inner(b))) : solidOf(b.print.chassis), t = find(d.chassis, 'outline')!.params.thickness, z0 = d.car.clearance;
    // In the plate, below its top, nothing is added where the closed chassis had a hole (the tongue's own room aside).
    const added = both.subtract(whole).trimByPlane([0, 0, -1], -(z0 + t - 0.05)).decompose().filter((q) => q.volume() > 1);
    assert.deepEqual(added.map((q) => q.boundingBox().min.map((v) => Math.round(v))), [], kind);
  }
});

test('what the gap cuts through, or what blocks a pin, is reported', () => {
  const cases: [string, 'across' | 'twist', (d: Design) => void, RegExp][] = [
    ['round holder', 'across', (d) => { const f = newShape('holder', d); Object.assign(f.params, { side: 15, shape: 'round' }); d.chassis.features.push(f); }, /cuts through: magnet/],
    ['wire guide', 'twist', (d) => { d.chassis.features.push(newShape('wire', d)); }, /cuts through: wire guide/],
    ['rib', 'twist', (d) => { const f = newShape('rib', d); f.params.points = [[10, 0], [45, 0]]; d.chassis.features.push(f); }, /in the way of the pin/],
    ['mount at a pin', 'across', (d) => { find(d.chassis, 'centre')!.params.pinX = 57; }, /body mount or something else stands in the way of the pins/],
    ['axle in the bar', 'across', (d) => { find(d.chassis, 'fill')!.params.areas = layoutPlan(d, 'spine'); find(d.chassis, 'centre')!.params.barX = 3; }, /does not run free/],
    ['shoes', 'across', (d) => { find(d.chassis, 'shoes')!.enabled = true; }, /left out/],
  ];
  for (const [name, kind, change, title] of cases) { const d = make('1/32', 'inline', 'frame', kind); change(d); assert.ok(faults(d).some((t) => title.test(t)), name); }
  // Moved out again, the mount is clear of the pins.
  const d = make('1/32', 'inline', 'frame', 'across');
  find(d.chassis, 'centre')!.params.pinX = 57;
  assert.equal(postsOffCentre(d), 1);
  assert.deepEqual(faults(d), []);
});

test('the lock block fits under the bar, and the screw for it stays above the track', () => {
  const d = make('1/32', 'inline', 'frame', 'across');
  find(d.chassis, 'centre')!.params.cNeck = 6;
  const b = build(d), block = solidOf(b.extras.find((e) => e.name === 'lock block')!.mesh), s = b.centre!.screw!;
  assert.ok(block.intersect(solidOf(b.print.chassis)).volume() < 0.05);
  assert.ok(s.lock < s.long && s.long - s.gap - s.lock < 0.01);
});

test('the flex test says when there is nothing to push, and holds a built-in mount at the rear axle', () => {
  const d = make('1/32', 'inline', 'frame', null), b = build(d);
  find(d.chassis, 'frontAxle')!.enabled = false;
  assert.throws(() => flexAsk(d, b as never, 'whole', 2100, 2), /front axle mounts/);
  const e = newDesign('1/43'), q = flexAsk(e, build(e) as never, 'whole', 2100, 1.5);
  assert.ok(q.hold.every(([x]) => x > e.car.wheelbase - 3));
  assert.ok(flexTest(q).twist < 100);
});
