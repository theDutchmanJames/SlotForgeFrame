// Home: where Frame opens. Carry on with the design you had open, start a new one, or pick one of yours.
// Laid out after Foundry's Home; the design reference is docs/ui-reference/home.html.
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
  open: DesignCard & { info: DesignInfo };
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
// The few things worth a line on Home for this version.
export const WHATS_NEW = [
  '<b>Home</b>: carry on, start a new design, or pick one of yours',
  '<b>1/64 HO</b> chassis with pickup shoes and a guide pin',
  'Ten more wheel inserts: BBS, OZ, HRE, Enkei…',
  'The guide on a sprung tongue',
];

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
  return `<svg class="dthumb" viewBox="${t.vb.join(' ')}" preserveAspectRatio="xMidYMid meet">${(t.wheels ?? []).map(([x, y, w, h]) => `<rect class="wh" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r1(h / 4)}"/>`).join('')}<path class="pl" fill-rule="evenodd" stroke-width="${r1(sw * 1.2 * 10) / 10}" d="${t.plate}"/>${t.pod ? `<path class="pd" fill-rule="evenodd" stroke-width="${r1(sw * 10) / 10}" d="${t.pod}"/>` : ''}</svg>`;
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
  if (info.bad) return ['bad', `Final check: ${info.bad} note${info.bad === 1 ? '' : 's'}`];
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

const NEW: [string, string, string, Record<string, string>][] = [
  ['1/32', 'Chassis and pod', 'Slot.it, NSR and Scaleauto pods; or the motor built in', { scale: '1/32' }],
  ['1/24', 'Chassis and pod', 'Larger motors, 3 mm axles, flanged bearings', { scale: '1/24' }],
  ['1/64 HO', 'One part, N20 can', 'Pickup shoes, guide pin, traction magnets', { scale: '1/64' }],
  ['1/43', 'One part, slimline can', 'FF-030 motor in a mount built into the chassis', { scale: '1/43' }],
];

