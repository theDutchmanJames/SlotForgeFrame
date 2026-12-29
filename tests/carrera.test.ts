import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, gearsFor, newOnePieceDesign, newShape, find, checks, decodeProject, encodeProject, partsLayout, podLayout, moveRear, cleanPart, type Built as FrameBuilt, type Check, type Design, type Feature } from '../src/model.ts';
import { newCarrera124, blankCarrera, guideArm, chipBoard, axleBar, postsOffArm, carreraParts, CARRERA_CHIP, DROP_ARM } from '../src/carrera.ts';
import { anvilChassis } from '../src/anvil.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
type Tri = { positions: ArrayLike<number>; indices: ArrayLike<number> };
const solidOf = (m: Tri) => new wasm.Manifold(new wasm.Mesh({ numProp: 3, vertProperties: Float32Array.from(m.positions as number[]), triVerts: Uint32Array.from(m.indices as number[]) }));
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => wasm.Manifold.cube([x1 - x0, y1 - y0, z1 - z0]).translate([x0, y0, z0]);
const across = (x: number, z: number, half: number, d: number) => wasm.Manifold.cylinder(2 * half, d / 2, d / 2, 48, true).rotate([90, 0, 0]).translate([x, 0, z]);
const P = {
  guide: (d: Design) => find(d.chassis, 'guide')!.params, up: (d: Design) => find(d.pod, 'uprights')!.params, lugs: (d: Design) => find(d.pod, 'lugs')!.params,
  front: (d: Design) => find(d.chassis, 'frontAxle')!.params, base: (d: Design) => find(d.pod, 'base')!.params, chip: (d: Design) => (d.chassis.features.find((f) => f.type === 'chip') as Feature<'chip'>).params,
};
type Loose = { name: string; mesh: Tri; part: string; own?: boolean };
type Built = { chassis: Tri; pod: Tri | null; print: { chassis: Tri; pod: Tri | null }; extras: Loose[]; notes: Check[] };
const build = (d: Design) => engine.build(d) as unknown as Built;
const faults = (d: Design, b: Built) => [...b.notes, ...checks(d)].filter((n) => !n.ok && !n.soft).map((n) => n.title);
const extra = (b: Built, name: string) => solidOf(b.extras.find((e) => e.name === name)!.mesh);
// The chassis and the pod without the loose parts that are shown on them.
function bare(b: Built) {
  return { chassis: solidOf(b.print.chassis), pod: solidOf(b.print.pod!) };
}
const inOnePiece = (m: ReturnType<typeof solidOf>) => m.decompose().filter((q) => q.volume() > 0.05).length === 1;

test('the Carrera 124 start builds without a fault, and so does its blank one', () => {
  for (const d of [newCarrera124(), blankCarrera()]) {
    const b = build(d);
    assert.deepEqual(faults(d, b), []);
    assert.deepEqual(b.extras.map((e) => e.name).sort(), ['axle bar', 'front axle bar', 'guide arm', 'motor strap']);
    const { chassis, pod } = bare(b);
    for (const [name, m] of [['chassis', chassis], ['pod', pod], ...b.extras.map((e) => [e.name, solidOf(e.mesh)] as const)] as const) assert.ok(inOnePiece(m), `${name} is in one piece`);
  }
});

