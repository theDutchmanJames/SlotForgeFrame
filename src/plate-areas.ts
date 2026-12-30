// Building the plate in areas: dividing lines and shapes with a fill of their own, lattice patterns, lines drawn from
// place to place, and the magnets they pull to. No geometry kernel here: the engine and the screens both use it.
import type { Design, Point } from './model.ts';
import { find, on, podLayout, podToCar, bracketX, shaftLayout, motorOf } from './model.ts';
import { spinePlan } from './rally.ts';

export type AreaFillKind = 'closed' | 'lattice' | 'frame' | 'open';
export type Pattern = 'diamond' | 'triangle' | 'honey' | 'square' | 'ribs';
export type CutFrom = 'front' | 'rear' | 'podFront' | 'podBack';
// A place someone put something: x, y, and the magnet it holds on to, if any.
export type Spot = [x: number, y: number, on?: string];
// An area turned into points and lines of its own. `shut`: cells that were closed when it was.
export interface HandFill { pts: Spot[]; lines: [a: number, b: number, w: number][]; shut: Point[][] }
export interface Area {
  name: string; fill: AreaFillKind;
  // Its thickness from the underside; 0: the plate's.
  t: number;
  pattern: Pattern; cellL: number; cellW: number; angle: number; line: number;
  // Denser towards the back (more than 0) or the front, in percent. min: cells smaller than this many mm² are closed.
  grad: number; min: number; fit: boolean; mirror: boolean;
  // A frame's cross rails, and its length rails on each side of the centre.
  cross: number; length: number;
  // Cells opened (1) or closed (0) by hand, by their place in the pattern.
  cells: Record<string, 0 | 1>;
  hand: HandFill | null;
}
export interface AreaShape extends Area { pts: Spot[]; rect: boolean; both: boolean }
// A dividing line: `off` mm behind `from`, its middle `vee` mm further back.
export interface AreaCut { from: CutFrom; off: number; vee: number }
// rise: a reinforcement whose height changes from its start (h) to its end (h1).
export interface OwnLine { a: Spot; b: Spot; w: number; h: number; both: boolean; rise?: Rise | null }
export type Curve = 'straight' | 'in' | 'out' | 's' | 'own';
export interface Rise {
  h1: number; curve: Curve;
  // How strong the curve is, in percent; and how far it keeps its height at the start and the end, in mm.
  bend: number; keep0: number; keep1: number;
  // This far below the top of what stands at the start or the end; null: the height typed.
  under0: number | null; under1: number | null;
  // Heights of its own in between: how far along (0 to 1), and how high.
  mid: [at: number, h: number][];
}
// A stretch of the edge with its own width and height, from outline point a to b.
export interface EdgeStretch { a: number; b: number; w: number; h: number }
export interface PlateAreas { areas: Area[]; cuts: AreaCut[]; shapes: AreaShape[]; lines: OwnLine[]; border: number; edge: EdgeStretch[] }

export const FILL_NAMES: Record<AreaFillKind, string> = { closed: 'Closed', lattice: 'Lattice', frame: 'Frame', open: 'Open' };
export const PATTERN_NAMES: Record<Pattern, string> = { diamond: 'Diamond', triangle: 'Triangle', honey: 'Honeycomb', square: 'Square', ribs: 'Ribs' };
export const CUT_FROM: Record<CutFrom, string> = { front: 'Front axle', rear: 'Rear axle', podFront: 'Front of the pod', podBack: 'Back of the pod' };
export const MAX = { cuts: 8, shapes: 24, lines: 80, stretches: 24, cells: 2500, handPts: 1500, handLines: 3000, shut: 400, mid: 12 };

const r2 = (v: number) => Math.round(v * 100) / 100;
export const areasOf = (d: Design): PlateAreas | null => (d.chassis.imported || d.onePiece || d.raid ? null : find(d.chassis, 'fill')?.params.areas ?? null);
export const allAreas = (p: PlateAreas): Area[] => [...p.areas, ...p.shapes];

// ------------------------------------------------------------ new ones
// How large things are drawn at this scale, 1/32 being 1.
const size = (d: Design) => Math.min(1.6, Math.max(0.35, d.car.wheelbase / 84));
export function newArea(d: Design, name: string, fill: AreaFillKind = 'closed', more: Partial<Area> = {}): Area {
  const f = size(d), half2 = (v: number) => Math.round(v * 2) / 2, half = (v: number) => Math.max(0.5, half2(v * f));
  return { name, fill, t: 0, pattern: 'diamond', cellL: Math.max(2, half(9)), cellW: Math.max(2, half(7)), angle: 0, line: Math.max(d.printer.minWall, Math.round(12 * f) / 10), grad: 0, min: Math.max(0.5, half2(4 * f * f)), fit: true, mirror: true, cross: 3, length: 1, cells: {}, hand: null, ...more };
}
const plan = (d: Design, areas: Area[], cuts: AreaCut[] = [], shapes: AreaShape[] = []): PlateAreas =>
  ({ areas, cuts, shapes, lines: [], border: Math.max(d.printer.minWall, Math.round(14 * size(d)) / 10), edge: [] });
export const box4 = (x0: number, y0: number, x1: number, y1: number): Spot[] => [[r2(x0), r2(y0)], [r2(x1), r2(y0)], [r2(x1), r2(y1)], [r2(x0), r2(y1)]];

