// Front wheels that steer with the guide: a knuckle on an upright king pin at each side, and a wire rod from each to one
// pin at the rear of the guide. How the sizes were found: docs/experiments-3-plan.md. The solids: geometry/engine.ts.
import { find, on, builtIn, frontEnd, podLayout, heights, hasSpacer, activeKicks, type Check, type Design, type FrontAxleParams, type Point } from './model.ts';
import { axleBar } from './carrera.ts';
import { centreOf } from './centre.ts';

export interface SteerParams {
  // The king pins: kpY from the middle, kpAhead ahead of the axle, kpD across. The guide's pin gpBack behind its post, gpD
  // across. The knuckles' arms armL long, armA degrees inwards. The guide turns stMax degrees each way.
  kpY: number; kpAhead: number; kpD: number; gpBack: number; gpD: number; armL: number; armA: number; stMax: number;
}
export interface SteerInfo { max: number }
const D2R = Math.PI / 180;
export const steerOn = (d: Design) => { const f = d.onePiece || d.raid ? null : find(d.chassis, 'frontAxle'); return on(f) && f.params.mount === 'steer'; };
export function steerBlocked(d: Design): string[] {
  const out: string[] = [], g = find(d.chassis, 'guide');
  if (d.scale !== '1/32' && d.scale !== '1/24') out.push('Only for 1/32 and 1/24: smaller parts cannot be printed.');
  if (d.chassis.imported || d.pod.imported) out.push('Not with a chassis or a pod from an STL.');
  if (d.drivetrain.driven !== 'rear' || d.drivetrain.motorAt === 'front') out.push('Only with rear-wheel drive and the motor at the back.');
  if (builtIn(d)) out.push('Not with the motor mount built into the chassis.');
  if (!on(g) || g.params.holds !== 'boss') out.push('The guide has to turn in a boss (Features › Guide holder).');
  else if (Math.abs(g.params.side) > 0.05) out.push('The guide has to be on the centre line.');
  else if (g.params.along > -10) out.push('The guide is too close to the front axle: there is no room for the rods.');
  if (frontEnd(d)) out.push('Not with the sliding front end.');
  if (on(find(d.chassis, 'split'))) out.push('Not with a split chassis.');
  if (centreOf(d)) out.push('Not with a moving centre.');
  if (axleBar(d)) out.push('Not with the loose axle bar on the pod.');
  if (activeKicks(d).some((k) => k.front)) out.push('Not with a front kick-up: the forks need a flat plate.');
  return out;
}
export const steering = (d: Design): FrontAxleParams | null => (steerOn(d) && !steerBlocked(d).length ? find(d.chassis, 'frontAxle')!.params : null);

