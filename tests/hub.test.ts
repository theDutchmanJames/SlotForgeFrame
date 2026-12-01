// A raised centre on a wheel insert, with a square, rounded or chamfered edge; and the car's own wheel size.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, cleanDesign, wheelDOf } from '../src/model.ts';
import { insertChecks, cleanInsert, hubProfile } from '../src/inserts.ts';
import type { Check, Scale, Wheel } from '../src/model.ts';
import type { Insert, InsertBase, Layer, SpokesLayer, HolesLayer, BoltsLayer, NutsLayer } from '../src/inserts.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
const bad = (notes: Check[]) => notes.filter((n) => !n.ok && !n.soft).map((n) => n.title);
const build = (ins: Insert) => engine.insert({ insert: ins, nozzle: 0.4, axleD: 2.38 });
const withHub = (over: Partial<InsertBase>) => { const ins = structuredClone(newDesign('1/24').inserts.rear); ins.layers = []; Object.assign(ins.base, { hubOn: true }, over); return ins; };

test('a new insert has a flat centre, and old files come in the same', () => {
  const b = newDesign().inserts.rear.base;
  assert.equal(b.hubOn, false);
  assert.equal(hubProfile(b), null);
  const old = cleanInsert({ base: { od: 11.8 } });
  assert.equal(old.base.hubOn, false);
  assert.equal(old.base.hubEdge, 'round');
  assert.equal(cleanInsert({ base: { hubEdge: 'star' } }).base.hubEdge, 'round');
});

test('the raised centre stands out of the face, as high and wide as set, for every edge', () => {
  const flat = build(withHub({ hubOn: false }));
  for (const hubEdge of ['square', 'round', 'chamfer'] as const) {
    const ins = withHub({ hubUp: 0.6, hubD: 5, hubEdge, hubEdgeSize: 0.3 }), out = build(ins);
    assert.equal(out.pieces, 1, hubEdge);
    assert.ok(Math.abs(out.size[2] - (flat.size[2] + 0.6)) < 1e-3, `${hubEdge}: 0.6 mm higher`);
    assert.ok(out.volume > flat.volume, hubEdge);
    assert.deepEqual(bad(out.notes), [], hubEdge);
  }
  const sq = build(withHub({ hubUp: 0.6, hubD: 5, hubEdge: 'square' })).volume, rd = build(withHub({ hubUp: 0.6, hubD: 5, hubEdge: 'round', hubEdgeSize: 0.3 })).volume, ch = build(withHub({ hubUp: 0.6, hubD: 5, hubEdge: 'chamfer', hubEdgeSize: 0.3 })).volume;
  assert.ok(sq > rd && rd > ch, 'rounding takes a little off the edge, a chamfer more');
});

test('the raised centre is checked: the hole, its size, its edge and printing face down', () => {
  assert.ok(bad(insertChecks(withHub({ hubUp: 0.5, hubD: 3, hole: 2.6 }))).includes('The centre hole takes the raised centre'));
  const big = hubProfile(withHub({ hubUp: 0.5, hubD: 40 }).base);
  assert.ok(Math.abs(big!.r - (withHub({}).base.od / 2 - 0.2)) < 1e-9, 'kept inside the edge');
  const edge = insertChecks(withHub({ hubUp: 0.2, hubD: 5, hubEdgeSize: 1 }));
  assert.ok(edge.some((n) => n.title === 'The edge is bigger than the raised centre'));
  assert.ok(Math.abs(hubProfile(withHub({ hubUp: 0.2, hubD: 5, hubEdgeSize: 1 }).base)!.edge - 0.2) < 1e-9);
  const down = withHub({ hubUp: 0.5, hubD: 5 });
  down.faceDown = true;
  assert.ok(bad(insertChecks(down)).includes('The face is not flat for printing face down'));
  assert.ok(insertChecks(withHub({ hubUp: 3, hubD: 5 })).some((n) => n.title === 'The insert stands out of the pocket'));
});

test('the car has its own wheel size, inside the tyre; old files take the wheel the insert was made for', () => {
  const d = newDesign('1/24');
  assert.equal(d.car.rear.wheelD, 21);
  assert.equal(wheelDOf(d, 'rear'), 21);
  d.car.rear.wheelD = 19;
  assert.equal(wheelDOf(cleanDesign(JSON.parse(JSON.stringify(d))), 'rear'), 19);
  d.car.rear.wheelD = 40;
  assert.equal(wheelDOf(d, 'rear'), d.car.rear.tyreD - 1, 'never bigger than the tyre less 1 mm');
  const old = JSON.parse(JSON.stringify(newDesign('1/24')));
  delete old.car.front.wheelD;
  old.inserts.rear.base.wheelD = 18.5;
  const back = cleanDesign(old);
  assert.equal(back.car.front.wheelD, 18.5);
  delete (back.car.front as Partial<Wheel>).wheelD; // a car preset from before
  assert.equal(wheelDOf(back, 'front'), 18.5);
});

