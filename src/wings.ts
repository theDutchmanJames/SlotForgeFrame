// Rear wings: a wing with endplates on one to four legs, a biplane, or a tail that lies on the body (ducktail,
// whale tail), printed apart from the body and fixed to it. Pure data and 2D shapes: the app draws them, the
// engine builds them (geometry/engine.ts the plain wings of before 0.21, geometry/wing-solids.ts all others). Side view: x along the car (0 at the wing's leading edge, + towards the tail),
// z up from the body's surface under the wing's leading edge. From behind: y across the car, z up.
import type { Check } from './model.ts';

/** A point seen from the side, [x, z] in mm (or, for your own endplate, 0..1 each way). */
export type XZ = [number, number];
/** A place across the wing: `at` % of the way from the middle to the tip, its chord in % of the wing's, how much its angle differs, and how far it is raised and set back. */
export type Station = { at: number; chord: number; angle: number; up: number; back: number };
/** What wings of before 0.21 did not have (see MORE: its values are what those wings did). */
export type WingMore = {
  kind: string; on: boolean;
  seat: boolean; px: number; py: number; pz: number; skipAbove: number; maxPast: number;
  profile: string; profileOwn: XZ[] | null;
  taper: number; sweep: number; sweepCurve: boolean; arch: number; twist: number; tipR: number;
  dip: number; dipW: number; dipEase: number; dipChord: number; stations: Station[] | null;
  overlap: number; flapW: number; element3: boolean; chord3: number; angle3: number; gap3: number; ribs: number; ribT: number;
  gurneyT: number; gurneyW: number;
  biH: number; biX: number; biK: number;
  cornerTF: number; cornerTR: number; cornerBR: number; cornerBF: number; cornerCut: string;
  plateEdge: number; plateLean: number; plateToe: number;
  slotN: number; slotL: number; slotH: number; slotGap: number; slotA: number; slotX: number; slotZ: number;
  notchL: number; notchH: number; plateFootW: number; plateFootT: number;
  spacing2: number; legTop: number; legEdge: number; splay: number; toe: number; bend: number;
  neckT: number; rise: number; bendR: number; reach: number; bite: number; padL: number; padW: number; padT: number;
  footX: number; footY: number; footT: number; footR: number; crown: number;
  bossD: number; bossH: number; holeUp: number; barb: number; inner: boolean; innerT: number;
  tailH: number; tailCurve: number; tailOver: number; tailFade: number; rimW: number; trayT: number; tailFill: boolean;
  fit: number; material: string; legMaterial: string; spareLegs: number; copies: number; apartFiles: boolean; templateShaped: boolean;
};
/** A rear wing: the wing and its flap, the endplates, the legs and how it is fixed (see BASE). */
export type Wing = WingMore & {
  span: number; chord: number; thick: number; camber: number; angle: number; gurney: number; edge: number; flat: string;
  element2: boolean; chord2: number; angle2: number; gap: number;
  plate: string; plateT: number; above: number; below: number; fwd: number; aft: number; plateOwn: XZ[] | null;
  legs: string; count: number; spacing: number; height: number; legW: number; legD: number; lean: number; attach: number;
  fix: string; pinD: number; pins: number; wall: number; collar: boolean; deck: number;
  printAs: string;
};
/** A wing section: its outline, its trailing edge, and points on its top and bottom at a share of the chord. */
export interface Section { pts: XZ[]; lead: XZ; te: XZ; top: (f: number) => XZ; bottom: (f: number) => XZ; angle: number }
/** One leg from the side: its outline, where its foot meets the body, how high it reaches, where it holds the wing. */
export interface Leg { outline: XZ[]; foot: XZ; top: number; att: XZ }
/** The endplate's box, from the side. */
export interface Box { x0: number; x1: number; z0: number; z1: number }

export const ENDPLATES: Record<string, string> = { gt3: 'GT3', rect: 'Square', round: 'Rounded', tall: 'LMP, tall', corners: 'Set each corner', none: 'None', own: 'Your own' };
export const KINDS: Record<string, string> = { wing: 'Wing on legs', biplane: 'Biplane', duck: 'Ducktail', whale: 'Whale tail' };
/** A tail lies on the body: it has no legs and no endplates. */
export const isTail = (w: { kind: string }) => w.kind === 'duck' || w.kind === 'whale';
export const PROFILES: Record<string, string> = { race: 'Race wing', flat: 'Flat plate', own: 'Your own' };
export const LEG_KINDS: Record<string, string> = { swan: 'Swan neck', posts: 'Posts below', bent: 'Bent posts', plates: 'Endplates down' };
export const FIXINGS: Record<string, string> = { melt: 'Pins, melted inside', glue: 'Glued', wire: 'Metal pins', screw: 'Screw from inside', peg: 'Push-in pegs' };
export const PRINT_WAYS: Record<string, string> = { one: 'One piece', kit: 'Legs apart', parts: 'All apart', stand: 'On an endplate', split: 'Split in the middle' };
const CHOICE: Record<string, string[]> = { plate: Object.keys(ENDPLATES), legs: Object.keys(LEG_KINDS), fix: Object.keys(FIXINGS), printAs: Object.keys(PRINT_WAYS), kind: Object.keys(KINDS), profile: Object.keys(PROFILES), cornerCut: ['round', 'cut'], material: ['', 'petg', 'pla', 'abs', 'nylon', 'tpu'], legMaterial: ['', 'petg', 'pla', 'abs', 'nylon', 'tpu'], flat: ['none', 'under', 'top'] };
export const FLAT_SIDES: Record<string, string> = { none: 'Curved all round', under: 'Flat underside', top: 'Flat top' };

// What each setting that came with 0.21 was before it existed: a wing from an older file gets these, and is built as it was.
export const MORE: WingMore = {
  kind: 'wing', on: false,
  seat: true, px: 14, py: 0, pz: 26, skipAbove: 0, maxPast: 0,
  profile: 'race', profileOwn: null,
  taper: 100, sweep: 0, sweepCurve: true, arch: 0, twist: 0, tipR: 0,
  dip: 0, dipW: 50, dipEase: 25, dipChord: 0, stations: null,
  overlap: 15, flapW: 100, element3: false, chord3: 3, angle3: 45, gap3: 0.6, ribs: 0, ribT: 0.8,
  gurneyT: 0.35, gurneyW: 100,
  biH: 8, biX: 0, biK: 80,
  cornerTF: 2, cornerTR: 1, cornerBR: 1, cornerBF: 2, cornerCut: 'round',
  plateEdge: 0, plateLean: 0, plateToe: 0,
  slotN: 0, slotL: 4, slotH: 0.6, slotGap: 1.4, slotA: 0, slotX: 50, slotZ: 80,
  notchL: 0, notchH: 0, plateFootW: 0, plateFootT: 0.6,
  spacing2: 44, legTop: 100, legEdge: 0, splay: 0, toe: 0, bend: 4,
  neckT: 0, rise: 1.6, bendR: 0, reach: 0.8, bite: 0.4, padL: 0, padW: 2.4, padT: 0.6,
  footX: 0, footY: 0, footT: 0.4, footR: 0, crown: 0,
  bossD: 3.6, bossH: 2.5, holeUp: 3, barb: 0.25, inner: false, innerT: 0.8,
  tailH: 5, tailCurve: 2, tailOver: 1, tailFade: 15, rimW: 1.6, trayT: 1.2, tailFill: true,
  fit: 0.1, material: '', legMaterial: '', spareLegs: 0, copies: 1, apartFiles: false, templateShaped: false,
};
// A GT3 wing in 1/32: about 1.8 m wide with a 300 mm chord on the real car. As it was before 0.21.
const BASE: Wing = {
  ...MORE,
  span: 56, chord: 9.5, thick: 12, camber: 6, angle: 8, gurney: 0.5, edge: 0.5, flat: 'none',
  element2: false, chord2: 4, angle2: 25, gap: 0.6,
  plate: 'gt3', plateT: 0.8, above: 3, below: 2.5, fwd: 1, aft: 1.5, plateOwn: null,
  legs: 'swan', count: 2, spacing: 26, height: 9, legW: 1.2, legD: 3, lean: 0, attach: 45,
  fix: 'melt', pinD: 1.2, pins: 1, wall: 1.0, collar: true, deck: 6,
  printAs: 'one',
};
// The starting wings are built stronger than those of before 0.21: a pad where a leg holds the wing, softer edges
// on the legs, and a wider foot.
const STRONG: Partial<Wing> = { on: true, legW: 1.4, padL: 4.2, padW: 3, padT: 0.6, bite: 0.6, legEdge: 0.25, footX: 0.8, footY: 0.8, footT: 0.6, footR: 0.8, gurneyT: 0.5, plateEdge: 0.2 };
const TAIL: Partial<Wing> = { on: true, fix: 'glue', pins: 0, gurney: 0, plate: 'none', px: 22 };
// Sizes are typical for the class, in 1/32; none is measured from one car.
export const WING_PRESETS: Record<string, Partial<Wing>> = {
  'GT3 swan neck': { ...STRONG },
  'GT3 curved': { ...STRONG, taper: 78, sweep: 1.4, dip: 1.6, dipW: 46, dipEase: 30, above: 3.4, plate: 'corners', cornerTF: 3, cornerTR: 1, cornerBR: 2, cornerBF: 1.5 },
  'GT3 on posts': { ...STRONG, legs: 'posts', attach: 40, height: 8, gurney: 0.4, legTop: 80 },
  'GT4': { ...STRONG, span: 50, chord: 8.5, angle: 6, plate: 'corners', cornerTF: 2.5, cornerTR: 1, cornerBR: 1, cornerBF: 1, above: 1.6, below: 2, legs: 'posts', spacing: 30, height: 6.5, attach: 42 },
  'LMP': { ...STRONG, span: 58, chord: 8, thick: 13, angle: 6, plate: 'tall', below: 6, above: 2, aft: 2.5, count: 1, height: 10, legD: 5, legW: 1.8 },
  'Hypercar': { ...STRONG, span: 60, chord: 8.5, thick: 12, angle: 7, element2: true, chord2: 3.4, angle2: 24, ribs: 2, plate: 'corners', cornerTF: 5, cornerTR: 1, cornerBR: 3, cornerBF: 2, above: 2.5, below: 7, fwd: 2, aft: 1, height: 11, spacing: 20 },
  'DTM two element': { ...STRONG, span: 54, chord: 7, thick: 14, element2: true, chord2: 4, angle2: 28, plate: 'rect', above: 4, below: 3, legs: 'posts', height: 7, attach: 38, slotN: 3, slotL: 4, slotX: 35, slotZ: 82 },
  'Group C': { ...STRONG, span: 60, chord: 10, thick: 11, element2: true, chord2: 4.5, angle2: 22, plate: 'round', above: 4, below: 4, legs: 'posts', spacing: 18, height: 7.5 },
  'Group C long tail': { ...STRONG, span: 58, chord: 9, thick: 10, camber: 3, angle: 2, gurney: 0, plate: 'corners', cornerTF: 5, cornerTR: 1.5, cornerBR: 0, cornerBF: 0, above: 2.5, below: 1.5, fwd: 1.5, aft: 1, plateT: 1.4, footY: 0.6, legs: 'plates', height: 4.5, legD: 8 },
  'High wing': { ...STRONG, span: 50, chord: 9, thick: 11, camber: 4, angle: 6, gurney: 0, plate: 'rect', above: 1.5, below: 1.5, fwd: 0, aft: 0, legs: 'posts', height: 19, spacing: 34, legW: 1.8, legD: 3.4, legTop: 75, lean: -8 },
  'Touring car': { ...STRONG, span: 40, chord: 6, thick: 14, camber: 5, angle: 5, gurney: 0.4, plate: 'corners', cornerTF: 1.5, cornerTR: 0.8, cornerBR: 0.8, cornerBF: 0.8, above: 1, below: 1, fwd: 0.4, aft: 0.4, legs: 'posts', height: 4.5, spacing: 24, legD: 2.6, attach: 45, padL: 3.4 },
  'Taco': { ...STRONG, span: 42, chord: 8.5, thick: 12, camber: 5, angle: 4, gurney: 0, plate: 'none', tipR: 3.5, arch: 1.2, dip: 0, taper: 88, sweep: 1.5, legs: 'bent', bend: -2.5, height: 5, spacing: 26, legD: 3.6, attach: 45 },
  'Biplane': { ...STRONG, kind: 'biplane', span: 50, chord: 8, angle: 6, plate: 'corners', cornerTF: 3, cornerTR: 1.5, cornerBR: 1.5, cornerBF: 1.5, above: 1.6, below: 2, legs: 'posts', height: 7, attach: 42, biH: 6.5, biX: 1.5, biK: 75, gurney: 0 },
  'Classic flat': { ...STRONG, chord: 8, thick: 14, camber: 0, angle: 4, gurney: 0, plate: 'rect', above: 1.5, below: 1.5, fwd: 0, aft: 0, legs: 'posts', height: 6, legD: 2.6, fix: 'glue', pins: 0 },
  'Ducktail': { ...TAIL, kind: 'duck', span: 44, chord: 11, tailH: 5, tailCurve: 2.2, tailOver: 1.5, tailFade: 22, sweep: -1.5, taper: 92, edge: 0.6 },
  'Whale tail': { ...TAIL, kind: 'whale', span: 46, chord: 15, angle: 0, tailH: 1.6, rimW: 1.8, trayT: 1.4, tipR: 5, taper: 90, sweep: -1, edge: 0.6 },
};
// Sizes that grow with the scale; angles, percentages, the body's wall and the fits do not.
const LENGTHS = ['span', 'chord', 'chord2', 'gap', 'gurney', 'plateT', 'above', 'below', 'fwd', 'aft', 'spacing', 'height', 'legW', 'legD', 'pinD',
  'px', 'pz', 'sweep', 'arch', 'tipR', 'dip', 'chord3', 'gap3', 'ribT', 'gurneyT', 'biH', 'biX', 'cornerTF', 'cornerTR', 'cornerBR', 'cornerBF', 'plateEdge',
  'slotL', 'slotH', 'slotGap', 'notchL', 'notchH', 'plateFootW', 'plateFootT', 'spacing2', 'legEdge', 'bend', 'neckT', 'rise', 'bendR', 'reach', 'bite', 'padL', 'padW', 'padT',
  'footX', 'footY', 'footT', 'footR', 'bossD', 'bossH', 'holeUp', 'tailH', 'tailOver', 'rimW', 'trayT'] as const;