export type LayoutId = 'closed' | 'frame' | 'open' | 'ends' | 'motor' | 'light' | 'all' | 'pans' | 'spine';
// 'closed' and 'frame' are the plain fill styles: they need no areas, so older versions of Frame read them too.
export const LAYOUTS: [id: LayoutId, name: string][] = [['closed', 'Closed'], ['frame', 'Frame'], ['open', 'Fully open'], ['ends', 'Closed ends, lattice between'], ['motor', 'Closed at the motor'], ['light', 'Lattice at the motor'], ['all', 'Lattice all over'], ['pans', 'Side pans open'], ['spine', 'Rally spine']];
export function layoutPlan(d: Design, id: LayoutId): PlateAreas | null {
  const f = size(d), lat = (name: string, more: Partial<Area> = {}) => newArea(d, name, 'lattice', more), shut = (name: string) => newArea(d, name);
  const behindFront = r2(d.car.front.tyreD / 2 + 4 * f), aheadRear = -r2(d.car.rear.tyreD / 2 + 3 * f), refs = cutRefs(d);
  // Where the motor's part begins: ahead of the pod when there is one, or of the motor seat on the plate.
  const motor: AreaCut = { from: 'podFront', off: refs.podFront - 4 * f > behindFront ? -r2(4 * f) : r2(10 * f), vee: 0 };
  // A motor up front, or a pod there: its part has plate ahead of it and behind it.
  const fm = shaftLayout(d), ahead = fm || (refs.podFront + refs.podBack) / 2 < d.car.wheelbase / 2;
  if (ahead && (id === 'motor' || id === 'light')) {
    const half = fm ? motorOf(d).length / 2 : 0, x0 = (fm ? fm.motor.x - half : refs.podFront) - 4 * f, x1 = (fm ? fm.motor.x + half : refs.podBack) + 4 * f, rest = id === 'motor' ? lat : shut;
    return plan(d, [rest('Nose'), id === 'motor' ? shut('Motor') : lat('Motor', { pattern: 'honey' }), rest('Tail')], [{ from: 'front', off: r2(x0), vee: 0 }, { from: 'front', off: r2(x1), vee: 0 }]);
  }
  if (id === 'spine') return spinePlan(d);
  if (id === 'open') return plan(d, [newArea(d, 'Plate', 'open')]);
  if (id === 'ends') return plan(d, [shut('Nose'), lat('Middle'), shut('Tail')], [{ from: 'front', off: behindFront, vee: 0 }, { from: 'rear', off: aheadRear, vee: 0 }]);
  if (id === 'motor') return plan(d, [lat('Front'), shut('Motor and tail')], [motor]);
  if (id === 'light') return plan(d, [shut('Front'), lat('Motor and tail', { pattern: 'honey' })], [motor]);
  if (id === 'all') return plan(d, [lat('Plate')]);
  if (id === 'pans') {
    const lay = podLayout(d), half = plateHalf(d), rail = Math.max(1.5, 2.2 * f), inner = lay.width / 2 + Math.abs(lay.cy ?? 0) + rail, outer = half - rail;
    const wide = outer - inner > 1.5 ? [inner, outer] : [half * 0.55, outer];
    return plan(d, [shut('Plate')], [], [{ ...newArea(d, 'Side pans', 'open'), rect: true, both: true, pts: box4(behindFront + 2 * f, wide[0], d.car.wheelbase + aheadRear - 2 * f, wide[1]) }]);
  }
  return null;
}
// What a plain fill becomes when it is divided or drawn on: the same plate, as areas and lines.
export function planFromFill(d: Design): PlateAreas {
  const p = find(d.chassis, 'fill')!.params, wb = d.car.wheelbase;
  if (p.areas) return p.areas;
  const kind = on(find(d.chassis, 'fill')) ? p.style : 'closed', tailAt = d.car.rear.tyreD / 2 + 1.5;
  if (kind === 'closed') return plan(d, [newArea(d, 'Plate')]);
  const first = kind === 'lattice' ? newArea(d, 'Plate', 'lattice', { cellL: r2(p.latticeCell * Math.SQRT2), cellW: r2(p.latticeCell * Math.SQRT2), line: p.railWidth, fit: false }) : newArea(d, 'Plate', 'open');
  const out = p.tail === false ? plan(d, [first]) : plan(d, [first, newArea(d, 'Tail')], [{ from: 'rear', off: r2(tailAt), vee: 0 }]);
  if (kind === 'frame') {
    const half = plateHalf(d), pts = find(d.chassis, 'outline')!.params.points, x0 = Math.min(...pts.map((q) => q[0])), x1 = Math.max(...pts.map((q) => q[0])), w = p.railWidth, t = find(d.chassis, 'outline')!.params.thickness;
    const line = (a: Point, b: Point, both: boolean) => { if (out.lines.length < MAX.lines) out.lines.push({ a: [r2(a[0]), r2(a[1])], b: [r2(b[0]), r2(b[1])], w, h: t, both }); };
    for (const x of p.cross) line([x, -half], [x, half], false);
    for (const y of p.length) line([x0, y], [x1, y], Math.abs(y) > 0.01);
    if (p.spine) line([x0, 0], [x1, 0], false);
    const axle = find(d.chassis, 'frontAxle'), guide = find(d.chassis, 'guide');
    if (p.axleRail && on(axle)) { const x = bracketX(d, axle.params.along); line([x, -axle.params.spread / 2], [x, axle.params.spread / 2], false); }
    if (on(guide)) {
      const g = guide.params;
      if (p.guideRail) line([g.along, -half], [g.along, half], false);
      if (p.struts !== 'none' && on(axle) && bracketX(d, axle.params.along) < wb / 2) for (const s of [1, -1]) line([g.along, g.side], [axle.params.along, (s * axle.params.spread) / 2], false);
      if (p.struts === 'fan' && on(find(d.chassis, 'podOpening'))) { const c = podCorners(d); for (const s of [0, 1]) line([g.along, g.side], c[s], false); }
    }
  }
  return out;
}

