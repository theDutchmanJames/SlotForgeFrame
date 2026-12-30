// The raid chassis: side plates, four shock absorbers and belts from a shaft in the middle (src/raid.ts, geometry/raid-solids.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newRaidDesign, newDesign, cleanDesign, cleanPart, checks, encodeProject, decodeProject, fileVersion, motorOf, moveRear, partsLayout, find, type Check, type Design } from '../src/model.ts';
import { RAIDS, SHOCKS, cleanRaid, newRaidParts, raidLayout, raidPose, raidSink, shockAt, springFor, turnRaidMotor, type RaidStart } from '../src/raid.ts';
import { MXL } from '../src/drive.ts';
import { anvilChanges, anvilChassis, applyAnvilChanges } from '../src/anvil.ts';
import { cleanItem, encodeShare } from '../src/library-core.ts';

const wasm = await Module(); wasm.setup();
const engine = createEngine(wasm);
type Mesh = { positions: Float32Array; indices: Uint32Array };
type Built = { print: { chassis: Mesh }; chassis: Mesh; extras: { name: string; mesh: Mesh; print?: Mesh; own?: boolean }[]; notes: Check[] };
const build = (d: Design) => engine.build(d) as unknown as Built;
const solidOf = (m: Mesh) => new wasm.Manifold(new wasm.Mesh({ numProp: 3, vertProperties: new Float32Array(m.positions), triVerts: new Uint32Array(m.indices) }));
const pieces = (m: Mesh) => solidOf(m).decompose().filter((s) => s.volume() > 0.05).length;
const faults = (d: Design, b: Built) => [...b.notes, ...checks(d)].filter((n) => !n.ok && !n.soft && !/test-fit/.test(n.title)).map((n) => n.title);
const STARTS = Object.keys(RAIDS) as RaidStart[];
const car = (id: RaidStart = 'raid94', layout: 'inline' | 'sidewinder' = 'inline', f?: (d: Design) => void) => { const d = newRaidDesign(id); if (layout !== 'inline') turnRaidMotor(d, layout); f?.(d); return d; };
const part = (b: Built, name: string) => { const e = b.extras.find((q) => q.name === name); assert.ok(e, `no ${name}`); return e; };

test('both starts build without a fault, with the motor lengthwise and across, and everything moves free', () => {
  for (const id of STARTS) for (const layout of ['inline', 'sidewinder'] as const) {
    const d = car(id, layout), b = build(d);
    assert.deepEqual(faults(d, b), [], `${id} ${layout}`);
    assert.ok(b.notes.some((n) => n.ok && n.title === 'Everything moves free'));
    assert.equal(pieces(b.print.chassis), 1, 'the floor is one part');
    for (const side of ['right side plate', 'left side plate']) {
      const e = part(b, side), box = solidOf(e.print!).boundingBox();
      assert.equal(pieces(e.mesh), 1, side);
      // Printed lying flat: as low as its thickness, but for the body lugs.
      assert.ok(Math.abs(box.min[2]) < 0.01 && box.max[2] - box.min[2] < box.max[1] - box.min[1], `${side} lies flat`);
    }
    for (const e of b.extras) assert.ok(solidOf(e.mesh).volume() > 0.05, `${e.name} is not empty`);
  }
});

test('the travel is that of real raid cars, and the shocks that are sold can follow it', () => {
  for (const id of STARTS) {
    const d = car(id), L = raidLayout(d), p = d.raid!;
    for (const end of ['front', 'rear'] as const) {
      assert.ok(p[end].up + p[end].down >= 7, 'at least 7 mm of travel');
      const q = end === 'front' ? p.fs : p.rs;
      for (const u of [p[end].up, 0, -p[end].down]) { const len = shockAt(L, end, u); assert.ok(len <= SHOCKS.long.len && len >= SHOCKS.long.len - SHOCKS.long.travel, `${len} mm`); }
      // The spring it asks for holds the car where it is drawn; a softer one lets it sink.
      assert.ok(Math.abs(raidSink({ ...q, rate: springFor(q) })) < 0.01);
      assert.ok(raidSink({ ...q, rate: springFor(q) * 0.8 }) > 0.5);
    }
    // One wheel up and the other down: over a centimetre between them.
    const pose = raidPose(L, 'rear', 0, 1);
    assert.ok(2 * d.car.rear.inOut * Math.tan((pose.tilt * Math.PI) / 180) > 15);
    assert.ok(Math.min(L.low.floor, L.low.gear, L.low.motor) >= 0.3, 'nothing reaches the track');
  }
});