// Everything on the car, printed and bought, against everything else.
test('no two parts of the start stand in each other', () => {
  const changes: [string, (d: Design) => void][] = [['as it starts', () => {}], ['gear left', (d) => { d.drivetrain.drives = 'left'; }], ['M1 gears', (d) => { d.drivetrain.gear = 'cr24-sw-46-14'; }], ['pod sideways', (d) => { P.base(d).sideways = -1; }]];
  for (const [name, change] of changes) {
    const d = newCarrera124();
    change(d);
    const b = build(d), L = partsLayout(d), z = d.car.clearance + 2 + P.chip(d).postH, c = chipBoard(P.chip(d));
    const all: [string, ReturnType<typeof solidOf>][] = [['chassis', solidOf(b.print.chassis)], ['pod', solidOf(b.print.pod!)], ...b.extras.map((e) => [e.name, solidOf(e.mesh)] as [string, ReturnType<typeof solidOf>]),
      ['front axle', across(0, L.axles[0].z, 40, 3)], ['rear axle', across(L.axles[1].x, L.axles[1].z, 40, 3)], ['decoder', box(c.x0, c.y0, z, c.x1, c.y1, z + 1.6)],
      ['motor', box(L.motor.x - 12.1, L.motor.y - 15.5, L.motor.z - 7, L.motor.x + 12.1, L.motor.y + 15.5, L.motor.z + 7).add(box(L.motor.x - 7.9, L.motor.y - 15.5, L.motor.z - 9.15, L.motor.x + 7.9, L.motor.y + 15.5, L.motor.z + 9.15))],
      ['gear', wasm.Manifold.cylinder(3, 13, 13, 48, true).rotate([90, 0, 0]).translate([L.gear!.x, L.gear!.y, L.gear!.z])],
      ...L.wheels.map((w, i) => [`tyre ${i}`, wasm.Manifold.cylinder(w.w, w.d / 2, w.d / 2, 48, true).rotate([90, 0, 0]).translate([w.x, w.y, w.z])] as [string, ReturnType<typeof solidOf>])];
    const bought = /axle$|gear|tyre|motor$/;
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      if (bought.test(all[i][0]) && bought.test(all[j][0])) continue; // the gear on its axle, the axle in its wheels
      const v = all[i][1].intersect(all[j][1]).volume();
      assert.ok(v < 0.06, `${name}: ${all[i][0]} in ${all[j][0]}: ${v.toFixed(2)} mm³`);
    }
  }
});

test('nothing on the pod is too thin to print', () => {
  // Cut level every half millimetre, no island narrower than two lines is left on its own.
  const pod = solidOf(build(newCarrera124()).print.pod!), top = pod.boundingBox().max[2];
  for (let z = 3; z < top; z += 0.5) for (const part of pod.slice(z).decompose()) assert.ok(!part.offset(-0.35, 'Round').isEmpty(), `a sliver of ${part.area().toFixed(2)} mm² at ${z}`);
});

test('what is printed is each part by itself', () => {
  const plate = newDesign('1/32');
  P.guide(plate).holds = 'plate';
  find(plate.chassis, 'bodyMounts')!.enabled = false;
  for (const d of [newCarrera124(), plate]) {
    const b = build(d), whole = solidOf(b.chassis).volume();
    assert.ok(inOnePiece(solidOf(b.print.chassis)) && inOnePiece(solidOf(b.print.pod!)));
    const loose = b.extras.filter((e) => e.part !== 'pod').reduce((t, e) => t + solidOf(e.mesh).volume(), 0);
    const printed = solidOf(b.print.chassis).volume();
    assert.ok(loose > 1 && Math.abs(whole - loose - printed) < 1, `shown ${whole.toFixed(1)}, printed ${printed.toFixed(1)}, loose ${loose.toFixed(1)}: ${b.extras.map((e) => e.name)}`);
  }
});

test('things in each other\'s way are reported', () => {
  const said = (change: (d: Design) => void) => { const d = newCarrera124(); change(d); return faults(d, build(d)); };
  for (const along of [58, 65]) assert.ok(said((d) => { P.chip(d).along = along; }).includes('The decoder runs into the motor mount'));
  assert.ok(said((d) => { P.chip(d).side = 12; }).includes('The decoder runs into a tyre'));
  assert.ok(said((d) => { P.front(d).capS = 60; }).includes('The front axle bar runs into a front tyre'));
});

test('a strap over the motor keeps clear of the rear axle in every layout', () => {
  for (const scale of ['1/32', '1/24'] as const) for (const layout of ['inline', 'sidewinder', 'anglewinder'] as const) for (const builtIn of [false, true]) {
    const d = newDesign(scale);
    d.drivetrain.layout = layout;
    d.drivetrain.gear = gearsFor(d)[0].id;
    P.base(d).builtIn = builtIn;
    find(d.pod, 'motorSeat')!.params.strap = true;
    const strap = extra(build(d), 'motor strap'), L = partsLayout(d);
    assert.ok(strap.intersect(across(L.axles[1].x, L.axles[1].z, 40, d.car.axleD)).volume() < 0.01, `${scale} ${layout} ${builtIn}`);
    assert.ok(inOnePiece(strap));
  }
});