// ------------------------------------------------------------ places on the car
export const plateHalf = (d: Design) => Math.max(...find(d.chassis, 'outline')!.params.points.map((q) => Math.abs(q[1])));
// The pod's corners on the car: front left and right, back left and right.
export function podCorners(d: Design): Point[] {
  const lay = podLayout(d), wb = d.car.wheelbase, cy = lay.cy ?? 0, h = lay.width / 2;
  const q = [[lay.x0, cy + h], [lay.x0, cy - h], [lay.x1, cy + h], [lay.x1, cy - h]].map(([x, y]) => podToCar(d, x, y) as Point);
  q.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  void wb;
  return q.map((v) => [r2(v[0]), r2(v[1])]);
}
export function cutRefs(d: Design): Record<CutFrom, number> {
  const c = podCorners(d);
  return { front: 0, rear: d.car.wheelbase, podFront: c[0][0], podBack: c[2][0] };
}
// Where every dividing line crosses the plate, from the front: they never cross at the sides, whatever moved.
export function cutPlaces(d: Design, p: PlateAreas): { x: number; vee: number }[] {
  const refs = cutRefs(d);
  let last = -Infinity;
  return p.cuts.map((c) => { const x = Math.max(last + 0.5, refs[c.from] + c.off); last = x; return { x: r2(x), vee: c.vee }; });
}
// A dividing line as points, from one side to the other, `reach` past the plate.
export const cutLine = (c: { x: number; vee: number }, half: number, reach: number): Point[] => [[c.x, -reach], [c.x, -half], [c.x + c.vee, 0], [c.x, half], [c.x, reach]];
export const flip = <T extends Point | Spot>(p: T[]) => p.map((q) => [q[0], -q[1]] as Point);

export interface Magnet { id: string; x: number; y: number; name: string }
export function magnets(d: Design): Magnet[] {
  const out: Magnet[] = [];
  const put = (id: string, x: number, y: number, name: string, both = true) => {
    if (![x, y].every(Number.isFinite)) return;
    if (!both || Math.abs(y) < 0.01) out.push({ id, x: r2(x), y: r2(y), name });
    else for (const s of [1, -1]) out.push({ id: id + (s > 0 ? '+' : '-'), x: r2(x), y: r2(s * y), name });
  };
  find(d.chassis, 'outline')!.params.points.forEach((q, i) => put(`o${i}`, q[0], q[1], 'Outline point'));
  if (on(find(d.chassis, 'podOpening'))) {
    const c = podCorners(d);
    c.forEach((q, i) => put(`p${i}`, q[0], q[1], 'Pod corner', false));
    put('ps0', (c[0][0] + c[2][0]) / 2, c[0][1], 'Middle of the pod’s side', false);
    put('ps1', (c[1][0] + c[3][0]) / 2, c[1][1], 'Middle of the pod’s side', false);
    put('pf', c[0][0], (c[0][1] + c[1][1]) / 2, 'Front of the pod', false);
    put('pb', c[2][0], (c[2][1] + c[3][1]) / 2, 'Back of the pod', false);
  }
  const a = find(d.chassis, 'frontAxle'), g = find(d.chassis, 'guide'), b = find(d.chassis, 'bodyMounts');
  if (on(a)) {
    const p = a.params, x = bracketX(d, p.along), bear = p.mount !== 'bracket', w = (bear ? p.seat + 2 * p.wall : p.width) / 2, h = (bear ? p.bThick : p.thick) / 2;
    put('a', x, p.spread / 2, 'Front axle mount');
    put('af', x - w, p.spread / 2 - h, 'Corner of the front axle mount');
    put('ab', x + w, p.spread / 2 - h, 'Corner of the front axle mount');
    put('aq', x - w, p.spread / 2, 'Front of the front axle mount');
    put('ar', x + w, p.spread / 2, 'Back of the front axle mount');
  }
  if (on(g)) {
    const p = g.params, r = (p.holds === 'boss' ? Math.max(p.padD, p.bossD) : p.holds === 'plate' ? p.plateW : p.tongueW) / 2;
    put('g', p.along, p.side, 'Middle of the guide holder', false);
    put('gf', p.along - r, p.side, 'Front of the guide holder', false);
    put('gb', p.along + r, p.side, 'Back of the guide holder', false);
    put('gl', p.along, p.side + r, 'Side of the guide holder', false);
    put('gr', p.along, p.side - r, 'Side of the guide holder', false);
  }
  if (on(b)) b.params.posts.forEach((q, i) => put(`b${i}`, q.along, q.side, 'Body mount'));
  return out;
}

const onSeg = (a: Point | Spot, b: Point | Spot, x: number, y: number): Point => {
  const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return [a[0] + t * dx, a[1] + t * dy];
};
export interface Pull { at: Spot; name: string; on: boolean; gx?: Point; gy?: Point }
// Where a place dropped at (x, y) lands: on a magnet, on the end or corner of something drawn, on an edge, in line with
// a magnet further off, or just there. skip: what is being moved, which does not pull to itself.
export function snapSpot(d: Design, p: PlateAreas | null, x: number, y: number, tol: number, skip: { line?: number; shape?: number; from?: Spot | null; first?: Spot | null } = {}): Pull {
  const plain: Pull = { at: [Math.round(x * 10) / 10, Math.round(y * 10) / 10], name: '', on: false };
  if (!(tol > 0)) return plain;
  const mags = magnets(d);
  let best = tol * 1.2, hit: Pull | null = null;
  const pt = (q: Point | Spot, name: string, id?: string) => {
    const far = Math.hypot(q[0] - x, q[1] - y);
    if (far < best) { best = far; hit = { at: id ? [r2(q[0]), r2(q[1]), id] : [r2(q[0]), r2(q[1])], name, on: true }; }
  };
  for (const m of mags) pt([m.x, m.y], m.name, m.id);
  const lines = (p?.lines ?? []).map((l, i) => ({ l, i })).filter((q) => q.i !== skip.line), shapes = (p?.shapes ?? []).map((s, i) => ({ s, i })).filter((q) => q.i !== skip.shape);
  const sides = <T extends Point | Spot>(pts: T[], both: boolean): Point[][] => (both ? [pts.map((q) => [q[0], q[1]]), flip(pts)] : [pts.map((q) => [q[0], q[1]])]);
  for (const { l, i } of lines) for (const e of sides([l.a, l.b], l.both)) for (const q of e) pt(q, `End of line ${i + 1}`);
  for (const { s } of shapes) for (const e of sides(s.pts, s.both)) for (const q of e) pt(q, `Corner of ${s.name}`);
  if (skip.first) pt(skip.first, 'First corner');
  if (hit) return hit;
  best = tol;
  const ring = (pts: (Point | Spot)[], name: string, closed = true) => pts.forEach((q, i) => { if (closed || i < pts.length - 1) pt(onSeg(q, pts[(i + 1) % pts.length], x, y), name); });
  const o = find(d.chassis, 'outline')!.params.points;
  ring(o, 'Outline', false); ring(flip(o), 'Outline', false);
  if (on(find(d.chassis, 'podOpening'))) { const c = podCorners(d); ring([c[0], c[2], c[3], c[1]], 'Side of the pod'); }
  for (const { s } of shapes) for (const e of sides(s.pts, s.both)) ring(e, `Side of ${s.name}`);
  for (const { l, i } of lines) for (const e of sides([l.a, l.b], l.both)) ring(e, `Line ${i + 1}`, false);
  if (p) for (const c of cutPlaces(d, p)) ring(cutLine(c, plateHalf(d), plateHalf(d)), 'Between two areas', false);
  if (hit) return hit;
  if (Math.abs(y) < tol * 0.6) { plain.at[1] = 0; plain.name = 'Centre line'; plain.on = true; }
  // Nothing near: in line with a magnet further away.
  let bx = tol * 0.5, by = tol * 0.5, gx: Magnet | null = null, gy: Magnet | null = null;
  const far = skip.from ? [...mags, { id: '', x: skip.from[0], y: skip.from[1], name: 'Where the line starts' }] : mags;
  for (const m of far) {
    if (Math.abs(m.x - x) < bx) { bx = Math.abs(m.x - x); gx = m; }
    if (!plain.on && Math.abs(m.y - y) < by) { by = Math.abs(m.y - y); gy = m; }
  }
  if (gx) { plain.at[0] = (gx as Magnet).x; plain.gx = [(gx as Magnet).x, (gx as Magnet).y]; }
  if (gy) { plain.at[1] = (gy as Magnet).y; plain.gy = [(gy as Magnet).x, (gy as Magnet).y]; }
  const names = [...new Set([gx, gy].filter(Boolean).map((m) => (m as unknown as Magnet).name.toLowerCase()))];
  if (names.length) plain.name = (plain.name ? plain.name + ', in' : 'In') + ' line with: ' + names.join(' and ');
  return plain;
}

