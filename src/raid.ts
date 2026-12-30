// The raid chassis: two upright side plates on a floor. Each axle runs in upright slots in the plates, pushed down by
// leaning shock absorbers that hang on arms; a shaft in the middle, driven by the motor, turns both axles by belts.
// Where the sizes come from (shops, rulebooks, photos) and how it was tried: docs/rear-shocks-plan.md.
// The solids: geometry/raid-solids.ts.
import { MXL, pitchD } from './drive.ts';
import { motorOf, gearOf, guideOf, meshCentre, motorScrews, gearsFor, type Check, type Design, type PartsLayout } from './model.ts';

/** One axle in its slots: how far it goes up and down from where the car stands, the bearing's outside, its play, and the slot's lean. */
export interface RaidAxle { up: number; down: number; seat: number; play: number; lean: number }
/** The shock absorbers of one axle. len: between its ends, at its longest; travel: how much shorter it gets; stand: the
 * part of that travel used with the car standing (0 to 1); side: its middle, from the plate's inner face. */
export interface RaidShocks {
  kind: 'two' | 'one' | 'none'; make: 'bought' | 'printed';
  len: number; travel: number; stand: number; lean: number; side: number; pin: number; springD: number; rate: number; load: number;
  rod: number; eyeW: number; eyeWall: number; capD: number; capL: number; offset: number;
}
export interface RaidPost { along: number; side: number; h: number }
export interface Raid {
  drive: 'both' | 'rear';
  guide: string; // the guide in the arm, from the library
  motor: { play: number; back: number; up: number; side: number; wall: number; screws: boolean; bar: boolean; barW: number; barT: number; barRoom: number };
  shaft: { d: number; seat: number; gearGap: number; gearW: number; pinionW: number };
  belts: { pitch: number; midRear: number; rear: number; midFront: number; front: number; pulleyW: number; flange: number; beltW: number; beltT: number; air: number; swap: boolean; rearTeeth: number; frontTeeth: number };
  plates: { inside: number; t: number; over: number; ahead: number; behind: number; high: number; armW: number; round: number; windows: number; winH: number; winEdge: number; separate: boolean; screw: number; hole: number };
  floor: { t: number; windows: number; edge: number; room: number };
  blocks: { at: number[]; auto: boolean; len: number; w: number; h: number };
  front: RaidAxle; rear: RaidAxle; fs: RaidShocks; rs: RaidShocks;
  arm: { on: boolean; guide: number; hinge: number; hingeUp: number; w: number; t: number; pin: number; room: number; drop: number; tail: number; wall: number; bossH: number; hook: number };
  body: { posts: RaidPost[]; mirror: boolean; d: number; hole: number; t: number };
  /** Only for the eye, never saved: how each axle stands now. at: up from standing, one: one end up and the other down (-1 to 1). */
  pose?: { front: { at: number; one: number }; rear: { at: number; one: number } };
}
/** Shocks as they are sold (Mitoos: STD and PRO, EVO, MINI). */
export const SHOCKS: Record<string, { name: string; len: number; travel: number; pin: number }> = {
  long: { name: 'Long · 27 mm, 9.5 of travel', len: 27, travel: 9.5, pin: 3 },
  mid: { name: 'Middle · 21.5 mm, 9.5 of travel', len: 21.5, travel: 9.5, pin: 3 },
  short: { name: 'Short · 19 mm, 6 of travel', len: 19, travel: 6, pin: 2.5 },
};
export type RaidStart = 'raid94' | 'raid107';
export const RAIDS: Record<RaidStart, { scale: '1/32' | '1/24'; name: string; wheelbase: number; tyreD: number; tyreW: number; wide: number; clearance: number; up: number; down: number; motor: string }> = {
  raid94: { scale: '1/32', name: 'Raid 1/32', wheelbase: 94, tyreD: 27, tyreW: 10, wide: 70, clearance: 5, up: 3.5, down: 4, motor: 'fc130' },
  raid107: { scale: '1/24', name: 'Raid truck / 1:24', wheelbase: 107, tyreD: 30, tyreW: 11, wide: 75, clearance: 6.4, up: 4, down: 4, motor: 'fk180' },
};
export const isRaid = (v: unknown): v is RaidStart => typeof v === 'string' && Object.hasOwn(RAIDS, v);

