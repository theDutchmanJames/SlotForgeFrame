// The pod's mounts on the chassis: their height, the rails between them, the recess for a screw head, an imported pod
// whose lugs lie higher than the plate; and body mounts with a height each.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import type { Manifold } from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { anvilChassis, applyAnvilSpots, anvilChanges, postTops, readAnvilChassis, ANVIL_CHASSIS_FORMAT } from '../src/anvil.ts';
import { cleanDesign, find, newDesign, partsLayout, podLayout } from '../src/model.ts';
import type { BuiltMesh, Design, MountRails } from '../src/model.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
const solidOf = (m: BuiltMesh) => new wasm.Manifold(new wasm.Mesh({ numProp: 3, vertProperties: m.positions, triVerts: m.indices }));
// How much of a part lies in a box, 0 to 1.
function filled(part: Manifold, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
  const box = wasm.Manifold.cube([x1 - x0, y1 - y0, z1 - z0]).translate([x0, y0, z0]);
  return part.intersect(box).volume() / box.volume();
}
const mountsOf = (d: Design) => find(d.chassis, 'podMounts')!.params;
const T = 1.5; // the plate

// A pod as people bring them in: a floor with walls, four lugs `lugZ` above its underside, and room for the gear on
// one side of the rear wall. Its front is at 0, its axle at 50.
function makePod(d: Design, lugZ: number, gearSide: 1 | -1 = 1, key = 'own') {
  const { Manifold } = wasm, box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => Manifold.cube([x1 - x0, y1 - y0, z1 - z0]).translate([x0, y0, z0]);
  const cyl = (x: number, y: number, z0: number, z1: number, r: number) => Manifold.cylinder(z1 - z0, r, r, 32).translate([x, y, z0]);
  const mounts = [[-4, 10], [-4, -10], [60, 10], [60, -10]], z1 = lugZ + 1.5;
  let pod = box(0, -12, 0, 56, 12, 6).subtract(box(6, -10, 1.5, 44, 10, 7));
  for (const [x, y] of mounts) pod = pod.add(cyl(x, y, lugZ, z1, 3)).add(box(Math.min(x, 28), y - 3, lugZ, Math.max(x, 28), y + 3, z1).intersect(x < 0 ? box(-4, -20, 0, 1, 20, 20) : box(55, -20, 0, 60, 20, 20)));
  // The rear wall stands higher on the side without the gear.
  pod = pod.add(gearSide > 0 ? box(40, -12, 0, 56, 0, 14) : box(40, 0, 0, 56, 12, 14)).subtract(gearSide > 0 ? box(38, 0.5, -1, 57, 11, 20) : box(38, -11, -1, 57, -0.5, 20));
  for (const [x, y] of mounts) pod = pod.subtract(cyl(x, y, -1, 20, 0.9));
  pod = pod.subtract(Manifold.cylinder(60, 1.3, 1.3, 32, true).rotate([90, 0, 0]).translate([50, 0, 8]));
  const mesh = pod.getMesh(), n = mesh.numProp, positions = new Float32Array((mesh.vertProperties.length / n) * 3);
  for (let i = 0; i < positions.length / 3; i++) for (let k = 0; k < 3; k++) positions[i * 3 + k] = mesh.vertProperties[i * n + k];
  engine.setMesh({ key, positions, indices: mesh.triVerts });
  d.pod.imported = { mesh: key, name: 'Own pod', mounts, holeD: 1.8, axleX: 50, axleZ: 8, box: [-7, 63, 14] };
  d.drivetrain.drives = gearSide > 0 ? 'right' : 'left';
  return d;
}
const titles = (d: Design) => engine.build(d).notes.filter((n) => !n.ok).map((n) => n.title);

