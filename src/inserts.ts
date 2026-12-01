// Wheel inserts: a disc, or a cup with a skirt, that presses into the pocket in the face of an
// aluminium wheel, with a pattern on its face. The pattern is a list of layers; each one repeats
// round the centre by itself and is cut through, sunk into the face or raised from it.
// Or a ready-made model: one of Jivko's designs, scaled across to fit and with the back made deeper
// or shallower, so the face keeps its height and its detail.
// Pure data and 2D shapes (mm, centre at 0,0, y down as drawn): the app draws them, the engine builds them.
import { JIVKO } from './jivko.js';
import type { JivkoInsert } from './jivko.js';
import type { Check } from './model.ts';

/** A point on the face, [x, y] in mm. */
export type XY = [number, number];
/** The insert itself: its size, its form and its face (see newBase). */
export interface InsertBase {
  form: string; wheelD: number; pocketD: number; pocketDepth: number; hole: number; clear: number; od: number; thick: number;
  dish: number; faceForm: string; lip: number; sink: number; rimUp: number; skirt: number; wall: number; stemD: number; stemLen: number;
  model: string; depth: number; hubOn: boolean; hubUp: number; hubD: number; hubEdge: string; hubEdgeSize: number;
}
// The layers, one of each type (see newLayer). Every layer is cut through, sunk or raised (`mode`) by h.
export type SpokesLayer = { type: 'spokes'; mode: string; h: number; count: number; hub: number; rim: number; wHub: number; wRim: number; curve: number; split: number; crossed: boolean; tip: string; round: number; twist: number };
export type HolesLayer = { type: 'holes'; mode: string; h: number; count: number; at: number; shape: string; size: number; len: number; round: number };
// A ring has no count: it is one.
export type RingLayer = { type: 'ring'; mode: string; h: number; r: number; w: number; count?: undefined };
export type BoltsLayer = { type: 'bolts'; mode: string; h: number; count: number; pcd: number; d: number; head: string; nut: string; nutD: number; ears: number; earLen: number; apart: boolean; pegD: number; pegLen: number };
export type NutsLayer = { type: 'nuts'; mode: string; h: number; count: number; pcd: number; d: number; nutShape: string; stud: boolean; studD: number; studH: number };
export type DrawLayer = { type: 'draw'; mode: string; h: number; count: number; points: XY[]; round: number };
export type Layer = SpokesLayer | HolesLayer | RingLayer | BoltsLayer | NutsLayer | DrawLayer;
/** A pattern: the insert and its layers. */
export interface Pattern { base: InsertBase; layers: Layer[] }
/** One wheel insert. */
export interface Insert extends Pattern { faceDown: boolean; mirror: boolean }
/** The calibration ring: the middle size and the step between its discs. */
export interface CalibrationRing { centre: number; step: number }
/** A design's inserts: the rear's, the front's, and the calibration ring. */
export interface Inserts { same: boolean; rear: Insert; front: Insert; ring: CalibrationRing }
/** A ready-made model, with who made it. */
export type InsertModel = JivkoInsert & { maker: string; title: string };
/** What one layer draws: rings to add and to take away, the spinner printed apart, the studs on top. */
export interface LayerShape { add: XY[][]; sub: XY[][]; apart?: XY[][]; top?: XY[][] }
// A preset's layer: its type and whatever it sets; the rest comes from a fresh layer.
type PartialLayer<L> = L extends Layer ? Partial<L> & { type: L['type'] } : never;
type LayerSpec = PartialLayer<Layer>;
interface PresetSpec { base: Partial<InsertBase>; layers: LayerSpec[] }
// A layer's lengths (LEN), read by name.
type Lengths = Partial<Record<(typeof LEN)[number], number>>;

export const LAYER_TYPES: string[] = ['spokes', 'holes', 'ring', 'bolts', 'nuts', 'draw'];
export const LAYER_NAMES: Record<string, string> = { spokes: 'Spokes', holes: 'Holes', ring: 'Ring', bolts: 'Bolts & nut', nuts: 'Wheel nuts', draw: 'Draw your own' };
export const MODES: string[] = ['cut', 'recess', 'raise'];
export const MODE_NAMES: Record<string, string> = { cut: 'Cut through', recess: 'Sunk', raise: 'Raised' };

// What each scale's wheels usually are. The pocket is nobody's published size: measure your own.
const WHEELS: Record<string, { wheelD: number; pocketD: number; pocketDepth: number; hole: number }> = {
  '1/32': { wheelD: 15.8, pocketD: 12.0, pocketDepth: 1.6, hole: 2.6 },
  '1/24': { wheelD: 21.0, pocketD: 16.0, pocketDepth: 2.0, hole: 3.2 },
  '1/43': { wheelD: 11.5, pocketD: 8.5, pocketDepth: 1.2, hole: 2.2 },
  // 1/64 (HO): plastic rear hubs about 0.265" (6.7) across on a 1/16" axle. Inserts this small take plain patterns.
  '1/64': { wheelD: 6.7, pocketD: 5.2, pocketDepth: 0.8, hole: 1.7 },
};
export function newBase(scale = '1/32'): InsertBase {
  const w = WHEELS[scale] ?? WHEELS['1/32'], clear = 0.1, od = round(w.pocketD - 2 * clear);
  // hubOn: the centre raised hubUp above the face, hubD across, its top edge square, rounded or
  // chamfered by hubEdgeSize.
  // faceForm: the dish as a round hollow, a cone that falls to the centre, or a dome that rises (dish is its depth or
  // height). rimUp: an edge wall, lip wide, standing up round the face. A spider (form 'stem') is the pattern alone,
  // without the ring round it, on a stem stemD across and stemLen long that goes into the wheel's centre bore.
  return { form: 'disc', ...w, clear, od, thick: round(Math.max(0.6, w.pocketDepth - 0.4)), dish: 0, faceForm: 'round', lip: 0.5, sink: 0, rimUp: 0, skirt: 1.5, wall: 0.6, stemD: round(w.hole + 1.2, 1), stemLen: 2, model: '', depth: 0,
    hubOn: false, hubUp: 0.6, hubD: round(od * 0.35, 1), hubEdge: 'round', hubEdgeSize: 0.3 };
}
// The raised centre's outline in section, from the face (h = 0) to its top: [[r, h], ...] from the outer foot
// in to the axis, the top edge as set. Its radius stays 0.2 mm inside the insert's edge; null when not raised.
export function hubProfile(b: InsertBase) {
  const up = b.hubOn ? Math.max(0, b.hubUp ?? 0) : 0, r = Math.min(Math.max(0.15, (b.hubD ?? 0) / 2), b.od / 2 - 0.2);
  if (up < 0.001 || r <= 0.15) return null;
  const e = b.hubEdge === 'square' ? 0 : Math.max(0, Math.min(b.hubEdgeSize ?? 0, up, r * 0.9));
  const pts: XY[] = [[r, 0]];
  if (e < 0.001) pts.push([r, up]);
  else if (b.hubEdge === 'chamfer') pts.push([r, up - e], [r - e, up]);
  else for (let i = 0; i <= 12; i++) { const a = (i / 12) * (Math.PI / 2); pts.push([r - e + e * Math.cos(a), up - e + e * Math.sin(a)]); }
  pts.push([0, up]);
  return { r, up, edge: e, pts };
}

