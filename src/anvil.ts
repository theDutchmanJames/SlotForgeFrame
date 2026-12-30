// Working with SlotForge Anvil.
//
// Chassis → Anvil: a chassis file (.anvilchassis, Anvil's own format, version 1) that carries the
// wheels, the heights, the body-mount spots and the real shape of the chassis and pod.
// Anvil shows it inside the body and builds its body posts on the spots.
//
// Anvil → Chassis: the body, exported from Anvil as an STL, shown here as a ghost.

import { carreraParts } from './carrera.ts';
import { kickedAt, postHeight, find, on, summary, rideClearance, VERSION, moveRear, postsOffTongue } from './model.ts';
import { moveRearAxle } from './onepiece.ts';
import { encodeSTL } from './geometry/stl.ts';
import { bytesToBase64 } from './library-core.ts';
import { orient, boundsOf as sizeOf, UPS } from './geometry/stl-read.ts';
import { areasOf } from './plate-areas.ts';
import type { BodyGhost, Built, BuiltMesh, Check, Design } from './model.ts';
import type { TriMesh } from './geometry/stl-read.ts';

/** A point from above, [x, y]. */
type XY = [number, number];
/** A wheel arch found on a body: its middle along the car, how long it is, how far the edge rises. */
export interface Arch { x: number; length: number; height: number }

export const ANVIL_CHASSIS_FORMAT = 'slotforge-anvil-chassis';

// The chassis and the pod as one model, for showing in Anvil.
export function joinMeshes(parts: (BuiltMesh | null | undefined)[]) {
  const list = parts.filter(Boolean) as BuiltMesh[];
  const positions = new Float32Array(list.reduce((n, m) => n + m.positions.length, 0));
  const indices = new Uint32Array(list.reduce((n, m) => n + m.indices.length, 0));
  let po = 0, io = 0;
  for (const m of list) {
    positions.set(m.positions, po);
    for (let i = 0; i < m.indices.length; i++) indices[io + i] = m.indices[i] + po / 3;
    po += m.positions.length;
    io += m.indices.length;
  }
  return { positions, indices };
}

function boundsOf(positions: ArrayLike<number>) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3)
    for (let k = 0; k < 3; k++) {
      if (positions[i + k] < min[k]) min[k] = positions[i + k];
      if (positions[i + k] > max[k]) max[k] = positions[i + k];
    }
  return { min, max, size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]] };
}

const ownMounts = (d: Design) => {
  const b = find(d.chassis, 'bodyMounts'), m = find(d.chassis, 'podMounts');
  return (on(b) && b.params.posts.some((q) => q.h !== undefined)) || (on(m) && (m.params.padH > 0 || m.params.mountRails !== 'none' || m.params.recessDepth > 0));
};
// Where each body mount ends, above the track: the highest point of the chassis on the mount's
// pad. A mount on a raised part (a kick-up) stands higher than the others, so it is read from the
// model rather than worked out. Falls back to plate top + mount height when the model has no point there.
export function postTops(design: Design, built: Built | null | undefined) {
  const d = design, mounts = find(d.chassis, 'bodyMounts'), outline = find(d.chassis, 'outline');
  if (d.raid) return d.raid.body.posts.map((q) => d.car.clearance + q.h);
  if (!on(mounts)) return [];
  const p = mounts.params, plain = d.car.clearance + (outline ? outline.params.thickness : 0);
  const pos = built?.chassis?.positions, r = Math.max(0.5, p.padD / 2 - 0.3);
  return p.posts.map((q) => {
    let top = -Infinity;
    if (pos) for (let i = 0; i < pos.length; i += 3) {
      if (Math.abs(pos[i] - q.along) > r) continue;
      for (const sign of q.side ? [-1, 1] : [1])
        if (Math.hypot(pos[i] - q.along, pos[i + 1] - sign * Math.abs(q.side)) <= r && pos[i + 2] > top) top = pos[i + 2];
    }
    return Number.isFinite(top) ? top : plain + postHeight(p, q);
  });
}

const round = (v: number, n = 2) => Number(Number(v).toFixed(n));

