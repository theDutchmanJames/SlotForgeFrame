// The Wings workspace: its drawings (from behind, from above, from the side and on the car), what can be dragged in
// them, and its panels. The page (main.ts) hands it the small pieces of HTML every panel is made of.
import type { Check, Design } from './model.ts';
import { ENDPLATES, FIXINGS, FLAT_SIDES, KINDS, LEG_KINDS, PRINT_WAYS, PROFILES, WING_PRESETS, deckZ, groundZ, holesOf, isShaped, isTail, legPose, legWidth, legYs, pinsOf, placeAt, plateOpenings, round, tailPoint, wingPreset, wingWidth, wingSide } from './wings.ts';
import type { Seat, Section, Wing, XZ } from './wings.ts';

type NumOptions = { min?: number; max?: number; int?: number | boolean; tag?: string; value?: number };
export interface WingPage {
  esc: (s: unknown) => string;
  ico: (id: string, cls?: string) => string;
  f1: (v: number) => string;
  f2: (v: number) => string;
  num: (label: string, path: string, unit?: string, o?: NumOptions) => string;
  chk: (label: string, path: string) => string;
  sel: (label: string, path: string, options: Record<string, string>) => string;
  tiles: (path: string, list: string[][], cols?: number) => string;
  segBtn: (path: string, v: string, label: string) => string;
  S: (id: string, title: string, sum: string | null | undefined, body: string, o?: { open?: boolean; sw?: string }) => string;
  about: (...notes: string[]) => string;
  head: (eyebrow: string, title: string, text?: string) => string;
  kv: (rows: unknown[][]) => string;
}
/** Everything a drawing needs to know besides the wing. */
export interface WingScene {
  seat: Seat;
  tool: string;
  point: number | null;
  car: { rear: number; clearance: number; wheels: { x: number; r: number }[]; plate: [number, number]; body: XZ[] };
  drag: string | null;
}
const path = (pts: XZ[], shut = true) => (pts.length ? 'M' + pts.map(([x, y]) => `${round(x, 3)} ${round(y, 3)}`).join('L') + (shut ? 'Z' : '') : '');
const up = (pts: XZ[]): XZ[] => pts.map(([x, z]) => [x, -z]);
const elements = (s: ReturnType<typeof wingSide>): Section[] => [s.main, s.flap, s.flap2, ...s.upper].filter((q): q is Section => !!q);
const spread = (w: Wing, n = 32) => Array.from({ length: n + 1 }, (_, i) => -w.span / 2 + (w.span * i) / n);

// ------------------------------------------------------------ the four drawings, each in its own millimetres
interface Sheet { id: string; body: string; x0: number; x1: number; y0: number; y1: number; title: string; dim: string }
type Handle = (h: string, x: number, y: number, tip: string, i?: number) => string;

