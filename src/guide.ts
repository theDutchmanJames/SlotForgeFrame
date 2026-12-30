// The guided setup: a new chassis set up one step at a time, in the order its parts depend on each other.
// Each step names the tools whose panels it shows; the panels are the ones Free editing uses, so every value
// stays yours to change later. Guided, not locked: Next never stops you, and any step can be reached from any
// other. Where you are in the guide is kept with the design.
//
// This module has no imports at run time (only types), so model.ts can use cleanGuide without a cycle.
import type { Check, Design, Point } from './model.ts';

export interface GuideStep {
  id: string;
  name: string;
  // The tools the step shows: the first one on arriving, the others listed under the step at the left.
  tools: string[];
  opt?: boolean;
  todo: string[];
  tip?: string;
  // Buttons under the tip: [action, icon, label].
  acts?: [string, string, string][];
}

// What the step called Extras offers, as tools of the usual menus.
export const EXTRA_TOOLS = ['kickup', 'kickfront', 'profile', 'rib', 'wall', 'tunnel', 'panel', 'level', 'window', 'cutout', 'rail', 'split', 'holder', 'wire', 'chip', 'tab', 'shoes', 'frontAxle', 'frontEnd', 'bodyPlate', 'centre', 'springs', 'shocks', 'steer', 'lighten', 'flex', 'podMounts', 'podOpening'];

export const GUIDE_STEPS: GuideStep[] = [
  { id: 'scale', name: 'Scale', tools: ['g-scale'],
    todo: ['Pick the scale of your car.', 'The next steps start from that scale’s usual sizes: you measure your own parts as you go.'],
    tip: 'A new scale starts the design again.' },
  { id: 'wheels', name: 'Wheels and axles', tools: ['wheels'],
    todo: ['Measure the <b>wheelbase</b>: rear axle centre to front axle centre.', 'Measure the <b>tyres</b> you will run, front and rear: across (Ø) and how wide, and the aluminium wheel under each.', 'Set how far each wheel’s middle is from the car’s middle (<b>Centre to side</b>), the <b>axle</b> and the <b>ground clearance</b>.'],
    tip: 'Calipers across the tread, not the sidewall bulge. The body’s arches show where the axles go.' },
  { id: 'guide', name: 'Guide', tools: ['guide'],
    todo: ['Pick the <b>guide</b> you will use.', 'Set how far ahead of the front axle it sits: drag it in the drawing, or type it.'],
    tip: 'The body’s nose sets how far forward it can go. Final check knows your rules’ limit for the guide lead.' },
  { id: 'size', name: 'Width and length', tools: ['g-size'],
    todo: ['Set how far the plate reaches <b>ahead of the front axle</b> and <b>behind the rear axle</b>.', 'Set its <b>width</b>.'],
    tip: 'Start from a plain rectangle: the next steps cut the arches and shape it.' },
  { id: 'arches', name: 'Wheel arches', tools: ['g-arches'],
    todo: ['Cut an arch at each axle, so the tyres clear the plate.', 'Check the room beside each tyre.'],
    tip: 'Fit to the tyres leaves 1 mm round them.' },
  { id: 'shape', name: 'Shape', tools: ['outline', 'trace'],
    todo: ['<b>Drag</b> the points in the drawing to shape the plate.', '<b>Add</b> a point where you need a corner, and take away the ones you don’t.', 'Or trace the outline from your body: <b>From body</b>, under this step at the left.'],
    tip: 'You draw one half: the other side follows.' },
  { id: 'pod', name: 'Pod and motor', tools: ['drivetrain', 'motorSeat', 'base', 'uprights', 'lugs'],
    todo: ['Pick how the motor drives the rear axle: <b>inline</b>, <b>sidewinder</b> or <b>anglewinder</b>.', 'Pick the <b>motor</b> and the <b>gears</b>.', 'The rest of the pod is under this step at the left: <b>Motor seat</b>, <b>Base plate</b>, <b>Axle uprights</b>, <b>Mount lugs</b>.'],
    tip: 'The chassis always closes round the pod: Final check says if it doesn’t.' },
  { id: 'mounts', name: 'Body mounts', tools: ['bodyMounts', 'body'],
    todo: ['Put a mount under each of the body’s posts.', 'Measure each post along the car from an axle, and out from the middle.'],
    tip: 'Load your body to see its posts over the chassis, or bring back posts you moved in Anvil.', acts: [['bodyload', 'body', 'Load a body STL'], ['fromanvil', 'send', 'Changes from Anvil']] },
  { id: 'inside', name: 'Inside', tools: ['fill', 'hand', 'edge'],
    todo: ['Pick a <b>layout</b>: closed, a frame, fully open, or closed and lattice parts together.', '<b>Divide the plate</b>, or draw shapes and lines on it, to make it yours.', 'Look for orange: those parts are not joined to the rest yet.'],
    tip: 'What you draw holds on to the pod, the mounts and the outline, and moves along with them.' },
  { id: 'extras', name: 'Extras', opt: true, tools: ['g-extras', ...EXTRA_TOOLS],
    todo: ['Add what else the chassis needs, or skip this step.'],
    tip: 'Each one opens here. Back to the list: <b>All extras</b>, under this step at the left.' },
  { id: 'check', name: 'Check and export', tools: ['g-check', 'rules'],
    todo: ['Look through what Final check found.', 'Fix what needs it: <b>Go to step</b> takes you there.', 'Export the chassis and the pod.'] },
];
export const IX = Object.fromEntries(GUIDE_STEPS.map((s, i) => [s.id, i])) as Record<string, number>;
export const LAST = GUIDE_STEPS.length - 1;