// Where the body sits on the car, for Anvil: the front axle's distance behind the body's nose, and
// the body's length. Only known when a body is loaded here; `placed` is that body where it sits.
export function anvilPlacement(placed: { positions: ArrayLike<number> } | null | undefined) {
  if (!placed || placed.positions.length < 9) return null;
  const b = boundsOf(placed.positions);
  return b.size[0] > 0 ? { frontFromNose: round(-b.min[0]), bodyLength: round(b.size[0]) } : null;
}

// The design as plain data, without the body.
export function frameDesign(design: Design) {
  const { body: _body, ...rest } = JSON.parse(JSON.stringify(design)) as Design;
  return rest as Design;
}

// The chassis record Anvil reads, and the model that goes with it. The model is in the car's frame,
// as Anvil's origin "axle" asks: mm, the front at -X, +Y the car's right, +Z up, the origin on the
// centre line under the front axle at track level. That is the frame Frame builds in, so it goes as built.
export function anvilChassis(design: Design, built: Built, placed?: { positions: ArrayLike<number> } | null) {
  const d = design, s = summary(d);
  const outline = find(d.chassis, 'outline')!.params, guide = find(d.chassis, 'guide'), mounts = find(d.chassis, 'bodyMounts');
  const mesh = joinMeshes([built.chassis, built.pod]);
  const fileName = `${d.name}.stl`, tops = postTops(d, built);
  const chassis = {
    name: d.name,
    frontX: round(-d.car.wheelbase / 2), // Anvil sets it from the placement
    wheelbase: round(d.car.wheelbase),
    wheelbaseMin: null,
    wheelbaseMax: null,
    // The body's lowest point above the track: where the body sits here, or level with the chassis's underside.
    clearance: round(d.body ? d.body.lift : rideClearance(d)),
    // Where the body's posts end: on top of the highest body mount.
    deck: round(d.raid ? d.car.clearance + Math.max(d.raid.floor.t, ...d.raid.body.posts.map((q) => q.h)) : tops.length ? Math.max(...tops) : d.car.clearance + outline.thickness),
    guideAhead: round(d.raid ? (d.raid.arm.on ? -d.raid.arm.guide : d.car.wheelbase * 0.2) : on(guide) ? -guide.params.along : d.car.wheelbase * 0.2),
    front: { diameter: round(d.car.front.tyreD), width: round(d.car.front.tyreW), inOut: round(d.car.front.inOut) },
    rear: { diameter: round(d.car.rear.tyreD), width: round(d.car.rear.tyreW), inOut: round(d.car.rear.inOut) },
    // Spots are measured from the front axle and from the centre line; one off the centre line is a pair.
    posts: d.raid ? d.raid.body.posts.map((q) => ({ along: round(q.along), side: round(Math.abs(q.side)), top: round(d.car.clearance + q.h) })) : on(mounts) ? mounts.params.posts.map((q, i) => ({ along: round(q.along), side: round(Math.abs(q.side)), top: round(tops[i]) })) : [],
    stl: { fileName, flip: false, origin: 'axle' as const },
    madeWith: 'SlotForge Frame',
    scale: d.scale,
    // Frame's own design, for Anvil to rebuild the chassis with Frame's builder when a post or the guide
    // moves. Anvil keeps it as it is and only passes it through cleanDesign. The body is Anvil's, so it is left out.
    // Not for a plate built in areas, or for mounts with heights, rails or recesses of their own: Anvil's copy of the
    // builder may not know them, and would leave them out.
    ...(d.raid || areasOf(d) || ownMounts(d) || carreraParts(d) ? {} : { frame: { version: VERSION, design: frameDesign(d) } }),
  };
  const placement = d.body ? anvilPlacement(placed) : null;
  const warnings: string[] = [];
  if (s.guideLead === null) warnings.push('There is no guide holder; the guide position is a guess.');
  if (!chassis.posts.length) warnings.push('There are no body mounts, so Anvil gets no post spots.');
  if (d.chassis.imported || d.pod.imported) warnings.push('An imported part goes as a model only: Anvil cannot rebuild this chassis when a post moves.');
  if (d.raid) warnings.push('A raid chassis goes as a finished model: Anvil cannot rebuild it when a post moves.');
  else if (!areasOf(d) && !ownMounts(d) && carreraParts(d)) warnings.push('It has parts Anvil does not know yet (a hinged guide arm, a loose axle bar, a decoder on posts, a guide spacer or recess, holes with a fix of their own, a moving centre, springs), so it goes as a finished model: Anvil cannot rebuild it when a post moves.');
  if (!d.raid && !areasOf(d) && ownMounts(d)) warnings.push('Its mounts have heights, rails or recesses of their own, so it goes as a finished model: Anvil cannot rebuild it when a post moves.');
  if (!d.raid && areasOf(d)) warnings.push('This chassis is built in areas, so it goes as a finished model: Anvil cannot rebuild it when a post moves.');
  return { chassis, mesh, warnings, fileName, placement };
}