function sideSheet(w: Wing, sc: WingScene, hd: Handle): Sheet {
  const g = sc.seat.ground, out: string[] = [], tail = isTail(w), ys = legYs(w), y = tail ? 0 : ys[ys.length - 1], sd = wingSide(w, w.legs === 'plates' ? w.span / 2 : y), b = sd.box;
  const x0 = tail ? -4 : Math.min(b.x0, sd.leg.foot[0] - w.legD) - 2, x1 = tail ? w.chord + 5 : Math.max(b.x1, sd.leg.foot[0] + w.legD) + 2;
  const line = Array.from({ length: 41 }, (_, i): XZ => { const x = x0 + ((x1 - x0) * i) / 40; return [x, groundZ(w, x, y, g)]; });
  out.push(`<path class="wg-body" d="${path(up([...line, ...[...line].reverse().map(([x, z]): XZ => [x, z - w.wall])]))}"/>`);
  let top: number;
  const T = sc.tool;
  if (tail) {
    const n = 30, hi = Array.from({ length: n + 1 }, (_, i) => tailPoint(w, i / n, 0, g)), low = [...hi].reverse();
    out.push(`<path class="wg-wing" d="${path(up([...hi.map((q): XZ => [q.hx, q.hi]), ...low.map((q): XZ => [q.x, q.lo])]))}"/>`);
    top = Math.max(...hi.map((q) => q.hi));
    const end = hi[n];
    out.push(hd('tailH', end.hx, end.hi, 'Height at the back'), hd('chord', end.x, end.lo, 'Length'));
    for (const p of pinsOf(w)) out.push(pin(w, p.x, groundZ(w, p.x, y, g), p.below));
  } else {
    if (sd.plate.length) out.push(`<path class="wg-plate" fill-rule="evenodd" d="${path(up(sd.plate))}${plateOpenings(w, b).map((o) => path(up(o))).join('')}"/>`);
    for (const s of elements(sd)) out.push(`<path class="wg-wing" d="${path(up(s.pts))}"/>`);
    if (sd.gurney) out.push(`<path class="wg-wing" d="${path(up(sd.gurney))}"/>`);
    out.push(`<path class="wg-leg" d="${path(up(sd.leg.outline))}"/>`);
    const f = sd.leg.foot[0], foot = w.legD / 2 + (w.footX || (w.fix === 'glue' ? 0.6 : 0.5));
    for (const p of pinsOf(w, sd)) out.push(pin(w, p.x, groundZ(w, p.x, y, g), p.below));
    if (w.fix === 'glue' || w.collar) out.push(`<path class="${w.fix === 'glue' ? 'wg-glue' : 'wg-leg'}" d="${path(up([[f - foot, groundZ(w, f - foot, y, g)], [f + foot, groundZ(w, f + foot, y, g)], [f + foot, groundZ(w, f + foot, y, g) + w.footT], [f - foot, groundZ(w, f - foot, y, g) + w.footT]]))}"/>`);
    top = Math.max(sd.plate.length ? b.z1 : -99, sd.leg.top, ...elements(sd).flatMap((s) => s.pts.map((p) => p[1])));
    const lead = sd.main.lead;
    if (T === 'wing' || T === 'wingShape') out.push(hd('height', lead[0], lead[1], 'Height above the body'), hd('angle', sd.main.te[0], sd.main.te[1], 'Angle and chord'));
    if (T === 'wingShape' && sd.flap) out.push(hd('angle2', sd.flap.te[0], sd.flap.te[1], 'Flap angle and chord'));
    if (T === 'wingPlates' && sd.plate.length) {
      if (w.plate === 'own' && w.plateOwn) w.plateOwn.forEach(([u, v], i) => out.push(hd('wpt', b.x0 + u * (b.x1 - b.x0), b.z0 + v * (b.z1 - b.z0), 'Drag this point', i)));
      else {
        const mx = (b.x0 + b.x1) / 2, mz = (b.z0 + b.z1) / 2;
        out.push(hd('above', mx, b.z1, 'Above the wing'), hd('below', mx, b.z0, 'Below the wing'), hd('fwd', b.x0, mz, 'Ahead of the wing'), hd('aft', b.x1, mz, 'Behind the wing'));
      }
    }
    if (T === 'wingLegs') out.push(hd('legD', f + w.legD / 2, deckZ(w, f + w.legD / 2) + 1.4, 'Leg depth'), w.legs === 'plates' ? '' : hd('attach', sd.leg.att[0], sd.leg.att[1], 'Where the leg holds the wing'), w.legs === 'bent' ? hd('bend', f, deckZ(w, f) + 0.2, 'Foot ahead or behind') : '');
  }
  const low = Math.min(...line.map((q) => q[1])) - w.wall - Math.max(1.5, w.pinD + 1);
  return { id: 'wgside', body: out.join(''), x0, x1, y0: -top - 1, y1: -low, title: tail ? 'From the side, in the middle' : 'From the side, through a leg', dim: tail ? `${round(w.chord, 1)} long · ${round(w.tailH, 1)} high` : `chord ${w.chord.toFixed(1)} · ${w.angle.toFixed(1)}° · ${w.height.toFixed(1)} above the body` };
}
function pin(w: Wing, x: number, z: number, below: number) {
  if (w.fix === 'wire' || w.fix === 'screw') return `<rect class="wg-leg" x="${x - w.bossD / 2}" y="${-z - w.bossH}" width="${w.bossD}" height="${w.bossH}"/><rect class="wg-hole" x="${x - w.pinD / 2}" y="${-z - w.holeUp}" width="${w.pinD}" height="${w.holeUp + w.wall + 0.6}"/>`;
  const r = w.pinD / 2, shaft = `<rect class="wg-pin" x="${x - r}" y="${-z}" width="${w.pinD}" height="${w.fix === 'peg' ? w.wall + 0.15 : below}"/>`;
  if (w.fix === 'melt') return shaft + `<ellipse class="wg-stake" cx="${x}" cy="${-z + w.wall + w.pinD * 0.3}" rx="${w.pinD * 0.95}" ry="${w.pinD * 0.38}"/>`;
  if (w.fix === 'peg') return shaft + `<path class="wg-pin" d="M${x - r - w.barb} ${-z + w.wall + 0.15}H${x + r + w.barb}L${x + r * 0.65} ${-z + below}H${x - r * 0.65}Z"/>`;
  return shaft;
}
function rearSheet(w: Wing, sc: WingScene, hd: Handle): Sheet {
  const g = sc.seat.ground, out: string[] = [], tail = isTail(w), half = w.span / 2, T = w.plate === 'none' || tail ? 0 : w.plateT, H = half + T + 3, ys = isShaped(w) || tail ? spread(w, 48) : [-half, half];
  const fx = tail ? w.chord * 0.7 : wingSide(w).leg.foot[0], deck = Array.from({ length: 41 }, (_, i): XZ => { const y = -H + (2 * H * i) / 40; return [y, groundZ(w, fx, y, g)]; });
  const floor = () => out.push(`<path class="wg-body" d="${path(up([...deck, ...[...deck].reverse().map(([x, z]): XZ => [x, z - w.wall])]))}"/>`);
  let top = 0;
  floor();
  if (tail) {
    const rows = ys.map((y) => { const q = Array.from({ length: 13 }, (_, i) => tailPoint(w, i / 12, y, g)); return [y, Math.max(...q.map((p) => p.hi)), Math.min(...q.map((p) => p.lo))]; });
    out.push(`<path class="wg-wing" d="${path(up([...rows.map((r): XZ => [r[0], r[1]]), ...[...rows].reverse().map((r): XZ => [r[0], r[2]])]))}"/>`);
    top = Math.max(...rows.map((r) => r[1]));
    out.push(hd('span', half, rows[rows.length - 1][1], 'Width'));
    for (const y of legYs(w)) for (const p of pinsOf(w)) out.push(pin(w, y, groundZ(w, p.x, y, g), p.below));
  } else {
    const at = ys.map((y) => ({ y, s: wingSide(w, y) })), tip = at[0].s, b = tip.box;
    const legs = legYs(w).map((y) => ({ y, s: wingSide(w, y), pose: legPose(w, y, undefined, g) }));
    const drawLegs = () => legs.forEach(({ y, s, pose }) => {
      const W = legWidth(w) / 2, z1 = w.legs === 'swan' ? s.leg.top : s.leg.att[1] + 0.2, [fxx, fy] = pose.foot, z0 = groundZ(w, fxx, fy, g);
      out.push(`<path class="wg-leg" d="${path(up([[y - W, z1], [y + W, z1], [fy + W, z0], [fy - W, z0]]))}"/>`);
      const F = W + (w.footY || 0.5);
      if (w.fix === 'glue' || w.collar) out.push(`<path class="${w.fix === 'glue' ? 'wg-glue' : 'wg-leg'}" d="${path(up([[fy - F, groundZ(w, fxx, fy - F, g)], [fy + F, groundZ(w, fxx, fy + F, g)], [fy + F, groundZ(w, fxx, fy + F, g) + w.footT], [fy - F, groundZ(w, fxx, fy - F, g) + w.footT]]))}"/>`);
      if (pose.pins.length) out.push(pin(w, pose.pins[0].y, groundZ(w, pose.pins[0].x, pose.pins[0].y, g), pose.pins[0].below));
    });
    const lens = elements(at[0].s).length, flapHalf = (half * w.flapW) / 100, zs = (p: XZ[]) => [Math.max(...p.map((q) => q[1])), Math.min(...p.map((q) => q[1]))];
    if (w.legs !== 'swan') drawLegs();
    for (let e = 0; e < lens; e++) {
      const isFlap = w.element2 && w.flapW < 100 && e > 0 && !(w.kind === 'biplane' && e === (w.element3 ? 3 : 2));
      const some = isFlap ? spread({ ...w, span: flapHalf * 2 }, 24).map((y) => ({ y, s: wingSide(w, y) })) : at, rows = some.map((q) => [q.y, ...zs(elements(q.s)[e].pts)]);
      out.push(`<path class="wg-wing" d="${path(up([...rows.map((r): XZ => [r[0], r[1]]), ...[...rows].reverse().map((r): XZ => [r[0], r[2]])]))}"/>`);
    }
    if (tip.gurney) { const lim = (Math.min(half, w.element2 ? flapHalf : half) * Math.min(100, w.gurneyW)) / 100, rows = at.filter((q) => Math.abs(q.y) <= lim + 0.01).map((q) => [q.y, ...zs(q.s.gurney!)]); if (rows.length > 1) out.push(`<path class="wg-wing" d="${path(up([...rows.map((r): XZ => [r[0], r[1]]), ...[...rows].reverse().map((r): XZ => [r[0], r[2]])]))}"/>`); }
    if (w.legs === 'swan') drawLegs();
    if (T) {
      const cz = (b.z0 + b.z1) / 2, lean = Math.tan((w.plateLean * Math.PI) / 180);
      for (const s of [1, -1]) {
        const y = (z: number, o: number) => s * (half + o + (z - cz) * lean);
        out.push(`<path class="wg-plate" d="${path(up([[y(b.z0, 0), b.z0], [y(b.z0, T), b.z0], [y(b.z1, T), b.z1], [y(b.z1, 0), b.z1]]))}"/>`);
        if (w.plateFootW) { const a = y(b.z0, w.plateFootW > 0 ? 0 : T), c = a - s * w.plateFootW; out.push(`<path class="wg-plate" d="${path(up([[a, b.z0], [c, b.z0], [c, b.z0 + w.plateFootT], [a, b.z0 + w.plateFootT]]))}"/>`); }
      }
    }
    top = Math.max(T ? b.z1 : -99, ...at.flatMap((q) => elements(q.s).map((e) => zs(e.pts)[0])), ...(w.legs === 'swan' ? legs.map((l) => l.s.leg.top) : []));
    const tz = tip.main.pts[0][1], mz = wingSide(w, 0).main.pts[0][1];
    if (sc.tool === 'wing' || sc.tool === 'wingShape') out.push(hd('span', half, tz, 'Span'));
    if (sc.tool === 'wingShape') {
      if (w.stations) w.stations.forEach((q, i) => out.push(hd('stUp', (q.at / 100) * half * 0.94, wingSide(w, (q.at / 100) * half).main.pts[0][1], 'How high the wing is here', i)));
      else out.push(hd('arch', -half * 0.94, tz, 'Tips higher or lower'), hd('dip', 0, mz, 'The middle deeper or higher'));
    }
    if (sc.tool === 'wingLegs' && w.legs !== 'plates') {
      if (w.count > 1) out.push(hd('spacing', w.spacing / 2, legs.at(-1)!.s.leg.att[1] * 0.5, 'Legs apart'));
      if (w.count === 4) out.push(hd('spacing2', w.spacing2 / 2, legs.at(-1)!.s.leg.att[1] * 0.35, 'Outer legs apart'));
    }
  }
  const low = Math.min(...deck.map((q) => q[1])) - w.wall - Math.max(1.5, w.pinD + 1);
  return { id: 'wgrear', body: out.join(''), x0: -H, x1: H, y0: -top - 1, y1: -low, title: 'From behind', dim: `span ${w.span.toFixed(1)}${T ? ` · ${(w.span + 2 * T).toFixed(1)} over the endplates` : ''}` };
}
function topSheet(w: Wing, sc: WingScene, hd: Handle): Sheet {
  const out: string[] = [], tail = isTail(w), half = w.span / 2, T = w.plate === 'none' || tail ? 0 : w.plateT, shaped = isShaped(w) || tail, ys = shaped ? spread(w, w.tipR ? 64 : 40) : [-half, half];
  let x0 = Infinity, x1 = -Infinity;
  const band = (rows: XZ[][]) => { for (const r of rows) { x0 = Math.min(x0, r[0][1]); x1 = Math.max(x1, r[1][1]); } return path([...rows.map((r) => r[0]), ...rows.map((r) => r[1]).reverse()]); };
  if (tail) out.push(`<path class="wg-wing" d="${band(ys.map((y) => [[y, tailPoint(w, 0, y).x], [y, Math.max(tailPoint(w, 1, y).hx, tailPoint(w, 1, y).x)]]))}"/>`);
  else {
    const at = ys.map((y) => ({ y, s: wingSide(w, y) })), n = elements(at[0].s).length, flapHalf = (half * w.flapW) / 100;
    const legs = () => legYs(w).forEach((y) => { const s = wingSide(w, y), p = legPose(w, y, s, sc.seat.ground), W = legWidth(w) / 2, xs = s.leg.outline.map((q) => q[0]), c = Math.cos((p.turn * Math.PI) / 180), d = Math.sin((p.turn * Math.PI) / 180); out.push(`<path class="wg-leg" d="${path(([[Math.min(...xs), -W], [Math.max(...xs), -W], [Math.max(...xs), W], [Math.min(...xs), W]] as XZ[]).map(([x, q]): XZ => { const dx = x - s.leg.att[0]; return [y + dx * d + q * c, s.leg.att[0] + dx * c - q * d]; }))}"/>`); });
    if (w.legs !== 'swan') legs();
    for (let e = 0; e < n; e++) {
      const isFlap = w.element2 && w.flapW < 100 && e > 0 && !(w.kind === 'biplane' && e === (w.element3 ? 3 : 2)), some = isFlap ? spread({ ...w, span: flapHalf * 2 }, 24).map((y) => ({ y, s: wingSide(w, y) })) : at;
      out.push(`<path class="wg-wing" d="${band(some.map((q) => { const xs = elements(q.s)[e].pts.map((p) => p[0]); return [[q.y, Math.min(...xs)], [q.y, Math.max(...xs)]]; }))}"/>`);
    }
    if (w.legs === 'swan') legs();
    if (T) {
      const b = at[0].s.box, toe = Math.tan((w.plateToe * Math.PI) / 180), cx = (b.x0 + b.x1) / 2;
      for (const s of [1, -1]) { const y = (x: number, o: number) => s * (half + o + (x - cx) * toe); out.push(`<path class="wg-plate" d="${path([[y(b.x0, 0), b.x0], [y(b.x0, T), b.x0], [y(b.x1, T), b.x1], [y(b.x1, 0), b.x1]])}"/>`); }
      x0 = Math.min(x0, b.x0); x1 = Math.max(x1, b.x1);
    }
    for (const l of legYs(w)) { const f = wingSide(w, l).leg; if (w.legs === 'swan') x1 = Math.max(x1, f.foot[0] + w.legD / 2); }
  }
  for (const h of holesOf(w, sc.seat.ground)) if (w.pins > 0 || w.fix === 'screw') out.push(`<circle class="wg-hole" cx="${h.y}" cy="${h.x}" r="${h.d / 2}"/>`);
  if (sc.tool === 'wing' || sc.tool === 'wingShape') {
    const p = placeAt({ ...w, tipR: 0 }, half);
    if (sc.tool === 'wingShape' && w.stations && !tail) w.stations.forEach((q, i) => out.push(hd('stBack', (q.at / 100) * half * 0.97, placeAt({ ...w, tipR: 0 }, (q.at / 100) * half).back, 'How far back the wing is here', i)));
    else if (sc.tool === 'wingShape') out.push(hd('sweep', half * 0.97, p.back, 'Tips back or forward'), hd('taper', half * 0.97, p.back + w.chord * p.k, 'Chord at the tips'));
  }
  return { id: 'wgtop', body: out.join(''), x0: -half - T - 3, x1: half + T + 3, y0: x0 - 1, y1: x1 + 1, title: 'From above, the front at the top', dim: '' };
}
function carSheet(w: Wing, sc: WingScene, hd: Handle): Sheet {
  const { car, seat } = sc, X = car.rear + w.px, Z = seat.z, out: string[] = [], tail = isTail(w), sd = wingSide(w), put = (pts: XZ[]) => path(pts.map(([x, z]): XZ => [x + X, -(z + Z)]));
  if (car.body.length) out.push(`<path class="wg-car" d="${path(up(car.body))}"/>`);
  out.push(`<rect class="wg-chassis" x="${car.plate[0]}" y="${-car.clearance - 1.5}" width="${car.plate[1] - car.plate[0]}" height="1.5"/>`);
  for (const q of car.wheels) out.push(`<circle class="wg-tyre" cx="${q.x}" cy="${-q.r}" r="${q.r}"/>`);
  let high = 0;
  if (tail) { const hi = Array.from({ length: 21 }, (_, i) => tailPoint(w, i / 20, 0, seat.ground)); out.push(`<path class="wg-wing" d="${put([...hi.map((q): XZ => [q.hx, q.hi]), ...[...hi].reverse().map((q): XZ => [q.x, q.lo])])}"/>`); high = Math.max(...hi.map((q) => q.hi)); }
  else {
    out.push(`<path class="wg-leg" d="${put(sd.leg.outline)}"/>`);
    if (sd.plate.length) out.push(`<path class="wg-plate" d="${put(sd.plate)}"/>`);
    else for (const s of elements(sd)) out.push(`<path class="wg-wing" d="${put(s.pts)}"/>`);
    high = Math.max(sd.plate.length ? sd.box.z1 : 0, sd.leg.top);
  }
  const mid = tail ? w.chord / 2 : (sd.box.x0 + sd.box.x1) / 2, mz = tail ? high / 2 : (sd.box.z0 + sd.box.z1) / 2;
  if (sc.tool === 'wing') out.push(hd('move', X + mid, Z + mz, w.seat && seat.read ? 'Drag the wing along the car, or up and down' : 'Drag the wing to where it goes'));
  const xs = car.body.map((q) => q[0]), zs = car.body.map((q) => q[1]), r = Math.max(...car.wheels.map((q) => q.r));
  return { id: 'wgcar', body: `<path class="wg-road" d="M${Math.min(car.plate[0], ...xs) - 4} 0H${Math.max(car.plate[1], X + sd.box.x1, ...xs) + 4}"/>` + out.join(''), x0: Math.min(car.plate[0], -r, ...xs) - 4, x1: Math.max(car.plate[1], X + (tail ? w.chord : sd.box.x1), ...xs) + 4, y0: -Math.max(Z + high, 2 * r, ...zs) - 2, y1: 1.5, title: 'On the car', dim: `${w.px.toFixed(1)} behind the rear axle · top ${(Z + high).toFixed(1)} above the track` };
}

