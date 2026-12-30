// A chassis whose middle moves: 'across', in two parts on two short pins (the iso-fulcrum of the 1960s), or 'twist', one
// part cut across on two thin rails with a pin along the middle (the flexi-hinge). Where it comes from and what was
// tried: docs/experiments-1-plan.md. The solids are made in geometry/engine.ts.
import { find, on, builtIn, frontEnd, partsLayout, podLayout, profileOf, activeKicks, type Check, type Design, type Post } from './model.ts';
import type { FlexAsk, FlexMesh, XY } from './flex.ts';

export interface CentreParams {
  cKind: 'across' | 'twist';
  // Across: the inner part cNeck wide at the nose and cEdge round the pod, a gap cGap round it, pins cPin across that lie
  // pinX behind the front axle (0: as far back as they fit). The guide can go up cRise and down cDrop. The stop bar is barX
  // behind the front axle, with a screw cScrew. The tail goes with the inner or the outer part.
  cNeck: number; cEdge: number; cGap: number; pinX: number; cPin: number; cRise: number; cDrop: number; barX: number; cScrew: number;
  cTail: 'auto' | 'inner' | 'outer';
  // Twist: a cut cutL long, two rails twRail wide and twThick thick, twAt from the middle, stopped at twTurn degrees each way.
  cutL: number; twRail: number; twAt: number; twThick: number; twTurn: number;
}
// What the engine tells about it: where it turns (along the car: x, z), and how far the inner part turns about the rear
// axle with the guide all the way up and down (degrees), for the pictures. screw: how long it may be under its head to move, and with the lock block, and
// how far the head stands above the bar.
export interface CentreInfo { kind: 'across' | 'twist'; x: number; z: number; tail?: 'inner' | 'outer'; pins?: number; cut?: [number, number]; strain?: number; screw?: { long: number; lock: number; gap: number } }

