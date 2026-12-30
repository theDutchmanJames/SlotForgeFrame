// The parts a Carrera 1:24 chassis is made of (Digital 124 and Exclusiv from late 2005), as options any design can use:
// a motor holder with a loose axle bar, a hinged guide arm, a decoder on posts and a front axle under a bar. And a
// ready-made start with all of them. Sizes: docs/carrera-124-plan.md says where each comes from. Gears, bearings and
// the motor are from datasheets and shops; the screw places, the arm and the decoder's windows were read off photos.
import {
  newDesign, blankDesign, find, on, hasSpacer, hasRecess, useBearing, useFrontBearing, moveRear, newShape, BEARINGS, GUIDES, type Design, type Feature, type GuideParams, type ChipParams, type Point,
} from './model.ts';
import { RULESETS } from './components.ts';
import { centreOn } from './centre.ts';
import { looseBody, podSpringsOn, shocksOn } from './springs.ts';
import { steerOn } from './steer.ts';

// The rear bearing holders on a bar of their own: its settings when the pod is built with one. Inline the crown gear
// turns where the bar would run, so it is for motors that lie across the car.
export function axleBar(d: Design) {
  const up = find(d.pod, 'uprights');
  return on(up) && up.params.bar && !d.pod.imported && !d.onePiece && !d.raid && d.drivetrain.layout !== 'inline' ? up.params : null;
}

