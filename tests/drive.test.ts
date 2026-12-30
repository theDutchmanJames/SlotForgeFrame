// Drive layouts: a motor up front driving the rear axle by a shaft, front-wheel drive (the pod turned round onto
// the front axle, as a pod or built in), and four-wheel drive by a belt or by a second shaft.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, cleanDesign, find, checks, partsLayout, startDrive, shaftLayout, frontShaftLayout, beltLayout, heights, podDesign } from '../src/model.ts';
import { beltLength, pitchD, MXL } from '../src/drive.ts';
import type { Design, Scale } from '../src/model.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);

// The box round a mesh: [min x, min y, min z, max x, max y, max z].
function bounds(m: { positions: ArrayLike<number> }) {
  const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = 0; i < m.positions.length; i += 3) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], m.positions[i + k]); b[k + 3] = Math.max(b[k + 3], m.positions[i + k]); }
  return b;
}
// Does any triangle of the mesh have a corner inside the box?
const anyIn = (m: { positions: ArrayLike<number> }, [x0, y0, z0, x1, y1, z1]: number[]) => {
  for (let i = 0; i < m.positions.length; i += 3) { const [x, y, z] = [m.positions[i], m.positions[i + 1], m.positions[i + 2]]; if (x > x0 && x < x1 && y > y0 && y < y1 && z > z0 && z < z1) return true; }
  return false;
};
function setUp(scale: Scale, fn: (d: Design) => void) {
  const d = newDesign(scale);
  fn(d);
  startDrive(d);
  return d;
}
const problems = (d: Design, built: { notes: { ok: boolean; soft?: boolean; title: string }[] }) => [...built.notes, ...checks(d)].filter((n) => !n.ok && !n.soft).map((n) => n.title);

test('old files drive the rear wheels from the pod; the settings survive a save', () => {
  const d = cleanDesign({ scale: '1/24', drivetrain: { layout: 'sidewinder' } });
  assert.equal(d.drivetrain.driven, 'rear');
  assert.equal(d.drivetrain.motorAt, 'pod');
  const e = newDesign('1/24');
  Object.assign(e.drivetrain, { motorAt: 'front', layout: 'sidewinder' });
  e.drivetrain.shaft.supports = [40, 55];
  const back = cleanDesign(JSON.parse(JSON.stringify(e)));
  assert.equal(back.drivetrain.motorAt, 'front');
  assert.equal(back.drivetrain.layout, 'inline', 'a drive shaft needs an inline motor');
  assert.deepEqual(back.drivetrain.shaft.supports, [40, 55]);
});

for (const scale of ['1/24', '1/32'] as Scale[]) {
  test(`${scale}: a motor up front drives the rear crown through a shaft`, () => {
    const d = setUp(scale, (q) => { q.drivetrain.motorAt = 'front'; }), fm = shaftLayout(d)!, m = partsLayout(d), built = engine.build(d);
    assert.deepEqual(problems(d, built), []);
    assert.equal(m.motor.x, d.drivetrain.shaft.motorX, 'the motor is where it was set');
    assert.ok(fm.supports.length >= 1 && fm.length > 20);
    // The pod is short: the rear axle and the pinion block, no motor seat.
    const pod = bounds(built.pod!);
    assert.ok(pod[0] > fm.pinX - 20, `the pod starts near the pinion (${pod[0].toFixed(1)})`);
    // The motor's seat is on the chassis, round the motor.
    const ch = bounds(built.chassis!);
    assert.ok(anyIn(built.chassis!, [m.motor.x + m.motor.length / 2, -m.motor.width / 2 - 4, ch[2], m.motor.x + m.motor.length / 2 + 4, m.motor.width / 2 + 4, m.motor.z + 2]), 'a bulkhead at the motor’s face');
    // Nothing printed stands where the shaft runs.
    const r = d.drivetrain.shaft.shaftD / 2;
    assert.ok(!anyIn(built.chassis!, [fm.coupler[1] + 0.5, fm.y - r, d.car.clearance + fm.z - r, fm.pinX - 4, fm.y + r, d.car.clearance + fm.z + r]), 'the shaft runs free');
  });
}

test('a shaft support off the shaft, and a long free span, are reported', () => {
  const d = setUp('1/24', (q) => { q.drivetrain.motorAt = 'front'; });
  d.drivetrain.shaft.supports = [5];
  d.drivetrain.shaft.shaftD = 1; // a thin shaft: stiff for 25 mm only
  const titles = checks(d).map((c) => c.title);
  assert.ok(titles.some((t) => /stands off the drive shaft/.test(t)));
  assert.ok(titles.some((t) => /runs \d+ mm without support/.test(t)));
});

