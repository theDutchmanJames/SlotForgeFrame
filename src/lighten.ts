// Lighten it: plates to compare, and which cells of a plate may be opened. The sums are in flex.ts.
import { find, on, builtIn, type Design } from './model.ts';
import { areasOf, cutRefs, inRings, layoutPlan, newArea, type Area, type AreaInfo, type PlateAreas } from './plate-areas.ts';
import { centreOf } from './centre.ts';

export const PLATES: [id: string, name: string, pattern: Area['pattern'], length: number, width: number][] = [
  ['triangle', 'Large triangles', 'triangle', 20, 16], ['honey', 'Large honeycomb', 'honey', 12, 12], ['diamond', 'Large diamonds', 'diamond', 16, 13], ['fine', 'Small honeycomb', 'honey', 8, 8],
];
export function lightenBlocked(d: Design): string | null {
  if (d.onePiece) return 'Not for a one-piece chassis.';
  if (d.raid) return 'Not for a raid chassis: open its side plates under Raid › Side plates instead.';
  if (d.chassis.imported || d.pod.imported) return 'Not with a chassis or a pod from an STL.';
  if (d.scale !== '1/32' && d.scale !== '1/24') return 'For 1/32 and 1/24: smaller plates have too few cells to choose from.';
  if (builtIn(d)) return 'Not with the motor mount built into the chassis.';
  if (centreOf(d)?.cKind === 'across') return 'Lighten the plate first, and switch the moving centre in two parts on after that.';
  if (!on(find(d.chassis, 'frontAxle'))) return 'It needs front axle mounts (Features › Front axle).';
  return null;
}
// The plate of one pattern: all over, or with a closed nose and tail.
export function platePlan(d: Design, id: string, ends: boolean): PlateAreas {
  const q = PLATES.find((p) => p[0] === id)!, f = Math.min(1.6, d.car.wheelbase / 84), half = (v: number) => Math.round(v * f * 2) / 2, plan = layoutPlan(d, 'all')!;
  plan.areas = [newArea(d, 'Plate', 'lattice', { pattern: q[2], cellL: half(q[3]), cellW: half(q[4]) })];
  if (ends) {
    const shut = (name: string) => newArea(d, name);
    plan.areas = [shut('Nose'), { ...plan.areas[0], name: 'Middle' }, shut('Tail')];
    plan.cuts = [{ from: 'front', off: testedPart(d)[0], vee: 0 }, { from: 'rear', off: Math.round((testedPart(d)[1] - d.car.wheelbase) * 10) / 10, vee: 0 }];
  }
  return plan;
}
export const withPlate = (d: Design, areas: PlateAreas): Design => { const e = structuredClone(d), f = find(e.chassis, 'fill')!; f.enabled = true; f.params.areas = structuredClone(areas); return e; };
// Does this plate have a pattern of its own whose cells can be opened?
export const ownPlate = (d: Design) => { const p = areasOf(d); return p && [...p.areas, ...p.shapes].some((a) => a.fill === 'lattice' && !a.hand && a.mirror) ? p : null; };
const areaAt = (p: PlateAreas, k: number) => (k < p.areas.length ? p.areas[k] : p.shapes[k - p.areas.length]);
// The part of the plate the test pulls at: from just behind the front axle to the back of the pod. What lies ahead of it and
// behind it carries the guide, the body mounts and most crashes, which the test does not see: that stays as the pattern has it.
export const testedPart = (d: Design): [number, number] => [Math.round(4 * Math.min(1.6, d.car.wheelbase / 84)), cutRefs(d).podBack + 1];
// The cells that may be opened or closed, from a plate as it was built: those that are open in its patterns, in that part.
export function cellsOf(d: Design, p: PlateAreas, info: AreaInfo) {
  const [x0, x1] = testedPart(d);
  const out = new Map<string, number[][][]>();
  for (const c of info.cells) { const a = areaAt(p, c.k), xs = c.poly.flat().map((q) => q[0]), x = (Math.min(...xs) + Math.max(...xs)) / 2; if (x > x0 && x < x1 && c.open && a.fill === 'lattice' && a.mirror && !a.hand) { const id = `${c.k}|${c.id}`; out.set(id, [...(out.get(id) ?? []), ...c.poly]); } }
  return [...out].map(([id, rings]) => ({ id, rings }));
}
// Is this cell a hole in the finished chassis too? The springs and the steering close some with plate of their own.
export const reallyOpen = (rings: number[][][], plate: number[][][]) => rings.every((r) => { const x = r.reduce((s, q) => s + q[0], 0) / r.length, y = r.reduce((s, q) => s + q[1], 0) / r.length; return [[x, y], ...r.map((q) => [x + 0.8 * (q[0] - x), y + 0.8 * (q[1] - y)])].every(([a, b]) => !inRings(plate, a, b)); });
// The plate with these cells open and the other ones it knows closed.
export function plateWith(p: PlateAreas, all: string[], open: string[]): PlateAreas {
  const q = structuredClone(p), on1 = new Set(open);
  for (const id of all) { const i = id.indexOf('|'); areaAt(q, +id.slice(0, i)).cells[id.slice(i + 1)] = on1.has(id) ? 1 : 0; }
  return q;
}
