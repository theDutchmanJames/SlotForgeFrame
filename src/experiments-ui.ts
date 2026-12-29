// The Experiments menu: the flex test, and the chassis whose middle moves. Their panels, what they draw over the top view,
// and how the chassis stands in 3D while they are open.
import FlexWorker from './flex.worker.ts?worker&inline';
import { find, on, guideOf, partsLayout, heights, type Built, type BuiltMesh, type Design, type Feature } from './model.ts';
import { centreBlocked, centreOf, centreTurn, flexAsk, joinMeshes, neckHalf, postsOffCentre, railMost, turnMesh, type CentreInfo, type CentreParams, type FlexPart } from './centre.ts';
import { STRIP, fromStrip, stiffnessOf, type FlexAsk, type FlexResult } from './flex.ts';
import { MATERIALS } from './components.ts';

type Html = (...a: any[]) => string;
type BuiltMore = Built & { print: { chassis: BuiltMesh }; centre?: CentreInfo | null; flex?: BuiltMesh | null; poses?: { front: BuiltMesh; rear: BuiltMesh; rails: BuiltMesh } | null; extras?: { name: string; mesh: BuiltMesh; part?: string; show?: boolean }[] };
export interface ExperimentsDeps {
  design(): Design; built(): BuiltMore | null; busy(): boolean; failed(): boolean; rear(): boolean; tool(): string;
  commit(): void; panel(): void; view(): void; sync(): void; toast(text: string, bad?: boolean): void;
  save(name: string, mesh: { positions: Float32Array; indices: Uint32Array }): void;
  open(tool: string): void;
  inches(): boolean;
  name(): string;
  esc(v: unknown): string; f1(v: number): string; f2(v: number): string; num: Html; S: Html; head: Html; about: Html; kv: Html; tilesOf: Html; P(f: Feature, key: string): string;
}
type Acted = HTMLElement & { dataset: Record<string, string> };
type Field = HTMLInputElement;
interface Kept { name: string; twist: number; bend: number; part: FlexPart }
const STORE = 'slotforge-frame-flex';

