// The guided setup (src/guide.ts): moving between the steps, where Final check's rows belong, the plate's size
// and its arches, and where you are kept with the design.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, find, cleanDesign, encodeProject, decodeProject, usualOutline, checks, builtIn, blankDesign } from '../src/model.ts';
import {
  GUIDE_STEPS, IX, LAST, newGuide, cleanGuide, goStep, stepOfTool, stepOfCheck, guideMarks, plateSize, setPlateSize,
  startRect, tyreRoom, tyreInner, readArch, setArch, archAt, fitArch, cutArch, runsForward, yAt,
} from '../src/guide.ts';
import type { Design, Scale } from '../src/model.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
const outline = (d: Design) => find(d.chassis, 'outline')!.params.points;

test('every step can be reached from every other, and a jump back remembers where you were', () => {
  for (let from = 0; from <= LAST; from++) for (let to = 0; to <= LAST; to++) {
    const g = newGuide(false);
    g.step = from;
    goStep(g, to, 'jump');
    assert.equal(g.step, to);
    assert.equal(g.came, to < from ? from : null);
  }
  const g = newGuide(true);
  assert.equal(g.step, IX.wheels);
  assert.deepEqual(g.done, ['scale']);
  for (let i = g.step; i < IX.mounts; i++) goStep(g, i + 1, 'next');
  assert.equal(g.furthest, IX.mounts);
  assert.ok(g.done.includes('shape') && !g.done.includes('mounts'));
  goStep(g, IX.wheels, 'jump');
  assert.equal(g.came, IX.mounts);
  goStep(g, IX.guide, 'next');
  assert.equal(g.came, IX.mounts, 'Next on the way keeps the way back');
  goStep(g, IX.mounts, 'return');
  assert.equal(g.came, null);
  assert.equal(g.step, IX.mounts);
  // Never past either end.
  goStep(g, 99, 'next');
  assert.equal(g.step, LAST);
  goStep(g, -5, 'back');
  assert.equal(g.step, 0);
});

test('each tool belongs to one step; a tool no step has gives way to free editing', () => {
  const seen = new Map<string, string>();
  for (const s of GUIDE_STEPS) for (const t of s.tools) {
    assert.ok(!seen.has(t), `${t} is in ${seen.get(t)} and ${s.id}`);
    seen.set(t, s.id);
  }
  assert.equal(stepOfTool('outline'), IX.shape);
  assert.equal(stepOfTool('trace'), IX.shape);
  assert.equal(stepOfTool('motorSeat'), IX.pod);
  assert.equal(stepOfTool('rib'), IX.extras);
  assert.equal(stepOfTool('check'), LAST);
  assert.equal(stepOfTool('insertRear'), -1);
  assert.equal(stepOfTool('printer'), -1);
});

test('Final check rows belong to the step that fixes them, and mark it once it is reached', () => {
  const cases: [string, string][] = [
    ['A tyre touches the chassis', 'arches'], ['Guide lead 120.0 mm', 'guide'], ['Body mount 2 stands off the plate', 'mounts'],
    ['The motor runs into the rear axle', 'pod'], ['A solder tab runs into the pod', 'pod'], ['Pinion does not meet the gear', 'pod'],
    ['Ground clearance 0.50 mm', 'wheels'], ['Width 66.0 mm', 'wheels'], ['Length 160.0 mm', 'size'],
    ['The chassis is in 3 separate pieces', 'shape'], ['Kick-up needs support', 'extras'], ['The front axle\'s travel reaches the plate', 'extras'],
    ['The guide tongue is very thin', 'guide'], ['2 values to test-fit', 'check'],
  ];
  for (const [title, step] of cases) assert.equal(GUIDE_STEPS[stepOfCheck(title)].id, step, title);
  const rows = [{ ok: false, title: 'A tyre touches the chassis' }, { ok: false, soft: true, title: 'Guide lead 120.0 mm' }, { ok: true, title: 'Body mount 1' }];
  const early = guideMarks(rows, IX.size);
  assert.equal(early[IX.arches], '', 'a step still to come is not marked');
  assert.equal(early[IX.guide], 'w');
  assert.equal(guideMarks(rows, LAST)[IX.arches], 'b');
  assert.equal(guideMarks(rows, LAST)[IX.mounts], '');
});

