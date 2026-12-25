// The plate built in areas: dividing lines, shapes, lattice patterns, lines of your own, magnets, and what the engine makes of them.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, cleanDesign, cleanPart, encodeProject, decodeProject, find, moveRear, gearsFor, type Design, type FillParams } from '../src/model.ts';
import { anvilChassis } from '../src/anvil.ts';
import { snapPoint } from '../src/outline-edit.ts';
import { cleanItem, encodeShare, decodeShare } from '../src/library-core.ts';
import { risePoints, newRise, moveAreas } from '../src/plate-areas.ts';
import { PATTERN_NAMES, allAreas, box4, cleanAreas, cutPlaces, deleteArea, divide, layoutPlan, magnets, moveCorner, newArea, planFromFill, podCorners, rawCells, snapSpot, spanOf, syncAreas, toHand, plateHalf, looseEnds, type Area, type AreaInfo, type LayoutId, type Pattern, type PlateAreas } from '../src/plate-areas.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
const fillOf = (d: Design) => find(d.chassis, 'fill')!.params as FillParams;
const thick = (d: Design) => find(d.chassis, 'outline')!.params.thickness;
const again = (d: Design) => cleanDesign(JSON.parse(JSON.stringify(d)));
const make = (d: Design) => { const b = engine.build(again(d)); return { b, info: (b.top as { areas: AreaInfo }).areas, vol: b.chassis!.volume!, titles: b.notes.filter((n) => !n.ok).map((n) => n.title) }; };
const withPlan = (id: LayoutId | PlateAreas, scale = '1/32', layout = 'inline') => {
  const d = newDesign(scale);
  d.drivetrain.layout = layout as Design['drivetrain']['layout'];
  d.drivetrain.gear = gearsFor(d)[0].id;
  fillOf(d).areas = typeof id === 'string' ? layoutPlan(d, id) : id;
  return d;
};
const one = (d: Design, a: Partial<Area>): PlateAreas => { const p = layoutPlan(d, 'all')!; Object.assign(p.areas[0], a); return p; };
// The highest point near a place.
const topAt = (pos: ArrayLike<number>, x: number, y: number, r: number) => { let z = -9; for (let i = 0; i < pos.length; i += 3) if (Math.hypot(pos[i] - x, pos[i + 1] - y) < r) z = Math.max(z, pos[i + 2]); return z; };

test('a design without areas is built as it always was, and older versions can read it', () => {
  const d = newDesign('1/32');
  assert.equal(fillOf(d).areas, null);
  assert.equal(JSON.parse(encodeProject(d)).version, 1);
  assert.equal((engine.build(d).top as { areas: unknown }).areas, null);
});

test('small cells are closed, and one click opens or closes a cell', () => {
  const d = withPlan('all'), a = fillOf(d).areas!.areas[0], before = make(d);
  assert.ok(before.info.cells.some((c) => !c.open && !c.set));
  const cell = before.info.cells.filter((c) => c.open)[12];
  a.cells[cell.id] = 0;
  const after = make(d);
  assert.ok(after.vol > before.vol + 1);
  assert.ok(after.info.cells.filter((c) => c.id === cell.id).every((c) => !c.open && c.set));
  a.cells = {}; a.min = 0;
  assert.ok(make(d).vol < before.vol);
});

test('areas and lines can be lower than the plate, flush underneath; edges and lines can be higher', () => {
  const d = withPlan('ends'), p = fillOf(d).areas!, full = make(d), t = thick(d);
  p.areas[0].t = t - 0.6;
  const low = make(d);
  assert.ok(low.vol < full.vol - 50 && low.info.volume[0] < full.info.volume[0] - 50);
  assert.equal(engine.build(again(d)).chassis!.volume, low.vol);
  const zs = [...low.b.chassis!.positions].filter((_, i) => i % 3 === 2);
  assert.ok(Math.min(...zs) > d.car.clearance - 0.01, 'the underside stays flat');
  // A higher line and a higher edge, clear of the pod.
  const e = withPlan('open'), q = fillOf(e).areas!, half = plateHalf(e);
  q.lines.push({ a: [30, -half], b: [30, half], w: 1.6, h: t + 2, both: false });
  const pos = make(e).b.chassis!.positions;
  assert.ok(Math.abs(topAt(pos, 30, 0, half) - (e.car.clearance + t + 2)) < 0.05);
  q.lines = []; q.edge = [{ a: 0, b: 3, w: 3, h: t + 1.5 }];
  assert.ok(make(e).vol > make(withPlan('open')).vol + 5);
});

