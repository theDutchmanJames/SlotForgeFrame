// The link with SlotForge Anvil: the chassis file Anvil reads, and the body shown as a ghost.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { readSTL, boundsOf } from '../src/geometry/stl-read.ts';
import { base64ToBytes } from '../src/library-core.ts';
import { anvilChassis, encodeAnvilChassis, readAnvilChassis, applyAnvilSpots, anvilChanges, applyAnvilChanges, postTops, placeBody, hullOf, bodyFit, bodyGuess, findArches, archFit, archNote, ANVIL_CHASSIS_FORMAT } from '../src/anvil.ts';
import { newDesign, newShape, find, cleanDesign, cleanBody, decodeProject, encodeProject, VERSION, checks } from '../src/model.ts';
import { syncReferences } from '../src/feature-tools.ts';
import type { BodyGhost, BodyUp, Design } from '../src/model.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);

// Anvil's own source, when it sits next to this project (it does on the author's computer).
// With it, the file is checked by the very code that will read it.
const anvilRoot = fileURLToPath(new URL('../../Bodyshop/src/', import.meta.url));
// Anvil is moving to TypeScript: each file may be .js or .ts.
// Another app's module, which may be absent: typed loosely (any), never checked against Anvil's files.
const anvil = async (file: string): Promise<any> => {
  const found = [file, file.replace(/\.js$/, '.ts')].find((f) => existsSync(anvilRoot + f));
  return found ? import(pathToFileURL(anvilRoot + found).href).catch(() => null) : null;
};

test('the chassis file carries the wheels, the heights and the body-mount spots', () => {
  const d = newDesign(), built = engine.build(d);
  const { chassis, mesh, warnings } = anvilChassis(d, built);
  assert.equal(chassis.wheelbase, 83.4);
  assert.equal(chassis.clearance, d.car.clearance);
  assert.deepEqual(chassis.front, { diameter: 19.5, width: 9, inOut: 25.5 });
  assert.deepEqual(chassis.rear, { diameter: 20.5, width: 10.5, inOut: 25.75 });
  assert.equal(chassis.guideAhead, 19, 'the guide is 19 mm ahead of the front axle');
  // Posts end on top of the chassis's body mounts: clearance + plate + mount height.
  assert.equal(chassis.deck, 2 + 1.5 + 4);
  // Each spot with where its mount ends, read from the model.
  assert.deepEqual(chassis.posts, [{ along: -9.5, side: 0, top: 7.5 }, { along: 100, side: 0, top: 7.5 }]);
  assert.deepEqual(warnings, []);
  // The model is the chassis and the pod together.
  assert.equal(mesh.indices.length, built.chassis.indices.length + built.pod!.indices.length);
  assert.ok(Math.max(...mesh.indices) < mesh.positions.length / 3);
  // The model goes as built, in the car's frame (Anvil's origin "axle"): the front axle at x = 0,
  // the rear one at x = +wheelbase, the track at z = 0, the centre line at y = 0.
  assert.deepEqual(chassis.stl, { fileName: `${d.name}.stl`, flip: false, origin: 'axle' });
  const b = boundsOf(mesh);
  assert.ok(b.min[0] < 0 && b.max[0] > 83.4, 'the plate reaches past both axles');
  assert.ok(Math.abs(b.min[1] + b.max[1]) < 1, 'centred on the centre line');
  assert.ok(Math.abs(b.min[2] - chassis.clearance) < 0.05, 'the underside is the clearance above the track');
  // Without a body here, Anvil places the chassis by the body's front arch.
  assert.equal(anvilChassis(d, built).placement, null);
});