for (const builtIn of [false, true])
  test(`front drive turns the pod round onto the front axle${builtIn ? ', built into the chassis' : ''}`, () => {
    const d = setUp('1/24', (q) => { q.drivetrain.driven = 'front'; find(q.pod, 'base')!.params.builtIn = builtIn; }), built = engine.build(d), wb = d.car.wheelbase;
    assert.deepEqual(problems(d, built), []);
    const p = partsLayout(d);
    assert.ok(p.motor.x > 0 && p.motor.x < wb / 2, `the motor is behind the front axle (${p.motor.x.toFixed(1)})`);
    assert.ok(Math.abs(p.gear!.x) < 1e-6, 'the crown is on the front axle');
    // The driven front axle sits where the front tyres put it; the bracket's at the rear, where the rear tyres do.
    const h = heights(podDesign(d));
    assert.ok(Math.abs(p.axles[1].z - (d.car.clearance + h.axle)) < 1e-6 && Math.abs(p.axles[1].x) < 1e-6);
    assert.ok(Math.abs(p.axles[0].x - wb) < 1e-6);
    if (!builtIn) {
      const pod = bounds(built.pod!);
      assert.ok(pod[3] < wb / 2 + 10, `the pod is at the front (${pod[0].toFixed(1)} to ${pod[3].toFixed(1)})`);
    }
    // The axle bracket stands at the rear.
    const ch = bounds(built.chassis!);
    assert.ok(anyIn(built.chassis!, [wb - 4, 10, ch[2] + 3, wb + 4, 40, ch[5]]), 'axle mounts at the rear axle');
  });

test('the belt’s length, and a 4WD belt with its pulleys', () => {
  // Two equal pulleys: twice the centre distance plus one pulley's round.
  assert.ok(Math.abs(beltLength(10, 10, 80) - (160 + Math.PI * 10)) < 1e-9);
  const d = setUp('1/24', (q) => { q.drivetrain.driven = 'both'; }), bl = beltLayout(d)!, built = engine.build(d);
  assert.deepEqual(problems(d, built), []);
  assert.ok(bl.over >= 0 && bl.over < 10, `the front runs a little faster (${bl.over.toFixed(1)} %)`);
  // No plate where the belt runs, half way along.
  const x = d.car.wheelbase / 2, z = d.car.clearance + (bl.front.z + bl.rear.z) / 2, rr = pitchD(bl.b.frontTeeth, bl.b.pitch) / 2;
  assert.ok(!anyIn(built.chassis!, [x - 5, bl.y - 1, z - rr, x + 5, bl.y + 1, z + rr]));
  // A belt that does not fit is reported.
  d.drivetrain.belt.teeth = Math.round(bl.need) + 6;
  assert.ok(checks(d).some((c) => !c.ok && /too long/.test(c.title)));
});

test('belts are MXL: a maker’s own belts fit its wheelbases, and an older car is told', () => {
  // Twister's raid chassis (2013): the rear belt has 48 teeth, the front one 76, 81 and 88 for these wheelbases.
  for (const [wb, front] of [[94, 76], [100, 81], [107, 88]]) {
    const apart = (teeth: number, a: number, b: number) => (teeth * MXL - beltLength(pitchD(a, MXL), pitchD(b, MXL), 1000) + 2000) / 2;
    assert.ok(Math.abs(apart(48, 16, 16) + apart(front, 16, 14) - wb) < 2, `${wb} mm`);
  }
  const d = setUp('1/32', (q) => { q.drivetrain.driven = 'both'; }), old = structuredClone(d);
  assert.equal(d.drivetrain.belt.pitch, MXL);
  old.drivetrain.belt.pitch = 1.8;
  const kept = cleanDesign(JSON.parse(JSON.stringify(old))), warn = checks(kept).find((c) => /wrong tooth pitch/.test(c.title));
  assert.equal(kept.drivetrain.belt.pitch, 1.8, 'a car with a belt keeps its own');
  assert.deepEqual([warn?.fix?.path, warn?.fix?.value], ['drivetrain.belt.pitch', MXL]);
  assert.ok(!checks(d).some((c) => /wrong tooth pitch/.test(c.title)));
  // Without a belt the number is put right, so switching belt drive on later is right too.
  old.drivetrain.driven = 'rear';
  assert.equal(cleanDesign(JSON.parse(JSON.stringify(old))).drivetrain.belt.pitch, MXL);
});

test('4WD by shaft: the front axle is set to meet its crown; a stub axle per wheel is refused', () => {
  const d = setUp('1/24', (q) => { q.drivetrain.driven = 'both'; q.drivetrain.fourBy = 'shaft'; }), fs = frontShaftLayout(d)!, built = engine.build(d);
  assert.deepEqual(problems(d, built), []);
  assert.ok(Math.abs(fs.offset - d.drivetrain.offset) < 0.01);
  assert.ok(Math.sign(fs.crown.y - fs.y) === -Math.sign(partsLayout(d).gear!.y - fs.y), 'the front crown sits on the other side of the shaft');
  find(d.chassis, 'frontAxle')!.params.independent = true;
  assert.ok(checks(d).some((c) => !c.ok && /needs to run through/.test(c.title)));
});

test('a rear-drive design builds as before', () => {
  const a = newDesign('1/32'), b = newDesign('1/32');
  b.drivetrain.shaft.motorX = 5; b.drivetrain.belt.rearTeeth = 30; // settings of layouts it does not use
  assert.deepEqual(bounds(engine.build(a).chassis!), bounds(engine.build(b).chassis!));
  assert.equal(partsLayout(a).rods, undefined);
});
