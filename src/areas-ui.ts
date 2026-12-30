// The screens for building the plate in areas: Inside › Layout and areas, Inside › By hand and Outline › Edge.
// Their panels, what they draw over the top view, the drawing tools with their magnets, and the keys.
import type { Design, Feature, Point } from './model.ts';
import { find } from './model.ts';
import { outlineRing } from './outline-ring.ts';
import { spineOf, spineLeast, spineHighest, spineUsual, spinePlan, type SpineSizes } from './rally.ts';
import {
  CURVES, CUT_FROM, FILL_NAMES, HIGHEST, curveAt, endHeights, newRise, risePoints, type Curve, type OwnLine, type Tops, LAYOUTS, MAX, PATTERN_NAMES, allAreas, areasOf, cutLine, cutPlaces, cutRefs, deleteArea, divide, inRing, inRings, joinLines, layoutPlan, looseEnds, magnets,
  moveCorner, newArea, planFromFill, plateHalf, snapSpot, spanOf, toHand, type Area, type AreaFillKind, type AreaInfo, type LayoutId, type PlateAreas, type Pull, type Spot,
} from './plate-areas.ts';

type Html = (...a: any[]) => string;
export interface AreasDeps {
  design(): Design;
  // What the engine told about the areas, when it was built from them.
  info(): AreaInfo | null;
  tool(): string;
  // One screen pixel in millimetres, and where a pointer is, in millimetres.
  px(): number;
  at(e: { clientX: number; clientY: number }): Point;
  commit(): void; draw(): void; panel(): void; bar(): void; toast(text: string, bad?: boolean): void;
  inches(): boolean;
  grams(mm3: number): string;
  weight(): string;
  round(): string; // the Round the pod section, shared with the plain fill
  esc(v: unknown): string; ico: Html; f1(v: number): string; f2(v: number): string; num: Html; chk: Html; sel: Html; tiles: Html; S: Html; head: Html; about: Html; kv: Html; P(f: Feature, key: string): string; zl(label: string): string;
}
type Sel = { k: 'area' | 'line' | 'edge' | 'hline'; i: number } | null;
type Acted = HTMLElement & { dataset: Record<string, string> };
type Draw = 'rect' | 'free' | 'line' | null;

const R = '<rect x="3" y="4" width="28" height="16" rx="2"/>', FULL = '<rect x="3" y="4" width="28" height="16" rx="2" fill="currentColor" stroke="none" opacity=".5"/>', POD = '<rect x="17" y="8" width="8" height="8" rx=".5" fill="var(--panel)"/>';
const solid = (x: number, w: number) => `<rect x="${x}" y="4" width="${w}" height="16" fill="currentColor" stroke="none" opacity=".5"/>`, net = (x: number, w: number) => { let s = ''; for (let i = 0; i + 4 <= w; i += 4) s += `M${x + i} 4l4 8l-4 8M${x + i + 4} 4l-4 8l4 8`; return `<path d="${s}" stroke-width=".9"/>`; };
const LAYOUT_ICONS: Record<LayoutId, string> = {
  closed: FULL + R + POD, frame: R + '<path d="M3 12h14M9 4v16M28 4v16"/>' + POD, open: R + POD, ends: solid(3, 6) + solid(26, 5) + net(9, 16) + R + POD, motor: net(3, 12) + solid(15, 16) + R + POD,
  light: solid(3, 12) + net(15, 16) + R + POD, all: net(3, 28) + R + POD, pans: FULL + R + '<path d="M12 5.5h12M12 18.5h12" stroke="var(--panel)" stroke-width="2"/>' + POD,
  spine: FULL + R + '<path d="M7 9h11M7 15h11" stroke-width="2"/>' + POD,
};
const FILL_ICONS: Record<AreaFillKind, string> = { closed: FULL + R, lattice: net(3, 28) + R, frame: R + '<path d="M3 12h28M12 4v16M22 4v16"/>', open: R };
const PATTERN_ICONS: Record<string, string> = {
  diamond: net(3, 28), triangle: '<path d="M3 20l7-16l7 16l7-16l7 16zM3 4h28"/>', honey: '<path d="M8 4l4 0l3 5l-3 5h-4l-3-5zM15 9h5l3-5M20 9l3 5l-3 5h-5l-3-5M23 14h5"/>', square: '<path d="M3 4h28v16H3zM10 4v16M17 4v16M24 4v16M3 12h28"/>', ribs: '<path d="M5 4v16M11 4v16M17 4v16M23 4v16M29 4v16"/>',
};
const near = (a: number[], b: number[], x: number, y: number) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y); };
const ringPath = (rings: number[][][]) => rings.map((r) => 'M' + r.map((q) => `${q[0].toFixed(3)} ${q[1].toFixed(3)}`).join('L') + 'Z').join('');
const f0 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;
export const AREA_TOOLS = ['fill', 'hand', 'edge'];

