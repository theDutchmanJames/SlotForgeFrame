// Cars that stand higher: rally and raid. Does the guide still reach the slot, what moves along when the chassis goes
// up, the gears' distance when the motor sits above or below the axle, a stiff spine with thin plates beside it, and
// four ready-made starts. Where the numbers come from: docs/rally-plan.md.
import {
  newDesign, blankDesign, find, on, useBearing, useFrontBearing, moveRear, startDrive, heights, gearOf, meshCentre, guideOf, podDesign, podRide, frontRaise, rearRaise, frontAxleD, gearAngle, podSideways, bearingOf, activeKicks, profileOf, beltLayout, hasSpacer, hasRecess,
  type Design, type Point,
} from './model.ts';
import { guideArm, armHalf, axleBar, postsOffArm } from './carrera.ts';
import { RULESETS } from './components.ts';
import { newArea, podCorners, box4, type PlateAreas, type OwnLine, type AreaShape } from './plate-areas.ts';

const r1 = (v: number) => Math.round(v * 10) / 10, r2 = (v: number) => Math.round(v * 100) / 100;

// ------------------------------------------------------------ the guide in the slot
// depth: from the guide's flange to the bottom of its blade. flange: how thick that flange is, which lies on the track.
// post: how long the post is above the flange (0: not known).
export function guideSizes(d: Design) {
  const g = guideOf(d, find(d.chassis, 'guide')?.params.guide);
  return { depth: g?.depth || 6.4, flange: g?.flange ?? 1.5, post: g?.post || 0 };
}
// How high the chassis's underside is over the track at a place along the car: each end by its own axle holes.
export function undersideAt(d: Design, x: number) {
  const c = d.car.clearance, f = c - frontRaise(d), r = c - rearRaise(d);
  return f + ((r - f) * x) / d.car.wheelbase;
}
// How far the plate itself is bent up at the guide: a front kick-up, or a side profile.
export function noseLift(d: Design, x: number) {
  const k = activeKicks(d).find((q) => q.front)?.f.params;
  return profileOf(d).at(x) + (k && x < k.fold ? (k.fold - x) * Math.tan((k.angle * Math.PI) / 180) : 0);
}
// The underside of what holds the guide, over the chassis's underside: a sprung tongue is thinned from below.
export function holderUp(d: Design) {
  const p = find(d.chassis, 'guide')!.params, t = find(d.chassis, 'outline')!.params.thickness;
  return noseLift(d, p.along) + (p.holds === 'tongue' ? Math.max(0, t - p.tongueT) : 0) + (guideRecess(d)?.deep ?? 0);
}
// The recess in the underside that the guide turns in: how deep it really gets (0.4 mm of plate always stays), what is
// left over it, and its outline: the guide's room, ahead of and behind its post, turned both ways.
export const RECESS_FLOOR = 0.4;
export interface GuideRecess { deep: number; up: number; thick: number; left: number; ring: Point[] }
// Extra plastic on top has no place on an arm, or under a guide plate.
export const recessUp = (p: { holds: string; recUp: number }) => (p.holds === 'boss' || p.holds === 'tongue' ? Math.max(0, p.recUp || 0) : 0);
export function holderThick(d: Design) {
  const p = find(d.chassis, 'guide')!.params, t = find(d.chassis, 'outline')!.params.thickness;
  // An arm lies in the plate, and the guide turns under both.
  return p.holds === 'arm' ? Math.min(t, p.armShape === 'vee' && p.legT > 0 ? Math.min(p.hingeT, p.legT) : p.hingeT) : p.holds === 'tongue' ? Math.min(p.tongueT, t) : t;
}
export function guideRecess(d: Design): GuideRecess | null {
  if (!hasRecess(d)) return null;
  const p = find(d.chassis, 'guide')!.params;
  if ((guideOf(d, p.guide)?.bladeL ?? 21) < 5) return null;
  const thick = holderThick(d), up = recessUp(p), deep = Math.min(p.recDeep, thick + up - RECESS_FLOOR);
  if (deep < 0.05) return null;
  // How far the room reaches from the post in each direction: the farthest of all its turned positions.
  const hw = p.recW / 2, turn = (p.recTurn * Math.PI) / 180, TAU = 2 * Math.PI, wrap = (a: number) => a - TAU * Math.round(a / TAU);
  const ray = (a: number) => Math.min(Math.abs(Math.cos(a)) < 1e-9 ? Infinity : (Math.cos(a) > 0 ? p.recFront : p.recBack) / Math.abs(Math.cos(a)), Math.abs(Math.sin(a)) < 1e-9 ? Infinity : hw / Math.abs(Math.sin(a)));
  const cf = Math.atan2(hw, p.recFront), cb = Math.PI - Math.atan2(hw, p.recBack), corners = [cf, -cf, cb, -cb];
  const at = new Set<number>();
  for (let k = 0; k < 180; k++) at.add(Math.round(wrap((k * TAU) / 180) * 1e6) / 1e6);
  for (const q of corners) for (const s of [-turn, 0, turn]) at.add(Math.round(wrap(q + s) * 1e6) / 1e6);
  // a: from straight ahead (towards the nose, which is -x), so x = along - r cos a.
  const ring = [...at].sort((a, b) => a - b).map((a): Point => {
    let r = Math.max(ray(a - turn), ray(a + turn), ray(a));
    for (const q of corners) if (Math.abs(wrap(a - q)) <= turn + 1e-9) r = Math.max(r, ray(q));
    return [p.along - r * Math.cos(a), p.side + r * Math.sin(a)];
  });
  return { deep, up, thick, left: thick + up - deep, ring };
}
const underGuide = (d: Design) => undersideAt(d, find(d.chassis, 'guide')!.params.along) + holderUp(d);
export interface GuideSeat {
  under: number; // the underside of what holds the guide, over the track
  gap: number; // from the guide's flange to the track (less than 0: it lifts the car)
  inSlot: number; tilt: number; // how deep the blade is in the slot, and how far the guide leans nose down (degrees)
  arm: boolean;
}
// The guide with the car on the track, or (hang) lifted off it. null: no such guide (HO pins, one-piece chassis).
export function guideSeat(d: Design, hang = false): GuideSeat | null {
  const f = find(d.chassis, 'guide');
  if (d.onePiece || d.raid || d.chassis.imported || !on(f) || (guideOf(d, f.params.guide)?.bladeL ?? 21) < 5) return null;
  const p = f.params, z = guideSizes(d), level = z.flange + (hasSpacer(d) ? p.spacerH : 0) + (hasRecess(d) ? p.recBraid : 0), c = underGuide(d), arm = guideArm(d);
  let under = c, tilt = 0;
  if (arm) {
    under = hang ? c - p.hingeDrop : Math.min(c + p.hingeRise, Math.max(c - p.hingeDrop, level));
    tilt = (Math.atan2(c - under, p.hingeL) * 180) / Math.PI;
  }
  const gap = under - level;
  return { under, gap, inSlot: z.depth - Math.max(0, gap), tilt, arm: !!arm };
}
// The spacer that puts the guide's flange on the track with what holds it level; under half a millimetre none is needed.
export function spacerFor(d: Design) {
  const h = underGuide(d) - guideSizes(d).flange - (hasRecess(d) ? find(d.chassis, 'guide')!.params.recBraid : 0);
  return h < 0.45 ? 0 : r1(Math.min(15, h));
}
// How deep the recess has to be for the guide, with the braid under it, to lie on the track with the chassis where it is.
export function recessFor(d: Design) {
  const p = find(d.chassis, 'guide')!.params, need = guideSizes(d).flange + p.recBraid - (underGuide(d) - (guideRecess(d)?.deep ?? 0));
  return need < 0.05 ? 0 : Math.min(6, Math.ceil(need * 10 - 1e-6) / 10);
}
// That depth, with as much added on top as it takes off below, and without a spacer that would lift the nose again.
export function fitRecess(d: Design) {
  const p = find(d.chassis, 'guide')!.params;
  p.recDeep = recessFor(d);
  if (p.recDeep > 0) { p.spacerH = 0; p.recUp = p.holds === 'boss' || p.holds === 'tongue' ? Math.min(3, p.recDeep) : p.recUp; }
}
export function fitGuide(d: Design) {
  const p = find(d.chassis, 'guide')!.params, z = guideSizes(d);
  p.spacerH = spacerFor(d);
  if (p.holds === 'arm') p.hingeDrop = Math.max(p.hingeDrop, r1(Math.max(0, underGuide(d) - p.spacerH - z.flange) + 1));
  // Nothing of it beside a narrow tongue, or it would catch on the plate.
  if (p.holds === 'tongue') p.spacerD = r1(Math.max(p.hole + 2, Math.min(p.spacerD, p.tongueW)));
  // The post goes through the spacer, the plate or the arm, and the boss: the boss gives way.
  if (z.post > 0) p.bossH = r1(Math.max(1, Math.min(p.bossH, z.post - p.spacerH - find(d.chassis, 'outline')!.params.thickness)));
}
type Add = (ok: boolean, title: string, text: string, soft?: boolean) => void;
export function guideChecks(d: Design, add: Add) {
  const g = guideSeat(d);
  if (!g) return;
  const p = find(d.chassis, 'guide')!.params, z = guideSizes(d), where = 'Features › Guide holder › Guide spacer', deep = Math.max(0, g.inSlot), slot = d.track.slot;
  const plate = p.holds === 'plate';
  if (deep < 4) add(false, `The guide is only ${deep.toFixed(1)} mm in the slot`, `The chassis stands too high for it: the guide reaches ${z.depth} mm below its flange. ${plate ? 'Hold it in a boss with a spacer, or in a drop arm (Features › Guide holder).' : `Put a spacer under what holds it (${where} › Fit it)${g.arm ? ', or let the arm drop further' : ', or hold it in a drop arm'}.`}`, deep >= 2);
  else add(true, `The guide is ${deep.toFixed(1)} mm in the slot`, `It reaches ${z.depth} mm below its flange (Library › Guides).`);
  if (slot > 0 && deep > slot - 0.3) add(false, 'The guide touches the bottom of the slot', `Your slot is ${slot} mm deep (Car › Wheels and axles › Track). A shallower guide keeps the nose down.`, true);
  if (hasSpacer(d) && Math.abs(noseLift(d, p.along + 5) - noseLift(d, p.along - 5)) > 0.3) add(false, 'The guide spacer lies against a sloping nose', 'The nose is bent up there, and the spacer is flat. Start the bend further ahead (Shape), or leave the spacer out.', true);
  if (hasSpacer(d) && g.gap < -0.25) add(false, `The guide spacer lifts the nose ${(-g.gap).toFixed(1)} mm`, `Make it lower (${where}).`);
  const lay = 'Features › Guide holder › Guide recess', rec = guideRecess(d);
  if (!hasSpacer(d) && g.gap < -0.25) add(false, `The guide lifts the nose ${(-g.gap).toFixed(1)} mm`, `Its flange${hasRecess(d) ? ' and the braid under it are' : ' is'} thicker than the room under the chassis there. ${rec ? 'Make the recess deeper' : 'Give it a recess to turn in'} (${lay} › Fit it), or raise the chassis.`, true);
  // On a nose that is bent up, the recess slopes with it: is it deep enough where it is lowest?
  if (rec) {
    const under = (x: number) => undersideAt(d, x) + noseLift(d, x), xs = rec.ring.map((q) => q[0]), a = Math.min(...xs), b = Math.max(...xs), most = under(p.along), least = Math.min(...Array.from({ length: 41 }, (_, i) => under(a + ((b - a) * i) / 40)));
    const short = z.flange + p.recBraid - (least + (underGuide(d) - most));
    if (most - least > 0.3 && short > 0.25) add(false, 'The guide recess is too shallow where the nose slopes', `The nose is bent up there, and the recess with it: at its lowest it is ${short.toFixed(1)} mm short of what the guide and its braid need. Make it deeper or shorter (${lay}), or start the bend behind it (Shape).`, true);
  }
  if (hasRecess(d) && (!rec || p.recDeep > rec.deep + 0.01)) add(false, 'The guide recess is deeper than the plate allows', `It stops at ${(rec?.deep ?? 0).toFixed(1)} mm, so that ${RECESS_FLOOR} mm is left over it. ${p.holds === 'arm' ? 'Make the plate round the arm, or the arm itself, thicker' : p.holds === 'plate' ? 'Make the plate thicker' : 'Add more on top of it'} (${p.holds === 'arm' ? 'Shape › Outline, or Features › Guide holder › Hinged arm' : p.holds === 'plate' ? 'Shape › Outline' : lay}).`);
  else if (rec && rec.left < Math.min(1, rec.thick) - 0.01) add(false, 'There is little plate over the guide recess', `${rec.left.toFixed(1)} mm is left there, and the nose may bend or break. ${p.holds === 'boss' || p.holds === 'tongue' ? `Add more on top of it (${lay}).` : 'Make it shallower, or what holds the guide thicker.'}`, true);
  else if (rec) add(true, `The guide turns in a recess ${rec.deep.toFixed(1)} mm deep`, `${rec.left.toFixed(1)} mm of plate is left over it. Print it with support in the recess: its roof hangs free.`);
  if (g.arm && Math.abs(g.tilt) > 1.2) add(false, `The guide leans ${Math.abs(g.tilt).toFixed(1)}° on its arm`, `On the track the arm hangs down, and the guide with it. A spacer brings it level (${where} › Fit it).`, true);
  if (z.post > 0) {
    const need = (plate ? p.plateT - p.bossH : hasSpacer(d) ? p.spacerH : 0) + find(d.chassis, 'outline')!.params.thickness + Math.max(p.bossH, rec?.up ?? 0) - (rec?.deep ?? 0);
    if (need > z.post + 0.05) add(false, `The guide's post is ${(need - z.post).toFixed(1)} mm too short`, 'It has to reach through the spacer, the chassis and the boss. Lower the boss, or use a guide with a longer post.', true);
  }
}