// Where you are: the step, the furthest step reached, the steps finished with Next, the step to return to after a
// jump back, and the tool last used on each step.
export interface GuideState { on: boolean; step: number; furthest: number; done: string[]; came: number | null; tools: Record<string, string> }

// A new design (Home › Guided setup) starts at Wheels: the scale was picked to start it. An existing design opened in the guide can
// go anywhere: everything is set already.
export const newGuide = (fresh: boolean): GuideState => (fresh
  ? { on: true, step: IX.wheels, furthest: IX.wheels, done: ['scale'], came: null, tools: {} }
  : { on: true, step: IX.wheels, furthest: LAST, done: [], came: null, tools: {} });

// raw: untrusted, read from a file.
export function cleanGuide(raw: any): GuideState | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const int = (v: unknown, lo: number, hi: number, dv: number) => (typeof v === 'number' && Number.isInteger(v) ? Math.min(hi, Math.max(lo, v)) : dv);
  const step = int(raw.step, 0, LAST, IX.wheels), furthest = Math.max(step, int(raw.furthest, 0, LAST, step));
  const ids = new Set(Object.keys(IX));
  const done = Array.isArray(raw.done) ? [...new Set(raw.done.filter((x: unknown) => typeof x === 'string' && ids.has(x)))] as string[] : [];
  const came = raw.came === null || raw.came === undefined ? null : int(raw.came, 0, LAST, -1);
  const tools: Record<string, string> = {};
  if (raw.tools && typeof raw.tools === 'object')
    for (const [k, v] of Object.entries(raw.tools)) if (ids.has(k) && typeof v === 'string' && GUIDE_STEPS[IX[k]].tools.includes(v)) tools[k] = v;
  return { on: raw.on !== false, step, furthest, done, came: came !== null && came > step ? came : null, tools };
}

// The step whose panels show a tool: -1 for a tool no step has (the guide gives way to Free editing).
export const stepOfTool = (tool: string) => (tool === 'check' ? LAST : GUIDE_STEPS.findIndex((s) => s.tools.includes(tool)));

// Moving to step i: by Next (the step you leave is done), Back, a jump (from the list, the bar, the drawing or
// Final check) or Return. A jump back remembers where you were, so one click takes you there again.
export function goStep(g: GuideState, i: number, how: 'next' | 'back' | 'jump' | 'return') {
  i = Math.max(0, Math.min(LAST, i));
  if (i === g.step) return g;
  if (how === 'next' && !g.done.includes(GUIDE_STEPS[g.step].id)) g.done.push(GUIDE_STEPS[g.step].id);
  if (how === 'jump' && i < g.step) g.came = Math.max(g.came ?? -1, g.step);
  if (g.came !== null && i >= g.came) g.came = null;
  g.step = i;
  g.furthest = Math.max(g.furthest, i);
  return g;
}