/** The whole drawing: from behind and above at the left, the side at the right, the car under them. */
export interface WingLayout { viewBox: number[]; total: number; at: { k: number; x: number; y: number }[] }
export function wingDrawing(sc: WingScene, held?: WingLayout): { layout: WingLayout; html: string } {
  const w = sc.seat.wing, sheets: { s: Sheet; k: number; x: number; y: number }[] = [];
  // Handles keep their size on the page whatever the scale of their drawing.
  const total = held?.total ?? w.span + 2 * (w.plate === 'none' ? 0 : w.plateT) + 6, big = total * 0.0105;
  const handles = (k: number, own = false): Handle => (h, x, y, tip, i) => { const r = big / k, on = h === 'wpt' && i === sc.point; return h === 'wpt' ? `<rect class="hd ${on ? 'on' : ''}" data-drag="wpt" data-i="${i}" x="${x - r}" y="${(own ? y : -y) - r}" width="${2 * r}" height="${2 * r}" style="stroke-width:${r * 0.25}"><title>${tip}</title></rect>` : `<circle class="hd wgh ${sc.drag === h ? 'on' : ''}" data-drag="wh" data-h="${h}" ${i != null ? `data-i="${i}"` : ''} cx="${x}" cy="${own ? y : -y}" r="${r * 1.15}" style="stroke-width:${r * 0.3}"><title>${tip}</title></circle>`; };
  const none: Handle = () => '';
  const probe = sideSheet(w, sc, none), kSide = held?.at[2].k ?? Math.min(4, Math.max(0.8, (total * 0.62) / (probe.x1 - probe.x0)));
  const rear = rearSheet(w, sc, handles(1)), top = topSheet(w, sc, handles(1, true)), side = sideSheet(w, sc, handles(kSide)), fs = total * 0.026, gap = total * 0.09;
  const cp = carSheet(w, sc, none), right = total + gap, width = right + (side.x1 - side.x0) * kSide, kCar = held?.at[3].k ?? Math.min(1.1, width / (cp.x1 - cp.x0)), car = carSheet(w, sc, handles(kCar));
  // Labels stand above each drawing.
  const head = fs * 3.1, place = (s: Sheet, k: number, x: number, y: number) => { sheets.push({ s, ...(held?.at[sheets.length] ?? { k, x: x - s.x0 * k, y: y + head - s.y0 * k }) }); return y + head + (s.y1 - s.y0) * k; };
  const y1 = place(rear, 1, 0, fs * 3.4), y2 = place(top, 1, 0, y1 + fs * 0.6), y3 = place(side, kSide, right, fs * 3.4), bottom = place(car, kCar, 0, Math.max(y2, y3) + fs * 0.6);
  const html = sheets.map(({ s, k, x, y }) => `<g id="${s.id}" transform="translate(${round(x, 3)} ${round(y, 3)}) scale(${round(k, 4)})">${s.body}</g>
    <text class="ins-lbl" style="font-size:${fs * 0.74}px" x="${x + s.x0 * k}" y="${y + s.y0 * k - fs * 1.75}">${s.title}</text><text class="ins-dimt wg-dim" style="font-size:${fs * 0.86}px" x="${x + s.x0 * k}" y="${y + s.y0 * k - fs * 0.55}">${s.dim}</text>`).join('').replace(/class="(wg-(?:wing|plate|leg|pin|glue|hole))"/g, (_, c: string) => {
    // A click on a part opens its settings.
    const tool = c === 'wg-wing' ? 'wingShape' : c === 'wg-plate' ? 'wingPlates' : 'wingLegs';
    return `class="${c}" ${sc.tool === tool ? '' : `data-act="tool" data-tool="${tool}"`}`;
  });
  return { layout: held ?? { viewBox: [-fs, -fs * 0.4, width + 2 * fs, bottom + fs * 1.2], total, at: sheets.map(({ k, x, y }) => ({ k, x, y })) }, html };
}