export function encodeAnvilChassis(design: Design, built: Built, placed?: { positions: ArrayLike<number> } | null) {
  const { chassis, mesh, warnings, placement } = anvilChassis(design, built, placed);
  const file: Record<string, unknown> = { format: ANVIL_CHASSIS_FORMAT, version: 1, chassis, stl: bytesToBase64(encodeSTL(mesh, 'SlotForge Frame for Anvil')) };
  if (placement) file.placement = placement;
  return { text: JSON.stringify(file), warnings, posts: chassis.posts.length, placed: !!placement };
}

// ------------------------------------------------------------ Anvil's posts back onto the mounts

export interface AnvilSpot { along: number; side: number; top?: number }
/** A chassis file from Anvil, as Frame reads it. */
export interface AnvilFile { name: string; wheelbase: number; guideAhead: number | null; posts: AnvilSpot[]; from: { name: string; scale: string } | null }

// A chassis file shared from Anvil (untrusted: from disk). Checked as Anvil checks it; the spots it
// cannot read are left out.
export function readAnvilChassis(text: string): AnvilFile {
  let f: any;
  try { f = JSON.parse(text); } catch { throw Error('This is not an Anvil chassis file.'); }
  if (f?.format !== ANVIL_CHASSIS_FORMAT || typeof f.chassis !== 'object' || !f.chassis) throw Error('This is not an Anvil chassis file.');
  if (!(f.version <= 1)) throw Error('This file was made by a newer Anvil. Update Frame to read it.');
  const c = f.chassis;
  if (!Number.isFinite(c.wheelbase)) throw Error('This chassis file is damaged.');
  const posts: AnvilSpot[] = (Array.isArray(c.posts) ? c.posts : [])
    .filter((p: any) => Number.isFinite(p?.along) && Number.isFinite(p?.side) && (p.top == null || Number.isFinite(p.top)))
    .map((p: any) => ({ along: p.along, side: Math.abs(p.side), ...(p.top != null ? { top: p.top } : {}) }));
  const fd = c.frame?.design;
  return {
    name: typeof c.name === 'string' ? c.name.slice(0, 80) : '',
    wheelbase: c.wheelbase as number,
    guideAhead: Number.isFinite(c.guideAhead) ? c.guideAhead : null,
    posts,
    from: fd && typeof fd === 'object' ? { name: String(fd.name ?? '').slice(0, 80), scale: String(fd.scale ?? '') } : null,
  };
}

// ------------------------------------------------------------ Anvil's changes back into the design

/** One thing Anvil changed: the wheelbase, the guide, or the body-mount spots. */
export interface AnvilChange { key: 'wheelbase' | 'guide' | 'posts'; title: string; was: string; now: string }
const mm = (v: number) => `${round(v, 2)} mm`;
const spots = (n: number) => `${n} spot${n === 1 ? '' : 's'}`;

// The wheelbase, set as Frame sets it: the rear of the chassis (and a one-piece chassis's gear well and plate) moves with the rear axle.
function setWheelbase(d: Design, next: number) {
  const was = d.car.wheelbase;
  if (Math.abs(next - was) < 1e-6) return;
  d.car.wheelbase = next;
  moveRear(d, was, next);
  if (d.onePiece) { d.onePiece.rear.wheelbase = next; moveRearAxle(d.onePiece, next, was); }
}
const wheelbaseOf = (f: AnvilFile) => round(Math.min(300, Math.max(20, f.wheelbase)), 2);