export const scaleOf = (scale: string) => (scale === '1/24' ? 32 / 24 : scale === '1/43' ? 32 / 43 : scale === '1/64' ? 0.5 : 1);
function atScale(w: Wing, scale: string): Wing {
  const k = scaleOf(scale);
  for (const key of LENGTHS) w[key] = round(w[key] * k, 2);
  if (scale === '1/24') w.wall = 1.2;
  return w;
}
export function wingPreset(name: string, scale = '1/32'): Wing {
  const p = WING_PRESETS[name];
  if (!p) throw Error('Not a wing this app knows.');
  const w = atScale({ ...BASE, ...p }, scale);
  if (scaleOf(scale) >= 1) return w;
  // Scaled down to 1/43 and 1/64, the thin parts would be thinner than a 0.4 mm nozzle prints: these stay thick enough.
  const least = { plateT: 0.7, gurneyT: 0.45, legW: 0.9, pinD: 0.8, slotH: 0.45, gap: 0.45, trayT: 0.9, rimW: 0.9 } as const;
  for (const [k, v] of Object.entries(least) as [keyof typeof least, number][]) w[k] = Math.max(w[k], v);
  w.slotGap = Math.max(w.slotGap, w.slotH + 0.5);
  if (w.legs === 'plates') w.plateT = Math.max(w.plateT, 0.9);
  if (scale === '1/43') w.span = Math.min(w.span, round(46 - 2 * w.plateT, 1)); // the width most 1/43 rules allow
  w.thick = Math.min(30, Math.max(w.thick, Math.ceil(85 / (w.chord * Math.min(1, w.taper / 100)))));
  return w;
}
/** A new design's wing. It is there to work on; the car has none until you say so. */
export const newWing = (scale = '1/32'): Wing => ({ ...wingPreset('GT3 swan neck', scale), on: false });
/** The GT3 wing as it was before 0.21: what a wing from an older file is filled up from. */
export const oldWing = (scale = '1/32'): Wing => {
  // These were the same in every scale.
  const { gurneyT, rise, reach, bite, footT } = MORE;
  return { ...atScale({ ...BASE }, scale), gurneyT, rise, reach, bite, footT };
};
/** Whether a wing uses nothing that came with 0.21: it is then built exactly as before. */
const PLACE = new Set(['on', 'seat', 'px', 'py', 'pz', 'skipAbove', 'maxPast', 'material', 'legMaterial']);
// Settings that only size something which is off: they change nothing by themselves.
const IDLE: [string, (w: Wing) => boolean][] = [
  ...['dipW', 'dipEase', 'dipChord'].map((k): [string, (w: Wing) => boolean] => [k, (w) => !w.dip]),
  ...['chord3', 'angle3', 'gap3'].map((k): [string, (w: Wing) => boolean] => [k, (w) => !(w.element2 && w.element3)]),
  ...['overlap', 'flapW'].map((k): [string, (w: Wing) => boolean] => [k, (w) => !w.element2]),
  ...['biH', 'biX', 'biK', 'tailH', 'tailCurve', 'tailOver', 'tailFade', 'rimW', 'trayT', 'tailFill'].map((k): [string, (w: Wing) => boolean] => [k, (w) => w.kind === 'wing']),
  ...['cornerTF', 'cornerTR', 'cornerBR', 'cornerBF', 'cornerCut'].map((k): [string, (w: Wing) => boolean] => [k, (w) => w.plate !== 'corners']),
  ...['slotL', 'slotH', 'slotGap', 'slotA', 'slotX', 'slotZ'].map((k): [string, (w: Wing) => boolean] => [k, (w) => !w.slotN]),
  ['ribT', (w) => !w.ribs], ['gurneyT', (w) => !w.gurney], ['gurneyW', (w) => !w.gurney], ['plateFootT', (w) => !w.plateFootW], ['sweepCurve', (w) => !w.sweep],
  ['spacing2', (w) => w.count !== 4], ['bend', (w) => w.legs !== 'bent'], ['padW', (w) => !w.padL], ['padT', (w) => !w.padL], ['profileOwn', (w) => w.profile !== 'own'],
  ...['bossD', 'bossH', 'holeUp', 'barb'].map((k): [string, (w: Wing) => boolean] => [k, (w) => w.fix === 'melt' || w.fix === 'glue']), ['innerT', (w) => !w.inner],
];
const idle = new Map(IDLE);
export function isPlain(w: Wing, scale?: string): boolean {
  // Lengths at any scale are the same setting: a file's own scale is not known here, so all four are tried.
  const olds = (scale ? [scale] : ['1/32', '1/24', '1/43', '1/64']).map(oldWing) as unknown as Record<string, unknown>[], v = w as unknown as Record<string, unknown>;
  if (w.count > 2 || !['swan', 'posts'].includes(w.legs) || !['melt', 'glue'].includes(w.fix) || !['one', 'kit', 'parts'].includes(w.printAs) || w.plate === 'none' || w.plate === 'corners') return false;
  return olds.some((o) => Object.keys(MORE).every((k) => PLACE.has(k) || o[k] === v[k] || idle.get(k)?.(w)));
}