// ------------------------------------------------------------ ready-made models
// Each: { id, name, R0, H, zb, zf, faceDepth, hubR, directional, rings } (see tools/jivko-pack.ts).
export const MODELS: Record<string, InsertModel> = Object.fromEntries(JIVKO.map((m) => [m.id, { ...m, maker: 'Jivko Design', title: `Jivko Design - ${m.name}` }]));
export const MODEL_IDS = Object.keys(MODELS);
export const modelOf = (ins: Insert | null | undefined) => (ins?.base?.form === 'model' ? MODELS[ins.base.model] ?? null : null);
// The back is kept at least this thick under the face (and never thinner than its own details at the bed).
export const MIN_BACK = 0.6;
// Where the engine cuts the model to make the back deeper or shallower: just inside the plain back.
export const cutsOf = (m: JivkoInsert) => ({ lo: m.zb + 0.05, hi: m.zf - 0.05 });
export const minDepth = (m: JivkoInsert) => { const c = cutsOf(m); return Math.ceil((m.H - c.hi + Math.max(MIN_BACK, c.lo)) * 100) / 100; };
// Across, the model is scaled to the insert's diameter; its height is never scaled.
export const modelScale = (m: JivkoInsert, base: InsertBase) => base.od / (2 * m.R0);
// A ready-made model for this wheel: the wheel, the size and the centre hole stay; the back starts 1 mm thicker than it must be.
export function modelInsert(id: string, base: InsertBase): Insert {
  const m = MODELS[id];
  if (!m) throw Error('Not a ready-made insert this app knows.');
  return { base: { ...base, form: 'model', model: id, depth: round(minDepth(m) + 1, 2), dish: 0, sink: 0 }, layers: [], faceDown: false, mirror: true };
}
// A fresh layer of each type, sized for an insert of radius R.
export function newLayer(type: string, R = 5.9): Layer {
  const k = R / 5.9, r = (v: number) => round(v * k);
  switch (type) {
    // round: the corners of what the layer cuts, sinks or raises rounded by that radius. tip: a spoke's end square or
    // round. twist: each spoke's top falls by that much across its width, as a fan blade.
    case 'spokes': return { type, mode: 'cut', h: 0.3, count: 5, hub: r(2.3), rim: r(5.3), wHub: r(1.5), wRim: r(1.9), curve: 0, split: 0, crossed: false, tip: 'square', round: 0, twist: 0 };
    // An arc slot follows the circle it lies on: len long along it, size wide.
    case 'holes': return { type, mode: 'cut', h: 0.3, count: 8, at: r(4.0), shape: 'round', size: r(1.4), len: r(2.2), round: 0 };
    case 'ring': return { type, mode: 'raise', h: 0.2, r: r(2.4), w: r(0.6) };
    // head: round or hex studs. A spinner nut has `ears` ears reaching earLen past its centre; apart, it prints as a
    // part of its own on two pegs (pegD, pegLen) that go into holes in the face.
    case 'bolts': return { type, mode: 'raise', h: 0.2, count: 5, pcd: r(3.0), d: r(0.45), head: 'round', nut: 'none', nutD: r(1.6), ears: 3, earLen: r(1.4), apart: false, pegD: 0.6, pegLen: 0.8 };
    // Wheel nuts, raised from the face: one big nut in the centre, or 2 to 8 round it on a circle of radius pcd.
    // Each is d across (across the flats for a hex) and h high, with the end of its stud showing (studD across,
    // studH higher still) if wanted.
    case 'nuts': return { type, mode: 'raise', h: 0.4, count: 5, pcd: r(1.6), d: r(0.75), nutShape: 'hex', stud: true, studD: r(0.35), studH: 0.15 };
    case 'draw': return { type, mode: 'cut', h: 0.3, count: 6, points: leaf(R), round: 0 };
    default: throw Error('Not a kind of layer.');
  }
}
// The shape a new "Draw your own" layer starts with: a leaf in the segment that points up.
function leaf(R: number) {
  const out: XY[] = [];
  for (let j = 0; j <= 8; j++) { const t = j / 8, rr = R * (0.38 + 0.5 * t), a = -Math.PI / 2 + 0.42 * Math.sin(Math.PI * t) * (1 - 0.3 * t); out.push([round(rr * Math.cos(a)), round(rr * Math.sin(a))]); }
  for (let j = 7; j >= 1; j--) { const t = j / 8, rr = R * (0.38 + 0.5 * t), a = -Math.PI / 2 + 0.08 * Math.sin(Math.PI * t); out.push([round(rr * Math.cos(a)), round(rr * Math.sin(a))]); }
  return out;
}