test('a mount on a raised part ends higher, and the tops say so', () => {
  const d = newDesign(), built = engine.build(d), mounts = find(d.chassis, 'bodyMounts')!;
  const tops = postTops(d, built);
  assert.deepEqual(tops.map((t) => Math.round(t * 100) / 100), [7.5, 7.5]);
  // A taller mount ends higher by as much.
  mounts.params.height = 6;
  assert.deepEqual(postTops(d, engine.build(d)).map((t) => Math.round(t * 100) / 100), [9.5, 9.5]);
  // On the kick-up, ahead of its fold, a mount stands higher than the plate top + height.
  const kick = find(d.chassis, 'kickup')!;
  mounts.params.height = 0.5;
  mounts.params.posts.push({ along: kick.params.fold + 8, side: 0 });
  const raised = postTops(d, engine.build(d));
  assert.ok(Math.abs(raised[0] - 4) < 0.01, 'a flat mount: 2 clearance + 1.5 plate + 0.5');
  assert.ok(raised[1] > 4.5 && raised[2] > 4.5, `the mounts on the kick-up stand higher: ${raised.join(', ')}`);
  // Back from Anvil with the same tops, the height comes from the flat mount, so nothing moves.
  const spots = mounts.params.posts.map((q, i) => ({ ...q, top: raised[i] }));
  applyAnvilSpots(d, spots, d.car.wheelbase);
  assert.equal(mounts.params.height, 0.5);
  assert.deepEqual(postTops(d, engine.build(d)), raised);
});

test('with a body here, the file says where it sits', () => {
  const d = newDesign(), built = engine.build(d);
  // A box 150 long that stands 3 mm above the track, centred between the axles.
  const box = { positions: Float32Array.from([0, -30, 0, 150, -30, 0, 150, 30, 0, 0, 30, 30]), indices: new Uint32Array([0, 1, 2, 0, 2, 3]) };
  d.body = { mesh: 'b', name: 'box', shift: 0, lift: 3, onPlate: false, turn: 0, up: '+z' } as BodyGhost;
  const placed = placeBody(box, d.body, d.car.wheelbase);
  const { chassis, placement } = anvilChassis(d, built, placed);
  assert.equal(chassis.clearance, 3, 'the body is the clearance above the track');
  assert.deepEqual(placement, { frontFromNose: Math.round((75 - 83.4 / 2) * 100) / 100, bodyLength: 150 });
  const file = JSON.parse(encodeAnvilChassis(d, built, placed).text);
  assert.deepEqual(file.placement, placement);
  // Without the placed body the placement is left out, never sent half-made.
  assert.equal(JSON.parse(encodeAnvilChassis(d, built).text).placement, undefined);
});

test('the file carries the design, so Anvil can rebuild the chassis with this builder', () => {
  const d = newDesign();
  d.body = { mesh: 'b', name: 'box', shift: 0, lift: 3, onPlate: false, turn: 0, up: '+z' } as BodyGhost;
  const built = engine.build(d), file = JSON.parse(encodeAnvilChassis(d, built).text), frame = file.chassis.frame;
  assert.equal(frame.version, VERSION);
  assert.equal(frame.design.body, undefined, 'the body is left out');
  assert.ok(d.body, 'and stays in the design here');
  // What Anvil does: clean the design, move the mounts onto its posts, sync, build.
  const again = cleanDesign(frame.design);
  assert.deepEqual(engine.build(again).chassis!.positions.length, built.chassis!.positions.length, 'the same chassis');
  applyAnvilSpots(again, [{ along: -8, side: 0 }, { along: 60, side: 12 }], again.car.wheelbase);
  syncReferences(again);
  const moved = engine.build(again);
  assert.equal(anvilChassis(again, moved).chassis.posts.length, 2);
  assert.ok(postTops(again, moved).every((t) => Math.abs(t - 7.5) < 0.01), 'the mounts are built at the new spots');
  // An imported part cannot be rebuilt in Anvil: said.
  const imp = newDesign();
  imp.pod.imported = { mesh: 'lib', name: 'x', mounts: [], holeD: 1.8, axleX: 0, axleZ: 7.5, box: [0, 10, 10] } as any;
  assert.ok(anvilChassis(imp, built).warnings.some((w) => /imported part/.test(w)));
});