const D2R = Math.PI / 180, r1 = (v: number) => Math.round(v * 10) / 10;
const shocks = (load: number): RaidShocks => ({ kind: 'two', make: 'bought', len: 27, travel: 9.5, stand: 0.5, lean: 35, side: 3, pin: 3, springD: 4.4, rate: 0, load, rod: 1.5, eyeW: 2.4, eyeWall: 1.2, capD: 4.4, capL: 8, offset: 3.4 });
export function newRaidParts(id: RaidStart = 'raid94'): Raid {
  const s = RAIDS[id], axle = (): RaidAxle => ({ up: s.up, down: s.down, seat: 4.75, play: 0.15, lean: 0 });
  return {
    drive: 'both', guide: 'slotit',
    motor: { play: 0.2, back: 3.4, up: 0, side: 0, wall: 2, screws: true, bar: true, barW: 6, barT: 4, barRoom: 0.3 },
    shaft: { d: 2.38, seat: 4.75, gearGap: 0.5, gearW: 2.5, pinionW: 3 },
    belts: { pitch: MXL, midRear: 16, rear: 16, midFront: 16, front: 16, pulleyW: 4.85, flange: 0.8, beltW: 2.3, beltT: 1.2, air: 0, swap: false, rearTeeth: 0, frontTeeth: 0 },
    plates: { inside: 0, t: 2.5, over: 2, ahead: 5.5, behind: 11.5, high: 0, armW: 7, round: 1.5, windows: 4, winH: 5, winEdge: 3, separate: true, screw: 1.6, hole: 2.2 },
    floor: { t: 1.4, windows: 0, edge: 3, room: 0.3 },
    blocks: { at: [], auto: true, len: 6, w: 4, h: 6 },
    front: axle(), rear: axle(), fs: shocks(45), rs: shocks(50),
    arm: { on: true, guide: -20, hinge: 30, hingeUp: 1.2, w: 7, t: 2.4, pin: 2, room: 0.4, drop: 9, tail: 7, wall: 1.6, bossH: 5, hook: 1.2 },
    body: { posts: [{ along: 26, side: 18, h: 24 }, { along: r1(s.wheelbase - 26), side: 18, h: 24 }], mirror: true, d: 6, hole: 2.2, t: 2.5 },
  };
}

// ------------------------------------------------------------ from a file: every number in range
type Range = [number, number];
const AXLE: Record<keyof RaidAxle, Range> = { up: [0, 12], down: [0, 12], seat: [2.4, 10], play: [0, 1], lean: [-40, 40] };
const SHOCK: Partial<Record<keyof RaidShocks, Range>> = { len: [8, 50], travel: [0.5, 30], stand: [0.05, 0.95], lean: [-60, 60], side: [1, 20], pin: [1, 6], springD: [2, 10], rate: [0, 500], load: [2, 500], rod: [0.8, 4], eyeW: [1, 8], eyeWall: [0.6, 5], capD: [2.5, 12], capL: [2, 20], offset: [0, 10] };
const RANGES: Record<string, Record<string, Range>> = {
  motor: { play: [0, 2], back: [1, 60], up: [-10, 10], side: [-15, 15], wall: [0.8, 8], barW: [2, 20], barT: [2, 12], barRoom: [0, 5] },
  shaft: { d: [1, 5], seat: [1.2, 10], gearGap: [0.1, 8], gearW: [0.5, 10], pinionW: [0.5, 10] },
  belts: { pitch: [0.3, 5], midRear: [8, 60], rear: [8, 60], midFront: [8, 60], front: [8, 60], pulleyW: [1, 12], flange: [0, 4], beltW: [0.5, 10], beltT: [0.3, 4], air: [0, 10], rearTeeth: [0, 300], frontTeeth: [0, 300] },
  plates: { inside: [0, 90], t: [0.8, 10], over: [0.6, 15], ahead: [3, 40], behind: [3, 40], high: [0, 30], armW: [3, 20], round: [0, 8], windows: [0, 16], winH: [1, 25], winEdge: [1, 12], screw: [0.8, 4], hole: [1, 5] },
  floor: { t: [0.6, 6], windows: [0, 12], edge: [1, 15], room: [0, 3] },
  blocks: { len: [2, 20], w: [2, 15], h: [2, 15] },
  arm: { guide: [-80, 0], hinge: [2, 90], hingeUp: [-1, 8], w: [2, 25], t: [0.8, 8], pin: [0.8, 5], room: [0.1, 3], drop: [0, 40], tail: [0, 30], wall: [0.6, 6], bossH: [1, 20], hook: [0, 4] },
  body: { d: [2, 15], hole: [0.8, 6], t: [0.8, 8] },
};
const WHOLE = new Set(['midRear', 'rear', 'midFront', 'front', 'rearTeeth', 'frontTeeth', 'windows']);
const num = (v: unknown, dv: number, [lo, hi]: Range, whole = false) => { const n = typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : dv; return whole ? Math.round(n) : n; };
export function cleanRaid(raw: any): Raid {
  const p = newRaidParts(), q = raw && typeof raw === 'object' ? raw : {};
  const take = (to: Record<string, unknown>, from: any, ranges: Record<string, Range | undefined>) => { from = from && typeof from === 'object' ? from : {}; for (const [k, r] of Object.entries(ranges)) if (r) to[k] = num(from[k], to[k] as number, r, WHOLE.has(k) && typeof to[k] === 'number' && !('seat' in to)); for (const k of Object.keys(to)) if (typeof to[k] === 'boolean' && typeof from[k] === 'boolean') to[k] = from[k]; };
  p.drive = q.drive === 'rear' ? 'rear' : 'both';
  if (typeof q.guide === 'string' && q.guide.length < 80) p.guide = q.guide;
  for (const [k, r] of Object.entries(RANGES)) take((p as any)[k], q[k], r);
  for (const k of ['front', 'rear'] as const) take(p[k] as any, q[k], AXLE);
  for (const k of ['fs', 'rs'] as const) {
    take(p[k] as any, q[k], SHOCK as Record<string, Range>);
    if (['two', 'one', 'none'].includes(q[k]?.kind)) p[k].kind = q[k].kind;
    if (q[k]?.make === 'printed') p[k].make = 'printed';
  }
  if (Array.isArray(q.blocks?.at)) p.blocks.at = q.blocks.at.filter((v: unknown) => typeof v === 'number' && Number.isFinite(v)).slice(0, 12).map((v: number) => Math.min(300, Math.max(-60, v)));
  if (Array.isArray(q.body?.posts)) p.body.posts = q.body.posts.filter((v: unknown) => v && typeof v === 'object').slice(0, 12).map((v: any) => ({ along: num(v.along, 30, [-60, 300]), side: num(v.side, 18, [-60, 60]), h: num(v.h, 24, [2, 80]) }));
  return p;
}