// ------------------------------------------------------------ the linkage
// How far the wheel at side s (1: +y) turns with the guide at `deg`; NaN where the rods would lock. Both in degrees.
export function wheelAngle(p: SteerParams, gx: number, deg: number, s: 1 | -1): number {
  if (Math.abs(deg) < 1e-9) return 0;
  const g = deg * D2R, P = [gx + p.gpBack * Math.cos(g), p.gpBack * Math.sin(g)], b = p.armA * D2R, B = [p.armL * Math.cos(b), -s * p.armL * Math.sin(b)], L = Math.hypot(gx + p.gpBack + p.kpAhead - B[0], s * p.kpY + B[1]);
  const f = (q: number) => Math.hypot(P[0] + p.kpAhead - (B[0] * Math.cos(q) - B[1] * Math.sin(q)), P[1] - (s * p.kpY + B[0] * Math.sin(q) + B[1] * Math.cos(q))) - L;
  let best = NaN;
  for (const sg of [1, -1]) {
    let was = f(0);
    for (let i = 1; i < 500; i++) {
      const q = sg * i * 0.002, v = f(q);
      if (was * v <= 0 && i > 1) { const at = q - sg * 0.002 * (v / (v - was)); if (!(Math.abs(best) < Math.abs(at))) best = at; break; }
      was = v;
    }
  }
  return best / D2R;
}
export const TIGHTEST = 198; // mm: the middle of the tightest usual curve
// What guide, inner and outer wheel should do on a curve of this radius, in degrees. The car turns about a point on the
// line of its rear axle.
export function curveAngles(d: Design, R: number) {
  const wb = d.car.wheelbase, lead = wb - find(d.chassis, 'guide')!.params.along, p = find(d.chassis, 'frontAxle')!.params, r = Math.sqrt(Math.max(1, R * R - lead * lead));
  return { guide: Math.asin(Math.min(1, lead / R)) / D2R, inner: Math.atan(wb / Math.max(1, r - p.kpY)) / D2R, outer: Math.atan(wb / (r + p.kpY)) / D2R };
}
// How far off the wheels are at worst on the usual curves, in degrees; NaN when the rods lock.
export function steerError(d: Design, p: SteerParams = find(d.chassis, 'frontAxle')!.params): number {
  const gx = find(d.chassis, 'guide')!.params.along;
  let worst = 0;
  for (const R of [TIGHTEST, 300, 525]) { const a = curveAngles(d, R); worst = Math.max(worst, Math.abs(wheelAngle(p, gx, a.guide, -1) - a.inner), Math.abs(wheelAngle(p, gx, a.guide, 1) - a.outer)); }
  for (const g of [p.stMax / 2, p.stMax]) for (const s of [1, -1] as const) if (!(wheelAngle(p, gx, g, s) > 0)) return NaN;
  return worst;
}
// The guide's pin and the arms that follow the curves best, for this wheelbase, guide and king pins; and how far the guide
// has to turn for the tightest curve, unless it turns further already.
export function fitSteer(d: Design, fresh = false) {
  const p = find(d.chassis, 'frontAxle')!.params, g = find(d.chassis, 'guide')!.params, least = g.bossD / 2 + p.gpD / 2 + 1.3;
  if (p.stMax < curveAngles(d, TIGHTEST).guide || fresh) p.stMax = Math.min(45, Math.ceil(curveAngles(d, TIGHTEST).guide + 1.5));
  let best = Infinity, at: Partial<SteerParams> = {};
  for (let r = Math.ceil(least * 2) / 2; r <= Math.min(12, -g.along - 3); r += 0.5) for (let a = 8; a <= 13; a += 0.5) for (let b = -15; b <= 25; b += 5) {
    const q = { ...p, gpBack: r, armL: a, armA: b }, e = steerError(d, q);
    if (e < best - 0.01) { best = e; at = { gpBack: r, armL: a, armA: b }; }
  }
  Object.assign(p, at);
}