// ------------------------------------------------------------ checking what a file brings
const RANGE: Record<string, [number, number]> = {
  span: [5, 150], chord: [1, 40], thick: [2, 30], camber: [0, 15], angle: [-10, 45], gurney: [0, 5], edge: [0.1, 2],
  chord2: [0.5, 30], angle2: [-10, 70], gap: [0, 5], plateT: [0.2, 5], above: [0, 40], below: [0, 40], fwd: [0, 30], aft: [0, 30],
  count: [1, 4], spacing: [0, 140], height: [0.5, 60], legW: [0.2, 10], legD: [0.5, 30], lean: [-45, 45], attach: [5, 95],
  pinD: [0.3, 5], pins: [0, 2], wall: [0.1, 5], deck: [-30, 30],
  px: [-250, 250], py: [-60, 60], pz: [0, 150], skipAbove: [0, 200], maxPast: [0, 100],
  taper: [20, 200], sweep: [-30, 30], arch: [-20, 20], twist: [-30, 30], tipR: [0, 30], dip: [-15, 15], dipW: [0, 95], dipEase: [2, 80], dipChord: [-50, 100],
  overlap: [-50, 60], flapW: [10, 100], chord3: [0.5, 30], angle3: [-10, 85], gap3: [0, 5], ribs: [0, 8], ribT: [0.3, 5], gurneyT: [0.2, 3], gurneyW: [5, 100],
  biH: [1, 40], biX: [-30, 30], biK: [20, 150], cornerTF: [0, 30], cornerTR: [0, 30], cornerBR: [0, 30], cornerBF: [0, 30], plateEdge: [0, 3], plateLean: [-30, 30], plateToe: [-20, 20],
  slotN: [0, 12], slotL: [0.4, 40], slotH: [0.2, 10], slotGap: [0.4, 20], slotA: [-80, 80], slotX: [0, 100], slotZ: [0, 100], notchL: [0, 30], notchH: [0, 30], plateFootW: [-10, 10], plateFootT: [0.2, 5],
  spacing2: [0, 140], legTop: [20, 200], legEdge: [0, 3], splay: [-30, 30], toe: [-30, 30], bend: [-30, 30], neckT: [0, 8], rise: [0, 15], bendR: [0, 15], reach: [0, 20], bite: [0.1, 5], padL: [0, 20], padW: [0.4, 20], padT: [0.1, 4],
  footX: [0, 10], footY: [0, 10], footT: [0.2, 5], footR: [0, 10], crown: [-20, 30], bossD: [1, 12], bossH: [0.4, 15], holeUp: [0.5, 30], barb: [0.05, 1.5], innerT: [0.2, 4],
  tailH: [0.2, 30], tailCurve: [1, 5], tailOver: [-10, 15], tailFade: [0, 90], rimW: [0.3, 15], trayT: [0.4, 6], fit: [0, 0.6], spareLegs: [0, 8], copies: [1, 6],
};
const WHOLE = new Set(['count', 'pins', 'ribs', 'slotN', 'spareLegs', 'copies']);
const num = (v: unknown, def: number, [lo, hi]: [number, number], whole?: boolean) => {
  if (typeof v !== 'number' || !Number.isFinite(v)) return def;
  const x = Math.min(hi, Math.max(lo, v));
  return whole ? Math.round(x) : x;
};
const outlineOf = (v: unknown): XZ[] | null => {
  const pts = Array.isArray(v) ? v.slice(0, 300).filter((q: unknown) => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1])).map(([x, z]: unknown[]): XZ => [num(x, 0, [-100, 100]), num(z, 0, [-100, 100])]) : [];
  return pts.length >= 3 ? pts : null;
};
const ST_RANGE: Record<keyof Station, [number, number]> = { at: [0, 100], chord: [10, 250], angle: [-45, 45], up: [-40, 40], back: [-40, 40] };
/** Stations in order from the middle to the tip, with one at each end; at most 12. */
export function cleanStations(v: unknown): Station[] | null {
  if (!Array.isArray(v)) return null;
  const out = v.slice(0, 12).filter((q) => q && typeof q === 'object').map((q): Station => ({ at: num(q.at, 0, ST_RANGE.at), chord: num(q.chord, 100, ST_RANGE.chord), angle: num(q.angle, 0, ST_RANGE.angle), up: num(q.up, 0, ST_RANGE.up), back: num(q.back, 0, ST_RANGE.back) }))
    .sort((a, b) => a.at - b.at).filter((q, i, all) => i === 0 || q.at - all[i - 1].at >= 1);
  if (out.length < 2) return null;
  out[0].at = 0;
  out[out.length - 1].at = 100;
  return out;
}
// raw: untrusted, read from a file. A file from before 0.21 has none of the settings in MORE: its wing keeps
// what it did then, and stands on the car when it had been changed from the one every design started with.
export function cleanWing(raw: any, scale = '1/32'): Wing {
  if (!raw || typeof raw !== 'object') return newWing(scale);
  const def = oldWing(scale), out: Record<string, unknown> = {}, older = raw.kind === undefined && raw.on === undefined;
  for (const [k, dv] of Object.entries(def)) {
    const v = raw[k];
    if (k === 'plateOwn' || k === 'profileOwn') out[k] = outlineOf(v);
    else if (k === 'stations') out[k] = cleanStations(v);
    else if (typeof dv === 'boolean') out[k] = typeof v === 'boolean' ? v : dv;
    else if (typeof dv === 'string') out[k] = CHOICE[k]?.includes(v) ? v : dv;
    else out[k] = num(v, dv as number, RANGE[k] ?? [-100, 100], WHOLE.has(k));
  }
  if (out.plate === 'own' && !out.plateOwn) out.plate = 'gt3';
  if (out.profile === 'own' && !out.profileOwn) out.profile = 'race';
  if (older) out.on = Object.keys(def).some((k) => k in raw && !(k in MORE) && JSON.stringify(out[k]) !== JSON.stringify((def as unknown as Record<string, unknown>)[k]));
  // A wing from before 0.21 keeps the slope and the wall that were typed for it, until you stand it on the body.
  if (older) out.seat = false;
  return out as Wing;
}

// ------------------------------------------------------------ the shapes, seen from the side (x, z)
const rad = (deg: number) => (deg * Math.PI) / 180;
// The body's surface under the wing: it slopes down towards the tail by `deck` degrees.
export const deckZ = (w: { deck: number }, x: number) => -Math.tan(rad(w.deck)) * x;

// A wing section: an upside-down NACA 4-digit profile (the camber bulges downward, as on every wing that
// presses a car down), never thinner than `edge` so that the trailing edge prints, turned by `angle`
// (trailing edge up) about its leading edge at `lead`. Returns the outline and a few points on it.
// `flat`: 'under' or 'top' makes that side straight (the chord line), so that the wing can print lying
// on it; the other side then takes the whole thickness, and the camber.
export function section(chord: number, thickPct: number, camberPct: number, angle: number, lead: XZ, edge: number, flat = 'none'): Section {
  const n = 36, t = thickPct / 100, m = camberPct / 100, p = 0.4, up: XZ[] = [], lo: XZ[] = [];
  for (let i = 0; i <= n; i++) {
    const x = (1 - Math.cos((i / n) * Math.PI)) / 2;
    let yt = 5 * t * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4) * chord;
    if (i > 0) yt = Math.max(yt, edge / 2);
    const yc = (m ? (x < p ? (m / (p * p)) * (2 * p * x - x * x) : (m / (1 - p) ** 2) * (1 - 2 * p + 2 * p * x - x * x)) : 0) * chord;
    if (flat === 'under') { up.push([x * chord, 2 * yt + yc]); lo.push([x * chord, 0]); }
    else if (flat === 'top') { up.push([x * chord, 0]); lo.push([x * chord, -2 * yt - yc]); }
    else { up.push([x * chord, -yc + yt]); lo.push([x * chord, -yc - yt]); }
  }
  const a = rad(angle), c = Math.cos(a), s = Math.sin(a);
  // Turned so that the trailing edge rises: x' = x cos a, z' = x sin a + z cos a, about the leading edge.
  const rot = ([x, z]: XZ): XZ => [lead[0] + x * c - z * s, lead[1] + x * s + z * c];
  const pts = [...up.map(rot), ...lo.slice(1, -1).reverse().map(rot)];
  // The top surface at a share of the chord, and the trailing edge.
  const at = (f: number) => { const i = Math.round(Math.acos(1 - 2 * f) / Math.PI * n); return rot(up[Math.min(n, Math.max(0, i))]); };
  const under = (f: number) => { const i = Math.round(Math.acos(1 - 2 * f) / Math.PI * n); return rot(lo[Math.min(n, Math.max(0, i))]); };
  return { pts, lead, te: rot([chord, 0]), top: at, bottom: under, angle };
}
// Any closed outline in a box 0..1 along the chord (`v` in shares of the chord too), as a wing section.
function sectionOf(shape: XZ[], chord: number, angle: number, lead: XZ): Section {
  const a = rad(angle), c = Math.cos(a), s = Math.sin(a);
  const rot = ([x, z]: XZ): XZ => [lead[0] + x * c - z * s, lead[1] + x * s + z * c];
  // Where a line up through the chord at share f meets the outline.
  const cut = (f: number, high: boolean): XZ => {
    const u = Math.min(0.995, Math.max(0.005, f));
    let v = high ? -Infinity : Infinity;
    shape.forEach(([x0, z0], i) => {
      const [x1, z1] = shape[(i + 1) % shape.length];
      if ((x0 <= u) === (x1 <= u)) return;
      const z = z0 + ((u - x0) / (x1 - x0)) * (z1 - z0);
      v = high ? Math.max(v, z) : Math.min(v, z);
    });
    return rot([u * chord, (Number.isFinite(v) ? v : 0) * chord]);
  };
  const tail = shape.reduce((m, q) => (q[0] > m[0] ? q : m), shape[0]);
  return { pts: shape.map(([x, z]) => rot([x * chord, z * chord])), lead, te: rot([tail[0] * chord, tail[1] * chord]), top: (f) => cut(f, true), bottom: (f) => cut(f, false), angle };
}
// A flat plate bent to the camber, its ends rounded.
function plateProfile(thickPct: number, camberPct: number): XZ[] {
  const t = Math.min(0.45, thickPct / 200), m = camberPct / 100, n = 16, mid = (x: number) => -4 * m * x * (1 - x), up: XZ[] = [], lo: XZ[] = [];
  for (let i = 0; i <= n; i++) { const x = t + (1 - 2 * t) * (i / n); up.push([x, mid(x) + t]); lo.push([x, mid(x) - t]); }
  const end = (x: number, a0: number): XZ[] => Array.from({ length: 5 }, (_, i) => { const a = a0 - ((i + 1) / 6) * Math.PI; return [x + t * Math.cos(a), mid(x) + t * Math.sin(a)]; });
  return [...up, ...end(1 - t, Math.PI / 2), ...lo.reverse(), ...end(t, -Math.PI / 2)];
}
const element = (w: Wing, chord: number, thick: number, angle: number, lead: XZ): Section =>
  w.profile === 'own' && w.profileOwn ? sectionOf(w.profileOwn, chord, angle, lead) : w.profile === 'flat' ? sectionOf(plateProfile(thick, w.camber), chord, angle, lead) : section(chord, thick, w.camber, angle, lead, w.edge, w.flat);