test('the belts reach the farthest place of their axle, and are sold', () => {
  for (const id of STARTS) for (const layout of ['inline', 'sidewinder'] as const) {
    const d = car(id, layout), L = raidLayout(d);
    assert.equal(d.raid!.belts.pitch, MXL);
    for (const end of ['front', 'rear'] as const) {
      const b = L.belt[end], turns = Math.PI * 2 * L.pr, x = Math.abs(L.lx - (end === 'front' ? 0 : L.wb)), y = Math.abs((end === 'front' ? L.yf : L.yr) - L.mid) / (L.between / 2), q = d.raid![end];
      const worst = Math.max(q.down, q.up, Math.abs((q.up - q.down) / 2) + ((q.up + q.down) / 2) * y);
      assert.ok(b.teeth * MXL > 2 * Math.hypot(x, worst) + turns - 0.35, `${id} ${layout} ${end}`);
      assert.ok(b.teeth >= 40 && b.teeth <= 100 && b.slack < 4.5);
    }
    d.raid!.belts.rearTeeth = L.belt.rear.teeth - 2;
    assert.ok(build(d).notes.some((n) => /rear belt is too short/.test(n.title)));
  }
});

test('the motor goes in: with the motor across it drops down into its openings', () => {
  const d = car('raid94', 'sidewinder'), b = build(d), L = raidLayout(d), m = motorOf(d), W = wasm.Manifold;
  const can = W.cube([m.width, m.length, m.height], true), rod = W.cylinder(m.length + m.shaftOut + 4, 1, 1, 24, true).rotate([90, 0, 0]), boss = W.cylinder(m.length + 2 * 1.6, m.bossD / 2 - 0.05, m.bossD / 2 - 0.05, 32, true).rotate([90, 0, 0]);
  const motor = W.union([can, rod, boss]).translate([L.mx, L.my, L.zm]), plates = W.union([solidOf(part(b, 'right side plate').mesh), solidOf(part(b, 'left side plate').mesh)]);
  // From above, before the bar goes on: only the ears that hold the bar are close.
  for (const up of [0, 3, 6]) assert.ok(motor.translate([0, 0, up]).intersect(plates).volume() < 0.6, `${up} mm up`);
  assert.ok(motor.intersect(solidOf(b.print.chassis)).volume() < 0.3, 'it lies free in the floor');
});

test('what is in the way is reported, and never silently cut or left out', () => {
  const has = (f: (d: Design) => void, re: RegExp, layout: 'inline' | 'sidewinder' = 'inline') => { const d = car('raid94', layout, f), b = build(d), all = [...b.notes, ...checks(d)].filter((n) => !n.ok); assert.ok(all.some((n) => re.test(n.title)), `${re}: ${all.map((n) => n.title).join(' | ')}`); };
  has((d) => { d.raid!.belts.air = 0.2; }, /pulley runs? into a side plate/);
  has((d) => { d.raid!.fs.side = 1.5; }, /shocks rub on the plates|shocks run into a side plate/);
  has((d) => { d.raid!.rs.len = 19; d.raid!.rs.travel = 6; }, /too short for the drop|pressed flat/);
  has((d) => { d.car.clearance = 3; }, /reaches the track/);
  has((d) => { d.raid!.rear.down = 7; }, /plate under the rear slots|too short for the drop/);
  has((d) => { d.car.rear.inOut = 24; }, /rear pulley runs into the tyre/);
  has((d) => { d.raid!.motor.back = 1; }, /motor runs into the rear axle/);
  has((d) => { d.raid!.arm.drop = 2; }, /guide leaves the slot/);
  has((d) => { d.raid!.arm.hinge = 60; }, /guide arm runs into/);
  has((d) => { d.raid!.motor.bar = false; }, /Nothing holds the motor/, 'sidewinder');
  has((d) => { d.raid!.belts.midRear = 32; }, /middle shaft’s pulley reaches the track/);
  has((d) => { d.raid!.body.posts[0].side = 11; }, /body post is not outside the plates/);
  has((d) => { d.raid!.blocks = { ...d.raid!.blocks, auto: false, at: [] }; }, /side plates are not held/);
  has((d) => { d.rules.guideLeadMax = 80; }, /Guide lead/);
  has((d) => { d.drivetrain.gear = 'sc-sw-30-11'; }, /middle shaft runs into the motor/, 'sidewinder');
});