/** Moves what a handle stands for. `p`: the mouse in the drawing's own millimetres [across, up]; `was`: the wing when the drag began. */
export function dragWing(w: Wing, h: string, i: number, p: XZ, was: Wing, start: XZ, fine: boolean, seat: Seat): void {
  const s = fine ? 0.05 : 0.5, t = (v: number, lo: number, hi: number, step = s) => Math.min(hi, Math.max(lo, round(Math.round(v / step) * step, 2))), half = w.span / 2, dx = p[0] - start[0], dz = p[1] - start[1], fineStep = fine ? 0.05 : 0.1, deg = fine ? 0.1 : 0.5;
  if (h === 'span') w.span = t(2 * Math.max(3, p[0]), 5, 150);
  else if (h === 'height') w.height = t(was.height + dz, 0.5, 60, fineStep);
  else if (h === 'angle' || h === 'angle2') {
    // From the front edge of the element to the mouse: its length and its angle, as much longer and turned as the mouse moved it.
    const ys = legYs(was), y = was.legs === 'plates' ? half : ys[ys.length - 1], q = wingSide(was, y), el = h === 'angle' ? q.main : q.flap!, o = el.lead, x = el.te[0] - o[0], z = el.te[1] - o[1], k = Math.hypot(x + dx, z + dz) / Math.hypot(x, z), turn = ((Math.atan2(z + dz, x + dx) - Math.atan2(z, x)) * 180) / Math.PI;
    if (h === 'angle') { w.chord = t(was.chord * k, 1, 40, fineStep); w.angle = t(was.angle + turn, -10, 45, deg); } else { w.chord2 = t(was.chord2 * k, 0.5, 30, fineStep); w.angle2 = t(was.angle2 + turn, -10, 70, deg); }
  } else if (h === 'chord') w.chord = t(was.chord + dx, 1, 40, fineStep);
  else if (h === 'tailH') { w.tailH = t(was.tailH + dz, 0.2, 30, fineStep); w.tailOver = t(was.tailOver + dx, -10, 15, fineStep); }
  else if (h === 'above') w.above = t(was.above + dz, 0, 40, fineStep);
  else if (h === 'below') w.below = t(was.below - dz, 0, 40, fineStep);
  else if (h === 'fwd') w.fwd = t(was.fwd - dx, 0, 30, fineStep);
  else if (h === 'aft') w.aft = t(was.aft + dx, 0, 30, fineStep);
  else if (h === 'legD') w.legD = t(was.legD + 2 * dx, 0.5, 30, fineStep);
  else if (h === 'attach') w.attach = t(was.attach + (dx / was.chord) * 100, 5, 95, 1);
  else if (h === 'bend') w.bend = t(was.bend + dx, -30, 30, fineStep);
  else if (h === 'spacing') w.spacing = t(2 * Math.max(0.5, p[0]), 0, 140);
  else if (h === 'spacing2') w.spacing2 = t(2 * Math.max(0.5, p[0]), 0, 140);
  else if (h === 'arch') w.arch = t(was.arch - dz, -20, 20, fineStep);
  else if (h === 'dip') w.dip = t(was.dip - dz, -15, 15, fineStep);
  else if (h === 'sweep') w.sweep = t(was.sweep + dz, -30, 30, fineStep);
  else if (h === 'taper') w.taper = t(was.taper + (dz / was.chord) * 100, 20, 200, 1);
  else if (h === 'stUp' && w.stations?.[i]) w.stations[i].up = t(was.stations![i].up + dz, -40, 40, fineStep);
  else if (h === 'stBack' && w.stations?.[i]) w.stations[i].back = t(was.stations![i].back + dz, -40, 40, fineStep);
  else if (h === 'move') {
    w.px = t(was.px + dx, -250, 250);
    // On a body the wing stays on it: up and down is its own height. Without one it is where the body would be.
    if (seat.read && !isTail(w)) w.height = t(was.height + dz, 0.5, 60); else if (!seat.read) w.pz = t(was.pz + dz, 0, 150);
  }
}

// ------------------------------------------------------------ a picture of a wing, seen at an angle
export function wingPicture(w: Wing): string {
  const at = (x: number, y: number, z: number): XZ => [y * 0.86 + x * 0.6, -z * 0.95 + x * 0.36 - y * 0.24], half = w.span / 2, out: string[] = [], all: XZ[] = [];
  const add = (cls: string, pts: XZ[], shut = true) => { all.push(...pts); out.push(`<path class="${cls}" d="${path(pts, shut)}"/>`); };
  if (isTail(w)) {
    const ys = spread(w, 28), n = 10, q = (i: number, j: number) => tailPoint(w, i / n, ys[j]);
    // The deck it lies on, its top, then the face at the back.
    add('wp-deck', [at(-6, -half - 5, -deckZ(w, 6)), at(-6, half + 5, -deckZ(w, 6)), at(w.chord, half + 5, deckZ(w, w.chord)), at(w.chord, -half - 5, deckZ(w, w.chord))]);
    for (let j = ys.length - 2; j >= 0; j--) for (let i = 0; i < n; i++) { const c = [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)], hs = [ys[j], ys[j], ys[j + 1], ys[j + 1]]; add(i > n * 0.75 ? 'wp-top hi' : 'wp-top', c.map((p, k) => at(p.hx, hs[k], p.hi))); }
    add('wp-face', [...ys.map((y) => { const p = tailPoint(w, 1, y); return at(p.hx, y, p.hi); }), ...[...ys].reverse().map((y) => { const p = tailPoint(w, 1, y); return at(p.x, y, p.lo); })]);
  } else {
    const ys = isShaped(w) ? spread(w, 24) : [-half, half], sides = ys.map((y) => wingSide(w, y)), tip = sides[0];
    const plate = (s: number) => { if (tip.plate.length) add('wp-plate', tip.plate.map(([x, z]) => at(x, s * half, z))); };
    const legs = () => { for (const y of [...legYs(w)].reverse()) { const s = wingSide(w, y), W = Math.max(0.5, legWidth(w) / 2); add('wp-leg', s.leg.outline.map(([x, z]) => at(x, y + W, z))); add('wp-leg', s.leg.outline.map(([x, z]) => at(x, y - W, z))); } };
    plate(1);
    if (w.legs !== 'swan') legs();
    elements(tip).forEach((_, e) => {
      for (let j = ys.length - 2; j >= 0; j--) { const a = elements(sides[j])[e], b = elements(sides[j + 1])[e], line = (s: Section, y: number) => [0, 0.08, 0.25, 0.5, 0.75, 1].map((f) => { const p = f === 1 ? s.te : s.top(f); return at(p[0], y, p[1]); }); add('wp-top', [...line(a, ys[j]), ...line(b, ys[j + 1]).reverse()]); }
      add('wp-line', ys.map((y, j) => { const p = elements(sides[j])[e].te; return at(p[0], y, p[1]); }), false);
      add('wp-line', ys.map((y, j) => { const p = elements(sides[j])[e].pts[0]; return at(p[0], y, p[1]); }), false);
    });
    if (w.legs === 'swan') legs();
    plate(-1);
  }
  const xs = all.map((p) => p[0]), zs = all.map((p) => p[1]), x0 = Math.min(...xs) - 1, y0 = Math.min(...zs) - 1;
  return `<svg viewBox="${round(x0, 1)} ${round(y0, 1)} ${round(Math.max(...xs) + 1 - x0, 1)} ${round(Math.max(...zs) + 1 - y0, 1)}">${out.join('')}</svg>`;
}