// ------------------------------------------------------------ the wing across the car
// Where the section is at a share `a` of the way out (0 the middle, 1 the tip): its size, its extra angle, and how
// far it is raised and set back. `y` in mm rounds the tips.
export interface Place { k: number; turn: number; up: number; back: number }
const ease = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
// A smooth line through the stations, level in the middle of the wing (both halves are alike) and never past its neighbours.
function through(st: Station[], key: 'chord' | 'angle' | 'up' | 'back', at: number) {
  const x = st.map((q) => q.at), v = st.map((q) => q[key]), n = st.length, i = Math.max(0, Math.min(n - 2, x.findIndex((_, j) => j < n - 1 && at <= x[j + 1])));
  const slope = (j: number) => (v[j + 1] - v[j]) / (x[j + 1] - x[j]);
  const tan = (j: number) => { if (j === 0) return 0; if (j === n - 1) return slope(n - 2); const a = slope(j - 1), b = slope(j); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
  const h = x[i + 1] - x[i], t = Math.min(1, Math.max(0, (at - x[i]) / h)), t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * v[i] + (t3 - 2 * t2 + t) * h * tan(i) + (3 * t2 - 2 * t3) * v[i + 1] + (t3 - t2) * h * tan(i + 1);
}
export function placeAt(w: Wing, y: number): Place {
  const half = w.span / 2, a = Math.min(1, Math.abs(y) / half);
  let k: number, turn: number, up: number, back: number;
  if (w.stations) {
    k = Math.max(0.1, through(w.stations, 'chord', a * 100) / 100); turn = through(w.stations, 'angle', a * 100); up = through(w.stations, 'up', a * 100); back = through(w.stations, 'back', a * 100);
  } else {
    const m = w.dip ? 1 - ease((a - w.dipW / 100) / (w.dipEase / 100)) : 0;
    k = (1 + (w.taper / 100 - 1) * (w.sweepCurve ? a * a : a)) * (1 + (w.dipChord / 100) * m);
    turn = w.twist * a;
    up = -w.arch * a * a - w.dip * m;
    back = w.sweep * (w.sweepCurve ? a * a : a);
  }
  // Rounded tips: the section shrinks to a third over the last tipR mm, from both edges.
  if (w.tipR > 0) {
    const r = Math.min(w.tipR, half), t = Math.min(1, Math.max(0, 1 - (half - Math.abs(y)) / r)), s = Math.max(0.3, Math.sqrt(1 - t * t));
    back += (w.chord * k * (1 - s)) / 2;
    k *= s;
  }
  return { k, turn, up, back };
}
/** Whether the wing differs anywhere across the car (else it is one section pushed straight across). */
export const isShaped = (w: Wing) => !!w.stations || w.taper !== 100 || w.sweep !== 0 || w.arch !== 0 || w.twist !== 0 || w.dip !== 0 || w.tipR > 0;
/** A point of the plain section, moved to where the section is at `p`. */
export function put(w: { height: number }, p: Place, [x, z]: XZ): XZ {
  const c = Math.cos(rad(p.turn)) * p.k, s = Math.sin(rad(p.turn)) * p.k, dz = z - w.height;
  return [x * c - dz * s + p.back, w.height + p.up + x * s + dz * c];
}
const moved = (w: Wing, p: Place, s: Section): Section => ({ pts: s.pts.map((q) => put(w, p, q)), lead: put(w, p, s.lead), te: put(w, p, s.te), top: (f) => put(w, p, s.top(f)), bottom: (f) => put(w, p, s.bottom(f)), angle: s.angle + p.turn });
/** The wing's own named shape as stations, to go on from by hand. */
export function stationsOf(w: Wing): Station[] {
  if (w.stations) return w.stations;
  const at = w.dip ? [0, Math.max(5, Math.min(90, w.dipW)), Math.max(10, Math.min(95, w.dipW + w.dipEase)), 100] : [0, 50, 100], flat = { ...w, tipR: 0 };
  return cleanStations(at.map((share) => { const p = placeAt(flat, (share / 100) * (w.span / 2)); return { at: share, chord: round(p.k * 100, 1), angle: round(p.turn, 1), up: round(p.up, 2), back: round(p.back, 2) }; }))!;
}
// The elements of the wing in its plain section: the wing, its flaps, what holds them, the Gurney flap, and a biplane's upper wing.
export function wingElements(w: Wing) {
  const lead: XZ = [0, w.height];
  const main = element(w, w.chord, w.thick, w.angle, lead);
  const lap = w.overlap / 100;
  const flap = w.element2 ? element(w, w.chord2, w.thick * 0.9, w.angle2, [main.te[0] - lap * w.chord2, main.te[1] + w.gap]) : null;
  const flap2 = flap && w.element3 ? element(w, w.chord3, w.thick * 0.9, w.angle3, [flap.te[0] - lap * w.chord3, flap.te[1] + w.gap3]) : null;
  const te = (flap2 ?? flap ?? main).te, g = w.gurneyT;
  const gurney: XZ[] | null = w.gurney > 0 ? [[te[0] - g, te[1] - 0.1], [te[0], te[1] - 0.1], [te[0], te[1] + w.gurney], [te[0] - g, te[1] + w.gurney]] : null;
  // A rib joins two elements over the gap between them: the shape round the back of one and the front of the next.
  const ribs: XZ[][] = [];
  if (w.ribs > 0) for (const [a, b] of [[main, flap], [flap, flap2]] as const) if (a && b) ribs.push([a.bottom(0.7), a.top(0.7), a.top(0.97), a.bottom(0.97), b.top(0.4), b.bottom(0.4), b.bottom(0.15), b.top(0.15)]);
  const lift = (s: Section): Section => { const f = ([x, z]: XZ): XZ => [w.biX + x * (w.biK / 100), w.height + w.biH + (z - w.height) * (w.biK / 100)]; return { pts: s.pts.map(f), lead: f(s.lead), te: f(s.te), top: (q) => f(s.top(q)), bottom: (q) => f(s.bottom(q)), angle: s.angle }; };
  const upper = w.kind === 'biplane' ? [main, flap, flap2].filter((s): s is Section => !!s).map(lift) : [];
  return { main, flap, flap2, gurney, ribs, upper, te };
}
// Everything seen from the side at `y` across the car: the wing, its flaps, the Gurney flap, the endplate (always
// round the tips) and a leg with its pins.
export function wingSide(w: Wing, y = 0) {
  const shaped = isShaped(w), el = wingElements(w);
  const see = (p: Place | null) => {
    const f = (s: Section | null) => (s && p ? moved(w, p, s) : s);
    return { main: f(el.main)!, flap: f(el.flap), flap2: f(el.flap2), upper: el.upper.map((s) => f(s)!), gurney: el.gurney && p ? el.gurney.map((q) => put(w, p, q)) : el.gurney, te: p ? put(w, p, el.te) : el.te };
  };
  // Rounded tips end nearly in a point: the endplate goes round the wing just before that.
  const here = see(shaped ? placeAt(w, y) : null), tip = shaped ? see(placeAt({ ...w, tipR: 0 }, w.span / 2)) : here;
  // The endplate's box: round the wing and its flaps, with what you set above, below, ahead and behind.
  const all = [...tip.main.pts, ...(tip.flap?.pts ?? []), ...(tip.flap2?.pts ?? []), ...tip.upper.flatMap((u) => u.pts), ...(tip.gurney ?? [])];
  const zLo = Math.min(...all.map((p) => p[1])) - w.below, zHi = Math.max(...all.map((p) => p[1])) + w.above;
  const xLo = Math.min(...all.map((p) => p[0])) - w.fwd, xHi = Math.max(...all.map((p) => p[0])) + w.aft;
  const box = { x0: xLo, x1: xHi, z0: zLo, z1: zHi };
  return { ...here, box, plate: w.plate === 'none' ? [] : plateShape(w, box), leg: legShape(w, here, box) };
}
function plateShape(w: Wing, { x0, x1, z0, z1 }: Box): XZ[] {
  const L = x1 - x0, H = z1 - z0;
  if (w.plate === 'own' && w.plateOwn) {
    // Your own outline is kept in a box of 0..1 each way and fitted to the endplate's box.
    return w.plateOwn.map(([u, v]): XZ => [x0 + u * L, z0 + v * H]);
  }
  if (w.plate === 'corners') {
    // Each corner its own size, rounded or cut; two on one edge never pass each other.
    const c = [w.cornerBF, w.cornerBR, w.cornerTR, w.cornerTF], side = [L, H, L, H], P: XZ[] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], D: XZ[] = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    const fit = Math.min(1, ...side.map((s, i) => { const sum = c[i] + c[(i + 1) % 4]; return sum > 0 ? (s * 0.98) / sum : 1; })), out: XZ[] = [];
    P.forEach(([x, z], i) => {
      const r = c[i] * fit, a = D[(i + 3) % 4], b = D[i];
      if (r < 0.02) return void out.push([x, z]);
      const cx = x - a[0] * r + b[0] * r, cz = z - a[1] * r + b[1] * r, n = w.cornerCut === 'cut' ? 1 : 8;
      for (let k = 0; k <= n; k++) { const t = (k / n) * (Math.PI / 2); out.push([cx - b[0] * r * Math.cos(t) + a[0] * r * Math.sin(t), cz - b[1] * r * Math.cos(t) + a[1] * r * Math.sin(t)]); }
    });
    return out;
  }
  if (w.plate === 'rect') return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  if (w.plate === 'round') {
    const r = Math.min(3, H / 2, L / 2), out: XZ[] = [];
    const arc = (cx: number, cz: number, a0: number) => { for (let i = 0; i <= 6; i++) { const a = a0 + (i / 6) * (Math.PI / 2); out.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); } };
    arc(x1 - r, z0 + r, -Math.PI / 2); arc(x1 - r, z1 - r, 0); arc(x0 + r, z1 - r, Math.PI / 2); arc(x0 + r, z0 + r, Math.PI);
    return out;
  }
  if (w.plate === 'tall') return [[x0, z0], [x1, z0 + Math.min(1, H * 0.1)], [x1, z1], [x0 + L * 0.35, z1], [x0, z1 - Math.min(2, H * 0.2)]];
  // GT3: the front's lower corner cut back, the top's front corner swept.
  return [[x0, z0 + Math.min(0.8, H * 0.15)], [x0 + L * 0.3, z0], [x1, z0], [x1, z1], [x0 + L * 0.15, z1], [x0, z1 - Math.min(1.2, H * 0.2)]];
}
// The openings in the endplate: rows of slots, and a piece cut out of the top at the back.
export function plateOpenings(w: Wing, { x0, x1, z0, z1 }: Box): XZ[][] {
  const out: XZ[][] = [], a = rad(w.slotA), c = Math.cos(a), s = Math.sin(a), cx = x0 + ((x1 - x0) * w.slotX) / 100, cz = z0 + ((z1 - z0) * w.slotZ) / 100;
  for (let i = 0; i < w.slotN; i++) {
    // One below the other from the highest, each turned by the angle.
    const z = cz - i * w.slotGap;
    out.push(([[-1, -1], [1, -1], [1, 1], [-1, 1]] as XZ[]).map(([u, v]): XZ => { const p = (u * w.slotL) / 2, q = (v * w.slotH) / 2; return [cx + p * c - q * s, z + p * s + q * c]; }));
  }
  if (w.notchL > 0 && w.notchH > 0) out.push([[x1 - w.notchL, z1 - w.notchH], [x1 + 1, z1 - w.notchH], [x1 + 1, z1 + 1], [x1 - w.notchL, z1 + 1]]);
  return out;
}
// One leg from the side, as an outline, with where its foot meets the body. A swan neck comes up behind the
// wing and over its top, and holds it from above; a post stands under the wing and holds it from below; a bent post
// does too, with its foot ahead or behind; and the endplates can reach down to the body themselves.
function legShape(w: Wing, el: { main: Section; flap: Section | null; flap2: Section | null; upper: Section[] }, box: Box): Leg {
  const { main, flap, flap2 } = el, d = w.legD, half = d / 2, into = w.bite;
  const behind = Math.max(main.te[0], flap?.te[0] ?? -Infinity, flap2?.te[0] ?? -Infinity);
  if (w.legs === 'swan') {
    const att = main.top(w.attach / 100), topZ = Math.max(...main.pts.map((p) => p[1]), ...(flap?.pts.map((p) => p[1]) ?? []), ...(flap2?.pts.map((p) => p[1]) ?? [])) + w.rise;
    const neck = w.neckT || Math.max(0.6, Math.min(d * 0.45, 2)), foot = behind + w.reach + half;
    const r = w.bendR || Math.max(0.2, Math.min(2, (topZ - neck - deckZ(w, foot)) / 3)), R = r + Math.min(d, neck);
    const arc = (cx: number, cz: number, rr: number, a0: number, a1: number) => Array.from({ length: 7 }, (_, i): XZ => { const a = a0 + ((a1 - a0) * i) / 6; return [cx + rr * Math.cos(a), cz + rr * Math.sin(a)]; });
    const out: XZ[] = [
      [foot - half, deckZ(w, foot - half)],
      // Up the back of the leg to the inside of the bend, round it, and forward under the neck.
      ...arc(foot - half - r, topZ - neck - r, r, 0, Math.PI / 2),
      [att[0] + neck, topZ - neck],
      // Down into the top of the wing, back up, and over the top of the neck.
      [att[0] + neck, att[1] - into], [att[0], att[1] - into], [att[0], topZ],
      ...arc(foot + half - R, topZ - R, R, Math.PI / 2, 0),
      [foot + half, deckZ(w, foot + half)],
    ];
    return { outline: out, foot: [foot, deckZ(w, foot)], top: topZ, att };
  }
  if (w.legs === 'plates') {
    // From well inside the endplate down to the body.
    const x = (box.x0 + box.x1) / 2, H = box.z1 - box.z0, h = Math.min(half, (box.x1 - box.x0) / 2), t = (h * w.legTop) / 100;
    return { outline: [[x - t, box.z0 + H * 0.4], [x + t, box.z0 + H * 0.4], [x + h, deckZ(w, x + h)], [x - h, deckZ(w, x - h)]], foot: [x, deckZ(w, x)], top: box.z0 + H * 0.4, att: [x, box.z0] };
  }
  const att = main.bottom(w.attach / 100), t = (half * w.legTop) / 100;
  if (w.legs === 'bent') {
    const foot = att[0] + w.bend, z1 = att[1] + into, n = 12, L: XZ[] = [], R: XZ[] = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, x = att[0] + w.bend * ease(u), h = t + (half - t) * u;
      L.push([x - h, z1 + (deckZ(w, foot - half) - z1) * u]);
      R.push([x + h, z1 + (deckZ(w, foot + half) - z1) * u]);
    }
    return { outline: [...L.reverse(), ...R], foot: [foot, deckZ(w, foot)], top: att[1], att };
  }
  const foot = att[0] + Math.tan(rad(w.lean)) * att[1];
  return {
    outline: [[att[0] - t, att[1] + into], [att[0] + t, att[1] + into], [foot + half, deckZ(w, foot + half)], [foot - half, deckZ(w, foot - half)]],
    foot: [foot, deckZ(w, foot)], top: att[1], att,
  };
}
// Where the legs stand across the car.
export function legYs(w: Wing): number[] {
  if (w.legs === 'plates' && !isTail(w)) { const y = (w.span + w.plateT) / 2; return [-y, y]; }
  if (w.count === 1) return [0];
  const two = [-w.spacing / 2, w.spacing / 2];
  return w.count === 2 ? two : w.count === 3 ? [two[0], 0, two[1]] : [-w.spacing2 / 2, ...two, w.spacing2 / 2];
}
/** The width of a leg across the car: endplates that reach down are as thick as they are. */
export const legWidth = (w: Wing) => (w.legs === 'plates' ? w.plateT : w.legW);
// Where the pins (or the holes for screws and wire) of one leg go along the car, and how long they are below the body's surface.
export function pinsOf(w: Wing, side = wingSide(w)) {
  const tail = isTail(w), f = tail ? w.chord * 0.45 : side.leg.foot[0], apart = tail ? w.chord * 0.22 : w.legD * 0.28;
  const n = w.fix === 'screw' ? Math.max(1, w.pins) : w.pins, xs = n === 2 ? [f - apart, f + apart] : n === 1 ? [f] : [];
  // Melted: the wall and the pin's own diameter more, to melt into a head. Glued: they only locate the wing.
  // A peg: through the wall, and its head under it. Wire and screws are not printed.
  const below = w.fix === 'melt' ? w.wall + w.pinD : w.fix === 'peg' ? w.wall + 0.15 + w.pinD * 0.9 : w.fix === 'glue' ? Math.max(0.3, w.wall * 0.7) : 0;
  return xs.map((x) => ({ x, z: deckZ(w, x), below }));
}
/** Where a leg stands once it is leaned to the side and turned: how to move it, and its pins on the body [x, y]. */
// On a body that curves away sideways a splayed leg lands further out: its foot is where it meets the surface.
export function legPose(w: Wing, y: number, side = wingSide(w, y), g: Ground | null = null) {
  const s = Math.sign(y), lean = s * w.splay, turn = s * w.toe, att = side.leg.att, a = rad(lean), b = rad(turn);
  const at = (x: number, z: number): [number, number] => { const dx = x - att[0], dy = -(z - att[1]) * Math.sin(a); return [att[0] + dx * Math.cos(b) - dy * Math.sin(b), y + dx * Math.sin(b) + dy * Math.cos(b)]; };
  const land = (x: number, z: number) => { let q = at(x, z); if (lean) for (let i = 0; i < 12; i++) q = at(x, z + (groundZ(w, q[0], q[1], g) - deckZ(w, q[0]))); return q; };
  return { lean, turn, att, foot: land(side.leg.foot[0], side.leg.foot[1]), pins: pinsOf(w, side).map((p) => { const [x, py] = land(p.x, p.z); return { x, y: py, below: p.below }; }) };
}
/** Every hole in the body: where it is and how wide, for the template and the views. */
export function holesOf(w: Wing, g: Ground | null = null): { x: number; y: number; d: number }[] {
  const d = w.fix === 'screw' ? w.pinD + 0.3 : w.pinD + 0.15;
  if (isTail(w)) return legYs(w).flatMap((y) => pinsOf(w).map((p) => ({ x: p.x, y, d })));
  return legYs(w).flatMap((y) => legPose(w, y, undefined, g).pins.map((p) => ({ x: p.x, y: p.y, d })));
}