// ------------------------------------------------------------ gears, with the motor above or below the axle
// How far ahead of the axle the pinion sits, so that it is as far from the axle as these gears ask at this offset.
export function meshAlong(d: Design, offset = d.drivetrain.offset) {
  const want = meshCentre(gearOf(d), d.drivetrain.layout);
  return r2(Math.sqrt(Math.max(1, want * want - offset * offset)));
}
// After the offset changed: the motor moves along the car, unless its place was set by hand.
export function keepMesh(d: Design, was: number) {
  if (d.drivetrain.layout === 'inline') return;
  const c = d.drivetrain.centre;
  if (Math.abs(c - meshAlong(d, was)) < 0.03 || Math.abs(c - meshCentre(gearOf(d), d.drivetrain.layout)) < 0.03) d.drivetrain.centre = meshAlong(d);
}

// ------------------------------------------------------------ raising the chassis
export const canRaise = (d: Design) => !d.onePiece && !d.raid && !d.pod.imported && !d.chassis.imported;
// How far the motor's underside is above the underside of the chassis.
export const motorUp = (d: Design) => heights(podDesign(d)).motorBottom! + podRide(d);
const ROOM = 0.2;
// The highest offset upwards: a crown gear needs its pinion close to the axle's height.
const highest = (d: Design) => (d.drivetrain.layout === 'inline' ? -1.5 : -3);
// The most clearance these tyres and these parts allow: the motor, the front axle over the plate and over a drop arm that
// is all the way up, and the pulleys of a belt over the plate.
export function mostClearance(d: Design) {
  const h = heights(d), t = find(d.chassis, 'outline')!.params.thickness, fa = find(d.chassis, 'frontAxle'), room = [motorUp(d) + (d.drivetrain.offset - highest(d)) - ROOM];
  if (on(fa)) {
    const p = fa.params, seat = p.mount === 'bracket' ? frontAxleD(d) : p.seat, under = h.frontAxle! - frontAxleD(d) / 2, arm = guideArm(d);
    room.push(h.frontAxle! - seat / 2 - t - 0.3);
    if (arm && arm.hinge > p.along) {
      const x = p.along - frontAxleD(d), up = (arm.p.hingeRise * (arm.hinge - x)) / arm.p.hingeL, top = Math.max(arm.p.hingeT, arm.screwX === null && Math.abs(arm.stopAt - p.along) < 4 ? t + arm.stopUp + 1.6 : 0);
      room.push(under - top - up - 0.3);
    }
  }
  const b = beltLayout(d);
  if (b) for (const q of [b.front, b.rear]) room.push(q.z - (q.d / 2 + b.b.flange + b.b.room) - Math.min(0.8, t));
  // The rear bearings over the pod's floor, or over the loose bar they stand on.
  const up = find(d.pod, 'uprights');
  if (on(up)) room.push(h.axle + podRide(d) - up.params.seat / 2 - 0.9 - (axleBar(d) ? t + Math.max(0, find(d.chassis, 'podMounts')?.params.padH ?? 0) + (find(d.pod, 'lugs')?.params.lugT ?? 2) : 0));
  return Math.max(0.3, r1(d.car.clearance + Math.min(...room) - 0.049));
}
// The top of the body mounts over the track.
export const bodyTop = (d: Design) => d.car.clearance + find(d.chassis, 'outline')!.params.thickness + find(d.chassis, 'bodyMounts')!.params.height;
// The chassis at another height, or the car on other tyres. Always worked out from `from`, the design before its height
// was changed, so going up and back gives the same design again. rest: the motor, the guide, the body mounts and the
// spine follow. Gives back how much the body comes up although the chassis went up inside it.
export function setHeight(d: Design, from: Design, to: { clearance: number } | { tyre: number }, rest: boolean): number {
  const g = find(d.chassis, 'guide')!.params, g0 = find(from.chassis, 'guide')!.params, m = find(d.chassis, 'bodyMounts'), m0 = find(from.chassis, 'bodyMounts'), fill = find(d.chassis, 'fill');
  Object.assign(d.car, { clearance: from.car.clearance });
  d.car.front.tyreD = from.car.front.tyreD;
  d.car.rear.tyreD = from.car.rear.tyreD;
  Object.assign(d.drivetrain, { offset: from.drivetrain.offset, centre: from.drivetrain.centre });
  Object.assign(g, { spacerH: g0.spacerH, spacerD: g0.spacerD, hingeDrop: g0.hingeDrop, bossH: g0.bossH, recDeep: g0.recDeep, recUp: g0.recUp });
  if (m && m0) { m.params.height = m0.params.height; m.params.posts.forEach((q, i) => { const h = m0.params.posts[i]?.h; if (h === undefined) delete q.h; else q.h = h; }); }
  if (d.body && from.body) d.body.lift = from.body.lift;
  const spine = spineOf(from);
  if (spine && fill) fill.params.areas = structuredClone(find(from.chassis, 'fill')!.params.areas);
  const stay = 'clearance' in to;
  if (stay) d.car.clearance = r2(Math.max(0.3, to.clearance));
  else {
    // The front and rear tyres by as much, no smaller than they can be and with the chassis off the track.
    const by = Math.max(to.tyre - from.car.rear.tyreD, 8 - from.car.front.tyreD, 10 - from.car.rear.tyreD, 2 * (0.3 - from.car.clearance));
    d.car.front.tyreD = r2(from.car.front.tyreD + by);
    d.car.rear.tyreD = r2(from.car.rear.tyreD + by);
    d.car.clearance = r2(from.car.clearance + by / 2);
  }
  const up = r2(d.car.clearance - from.car.clearance);
  if (Math.abs(up) < 0.005) return 0;
  if (!stay && d.body) d.body.lift = Math.max(0, r2(d.body.lift + up));
  if (!rest) return 0;
  // The motor no lower than the underside. (Flush with it, give or take 0.1 mm, is how bought pods are made.)
  const lift = motorUp(d);
  if (lift < -0.1) { const was = d.drivetrain.offset; d.drivetrain.offset = Math.max(highest(d), r2(was + lift - ROOM)); keepMesh(d, was); }
  if (guideSeat(d) && hasRecess(d)) g.recDeep = recessFor(d);
  if (guideSeat(d) && ['arm', 'boss', 'tongue'].includes(g.holds) && (g0.spacerH > 0 || up > 0)) fitGuide(d);
  let rises = 0;
  if (stay && on(m)) {
    // Every mount by as much, so that the body stays level; the lowest one can be is 2 mm.
    const all = [m.params.height, ...m.params.posts.map((q) => q.h ?? m.params.height)], by = Math.min(up, Math.max(0, Math.min(...all) - 2));
    rises = r2(Math.max(0, up - by));
    m.params.height = r2(m.params.height - by);
    for (const q of m.params.posts) if (q.h !== undefined) q.h = r2(q.h - by);
    if (d.body) d.body.lift = r2(d.body.lift + rises);
  }
  if (spine && fill && spine.high > spineHighest(d)) fill.params.areas = spinePlan(d, { ...spine, high: spineHighest(d) });
  return rises;
}