// Ready-made patterns: each is a base and a set of layers, all of which can be changed. Drawn for a Ø11.8 insert
// (radius 5.9); presetFor scales them to yours. The classic wheels are Frame's own takes on those styles.
const P = (base: Partial<InsertBase>, layers: LayerSpec[]): PresetSpec => ({ base, layers });
const tri = (r0: number, r1: number, half: number) => [[0, -r0], [-r1 * Math.sin(half), -r1 * Math.cos(half)], [r1 * Math.sin(half), -r1 * Math.cos(half)]].map(([x, y]): XY => [round(x), round(y)]);
export const PRESETS: Record<string, PresetSpec> = {
  '5-spoke': P({}, [{ type: 'spokes', count: 5, hub: 2.3, rim: 5.3, wHub: 1.5, wRim: 1.9 }, { type: 'bolts', count: 5, pcd: 3.0, d: 0.45 }]),
  'Split 10': P({}, [{ type: 'spokes', count: 5, hub: 2.0, rim: 5.3, wHub: 0.7, wRim: 0.8, split: 0.9 }, { type: 'bolts', count: 0, nut: 'lock', nutD: 2.2, h: 0.3 }]),
  'Mesh': P({ lip: 0.6 }, [{ type: 'spokes', count: 14, hub: 2.2, rim: 5.3, wHub: 0.45, wRim: 0.45, curve: 40, crossed: true }, { type: 'ring', r: 2.2, w: 0.5 }, { type: 'bolts', count: 0, nut: 'lock', nutD: 2.6, h: 0.3 }]),
  '8-hole': P({ dish: 0.5 }, [{ type: 'holes', count: 8, at: 4.0, size: 1.4 }, { type: 'bolts', count: 4, pcd: 2.6, d: 0.4 }]),
  'Turbine': P({}, [{ type: 'spokes', count: 16, hub: 2.4, rim: 5.3, wHub: 0.55, wRim: 0.75, curve: 55 }, { type: 'ring', r: 2.4, w: 0.6, h: 0.25 }]),
  'Slots': P({ dish: 0.4 }, [{ type: 'holes', count: 6, at: 4.0, shape: 'slot', size: 1.0, len: 2.4 }, { type: 'ring', mode: 'recess', r: 5.1, w: 0.35, h: 0.2 }, { type: 'bolts', count: 6, pcd: 2.4, d: 0.4, nut: 'hex', nutD: 1.5, h: 0.25 }]),
  'Windows': P({}, [{ type: 'holes', count: 7, at: 3.8, shape: 'window', size: 1.6, len: 2.3 }, { type: 'bolts', count: 0, nut: 'hex', nutD: 1.8, h: 0.3 }]),
  'Dish': P({ dish: 0.7, lip: 0.8 }, [{ type: 'ring', mode: 'recess', r: 4.4, w: 0.3, h: 0.15 }, { type: 'bolts', count: 4, pcd: 2.6, d: 0.45 }]),
  'Plain': P({ lip: 0 }, []),
  // The classics, as the rim styles page lists them.
  'Torq Thrust': P({}, [{ type: 'spokes', count: 5, hub: 1.9, rim: 5.2, wHub: 2.0, wRim: 1.0 }, { type: 'bolts', count: 5, pcd: 1.35, d: 0.4 }]),
  'Halibrand Sprint': P({ hubOn: true, hubUp: 0.3, hubD: 3.6, hubEdge: 'round', hubEdgeSize: 0.2 }, [{ type: 'holes', count: 5, at: 4.15, shape: 'arc', size: 1.4, len: 3.0 }, { type: 'bolts', count: 5, pcd: 2.35, d: 0.45, h: 0.15 }]),
  'Cragar S/S': P({}, [{ type: 'spokes', count: 5, hub: 1.9, rim: 5.3, wHub: 1.8, wRim: 1.6 }, { type: 'holes', count: 5, at: 3.7, shape: 'slot', size: 0.45, len: 2.0, mode: 'recess', h: 0.2 }, { type: 'bolts', count: 5, pcd: 1.3, d: 0.35 }]),
  'Minilite': P({}, [{ type: 'spokes', count: 8, hub: 2.0, rim: 5.3, wHub: 0.75, wRim: 1.8, round: 0.25 }, { type: 'bolts', count: 4, pcd: 1.45, d: 0.45 }]),
  'BBS RS': P({ hubOn: true, hubUp: 0.25, hubD: 3.6, hubEdge: 'chamfer', hubEdgeSize: 0.15 }, [{ type: 'spokes', count: 10, hub: 1.8, rim: 5.0, wHub: 0.42, wRim: 0.42, curve: 32, crossed: true }, { type: 'bolts', count: 20, pcd: 5.35, d: 0.28, head: 'hex', h: 0.15 }]),
  'Gotti': P({}, [{ type: 'spokes', count: 12, hub: 1.9, rim: 4.9, wHub: 0.5, wRim: 0.75 }, { type: 'ring', r: 5.1, w: 0.3, h: 0.15 }, { type: 'bolts', count: 24, pcd: 5.45, d: 0.26, h: 0.15 }, { type: 'bolts', count: 5, pcd: 1.3, d: 0.32 }]),
  'Six-spoke rally': P({}, [{ type: 'spokes', count: 6, hub: 1.8, rim: 5.3, wHub: 1.3, wRim: 1.5 }, { type: 'bolts', count: 4, pcd: 1.25, d: 0.35, nut: 'hex', nutD: 1.0 }]),
  'Deep vented dish': P({ rimUp: 0.8, lip: 0.5, dish: 0.3, hubOn: true, hubUp: 0.4, hubD: 3.6, hubEdge: 'chamfer', hubEdgeSize: 0.15 }, [{ type: 'holes', count: 24, at: 4.85, shape: 'window', size: 0.55, len: 1.0 }, { type: 'ring', mode: 'recess', r: 4.15, w: 0.2, h: 0.15 }, { type: 'bolts', count: 6, pcd: 1.45, d: 0.22, mode: 'recess', h: 0.15, nut: 'hex', nutD: 2.3 }]),
  'Three-spoke spinner': P({ rimUp: 0.6, lip: 0.5 }, [{ type: 'draw', count: 3, points: tri(2.2, 4.4, 0.45) }, { type: 'bolts', count: 0, nut: 'hex', nutD: 2.6, h: 0.4 }]),
  'Rally steel': P({ dish: 0.4 }, [{ type: 'holes', count: 8, at: 3.7, shape: 'arc', size: 0.9, len: 1.4 }, { type: 'bolts', count: 4, pcd: 1.5, d: 0.4 }]),
  'OZ rally': P({ dish: 0.3 }, [{ type: 'holes', count: 20, at: 4.6, shape: 'window', size: 0.75, len: 0.9 }, { type: 'ring', mode: 'recess', r: 3.9, w: 0.5, h: 0.15 }, { type: 'bolts', count: 4, pcd: 1.9, d: 0.5, head: 'hex', h: 0.2 }, { type: 'holes', count: 1, at: 5.05, size: 0.35 }]),
  'Halibrand kidney bean': P({}, [{ type: 'holes', count: 4, at: 3.6, shape: 'arc', size: 1.9, len: 3.8 }, { type: 'bolts', count: 0, nut: 'spinner', ears: 3, nutD: 3.4, earLen: 1.1, h: 0.35 }]),
  'Halibrand pin drive': P({}, [{ type: 'spokes', count: 6, hub: 2.3, rim: 5.3, wHub: 1.6, wRim: 1.3 }, { type: 'bolts', count: 6, pcd: 2.05, d: 0.3, h: 0.1 }, { type: 'bolts', count: 0, nut: 'spinner', ears: 2, nutD: 3.4, earLen: 1.2, h: 0.28 }]),
  'Campagnolo star': P({}, [{ type: 'spokes', count: 5, hub: 2.1, rim: 5.4, wHub: 1.9, wRim: 0.7, round: 0.15 }, { type: 'holes', count: 5, at: 4.5, size: 0.35 }, { type: 'bolts', count: 0, nut: 'spinner', ears: 2, nutD: 3.4, earLen: 1.0, h: 0.35 }]),
  'Fuchs': P({}, [{ type: 'spokes', count: 5, hub: 2.0, rim: 5.2, wHub: 1.3, wRim: 2.6, round: 0.6, mode: 'recess', h: 0.35 }, { type: 'bolts', count: 5, pcd: 1.45, d: 0.4 }]),
  'Twisted turbofan': P({ hubOn: true, hubUp: 0.3, hubD: 3.6, hubEdge: 'round', hubEdgeSize: 0.2 }, [{ type: 'spokes', count: 9, hub: 1.9, rim: 5.3, wHub: 0.9, wRim: 1.9, twist: 0.45 }, { type: 'bolts', count: 4, pcd: 1.4, d: 0.25, mode: 'recess', h: 0.15 }]),
  'Concave multi-spoke': P({ faceForm: 'cone', dish: 0.6 }, [{ type: 'spokes', count: 12, hub: 1.95, rim: 5.3, wHub: 0.5, wRim: 0.8 }, { type: 'bolts', count: 5, pcd: 1.55, d: 0.25 }]),
  'Moon disc': P({ faceForm: 'dome', dish: 0.5, lip: 0 }, []),
  'Deep BRM-style': P({ rimUp: 1.5, lip: 0.5, hubOn: true, hubUp: 0.3, hubD: 3.6, hubEdge: 'chamfer', hubEdgeSize: 0.12 }, [{ type: 'spokes', count: 8, hub: 1.95, rim: 4.8, wHub: 0.6, wRim: 0.9 }]),
  'Spider on a stem': P({ form: 'stem' }, [{ type: 'spokes', count: 6, hub: 1.95, rim: 5.5, wHub: 1.3, wRim: 1.4, tip: 'round' }, { type: 'bolts', count: 4, pcd: 1.55, d: 0.3 }]),
  // The makes and wheel brands people asked for (the rim styles page, "Asked for").
  'Porsche centre-lock': P({}, [{ type: 'spokes', count: 10, hub: 2.2, rim: 4.95, wHub: 0.42, wRim: 0.42, curve: 32, crossed: true }, { type: 'bolts', count: 18, pcd: 5.35, d: 0.3, h: 0.15 }, { type: 'nuts', count: 1, d: 3.6, h: 0.35, nutShape: 'hex', stud: false }]),
  'Ferrari F40': P({}, [{ type: 'spokes', count: 5, hub: 2.2, rim: 4.95, wHub: 2.0, wRim: 2.3, round: 0.2 }, { type: 'bolts', count: 20, pcd: 5.35, d: 0.28, h: 0.15 }, { type: 'nuts', count: 1, d: 3.4, h: 0.35, nutShape: 'hex', stud: false }]),
  'Aero disc': P({ lip: 0 }, [{ type: 'ring', mode: 'recess', r: 4.6, w: 0.25, h: 0.15 }, { type: 'nuts', count: 1, d: 3.4, h: 0.3, nutShape: 'hex', stud: false }]),
  'Enkei RPF1': P({}, [{ type: 'spokes', count: 5, hub: 2.0, rim: 5.3, wHub: 0.6, wRim: 0.7, split: 0.8 }, { type: 'bolts', count: 5, pcd: 1.45, d: 0.35 }]),
  'BBS LM': P({ lip: 1.1, hubOn: true, hubUp: 0.25, hubD: 3.6, hubEdge: 'round', hubEdgeSize: 0.15 }, [{ type: 'spokes', count: 10, hub: 1.8, rim: 4.9, wHub: 0.4, wRim: 0.4, curve: 32, crossed: true }, { type: 'ring', mode: 'recess', r: 5.3, w: 0.25, h: 0.15 }, { type: 'bolts', count: 5, pcd: 1.35, d: 0.3, mode: 'recess', h: 0.15 }]),
  'OZ Superturismo': P({}, [{ type: 'spokes', count: 12, hub: 1.9, rim: 5.3, wHub: 0.5, wRim: 0.7 }, { type: 'bolts', count: 5, pcd: 1.4, d: 0.3 }]),
  'OZ double spokes': P({}, [{ type: 'spokes', count: 5, hub: 2.0, rim: 5.3, wHub: 0.55, wRim: 0.8, split: 1.1 }, { type: 'bolts', count: 5, pcd: 1.45, d: 0.35 }]),
  'HRE 501 mesh': P({ lip: 0.5, hubOn: true, hubUp: 0.2, hubD: 3.6, hubEdge: 'round', hubEdgeSize: 0.12 }, [{ type: 'spokes', count: 12, hub: 1.85, rim: 4.95, wHub: 0.4, wRim: 0.4, curve: 36, crossed: true }, { type: 'bolts', count: 30, pcd: 5.4, d: 0.24, h: 0.15 }, { type: 'bolts', count: 5, pcd: 1.3, d: 0.25, mode: 'recess', h: 0.15 }]),
  'HRE 505': P({}, [{ type: 'spokes', count: 5, hub: 2.1, rim: 4.95, wHub: 2.2, wRim: 1.6, round: 0.3 }, { type: 'bolts', count: 24, pcd: 5.4, d: 0.26, h: 0.15 }, { type: 'bolts', count: 5, pcd: 1.45, d: 0.4 }]),
  'HRE 454': P({}, [{ type: 'holes', count: 5, at: 3.7, shape: 'window', size: 2.6, len: 2.4, round: 0.3 }, { type: 'bolts', count: 24, pcd: 5.4, d: 0.26, h: 0.15 }, { type: 'bolts', count: 5, pcd: 1.45, d: 0.4 }]),
};
// A preset made for this insert: sizes scale with the insert, as the presets are drawn for a Ø11.8 one.
// The lengths in a layer that grow and shrink with the insert's diameter (heights and counts do not).
const LEN = ['hub', 'rim', 'wHub', 'wRim', 'split', 'at', 'size', 'len', 'r', 'w', 'pcd', 'd', 'nutD', 'earLen', 'round', 'studD'] as const;
// The pattern of a flat disc or cup made k times as large across: its layers, a drawn shape's points, the outer
// ring and the raised centre, so that it keeps its look on an insert of another diameter. The centre hole is the
// axle's and stays.
export function scalePattern<P extends Pattern>(ins: P, k: number): P {
  if (!(k > 0) || Math.abs(k - 1) < 1e-9 || ins.base.form === 'model') return ins;
  for (const L of ins.layers) {
    for (const key of LEN) if (typeof (L as Lengths)[key] === 'number') (L as Lengths)[key] = round((L as Lengths)[key]! * k);
    if (Array.isArray((L as DrawLayer).points)) (L as DrawLayer).points = (L as DrawLayer).points.map(([x, y]): XY => [round(x * k), round(y * k)]);
  }
  for (const key of ['lip', 'hubD', 'hubEdgeSize'] as const) if (typeof ins.base[key] === 'number') ins.base[key] = round(ins.base[key] * k);
  return ins;
}
// The pattern's centre and its outer ring: the solid middle inside the first opening (radius c) and the band outside
// the last (from radius o to the edge R), found from the layers (bolts and nuts belong to the centre). Null without
// a pattern, or for a ready-made design.
function reach(L: Layer): [number, number] | null {
  if (L.type === 'spokes') return L.count > 0 ? [L.hub, L.rim] : null;
  if (L.type === 'holes') { if (!(L.count > 0)) return null; const e = L.shape === 'round' ? L.size / 2 : L.shape === 'arc' ? L.size / 2 : L.len / 2; return [L.at - e, L.at + e]; }
  if (L.type === 'ring') return [L.r - L.w / 2, L.r + L.w / 2];
  if (L.type === 'draw') { const r = (L.points ?? []).map(([x, y]) => Math.hypot(x, y)); return r.length ? [Math.min(...r), Math.max(...r)] : null; }
  return null;
}
export function patternZone(ins: Pattern) {
  if (ins.base.form === 'model') return null;
  const R = ins.base.od / 2, all = ins.layers.map(reach).filter(Boolean) as [number, number][];
  if (!all.length) return null;
  return { c: round(Math.max(0, Math.min(...all.map((q) => q[0]))), 3), o: round(Math.min(R, Math.max(...all.map((q) => q[1]))), 3), R };
}
// Moves the pattern's centre to radius c2 and the inside of its outer ring to o2: what lies in the centre (the bolts,
// the nut, the raised centre) grows with it, the openings stretch between the two, and what lies in the outer ring
// keeps to it. Widths and the centre hole stay; set them after.
export function rezone<P extends Pattern>(ins: P, c2: number, o2: number): P {
  const z = patternZone(ins);
  if (!z) return ins;
  const { c, o, R } = z;
  o2 = Math.min(R, Math.max(0.2, o2));
  c2 = Math.max(0, Math.min(c2, o2 - 0.2));
  const m = (r: number) => r <= c ? (c > 1e-6 ? r * (c2 / c) : r) : r <= o ? c2 + ((r - c) * (o2 - c2)) / Math.max(1e-6, o - c) : (R - o > 1e-6 ? o2 + ((r - o) * (R - o2)) / (R - o) : o2);
  const kc = c > 1e-6 ? c2 / c : 1;
  for (const L of ins.layers) {
    if (L.type === 'spokes') { L.hub = round(m(L.hub)); L.rim = round(m(L.rim)); }
    if (L.type === 'holes') L.at = round(m(L.at));
    if (L.type === 'ring') L.r = round(m(L.r));
    if (L.type === 'bolts') { L.pcd = round(m(L.pcd)); L.nutD = round(L.nutD * kc); L.earLen = round(L.earLen * kc); }
    if (L.type === 'nuts') { L.pcd = round(m(L.pcd)); if (L.count === 1) { L.d = round(L.d * kc); L.studD = round(L.studD * kc); } }
    if (L.type === 'draw') L.points = L.points.map(([x, y]): XY => { const r = Math.hypot(x, y), k = r > 1e-6 ? m(r) / r : 1; return [round(x * k), round(y * k)]; });
  }
  if (typeof ins.base.hubD === 'number') ins.base.hubD = round(2 * m(ins.base.hubD / 2));
  return ins;
}
export function presetFor(name: string, base: InsertBase): Pattern {
  const p = PRESETS[name];
  if (!p) throw Error('Not a pattern this app knows.');
  const R = base.od / 2, k = R / 5.9;
  const layers = p.layers.map((l) => {
    const out = { ...newLayer(l.type, R), ...l } as Layer;
    for (const key of LEN) if (key in l) (out as Lengths)[key] = round((l as Lengths)[key]! * k);
    if ((l as Partial<DrawLayer>).points) (out as DrawLayer).points = (l as Partial<DrawLayer>).points!.map(([x, y]): XY => [round(x * k), round(y * k)]);
    return out;
  });
  // What the pattern does not set goes back to plain: a flat face, no wall round it, no raised centre. A spider
  // gives way to a disc unless the pattern is one; a cup stays a cup.
  const b = { ...base, dish: 0, faceForm: 'round', lip: 0.5, rimUp: 0, hubOn: false, form: base.form === 'stem' || base.form === 'model' ? 'disc' : base.form, model: '', ...p.base };
  for (const key of ['lip', 'hubD', 'hubEdgeSize'] as const) if (key in p.base) b[key] = round(p.base[key]! * k);
  return { base: b, layers };
}

