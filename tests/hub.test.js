// A raised centre on a wheel insert, with a square, rounded or chamfered edge; and the car's own wheel size.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.js';
import { newDesign, cleanDesign, wheelDOf } from '../src/model.js';
import { insertChecks, cleanInsert, hubProfile } from '../src/inserts.js';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
const bad = (notes) => notes.filter((n) => !n.ok && !n.soft).map((n) => n.title);
const build = (ins) => engine.insert({ insert: ins, nozzle: 0.4, axleD: 2.38 });
const withHub = (over) => { const ins = structuredClone(newDesign('1/24').inserts.rear); ins.layers = []; Object.assign(ins.base, { hubOn: true }, over); return ins; };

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
  for (const hubEdge of ['square', 'round', 'chamfer']) {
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
  assert.ok(Math.abs(big.r - (withHub({}).base.od / 2 - 0.2)) < 1e-9, 'kept inside the edge');
  const edge = insertChecks(withHub({ hubUp: 0.2, hubD: 5, hubEdgeSize: 1 }));
  assert.ok(edge.some((n) => n.title === 'The edge is bigger than the raised centre'));
  assert.ok(Math.abs(hubProfile(withHub({ hubUp: 0.2, hubD: 5, hubEdgeSize: 1 }).base).edge - 0.2) < 1e-9);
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
  delete back.car.front.wheelD; // a car preset from before
  assert.equal(wheelDOf(back, 'front'), 18.5);
});

test('a pattern grows and shrinks with the insert, the centre hole staying the axle’s', async () => {
  const { scalePattern, presetFor } = await import('../src/inserts.js');
  const d = newDesign('1/24'), ins = structuredClone(d.inserts.rear);
  Object.assign(ins, presetFor('5-spoke', ins.base));
  ins.base.hubOn = true;
  const rim = ins.layers[0].rim, hubD = ins.base.hubD, hole = ins.base.hole;
  scalePattern(ins, 0.5);
  ins.base.od /= 2;
  assert.ok(Math.abs(ins.layers[0].rim - rim / 2) < 0.002, 'the spokes end where they did, as a share of the radius');
  assert.ok(Math.abs(ins.base.hubD - hubD / 2) < 0.002);
  assert.equal(ins.base.hole, hole);
  assert.equal(build(ins).pieces, 1, 'still one piece');
});
