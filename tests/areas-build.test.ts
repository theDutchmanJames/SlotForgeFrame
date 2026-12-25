// The plate built in areas, built many times over: every layout, scale and pattern.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, newShape, heights, cleanDesign, find, gearsFor, PROFILES, type Design, type FillParams, type Scale } from '../src/model.ts';
import { LAYOUTS, PATTERN_NAMES, joinLines, layoutPlan, magnets, newRise, type Area, type AreaInfo, type Curve, type LayoutId, type Pattern, type PlateAreas, type Rise, type Spot } from '../src/plate-areas.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
const fillOf = (d: Design) => find(d.chassis, 'fill')!.params as FillParams;
const thick = (d: Design) => find(d.chassis, 'outline')!.params.thickness;
const again = (d: Design) => cleanDesign(JSON.parse(JSON.stringify(d)));
const make = (d: Design) => { const b = engine.build(again(d)); return { b, info: (b.top as { areas: AreaInfo }).areas, vol: b.chassis!.volume!, titles: b.notes.filter((n) => !n.ok).map((n) => n.title) }; };
const withPlan = (id: LayoutId | PlateAreas, scale: Scale = '1/32', layout = 'inline') => {
  const d = newDesign(scale);
  d.drivetrain.layout = layout as Design['drivetrain']['layout'];
  d.drivetrain.gear = gearsFor(d)[0].id;
  fillOf(d).areas = typeof id === 'string' ? layoutPlan(d, id) : id;
  return d;
};
const one = (d: Design, a: Partial<Area>): PlateAreas => { const p = layoutPlan(d, 'all')!; Object.assign(p.areas[0], a); return p; };

test('every layout builds in one part at every scale, but for the open one, which says what is loose', () => {
  for (const scale of Object.keys(PROFILES) as Scale[]) for (const layout of ['inline', 'sidewinder']) for (const [id] of LAYOUTS) {
    const d = withPlan(id, scale, layout);
    if (!fillOf(d).areas) continue;
    const { info, vol, titles } = make(d);
    assert.ok(vol > 100, `${scale} ${layout} ${id}`);
    if (id === 'open') assert.ok(info.loose.length > 1 && titles.some((t) => /not joined/.test(t)), `${scale} ${layout}: loose mounts are named`);
    else assert.equal(info.loose.length, 0, `${scale} ${layout} ${id}`);
  }
});

test('Join them for me makes one part of an open plate', () => {
  for (const scale of Object.keys(PROFILES) as Scale[]) for (const layout of ['inline', 'sidewinder']) {
    const d = withPlan('open', scale, layout), p = fillOf(d).areas!;
    p.lines.push(...joinLines(make(d).info.loose, 1.6, thick(d)));
    assert.ok(p.lines.length, scale);
    assert.equal(make(d).info.loose.length, 0, `${scale} ${layout}`);
  }
});

test('every pattern builds, the same left and right, and turned, denser and unfitted too', () => {
  for (const pattern of Object.keys(PATTERN_NAMES) as Pattern[]) for (const more of [{}, { angle: 30 }, { grad: 60 }, { grad: -60, fit: false }, { mirror: false, angle: -20 }] as Partial<Area>[]) {
    const d = newDesign('1/32');
    // A rail or two, so a pattern of ribs alone holds together.
    fillOf(d).areas = one(d, { pattern, ...more });
    const { b, info, vol } = make(d), what = `${pattern} ${JSON.stringify(more)}`;
    assert.ok(vol > 500, what);
    assert.ok(info.cells.some((c) => c.open), what);
    if (more.mirror !== false) {
      const at = (s: number) => info.cells.filter((c) => c.open && c.poly[0].every((q) => q[1] * s > 0 && q[0] < 20)).length;
      assert.equal(at(1), at(-1), what);
    }
    assert.ok(b.chassis);
  }
});

test('a very fine lattice is made larger instead of taking for ever', () => {
  const d = newDesign('1/24');
  fillOf(d).areas = one(d, { cellL: 1, cellW: 1, line: 0.4 });
  const t = Date.now(), { info, titles } = make(d);
  assert.ok(info.big && titles.includes('A lattice was too fine to build'));
  assert.ok(Date.now() - t < 15000);
});

test('areas work on kick-ups, split plates and sliding front ends', () => {
  for (const type of ['kickup', 'split', 'frontEnd'] as const) for (const id of ['all', 'ends', 'light', 'motor'] as LayoutId[]) {
    const d = withPlan(id);
    const f = find(d.chassis, type);
    if (f) f.enabled = true; else d.chassis.features.push(newShape(type as never, d));
    const { b, info } = make(d);
    assert.equal(info.loose.length, 0, `${type} ${id}`);
    assert.ok(!b.notes.some((n) => !n.ok && /pieces/.test(n.title)), `${type} ${id}: ${b.notes.filter((n) => !n.ok).map((n) => n.title)}`);
  }
});