export function newInsert(scale = '1/32'): Insert {
  const base = newBase(scale);
  return { ...presetFor('5-spoke', base), faceDown: false, mirror: true };
}
// The calibration ring: seven discs round a middle size you set (your best guess at the pocket),
// `step` apart. Disc 4 is the middle one.
export const RING_COUNT = 7;
export const newRing = (scale = '1/32'): CalibrationRing => ({ centre: newBase(scale).od, step: 0.05 });
export const ringSizes = (ring: CalibrationRing) => Array.from({ length: RING_COUNT }, (_, i) => round(ring.centre + (i - (RING_COUNT - 1) / 2) * ring.step));
export function newInserts(scale = '1/32'): Inserts {
  return { same: true, rear: newInsert(scale), front: newInsert(scale), ring: newRing(scale) };
}
// The insert for one end of the car: the front copies the rear when both are the same.
export const insertOf = (d: { inserts: Inserts }, which: string) => (which === 'front' && !d.inserts.same ? d.inserts.front : d.inserts.rear);

// ------------------------------------------------------------ checking what a file brings
const BASE_RANGE: Record<string, [number, number]> = { hubUp: [0, 5], hubD: [0.3, 50], hubEdgeSize: [0, 5], rimUp: [0, 10], stemD: [0.5, 30], stemLen: [0.3, 15], wheelD: [4, 60], pocketD: [2, 50], pocketDepth: [0.2, 10], clear: [-0.5, 1], od: [2, 50], thick: [0.3, 10], dish: [0, 5], lip: [0, 10], sink: [0, 10], hole: [0, 20], skirt: [0.3, 15], wall: [0.3, 10], depth: [0, 60] };
const LAYER_RANGE: Record<string, [number, number]> = { studD: [0.05, 10], studH: [0.02, 3], round: [0, 5], twist: [0, 5], ears: [2, 4], earLen: [0.1, 20], pegD: [0.2, 5], pegLen: [0.2, 5], h: [0.05, 5], count: [0, 48], hub: [0, 30], rim: [0.2, 30], wHub: [0.05, 20], wRim: [0.05, 20], curve: [-120, 120], split: [0, 10], at: [0, 30], size: [0.1, 20], len: [0.1, 30], r: [0.1, 30], w: [0.05, 20], pcd: [0, 30], d: [0.05, 10], nutD: [0.2, 30] };
const CHOICE: Record<string, string[]> = { mode: MODES, shape: ['round', 'slot', 'window', 'arc'], nut: ['none', 'hex', 'lock', 'spinner'], head: ['round', 'hex'], nutShape: ['hex', 'round'], tip: ['square', 'round'], faceForm: ['round', 'cone', 'dome'], form: ['disc', 'cup', 'stem', 'model'], hubEdge: ['square', 'round', 'chamfer'], model: ['', ...MODEL_IDS] };
const WHOLE = new Set(['count', 'ears']);
const clampNum = (v: unknown, def: number, [lo, hi]: [number, number], whole?: boolean) => {
  if (typeof v !== 'number' || !Number.isFinite(v)) return def;
  const x = Math.min(hi, Math.max(lo, v));
  return whole ? Math.round(x) : x;
};
// raw: untrusted, read from a file.
function cleanObj<T extends object>(def: T, raw: any, range: Record<string, [number, number]>): T {
  const out: Record<string, unknown> = {};
  raw = raw && typeof raw === 'object' ? raw : {};
  for (const [k, dv] of Object.entries(def as Record<string, unknown>)) {
    const v = raw[k];
    if (k === 'type') out.type = dv;
    else if (k === 'points') {
      const pts = Array.isArray(v) ? v.slice(0, 300).filter((q: unknown) => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1])).map(([x, y]: unknown[]) => [clampNum(x, 0, [-40, 40]), clampNum(y, 0, [-40, 40])]) : [];
      out.points = pts.length >= 3 ? pts : dv;
    } else if (typeof dv === 'boolean') out[k] = typeof v === 'boolean' ? v : dv;
    else if (typeof dv === 'string') out[k] = CHOICE[k]?.includes(v) ? v : dv;
    else out[k] = clampNum(v, dv as number, range[k] ?? [-100, 100], WHOLE.has(k));
  }
  return out as T;
}
// raw: untrusted, read from a file.
export function cleanInsert(raw: any, scale = '1/32'): Insert {
  raw = raw && typeof raw === 'object' ? raw : {};
  const base = cleanObj(newBase(scale), raw.base, BASE_RANGE);
  // A model this copy of the app does not have becomes a plain disc; a model's depth is never less than its face needs.
  if (base.form === 'model' && !MODELS[base.model]) base.form = 'disc';
  if (base.form === 'model') base.depth = Math.max(base.depth, minDepth(MODELS[base.model]));
  const layers = (Array.isArray(raw.layers) ? raw.layers : []).slice(0, 24)
    .filter((l: any) => l && LAYER_TYPES.includes(l.type))
    .map((l: any) => cleanObj(newLayer(l.type, base.od / 2), l, LAYER_RANGE));
  return { base, layers, faceDown: base.form !== 'model' && raw.faceDown === true, mirror: raw.mirror !== false };
}
// raw: untrusted, read from a file.
export function cleanInserts(raw: any, scale = '1/32'): Inserts {
  if (!raw || typeof raw !== 'object') return newInserts(scale);
  const rear = cleanInsert(raw.rear, scale), ring = cleanObj({ centre: rear.base.od, step: 0.05 }, raw.ring, { centre: [2, 50], step: [0.01, 0.5] });
  return { same: raw.same !== false, rear, front: cleanInsert(raw.front ?? raw.rear, scale), ring };
}