// What bringing the file in would change in this design, in the order it is applied. Empty: nothing to bring in.
export function anvilChanges(design: Design, f: AnvilFile): AnvilChange[] {
  const out: AnvilChange[] = [], d = structuredClone(design);
  const wb = wheelbaseOf(f);
  if (Math.abs(wb - d.car.wheelbase) > 0.005) {
    out.push({ key: 'wheelbase', title: 'Wheelbase', was: mm(d.car.wheelbase), now: mm(wb) + (wb !== round(f.wheelbase, 2) ? ` (Anvil's ${mm(f.wheelbase)} is past Frame's limit)` : '') });
    setWheelbase(d, wb); // the posts below are compared with the rear where it will be
  }
  if (d.raid) {
    const q = d.raid, same = q.body.posts.length === f.posts.length && q.body.posts.every((a, i) => Math.abs(a.along - f.posts[i].along) < 0.005 && Math.abs(Math.abs(a.side) - f.posts[i].side) < 0.005);
    if (f.posts.length && !same) out.push({ key: 'posts', title: 'Body posts', was: spots(q.body.posts.length), now: q.body.posts.length === f.posts.length ? 'moved' : spots(f.posts.length) });
    if (f.guideAhead != null && q.arm.on && Math.abs(-q.arm.guide - f.guideAhead) > 0.005) out.push({ key: 'guide', title: 'Guide ahead of the front axle', was: mm(-q.arm.guide), now: mm(f.guideAhead) });
    return out;
  }
  const mounts = find(d.chassis, 'bodyMounts');
  if (mounts && f.posts.length) {
    const now = mounts.params.posts, { height, own } = spotHeights(d, f.posts, mounts.params.height);
    // Heights are told apart per mount; a mount on a raised part ends where it ends by itself.
    const heightsOf = (hs: number[]) => { const lo = Math.min(...hs), hi = Math.max(...hs); return hi - lo > 0.05 ? `${lo.toFixed(1)} to ${mm(hi)}` : mm(lo); };
    const before = now.map((q) => postHeight(mounts.params, q)), after = own.map((h) => h ?? height);
    const taller = f.posts.some((q) => q.top != null) && after.some((h, i) => i < now.length && !kickedAt(d, now[i].along, now[i].side) && Math.abs(h - before[i]) > 0.05);
    const same = on(mounts) && now.length === f.posts.length && now.every((q, i) => Math.abs(q.along - f.posts[i].along) < 0.005 && Math.abs(Math.abs(q.side) - f.posts[i].side) < 0.005);
    if (!same || taller) {
      const moved = now.length === f.posts.length ? now.filter((q, i) => Math.abs(q.along - f.posts[i].along) >= 0.005 || Math.abs(Math.abs(q.side) - f.posts[i].side) >= 0.005).length : 0;
      const what = !on(mounts) ? 'turned on' : now.length !== f.posts.length ? `${spots(f.posts.length)}` : moved ? `${moved} of ${spots(now.length)} moved` : 'same spots';
      out.push({ key: 'posts', title: 'Body mounts', was: on(mounts) ? `${spots(now.length)}, ${before.length ? heightsOf(before) : mm(mounts.params.height)} high` : 'off', now: `${what}${taller || (now.length !== f.posts.length && after.some((h) => Math.abs(h - mounts.params.height) > 0.05)) ? `, ${heightsOf(after)} high` : ''}` });
    }
  }
  const guide = find(d.chassis, 'guide');
  if (f.guideAhead != null && on(guide) && Math.abs(-guide.params.along - f.guideAhead) > 0.005)
    out.push({ key: 'guide', title: 'Guide ahead of the front axle', was: mm(-guide.params.along), now: mm(f.guideAhead) });
  return out;
}

