// Home: where Frame opens. Carry on with the design you had open, start a new one, or pick one of yours.
// Laid out after Foundry's Home.
//
// "Your designs" is a list Frame keeps of every design worked on: each as its project text, with a picture of its
// outline and a few facts for its card. In the desktop app it lives in the library's SQLite file (a table of its
// own, desktop/library.cts); in a browser (development) in the page's own storage.

/** What a card says about a design: what it is, and where it stands. */
export interface DesignInfo { kind?: string; detail?: string; bad?: number; error?: boolean; busy?: boolean; saved?: boolean; everSaved?: boolean }
/** The picture on a card: a view box, the plate's and the pod's paths, and the wheels as [x, y, w, h]. */
export interface DesignThumb { vb: number[]; plate: string; pod: string; wheels: number[][] }
/** A design in Your designs, as its card shows it. */
export interface DesignCard { id: string; name: string; scale: string; updated: number; info?: DesignInfo; thumb?: DesignThumb | null }
/** A design in Your designs, with its project text. */
export interface DesignEntry extends DesignCard { text: string }
/** What the picture needs of a design: the wheelbase and where the wheels stand. */
interface ThumbCar { car: { wheelbase: number; front: { inOut: number; tyreW: number }; rear: { inOut: number; tyreW: number } } }
/** What the picture needs of a build: the chassis and the pod from above, as rings of [x, y]. */
type ThumbBuilt = { top?: { chassis?: number[][][]; pod?: number[][][] } } | null | undefined;
/** Everything Home shows. */
export interface HomeView {
  open: DesignCard & { info: DesignInfo; stats?: [string, string][] };
  /** The scale picked for a new design, and whether this version's news has been put away. */
  pick?: string;
  newsSeen?: boolean;
  list: DesignCard[];
  library: { rows: (string | number)[][] };
  printer: { name: string; line: string };
  filter: { scale: string; query: string; sort: string };
  menu: string | null;
  version?: string;
}