export function createAreasUI(q: AreasDeps) {
  const { esc, ico, f1, f2, num, chk, sel, tiles, S, head, about, kv, P } = q;
  const st = { sel: null as Sel, draw: null as Draw, fill: 'lattice' as AreaFillKind, w: 0, h: 0, both: true, pts: [] as Spot[], pull: null as Pull | null, dots: false, adding: false, from: null as Point | null, edgeFrom: null as number | null, eat: false };
  const size = (v: number) => (q.inches() ? String(Math.round((v / 25.4) * 1000) / 1000) : f2(v)), long = (v: number) => (q.inches() ? `${size(v)} in` : `${f1(v)} mm`);
  const fillOf = (d: Design) => find(d.chassis, 'fill')!;
  const plan = () => areasOf(q.design());
  // The plan to change: a plain fill becomes areas and lines first.
  const own = () => { const f = fillOf(q.design()); f.params.areas ??= planFromFill(q.design()); return f.params.areas!; };
  const works = (d: Design) => AREA_TOOLS.includes(q.tool()) && !d.chassis.imported && !d.onePiece && !d.raid;
  const plate = (d: Design) => find(d.chassis, 'outline')!.params.thickness;
  const lineW = (d: Design) => st.w || Math.max(d.printer.minWall, f0(1.6 * Math.min(1.5, Math.max(0.5, d.car.wheelbase / 84))));
  const areaAt = (p: PlateAreas, i: number): Area | undefined => allAreas(p)[i];
  const curArea = (p: PlateAreas) => (st.sel?.k === 'area' && areaAt(p, st.sel.i) ? st.sel.i : 0);
  const changed = () => { q.commit(); q.panel(); q.draw(); };
  const show = () => { q.panel(); q.draw(); q.bar(); };
  // By hand works on the areas that have lines: the chosen one, or else the first of them.
  const handArea = (p: PlateAreas) => { const lined = allAreas(p).map((a, i) => ({ a, i })).filter(({ a }) => a.fill === 'lattice' || a.fill === 'frame'); return lined.find(({ i }) => st.sel?.k === 'area' && st.sel.i === i)?.i ?? lined.find(({ i }) => i === lastHand)?.i ?? lined[0]?.i ?? -1; };
  let lastHand = -1;

  // ---------------------------------------------------------- panels
  const del = (kind: string, i: number, what: string) => `<button class="iconbtn" data-act="ardel" data-k="${kind}" data-i="${i}" title="Delete ${esc(what)}" aria-label="Delete ${esc(what)}">${ico('x')}</button>`;
  const row = (kind: string, i: number, on: boolean, name: string, note: string, value: string, x: string) => `<div class="li ar ${on ? 'sel' : ''}"><button class="arname" data-act="arsel" data-k="${kind}" data-i="${i}" aria-pressed="${on}"><b>${esc(name)}</b><small>${esc(note)}</small></button><span class="v">${value}</span>${x || '<span></span>'}</div>`;
  function areaForm(f: Feature, a: Area, path: string, title: string) {
    const A = (k: string) => P(f, `${path}.${k}`), lat = a.fill === 'lattice', rib = a.pattern === 'ribs', edits = Object.keys(a.cells).length;
    const size = lat ? `${PATTERN_NAMES[a.pattern].toLowerCase()} ${f1(a.cellL)}${rib ? '' : ` × ${f1(a.cellW)}`}` : FILL_NAMES[a.fill].toLowerCase();
    return S('area', title, size, `
      <label class="fx">Name<span class="num"><input data-arname="${esc(path)}" value="${esc(a.name)}" maxlength="40"></span></label>` +
      tiles(A('fill'), Object.entries(FILL_NAMES).map(([k, n]) => [k, n, FILL_ICONS[k as AreaFillKind]])) +
      (a.hand && (lat || a.fill === 'frame') ? `<div class="note">This area has lines of its own (${a.hand.lines.length}). Change them under <b>Inside › By hand</b>, or go back to the pattern there.</div>` : (lat ? '<label class="f">Pattern</label>' + tiles(A('pattern'), Object.entries(PATTERN_NAMES).map(([k, n]) => [k, n, PATTERN_ICONS[k]]), 3) + `
        <div class="g2">${num(rib ? 'Distance' : 'Cell length', A('cellL'), 'mm', { min: 1, max: 200 })}${rib ? '' : num('Cell width', A('cellW'), 'mm', { min: 1, max: 200 })}${num('Line width', A('line'), 'mm', { min: 0.2, max: 20 })}${num('Turned', A('angle'), '°', { min: -90, max: 90 })}
        ${num('Denser towards the back (minus: the front)', A('grad'), '%', { min: -80, max: 80 })}${num('Close cells smaller than', A('min'), 'mm²', { min: 0, max: 200 })}</div>
        ${a.angle ? '' : chk('Make whole cells fit the length', A('fit'))}${chk('The same on both sides of the car', A('mirror'))}` : a.fill === 'frame' ? `
        <div class="g2">${num('Rails across', A('cross'), '', { min: 0, max: 40, int: 1 })}${num('Rails along, each side', A('length'), '', { min: 0, max: 12, int: 1 })}${num('Rail width', A('line'), 'mm', { min: 0.2, max: 20 })}</div>` : '') +
        (edits && (lat || a.fill === 'frame') ? `<div class="hint">${edits} cell${edits > 1 ? 's' : ''} opened or closed by hand. Another pattern, size or angle starts them again. <button class="lnk" data-act="arcells">Clear them now</button></div>` : '')) +
      (a.fill === 'open' ? '' : `<div class="g2">${num('Thickness (0: the plate’s)', A('t'), 'mm', { min: 0, max: 20 })}</div>${a.t > 0 && a.t < plate(q.design()) ? '<div class="hint">Flush with the underside, so it prints flat. Mounts, the edge and the ring round the pod stay as thick as the plate.</div>' : ''}`), { open: true });
  }
  function fillPanel(d: Design) {
    const f = fillOf(d), p = plan(), info = q.info(), t = plate(d), same = (id: LayoutId) => (p ? (id === 'closed' && p.areas.length === 1 && p.areas[0].fill === 'closed' && !p.shapes.length && !p.lines.length) || id !== 'closed' && id !== 'frame' && JSON.stringify(layoutPlan(d, id)) === JSON.stringify(p) : f.params.style === id);
    let out = head('Inside', 'Layout and areas', 'Start from a layout. Then divide the plate, or draw shapes and lines on it, and give each part its own fill.') +
      `<div class="tiles t3 arlay">${LAYOUTS.map(([id, name]) => `<button class="tile ${same(id) ? 'on' : ''}" data-act="arlayout" data-v="${id}" aria-pressed="${same(id)}"><svg viewBox="0 0 34 24">${LAYOUT_ICONS[id]}</svg>${esc(name)}</button>`).join('')}</div>`;
    if (!p) return out + `<div class="row"><button class="btn sm ghost" data-act="ardivide">${ico('split')}Divide the plate</button></div><div class="hint">Or draw on it with the buttons above the chassis. ${f.params.style === 'closed' ? '' : 'Its rails then become areas and lines you can change one by one.'}</div>`;
    const k = st.sel?.k === 'line' ? -1 : curArea(p), n = p.areas.length, vol = (i: number) => (info?.volume[i] !== undefined ? q.grams(info.volume[i]) : '');
    const sp = spineOf(d);
    if (sp) out += S('spine', 'Rally spine', `${size(sp.w)} wide · edges ${size(sp.high)}`, `<div class="g2">${([['w', 'Spine width', 4, 60], ['high', 'Edges, above the plate', 0, 30], ['thick', 'Edge thickness', 0.6, 8], ['side', 'Side plates, thickness', 0.4, 10]] as const).map(([k, l, a, b]) => `<label class="fx">${l}<span class="num"><input data-spine="${k}" data-min="${a}" data-max="${b}" value="${size(sp[k])}" inputmode="decimal" spellcheck="false"><small>${q.inches() ? 'in' : 'mm'}</small></span></label>`).join('')}</div>
      <div class="row"><button class="btn sm ghost" data-act="spinefit">Fit it to this car</button></div><div class="hint">The middle is as thick as the plate, with an edge along each side; the plates beside it are thinner, so the car stays light. At least ${size(spineLeast(d, sp.thick))} wide here${spineHighest(d) < 14 ? `, and edges of ${size(spineHighest(d))} at most, under the front axle` : ''}. Change it as areas and lines below, and this box goes away.</div>`, { open: true });
    if (info && info.loose.length > 1) out += `<div class="note warn"><b>${info.loose.length - 1} part${info.loose.length > 2 ? 's are' : ' is'} not joined to the rest</b> (orange in the drawing). Draw lines to ${info.loose.length > 2 ? 'them' : 'it'}, or: <button class="btn sm ghost" data-act="areaJoin">${ico('pen')}Join them for me</button></div>`;
    out += S('areas', 'Areas and shapes', `${n + p.shapes.length}`, `<div class="lst ollist">${p.areas.map((a, i) => row('area', i, k === i, a.name, fillLine(a), vol(i), n > 1 ? del('area', i, a.name) : '')).join('')}${p.shapes.map((s, i) => row('area', n + i, k === n + i, s.name, `${fillLine(s)} · ${s.both ? 'both sides' : 'one side'}`, vol(n + i), del('area', n + i, s.name))).join('')}</div>
      <div class="row"><button class="btn sm ghost" data-act="ardivide" ${p.cuts.length >= MAX.cuts ? 'disabled' : ''} title="Cut the chosen area in two, across the car">${ico('split')}Divide the plate</button><button class="btn sm ghost" data-act="ardraw" data-v="rect" ${p.shapes.length >= MAX.shapes ? 'disabled' : ''}>${ico('plus')}Draw a shape</button></div>
      ${n > 1 ? '<div class="hint">Delete an area and the one ahead takes over its space. A chassis always keeps one.</div>' : ''}`, { open: true });
    if (k >= 0) {
      const a = areaAt(p, k)!;
      out += areaForm(f, a, k < n ? `areas.areas.${k}` : `areas.shapes.${k - n}`, a.name);
      if (k < n && k) {
        const A = (key: string) => P(f, `areas.cuts.${k - 1}.${key}`);
        out += S('cut', `Where ${a.name} starts`, `${long(cutPlaces(d, p)[k - 1].x)} behind the front axle`, `${sel('Measured from', A('from'), CUT_FROM)}<div class="g2">${num('Behind that', A('off'), 'mm', { min: -600, max: 600 })}${num('Middle further back', A('vee'), 'mm', { min: -100, max: 100 })}</div><div class="hint">It moves along with what it is measured from. Or drag the blue line in the drawing.</div>`);
      }
      if (k >= n) {
        const s = p.shapes[k - n], A = (key: string) => P(f, `areas.shapes.${k - n}.${key}`);
        out += S('corners', 'Its corners', `${s.pts.length}`, chk('On both sides of the car', A('both')) + `<div class="lst"><div class="hdr"><span></span><span>${q.zl('Along, from front axle')}</span><span>Side, from centre</span><span></span></div>${s.pts.map((_, i) => `<div class="li"><span class="n">${i + 1}</span>${num('', A(`pts.${i}.0`), 'mm', { ax: true })}${num('', A(`pts.${i}.1`), 'mm', { min: -600, max: 600 })}${s.pts.length > 3 && !s.rect ? `<button class="iconbtn" data-act="arcorner" data-i="${i}" title="Remove this corner">${ico('x')}</button>` : '<span></span>'}</div>`).join('')}</div>${s.rect ? '<div class="row"><button class="btn sm ghost" data-act="arfree">Move the corners one by one</button></div>' : ''}`);
      }
    }
    if (p.lines.length) out += S('lines', 'Lines', `${p.lines.length}`, `<div class="lst ollist">${p.lines.map((l, i) => row('line', i, st.sel?.k === 'line' && st.sel.i === i, `Line ${i + 1}`, `${f2(l.w)} wide · ${heights(l, i)} high${l.both ? ' · both sides' : ''}`, long(Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1])), del('line', i, `line ${i + 1}`))).join('')}</div>${p.lines.length > 1 ? '<div class="row"><button class="btn sm ghost" data-act="arlines">Give all lines the size of the chosen one</button></div><div class="hint">Lines that slope only take its width.</div>' : ''}`, { open: st.sel?.k === 'line' });
    const l = st.sel?.k === 'line' ? p.lines[st.sel.i] : null;
    if (l) {
      const A = (key: string) => P(f, `areas.lines.${st.sel!.i}.${key}`);
      out += S('line', `Line ${st.sel!.i + 1}`, `${f2(l.w)} × ${heights(l, st.sel!.i)}`, `<div class="g2">${num('Width', A('w'), 'mm', { min: 0.2, max: 20 })}${l.rise ? '' : num('Height from the underside', A('h'), 'mm', { min: 0.4, max: 20 })}${num('Start: along, from front axle', A('a.0'), 'mm', { ax: true })}${num('Start: side, from centre', A('a.1'), 'mm', { min: -600, max: 600 })}${num('End: along, from front axle', A('b.0'), 'mm', { ax: true })}${num('End: side, from centre', A('b.1'), 'mm', { min: -600, max: 600 })}</div>${chk('On both sides of the car', A('both'))}`, { open: true }) + riseForm(f, l, st.sel!.i, t);
    }
    return out + S('edges', 'Edge and borders', `edge ${f2(f.params.outerRail)} · border ${f2(p.border)}`, `<div class="g2">${num('Edge width', P(f, 'outerRail'), 'mm', { min: 0.4, max: 20 })}${num('Edge height (0: the plate’s)', P(f, 'outerH'), 'mm', { min: 0, max: 20 })}${num('Border where areas meet (0: none)', P(f, 'areas.border'), 'mm', { min: 0, max: 20 })}${num('Pad around mounts', P(f, 'pad'), 'mm', { min: 0, max: 20 })}</div><div class="hint">Parts of the edge can have a size of their own: <b>Outline › Edge</b>.</div>`) + q.round() + kv([['Chassis weight', q.weight() || '–']]) +
      about('<div class="note">Mounts, the guide holder, the axle brackets and the ring round the pod stay solid whatever the fill, so a chassis is always closed round the pod.</div><div class="note">What you draw holds on to what it touches: move the pod, the outline or the wheelbase and it goes along. Older versions of Frame cannot open a chassis built in areas, and Anvil gets it as a finished model.</div>');
  }
  // ---------------------------------------------------------- a line's height, from the side
  // How high what stands at a line's ends is, by place: the numbers of the lines may have changed since the last build.
  // undefined: not measured yet.
  const topOf = (v: Spot) => { for (const m of q.info()?.tops ?? []) for (const [k, e] of [m.a, m.b].entries()) if (Math.hypot(e[0] - v[0], Math.abs(e[1]) - Math.abs(v[1])) < 0.02) return m.t[k]; return undefined; };
  const topsOf = (i: number): Tops | undefined => { const l = plan()?.lines[i]; return l ? [topOf(l.a) ?? null, topOf(l.b) ?? null] : undefined; };
  const heights = (l: OwnLine, i: number) => { if (!l.rise) return f2(l.h); const [a, b] = endHeights(l, topsOf(i), plate(q.design())); return `${f2(a)} to ${f2(b)}`; };
  const VW = 300, VH = 132, VX = 26, VB = 22;
  // The side view's scale: the same both ways, unless the line is so short or so high that it would not fit.
  function sideScale(l: OwnLine, i: number) {
    const len = Math.max(0.5, Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1])), high = Math.max(...risePoints(l, topsOf(i), plate(q.design())).map((v) => v[1]), ...(topsOf(i) ?? []).map((v) => v ?? 0), 4) * 1.15, sx = (VW - 2 * VX) / len, sz = Math.min(sx, (VH - VB - 14) / high);
    return { len, sx, sz, X: (s: number) => VX + s * sx, Z: (z: number) => VH - VB - z * sz };
  }
  function sideView(l: OwnLine, i: number) {
    const t = plate(q.design()), tops = topsOf(i), v = sideDrag?.v ?? sideScale(l, i), { len, X, Z } = v, r = l.rise!, pts = risePoints(l, tops, t), [h0, h1] = endHeights(l, tops, t), P2 = (s: number, z: number) => `${X(s).toFixed(1)} ${Z(z).toFixed(1)}`;
    const hd = (k: string, s: number, z: number, tip: string) => `<circle class="hd" data-rise="${k}" cx="${X(s).toFixed(1)}" cy="${Z(z).toFixed(1)}" r="6"><title>${tip}</title></circle>`;
    const mount = (s: number, z: number | null | undefined) => (z != null ? `<rect class="arstand" x="${X(s) - 14}" y="${Z(z)}" width="28" height="${Z(0) - Z(z)}"/>` : '');
    let h = `<rect class="arplate" x="0" y="${Z(t)}" width="${VW}" height="${Z(0) - Z(t)}"/>${mount(0, tops?.[0])}${mount(len, tops?.[1])}<path class="arbar" d="M${P2(0, 0)}L${pts.map((q2) => P2(q2[0], q2[1])).join('L')}L${P2(len, 0)}Z"/>`;
    const flat = (k: string, s: number, tip: string) => `<rect class="hd" data-rise="${k}" x="${(X(s) - 3.5).toFixed(1)}" y="${(Z(0) - 5).toFixed(1)}" width="7" height="10" rx="2"><title>${tip}</title></rect>`;
    h += flat('keep0', Math.min(len, r.keep0), 'Drag along: how far it keeps its height at the start') + flat('keep1', Math.max(0, len - r.keep1), 'Drag along: how far it keeps its height at the end');
    if (r.curve === 'in' || r.curve === 'out') { const run = Math.max(0, len - r.keep0 - r.keep1), s = Math.min(r.keep0, len) + run / 2; if (run > 1 && Math.abs(h0 - h1) > 0.3) h += hd('bend', s, h0 + (h1 - h0) * (h0 >= h1 ? curveAt(r.curve, r.bend, 0.5) : 1 - curveAt(r.curve, r.bend, 0.5)), 'Drag: how strong the curve is'); }
    if (r.curve === 'own') r.mid.forEach(([at, z], j) => { if (at * len > r.keep0 && at * len < len - r.keep1) h += hd(`mid${j}`, at * len, Math.max(t, z), 'Drag this point'); });
    h += hd('h0', 0, h0, 'Drag: height at the start') + hd('h1', len, h1, 'Drag: height at the end');
    return h + `<text x="${X(0)}" y="${VH - 6}">Start ${size(h0)}</text><text x="${X(len)}" y="${VH - 6}">End ${size(h1)}</text>`;
  }
  let sideDrag: { v: ReturnType<typeof sideScale> } | null = null;
  function sideDown(e: PointerEvent) {
    const el = (e.target as Element).closest?.('#panel .arside [data-rise]'), svg = el?.closest<SVGSVGElement>('svg'), p = plan(), i = st.sel?.k === 'line' ? st.sel.i : -1, l = p?.lines[i], r = l?.rise;
    if (!el || !svg || !l || !r) return;
    const k = el.getAttribute('data-rise')!, v = sideScale(l, i), t = plate(q.design()), tops = topsOf(i), step = (z: number) => Math.min(HIGHEST, Math.max(t, Math.round(z * 10) / 10));
    let moved = false;
    sideDrag = { v };
    const mv = (ev: PointerEvent) => {
      const at = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.getScreenCTM()!.inverse()), s = (at.x - VX) / v.sx, z = (VH - VB - at.y) / v.sz;
      if (!moved && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 3) return;
      moved = true;
      if (k === 'h0' || k === 'h1') {
        const n = k === 'h0' ? 0 : 1, under = n ? 'under1' : 'under0', top = tops?.[n];
        // Level with what stands there: it catches, so that is easy to hit.
        const h = top != null && Math.abs(z - top) * v.sz < 5 && !ev.altKey ? top : step(z);
        if (r[under] !== null && top != null) r[under] = r2(top - h); else if (n) r.h1 = h; else l.h = h;
      } else if (k === 'keep0') r.keep0 = Math.max(0, Math.min(v.len - r.keep1, Math.round(s * 10) / 10));
      else if (k === 'keep1') r.keep1 = Math.max(0, Math.min(v.len - r.keep0, Math.round((v.len - s) * 10) / 10));
      else if (k === 'bend') {
        const [h0, h1] = endHeights(l, tops, t), done = Math.min(0.97, Math.max(0.03, (Math.max(h0, h1) - z) / Math.abs(h0 - h1))), n = r.curve === 'in' ? Math.log2(1 / (1 - done)) : Math.log2(1 / done);
        r.bend = Math.round(Math.min(100, Math.max(0, ((n - 1) / 3) * 100)));
      } else { const j = +k.slice(3); r.mid[j] = [Math.min(0.99, Math.max(0.01, Math.round((s / v.len) * 1000) / 1000)), step(z)]; }
      svg.innerHTML = sideView(l, i);
    };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); sideDrag = null; if (moved) { r.mid.sort((a, b) => a[0] - b[0]); changed(); } };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    e.preventDefault();
  }
  document.addEventListener('pointerdown', sideDown);
  const CURVE_ICONS: Record<Curve, string> = { straight: '<path d="M4 5L30 19H4z"/>', in: '<path d="M4 5Q8 19 30 19H4z"/>', out: '<path d="M4 5Q28 6 30 19H4z"/>', s: '<path d="M4 5C18 5 15 19 30 19H4z"/>', own: '<path d="M4 8L12 5L20 13L30 19H4z"/><circle cx="12" cy="5" r="1.6"/><circle cx="20" cy="13" r="1.6"/>' };
  function riseForm(f: Feature, l: OwnLine, i: number, t: number) {
    const A = (key: string) => P(f, `areas.lines.${i}.${key}`), r = l.rise, tops = topsOf(i), low = '<div class="hint">Right beside the pod it stays at the plate’s height, so the pod drops in.</div>';
    if (!r) return S('rise', 'Slope and curve', 'one height', `<div class="note">Turn this line into a reinforcement: high at one end, sloping down to the other, straight or in a curve.</div><div class="row"><button class="btn sm" data-act="arrise">${ico('shape')}Slope this line</button></div>${l.h > t + 0.05 ? low : ''}`, { open: true });
    const end = (n: 0 | 1) => {
      const under = n ? 'under1' : 'under0', name = n ? 'End' : 'Start', held = r[under] !== null, top = tops?.[n];
      return `<div class="g2">${held && top != null ? num(`${name}: below the top of what stands there`, A(`rise.${under}`), 'mm', { min: -HIGHEST, max: HIGHEST }) : num(`${name}: height from the underside`, A(n ? 'rise.h1' : 'h'), 'mm', { min: t, max: HIGHEST })}${num(`${name}: keep that height for`, A(`rise.keep${n}`), 'mm', { min: 0, max: 600 })}</div>` +
        (held || top != null ? `<label class="chk"><input type="checkbox" data-act="arlevel" data-v="${n}" ${held ? 'checked' : ''}>Follow the height of what stands at the ${n ? 'end' : 'start'}${top != null ? ` (${long(top)})` : ''}</label>` : '');
    };
    return S('rise', 'Slope and curve', `${CURVES[r.curve].toLowerCase()} · ${heights(l, i)}`, `<svg class="arside" viewBox="0 0 ${VW} ${VH}" role="img" aria-label="The line from the side">${sideView(l, i)}</svg><div class="hint">The line from the side. Drag the round points for the heights, and the small blocks below for how far it stays level. Or type the numbers.</div>` +
      tiles(A('rise.curve'), Object.entries(CURVES).map(([k, n]) => [k, n, CURVE_ICONS[k as Curve]]), 3) + end(0) + end(1) +
      (r.curve === 'own' ? `<div class="lst"><div class="hdr"><span></span><span>Along, in %</span><span>Height</span><span></span></div>${r.mid.map((m, j) => `<div class="li"><span class="n">${j + 1}</span><label class="fx"><span class="num"><input data-armid="${j}" value="${f1(m[0] * 100)}" inputmode="decimal" aria-label="Along, in percent"><small>%</small></span></label>${num('', A(`rise.mid.${j}.1`), 'mm', { min: t, max: HIGHEST })}<button class="iconbtn" data-act="armiddel" data-i="${j}" title="Delete this point" aria-label="Delete point ${j + 1}">${ico('x')}</button></div>`).join('')}</div><div class="row"><button class="btn sm ghost" data-act="armidadd" ${r.mid.length >= MAX.mid ? 'disabled' : ''}>${ico('plus')}Add a point</button></div>` : r.curve === 'straight' ? '' : `<div class="g2">${num('How strong the curve is', A('rise.bend'), '%', { min: 0, max: 100, int: 1 })}</div>`) +
      `<div class="row"><button class="btn sm ghost" data-act="arturn">Swap the ends</button><button class="btn sm ghost" data-act="arrise">Back to one height</button></div>${low}`, { open: true });
  }
  const fillLine = (a: Area) => (a.fill === 'lattice' ? PATTERN_NAMES[a.pattern].toLowerCase() : FILL_NAMES[a.fill].toLowerCase()) + (a.hand && a.fill !== 'closed' && a.fill !== 'open' ? ', by hand' : '') + (a.t > 0 && a.fill !== 'open' ? ` · ${f2(a.t)} thick` : '');

  function handPanel(d: Design) {
    const p = plan(), top = head('Inside', 'By hand', 'Close or open single cells, or turn an area into lines you move yourself.');
    const lined = p ? allAreas(p).map((a, i) => ({ a, i })).filter(({ a }) => a.fill === 'lattice' || a.fill === 'frame') : [];
    if (!p || !lined.length) return top + `<div class="note">No part of this chassis has a lattice or a frame yet. Give it one under <b>Layout and areas</b> first.</div><div class="row"><button class="btn sm" data-act="tool" data-tool="fill">Layout and areas</button></div>`;
    const k = lastHand = handArea(p), a = areaAt(p, k)!, h = a.hand, f = fillOf(d);
    let out = top + `<label class="f">Area</label><div class="lst ollist">${lined.map(({ a: b, i }) => row('area', i, i === k, b.name, fillLine(b), '', '')).join('')}</div>`;
    if (!h) {
      const edits = Object.keys(a.cells).length;
      return out + S('cells', 'Cells', edits ? `${edits} changed` : 'as the pattern', `<div class="note">Click a cell in the drawing to close it, or a closed one (hatched) to open it.${a.mirror ? ' The other side follows.' : ''}</div>${edits ? '<div class="row"><button class="btn sm ghost" data-act="arcells">Clear what I changed</button></div>' : ''}`, { open: true }) +
        S('own', 'Your own lines', 'not yet', `<div class="note">Turns this area’s pattern into points and lines: drag a point, delete a line or draw new ones. Its cell size and angle no longer change it then.</div><div class="row"><button class="btn sm" data-act="arhand" ${q.info() ? '' : 'disabled'}>${ico('pen')}Edit the lines by hand</button></div>`, { open: true });
    }
    const L = st.sel?.k === 'hline' ? h.lines[st.sel.i] : null, ends = q.info() ? looseEnds(a, q.info()!.free[k] ?? []).length : 0;
    out += `<div class="note">Drag a point to move it, onto another to join them. Click a line to choose it. Click inside a cell to close it, and again to open it.</div>
      <div class="row"><button class="btn sm ${st.adding ? 'primary' : 'ghost'}" data-act="aradd" aria-pressed="${st.adding}">${ico('plus')}${st.adding ? 'Drawing lines: Esc stops' : 'Draw lines'}</button></div>`;
    if (L) out += S('hline', 'The chosen line', f2(L[2]), `<div class="g2">${num('Width', P(f, `${pathOf(p, k)}.hand.lines.${st.sel!.i}.2`), 'mm', { min: 0.2, max: 20 })}</div><div class="g2">${[0, 1].map((e) => { const at = `${pathOf(p, k)}.hand.pts.${L[e]}`, name = e ? 'End' : 'Start'; return num(`${name}: along, from front axle`, P(f, `${at}.0`), 'mm', { ax: true }) + num(`${name}: side, from centre`, P(f, `${at}.1`), 'mm', { min: a.mirror ? 0 : -600, max: 600 }); }).join('')}</div><div class="row"><button class="btn sm ghost" data-act="armid">Put a point in the middle</button><button class="btn sm ghost" data-act="arwall">All lines this wide</button><button class="btn sm ghost" data-act="ardel" data-k="hline" data-i="${st.sel!.i}">${ico('x')}Delete the line</button></div>`, { open: true });
    if (ends) out += `<div class="note warn">${ends} line${ends > 1 ? 's stop' : ' stops'} without reaching anything (orange). It prints, but holds nothing.</div>`;
    return out + S('back', 'Back to the pattern', `${h.lines.length} lines`, `<div class="note">Throws away the lines you changed here and fills the area with its pattern again. Undo brings them back.</div><div class="row"><button class="btn sm ghost" data-act="arback">Back to the pattern</button></div>`);
  }
  const pathOf = (p: PlateAreas, k: number) => (k < p.areas.length ? `areas.areas.${k}` : `areas.shapes.${k - p.areas.length}`);

  function edgePanel(d: Design) {
    const f = fillOf(d), p = plan(), pts = find(d.chassis, 'outline')!.params.points, closed = !p && f.params.style === 'closed';
    return head('Outline', 'Edge', 'How wide and how high the edge of the chassis is, all round or for a part of it.') + S('all', 'All round', `${f2(f.params.outerRail)} × ${f2(f.params.outerH || plate(d))}`, `<div class="g2">${num('Width', P(f, 'outerRail'), 'mm', { min: 0.4, max: 20 })}${num('Height from the underside (0: the plate’s)', P(f, 'outerH'), 'mm', { min: 0, max: 20 })}</div>
      <div class="hint">${closed ? 'On a closed plate the edge shows only when it is higher than the plate.' : `The plate is ${f2(plate(d))} mm thick.`} Beside the pod the edge stays at the plate’s height, so the pod drops in.</div>`, { open: true }) +
      S('parts', 'Parts of the edge', `${p?.edge.length ?? 0}`, `<div class="note">${st.edgeFrom === null ? 'Click the point of the outline where a part starts, then the one where it ends.' : `From point ${st.edgeFrom + 1}: now click where it ends. Esc stops.`}</div>
      ${(p?.edge ?? []).map((e, i) => `<div class="aredge ${st.sel?.k === 'edge' && st.sel.i === i ? 'sel' : ''}"><div class="row"><button class="arname" data-act="arsel" data-k="edge" data-i="${i}"><b>Point ${e.a + 1} to ${e.b + 1}</b></button>${del('edge', i, 'this part')}</div><div class="g2">${num('From point', P(f, `areas.edge.${i}.a`), '', { one: 1, int: 1, min: 1, max: pts.length - 1 })}${num('To point', P(f, `areas.edge.${i}.b`), '', { one: 1, int: 1, min: 2, max: pts.length })}${num('Width (0: no edge)', P(f, `areas.edge.${i}.w`), 'mm', { min: 0, max: 20 })}${num('Height', P(f, `areas.edge.${i}.h`), 'mm', { min: 0, max: 20 })}</div></div>`).join('')}`, { open: true });
  }

  // ---------------------------------------------------------- the bar over the drawing
  function bar(top: boolean) {
    const d = q.design();
    if (!top || q.tool() !== 'fill' || !works(d)) return '';
    const b = (v: string, icon: string, name: string, tip: string) => `<button class="${(st.draw ?? '') === v ? 'on' : ''}" data-act="ardraw" data-v="${v}" aria-pressed="${(st.draw ?? '') === v}" title="${tip}">${ico(icon)}${name}</button>`;
    const tips: Record<string, string> = { '': '', rect: 'Drag from corner to corner. Alt: no magnets.', free: st.pts.length > 2 ? 'Click the first corner, or press Enter, to close it.' : 'Click each corner. Backspace takes one back.', line: st.pts.length ? 'Click where it ends. Esc stops.' : 'Click from place to place, or drag. Alt: no magnets.' };
    return `<div class="seg">${b('', 'select', 'Select', 'Choose and move what is there')}${b('rect', 'plus', 'Rectangle', 'Draw a rectangle with a fill of its own')}${b('free', 'outline', 'Free shape', 'Draw any shape, corner by corner')}${b('line', 'pen', 'Line', 'Connect places on the chassis')}</div>
      ${st.draw === 'rect' || st.draw === 'free' ? `<div class="seg" role="group" aria-label="Fill of what you draw">${Object.entries(FILL_NAMES).map(([k, n]) => `<button class="${st.fill === k ? 'on' : ''}" data-act="arfill" data-v="${k}">${n}</button>`).join('')}</div>` : ''}
      ${st.draw === 'line' ? `<label class="arnum">Width<span class="num"><input data-arsize="w" value="${size(lineW(d))}" inputmode="decimal"><small>${q.inches() ? 'in' : 'mm'}</small></span></label><label class="arnum">Height<span class="num"><input data-arsize="h" value="${size(st.h || plate(d))}" inputmode="decimal"><small>${q.inches() ? 'in' : 'mm'}</small></span></label>` : ''}
      ${st.draw ? `<div class="seg"><button class="${st.both ? 'on' : ''}" data-act="arboth" aria-pressed="${st.both}" title="Draw it on the other side of the car too">Both sides</button></div><span class="pill arhint">${tips[st.draw]}</span>` : ''}`;
  }

  // ---------------------------------------------------------- over the top view
  // What is being drawn, and the magnets: redrawn at every move of the pointer.
  function ghost() {
    const d = q.design(), u = q.px(), out: string[] = [], pull = st.pull;
    if (st.draw || st.dots || st.adding) for (const m of magnets(d)) out.push(`<circle class="armag" cx="${m.x}" cy="${m.y}" r="${3.2 * u}"/>`);
    if (!pull) return out.join('');
    const [x, y] = pull.at, last = st.pts.at(-1), two = (s: string, t: string) => out.push(s + (st.both && q.tool() === 'fill' ? t : ''));
    if (pull.gx && Math.abs(pull.gx[1] - y) > u) out.push(`<path class="arguide" d="M${x} ${y}V${pull.gx[1]}"/>`);
    if (pull.gy && Math.abs(pull.gy[0] - x) > u) out.push(`<path class="arguide" d="M${x} ${y}H${pull.gy[0]}"/>`);
    if (st.draw === 'rect' && last) two(`<rect class="arnew" x="${Math.min(last[0], x)}" y="${Math.min(last[1], y)}" width="${Math.abs(x - last[0])}" height="${Math.abs(y - last[1])}"/>`, `<rect class="arnew" x="${Math.min(last[0], x)}" y="${Math.min(-last[1], -y)}" width="${Math.abs(x - last[0])}" height="${Math.abs(y - last[1])}"/>`);
    if (st.draw === 'line' && last) two(`<path class="arnewl" stroke-width="${lineW(d)}" d="M${last[0]} ${last[1]}L${x} ${y}"/>`, `<path class="arnewl" stroke-width="${lineW(d)}" d="M${last[0]} ${-last[1]}L${x} ${-y}"/>`);
    if (st.draw === 'free' && st.pts.length) { const g = [...st.pts, pull.at]; two(`<path class="arnew" d="M${g.map((v) => `${v[0]} ${v[1]}`).join('L')}"/>`, `<path class="arnew" d="M${g.map((v) => `${v[0]} ${-v[1]}`).join('L')}"/>`); for (const v of st.pts) out.push(`<circle class="armag on" cx="${v[0]}" cy="${v[1]}" r="${3 * u}"/>`); }
    if (st.adding && st.from !== null) { const p = plan(), a = p && areaAt(p, handArea(p)), v = st.from; if (a && v) out.push(`<path class="arnewl" stroke-width="${a.line}" d="M${v[0]} ${v[1]}L${x} ${y}"/>`); }
    out.push(`<circle class="arat ${pull.on ? 'on' : ''}" cx="${x}" cy="${y}" r="${4 * u}"/>`);
    // (The drawing is in the car's places, y up: words are turned back upright where they stand.)
    const text = pull.name || (last && st.draw ? `${f1(Math.hypot(x - last[0], y - last[1]))} mm` : ''), fs = 11.5 * u;
    if (text) { const w = text.length * fs * 0.56 + 12 * u; out.push(`<g class="olsnap" transform="translate(${x} ${y}) scale(1 -1)"><rect x="${9 * u}" y="${-24 * u}" width="${w}" height="${fs * 1.6}" rx="${fs * 0.8}"/><text x="${9 * u + w / 2}" y="${-24 * u + fs * 1.15}" font-size="${fs}">${esc(text)}</text></g>`); }
    return out.join('');
  }
  const reghost = () => { const g = document.getElementById('arghost'); if (g) g.innerHTML = ghost(); };
  function overlay() {
    const d = q.design(), p = plan(), tool = q.tool();
    if (!works(d)) return '';
    const u = q.px(), out: string[] = ['<g class="olay arlay">'], info = q.info(), half = plateHalf(d);
    const dot = (x: number, y: number, a: string, extra = '', cls = '') => `<circle class="hd ${cls}" data-a="${a}" ${extra} cx="${x}" cy="${y}" r="${4.5 * u}"/>`;
    // A word by a place, above it on the screen.
    const word = (v: readonly number[] | Spot, text: string | number) => `<text class="arn" transform="translate(${v[0]} ${v[1]}) scale(1 -1)" y="${-9 * u}" font-size="${10 * u}">${text}</text>`;
    if (info && tool !== 'edge') for (const part of info.loose.slice(1)) out.push(`<path class="arloose" d="${ringPath(part)}"/>`);
    if (tool === 'fill' && p) {
      const k = st.sel?.k === 'line' ? -1 : curArea(p), n = p.areas.length;
      if (k >= 0 && info?.free[k] && (n > 1 || p.shapes.length)) out.push(`<path class="arfree" d="${ringPath(info.free[k])}"/>`);
      cutPlaces(d, p).forEach((c, i) => {
        const reach = half + 12 * u, by = -half - 14 * u; // the handle under the car
        out.push(`<path class="arcut" d="M${cutLine(c, half, reach).map((v) => `${v[0]} ${v[1]}`).join('L')}"/><rect class="hd rail" data-a="cut" data-i="${i}" x="${c.x - 4.5 * u}" y="${by - 6 * u}" width="${9 * u}" height="${13 * u}" rx="${2 * u}"><title>Drag to move this dividing line</title></rect>
          <g class="arx" data-a="cutx" data-i="${i}"><title>Delete this dividing line and ${esc(p.areas[i + 1].name)}: ${esc(p.areas[i].name)} takes over its space</title><circle cx="${c.x + 14 * u}" cy="${by}" r="${7 * u}"/><path d="M${c.x + 11 * u} ${by - 3 * u}l${6 * u} ${6 * u}m0 ${-6 * u}l${-6 * u} ${6 * u}"/></g>`);
        if (k === i || k === i + 1) out.push(dot(c.x + c.vee, 0, 'vee', `data-i="${i}"`, 'arvee'));
      });
      p.shapes.forEach((s, i) => { for (const m of s.both ? [1, -1] : [1]) out.push(`<path class="arshape ${k === n + i ? 'on' : ''}" d="M${s.pts.map((v) => `${v[0]} ${m * v[1]}`).join('L')}Z"/>`); });
      p.lines.forEach((l, i) => { for (const m of l.both ? [1, -1] : [1]) out.push(`<path class="arline ${st.sel?.k === 'line' && st.sel.i === i ? 'on' : ''}" stroke-width="${l.w}" d="M${l.a[0]} ${m * l.a[1]}L${l.b[0]} ${m * l.b[1]}"/>`); });
      if (!st.draw) {
        if (k >= n) p.shapes[k - n].pts.forEach((v, i) => out.push(dot(v[0], v[1], 'corner', `data-i="${i}"`)));
        const l = st.sel?.k === 'line' ? p.lines[st.sel.i] : null;
        if (l) out.push(dot(l.a[0], l.a[1], 'end', 'data-i="0"'), dot(l.b[0], l.b[1], 'end', 'data-i="1"'), ...(l.rise ? [word(l.a, 'Start'), word(l.b, 'End')] : []));
      }
    }
    if (tool === 'hand' && p) {
      const k = handArea(p), a = areaAt(p, k);
      if (a) {
        if (info?.free[k]) out.push(`<path class="arfree" d="${ringPath(info.free[k])}"/>`);
        for (const [i, c] of (info?.cells ?? []).entries()) if (c.k === k) out.push(`<path class="arcell ${c.open ? '' : 'shut'}" data-a="cell" data-i="${i}" d="${ringPath(c.poly)}"/>`);
        const h = a.hand;
        if (h) {
          const at = (i: number, m = 1) => `${h.pts[i][0]} ${m * h.pts[i][1]}`, bad = info ? looseEnds(a, info.free[k] ?? []) : [];
          h.shut.forEach((r, i) => out.push(`<path class="arcell shut" data-a="shut" data-i="${i}" d="${ringPath([r])}"/>`));
          if (a.mirror) for (const l of h.lines) out.push(`<path class="arline far" stroke-width="${l[2]}" d="M${at(l[0], -1)}L${at(l[1], -1)}"/>`);
          h.lines.forEach((l, i) => out.push(`<path class="arline hit ${st.sel?.k === 'hline' && st.sel.i === i ? 'on' : ''}" data-a="hline" data-i="${i}" stroke-width="${Math.max(l[2], 5 * u)}" d="M${at(l[0])}L${at(l[1])}"/>`));
          const used = new Set(h.lines.flatMap((l) => [l[0], l[1]]));
          for (const i of used) out.push(dot(h.pts[i][0], h.pts[i][1], 'hpt', `data-i="${i}"`, `${bad.includes(i) ? 'bad' : ''} small`));
        }
      }
    }
    if (tool === 'edge') {
      const pts = find(d.chassis, 'outline')!.params.points;
      p?.edge.forEach((e, i) => { for (const m of [1, -1]) out.push(`<path class="aredgel ${st.sel?.k === 'edge' && st.sel.i === i ? 'on' : ''}" d="M${pts.slice(e.a, e.b + 1).map((v) => `${v[0]} ${m * v[1]}`).join('L')}"/>`); });
      pts.forEach((v, i) => out.push(dot(v[0], v[1], 'ept', `data-i="${i}"`, st.edgeFrom === i ? 'on' : '') + word(v, i + 1)));
    }
    // While drawing, nothing under the pointer is picked.
    if (tool === 'fill' && st.draw || tool === 'hand' && st.adding) out.push('<rect class="arcatch" x="-2000" y="-2000" width="4000" height="4000"/>');
    out.push(`<g id="arghost" pointer-events="none">${ghost()}</g></g>`);
    return out.join('');
  }

  // ---------------------------------------------------------- pointer
  const tol = (e: { altKey: boolean }) => (e.altKey ? 0 : 9 * q.px());
  // Follows the pointer until it is let go. move runs once it has gone more than a few pixels.
  function drag(e: PointerEvent, move: (x: number, y: number, ev: PointerEvent) => void, end: (moved: boolean, ev: PointerEvent) => void) {
    const [sx, sy] = [e.clientX, e.clientY];
    let moved = false;
    const mv = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 4) return;
      moved = true;
      const [x, y] = q.at(ev);
      move(x, y, ev);
    };
    const up = (ev: PointerEvent) => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); st.dots = false; if (!st.draw && !st.adding) st.pull = null; end(moved, ev); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    e.preventDefault();
  }
  const settle = (moved: boolean) => { if (moved) changed(); else show(); };
  // Moves one place with the magnets on.
  const place = (e: PointerEvent, set: (at: Spot) => void, skip: Parameters<typeof snapSpot>[5] = {}) => drag(e, (x, y, ev) => { st.dots = true; st.pull = snapSpot(q.design(), plan(), x, y, tol(ev), skip); set([...st.pull.at] as Spot); q.draw(); }, settle);

  function addShape(pts: Spot[], rect: boolean) {
    const d = q.design(), xs = pts.map((v) => v[0]), ys = pts.map((v) => v[1]);
    st.pts = []; st.pull = null;
    if (Math.max(...xs) - Math.min(...xs) < 1 || Math.max(...ys) - Math.min(...ys) < 1) return show();
    const p = own();
    if (p.shapes.length >= MAX.shapes) { q.toast(`A plate can have ${MAX.shapes} shapes.`, true); return; }
    let n = 1;
    while (p.shapes.some((s) => s.name === `Shape ${n}`)) n++;
    p.shapes.push({ ...newArea(d, `Shape ${n}`, st.fill), pts, rect, both: st.both });
    st.sel = { k: 'area', i: p.areas.length + p.shapes.length - 1 };
    st.draw = null;
    changed(); q.bar();
  }
  function addLine(a: Spot, b: Spot) {
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.5) return false;
    const d = q.design(), p = own();
    if (p.lines.length >= MAX.lines) { q.toast(`A plate can have ${MAX.lines} lines.`, true); return false; }
    // A line along or across the middle is its own other side.
    const mid = (Math.abs(a[1]) < 0.01 && Math.abs(b[1]) < 0.01) || (Math.abs(a[0] - b[0]) < 0.01 && Math.abs(a[1] + b[1]) < 0.01);
    p.lines.push({ a: [...a], b: [...b], w: lineW(d), h: st.h || plate(d), both: st.both && !mid });
    st.sel = { k: 'line', i: p.lines.length - 1 };
    changed();
    return true;
  }
  const rectOf = (a: Spot, b: Spot): Spot[] => [[...a], [b[0], a[1]], [...b], [a[0], b[1]]];
  function drawDown(e: PointerEvent, x: number, y: number) {
    const last = st.pts.at(-1) ?? null, at = () => [...st.pull!.at] as Spot;
    st.pull = snapSpot(q.design(), plan(), x, y, tol(e), { from: st.draw === 'line' ? last : null, first: st.draw === 'free' ? st.pts[0] : null });
    if (st.draw === 'free') {
      if (st.pts.length > 2 && Math.hypot(st.pull.at[0] - st.pts[0][0], st.pull.at[1] - st.pts[0][1]) < 6 * q.px()) return addShape(st.pts, false);
      if (st.pts.length < 60) st.pts.push(at());
      q.bar(); return reghost();
    }
    if (last) {
      if (st.draw === 'rect') return addShape(rectOf(last, at()), true);
      const next = at();
      if (addLine(last, next)) st.pts = [next];
      q.bar(); return reghost();
    }
    st.pts = [at()];
    q.bar(); reghost();
    drag(e, (mx, my, ev) => { st.pull = snapSpot(q.design(), plan(), mx, my, tol(ev), { from: st.draw === 'line' ? st.pts[0] : null }); reghost(); }, (moved) => {
      if (!moved || !st.pts.length || !st.pull) return;
      if (st.draw === 'rect') addShape(rectOf(st.pts[0], at()), true);
      else if (st.draw === 'line') { const a = st.pts[0], b = at(); st.pts = []; if (!addLine(a, b)) reghost(); q.bar(); }
    });
  }
  const nearest = (pts: Spot[], x: number, y: number, far: number, not = -1) => { let best = far, hit = -1; pts.forEach((v, i) => { const l = Math.hypot(v[0] - x, v[1] - y); if (i !== not && l < best) { best = l; hit = i; } }); return hit; };
  function prune(a: Area) {
    const h = a.hand!, used = [...new Set(h.lines.flatMap((l) => [l[0], l[1]]))].sort((x, y) => x - y), to = new Map(used.map((v, i) => [v, i]));
    h.pts = used.map((i) => h.pts[i]);
    const seen = new Set<string>();
    h.lines = h.lines.map((l): [number, number, number] => [to.get(l[0])!, to.get(l[1])!, l[2]]).filter((l) => { const key = `${Math.min(l[0], l[1])}-${Math.max(l[0], l[1])}`; if (l[0] === l[1] || seen.has(key)) return false; seen.add(key); return true; });
  }
  function handDown(e: PointerEvent, el: Acted | null, x: number, y: number): boolean {
    const p = plan(), k = p ? handArea(p) : -1, a = p ? areaAt(p, k) : null, info = q.info();
    if (!p || !a) return false;
    const h = a.hand, i = +(el?.dataset.i ?? -1);
    if (h && st.adding) {
      const my = a.mirror ? Math.abs(y) : y;
      // Only a place is kept until there is a line: a click taken back, or an undo in between, leaves nothing behind.
      const hit = nearest(h.pts, x, my, 8 * q.px()), s = hit >= 0 ? h.pts[hit] : snapSpot(q.design(), p, x, my, tol(e)).at, to: Point = [s[0], s[1]], from = st.from;
      st.from = to;
      if (!from || Math.hypot(from[0] - to[0], from[1] - to[1]) < 0.1) { q.draw(); return true; }
      if (h.pts.length + 2 > MAX.handPts || h.lines.length >= MAX.handLines) { q.toast('This area is full: it has as many lines as Frame can build.', true); return true; }
      const point = (v: Point) => { const k = nearest(h.pts, v[0], v[1], 0.03); return k >= 0 ? k : h.pts.push([v[0], v[1]]) - 1; }, m = point(from), n = point(to);
      if (m !== n && !h.lines.some((l) => (l[0] === m && l[1] === n) || (l[0] === n && l[1] === m))) { h.lines.push([m, n, a.line]); changed(); } else q.draw();
      return true;
    }
    const kind = el?.dataset.a;
    if (kind === 'cell' && info?.cells[i]) {
      const c = info.cells[i];
      if (h) {
        const ring = c.poly[0], mid = ring.reduce((s, v) => s + v[1], 0) / ring.length, m = a.mirror && mid < 0 ? -1 : 1;
        if (h.shut.length >= MAX.shut) q.toast(`An area can have ${MAX.shut} cells closed by hand.`, true);
        else h.shut.push(ring.map((v): Point => [r2(v[0]), r2(m * v[1])]));
      } else a.cells[c.id] = c.open ? 0 : 1;
      changed();
      return true;
    }
    if (h && kind === 'shut') { h.shut.splice(i, 1); changed(); return true; }
    if (h && kind === 'hline') { st.sel = { k: 'hline', i }; show(); return true; }
    if (h && kind === 'hpt') {
      const was = [...h.pts[i]] as Spot;
      drag(e, (mx, my, ev) => {
        const y2 = a.mirror ? Math.max(0, my) : my, other = ev.altKey ? -1 : nearest(h.pts, mx, y2, 7 * q.px(), i);
        st.dots = true;
        st.pull = other >= 0 ? { at: [h.pts[other][0], h.pts[other][1]], name: 'Join these points', on: true } : snapSpot(q.design(), p, mx, y2, tol(ev));
        h.pts[i] = [st.pull.at[0], st.pull.at[1]];
        q.draw();
      }, (moved) => {
        if (!moved) { h.pts[i] = was; return show(); }
        const other = nearest(h.pts, h.pts[i][0], h.pts[i][1], 0.03, i);
        if (other >= 0) { for (const l of h.lines) for (const n of [0, 1]) if (l[n] === i) l[n] = other; prune(a); st.sel = null; }
        changed();
      });
      return true;
    }
    return !el && !!st.sel && st.sel.k === 'hline' ? ((st.sel = null), show(), true) : false;
  }
  function down(e: PointerEvent): boolean {
    const d = q.design(), tool = q.tool();
    st.eat = false;
    if (!works(d)) return false;
    const target = e.target as Element;
    if (!target.closest?.('#topview')) return false;
    const [x, y] = q.at(e), el = target.closest<Acted>('[data-a]'), i = +(el?.dataset.i ?? 0), kind = el?.dataset.a;
    const did = (v: boolean) => { if (v) { st.eat = true; (document.activeElement as HTMLElement | null)?.blur?.(); } return v; };
    if (tool === 'fill' && st.draw) { drawDown(e, x, y); return did(true); }
    if (tool === 'hand') return did(handDown(e, el, x, y));
    if (tool === 'edge') {
      if (kind !== 'ept') return false;
      if (st.edgeFrom === null || st.edgeFrom === i) { st.edgeFrom = st.edgeFrom === i ? null : i; show(); return did(true); }
      const p = own(), a = Math.min(st.edgeFrom, i), b = Math.max(st.edgeFrom, i), f = fillOf(d).params;
      st.edgeFrom = null;
      if (p.edge.length >= MAX.stretches) { q.toast(`The edge can have ${MAX.stretches} parts.`, true); return did(true); }
      p.edge.push({ a, b, w: r2(f.outerRail + 1), h: Math.max(plate(d), f.outerH) });
      st.sel = { k: 'edge', i: p.edge.length - 1 };
      changed();
      return did(true);
    }
    const p = plan();
    if (!p) return false;
    const n = p.areas.length;
    if (kind === 'cutx') { removeArea(i + 1); return did(true); }
    if (kind === 'cut' || kind === 'vee') {
      const c = p.cuts[i], refs = cutRefs(d);
      drag(e, (mx, _my, ev) => {
        const at = cutPlaces(d, p);
        let v = Math.round(mx * 10) / 10;
        if (!ev.altKey) { let best = 6 * q.px(); for (const m of magnets(d)) if (Math.abs(m.x - mx) < best) { best = Math.abs(m.x - mx); v = m.x; st.pull = { at: [m.x, m.y], name: m.name, on: true }; } if (best === 6 * q.px()) st.pull = null; } else st.pull = null;
        if (kind === 'vee') { c.vee = r2(Math.abs(v - at[i].x) < 6 * q.px() ? 0 : Math.max(-100, Math.min(100, v - at[i].x))); }
        else c.off = r2(Math.min((at[i + 1]?.x ?? 1e4) - 0.5, Math.max((at[i - 1]?.x ?? -1e4) + 0.5, v)) - refs[c.from]);
        st.dots = true;
        q.draw();
      }, settle);
      return did(true);
    }
    if (kind === 'corner') { const s = p.shapes[curArea(p) - n]; place(e, (at) => moveCorner(s, i, at), { shape: curArea(p) - n }); return did(true); }
    if (kind === 'end' && st.sel?.k === 'line') { const l = p.lines[st.sel.i]; place(e, (at) => { l[i ? 'b' : 'a'] = at; }, { line: st.sel.i, from: i ? l.a : l.b }); return did(true); }
    if (target.closest('[data-drag]')) return false;
    // A line, a shape, or the area it is in; a line or a shape can be dragged along.
    const u = q.px(), sides = (both: boolean) => (both ? [1, -1] : [1]);
    for (let j = p.lines.length - 1; j >= 0; j--) {
      const l = p.lines[j], m = sides(l.both).find((v) => near([l.a[0], l.a[1]], [l.b[0], l.b[1]], x, v * y) < l.w / 2 + 3 * u);
      if (!m) continue;
      st.sel = { k: 'line', i: j };
      const a = [...l.a] as Spot, b = [...l.b] as Spot;
      drag(e, (mx, my) => { const dx = mx - x, dy = m * (my - y); l.a = [r2(a[0] + dx), r2(a[1] + dy)]; l.b = [r2(b[0] + dx), r2(b[1] + dy)]; q.draw(); }, settle);
      return did(true);
    }
    // The parts of the car keep their own click, but for the plate itself.
    const pick = target.closest<Acted>('[data-pick]')?.dataset.pick;
    if (pick && pick !== 'outline') return false;
    for (let j = p.shapes.length - 1; j >= 0; j--) {
      const s = p.shapes[j], m = sides(s.both).find((v) => inRing(s.pts as unknown as number[][], x, v * y));
      if (!m) continue;
      st.sel = { k: 'area', i: n + j };
      const was = s.pts.map((v) => [...v] as Spot);
      drag(e, (mx, my) => { s.pts = was.map((v) => [r2(v[0] + mx - x), r2(v[1] + m * (my - y))]); q.draw(); }, settle);
      return did(true);
    }
    if (!inRings([outlineRing(find(d.chassis, 'outline')!.params.points)], x, y)) return false;
    const c = cutPlaces(d, p), half = plateHalf(d);
    st.sel = { k: 'area', i: c.filter((v) => x > v.x + v.vee * Math.max(0, 1 - Math.abs(y) / half)).length };
    show();
    return did(true);
  }
  function hover(e: PointerEvent) {
    const d = q.design();
    if (!works(d) || e.buttons || !(q.tool() === 'fill' && st.draw) && !(q.tool() === 'hand' && st.adding)) return;
    const [x, y] = q.at(e), last = st.pts.at(-1) ?? null;
    if (q.tool() === 'hand') {
      const p = plan(), a = p && areaAt(p, handArea(p)), y2 = a?.mirror ? Math.abs(y) : y, at = a?.hand ? nearest(a.hand.pts, x, y2, 8 * q.px()) : -1;
      st.pull = at >= 0 ? { at: [...a!.hand!.pts[at]] as Spot, name: 'A point', on: true } : snapSpot(d, p, x, y2, tol(e));
    } else st.pull = snapSpot(d, plan(), x, y, tol(e), { from: st.draw === 'line' ? last : null, first: st.draw === 'free' ? st.pts[0] : null });
    reghost();
  }

  // ---------------------------------------------------------- keys and buttons
  function removeArea(i: number) {
    const p = own();
    if (!deleteArea(p, i)) return q.toast('A chassis always keeps one area. Make it open to leave it empty.', true);
    // Nothing stays chosen, so that pressing Delete again does not take the next one too.
    st.sel = null;
    changed();
  }
  function remove(kind: string, i: number) {
    const p = plan();
    if (!p) return;
    if (kind === 'area') return removeArea(i);
    if (kind === 'line') p.lines.splice(i, 1);
    if (kind === 'edge') p.edge.splice(i, 1);
    if (kind === 'hline') { const a = areaAt(p, handArea(p)); if (!a?.hand) return; a.hand.lines.splice(i, 1); prune(a); }
    st.sel = null;
    changed();
  }
  function key(e: KeyboardEvent): boolean {
    if (!works(q.design()) || (e.target as Element).matches?.('input, select, textarea') || document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return false;
    const tool = q.tool(), did = () => { e.preventDefault(); return true; };
    if (e.key === 'Escape') {
      if (st.pts.length) { st.pts = []; reghost(); q.bar(); return did(); }
      if (st.from !== null) { st.from = null; reghost(); return did(); }
      if (st.draw || st.adding || st.edgeFrom !== null) { reset(); show(); return did(); }
      if (st.sel) { st.sel = null; show(); return did(); }
      return false;
    }
    if (e.key === 'Enter' && tool === 'fill' && st.pts.length) {
      if ((e.target as Element).matches?.('button')) return false;
      if (st.draw === 'free' && st.pts.length > 2) addShape(st.pts, false); else { st.pts = []; reghost(); q.bar(); }
      return did();
    }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (tool === 'fill' && st.draw === 'free' && st.pts.length) { st.pts.pop(); reghost(); q.bar(); return did(); }
      const s = st.sel;
      if (!s || st.draw || (s.k === 'edge') !== (tool === 'edge') || (s.k === 'hline') !== (tool === 'hand')) return false;
      remove(s.k, s.i);
      return did();
    }
    return false;
  }
  const reset = () => Object.assign(st, { draw: null, pts: [], pull: null, adding: false, from: null, edgeFrom: null, dots: false });

  let waiting = false;
  const actions: Record<string, (el: Acted) => void> = {
    arlayout(el) {
      const d = q.design(), f = fillOf(d).params, id = el.dataset.v as LayoutId, was = JSON.stringify(f.areas), had = f.areas && !LAYOUTS.some(([v]) => JSON.stringify(layoutPlan(d, v)) === was);
      f.areas = layoutPlan(d, id);
      if (id === 'closed' || id === 'frame') f.style = id;
      // A plain closed plate has no edge of its own: with a higher one it is one closed area.
      if (id === 'closed' && f.outerH > plate(d) + 0.05) f.areas = planFromFill(d);
      st.sel = null; reset();
      if (had) q.toast('The new layout replaced what you changed. Undo brings it back.');
      changed(); q.bar();
    },
    spinefit() {
      const d = q.design(), was = spineOf(d), z = spineUsual(d);
      if (!was) return;
      fillOf(d).params.areas = spinePlan(d, { ...was, w: Math.max(was.w, spineLeast(d, was.thick)), high: Math.min(was.high || z.high, spineHighest(d)) });
      changed();
    },
    arsel(el) { const s = { k: el.dataset.k, i: +el.dataset.i } as Sel; st.sel = s; st.from = null; if (q.tool() === 'hand' && s?.k === 'area') { lastHand = s.i; st.adding = false; } show(); },
    ardel(el) { remove(el.dataset.k, +el.dataset.i); },
    ardivide() {
      const d = q.design(), p = own(), n = p.areas.length, cur = curArea(p), k = cur < n ? cur : cutPlaces(d, p).filter((c) => c.x < (spanOf(d, p, cur)[0] + spanOf(d, p, cur)[1]) / 2).length;
      if (Object.keys(p.areas[k].cells).length) q.toast('The cells you opened or closed there start again.');
      const to = divide(d, p, k); if (to < 0) return q.toast(`A plate can be divided ${MAX.cuts} times.`, true); st.sel = { k: 'area', i: to }; changed(); },
    ardraw(el) { reset(); st.draw = (el.dataset.v || null) as Draw; if (st.draw) st.sel = st.draw === 'line' ? null : st.sel; show(); },
    arfill(el) { st.fill = el.dataset.v as AreaFillKind; q.bar(); },
    arboth() { st.both = !st.both; q.bar(); reghost(); },
    arcells() { const p = plan(), a = p && areaAt(p, q.tool() === 'hand' ? handArea(p) : curArea(p)); if (a) { a.cells = {}; changed(); } },
    arcorner(el) { const p = plan(), s = p?.shapes[curArea(p) - p.areas.length]; if (s && s.pts.length > 3) { s.pts.splice(+el.dataset.i, 1); changed(); } },
    arfree() { const p = plan(), s = p?.shapes[curArea(p) - p.areas.length]; if (s) { s.rect = false; changed(); } },
    arlines() { const p = plan(), l = p && (p.lines[st.sel?.k === 'line' ? st.sel.i : 0] ?? p.lines[0]); if (l) { for (const v of p!.lines) { v.w = l.w; if (!v.rise && !l.rise) v.h = l.h; } changed(); } },
    arhand() {
      const p = plan(), info = q.info(), d = q.design(), k = p ? handArea(p) : -1, a = p && areaAt(p, k);
      if (!p || !a || !info?.free[k]) return;
      const shut = info.cells.filter((c) => c.k === k && !c.open && (!a.mirror || c.poly[0].some((v) => v[1] > 0.05))).map((c) => c.poly[0].map((v): Point => [v[0], v[1]]));
      a.hand = toHand(a, spanOf(d, p, k), plateHalf(d) + 0.5, info.free[k], shut);
      a.cells = {}; st.sel = null;
      if (shut.length > MAX.shut) q.toast(`Only the first ${MAX.shut} closed cells stay closed. Close the others by hand.`, true);
      if (a.hand.lines.length >= MAX.handLines || a.hand.pts.length >= MAX.handPts) q.toast('This lattice is so fine that not all of its lines fit. Use larger cells first.', true);
      changed();
    },
    arback() { const p = plan(), a = p && areaAt(p, handArea(p)); if (a) { a.hand = null; st.sel = null; st.adding = false; changed(); } },
    aradd() { st.adding = !st.adding; st.from = null; st.pull = null; st.sel = null; show(); },
    armid() {
      const p = plan(), a = p && areaAt(p, handArea(p)), h = a?.hand, l = st.sel?.k === 'hline' ? h?.lines[st.sel.i] : null;
      if (!h || !l || h.pts.length >= MAX.handPts) return;
      const [u, v] = [h.pts[l[0]], h.pts[l[1]]], m = h.pts.push([r2((u[0] + v[0]) / 2), r2((u[1] + v[1]) / 2)]) - 1;
      h.lines.push([m, l[1], l[2]]); l[1] = m;
      changed();
    },
    arwall() { const p = plan(), h = p && areaAt(p, handArea(p))?.hand, l = st.sel?.k === 'hline' ? h?.lines[st.sel.i] : null; if (h && l) { for (const v of h.lines) v[2] = l[2]; changed(); } },
    areaJoin() {
      const d = q.design(), info = q.info();
      if (!info || info.loose.length < 2) return;
      const p = own(), add = joinLines(info.loose, lineW(d), plate(d)), room = MAX.lines - p.lines.length;
      // Pressed again before the chassis was built: those lines are there already.
      const there = new Set(p.lines.map((l) => JSON.stringify([l.a, l.b])));
      if (add.every((l) => there.has(JSON.stringify([l.a, l.b])))) return;
      p.lines.push(...add.slice(0, room));
      if (add.length > room) q.toast(`A plate can have ${MAX.lines} lines, so not everything is joined.`, true);
      changed();
    },
    arrise(el) {
      const l = st.sel?.k === 'line' ? plan()?.lines[st.sel.i] : null, t = plate(q.design()), tries = +(el.dataset.tries ?? 0);
      if (!l) return;
      // Just drawn: what it touches is measured with the build that is running.
      if (!l.rise && (topOf(l.a) === undefined || topOf(l.b) === undefined) && tries < 40) {
        if (waiting && !tries) return;
        waiting = true;
        setTimeout(() => { const now = st.sel?.k === 'line' ? plan()?.lines[st.sel.i] : null; if (now === l) actions.arrise({ dataset: { tries: String(tries + 1) } } as unknown as Acted); else waiting = false; }, 75);
        return;
      }
      waiting = false;
      if (l.rise) { l.h = Math.min(20, endHeights(l, topsOf(st.sel!.i), t)[0]); l.rise = null; return changed(); }
      // It starts level with what it touches: at the end where something stands, or else where it was drawn from.
      const tops = topsOf(st.sel!.i), r = newRise(t), high = r2(Math.max(l.h, t + 3 * Math.min(1.6, Math.max(0.35, q.design().car.wheelbase / 84))));
      if (tops?.[0] == null && tops?.[1] != null) { l.h = t; r.h1 = tops[1]; r.under1 = 0; } else { l.h = tops?.[0] ?? high; r.under0 = tops?.[0] != null ? 0 : null; if (tops?.[1] != null) { r.h1 = tops[1]; r.under1 = 0; } }
      l.rise = r;
      changed();
    },
    arlevel(el) {
      const i = st.sel?.k === 'line' ? st.sel.i : -1, l = plan()?.lines[i], r = l?.rise, n = el.dataset.v === '1' ? 1 : 0, top = topsOf(i)?.[n], h = l ? endHeights(l, topsOf(i), plate(q.design()))[n] : 0;
      if (!l || !r) return;
      const key = n ? 'under1' : 'under0';
      if (r[key] === null && top != null) r[key] = 0;
      else { r[key] = null; if (n) r.h1 = h; else l.h = h; }
      changed();
    },
    arturn() {
      const l = st.sel?.k === 'line' ? plan()?.lines[st.sel.i] : null, r = l?.rise;
      if (!l || !r) return;
      [l.a, l.b] = [l.b, l.a]; [l.h, r.h1] = [r.h1, l.h]; [r.keep0, r.keep1] = [r.keep1, r.keep0]; [r.under0, r.under1] = [r.under1, r.under0];
      r.mid = r.mid.map(([at, h]): [number, number] => [r2(1 - at), h]).reverse();
      changed();
    },
    armidadd() {
      const i = st.sel?.k === 'line' ? st.sel.i : -1, l = plan()?.lines[i], r = l?.rise, t = plate(q.design());
      if (!l || !r || r.mid.length >= MAX.mid) return;
      // In the middle of the widest gap, a little above the slope, so that it shows.
      const [h0, h1] = endHeights(l, topsOf(i), t), all: [number, number][] = [[0, h0], ...r.mid, [1, h1]];
      let k = 1;
      for (let j = 2; j < all.length; j++) if (all[j][0] - all[j - 1][0] > all[k][0] - all[k - 1][0] + 1e-6) k = j;
      r.mid.splice(k - 1, 0, [Math.round(((all[k][0] + all[k - 1][0]) / 2) * 1000) / 1000, Math.min(HIGHEST, Math.round(((all[k][1] + all[k - 1][1]) / 2 + 0.5) * 10) / 10)]);
      changed();
    },
    armiddel(el) { const r = st.sel?.k === 'line' ? plan()?.lines[st.sel.i]?.rise : null; if (r) { r.mid.splice(+el.dataset.i, 1); changed(); } },
    areaThicken() {
      const p = plan(), min = q.design().printer.minWall;
      if (!p) return;
      for (const l of p.lines) l.w = Math.max(min, l.w);
      for (const a of allAreas(p)) { a.line = Math.max(min, a.line); for (const l of a.hand?.lines ?? []) l[2] = Math.max(min, l[2]); }
      changed();
    },
  };
  // Fields of these screens that are not plain settings of the design. true: handled.
  function field(el: HTMLInputElement): boolean {
    const p = plan();
    if (el.dataset.spine) {
      const d = q.design(), was = spineOf(d), k = el.dataset.spine as keyof SpineSizes, v = parseFloat(el.value.replace(',', '.')) * (q.inches() ? 25.4 : 1);
      if (was && Number.isFinite(v)) { fillOf(d).params.areas = spinePlan(d, { ...was, [k]: Math.min(+el.dataset.max!, Math.max(+el.dataset.min!, v)) }); changed(); } else q.panel();
      return true;
    }
    if (el.dataset.arname) {
      const at = el.dataset.arname.split('.'), a = p && (at[1] === 'shapes' ? p.shapes : p.areas)[+at[2]];
      if (a && el.value.trim() && el.value.trim() !== a.name) { a.name = el.value.trim().slice(0, 40); changed(); } else q.panel();
      return true;
    }
    if (el.dataset.armid) {
      const r = st.sel?.k === 'line' ? p?.lines[st.sel.i]?.rise : null, v = parseFloat(el.value.replace(',', '.')), m = r?.mid[+el.dataset.armid];
      if (r && m && Number.isFinite(v)) { m[0] = Math.min(0.99, Math.max(0.01, v / 100)); r.mid.sort((a, b) => a[0] - b[0]); changed(); } else q.panel();
      return true;
    }
    if (el.dataset.arsize) {
      const v = parseFloat(el.value.replace(',', '.')) * (q.inches() ? 25.4 : 1), d = q.design();
      if (Number.isFinite(v)) { if (el.dataset.arsize === 'w') st.w = Math.min(20, Math.max(d.printer.minWall, v)); else st.h = Math.min(20, Math.max(0.4, v)); }
      q.bar(); reghost();
      return true;
    }
    return false;
  }
  // After a setting was typed or picked, before it is kept.
  function after(path: string) {
    const d = q.design(), f = fillOf(d), key = path.startsWith(`f.${f.id}.`) ? path.slice(f.id.length + 3) : '';
    if (!key) return;
    if (!f.params.areas && f.params.style === 'closed' && (key === 'outerH' || key === 'outerRail')) { own(); return; }
    const p = f.params.areas, m = /^areas\.(areas|shapes|lines|edge)\.(\d+)\.(.+)$/.exec(key);
    if (!p || !m) return;
    const i = +m[2];
    if (m[1] === 'areas' || m[1] === 'shapes') {
      // Another pattern has other cells.
      if (/^(fill|pattern|cellL|cellW|angle|grad|fit|mirror|cross|length)$/.test(m[3])) p[m[1]][i].cells = {};
      const c = /^pts\.(\d+)\./.exec(m[3]);
      if (c && m[1] === 'shapes') moveCorner(p.shapes[i], +c[1], p.shapes[i].pts[+c[1]].slice(0, 2) as unknown as Spot);
    }
    if (m[1] === 'lines' && m[3] === 'rise.curve') { const l = p.lines[i]; if (l.rise?.curve === 'own' && !l.rise.mid.length) { const [a, b] = endHeights(l, topsOf(i), plate(d)); l.rise.mid = [[0.5, Math.round(((a + b) / 2 + 0.5) * 10) / 10]]; } }
    // A place typed no longer holds on to a magnet.
    if (m[1] === 'lines' && /^[ab]\./.test(m[3])) p.lines[i][m[3][0] as 'a' | 'b'].length = 2;
    if (m[1] === 'edge') { const e = p.edge[i], last = find(d.chassis, 'outline')!.params.points.length - 1; if (e.a >= e.b) { if (m[3] === 'a') e.b = Math.min(last, e.a + 1); else e.a = Math.max(0, e.b - 1); } }
  }
  const text = (d: Design) => { const p = areasOf(d); return p ? [...new Set(allAreas(p).map((a) => FILL_NAMES[a.fill].toLowerCase()))].join(' + ') + (p.lines.length ? ` · ${p.lines.length} line${p.lines.length > 1 ? 's' : ''}` : '') : ''; };
  return { fillPanel, handPanel, edgePanel, bar, overlay, down, hover, key, field, after, actions, reset, text, leave: () => { if (st.pull && !st.pts.length) { st.pull = null; reghost(); } }, eaten: () => { const v = st.eat; st.eat = false; return v; }, clear: () => { st.sel = null; lastHand = -1; reset(); },
    // Undo or redo: what was half drawn may no longer fit the design.
    undone: () => { Object.assign(st, { pts: [], from: null, edgeFrom: null, pull: null, dots: false }); } };
}