export const centreOf = (d: Design): CentreParams | null => {
  if (d.onePiece || d.raid) return null;
  const f = find(d.chassis, 'centre');
  return on(f) && !centreBlocked(d).length ? f.params : null;
};
export const centreOn = (d: Design) => !d.onePiece && !d.raid && on(find(d.chassis, 'centre'));
// What stands in its way, in words that say what to change.
export function centreBlocked(d: Design): string[] {
  const out: string[] = [];
  if (d.onePiece) return ['A one-piece chassis has its motor in the plate, so nothing can move apart.'];
  const g = find(d.chassis, 'guide'), p = find(d.chassis, 'centre')!.params;
  if (d.scale !== '1/32' && d.scale !== '1/24') out.push('Only for 1/32 and 1/24: at smaller scales the pod starts too far forward.');
  if (d.chassis.imported || d.pod.imported) out.push('Not with a chassis or a pod from an STL.');
  if (builtIn(d)) out.push('Not with the motor mount built into the chassis (Pod › Base plate).');
  else if (find(d.pod, 'base')?.params.onTop) out.push('Not with the pod on top of the plate (Pod › Base plate).');
  if (d.drivetrain.driven !== 'rear') out.push('Only with rear-wheel drive (Pod › Drivetrain).');
  if (!on(g)) out.push('It needs a guide holder (Features › Guide holder).');
  else if (g.params.holds !== 'boss') out.push('It takes the place of a hinged arm, a sprung tongue and a guide plate: hold the guide in a boss (Features › Guide holder).');
  if (on(find(d.chassis, 'shoes'))) out.push('Not with pickup shoes (Features › Pickup shoes).');
  if (frontEnd(d)) out.push('Not with the sliding front end (Features).');
  if (on(find(d.chassis, 'split'))) out.push('Not with a split chassis (Shape › Split part).');
  if (!on(find(d.chassis, 'frontAxle'))) out.push('It needs front axle mounts (Features › Front axle).');
  // The moving part has to lie flat between the stop and the pins.
  const a = p.cKind === 'across' ? p.barX - 3 : -10, b = p.cKind === 'across' ? pinGuess(d) + 4 : podFront(d), lift = profileOf(d);
  if (activeKicks(d).some((k) => (k.front ? k.f.params.fold > a : k.f.params.fold < b))) out.push('A kick-up starts inside the part that moves: move its fold away (Shape).');
  if (lift.points.length && [0, 0.25, 0.5, 0.75, 1].some((q) => Math.abs(lift.at(a + (b - a) * q) - lift.at(a)) > 0.05)) out.push('The side profile slopes where the parts move (Shape › Side profile).');
  return out;
}
export const centreChecks = (d: Design): Check[] => (centreOn(d) ? centreBlocked(d).map((text) => ({ ok: false, title: 'The moving centre is left out', text, act: { label: 'Go to Moving centre', act: 'centreopen' } })) : []);
export const podFront = (d: Design) => Math.min(...podLayout(d).points.map((q) => q[0])) - 5;
const podBack = (d: Design) => Math.max(...podLayout(d).points.map((q) => q[0])) + 5;
// Just ahead of the rear tyres: where the pins go when nothing is in the way.
export const pinGuess = (d: Design) => { const p = find(d.chassis, 'centre')!.params; return p.pinX > 0 ? p.pinX : d.car.wheelbase - d.car.rear.tyreD / 2 - 7; };
// How wide half the drawn outline is at a place along the car.
export function halfAt(d: Design, x: number): number {
  let w = 0;
  const pts = find(d.chassis, 'outline')!.params.points;
  pts.forEach((a, i) => { const b = pts[i + 1]; if (b && Math.min(a[0], b[0]) <= x && Math.max(a[0], b[0]) >= x) w = Math.max(w, Math.abs(b[0] - a[0]) < 1e-9 ? Math.max(a[1], b[1]) : a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])); });
  return w;
}
// The inner part, half its width: at its nose and round the pod.
export function neckHalf(d: Design): number {
  const p = find(d.chassis, 'centre')!.params, a = find(d.chassis, 'frontAxle')!.params;
  return Math.max(3, Math.min(p.cNeck / 2, a.spread / 2 - (a.mount === 'bracket' ? a.thick : a.bThick) / 2 - p.cGap - 1.7));
}
// The tail goes with the outer part when a strip of plate fits past the rear tyres at both sides.
export function tailOn(d: Design): 'inner' | 'outer' {
  const p = find(d.chassis, 'centre')!.params;
  if (p.cTail !== 'auto') return p.cTail;
  const lay = podLayout(d), wb = d.car.wheelbase, tr = d.car.rear.tyreD / 2, half = lay.width / 2 + Math.abs(lay.cy ?? 0) + p.cEdge;
  return Math.min(...[wb - tr, wb, Math.min(wb + tr, podBack(d))].map((x) => halfAt(d, x))) - half - p.cGap >= 2.5 ? 'outer' : 'inner';
}
// Half the width of the twisting tongue's head, under the bar in the nose.
export const twistHead = (d: Design) => { const a = find(d.chassis, 'frontAxle')!.params; return Math.min(8, a.spread / 2 - (a.mount === 'bracket' ? a.thick : a.bThick) / 2 - 4.6); };
// The body mounts all go on the outer part: those that stand on the inner one move out. Gives back how many moved.
export function postsOffCentre(d: Design): number {
  const f = find(d.chassis, 'bodyMounts'), c = centreOf(d);
  if (!c || !on(f)) return 0;
  const p = f.params, r = p.padD / 2, wb = d.car.wheelbase, r1 = (v: number) => Math.round(v * 10) / 10;
  let moved = 0;
  if (c.cKind === 'twist') {
    // Clear of the tongue and its bar in the nose, and not on the cut.
    const side = r1(twistHead(d) + 4.6 + r);
    for (const q of p.posts) if (q.along + r > -20 && q.along - r < podFront(d) && (q.side < side || q.along + r > 2)) { q.side = Math.max(q.side, side); if (q.along + r > 2) q.along = r1(-r - 5); moved++; }
    return moved;
  }
  const lay = podLayout(d), neck = neckHalf(d), podHalf = lay.width / 2 + Math.abs(lay.cy ?? 0) + c.cEdge, tail = tailOn(d), tr = d.car.rear.tyreD / 2, gd = find(d.chassis, 'guide')!.params, bp = find(d.chassis, 'bodyPlate');
  // How far out the inner part comes at a mount there: the pod, or the corner of a motor at an angle with its seat.
  const m = partsLayout(d).motor, a = (m.angle * Math.PI) / 180, corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, v]) => { const l = (u * (m.length + 6)) / 2, b = (v * (m.width + 6)) / 2; return [m.x + l * Math.cos(a) - b * Math.sin(a), m.y + l * Math.sin(a) + b * Math.cos(a)]; });
  const mx = corners.map((q) => q[0]), far = Math.max(...corners.map((q) => Math.abs(q[1])));
  const motorAt = (x: number) => (x > Math.min(...mx) - 2 && x < Math.max(...mx) + 2 ? far : 0);
  const need = (x: number) => (x + r < podFront(d) - 6 ? (Math.abs(x - gd.along) < neck + r + 2 ? Math.abs(gd.side) + neck + 0.5 : neck) : Math.max(podHalf, ...[-r - 1, 0, r + 1].map((e) => motorAt(x + e) + c.cEdge))) + c.cGap + r + 0.7;
  for (const q of p.posts as Post[]) {
    const pin = pinGuess(d), blocks = Math.abs(q.along - pin) < r + 2 && q.side > need(q.along) - r;
    if ((tail === 'inner' && q.along + r > wb - tr - 3) || blocks) {
      // Beside the pod, as far back as there is plate for it, clear of the pins and of a body plate.
      const under = (x: number) => { const s = Math.max(need(x), halfAt(d, x) - r - 0.5); return on(bp) && Math.abs(x - bp.params.along) < bp.params.length / 2 + r && s - r < bp.params.width / 2; };
      const ok = (x: number) => need(x) + r <= halfAt(d, x), from = pin - 6 - r, to = podFront(d) + r;
      let x = from;
      while (x > to && (!ok(x) || under(x))) x -= 1;
      if (x <= to) { x = from; while (x > to && !ok(x)) x -= 1; }
      q.along = r1(x);
      q.side = r1(Math.max(need(x), halfAt(d, x) - r - 0.5));
      moved++;
    } else if (q.side < need(q.along)) { q.side = r1(need(q.along)); moved++; }
  }
  return moved;
}
// The strain in the twisting rails at their stop, in percent: a strip that is pushed up at one end and kept level.
const railBend = (p: CentreParams, plate: number, cut: number) => (300 * Math.min(plate, p.twThick) * (p.twAt + p.twRail / 2)) / (cut * cut);
export const railStrain = (p: CentreParams, plate: number, cut = p.cutL, turn = p.twTurn) => railBend(p, plate, cut) * Math.sin((turn * Math.PI) / 180);
export const railMost = (p: CentreParams, plate: number, cut = p.cutL) => { const s = 1 / railBend(p, plate, cut); return s >= 0.35 ? 20 : (Math.asin(s) * 180) / Math.PI; };