test('a pattern grows and shrinks with the insert, the centre hole staying the axle’s', async () => {
  const { scalePattern, presetFor } = await import('../src/inserts.ts');
  const d = newDesign('1/24'), ins = structuredClone(d.inserts.rear);
  Object.assign(ins, presetFor('5-spoke', ins.base));
  ins.base.hubOn = true;
  const rim = (ins.layers[0] as SpokesLayer).rim, hubD = ins.base.hubD, hole = ins.base.hole;
  scalePattern(ins, 0.5);
  ins.base.od /= 2;
  assert.ok(Math.abs((ins.layers[0] as SpokesLayer).rim - rim / 2) < 0.002, 'the spokes end where they did, as a share of the radius');
  assert.ok(Math.abs(ins.base.hubD - hubD / 2) < 0.002);
  assert.equal(ins.base.hole, hole);
  assert.equal(build(ins).pieces, 1, 'still one piece');
});

test('the new shapes: arc slots, hex studs, round spoke ends, a spinner, its pegs and its own print', async () => {
  const I = await import('../src/inserts.ts');
  const R = 7.9, arc = I.layerShape({ ...(I.newLayer('holes', R) as HolesLayer), shape: 'arc', count: 4, at: 5, size: 1.5, len: 4 }, R).add;
  assert.equal(arc.length, 4);
  const far = Math.max(...arc[0].map(([x, y]) => Math.hypot(x, y))), near = Math.min(...arc[0].map(([x, y]) => Math.hypot(x, y)));
  assert.ok(Math.abs(far - 5.75) < 0.02 && Math.abs(near - 4.25) < 0.02, 'an arc slot is as wide as set, on its circle');
  const hex = I.layerShape({ ...(I.newLayer('bolts', R) as BoltsLayer), head: 'hex', count: 4 }, R).add;
  assert.equal(hex[0].length, 6);
  const spin = I.layerShape({ ...(I.newLayer('bolts', R) as BoltsLayer), count: 0, nut: 'spinner', ears: 3 }, R);
  assert.equal(spin.add.length, 4, 'the middle and three ears');
  const away = I.layerShape({ ...(I.newLayer('bolts', R) as BoltsLayer), count: 0, nut: 'spinner', ears: 2, apart: true }, R);
  assert.equal(away.add.length, 0);
  assert.equal(away.apart!.length, 3);
  const d = newDesign('1/24'), ins = { ...I.presetFor('Halibrand kidney bean', d.inserts.rear.base), faceDown: false, mirror: true };
  (ins.layers[1] as BoltsLayer).apart = true;
  d.inserts.rear = ins;
  const set = engine.insertSet(d);
  assert.equal(set.pieces, 4);
  assert.equal(set.spinners!.pieces, 4, 'four spinners, each one piece with its pegs');
  const shown = build(ins);
  assert.equal(shown.pieces, 1, 'the insert itself, with the holes for the pegs');
});

test('cone, dome, edge wall, twisted blades and a spider build as one piece each', async () => {
  const I = await import('../src/inserts.ts');
  const base = newDesign('1/24').inserts.rear.base;
  for (const n of ['Concave multi-spoke', 'Moon disc', 'Deep BRM-style', 'Twisted turbofan', 'Spider on a stem', 'Fuchs', 'OZ rally']) {
    const ins = { ...I.presetFor(n, structuredClone(base)), faceDown: false, mirror: true }, out = build(ins);
    assert.equal(out.pieces, 1, n);
    assert.deepEqual(bad(out.notes), [], n);
  }
  const plain = { ...I.presetFor('Twisted turbofan', structuredClone(base)), faceDown: false, mirror: true };
  const flat = structuredClone(plain); (flat.layers[0] as SpokesLayer).twist = 0;
  assert.ok(build(plain).volume < build(flat).volume - 0.5, 'the twist takes material off the blades');
  assert.ok(I.directional(plain), 'twisted blades turn one way');
  const dome = { ...I.presetFor('Moon disc', structuredClone(base)), faceDown: false, mirror: true };
  assert.ok(Math.abs(build(dome).size[2] - (base.thick + dome.base.dish)) < 0.05, 'the dome rises as high as set');
});

