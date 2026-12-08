// Shaping the outline on the drawing: rounding, adding a point where the edge is clicked, snapping, the tyres'
// room and Pull it back, the shapes to start from, and what the points follow when the wheelbase changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, find, cleanDesign, moveRear } from '../src/model.ts';
import type { Point } from '../src/model.ts';
import { outlineRing } from '../src/outline-ring.ts';
import { edgeAt, addPoint, canRemove, tyreRooms, outlineProblems, pullBack, snapPoint, pointName, widen, startShape, setCorner, setMoves, cornerKind } from '../src/outline-edit.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
const pts = (d: ReturnType<typeof newDesign>) => find(d.chassis, 'outline')!.params.points;
const area = (ring: number[][]) => Math.abs(ring.reduce((a, p, i) => a + p[0] * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * p[1], 0)) / 2;

test('a corner rounded by a radius: a true circle, no bigger than its lines allow, and never outside the corner', () => {
  const box: Point[] = [[0, 0], [0, 10], [40, 10], [40, 0]];
  const sharp = outlineRing(box);
  assert.equal(sharp.length, 6);
  const round: Point[] = box.map((q) => [...q]);
  setCorner(round[1], 'round', 4);
  const ring = outlineRing(round);
  // A quarter circle of 4 takes (1 − π/4)·16 off the corner, and off its mirror image.
  assert.ok(Math.abs(area(sharp) - area(ring) - 2 * (1 - Math.PI / 4) * 16) < 0.3, `${area(sharp) - area(ring)}`);
  assert.ok(ring.every(([x, y]) => x >= -1e-9 && Math.abs(y) <= 10 + 1e-9));
  // Too big a radius is held to half the shorter line.
  setCorner(round[1], 'round', 40);
  assert.ok(outlineRing(round).every(([x, y]) => Math.abs(y) <= 10 + 1e-9 && x <= 40 + 1e-9));
  assert.equal(cornerKind(round[1]), 'round');
  setCorner(round[1], 'curve');
  assert.deepEqual(round[1], [0, 10, 1]);
  setCorner(round[1], 'corner');
  assert.deepEqual(round[1], [0, 10]);
});

test('a click on the edge adds a point right there, on either side, between the right two', () => {
  const p: Point[] = [[-30, 0], [-30, 10], [50, 20], [100, 10], [110, 0]];
  const top = edgeAt(p, 10, 15.2, 1)!;
  assert.equal(top.at, 2);
  assert.ok(Math.abs(top.x - 10) < 0.3 && Math.abs(top.y - 15) < 0.3);
  // The mirrored side: the same place in the list.
  const under = edgeAt(p, 10, -15.2, 1)!;
  assert.equal(under.at, 2);
  assert.ok(under.y < 0);
  addPoint(p, under.at, under.x, under.y);
  assert.equal(p.length, 6);
  assert.ok(p[2][1] > 0, 'kept as a width');
  // Not on a point, and not far from the edge.
  assert.equal(edgeAt(p, 50, 20, 1), null);
  assert.equal(edgeAt(p, 10, 5, 1), null);
  assert.ok(canRemove(p, 0) && canRemove(p, 2) && !canRemove([[0, 0], [1, 1], [2, 0]], 1), 'any point, while more than three are left');
});

test("the tyres' room, the red edge and Pull it back", () => {
  const d = newDesign('1/32'), [front, rear] = tyreRooms(d);
  assert.equal(front.x0, -(d.car.front.tyreD / 2 + 1));
  assert.equal(rear.w, d.car.rear.inOut - d.car.rear.tyreW / 2 - 1);
  assert.deepEqual(outlineProblems(d).tyres, [], 'the default outline is clear');
  // A point pulled out beside the rear wheels.
  const p = pts(d);
  addPoint(p, p.length - 1, d.car.wheelbase, rear.w + 3);
  p.sort((a, b) => a[0] - b[0]);
  const bad = outlineProblems(d);
  assert.ok(bad.tyres.some((t) => t.room.wheel === 'rear' && t.deep > 2), JSON.stringify(bad));
  assert.ok(pullBack(d) > 0);
  assert.deepEqual(outlineProblems(d).tyres, []);
  assert.ok(engine.build(d).notes.some((n) => n.ok && n.title === 'Tyres clear the chassis'));
});