// ------------------------------------------------------------ a rally spine
export interface SpineSizes { w: number; high: number; thick: number; side: number }
const factor = (d: Design) => Math.min(1.6, Math.max(0.35, d.car.wheelbase / 84));
// From where to where the spine runs: behind the guide to the front of the pod.
function spineRun(d: Design): [number, number] {
  const g = find(d.chassis, 'guide'), x0 = on(g) ? g.params.along + g.params.bossD / 2 + 2 : -d.car.front.tyreD / 2;
  return [r1(x0), r1(Math.max(x0 + 8, podCorners(d)[0][0] - 0.5))];
}
// The least width that leaves the drop arm free between the edges.
export function spineLeast(d: Design, thick: number) {
  const arm = guideArm(d);
  if (!arm) return r1(4 * thick + 2);
  const [x0, x1] = spineRun(d);
  let half = 0;
  for (let x = x0; x <= Math.min(x1, arm.hinge + arm.hub + 2); x += 0.5) half = Math.max(half, armHalf(arm, x));
  half = Math.max(half, ...arm.spans.flat().map((y) => Math.abs(y - arm.p.side) + 3)); // the hinge's ears
  return r1(2 * (half + Math.abs(arm.p.side) + arm.p.hingeGap + thick + 0.2));
}
// The highest the edges can stand above the plate, under the front axle.
export function spineHighest(d: Design) {
  const a = find(d.chassis, 'frontAxle');
  if (!on(a)) return 14;
  return Math.max(0, r1(heights(d).frontAxle! - frontAxleD(d) / 2 - 0.8 - find(d.chassis, 'outline')!.params.thickness));
}
export function spineUsual(d: Design): SpineSizes {
  const f = factor(d), thick = Math.max(2 * d.printer.minWall, r1(1.6 * f));
  return { w: Math.max(spineLeast(d, thick), r1(18 * f)), high: Math.min(spineHighest(d), r1(3 * f)), thick, side: Math.max(0.8, r1(f)) };
}
export function spinePlan(d: Design, z: SpineSizes = spineUsual(d)): PlateAreas {
  const t = find(d.chassis, 'outline')!.params.thickness, [x0, x1] = spineRun(d), y = r2(z.w / 2 - z.thick / 2);
  const spine: AreaShape = { ...newArea(d, 'Spine'), rect: true, both: false, pts: box4(x0, -z.w / 2, x1, z.w / 2) };
  const lines: OwnLine[] = z.high > 0.05 ? [{ a: [x0, y], b: [x1, y], w: z.thick, h: r2(t + z.high), both: true }] : [];
  return { areas: [newArea(d, 'Side plates', 'closed', { t: z.side < t - 0.05 ? z.side : 0 })], cuts: [], shapes: [spine], lines, border: Math.max(d.printer.minWall, r1(1.4 * factor(d))), edge: [] };
}
// The spine's sizes, while the plan still is one; null once it was changed by hand.
export function spineOf(d: Design): SpineSizes | null {
  const p = d.chassis.imported || d.onePiece || d.raid ? null : find(d.chassis, 'fill')?.params.areas;
  if (!p || p.shapes.length !== 1 || p.shapes[0].name !== 'Spine') return null;
  const ys = p.shapes[0].pts.map((q) => q[1]), l = p.lines[0], t = find(d.chassis, 'outline')!.params.thickness;
  const z = { w: r2(Math.max(...ys) - Math.min(...ys)), high: l ? r2(l.h - t) : 0, thick: l ? l.w : spineUsual(d).thick, side: p.areas[0].t || t };
  return same(p, spinePlan(d, z)) ? z : null;
}
// The same plan, whatever order its settings were written in and whether an empty one is there.
const plain = (v: unknown): unknown => (Array.isArray(v) ? v.map(plain) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== null && x !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, plain(x)])) : v);
const same = (a: PlateAreas, b: PlateAreas) => JSON.stringify(plain(a)) === JSON.stringify(plain(b));
// The car changed round the spine (wheelbase, pod, guide, plate): it is drawn again with the sizes it had.
export function moveSpine(d: Design, before: Design) {
  const z = spineOf(before), f = find(d.chassis, 'fill');
  if (!z || !f || JSON.stringify(f.params.areas) !== JSON.stringify(find(before.chassis, 'fill')!.params.areas)) return;
  const plate = (q: Design) => find(q.chassis, 'outline')!.params.thickness;
  f.params.areas = spinePlan(d, { ...z, side: z.side >= plate(before) ? plate(d) : z.side });
}
export function spineChecks(d: Design, add: Add) {
  const z = spineOf(d);
  if (!z || !on(find(d.chassis, 'fill'))) return;
  if (z.high > 0 && z.w < spineLeast(d, z.thick) - 0.15) add(false, "The spine's edges stand in the drop arm's opening", `Make the spine at least ${spineLeast(d, z.thick)} mm wide (Inside › Layout and areas).`);
  if (z.high > spineHighest(d) + 0.3) add(false, "The spine's edges run into the front axle", `At most ${spineHighest(d)} mm above the plate (Inside › Layout and areas).`);
  if (z.side < 0.8) add(false, 'The side plates are very thin', `${z.side} mm breaks easily: 0.8 mm or more.`, true);
}