const LOCAL = 'slotforge-frame.designs';
export const START_ON = 'slotforge-frame.startOn';
export const RELEASES = 'https://github.com/theDutchmanJames/SlotForgeFrame/releases';
export const NEWS_SEEN = 'slotforge-frame.newsSeen';
// The few things worth a line on Home for this version.
export const WHATS_NEW = [
  '<b>Raid chassis</b>: side plates, a shock absorber at each wheel and a belt to each axle, with every size to set yourself',
  '<b>Rear shocks for a pod</b>: the pod hinges at its nose, on two shock absorbers (Experiments › Sprung pod)',
  '<b>Belts put right</b>: Frame asked for too many teeth. Four-wheel-drive cars you already have get a one-click fix in Final check',
];
// A design keeps "New chassis" until it is named; until then it is called after what it is.
export const cardName = (d: { name: string; scale: string; info?: DesignInfo }) => (d.name && d.name !== 'New chassis' ? d.name : `${d.scale} ${d.info?.detail ?? ''}`.trim());
const isNamed = (d: { name: string }) => !!d.name && d.name !== 'New chassis';

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } as Record<string, string>)[c]!);
const ico = (id: string) => `<svg class="ico"><use href="#i-${id}"/></svg>`;
const desktop = () => (typeof window !== 'undefined' && typeof window.slotforgeDesktop?.library === 'function' ? window.slotforgeDesktop.library : null);
async function viaDesktop(action: string, payload?: unknown) {
  const res = await desktop()!(action, payload);
  if (res?.error) throw Error(res.error);
  return res.value;
}
// The designs kept in the page's storage: untrusted, as anything could have written them.
function readLocal(): any[] {
  try {
    const list = JSON.parse(localStorage.getItem(LOCAL) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}
function writeLocal(list: DesignEntry[]) {
  try {
    localStorage.setItem(LOCAL, JSON.stringify(list));
  } catch {
    throw Error('There is no more room to keep designs in this browser. Remove one, or use the desktop app.');
  }
}
const card = ({ text, ...rest }: DesignEntry): DesignCard => rest;

export const designs = {
  async list(): Promise<DesignCard[]> {
    if (desktop()) return viaDesktop('designs');
    return readLocal().sort((a, b) => b.updated - a.updated).map(card);
  },
  async get(id: string): Promise<DesignEntry | null> {
    if (desktop()) return viaDesktop('design', { id });
    return readLocal().find((x) => x.id === id) ?? null;
  },
  async put(entry: DesignEntry) {
    if (desktop()) return viaDesktop('putdesign', { design: entry });
    writeLocal([...readLocal().filter((x) => x.id !== entry.id), entry]);
    return { id: entry.id };
  },
  async remove(id: string) {
    if (desktop()) return viaDesktop('removedesign', { id });
    writeLocal(readLocal().filter((x) => x.id !== id));
    return { removed: true };
  },
};

export const newDesignId = () => 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function startOn() {
  try { return localStorage.getItem(START_ON) === 'last' ? 'last' : 'home'; } catch { return 'home'; }
}
export function setStartOn(v: string) {
  try { localStorage.setItem(START_ON, v === 'last' ? 'last' : 'home'); } catch { /* kept for this session only */ }
}

// ------------------------------------------------------------ the picture on a card

const r1 = (v: number) => Math.round(v * 10) / 10;
const pathOf = (rings: number[][][] | undefined) => (rings ?? []).filter((r) => r.length > 2).map((ring) => 'M' + ring.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L') + 'Z').join('');
// The chassis and the pod from above, as built, with the four wheels: { vb, plate, pod, wheels: [[x, y, w, h]] }.
export function thumbOf(design: ThumbCar, built: ThumbBuilt, wheelD: (which: 'front' | 'rear') => number): DesignThumb | null {
  const plate = built?.top?.chassis ?? [], pod = built?.top?.pod ?? [];
  if (!plate.length) return null;
  const c = design.car, wheels: number[][] = [];
  for (const [which, x] of [['front', 0], ['rear', c.wheelbase]] as const) {
    const w = c[which], d = wheelD(which), half = w.inOut;
    for (const s of [-1, 1]) wheels.push([r1(x - d / 2), r1(s * half - w.tyreW / 2), r1(d), r1(w.tyreW)]);
  }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const ring of [...plate, ...pod]) for (const [x, y] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  for (const [x, y, w, h] of wheels) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + w); y0 = Math.min(y0, y); y1 = Math.max(y1, y + h); }
  return { vb: [r1(x0 - 3), r1(y0 - 3), r1(x1 - x0 + 6), r1(y1 - y0 + 6)], plate: pathOf(plate), pod: pathOf(pod), wheels };
}
export function thumbSVG(t: DesignThumb | null | undefined) {
  if (!t?.vb) return '<svg class="dthumb" viewBox="0 0 100 50"><rect class="none" x="20" y="12" width="60" height="26" rx="5"/></svg>';
  const sw = t.vb[2] / 160;
  return `<svg class="dthumb" viewBox="${t.vb.join(' ')}" preserveAspectRatio="xMidYMid meet"><g transform="translate(0 ${r1(2 * t.vb[1] + t.vb[3])}) scale(1 -1)">${(t.wheels ?? []).map(([x, y, w, h]) => `<rect class="wh" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r1(h / 4)}"/>`).join('')}<path class="pl" fill-rule="evenodd" stroke-width="${r1(sw * 1.2 * 10) / 10}" d="${t.plate}"/>${t.pod ? `<path class="pd" fill-rule="evenodd" stroke-width="${r1(sw * 10) / 10}" d="${t.pod}"/>` : ''}</g></svg>`;
}