// ------------------------------------------------------------ keeping up with the design
const spots = (p: PlateAreas): Spot[] => [...p.lines.flatMap((l) => [l.a, l.b]), ...p.shapes.flatMap((s) => s.pts)];
// The wheelbase changed: what lies behind the middle goes along with the rear axle, as everything else does.
export function moveAreas(p: PlateAreas, from: number, shift: number) {
  const go = (q: Spot) => { if (q[0] > from / 2) q[0] = r2(q[0] + shift); };
  spots(p).forEach(go);
  for (const a of allAreas(p)) {
    a.hand?.pts.forEach(go);
    // A closed cell goes as a whole, so it keeps its shape.
    for (const r of a.hand?.shut ?? []) if (r.reduce((s, q) => s + q[0], 0) / r.length > from / 2) for (const q of r) q[0] = r2(q[0] + shift);
  }
}
// After a change: what holds on to a magnet goes where that is now, and the edge's stretches keep their outline points.
export function syncAreas(d: Design, before: Point[] | null, mountsBefore: { along: number; side: number }[] | null = null) {
  const p = areasOf(d);
  if (!p) return;
  const now = find(d.chassis, 'outline')!.params.points, same = (a: Point | Spot, b: Point) => Math.hypot(a[0] - b[0], Math.abs(a[1]) - Math.abs(b[1])) < 0.02;
  const changed = !!before && before.length !== now.length, at = new Map(magnets(d).map((m) => [m.id, m]));
  // Body mounts go by number too: with one more or less, each place finds the mount it was on.
  const posts = find(d.chassis, 'bodyMounts')?.params.posts ?? [], other = !!mountsBefore && mountsBefore.length !== posts.length;
  for (const q of spots(p)) {
    if (!q[2]) continue;
    if (other && q[2][0] === 'b') {
      const was = mountsBefore![parseInt(q[2].slice(1), 10)], i = was ? posts.findIndex((n) => Math.hypot(n.along - was.along, n.side - was.side) < 0.02) : -1;
      if (i < 0) { q.length = 2; continue; }
      q[2] = `b${i}${q[2].replace(/^b\d+/, '')}`;
    }
    if (changed && q[2][0] === 'o') {
      const i = now.findIndex((n) => same(q, n));
      if (i < 0) { q.length = 2; continue; }
      q[2] = `o${i}${q[2].replace(/^o\d+/, '')}`;
    }
    // On the centre line a pair becomes one place; a part that is switched off is waited for.
    const id = q[2], stem = id.replace(/[+-]$/, ''), m = at.get(id) ?? at.get(stem) ?? at.get(stem + '+');
    if (m) { q[0] = m.x; q[1] = m.y; }
    else if (id[0] === 'o' || (id[0] === 'b' && on(find(d.chassis, 'bodyMounts')))) q.length = 2;
  }
  for (const s of p.shapes) if (s.rect) squareUp(s.pts);
  if (changed) {
    const to = (i: number) => { const k = before![i] ? now.findIndex((n) => same(before![i], n)) : -1; return k >= 0 ? k : Math.round((i / Math.max(1, before!.length - 1)) * (now.length - 1)); };
    for (const e of p.edge) { e.a = to(e.a); e.b = to(e.b); }
  }
  p.edge = p.edge.filter((e) => e.b > e.a && e.b < now.length);
}
// A rectangle one corner of which went along with a magnet stays a rectangle: the corners next to it follow.
function squareUp(q: Spot[]) {
  if (q.length !== 4) return;
  const held = q.map((v, i) => (v[2] ? i : -1)).filter((i) => i >= 0);
  for (const i of held) {
    const a = q[(i + 1) % 4], b = q[(i + 3) % 4];
    if (i % 2) { a[0] = q[i][0]; b[1] = q[i][1]; } else { a[1] = q[i][1]; b[0] = q[i][0]; }
  }
}
// Moves one corner of a shape; a rectangle's neighbours go along.
export function moveCorner(s: AreaShape, i: number, at: Spot) {
  s.pts[i] = at;
  if (!s.rect || s.pts.length !== 4) return;
  const a = s.pts[(i + 1) % 4], b = s.pts[(i + 3) % 4];
  if (i % 2) { a[0] = at[0]; b[1] = at[1]; } else { a[1] = at[1]; b[0] = at[0]; }
  for (const q of [a, b]) q.length = 2;
}