// h: { open, list, library, printer, filter: { scale, query, sort }, menu, version, samples }
export function renderHome(h: HomeView) {
  // The carry-on card shows where the design stands in full (build, final check, saved), not as one word.
  const o = h.open;
  const carry = `<article class="carry">
    <div class="carry-pic">${thumbSVG(o.thumb)}</div>
    <div class="carry-body">
      <span class="eyebrow">Carry on where you stopped</span>
      <h1>${esc(o.name)}</h1>
      <div class="chips"><span>${esc(o.scale)}</span><span>${esc(o.info.kind)}</span>${o.info.detail ? `<span>${esc(o.info.detail)}</span>` : ''}<span>Edited ${esc(when(o.updated))}</span></div>
      <div class="chips">${o.info.error ? `<span class="bad">${ico('warn')}Cannot be built yet</span>` : o.info.bad ? `<span class="un">${ico('warn')}Final check: ${o.info.bad} note${o.info.bad === 1 ? '' : 's'}</span>` : o.info.busy ? '<span>Building…</span>' : `<span class="ok">${ico('check')}Final check passes</span>`}${!o.info.saved ? `<span class="un">${ico('warn')}${o.info.everSaved ? 'Changed since you saved it to a file' : 'Not saved to a file yet'}</span>` : `<span class="ok">${ico('check')}Saved to a file</span>`}</div>
      <div class="row">
        <button class="btn primary" data-act="carryon">${ico('outline')}Carry on</button>
        <button class="btn ghost" data-act="save">${ico('save')}Save to a file…</button>
        <button class="btn ghost" data-act="homeexport">${ico('export')}Export STL</button>
      </div>
    </div>
  </article>`;
  const news = NEW.map(([b, t, s, data]) => `<button class="newt" data-act="homenew" ${Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')}><span class="newt-pic">${thumbSVG(SAMPLES[b])}</span><b>${b}</b><span>${t}</span><small>${s}</small></button>`).join('');
  const f = h.filter, shown = shownDesigns(h.list, f);
  const cards = shown.map((d) => {
    const [k, t] = standing(d.info), isOpen = d.id === o.id;
    return `<article class="dc ${isOpen ? 'open' : ''}">
      <button class="dc-pic" data-act="homeopen" data-id="${esc(d.id)}" title="Open ${esc(d.name)}">${thumbSVG(d.thumb)}${isOpen ? '<span class="badge">Open now</span>' : ''}</button>
      <div class="dc-body"><span class="eyebrow">${esc(d.scale)}${d.info?.detail ? ' · ' + esc(d.info.detail) : ''}</span><b>${esc(d.name)}</b>
      <div class="dc-meta"><span>${esc(when(d.updated))}</span><span class="st ${k}">${t}</span></div></div>
      <div class="dc-foot"><button class="btn sm" data-act="homeopen" data-id="${esc(d.id)}">${isOpen ? 'Carry on' : 'Open'}</button><span class="sp"></span>
      <span class="pop"><button class="btn icon sm ghost" data-act="homemenu" data-id="${esc(d.id)}" title="More" aria-label="More for ${esc(d.name)}">${ico('dots')}</button>${h.menu === d.id ? `<div class="popmenu up">
        <button data-act="homesave" data-id="${esc(d.id)}">${ico('save')}Save to a file…</button>
        <button data-act="homecopy" data-id="${esc(d.id)}">${ico('plus')}Duplicate</button>
        <button data-act="homerename" data-id="${esc(d.id)}">${ico('pen')}Rename</button>
        ${isOpen ? '' : `<button data-act="homeremove" data-id="${esc(d.id)}">${ico('trash')}Remove from the list</button>`}</div>` : ''}</span></div>
    </article>`;
  }).join('');
  const lib = h.library, p = h.printer;
  return `<div class="home">
    <section class="home-main" aria-label="Designs">
      ${carry}
      <div class="eyebrow gap">Start a new design</div>
      <div class="news">${news}</div>
      <div class="news2">
        <div class="htile guided">${ico('final')}<div><b>Guided setup</b><span>A new chassis one step at a time, from the wheels to the export. You can go back to any step.</span></div><div class="seg" role="group" aria-label="Guided setup: scale">${['1/32', '1/24', '1/43', '1/64'].map((s) => `<button data-act="homeguided" data-scale="${s}">${s}</button>`).join('')}</div></div>
        <div class="htile">${ico('library')}<div><b>From a library chassis</b><span>A chassis you saved, or one shared with you.</span></div><button class="btn sm" data-act="homelibnew">Choose…</button></div>
        <div class="htile">${ico('body')}<div><b>From a body</b><span>Open the body's STL; Frame draws the outline under it.</span></div><button class="btn sm" data-act="homebodynew">Open a body STL…</button></div>
      </div>
      <div class="hhead gap">
        <div><span class="eyebrow">Your designs</span><h2>Pick a design</h2></div>
        <span class="sp"></span>
        <div class="seg" role="group" aria-label="Scale">${['all', ...SCALES].map((s) => `<button class="${f.scale === s ? 'on' : ''}" data-act="homescale" data-v="${s}">${s === 'all' ? 'All' : s}</button>`).join('')}</div>
        <label class="search">${ico('search')}<input id="homeq" value="${esc(f.query)}" placeholder="Find a design" spellcheck="false" aria-label="Find a design"></label>
        <select class="hsel" id="homesort" aria-label="Order">${Object.entries(SORTS).map(([v, t]) => `<option value="${v}" ${f.sort === v ? 'selected' : ''}>${t}</option>`).join('')}</select>
      </div>
      ${shown.length ? `<div class="dcards">${cards}</div>` : `<p class="hempty">${h.list.length ? 'No design matches.' : 'Designs you work on appear here.'}</p>`}
    </section>
    <aside class="home-side" aria-label="Library, printer and news">
      <section class="hcard">
        <h3 class="eyebrow">Library</h3>
        <div class="kv">${lib.rows.map(([k, v, extra]) => `<span>${k}</span><b>${v}${extra ? ` <small>${extra}</small>` : ''}</b>`).join('')}</div>
        <button class="btn ghost sm wide" data-act="library" data-kind="chassis">${ico('library')}Open the Library</button>
      </section>
      <section class="hcard">
        <h3 class="eyebrow">Printer for this design</h3>
        <div class="printer">${ico('print')}<div><b>${esc(p.name)}</b><span>${esc(p.line)}</span><button class="btn ghost sm" data-act="homeprinter">Change</button></div></div>
      </section>
      <section class="hcard">
        <h3 class="eyebrow">What's new</h3>
        <ul class="news-list">${WHATS_NEW.map((x) => `<li>${x}</li>`).join('')}</ul>
        <a class="btn ghost sm" href="${RELEASES}" target="_blank" rel="noopener">All release notes</a>
      </section>
      <section class="hcard tip">
        <h3 class="eyebrow">First time?</h3>
        <p>Start a <b>1/32</b> chassis: it opens with a Slot.it inline pod and a plain outline. Change the outline to fit your body, then <b>Final check</b> tells you when it's ready to print.</p>
        <div class="row"><button class="btn sm" data-act="homenew" data-scale="1/32">Start a 1/32 chassis</button><button class="btn ghost sm" data-act="helpguide">Read the guide</button></div>
      </section>
    </aside>
  </div>`;
}