test('the centre and the outer ring of a pattern move on their own', async () => {
  const I = await import('../src/inserts.ts');
  const base = newDesign('1/24').inserts.rear.base, ins = { ...I.presetFor('Six-spoke rally', structuredClone(base)), faceDown: false, mirror: true };
  const z = I.patternZone(ins)!, pcd = (ins.layers[1] as BoltsLayer).pcd;
  assert.ok(z.c > 0 && z.o < z.R);
  I.rezone(ins, z.c * 1.2, z.o - 0.5);
  const z2 = I.patternZone(ins)!;
  assert.ok(Math.abs(z2.c - z.c * 1.2) < 0.01 && Math.abs(z2.o - (z.o - 0.5)) < 0.01);
  assert.ok(Math.abs((ins.layers[1] as BoltsLayer).pcd - pcd * 1.2) < 0.01, 'the bolts grow with the centre');
  assert.equal(build(ins).pieces, 1);
});

test('wheel nuts: one in the centre, or two to eight round it, as big and as high as set', async () => {
  const I = await import('../src/inserts.ts');
  const R = 7.9, one = I.layerShape({ ...(I.newLayer('nuts', R) as NutsLayer), count: 1, d: 4 }, R);
  assert.equal(one.add.length, 1);
  assert.ok(Math.hypot(...one.add[0].reduce((s, [x, y]) => [s[0] + x, s[1] + y], [0, 0])) < 1e-6, 'the one nut is in the centre');
  const five = I.layerShape({ ...(I.newLayer('nuts', R) as NutsLayer), count: 5, pcd: 2.5 }, R);
  assert.equal(five.add.length, 5);
  assert.equal(five.add[0].length, 6, 'hex nuts');
  assert.equal(five.top!.length, 5, 'a stud end in each');
  const base = newDesign('1/24').inserts.rear.base, ins = { base: structuredClone(base), layers: [] as Layer[], faceDown: false, mirror: true };
  const plain = build(ins);
  ins.layers.push({ ...(I.newLayer('nuts', R) as NutsLayer), count: 5, pcd: 2.6, d: 1.0, h: 0.5, studH: 0.2 });
  const nutted = build(ins);
  assert.equal(nutted.pieces, 1);
  assert.ok(Math.abs(nutted.size[2] - (plain.size[2] + 0.7)) < 1e-3, 'the nut and its stud stand 0.5 + 0.2 high');
  assert.deepEqual(bad(nutted.notes), []);
  ins.layers[0] = { ...(ins.layers[0] as NutsLayer), count: 1, d: 2.0 };
  assert.ok(bad(insertChecks(ins)).some((t: string) => t.includes('centre nut is smaller')), 'a centre nut smaller than the axle hole');
  const clean = I.cleanInsert(JSON.parse(JSON.stringify(nutted && { ...ins, layers: [{ ...(ins.layers[0] as NutsLayer), nutShape: 'star' }] })));
  assert.equal((clean.layers[0] as NutsLayer).nutShape, 'hex');
});

test('the wheels people asked for build as one clean piece at 1:24 and 1:32, with a centre nut where they have one', async () => {
  const I = await import('../src/inserts.ts');
  const asked = ['Porsche centre-lock', 'Ferrari F40', 'Aero disc', 'Enkei RPF1', 'BBS LM', 'OZ Superturismo', 'OZ double spokes', 'HRE 501 mesh', 'HRE 505', 'HRE 454'];
  for (const scale of ['1/24', '1/32'] as Scale[]) {
    const base = newDesign(scale).inserts.rear.base;
    for (const n of asked) {
      assert.ok(I.PRESETS[n], n);
      const ins = { ...I.presetFor(n, structuredClone(base)), faceDown: false }, out = build(ins as Insert); // no mirror set: left undefined, as before
      assert.equal(out.pieces, 1, `${n} at ${scale}`);
      assert.deepEqual(bad(out.notes), [], `${n} at ${scale}`);
      assert.ok(out.size[2] <= ins.base.pocketDepth + 1e-6, `${n} at ${scale} sits in the pocket`);
    }
  }
  for (const n of ['Porsche centre-lock', 'Ferrari F40', 'Aero disc']) assert.equal(I.PRESETS[n].layers.find((L) => L.type === 'nuts')!.count, 1, `${n} has one centre-lock nut`);
});