// ------------------------------------------------------------ the panels
export const WING_TOOLS: [string, string][] = [['wing', 'Start and place'], ['wingShape', 'Shape'], ['wingPlates', 'Endplates'], ['wingLegs', 'Legs and fixing'], ['wingPrint', 'Print']];
const PLATE_ICONS: Record<string, string> = { gt3: '<path d="M7 18l4 2h16V5H10L7 8z"/>', rect: '<path d="M7 5h20v15H7z"/>', round: '<rect x="7" y="5" width="20" height="15" rx="4"/>', tall: '<path d="M7 21h20V4H14L7 7z"/>', corners: '<path d="M7 11a7 7 0 0 1 7-7h11l2 2v11l-3 3H10l-3-3z"/>', none: '<path d="M7 9h20M7 13h20" stroke-dasharray="3 2"/>', own: '<path d="M7 19c3-12 9-16 20-14l-2 15z"/>' };
const KIND_ICONS: Record<string, string> = { wing: '<path d="M5 7h24M5 4v7M29 4v7M12 7v14M22 7v14"/>', biplane: '<path d="M5 5h24M5 12h24M5 3v12M29 3v12M12 12v9M22 12v9"/>', duck: '<path d="M4 19c10 0 18-2 25-11v11z"/>', whale: '<path d="M4 18c4-3 7-4 11-4h10V9h4v6l-3 4z"/>' };
const LEG_ICONS: Record<string, string> = { swan: '<path d="M6 8h16M22 8c4 0 4 2 4 5v8M6 8v3"/>', posts: '<path d="M5 7h24M12 7v14M22 7v14"/>', bent: '<path d="M7 6h18M15 6c0 9 7 6 7 15"/>', plates: '<path d="M7 7h20M7 4v17M27 4v17"/>' };
const FIX_ICONS: Record<string, string> = { melt: '<path d="M17 3v12M11 21c2-4 10-4 12 0"/>', glue: '<path d="M8 15h18M12 15v-6h10v6"/><circle cx="17" cy="20" r="1.5"/>', wire: '<path d="M6 13h22M14 3v18M20 3v18"/>', screw: '<path d="M6 9h22M17 4v13M12 20h10M14 12l6 2M14 15l6 2"/>', peg: '<path d="M6 8h22M15 8v5l-3 2 4 6M19 8v5l3 2-4 6"/>' };
const PRINT_ICONS: Record<string, string> = { one: '<path d="M5 8h24M10 8v10M24 8v10M5 5v6M29 5v6"/>', kit: '<path d="M5 8h24M5 5v6M29 5v6M10 13v8M24 13v8"/>', parts: '<path d="M9 8h16M4 5v6M30 5v6M11 14v8M23 14v8"/>', stand: '<path d="M9 21h16M17 21V4M11 4h12"/>', split: '<path d="M4 9h11M19 9h11M4 6v6M30 6v6M15 6l3 3-3 3"/>' };
const MATERIAL_NAMES: Record<string, string> = { petg: 'PETG', pla: 'PLA+', abs: 'ABS / ASA', nylon: 'SLS / MJF nylon', tpu: 'TPU (bends)' };

export function wingLine(tool: string, w: Wing): string {
  const f = (v: number) => v.toFixed(1);
  if (tool === 'wing') return `${KINDS[w.kind]} · ${w.on ? 'on the car' : 'not on the car'}`;
  if (tool === 'wingShape') return `${f(w.span)} × ${f(w.chord)}${isTail(w) ? '' : ` · ${f(w.angle)}°`}${w.element2 ? ` · ${w.element3 ? 'three' : 'two'} elements` : ''}${w.stations ? ' · stations' : isShaped(w) ? ' · shaped' : ''}`;
  if (tool === 'wingPlates') return isTail(w) ? 'none on a tail' : w.plate === 'none' ? 'none' : `${ENDPLATES[w.plate]} · ${f(w.plateT)} thick`;
  if (tool === 'wingLegs') return isTail(w) ? FIXINGS[w.fix].toLowerCase() : `${w.legs === 'plates' ? 'endplates down' : `${legYs(w).length} × ${LEG_KINDS[w.legs].toLowerCase()}`} · ${FIXINGS[w.fix].toLowerCase()}`;
  return `${PRINT_WAYS[w.printAs].toLowerCase()}${w.copies > 1 ? ` · ${w.copies} sets` : ''}`;
}
export interface PanelState { notes: Check[]; seat: Seat; grams: { wing: string; legs: string } | null; scale: string; printer: string; point: number | null; spares: { name: string }[]; hasBody: boolean; real: { span: number; chord: number; height: number } }