// The guide on a hinged arm: where its hinge is and its outline from above, on the centre line it stands on.
export interface GuideArm {
  screwX: number | null; // where the bar over the arm is, with its screw
  p: GuideParams; hinge: number; hub: number; stopAt: number; stopUp: number;
  shapes: Point[][]; // its outlines from above, one or more that together make the arm
  spans: [number, number][]; // where the arm reaches the hinge, across the car
  clips: [number, number][]; // the hooks, when it clips on
}
export function guideArm(d: Design): GuideArm | null {
  const g = find(d.chassis, 'guide');
  if (!on(g) || g.params.holds !== 'arm' || d.onePiece || d.raid || d.chassis.imported) return null;
  return armOf(g.params);
}
// Half the head round the guide, from its nose to its back: [along from the guide, half the width]. Behind it a solid
// arm goes on as its neck, a V as its two legs.
export function headOf(p: GuideParams): Point[] {
  const vee = p.armShape === 'vee', H = vee ? Math.max(p.headW / 2, p.legW) : Math.max(p.headW, p.neckW) / 2, most = p.hingeL - 6;
  if (p.headForm === 'own' && p.headPts.length >= 2) {
    const pts = p.headPts.map(([x, y]) => [Math.min(x, most), y] as Point);
    return vee ? pts : [...pts, [Math.min(p.hingeL - 3, Math.max(pts[pts.length - 1][0] + 1, pts[pts.length - 1][0] + H * 0.6)), p.neckW / 2]];
  }
  const F = p.headFront || H * 0.78;
  const n = p.headBack ? Math.min(p.headBack, most) : vee ? Math.max(H * 0.6, Math.min(Math.max(H * 1.1, p.armScrewX + p.armScrewD / 2 + 2.4), most)) : Math.max(H * 0.5, Math.min(H * 1.75, p.hingeL - Math.max(6, p.hingeL * 0.35)));
  const nose: Point[] = p.headForm === 'square' ? [[-F, H]] : p.headForm === 'round' ? Array.from({ length: 13 }, (_, i) => { const q = (Math.PI / 2) * (i / 12); return [-F * Math.cos(q), H * Math.sin(q)]; }) : [[-F, H * 0.62], [-F * 0.45, H]];
  const back = Math.min(H * 0.45, n * 0.6);
  return [...nose, ...(vee ? [] : [[back, H]] as Point[]), [n, vee ? H : p.neckW / 2]];
}
export function armOf(p: GuideParams): GuideArm {
  const hinge = p.along + p.hingeL, vee = p.armShape === 'vee', clip = p.hingeBy === 'clips';
  const H = vee ? Math.max(p.headW / 2, p.legW) : Math.max(p.headW, p.neckW) / 2, W = p.neckW / 2, hub = clip ? p.rodD / 2 + 1.4 : Math.max(p.hingeD / 2 + 1.2, p.hingeT / 2);
  const both = (half: Point[]): Point[] => [...half.map(([x, y]) => [x, y + p.side]), ...half.slice().reverse().map(([x, y]) => [x, p.side - y])];
  const shapes: Point[][] = [], spans: [number, number][] = [];
  const head = headOf(p), n = p.along + head[head.length - 1][0], yn = head[head.length - 1][1], half: Point[] = head.map(([x, y]) => [x + p.along, y]);
  if (vee) {
    shapes.push(both(half));
    // The legs run out from the back of the head to the hinge, straight or bowed, and stay straight through the hinge.
    const w0 = p.legW / 2, w1 = (p.legEndW || p.legW) / 2, y0 = Math.max(w0, yn - w0), y1 = Math.max(w1 + 1, p.legS / 2), x0 = p.headForm === 'own' ? n - Math.max(2, p.legW) : Math.min(p.along + H * 0.3, n - 2), x1 = Math.max(n + 0.5, hinge - hub - 1.5), steps = p.legBow ? 16 : 1;
    const at = (x: number, side: number) => { const q = Math.min(1, Math.max(0, (x - x0) / (x1 - x0))); return y0 + (y1 - y0) * q + p.legBow * Math.sin(Math.PI * q) + side * (w0 + (w1 - w0) * q); };
    const xs = Array.from({ length: steps + 1 }, (_, i) => x0 + ((x1 - x0) * i) / steps), leg: Point[] = [...xs.map((x) => [x, at(x, -1)]), [hinge + hub, at(x1, -1)], [hinge + hub, at(x1, 1)], ...xs.slice().reverse().map((x) => [x, at(x, 1)])];
    // The rounding between the head's back edge and a leg.
    const yc = at(n, -1), a = Math.atan2(at(n + 0.5, -1) - yc, 0.5), open = Math.PI / 2 + a, r = Math.min(p.crotchR, Math.max(0, yc) * Math.tan(open / 2), (x1 - n) * 0.8 * Math.tan(open / 2)), web: Point[] = [];
    if (r > 0.05 && yc > 0.05) {
      const m = a / 2 - Math.PI / 4, k = r / Math.sin(open / 2), cx = n + k * Math.cos(m), cy = yc + k * Math.sin(m), from = Math.PI, to = a + Math.PI / 2;
      web.push([n - 0.5, yc + w0], [n - 0.5, cy]);
      for (let i = 0; i <= 12; i++) { const q = from + ((to - from) * i) / 12; web.push([cx + r * Math.cos(q), cy + r * Math.sin(q)]); }
      const e = web[web.length - 1];
      web.push([e[0], e[1] + w0]);
    }
    for (const s of [1, -1]) {
      for (const ring of web.length ? [leg, web] : [leg]) shapes.push(ring.map(([x, y]) => [x, p.side + s * y]));
      const e = [p.side + s * at(x1, -1), p.side + s * at(x1, 1)];
      spans.push([Math.min(...e), Math.max(...e)]);
    }
  } else {
    shapes.push(both([...half, [hinge + hub, W]]));
    spans.push([p.side - W, p.side + W]);
  }
  const clips: [number, number][] = vee || p.neckW < 11 ? spans : [[p.side - W, p.side - W + 4], [p.side + W - 4, p.side + W]];
  // Where the bar across the arm rests on the plate when the arm is all the way down, and how much its front edge has
  // moved there.
  const back = Math.max(4, Math.min(p.hingeL * 0.45, hinge - n - 2.2));
  return { p, screwX: vee || p.armScrew ? p.along + p.armScrewX : null, hinge, hub, shapes, spans, clips, stopAt: hinge - back, stopUp: (p.hingeDrop * (back + 1.5)) / Math.max(1, p.hingeL) };
}
// How far the arm reaches from its middle at a place along the car (0: it is not there).
export function armHalf(arm: GuideArm, x: number): number {
  let most = 0;
  for (const ring of arm.shapes) ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    if (Math.min(a[0], b[0]) > x || Math.max(a[0], b[0]) < x) return;
    const y = Math.abs(b[0] - a[0]) < 1e-9 ? Math.max(Math.abs(a[1] - arm.p.side), Math.abs(b[1] - arm.p.side)) : Math.abs(a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]) - arm.p.side);
    most = Math.max(most, y);
  });
  return most;
}

