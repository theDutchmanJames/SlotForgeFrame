// Springs: a pod that is pressed on the chassis by coil springs, magnets or printed strips, and shock absorbers for the
// front axle. How they work and what was tried: docs/experiments-2-plan.md. The solids are made in geometry/engine.ts.
import { fixFor, find, on, builtIn, podLayout, heights, beltLayout, frontEnd, guideOf, type Check, type Design, type FrontAxleParams, type Point } from './model.ts';
import { axleBar } from './carrera.ts';
import { centreOf } from './centre.ts';
import { fitSteer, postsOffRods } from './steer.ts';

export interface PodSpringParams {
  // What presses at the two front and the two rear pod screws. The pod can lift spTravel.
  spFront: 'coil' | 'strip' | 'magnet' | 'none' | 'pivot'; spRear: 'coil' | 'none' | 'shock'; spTravel: number;
  // On a pivot: one screw at the pod's nose, whose lug has spNose of play in height, so the pod can tip and roll on it.
  spNose: number;
  // Shock absorbers at the rear, between the pod's tail and two arms on the chassis: psLen long and psTravel of travel, psPre pressed
  // in at rest, leaning psLean back, psY out from the middle, on pins of psPin; psBack behind the rear screws; their arms and
  // ears psArm thick and psWide wide; psRate the spring (g per mm; 0: worked out), psD its outside.
  psLen: number; psTravel: number; psPre: number; psLean: number; psY: number; psPin: number; psBack: number; psArm: number; psWide: number; psRate: number; psD: number;
  // The sleeve on the chassis: spFoot across through the lug, spWide above it, with spRoom for the spring round it.
  spFoot: number; spWide: number; spRoom: number;
  // The coil spring: wire, outside, free length, working coils; spRate (g per mm): measured, 0: worked out.
  spWire: number; spOD: number; spFree: number; spCoils: number; spRate: number;
  // What of the car hangs on the rear screws, in grams. The screw from above into the chassis, or from below with a nut.
  spLoad: number; spFrom: 'top' | 'below';
  // Magnets: mgD x mgT, mgGap apart at rest, mgX behind the front pod screws and mgY out from the middle.
  mgD: number; mgT: number; mgGap: number; mgX: number; mgY: number;
  // Strips cut in the plate, straight ahead of the front screws: length, width, thickness, slot, and how far they are bent at rest.
  stL: number; stW: number; stT: number; stSlot: number; stPre: number;
}
export interface SpringsInfo { travel: number; ears?: number; magnets?: { z: number; x: number; y: number }; strips?: { strain: number; stops: number } }

const r1 = (v: number) => Math.round(v * 10) / 10;
// ------------------------------------------------------------ sums
// A steel coil spring, in grams per mm, and how short it is with its coils against each other.
export const coilRate = (wire: number, od: number, coils: number) => (od > 1.5 * wire && coils > 0 ? (79000 * wire ** 4) / (8 * (od - wire) ** 3 * coils) / 0.00981 : 0);
export const coilSolid = (wire: number, coils: number) => wire * (coils + 2);
// A strip fixed at one end: grams per mm at its tip, and its bending in percent when the tip moves `by`.
export const stripRate = (L: number, w: number, t: number, E: number) => (E * w * t ** 3) / (4 * L ** 3) / 0.00981;
export const stripStrain = (L: number, t: number, by: number) => (150 * t * by) / (L * L);
// Two equal round magnets pushing each other away, in grams (N42, 1.2 T): charged discs, added up.
const pushes = new Map<string, number>();
export function magnetPush(d: number, t: number, gap: number): number {
  const key = `${d} ${t} ${gap}`, had = pushes.get(key);
  if (had !== undefined) return had;
  const R = d / 2, pts: Point[] = [], N = 16;
  for (let i = 0; i < N; i++) for (let j = 0; j < 16; j++) { const r = R * Math.sqrt((i + 0.5) / N), a = (j * Math.PI) / 8 + i; pts.push([r * Math.cos(a), r * Math.sin(a)]); }
  const q = (1.2 * Math.PI * R * R * 1e-6) / pts.length, f = (z: number) => { let s = 0; for (const a of pts) for (const b of pts) s += z / ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + z * z) ** 1.5; return ((s * q * q) / (4 * Math.PI * 4e-7 * Math.PI)) * 1e6; };
  const g = Math.max(0.05, gap), v = (f(g) - 2 * f(g + t) + f(g + 2 * t)) / 0.00981;
  pushes.set(key, v);
  return v;
}