test('a file from Anvil moves the body mounts onto its posts', () => {
  const d = newDesign(), mounts = find(d.chassis, 'bodyMounts')!;
  for (const bad of ['', '{}', '{"format":"other","chassis":{}}', JSON.stringify({ format: ANVIL_CHASSIS_FORMAT, version: 1, chassis: { wheelbase: 'x' } })])
    assert.throws(() => readAnvilChassis(bad));
  assert.throws(() => readAnvilChassis(JSON.stringify({ format: ANVIL_CHASSIS_FORMAT, version: 2, chassis: { wheelbase: 83.4 } })), /newer Anvil/);
  const read = readAnvilChassis(JSON.stringify({ format: ANVIL_CHASSIS_FORMAT, version: 1, chassis: { wheelbase: 83.4, posts: [
    { along: -8, side: 0, top: 8 }, { along: 60, side: -12, top: 9 }, { along: 'x', side: 0 }, { along: 102, side: 0, top: 8 }] } }));
  assert.equal(read.posts.length, 3, 'the spot that cannot be read is left out');
  const done = applyAnvilSpots(d, read.posts, read.wheelbase);
  assert.deepEqual(mounts.params.posts, [{ along: -8, side: 0 }, { along: 60, side: 12, h: 5.5 }, { along: 102, side: 0 }]);
  assert.equal(done.count, 3);
  assert.equal(done.was, 2);
  // The height they share: from the lowest top, with its own for the one that ends higher (8 = 2 clearance + 1.5 plate + 4.5).
  assert.equal(mounts.params.height, 4.5);
  assert.ok(done.notes.some((n) => /different heights/.test(n)));
  assert.ok(!done.notes.some((n) => /wheelbase/.test(n)));
  // A different wheelbase is said; an empty list changes nothing.
  assert.ok(applyAnvilSpots(d, read.posts, 90).notes.some((n) => /wheelbase is 90.0/.test(n)));
  assert.throws(() => applyAnvilSpots(d, [], 83.4), /no post spots/);
  assert.equal(mounts.params.posts.length, 3);
  // Mounts that were off are turned on.
  mounts.enabled = false;
  applyAnvilSpots(d, read.posts, 83.4);
  assert.equal(mounts.enabled, true);
});

test('the file is what Anvil version 1 expects, and its model reads back', () => {
  const d = newDesign();
  d.name = 'GT / test: car';
  const built = engine.build(d);
  const { text, posts } = encodeAnvilChassis(d, built);
  const file = JSON.parse(text);
  assert.equal(file.format, ANVIL_CHASSIS_FORMAT);
  assert.equal(file.version, 1);
  assert.equal(posts, 2);
  // The checks Anvil's reader makes (library-db.js › decodeChassisFile).
  for (const k of ['wheelbase', 'clearance']) assert.ok(Number.isFinite(file.chassis[k]));
  for (const k of ['front', 'rear']) for (const f of ['diameter', 'width', 'inOut']) assert.ok(Number.isFinite(file.chassis[k][f]));
  const mesh = readSTL(base64ToBytes(file.stl));
  assert.ok(mesh.indices.length > 1000);
});

test('Anvil itself reads the file, and what it shares back moves the mounts', async (t) => {
  const db = await anvil('library-db.js');
  if (!db?.decodeChassisFile || !db?.encodeChassisFile) return t.skip('SlotForge Anvil is not next to this project');
  for (const change of [() => {}, (d: Design) => { find(d.chassis, 'kickup')!.enabled = false; }, (d: Design) => { d.chassis.features.push(newShape('panel', d)); }]) {
    const d = newDesign();
    change(d);
    const box = { positions: Float32Array.from([0, -30, 0, 150, -30, 0, 150, 30, 0, 0, 30, 30]), indices: new Uint32Array([0, 1, 2, 0, 2, 3]) };
    d.body = { mesh: 'b', name: 'box', shift: 2, lift: 1.5, onPlate: false, turn: 0, up: '+z' } as BodyGhost;
    const built = engine.build(d), placed = placeBody(box, d.body, d.car.wheelbase);
    const { text } = encodeAnvilChassis(d, built, placed);
    const { chassis, stl: bytes, placement } = db.decodeChassisFile(text);
    assert.equal(chassis.wheelbase, d.car.wheelbase);
    assert.equal(chassis.stl.origin, 'axle', 'Anvil takes the model as it is');
    assert.equal(chassis.posts.length, 2);
    assert.ok(chassis.posts.every((p: { top?: number }) => Number.isFinite(p.top)), 'each spot keeps its top');
    assert.equal(placement.bodyLength, 150);
    assert.equal(placement.frontFromNose, Math.round((75 - d.car.wheelbase / 2 - 2) * 100) / 100);
    assert.ok(readSTL(bytes).indices.length > 1000);
    // In Anvil a post is moved; Anvil shares the chassis back, and Frame moves its mount to match.
    chassis.posts[1].along += 3;
    chassis.posts.push({ along: 50, side: 14, top: chassis.posts[0].top });
    const back = readAnvilChassis(db.encodeChassisFile(chassis, null, placement));
    applyAnvilSpots(d, back.posts, back.wheelbase);
    const again = anvilChassis(d, engine.build(d)).chassis.posts;
    assert.deepEqual(again.map((p) => [p.along, p.side]), chassis.posts.map((p: { along: number; side: number }) => [p.along, p.side]));
    for (const [i, p] of again.entries()) assert.ok(Math.abs(p.top - chassis.posts[i].top) < 0.05 || p.top > chassis.posts[i].top, `mount ${i + 1} ends where Anvil's post does`);
  }
});