// ------------------------------------------------------------ the pattern as 2D shapes
// Each layer's area is the union of `add` minus the union of `sub`; every ring is a list of [x, y].
const TAU = Math.PI * 2;
const pol = (r: number, a: number): XY => [r * Math.cos(a), r * Math.sin(a)];
// Copies go round from straight up (as the face is drawn, y down), so a layer of one shows at the top.
const angleOf = (i: number, n: number) => (i / n) * TAU - Math.PI / 2;
export function circle(cx: number, cy: number, r: number, n = 0) {
  n = n || Math.max(16, Math.min(96, Math.ceil(r * 14)));
  const out: XY[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return out;
}
const rotate = (ring: XY[], a: number) => { const c = Math.cos(a), s = Math.sin(a); return ring.map(([x, y]): XY => [x * c - y * s, x * s + y * c]); };
export const mirrorRing = (ring: XY[]) => ring.map(([x, y]): XY => [-x, y]).reverse();

// One spoke from the hub out to the rim: as wide as wHub at the hub and wRim at the rim,
// bent by `curve` degrees on its way out.
// A round tip ends it in a half circle, the end of the spoke at the rim.
function spoke(L: SpokesLayer, a0: number, sign = 1) {
  const n = Math.abs(L.curve) > 0.5 ? 16 : 1, left: XY[] = [], right: XY[] = [];
  const r0 = Math.max(0.05, L.hub), round_ = L.tip === 'round', r1 = Math.max(r0 + 0.05, L.rim - (round_ ? L.wRim / 2 : 0));
  for (let i = 0; i <= n; i++) {
    const t = i / n, r = r0 + (r1 - r0) * t, w = L.wHub + (L.wRim - L.wHub) * t;
    const a = a0 + sign * (L.curve * Math.PI / 180) * ((r - r0) / Math.max(0.05, L.rim - r0)), h = Math.min(1.4, w / 2 / r);
    left.push(pol(r, a - h)); right.push(pol(r, a + h));
  }
  if (round_) {
    const a = a0 + sign * (L.curve * Math.PI / 180) * ((r1 - r0) / Math.max(0.05, L.rim - r0)), [cx, cy] = pol(r1, a), w = L.wRim / 2;
    for (let j = 1; j < 12; j++) { const b = a - Math.PI / 2 + (j / 12) * Math.PI; left.push([cx + w * Math.cos(b), cy + w * Math.sin(b)]); }
  }
  return [...left, ...right.reverse()];
}
// A slot along the circle of radius `at` round angle a: len long on that circle, w wide, with round ends.
function arcSlot(at: number, a: number, len: number, w: number) {
  const span = Math.max(0.01, (len - w) / Math.max(0.1, at)), r0 = Math.max(0.05, at - w / 2), r1 = at + w / 2, out: XY[] = [], m = Math.max(8, Math.ceil(span * 16));
  for (let j = 0; j <= m; j++) out.push(pol(r1, a - span / 2 + (j / m) * span));
  const [ex, ey] = pol(at, a + span / 2);
  for (let j = 1; j < 10; j++) { const b = a + span / 2 + (j / 10) * Math.PI; out.push([ex + (w / 2) * Math.cos(b), ey + (w / 2) * Math.sin(b)]); }
  for (let j = 0; j <= m; j++) out.push(pol(r0, a + span / 2 - (j / m) * span));
  const [sx, sy] = pol(at, a - span / 2);
  for (let j = 1; j < 10; j++) { const b = a - span / 2 + Math.PI + (j / 10) * Math.PI; out.push([sx + (w / 2) * Math.cos(b), sy + (w / 2) * Math.sin(b)]); }
  return out;
}
// A knock-off spinner: a round middle (nutD across) with `ears` ears, earLen past it, narrowing to a rounded end.
export function spinnerRings(L: BoltsLayer) {
  const r = Math.max(0.1, L.nutD / 2), out = [circle(0, 0, r)], n = Math.max(2, Math.round(L.ears ?? 3));
  for (let i = 0; i < n; i++) {
    const a = angleOf(i, n), reach = r + Math.max(0.1, L.earLen), w0 = r * 0.95, w1 = Math.max(0.15, r * 0.42), ear: XY[] = [];
    const side = (rr: number, w: number, s: number): XY => { const [x, y] = pol(rr, a); return [x + s * w * Math.cos(a + Math.PI / 2), y + s * w * Math.sin(a + Math.PI / 2)]; };
    ear.push(side(r * 0.3, w0, -1), side(reach - w1, w1, -1));
    const [cx, cy] = pol(reach - w1, a);
    for (let j = 1; j < 10; j++) { const b = a - Math.PI / 2 + (j / 10) * Math.PI; ear.push([cx + w1 * Math.cos(b), cy + w1 * Math.sin(b)]); }
    ear.push(side(reach - w1, w1, 1), side(r * 0.3, w0, 1));
    out.push(ear);
  }
  return out;
}
// Where a spinner printed apart sits on its pegs: one on each of its first two ears, halfway out.
export const spinnerPegs = (L: BoltsLayer) => { const r = L.nutD / 2, n = Math.max(2, Math.round(L.ears ?? 3)); return [0, 1].map((i) => pol(r + L.earLen * 0.45, angleOf(i, n))); };
const hexAt = (x: number, y: number, r: number) => [0, 1, 2, 3, 4, 5].map((i): XY => { const [px, py] = pol(r, i * Math.PI / 3 + Math.PI / 6); return [x + px, y + py]; });
// What one layer draws on a face of radius R.
export function layerShape(L: Layer, R: number): LayerShape {
  const add: XY[][] = [], sub: XY[][] = [];
  const n = Math.max(0, Math.round(L.count ?? 0));
  if (L.type === 'spokes') {
    if (!n) return { add, sub };
    add.push(circle(0, 0, Math.min(L.rim, R + 1)));
    sub.push(circle(0, 0, Math.max(0.05, Math.min(L.hub, L.rim - 0.05))));
    for (let i = 0; i < n; i++) {
      const a = angleOf(i, n);
      if (L.split > 0) { const g = L.split / 2 / ((L.hub + L.rim) / 2); sub.push(spoke(L, a - g), spoke(L, a + g)); }
      else sub.push(spoke(L, a));
      if (L.crossed) sub.push(spoke(L, a + Math.PI / n, -1));
    }
  } else if (L.type === 'holes') {
    for (let i = 0; i < n; i++) {
      const a = angleOf(i, n), [x, y] = pol(L.at, a);
      if (L.shape === 'round') add.push(circle(x, y, L.size / 2));
      else if (L.shape === 'arc') add.push(arcSlot(L.at, a, Math.max(L.len, L.size), L.size));
      else if (L.shape === 'slot') {
        // A slot along the radius: two half circles joined.
        const r = L.size / 2, h = Math.max(0, (L.len - L.size) / 2), ring: XY[] = [];
        for (let j = 0; j <= 12; j++) { const b = a - Math.PI / 2 + (j / 12) * Math.PI; ring.push([x + Math.cos(a) * h + r * Math.cos(b), y + Math.sin(a) * h + r * Math.sin(b)]); }
        for (let j = 0; j <= 12; j++) { const b = a + Math.PI / 2 + (j / 12) * Math.PI; ring.push([x - Math.cos(a) * h + r * Math.cos(b), y - Math.sin(a) * h + r * Math.sin(b)]); }
        add.push(ring);
      } else {
        // A window: four sides between two radii, wider at the rim.
        const r0 = Math.max(0.1, L.at - L.len / 2), r1 = L.at + L.len / 2, h0 = Math.min(1.4, (L.size * 0.6) / 2 / r0), h1 = Math.min(1.4, L.size / 2 / r1);
        add.push([pol(r0, a - h0), pol(r1, a - h1), pol(r1, a + h1), pol(r0, a + h0)]);
      }
    }
  } else if (L.type === 'ring') {
    add.push(circle(0, 0, L.r + L.w / 2));
    if (L.r - L.w / 2 > 0.05) sub.push(circle(0, 0, L.r - L.w / 2));
  } else if (L.type === 'bolts') {
    for (let i = 0; i < n; i++) { const [x, y] = pol(L.pcd, angleOf(i, n)); add.push(L.head === 'hex' ? hexAt(x, y, L.d / 2 / Math.cos(Math.PI / 6)) : circle(x, y, L.d / 2, 20)); }
    const r = L.nutD / 2;
    if (L.nut === 'hex') add.push([0, 1, 2, 3, 4, 5].map((i) => pol(r, i * Math.PI / 3 + Math.PI / 6)));
    // A spinner printed apart is not part of the face: it is a part of its own (`apart`).
    if (L.nut === 'spinner') { if (L.apart) return { add, sub, apart: spinnerRings(L) }; add.push(...spinnerRings(L)); }
    if (L.nut === 'lock') { const ring: XY[] = []; for (let i = 0; i < 72; i++) { const a = (i / 72) * TAU; ring.push(pol(r * (0.8 + 0.2 * Math.max(0, Math.cos(a * 3)) ** 3), a)); } add.push(ring); }
  } else if (L.type === 'nuts') {
    // One nut is the centre nut; more stand round the middle, the first straight up.
    const top: XY[][] = [];
    for (let i = 0; i < n; i++) {
      const [x, y]: XY = n === 1 ? [0, 0] : pol(L.pcd, angleOf(i, n));
      add.push(L.nutShape === 'round' ? circle(x, y, L.d / 2, 32) : hexAt(x, y, L.d / 2 / Math.cos(Math.PI / 6)));
      if (L.stud && L.studD > 0.05) top.push(circle(x, y, Math.min(L.studD, L.d * 0.9) / 2, 24));
    }
    return { add, sub, top };
  } else if (L.type === 'draw') {
    // The points are the copy in the segment that points up; the others are turned round from it.
    if (L.points?.length >= 3) for (let i = 0; i < n; i++) add.push(rotate(L.points, (i / n) * TAU));
  }
  return { add, sub };
}

// A pattern that bends one way: the insert on the other side of the car is its mirror image.
export const directional = (ins: Insert) => (ins.base?.form === 'model' ? !!modelOf(ins)?.directional : ins.layers.some((l) => (l.type === 'spokes' && ((Math.abs(l.curve) > 0.5 && !l.crossed) || l.twist > 0)) || l.type === 'draw'));
// Whether the set mirrors the left-hand pair: only for a pattern that bends one way, and only if wanted.
export const mirrored = (ins: Insert) => directional(ins) && ins.mirror !== false;

// Fits an imported outline (a list of [x, y] in any units, y down) into the segment that points up:
// between the hub (40 % of the radius) and the rim (90 %), as wide as the segment allows.
export function fitToSegment(pts: number[][], R: number, count: number) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const w = Math.max(...xs) - Math.min(...xs) || 1, h = Math.max(...ys) - Math.min(...ys) || 1;
  const r0 = R * 0.4, r1 = R * 0.9, mid = (r0 + r1) / 2, wide = 2 * mid * Math.sin(Math.PI / Math.max(1, count)) * 0.85;
  const k = Math.min((r1 - r0) / h, wide / w), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  return pts.map(([x, y]): XY => [round((x - cx) * k), round((y - cy) * k - mid)]);
}

