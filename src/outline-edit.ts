// Shaping the outline on the drawing: where a click on the edge adds a point, what a dragged point snaps to,
// where the tyres need their room, and the shapes to start again from. Pure: the app draws and stores.
import type { Design, Point } from './model.ts';
import { find, on, uprightSpread, holderSize, guideSwing } from './model.ts';
import { tyreInner, plateSize } from './guide.ts';
import { outlineRing, roundOf } from './outline-ring.ts';
import { areasOf, magnets, type Magnet } from './plate-areas.ts';

const r1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;
const outlineOf = (d: Design) => find(d.chassis, 'outline')!.params.points;
// The room each pair of tyres needs: nothing of the plate between x0 and x1 further out than w from the middle.
// 1 mm round the tyre, as a fitted wheel arch leaves.
export const TYRE_ROOM = 1;
export interface Room { x0: number; x1: number; w: number; wheel: 'front' | 'rear' }
export const tyreRooms = (d: Design): Room[] => (['front', 'rear'] as const).map((wheel) => {
  const x = wheel === 'front' ? 0 : d.car.wheelbase, r = d.car[wheel].tyreD / 2 + TYRE_ROOM;
  return { x0: r2(x - r), x1: r2(x + r), w: r2(tyreInner(d, wheel) - TYRE_ROOM), wheel };
});

// The pod (or the built-in motor seat) as the top view draws it: its ends and its widest, from the built shape.
export function podExtent(top: number[][][] | null | undefined) {
  const pts = (top ?? []).flat();
  if (!pts.length) return null;
  const xs = pts.map((p) => p[0]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), half: Math.max(...pts.map((p) => Math.abs(p[1]))) };
}
// The pod's widest between x0 and x1 (0 where it does not reach).
const podHalfOver = (top: number[][][] | null | undefined, x0: number, x1: number) => {
  let best = 0;
  for (const ring of top ?? []) for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    for (let k = 0; k <= 8; k++) { const x = a[0] + ((b[0] - a[0]) * k) / 8, y = Math.abs(a[1] + ((b[1] - a[1]) * k) / 8); if (x >= x0 && x <= x1) best = Math.max(best, y); }
  }
  return best;
};

// ------------------------------------------------------------ adding and removing points
// The drawn edge, as lines between points: for each, the points it runs between (by number) and its two ends.
export function edges(pts: Point[]) {
  // The drawn side from the nose to the tail, then the mirrored side back, leaving out points on the centre line
  // (they belong to both sides).
  const ring = pts.map((_, i) => ({ i, s: 1 })).concat(pts.map((_, i) => ({ i, s: -1 })).reverse().filter((q) => pts[q.i][1] > 1e-6));
  return ring.map((q, j) => { const nx = ring[(j + 1) % ring.length]; return { a: q.i, b: nx.i, p: [pts[q.i][0], q.s * pts[q.i][1]], q: [pts[nx.i][0], nx.s * pts[nx.i][1]] }; });
}
// The place on the edge nearest (x, y), and where a point there goes in the list; null further than `tol`.
export function edgeAt(pts: Point[], x: number, y: number, tol: number) {
  let best: { d: number; x: number; y: number; at: number } | null = null;
  for (const e of edges(pts)) {
    if (e.a === e.b) continue;
    const dx = e.q[0] - e.p[0], dy = e.q[1] - e.p[1], l2 = dx * dx + dy * dy;
    if (l2 < 1e-9) continue;
    // Not right on a point: a point there is dragged, not added.
    const t = Math.max(0, Math.min(1, ((x - e.p[0]) * dx + (y - e.p[1]) * dy) / l2)), len = Math.sqrt(l2);
    if (t * len < 1.2 || (1 - t) * len < 1.2) continue;
    const px = e.p[0] + dx * t, py = e.p[1] + dy * t, dd = Math.hypot(px - x, py - y);
    if (dd <= tol && (!best || dd < best.d)) best = { d: dd, x: px, y: py, at: Math.max(e.a, e.b) };
  }
  return best;
}
// A point added at `at` (its number in the list), where it was clicked; the points after it move up one.
export function addPoint(pts: Point[], at: number, x: number, y: number) {
  pts.splice(at, 0, [r1(x), r1(Math.abs(y))]);
  return at;
}
// The first and last points: the nose and the tail. An outline keeps at least three points.
export const isEnd = (pts: Point[], i: number) => i === 0 || i === pts.length - 1;
export const canRemove = (pts: Point[], i: number) => i >= 0 && i < pts.length && pts.length > 3;

// ------------------------------------------------------------ the car round the outline
// With the guide held at the nose, the chassis ends at the guide's post: nothing of the outline ahead of it.
export function guideFront(d: Design) {
  const g = guideSwing(d);
  return g?.nose ? g.ring.x : null;
}