export function createExperimentsUI(D: ExperimentsDeps) {
  const saved = (() => { try { return JSON.parse(localStorage.getItem(STORE) ?? '{}'); } catch { return {}; } })() ?? {};
  const good = (v: unknown, lo: number, hi: number, def: number) => (typeof v === 'number' && v >= lo && v <= hi ? v : def);
  const keep = {
    E: Object.fromEntries(Object.keys(MATERIALS).map((m) => [m, good(saved.E?.[m], 50, 30000, stiffnessOf(m))])) as Record<string, number>,
    weight: { small: good(saved.weight?.small, 1, 500, 25), big: good(saved.weight?.big, 1, 500, 60) },
    kept: (saved.kept && Number.isFinite(saved.kept.twist) && Number.isFinite(saved.kept.bend) ? { name: String(saved.kept.name ?? '').slice(0, 80), twist: saved.kept.twist, bend: saved.kept.bend, part: ['inner', 'outer'].includes(saved.kept.part) ? saved.kept.part : 'whole' } : null) as Kept | null,
  };
  const store = () => { try { localStorage.setItem(STORE, JSON.stringify(keep)); } catch { /* only kept while the app runs */ } };
  const strip = { thick: STRIP.thick, grams: 20, sag: 0 };
  const flex = { part: 'outer' as 'inner' | 'outer', result: null as FlexResult | null, fine: false, error: null as string | null, busy: false, of: null as BuiltMore | null, key: '', bent: false, image: '' };
  let pos = 0; // how far the moving centre stands from level: -1 all the way down, 1 all the way up (or twisted left and right)
  const big = (d: Design) => (d.scale === '1/24' ? 'big' : 'small');
  const Eof = (d: Design) => keep.E[d.printer.material] ?? stiffnessOf(d.printer.material);
  const partNow = (): FlexPart => (D.built()?.centre?.kind === 'across' ? flex.part : 'whole');

  // ------------------------------------------------------------ the flex test
  let worker: Worker | null = null, job = 0;
  function stop() { if (flex.busy) { worker?.terminate(); worker = null; } job++; flex.busy = false; }
  // Asked for whenever its panel is drawn; works only when the chassis, the part or the material is another one.
  function want() {
    const d = D.design(), b = D.built();
    if (!b || D.failed() || d.onePiece || d.chassis.imported) { stop(); Object.assign(flex, { result: null, error: null, of: null, key: '', fine: false }); return; }
    if (D.busy()) return;
    const key = `${partNow()} ${Eof(d)}`;
    if (flex.of === b && flex.key === key) return;
    stop();
    Object.assign(flex, { of: b, key, result: null, error: null, busy: true, fine: false });
    const id = job, coarse = Math.max(1, d.scale === '1/43' ? 1.5 : d.scale === '1/64' ? 1 : 2);
    worker ??= new FlexWorker();
    let ask: FlexAsk;
    try { ask = flexAsk(d, b, partNow(), Eof(d), coarse); } catch (e) { Object.assign(flex, { busy: false, result: null, error: (e as Error).message }); return; }
    worker.onmessage = ({ data }: MessageEvent<{ id: number; value?: FlexResult; error?: string }>) => {
      if (Math.floor(data.id) !== job) return;
      flex.fine = data.id !== job;
      flex.busy = !flex.fine && !data.error;
      if (data.error) Object.assign(flex, { result: null, error: data.error });
      else { flex.result = data.value!; flex.image = picture(data.value!); }
      show();
    };
    worker.onerror = () => { if (id !== job) return; Object.assign(flex, { busy: false, result: null, error: 'The flex test stopped. Change something and it starts again.' }); show(); };
    worker.postMessage({ id, ask });
    worker.postMessage({ id: id + 0.5, ask: { ...ask, size: coarse / 2 } });
  }
  function show() {
    if (D.tool() !== 'flex') return;
    const el = document.querySelector('#flexres');
    if (el) el.innerHTML = results();
    D.view(); D.sync();
  }
  // The bending as a picture: clear where it hardly bends, over yellow to red where it bends most.
  function picture({ map: m }: FlexResult) {
    const c = document.createElement('canvas'), all = [...m.heat].filter((v) => v > 0).sort((a, b) => a - b), top = all[Math.floor(all.length * 0.97)] || 1;
    c.width = m.nx; c.height = m.ny;
    const g = c.getContext('2d')!, im = g.createImageData(m.nx, m.ny);
    for (let i = 0; i < m.nx; i++) for (let j = 0; j < m.ny; j++) {
      const h = m.heat[i * m.ny + j], v = h < 0 ? -1 : Math.min(1, Math.sqrt(h / top)), k = 4 * (j * m.nx + i);
      if (v < 0) continue;
      const q = v < 0.5 ? [70 + 370 * v, 130 + 130 * v, 200 - 300 * v] : [255, 195 - 330 * (v - 0.5), 50 - 40 * (v - 0.5)];
      im.data.set([q[0], q[1], q[2], 90 + 150 * v], k);
    }
    g.putImageData(im, 0, 0);
    return c.toDataURL();
  }
  const much = (v: number) => (v >= 100 ? String(Math.round(v)) : v >= 10 ? D.f1(v) : D.f2(v));
  // How far the front twists when all the weight on it sits on one wheel, in degrees.
  function leans(d: Design, twist: number) {
    const w = partsLayout(d).wheels.filter((q) => q.x < d.car.wheelbase / 2), arm = w.length ? Math.max(...w.map((q) => Math.abs(q.y))) : 25;
    return (keep.weight[big(d)] * 0.00981 * arm) / twist;
  }
  const current = () => !!flex.result && flex.of === D.built() && !D.busy() && !D.failed() && flex.key === `${partNow()} ${Eof(D.design())}`;
  function results() {
    const d = D.design(), r = flex.result, k = keep.kept, part = partNow(), c = D.built()?.centre;
    if (D.failed()) return '<div class="note warn">This chassis cannot be built yet, so there is nothing to test.</div>';
    if (flex.error) return `<div class="note warn">${D.esc(flex.error)}</div>`;
    if (!r || !current()) return `<div class="hint">${D.busy() ? 'The chassis is being built…' : 'Working it out…'}</div>`;
    const cmp = (now: number, was: number) => { const p = Math.round((now / was - 1) * 100); return Math.abs(p) < 1 ? 'the same' : p > 0 ? `${p} % stiffer` : `${-p} % softer`; };
    const turn = leans(d, r.twist), stopAt = c?.kind === 'twist' ? centreOf(d)?.twTurn : undefined, same = k && k.part === part;
    return `<div class="flexnums"><div><b>${much(r.twist)}</b><span>Twist, Nmm per degree</span>${same ? `<i>${cmp(r.twist, k.twist)}</i>` : ''}</div><div><b>${much(r.bend)}</b><span>Bend, grams per mm</span>${same ? `<i>${cmp(r.bend, k.bend)}</i>` : ''}</div></div>
      ${part === 'whole' ? `<div class="hint">With ${D.f1(keep.weight[big(d)])} g on one front wheel, the front twists <b>${stopAt && turn > stopAt ? `${D.f1(stopAt)}°, to its stop` : `${turn < 0.1 ? 'less than 0.1' : D.f1(turn)}°`}</b>.</div>` : ''}
      ${k ? `<div class="hint">Compared with <b>${D.esc(k.name)}</b>${same ? '' : k.part === 'whole' ? ', which was tested whole: that says nothing about one part' : ', another part'}: ${much(k.twist)} and ${much(k.bend)}.</div>` : ''}
      <div class="hint">${flex.fine ? 'Higher is stiffer.' : 'A first number; the exact one follows…'}</div>
      <div class="row"><button class="btn sm ghost" data-act="exp" data-do="keep" ${flex.fine ? '' : 'disabled'}>Keep this one to compare</button>${k ? '<button class="btn sm quiet" data-act="exp" data-do="unkeep">Forget it</button>' : ''}</div>`;
  }
  function flexPanel(d: Design) {
    const top = D.head('Experiments', 'Flex test', 'How much the chassis twists and bends. Twist helps in the corner, bend coming out of it. For comparing one chassis with the next.');
    if (d.onePiece || d.chassis.imported) return top + `<div class="note">${d.onePiece ? 'Not for a one-piece chassis yet.' : 'Not for a chassis from an STL.'}</div>`;
    want();
    const c = D.built()?.centre, sw = (list: [string, string][], now: string, act: string) => `<div class="seg olcorner" role="group">${list.map(([v, l]) => `<button class="${v === now ? 'on' : ''}" data-act="exp" data-do="${act}" data-v="${v}" aria-pressed="${v === now}">${l}</button>`).join('')}</div>`, E = Eof(d), own = fromStrip(strip.grams, strip.sag, strip.thick), mat = MATERIALS[d.printer.material].name;
    return top + D.S('res', 'Result', '', `${c?.kind === 'across' ? sw([['outer', 'Outer part'], ['inner', 'Inner part']], flex.part, 'part') + '<div class="hint">The two parts turn on their pins, so each is tested by itself.</div>' : ''}
      <div id="flexres" aria-live="polite">${results()}</div>
      ${on(find(d.chassis, 'frontEnd')) || on(find(d.chassis, 'split')) ? '<div class="note warn">This chassis is made of two parts joined together. The test takes them as one piece, so the real one is softer.</div>' : ''}
      <div class="flexbar"><span>bends least</span><i></i><span>most</span></div>
      <label class="chk"><input type="checkbox" data-exp="bent" ${flex.bent ? 'checked' : ''}>Show it twisted in 3D, far more than it is</label>`, { open: true }) +
      D.S('mat', 'Weight and material', `${D.f1(keep.weight[big(d)])} g · ${mat} ${Math.round(E)}`, `<div class="g2"><label class="f">Weight on the front wheels<span class="num"><input data-exp="weight" value="${D.f1(keep.weight[big(d)])}" inputmode="decimal"><small>g</small></span></label>
        <label class="f">Stiffness of ${D.esc(mat)}<span class="num"><input data-exp="E" value="${Math.round(E)}" inputmode="decimal"><small>N/mm²</small></span></label></div>
        <div class="hint">Put the car's front wheels on a scale, with the rear ones as high. Both are kept in the app, for all your designs.</div>
        ${Math.round(E) !== stiffnessOf(d.printer.material) ? `<div class="row"><button class="btn sm ghost" data-act="exp" data-do="usual">Back to the usual ${stiffnessOf(d.printer.material)}</button></div>` : ''}`) +
      D.S('strip', 'Measure your own plastic', own ? `${Math.round(own)} N/mm²` : '', `<div class="hint">Print this strip of ${STRIP.length} × ${STRIP.width} × ${STRIP.thick} mm, lying flat. Clamp it on the edge of a table with ${STRIP.out} mm sticking out, hang a weight at its tip, and measure how much lower the tip gets.</div>
        <div class="row"><button class="btn sm ghost" data-act="exp" data-do="strip">Save the strip as STL</button></div>
        <div class="g2"><label class="f">Thickness, measured<span class="num"><input data-exp="thick" value="${D.f2(strip.thick)}" inputmode="decimal"><small>mm</small></span></label><label class="f">Weight<span class="num"><input data-exp="grams" value="${D.f1(strip.grams)}" inputmode="decimal"><small>g</small></span></label><label class="f">The tip sinks<span class="num"><input data-exp="sag" value="${strip.sag ? D.f2(strip.sag) : ''}" inputmode="decimal"><small>mm</small></span></label></div>
        ${own ? (own >= 50 && own <= 30000 ? `<div class="row"><button class="btn sm" data-act="exp" data-do="useown">Use ${Math.round(own)} N/mm² for ${D.esc(mat)}</button></div>` : '<div class="note warn">That is not a plastic: check the numbers.</div>') : ''}`) +
      D.about('<div class="note"><b>Twist</b>: the chassis is held at its pod mounts, and the front axle mounts are pushed one up, one down. <b>Bend</b>: it is held at the pod mounts and the front axle, and pressed halfway between.</div>',
        '<div class="note">It is a calculation, not a measurement. A real print is weaker across its lines and layers, and the pod stiffens the rear more than Frame knows. Use it to see which of two chassis is stiffer, and where one bends.</div>');
  }

  // ------------------------------------------------------------ the moving centre
  const upNow = (p: CentreParams) => (pos >= 0 ? pos * p.cRise : pos * p.cDrop);
  function centrePanel(d: Design) {
    const f = find(d.chassis, 'centre'), top = D.head('Experiments', 'Moving centre', 'Lets the front of the car roll or lift while the guide stays in the slot.');
    if (d.onePiece || !f) return top + '<div class="note">Not for a one-piece chassis: its motor sits in the plate.</div>';
    const p = f.params as CentreParams, now = on(f) ? p.cKind : 'off', across = p.cKind === 'across', why = on(f) ? centreBlocked(d) : [], n = D.num, P = (k: string) => D.P(f, k), c = why.length ? null : D.built()?.centre ?? null;
    const pick = D.tilesOf([
      ['off', 'Off', '<rect x="4" y="7" width="26" height="10" rx="2"/>'],
      ['across', 'In two parts', '<path d="M3 5h28v14H3M3 9h20v6H3"/><circle cx="26" cy="7" r="1.4"/><circle cx="26" cy="17" r="1.4"/>'],
      ['twist', 'Twisting', '<path d="M3 5h9v14H3zM22 5h9v14h-9zM12 9h10M12 15h10M8 12h18"/>'],
    ], now, 'centre');
    if (now === 'off') return top + pick + `<div class="note"><b>In two parts</b>: the guide, the motor and the rear wheels on an inner part; the front wheels and the body on an outer one. Two short pins join them, so the guide can drop when the nose lifts. The iso-fulcrum of the 1960s.</div><div class="note"><b>Twisting</b>: one print, cut across on two thin rails, with a pin along the middle. The front can roll while the rear stays flat.</div>`;
    return top + pick + why.map((w) => `<div class="note warn">${D.esc(w)}</div>`).join('') + D.S('move', 'How it moves', across ? `up ${D.f2(p.cRise)} · down ${D.f2(p.cDrop)}` : `${D.f1(p.twTurn)}° each way`, `
      <div id="centrebox">${c ? drawing(d, c) : ''}</div>
      ${c ? `<div class="centreslide"><span>${across ? 'guide down' : 'one way'}</span><input type="range" min="-1" max="1" step="0.05" value="${pos}" data-exp="pos" aria-label="${across ? 'How far the guide is down or up' : 'How far the front is twisted'}"><span>${across ? 'up' : 'other'}</span></div><div class="hint">It moves in 3D too.</div>` : ''}
      <div class="g2">${across ? n('The guide drops, at most', P('cDrop'), 'mm', { min: 0, max: 15 }) + n('The guide rises, at most', P('cRise'), 'mm', { min: 0.1, max: 5 }) : n('Twists each way, at most', P('twTurn'), '°', { min: 0.5, max: 15 })}</div>
      ${across ? '' : `<div class="hint">These rails take up to ${D.f1(railMost(p, find(d.chassis, 'outline')!.params.thickness, c?.cut ? c.cut[1] - c.cut[0] : p.cutL))}° before they bend too far.</div>`}`, { open: true }) + (across
      ? D.S('parts', 'The two parts', `nose ${D.f2(p.cNeck)} · gap ${D.f2(p.cGap)}`, `<div class="g2">${n('Inner part, width at the nose', P('cNeck'), 'mm', { min: 6 })}${n('Its edge round the pod', P('cEdge'), 'mm', { min: 2, max: 12 })}${n('Gap between the parts', P('cGap'), 'mm', { min: 0.3, max: 3 })}</div>
        ${2 * neckHalf(d) < p.cNeck - 0.1 ? `<div class="hint">The nose gets ${D.f1(2 * neckHalf(d))} mm: no more fits between the front axle mounts.</div>` : ''}
        <label class="f">The tail goes with</label><div class="seg olcorner" role="group">${([['auto', c?.tail ? `Best: ${c.tail}` : 'Best'], ['inner', 'Inner part'], ['outer', 'Outer part']]).map(([v, l]) => `<button class="${p.cTail === v ? 'on' : ''}" data-act="exp" data-do="tail" data-v="${v}" aria-pressed="${p.cTail === v}">${l}</button>`).join('')}</div>`) +
        D.S('pins', 'Pins and stop', `Ø${D.f2(p.cPin)}${c ? ` at ${D.f1(D.rear() ? d.car.wheelbase - c.x : c.x)}` : ''}`, `<div class="seg olcorner" role="group" aria-label="Where the pins go">${[['auto', 'Best place'], ['own', 'My own place']].map(([v, l]) => `<button class="${(p.pinX > 0) === (v === 'own') ? 'on' : ''}" data-act="exp" data-do="pins" data-v="${v}" aria-pressed="${(p.pinX > 0) === (v === 'own')}">${l}</button>`).join('')}</div><div class="g2">${p.pinX > 0 ? n('Pins, from front axle', P('pinX'), 'mm', { ax: true }) : ''}${n('Pin diameter', P('cPin'), 'mm', { min: 0.8, max: 4 })}${n('Stop bar, from front axle', P('barX'), 'mm', { ax: true })}${n('Its screw', P('cScrew'), 'mm', { min: 1, max: 4 })}</div>
        <div class="hint">The bar sets how far the guide rises, the head of its screw how far it drops.</div>`)
      : D.S('rails', 'Rails and pin', `${D.f2(p.twRail)} × ${D.f2(p.twThick)} · cut ${D.f2(p.cutL)}`, `<div class="g2">${n('Length of the cut', P('cutL'), 'mm', { min: 6 })}${n('Rails, from the middle', P('twAt'), 'mm', { min: 4 })}${n('Rail width', P('twRail'), 'mm', { min: 0.8 })}${n('Rail thickness', P('twThick'), 'mm', { min: 0.4 })}${n('Pin diameter', P('cPin'), 'mm', { min: 0.8, max: 4 })}</div>
        <div class="hint">Closer together and longer: it twists more easily. The flex test shows how much.</div>`)) + `
      <div class="row"><button class="btn sm ghost" data-act="centremounts">Move the body mounts out</button><button class="btn sm ghost" data-act="exp" data-do="flex">Flex test</button></div>` +
      D.S('need', 'What you need', '', D.kv(across
        ? [['Steel pins', c?.pins ? `2, Ø${D.f2(p.cPin)} × ${D.f1(c.pins)} mm` : '2'], ['Screw', `M${D.f2(p.cScrew)}${c?.screw ? `, ${D.f1(Math.floor(c.screw.long * 10) / 10)} mm at most` : ''}`], ...(c?.screw ? [['To lock it', `M${D.f2(p.cScrew)}, ${D.f1(Math.floor(c.screw.lock * 10) / 10)} mm at most`]] : []), ['Prints', 'outer part, inner part, lock block']]
        : [['Steel pin', c?.pins ? `1, Ø${D.f2(p.cPin)} × ${Math.round(c.pins)} mm` : '1'], ['Prints', 'the chassis, in one piece']]) + (across ? `<div class="hint">Lay the inner part in the outer one, push the pins in from the sides, and put the screw down through the bar until its head is ${D.f1(c?.screw?.gap ?? p.cDrop)} mm above it: that is what lets the guide drop. To lock it, slide the lock block under the bar and use the shorter screw, tight: the long one would come out underneath. Lengths are without the head.</div>` : '<div class="hint">Take the pod out and push the pin in from behind, through the three blocks.</div>')) +
      D.about(across ? '<div class="note">When the nose lifts under power, the guide drops and stays in the slot. Such cars run best on fast, flowing tracks: on tight ones they do not recover once they start to tip.</div>' : '<div class="note">The front rolls with a bump or in a corner, while the motor and the rear wheels stay flat. Print it in PETG or nylon: PLA rails break sooner.</div>',
        `<div class="note">All body mounts have to be on ${across ? 'the outer part' : 'firm plate, clear of the tongue'}: Frame moves them when you switch this on. <b>Export › Chassis STL</b> writes ${across ? 'each part as a file of its own' : 'it in one file'}.</div>`);
  }
  const r2 = (v: number) => Math.round(v * 100) / 100;
  // The car from the side with its two parts, or from behind with the front twisted.
  function drawing(d: Design, c: CentreInfo) {
    const p = find(d.chassis, 'centre')!.params, z0 = d.car.clearance, t = find(d.chassis, 'outline')!.params.thickness, wb = d.car.wheelbase, L = partsLayout(d), h = heights(d), g = find(d.chassis, 'guide')!.params;
    const box = (x0: number, a: number, x1: number, b: number, cls: string) => `<rect class="${cls}" x="${r2(x0)}" y="${r2(-b)}" width="${r2(x1 - x0)}" height="${r2(b - a)}"/>`;
    if (c.kind === 'twist') {
      const w = Math.max(...L.wheels.map((q) => Math.abs(q.y) + q.w / 2)) + 4, half = Math.max(...find(d.chassis, 'outline')!.params.points.map((q) => q[1])), a = r2(pos * p.twTurn);
      return `<svg class="ridesvg" viewBox="${r2(-w)} -20 ${r2(2 * w)} 26" role="img" aria-label="From behind: the front twisted ${Math.abs(a)} degrees">${box(-w, -6, w, 0, 'rtrack')}${box(-half, z0, half, z0 + t, 'rpod')}<g transform="rotate(${a} 0 ${r2(-c.z)})">${box(-half * 0.8, z0, half * 0.8, z0 + t, 'rplate')}${box(-half * 0.8, z0 + t, -half * 0.8 + 3, z0 + 9, 'rmount')}${box(half * 0.8 - 3, z0 + t, half * 0.8, z0 + 9, 'rmount')}</g><circle class="raxle" cx="0" cy="${r2(-c.z)}" r="1.2"/><text x="${r2(-w + 3)}" y="-14">${D.f1(Math.abs(pos * p.twTurn))}°</text></svg>`;
    }
    const up = upNow(p), q = centreTurn(d, c, up), pts = find(d.chassis, 'outline')!.params.points, x0 = Math.min(...pts.map((v) => v[0])), x1 = Math.max(...pts.map((v) => v[0])), depth = guideOf(d, g.guide)?.depth ?? 6, m = L.motor, back = c.tail === 'inner', end = wb - d.car.rear.tyreD / 2 - 3;
    const s = [[0, h.frontAxle + z0, d.car.front.tyreD], [wb, h.axle + z0, d.car.rear.tyreD]].map(([x, z, D0]) => `<circle class="rtyre" cx="${r2(x)}" cy="${r2(-D0 / 2)}" r="${r2(D0 / 2)}"/><circle class="raxle" cx="${r2(x)}" cy="${r2(-z)}" r="1.3"/>`).join('');
    const inner = box(g.along - 5, z0, back ? x1 : wb + 6, z0 + t, 'rarm') + box(m.x - m.length / 2, m.z - m.height / 2, m.x + m.length / 2, m.z + m.height / 2, 'rmotor') + box(g.along - 11, z0 - 1.5 - depth, g.along + 9, z0 - 1.5, 'rguide') + box(g.along - 3, z0 - 1.5, g.along + 3, z0 + t + g.bossH, 'rarm');
    const outer = box(x0, z0, back ? end : x1, z0 + t, 'rplate') + box(-2.4, z0 + t, 2.4, z0 + h.frontAxle + 2, 'rmount') + box(p.barX - 2.5, z0 + t, p.barX + 2.5, z0 + t + 3, 'rplate');
    return `<svg class="ridesvg" viewBox="${r2(Math.min(x0, g.along - 11) - 6)} ${r2(-d.car.rear.tyreD - 5)} ${r2(x1 - Math.min(x0, g.along - 11) + 16)} ${r2(d.car.rear.tyreD + 14)}" role="img" aria-label="From the side: the guide ${D.f1(Math.abs(up))} mm ${up < 0 ? 'down' : 'up'}">${box(x0 - 30, -11, x1 + 30, 0, 'rtrack')}${s}<g transform="rotate(${r2(q.inner)} ${r2(wb)} ${r2(-z0 - h.axle)})">${inner}</g><g transform="rotate(${r2(q.outer)} 0 ${r2(-z0 - h.frontAxle)})" opacity=".85">${outer}</g><text x="${r2(g.along - 6)}" y="${r2(-d.car.rear.tyreD - 0.5)}">guide ${D.f1(Math.abs(up))} mm ${up < -0.04 ? 'down' : up > 0.04 ? 'up' : 'level'}</text></svg>`;
  }

  // ------------------------------------------------------------ 3D
  // How chassis and pod stand while one of these tools is open; null: as built.
  function posed(): { chassis: BuiltMesh; pod: BuiltMesh | null; guide?: number } | null {
    const d = D.design(), b = D.built();
    if (!b?.chassis || D.busy()) return null;
    if (D.tool() === 'flex') {
      const m = flex.result?.map;
      if (!flex.bent || !m || !current()) return null;
      let most = 1e-9;
      for (const v of m.lift) most = Math.max(most, Math.abs(v));
      const src = partNow() === 'inner' ? b.extras!.find((e) => e.name === 'moving centre')!.mesh : b.print.chassis, by = 7 / most, P = Float32Array.from(src.positions);
      const at = (x: number, y: number) => {
        const u = Math.min(m.nx - 1e-6, Math.max(0, (x - m.x0) / m.size)), v = Math.min(m.ny - 1e-6, Math.max(0, (y - m.y0) / m.size)), i = Math.floor(u), j = Math.floor(v), s = u - i, w = v - j, L = (a: number, e: number) => m.lift[a * (m.ny + 1) + e];
        return (L(i, j) * (1 - s) + L(i + 1, j) * s) * (1 - w) + (L(i, j + 1) * (1 - s) + L(i + 1, j + 1) * s) * w;
      };
      for (let k = 0; k < P.length; k += 3) P[k + 2] += by * at(P[k], P[k + 1]);
      return { chassis: { positions: P, indices: src.indices }, pod: b.pod ?? null };
    }
    const c = b.centre, p = centreOf(d);
    if (D.tool() !== 'centre' || !c || !p || c.kind !== p.cKind || Math.abs(pos) < 0.01) return null;
    const more = (b.extras ?? []).filter((e) => e.part === 'chassis' && e.name !== 'moving centre' && e.show), front = more.filter((e) => e.name === 'guide spacer').map((e) => e.mesh), rest = more.filter((e) => e.name !== 'guide spacer').map((e) => e.mesh);
    if (c.kind === 'twist') {
      if (!b.poses || !c.cut) return null;
      const [c0, c1] = c.cut, a = (pos * p.twTurn * Math.PI) / 180, twist = (m: { positions: ArrayLike<number>; indices: ArrayLike<number> }, all: boolean) => {
        const P = Float32Array.from(m.positions);
        for (let k = 0; k < P.length; k += 3) { const q = a * (all ? 1 : Math.min(1, Math.max(0, (c1 - P[k]) / (c1 - c0)))), y = P[k + 1], z = P[k + 2] - c.z; P[k + 1] = y * Math.cos(q) - z * Math.sin(q); P[k + 2] = c.z + y * Math.sin(q) + z * Math.cos(q); }
        return { positions: P, indices: m.indices };
      };
      return { chassis: joinMeshes([twist(joinMeshes([b.poses.front, ...front]), true), twist(b.poses.rails, false), b.poses.rear, ...rest]), pod: b.pod ?? null };
    }
    const inner = b.extras?.find((e) => e.name === 'moving centre')?.mesh;
    if (!inner) return null;
    const q = centreTurn(d, c, upNow(p)), h = heights(d), z0 = d.car.clearance, turnIn = <T extends BuiltMesh>(m: T) => turnMesh(m, d.car.wheelbase, z0 + h.axle, q.inner), turnOut = <T extends BuiltMesh>(m: T) => turnMesh(m, 0, z0 + h.frontAxle, q.outer);
    return { chassis: joinMeshes([turnOut(b.print.chassis), ...rest.map(turnOut), turnIn(inner), ...front.map(turnIn)]), pod: b.pod ? turnIn(b.pod) : null, guide: upNow(p) };
  }

  return {
    panels: { flex: flexPanel, centre: centrePanel }, posed,
    // Something the 3D view has to follow: another tool, or the slider.
    pose: () => (D.tool() === 'centre' ? `c${pos}` : D.tool() === 'flex' && flex.bent ? 'f' : ''),
    // Over the top view, in the drawing's own millimetres.
    over() { const m = flex.result?.map; return D.tool() === 'flex' && m && current() ? `<image pointer-events="none" href="${flex.image}" x="${r2(m.x0)}" y="${r2(m.y0)}" width="${r2(m.nx * m.size)}" height="${r2(m.ny * m.size)}" preserveAspectRatio="none"/>` : ''; },
    describe: (p: CentreParams) => (p.cKind === 'across' ? `in two parts · guide down ${D.f2(p.cDrop)}` : `twisting · ${D.f1(p.twTurn)}° each way`),
    mounts(quiet = false) { const n = postsOffCentre(D.design()); if (!quiet) D.toast(n ? `${n} body mount${n > 1 ? 's' : ''} moved.` : 'The body mounts are all in a good place.'); return n; },
    act(el: Acted) {
      const v = el.dataset.v, d = D.design();
      switch (el.dataset.do) {
        case 'part': flex.part = v === 'inner' ? 'inner' : 'outer'; return D.panel();
        case 'keep': if (flex.result && flex.fine && current()) { keep.kept = { name: D.name(), twist: flex.result.twist, bend: flex.result.bend, part: partNow() }; store(); D.panel(); } return;
        case 'unkeep': keep.kept = null; store(); return D.panel();
        case 'usual': keep.E[d.printer.material] = stiffnessOf(d.printer.material); store(); return D.panel();
        case 'useown': { const own = fromStrip(strip.grams, strip.sag, strip.thick); if (own) { keep.E[d.printer.material] = Math.round(own); store(); D.panel(); } return; }
        case 'strip': { const q = [STRIP.length, STRIP.width, STRIP.thick], P: number[] = []; for (const [i, j, k] of [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]) P.push(i * q[0], j * q[1], k * q[2]); return D.save('flex test strip', { positions: new Float32Array(P), indices: new Uint32Array([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]) }); }
        case 'pins': { const q = find(d.chassis, 'centre')!.params, x = D.built()?.centre?.x; q.pinX = v === 'own' ? Math.round((x ?? d.car.wheelbase * 0.6) * 10) / 10 : 0; return D.commit(); }
        case 'flex': return D.open('flex');
        case 'tail': find(d.chassis, 'centre')!.params.cTail = v === 'inner' || v === 'outer' ? v : 'auto'; postsOffCentre(d); return D.commit();
        case 'centre': {
          const f = find(d.chassis, 'centre')!;
          f.enabled = v !== 'off';
          if (v === 'across' || v === 'twist') f.params.cKind = v;
          pos = 0;
          const n = postsOffCentre(d);
          if (n) D.toast(`${n} body mount${n > 1 ? 's' : ''} moved ${v === 'twist' ? 'clear of the part that twists' : 'to the outer part'}. Undo puts everything back.`);
          return D.commit();
        }
      }
    },
    // A field of its own: live while a slider is dragged.
    field(el: Field, live: boolean) {
      const k = el.dataset.exp, v = parseFloat(el.value.replace(',', '.')), d = D.design();
      if (k === 'pos') { pos = Math.abs(v) < 0.03 ? 0 : v; const c = D.built()?.centre, b = document.querySelector('#centrebox'); if (b && c) b.innerHTML = drawing(d, c); return D.sync(); }
      if (live) return;
      if (k === 'bent') { flex.bent = el.checked; return D.sync(); }
      if (Number.isFinite(v)) {
        if (k === 'weight' && v >= 1 && v <= 500) keep.weight[big(d)] = v;
        if (k === 'E' && v >= 50 && v <= 30000) keep.E[d.printer.material] = v;
        if (k === 'thick' && v > 0.3) strip.thick = v;
        if (k === 'grams' && v > 0) strip.grams = v;
        if (k === 'sag' && v >= 0) strip.sag = v;
        store();
      }
      D.panel();
    },
  };
}