test('one part, printed shocks, a single shock, rear drive and more openings all build', () => {
  const ways: [string, (d: Design) => void][] = [
    ['one part', (d) => { d.raid!.plates.separate = false; }], ['printed', (d) => { d.raid!.fs.make = d.raid!.rs.make = 'printed'; }], ['single', (d) => { d.raid!.fs.kind = d.raid!.rs.kind = 'one'; }],
    ['rear drive', (d) => { d.raid!.drive = 'rear'; }], ['openings', (d) => { d.raid!.plates.windows = 8; d.raid!.floor.windows = 2; }], ['left', (d) => { d.drivetrain.drives = 'left'; }], ['swapped', (d) => { d.raid!.belts.swap = true; }],
    ['leaning slots', (d) => { d.raid!.front.lean = d.raid!.rear.lean = 15; d.raid!.motor.back = 5; }], ['own blocks', (d) => { d.raid!.blocks = { ...d.raid!.blocks, auto: false, at: [12, 38, 102.5] }; }], ['no arm', (d) => { d.raid!.arm.on = false; }], ['no shocks', (d) => { d.raid!.fs.kind = 'none'; }],
  ];
  for (const [name, f] of ways) {
    const d = car('raid94', 'inline', f), b = build(d);
    assert.equal(pieces(b.print.chassis), 1, name);
    assert.deepEqual(faults(d, b), [], name);
  }
  const b = build(car('raid94', 'inline', (d) => { d.raid!.fs.make = 'printed'; }));
  for (const n of ['front shock eyes', 'front shock caps']) assert.equal(pieces(part(b, n).print!), 2, n);
});

test('what holds the parts together lines up, with plastic round every screw', () => {
  for (const layout of ['inline', 'sidewinder'] as const) for (const drives of ['left', 'right'] as const) {
    const d = car('raid94', layout, (q) => { q.drivetrain.drives = drives; q.raid!.motor.side = layout === 'inline' ? 1 : -1.5; for (const a of q.raid!.body.posts) a.side = 20; }), b = build(d), L = raidLayout(d), W = wasm.Manifold;
    assert.deepEqual(faults(d, b), [], `${layout} ${drives}`);
    const hub = (x: number, z: number, r: number) => W.cylinder(60, r, r, 32, true).rotate([90, 0, 0]).translate([x, 0, z]), bar = solidOf(part(b, 'motor bar').mesh), floor = solidOf(b.print.chassis), z = d.car.clearance + d.raid!.floor.t + d.raid!.blocks.h / 2;
    for (const [name, i] of [['right side plate', 0], ['left side plate', 1]] as const) {
      const plate = solidOf(part(b, name).mesh), slab = W.cube([400, d.raid!.plates.t - 0.2, 200], true).translate([0, (L.yi[i] + L.yo[i]) / 2, 0]);
      for (const [x, h] of [...L.barAt.map((q) => [q, L.barZ + d.raid!.motor.barT / 2]), ...L.blocks.map((q) => [q, z])]) {
        assert.ok(hub(x, h, 0.7).intersect(plate).volume() < 0.01, `${name}: a hole at ${x.toFixed(1)}`);
        const ring = hub(x, h, 2).subtract(hub(x, h, 1.3)).intersect(slab);
        assert.ok(ring.intersect(plate).volume() > 0.93 * ring.volume(), `${name}: plastic round the screw at ${x.toFixed(1)}`);
      }
    }
    // The screws go on into the bar and the blocks.
    for (const x of L.barAt) assert.ok(hub(x, L.barZ + d.raid!.motor.barT / 2, 0.5).intersect(bar).volume() < Math.PI * 0.25 * (L.yi[0] - L.yi[1] - 17.6));
    const mid = W.cube([400, 2 * (d.raid!.arm.w / 2 + 3.5), 200], true); // (the hinge of the guide arm stands there)
    for (const x of L.blocks) assert.ok(hub(x, z, 0.5).intersect(floor).subtract(mid).volume() < 0.01, `block at ${x.toFixed(1)}`);
  }
});

test('the axles stand where the slider puts them, and that is never saved', () => {
  const d = car(), up = structuredClone(d);
  up.raid!.pose = { front: { at: 0, one: 0 }, rear: { at: 3.5, one: 0 } };
  const a = partsLayout(d), b = partsLayout(up);
  assert.ok(Math.abs(b.axles[1].z - a.axles[1].z - 3.5) < 1e-9 && b.axles[0].z === a.axles[0].z);
  up.raid!.pose.rear = { at: 0, one: 1 };
  const [r, l] = partsLayout(up).wheels.filter((w) => w.x > 40);
  assert.ok(r.tilt! > 10 && l.tilt === r.tilt);
  assert.equal(cleanDesign(JSON.parse(JSON.stringify(up))).raid!.pose, undefined);
});