test('odd designs are exported with a warning, not silently', () => {
  const d = newDesign();
  find(d.chassis, 'bodyMounts')!.enabled = false;
  find(d.chassis, 'guide')!.enabled = false;
  const { chassis, warnings } = anvilChassis(d, engine.build(d));
  assert.deepEqual(chassis.posts, []);
  assert.equal(chassis.deck, 3.5, 'without mounts the posts end on the plate');
  assert.ok(warnings.some((w) => /no body mounts/.test(w)) && warnings.some((w) => /no guide holder/.test(w)));
});

test('the body sits centred between the axles, on its lift, and can be turned and moved', () => {
  // A wedge: low at one end (x = 0), high at the other (x = 150).
  const body = { positions: Float32Array.from([0, -30, 5, 150, -30, 5, 150, 30, 5, 0, 30, 5, 150, -30, 45, 150, 30, 45]), indices: Uint32Array.from([0, 1, 2, 0, 2, 3, 1, 4, 5]) };
  // placeBody reads only shift, lift, turn and up (missing: '+z'); the type asks for a whole BodyGhost.
  const placed = placeBody(body, { shift: 0, lift: 2, turn: 0 } as BodyGhost, 83.4), b = boundsOf(placed);
  assert.ok(Math.abs((b.min[0] + b.max[0]) / 2 - 41.7) < 1e-4);
  assert.ok(Math.abs(b.min[2] - 2) < 1e-5 && Math.abs(b.min[1] + b.max[1]) < 1e-5);
  const highAt = (m: { positions: ArrayLike<number> }) => m.positions[4 * 3]; // x of a high corner
  assert.ok(highAt(placed) > 41.7);
  const turned = placeBody(body, { shift: 5, lift: 3, turn: 180 } as BodyGhost, 83.4);
  assert.ok(highAt(turned) < 46.7, 'turned round, the high end leads');
  assert.ok(Math.abs((boundsOf(turned).min[0] + boundsOf(turned).max[0]) / 2 - 46.7) < 1e-4, 'and it moved 5 mm back');
  const hull = hullOf(placed.positions);
  assert.equal(hull.length, 4, 'a box seen from above has four corners');
});

test('the body check tells a chassis that fits from one that sticks out', () => {
  const d = newDesign(), built = engine.build(d);
  const box = (halfLen: number, halfWidth: number) => {
    const c = 41.7;
    return [[c - halfLen, -halfWidth], [c + halfLen, -halfWidth], [c + halfLen, halfWidth], [c - halfLen, halfWidth]];
  };
  const roomy = bodyFit(box(90, 34), built.top.chassis, d);
  assert.deepEqual(roomy.map((n) => n.ok), [true, true]);
  const narrow = bodyFit(box(90, 29), built.top.chassis, d);
  assert.deepEqual(narrow.map((n) => n.ok), [false, false], 'a 58 mm body is narrower than the plate and the wheels');
  const short = bodyFit(box(50, 34), built.top.chassis, d);
  assert.deepEqual(short.map((n) => n.ok), [false, true], 'a short body leaves the chassis ends showing');
  assert.deepEqual(bodyFit([], built.top.chassis, d), []);
  // An open-wheel car: the wheels outside a slim body are as they should be; the chassis is still checked.
  d.car.openWheels = true;
  const slim = bodyFit(box(90, 12), built.top.chassis, d);
  assert.deepEqual(slim.map((n) => [n.ok, n.title]), [[false, 'The chassis sticks out of the body'], [true, 'Open wheels']]);
});