// ------------------------------------------------------------ the sprung pod
export const podSpringsOn = (d: Design) => !d.onePiece && !d.raid && on(find(d.chassis, 'podSprings'));
export function podSpringsBlocked(d: Design): string[] {
  const out: string[] = [];
  if (d.onePiece || d.raid) return ['This chassis has no pod.'];
  const p = find(d.chassis, 'podSprings')?.params, c = centreOf(d);
  if (!p) return ['This chassis has no pod to spring.'];
  if (d.scale !== '1/32' && d.scale !== '1/24') out.push('Only for 1/32 and 1/24.');
  if (d.chassis.imported || d.pod.imported) out.push('Not with a chassis or a pod from an STL.');
  if (builtIn(d)) out.push('Not with the motor mount built into the chassis (Pod › Base plate).');
  else if (find(d.pod, 'base')?.params.onTop || find(d.pod, 'base')?.params.own) out.push('Only with a pod of Frame’s own, in its opening (Pod › Base plate).');
  if (d.drivetrain.driven === 'front') out.push('Not with front-wheel drive: the pod is turned round.');
  if ((p.spFront === 'pivot' || p.spRear === 'shock') && c) out.push('A pivot or shock absorbers on the pod do not go with a moving centre.');
  if (!on(find(d.chassis, 'podMounts')) || !on(find(d.pod, 'lugs'))) out.push('It needs the pod’s mounts and lugs.');
  if (on(find(d.chassis, 'split')) || frontEnd(d)) out.push('Not with a split chassis or a sliding front end.');
  if (axleBar(d)) out.push('Not with the loose axle bar on the pod (Pod › Axle uprights).');
  if (c?.cKind === 'across' && (p.spFront === 'strip' || p.spFront === 'magnet')) out.push('With a moving centre in two parts, use coil springs at the front: there is no room for strips or magnets.');
  if (c?.cKind === 'twist' && p.spFront !== 'coil' && p.spFront !== 'none') out.push('With a twisting centre, use coil springs at the front: the cut is where strips or magnets would go.');
  return out;
}
export const podSprings = (d: Design): PodSpringParams | null => (podSpringsOn(d) && !podSpringsBlocked(d).length ? find(d.chassis, 'podSprings')!.params : null);
// The pod's screws: which spring is at each, front ones first.
export function springSpots(d: Design): { x: number; y: number; kind: 'coil' | 'strip' | 'magnet' | 'none' | 'pivot' | 'shock'; front: boolean }[] {
  const p = podSprings(d);
  if (!p) return [];
  const pts = podLayout(d).points, mid = pts.reduce((s, q) => s + q[0], 0) / pts.length;
  // (On a pivot the two front ones are in the same place: one screw.)
  return pts.map(([x, y]) => ({ x, y, front: x < mid, kind: x < mid ? p.spFront : p.spRear }));
}
// The lug at a sprung screw: the hole for the sleeve's foot, and plastic round it.
export const lugFor = (p: PodSpringParams, lugD: number) => ({ hole: p.spFoot + 0.3, d: Math.max(lugD, p.spFoot + 0.3 + 1.6) });
// The play a screw without a spring leaves its lug.
export const LOOSE = 0.2;
// The hole in a sleeve, for an M2 screw.
export const BORE = 2.1;
export const podRate = (p: PodSpringParams) => (p.spRate > 0 ? p.spRate : coilRate(p.spWire, p.spOD, p.spCoils));
// The sleeve's wide part ends lifted the travel above the lug; the spring reaches from the lug to the washer on top of it.
export const sleeve = (p: PodSpringParams, lugT: number, kind: string) => {
  const foot = kind === 'strip' ? lugT - p.stPre : lugT + (kind === 'none' ? LOOSE : kind === 'pivot' ? p.spNose : p.spTravel), top = kind === 'coil' ? Math.max(foot + 0.8, lugT + p.spRoom) : foot + 1;
  return { foot, top };
};
// The pod's front screws are one, in the middle of its nose.
export const podPivot = (d: Design) => { const f = d.onePiece || d.raid ? null : find(d.chassis, 'podSprings'); return on(f) && f.params.spFront === 'pivot' && !builtIn(d) && !d.pod.imported; };
// Shocks behind the pod need a flat tail to stand on: the rear kick-up goes off. Gives back what it did.
export function flatTail(d: Design): string[] {
  const k = find(d.chassis, 'kickup');
  if (!on(k) || k.params.angle < 0.01) return [];
  k.enabled = false;
  return ['the rear kick-up is off, because the shocks stand there'];
}
// The shocks behind the pod: their lower pin on its tail and their upper one on the chassis's arms, over the track.
export function podShocks(d: Design) {
  const p = podSprings(d);
  if (!p || p.spRear !== 'shock') return null;
  const lay = podLayout(d), lugT = find(d.pod, 'lugs')!.params.lugT, t = find(d.chassis, 'outline')!.params.thickness, x = Math.max(...lay.points.map((q) => q[0])) + p.psBack, seat = d.car.clearance + t + Math.max(0, find(d.chassis, 'podMounts')!.params.padH || 0), low = seat + lugT + p.psPin / 2 + 1.1, a = (p.psLean * Math.PI) / 180, rest = p.psLen - p.psPre;
  // The pod turns on its nose: how far its tail pin comes up when the rear screws are at their stop.
  const nose = Math.min(...lay.points.map((q) => q[0])), rearX = Math.max(...lay.points.map((q) => q[0])), up = (p.spTravel * (x - nose)) / Math.max(1, rearX - nose), top = { x: x + rest * Math.sin(a), z: low + rest * Math.cos(a) };
  const pressed = rest - Math.hypot(top.x - x, top.z - low - up), want = (0.75 * p.spLoad) / Math.max(0.2, p.psPre) / Math.cos(a), rate = p.psRate > 0 ? p.psRate : want;
  return { p, x, low, top, rest, up, pressed, want, rate, cy: lay.cy ?? 0, seat, lugT, ear: p.psY + p.psD / 2 + 0.5, arm: p.psY + p.psD / 2 + 0.5 + p.psArm + 0.5 };
}
const CENTRE = 'Experiments › Sprung pod';
export function springChecks(d: Design): Check[] {
  const out: Check[] = [], act = { label: 'Go to Sprung pod', act: 'springsopen' }, bad = (title: string, text: string, soft = false) => out.push({ ok: false, title, text, act, ...(soft ? { soft } : {}) });
  if (podSpringsOn(d)) {
    const p = podSprings(d);
    if (!p) for (const t of podSpringsBlocked(d)) bad('The sprung pod is left out', t);
    else {
      const rate = podRate(p), solid = coilSolid(p.spWire, p.spCoils), press = rate * (p.spFree - p.spRoom), coils = p.spRear === 'coil' || p.spFront === 'coil';
      if (coils && p.spFree <= p.spRoom + 0.1) bad('The pod’s springs do not press', `They are ${p.spFree} mm long and have ${p.spRoom} mm of room. Give them less room, or use longer ones (${CENTRE}).`);
      if (coils && p.spRoom - p.spTravel < solid + 0.1) bad('The pod’s springs are squashed solid before the stop', `Pressed flat they are ${solid.toFixed(1)} mm; with the pod up there is ${(p.spRoom - p.spTravel).toFixed(1)} mm left. Give them more room, or less travel (${CENTRE}).`);
      if (coils && p.spOD - 2 * p.spWire < p.spWide + 0.05) bad('The pod’s springs do not fit round their sleeves', `Inside they are ${(p.spOD - 2 * p.spWire).toFixed(1)} mm, the sleeve is ${p.spWide} mm (${CENTRE}).`);
      if (coils && p.spOD < p.spFoot + 0.6) bad('The pod’s springs fall into the holes of the lugs', `Use wider springs, or a thinner foot (${CENTRE}).`);
      if (p.spRear === 'coil' && 2 * press < 1.5 * p.spLoad && p.spFree > p.spRoom) bad('The rear of the chassis sags on the pod’s springs', `${p.spLoad} g hangs on them and together they press ${Math.round(2 * press)} g: at least 1.5 times as much keeps the pod down until something pushes it. Use stiffer or longer springs, or less room (${CENTRE}).`);
      if (p.spWide < p.spFoot + 0.7) bad('The sleeves of the sprung pod have no stop', `The wide part has to be at least 0.7 mm wider than the foot, or it goes through the lug (${CENTRE}).`);
      const wall = (p.spFoot - BORE - fixFor(d, 'pod')) / 2, least = BORE + fixFor(d, 'pod') + 2 * d.printer.nozzle;
      if (wall < d.printer.nozzle - 0.01) bad('The sleeves of the sprung pod have a thin wall', `Round the screw ${wall.toFixed(2)} mm is left, less than one line of your ${d.printer.nozzle} mm nozzle. Make the foot at least ${least.toFixed(1)} mm (${CENTRE}).`);
      const sh = podShocks(d);
      if (sh) {
        if (on(find(d.chassis, 'kickup')) && find(d.chassis, 'kickup')!.params.angle > 0.01) bad('The rear kick-up is in the way of the pod’s shocks', 'They stand on the tail, which has to be flat. Switch the kick-up off (Shape › Kick-up).');
        if (p.psPre + sh.pressed > p.psTravel + 0.05) bad('The pod’s shocks are pressed flat before the stop', `They would be pressed in ${(p.psPre + sh.pressed).toFixed(1)} mm and have ${p.psTravel} mm of travel. Less travel, longer shocks, or more lean (${CENTRE}).`);
        if (p.psY - p.psD / 2 < 0.2) bad('The pod’s two shocks touch each other', `Put them further out (${CENTRE}).`);
        if (p.psWide < p.psPin + 2) bad('The arms of the pod’s shocks are too narrow for their pin', `At least ${(p.psPin + 2).toFixed(1)} mm (${CENTRE}).`);
        const press = 2 * sh.rate * p.psPre * Math.cos((p.psLean * Math.PI) / 180);
        if (press < p.spLoad) bad('The rear of the car sinks on the pod’s shocks', `${p.spLoad} g hangs on them and they press ${Math.round(press)} g with the pod on its seat, so the car stands lower than drawn. That gives the wheels room to drop too. For the height as drawn: about ${sh.want.toFixed(0)} g per mm (${CENTRE}).`, true);
        if (sh.top.z + p.psWide / 2 > d.car.rear.tyreD + 6) bad('The arms of the pod’s shocks stand high', `They reach ${(sh.top.z + p.psWide / 2).toFixed(1)} mm over the track, the tyre ${d.car.rear.tyreD}. Look whether your body has room, or let them lean further back (${CENTRE}).`, true);
      }
      if (p.spFront === 'pivot' && p.spRear === 'none') bad('Nothing presses the pod down', `On a pivot it needs springs or shock absorbers at the rear (${CENTRE}).`);
      if (p.spFront === 'none' && p.spRear === 'none') bad('Nothing is sprung on the pod', `Choose springs for the front or the rear screws, or switch it off (${CENTRE}).`);
      const pm = find(d.chassis, 'podMounts')!.params;
      if ((p.spFrom === 'top' || p.spFront === 'strip') && (pm.hole > 1.95 || pm.slotL > 0)) bad('The pod’s screws have nothing to bite in', `The holes in the mounts are ${pm.slotL > 0 ? 'slots' : `${pm.hole} mm`}, and an M2 screw has to clamp its sleeve. Make them 1.8 mm round (Features › Pod mounts), or put the screws in from below with a nut (${CENTRE}).`);
      if (p.spFront === 'strip') {
        const by = p.stPre + p.spTravel, s = stripStrain(p.stL, p.stT, by), t = find(d.chassis, 'outline')!.params.thickness;
        if (s > 0.5) bad(`The printed springs bend too far (${s.toFixed(2)} %)`, `More than 0.5 % and they slowly stay bent. Longer or thinner strips, or less travel (${CENTRE}).`, s <= 0.8);
        if (p.stT > t - 0.2) bad('The printed springs are as thick as the plate', `Make them thinner than ${(t - 0.2).toFixed(1)} mm (${CENTRE}).`);
        if (d.printer.material === 'pla') bad('Printed springs in PLA do not last', 'PLA slowly stays bent and then breaks. Use PETG or nylon.', true);
      }
      if (p.spFront === 'magnet') {
        const f = 2 * magnetPush(p.mgD, p.mgT, p.mgGap);
        if (p.mgGap <= p.spTravel + 0.2) bad('The magnets touch before the stop', `They are ${p.mgGap} mm apart and the pod lifts ${p.spTravel} mm (${CENTRE}).`);
        if (f > 1.2 * p.spLoad) bad(`The magnets press ${Math.round(f)} g on the pod’s nose`, `That is a lot for this car: the pod will hardly move. Use smaller ones, or a larger gap (${CENTRE}).`, true);
      }
      const low = d.car.clearance - p.spTravel;
      if (low < 0.5) bad(`With the pod up, the chassis is ${Math.max(0, low).toFixed(1)} mm off the track`, 'The chassis sinks as far as the pod lifts. Give it less travel, or more clearance.', low >= 0.2);
    }
  }
  out.push(...shockChecks(d));
  return out;
}