test('a stretch of the edge can have a width of its own, or none', () => {
  const d = withPlan('open'), p = fillOf(d).areas!, n = find(d.chassis, 'outline')!.params.points.length, plain = make(d).vol;
  p.edge = [{ a: 1, b: n - 2, w: 4, h: thick(d) }];
  assert.ok(make(d).vol > plain + 30);
  p.edge = [{ a: 1, b: n - 2, w: 0, h: thick(d) }];
  assert.ok(make(d).vol < plain - 30);
});

test('shapes lie over the areas, with a fill of their own, on both sides or one', () => {
  const d = newDesign('1/32'), p = layoutPlan(d, 'open')!;
  fillOf(d).areas = p;
  const open = make(d).vol, box = { rect: true, pts: box4(20, 8, 32, 20) };
  p.shapes = [{ ...newArea(d, 'Shape'), ...box, both: false }];
  const single = make(d).vol;
  p.shapes[0].both = true;
  const pair = make(d).vol;
  assert.ok(single > open + 100 && pair > single + 100);
  p.shapes[0].fill = 'lattice';
  const net = make(d);
  assert.ok(net.vol < pair && net.vol > open);
  assert.ok(net.info.cells.some((c) => c.k === 1));
});

test('Edit by hand keeps the plate as it was, and closed cells stay closed', () => {
  for (const pattern of Object.keys(PATTERN_NAMES) as Pattern[]) for (const grad of [0, 50]) {
    const d = withPlan('ends'), p = fillOf(d).areas!, a = p.areas[1];
    Object.assign(a, { pattern, grad });
    const before = make(d), shut = before.info.cells.filter((c) => c.k === 1 && !c.open).map((c) => c.poly[0] as [number, number][]);
    a.hand = toHand(a, spanOf(d, p, 1), plateHalf(d) + 0.5, before.info.free[1], shut);
    assert.ok(a.hand.lines.length > 3, pattern);
    const after = make(d);
    assert.ok(Math.abs(after.info.volume[1] - before.info.volume[1]) < before.info.volume[1] * 0.06 + 12, `${pattern} ${grad}: ${before.info.volume[1]} -> ${after.info.volume[1]}`);
    assert.equal(after.info.loose.length, 0, pattern);
    a.hand.lines = [];
    a.hand.shut = [];
    assert.ok(make(d).info.volume[1] < before.info.volume[1]);
  }
});

test('a line that just stops is found', () => {
  const d = withPlan('all'), p = fillOf(d).areas!, a = p.areas[0], free = make(d).info.free[0];
  a.hand = { pts: [[24, 5], [30, 5], [30, 40], [24, 40]], lines: [[0, 1, 1], [1, 2, 1]], shut: [] };
  assert.deepEqual(looseEnds(a, free), [0]);
});

test('dividing and deleting: the neighbour takes the space, and the last area stays', () => {
  const d = withPlan('all'), p = fillOf(d).areas!;
  assert.equal(divide(d, p, 0), 1);
  assert.equal(divide(d, p, 1), 2);
  assert.deepEqual([p.areas.length, p.cuts.length], [3, 2]);
  const x = cutPlaces(d, p).map((c) => c.x);
  assert.ok(x[1] > x[0]);
  assert.equal(new Set(p.areas.map((a) => a.name)).size, 3);
  const names = p.areas.map((a) => a.name);
  assert.ok(deleteArea(p, 1));
  assert.deepEqual(p.areas.map((a) => a.name), [names[0], names[2]]);
  assert.equal(cutPlaces(d, p)[0].x, x[1], 'the one ahead took over the space');
  assert.ok(deleteArea(p, 0));
  assert.ok(!deleteArea(p, 0));
  assert.equal(p.cuts.length, 0);
  p.shapes.push({ ...newArea(d, 'S'), rect: true, both: true, pts: box4(1, 1, 5, 5) });
  assert.ok(deleteArea(p, 1));
  assert.equal(p.shapes.length, 0);
});