// ------------------------------------------------------------ the pictures: how the parts turn
// With all wheels on the track and the guide `up` mm higher, the inner part turns about the rear axle and the outer one
// about the front axle, so that the pins stay together. In degrees; nose up is more than 0.
export function centreTurn(d: Design, info: CentreInfo, up: number) {
  const g = find(d.chassis, 'guide')!.params.along, wb = d.car.wheelbase, inner = Math.atan2(up, wb - g), rise = Math.tan(inner) * (wb - info.x);
  return { inner: (inner * 180) / Math.PI, outer: (Math.atan2(-rise, info.x) * 180) / Math.PI };
}
// A mesh turned about a line across the car, nose up for more than 0.
export function turnMesh<T extends FlexMesh>(m: T, x: number, z: number, deg: number): T {
  if (Math.abs(deg) < 1e-6) return m;
  const s = Math.sin((deg * Math.PI) / 180), c = Math.cos((deg * Math.PI) / 180), P = Float32Array.from(m.positions);
  for (let i = 0; i < P.length; i += 3) { const u = P[i] - x, v = P[i + 2] - z; P[i] = x + u * c + v * s; P[i + 2] = z - u * s + v * c; }
  return { ...m, positions: P };
}
export function joinMeshes(list: FlexMesh[]): { positions: Float32Array; indices: Uint32Array } {
  const n = list.reduce((t, m) => t + m.positions.length, 0), k = list.reduce((t, m) => t + m.indices.length, 0), positions = new Float32Array(n), indices = new Uint32Array(k);
  let a = 0, b = 0;
  for (const m of list) { positions.set(m.positions as Float32Array, a); for (let i = 0; i < m.indices.length; i++) indices[b + i] = m.indices[i] + a / 3; a += m.positions.length; b += m.indices.length; }
  return { positions, indices };
}