// ------------------------------------------------------------ the body under the wing
/** The body's surface round the wing, as heights on a grid in the wing's own coordinates. */
export interface Ground { x0: number; y0: number; step: number; nx: number; ny: number; z: number[] }
/** The body's surface under the wing: read from the body where there is one, else the slope and the curve you set. */
export function groundZ(w: Wing, x: number, y: number, g?: Ground | null): number {
  if (!g) { const u = (2 * y) / w.span; return deckZ(w, x) - w.crown * u * u; }
  const fx = Math.min(g.nx - 1, Math.max(0, (x - g.x0) / g.step)), fy = Math.min(g.ny - 1, Math.max(0, (y - g.y0) / g.step));
  const i = Math.min(g.nx - 2, Math.floor(fx)), j = Math.min(g.ny - 2, Math.floor(fy)), u = fx - i, v = fy - j, at = (a: number, b: number) => g.z[b * g.nx + a];
  return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
}
/** A tail that lies on the body, at a share `u` of its length (0 the front) and `y` across: its underside, and its top (which can lean back). */
export function tailPoint(w: Wing, u: number, y: number, g?: Ground | null): { x: number; hx: number; lo: number; hi: number } {
  const half = w.span / 2, p = placeAt(w, y), L = w.chord * p.k, x = p.back + u * L, floor = groundZ(w, x, y, g), side = half - Math.abs(y);
  if (w.kind === 'duck') {
    const fade = w.tailFade > 0 ? ease(side / ((half * w.tailFade) / 100)) : 1;
    return { x, lo: floor, hi: floor + Math.max(w.edge, w.edge + (w.tailH - w.edge) * u ** w.tailCurve * fade), hx: x + Math.max(-L * 0.3, w.tailOver) * u ** Math.max(1.5, w.tailCurve) * fade };
  }
  // A whale tail: a level tray that starts on the body, with a rim round its back and sides.
  const plane = Math.max(groundZ(w, 0, 0, g) + w.edge + x * Math.tan(rad(w.angle)), floor + w.edge), near = Math.min(side, (1 - u) * L), start = Math.min(1, (u * L) / Math.max(0.5, L * 0.35));
  const rim = near < w.rimW ? w.tailH * ease(1 - (near - w.rimW * 0.5) / (w.rimW * 0.5)) * start : 0;
  return { x, hx: x, lo: w.tailFill ? floor : Math.max(floor, plane - w.trayT), hi: plane + rim };
}
/** What was read from the body: the wing with the slope and the wall found there, the surface, and how high it is. */
export interface Seat { wing: Wing; ground: Ground | null; z: number; read: boolean; missing: number; wall: number | null; tail: number | null; roof: number | null; why: string }
interface Mesh { positions: ArrayLike<number>; indices: ArrayLike<number> }
// Sets the wing on the body: `mesh` stands on the car (x from the front axle to the tail, z from the track), and the
// wing's front edge is `px` behind the rear axle at `rear`. Everything it finds is in the wing's own coordinates.
const NEAR = new WeakMap<Mesh, { end: number; roof: number; x0: number; x1: number; tri: number[] }>();
// What the reading depends on: other settings keep it (`reseat` puts them on the seat that was read).
export function seatKey(w: Wing): string {
  const s = wingSide(w), foot = isTail(w) ? [] : legYs(w).map((y) => legPose(w, y).foot);
  return JSON.stringify([w.seat, w.px, w.py, w.pz, w.skipAbove, w.kind, w.span, w.chord, w.plateT, w.legD, s.box.x0, s.box.x1, s.leg.foot[0], foot, w.deck]);
}
export const reseat = (at: Seat, w: Wing): Seat => ({ ...at, wing: at.read ? { ...w, deck: at.wing.deck, crown: 0, ...(at.wall ? { wall: at.wall } : {}) } : w });
export function seatWing(w: Wing, mesh: Mesh | null, rear: number): Seat {
  const typed: Seat = { wing: w, ground: null, z: w.pz, read: false, missing: 0, wall: null, tail: null, roof: null, why: '' };
  if (!mesh?.indices.length) return typed;
  const p = mesh.positions, t = mesh.indices, X = rear + w.px, Y = w.py, tail = isTail(w), side = wingSide(w), step = 0.5;
  let near = NEAR.get(mesh);
  if (!near) {
    let end = -Infinity, roof = -Infinity;
    for (let i = 0; i < p.length; i += 3) { if (p[i] > end) end = p[i]; if (p[i + 2] > roof) roof = p[i + 2]; }
    NEAR.set(mesh, near = { end, roof, x0: Infinity, x1: -Infinity, tri: [] });
  }
  Object.assign(typed, { tail: near.end, roof: near.roof });
  if (!w.seat) return typed;
  const cap = w.skipAbove > 0 ? w.skipAbove : Infinity;
  const x0 = Math.min(side.box.x0, side.leg.foot[0] - w.legD) - 4, x1 = Math.max(side.box.x1, side.leg.foot[0] + w.legD) + 4, h = w.span / 2 + w.plateT + 4;
  const nx = Math.ceil((x1 - x0) / step) + 1, ny = Math.ceil((2 * h) / step) + 1, hits: number[][] = Array.from({ length: nx * ny }, () => []);
  // Only the part of the body round the wing is looked through: found once, and again when the wing leaves it.
  if (X + x0 < near.x0 || X + x1 > near.x1) {
    near.x0 = X + x0 - 25; near.x1 = X + x1 + 25; near.tri = [];
    for (let i = 0; i < t.length; i += 3) {
      const a = p[t[i] * 3], b = p[t[i + 1] * 3], c = p[t[i + 2] * 3];
      if (Math.max(a, b, c) >= near.x0 && Math.min(a, b, c) <= near.x1) near.tri.push(i);
    }
  }
  for (const i of near.tri) {
    const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3, ax = p[a] - X, ay = p[a + 1] - Y, bx = p[b] - X, by = p[b + 1] - Y, cx = p[c] - X, cy = p[c + 1] - Y;
    const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - x0) / step)), i1 = Math.min(nx - 1, Math.floor((Math.max(ax, bx, cx) - x0) / step));
    const j0 = Math.max(0, Math.ceil((Math.min(ay, by, cy) + h) / step)), j1 = Math.min(ny - 1, Math.floor((Math.max(ay, by, cy) + h) / step));
    if (i0 > i1 || j0 > j1) continue;
    const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(det) < 1e-9) continue;
    for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) {
      const qx = x0 + k * step, qy = -h + j * step, u = ((by - cy) * (qx - cx) + (cx - bx) * (qy - cy)) / det, v = ((cy - ay) * (qx - cx) + (ax - cx) * (qy - cy)) / det;
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
      const z = u * p[a + 2] + v * p[b + 2] + (1 - u - v) * p[c + 2];
      if (z <= cap) hits[j * nx + k].push(z);
    }
  }
  const top = hits.map((q) => (q.length ? Math.max(...q) : NaN));
  // The places the wing stands on: under each foot, or under the whole of a tail.
  const spots: [number, number][] = [];
  if (tail) for (const a of [-0.35, -0.15, 0, 0.15, 0.35]) for (const b of [0.1, 0.3, 0.5, 0.7]) spots.push([b * w.chord, a * w.span]);
  else for (const y of legYs(w)) { const q = legPose(w, y).foot; for (const u of [-0.5, -0.25, 0, 0.25, 0.5]) spots.push([q[0] + u * w.legD, q[1]]); }
  const cell = (x: number, y: number) => { const i = Math.round((x - x0) / step), j = Math.round((y + h) / step); return i >= 0 && j >= 0 && i < nx && j < ny ? j * nx + i : -1; };
  const seen = spots.map(([x, y]) => ({ x, k: cell(x, y) })).filter((q) => q.k >= 0 && Number.isFinite(top[q.k])), missing = spots.length - seen.length;
  if (seen.length < Math.max(2, spots.length * 0.4)) return { ...typed, missing, why: 'There is no body under the feet there.' };
  // The slope along the car: the line that fits those places best.
  const mx = seen.reduce((m, q) => m + q.x, 0) / seen.length, mz = seen.reduce((m, q) => m + top[q.k], 0) / seen.length;
  const sxx = seen.reduce((m, q) => m + (q.x - mx) ** 2, 0), sxz = seen.reduce((m, q) => m + (q.x - mx) * (top[q.k] - mz), 0);
  const deck = round(Math.min(30, Math.max(-30, sxx > 1e-6 ? (-Math.atan(sxz / sxx) * 180) / Math.PI : w.deck)), 1);
  const z = mz + Math.tan(rad(deck)) * mx;
  // The wall: how far below the outside the inside is, square to the surface.
  const walls = seen.map((q) => { const under = hits[q.k].filter((v) => v < top[q.k] - 0.15); return under.length ? (top[q.k] - Math.max(...under)) * Math.cos(rad(deck)) : NaN; }).filter((v) => v > 0.15 && v < 4).sort((a, b) => a - b);
  const wall = walls.length >= seen.length / 2 ? round(walls[walls.length >> 1], 2) : null;
  // Where the body has a hole or ends, the surface goes on from the nearest place that is there.
  const fill = top.slice();
  let open = fill.map((v, k) => (Number.isFinite(v) ? -1 : k)).filter((k) => k >= 0);
  while (open.length) {
    const next: number[] = [], set: [number, number][] = [];
    for (const k of open) {
      const i = k % nx, j = (k - i) / nx, near = [i > 0 ? fill[k - 1] : NaN, i < nx - 1 ? fill[k + 1] : NaN, j > 0 ? fill[k - nx] : NaN, j < ny - 1 ? fill[k + nx] : NaN].filter(Number.isFinite);
      if (near.length) set.push([k, near.reduce((m, v) => m + v, 0) / near.length]); else next.push(k);
    }
    for (const [k, v] of set) fill[k] = v;
    if (!set.length) break;
    open = next;
  }
  const wing: Wing = { ...w, deck, crown: 0, ...(wall ? { wall } : {}) };
  return { ...typed, wing, z, read: true, missing, wall, ground: { x0, y0: -h, step, nx, ny, z: fill.map((v) => round(v - z, 3)) } };
}