// ------------------------------------------------------------ the layout
export type RaidEnd = 'front' | 'rear';
export interface RaidLayout {
  p: Raid; wb: number; along: boolean; s: 1 | -1; ar: number;
  zf: number; zr: number; zm: number; zl: number; // the front and rear axle, the motor and the middle shaft over the track
  mx: number; my: number; lx: number; half: number;
  yi: [number, number]; yo: [number, number]; mid: number; between: number; // the plates' inner and outer faces (+y, -y), their middle, and how far apart they are
  sr: 1 | -1; pr: number; pf: number; pmr: number; pmf: number; // the side of the rear belt; the pulleys' pitch radii
  yr: number; yf: number; // the middle of the rear and the front belt's pulleys, across the car
  gy: number; gr: number; py: number; reach: number; // the gear on the middle shaft, the pinion, and how much motor shaft it asks for
  x0: number; x1: number; floor: number; top: number; roof: Record<RaidEnd, number>;
  arm: Record<RaidEnd, { x: number; z: number; rest: number }>; // the shocks' top pins, and their length with the car standing
  tilt: Record<RaidEnd, number>; blocks: number[]; barZ: number; barX: number; barAt: number[]; barW: number;
  belt: Record<RaidEnd, { teeth: number; need: number; far: number; rest: number; slack: number; c: number }>;
  hinge: { x: number; z: number; gx: number; gz: number; len: number }; low: { floor: number; gear: number; motor: number; pulley: number };
}
export const zAxle = (d: Design, end: RaidEnd) => d.car[end].tyreD / 2;
export function raidLayout(d: Design): RaidLayout {
  const p = d.raid!, m = motorOf(d), g = gearOf(d), wb = d.car.wheelbase, along = d.drivetrain.layout === 'inline', s = d.drivetrain.drives === 'left' ? -1 : 1, ar = d.car.axleD / 2;
  const zf = zAxle(d, 'front'), zr = zAxle(d, 'rear'), zm = zr + p.motor.up, half = m.length / 2, t = p.plates.t;
  const inside = p.plates.inside > 0 ? p.plates.inside : along ? m.width + 2 * p.motor.play : m.length + 2 * p.motor.play;
  const mid = p.motor.side * s, my = mid, yi: [number, number] = [mid + inside / 2, mid - inside / 2], yo: [number, number] = [yi[0] + t, yi[1] - t], between = inside + t;
  const mx = along ? wb - p.motor.back - m.endL - half : wb - p.motor.back - m.width / 2;
  const lx = along ? mx - half - d.drivetrain.faceGap : mx - meshCentre(g, 'sidewinder'), zl = along ? zm - d.drivetrain.offset : zm;
  const tilt = { front: Math.atan((p.front.up + p.front.down) / between) / D2R, rear: Math.atan((p.rear.up + p.rear.down) / between) / D2R };
  const b = p.belts, R = (n: number) => pitchD(n, b.pitch) / 2, pr = R(b.rear), pf = R(b.front), pmr = R(b.midRear), pmf = R(b.midFront);
  // The rear belt runs on the gear's side with the motor across (its shaft goes through the loop); the front one on the other.
  const sr = (along && b.swap ? -s : s) as 1 | -1, face = (side: number) => (side > 0 ? yo[0] : -yo[1]);
  // A pulley that tilts with its axle leans towards the plate and is pulled in a little too.
  const air = (end: RaidEnd, r: number) => { const a = tilt[end] * D2R, f = inside / 2 + t; return b.air > 0 ? b.air : (f + 0.3 + (r + b.flange) * Math.sin(a)) / Math.cos(a) - f; };
  const past = along ? 0 : p.shaft.gearGap + Math.max(p.shaft.gearW, p.shaft.pinionW) + 0.5;
  const yr = sr * (face(sr) + Math.max(air('rear', pr), past) + b.pulleyW / 2), yf = -sr * (face(-sr) + air('front', pf) + b.pulleyW / 2);
  const gy = along ? s * (g.pinionD / 2 + 1.9) : s * (face(s) + p.shaft.gearGap + p.shaft.gearW / 2), py = s * (face(s) + p.shaft.gearGap + p.shaft.pinionW / 2);
  const roof = { front: zf + p.front.up + p.front.seat / 2 + p.front.play + p.plates.over, rear: zr + p.rear.up + p.rear.seat / 2 + p.rear.play + p.plates.over };
  const hang = (end: RaidEnd, x: number, z: number) => { const q = end === 'front' ? p.fs : p.rs, rest = q.len - q.travel * q.stand, a = q.lean * D2R; return { x: x + rest * Math.sin(a), z: z + rest * Math.cos(a), rest }; };
  const top = Math.max(roof.front, roof.rear) + p.plates.high;
  // The belts, as long as the farthest place of their axle asks.
  const belt = (end: RaidEnd) => {
    const q = p[end], x = end === 'front' ? 0 : wb, z = end === 'front' ? zf : zr, y = end === 'front' ? yf : yr, a = end === 'front' ? pmf : pmr, c2 = end === 'front' ? pf : pr, set = end === 'front' ? b.frontTeeth : b.rearTeeth, sl = Math.tan(q.lean * D2R);
    const at = (u: number) => Math.hypot(lx - x - u * sl, zl - z - u), f = Math.abs(y - mid) / (between / 2), c0 = (q.up - q.down) / 2, h = ((q.up + q.down) / 2) * f;
    const far = Math.max(at(-q.down), at(q.up), at(c0 + h), at(c0 - h), at(0)), long = (c: number) => { const r = Math.abs(a - c2), w = c > r ? Math.asin(r / c) : 0; return 2 * Math.sqrt(Math.max(0, c * c - r * r)) + Math.PI * (a + c2) + 2 * r * w; };
    const need = long(far) / b.pitch, teeth = set > 0 ? set : Math.ceil(need - 0.05), rest = long(at(0));
    return { teeth, need, far, rest, slack: teeth * b.pitch - rest, c: at(0) };
  };
  const guide = guideOf(d, p.guide), gz = Math.max(0.5, guide?.flange ?? 1.5), hz = d.car.clearance + p.floor.t + p.arm.hingeUp;
  // How far each place of the car sinks with both axles all the way up.
  const sink = (x: number) => p.front.up + ((p.rear.up - p.front.up) * x) / wb, gr = g.gearD / 2;
  const blocks = p.blocks.auto ? [r1(Math.max(8, p.front.seat / 2 + 6.5)), r1(lx - (along ? gr + 5 : 10)), r1(wb + p.plates.behind - p.blocks.len / 2 - 0.4)] : p.blocks.at;
  // With the motor across, its openings run up to the top of the plates: the bar's screws go beside them.
  const ear = Math.max(p.plates.screw + 3, p.plates.hole + 2.6) / 2 + 0.6, off = Math.max(m.bossD, m.endD) / 2 + 0.4 + ear, bar = along ? { barAt: [mx], barW: p.motor.barW } : { barAt: [mx - off, mx + off], barW: Math.max(p.motor.barW, 2 * off + p.plates.screw + 3) };
  return {
    p, wb, along, s, ar, zf, zr, zm, zl, mx, my, lx, half, yi, yo, mid, between, sr, pr, pf, pmr, pmf, yr, yf, gy, gr, py,
    reach: along ? d.drivetrain.faceGap - gr + 5 : t + p.motor.play + p.shaft.gearGap + p.shaft.pinionW,
    x0: -p.plates.ahead, x1: wb + p.plates.behind, floor: d.car.clearance, top, roof,
    arm: { front: hang('front', 0, zf), rear: hang('rear', wb, zr) }, tilt, blocks, barX: mx, ...bar, barZ: zm + m.height / 2 + p.motor.barRoom,
    belt: { front: belt('front'), rear: belt('rear') }, hinge: { x: p.arm.hinge, z: hz, gx: p.arm.guide, gz, len: p.arm.hinge - p.arm.guide },
    low: {
      floor: d.car.clearance - Math.max(sink(-p.plates.ahead), sink(wb + p.plates.behind)), gear: zl - gr - Math.max(sink(lx - gr / 2), sink(lx + gr / 2)), motor: zm - m.height / 2 - Math.max(sink(mx - (along ? half : m.width / 2)), sink(mx + (along ? half : m.width / 2))),
      pulley: zl - Math.max(pmr, p.drive === 'both' ? pmf : 0) - b.flange - sink(lx),
    },
  };
}
// How far an end of the axle stands from where it is with the car standing: the axle's middle, and its tilt in degrees.
export function raidPose(L: RaidLayout, end: RaidEnd, at: number, one: number) {
  const q = L.p[end], half = (q.up + q.down) / 2, one2 = Math.max(-1, Math.min(1, one)), mid = Math.max(-q.down, Math.min(q.up, at)) * (1 - Math.abs(one2)) + ((q.up - q.down) / 2) * Math.abs(one2);
  return { t: mid, tilt: Math.atan((2 * half * one2) / L.between) / D2R };
}
// The spring that holds the car where it is drawn: grams for each millimetre of the spring.
export const springFor = (q: RaidShocks) => (q.load * (q.kind === 'one' ? 2 : 1)) / Math.cos(q.lean * D2R) / Math.max(0.2, q.travel * q.stand);
// How far the spring lets the axle go from there: up (+) when it is weaker than that.
export function raidSink(q: RaidShocks) {
  if (!(q.rate > 0)) return 0;
  const a = Math.cos(q.lean * D2R);
  return ((q.load * (q.kind === 'one' ? 2 : 1)) / a / q.rate - q.travel * q.stand) / a;
}
// The shock's length with the axle at (dx, dz) from standing.
export const shockAt = (L: RaidLayout, end: RaidEnd, u: number) => { const k = L.arm[end], x = end === 'front' ? 0 : L.wb, z = end === 'front' ? L.zf : L.zr; return Math.hypot(k.x - x - u * Math.tan(L.p[end].lean * D2R), k.z - z - u); };
// How far the car leans in a corner of half a g with these shocks, before the slots stop it: both axles together, in degrees.
export function raidLean(d: Design) {
  const L = raidLayout(d), stiff = (['front', 'rear'] as const).reduce((sum, end) => { const q = end === 'front' ? L.p.fs : L.p.rs; if (q.kind !== 'two') return sum; const y = L.between / 2 - L.p.plates.t / 2 - q.side, k = (q.rate > 0 ? q.rate : springFor(q)) * Math.cos(q.lean * D2R) ** 2; return sum + 2 * k * y * y; }, 0);
  const load = 1.5 * (L.p.fs.load + L.p.rs.load), up = 8; // the body's middle is taken 8 mm over the axles
  return stiff - load * up > 1 ? Math.min(Math.atan((0.5 * load * up) / (stiff - load * up)) / D2R, Math.min(L.tilt.front, L.tilt.rear) / 2) : Math.min(L.tilt.front, L.tilt.rear) / 2;
}