// ------------------------------------------------------------ the flex test: where it holds and pushes
export type FlexPart = 'whole' | 'inner' | 'outer';
// Held at the pod's four screws; with the motor mount built in there are none, so there at the rear axle's uprights.
function holdsAt(d: Design): XY[] {
  if (!builtIn(d)) return podLayout(d).points.map((q) => [q[0], q[1]] as XY);
  const y = find(d.pod, 'uprights')!.params.spread / 2, wb = d.car.wheelbase;
  return [-2, 2].flatMap((x) => [1, -1].map((s) => [wb + x, s * y] as XY));
}
export function flexAsk(d: Design, built: { print: { chassis: FlexMesh }; centre?: CentreInfo | null; flex?: FlexMesh | null; extras?: { name: string; mesh: FlexMesh }[] }, part: FlexPart, E: number, size: number): FlexAsk {
  const f = find(d.chassis, 'frontAxle');
  if (!on(f)) throw Error('The test pushes at the front axle mounts, and this chassis has none.');
  const plate = find(d.chassis, 'outline')!.params.thickness, fa = find(d.chassis, 'frontAxle')!.params, pts = holdsAt(d), front = Math.min(...pts.map((q) => q[0])), steer = fa.mount === 'steer', px = steer ? -fa.kpAhead - fa.kpD / 2 - 3.5 : fa.along, py = steer ? fa.kpY : fa.spread / 2, push: [XY, XY] = [[px, py], [px, -py]], c = built.centre;
  if (front < fa.along + 6) throw Error('There is too little chassis between the front axle and the pod to test.');
  if (c?.kind === 'across' && part !== 'outer') {
    // The inner part, by the guide's end of it.
    const g = find(d.chassis, 'guide')!.params, n = neckHalf(d) - 1.5;
    return { mesh: built.extras!.find((e) => e.name === 'moving centre')!.mesh, plate, E, hold: pts, push: [[g.along + 3, n], [g.along + 3, -n]], pressX: (g.along + front) / 2, size };
  }
  if (c?.kind === 'across') {
    // The outer part, held at its ears.
    const h = podLayout(d).width / 2 + find(d.chassis, 'centre')!.params.cEdge + 3, hold: XY[] = [-3, 3].flatMap((x) => [1, -1].map((s) => [c.x + x, s * h] as XY));
    return { mesh: built.print.chassis, plate, E, hold, push, pressX: (fa.along + c.x) / 2, size };
  }
  return { mesh: built.flex ?? built.print.chassis, plate, E, hold: pts, push, pressX: (fa.along + front) / 2, size };
}