// Brings in the changes picked (all by default), as Anvil made them: the wheelbase first (the rear follows),
// then the body mounts, then the guide (posts on a sprung tongue move back behind it). Returns what to say.
export function applyAnvilChanges(design: Design, f: AnvilFile, keys: Iterable<AnvilChange['key']> = ['wheelbase', 'posts', 'guide']) {
  const want = new Set(keys), notes: string[] = [];
  if (want.has('wheelbase')) setWheelbase(design, wheelbaseOf(f));
  if (design.raid) {
    const q = design.raid;
    if (want.has('posts') && f.posts.length) q.body.posts = f.posts.map((a, i) => ({ along: a.along, side: a.side, h: a.top != null ? Math.max(2, round(a.top - design.car.clearance)) : q.body.posts[i]?.h ?? q.body.posts[0]?.h ?? 24 }));
    if (want.has('guide') && f.guideAhead != null) q.arm.guide = round(-f.guideAhead, 3);
    return notes;
  }
  if (want.has('posts') && f.posts.length) notes.push(...applyAnvilSpots(design, f.posts, design.car.wheelbase).notes);
  const guide = find(design.chassis, 'guide');
  if (want.has('guide') && f.guideAhead != null && on(guide)) {
    guide.params.along = round(-f.guideAhead, 3);
    const off = postsOffTongue(design);
    if (off) notes.push(`${off} body mount${off === 1 ? '' : 's'} on the guide's tongue moved back behind it.`);
  }
  return notes;
}

// Moves the body mounts onto Anvil's posts: one mount per spot, in Anvil's order (a pair is one spot).
// The height they share is set from the lowest top; a post that ends higher gets a height of its own. A mount on a
// raised part ends higher by itself, so it keeps the shared height.
// `now`: the mounts as they are. A height of its own stays where Anvil says nothing of it.
export function spotHeights(design: Design, spots: AnvilSpot[], fallback: number): { height: number; own: (number | undefined)[] } {
  const outline = find(design.chassis, 'outline'), plate = design.car.clearance + (outline ? outline.params.thickness : 0);
  const tops = spots.map((q) => q.top).filter((t): t is number => t != null);
  const height = tops.length ? round(Math.max(0, Math.min(...tops) - plate)) : fallback;
  const now = find(design.chassis, 'bodyMounts')?.params.posts ?? [];
  const same = (q: AnvilSpot, i: number) => now.find((m) => Math.abs(m.along - q.along) < 0.02 && Math.abs(Math.abs(m.side) - Math.abs(q.side)) < 0.02) ?? (now.length === spots.length ? now[i] : undefined);
  return { height, own: spots.map((q, i) => {
    if (q.top == null || kickedAt(design, q.along, q.side)) return same(q, i)?.h;
    const h = round(Math.max(0, q.top - plate));
    return Math.abs(h - height) > 0.05 ? h : undefined;
  }) };
}
export function applyAnvilSpots(design: Design, spots: AnvilSpot[], wheelbase: number) {
  const mounts = find(design.chassis, 'bodyMounts'), outline = find(design.chassis, 'outline');
  if (!mounts) throw Error('This chassis has no body mounts to move.');
  if (!spots.length) throw Error('The file has no post spots, so the body mounts stay as they are.');
  const p = mounts.params, notes: string[] = [];
  const was = p.posts.length;
  const set = spotHeights(design, spots, p.height);
  p.posts = spots.map((q, i) => ({ along: round(q.along), side: round(q.side), ...(set.own[i] !== undefined ? { h: set.own[i] } : {}) }));
  mounts.enabled = true;
  const tops = spots.map((q) => q.top).filter((t): t is number => t != null);
  if (tops.length) {
    const plate = design.car.clearance + (outline ? outline.params.thickness : 0), low = Math.min(...tops);
    p.height = set.height;
    if (low < plate - 0.05) notes.push(`A post ends below the plate's top, so the mounts are as low as they go (0 mm).`);
    if (Math.max(...tops) - low > 0.1) notes.push('The posts end at different heights, and the mounts follow them.' + (spots.some((q) => kickedAt(design, q.along, q.side)) ? ' Mounts on a raised part stand higher by themselves.' : ''));
  }
  if (Math.abs(wheelbase - design.car.wheelbase) > 0.05) notes.push(`Anvil's wheelbase is ${wheelbase.toFixed(1)} mm, this chassis's ${design.car.wheelbase.toFixed(1)} mm: the spots are measured from the front axle.`);
  return { count: p.posts.length, was, notes };
}

// ------------------------------------------------------------ the body as a ghost