// ------------------------------------------------------------ the starts
export type RallyStart = 'r32t' | 'r24t' | 'r32r' | 'r24r';
export const isRally = (v: unknown): v is RallyStart => typeof v === 'string' && Object.hasOwn(RALLY, v);
interface Start { scale: '1/32' | '1/24'; raid: boolean; tyre: number; clearance: number; wheelbase: number; travel: number; arm: number; thick: number; rise: number; guide: number }
export const RALLY: Record<RallyStart, Start> = {
  r32t: { scale: '1/32', raid: false, tyre: 20, clearance: 1.5, wheelbase: 80, travel: 1, arm: 34, thick: 3, rise: 1, guide: -19 },
  r24t: { scale: '1/24', raid: false, tyre: 27, clearance: 2, wheelbase: 104, travel: 1.5, arm: 46, thick: 3, rise: 1, guide: -24 },
  r32r: { scale: '1/32', raid: true, tyre: 26, clearance: 5, wheelbase: 84, travel: 1.5, arm: 36, thick: 2.5, rise: 2, guide: -19 },
  r24r: { scale: '1/24', raid: true, tyre: 32, clearance: 6, wheelbase: 108, travel: 2, arm: 46, thick: 3, rise: 2, guide: -22 },
};
// The outline drawn in beside the wheels as far as these tyres need.
export function clearWheels(d: Design) {
  const o = find(d.chassis, 'outline')!.params;
  for (const [x, w] of [[0, d.car.front], [d.car.wheelbase, d.car.rear]] as const) {
    const y = r1(w.inOut - w.tyreW / 2 - 1.2), a = x - w.tyreD / 2 - 1.5, b = x + w.tyreD / 2 + 1.5, out: Point[] = [], pts = o.points;
    pts.forEach((p, i) => {
      const n = pts[i + 1], inside = p[0] > a && p[0] < b;
      if (!(inside && p[1] > y)) out.push(p); else out.push([p[0], y]);
      if (!n) return;
      // Where the outline crosses into or out of the wheel's place, it steps in or out.
      const on1 = [a, b].filter((e) => (p[0] - e) * (n[0] - e) < 0).sort((u, v) => (n[0] > p[0] ? u - v : v - u));
      for (const e of on1) {
        const at = r1(p[1] + ((n[1] - p[1]) * (e - p[0])) / (n[0] - p[0]));
        if (at <= y + 0.05) continue;
        const going = n[0] > p[0] ? e === a : e === b;
        out.push(...((going ? [[e, at], [e, y]] : [[e, y], [e, at]]) as Point[]));
      }
    });
    o.points = out.filter((p, i) => !i || Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]) > 0.02);
  }
}
export function newRally(id: RallyStart): Design {
  const q = RALLY[id], big = q.scale === '1/24', d = newDesign(q.scale), from = d.car.wheelbase, dt = d.drivetrain;
  d.name = q.raid ? 'New raid chassis' : 'New rally chassis';
  d.car.front.tyreD = d.car.rear.tyreD = q.tyre;
  d.car.wheelbase = q.wheelbase;
  moveRear(d, from, q.wheelbase);
  d.car.clearance = q.clearance;
  Object.assign(dt, big ? { layout: 'sidewinder', motor: 'fk180', gear: 'cr24-sw-50-10' } : { layout: 'anglewinder', motor: 'fc130', gear: 'si-aw-28-11' });
  dt.angle = big ? null : gearAngle(d);
  const { confirmed: _c, ...rules } = RULESETS[big ? 'rally24' : 'rally32'];
  Object.assign(d.rules, rules);
  dt.centre = meshAlong(d);
  dt.driven = 'both';
  dt.fourBy = 'belt';
  const axle = find(d.chassis, 'frontAxle')!.params, up = find(d.pod, 'uprights')!.params;
  axle.mount = 'bar';
  useFrontBearing(axle, bearingOf(d, axle.bearing));
  Object.assign(axle, { capTravel: q.travel, capSpring: 4 });
  useBearing(up, bearingOf(d, up.bearing));
  up.brace = true;
  find(d.pod, 'base')!.params.sideways = podSideways(d);
  startDrive(d);
  Object.assign(find(d.chassis, 'guide')!.params, { along: q.guide, holds: 'arm', armShape: 'solid', hingeBy: 'pin', press: 'cable', hingeL: q.arm, hingeRise: q.rise, hingeT: q.thick });
  if (q.raid) clearWheels(d);
  if (motorUp(d) < -0.1) { const was = dt.offset; dt.offset = r2(was + motorUp(d) - ROOM); keepMesh(d, was); }
  find(d.chassis, 'guide')!.params.hingeDrop = q.raid ? 3 : 1.5;
  fitGuide(d);
  postsOffArm(d);
  const z = spineUsual(d);
  find(d.chassis, 'fill')!.enabled = true;
  find(d.chassis, 'fill')!.params.areas = spinePlan(d, { ...z, high: Math.min(spineHighest(d), r1((q.raid ? 5 : 3) * factor(d))) });
  return d;
}
// The same car on a plain plate.
export function blankRally(id: RallyStart): Design {
  const d = newRally(id), plain = blankDesign(d.scale), from = plain.car.wheelbase;
  Object.assign(plain.car, structuredClone(d.car), { wheelbase: d.car.wheelbase });
  moveRear(plain, from, d.car.wheelbase);
  for (const type of ['outline', 'fill', 'bodyMounts', 'kickup'] as const) {
    const a = find(d.chassis, type)!, b = find(plain.chassis, type)!;
    a.enabled = b.enabled;
    Object.assign(a.params, b.params);
  }
  clearWheels(d);
  postsOffArm(d);
  return d;
}