test('a plain fill keeps its shape, more or less, when it is divided', () => {
  for (const style of ['closed', 'frame', 'lattice'] as const) {
    const d = newDesign('1/32');
    fillOf(d).style = style;
    const before = engine.build(d).chassis!.volume!;
    fillOf(d).areas = planFromFill(d);
    const { vol, info } = make(d);
    assert.equal(info.loose.length, 0, style);
    assert.ok(Math.abs(vol - before) < before * 0.12, `${style}: ${before.toFixed(0)} -> ${vol.toFixed(0)}`);
  }
});

test('magnets: a line holds on to the pod and the outline when they move', () => {
  const d = withPlan('open'), p = fillOf(d).areas!, pod = podCorners(d)[0], o = find(d.chassis, 'outline')!.params.points;
  const hit = snapSpot(d, p, pod[0] + 0.4, pod[1] - 0.3, 1.5);
  assert.deepEqual(hit.at.slice(0, 2), pod);
  assert.equal(hit.name, 'Pod corner');
  const edge = snapSpot(d, p, o[2][0] + 0.2, o[2][1], 1.5);
  assert.equal(edge.at[2], magnets(d).find((m) => m.id.startsWith('o2'))!.id);
  assert.deepEqual(snapSpot(d, p, pod[0] + 0.4, pod[1] - 0.3, 0).at, [Math.round((pod[0] + 0.4) * 10) / 10, Math.round((pod[1] - 0.3) * 10) / 10], 'Alt: no magnets');
  p.lines.push({ a: hit.at, b: edge.at, w: 1.6, h: 1.5, both: true });
  const old = o.map((q) => [...q]) as typeof o;
  o[2][1] += 2;
  find(d.chassis, 'podOpening')!.params.gap += 0;
  syncAreas(d, old);
  assert.equal(p.lines[0].b[1], Math.round(o[2][1] * 100) / 100);
  // A point put in before it: the line still ends at the same one.
  const older = o.map((q) => [...q]) as typeof o;
  o.splice(1, 0, [(o[0][0] + o[1][0]) / 2, (o[0][1] + o[1][1]) / 2]);
  p.edge = [{ a: 1, b: 3, w: 2, h: 1.5 }];
  syncAreas(d, older);
  assert.ok(p.lines[0].b[2]!.startsWith('o3'));
  assert.deepEqual([p.edge[0].a, p.edge[0].b], [2, 4]);
});

test('a rectangle stays one when a corner is moved, and drawings follow the wheelbase', () => {
  const d = withPlan('open'), p = fillOf(d).areas!;
  p.shapes.push({ ...newArea(d, 'S'), rect: true, both: false, pts: box4(60, 2, 70, 8) });
  moveCorner(p.shapes[0], 2, [74, 11]);
  assert.deepEqual(p.shapes[0].pts, [[60, 2], [74, 2], [74, 11], [60, 11]]);
  p.lines.push({ a: [5, 0], b: [70, 0], w: 1, h: 1, both: false });
  moveRear(d, d.car.wheelbase, d.car.wheelbase + 6);
  assert.deepEqual([p.lines[0].a[0], p.lines[0].b[0], p.shapes[0].pts[0][0]], [5, 76, 66]);
});

test('areas are kept in files that older versions refuse, and in the library', () => {
  const d = withPlan('ends'), p = fillOf(d).areas!;
  p.lines.push({ a: [1, 2, 'o1+'], b: [9, 3], w: 1.2, h: 2, both: true });
  p.shapes.push({ ...newArea(d, 'S', 'open'), rect: true, both: true, pts: box4(1, 1, 5, 5) });
  p.areas[1].cells = { '1,2a': 0, '-3,0b': 1 };
  p.edge = [{ a: 0, b: 2, w: 2, h: 3 }];
  const text = encodeProject(d);
  assert.equal(JSON.parse(text).version, 2);
  assert.deepEqual(fillOf(decodeProject(text)).areas, p);
  assert.throws(() => decodeProject(text.replace('"version": 2', '"version": 3')));
  const part = cleanPart('chassis', { scale: d.scale, car: d.car, features: d.chassis.features }) as { features: Design['chassis']['features'] };
  assert.deepEqual((part.features.find((f) => f.type === 'fill')!.params as FillParams).areas, p);
});