test('the front bar leaves the axle free however far apart its screws are', () => {
  for (const [capS, spread] of [[52, 46], [40, 34], [30, 46]]) {
    const d = newCarrera124();
    Object.assign(P.front(d), { capS, spread });
    const b = build(d), axle = across(0, partsLayout(d).axles[0].z, 45, 3);
    assert.ok(axle.intersect(extra(b, 'front axle bar')).volume() < 0.01 && axle.intersect(solidOf(b.print.chassis)).volume() < 0.01, `${capS} / ${spread}`);
  }
});

test('a head recess is as long as its slot', () => {
  const d = newCarrera124();
  Object.assign(find(d.chassis, 'podMounts')!.params, { slotL: 2, recessD: 4.5, recessDepth: 1 });
  const chassis = solidOf(build(d).print.chassis), [x, y] = podLayout(d).points[2];
  for (const go of [-1, 0, 1]) assert.ok(chassis.intersect(wasm.Manifold.cylinder(0.9, 2.15, 2.15, 32).translate([x + go, y, d.car.clearance])).volume() < 0.01);
});

test('every gear pair, gear side, motor length and wheelbase fits', () => {
  const tries: [string, (d: Design) => void][] = [];
  for (const gear of ['cr24-sw-50-10', 'cr24-sw-48-12', 'cr24-sw-46-14']) for (const side of ['right', 'left'] as const) tries.push([`${gear} ${side}`, (d) => { d.drivetrain.gear = gear; d.drivetrain.drives = side; }]);
  for (const length of [30.5, 32]) tries.push([`can ${length}`, (d) => { d.custom = { motor: { mine: { ...partsMotor, length } } }; d.drivetrain.motor = 'mine'; }]);
  for (const wb of [95, 119.5]) tries.push([`wheelbase ${wb}`, (d) => { const from = d.car.wheelbase; d.car.wheelbase = wb; moveRear(d, from, wb); }]);
  tries.push(['built in', (d) => { P.base(d).builtIn = true; }]);
  const partsMotor = { name: 'Mine', length: 31, width: 24.2, height: 18.3, bossD: 8.5, bossL: 2, endD: 6.15, endL: 1.6, shaftD: 2, shaftOut: 8.5, pitch: 0, screwTilt: 0, tabSpan: 19.1, tabAngle: 0, tabW: 2, tabOut: 3, confirmed: false };
  for (const [name, change] of tries) {
    const d = newCarrera124();
    change(d);
    assert.deepEqual(faults(d, build(d)), [], name);
  }
});

test('the axle bar slides free from end to end, and its screws bite in the pod', () => {
  const d = newCarrera124(), b = build(d), bar = extra(b, 'axle bar'), { pod, chassis } = bare(b), p = P.up(d), wb = d.car.wheelbase;
  for (const go of [-p.barSlot / 2, -0.3, 0, p.barSlot / 2]) {
    const at = bar.translate([go, 0, 0.001]);
    assert.ok(at.intersect(pod).volume() < 0.05, `clear of the pod at ${go}`);
    assert.ok(at.intersect(chassis).volume() < 0.05, `clear of the chassis at ${go}`);
  }
  const m = partsLayout(d).motor;
  assert.ok(bar.intersect(box(m.x - m.width / 2, m.y - m.length / 2, m.z - m.height / 2, m.x + m.width / 2, m.y + m.length / 2, m.z + m.height / 2)).volume() < 0.01, 'clear of the motor');
  // Under each slot the pod has a hole as wide as the screw, with material round it.
  for (const s of [1, -1]) {
    const pin = (r: number) => wasm.Manifold.cylinder(1, r, r, 32).translate([wb + p.barBack, (s * p.barS) / 2, 5.5]);
    assert.ok(pod.intersect(pin(p.barScrew / 2)).volume() < 0.01 && pod.intersect(pin(p.barScrew / 2 + 1)).volume() > 1);
  }
});