// ------------------------------------------------------------ what is in the car, for the drawings
export function raidParts(d: Design): PartsLayout {
  const L = raidLayout(d), p = L.p, m = motorOf(d), g = gearOf(d), wheels: PartsLayout['wheels'] = [], axles: PartsLayout['axles'] = [], bushes: PartsLayout['bushes'] = [], discs: NonNullable<PartsLayout['discs']> = [];
  for (const end of ['front', 'rear'] as const) {
    const w = d.car[end], q = raidPose(L, end, p.pose?.[end].at ?? 0, p.pose?.[end].one ?? 0), x = (end === 'front' ? 0 : L.wb) + q.t * Math.tan(p[end].lean * D2R), z = (end === 'front' ? L.zf : L.zr) + q.t, lean = q.tilt ? { tilt: q.tilt, py: L.mid, pz: z } : {};
    for (const s of [1, -1]) wheels.push({ x, y: s * w.inOut, z, d: w.tyreD, w: w.tyreW, ...lean });
    axles.push({ x, z, half: w.inOut + w.tyreW / 2, d: d.car.axleD, ...(q.tilt ? { lean: q.tilt, py: L.mid } : {}) });
    for (const i of [0, 1]) bushes.push({ x, y: (L.yi[i] + L.yo[i]) / 2, z, d: p[end].seat, w: p.plates.t, ...lean });
    if (end === 'rear' || p.drive === 'both') discs.push({ x, y: end === 'front' ? L.yf : L.yr, z, d: 2 * ((end === 'front' ? L.pf : L.pr) + p.belts.flange), w: p.belts.pulleyW, ...lean });
  }
  discs.push({ x: L.lx, y: L.yr, z: L.zl, d: 2 * (L.pmr + p.belts.flange), w: p.belts.pulleyW });
  if (p.drive === 'both') discs.push({ x: L.lx, y: L.yf, z: L.zl, d: 2 * (L.pmf + p.belts.flange), w: p.belts.pulleyW });
  const out = Math.max(Math.abs(L.yr), p.drive === 'both' ? Math.abs(L.yf) : L.yo[0]) + p.belts.pulleyW / 2;
  axles.push({ x: L.lx, z: L.zl, half: out, d: p.shaft.d });
  for (const i of [0, 1]) bushes.push({ x: L.lx, y: (L.yi[i] + L.yo[i]) / 2, z: L.zl, d: p.shaft.seat, w: p.plates.t });
  const tip = L.half + m.shaftOut, ang = L.along ? 180 : L.s > 0 ? 90 : -90, ux = Math.cos(ang * D2R), uy = Math.sin(ang * D2R), reach = L.along ? L.half + Math.min(m.shaftOut - 1.5, d.drivetrain.faceGap - 5) : Math.abs(L.py - L.my);
  return {
    wheels, axles, bushes, discs, gearBoss: null, tabs: [], rods: [],
    motor: { x: L.mx, y: L.my, angle: ang, z: L.zm, length: m.length, width: m.width, height: m.height },
    shaft: { x0: L.mx, y0: L.my, x1: L.mx + ux * tip, y1: L.my + uy * tip, z: L.zm, d: m.shaftD },
    pinion: { x: L.mx + ux * reach, y: L.my + uy * reach, z: L.zm, angle: ang, d: g.pinionD, length: L.along ? 5 : p.shaft.pinionW },
    gear: { x: L.lx, y: L.gy, z: L.zl, d: g.gearD, width: L.along ? 4 : p.shaft.gearW },
    guide: p.arm.on ? { x: p.arm.guide, y: 0, length: guideOf(d, p.guide)?.bladeL ?? 21 } : null,
  };
}