test('what a file brings is checked', () => {
  const d = newDesign('1/32');
  assert.equal(cleanAreas(d, 'x'), null);
  assert.equal(cleanAreas(d, { areas: [] }), null);
  const p = cleanAreas(d, {
    areas: [{ name: '  ', fill: '__proto__', cellL: -5, line: 'x', grad: 1e9, cells: { '1,1a': 5, 'no': 1, '2,2': 1 }, hand: { pts: [[0, 0], 'x', [5, 5]], lines: [[0, 1, 1], [0, 2, NaN], [2, 9, 1], [2, 2, 1]], shut: [[[0, 0]]] } }, {}, {}],
    cuts: [{ from: 'constructor', off: Infinity }], shapes: [{ pts: [[0, 0], [1, 1]] }, { pts: [[0, 0], [9, 0], [9, 9, '<b>']], rect: true }],
    lines: [{ a: [0, 0], b: null }, ...Array(200).fill({ a: [0, 0], b: [9, 9] })], edge: [{ a: 5, b: 2 }], border: -3,
  })!;
  assert.deepEqual([p.areas.length, p.cuts.length, p.shapes.length, p.lines.length, p.edge.length, p.border], [2, 1, 1, 79, 0, 0]);
  const a = p.areas[0];
  assert.deepEqual([a.name, a.fill, a.cellL, a.grad, a.cells], ['Area 1', 'closed', 1, 80, { '2,2': 1 }]);
  assert.deepEqual(a.hand!.lines.map((l) => l.slice(0, 2)), [[0, 2]]);
  assert.deepEqual([p.shapes[0].rect, p.shapes[0].pts[2].length], [false, 2]);
  fillOf(d).areas = p;
  assert.ok(make(d).vol > 10);
  assert.equal(allAreas(p).length, 3);
  assert.ok(rawCells(a, [0, 80], 30).cells.length < 9000);
});

test('Anvil gets a chassis in areas as a finished model', () => {
  const plain = newDesign('1/32'), d = withPlan('ends');
  assert.ok((anvilChassis(plain, engine.build(plain)).chassis as { frame?: unknown }).frame);
  const out = anvilChassis(d, engine.build(d));
  assert.ok(!('frame' in out.chassis));
  assert.ok(out.warnings.some((w) => /in areas/.test(w)));
});

test('the outline holds on to the guide holder, the axle mounts and what you drew, but not to itself', () => {
  const d = withPlan('open'), p = fillOf(d).areas!;
  p.lines.push({ a: [40, 21.3], b: [40, 5], w: 1, h: 1, both: true });
  const line = snapPoint(d, 6, 40.3, 21, 1);
  assert.deepEqual([line.x, line.y, line.to.x], [40, 21.3, 'End of line 1']);
  const m = magnets(d).find((q) => q.id === 'af+')!;
  assert.deepEqual([snapPoint(d, 6, m.x + 0.2, m.y, 0.6).x, snapPoint(d, 6, m.x + 0.2, m.y, 0.6).y], [m.x, m.y]);
  p.lines[0].a = [40, 21.3, 'o6+'];
  assert.notEqual(snapPoint(d, 6, 40.3, 21, 1).to.x, 'End of line 1');
});