test('a dragged point snaps to the width limit, the tyres, the axles and the pod, and says to what', () => {
  const d = newDesign('1/32'), built = engine.build(d), pod = built.top.pod as number[][][];
  const i = 3, [front] = tyreRooms(d);
  let s = snapPoint(d, i, 40, d.rules.maxWidth / 2 - 0.3, 1, pod);
  assert.equal(s.y, d.rules.maxWidth / 2);
  assert.match(s.to.w!, /Width limit/);
  s = snapPoint(d, i, 0.4, front.w + 0.2, 1, pod);
  assert.equal(s.x, 0);
  assert.equal(s.to.x, 'Front axle');
  assert.equal(s.y, front.w);
  assert.equal(s.to.w, 'Clear of the front tyres');
  // Far from anything: a tenth of a millimetre.
  s = snapPoint(d, i, 37.234, 3.333, 0.01, pod);
  assert.deepEqual([s.x, s.y], [37.2, 3.3]);
  assert.equal(s.to.w, undefined);
  // Near the centre line, a point goes onto it: a pointed nose.
  assert.equal(snapPoint(d, 0, -30, 0.6, 1, pod).y, 0);
  assert.equal(snapPoint(d, 0, -30, 0.6, 1, pod).to.w, 'The centre line');
  assert.equal(pointName(d, 0), 'Nose');
  assert.equal(pointName(d, pts(d).length - 1), 'Tail');
});

test('the shapes to start from: Wrap the parts fits round the parts and builds in one piece; all keep clear of the tyres', () => {
  for (const scale of ['1/32', '1/24'] as const) {
    const d = newDesign(scale), pod = engine.build(d).top.pod as number[][][];
    for (const kind of ['wrap', 'wheels', 'cigar'] as const) {
      const shape = startShape(d, kind, { margin: 1.5, nose: 'point' }, pod);
      assert.ok(shape.length >= 5 && shape[0][1] === 0 && shape.at(-1)![1] === 0, `${scale} ${kind}`);
      assert.ok(shape.every((q, k) => k === 0 || q[0] >= shape[k - 1][0]), `${scale} ${kind}: nose to tail`);
      find(d.chassis, 'outline')!.params.points = shape;
      assert.deepEqual(outlineProblems(d).tyres, [], `${scale} ${kind}: clear of the tyres`);
      const r = engine.build(d);
      assert.ok(!r.notes.some((n) => !n.ok && /separate pieces|touches the chassis/.test(n.title)), `${scale} ${kind}: ${r.notes.filter((n) => !n.ok).map((n) => n.title).join(', ')}`);
    }
    // Wrapped, the chassis is narrower than the usual outline.
    const usual = newDesign(scale), wrapped = newDesign(scale);
    find(wrapped.chassis, 'outline')!.params.points = startShape(wrapped, 'wrap', { margin: 1, nose: 'point' }, engine.build(wrapped).top.pod as number[][][]);
    assert.ok(engine.build(wrapped).chassis.volume < engine.build(usual).chassis.volume, scale);
  }
});

test('Narrower / wider moves every point but the ends', () => {
  const d = newDesign('1/32'), before = pts(d).map((q) => q[1]);
  widen(d, 0.5);
  pts(d).forEach((q, i) => assert.equal(q[1], i === 0 || i === pts(d).length - 1 ? before[i] : Math.round((before[i] + 0.5) * 100) / 100));
});

test('round and moves-with are kept in the file, and a point follows what it is set to when the wheelbase changes', () => {
  const d = newDesign('1/32'), p = pts(d), wb = d.car.wheelbase;
  p.splice(2, 0, [10, 12], [40, 14], [60, 14]);
  setCorner(p[2], 'round', 3);
  setMoves(p[3], 3);
  setMoves(p[4], 1);
  const back = pts(cleanDesign(JSON.parse(JSON.stringify(d))));
  assert.deepEqual(back[2], [10, 12, 0, 3]);
  assert.deepEqual(back[3], [40, 14, 0, 0, 3]);
  assert.deepEqual(back[4], [60, 14, 0, 0, 1]);
  // An older file's curved point stays curved.
  const old = JSON.parse(JSON.stringify(d));
  find(old.chassis, 'outline')!.params.points[1] = [p[1][0], p[1][1], 1];
  assert.deepEqual(pts(cleanDesign(old))[1], [p[1][0], p[1][1], 1]);
  moveRear(d, wb, wb + 10);
  assert.equal(p[3][0], Math.round(40 * (wb + 10) / wb * 100) / 100, 'stretches');
  assert.equal(p[4][0], 60, 'stays with the front axle, though it is behind the middle');
});