// The body where it sits on this car: centred between the axles (plus `shift`), its underside `lift` above the track.
export function placeBody(mesh: TriMesh, body: BodyGhost, wheelbase: number) {
  // Stood up and turned as asked (quarter turns), then set down: centred between the axles, its underside at `lift`.
  const stood = orient(mesh, { up: UPS.includes(body.up) ? body.up : '+z', turn: body.turn || 0 });
  const out = stood.positions, length = sizeOf(stood).size[0];
  for (let i = 0; i < out.length; i += 3) {
    out[i] += wheelbase / 2 + body.shift - length / 2;
    out[i + 2] += body.lift;
  }
  return { positions: out, indices: mesh.indices };
}

// A first guess at how a body lies in its file: its lowest side is its height, its longest its length.
// Which end is the front, and whether it lies on its roof, cannot be told from the sizes: that is for the buttons.
export function bodyGuess(mesh: TriMesh) {
  const size = sizeOf(mesh).size, axis = size.indexOf(Math.min(...size));
  const up = ['+x', '+y', '+z'][axis], stood = sizeOf(orient(mesh, { up })).size;
  return { up, turn: stood[1] > stood[0] ? 90 : 0 };
}

// The wheel arches of a body that stands on the car (X along it, Z up): where the lower edge of its
// sides rises. Returns the two arches as { x: its middle along the car, length, height: how far the
// edge rises }, front first, or null when two arches cannot be told.
export function findArches({ positions: p, indices: idx }: { positions: ArrayLike<number>; indices: ArrayLike<number> }): Arch[] | null {
  const b = sizeOf({ positions: p }), STEP = 0.5, k0 = Math.floor(b.min[0] / STEP), n = Math.ceil(b.size[0] / STEP) + 2;
  const half = Math.max(Math.abs(b.min[1]), Math.abs(b.max[1])), scale = b.size[0] / 150;
  // The lowest point of the outer skin, for every half millimetre along the car.
  const low = new Float32Array(n).fill(Infinity);
  for (let t = 0; t < idx.length; t += 3)
    for (let e = 0; e < 3; e++) {
      const a = idx[t + e] * 3, c = idx[t + ((e + 1) % 3)] * 3;
      const steps = Math.max(1, Math.ceil(Math.hypot(p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]) / STEP));
      for (let i = 0; i <= steps; i++) {
        const u = i / steps, y = p[a + 1] + (p[c + 1] - p[a + 1]) * u;
        if (Math.abs(y) < half * 0.72) continue; // not the side of the car
        const k = Math.round((p[a] + (p[c] - p[a]) * u) / STEP) - k0, z = p[a + 2] + (p[c + 2] - p[a + 2]) * u;
        if (k >= 0 && k < n && z < low[k]) low[k] = z;
      }
    }
  const seen = [...low].filter(Number.isFinite).sort((x, y) => x - y);
  if (seen.length < 20) return null;
  // The sills: the level most of the lower edge keeps to. An arch rises clearly above it.
  const sill = seen[Math.floor(seen.length * 0.25)], rise = 2.5 * scale;
  const runs: { k0: number; k1: number; top: number }[] = [];
  let run: { k0: number; k1: number; top: number } | null = null;
  for (let k = 0; k < n; k++) {
    const up = Number.isFinite(low[k]) && low[k] > sill + rise;
    if (up) { run ??= { k0: k, k1: k, top: 0 }; run.k1 = k; run.top = Math.max(run.top, low[k] - sill); }
    else if (run && k - run.k1 > 2 / STEP) { runs.push(run); run = null; }
  }
  if (run) runs.push(run);
  // An arch is about as long as a wheel: longer than a vent, shorter than a raised nose or tail.
  const arches = runs.map((r) => ({ x: ((r.k0 + r.k1) / 2 + k0) * STEP, length: (r.k1 - r.k0 + 1) * STEP, height: r.top }))
    .filter((a) => a.length > 12 * scale && a.length < 48 * scale && a.x - a.length / 2 > b.min[0] + 3 * scale && a.x + a.length / 2 < b.max[0] - 3 * scale);
  if (arches.length < 2) return null;
  const two = arches.sort((x, y) => y.height * y.length - x.height * x.length).slice(0, 2).sort((x, y) => x.x - y.x);
  const r1 = (v: number) => Math.round(v * 10) / 10;
  return two.map((a) => ({ x: r1(a.x), length: r1(a.length), height: r1(a.height) }));
}