// How high the chassis reaches above the underside, round a place on it.
const surfaces = (b: ReturnType<typeof engine.build>, x: number, y: number) => crossings(b, x, y).zs.length;
const highAt = (b: ReturnType<typeof engine.build>, x: number, y: number) => { const { zs, low } = crossings(b, x, y); return Math.max(...zs) - low; };
const crossings = (b: ReturnType<typeof engine.build>, x: number, y: number) => {
  const { positions: v, indices: t } = b.chassis! as unknown as { positions: Float32Array; indices: Uint32Array };
  let low = Infinity;
  const zs: number[] = [];
  for (let i = 2; i < v.length; i += 3) low = Math.min(low, v[i]);
  for (let i = 0; i < t.length; i += 3) {
    const [a, c, e] = [0, 1, 2].map((k) => [v[3 * t[i + k]], v[3 * t[i + k] + 1], v[3 * t[i + k] + 2]]);
    const n = (c[0] - a[0]) * (e[1] - a[1]) - (e[0] - a[0]) * (c[1] - a[1]);
    if (Math.abs(n) < 1e-9) continue;
    const u = ((x - a[0]) * (e[1] - a[1]) - (e[0] - a[0]) * (y - a[1])) / n, w = ((c[0] - a[0]) * (y - a[1]) - (x - a[0]) * (c[1] - a[1])) / n;
    if (u >= -1e-6 && w >= -1e-6 && u + w <= 1 + 1e-6) zs.push(a[2] + u * (c[2] - a[2]) + w * (e[2] - a[2]));
  }
  return { zs, low };
};
const brace = (d: Design, more: Partial<Rise> = {}, a: Spot = [6, 14], b: Spot = [22, 24]): PlateAreas => {
  const p = layoutPlan(d, 'ends')!;
  p.lines.push({ a, b, w: 2, h: 8, both: true, rise: { ...newRise(thick(d)), ...more } });
  return p;
};
const flat = () => { const d = newDesign('1/32'); for (const f of d.chassis.features) if (f.type === 'kickup' || f.type === 'kickfront') f.enabled = false; return d; };

test('a line slopes from its start to its end, straight or in a curve, on both sides', () => {
  const at = (curve: Curve) => { const d = flat(); fillOf(d).areas = brace(d, { curve }); const { b, info } = make(d); assert.equal(info.loose.length, 0); return [1, -1].map((s) => highAt(b, 14, s * 19)); };
  const t = thick(flat()), half = (8 + t) / 2, line = at('straight');
  assert.ok(Math.abs(line[0] - half) < 0.1, `${line[0]} for ${half}`);
  assert.ok(Math.abs(line[0] - line[1]) < 0.01);
  assert.ok(at('in')[0] < line[0] - 1);
  assert.ok(at('out')[0] > line[0] + 1);
  assert.ok(Math.abs(at('s')[0] - half) < 0.15);
});

test('a line follows the top of an axle mount, stays below it when asked, and leaves the axle free', () => {
  const build = (under0: number, raise = 0) => {
    const d = flat();
    d.car.front.tyreD += raise;
    const m = magnets(d).find((q) => q.id === 'ar+')!;
    fillOf(d).areas = brace(d, { under0 }, [m.x, m.y, m.id], [m.x + 14, m.y + 4]);
    const { b, info } = make(d);
    return { top: info.tops[0].t[0]!, high: highAt(b, m.x + 1.2, m.y + 0.35), titles: b.notes.map((n) => n.title) };
  };
  const a = build(0), low = build(2), up = build(0, 4);
  assert.ok(a.top > 4, 'the mount is found');
  assert.ok(Math.abs(a.high - a.top) < 1, `${a.high} beside a mount of ${a.top}`);
  assert.ok(Math.abs(a.high - low.high - 2) < 0.3);
  assert.ok(Math.abs(up.top - a.top - 2) < 0.05 && up.high > a.high + 1.5, 'it goes along with bigger tyres');
  // Across the axle: a hole is left for it, so a line there has four surfaces above each other instead of two.
  const d = flat();
  fillOf(d).areas = brace(d, { h1: 14 }, [-8, 8.3], [8, 8.3]);
  fillOf(d).areas!.lines[0].h = 14;
  // A mount the axle drops into from above keeps the way in free; a closed one gets a hole through the line.
  assert.ok(highAt(make(d).b, 0.21, 8.4) < heights(d).frontAxle);
  find(d.chassis, 'frontAxle')!.params.slot = false;
  assert.equal(surfaces(make(d).b, 0.21, 8.4), 4);
  assert.equal(surfaces(make(d).b, 5.03, 8.4), 2);
});