// Where an edge of one side runs into a tyre's room, or the outline past the width limit.
export function outlineProblems(d: Design) {
  const pts = outlineOf(d), ring = outlineRing(pts), rooms = tyreRooms(d), hits: { room: Room; deep: number }[] = [];
  for (const room of rooms) {
    let deep = 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      for (let k = 0; k <= 12; k++) {
        const x = a[0] + ((b[0] - a[0]) * k) / 12, w = Math.abs(a[1] + ((b[1] - a[1]) * k) / 12);
        if (x > room.x0 + 1e-6 && x < room.x1 - 1e-6 && w > room.w + 0.01) deep = Math.max(deep, w - room.w);
      }
    }
    if (deep > 0) hits.push({ room, deep: r2(deep) });
  }
  const widest = r2(2 * Math.max(...ring.map((p) => Math.abs(p[1])))), limit = d.rules.maxWidth;
  const gf = guideFront(d), first = Math.min(...pts.map((p) => p[0]));
  return { tyres: hits, widest, tooWide: widest > limit + 0.01 ? widest : 0, guideAhead: gf !== null && first < gf - 0.05 ? r2(gf - first) : 0 };
}
// Pull it back: points in a tyre's room come in to its edge, an edge that still crosses it gets a point at each
// end of the room, and nothing stays wider than the rules allow. Returns how many points moved or came.
export function pullBack(d: Design) {
  const pts = outlineOf(d), limit = d.rules.maxWidth / 2;
  let changed = 0;
  for (const room of tyreRooms(d)) {
    for (const p of pts) if (p[0] > room.x0 - 1e-6 && p[0] < room.x1 + 1e-6 && p[1] > room.w) { p[1] = r1(Math.floor(room.w * 10) / 10); changed++; }
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], add: Point[] = [];
      for (const x of [room.x0, room.x1]) {
        if ((x - a[0]) * (x - b[0]) >= 0 || Math.abs(b[0] - a[0]) < 1e-9) continue;
        const w = a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
        if (w > room.w + 0.01 || Math.max(a[1], b[1]) > room.w + 0.01) add.push([r1(x), r1(Math.min(w, Math.floor(room.w * 10) / 10))]);
      }
      if (!add.length) continue;
      add.sort((p, q) => (a[0] < b[0] ? p[0] - q[0] : q[0] - p[0]));
      pts.splice(i + 1, 0, ...add);
      changed += add.length;
      i += add.length;
    }
  }
  for (const p of pts) if (p[1] > limit) { p[1] = r1(Math.floor(limit * 10) / 10); changed++; }
  // The nose comes back to the guide's post; points ahead of it go, as long as three are left.
  const gf = guideFront(d);
  if (gf !== null && pts[0][0] < gf - 0.05) {
    while (pts.length > 3 && pts[1][0] <= gf + 0.05) { pts.splice(1, 1); changed++; }
    pts[0][0] = gf;
    changed++;
  }
  return changed;
}