test('the guide arm moves free between its ends, and stops where it should', () => {
  for (const press of ['leaf', 'coil', 'cable', 'none'] as const) {
    const d = newCarrera124(), g = P.guide(d);
    g.press = press;
    // The coil's bar stands ahead of the decoder's window, so the board goes up, and back from the front axle's bar.
    if (press === 'coil') Object.assign(P.chip(d), { postH: 9, along: P.chip(d).along + 2 });
    const b = build(d), arm = extra(b, 'guide arm'), { chassis } = bare(b), a = guideArm(d)!;
    assert.deepEqual(faults(d, b), [], press);
    const zh = d.car.clearance + find(d.chassis, 'outline')!.params.thickness + g.hingeD / 2 + 0.3;
    const at = (lift: number) => arm.translate([-a.hinge, 0, -zh]).rotate([0, (Math.atan2(lift, g.hingeL) * 180) / Math.PI, 0]).translate([a.hinge, 0, zh]);
    const front = solidOf(b.extras.find((e) => e.name === 'front axle bar')!.mesh), axle = across(0, partsLayout(d).axles[0].z, 40, 3), brd = chipBoard(P.chip(d)), z = d.car.clearance + 2 + P.chip(d).postH;
    const board = box(brd.x0, brd.y0, z, brd.x1, brd.y1, z + 1.6);
    for (let i = 0; i <= 9; i++) {
      const lift = -0.95 * g.hingeDrop + (i / 9) * (g.hingeRise + 0.95 * g.hingeDrop);
      for (const [name, other] of [['chassis', chassis], ['front bar', front], ['axle', axle], ['decoder', board]] as const) assert.ok(at(lift).intersect(other).volume() < 0.05, `${press}: ${name} at ${lift.toFixed(1)}`);
    }
    // The guide goes down when it drops, and a little past the end the arm rests on the plate.
    assert.ok(at(-g.hingeDrop).boundingBox().min[2] < arm.boundingBox().min[2] - 3);
    assert.ok(at(-g.hingeDrop - 0.8).intersect(chassis).volume() > 0.2, `${press}: it stops`);
  }
});

test('an arm that hits something is reported', () => {
  const thick = newCarrera124();
  P.guide(thick).hingeT = 9;
  assert.ok(faults(thick, build(thick)).some((t) => /guide arm runs into/.test(t)));
  const back = newCarrera124();
  P.guide(back).hingeL = 95;
  assert.ok(faults(back, build(back)).some((t) => /hinge runs into the motor/.test(t)));
  const low = newCarrera124();
  P.chip(low).along = 14;
  assert.ok(faults(low, build(low)).includes('The decoder runs into an axle') || faults(low, build(low)).includes('The decoder runs into the front axle bar'));
});

test('body posts move out of the arm\'s way', () => {
  const d = newCarrera124(), posts = find(d.chassis, 'bodyMounts')!.params.posts;
  assert.equal(postsOffArm(d), 0, 'the start has them out of the way already');
  posts.push({ along: -15, side: 5 }, { along: 60, side: 5 });
  assert.ok(faults(d, build(d)).includes('A body mount stands in the guide arm\'s opening'));
  assert.equal(postsOffArm(d) >= 1, true);
  assert.ok(posts.at(-2)!.side > 14 && posts.at(-1)!.side === 5);
});

test('the decoder stands on its posts with its windows open', () => {
  const d = newCarrera124(), b = build(d), { chassis } = bare(b), c = chipBoard(P.chip(d)), z0 = d.car.clearance;
  for (const w of [[c.led!.x, c.led!.y, 2], [c.sw!.x, c.sw!.y, 2]]) assert.ok(chassis.intersect(box(w[0] - w[2] / 2, w[1] - w[2] / 2, z0 - 1, w[0] + w[2] / 2, w[1] + w[2] / 2, z0 + 8)).volume() < 0.01);
  const top = z0 + 2 + CARRERA_CHIP.postH;
  for (const [x, y] of c.posts) assert.ok(Math.abs(chassis.intersect(box(x - 2, y - 2, 0, x + 2, y + 2, 50)).boundingBox().max[2] - top) < 0.01);
  assert.ok(Math.abs(c.posts[0][1] - c.posts[1][1]) === 37.8);
});