// ------------------------------------------------------------ what Final check says about the settings
export function raidChecks(d: Design): Check[] {
  const out: Check[] = [], L = raidLayout(d), p = L.p, m = motorOf(d), f1 = (v: number) => v.toFixed(1);
  const bad = (title: string, text: string, tool: string, soft = false) => out.push({ ok: false, title, text, act: { label: 'Go there', act: `raid-${tool}` }, ...(soft ? { soft } : {}) }), good = (title: string, text: string) => out.push({ ok: true, title, text });
  for (const end of ['front', 'rear'] as const) {
    const q = p[end], sh = end === 'front' ? p.fs : p.rs, z = end === 'front' ? L.zf : L.zr, under = z - q.down - q.seat / 2 - q.play - L.floor, tool = 'axles';
    if (q.up + q.down < 0.2) bad(`The ${end} axle cannot move`, 'Give it some travel up or down.', tool, true);
    if (under < 1) bad(`Too little plate under the ${end} slots`, `${f1(Math.max(0, under))} mm is left. Less travel down, a smaller bearing, bigger tyres or less clearance.`, tool);
    if (q.seat < d.car.axleD + 0.6) bad(`The ${end} bearings are too small for the axle`, `The axle is ${d.car.axleD} mm, the bearing ${q.seat} mm outside.`, tool);
    if (sh.kind !== 'none') {
      const a = shockAt(L, end, q.up), b2 = shockAt(L, end, -q.down), lo = sh.len - sh.travel, hi = sh.len;
      if (Math.min(a, b2) < lo - 0.05) bad(`The ${end} shocks are pressed flat before the axle is all the way up`, `They would have to be ${f1(Math.min(a, b2))} mm long, and they go to ${f1(lo)}. Less travel up, a longer shock, or let the car stand higher on them.`, 'shocks');
      if (Math.max(a, b2) > hi + 0.05) bad(`The ${end} shocks are too short for the drop`, `They would have to be ${f1(Math.max(a, b2))} mm long, and they are ${f1(hi)} at most. Less travel down, or let the car stand lower on them.`, 'shocks');
      if (sh.side < Math.max(sh.springD, sh.capD) / 2 + 0.3) bad(`The ${end} shocks rub on the plates`, `Put them at least ${f1(Math.max(sh.springD, sh.capD) / 2 + 0.3)} mm from the plate.`, 'shocks');
      if (sh.kind === 'two' && (L.yi[0] - L.yi[1]) / 2 - sh.side < Math.max(sh.springD, sh.capD) / 2 + 0.2) bad(`The two ${end} shocks touch each other`, 'Put them nearer the plates, or use one in the middle.', 'shocks');
      const want = springFor(sh);
      if (sh.rate > 0) {
        const sink = raidSink(sh);
        if (sink > q.up - 0.5) bad(`The ${end} springs are too weak`, `The car sinks ${f1(sink)} mm on them: hardly any travel is left. About ${want.toFixed(0)} g per mm suits this car.`, 'shocks');
        else if (sink < -q.down + 0.3) bad(`The ${end} springs are too strong`, `The axle hangs at the bottom of its slots. About ${want.toFixed(0)} g per mm suits this car.`, 'shocks', true);
        else good(`The ${end} springs suit the car`, `It stands ${Math.abs(sink) < 0.15 ? 'as drawn' : `${f1(Math.abs(sink))} mm ${sink > 0 ? 'lower' : 'higher'} than drawn`}.`);
      } else good(`The ${end} springs: about ${want.toFixed(0)} g per mm`, `That holds ${sh.load} g on each wheel where the car is drawn.`);
      if (L.arm[end].z + p.plates.armW / 2 > d.car[end].tyreD + 12) bad(`The ${end} arms stand high`, `They reach ${f1(L.arm[end].z + p.plates.armW / 2)} mm over the track, the tyre ${d.car[end].tyreD}. Look whether your body has room, or use shorter shocks.`, 'shocks', true);
      if (p.plates.armW < sh.pin + 2) bad(`The ${end} arms are too narrow for the shocks' pin`, `At least ${f1(sh.pin + 2)} mm.`, 'plates');
      if (sh.make === 'printed' && sh.offset < sh.pin / 2 + sh.rod / 2 + 0.6) bad(`The ${end} shocks' rod runs into their pin`, `Put the pin at least ${f1(sh.pin / 2 + sh.rod / 2 + 0.6)} mm beside the rod.`, 'shocks');
    }
    if (Math.abs(L.lx - (end === 'front' ? 0 : L.wb)) < (q.seat + p.shaft.seat) / 2 + 2) bad(`The middle shaft is too close to the ${end} axle`, 'Move the motor.', 'motor');
    const inner = d.car[end].inOut - d.car[end].tyreW / 2, used = end === 'rear' || p.drive === 'both', y = Math.abs(end === 'front' ? L.yf : L.yr) + p.belts.pulleyW / 2;
    if (used && y > inner - 0.2) bad(`The ${end} pulley runs into the tyre`, `It ends ${f1(y)} mm from the middle and the tyre starts at ${f1(inner)}. Set the wheels further apart, or use thinner plates or a narrower pulley.`, 'belts');
    else if (Math.max(L.yo[0], -L.yo[1]) > inner - 0.3) bad(`The plates run into the ${end} tyres`, 'Set the wheels further apart, or the plates closer together.', 'plates');
  }
  // What is left over the track with both axles all the way up.
  const names = { floor: 'floor', gear: L.along ? 'crown gear' : 'gear', motor: 'motor', pulley: 'middle shaft’s pulley' };
  const worst = (Object.entries(L.low) as [keyof typeof names, number][]).sort((a, b2) => a[1] - b2[1])[0];
  if (worst[1] < 0.3) bad(`The ${names[worst[0]]} reaches the track`, `With both axles all the way up it is ${worst[1] < 0 ? `${f1(-worst[1])} mm in the track` : `only ${f1(worst[1])} mm over it`}. Less travel up, more clearance, ${worst[0] === 'gear' ? 'a smaller gear, ' : worst[0] === 'pulley' ? 'a smaller pulley, ' : ''}or bigger tyres.`, 'axles');
  else good(`${f1(worst[1])} mm is left over the track at full travel`, `The ${names[worst[0]]} is the lowest.`);
  // The motor, its shaft and the gears.
  if (L.along) {
    if (m.shaftOut < d.drivetrain.faceGap - L.gr + 1) bad('The motor’s shaft does not reach the crown gear', `Bring the crown closer (${f1(d.drivetrain.faceGap)} mm from the motor now), or use a longer shaft.`, 'motor');
    if (L.zl - L.gr < L.floor - 0.05) bad('The crown gear hangs below the floor', `By ${f1(L.floor - L.zl + L.gr)} mm. It is the lowest part then.`, 'motor', true);
    if (Math.abs(L.gy) + 2 > (L.yi[0] - L.yi[1]) / 2 - 0.3) bad('The crown gear runs into a plate', 'Set the plates further apart.', 'plates');
  } else {
    if (m.shaftOut < L.reach - 0.6) bad('The motor’s shaft is too short for the plate and the pinion', `It needs about ${f1(L.reach)} mm and sticks out ${f1(m.shaftOut)}.`, 'motor');
    if (L.mx - L.lx < m.width / 2 + p.shaft.d / 2 + 0.09) bad('The middle shaft runs into the motor', `These gears put it ${f1(L.mx - L.lx)} mm from the motor’s middle, and it needs ${f1(m.width / 2 + p.shaft.d / 2 + 0.1)}. Use a bigger gear set, such as 32 / 12.`, 'motor');
    if (L.mx - L.lx < (m.bossD + p.shaft.seat) / 2 + 1) bad('The motor’s opening and the middle shaft’s bearing run into each other', 'Use a bigger gear set, or a smaller bearing on the middle shaft.', 'motor', true);
  }
  if (p.motor.back < p.rear.seat / 2 + 0.3) bad('The motor runs into the rear axle', `Give it at least ${f1(p.rear.seat / 2 + 0.3)} mm.`, 'motor');
  // The belts.
  for (const end of ['rear', 'front'] as const) {
    if (end === 'front' && p.drive === 'rear') continue;
    const b = L.belt[end];
    if (b.teeth < b.need - 0.15) bad(`The ${end} belt is too short`, `${b.teeth} teeth, and the axle asks for ${Math.ceil(b.need)} at the end of its travel: the belt would stop it.`, 'belts');
    else if (b.slack > 4.5) bad(`The ${end} belt hangs loose`, `${b.teeth} teeth leave ${f1(b.slack)} mm of slack with the car standing. It may jump a tooth.`, 'belts', true);
    else good(`The ${end} belt: ${b.teeth} teeth`, `${f1(b.teeth * p.belts.pitch)} mm, with ${f1(b.slack)} mm of slack where the car stands and none at the end of the travel.`);
    if (b.teeth < 40 || b.teeth > 100) bad(`A belt of ${b.teeth} teeth is hard to find`, 'Belts for slot cars are sold in 40 to 100 teeth. Other pulleys change the number.', 'belts', true);
  }
  if (p.drive === 'both') {
    const turns = ((p.belts.midFront / p.belts.front) / (p.belts.midRear / p.belts.rear)) * (d.car.front.tyreD / d.car.rear.tyreD), over = (turns - 1) * 100;
    if (Math.abs(over) > 12) bad(`The front runs ${f1(Math.abs(over))} % ${over > 0 ? 'faster' : 'slower'} than the rear`, 'More than a few percent makes the tyres scrub. Use pulleys closer in size.', 'belts', true);
    else good(`Front runs ${over >= 0 ? '+' : ''}${f1(over)} %`, 'How much faster the front wheels run over the ground than the rear ones.');
  }
  // The arm that holds the guide.
  if (p.arm.on) {
    if (p.arm.pin + 1.6 > 2 * Math.max(p.arm.t / 2, p.arm.pin / 2 + 1)) bad('The hinge pin is too thick for the arm', 'Make the arm thicker, or the pin thinner.', 'arm');
    if (L.hinge.x + p.arm.tail + 3 > L.lx - (L.along ? L.gr : p.shaft.seat / 2)) bad('The guide arm runs into the middle shaft', 'Bring the hinge forward, or make the tail shorter.', 'arm');
    if (p.arm.w / 2 + p.arm.room + 3 > (L.yi[0] - L.yi[1]) / 2) bad('The guide arm is too wide for the floor', 'There is no floor left beside it.', 'arm');
    const down = L.hinge.len * Math.tan(p.arm.drop * D2R);
    if (down < Math.max(p.front.down, 0) + 1) bad('The guide leaves the slot when the nose lifts', `The arm drops ${f1(down)} mm at the guide, and the front can lift ${f1(p.front.down)}. Let it drop further.`, 'arm', true);
    else good(`The guide drops up to ${f1(down)} mm`, 'So it stays in the slot when the nose lifts.');
  }
  // The car leaning in a corner.
  const lean = raidLean(d), stop = Math.min(L.tilt.front, L.tilt.rear) / 2;
  if (lean >= stop - 0.05) good('The car leans onto its stops in a hard corner', 'The shocks stand close together, as on every narrow raid chassis. Put them nearer the plates, set the plates further apart, or use harder springs to keep it more upright.');
  else good(`The car leans about ${lean.toFixed(0)}° in a corner`, 'Worked out for a corner of half a g, with the body’s weight 8 mm over the axles.');
  const wide = 2 * Math.max(d.car.front.inOut + d.car.front.tyreW / 2, d.car.rear.inOut + d.car.rear.tyreW / 2);
  if (wide > d.rules.maxWidth + 0.01 && d.rules.maxWidth > 0) bad(`The car is ${f1(wide)} mm wide`, `The rules you set allow ${d.rules.maxWidth}.`, 'axles', true);
  if (L.floor < d.rules.minClearance - 0.001) bad('Too low for the rules you set', `The floor is ${f1(L.floor)} mm over the track; they ask for ${d.rules.minClearance}.`, 'axles');
  if (!p.body.posts.length) bad('Nothing holds the body', 'Add body posts.', 'body', true);
  const inward = p.body.posts.filter((q) => (q.side >= 0 ? q.side : p.body.mirror ? -q.side : 1e9) - p.body.hole / 2 < L.yo[0] + 0.8 || (p.body.mirror || q.side < 0 ? Math.abs(q.side) - p.body.hole / 2 < -L.yo[1] + 0.8 : false)).length;
  if (inward) bad(`${inward === 1 ? 'A body post is' : `${inward} body posts are`} not outside the plates`, `Their lugs stand on the outside of the side plates, so a post has to be at least ${f1(Math.max(L.yo[0], -L.yo[1]) + p.body.hole / 2 + 0.8)} mm from the middle.`, 'body');
  if (p.plates.separate && L.blocks.length < 2) bad('The side plates are not held', 'Give them at least two blocks on each side.', 'floor');
  if (motorScrews(d).pitch > 0 && L.along && !p.motor.screws && !p.motor.bar) bad('Nothing holds the motor', 'Use its screws, or the bar over it.', 'motor');
  if (!L.along && !p.motor.bar) bad('Nothing holds the motor', 'With the motor across, the bar over it keeps it in its openings.', 'motor');
  return out;
}
// The gears that suit the way the motor lies, and a set that works.
export function raidGear(d: Design) {
  const all = gearsFor(d);
  if (d.drivetrain.layout === 'inline') { if (!all.some((g) => g.id === d.drivetrain.gear)) d.drivetrain.gear = all[0].id; return; }
  const least = motorOf(d).width / 2 + d.raid!.shaft.d / 2 + 0.1, fits = all.filter((g) => meshCentre(g, 'sidewinder') >= least).sort((a, b) => a.gearD - b.gearD);
  const cur = all.find((g) => g.id === d.drivetrain.gear);
  if (!cur || meshCentre(cur, 'sidewinder') < least) d.drivetrain.gear = (fits[0] ?? all[0]).id;
}
// Turning the motor: the gears, the way it stands off the middle and the room behind it follow.
export function turnRaidMotor(d: Design, layout: 'inline' | 'sidewinder') {
  d.drivetrain.layout = layout;
  d.raid!.motor.side = layout === 'inline' ? 0 : -1;
  // A long can across the car asks for wide wheels: without the room, a short one.
  const said: string[] = [], room = () => { const L = raidLayout(d); return d.car.rear.inOut - d.car.rear.tyreW / 2 - Math.abs(L.yr) - d.raid!.belts.pulleyW / 2; };
  raidGear(d);
  if (layout === 'sidewinder' && room() < 0.3 && motorOf(d).length > 26) { d.drivetrain.motor = 'fc130'; raidGear(d); said.push('a short can, as the long one leaves no room for the pulley'); }
  // The body posts stay outside the plates.
  const L = raidLayout(d), least = Math.ceil(2 * (Math.max(L.yo[0], -L.yo[1]) + d.raid!.body.hole / 2 + 0.8)) / 2, close = d.raid!.body.posts.filter((q) => Math.abs(q.side) < least);
  for (const q of close) q.side = (q.side < 0 ? -1 : 1) * least;
  if (close.length) said.push(`its body posts ${least} mm from the middle, outside the plates`);
  return said;
}
// What stands on the rear half of the car follows the rear axle when the wheelbase changes.
export function moveRaidRear(d: Design, from: number, to: number) {
  const p = d.raid, by = to - from, near = (x: number) => (x > from / 2 ? Math.round((x + by) * 100) / 100 : x);
  if (!p) return;
  for (const q of p.body.posts) q.along = near(q.along);
  p.blocks.at = p.blocks.at.map(near);
}