// ------------------------------------------------------------ heights along a line
export const CURVES: Record<Curve, string> = { straight: 'Straight', in: 'Curved in', out: 'Curved out', s: 'S-curve', own: 'Own points' };
export const HIGHEST = 40;
export const newRise = (h1: number): Rise => ({ h1, curve: 'straight', bend: 50, keep0: 0, keep1: 0, under0: null, under1: null, mid: [] });
export type Tops = [number | null, number | null];
// The heights at both ends, never below the plate. tops: how high what stands there reaches, from the engine.
export function endHeights(l: OwnLine, tops: Tops | undefined, t: number): [number, number] {
  const r = l.rise, fit = (v: number) => Math.min(HIGHEST, Math.max(t, v));
  if (!r) return [l.h, l.h];
  const at = (under: number | null, top: number | null | undefined, own: number) => fit(under !== null && top != null ? top - under : own);
  return [at(r.under0, tops?.[0], l.h), at(r.under1, tops?.[1], r.h1)];
}
// The part of the way down (from the high end) that is done at u, both 0 to 1.
export function curveAt(curve: Curve, bend: number, u: number) {
  const p = 1 + (3 * Math.min(100, Math.max(0, bend))) / 100;
  if (curve === 'in') return 1 - (1 - u) ** p;
  if (curve === 'out') return u ** p;
  if (curve === 's') return u ** p / (u ** p + (1 - u) ** p);
  return u;
}
// The top of a line from the side: how far along, in mm, and how high above the underside.
export function risePoints(l: OwnLine, tops: Tops | undefined, t: number): Point[] {
  const len = Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]), [h0, h1] = endHeights(l, tops, t), r = l.rise;
  if (!r) return [[0, h0], [len, h1]];
  const k0 = Math.min(Math.max(0, r.keep0), len), k1 = Math.min(Math.max(0, r.keep1), len - k0), run = len - k0 - k1, out: Point[] = [[0, h0]];
  if (k0 > 0.01) out.push([k0, h0]);
  if (r.curve === 'own') {
    for (const [at, h] of [...r.mid].sort((a, b) => a[0] - b[0])) { const x = at * len; if (x > out.at(-1)![0] + 0.02 && x < len - k1 - 0.02) out.push([x, Math.min(HIGHEST, Math.max(t, h))]); }
  } else if (r.curve !== 'straight' && run > 0.1) {
    const n = 24, down = h0 >= h1;
    for (let i = 1; i < n; i++) { const u = i / n, f = down ? curveAt(r.curve, r.bend, u) : 1 - curveAt(r.curve, r.bend, 1 - u); out.push([k0 + u * run, h0 + (h1 - h0) * f]); }
  }
  if (k1 > 0.01 && len - k1 > out.at(-1)![0] + 0.01) out.push([len - k1, h1]);
  if (len > out.at(-1)![0] + 0.01) out.push([len, h1]);
  return out;
}
export function heightAlong(pts: Point[], s: number) {
  for (let i = 1; i < pts.length; i++) if (s <= pts[i][0]) { const [a, b] = [pts[i - 1], pts[i]]; return a[1] + ((b[1] - a[1]) * Math.max(0, s - a[0])) / (b[0] - a[0] || 1); }
  return pts.at(-1)![1];
}

// ------------------------------------------------------------ dividing, deleting
export function divide(d: Design, p: PlateAreas, k: number): number {
  if (p.cuts.length >= MAX.cuts) return -1;
  k = Math.min(Math.max(0, k), p.areas.length - 1);
  const [x0, x1] = spanOf(d, p, k), x = (x0 + x1) / 2, refs = cutRefs(d), from: CutFrom = x > d.car.wheelbase / 2 ? 'rear' : 'front';
  const a = p.areas[k], names = new Set(allAreas(p).map((q) => q.name)), stem = a.name.replace(/ \d+$/, '');
  let n = 2;
  while (names.has(`${stem} ${n}`)) n++;
  const b: Area = { ...structuredClone(a), name: `${stem} ${n}`.slice(0, 40), cells: {} };
  // Lines made by hand stay on both sides of the new line; each area shows its own part of them.
  a.cells = {};
  p.cuts.splice(k, 0, { from, off: r2(x - refs[from]), vee: 0 });
  p.areas.splice(k + 1, 0, b);
  return k + 1;
}
// Deletes an area or a shape; the area ahead takes over the space (for the first, the one behind). The last area stays.
export function deleteArea(p: PlateAreas, k: number): boolean {
  if (k >= p.areas.length) return p.shapes.splice(k - p.areas.length, 1).length > 0;
  if (k < 0 || p.areas.length < 2) return false;
  p.cuts.splice(Math.max(0, k - 1), 1);
  p.areas.splice(k, 1);
  // The pattern of the one that grew starts elsewhere now.
  p.areas[Math.max(0, k - 1)].cells = {};
  return true;
}
// Along the car, from where to where an area reaches.
export function spanOf(d: Design, p: PlateAreas, k: number): [number, number] {
  const pts = find(d.chassis, 'outline')!.params.points, lo = Math.min(...pts.map((q) => q[0])), hi = Math.max(...pts.map((q) => q[0]));
  if (k >= p.areas.length) { const s = p.shapes[k - p.areas.length], xs = s.pts.map((q) => q[0]); return [Math.min(...xs), Math.max(...xs)]; }
  const c = cutPlaces(d, p), x0 = k ? Math.min(c[k - 1].x, c[k - 1].x + c[k - 1].vee) : lo, x1 = k < c.length ? Math.max(c[k].x, c[k].x + c[k].vee) : hi;
  return [Math.max(lo, Math.min(x0, hi)), Math.min(hi, Math.max(x1, lo))];
}