test('the front axle turns free under its bar, with and without a spring', () => {
  for (const [travel, spring] of [[0, 0], [2, 0], [2, 4]]) {
    const d = newCarrera124();
    Object.assign(P.front(d), { capTravel: travel, capSpring: spring });
    const b = build(d), bar = extra(b, 'front axle bar'), { chassis } = bare(b), z = partsLayout(d).axles[0].z;
    assert.deepEqual(faults(d, b), []);
    assert.ok(inOnePiece(bar));
    for (const up of travel ? [0, travel] : [0]) assert.ok(across(0, z + up, 45, 3).intersect(bar).volume() < 0.01 && across(0, z + up, 45, 3).intersect(chassis).volume() < 0.01, `travel ${travel}, up ${up}`);
    assert.ok(bar.intersect(chassis).volume() < 0.05);
  }
});

test('front and rear screws can have their own spacing, and slots', () => {
  const d = newCarrera124(), ys = podLayout(d).points.map((p) => p[1]);
  assert.deepEqual(ys, [10, -10, 14.5, -14.5]);
  const plain = newDesign('1/32');
  assert.deepEqual(podLayout(plain).points.map((p) => p[1]), [10, -10, 10, -10]);
  P.base(d).own = true;
  find(d.chassis, 'podMounts')!.params.slotL = 2;
  const b = build(d), { chassis } = bare(b), [x, y] = podLayout(d).points[2];
  for (const go of [-1, 0, 1]) assert.ok(chassis.intersect(wasm.Manifold.cylinder(30, 0.8, 0.8, 24).translate([x + go, y, 0])).volume() < 0.01);
  assert.deepEqual(faults(d, b), []);
});

test('Carrera\'s own arm is shown but marked, so it is not exported', () => {
  const d = newCarrera124();
  P.guide(d).hingeOwn = true;
  const e = build(d).extras.find((q) => q.name === 'guide arm')!;
  assert.equal(e.own, true);
});

test('files with these parts are refused by an older Frame; other files stay as they were', () => {
  const d = newCarrera124(), text = encodeProject(d), back = decodeProject(text);
  assert.equal(JSON.parse(text).version, 3);
  assert.deepEqual(back.chassis.features.map((f) => f.params), d.chassis.features.map((f) => f.params));
  assert.deepEqual(back.pod.features.map((f) => f.params), d.pod.features.map((f) => f.params));
  for (const s of ['1/32', '1/24', '1/43', '1/64'] as const) { assert.equal(JSON.parse(encodeProject(newDesign(s))).version, 1); assert.equal(carreraParts(newDesign(s)), false); }
  const part = cleanPart('pod', { drivetrain: d.drivetrain, features: d.pod.features }) as { features: Design['pod']['features'] };
  assert.equal((part.features.find((f) => f.type === 'uprights') as Feature<'uprights'>).params.bar, true);
});

test('what a file brings is checked', () => {
  const d = newCarrera124();
  Object.assign(P.guide(d), { hingeL: 1e9, hingeD: -3, neckW: NaN, press: 'magic', hingeOwn: 'yes' });
  Object.assign(P.up(d), { barSlot: 99, barS: -1 });
  Object.assign(P.front(d), { capAhead: -50, mount: 'glue' });
  Object.assign(P.chip(d), { ledD: 1e6, postY: 'x' });
  const q = decodeProject(JSON.stringify({ ...d, format: 'slotforge-frame-project', version: 3 })), g = P.guide(q);
  assert.deepEqual([g.hingeL, g.hingeD, g.neckW, g.press, g.hingeOwn], [120, 0.8, 14, 'leaf', false]);
  assert.deepEqual([P.up(q).barSlot, P.up(q).barS, P.front(q).capAhead, P.front(q).mount, P.chip(q).ledD], [5, 4, 3, 'bearing', 20]);
  build(q);
});