// ------------------------------------------------------------ a loose body
// The body's screws clamp a sleeve that is longer than the mount is thick: the play is the same every time, with the
// screws tight. The mount takes a hole for the sleeve, and a recess for a washer and the screw's head.
export const looseBody = (d: Design) => { const f = d.onePiece || d.raid || d.chassis.imported ? null : find(d.chassis, 'bodyMounts'); return on(f) && f.params.loose; };
export const LOOSE_POST = { sleeve: 3.2, hole: 3.5, recess: 5.4, washer: 5, under: 1.8, least: 7.2 };
// How far the body leans to its stop, in degrees: on posts in the middle it tips over their edge, on pairs far less.
export function looseLean(d: Design): number {
  const p = find(d.chassis, 'bodyMounts')!.params, far = Math.max(0, ...p.posts.map((q) => q.side)), arm = far > 0.5 ? 2 * far : p.padD / 2 + LOOSE_POST.washer / 2;
  return (Math.atan(p.floatBy / arm) * 180) / Math.PI;
}
// ------------------------------------------------------------ shock absorbers
export interface ShockParams {
  // The axle can go up shRise and down shDrop in its towers. The spring: wire, outside, free length, coils, or its measured
  // rate. shLoad: the weight on both front wheels, g. shShim: a printed ring on the spring, which lifts the nose.
  shRise: number; shDrop: number; shWire: number; shOD: number; shFree: number; shCoils: number; shRate: number; shLoad: number; shShim: number; shLook: 'plain' | 'coil';
}
export const SADDLE = 0.8;
export const shocksOn = (d: Design) => { const f = d.onePiece || d.raid ? null : find(d.chassis, 'frontAxle'); return on(f) && f.params.mount === 'shock'; };
export const shockRate = (p: FrontAxleParams) => (p.shRate > 0 ? p.shRate : coilRate(p.shWire, p.shOD, p.shCoils));
// The spring as long as it is with the car standing on it.
export const shockRest = (p: FrontAxleParams) => p.shFree - p.shLoad / 2 / Math.max(0.1, shockRate(p));
// The least tower that holds the spring's pocket.
export const towerFor = (p: FrontAxleParams) => r1(Math.ceil((p.shOD + 0.3 + 1.6) * 2) / 2);
export function shockShape(d: Design) {
  const p = find(d.chassis, 'frontAxle')!.params, zc = d.car.clearance + heights(d).frontAxle, hw = p.seat / 2 + p.wall + 0.6, rest = shockRest(p), base = zc + p.shRise + p.seat / 2 + SADDLE, ceiling = zc + p.seat / 2 + SADDLE + rest;
  return { p, zc, hw, rest, base, ceiling, top: ceiling + 1.2, ps: p.capScrew / 2 + 1.6, floor: zc - p.shDrop };
}
// How far the axle can go up before the guide's flange, or the nose, is on the track. The car turns about its rear axle.
export function shockRoom(d: Design) {
  const wb = d.car.wheelbase, g = find(d.chassis, 'guide'), pts = find(d.chassis, 'outline')!.params.points, x0 = Math.min(...pts.map((q) => q[0])), low = find(d.chassis, 'frontAxle')!.params.raise || 0, at = (x: number, z: number) => (Math.max(0, z - (low * (wb - x)) / wb) * wb) / (wb - x);
  const loose = on(g) && (g.params.holds === 'arm' || g.params.holds === 'tongue') ? (g.params.holds === 'arm' ? g.params.hingeRise : 1.5) : 0, z = guideOf(d, g?.params.guide ?? '');
  return { nose: at(x0, d.car.clearance), guide: on(g) ? at(g.params.along, d.car.clearance - (z?.flange ?? 1.5) + loose) : Infinity };
}
function shockChecks(d: Design): Check[] {
  if (!shocksOn(d)) return [];
  const out: Check[] = [], act = { label: 'Go to Shock absorbers', act: 'shocksopen' }, bad = (title: string, text: string, soft = false) => out.push({ ok: false, title, text, act, ...(soft ? { soft } : {}) }), s = shockShape(d), p = s.p, solid = coilSolid(p.shWire, p.shCoils), where = 'Experiments › Shock absorbers';
  if (d.scale !== '1/32' && d.scale !== '1/24') bad('Shock absorbers are for 1/32 and 1/24', 'There is no room for the springs at this scale.');
  if (d.drivetrain.driven === 'front' || d.drivetrain.motorAt === 'front' || (d.drivetrain.driven === 'both' && d.drivetrain.fourBy === 'shaft')) bad('Shock absorbers do not go with gears on the front axle', 'The gears would come apart when the axle moves. Belt drive does work.');
  if (frontEnd(d)) bad('Shock absorbers do not go with the sliding front end', 'Turn one of the two off.');
  if (p.shOD > p.seat - 0.1) bad('The front springs are wider than the slots in their towers', `The spring stands in the bearing’s slot, which is ${p.seat} mm wide: use a spring of at most ${(p.seat - 0.1).toFixed(1)} mm (${where}).`);
  if (p.shShim > p.shDrop + 0.01) bad('The shims are thicker than the axle can drop', `The axle is then on the floor of its slot, and the nose comes up ${p.shDrop} mm at most (${where}).`);
  if (s.rest - p.shRise - p.shShim < solid + 0.05) bad('The front springs are squashed solid before the axle is up', `Pressed flat they are ${solid.toFixed(1)} mm; ${Math.max(0, s.rest - p.shRise - p.shShim).toFixed(1)} mm is left with the axle up${p.shShim > 0 ? ' and the shim in' : ''}. Use longer or stiffer springs, or less travel (${where}).`);
  if (s.rest + p.shDrop > p.shFree + 0.01) bad('The front springs come loose when the axle drops', `With this weight they are pressed in ${(p.shFree - s.rest).toFixed(1)} mm, and the axle drops ${p.shDrop} mm. Less drop, or softer springs (${where}).`, true);
  if (s.rest < p.shRise + 1) bad('The front springs are too weak for this car', `It would sink ${(p.shFree - s.rest).toFixed(1)} mm on them (${where}).`);
  if (p.spread < p.bThick + 1) bad('The front towers run into each other', `Put them further apart (${where}).`);
  if (p.bThick < p.shOD + 0.3 + 1.59) bad('The front towers are too thin for their springs', `A spring of ${p.shOD} mm needs a tower of at least ${towerFor(p)} mm across (${where}).`);
  const room = shockRoom(d), least = Math.min(room.nose - 0.3, room.guide);
  if (p.shRise > room.nose - 0.3) bad('The nose touches the track before the front axle is all the way up', `It can go up ${Math.max(0, room.nose - 0.3).toFixed(1)} mm at most: the nose sinks further than the axle (${where}).`);
  else if (p.shRise > room.guide + 0.05) out.push({ ok: true, title: `The guide carries the nose after ${room.guide.toFixed(1)} mm`, text: `The front axle can go up ${p.shRise} mm, but the guide’s flange is on the track before that. A drop arm or a sprung tongue lets it go on.` });
  if (s.top > d.car.front.tyreD + 0.3) bad('The front towers stand higher than the tyres', `They reach ${s.top.toFixed(1)} mm, the tyres ${d.car.front.tyreD} mm: look whether your body has room. Shorter springs make them lower (${where}).`, true);
  if (least > 0 && d.drivetrain.driven === 'both') out.push({ ok: true, title: 'The belt pulls the front axle against its towers', text: 'It moves a little stiffer than without four-wheel drive. A drop of oil on the bearings helps.' });
  return out;
}
// Switching to shock absorbers takes over the travel of a loose bar and makes the towers wide enough. What it changes is
// remembered while the app runs, so switching back gives the front axle as it was. was: its settings before the switch.
const before = new Map<string, FrontAxleParams>();
const TAKEN = ['independent', 'tube', 'camber', 'form', 'flange', 'brace', 'wall', 'bThick', 'spread', 'seat', 'holder', 'along'] as const;
// The body mounts as they were before steering moved them, and as it left them.
const mounts = new Map<string, { was: string; now: string }>();
export function toShocks(d: Design, was?: FrontAxleParams) {
  const f = find(d.chassis, 'frontAxle')!, p = f.params, big = d.scale === '1/24', old = was ?? structuredClone(p), again = before.has(f.id);
  if (old.mount !== 'shock' && old.mount !== 'steer') before.set(f.id, structuredClone(old));
  if (!again && old.mount === 'bar' && old.capTravel > 0) p.shRise = old.capTravel;
  p.mount = 'shock';
  Object.assign(p, { independent: false, tube: false, camber: 0, form: 'straight', flange: false, brace: false, wall: Math.max(1.2, Math.min(1.5, p.wall)) });
  p.shRise = Math.min(p.shRise, Math.max(0.3, Math.floor((shockRoom(d).nose - 0.35) * 10) / 10));
  p.shLoad = p.shLoad || (big ? 60 : 25);
  p.bThick = Math.max(p.bThick, towerFor(p));
  // Clear of a belt's pulley on the front axle.
  const belt = beltLayout(d);
  if (belt) p.spread = Math.min(p.spread, Math.floor(20 * (Math.abs(belt.y) - belt.b.pulleyW / 2 - belt.b.room - 0.35 - p.bThick / 2)) / 10);
  if (p.spread / 2 + p.bThick / 2 > d.car.front.inOut - d.car.front.tyreW / 2 - 0.5) p.spread = r1(2 * (d.car.front.inOut - d.car.front.tyreW / 2 - 0.5 - p.bThick / 2));
}
// Switching to steering: the same, and the linkage that suits this car.
export function toSteer(d: Design, was?: FrontAxleParams) {
  const f = find(d.chassis, 'frontAxle')!, old = was ?? structuredClone(f.params);
  if (old.mount !== 'shock' && old.mount !== 'steer') before.set(f.id, structuredClone(old));
  Object.assign(f.params, { mount: 'steer', independent: false, tube: false, camber: 0, along: 0 });
  fitSteer(d, true);
  const m = find(d.chassis, 'bodyMounts'), had = JSON.stringify(m?.params.posts), moved = postsOffRods(d);
  if (m && moved) mounts.set(f.id, { was: had, now: JSON.stringify(m.params.posts) });
  return moved;
}
// Back to another mount: the one it had, or the one chosen.
export function fromShocks(d: Design, mount?: FrontAxleParams['mount']) {
  const f = find(d.chassis, 'frontAxle')!, p = f.params, old = before.get(f.id);
  const m = find(d.chassis, 'bodyMounts'), kept = mounts.get(f.id);
  if (m && kept && p.mount !== 'shock' && JSON.stringify(m.params.posts) === kept.now) m.params.posts = JSON.parse(kept.was);
  mounts.delete(f.id);
  if (old) for (const k of TAKEN) (p as unknown as Record<string, unknown>)[k] = old[k];
  p.mount = mount ?? (old ? old.mount : p.capTravel > 0 ? 'bar' : d.scale === '1/24' ? 'bearing' : 'bracket');
}