test('mounts raised above the plate carry the pod’s lugs with them, and only there', () => {
  const d = newDesign(), z0 = d.car.clearance, flat = engine.build(d);
  mountsOf(d).padH = 2;
  const out = engine.build(d), chassis = solidOf(out.chassis), pod = solidOf(out.pod!), was = solidOf(flat.pod!);
  assert.deepEqual(out.notes.filter((n) => !n.ok).map((n) => n.title), flat.notes.filter((n) => !n.ok).map((n) => n.title));
  for (const [x, y] of podLayout(d).points) {
    const s = Math.sign(x - 40), a = x + s * 1.3, b = x + s * 2; // the outer side of the pad, clear of the hole
    const at = (z: number, part: Manifold) => filled(part, Math.min(a, b), y - 0.4, z, Math.max(a, b), y + 0.4, z + 0.2);
    assert.ok(at(z0 + T + 1.7, chassis) > 0.98, 'the mount reaches 2 mm up');
    assert.ok(at(z0 + T + 2.1, chassis) < 0.01 && at(z0 + T + 2.1, pod) > 0.98, 'the lug lies on it');
    assert.ok(at(z0 + T + 0.1, was) > 0.98 && at(z0 + T + 0.1, pod) < 0.01, 'and no longer on the plate');
  }
  assert.ok(chassis.volume() - solidOf(flat.chassis).volume() < 4 * Math.PI * 2.9 ** 2 * 2, 'nothing else grew');
});

test('raised further round the pads, and rails between the mounts', () => {
  const d = newDesign(), z0 = d.car.clearance, p = mountsOf(d), pts = podLayout(d).points;
  const front = Math.min(...pts.map((q) => q[0])), rear = Math.max(...pts.map((q) => q[0]));
  p.padH = 1;
  const plain = solidOf(engine.build(d).chassis).volume();
  p.mountAround = 1.5;
  assert.ok(solidOf(engine.build(d).chassis).volume() > plain + 5);
  p.mountAround = 0;
  for (const [rails, across] of [['ends', true], ['all', true], ['sides', false]] as [MountRails, boolean][]) {
    p.mountRails = rails; p.mountRailH = 1; p.mountRailW = 3;
    const out = engine.build(d), chassis = solidOf(out.chassis);
    for (const x of [front, rear]) assert.equal(filled(chassis, x - 1, -6, z0 + 0.1, x + 1, -3, z0 + T + 0.9) > 0.98, across, `${rails} at ${x}`);
    assert.ok(out.notes.find((n) => n.title === 'Pod fits its opening')?.ok, rails);
    // This pod is wider than its mounts, so the straight way along each side crosses it.
    assert.equal(out.notes.some((n) => /takes most of the rails/.test(n.title)), rails !== 'ends');
  }
  // In a lattice the rail is solid plate all the way down; higher than the lugs, it keeps clear of them.
  find(d.chassis, 'fill')!.params.style = 'lattice';
  p.mountRails = 'ends'; p.mountRailH = 4;
  const tall = engine.build(d), chassis = solidOf(tall.chassis);
  assert.ok(filled(chassis, front - 1, -2, z0 + 0.1, front + 1, 2, z0 + T + 3.9) > 0.98);
  assert.ok(tall.notes.find((n) => n.title === 'Pod fits its opening')?.ok);
});

test('a recess under the pod’s screws', () => {
  const d = newDesign(), z0 = d.car.clearance, p = mountsOf(d);
  assert.equal(p.recessDepth, 0, 'none unless asked for');
  const flat = solidOf(engine.build(d).chassis).volume();
  p.recessDepth = 0.8; p.recessD = 4;
  const [x, y] = podLayout(d).points[0], out = engine.build(d), chassis = solidOf(out.chassis);
  assert.ok(filled(chassis, x - 1.2, y - 1.2, z0, x + 1.2, y + 1.2, z0 + 0.79) < 0.001);
  assert.ok(Math.abs(flat - chassis.volume() - 4 * (Math.PI * (4 - 0.81) * 0.8)) < 4, `${flat - chassis.volume()} mm³ less`);
  assert.ok(!titles(d).some((t) => /pod screw/i.test(t)));
  p.recessDepth = 1.2;
  assert.ok(titles(d).includes('The pod screws have too little left to hold'));
  p.padH = 2;
  assert.ok(!titles(d).includes('The pod screws have too little left to hold'), 'a higher mount has room for it');
});