test('Open wheels: kept in the file, and the width over the tyres is to look at, not a problem', () => {
  const d = newDesign();
  d.rules.maxWidth = 50;
  const width = () => checks(d).find((c) => c.title.startsWith('Width'))!;
  assert.equal(width().ok, false);
  assert.ok(!width().soft, 'a problem, with the wheels covered');
  d.car.openWheels = true;
  assert.equal(width().ok, false);
  assert.equal(width().soft, true, 'to look at, with open wheels');
  assert.equal(decodeProject(encodeProject(d)).car.openWheels, true);
  assert.equal(decodeProject(encodeProject(newDesign())).car.openWheels, undefined, 'left out when the wheels are covered');
});

test('the body is kept in the project file and checked like everything else', () => {
  const d = newDesign();
  d.body = { mesh: 'b1', name: 'McLaren', shift: 3, lift: 2.5, onPlate: true, turn: 270, up: '-y' };
  assert.deepEqual(decodeProject(encodeProject(d)).body, d.body);
  assert.equal(cleanBody({ mesh: '../x', name: 'n' }), null);
  assert.deepEqual(cleanBody({ mesh: 'ok', name: '<b>'.repeat(60), shift: 1e9, lift: -4, turn: 77 }), { mesh: 'ok', name: '<b>'.repeat(60).slice(0, 80), shift: 600, lift: 0, onPlate: false, turn: 0, up: '+z' });
  assert.equal(cleanDesign({ body: 'nope' }).body, undefined);
});

test('a body can be turned in quarter steps and stood up, and is guessed right when it lies across or on its side', () => {
  // A plain box body, 150 long, 60 wide, 40 high, with a marker corner so that its ends can be told apart.
  const box = (sx: number, sy: number, sz: number) => ({ positions: Float32Array.from([0, 0, 0, sx, 0, 0, sx, sy, 0, 0, sy, 0, 0, 0, sz, sx, 0, sz, sx, sy, sz, 0, sy, sz]), indices: Uint32Array.from([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 2, 3, 7, 2, 7, 6]) });
  const size = (m: { positions: ArrayLike<number> }) => boundsOf(m).size.map((v) => Math.round(v * 10) / 10);
  const good = box(150, 60, 40);
  assert.deepEqual(bodyGuess(good), { up: '+z', turn: 0 });
  // Lying across the car in its file: a quarter turn puts it along the car.
  const across = box(60, 150, 40);
  assert.deepEqual(bodyGuess(across), { up: '+z', turn: 90 });
  // Standing on its side (Y is its height) or on its nose (X is its height).
  assert.deepEqual(bodyGuess(box(150, 40, 60)), { up: '+y', turn: 0 });
  assert.deepEqual(bodyGuess(box(40, 150, 60)), { up: '+x', turn: 90 });
  for (const mesh of [good, across, box(150, 40, 60), box(40, 150, 60), box(60, 40, 150)]) {
    // bodyGuess gives up as a plain string.
    const placed = placeBody(mesh, { shift: 0, lift: 2, ...bodyGuess(mesh) } as BodyGhost, 83.4), b = boundsOf(placed);
    assert.deepEqual(size(placed), [150, 60, 40], 'along the car, on its wheels');
    assert.ok(Math.abs((b.min[0] + b.max[0]) / 2 - 41.7) < 0.01 && Math.abs(b.min[1] + b.max[1]) < 0.01 && Math.abs(b.min[2] - 2) < 0.01, 'centred between the axles, at its height');
  }
  // Each quarter turn swaps length and width; four bring it back. Turning round keeps the size and swaps the ends.
  const at = (turn: number, up: BodyUp = '+z') => placeBody(good, { shift: 0, lift: 2, turn, up } as BodyGhost, 83.4);
  assert.deepEqual([0, 90, 180, 270].map((t) => size(at(t)).slice(0, 2)), [[150, 60], [60, 150], [150, 60], [60, 150]]);
  const first = (m: { positions: ArrayLike<number> }) => [m.positions[0], m.positions[1]].map((v) => Math.round(v * 10) / 10);
  assert.deepEqual(first(at(0)), [-33.3, -30]);
  assert.deepEqual(first(at(180)), [116.7, 30], 'the marked corner is now at the other end and the other side');
  assert.deepEqual(first(at(90)), [71.7, -75]);
  // Upside down in the file: stood on its wheels again, the same size.
  assert.deepEqual(size(at(0, '-z')), [150, 60, 40]);
  assert.ok(Math.abs(boundsOf(at(0, '-z')).min[2] - 2) < 0.01);
  // In files.
  assert.deepEqual(cleanBody({ mesh: 'b1', name: 'x', shift: 0, lift: 2, turn: 270, up: '-y' }), { mesh: 'b1', name: 'x', shift: 0, lift: 2, onPlate: false, turn: 270, up: '-y' });
  assert.equal(cleanBody({ mesh: 'b1', turn: 45, up: 'sideways' })!.turn, 0);
  assert.equal(cleanBody({ mesh: 'b1', turn: 45, up: 'sideways' })!.up, '+z');
  assert.equal(cleanBody({ mesh: 'b1', turn: 180 })!.up, '+z', 'an older file has no "up"');
});