// A decoder on posts: the board from above, its posts, and the windows under its light and its switch.
export function chipBoard(p: ChipParams) {
  const x0 = p.along - p.length / 2;
  return {
    x0, x1: p.along + p.length / 2, y0: p.side - p.width / 2, y1: p.side + p.width / 2,
    posts: [1, -1].map((s) => [x0 + p.postX, p.side + (s * p.postY) / 2]),
    led: p.led ? { x: x0 + p.ledX, y: p.side + p.ledY, d: p.ledD } : null,
    sw: p.sw ? { x: x0 + p.swX, y: p.side + p.swY, l: p.swL, w: p.swW } : null,
  };
}

// Body posts that would stand in the hinged arm's opening move out beside it. Gives back how many moved.
export function postsOffArm(d: Design) {
  const arm = guideArm(d), posts = find(d.chassis, 'bodyMounts');
  if (!arm || !on(posts)) return 0;
  const r = posts.params.padD / 2;
  let moved = 0;
  for (const q of posts.params.posts) {
    let wide = 0;
    for (let x = q.along - r - 1; x <= q.along + r + 1; x += 0.5) wide = Math.max(wide, armHalf(arm, x));
    // The feet of the bar over the arm stand 3 mm wide beside it.
    if (arm.screwX !== null && Math.abs(q.along - arm.screwX) < r + 4) wide = Math.max(wide, Math.max(...[-4, 0, 4].map((x) => armHalf(arm, arm.screwX! + x))) + 3);
    const need = wide > 0 ? wide + Math.abs(arm.p.side) + arm.p.hingeGap + r + 1 : 0;
    if (q.side < need) { q.side = Math.round(need * 10) / 10; moved++; }
  }
  return moved;
}

// Does the design use any of this? An older Frame, and Anvil's copy of the builder, would leave it out.
export function carreraParts(d: Design): boolean {
  if (d.onePiece || d.raid || !d.chassis?.features) return false;
  const g = find(d.chassis, 'guide'), a = find(d.chassis, 'frontAxle'), m = find(d.chassis, 'podMounts'), up = find(d.pod, 'uprights'), l = find(d.pod, 'lugs'), b = find(d.pod, 'base');
  return !!(hasSpacer(d) || hasRecess(d) || d.printer.fixes || centreOn(d) || podSpringsOn(d) || shocksOn(d) || looseBody(d) || steerOn(d) || (on(g) && g.params.holds === 'arm') || (on(a) && a.params.mount === 'bar') || (on(m) && m.params.slotL > 0) || (on(up) && (up.params.bar || up.params.tabNotch)) || (on(l) && l.params.frontY > 0)
    || b?.params.own || d.chassis.features.some((f) => f.type === 'chip' && on(f) && (f.params.onPosts || f.params.led || f.params.sw)));
}

// Carrera's own places and sizes.
export const CARRERA124 = { screws: { along: 41, front: 20, rear: 29, behind: 7 }, hinge: 33, arm: 48, board: { length: 38, width: 42, front: 4.3 } };

