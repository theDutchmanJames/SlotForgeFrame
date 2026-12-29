// The parts a Carrera 1:24 chassis is made of (Digital 124 and Exclusiv from late 2005), as options any design can use:
// a motor holder with a loose axle bar, a hinged guide arm, a decoder on posts and a front axle under a bar. And a
// ready-made start with all of them. Sizes: docs/carrera-124-plan.md says where each comes from. Gears, bearings and
// the motor are from datasheets and shops; the screw places, the arm and the decoder's windows were read off photos.
import {
  newDesign, blankDesign, find, on, useBearing, useFrontBearing, moveRear, newShape, BEARINGS, GUIDES, type Design, type Feature, type GuideParams, type ChipParams, type Point,
} from './model.ts';
import { RULESETS } from './components.ts';

// The rear bearing holders on a bar of their own: its settings when the pod is built with one. Inline the crown gear
// turns where the bar would run, so it is for motors that lie across the car.
export function axleBar(d: Design) {
  const up = find(d.pod, 'uprights');
  return on(up) && up.params.bar && !d.pod.imported && !d.onePiece && d.drivetrain.layout !== 'inline' ? up.params : null;
}

// The guide on a hinged arm: where its hinge is and its outline from above, on the centre line it stands on.
export interface GuideArm { p: GuideParams; hinge: number; shape: Point[]; hub: number; stopAt: number; stopUp: number }
export function guideArm(d: Design): GuideArm | null {
  const g = find(d.chassis, 'guide');
  if (!on(g) || g.params.holds !== 'arm' || d.onePiece || d.chassis.imported) return null;
  return armOf(g.params);
}
export function armOf(p: GuideParams): GuideArm {
  const hinge = p.along + p.hingeL, H = Math.max(p.headW, p.neckW) / 2, W = p.neckW / 2, hub = Math.max(p.hingeD / 2 + 1.2, p.hingeT / 2);
  // The head narrows to the neck behind the guide, well ahead of the hinge.
  const n = Math.max(p.along + H * 0.5, Math.min(p.along + H * 1.75, hinge - Math.max(6, p.hingeL * 0.35)));
  const half: Point[] = [[p.along - H * 0.78, H * 0.62], [p.along - H * 0.35, H], [p.along + H * 0.45, H], [n, W], [hinge + hub, W]];
  const shape = [...half.map(([x, y]) => [x, y + p.side]), ...half.slice().reverse().map(([x, y]) => [x, p.side - y])];
  // Where the bar across the arm rests on the plate when the arm is all the way down, and how much it has moved there.
  const back = Math.max(4, Math.min(p.hingeL * 0.45, hinge - n - 2.2));
  return { p, hinge, shape, hub, stopAt: hinge - back, stopUp: (p.hingeDrop * back) / Math.max(1, p.hingeL) };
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
  const r = posts.params.padD / 2, xs = arm.shape.map((q) => q[0]), need = Math.max(arm.p.headW, arm.p.neckW) / 2 + Math.abs(arm.p.side) + arm.p.hingeGap + r + 1;
  let moved = 0;
  for (const q of posts.params.posts) if (q.along + r > Math.min(...xs) - 1 && q.along - r < Math.max(...xs) + 1 && q.side < need) { q.side = Math.round(need * 10) / 10; moved++; }
  return moved;
}

// Does the design use any of this? An older Frame, and Anvil's copy of the builder, would leave it out.
export function carreraParts(d: Design): boolean {
  if (d.onePiece || !d.chassis?.features) return false;
  const g = find(d.chassis, 'guide'), a = find(d.chassis, 'frontAxle'), m = find(d.chassis, 'podMounts'), up = find(d.pod, 'uprights'), l = find(d.pod, 'lugs'), b = find(d.pod, 'base');
  return !!((on(g) && g.params.holds === 'arm') || (on(a) && a.params.mount === 'bar') || (on(m) && m.params.slotL > 0) || (on(up) && (up.params.bar || up.params.tabNotch)) || (on(l) && l.params.frontY > 0)
    || b?.params.own || d.chassis.features.some((f) => f.type === 'chip' && on(f) && (f.params.onPosts || f.params.led || f.params.sw)));
}

// Carrera's own places and sizes.
export const CARRERA124 = { screws: { along: 41, front: 20, rear: 29, behind: 7 }, hinge: 33, arm: 48, board: { length: 38, width: 42, front: 4.3 } };

// Its decoder (20763) and its guide arm (85372), as settings to put in.
export const CARRERA_CHIP = { length: 38, width: 42, onPosts: true, postX: 3.7, postY: 37.8, postH: 6.5, led: true, ledX: 14.5, ledY: -13, sw: true, swX: 16.3, swY: 14 };
export const CARRERA_ARM = { hingeL: 48, hingeD: 1.5, neckW: 14, headW: 26, hingeT: 4, hingeDrop: 4, hingeRise: 1.5, press: 'leaf' as const };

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