// ------------------------------------------------------------ snapping
export interface Snap { x: number; y: number; to: { x?: string; w?: string; atX?: number; atW?: number } }
// What a point dragged to (x, w) snaps to, within `tol`: widths (the rules' limit, the tyres' room, the pod, the
// axle uprights) and places along the car (the axles, the tyres, the pod's ends, the other points). Otherwise
// it lands on a tenth of a millimetre.
export function snapPoint(d: Design, i: number, x: number, w: number, tol: number, podTop?: number[][][] | null): Snap {
  // Held at the nose, nothing reaches past the guide's post, snapped or not.
  const gf = guideFront(d);
  if (gf !== null && x < gf) { const sn = snapPoint(d, i, gf, w, tol, podTop); return { ...sn, x: gf, to: { ...sn.to, x: 'The guide holder', atX: gf } }; }
  const pts = outlineOf(d), ws: [number, string][] = [[d.rules.maxWidth / 2, `Width limit ${r1(d.rules.maxWidth)}`]];
  for (const room of tyreRooms(d)) if (x > room.x0 - 12 && x < room.x1 + 12) ws.push([room.w, `Clear of the ${room.wheel} tyres`]);
  const pod = podExtent(podTop);
  if (pod) ws.push([r2(pod.half), d.pod.features.length && find(d.pod, 'base')?.params.builtIn ? 'The motor seat' : 'The pod']);
  const fa = find(d.chassis, 'frontAxle');
  if (on(fa)) { const p = fa.params, hy = p.mount === 'bearing' ? p.bThick / 2 : p.thick / 2; ws.push([r2(p.spread / 2 + hy), 'Front axle uprights']); }
  if (on(find(d.pod, 'uprights')) && !d.pod.imported) ws.push([r2(uprightSpread(d) / 2), 'Rear axle uprights']);
  const xs: [number, string][] = [[0, 'Front axle'], [d.car.wheelbase, 'Rear axle']];
  for (const room of tyreRooms(d)) xs.push([room.x0, `Ahead of the ${room.wheel} tyres`], [room.x1, `Behind the ${room.wheel} tyres`]);
  if (pod) xs.push([r2(pod.x0), 'Front of the pod'], [r2(pod.x1), 'Back of the pod']);
  pts.forEach((q, k) => { if (k !== i) xs.push([q[0], `In line with point ${k + 1}`]); });
  const gd = find(d.chassis, 'guide');
  if (on(gd)) xs.push([gd.params.along, 'The guide post']);

  // A place of its own to hold on to: the guide holder's sides, the corners of the axle mounts, what you drew.
  let spot: Magnet | null = null, far = tol;
  for (const m of outlineSpots(d, i)) { const l = Math.hypot(m.x - x, m.y - w); if (l < far) { far = l; spot = m; } }
  if (spot) return { x: spot.x, y: spot.y, to: { x: spot.name, atX: spot.x, atW: spot.y } };
  const near = (list: [number, string][], v: number) => list.reduce<[number, string] | null>((b, t) => (Math.abs(t[0] - v) <= tol && (!b || Math.abs(t[0] - v) < Math.abs(b[0] - v)) ? t : b), null);
  // A point near the centre line goes onto it: a pointed nose or tail.
  if (w < tol) ws.push([0, 'The centre line']);
  const bx = near(xs, x), bw = near(ws, w);
  return { x: bx ? bx[0] : r1(x), y: Math.max(0, bw ? bw[0] : r1(w)), to: { x: bx?.[1], w: bw?.[1], atX: bx?.[0], atW: bw?.[0] } };
}

// Places on the car, on the drawn half, that an outline point holds on to besides the lines it falls in with.
export function outlineSpots(d: Design, i: number): Magnet[] {
  const own = areasOf(d), at = (q: readonly [number, number, string?], name: string): Magnet[] => (q[2]?.startsWith(`o${i}`) && /^o\d+/.exec(q[2])![0] === `o${i}` ? [] : [{ id: '', x: q[0], y: Math.abs(q[1]), name }]);
  return [
    ...magnets(d).filter((m) => m.y > 0.01 && /^(g[lr]|a[fb])/.test(m.id)),
    ...(own?.lines ?? []).flatMap((l, k) => [l.a, l.b].flatMap((q) => at(q, `End of line ${k + 1}`))),
    ...(own?.shapes ?? []).flatMap((s) => s.pts.flatMap((q) => at(q, `Corner of ${s.name}`))),
  ];
}

// ------------------------------------------------------------ names
// Where a point is, in words, from the car round it.
export function pointName(d: Design, i: number, podTop?: number[][][] | null) {
  const pts = outlineOf(d), x = pts[i][0], wb = d.car.wheelbase, pod = podExtent(podTop);
  if (i === 0) return 'Nose';
  if (i === pts.length - 1) return 'Tail';
  const [front, rear] = tyreRooms(d);
  if (x >= front.x0 && x <= front.x1) return 'Front axle';
  if (x >= rear.x0 && x <= rear.x1) return 'Rear axle';
  if (pod && x >= pod.x0 - 2 && x <= pod.x1 + 2) return 'Beside the pod';
  if (x < 0) return 'Nose';
  if (x > wb) return 'Tail';
  return 'Between the axles';
}

// ------------------------------------------------------------ the whole outline
// Every point but the two ends `by` further out (less than 0: in), never past the middle.
export function widen(d: Design, by: number) {
  const pts = outlineOf(d);
  for (let i = 1; i < pts.length - 1; i++) pts[i][1] = r2(Math.max(0.5, pts[i][1] + by));
}

// ------------------------------------------------------------ shapes to start again from
export type StartShape = 'wrap' | 'wheels' | 'cigar';
export interface WrapOptions { margin: number; nose: 'point' | 'flat' }
// Each point that sits in a tyre's room is kept clear of it.
const clear = (d: Design, pts: Point[]) => { const rooms = tyreRooms(d); for (const p of pts) for (const r of rooms) if (p[0] > r.x0 && p[0] < r.x1) p[1] = Math.min(p[1], r.w); return pts; };
const ordered = (pts: Point[]) => pts.filter((p, i) => i === 0 || p[0] > pts[i - 1][0] + 0.4 || i === pts.length - 1);