test('where you are is kept with the design, and a file can only say sensible things', () => {
  const d = newDesign('1/32');
  d.guide = newGuide(true);
  goStep(d.guide, IX.shape, 'jump');
  d.guide.tools.shape = 'trace';
  const back = decodeProject(encodeProject(d));
  assert.deepEqual(back.guide, d.guide);
  assert.equal(cleanDesign({ ...d, guide: undefined }).guide, undefined, 'a design without a guide is edited freely');
  const odd = cleanGuide({ step: 40, furthest: -3, done: ['wheels', 'nope', 7, 'wheels'], came: 2, tools: { shape: 'rib', pod: 'motorSeat', what: 'x' } })!;
  assert.equal(odd.step, LAST);
  assert.equal(odd.furthest, LAST);
  assert.deepEqual(odd.done, ['wheels']);
  assert.equal(odd.came, null, 'nothing to return to behind where you are');
  assert.deepEqual(odd.tools, { pod: 'motorSeat' });
  assert.equal(cleanGuide('yes'), undefined);
  // A one-piece chassis has its own steps.
  const one = cleanDesign({ ...JSON.parse(encodeProject(d)), onePiece: {} });
  assert.equal(one.guide, undefined);
});

test('the plate starts as a rectangle wider than the gap between the tyres, and its size can be set', () => {
  for (const scale of ['1/32', '1/24', '1/43', '1/64'] as Scale[]) {
    const d = newDesign(scale), was = plateSize(d);
    find(d.chassis, 'outline')!.params.points = startRect(d);
    const z = plateSize(d);
    assert.equal(z.front, was.front, scale);
    assert.equal(z.rear, was.rear, scale);
    assert.ok(z.width / 2 > Math.max(tyreInner(d, 'front'), tyreInner(d, 'rear')), scale);
    assert.ok(tyreRoom(d, 'front') < 0 && tyreRoom(d, 'rear') < 0, `${scale}: the tyres meet the plate until the arches are cut`);
    setPlateSize(d, { front: z.front + 5, rear: z.rear - 3, width: z.width + 4 });
    assert.deepEqual(plateSize(d), { front: z.front + 5, rear: z.rear - 3, width: z.width + 4 }, scale);
    // Never shorter than past the tyre.
    setPlateSize(d, { front: 0 });
    assert.ok(plateSize(d).front >= d.car.front.tyreD / 2 + 2 - 1e-9, scale);
  }
});

test('a new size keeps the arches at the axles and a drawn shape in one piece', () => {
  const d = newDesign('1/32'), before = archAt(d, 'front')!, rear = archAt(d, 'rear')!;
  const z = plateSize(d);
  setPlateSize(d, { front: z.front + 6, rear: z.rear + 4, width: z.width + 6 });
  const a = archAt(d, 'front')!, b = archAt(d, 'rear')!;
  assert.equal(a.x0, before.x0);
  assert.equal(a.inY, before.inY, 'the inner edge stays: only what lies outside the tyres widens');
  assert.equal(b.x1, rear.x1);
  assert.ok(runsForward(outline(d)));
  assert.equal(plateSize(d).width, z.width + 6);
});

test('arches: read from the outline, cut, re-cut and taken away again', () => {
  const d = newDesign('1/32');
  // Frame's usual outline has an arch at each axle.
  const f = archAt(d, 'front')!, r = archAt(d, 'rear')!;
  assert.ok(f.len > d.car.front.tyreD && r.len > d.car.rear.tyreD);
  assert.ok(tyreRoom(d, 'front') > 0 && tyreRoom(d, 'rear') > 0);
  // Fit to the tyres: 1 mm of room beside each one.
  fitArch(d, 'front');
  fitArch(d, 'rear');
  assert.equal(tyreRoom(d, 'front'), 1);
  assert.equal(tyreRoom(d, 'rear'), 1);
  assert.equal(archAt(d, 'front')!.len, d.car.front.tyreD + 2);
  // A longer arch, a deeper one, and none.
  cutArch(d, 'rear', 30, 15);
  assert.deepEqual([archAt(d, 'rear')!.len, archAt(d, 'rear')!.inY], [30, 15]);
  assert.ok(runsForward(outline(d)));
  cutArch(d, 'rear', 0, 0);
  assert.equal(archAt(d, 'rear'), null);
  assert.ok(tyreRoom(d, 'rear') < 0);
  // The plate's edge either side of the arch stays where it was.
  const pts = startRect(d), ax = d.car.wheelbase;
  const cut = setArch(pts, ax, 24, 18);
  assert.equal(yAt(cut, ax - 20), yAt(pts, ax - 20));
  assert.equal(readArch(cut, ax)!.inY, 18);
  assert.deepEqual(setArch(cut, ax, 0, 0), pts);
  // An arch longer than the plate reaches is refused.
  assert.throws(() => setArch(pts, 0, 200, 10), /past the end of the plate/);
});