test('a loose bar is for a motor across the car', () => {
  const d = newDesign('1/32');
  P.up(d).bar = true;
  assert.equal(axleBar(d), null, 'inline: the crown gear is there');
  d.drivetrain.layout = 'sidewinder';
  d.drivetrain.gear = 'si-sw-34-11';
  assert.ok(axleBar(d));
  assert.ok(build(d).extras.some((e) => e.name === 'axle bar'));
});

test('the new parts work in other scales, tray and all', () => {
  for (const scale of ['1/32', '1/24'] as const) {
    const d = newDesign(scale);
    P.guide(d).holds = 'arm';
    P.front(d).mount = 'bar';
    postsOffArm(d);
    d.chassis.features.push(newShape('chip', d));
    const b = build(d), arm = extra(b, 'guide arm');
    assert.ok(inOnePiece(arm));
    assert.ok(!b.notes.some((n) => /catches|falls apart|separate pieces/.test(n.title)), b.notes.filter((n) => !n.ok).map((n) => n.title).join());
  }
});

// Something turned about the arm's hinge until the guide is `lift` higher.
function turned(d: Design, what: ReturnType<typeof solidOf>, lift: number) {
  const a = guideArm(d)!, p = a.p, z0 = d.car.clearance, z = p.hingeBy !== 'clips' ? z0 + find(d.chassis, 'outline')!.params.thickness + p.hingeD / 2 + 0.3 : p.hingeOwn ? z0 + p.hingeT + p.rodD / 2 + 0.2 : z0 + p.rodD / 2 + 0.6;
  return what.translate([-a.hinge, 0, -z]).rotate([0, (Math.atan2(lift, p.hingeL) * 180) / Math.PI, 0]).translate([a.hinge, 0, z]);
}
const veeOn = (d: Design, more: object = {}) => {
  Object.assign(P.guide(d), { holds: 'arm', armShape: 'vee', hingeBy: 'clips', press: 'coil' }, more);
  postsOffArm(d);
  return d;
};

test('a V-shaped arm swings freely with its screw in it, from all the way up to all the way down', () => {
  const c124 = { press: 'cable', hingeRise: 1 };
  for (const [d, spring] of [[veeOn(newDesign('1/32')), 2.5], [veeOn(newDesign('1/24'), { hingeBy: 'pin' }), 2.5], [veeOn(newCarrera124(), c124), 0]] as [Design, number][]) {
    const b = build(d), a = guideArm(d)!, p = a.p, arm = extra(b, 'guide arm'), { chassis } = bare(b);
    assert.deepEqual(faults(d, b).filter((t) => !/test-fit/.test(t)), []);
    assert.ok(inOnePiece(arm) && inOnePiece(chassis));
    // Open between the legs.
    const mid = (p.along + p.armScrewX + 5 + a.hinge) / 2;
    assert.equal(arm.intersect(box(mid - 1, -2, -5, mid + 1, 2, 30)).volume(), 0);
    const x = a.screwX!, screw = wasm.Manifold.cylinder(25, p.armScrewD / 2, p.armScrewD / 2, 24).translate([x, 0, d.car.clearance + 1]);
    for (const lift of [p.hingeRise, 0, -p.hingeDrop / 2, -p.hingeDrop]) {
      assert.ok(turned(d, screw, lift).intersect(chassis).volume() < 0.01, `the screw at ${lift}`);
      assert.ok(turned(d, arm, lift).intersect(chassis).volume() < 0.1, `the arm at ${lift}`);
    }
    assert.ok(screw.intersect(arm).volume() > 0.5, 'the screw bites in the arm');
    const over = chassis.intersect(box(x - 1, 2.5, -5, x + 1, 4, 40)).boundingBox(), under = arm.intersect(box(x - 1, 2.5, -5, x + 1, 4, 40)).boundingBox();
    assert.ok(over.min[2] > under.max[2] + spring, 'room for the spring');
  }
});