export function startShape(d: Design, kind: StartShape, o: WrapOptions = { margin: 1.5, nose: 'point' }, podTop?: number[][][] | null): Point[] {
  const wb = d.car.wheelbase, size = plateSize(d), [front, rear] = tyreRooms(d), limit = d.rules.maxWidth / 2 - 0.5;
  const noseX = -Math.max(size.front, 8), tailX = wb + Math.max(size.rear, 8);
  const fin = (pts: Point[]) => ordered(clear(d, pts)).map((p) => p.map((v, k) => (k < 2 ? r1(v) : v)));
  if (kind === 'wheels') {
    const mid = Math.min(limit, Math.max(front.w, rear.w) + 8);
    return fin([[noseX, 0], [noseX, Math.max(4, front.w - 2), 0, 2], [front.x0, front.w], [front.x1, front.w], [front.x1 + 3, mid, 0, 2], [rear.x0 - 3, mid, 0, 2], [rear.x0, rear.w], [rear.x1, rear.w], [tailX, Math.max(4, rear.w - 2), 0, 2], [tailX, 0]]);
  }
  if (kind === 'cigar') {
    return fin([[noseX, 0], [noseX + 12, 6, 0, 4], [wb * 0.15, Math.min(front.w, 14), 0, 8], [wb * 0.7, Math.min(rear.w, 15), 0, 8], [wb + (tailX - wb) * 0.5, 10, 0, 6], [tailX, 0]]);
  }
  // Wrap the parts: round the guide, the front axle uprights, the pod or motor seat and the rear uprights, as
  // narrow as they allow with the margin round them.
  const m = Math.max(0, o.margin), g = find(d.chassis, 'guide'), fa = find(d.chassis, 'frontAxle');
  const gx = on(g) ? g.params.along : noseX + 8, gr = on(g) ? g.params.padD / 2 : 3;
  const fp = on(fa) ? fa.params : null, fhx = fp ? (fp.mount === 'bearing' ? holderSize(fp) / 2 + fp.wall : fp.width / 2) : 3;
  const fOut = fp ? fp.spread / 2 + (fp.mount === 'bearing' ? fp.bThick / 2 : fp.thick / 2) + m : 6 + m;
  const pod = podExtent(podTop), wbRear = on(find(d.pod, 'uprights')) && !d.pod.imported ? uprightSpread(d) / 2 : 6;
  const holderHalf = 6, nose = Math.min(gx - gr - m - 1, noseX + 2);
  const pts: Point[] = [[nose, 0], [nose, o.nose === 'point' ? 2 : gr + m, 0, o.nose === 'point' ? 0 : 1.5], [gx + gr + 2, gr + m + 1, 0, 3],
    [-fhx - m - 2, fOut, 0, 1], [fhx + m + 2, fOut, 0, 1]];
  const podX0 = pod ? pod.x0 : wb - 30, podX1 = pod ? pod.x1 : wb + 8, seat = pod ? podHalfOver(podTop, podX0, wb - holderHalf - 1) : 10;
  // Between the front axle and the pod: a waist, if there is room for one.
  if (podX0 - (fhx + m + 2) > 16) pts.push([(fhx + m + 2 + podX0) / 2, Math.max(gr + m + 1, Math.min(fOut, seat) * 0.6 + m), 0, 4]);
  // Beside the pod the plate goes round it by itself: the outline need only come near.
  pts.push([podX0, Math.max(1, seat), 0, 1.5], [wb - holderHalf, Math.max(1, seat), 0, 1], [wb - holderHalf, wbRear + m, 0, 1], [wb + holderHalf, wbRear + m, 0, 1]);
  const end = Math.max(podX1, wb + holderHalf) + 4;
  pts.push([end, Math.max(4, gr + m), 0, 2], [end + 8, 0]);
  return fin(pts);
}

// The radius a point is rounded by, and its kind, for the panel.
export const cornerKind = (q: Point): 'corner' | 'round' | 'curve' => (q[2] === 1 ? 'curve' : roundOf(q) > 0 ? 'round' : 'corner');
// A point made a corner, rounded by r, or curved (the old bend), keeping what it moves with.
export function setCorner(q: Point, kind: 'corner' | 'round' | 'curve', r = 0) {
  const moves = q[4] || 0;
  q.length = 2;
  if (kind === 'curve') q.push(1);
  else if (kind === 'round' && r > 0) q.push(0, r2(Math.min(50, r)));
  if (moves) { while (q.length < 4) q.push(0); q.push(moves); }
}
export function setMoves(q: Point, moves: number) {
  const c = q[2] === 1 ? 1 : 0, r = roundOf(q);
  q.length = 2;
  if (moves) q.push(c, r, moves); else if (r > 0) q.push(c, r); else if (c) q.push(1);
}