// ------------------------------------------------------------ checks that need no geometry
export function insertChecks(ins: Insert, ctx: { nozzle?: number; axleD?: number } = {}) {
  const b = ins.base, R = b.od / 2, nozzle = ctx.nozzle ?? 0.4, axleD = ctx.axleD ?? 2.38, out: Check[] = [];
  const add = (ok: boolean, title: string, text: string, soft?: boolean) => out.push({ ok, title, text, ...(soft ? { soft: true } : {}) });
  const fit = round(b.pocketD - 2 * b.clear);
  if (Math.abs(fit - b.od) > 0.011) add(false, 'The insert does not match the pocket', `With a Ø${b.pocketD} pocket and ${b.clear} mm clearance the insert should be Ø${fit}; it is Ø${b.od}.`, true);
  else add(true, `Fits a Ø${b.pocketD} pocket`, `Ø${b.od}, with ${b.clear} mm all round.`);
  if (b.od >= b.wheelD - 0.6) add(false, 'The insert is as big as the wheel', `A Ø${b.wheelD} wheel cannot have a pocket for a Ø${b.od} insert: leave at least 0.3 mm of wheel round it.`);
  const m = modelOf(ins);
  if (m) {
    const min = minDepth(m), k = modelScale(m, b), hub = round(2 * m.hubR * k - 0.6, 2);
    if (b.depth > b.pocketDepth + 0.01) add(false, 'The insert stands out of the pocket', `It is ${round(b.depth, 2)} mm deep; the pocket is ${b.pocketDepth} mm. That is fine if it is meant to.`, true);
    if (b.depth <= min + 0.001) add(true, 'As shallow as the face allows', `The face is ${m.faceDepth} mm deep and keeps its height; under it is ${round(min - m.faceDepth, 2)} mm of back.`);
    if (b.hole > 0 && b.hole < axleD + 0.2) add(false, 'The axle hole is smaller than the axle', `The axle (Ø${axleD}) has to pass, with room: make the hole at least Ø${(axleD + 0.2).toFixed(2)}, or 0 for none.`);
    if (b.hole > 0 && b.hole > hub) add(false, 'The axle hole runs into the openings', `At Ø${b.od} this design's solid hub is Ø${round(2 * m.hubR * k, 2)}: keep the hole at most Ø${Math.max(0, hub)}, so 0.3 mm of hub is left round it.`);
    if (2 * m.hubR * k < 1.2) add(false, 'The hub is very small at this size', 'Fine details shrink with the diameter: check that the spokes still print with your nozzle.', true);
    return out;
  }
  // The face lies `sink` below the outer ring. A raised layer rises from the face, or from the ring where it reaches it.
  const sink = Math.max(0, b.sink), onRing = (l: Layer) => sink > 0 && outerOf(l) > R - b.lip;
  const hub = hubProfile(b), dome = b.faceForm === 'dome' ? Math.max(0, b.dish) : 0, rimUp = Math.max(0, b.rimUp ?? 0);
  const above = Math.max(0, rimUp, dome - sink + (hub ? hub.up : 0), hub ? hub.up - sink : 0, ...ins.layers.filter((l) => l.mode === 'raise').map((l) => (onRing(l) ? l.h : l.h - sink) + (l.type === 'nuts' && l.stud ? l.studH : 0) + (l.type === 'nuts' && hub && l.count === 1 ? hub.up : 0)));
  const tall = b.thick + (b.form === 'cup' ? b.skirt : b.form === 'stem' ? b.stemLen : 0) + above;
  if (tall > b.pocketDepth + 0.01) add(false, 'The insert stands out of the pocket', `It is ${tall.toFixed(2)} mm deep; the pocket is ${b.pocketDepth} mm. That is fine if it is meant to.`, true);
  if (b.hole > 0 && b.hole < axleD + 0.2) add(false, 'The centre hole is smaller than the axle', `The axle (Ø${axleD}) has to pass, with room: make the hole at least Ø${(axleD + 0.2).toFixed(2)}, or 0 for a closed face.`);
  if (sink > b.thick - 0.4 + 1e-6) add(false, 'The face sits too deep', `Leave at least 0.4 mm of face: at most ${(b.thick - 0.4).toFixed(2)} mm deep with this thickness.`);
  if (b.faceForm !== 'dome' && b.faceForm !== 'cone' && b.dish > b.thick - sink - 0.4 + 1e-6) add(false, 'The dish is too deep', `Leave at least 0.4 mm under the dish: at most ${Math.max(0, b.thick - sink - 0.4).toFixed(2)} mm with this thickness and face depth.`);
  // Face down, the face lies on the bed: it has to be flat, flush with the outer ring and with nothing raised.
  if (hub) {
    if (b.hole > 0 && hub.r < b.hole / 2 + 0.4) add(false, 'The centre hole takes the raised centre', `Make the raised centre at least Ø${round(b.hole + 0.8, 2)}, so 0.4 mm is left round the hole.`);
    if ((b.hubD ?? 0) / 2 > hub.r + 0.001) add(false, 'The raised centre is as big as the insert', `It is kept to Ø${round(2 * hub.r, 2)}, 0.2 mm inside the insert's edge.`, true);
    if (b.hubEdge !== 'square' && (b.hubEdgeSize ?? 0) > hub.edge + 0.001) add(false, 'The edge is bigger than the raised centre', `The ${b.hubEdge === 'round' ? 'rounding' : 'chamfer'} is kept to ${round(hub.edge, 2)} mm: the centre is only ${round(hub.up, 2)} mm high and ${round(hub.r, 2)} mm in radius.`, true);
  }
  if (b.form === 'stem') {
    if (b.hole > 0 && b.stemD < b.hole + 0.8) add(false, 'The stem is thinner than the axle hole needs', `Make the stem at least Ø${round(b.hole + 0.8, 2)}, so 0.4 mm is left round the hole.`);
    if (!ins.layers.some((l) => l.type === 'spokes' && l.mode === 'cut' && l.count > 0)) add(false, 'A spider needs spokes cut through', 'Its ring is taken away beyond the spokes: give it a layer of spokes, cut through.', true);
    add(true, 'A spider on a stem', `The stem (Ø${round(b.stemD, 2)} × ${round(b.stemLen, 2)}) goes into the wheel's centre bore: measure the bore and give the stem a little less.`);
  }
  if (b.faceForm !== 'round' && b.dish > b.thick - sink - 0.4 + 1e-6 && b.faceForm === 'cone') add(false, 'The cone is too deep', `Leave at least 0.4 mm under it: at most ${Math.max(0, b.thick - sink - 0.4).toFixed(2)} mm with this thickness.`);
  for (const L of ins.layers) {
    if (L.type === 'bolts' && L.nut === 'spinner' && L.apart) {
      if (L.pegD < nozzle) add(false, 'The spinner’s pegs are thinner than the nozzle', `Ø${L.pegD} pegs do not print with a ${nozzle} mm nozzle.`, true);
      add(true, 'The spinner prints apart', 'It sits on two pegs in holes in the face; glue it. Export writes the spinners as a file of their own.');
    }
    if (L.type === 'spokes' && L.twist > 0 && Math.abs(L.curve) > 0.5) add(false, 'Twisted blades are cut straight', 'The twist follows a straight line out from the hub: on bent spokes it runs off their middle. Set the bend to 0 for an even twist.', true);
  }
  // Read on any layer: one without a twist or a nut reads undefined, which counts as none.
  if (ins.faceDown && (sink > 0 || above > 0 || hub || dome > 0 || ins.layers.some((l) => l.mode === 'raise' || (l as SpokesLayer).twist > 0 || ((l as BoltsLayer).nut === 'spinner' && !(l as BoltsLayer).apart))))
    add(false, 'The face is not flat for printing face down', 'Face down, the face lies on the bed. Set the face depth to 0 and sink or cut the layers instead of raising them, or print it face up.');
  else if (ins.faceDown && b.dish > 0) add(false, 'A dished face does not lie flat', 'Face down, only the outer ring touches the bed and the dish prints in the air. It may print, but a flat face prints cleaner.', true);
  if (b.form === 'cup' && !ins.faceDown) add(false, 'A cup prints best face down', 'Face up, the face is printed in the air over the skirt. Turn on "Print face down" in the panel.', true);
  if (b.form === 'cup' && b.wall > R - b.hole / 2 - 0.3) add(false, 'The skirt fills the insert', 'Make the skirt wall thinner, or the centre hole smaller.');
  ins.layers.forEach((L, i) => {
    const name = `Layer ${i + 1} (${LAYER_NAMES[L.type].toLowerCase()})`;
    if (L.mode !== 'cut' && L.type !== 'draw' && L.h < nozzle / 4) add(false, `${name} is very shallow`, `${L.h} mm is less than one layer of most printers: it will hardly show.`, true);
    if (L.type === 'spokes' && L.count > 0) {
      const thin = Math.min(L.wHub, L.wRim);
      if (thin < nozzle) add(false, `${name}: spokes thinner than the nozzle`, `${round(thin)} mm spokes do not print with a ${nozzle} mm nozzle. Make them at least ${nozzle} mm, or print with a resin printer.`);
      if (L.mode === 'cut' && L.rim > R - 0.4) add(false, `${name} cuts through the rim`, `The spokes reach r ${L.rim}; the insert's edge is at r ${round(R)}. Keep them at least 0.4 mm inside it.`);
      if (L.mode === 'cut' && L.hub < b.hole / 2 + 0.4 && b.hole > 0) add(false, `${name} cuts into the centre hole`, 'Start the spokes further out, so a ring is left round the hole.');
      // The gaps between spokes at the hub must be open, or the cut leaves nothing.
      const gap = (TAU * L.hub) / (L.count * (L.split > 0 ? 2 : 1) * (L.crossed ? 2 : 1)) - L.wHub;
      if (L.mode === 'cut' && !L.crossed && gap < nozzle * 0.75) add(false, `${name}: no room between the spokes at the hub`, 'Use fewer or narrower spokes, or start them further out.', true);
    }
    if (L.type === 'holes' && L.count > 1) {
      const between = L.shape === 'arc' ? (TAU * L.at) / L.count - Math.max(L.len, L.size) : 2 * L.at * Math.sin(Math.PI / L.count) - L.size;
      if (between < nozzle) add(false, `${name}: the holes run into each other`, `Only ${round(Math.max(0, between))} mm is left between them. Use fewer or smaller holes, or put them further out.`);
      const reach = L.at + (L.shape === 'round' || L.shape === 'arc' ? L.size / 2 : L.len / 2);
      if (L.mode === 'cut' && reach > R - 0.4) add(false, `${name} cuts through the rim`, 'Bring the holes in, or make them smaller.');
    }
    if (L.type === 'bolts' && L.nut === 'spinner' && b.hole > 0 && L.nutD < b.hole + 0.6) add(false, `${name}: the spinner is smaller than the centre hole needs`, `The Ø${b.hole} hole cuts the spinner into its ears: make its middle at least Ø${round(b.hole + 0.6, 2)}.`);
    if (L.type === 'nuts' && L.count > 0) {
      if (L.d < nozzle * 1.5) add(false, `${name}: nuts too small to print`, `Ø${L.d} nuts come out as blobs with a ${nozzle} mm nozzle: make them at least ${round(nozzle * 1.5, 2)} mm across.`, true);
      if (L.stud && L.studD < nozzle) add(false, `${name}: studs thinner than the nozzle`, `Ø${L.studD} studs do not print with a ${nozzle} mm nozzle.`, true);
      if (L.count === 1 && b.hole > 0 && L.d < b.hole + 0.6) add(false, `${name}: the centre nut is smaller than the hole needs`, `The Ø${b.hole} hole cuts through it: make it at least Ø${round(b.hole + 0.6, 2)}.`);
      if (L.count > 1) {
        const gap = 2 * L.pcd * Math.sin(Math.PI / L.count) - L.d;
        if (gap < 0.2) add(false, `${name}: the nuts run into each other`, `Put them further out, or make them smaller.`, true);
        if (b.hole > 0 && L.pcd - L.d / 2 < b.hole / 2 + 0.3) add(false, `${name}: the nuts reach the centre hole`, `Put them further out than r ${round(b.hole / 2 + 0.3 + L.d / 2, 2)}.`);
        if (L.pcd + L.d / 2 > R - 0.3) add(false, `${name}: the nuts reach the edge`, `Bring them in, or make them smaller.`);
      }
    }
    if (L.type === 'bolts' && L.count > 0 && L.d < nozzle) add(false, `${name}: studs smaller than the nozzle`, `Studs of Ø${L.d} do not print with a ${nozzle} mm nozzle.`, true);
  });
  return out;
}

// How far out from the centre a layer reaches.
function outerOf(L: Layer): number {
  if (L.type === 'spokes') return L.rim;
  if (L.type === 'holes') return L.at + (L.shape === 'round' ? L.size : L.len) / 2;
  if (L.type === 'ring') return L.r + L.w / 2;
  if (L.type === 'bolts') return Math.max(L.count > 0 ? L.pcd + L.d / 2 : 0, L.nut !== 'none' ? L.nutD / 2 : 0);
  // A nut reaches to its corners (a hex nut's `d` is across the flats); one nut stands in the middle.
  if (L.type === 'nuts') return L.count > 0 ? (L.count === 1 ? 0 : L.pcd) + (L.nutShape === 'round' ? L.d / 2 : L.d / 2 / Math.cos(Math.PI / 6)) : 0;
  return Math.max(0, ...((L as DrawLayer).points ?? []).map(([x, y]) => Math.hypot(x, y)));
}

export function round(v: number, n = 3) {
  const k = 10 ** n;
  return Math.round(v * k) / k;
}