export function createWingPanels(h: WingPage): Record<string, (d: Design, p: PanelState) => string> {
  const { num, chk, sel, tiles, segBtn, S, about, head, kv, ico, esc, f1, f2 } = h, W = (k: string) => `wing.${k}`, seg = (k: string, o: Record<string, string>) => `<div class="seg wide">${Object.entries(o).map(([v, t]) => segBtn(W(k), v, t)).join('')}</div>`, g2 = (...x: string[]) => `<div class="g2">${x.join('')}</div>`, mm = (label: string, k: string, o: NumOptions = {}) => num(label, W(k), 'mm', o), pct = (label: string, k: string, o: NumOptions = {}, unit = '%') => num(label, W(k), unit, o), hint = (t: string) => `<div class="hint">${t}</div>`, note = (t: string) => `<div class="note">${t}</div>`;
  // What is wrong, above everything else, with the button that puts it right.
  const look = (p: PanelState) => {
    const rows = p.notes.filter((n) => !n.ok).sort((a, b) => Number(!!a.soft) - Number(!!b.soft));
    return rows.length ? `<div class="crows wg-look">${rows.map((r) => `<div class="crow look ${r.soft ? 'soft' : 'bad'}">${ico('warn', r.soft ? 'wa' : 'bd')}<b>${esc(r.title)}</b><span>${esc(r.text)}</span>${r.fix ? `<button class="btn sm ghost gfix" data-act="wingfix" data-path="${r.fix.path}" data-v="${esc(JSON.stringify(r.fix.value))}">${esc(r.fix.label)}</button>` : ''}</div>`).join('')}</div>` : '';
  };
  const materials = (first: string) => ({ '': first, ...MATERIAL_NAMES });
  return {
    wing(d, p) {
      const w = d.wing, tail = isTail(w), s = p.seat;
      return head('Wings', 'Start and place', 'Start from a wing, put it on the car, then make it yours in the steps after this one.') + look(p) +
        `<label class="chk">${chkBox(w.on)}This car has a rear wing</label>${w.on ? '' : hint('Off: the wing is left out of Final check and of the car in 3D. Picking a wing below turns it on.')}` +
        S('start', 'Start from a wing', `sized for ${esc(d.scale)}`, `
        <div class="ins-presets wg-presets">${Object.keys(WING_PRESETS).map((n) => `<button class="ins-pre" data-act="wingpreset" data-p="${esc(n)}" title="${esc(n)}">${wingPicture(wingPreset(n, d.scale))}<span>${esc(n)}</span></button>`).join('')}</div>
        ${hint('A new wing keeps its place on the car, how it is fixed and how it prints. The sizes are typical for each class, not measured from one car: check them against yours.')}`, { open: true }) +
        S('place', 'On the car', `${f1(w.px)} behind the rear axle`, `
        ${p.hasBody ? chk('Stand it on the body: take the height, the slope and the wall from it', W('seat')) : hint('With a body loaded (Body › Body and Anvil), Frame reads its height, slope and wall here and shapes the feet to it.')}
        ${g2(num('Front edge behind the rear axle', W('px'), 'mm', { min: -250, max: 250 }), num('To one side', W('py'), 'mm', { min: -60, max: 60 }), ...(tail ? [] : [mm('Height above the body', 'height', { min: 0.5, max: 60 })]), ...(s.read ? [] : [mm('Body above the track there', 'pz', { min: 0, max: 150 })]))}
        ${s.read ? kv([['Body above the track', `${f1(s.z)} mm`], ['Slope there', `${f1(s.wing.deck)}°`], ['Wall there', s.wall ? `${f2(s.wall)} mm` : 'not found: typed under Legs and fixing']]) : ''}
        ${p.hasBody && w.seat ? g2(mm('Skip the body above (0: nothing)', 'skipAbove', { min: 0, max: 200 }), mm('Most past the tail (0: no limit)', 'maxPast', { min: 0, max: 100 })) + hint('Has the body a wing of its own in its file? Set the height just under it, and Frame looks at the body below.') : g2(mm('Most past the tail (0: no limit)', 'maxPast', { min: 0, max: 100 }))}
        ${hint('Or drag the round handle on the car, at the bottom of the drawing.')}`, { open: true }) +
        S('real', 'From a real wing', '', `
        ${g2(num('Real span', 'ui.wingReal.span', 'mm', { min: 100, max: 4000 }), num('Real chord', 'ui.wingReal.chord', 'mm', { min: 30, max: 1200 }), num('Real height above the body', 'ui.wingReal.height', 'mm', { min: 0, max: 1500 }))}
        ${hint(`In ${esc(d.scale)} that is ${f1(p.real.span / +d.scale.slice(2))} × ${f1(p.real.chord / +d.scale.slice(2))} mm, ${f1(p.real.height / +d.scale.slice(2))} mm above the body.`)}
        <div class="row"><button class="btn sm ghost" data-act="wingreal">${ico('ruler')}Use these sizes</button></div>`) +
        S('spares', 'Kept wings', p.spares.length ? `${p.spares.length}` : 'none', `
        ${p.spares.map((q, i) => `<div class="row wg-spare"><b>${esc(q.name)}</b><button class="btn sm ghost" data-act="wingswap" data-i="${i}">Put on the car</button><button class="btn sm ghost" data-act="wingdrop" data-i="${i}" title="Remove this kept wing">${ico('trash')}</button></div>`).join('')}
        <div class="row"><button class="btn sm ghost" data-act="wingkeep" ${p.spares.length >= 12 ? 'disabled' : ''}>${ico('plus')}Keep a copy of this wing</button><button class="btn sm ghost" data-act="library" data-kind="wing">${ico('library')}Library</button></div>
        ${hint('Kept wings stay in this design: a sprint wing, a spare, one in TPU. The library keeps wings for every design.')}`);
    },
    wingShape(d, p) {
      const w = d.wing, tail = isTail(w), t = (w.thick / 100) * w.chord;
      const across = () => S('across', 'Across the car', w.stations ? `${w.stations.length} stations` : isShaped(w) ? 'shaped' : 'straight', w.stations ? `
        <table class="wg-st"><thead><tr><th>Out, %</th><th>Chord, %</th>${tail ? '' : '<th>Angle +</th><th>Up</th>'}<th>Back</th><th></th></tr></thead><tbody>${w.stations.map((q, i) => `<tr>${(['at', 'chord', 'angle', 'up', 'back'] as const).filter((k) => !tail || (k !== 'angle' && k !== 'up')).map((k) => `<td><input class="num" aria-label="Station ${i + 1}, ${k}" data-path="wing.stations.${i}.${k}" value="${f2(q[k])}" inputmode="decimal" ${k === 'at' && (i === 0 || i === w.stations!.length - 1) ? 'disabled' : ''}></td>`).join('')}<td><button class="btn sm ghost" data-act="wingstdel" data-i="${i}" title="Remove this station" ${i === 0 || i === w.stations!.length - 1 ? 'disabled' : ''}>${ico('trash')}</button></td></tr>`).join('')}</tbody></table>
        <div class="row"><button class="btn sm ghost" data-act="wingstadd" ${w.stations.length >= 12 ? 'disabled' : ''}>${ico('plus')}Add a station</button><button class="btn sm ghost" data-act="wingstoff">Back to the named shape</button></div>
        ${g2(mm('Rounded tips', 'tipR', { min: 0, max: 30 }))}
        ${hint('0% is the middle of the wing, 100% its tip; both halves are alike. Drag the handles from behind and from above.')}` : `
        ${g2(pct('Chord at the tips', 'taper', { min: 20, max: 200 }), mm('Tips further back', 'sweep', { min: -30, max: 30 }), ...(tail ? [] : [mm('Tips lower', 'arch', { min: -20, max: 20 }), pct('More angle at the tips', 'twist', { min: -30, max: 30 }, '°')]), mm(w.plate === 'none' || tail ? 'Rounded tips' : 'Rounded tips (inside the plate)', 'tipR', { min: 0, max: 30 }))}
        ${w.sweep || w.taper !== 100 ? chk('In a curve, not in straight lines', W('sweepCurve')) : ''}
        ${tail ? '' : g2(mm('Deeper middle (spoon)', 'dip', { min: -15, max: 15 }), ...(w.dip ? [pct('How wide the middle is', 'dipW', { min: 0, max: 95 }), pct('How long the change is', 'dipEase', { min: 2, max: 80 }), pct('Longer chord there', 'dipChord', { min: -50, max: 100 })] : []))}
        ${tail ? '' : `<div class="row"><button class="btn sm ghost" data-act="wingston">${ico('pen')}Set it place by place</button></div>`}`, { open: true });
      return head('Wings', 'Shape', tail ? 'A tail lies on the body. Its underside takes the body’s shape.' : 'The wing, its flaps, and how it changes across the car.') + look(p) +
        `<label class="f">Kind</label>` + tiles(W('kind'), Object.entries(KINDS).map(([k, n]) => [k, n, KIND_ICONS[k]])) +
        (tail ? S('tail', KINDS[w.kind], `${f1(w.span)} × ${f1(w.chord)}`, g2(mm('Width', 'span', { min: 5, max: 150 }), mm('Length', 'chord', { min: 1, max: 40 }), mm(w.kind === 'duck' ? 'Height at the back' : 'Rim height', 'tailH', { min: 0.2, max: 30 }), mm('Thinnest edge', 'edge', { min: 0.1, max: 2 }), ...(w.kind === 'duck' ? [num('How late it rises (1: straight)', W('tailCurve'), '', { min: 1, max: 5 }), mm('Leans back at the top', 'tailOver', { min: -10, max: 15 }), pct('Fades out at the sides', 'tailFade', { min: 0, max: 90 })] : [mm('Rim width', 'rimW', { min: 0.3, max: 15 }), pct('Tray rises', 'angle', { min: -10, max: 45 }, '°'), ...(w.tailFill ? [] : [mm('Tray thickness', 'trayT', { min: 0.4, max: 6 })])])) + (w.kind === 'whale' ? chk('Filled down to the body', W('tailFill')) : ''), { open: true })
          : S('wing', 'The wing', `${f1(w.span)} × ${f1(w.chord)} · ${f1(w.angle)}°`, `${g2(mm('Span (between the endplates)', 'span', { min: 5, max: 150 }), mm('Chord (front to back)', 'chord', { min: 1, max: 40 }), pct('Angle', 'angle', { min: -10, max: 45 }, '°'), pct('Thickness', 'thick', { min: 2, max: 30 }, '% chord'), pct('Camber', 'camber', { min: 0, max: 15 }, '% chord'), ...(w.profile === 'race' ? [mm('Thinnest edge', 'edge', { min: 0.1, max: 2 })] : []))}
        ${w.profile === 'own' ? '' : hint(`${f1(w.thick)}% is ${t.toFixed(2)} mm at its thickest; the camber bends it ${((w.camber / 100) * w.chord).toFixed(2)} mm.`)}
        <label class="f">Profile</label>${seg('profile', Object.fromEntries(Object.entries(PROFILES).filter(([k]) => k !== 'own' || w.profileOwn)))}
        <div class="row"><button class="btn sm ghost" data-act="wingprofile">${ico('import')}Import a profile (SVG)…</button></div>
        ${w.profile === 'race' ? `<label class="f">Flat side <span class="muted">(to print the wing lying flat)</span></label>${seg('flat', FLAT_SIDES)}` : ''}`, { open: true })) + across() +
        (tail ? '' : S('flap', 'Flaps', w.element2 ? `${w.element3 ? 'two' : 'one'} · ${f1(w.angle2)}°` : 'none', `
        ${chk('A second element behind it (a flap)', W('element2'))}
        ${w.element2 ? `${g2(mm('Flap chord', 'chord2', { min: 0.5, max: 30 }), pct('Flap angle', 'angle2', { min: -10, max: 70 }, '°'), mm('Gap to the wing', 'gap', { min: 0, max: 5 }), pct('Overlap', 'overlap', { min: -50, max: 60 }, '% flap'), pct('Width', 'flapW', { min: 10, max: 100 }, '% span'))}
        ${chk('A third element behind that one', W('element3'))}
        ${w.element3 ? g2(mm('Chord', 'chord3', { min: 0.5, max: 30 }), pct('Angle', 'angle3', { min: -10, max: 85 }, '°'), mm('Gap', 'gap3', { min: 0, max: 5 })) : ''}
        ${g2(num('Supports to the wing', W('ribs'), '', { int: 1, min: 0, max: 8 }), ...(w.ribs ? [mm('Support thickness', 'ribT', { min: 0.3, max: 5 })] : []))}` : ''}`) +
        S('gurney', 'Gurney flap', w.gurney > 0 ? `${f2(w.gurney)} high` : 'none', g2(mm('Height (0: none)', 'gurney', { min: 0, max: 5 }), ...(w.gurney > 0 ? [mm('Thickness', 'gurneyT', { min: 0.2, max: 3 }), pct('Width', 'gurneyW', { min: 5, max: 100 }, '% span')] : []))) +
        (w.kind === 'biplane' ? S('upper', 'Upper wing', `${f1(w.biH)} above`, g2(mm('Above the lower wing', 'biH', { min: 1, max: 40 }), mm('Further back', 'biX', { min: -30, max: 30 }), pct('Size', 'biK', { min: 20, max: 150 }, '% of the lower')), { open: true }) : '')) +
        about(note('The profile is a wing profile turned upside down, as on the real cars. At this scale it does nothing for grip: the shape is there for the look.'), note('Drag in the drawing: the span from behind; the height, the angle and the chord from the side; the tips from above. Hold Alt for finer steps.'));
    },
    wingPlates(d, p) {
      const w = d.wing;
      if (isTail(w)) return head('Wings', 'Endplates', 'A tail that lies on the body has no endplates.') + note('Choose <b>Wing on legs</b> or <b>Biplane</b> under Shape to have them.');
      const has = w.plate !== 'none';
      return head('Wings', 'Endplates', 'The plates at the ends of the wing. Choose a shape and size it round the wing.') + look(p) +
        S('shape', 'Shape and size', has ? `${ENDPLATES[w.plate]} · ${f1(w.plateT)} thick` : 'none', tiles(W('plate'), Object.entries(ENDPLATES).filter(([k]) => k !== 'own' || w.plateOwn).map(([k, n]) => [k, n, PLATE_ICONS[k]])) + (has ? g2(mm('Thickness', 'plateT', { min: 0.2, max: 5 }), mm('Above the wing', 'above', { min: 0, max: 40 }), mm('Below the wing', 'below', { min: 0, max: 40 }), mm('Ahead of the wing', 'fwd', { min: 0, max: 30 }), mm('Behind the wing', 'aft', { min: 0, max: 30 })) : hint('No endplates: round the tips under Shape › Across the car.')) +
          (w.plate === 'corners' ? `<label class="f">Corners</label>${seg('cornerCut', { round: 'Rounded', cut: 'Cut off' })}${g2(mm('Top, front', 'cornerTF', { min: 0, max: 30 }), mm('Top, back', 'cornerTR', { min: 0, max: 30 }), mm('Bottom, front', 'cornerBF', { min: 0, max: 30 }), mm('Bottom, back', 'cornerBR', { min: 0, max: 30 }))}` : ''), { open: true }) +
        (has ? S('stance', 'Edges and lean', w.plateLean || w.plateToe ? `${f1(w.plateLean)}° · ${f1(w.plateToe)}°` : `edges ${f2(w.plateEdge)}`, g2(mm('Round the outer edge', 'plateEdge', { min: 0, max: 3 }), pct('Lean out at the top', 'plateLean', { min: -30, max: 30 }, '°'), pct('Turned out at the back', 'plateToe', { min: -20, max: 20 }, '°'))) +
          S('open', 'Slots and cut-out', w.slotN ? `${w.slotN} slot${w.slotN > 1 ? 's' : ''}` : w.notchL && w.notchH ? 'cut-out' : 'none', g2(num('Slots (0: none)', W('slotN'), '', { int: 1, min: 0, max: 12 }), ...(w.slotN ? [mm('Slot length', 'slotL', { min: 0.4, max: 40 }), mm('Slot height', 'slotH', { min: 0.2, max: 10 }), mm('From one to the next', 'slotGap', { min: 0.4, max: 20 }), pct('Slot angle', 'slotA', { min: -80, max: 80 }, '°'), pct('From the front', 'slotX', { min: 0, max: 100 }), pct('Highest one, from the bottom', 'slotZ', { min: 0, max: 100 })] : [])) + g2(mm('Cut out at the top back: length', 'notchL', { min: 0, max: 30 }), mm('and height', 'notchH', { min: 0, max: 30 })) + hint('Several slots at an angle make louvres.')) +
          S('foot', 'Foot along the lower edge', w.plateFootW ? `${f1(w.plateFootW)} wide` : 'none', g2(mm('Width (+ in, − out; 0: none)', 'plateFootW', { min: -10, max: 10 }), mm('Thickness', 'plateFootT', { min: 0.2, max: 5 }))) +
          S('own', 'Your own shape', w.plate === 'own' ? `${w.plateOwn!.length} points` : 'not used', `
          <div class="row"><button class="btn sm ghost" data-act="wingownfrom">${ico('pen')}Start from this shape</button><button class="btn sm ghost" data-act="wingsvg">${ico('import')}Import SVG…</button></div>
          ${w.plate === 'own' ? `<div class="row">${p.point != null ? `<span class="muted">Point ${p.point + 1}</span>` : ''}<button class="btn sm ghost" data-act="wptadd">${ico('plus')}Add a point</button><button class="btn sm ghost" data-act="wptdel" ${w.plateOwn!.length > 3 ? '' : 'disabled'}>${ico('trash')}Remove point</button></div>${hint('Drag the points in the side view. The shape follows the wing: it stretches with the sizes above.')}` : hint('Start from one of the shapes above and change it point by point, or bring in an outline drawn elsewhere as an SVG.')}`, { open: w.plate === 'own' }) : '');
    },
    wingLegs(d, p) {
      const w = d.wing, tail = isTail(w), pins = w.fix === 'melt' || w.fix === 'peg' || w.fix === 'glue', own = w.legs !== 'plates', read = p.seat.read;
      const legs = tail ? '' : S('legs', 'Legs', wingLine('wingLegs', w).split(' · ')[0], tiles(W('legs'), Object.entries(LEG_KINDS).map(([k, n]) => [k, n, LEG_ICONS[k]])) + g2(...(own ? [num('Legs', W('count'), '', { min: 1, max: 4, int: true }), ...(w.count > 1 ? [mm(w.count === 4 ? 'Inner pair apart' : 'Apart, centre to centre', 'spacing', { min: 0, max: 140 })] : []), ...(w.count === 4 ? [mm('Outer pair apart', 'spacing2', { min: 0, max: 140 })] : [])] : []), mm('Height above the body', 'height', { min: 0.5, max: 60 }), ...(own ? [mm('Leg width (from behind)', 'legW', { min: 0.2, max: 10 })] : []), mm('Leg depth (from the side)', 'legD', { min: 0.5, max: 30 }), ...(w.legs === 'posts' ? [pct('Lean', 'lean', { min: -45, max: 45 }, '°')] : []), ...(w.legs === 'bent' ? [mm('Foot further back', 'bend', { min: -30, max: 30 })] : []), ...(own ? [pct('Holds the wing at', 'attach', { min: 5, max: 95 }, '% chord')] : [])), { open: true }) +
        S('legshape', 'Shape of the legs', w.legEdge ? `edges ${f2(w.legEdge)}` : '', g2(mm('Softer edges', 'legEdge', { min: 0, max: 3 }), ...(own ? [pct('Feet further out', 'splay', { min: -30, max: 30 }, '°'), pct('Turned out at the back', 'toe', { min: -30, max: 30 }, '°')] : []), ...(w.legs === 'swan' ? [mm('Neck thickness (0: by itself)', 'neckT', { min: 0, max: 8 }), mm('Neck above the wing', 'rise', { min: 0, max: 15 }), mm('Inside of the bend (0: by itself)', 'bendR', { min: 0, max: 15 }), mm('Leg behind the wing', 'reach', { min: 0, max: 20 })] : [pct('Depth at the top', 'legTop', { min: 20, max: 200 }, '% of the foot')]))) +
        (own ? S('joint', 'Where they hold the wing', w.padL ? `pad ${f1(w.padL)} × ${f1(w.padW)}` : 'no pad', g2(mm('Into the wing', 'bite', { min: 0.1, max: 5 }), mm('Pad length (0: none)', 'padL', { min: 0, max: 20 }), ...(w.padL ? [mm('Pad width', 'padW', { min: 0.4, max: 20 }), mm('Pad thickness', 'padT', { min: 0.1, max: 4 })] : [])) + hint('A wing usually breaks here. A pad follows the wing and gives the leg more to hold.')) : '');
      return head('Wings', 'Legs and fixing', tail ? 'How the tail is fixed to the body.' : 'How the wing stands on the body, and how it is fixed to it.') + look(p) + legs +
        S('fix', 'Fixed to the body', FIXINGS[w.fix].toLowerCase(), tiles(W('fix'), Object.entries(FIXINGS).map(([k, n]) => [k, n, FIX_ICONS[k]]), 3) +
          g2(...(tail ? [num(pins ? 'Pins across' : 'Places across', W('count'), '', { min: 1, max: 4, int: true }), ...(w.count > 1 ? [mm(w.count === 4 ? 'Inner pair apart' : 'Apart', 'spacing', { min: 0, max: 140 })] : []), ...(w.count === 4 ? [mm('Outer pair apart', 'spacing2', { min: 0, max: 140 })] : [])] : []), mm(w.fix === 'screw' ? 'Hole for the screw' : w.fix === 'wire' ? 'Wire diameter' : w.fix === 'peg' ? 'Peg diameter' : 'Pin diameter', 'pinD', { min: 0.3, max: 5 }), num(w.fix === 'screw' ? 'Screws per leg' : 'Pins per leg', W('pins'), '', { min: w.fix === 'screw' ? 1 : 0, max: 2, int: true, ...(w.fix === 'screw' ? { value: Math.max(1, w.pins) } : {}) }), ...(w.fix === 'peg' ? [mm('Head wider by', 'barb', { min: 0.05, max: 1.5 })] : []), ...(pins ? [] : [mm('Hole depth, up into the leg', 'holeUp', { min: 0.5, max: 30 }), mm('Boss diameter', 'bossD', { min: 1, max: 12 }), mm('Boss height', 'bossH', { min: 0.4, max: 15 })])) +
          hint(({ melt: `Each pin is as long as the wall and its own diameter (${f2(p.seat.wing.wall + w.pinD)} mm). Push the pins through, then melt the ends over from inside with a soldering iron: each becomes a small head that holds.`, glue: `${w.pins ? 'Short pins locate it; the' : 'No pins: the'} foot takes the glue. Thin CA glue on a printed or hard plastic body, a canopy glue on Lexan.`, wire: 'Glue a piece of steel or brass wire into the hole, push it through the body and glue or bend it inside. Good for thin legs that would snap.', screw: 'A screw from inside the body cuts its own thread in the hole: make the hole a little thinner than the screw. The wing comes off again.', peg: 'Pegs snap in from outside and let go in a crash. How tightly they hold depends on your printer and material: try one first with a test piece.' } as Record<string, string>)[w.fix]) +
          chk('A plate for inside the body, with the same holes', W('inner')) + (w.inner ? g2(mm('Its thickness', 'innerT', { min: 0.2, max: 4 })) : ''), { open: true }) +
        S('foot', tail ? 'The body there' : 'Feet and the body', read ? 'from the body' : `wall ${f2(w.wall)} · ${f1(w.deck)}°`, (tail ? '' : (w.fix === 'glue' ? '' : chk('A foot on the body, so the wing always stands at the same height', W('collar'))) + (w.collar || w.fix === 'glue' ? g2(mm('Foot longer than the leg, each end', 'footX', { min: 0, max: 10 }), mm('Foot wider, each side', 'footY', { min: 0, max: 10 }), mm('Foot thickness', 'footT', { min: 0.2, max: 5 }), mm('Foot corners', 'footR', { min: 0, max: 10 })) : '')) +
          (read ? kv([['Slope', `${f1(p.seat.wing.deck)}°, from the body`], ['Wall', p.seat.wall ? `${f2(p.seat.wall)} mm, from the body` : 'typed below']]) : '') + g2(...(read && p.seat.wall ? [] : [mm('Body wall', 'wall', { min: 0.1, max: 5, tag: ' <span class="src un">unconfirmed</span>' })]), ...(read ? [] : [pct('Body slope', 'deck', { min: -30, max: 30 }, '°'), mm('Body lower at the wing’s ends', 'crown', { min: -20, max: 30 })])) +
          (read ? hint('The underside of each foot is shaped to the body.') : hint('The slope is how steeply the body falls away towards the tail there. With a body loaded, Frame reads all of this from it.')), { open: true }) +
        about(note('Measure the body’s wall where the wing goes: a hard plastic body is about 1 mm, Lexan much less.'), note('How strong a joint is depends on your printer, your material and the crash. Print a test piece before you print them all.'));
    },
    wingPrint(d, p) {
      const w = d.wing, tail = isTail(w), ways = tail ? ['one', 'split'] : Object.keys(PRINT_WAYS), way = ways.includes(w.printAs) ? w.printAs : 'one', wide = w.span > 75;
      const best = tail ? 'one' : wide && w.kind === 'wing' ? 'split' : isShaped(w) || w.plate === 'none' ? 'kit' : w.flat !== 'none' ? 'parts' : 'kit';
      const why = ({ one: w.pins > 0 && ['melt', 'peg', 'glue'].includes(w.fix) ? 'Its printed pins need supports round them.' : 'It lies on its underside and needs no other parts.', split: 'Wider than most small print beds like, and shorter pieces warp less.', kit: 'Legs that lie on their side are much stronger than legs that stand up.', parts: 'With a flat side everything lies flat on the bed, without supports.' } as Record<string, string>)[best];
      return head('Wings', 'Print', 'In one piece, or in parts that fit together.') + look(p) +
        tiles(W('printAs'), ways.map((k) => [k, PRINT_WAYS[k], PRINT_ICONS[k]]), 3) +
        `<div class="note"><b>For this wing: ${PRINT_WAYS[best].toLowerCase()}.</b> ${why}</div>` +
        note(({ one: tail ? (w.pins > 0 && ['melt', 'peg', 'glue'].includes(w.fix) ? 'It prints with its underside down, on its pins.' : 'It prints lying on its underside.') : 'In one piece the wing prints upside down, the top of the wing towards the bed and the legs pointing up. The space under the wing needs supports.', kit: 'The legs print lying on their side, which makes them strong, and the wing has a socket for each. Glue them in.', parts: `The wing, both endplates and the legs print on their own. The endplates lie flat with a pocket the wing’s end fits into. ${w.flat === 'none' ? 'The wing is curved all round, so it prints upside down: give it a flat side (Shape › The wing) to print it lying flat.' : `The wing lies on its flat ${w.flat === 'under' ? 'underside' : 'top'}.`}`, stand: 'The wing stands on its left endplate, so its faces come out smooth and a straight wing needs few supports. The layers run across the span: it snaps more easily.', split: 'Cut in the middle; a tongue on the right half locks into the left one. Glue the two together on something flat.' } as Record<string, string>)[way]) +
        S('stuff', 'Material and fit', w.material || w.legMaterial ? 'set here' : 'as the chassis', `${sel(tail ? 'Material' : 'Wing', W('material'), materials(`As the chassis (${MATERIAL_NAMES[p.printer] ?? p.printer})`))}${tail ? '' : sel('Legs', W('legMaterial'), materials('As the wing'))}
          ${w.legMaterial && w.legMaterial !== (w.material || p.printer) && way === 'one' ? '<div class="note warn">Legs in another material need their own files: choose Legs apart, and Each part as its own file.</div>' : ''}
          ${g2(mm('Room in sockets and pockets', 'fit', { min: 0, max: 0.6 }))}${hint('TPU bends in a crash and springs back. The room is on every side: more if your parts are tight, less if they rattle.')}`) +
        S('many', 'How many', `${w.copies} set${w.copies > 1 ? 's' : ''}${w.spareLegs ? ` · ${w.spareLegs} spare legs` : ''}`, g2(num('Sets', W('copies'), '', { int: 1, min: 1, max: 6 }), ...(tail || way === 'one' || w.legs === 'plates' ? [] : [num('Spare legs in each', W('spareLegs'), '', { int: 1, min: 0, max: 8 })]))) +
        S('out', 'Export', '', `${p.grams ? kv([[tail ? 'Weight' : 'Weight of the wing', p.grams.wing], ...(tail ? [] : [['Weight of the legs', p.grams.legs]]), ['Width', `${f1(wingWidth(w))} mm`]]) : ''}
          ${chk('Each part as its own file', W('apartFiles'))}
          <div class="row"><button class="btn primary" data-act="exportwing">${ico('export')}Export the wing</button>${tail || w.legs === 'plates' ? '' : `<button class="btn sm ghost" data-act="exportwingtest">${ico('coupon')}Test piece</button>`}</div>
          <div class="row"><button class="btn sm ghost" data-act="exportwingtemplate">${ico('ruler')}Drilling template</button></div>
          ${chk('Shape the template to the body', W('templateShaped'))}
          ${note('The <b>test piece</b> is one leg and the piece of the wing it goes into: try the fit before you print it all. The <b>drilling template</b> is a thin strip with a hole for every pin and a notch on the car’s centre line. Lay it on the body, notch to the front, and drill through.')}`, { open: true });
    },
  };
}
const chkBox = (on: boolean) => `<input type="checkbox" data-path="wing.on" ${on ? 'checked' : ''}>`;