// What the engine tells about a plate in areas. cells: every opening of a pattern, open or closed (set: by hand);
// free: per area, what is not solid whatever its fill; loose: the separate parts, the largest first, when there is
// more than one; volume: per area, in mm³; tops: per line, how high what stands at its start and end reaches (null: nothing does).
export interface AreaInfo { cells: { k: number; id: string; open: boolean; set: boolean; poly: number[][][] }[]; free: number[][][][]; loose: number[][][][]; volume: number[]; big: boolean; tops: { a: Point; b: Point; t: Tops }[] }

// ------------------------------------------------------------ patterns
export interface Cell { id: string; pts: Point[] }
// The cells of an area's pattern, whole, before the lines between them take their width. Mirrored ones cover the half
// with y >= 0. Too many cells are made larger instead (big: true).
export function rawCells(a: Area, [x0, x1]: [number, number], half: number): { cells: Cell[]; big: boolean } {
  const len = Math.max(0.5, x1 - x0), out: Cell[] = [], y0 = a.mirror ? 0 : -half;
  if (a.fill === 'frame') {
    const nx = Math.max(0, Math.round(a.cross)) + 1, ny = Math.max(0, Math.round(a.length)) + 1, L = len / nx, W = half / ny;
    for (let i = 0; i < nx; i++) for (let j = a.mirror ? 0 : -ny; j < ny; j++) out.push({ id: `${i},${j}`, pts: [[x0 + i * L, j * W], [x0 + (i + 1) * L, j * W], [x0 + (i + 1) * L, (j + 1) * W], [x0 + i * L, (j + 1) * W]] });
    return { cells: out, big: false };
  }
  let L = Math.max(1, a.cellL), W = Math.max(1, a.cellW), big = false;
  const per = a.pattern === 'triangle' || a.pattern === 'diamond' ? 2 : 1, reach = a.angle ? half + 5 : 0, tall = half - y0;
  const count = a.pattern === 'ribs' ? len / L : (per * (len + 2 * reach) * (tall + 2 * reach)) / (L * W);
  if (count > MAX.cells) { const s = Math.sqrt(count / MAX.cells); L *= s; W *= s; big = true; }
  if (a.fit && !a.angle) L = len / Math.max(1, Math.round(len / L));
  const rot = (a.angle * Math.PI) / 180, c = Math.cos(rot), s = Math.sin(rot), g = Math.max(-0.9, Math.min(0.9, a.grad / 100));
  const put = (id: string, pts: number[][]) => {
    const q = pts.map(([x, y]): Point => {
      let u = c * x - s * y;
      const v = s * x + c * y;
      if (g) { const t = u / len; u = len * (t < 0 ? t * (1 + g) : t > 1 ? 1 + (t - 1) * (1 - g) : t + g * t * (1 - t)); }
      return [x0 + u, v];
    });
    if (Math.max(...q.map((v) => v[0])) < x0 || Math.min(...q.map((v) => v[0])) > x1 || Math.max(...q.map((v) => v[1])) < y0 || Math.min(...q.map((v) => v[1])) > half) return;
    out.push({ id, pts: q });
  };
  const i0 = -Math.ceil(reach / L) - 2, i1 = Math.ceil((len + reach) / L) + 1, j0 = Math.floor((y0 - reach) / W) - 1, j1 = Math.ceil((half + reach) / W) + 1;
  for (let i = i0; i <= i1; i++) {
    const x = i * L;
    if (a.pattern === 'ribs') { const far = half + reach + 5; put(`${i}`, [[x, -far], [x + L, -far], [x + L, far], [x, far]]); continue; }
    for (let j = j0; j <= j1; j++) {
      const y = j * W, id = `${i},${j}`, odd = Math.abs(j % 2);
      if (a.pattern === 'square') put(id, [[x, y], [x + L, y], [x + L, y + W], [x, y + W]]);
      else if (a.pattern === 'diamond') { put(id + 'a', [[x, y], [x + L / 2, y - W / 2], [x + L, y], [x + L / 2, y + W / 2]]); put(id + 'b', [[x + L / 2, y + W / 2], [x + L, y], [x + 1.5 * L, y + W / 2], [x + L, y + W]]); }
      else if (a.pattern === 'triangle') { const o = (odd * L) / 2; put(id + 'a', [[x + o, y], [x + o + L, y], [x + o + L / 2, y + W]]); put(id + 'b', [[x + o + L, y], [x + o + 1.5 * L, y + W], [x + o + L / 2, y + W]]); }
      else { const o = (Math.abs(i % 2) * W) / 2, q = L * 0.28; put(id, [[x + q / 2, y + o - W / 2], [x + L - q / 2, y + o - W / 2], [x + L + q / 2, y + o], [x + L - q / 2, y + o + W / 2], [x + q / 2, y + o + W / 2], [x - q / 2, y + o]]); }
    }
  }
  return { cells: out, big };
}
// A convex cell, smaller by d all round; null when nothing is left of it.
export function insetCell(p: Point[], d: number): Point[] | null {
  let area = 0;
  p.forEach((q, i) => { const r = p[(i + 1) % p.length]; area += q[0] * r[1] - r[0] * q[1]; });
  if (area < 0) p = [...p].reverse();
  let out = p;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 1e-6) continue;
    const nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, f = (q: Point) => (q[0] - a[0]) * nx + (q[1] - a[1]) * ny - d, res: Point[] = [];
    out.forEach((q, j) => {
      const r = out[(j + 1) % out.length], u = f(q), v = f(r);
      if (u >= 0) res.push(q);
      if (u * v < 0) { const t = u / (u - v); res.push([q[0] + t * (r[0] - q[0]), q[1] + t * (r[1] - q[1])]); }
    });
    out = res;
    if (out.length < 3) return null;
  }
  return out;
}
export const inRing = (r: number[][], x: number, y: number) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; }
  return c;
};
export const inRings = (p: number[][][], x: number, y: number) => p.reduce((c, r) => (inRing(r, x, y) ? !c : c), false);