test('the wheel arches of a body are found, and the axles are fitted to them', () => {
  // A shell 150 long and 64 wide, open underneath, with an arch cut 14 mm up into each side.
  function shell(arches: number[][], length = 150, half = 32) {
    const pos: number[] = [], idx: number[] = [], v = (x: number, y: number, z: number) => pos.push(x, y, z) / 3 - 1, quad = (a: number, b: number, c: number, d: number) => idx.push(a, b, c, a, c, d);
    const cuts = [0, length, ...arches.flatMap(([c, w]) => [c - w / 2, c + w / 2])].sort((a, b) => a - b);
    for (const s of [1, -1])
      for (let i = 0; i < cuts.length - 1; i++) {
        const mid = (cuts[i] + cuts[i + 1]) / 2, low = arches.some(([c, w]) => Math.abs(mid - c) < w / 2) ? 14 : 0;
        quad(v(cuts[i], s * half, low), v(cuts[i + 1], s * half, low), v(cuts[i + 1], s * half, 30), v(cuts[i], s * half, 30));
      }
    for (const x of [0, length]) quad(v(x, -half, 0), v(x, half, 0), v(x, half, 30), v(x, -half, 30));
    quad(v(20, -half + 6, 36), v(length - 30, -half + 6, 36), v(length - 30, half - 6, 36), v(20, half - 6, 36));
    return { positions: Float32Array.from(pos), indices: Uint32Array.from(idx) };
  }
  const d = newDesign(); // wheelbase 83.4
  d.body = { mesh: 'b1', name: 'Shell', shift: 0, lift: 2, turn: 0, up: '+z' } as BodyGhost; // no onPlate, as before
  // Arches 31 and 104 mm from the nose, 22 and 24 long: 73 apart.
  const body = shell([[31, 22], [104, 24]]);
  const placed = placeBody(body, d.body!, d.car.wheelbase), arches = findArches(placed)!;
  assert.equal(arches.length, 2);
  const nose = d.car.wheelbase / 2 - 75;
  assert.ok(Math.abs(arches[0].x - (nose + 31)) <= 0.5 && Math.abs(arches[1].x - (nose + 104)) <= 0.5, JSON.stringify(arches));
  assert.ok(Math.abs(arches[0].length - 22) <= 1 && Math.abs(arches[1].length - 24) <= 1);
  assert.ok(Math.abs(arches[0].height - 14) < 0.5);
  assert.equal(archNote(d, arches)!.ok, false, 'as loaded, the axles are not in the arches');
  assert.match(archNote(d, arches)!.text, /front axle is \d+\.\d mm (ahead of|behind)/);
  // Fit: the wheelbase becomes the distance between the arches, and the body moves so the front arch is over the front axle.
  const want = archFit(d, arches);
  assert.ok(Math.abs(want.wheelbase - 73) <= 0.6);
  d.car.wheelbase = want.wheelbase;
  d.body!.shift = want.shift;
  const after = findArches(placeBody(body, d.body!, d.car.wheelbase))!;
  assert.ok(Math.abs(after[0].x) <= 0.5 && Math.abs(after[1].x - d.car.wheelbase) <= 0.5, JSON.stringify(after));
  assert.equal(archNote(d, after)!.ok, true);
  // Fitting again changes nothing.
  const again = archFit(d, after);
  assert.ok(Math.abs(again.wheelbase - d.car.wheelbase) <= 0.11 && Math.abs(again.shift - d.body!.shift) <= 0.11);
  // Turned round, the arches are found from the other end.
  const turned = findArches(placeBody(body, { ...d.body!, shift: 0, turn: 180 }, 83.4))!;
  assert.ok(Math.abs(turned[1].x - turned[0].x - 73) <= 0.6 && Math.abs(turned[0].length - 24) <= 1, 'the longer arch now leads');
  // A body without arches, or with one, gives none; so does a small vent in the side.
  assert.equal(findArches(placeBody(shell([]), d.body!, 83.4)), null);
  assert.equal(findArches(placeBody(shell([[31, 22]]), d.body!, 83.4)), null);
  assert.equal(findArches(placeBody(shell([[31, 22], [70, 5]]), d.body!, 83.4)), null);
  assert.equal(archNote(d, null), null);
});