// Its decoder (20763) and its guide arm (85372), as settings to put in.
export const CARRERA_CHIP = { length: 38, width: 42, onPosts: true, postX: 3.7, postY: 37.8, postH: 6.5, led: true, ledX: 14.5, ledY: -13, sw: true, swX: 16.3, swY: 14 };
export const CARRERA_ARM = { hingeL: 48, hingeD: 1.5, neckW: 14, headW: 26, hingeT: 4, hingeDrop: 4, hingeRise: 1.5, press: 'leaf' as const, armShape: 'solid' as const, hingeBy: 'pin' as const, armScrew: false, headForm: 'angled' as const, headFront: 0, headBack: 0 };
// NSR's drop arm (1232, 1233, 1234): 64 mm long; the rest read off a photo of it, so within a few millimetres.
export const DROP_ARM = { hingeL: 55, headW: 13, hingeT: 2.5, legW: 3.5, legEndW: 0, legT: 0, legBow: 0, crotchR: 6, headForm: 'angled' as const, headFront: 0, headBack: 0, legS: 34, rodD: 2, armScrewX: 10, hingeDrop: 4, hingeRise: 1, armShape: 'vee' as const, hingeBy: 'clips' as const };

// Home › Carrera 124.
export function newCarrera124(wheelbase = 105.5): Design {
  const d = newDesign('1/24'), from = d.car.wheelbase;
  d.name = 'New Carrera 124';
  Object.assign(d.drivetrain, { layout: 'sidewinder', motor: 'cr85426', gear: 'cr24-sw-50-10', centre: 15 });
  Object.assign(d.car, { axleD: 3, clearance: 2.5 });
  Object.assign(d.car.rear, { tyreD: 28, tyreW: 13, inOut: 35 });
  d.car.front.inOut = 35;
  const { confirmed: _c, ...rules } = RULESETS.carrera24;
  Object.assign(d.rules, rules);
  d.car.wheelbase = wheelbase;
  moveRear(d, from, wheelbase);
  const S = CARRERA124.screws, up = find(d.pod, 'uprights')!.params, lugs = find(d.pod, 'lugs')!.params, seat = find(d.pod, 'motorSeat')!.params;
  // The holders are as thick as the bearing is wide: any thicker and the motor's end runs into one.
  useBearing(up, BEARINGS.ball3);
  Object.assign(up, { bearing: 'ball3', thick: 2.5, bar: true, tabNotch: true, brace: false, buttress: false });
  // The can is 31 mm in one source and up to 32 in photos: half a millimetre of room at each end, and a strap.
  Object.assign(seat, { clear: 0.5, wall: 1.6, strap: true, strapW: 14, strapT: 2 });
  Object.assign(lugs, { patternX: S.along, patternY: S.rear, frontY: S.front, rearBehindAxle: S.behind, lugT: 3 });
  const guide = find(d.chassis, 'guide')!.params;
  Object.assign(guide, { guide: 'carrera', hole: GUIDES.carrera.hole, holds: 'arm', along: CARRERA124.hinge - CARRERA124.arm, ...CARRERA_ARM });
  const axle = find(d.chassis, 'frontAxle')!.params;
  useFrontBearing(axle, BEARINGS.ball3);
  Object.assign(axle, { mount: 'bar', bearing: 'ball3', bThick: 4 });
  const chip = newShape('chip', d) as Feature<'chip'>, B = CARRERA124.board;
  chip.editor = { name: 'Decoder 20763' };
  Object.assign(chip.params, CARRERA_CHIP, { along: B.front + B.length / 2, side: 0 });
  d.chassis.features.push(chip);
  postsOffArm(d);
  return d;
}

// The same on a plain plate (Home › Carrera 124 › Blank).
export function blankCarrera(): Design {
  const d = newCarrera124(), plain = blankDesign('1/24'), from = plain.car.wheelbase;
  plain.car.wheelbase = d.car.wheelbase;
  moveRear(plain, from, d.car.wheelbase);
  for (const type of ['outline', 'fill', 'bodyMounts', 'kickup'] as const) {
    const a = find(d.chassis, type)!, b = find(plain.chassis, type)!;
    a.enabled = b.enabled;
    Object.assign(a.params, b.params);
  }
  postsOffArm(d);
  return d;
}