// Turns a pattern into points and lines of its own. free: what of the area is not solid whatever its fill (from the
// engine); lines end just inside the solid plate. shut: the cells that are closed now.
export function toHand(a: Area, span: [number, number], half: number, free: number[][][], shut: Point[][]): HandFill {
  const pts: Spot[] = [], at = new Map<string, number>(), lines = new Map<string, [number, number, number]>();
  const id = (q: Point) => {
    const y = Math.abs(q[1]) < 0.05 ? 0 : q[1], key = `${q[0].toFixed(1)},${y.toFixed(1)}`;
    if (!at.has(key)) { at.set(key, pts.length); pts.push([r2(q[0]), r2(y)]); }
    return at.get(key)!;
  };
  const free2 = (x: number, y: number) => inRings(free, x, y) || (a.mirror && inRings(free, x, -y));
  const edge = (q: Point, r: Point) => {
    if (a.mirror && (q[1] < -0.05 || r[1] < -0.05)) {
      // Across the centre line: the half on this side.
      if (q[1] < -0.05 && r[1] < -0.05) return;
      const t = q[1] / (q[1] - r[1]), m: Point = [q[0] + t * (r[0] - q[0]), 0];
      if (q[1] < 0) q = m; else r = m;
    }
    const l = Math.hypot(r[0] - q[0], r[1] - q[1]);
    if (l < 0.05 || pts.length >= MAX.handPts || lines.size >= MAX.handLines) return;
    const n = Math.max(4, Math.min(60, Math.ceil(l / 0.4))), ok: number[] = [];
    for (let i = 0; i <= n; i++) { const t = i / n; if (free2(q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t)) ok.push(t); }
    if (!ok.length || (ok.at(-1)! - ok[0]) * l < Math.min(0.6, l * 0.5)) return;
    const over = a.line / 2 + 0.4, t0 = Math.max(0, ok[0] - over / l), t1 = Math.min(1, ok.at(-1)! + over / l), P = (t: number): Point => [q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t];
    const u = id(P(t0 * l < 0.8 ? 0 : t0)), v = id(P((1 - t1) * l < 0.8 ? 1 : t1));
    if (u !== v) lines.set(`${Math.min(u, v)}-${Math.max(u, v)}`, [u, v, a.line]);
  };
  for (const c of rawCells(a, span, half).cells) c.pts.forEach((q, i) => edge([...q] as Point, [...c.pts[(i + 1) % c.pts.length]] as Point));
  return { pts, lines: [...lines.values()], shut: shut.slice(0, MAX.shut).map((r) => r.map((q) => [r2(q[0]), r2(q[1])] as Point)) };
}
// The points of a hand-made area where a line just stops, away from anything solid.
export function looseEnds(a: Area, free: number[][][]): number[] {
  const h = a.hand;
  if (!h) return [];
  const n = new Map<number, number>();
  for (const l of h.lines) for (const i of [l[0], l[1]]) n.set(i, (n.get(i) ?? 0) + 1);
  const dist = (l: [number, number, number], q: Spot) => { const s = onSeg(h.pts[l[0]], h.pts[l[1]], q[0], q[1]); return Math.hypot(s[0] - q[0], s[1] - q[1]); };
  return [...n].filter(([i, c]) => {
    const q = h.pts[i];
    if (c !== 1 || !q || (a.mirror && Math.abs(q[1]) < 0.3) || !inRings(free, q[0], q[1])) return false;
    // It may end on another line, not on one of its points, or at the solid plate.
    if (h.lines.some((l) => l[0] !== i && l[1] !== i && dist(l, q) <= l[2] / 2 + 0.05)) return false;
    return free.every((r) => r.every((v, k) => { const s = onSeg(v as Point, r[(k + 1) % r.length] as Point, q[0], q[1]); return Math.hypot(s[0] - q[0], s[1] - q[1]) > a.line / 2; }));
  }).map(([i]) => i);
}

// Lines that tie loose parts to the rest. parts: the outlines of every separate part seen from above, the largest first.
export function joinLines(parts: number[][][][], w: number, h: number): OwnLine[] {
  const out: OwnLine[] = [], area = (r: number[][]) => Math.abs(r.reduce((s, q, i) => { const n = r[(i + 1) % r.length]; return s + q[0] * n[1] - n[0] * q[1]; }, 0)) / 2;
  const order = [...parts].filter((p) => p.length).sort((a, b) => Math.max(...b.map(area)) - Math.max(...a.map(area)));
  let main = order.shift() ?? [];
  while (order.length) {
    // The nearest one first, so a row of loose parts is tied up one by one.
    let pick = -1, bestAll = Infinity, tie: [Point, Point][] = [];
    order.forEach((part, k) => {
      const ys = part.flat().map((q) => q[1]), mid = Math.abs(Math.max(...ys) + Math.min(...ys)) < 1, found: [Point, Point][] = [];
      let first: Point | null = null, near = Infinity;
      // One in the middle of the car is held from two directions.
      for (let turn = 0; turn < (mid ? 2 : 1); turn++) {
        let best = Infinity, A: Point | null = null, B: Point | null = null;
        const test = (a: Point, b: Point) => {
          const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
          if (l < best && (!first || dx * first[0] + dy * first[1] < 0.3 * l)) { best = l; A = a; B = b; }
        };
        for (const ring of part) for (const q of ring) for (const m of main) m.forEach((v, i) => test(q as Point, onSeg(v as Point, m[(i + 1) % m.length] as Point, q[0], q[1])));
        for (const m of main) for (const v of m) for (const ring of part) ring.forEach((q, i) => test(onSeg(q as Point, ring[(i + 1) % ring.length] as Point, v[0], v[1]), v as Point));
        if (!A || !B) break;
        const a: Point = A, b: Point = B, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u: Point = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
        if (!turn) near = best;
        first ??= u;
        found.push([[a[0] - u[0] * 1.2, a[1] - u[1] * 1.2], [b[0] + u[0] * 0.8, b[1] + u[1] * 0.8]]);
      }
      if (found.length && near < bestAll) { bestAll = near; pick = k; tie = found; }
    });
    if (pick < 0) break;
    for (const [a, b] of tie) out.push({ a: [r2(a[0]), r2(a[1])], b: [r2(b[0]), r2(b[1])], w, h, both: false });
    main = [...main, ...order.splice(pick, 1)[0]];
  }
  return out;
}