test('an imported pod: no slot of Frame’s own behind it, and its lugs measured', () => {
  const d = makePod(newDesign(), 3.2), z0 = d.car.clearance;
  find(d.chassis, 'fill')!.params.style = 'closed';
  const out = engine.build(d);
  assert.equal(d.drivetrain.layout, 'inline');
  // Behind the pod's opening the plate is whole, on both sides.
  const back = d.car.wheelbase - 50 + 56 + find(d.chassis, 'podOpening')!.params.gap;
  for (const y of [-5.5, 2]) assert.ok(filled(solidOf(out.chassis), back + 0.2, y, z0 + 0.1, back + 1.2, y + 3.5, z0 + 1.4) > 0.98, `closed at ${y}`);
  // Its open side stays free for the gear, and only that far.
  const g = partsLayout(d).gear!, gear = wasm.Manifold.cylinder(g.width, g.d / 2, g.d / 2, 64, true).rotate([90, 0, 0]).translate([g.x, g.y, g.z]);
  assert.ok(solidOf(out.chassis).intersect(gear).volume() < 0.01);
  assert.equal('lugZ' in out.top && out.top.lugZ, 3.2);
  const note = out.notes.find((n) => /do not rest on its mounts/.test(n.title))!;
  assert.deepEqual([note.fix!.path.split('.').pop(), note.fix!.value], ['padH', 1.7]);
  mountsOf(d).padH = 1.7;
  mountsOf(d).mountRails = 'ends'; mountsOf(d).mountRailH = 1.7;
  const fixed = engine.build(d);
  assert.deepEqual(fixed.notes.filter((n) => !n.ok && /lug|mounts|overlap|pieces/i.test(n.title)).map((n) => n.title), []);
  assert.ok(solidOf(fixed.chassis).intersect(solidOf(fixed.pod!)).volume() < 0.5);
  mountsOf(d).padH = 3;
  assert.ok(titles(d).includes('The pod’s mounts stand too high'.replace('’', "'")));
});

test('the gear on the closed side of an imported pod is noticed', () => {
  for (const side of [1, -1] as const) {
    const d = makePod(newDesign(), T, side), title = 'The gear is on the closed side of the pod';
    assert.ok(!titles(d).includes(title), `right as it is (${side})`);
    d.drivetrain.drives = side > 0 ? 'left' : 'right';
    const note = engine.build(d).notes.find((n) => n.title === title);
    assert.deepEqual(note?.fix && [note.fix.path, note.fix.value], ['drivetrain.drives', side > 0 ? 'right' : 'left']);
  }
});

test('the pod mount settings are read back from a file, and an older file gets none', () => {
  const d = newDesign(), p = mountsOf(d);
  Object.assign(p, { padH: 2, mountAround: 1, mountRails: 'all', mountRailW: 2, mountRailH: 1.5, recessD: 5, recessDepth: 1 });
  assert.deepEqual(mountsOf(cleanDesign(JSON.parse(JSON.stringify(d)))), p);
  const old = JSON.parse(JSON.stringify(d));
  old.chassis.features.find((f: { type: string }) => f.type === 'podMounts').params = { hole: 1.8, padD: 5.8, mountRails: 'x' };
  const back = mountsOf(cleanDesign(old));
  assert.deepEqual([back.padH, back.mountRails, back.recessDepth], [0, 'none', 0]);
});

test('each body mount can have a height of its own', () => {
  const d = newDesign(), p = find(d.chassis, 'bodyMounts')!.params;
  p.posts[1].h = 7;
  assert.deepEqual(postTops(d, engine.build(d)).map((t) => Math.round(t * 100) / 100), [7.5, 10.5]);
  assert.deepEqual(postTops(d, null), [7.5, 10.5], 'without a model too');
  assert.equal(find(cleanDesign(JSON.parse(JSON.stringify(d))).chassis, 'bodyMounts')!.params.posts[1].h, 7);
  const bad = JSON.parse(JSON.stringify(d)); bad.chassis.features.find((f: { type: string }) => f.type === 'bodyMounts').params.posts[1].h = 'x';
  assert.equal('h' in find(cleanDesign(bad).chassis, 'bodyMounts')!.params.posts[1], false);
  // On a kick-up too: upright, to its own height.
  const kick = find(d.chassis, 'kickup')!; kick.enabled = true;
  p.posts[1].along = kick.params.fold + 6; p.posts[1].h = 12;
  assert.ok(Math.abs(postTops(d, engine.build(d))[1] - (d.car.clearance + T + 12)) < 0.02);
});