test('a guided start builds: rectangle, arches fitted, and the tyres clear the chassis', async () => {
  for (const scale of ['1/32', '1/24', '1/43', '1/64'] as Scale[]) {
    const d = newDesign(scale);
    d.car.wheelbase += 4;
    assert.deepEqual(usualOutline(d), usualOutline(newDesign(scale)).map(([x, y]) => [x > newDesign(scale).car.wheelbase / 2 ? x + 4 : x, y]), 'the usual outline follows the wheelbase');
    d.car.wheelbase -= 4;
    assert.deepEqual(outline(d), usualOutline(d), 'the usual outline is recognised, to swap for the rectangle');
    find(d.chassis, 'outline')!.params.points = startRect(d);
    fitArch(d, 'front');
    fitArch(d, 'rear');
    const built = await engine.build(d);
    const bad = built.notes.filter((n: { ok: boolean; soft?: boolean }) => !n.ok && !n.soft).map((n: { title: string }) => n.title);
    assert.ok(!bad.includes('A tyre touches the chassis'), `${scale}: ${bad.join(', ')}`);
    assert.ok(built.notes.some((n: { title: string }) => n.title === 'Tyres clear the chassis'), scale);
  }
});

test('a drawn 1/43 chassis: one part with the motor mount built in, its arches fitted, and nothing to fix', () => {
  const d = newDesign('1/43');
  assert.equal(d.onePiece, undefined, 'not Peter’s one piece');
  assert.ok(builtIn(d));
  assert.ok(tyreRoom(d, 'front') >= 1 && tyreRoom(d, 'rear') >= 1);
  const built = engine.build(d);
  const bad = [...checks(d), ...built.notes].filter((n) => !n.ok && !n.soft).map((n) => n.title);
  assert.deepEqual(bad, []);
  assert.ok(built.chassis && !built.pod?.positions?.length, 'one part');
});

test('Home › Blank: a plain plate between the tyres, with only what every car needs, at every scale', () => {
  for (const scale of ['1/32', '1/24', '1/43', '1/64'] as const) {
    const d = blankDesign(scale), usual = newDesign(scale), on = (t: string) => d.chassis.features.some((f) => f.type === t && f.enabled !== false);
    assert.equal(d.scale, scale);
    // A rectangle, as far past the axles as the usual outline, inside the tyres with 1 mm to spare.
    const pts = find(d.chassis, 'outline')!.params.points, ys = pts.map((p) => p[1]);
    assert.equal(pts.length, 4, scale);
    assert.deepEqual(plateSize(d).front, plateSize(usual).front);
    assert.deepEqual(plateSize(d).rear, plateSize(usual).rear);
    assert.ok(Math.abs(Math.max(...ys) - (Math.min(tyreInner(d, 'front'), tyreInner(d, 'rear')) - 1)) < 0.01, scale);
    assert.equal(find(d.chassis, 'fill')!.params.style, 'closed');
    for (const t of ['bodyMounts', 'kickup']) assert.ok(!on(t), `${scale}: ${t} off`);
    for (const t of ['outline', 'guide', 'frontAxle', 'podOpening']) assert.ok(on(t), `${scale}: ${t} on`);
    assert.equal(builtIn(d), builtIn(usual), 'the pod, or the motor mount built in, as at that scale');
    // It builds, and Final check passes from the start.
    const built = engine.build(d);
    assert.deepEqual(built.notes.filter((n) => !n.ok).map((n) => n.title), [], scale);
    assert.deepEqual(checks(d).filter((c) => !c.ok && !c.soft).map((c) => c.title), [], `${scale}: only the soft notes every new design has`);
  }
});