test('a shared chassis built in areas says it needs a newer version, a plain one does not', () => {
  const share = (d: Design) => encodeShare([cleanItem({ kind: 'chassis', name: 'x', scale: d.scale, data: { features: d.chassis.features, car: d.car, rules: d.rules } } as never, cleanPart)]);
  assert.equal(JSON.parse(share(newDesign('1/32'))).version, 1);
  const text = share(withPlan('ends'));
  assert.equal(JSON.parse(text).version, 2);
  assert.match(JSON.stringify(decodeShare(text, cleanPart).items[0].data), /"areas":\{"areas"/);
});

test('dividing keeps lines made by hand, and closed cells go along with the wheelbase', () => {
  const d = withPlan('all'), p = fillOf(d).areas!;
  p.areas[0].hand = { pts: [[60, 5], [70, 9]], lines: [[0, 1, 1]], shut: [[[60, 5], [66, 5], [63, 9]]] };
  divide(d, p, 0);
  assert.ok(p.areas.every((a) => a.hand?.lines.length === 1));
  moveAreas(p, 84, 10);
  assert.deepEqual([p.areas[0].hand!.pts[0][0], p.areas[0].hand!.shut[0].map((q) => q[0])], [70, [70, 76, 73]]);
});

test('closed at the motor finds a motor up front', () => {
  const d = newDesign('1/24');
  d.drivetrain.motorAt = 'front';
  const p = layoutPlan(d, 'motor')!, c = cutPlaces(d, p);
  assert.deepEqual(p.areas.map((a) => a.fill), ['lattice', 'closed', 'lattice']);
  assert.ok(c[0].x < d.drivetrain.shaft.motorX && c[1].x > d.drivetrain.shaft.motorX);
  const f = newDesign('1/32');
  f.drivetrain.driven = 'front';
  assert.equal(layoutPlan(f, 'motor')!.areas.length, 3);
});

test('what holds on to a part waits while it is switched off, and at the centre line', () => {
  const d = withPlan('open'), p = fillOf(d).areas!, g = find(d.chassis, 'guide')!, m = magnets(d).find((q) => q.id === 'gb')!;
  p.lines.push({ a: [m.x, m.y, 'gb'], b: [30, 10], w: 1, h: 1, both: false });
  g.enabled = false; syncAreas(d, null);
  g.enabled = true; g.params.along += 2; syncAreas(d, null);
  assert.equal(p.lines[0].a[0], Math.round((m.x + 2) * 100) / 100);
});

test('heights of a line from a file are checked, and never go below the plate', () => {
  const d = withPlan('open'), raw = JSON.parse(JSON.stringify(fillOf(d).areas));
  raw.lines = [{ a: [0, 0], b: [20, 0], w: 1, h: 9, both: false, rise: { h1: -1e9, curve: 'constructor', bend: 'x', keep0: 1e9, keep1: 1e9, under0: null, under1: NaN, mid: [[2, 5], ['a', 1], null] } }, { a: [0, 0], b: [20, 0], w: 1, h: 2, both: false, rise: 7 }];
  const p = cleanAreas(d, raw)!, r = p.lines[0].rise!;
  assert.deepEqual([r.curve, r.bend, r.under1, r.mid], ['straight', 50, null, [[1, 5]]]);
  assert.equal(p.lines[1].rise, undefined);
  const pts = risePoints(p.lines[0], undefined, 1.5);
  assert.ok(pts.every((q, i) => q[1] >= 1.5 && (!i || q[0] > pts[i - 1][0])));
  const own = risePoints({ ...p.lines[0], rise: { ...newRise(1.5), curve: 'own', mid: [[0.5, 12]] } }, [7, null], 1.5);
  assert.deepEqual(own, [[0, 9], [10, 12], [20, 1.5]]);
});

test('deleting a body mount leaves lines on the mounts they were on', () => {
  const d = withPlan('open'), p = fillOf(d).areas!, posts = find(d.chassis, 'bodyMounts')!.params.posts;
  posts.splice(0, posts.length, { along: -9.5, side: 0 } as never, { along: 40, side: 22 } as never, { along: 100, side: 0 } as never);
  p.lines.push({ a: [40, 22, 'b1+'], b: [30, 10], w: 1, h: 1, both: true });
  const was = structuredClone(posts);
  posts.splice(0, 1);
  syncAreas(d, null, was);
  assert.deepEqual(p.lines[0].a, [40, 22, 'b0+']);
});