test('the hooks snap over the bar, hold it and print flat', () => {
  for (const rodD of [1.6, 2, 3]) {
    const d = veeOn(newDesign('1/32'), { rodD }), b = build(d), a = guideArm(d)!, arm = extra(b, 'guide arm'), z0 = d.car.clearance, z = z0 + rodD / 2 + 0.6, y = (a.clips[0][0] + a.clips[0][1]) / 2;
    const bar = (dia: number) => across(a.hinge, z, 1, dia).translate([0, y, 0]);
    assert.ok(arm.intersect(bar(rodD)).volume() < 0.01, 'the bar turns in the hook');
    assert.ok(bare(b).chassis.intersect(bar(rodD)).volume() > 0.95 * bar(rodD).volume(), 'the bar is there');
    const out = (dia: number) => [0.2, 0.5, 0.8, 1.2, 2].every((dz) => arm.intersect(bar(dia).translate([0, 0, -dz])).volume() < 0.002);
    assert.ok(!out(rodD - 0.25) && out(rodD - 0.8), 'about 0.35 mm tighter than the bar');
    assert.ok(Math.abs(arm.boundingBox().min[2] - z0) < 1e-3);
  }
});

test('a solid arm on clips, and one with a bar and screw', () => {
  for (const more of [{ hingeBy: 'clips', press: 'coil' }, { armScrew: true, press: 'coil' }]) {
    const d = newDesign('1/32');
    Object.assign(P.guide(d), { holds: 'arm', ...more });
    postsOffArm(d);
    const b = build(d);
    assert.deepEqual(faults(d, b).filter((t) => !/test-fit/.test(t)), []);
    assert.ok(inOnePiece(extra(b, 'guide arm')) && inOnePiece(bare(b).chassis));
  }
});

test('what is in the way of the bar over the arm is said', () => {
  const said = (d: Design, re: RegExp) => assert.ok(build(d).notes.some((n) => !n.ok && re.test(n.title)), String(re));
  said(veeOn(newDesign('1/32'), { armScrewX: 18, press: 'cable' }), /front axle is over|runs into something/);
  said(veeOn(newDesign('1/32'), { armScrewX: 29 }), /edge of the arm|at its hinge/);
  said(veeOn(newDesign('1/32'), { press: 'leaf' }), /no leaf spring/);
  said(veeOn(newCarrera124()), /runs into something/);
  const d = veeOn(newDesign('1/32')), a = guideArm(d)!, post = find(d.chassis, 'bodyMounts')!.params.posts[0];
  Object.assign(post, { along: a.screwX!, side: 12 });
  said(d, /body mount stands in the/i);
});

test('the head and the legs of the arm take the shape you give them', () => {
  const armWith = (more: object) => { const d = veeOn(newDesign('1/32'), more), b = build(d); return { d, b, a: guideArm(d)!, arm: extra(b, 'guide arm') }; };
  const wide = (m: ReturnType<typeof solidOf>, x: number) => { const s = m.intersect(box(x - 0.05, -40, -5, x + 0.05, 40, 60)); return s.isEmpty() ? 0 : s.boundingBox().max[1] - s.boundingBox().min[1]; };
  const high = (m: ReturnType<typeof solidOf>, x: number, y: number) => { const q = m.intersect(box(x - 0.2, y - 0.2, -5, x + 0.2, y + 0.2, 60)).boundingBox(); return q.max[2] - q.min[2]; };
  const plain = armWith({}), g = plain.a.p.along;
  for (const headForm of ['angled', 'round', 'square']) {
    const q = armWith({ headForm, headFront: 11, headBack: 18, headW: 20 });
    assert.ok(inOnePiece(q.arm) && inOnePiece(bare(q.b).chassis), headForm);
    assert.ok(Math.abs(q.arm.boundingBox().min[0] - (g - 11)) < 0.05 && Math.abs(wide(q.arm, g) - 20) < 0.1, headForm);
    assert.ok(high(q.arm, g + 17, 0) > 2 && q.arm.intersect(box(g + 19, -1, -5, g + 20, 1, 30)).volume() === 0, `${headForm} ends 18 behind the guide`);
  }
  // Drawn: wide at the front, narrow at the back.
  const own = armWith({ headForm: 'own', headPts: [[-9, 4], [-4, 12], [6, 6], [15, 7]] });
  assert.ok(inOnePiece(own.arm) && Math.abs(wide(own.arm, g - 4) - 24) < 0.3 && Math.abs(wide(own.arm, g + 6) - 12) < 0.3);
  // Legs: thinner and tapered, or bowed.
  const thin = armWith({ legT: 2, legW: 5, legEndW: 3, hingeT: 4 }), mid = (thin.a.p.armScrewX + g + thin.a.hinge) / 2 + 2;
  const leg = thin.arm.intersect(box(mid, 0, -5, mid + 0.1, 40, 60)).boundingBox();
  assert.ok(Math.abs(leg.max[2] - leg.min[2] - 2) < 0.01 && leg.max[1] - leg.min[1] < 5 && leg.max[1] - leg.min[1] > 3);
  assert.ok(Math.abs(high(thin.arm, g + 6, 5) - 4) < 0.01, 'the head stays as thick');
  assert.ok(wide(armWith({ legBow: 3 }).arm, mid) > wide(plain.arm, mid) + 3);
  // The rounding fills the corner behind the head, and only that.
  assert.ok(armWith({ crotchR: 5 }).arm.volume() > armWith({ crotchR: 0 }).arm.volume() + 3);
  // A solid arm takes the same heads.
  const d = newCarrera124();
  Object.assign(P.guide(d), { headForm: 'round', headFront: 12 });
  assert.ok(inOnePiece(extra(build(d), 'guide arm')));
  // What a file brings.
  Object.assign(P.guide(d), { headForm: 'blob', headPts: [[1, -5], ['x', 2], [1e9, 1e9]], legBow: 1e9 });
  const q = P.guide(decodeProject(encodeProject(d)));
  assert.deepEqual([q.headForm, q.headPts, q.legBow], ['angled', [[1, 0], [120, 60]], 15]);
});