// ------------------------------------------------------------ checks that need no geometry
/** What a wing is printed in: like the chassis unless you choose another. */
/** What belongs to the car, the fixing and the printing: it stays when another wing takes this one's place. */
export const MOUNTING = ['on', 'seat', 'px', 'py', 'pz', 'skipAbove', 'maxPast', 'wall', 'deck', 'crown', 'fix', 'pins', 'inner', 'innerT', 'printAs', 'flat', 'fit', 'material', 'legMaterial', 'copies', 'spareLegs', 'apartFiles', 'templateShaped', 'plateOwn', 'profileOwn'] as const;
/** `next` in the place of `now`, on the same car. */
export function swapWing(now: Wing, next: Wing, keep: readonly (keyof Wing)[] = MOUNTING): Wing {
  const out: Wing = { ...next };
  for (const k of keep) (out as unknown as Record<string, unknown>)[k] = now[k];
  // The first wing on a car stands on the body, where there is one.
  if (!now.on) out.seat = next.seat;
  // A tail starts from its own fixing and place: it does not stand where a wing on legs does.
  if (isTail(now) !== isTail(next)) for (const k of ['fix', 'pins', 'px'] as const) (out as unknown as Record<string, unknown>)[k] = next[k];
  if (isTail(out) && !['one', 'split'].includes(out.printAs)) out.printAs = 'one';
  if (out.plate === 'own' && !out.plateOwn) out.plate = 'gt3';
  if (out.profile === 'own' && !out.profileOwn) out.profile = 'race';
  return out;
}
/** Grams per cm³ of what only a wing is printed in; the rest is the printer's own list. */
export const TPU = { name: 'TPU', density: 1.21 };
export const wingMaterial = (w: Wing, printer: string) => w.material || printer;
export const legMaterialOf = (w: Wing, printer: string) => w.legMaterial || wingMaterial(w, printer);
// How wide it is in all, with what leans, turns or points out of the endplates, and the feet.
export function wingWidth(w: Wing): number {
  if (isTail(w)) return w.span;
  let half = w.span / 2;
  if (w.plate !== 'none') {
    const b = wingSide(w).box, swing = (Math.abs(Math.tan(rad(w.plateLean))) * (b.z1 - b.z0) + Math.abs(Math.tan(rad(w.plateToe))) * (b.x1 - b.x0)) / 2;
    half += Math.max(w.plateT, w.plateFootW < 0 ? w.plateT - Math.min(w.plateEdge, w.plateT * 0.9) - w.plateFootW : 0) + swing;
  }
  const foot = w.collar || w.fix === 'glue' ? legWidth(w) / 2 + (w.footY || 0.5) : legWidth(w) / 2;
  if (w.legs !== 'plates') for (const y of legYs(w)) half = Math.max(half, Math.abs(legPose(w, y).foot[1]) + foot);
  else if (w.printAs !== 'parts' && w.printAs !== 'stand') half = Math.max(half, w.span / 2 + w.plateT / 2 + foot);
  return round(2 * half, 3);
}
export function wingChecks(w: Wing, ctx: { nozzle?: number; maxWidth?: number; onBody?: boolean } = {}) {
  const nozzle = ctx.nozzle ?? 0.4, out: Check[] = [], tail = isTail(w), two = round(2 * nozzle, 2);
  const add = (ok: boolean, title: string, text: string, soft?: boolean, fix?: [string, string, number | string | boolean]) => out.push({ ok, title, text, ...(soft ? { soft: true } : {}), ...(fix ? { fix: { label: fix[0], path: `wing.${fix[1]}`, value: fix[2] } } : {}) });
  const wide = wingWidth(w), across = wide + 2 * Math.abs(w.py); // to one side, it needs that much more of the rule
  const width = () => {
    const what = tail || w.plate === 'none' ? 'wide' : 'over the endplates';
    if (ctx.maxWidth && round(across, 2) > ctx.maxWidth) add(false, 'The wing is wider than the rules allow', `${wide.toFixed(1)} mm ${what}${w.py ? `, and ${Math.abs(w.py)} mm to one side` : ''}; the rules allow ${ctx.maxWidth} mm for the car.`, false, ctx.maxWidth - (across - w.span) >= 5 ? ['Make it fit', 'span', Math.floor((ctx.maxWidth - (across - w.span)) * 10) / 10] : undefined);
    else add(true, `${wide.toFixed(1)} mm ${what}`, ctx.maxWidth ? `The rules allow ${ctx.maxWidth} mm.` : '');
  };
  const pinRows = () => {
    if (w.fix === 'melt' && w.pins === 0) add(false, 'Melted fixing needs pins', 'With no pins there is nothing to melt over. Give each leg a pin, or glue the wing on.', false, ['One pin each', 'pins', 1]);
    if (w.fix === 'peg' && w.pins === 0) add(false, 'Push-in pegs need a peg', 'Set the number per leg to 1 or 2, or glue the wing on.', false, ['One peg each', 'pins', 1]);
    if (w.fix === 'wire' && w.pins === 0) add(false, 'Metal pins need holes', 'Set the number per leg to 1 or 2, or glue the wing on.', false, ['One pin each', 'pins', 1]);
    if (w.fix === 'melt' && w.pins > 0 && w.pinD < 0.8) add(false, 'The pins are too thin to melt over', `Ø${w.pinD} pins melt away rather than into a head: use at least Ø0.8.`, true, ['Make them Ø0.8', 'pinD', 0.8]);
    if (['melt', 'glue', 'peg'].includes(w.fix) && w.pins > 0 && w.pinD < 2 * nozzle) add(false, 'The pins are thinner than two lines', `Ø${w.pinD} pins do not print well with a ${nozzle} mm nozzle.`, true, [`Make them Ø${two}`, 'pinD', two]);
    const four = round(4 * nozzle, 1), legNow = tail ? Infinity : legWidth(w);
    if (w.fix === 'peg' && w.pins > 0 && w.pinD < 4 * nozzle && (w.legMaterial || w.material) !== 'tpu') add(false, 'The pegs are too thin for their slot', `A peg needs a slot down its middle to push in: Ø${w.pinD} leaves less than a line on each side. Make it at least Ø${(4 * nozzle).toFixed(1)}, or print the legs in TPU, which gives without one.`, true, legNow < four ? [`First make the legs ${four} mm`, w.legs === 'plates' ? 'plateT' : 'legW', four] : [`Make them Ø${four}`, 'pinD', four]);
  };
  const thick = (w.thick / 100) * w.chord;
  if (tail) {
    if (w.edge < nozzle) add(false, 'The front edge is thinner than the nozzle', `${w.edge} mm does not print with a ${nozzle} mm nozzle.`, true, [`Make it ${nozzle} mm`, 'edge', nozzle]);
    if (w.kind === 'whale' && !w.tailFill && w.trayT < 2 * nozzle) add(false, 'The tray is thinner than two lines', `${w.trayT} mm is too thin to print well with this nozzle.`, false, [`Make it ${two} mm`, 'trayT', two]);
    if (w.kind === 'whale' && w.rimW < 2 * nozzle) add(false, 'The rim is thinner than two lines', `${w.rimW} mm is too thin to print well with this nozzle.`, false, [`Make it ${two} mm`, 'rimW', two]);
    if (w.count > 1 && w.pins > 0 && (w.count === 4 ? Math.max(w.spacing, w.spacing2) : w.spacing) / 2 + w.pinD > w.span / 2) add(false, 'The pins stand outside the tail', 'Put them closer together, or make the tail wider.');
    pinRows();
    if (w.pins > 0 && ['melt', 'peg', 'glue'].includes(w.fix)) add(false, 'The tail prints standing on its pins', 'With printed pins its underside does not lie on the bed, so it needs supports. Metal pins, a screw, or glue without pins leave it flat.', true, w.fix === 'glue' ? ['Glue without pins', 'pins', 0] : ['Use metal pins', 'fix', 'wire']);
    width();
    return out;
  }
  const legW = legWidth(w), legMat = w.legMaterial || w.material, soft = legMat === 'tpu', spread = w.count === 4 ? Math.max(w.spacing, w.spacing2) : w.spacing;
  const thin = isShaped(w) ? Math.min(...Array.from({ length: 21 }, (_, i) => placeAt({ ...w, tipR: 0 }, (i / 20) * (w.span / 2)).k)) * thick : thick;
  if (w.profile !== 'own' && thin < 2 * nozzle) add(false, 'The wing is thinner than two lines', `At its thickest the wing is ${thin.toFixed(2)} mm${thin < thick - 0.005 ? ' where its chord is shortest' : ''}; two lines of a ${nozzle} mm nozzle need ${(2 * nozzle).toFixed(1)} mm. Make it thicker, or longer front to back.`, false, w.thick * ((2 * nozzle) / thin) <= 30 ? ['Make it thicker', 'thick', Math.ceil(w.thick * ((2 * nozzle) / thin) * 10) / 10] : undefined);
  if (w.profile === 'race' && w.edge < nozzle) add(false, 'The trailing edge is thinner than the nozzle', `${w.edge} mm does not print with a ${nozzle} mm nozzle. Make the thinnest edge at least ${nozzle} mm.`, true, [`Make it ${nozzle} mm`, 'edge', nozzle]);
  if (w.gurney > 0 && w.gurneyT < nozzle && w.gurneyT !== MORE.gurneyT) add(false, 'The Gurney flap is thinner than the nozzle', `${w.gurneyT} mm does not print with a ${nozzle} mm nozzle.`, true, [`Make it ${nozzle} mm`, 'gurneyT', nozzle]);
  if (w.plate !== 'none') {
    if (w.plateT < nozzle * 1.5) add(false, 'The endplates are very thin', `${w.plateT} mm endplates are one or two lines thick: they will be weak.`, true, [`Make them ${two} mm`, 'plateT', two]);
    if (w.slotN > 0 && w.slotH < nozzle) add(false, 'The slots are narrower than the nozzle', `Slots of ${w.slotH} mm print closed. Make them at least ${nozzle} mm.`, true, [`Make them ${nozzle} mm`, 'slotH', nozzle]);
    if (w.slotN > 1 && w.slotGap - w.slotH < nozzle) add(false, 'The strips between the slots are too thin', `${Math.max(0, w.slotGap - w.slotH).toFixed(2)} mm is left between two slots; it needs at least ${nozzle} mm.`, false, ['Space them out', 'slotGap', round(w.slotH + 2 * nozzle, 2)]);
    if (w.plateEdge > w.plateT * 0.75) add(false, 'The endplate edges are rounded away', `Edges rounded by ${w.plateEdge} mm on a ${w.plateT} mm plate leave a knife edge.`, true, ['Round them less', 'plateEdge', round(w.plateT * 0.4, 2)]);
  } else {
    if (w.element2 && !w.ribs) add(false, 'Nothing holds the flap', 'Without endplates a flap needs supports to the wing. Give it two or more under Shape › Flaps.', false, ['Add two supports', 'ribs', 2]);
    if (w.kind === 'biplane') add(false, 'Nothing holds the upper wing', 'A biplane\'s upper wing hangs between its endplates. Choose a shape for them.', false, ['Add endplates', 'plate', 'corners']);
    if (w.legs === 'plates') add(false, 'There are no endplates to stand on', 'Choose a shape for the endplates, or other legs.', false, ['Add endplates', 'plate', 'corners']);
  }
  if (w.element2 && w.flapW < 100 && !w.ribs) add(false, 'Nothing holds the short flap', 'A flap that does not reach the endplates needs supports to the wing.', false, ['Add two supports', 'ribs', 2]);
  if (w.kind === 'biplane' && w.legs === 'swan') add(false, 'The swan neck runs through the upper wing', 'Stand a biplane on posts, or let its endplates reach down.', true, ['Use posts', 'legs', 'posts']);
  if (w.kind === 'biplane' && w.biH < thick * 1.5) add(false, 'The two wings are too close together', `${w.biH} mm between them leaves no gap to see or print.`, true, ['Further apart', 'biH', round(thick * 3, 1)]);
  if (legW < 2 * nozzle) add(false, 'The legs are thinner than two lines', `Legs of ${legW} mm need at least ${(2 * nozzle).toFixed(1)} mm with this nozzle.`, false, [`Make them ${two} mm`, w.legs === 'plates' ? 'plateT' : 'legW', two]);
  else if (w.height / legW > (soft ? 6 : 12)) add(false, 'The legs are slender for their height', soft ? `${w.height} mm tall on ${legW} mm legs in TPU: the wing will sag. Bending is fine, sagging is not: make them wider.` : `${w.height} mm tall on ${legW} mm legs: they will flex. Make them wider, or the wing lower.`, true, w.legs === 'plates' ? undefined : [`Make them ${(Math.ceil((w.height / (soft ? 6 : 12)) * 10) / 10).toFixed(1)} mm`, 'legW', Math.ceil((w.height / (soft ? 6 : 12)) * 10) / 10]);
  if (w.legs !== 'plates') {
    if (w.count > 1 && spread / 2 + legW / 2 > w.span / 2) add(false, 'The legs stand outside the wing', `Legs ${spread} mm apart do not fit under a wing ${w.span} mm wide.`);
    if (w.count > 1 && w.count !== 3 && Math.min(w.spacing, w.count === 4 ? Math.abs(w.spacing2 - w.spacing) / 2 : Infinity) < legW + 1) add(false, 'The legs are too close together', 'Put them further apart, or use one leg.');
    if (w.count === 3 && w.spacing / 2 < legW + 1) add(false, 'The legs are too close together', 'Put them further apart, or use fewer.');
  }
  if (w.fix === 'melt' || w.fix === 'peg' || w.fix === 'glue') { if (w.pins > 0 && w.pinD > legW + 0.01) add(false, 'The pins are wider than the legs', `A Ø${w.pinD} pin on a ${legW} mm leg: make the pins thinner or the legs wider.`, false, [`Make them Ø${legW}`, 'pinD', legW]); }
  else if (Math.max(w.bossD, legW) < w.pinD + 2 * 0.6) add(false, 'The boss is too thin round its hole', `A Ø${w.pinD} hole needs a boss of at least Ø${(w.pinD + 1.2).toFixed(1)}.`, false, ['Make it wider', 'bossD', round(w.pinD + 1.6, 1)]);
  if (w.fix === 'screw' && w.holeUp > w.bossH + Math.max(0, w.height - 3)) add(false, 'The screw hole is deeper than the leg', 'It would come out at the top. Make it shorter, or the boss higher.', true, ['Make it fit', 'holeUp', round(Math.max(0.5, w.bossH), 1)]);
  if (w.flat === 'top' && w.gurney > 0 && w.printAs === 'parts') add(false, 'The Gurney flap stands on the flat top', 'Printed lying on its flat top, the wing rests on the Gurney flap. Print it with a flat underside, or without the flap.', true, ['Use a flat underside', 'flat', 'under']);
  pinRows();
  if (w.pins === 2 && w.legD < 2 * w.pinD + 0.4) add(false, 'Two pins do not fit on the leg', `A leg ${w.legD} mm deep has room for one Ø${w.pinD} pin. Use one pin, or a deeper leg.`, false, ['Use one pin', 'pins', 1]);
  if (w.element2 && w.gap < nozzle) add(false, 'The flap is too close to the wing', `A gap of ${w.gap} mm prints closed with a ${nozzle} mm nozzle: the two elements will be one. That is fine if it is meant to.`, true, [`Make the gap ${nozzle} mm`, 'gap', nozzle]);
  if (w.printAs === 'stand' && w.plate === 'none') add(false, 'There is no endplate to print it on', 'Standing on its tip, the wing has little to hold it to the bed. Print it another way, or add a brim.', true, ['Legs apart', 'printAs', 'kit']);
  const turned = !!(w.plateLean || w.plateToe), ownLegs = w.legs === 'plates', boss = ownLegs && (w.fix === 'wire' || w.fix === 'screw') && w.bossD > w.plateT;
  if (w.plate !== 'none' && (w.printAs === 'parts' && (w.plateFootW < 0 || boss || (ownLegs && turned)))) add(false, 'The endplates do not lie flat on the bed', boss ? 'The bosses for the pins stand out of their outer face, so they need supports.' : ownLegs && turned ? 'Leaning endplates that reach down to the body need supports.' : 'A foot that points out needs supports.', true, ['Print in one piece', 'printAs', 'one']);
  if (w.printAs === 'stand' && (w.plateFootW < 0 || turned || boss)) add(false, 'The endplate does not lie flat on the bed', 'A leaning endplate, or one with a foot that points out, needs supports to print standing.', true);
  // The endplates and the wing stay above the body.
  if (w.plate !== 'none' && w.legs !== 'plates' && !ctx.onBody) { // on a body, wingCarChecks looks at the body itself
    const side = wingSide(w), low = side.plate.reduce((m, [x, z]) => Math.min(m, z - groundZ(w, x, w.span / 2)), Infinity);
    if (low < 0.3) add(false, 'The endplates reach into the body', `Their lowest point is ${low < 0 ? (-low).toFixed(1) + ' mm below' : low.toFixed(1) + ' mm above'} the body's surface. Raise the wing, or make the endplates shorter below it.`, false, w.below - (0.5 - low) >= 0 ? ['Make them shorter', 'below', round(w.below - (0.5 - low), 1)] : ['Raise the wing', 'height', round(w.height + 0.5 - low, 1)]);
  }
  width();
  if (w.fix === 'melt') add(true, `Pins ${(w.wall + w.pinD).toFixed(1)} mm through the body`, `The wall is ${w.wall} mm; the last ${w.pinD} mm of each pin is melted into a head from inside.`);
  return out;
}