test('saved and opened again it is the same; older versions refuse it; nonsense is put right', () => {
  const d = car('raid107', 'sidewinder', (q) => { q.raid!.fs.rate = 17; q.raid!.body.posts.push({ along: 50, side: 20, h: 26 }); });
  assert.equal(fileVersion(d), 6);
  const back = decodeProject(encodeProject(d));
  assert.deepEqual(back.raid, d.raid);
  assert.deepEqual(raidLayout(back), raidLayout(d));
  assert.deepEqual(cleanRaid({ front: { up: 1e9, seat: 'x' }, belts: { rear: 16.4, swap: 'yes' }, fs: { kind: '<b>' }, body: { posts: 'no' }, blocks: { at: [1, NaN, 'x'] } }), { ...newRaidParts(), front: { ...newRaidParts().front, up: 12 }, blocks: { ...newRaidParts().blocks, at: [1] } });
  // A pivoting pod too: 0.26 knows neither.
  const p = newDesign('1/32'), f = find(p.chassis, 'podSprings')!;
  f.enabled = true;
  assert.equal(fileVersion(p), 5);
  f.params.spRear = 'shock';
  assert.equal(fileVersion(p), 6);
});

test('it keeps its own motor and guide in the library, and its rear parts follow the rear axle', () => {
  const d = car();
  d.custom = { motor: { mine: { ...motorOf(d), name: 'Mine', length: 24 } }, guide: { my: { name: 'My guide', hole: 4.4, bladeL: 20 } } } as never;
  d.drivetrain.motor = 'mine'; d.raid!.guide = 'my';
  const back = cleanPart('chassis', { scale: d.scale, car: d.car, rules: d.rules, features: d.chassis.features, raid: d.raid, drivetrain: d.drivetrain, custom: d.custom }) as unknown as Design;
  assert.equal(back.custom?.motor?.mine.length, 24);
  assert.equal(back.custom?.guide?.my.hole, 4.4);
  assert.equal(cleanDesign(JSON.parse(JSON.stringify({ ...d, custom: undefined }))).raid!.guide, 'slotit', 'a guide that is not there');
  const at = d.raid!.body.posts.map((q) => q.along);
  moveRear(d, 94, 100);
  assert.deepEqual(d.raid!.body.posts.map((q) => q.along), [at[0], at[1] + 6]);
});

test('unequal axles: travel and tyres of their own, front and rear', () => {
  for (const f of [(d: Design) => { d.raid!.front.up = 2; d.raid!.rear.up = 4.2; d.raid!.rear.down = 3.6; }, (d: Design) => { d.car.front.tyreD = 25; d.car.rear.tyreD = 28; d.raid!.front.down = 3; d.raid!.front.up = 3; }]) { const d = car('raid94', 'inline', f); assert.deepEqual(faults(d, build(d)), []); }
});

test('it goes into the library and out again, and to Anvil and back', () => {
  const d = car('raid94', 'sidewinder'), item = cleanItem({ kind: 'chassis', name: 'My raid', scale: d.scale, data: { scale: d.scale, car: d.car, rules: d.rules, features: d.chassis.features, raid: d.raid, drivetrain: d.drivetrain } }, cleanPart), data = item.data as unknown as Design;
  assert.deepEqual(data.raid, d.raid);
  assert.equal(data.drivetrain.layout, 'sidewinder');
  assert.equal(JSON.parse(encodeShare([item])).version, 4);
  const { chassis, warnings } = anvilChassis(d, build(d) as never);
  assert.deepEqual(chassis.posts.map((q) => q.along), d.raid!.body.posts.map((q) => q.along));
  assert.equal(chassis.guideAhead, 20);
  assert.ok(warnings.some((w) => /raid/.test(w)) && !('frame' in chassis));
  const file = { name: '', wheelbase: 96, guideAhead: 22, posts: [{ along: 30, side: 19, top: 30 }], from: null };
  assert.deepEqual(anvilChanges(d, file).map((c) => c.key), ['wheelbase', 'posts', 'guide']);
  applyAnvilChanges(d, file);
  assert.deepEqual([d.car.wheelbase, d.raid!.arm.guide, d.raid!.body.posts], [96, -22, [{ along: 30, side: 19, h: 25 }]]);
});