// ------------------------------------------------------------ places
export function steerShape(d: Design) {
  const p = find(d.chassis, 'frontAxle')!.params, top = d.car.clearance + find(d.chassis, 'outline')!.params.thickness, stub = d.car.axleD / 2, inner = d.car.front.inOut - d.car.front.tyreW / 2, zc = d.car.clearance + heights(d).frontAxle, g = find(d.chassis, 'guide')!.params;
  // hh: half the knuckle's height; za: the middle of its arm; zl, zr: the rods, one under and one over the arms.
  return { p, top, stub, inner, zc, spacer: hasSpacer(d) ? g.spacerH : 0, hh: stub + 1.1, za: top + 2.05, zl: top + 0.7, zr: top + 3.3, gx: g.along };
}
// Where the guide's pin and the end of the arm at side s are, with the guide at `deg`.
export function steerPoints(d: Design, deg: number, s: 1 | -1): { pin: Point; joint: Point; turn: number } {
  const { p, gx } = steerShape(d), q = wheelAngle(p, gx, deg, s), a = q * D2R, b = p.armA * D2R, B = [p.armL * Math.cos(b), -s * p.armL * Math.sin(b)];
  return { turn: q, pin: [gx + p.gpBack * Math.cos(deg * D2R), p.gpBack * Math.sin(deg * D2R)], joint: [-p.kpAhead + B[0] * Math.cos(a) - B[1] * Math.sin(a), s * p.kpY + B[0] * Math.sin(a) + B[1] * Math.cos(a)] };
}
// Body mounts the rods would sweep over move to the nearest free place on their line along the car. Gives back how many moved.
export function postsOffRods(d: Design): number {
  const f = find(d.chassis, 'bodyMounts');
  if (!steering(d) || !on(f)) return 0;
  const { p, gx } = steerShape(d), r = f.params.padD / 2 + 1.2, rods: [Point, Point][] = [];
  for (let g = -p.stMax; g <= p.stMax; g += 3) for (const s of [1, -1] as const) { const q = steerPoints(d, g, s); rods.push([q.pin, q.joint]); }
  const far = (x: number, y: number) => Math.min(...rods.map(([a, b]) => { const u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v))); return Math.hypot(x - a[0] - t * u, y - a[1] - t * v); }));
  const free = (x: number, y: number) => far(x, y) > r && far(x, -y) > r && !(y > p.kpY - 5 - r && x > -14 && x < 14), end = Math.min(...podLayout(d).points.map((q) => q[0])) - 6;
  const clear = f.params.padD / 2 + find(d.chassis, 'guide')!.params.bossD / 2 + 0.6;
  let moved = 0;
  for (const q of f.params.posts) {
    if (q.along < gx || q.along > end || free(q.along, q.side)) continue;
    for (let k = 0.5; k < 40; k += 0.5) { const x = [q.along + k, q.along - k].find((v) => v > gx + clear && v < end && free(v, q.side)); if (x !== undefined) { q.along = Math.round(x * 10) / 10; moved++; break; } }
  }
  return moved;
}
export function steerChecks(d: Design): Check[] {
  if (!steerOn(d)) return [];
  const act = { label: 'Go to Steering', act: 'steeropen' }, out: Check[] = [], bad = (title: string, text: string, soft = false) => out.push({ ok: false, title, text, act, ...(soft ? { soft } : {}) });
  const why = steerBlocked(d);
  if (why.length) { for (const t of why) bad('The steering is left out, so nothing holds the front axle', t); return out; }
  const { p, inner, stub, gx } = steerShape(d), g = find(d.chassis, 'guide')!.params, e = steerError(d), tight = curveAngles(d, TIGHTEST).guide;
  if (Number.isNaN(e)) bad('The steering rods lock before the guide is all the way round', 'Press Best linkage, or change the arms (Experiments › Steering).');
  else out.push({ ok: e < 6, title: `The front wheels follow the curves to within ${e.toFixed(1)} degrees`, text: e < 6 ? 'On the curves of 198, 300 and 525 mm. Play in the rods and of the blade in the slot comes on top of that.' : 'That is a lot: the tyres scrub. Press Best linkage (Experiments › Steering).', ...(e < 6 ? {} : { act }) });
  if (p.stMax < tight) bad(`The guide cannot turn far enough for the tightest curve`, `A curve of ${TIGHTEST} mm needs ${tight.toFixed(0)} degrees, and the slot stops it at ${p.stMax}: the car would come out of the track there.`, true);
  if (p.gpBack - p.gpD / 2 - 0.3 < g.bossD / 2 + 0.8) bad('The guide’s pin is too close to its boss', `Its slot needs ${(g.bossD / 2 + p.gpD / 2 + 1.1).toFixed(1)} mm from the middle of the post.`);
  if (gx + p.gpBack > -p.kpAhead - 1) bad('The guide’s pin is too far back', 'It has to stay ahead of the king pins.');
  if (inner - p.kpY - 0.7 < p.kpD / 2 + 1) bad('The king pins are too close to the tyres', 'Bring them in: the knuckle needs room beside the wheel.');
  if (p.kpAhead < p.kpD / 2 + stub + 0.7) bad('The king pins run into the stub axles', `They have to be at least ${(p.kpD / 2 + stub + 0.7).toFixed(1)} mm ahead of the axle.`);
  if (p.armL < p.kpAhead + stub + 3) bad('The steering arms are too short', `They need at least ${(p.kpAhead + stub + 3).toFixed(1)} mm.`);
  return out;
}