/** What only shows once the wing stands on the car. `at`: from seatWing. */
export interface CarRound { rear: number; tyreD: number; tyreIn: number; tyreOut: number; maxHeight: number; maxLength: number; front: number }
export function wingCarChecks(w: Wing, at: Seat, car: CarRound): Check[] {
  const out: Check[] = [], e = at.wing, tail = isTail(e), side = wingSide(e), X = car.rear + w.px;
  const add = (ok: boolean, title: string, text: string, soft?: boolean, fix?: Check['fix']) => out.push({ ok, title, text, ...(soft ? { soft: true } : {}), ...(fix ? { fix } : {}) });
  if (w.seat && at.why) add(false, 'The rear wing has no body under it', `${at.why} Move the wing along the car, or type the height and the slope yourself.`, true);
  else if (at.read && at.missing > 0) add(false, tail ? 'The tail is partly over a hole or an edge' : 'A foot of the wing is partly over a hole or an edge', `The body does not reach under ${tail ? 'all of the tail' : 'the whole foot'} there. Move the wing${tail ? '' : ' or its legs'} a little.`, true);
  const mids = Array.from({ length: 13 }, (_, i) => (i / 12) * (e.span / 2));
  const rows = tail ? Array.from({ length: 13 }, (_, i) => i / 12).flatMap((v) => Array.from({ length: 13 }, (_, i) => tailPoint(e, i / 12, (v * e.span) / 2, at.ground)).concat(Array.from({ length: 13 }, (_, i) => tailPoint(e, i / 12, (-v * e.span) / 2, at.ground)))) : [];
  const top = tail ? Math.max(...rows.map((q) => q.hi)) : Math.max(e.plate === 'none' ? -Infinity : side.box.z1, e.legs === 'swan' ? side.leg.top : -Infinity, ...mids.flatMap((y) => { const s = wingSide(e, y); return [s.main, s.flap, s.flap2, ...s.upper].flatMap((q) => (q ? q.pts.map((p) => p[1]) : [])); }));
  const back = tail ? Math.max(...rows.map((q) => Math.max(q.x, q.hx))) : Math.max(e.plate === 'none' ? -Infinity : side.box.x1, e.legs === 'swan' ? side.leg.foot[0] + e.legD / 2 : -Infinity, ...mids.map((y) => wingSide(e, y).te[0]), ...(side.upper.length ? mids.flatMap((y) => wingSide(e, y).upper.map((u) => u.te[0])) : []));
  const high = at.z + top, end = X + back;
  if (car.maxHeight > 0 && high > car.maxHeight) add(false, 'The rear wing is higher than the rules allow', `Its top is ${high.toFixed(1)} mm above the track; the rules allow ${car.maxHeight} mm.`);
  else add(true, `The rear wing is ${high.toFixed(1)} mm above the track`, at.roof != null ? (high > at.roof ? `${(high - at.roof).toFixed(1)} mm higher than the body.` : `${(at.roof - high).toFixed(1)} mm below the highest point of the body.`) : '');
  if (car.maxLength > 0 && end - car.front > car.maxLength) add(false, 'With the rear wing the car is longer than the rules allow', `${(end - car.front).toFixed(1)} mm from the nose to the wing; the rules allow ${car.maxLength} mm.`);
  if (at.tail != null) {
    const past = end - at.tail;
    if (w.maxPast > 0 && past > w.maxPast) add(false, 'The rear wing reaches too far past the tail', `${past.toFixed(1)} mm past the body; you allow ${w.maxPast} mm.`, false, { label: 'Move it forward', path: 'wing.px', value: round(w.px - (past - w.maxPast), 1) });
    else if (past > 0.05) add(true, `The rear wing ends ${past.toFixed(1)} mm past the tail`, '');
  }
  // The endplates and the wing against the body itself.
  if (at.ground && !tail) {
    const inside = (x: number) => x >= at.ground!.x0 && (at.tail == null || X + x <= at.tail);
    let low = Infinity;
    const see = (pts: XZ[], y: number) => { for (const [x, z] of pts) if (inside(x)) low = Math.min(low, z - groundZ(e, x, y, at.ground)); };
    if (e.plate !== 'none' && e.legs !== 'plates') for (const s of [1, -1]) see(side.plate, (s * e.span) / 2);
    for (const y of mids) for (const s of [1, -1]) see(wingSide(e, s * y).main.pts, s * y);
    if (low < 0.3) add(false, 'The rear wing touches the body', `Its lowest place is ${low < 0 ? `${(-low).toFixed(1)} mm inside` : `${low.toFixed(1)} mm from`} the body. Raise the wing, or make the endplates shorter below it.`, false, { label: 'Raise the wing', path: 'wing.height', value: round(w.height + 0.5 - low, 1) });
  }
  // What comes through the body, against the rear tyres.
  const r = car.tyreD / 2, down = (['melt', 'peg', 'glue'].includes(e.fix) ? Math.max(0, ...pinsOf(e, side).map((p) => p.below)) : e.wall + 1) + (e.inner ? e.innerT : 0);
  const hit = holesOf(e, at.ground).some((h) => { const x = X + h.x - car.rear, y = Math.abs(h.y + w.py); if (Math.abs(x) > r + e.pinD / 2 || y < car.tyreIn - e.pinD / 2 || y > car.tyreOut + e.pinD / 2) return false; return at.z + groundZ(e, h.x, h.y, at.ground) - down < r + Math.sqrt(Math.max(0, r * r - x * x)) + 0.3; });
  if (hit && (e.pins > 0 || e.fix === 'screw')) add(false, 'A pin of the rear wing reaches a rear tyre', 'Move the legs closer together or along the car, or glue the wing on without pins.');
  return out;
}

export function round(v: number, n = 3) {
  const k = 10 ** n;
  return Math.round(v * k) / k;
}