test('a file from Anvil brings back the posts, the guide and the wheelbase, as Frame would set them', () => {
  const d = newDesign(), built = engine.build(d);
  const file = JSON.parse(encodeAnvilChassis(d, built).text);
  // Straight back, unchanged: nothing to bring in.
  assert.deepEqual(anvilChanges(d, readAnvilChassis(JSON.stringify(file))), []);
  // In Anvil: the wheelbase 2 mm longer (the rear post with it), the guide 3 mm further ahead, a post moved and a pair added.
  const c = file.chassis;
  c.wheelbase = 85.4; c.guideAhead = 22;
  c.posts[0].along = -8; c.posts[1].along += 2; c.posts.push({ along: 50, side: 12, top: c.posts[0].top });
  const read = readAnvilChassis(JSON.stringify(file));
  assert.equal(read.guideAhead, 22);
  assert.deepEqual(read.from, { name: d.name, scale: '1/32' });
  const changes = anvilChanges(d, read);
  assert.deepEqual(changes.map((x) => x.key), ['wheelbase', 'posts', 'guide']);
  assert.deepEqual([changes[0].was, changes[0].now], ['83.4 mm', '85.4 mm']);
  assert.equal(changes[1].now, '3 spots');
  assert.deepEqual([changes[2].was, changes[2].now], ['19 mm', '22 mm']);
  // Nothing changes until it is applied; then only what was picked.
  const rearX = Math.max(...find(d.chassis, 'outline')!.params.points.map((p) => p[0]));
  const only = structuredClone(d);
  applyAnvilChanges(only, read, ['guide']);
  assert.equal(only.car.wheelbase, 83.4);
  assert.equal(find(only.chassis, 'guide')!.params.along, -22);
  assert.equal(find(only.chassis, 'bodyMounts')!.params.posts.length, 2);
  applyAnvilChanges(d, read);
  assert.equal(d.car.wheelbase, 85.4);
  assert.equal(Math.max(...find(d.chassis, 'outline')!.params.points.map((p) => p[0])), rearX + 2, 'the rear of the plate moved with the rear axle');
  assert.equal(find(d.chassis, 'kickup')!.params.fold, 83.4 + 12.1 + 2);
  assert.deepEqual(find(d.chassis, 'bodyMounts')!.params.posts, [{ along: -8, side: 0 }, { along: 102, side: 0 }, { along: 50, side: 12 }]);
  assert.equal(find(d.chassis, 'guide')!.params.along, -22);
  // Now it matches the file: nothing left to bring in, and it builds with no new problems.
  assert.deepEqual(anvilChanges(d, read), []);
  assert.ok(engine.build(d).chassis);
  // A wheelbase past Frame's limits is held to them, and says so.
  const far = readAnvilChassis(JSON.stringify({ ...file, chassis: { ...c, wheelbase: 400 } }));
  assert.match(anvilChanges(d, far)[0].now, /^300 mm \(Anvil's 400 mm is past Frame's limit\)/);
});

test('a guide moved onto the posts on a sprung tongue takes them back behind it', () => {
  const d = newDesign(), g = find(d.chassis, 'guide')!;
  g.params.holds = 'tongue';
  const file = JSON.parse(encodeAnvilChassis(d, engine.build(d)).text);
  // In Anvil the guide moves back, so its tongue now reaches the front post (9.5 mm ahead of the axle).
  file.chassis.guideAhead = 14;
  const notes = applyAnvilChanges(d, readAnvilChassis(JSON.stringify(file)), ['guide']);
  assert.equal(g.params.along, -14);
  const p = g.params, root = p.along + p.tongueL;
  assert.ok(find(d.chassis, 'bodyMounts')!.params.posts[0].along > root, 'the post is behind the tongue');
  assert.ok(notes.some((n) => /moved back behind it/.test(n)));
});