// Which step a line of Final check belongs to, by what it is about. The first match wins.
const CHECK_STEPS: [RegExp, string][] = [
  [/not joined to the rest|hangs on by|lattice was too fine|thinner than your printer/i, 'inside'],
  [/clearance|lowest point|over the rails|axle sits very low|^width /i, 'wheels'],
  [/^length |wheelbase/i, 'size'],
  [/motor['’]s (back )?shaft|^motor (back )?shaft|pinion runs off|pinion is pressed/i, 'pod'],
  [/guide/i, 'guide'],
  [/body/i, 'mounts'],
  [/tyre touches the chassis|tyres clear/i, 'arches'],
  [/front|shoes|spring|kick-up|profile|split|rib|wall|tunnel|panel|window|magnet|ballast|weight|lead|chip|wire|mould|cut-out/i, 'extras'],
  [/motor|pinion|gear|pod|axle tube|solder|seat|upright|bearing|rear axle/i, 'pod'],
  [/pieces|outline|plate|chassis/i, 'shape'],
];
export function stepOfCheck(title: string) {
  const hit = CHECK_STEPS.find(([re]) => re.test(title));
  return hit ? IX[hit[1]] : LAST;
}
// Each step's mark: 'b' something to fix, 'w' something to look at, '' nothing. Steps not reached yet stay
// unmarked: they are still to come.
export function guideMarks(rows: Pick<Check, 'ok' | 'soft' | 'title' | 'tool'>[], furthest: number) {
  const marks = GUIDE_STEPS.map(() => '' as '' | 'w' | 'b');
  for (const r of rows) {
    if (r.ok) continue;
    const i = r.tool ? LAST : stepOfCheck(r.title); // a tool the guide has no step for
    if (i > furthest) continue;
    if (!r.soft) marks[i] = 'b';
    else if (!marks[i]) marks[i] = 'w';
  }
  return marks;
}

// ------------------------------------------------------------ the plate's outline
// The outline is drawn as one half (y ≥ 0) from the nose to the tail; along the car x counts from the front
// axle, backwards. The rear axle is at the wheelbase.

const outlineOf = (d: Design) => (d.chassis.features.find((f) => f.type === 'outline')!.params as { points: Point[] }).points;
const r2 = (v: number) => Math.round(v * 100) / 100;
export const tyreInner = (d: Design, w: 'front' | 'rear') => d.car[w].inOut - d.car[w].tyreW / 2;
const axleX = (d: Design, w: 'front' | 'rear') => (w === 'front' ? 0 : d.car.wheelbase);

// How far the plate reaches ahead of the front axle and behind the rear one, and its width.
export function plateSize(d: Design) {
  const pts = outlineOf(d), xs = pts.map((p) => p[0]);
  return { front: r2(-Math.min(...xs)), rear: r2(Math.max(...xs) - d.car.wheelbase), width: r2(2 * Math.max(...pts.map((p) => p[1]))) };
}
// The least each end can reach: past the tyre, with a little to spare.
export const leastReach = (d: Design, w: 'front' | 'rear') => r2(d.car[w].tyreD / 2 + 2);

// A plain rectangle of the size given.
export function rectOutline(d: Design, size: { front: number; rear: number; width: number }): Point[] {
  const x0 = -size.front, x1 = d.car.wheelbase + size.rear, h = size.width / 2;
  return [[x0, 0], [x0, h], [x1, h], [x1, 0]].map(([x, y]) => [r2(x), r2(y)]);
}
// The rectangle a new design starts the Width and length step with: the usual reach, and wider than the gap
// between the tyres, so the next step has arches to cut.
export const startRect = (d: Design) => rectOutline(d, { ...plateSize(d), width: r2(2 * (Math.max(tyreInner(d, 'front'), tyreInner(d, 'rear')) + 4)) });

// A new size for the plate. The ends move as a piece (the nose and the tail keep their shape) and the arches stay
// at the axles; the width stretches what lies outside the tyres, so the arches keep their inner edges.
export function setPlateSize(d: Design, want: { front?: number; rear?: number; width?: number }) {
  const pts = outlineOf(d), now = plateSize(d);
  // What moves with an end: the points past the tyre, and past its arch.
  const fa = readArch(pts, 0), ra = readArch(pts, d.car.wheelbase);
  if (want.front !== undefined) {
    const front = Math.max(leastReach(d, 'front'), fa ? -fa.x0 + 1 : 0, want.front), dx = now.front - front, lim = Math.min(-(d.car.front.tyreD / 2 + 1), (fa?.x0 ?? 0) - 0.01);
    for (const p of pts) if (p[0] < lim) p[0] = r2(p[0] + dx);
  }
  if (want.rear !== undefined) {
    const rear = Math.max(leastReach(d, 'rear'), ra ? ra.x1 - d.car.wheelbase + 1 : 0, want.rear), dx = rear - now.rear, lim = Math.max(d.car.wheelbase + d.car.rear.tyreD / 2 + 1, (ra?.x1 ?? 0) + 0.01);
    for (const p of pts) if (p[0] > lim) p[0] = r2(p[0] + dx);
  }
  if (want.width !== undefined) {
    const oldH = now.width / 2, newH = Math.max(1, want.width / 2), lim = Math.min(tyreInner(d, 'front'), tyreInner(d, 'rear')) - 0.5;
    // Only the part outside the tyres' inner faces stretches, while both widths reach past them; otherwise all of it.
    const map = oldH > lim + 0.01 && newH > lim + 0.01 ? (y: number) => (y > lim ? lim + ((y - lim) * (newH - lim)) / (oldH - lim) : y) : (y: number) => (y * newH) / oldH;
    for (const p of pts) p[1] = r2(map(p[1]));
  }
}

// The half-outline's y at x: the highest where it crosses x (-1 where it does not reach).
export function yAt(pts: Point[], x: number) {
  let best = -1;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    if (x < Math.min(ax, bx) - 1e-9 || x > Math.max(ax, bx) + 1e-9) continue;
    best = Math.max(best, Math.abs(bx - ax) < 1e-9 ? Math.max(ay, by) : ay + ((by - ay) * (x - ax)) / (bx - ax));
  }
  return best;
}
// The plate's widest between x0 and x1.
export function maxYOver(pts: Point[], x0: number, x1: number) {
  return Math.max(yAt(pts, x0), yAt(pts, x1), ...pts.filter((p) => p[0] > x0 && p[0] < x1).map((p) => p[1]));
}
// The room beside a tyre: from the plate's widest along the tyre to the tyre's inner face (less than 0: they meet).
export function tyreRoom(d: Design, w: 'front' | 'rear') {
  const x = axleX(d, w), r = d.car[w].tyreD / 2;
  return r2(tyreInner(d, w) - maxYOver(outlineOf(d), x - r, x + r));
}
// An outline that runs from the nose to the tail without turning back on itself, as arches can be cut in.
export const runsForward = (pts: Point[]) => pts.every((p, i) => i === 0 || p[0] >= pts[i - 1][0] - 1e-6);

// The arch at an axle: a run of points level with each other across the axle, with the plate higher on both sides.
export function readArch(pts: Point[], ax: number) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const y = pts[i][1];
    if (Math.abs(pts[i + 1][1] - y) > 0.01 || pts[i][0] > ax + 0.01 || pts[i + 1][0] < ax - 0.01) continue;
    let a = i, b = i + 1;
    while (a > 0 && Math.abs(pts[a - 1][1] - y) <= 0.01) a--;
    while (b < pts.length - 1 && Math.abs(pts[b + 1][1] - y) <= 0.01) b++;
    if (a > 0 && b < pts.length - 1 && pts[a - 1][1] > y + 0.3 && pts[b + 1][1] > y + 0.3)
      return { a, b, x0: pts[a][0], x1: pts[b][0], len: r2(pts[b][0] - pts[a][0]), inY: r2(y) };
  }
  return null;
}
// The outline with the arch at ax cut len long, its inner edge inY from the middle (len 0: no arch). The plate's
// edge on either side of the arch stays where it was.
export function setArch(pts: Point[], ax: number, len: number, inY: number): Point[] {
  let p = pts.map((q) => [...q]);
  const old = readArch(p, ax);
  if (old) p.splice(old.a, old.b - old.a + 1);
  if (len <= 0) {
    // No arch: its shoulders, where they now lie on a straight edge, go too.
    if (old) for (const i of [old.a, old.a - 1]) {
      const [a, b, c] = [p[i - 1], p[i], p[i + 1]];
      if (a && b && c && Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) < 0.01) p.splice(i, 1);
    }
    return p;
  }
  const x0 = r2(ax - len / 2), x1 = r2(ax + len / 2);
  p = p.filter((q) => !(q[0] > x0 + 1e-6 && q[0] < x1 - 1e-6));
  const y0 = yAt(p, x0), y1 = yAt(p, x1);
  if (y0 < 0 || y1 < 0) throw new Error('The arch reaches past the end of the plate. Make it shorter, or the plate longer.');
  const y = r2(Math.max(0.5, Math.min(inY, y0 - 0.5, y1 - 0.5)));
  const k = p.findIndex((q) => q[0] > x0 + 1e-6);
  const before = p[k - 1], after = p[k];
  const add: Point[] = [];
  if (!(Math.abs(before[0] - x0) < 1e-6 && Math.abs(before[1] - y0) < 0.01)) add.push([x0, r2(y0)]);
  add.push([x0, y], [x1, y]);
  if (!(Math.abs(after[0] - x1) < 1e-6 && Math.abs(after[1] - y1) < 0.01)) add.push([x1, r2(y1)]);
  p.splice(k, 0, ...add);
  return p;
}
// An arch fitted to the tyre: 1 mm of room round it.
export const fittedArch = (d: Design, w: 'front' | 'rear') => ({ len: r2(d.car[w].tyreD + 2), inY: r2(tyreInner(d, w) - 1) });
export function fitArch(d: Design, w: 'front' | 'rear') {
  const f = fittedArch(d, w), o = d.chassis.features.find((x) => x.type === 'outline')!.params as { points: Point[] };
  o.points = setArch(o.points, axleX(d, w), f.len, f.inY);
}
export const archAt = (d: Design, w: 'front' | 'rear') => readArch(outlineOf(d), axleX(d, w));
export function cutArch(d: Design, w: 'front' | 'rear', len: number, inY: number) {
  const o = d.chassis.features.find((x) => x.type === 'outline')!.params as { points: Point[] };
  o.points = setArch(o.points, axleX(d, w), len, inY);
}