// Simple pictures for the "Start a new design" tiles: a plate, a pod (or a motor in the plate) and the wheels.
const SAMPLE: Record<string, { L: number; W: number; nose: number; wb: number; pod: number[]; wd: number[] }> = {
  '1/32': { L: 112, W: 56, nose: 12, wb: 78, pod: [70, 34], wd: [26, 10] },
  '1/24': { L: 150, W: 76, nose: 18, wb: 102, pod: [96, 44], wd: [34, 14] },
  '1/64 HO': { L: 60, W: 30, nose: 7, wb: 38, pod: [22, 12], wd: [13, 6] },
  '1/43': { L: 84, W: 44, nose: 10, wb: 62, pod: [22, 12], wd: [20, 8] },
};
export function sampleThumb(key: string) {
  const s = SAMPLE[key];
  if (!s) return null;
  const front = 10 + s.wd[0] / 2 - s.nose / 2, x = (v: number) => v - front, hw = s.W / 2, n = s.nose, t = 5;
  const plate = [[[x(0), -hw + n], [x(n), -hw], [x(s.L - t), -hw], [x(s.L), -hw + t], [x(s.L), hw - t], [x(s.L - t), hw], [x(n), hw], [x(0), hw - n]]];
  const [pl, pw] = s.pod, px = s.wb - pl * 0.72;
  const pod = [[[px, -pw / 2], [px + pl, -pw / 2], [px + pl, pw / 2], [px, pw / 2]]];
  return thumbOf({ car: { wheelbase: s.wb, front: { inOut: hw, tyreW: s.wd[1] }, rear: { inOut: hw, tyreW: s.wd[1] } } }, { top: { chassis: plate, pod } }, () => s.wd[0]);
}
export const SAMPLES = Object.fromEntries(Object.keys(SAMPLE).map((k) => [k, sampleThumb(k)]));

// ------------------------------------------------------------ the page

export const when = (ms: number | null | undefined, now = Date.now()) => {
  if (!ms) return '';
  const min = Math.floor((now - ms) / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} minute${min === 1 ? '' : 's'} ago`;
  const h = Math.floor(min / 60);
  if (h < 24 && new Date(ms).getDate() === new Date(now).getDate()) return `${h} hour${h === 1 ? '' : 's'} ago`;
  const days = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(ms).setHours(0, 0, 0, 0)) / 86400000);
  if (days <= 1) return 'yesterday';
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.floor(days / 7)} weeks ago`;
  return new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
};

// What a card says about where the design stands.
export function standing(info: DesignInfo = {}): [string, string] {
  if (info.error) return ['bad', 'Cannot be built'];
  if (info.bad) return ['bad', `${info.bad} problem${info.bad === 1 ? '' : 's'} to fix`];
  if (!info.everSaved) return ['kept', 'Only kept here'];
  if (!info.saved) return ['un', 'Changed since saved'];
  return ['ok', 'Saved to a file'];
}

const SCALES = ['1/24', '1/32', '1/43', '1/64'];
const SORTS: Record<string, string> = { latest: 'Latest first', name: 'By name', scale: 'By scale' };
export function shownDesigns<T extends DesignCard>(list: T[], { scale = 'all', query = '', sort = 'latest' }: { scale?: string; query?: string; sort?: string } = {}) {
  const q = query.trim().toLowerCase();
  const out = list.filter((d) => (scale === 'all' || d.scale === scale) && (!q || `${d.name} ${d.info?.detail ?? ''}`.toLowerCase().includes(q)));
  if (sort === 'name') out.sort((a, b) => a.name.localeCompare(b.name));
  else if (sort === 'scale') out.sort((a, b) => SCALES.indexOf(a.scale) - SCALES.indexOf(b.scale) || b.updated - a.updated);
  else out.sort((a, b) => b.updated - a.updated);
  return out;
}