test('heights from Anvil go to each mount, and the same file again changes nothing', () => {
  const d = newDesign(), p = find(d.chassis, 'bodyMounts')!.params;
  const file = readAnvilChassis(JSON.stringify({ format: ANVIL_CHASSIS_FORMAT, version: 1, chassis: { wheelbase: d.car.wheelbase, posts: [{ along: -8, side: 0, top: 8 }, { along: 60, side: 12, top: 9.5 }] } }));
  assert.match(anvilChanges(d, file).find((c) => c.key === 'posts')!.now, /4\.5 to 6/);
  applyAnvilSpots(d, file.posts, d.car.wheelbase);
  assert.deepEqual([p.height, p.posts], [4.5, [{ along: -8, side: 0 }, { along: 60, side: 12, h: 6 }]]);
  assert.deepEqual(anvilChanges(d, file).filter((c) => c.key === 'posts'), []);
});

test('found in review: a pod on top of the plate, mounts a hair too high, screws on the middle, and the way through Anvil', () => {
  // On top of the plate, the rails stop at the pod's floor.
  const top = newDesign(), base = find(top.pod, 'base')!.params;
  base.onTop = true; base.drop = -T;
  Object.assign(mountsOf(top), { padH: 2, mountRails: 'all', mountRailH: 1 });
  assert.ok(engine.build(top).notes.find((n) => n.title === 'Pod fits its opening')?.ok);
  // Mounts a hair into the lugs stay, and are named.
  const d = makePod(newDesign(), 3.2), z0 = d.car.clearance;
  mountsOf(d).padH = 1.8;
  const out = engine.build(d), [x, y] = podLayout(d).points[0];
  assert.ok(filled(solidOf(out.chassis), x - 2, y - 0.4, z0 + 2.5, x - 1.3, y + 0.4, z0 + 3.1) > 0.98);
  assert.ok(out.notes.some((n) => n.title === "The pod's mounts stand too high" && n.fix!.value === 1.7));
  // One screw in front on the middle, two behind: the rails run out from it.
  const three = makePod(newDesign(), T);
  three.pod.imported!.mounts = [[-4, 0], [60, 10], [60, -10]];
  Object.assign(mountsOf(three), { mountRails: 'all', mountRailH: 1 });
  assert.ok(solidOf(engine.build(three).chassis).volume() > 0);
  // A mount on the kick-up keeps its own height through Anvil, and so does one Anvil gives no top for.
  const k = newDesign(), p = find(k.chassis, 'bodyMounts')!.params, kick = find(k.chassis, 'kickup')!;
  kick.enabled = true;
  p.posts = [{ along: -9.5, side: 0 }, { along: kick.params.fold + 6, side: 0, h: 12 }];
  const tops = postTops(k, engine.build(k));
  applyAnvilSpots(k, [{ along: -8, side: 0, top: tops[0] }, { along: kick.params.fold + 6, side: 0, top: tops[1] }], k.car.wheelbase);
  assert.deepEqual(p.posts.map((q) => q.h), [undefined, 12]);
  applyAnvilSpots(k, p.posts.map((q) => ({ along: q.along, side: q.side })), k.car.wheelbase);
  assert.deepEqual(p.posts.map((q) => q.h), [undefined, 12]);
  // Anvil's copy of the builder does not know such mounts: the chassis goes as a finished model.
  const sent = anvilChassis(k, engine.build(k));
  assert.equal('frame' in sent.chassis, false);
  assert.ok(sent.warnings.some((w) => /finished model/.test(w)));
  delete p.posts[1].h;
  assert.equal('frame' in anvilChassis(k, engine.build(k)).chassis, true);
});