// ------------------------------------------------------------ checking what a file brings
const num = (v: unknown, def: number, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def);
const obj = (v: unknown): Record<string, any> => (v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, any> : {});
const list = (v: unknown, n: number): any[] => (Array.isArray(v) ? v.slice(0, n) : []);
const spot = (v: unknown): Spot | null => {
  if (!Array.isArray(v) || !Number.isFinite(v[0]) || !Number.isFinite(v[1])) return null;
  const q: Spot = [num(v[0], 0, -600, 600), num(v[1], 0, -600, 600)];
  if (typeof v[2] === 'string' && /^[a-z]{1,2}\d{0,3}[+-]?$/.test(v[2])) q.push(v[2]);
  return q;
};
const text = (v: unknown, def: string) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 40) : def);
function cleanArea(d: Design, raw: unknown, i: number): Area {
  const r = obj(raw), b = newArea(d, `Area ${i + 1}`), cells: Record<string, 0 | 1> = {};
  for (const [k, v] of Object.entries(obj(r.cells)).slice(0, MAX.cells)) if (/^-?\d{1,4}(,-?\d{1,4})?[ab]?$/.test(k) && (v === 0 || v === 1)) cells[k] = v;
  let hand: HandFill | null = null;
  if (r.hand && typeof r.hand === 'object') {
    // A point that cannot be read keeps its place, so that the lines still point at the right ones.
    const pts = list(r.hand.pts, MAX.handPts).map((q) => spot(q)), ok = (n: unknown) => Number.isInteger(n) && !!pts[n as number];
    hand = {
      pts: pts.map((q) => (q ? [q[0], q[1]] : [0, 0])),
      lines: list(r.hand.lines, MAX.handLines).filter((l) => Array.isArray(l) && ok(l[0]) && ok(l[1]) && l[0] !== l[1]).map((l) => [l[0], l[1], num(l[2], b.line, 0.2, 20)]),
      shut: list(r.hand.shut, MAX.shut).map((q) => list(q, 200).map(spot).filter((v): v is Spot => !!v).map((v) => [v[0], v[1]] as Point)).filter((q) => q.length > 2),
    };
  }
  return {
    name: text(r.name, b.name), fill: Object.hasOwn(FILL_NAMES, r.fill) ? r.fill : 'closed', t: num(r.t, 0, 0, 20),
    pattern: Object.hasOwn(PATTERN_NAMES, r.pattern) ? r.pattern : 'diamond', cellL: num(r.cellL, b.cellL, 1, 200), cellW: num(r.cellW, b.cellW, 1, 200), angle: num(r.angle, 0, -90, 90), line: num(r.line, b.line, 0.2, 20),
    grad: num(r.grad, 0, -80, 80), min: num(r.min, b.min, 0, 200), fit: r.fit !== false, mirror: r.mirror !== false,
    cross: Math.round(num(r.cross, 3, 0, 40)), length: Math.round(num(r.length, 1, 0, 12)), cells, hand,
  };
}
function cleanRise(raw: unknown): Rise {
  const r = obj(raw), under = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? num(v, 0, -HIGHEST, HIGHEST) : null);
  return {
    h1: num(r.h1, 1.5, 0.2, HIGHEST), curve: Object.hasOwn(CURVES, r.curve) ? r.curve : 'straight', bend: num(r.bend, 50, 0, 100), keep0: num(r.keep0, 0, 0, 600), keep1: num(r.keep1, 0, 0, 600),
    under0: under(r.under0), under1: under(r.under1), mid: list(r.mid, MAX.mid).filter((q) => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1])).map((q) => [num(q[0], 0.5, 0, 1), num(q[1], 1.5, 0.2, HIGHEST)]),
  };
}
// raw: untrusted, read from a file.
export function cleanAreas(d: Design, raw: unknown): PlateAreas | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = obj(raw), areas = list(r.areas, MAX.cuts + 1).map((a, i) => cleanArea(d, a, i));
  if (!areas.length) return null;
  // A file with far more lines than anyone draws would keep the engine busy for minutes.
  let room = 8000;
  const within = <T extends Area>(a: T): T => { if (a.hand) { a.hand.lines = a.hand.lines.slice(0, room); room -= a.hand.lines.length; } return a; };
  areas.forEach(within);
  const cuts = list(r.cuts, areas.length - 1).map((c): AreaCut => ({ from: Object.hasOwn(CUT_FROM, obj(c).from) ? c.from : 'front', off: num(obj(c).off, 0, -600, 600), vee: num(obj(c).vee, 0, -100, 100) }));
  return {
    areas: areas.slice(0, cuts.length + 1), cuts,
    shapes: list(r.shapes, MAX.shapes).map((s, i): AreaShape => ({ ...cleanArea(d, s, i), pts: list(obj(s).pts, 60).map(spot).filter((q): q is Spot => !!q), rect: obj(s).rect === true, both: obj(s).both !== false })).filter((s) => s.pts.length > 2).map((s) => within({ ...s, rect: s.rect && s.pts.length === 4 })),
    lines: list(r.lines, MAX.lines).flatMap((l): OwnLine[] => { const o = obj(l), a = spot(o.a), b = spot(o.b); return a && b ? [{ a, b, w: num(o.w, 1.6, 0.2, 20), h: num(o.h, 1.5, 0.2, o.rise ? HIGHEST : 20), both: o.both === true, ...(o.rise && typeof o.rise === 'object' ? { rise: cleanRise(o.rise) } : {}) }] : []; }),
    border: num(r.border, 1.4, 0, 20),
    edge: list(r.edge, MAX.stretches).map((e): EdgeStretch => ({ a: Math.round(num(obj(e).a, 0, 0, 199)), b: Math.round(num(obj(e).b, 1, 0, 199)), w: num(obj(e).w, 1, 0, 20), h: num(obj(e).h, 0, 0, 20) })).filter((e) => e.b > e.a),
  };
}