test('sloping lines build anywhere: every scale, on a kick-up, through the pod’s place and at a tyre', () => {
  for (const scale of Object.keys(PROFILES) as Scale[]) {
    const d = newDesign(scale), wb = d.car.wheelbase;
    for (const [a, b] of [[[-wb * 0.1, 0], [wb * 0.35, 5]], [[wb * 0.9, 2], [wb * 1.3, 9]], [[wb * 0.4, 0], [wb, 0]]] as [Spot, Spot][]) for (const curve of ['in', 's', 'own'] as Curve[]) {
      fillOf(d).areas = brace(d, { curve, h1: 3, keep0: 1, mid: [[0.3, 4], [0.6, 9]] }, a, b);
      const { vol } = make(d);
      assert.ok(vol > 100, `${scale} ${a} ${curve}`);
    }
  }
  const d = flat();
  fillOf(d).areas = brace(d, { h1: 12 }, [-3, 18], [6, 19]);
  assert.ok(!make(d).titles.some((q) => /touches a front tyre/.test(q)));
  d.car.front.inOut -= 5;
  assert.ok(make(d).titles.some((q) => /touches a front tyre/.test(q)));
});

test('weights per area are right with two thin heights, and crossing dividing lines leave a closed area closed', () => {
  const d = flat(), p = layoutPlan(d, 'ends')!;
  p.areas[0].t = 0.5;
  fillOf(d).areas = p;
  const nose = make(d).info.volume[0];
  p.areas[2].t = 1;
  assert.ok(Math.abs(make(d).info.volume[0] - nose) < 1);
  p.areas.forEach((a) => { a.t = 0; a.fill = 'closed'; });
  const solid = make(d).info.volume[0];
  p.areas[2].fill = 'open';
  p.cuts = [{ from: 'front', off: 24, vee: 15 }, { from: 'front', off: 28, vee: -15 }];
  const crossed = make(d).info;
  assert.ok(crossed.volume[0] > solid, 'the first area reaches further back in the middle');
});

test('high lines leave room for the pod, its axle and its gear, and never stand in the air', () => {
  const engineOf = (d: Design) => engine.build(again(d));
  const run = (a: Spot, b: Spot, more: (d: Design) => void = () => {}, both = true) => { const d = flat(); fillOf(d).areas = brace(d, { h1: 12 }, a, b); Object.assign(fillOf(d).areas!.lines[0], { h: 12, both }); more(d); return { d, b: engineOf(d) }; };
  const wb = flat().car.wheelbase, clash = (b: ReturnType<typeof engineOf>) => b.notes.filter((n) => /overlap/i.test(n.title)).length;
  // Over the pod's lugs.
  const lug = run([26, 11.7], [36, 11.7]);
  assert.equal(clash(lug.b), 0);
  // Along the side past the rear axle: open above it.
  const axle = run([wb - 14, 18], [wb + 11, 18]);
  assert.ok(highAt(axle.b, wb + 0.13, 18.07) < heights(axle.d).axle);
  // Over a window: nothing there, and no loose bars.
  const win = run([12, 22], [26, 22], (d) => { const f = newShape('window', d); Object.assign(f.params, { x0: 15, x1: 23, y0: 18, y1: 26, round: 0, mirror: true }); d.chassis.features.push(f as never); });
  assert.equal(win.b.notes.filter((n) => /separate pieces/.test(n.title)).length, 0);
  // Above a closed front mount's axle.
  const front = run([0, 4], [0, 14], (d) => { find(d.chassis, 'frontAxle')!.params.slot = false; });
  assert.equal(front.b.notes.filter((n) => /separate pieces/.test(n.title)).length, 0);
});

test('a line follows a body mount on a kick-up, and a pair from the centre keeps its slope', () => {
  const d = newDesign('1/32'), posts = find(d.chassis, 'bodyMounts')!.params.posts, i = posts.reduce((m, q, k) => (q.along > posts[m].along ? k : m), 0);
  fillOf(d).areas = brace(d, { under0: 0 }, [posts[i].along, posts[i].side], [posts[i].along - 8, 9]);
  const got = make(d);
  assert.ok(got.info.tops[0].t[0]! > thick(d), 'the raised mount is measured');
  assert.equal(got.b.notes.filter((n) => /nothing to be level/.test(n.title)).length, 0);
  const f = flat();
  fillOf(f).areas = brace(f, {}, [20, 0], [20, 19]);
  Object.assign(fillOf(f).areas!.lines[0], { w: 6, h: 10 });
  const want = 10 + ((thick(f) - 10) * 5) / 19;
  assert.ok(Math.abs(highAt(make(f).b, 20.1, 5) - want) < 0.1);
});