// What it takes to put both axles in the middle of the arches found on the placed body: the
// wheelbase, and how far the body moves along the car. (A body lies centred between the axles,
// so a new wheelbase moves it by half the change.)
export function archFit(design: Design, arches: Arch[]) {
  const wheelbase = Math.min(300, Math.max(30, Math.round((arches[1].x - arches[0].x) * 10) / 10));
  const shift = (design.body?.shift ?? 0) - arches[0].x - (wheelbase - design.car.wheelbase) / 2;
  return { wheelbase, shift: Math.round(shift * 10) / 10 };
}
// Whether the axles sit in the arches, as a row for the checks.
export function archNote(design: Design, arches: Arch[] | null): Check | null {
  if (!arches) return null;
  const front = arches[0].x, rear = arches[1].x - design.car.wheelbase, off = Math.max(Math.abs(front), Math.abs(rear));
  const say = (v: number) => `${Math.abs(v).toFixed(1)} mm ${v > 0 ? 'ahead of' : 'behind'}`;
  return off <= 1
    ? { ok: true, title: 'The axles sit in the wheel arches', text: 'Both axles are within a millimetre of the middle of their arch.' }
    : { ok: false, title: 'The axles are not in the wheel arches', text: `The front axle is ${say(front)} the middle of its arch, the rear axle ${say(rear)} its arch. Use "Fit the axles to the arches", or set the wheelbase and move the body.` };
}

// The body's outline from above, as its convex hull: [[x, y], …] going round once.
export function hullOf(positions: ArrayLike<number>) {
  const pts: XY[] = [];
  const seen = new Set<number>();
  for (let i = 0; i < positions.length; i += 3) {
    const x = Math.round(positions[i] * 10) / 10, y = Math.round(positions[i + 1] * 10) / 10, key = x * 100003 + y;
    if (!seen.has(key)) {
      seen.add(key);
      pts.push([x, y]);
    }
  }
  if (pts.length < 3) return pts;
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: XY, a: XY, b: XY) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: XY[] = [], upper: XY[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower.at(-2)!, lower.at(-1)!, p) <= 0) lower.pop();
    lower.push(p);
  }
  for (const p of pts.slice().reverse()) {
    while (upper.length >= 2 && cross(upper.at(-2)!, upper.at(-1)!, p) <= 0) upper.pop();
    upper.push(p);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}
const insideHull = (hull: number[][], [x, y]: number[], slack = 0.05) => {
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i], b = hull[(i + 1) % hull.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    if (((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / len < -slack) return false;
  }
  return true;
};

// Does the car stay inside the body, seen from above? `rings` is the chassis from above.
export function bodyFit(hull: number[][], rings: number[][][], design: Design) {
  const notes: Check[] = [];
  if (hull.length < 3) return notes;
  let out = 0;
  for (const ring of rings) for (const p of ring) if (!insideHull(hull, p)) out++;
  notes.push(out
    ? { ok: false, title: 'The chassis sticks out of the body', text: 'Seen from above, part of the chassis lies outside the body. Pull the outline in, or move the body.' }
    : { ok: true, title: 'The chassis stays inside the body', text: 'Seen from above, nothing of the chassis lies outside the body.' });
  const wheels: number[][] = [];
  for (const [x, w] of [[0, design.car.front], [design.car.wheelbase, design.car.rear]] as const)
    for (const s of [1, -1]) wheels.push([x, s * (w.inOut + w.tyreW / 2)]);
  const wide = wheels.some((p) => !insideHull(hull, p));
  // An open-wheel car's wheels stand outside its body, as they should.
  if (design.car.openWheels) notes.push({ ok: true, title: 'Open wheels', text: wide ? 'The wheels stand outside the body, as on an open-wheel car (Car › Wheels and axles).' : 'Set as an open-wheel car (Car › Wheels and axles); the wheels are inside the body all the same.' });
  else notes.push(wide
    ? { ok: false, title: 'The wheels stick out of the body', text: 'A tyre reaches past the body. Move the wheels in, or use narrower tyres.' }
    : { ok: true, title: 'The wheels stay inside the body', text: 'The tyres do not reach past the body.' });
  return notes;
}