// The scales a new design can start at, with what each one is.
export const NEW_SCALES: [scale: string, title: string, kind: string, about: string][] = [
  ['1/32', '1/32', 'Chassis + pod', 'Slot.it, NSR and Scaleauto pods, or the motor built into the chassis.'],
  ['1/24', '1/24', 'Chassis + pod', 'Larger motors, 3 mm axles and flanged bearings.'],
  ['c124', 'Carrera 124', 'Chassis + holder', 'For Carrera Digital 124 cars: their motor, gears, decoder and hinged guide arm.'],
  ['rally', 'Rally', '1/32 and 1/24', 'Four-wheel drive by belt, a sprung front axle and a drop arm for the guide, on a stiff spine.'],
  ['1/43', '1/43', 'One part', 'One part, with a mount built in for an FF-030 slimline can.'],
  ['1/64', '1/64 HO', 'One part', 'One part with an N20 can: pickup shoes, a guide pin and traction magnets.'],
];

// The four rally starts, under one choice: what the tile picks, and what each is.
export const RALLY_PICKS: [pick: string, title: string, about: string][] = [
  ['r32t', '1/32 tarmac', 'Low, for plastic and wooden tracks: 20 mm tyres, 1.5 mm clearance.'], ['r32r', '1/32 raid', 'High, for rough tracks: 26 mm tyres, 5 mm clearance. Its sizes are a first guess: no maker publishes them.'],
  ['r24t', '1/24 tarmac', 'Low, for plastic and wooden tracks: 27 mm tyres, 2 mm clearance.'], ['r24r', '1/24 raid', 'High, for rough tracks: 32 mm tyres, 6 mm clearance. Its sizes are a first guess: no maker publishes them.'],
  ['raid94', '1/32 raid, side plates', 'As raid racers build them: side plates, four shock absorbers with 7.5 mm of travel, and a shaft in the middle. 27 mm tyres, 94 mm wheelbase.'],
  ['raid107', 'Truck / 1:24, side plates', 'As raid racers build them: side plates, four shock absorbers with 8 mm of travel, and a shaft in the middle. 30 mm tyres, 107 mm wheelbase.'],
];
export function renderHome(h: HomeView) {
  // Continue: the open design, once, with where it stands in full (build, final check, saved) and its numbers.
  const o = h.open;
  const carry = `<article class="carry">
    <div class="carry-pic">${thumbSVG(o.thumb)}</div>
    <div class="carry-body">
      <span class="eyebrow">Edited ${esc(when(o.updated))}${o.info.saved ? '' : o.info.everSaved ? ' · changed since saved' : ' · not saved to a file'}</span>
      <h1 class="${isNamed(o) ? '' : 'auto'}">${esc(cardName(o))}</h1>
      <div class="chips"><span>${esc(o.scale)} · ${esc(o.info.kind)}</span>${o.info.detail && isNamed(o) ? `<span>${esc(o.info.detail)}</span>` : ''}${o.info.error ? `<span class="bad">${ico('warn')}Cannot be built yet</span>` : o.info.bad ? `<span class="un">${ico('warn')}${o.info.bad} problem${o.info.bad === 1 ? '' : 's'} to fix</span>` : o.info.busy ? '<span>Building…</span>' : `<span class="ok">${ico('check')}Ready to print</span>`}${o.info.saved ? `<span class="ok">${ico('check')}Saved to a file</span>` : ''}</div>
      ${o.stats?.length ? `<div class="stats">${o.stats.map(([k, v]) => `<div><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('')}</div>` : ''}
      <div class="row">
        <button class="btn primary" data-act="carryon">${ico('outline')}Open in the editor</button>
        <button class="btn ghost" data-act="save">${ico('save')}Save to a file…</button>
        <button class="btn quiet" data-act="homeexport">${ico('export')}Export STL</button>
      </div>
    </div>
  </article>`;
  // Start: the scale once, then one of five ways in: three from scratch (no body needed), two from what you have.
  const rally = RALLY_PICKS.find(([k]) => k === h.pick), pick = rally || (h.pick !== 'rally' && NEW_SCALES.some(([k]) => k === h.pick)) ? h.pick! : '1/32', tile = rally ? 'rally' : pick, about = NEW_SCALES.find(([k]) => k === tile)![3];
  const shown1 = rally ? rally[1] : NEW_SCALES.find(([k]) => k === tile)![1], oneParter = pick === '1/43' || pick === '1/64';
  // Guided is the red first-time card only while there is nothing else; then Continue is Home's one red.
  const first = h.list.length <= 1;
  const raid = pick === 'raid94' || pick === 'raid107';
  const ownWays = `<button class="way big" data-act="homenew" data-scale="${pick}"><span class="i">${ico('pen')}</span><b>Ready-made</b><small>A complete raid chassis. Its own menu, Raid, has a page for each part, and every size can be changed.</small></button>`;
  const start = `<div class="start">
    <div class="scalepick">
      <span class="eyebrow">1 · Scale</span>
      <div class="scales" role="radiogroup" aria-label="Scale for a new design">${NEW_SCALES.map(([k, t, kind]) => `<button class="sc ${k === tile ? 'on' : ''}" role="radio" aria-checked="${k === tile}" data-act="homepick" data-scale="${k === 'rally' ? (rally ? pick : 'r32t') : k}"><b>${t}</b><span>${kind}</span></button>`).join('')}</div>
      ${rally ? `<div class="seg rallypick" role="radiogroup" aria-label="Which rally car">${RALLY_PICKS.map(([k, n]) => `<button class="${k === pick ? 'on' : ''}" role="radio" aria-checked="${k === pick}" data-act="homepick" data-scale="${k}">${n}</button>`).join('')}</div>` : ''}
      <p class="about">${esc(about)}${rally ? ` ${esc(rally[2])}` : ''}</p>
    </div>
    <div class="waysbox">
      <span class="eyebrow">2 · How to start</span>
      <div class="ways">
        <div class="wgroup"><span class="wsub"><b>From scratch</b> · no body needed</span>
          <div class="wrow three">${raid ? ownWays : `
            <button class="way ${first ? 'big' : ''}" data-act="homeguided" data-scale="${pick}"><span class="i">${ico('final')}</span>${first ? '<span class="rec">First time? Start here</span>' : '<span class="tag">First chassis?</span>'}<b>Guided setup</b><small>Ten steps from a plain plate: the wheels, the guide, the size, the arches, the shape and the ${oneParter ? 'motor' : 'pod'}. Go back to any step.</small></button>
            <button class="way" data-act="homenew" data-scale="${pick}"><span class="i">${ico('pen')}</span><b>Free</b><small>A ready-made ${shown1} chassis, shaped and filled, with every tool open. Change anything; Final check tells you what's left.</small></button>
            <button class="way" data-act="homeblank" data-scale="${pick}"><span class="i">${ico('blank')}</span><b>Blank</b><small>A plain plate between the wheels, with only the axles, the guide and the ${oneParter ? 'motor mount' : 'pod'}. For a universal or test chassis.</small></button>`}
          </div>
        </div>
        <div class="wgroup"><span class="wsub"><b>From what you have</b></span>
          <div class="wrow">
            ${raid ? '' : `<button class="way" data-act="homebodynew" data-scale="${pick}"><span class="i">${ico('body')}</span><b>From a body</b><small>Open the body's STL, and Frame draws the outline under it.</small></button>`}
            <button class="way" data-act="homelibnew" data-scale="${pick}"><span class="i">${ico('library')}</span><b>From the library</b><small>A chassis you saved, or one shared with you.</small></button>
          </div>
        </div>
      </div>
    </div>
  </div>`;
  // Your designs: the others (the open one is Continue, above).
  const f = h.filter, others = h.list.filter((d) => d.id !== o.id), shown = shownDesigns(others, f);
  const cards = shown.map((d) => {
    const [k, t] = standing(d.info), name = cardName(d);
    return `<article class="dc">
      <button class="dc-pic" data-act="homeopen" data-id="${esc(d.id)}" title="Open ${esc(name)}">${thumbSVG(d.thumb)}</button>
      <div class="dc-body"><span class="eyebrow">${esc(d.scale)}${d.info?.detail && isNamed(d) ? ' · ' + esc(d.info.detail) : ''}</span><b class="${isNamed(d) ? '' : 'auto'}">${esc(name)}</b>
      <div class="dc-meta"><span>${esc(when(d.updated))}</span><span class="st ${k}">${t}</span></div></div>
      <div class="dc-foot"><button class="btn sm" data-act="homeopen" data-id="${esc(d.id)}">Open</button><span class="sp"></span>
      <span class="pop"><button class="btn icon sm quiet" data-act="homemenu" data-id="${esc(d.id)}" title="More" aria-label="More for ${esc(name)}">${ico('dots')}</button>${h.menu === d.id ? `<div class="popmenu up">
        <button data-act="homesave" data-id="${esc(d.id)}">${ico('save')}Save to a file…</button>
        <button data-act="homecopy" data-id="${esc(d.id)}">${ico('plus')}Duplicate</button>
        <button data-act="homerename" data-id="${esc(d.id)}">${ico('pen')}Rename</button>
        <button data-act="homeremove" data-id="${esc(d.id)}">${ico('trash')}Remove from the list</button></div>` : ''}</span></div>
    </article>`;
  }).join('');
  const lib = h.library.rows.filter(([, v]) => /[1-9]/.test(String(v))), p = h.printer;
  return `<div class="home">
    ${h.newsSeen ? '' : `<div class="hnews"><span class="new">New${h.version ? ` in ${esc(h.version.replace(/^(\d+\.\d+)\..*$/, '$1'))}` : ''}</span><span class="what">${WHATS_NEW.join(' · ')}</span>
      <a class="btn sm quiet" href="${RELEASES}" target="_blank" rel="noopener">Release notes</a><button class="btn icon sm quiet" data-act="homenews" title="Put this away" aria-label="Put the news away">${ico('x')}</button></div>`}
    <section aria-label="Continue"><span class="eyebrow">Continue</span>${carry}</section>
    <section aria-label="Start a new chassis"><span class="eyebrow">Start a new chassis</span>${start}</section>
    <section aria-label="Your designs">
      <div class="hhead">
        <div><span class="eyebrow">Your designs</span><h2>Pick a design</h2></div>
        <span class="sp"></span>
        <div class="seg" role="group" aria-label="Scale">${['all', ...SCALES].map((s) => `<button class="${f.scale === s ? 'on' : ''}" data-act="homescale" data-v="${s}">${s === 'all' ? 'All' : s}</button>`).join('')}</div>
        <label class="search">${ico('search')}<input id="homeq" value="${esc(f.query)}" placeholder="Find a design" spellcheck="false" aria-label="Find a design"></label>
        <select class="hsel" id="homesort" aria-label="Order">${Object.entries(SORTS).map(([v, t]) => `<option value="${v}" ${f.sort === v ? 'selected' : ''}>${t}</option>`).join('')}</select>
      </div>
      ${shown.length ? `<div class="dcards">${cards}</div>` : `<p class="hempty">${others.length ? 'No design matches.' : 'Your other designs appear here as you work on them.'}</p>`}
    </section>
    <footer class="hfoot">
      <span>${ico('print')}Printing for <b>${esc(p.name)}</b> · ${esc(p.line)} <button class="btn sm quiet" data-act="homeprinter">Change</button></span>
      <span>${ico('library')}${lib.length ? `Library: ${lib.map(([k, v]) => `<b>${esc(v)}</b> ${esc(String(k).toLowerCase())}`).join(' · ')}` : 'The library is empty'} <button class="btn sm quiet" data-act="library" data-kind="chassis">Open the Library</button></span>
    </footer>
  </div>`;
}