test("a ready-made drop arm: bars and a screw place in the chassis, no arm exported, and a warning where the pod is in its way", () => {
  const d = newDesign('1/24');
  Object.assign(P.guide(d), { holds: 'arm', ...DROP_ARM, hingeOwn: true, press: 'cable' });
  postsOffArm(d);
  const b = build(d);
  assert.deepEqual(faults(d, b).filter((t) => !/test-fit/.test(t)), []);
  assert.ok(inOnePiece(bare(b).chassis));
  assert.equal(b.extras.find((e) => e.name === 'guide arm')!.own, true);
  assert.deepEqual(engine.fitPiece(d).items.map((q) => q.what), ['motor', 'screws', 'bars', 'guide']);
  const s = newDesign('1/32');
  Object.assign(P.guide(s), { holds: 'arm', ...DROP_ARM, hingeOwn: true, press: 'cable' });
  assert.ok(faults(s, build(s)).some((t) => /hinge lies in the motor pod/.test(t)));
});

test('a design saved before the V-shaped arm opens the same', () => {
  const d = newCarrera124(), old = JSON.parse(encodeProject(d)), g = old.chassis.features.find((f: { type: string }) => f.type === 'guide').params;
  for (const k of ['headForm', 'headFront', 'headBack', 'headPts', 'legT', 'legEndW', 'legBow', 'crotchR', 'armShape', 'legW', 'legS', 'hingeBy', 'rodD', 'clipPlay', 'armScrew', 'armScrewD', 'armScrewX', 'armSpring']) delete g[k];
  assert.deepEqual(P.guide(decodeProject(JSON.stringify(old))), P.guide(d));
});

test('Anvil gets it as a finished model', () => {
  const d = newCarrera124(), out = anvilChassis(d, build(d) as unknown as FrameBuilt);
  assert.equal('frame' in out.chassis, false);
  assert.ok(out.warnings.some((w) => /finished model/.test(w)));
});

test('the fit test piece holds what the design uses', () => {
  const d = newCarrera124(), t = engine.fitPiece(d);
  assert.deepEqual(t.items.map((q) => q.what), ['motor', 'screws', 'pin', 'guide', 'board']);
  const m = solidOf(t.mesh);
  assert.ok(inOnePiece(m) && Math.abs(m.boundingBox().min[2]) < 1e-6);
  assert.throws(() => engine.fitPiece(newOnePieceDesign()), /one-piece/);
  assert.deepEqual(engine.fitPiece(newDesign('1/32')).items.map((q) => q.what), ['motor', 'screws', 'guide']);
});
