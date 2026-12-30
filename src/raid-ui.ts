// The raid chassis's pages (raid.ts): every setting, the drawings from the side and from behind, and how the car stands in
// 3D while the sliders move its axles.
import { choicesFor, guideOf, motorOf, gearOf, motorScrews, partsLayout, type Built, type Design } from './model.ts';
import { MXL } from './drive.ts';
import { SHOCKS, newRaidParts, raidLayout, raidPose, raidSink, shockAt, springFor, turnRaidMotor, type Raid, type RaidEnd, type RaidShocks } from './raid.ts';

type Html = (...a: any[]) => string;
export const RAID_PAGES: [id: string, name: string, icon: string][] = [
  ['main', 'Raid chassis', 'shape'], ['axles', 'Axles and travel', 'axle'], ['shocks', 'Shock absorbers', 'post'], ['plates', 'Side plates', 'wall'], ['floor', 'Floor and blocks', 'level'],
  ['motor', 'Motor and shaft', 'motor'], ['belts', 'Belts and pulleys', 'gear'], ['arm', 'Guide arm', 'guide'], ['body', 'Body posts', 'post'],
];
export interface RaidDeps {
  design(): Design; commit(): void; panel(): void; sync(): void; inset(): void; toast(text: string, bad?: boolean): void;
  build(d: Design): Promise<Built>; esc(v: unknown): string; f1(v: number): string; f2(v: number): string;
  num: Html; sel: Html; chk: Html; S: Html; head: Html; about: Html; kv: Html; tiles: Html;
}
type Acted = HTMLElement & { dataset: Record<string, string> };
const r2 = (v: number) => Math.round(v * 100) / 100, ENDS: RaidEnd[] = ['front', 'rear'], Name = { front: 'Front', rear: 'Rear' };

export function createRaidUI(D: RaidDeps) {
  // How the car stands while its pages are open: per axle, up or down (-1 to 1 of its travel) and one wheel over the other.
  const pose = { front: { at: 0, one: 0 }, rear: { at: 0, one: 0 } };
  const level = () => ENDS.every((e) => !pose[e].at && !pose[e].one);
  const poseOf = (p: Raid): NonNullable<Raid['pose']> => { const one = (e: RaidEnd) => ({ at: pose[e].at * (pose[e].at > 0 ? p[e].up : p[e].down), one: pose[e].one }); return { front: one('front'), rear: one('rear') }; };
  const posedDesign = (d: Design): Design => ({ ...d, raid: { ...d.raid!, pose: poseOf(d.raid!) } });
  // The shapes in that pose, built by the engine; the newest one asked for wins.
  let shown: { key: string; car: string; built: Built } | null = null, asked = '', running = false;
  const carOf = (d: Design) => JSON.stringify([d.raid, d.car, d.drivetrain, d.printer, d.custom]);
  const keyOf = (d: Design) => JSON.stringify([d.raid, d.car, d.drivetrain, d.printer, d.custom, pose]);
  async function want() {
    const d = D.design();
    if (!d.raid || level()) { asked = ''; return; }
    asked = keyOf(d);
    if (running || shown?.key === asked) return;
    running = true;
    while (asked && shown?.key !== asked) {
      const key = asked, now = D.design();
      if (!now.raid) break;
      try { shown = { key, car: carOf(now), built: await D.build(posedDesign(now)) }; } catch { break; }
      if (asked === key) D.sync();
    }
    running = false;
  }
  function posed() {
    const d = D.design();
    if (!d.raid || level()) return null;
    void want();
    // (While the settings change, the chassis stands level until it is built again.)
    return shown?.car === carOf(d) ? { chassis: shown.built.chassis, parts: partsLayout(posedDesign(d)) } : null;
  }

  // ------------------------------------------------------------ the drawings
  function sideDrawing(d: Design) {
    const L = raidLayout(d), p = L.p, m = motorOf(d), q = poseOf(p), top = Math.max(L.top, L.arm.front.z, L.arm.rear.z) + 6, x0 = Math.min(-d.car.front.tyreD / 2, p.arm.on ? p.arm.guide - 6 : 0) - 3, x1 = L.wb + d.car.rear.tyreD / 2 + 3;
    let s = `<path class="track" d="M${r2(x0)} 0H${r2(x1)}"/>`;
    const w = p.plates.armW;
    s += `<path class="plate fill" d="M${r2(L.x0)} ${r2(-L.floor)}H${r2(L.x1)}V${r2(-(L.roof.rear + p.plates.high))}L${r2(L.x0)} ${r2(-(L.roof.front + p.plates.high))}Z"/>`;
    for (const e of ENDS) {
      const x = e === 'front' ? 0 : L.wb, z = e === 'front' ? L.zf : L.zr, a = L.arm[e], ax = p[e], sl = Math.tan((ax.lean * Math.PI) / 180), sh = e === 'front' ? p.fs : p.rs;
      if (sh.kind !== 'none') s += `<path class="raidarm" style="stroke-width:${w}" d="M${r2(x + (a.x - x) * 0.25)} ${r2(-(L.roof[e] + p.plates.high - w / 2))}L${r2(a.x)} ${r2(-a.z)}"/>`;
      s += `<path class="raidslot" style="stroke-width:${ax.seat + 2 * ax.play}" d="M${r2(x + ax.up * sl)} ${r2(-(z + ax.up))}L${r2(x - ax.down * sl)} ${r2(-(z - ax.down))}"/>`;
    }
    s += `<rect class="part" x="${r2(L.mx - (L.along ? m.length : m.width) / 2)}" y="${r2(-(L.zm + m.height / 2))}" width="${r2(L.along ? m.length : m.width)}" height="${m.height}" rx="1"/><circle class="part gear" cx="${r2(L.lx)}" cy="${r2(-L.zl)}" r="${r2(L.gr)}"/><circle class="raxle" cx="${r2(L.lx)}" cy="${r2(-L.zl)}" r="1.2"/>`;
    for (const e of ENDS) {
      const P = raidPose(L, e, q[e].at, q[e].one), x = (e === 'front' ? 0 : L.wb) + P.t * Math.tan((p[e].lean * Math.PI) / 180), z0 = (e === 'front' ? L.zf : L.zr) + P.t, dz = Math.tan((P.tilt * Math.PI) / 180), sh = e === 'front' ? p.fs : p.rs, a = L.arm[e], R = d.car[e].tyreD / 2;
      // The near wheel in full, the far one dashed when it stands elsewhere.
      for (const k of P.tilt ? [-1, 1] : [1]) { const z = z0 + k * dz * d.car[e].inOut, zs = z0 + k * dz * (L.between / 2); s += `<circle class="part ${k < 0 ? 'faint' : ''}" cx="${r2(x)}" cy="${r2(-z)}" r="${r2(R)}"/>`; if (sh.kind !== 'none') s += `<path class="raidshock ${k < 0 ? 'faint' : ''}" d="M${r2(x)} ${r2(-zs)}L${r2(a.x)} ${r2(-a.z)}"/>`; s += `<circle class="raxle" cx="${r2(x)}" cy="${r2(-zs)}" r="1.2"/>`; }
      if (sh.kind !== 'none') s += `<circle class="hole" cx="${r2(a.x)}" cy="${r2(-a.z)}" r="${sh.pin / 2}"/>`;
    }
    if (p.arm.on) s += `<path class="raidguide" d="M${p.arm.guide} ${r2(-(L.hinge.gz + 1))}L${p.arm.hinge} ${r2(-L.hinge.z)}"/>`;
    return `<svg class="ridesvg raidsvg" viewBox="${r2(x0)} ${r2(-top)} ${r2(x1 - x0)} ${r2(top + 3)}" role="img" aria-label="The raid chassis from the side">${s}</svg>`;
  }
  function backDrawing(d: Design, e: RaidEnd) {
    const L = raidLayout(d), p = L.p, q = raidPose(L, e, poseOf(p)[e].at, poseOf(p)[e].one), w = d.car[e], z = (e === 'front' ? L.zf : L.zr) + q.t, half = w.inOut + w.tyreW / 2 + 4, top = L.arm[e].z + 6, sh = e === 'front' ? p.fs : p.rs;
    let s = `<path class="track" d="M${-half} 0H${half}"/>`;
    for (const i of [0, 1] as const) s += `<rect class="plate fill" x="${r2(Math.min(L.yi[i], L.yo[i]))}" y="${r2(-L.arm[e].z - p.plates.armW / 2)}" width="${p.plates.t}" height="${r2(L.arm[e].z + p.plates.armW / 2 - L.floor)}"/>`;
    s += `<rect class="plate fill" x="${r2(L.yi[1])}" y="${r2(-L.floor - p.floor.t)}" width="${r2(L.yi[0] - L.yi[1])}" height="${p.floor.t}"/>`;
    const t = Math.tan((q.tilt * Math.PI) / 180);
    if (sh.kind !== 'none') for (const y of sh.kind === 'one' ? [L.mid] : [L.yi[0] - sh.side, L.yi[1] + sh.side]) s += `<path class="raidshock" d="M${r2(y)} ${r2(-L.arm[e].z)}L${r2(y)} ${r2(-(z + t * (y - L.mid)))}"/>`;
    const b = p.belts, py = e === 'front' ? L.yf : L.yr, pr = (e === 'front' ? L.pf : L.pr) + b.flange;
    s += `<g transform="rotate(${r2(-q.tilt)} ${r2(L.mid)} ${r2(-z)})"><path class="rsteel" d="M${-half + 4} ${r2(-z)}H${half - 4}"/>${[1, -1].map((k) => `<rect class="part" x="${r2(k * w.inOut - w.tyreW / 2)}" y="${r2(-z - w.tyreD / 2)}" width="${w.tyreW}" height="${w.tyreD}" rx="1.5"/>`).join('')}${e === 'rear' || p.drive === 'both' ? `<rect class="part gear" x="${r2(py - b.pulleyW / 2)}" y="${r2(-z - pr)}" width="${b.pulleyW}" height="${r2(2 * pr)}"/>` : ''}</g>`;
    return `<svg class="ridesvg raidsvg" viewBox="${r2(-half)} ${r2(-top)} ${r2(2 * half)} ${r2(top + 3)}" role="img" aria-label="The ${e} axle from behind">${s}<text x="${r2(-half + 1)}" y="${r2(-top + 4)}" style="font-size:3px">${Name[e]}</text></svg>`;
  }
  const boxes = (d: Design) => `${sideDrawing(d)}<div class="g2">${ENDS.map((e) => backDrawing(d, e)).join('')}</div>`;
  const slider = (e: RaidEnd, k: 'at' | 'one', a: string, b: string, label: string) => `<div class="centreslide"><span>${a}</span><input type="range" min="-1" max="1" step="0.05" value="${pose[e][k]}" data-raid="${e}.${k}" aria-label="${label}"><span>${b}</span></div>`;
  const move = (d: Design) => {
    const L = raidLayout(d), over = (e: RaidEnd) => ((L.p[e].up + L.p[e].down) * 2 * d.car[e].inOut) / L.between;
    return D.S('move', 'See it move', level() ? 'standing level' : 'moved', `<div id="raidbox">${boxes(d)}</div>
      ${ENDS.map((e) => `<label class="f">${Name[e]} axle</label>${slider(e, 'at', 'down', 'up', `${Name[e]} axle down or up`)}${slider(e, 'one', 'left up', 'right up', `${Name[e]} axle: one wheel over the other`)}`).join('')}
      <div class="row"><button class="btn sm ghost" data-act="raid" data-do="level">Stand level</button><button class="btn sm ghost" data-act="raid" data-do="twist">Front and rear crossed</button></div>
      ${D.kv([['One front wheel over the other, at most', `${D.f1(over('front'))} mm`], ['One rear wheel over the other', `${D.f1(over('rear'))} mm`]])}
      <div class="hint">The drawing and the 3D view move along.</div>`, { open: true });
  };

  // ------------------------------------------------------------ the pages
  const n = (label: string, path: string, unit = 'mm', o: Record<string, unknown> = {}) => D.num(label, `raid.${path}`, unit, o), g2 = (...rows: string[]) => `<div class="g2">${rows.join('')}</div>`;
  const seg = (what: string, list: [string, string][], now: string, extra = '') => `<div class="seg wide">${list.map(([v, t]) => `<button class="${v === now ? 'on' : ''}" data-act="raid" data-do="${what}" data-v="${v}" ${extra}>${t}</button>`).join('')}</div>`;
  const PAGES: Record<string, (d: Design) => string> = {
    main(d) {
      const p = d.raid!, L = raidLayout(d), m = motorOf(d), g = gearOf(d);
      return D.head('Raid', 'Raid chassis', 'Side plates, four shock absorbers and a shaft in the middle, as raid racers build them. Every size can be changed on the pages of this menu.') +
        D.S('lies', 'Motor and drive', `${L.along ? 'lengthwise' : 'across'} · ${p.drive === 'both' ? 'all wheels' : 'rear wheels'}`, `
          <label class="f">The motor lies</label>${D.tiles('drivetrain.layout', [['inline', 'Lengthwise', '<rect x="13" y="7" width="13" height="10" rx="1"/><path d="M4 4v16M30 4v16M9 6v12M9 12h4"/>'], ['sidewinder', 'Across', '<rect x="16" y="5" width="9" height="14" rx="1"/><path d="M4 4v16M30 4v16M10 3v18M20 3v2"/>']], 3).replace(/data-act="tile"/g, 'data-act="raid" data-do="turn"')}
          <label class="f">The belts drive</label>${seg('drive', [['both', 'All four wheels'], ['rear', 'The rear wheels']], p.drive)}
          <div class="hint">Lengthwise leaves the most room beside the plates. Across, the gear runs outside, against the plate.</div>`, { open: true }) +
        move(d) +
        D.S('sizes', 'The car', `${D.f2(d.car.wheelbase)} wheelbase`, g2(D.num('Wheelbase', 'car.wheelbase', 'mm', { min: 60, max: 200 }), D.num('Floor over the track', 'car.clearance', 'mm', { min: 0.5, max: 30 }), D.num('Front tyre Ø', 'car.front.tyreD', 'mm', { min: 10 }), D.num('Rear tyre Ø', 'car.rear.tyreD', 'mm', { min: 10 }), D.num('Front tyre width', 'car.front.tyreW', 'mm', { min: 2 }), D.num('Rear tyre width', 'car.rear.tyreW', 'mm', { min: 2 }), D.num('Front wheels, from the middle', 'car.front.inOut', 'mm', { min: 8 }), D.num('Rear wheels, from the middle', 'car.rear.inOut', 'mm', { min: 8 }), D.num('Axle Ø', 'car.axleD', 'mm', { min: 1, max: 5 })) + '<div class="hint">Raid tyres are 24 to 27 mm in 1/32 and 28 to 30 on trucks, about 10 to 11 wide. Rules ask for at most 70 mm over the tyres in 1/32, and 75 for trucks.</div>') +
        D.S('need', 'What you need', '', D.kv([
          ['Motor', D.esc(m.name.replace(/ \(.*/, ''))], ['Gears', `${g.gearT} / ${g.pinionT}`], ['Rear belt', `MXL, ${L.belt.rear.teeth} teeth`], ...(p.drive === 'both' ? [['Front belt', `MXL, ${L.belt.front.teeth} teeth`]] : []),
          ['Pulleys', p.drive === 'both' ? `${p.belts.midRear}, ${p.belts.rear}, ${p.belts.midFront}, ${p.belts.front} teeth` : `${p.belts.midRear}, ${p.belts.rear} teeth`],
          ['Shock absorbers', ENDS.reduce((k, e) => k + ({ two: 2, one: 1, none: 0 })[(e === 'front' ? p.fs : p.rs).kind], 0)], ['Bearings, outside Ø', `2 × ${D.f2(p.front.seat)}, 2 × ${D.f2(p.rear.seat)}, 2 × ${D.f2(p.shaft.seat)}`],
          ...ENDS.filter((e) => (e === 'front' ? p.fs : p.rs).kind !== 'none').map((e) => [`Steel pin, ${e} shocks`, `${D.f2((e === 'front' ? p.fs : p.rs).pin)} mm, ${D.f1(L.yo[0] - L.yo[1])} long`]), ...(p.arm.on ? [['Hinge pin', `${D.f2(p.arm.pin)} mm, ${D.f1(p.arm.w + 2 * p.arm.room + 6)} long`]] : []),
          ['Small screws', `${(p.plates.separate ? 2 * L.blocks.length : 0) + (p.motor.bar ? 2 * L.barAt.length : 0)} × ${D.f2(p.plates.screw + 0.4)} mm`],
        ]) + '<div class="hint">Together: the middle shaft from the side, then the motor and its bar, the axles through plates and shocks, the pulleys with their belts, the gear, the pinion and the wheels.</div>') +
        D.about('<div class="note">The springs push the axles down in their slots and carry the car. When a wheel meets a bump its end of the axle goes up, and over a dip it drops. The shaft in the middle does not move, so the belts can follow both axles.</div>');
    },
    axles(d) {
      const p = d.raid!, L = raidLayout(d);
      return D.head('Raid', 'Axles and travel', 'How far each axle goes up and down in its slots, and the bearing it runs in.') + move(d) +
        ENDS.map((e) => D.S(e, `${Name[e]} axle`, `up ${D.f2(p[e].up)} · down ${D.f2(p[e].down)}`, g2(n('Goes up, at most', `${e}.up`, 'mm', { min: 0, max: 12 }), n('Drops, at most', `${e}.down`, 'mm', { min: 0, max: 12 }), n('Bearing, outside Ø', `${e}.seat`, 'mm', { min: 2.4, max: 10 }), n('Play in the slot', `${e}.play`, 'mm', { min: 0, max: 1 }), n('Slot leans back', `${e}.lean`, '°', { min: -40, max: 40 })) +
          D.kv([['Plate left under the slot', `${D.f1((e === 'front' ? L.zf : L.zr) - p[e].down - p[e].seat / 2 - p[e].play - L.floor)} mm`], ['The axle tilts, at most', `${D.f1(L.tilt[e])}°`]]), { open: true })).join('') +
        D.S('low', 'Left over the track', `${D.f1(Math.min(...Object.values(L.low)))} mm`, D.kv([['Floor', `${D.f1(L.low.floor)} mm`], [L.along ? 'Crown gear' : 'Gear', `${D.f1(L.low.gear)} mm`], ['Pulleys on the middle shaft', `${D.f1(L.low.pulley)} mm`], ['Motor', `${D.f1(L.low.motor)} mm`]]) + '<div class="hint">With both axles all the way up: the car sinks as far as they rise.</div>') +
        D.about('<div class="note">A slot that leans the same way as the shock takes the side load off the axle, but it makes the belt longer and shorter as the axle moves.</div>');
    },
    shocks(d) {
      const p = d.raid!, L = raidLayout(d), one = (e: RaidEnd) => {
        const k = e === 'front' ? 'fs' : 'rs', q: RaidShocks = p[k], now = Object.entries(SHOCKS).find(([, s]) => s.len === q.len && s.travel === q.travel)?.[0] ?? '', printed = q.make === 'printed', ends = [shockAt(L, e, p[e].up), shockAt(L, e, -p[e].down)], sink = raidSink(q);
        if (q.kind === 'none') return D.S(k, `${Name[e]} shocks`, 'none', seg('kind', [['two', 'Two'], ['one', 'One'], ['none', 'None']], q.kind, `data-k="${k}"`) + '<div class="note">The axle then only hangs in its slots.</div>', { open: true });
        return D.S(k, `${Name[e]} shocks`, `${q.kind === 'one' ? 'one' : 'two'} · ${D.f2(q.len)} long · leaning ${D.f2(q.lean)}°`, `
          ${seg('kind', [['two', 'Two'], ['one', 'One'], ['none', 'None']], q.kind, `data-k="${k}"`)}
          <label class="f">Size<select class="num" data-raidpick="${k}">${[['', 'My own sizes'], ...Object.entries(SHOCKS).map(([id, s]) => [id, s.name])].map(([v, t]) => `<option value="${v}" ${v === now ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
          ${g2(n('Length at its longest', `${k}.len`, 'mm', { min: 8, max: 50 }), n('Travel', `${k}.travel`, 'mm', { min: 0.5, max: 30 }), n('Leans back', `${k}.lean`, '°', { min: -60, max: 60 }), n('Pressed in, car standing', `${k}.stand`, '× travel', { min: 0.05, max: 0.95 }), n('From the plate, sideways', `${k}.side`, 'mm', { min: 1, max: 20 }), n('Pin through the arms Ø', `${k}.pin`, 'mm', { min: 1, max: 6 }))}
          ${D.kv([['Length it needs', `${D.f1(Math.min(...ends))} to ${D.f1(Math.max(...ends))} mm`], ['Length it has', `${D.f1(q.len - q.travel)} to ${D.f1(q.len)} mm`], ['Its pin stands', `${D.f1(L.arm[e].z)} mm over the track`]])}
          <label class="f">Spring</label>${g2(n('Weight on each wheel', `${k}.load`, 'g', { min: 2, max: 500 }), n('Your spring (0: worked out)', `${k}.rate`, 'g/mm', { min: 0, max: 500 }), n('Spring Ø', `${k}.springD`, 'mm', { min: 2, max: 10 }))}
          ${D.kv([['Spring that suits', `${D.f1(springFor(q))} g per mm`], ...(q.rate > 0 ? [['The car then stands', Math.abs(sink) < 0.1 ? 'as drawn' : `${D.f1(Math.abs(sink))} mm ${sink > 0 ? 'lower' : 'higher'}`]] : [])])}
          <label class="f">You use</label>${seg('make', [['bought', 'Bought shocks'], ['printed', 'Printed ones']], q.make, `data-k="${k}"`)}
          ${printed ? g2(n('Steel rod Ø', `${k}.rod`, 'mm', { min: 0.8, max: 4 }), n('Eye round the axle, width', `${k}.eyeW`, 'mm', { min: 1, max: 8 }), n('Eye wall', `${k}.eyeWall`, 'mm', { min: 0.6, max: 5 }), n('Cap Ø', `${k}.capD`, 'mm', { min: 2.5, max: 12 }), n('Cap length', `${k}.capL`, 'mm', { min: 2, max: 20 }), n('Pin beside the rod', `${k}.offset`, 'mm', { min: 0, max: 10 })) + '<div class="hint">Frame prints the eyes and the caps. You add a steel rod, glued in the eye, and a spring. The rod slides through the cap, past the pin.</div>' : '<div class="hint">The three sizes are the ones Mitoos sells. Measure yours if they are from another maker.</div>'}`, { open: true });
      };
      return D.head('Raid', 'Shock absorbers', 'They hang on the arms and push the axles down. The spring carries the car.') + move(d) + one('front') + one('rear') +
        `<div class="row"><button class="btn sm ghost" data-act="raid" data-do="same">Make the rear ones like the front</button></div>` +
        D.about('<div class="note">Press a spring on a kitchen scale and see how many grams it takes for each millimetre: that is the number to type. The more a shock leans, the softer it works.</div><div class="note">One shock in the middle lets the axle tilt freely, so the slots stop it. MadMax makes them like that.</div>');
    },
    plates(d) {
      const p = d.raid!, L = raidLayout(d);
      return D.head('Raid', 'Side plates', 'Two upright plates with the slots for the axles and the arms for the shocks.') +
        D.S('made', 'How they are made', p.plates.separate ? 'plates of their own' : 'in one part with the floor', D.chk('Side plates of their own, screwed to the floor', 'raid.plates.separate') + (p.plates.separate ? g2(n('Screw thread Ø', 'plates.screw', 'mm', { min: 0.8, max: 4 }), n('Hole for the screw', 'plates.hole', 'mm', { min: 1, max: 5 })) : '') + '<div class="hint">Printed lying flat they are strong the way the arms need it. In one part with the floor, the arms stand up from the bed and break more easily.</div>', { open: true }) +
        D.S('size', 'Size', `${D.f2(p.plates.t)} thick · ${D.f1(L.yo[0] - L.yo[1])} over both`, g2(n('Thickness', 'plates.t', 'mm', { min: 0.8, max: 10 }), n('Between them (0: fits the motor)', 'plates.inside', 'mm', { min: 0, max: 90 }), n('Past the front axle', 'plates.ahead', 'mm', { min: 3, max: 40 }), n('Past the rear axle', 'plates.behind', 'mm', { min: 3, max: 40 }), n('Plate over the slots', 'plates.over', 'mm', { min: 0.6, max: 15 }), n('Extra height', 'plates.high', 'mm', { min: 0, max: 30 }), n('Arms, width', 'plates.armW', 'mm', { min: 3, max: 20 }), n('Rounded corners', 'plates.round', 'mm', { min: 0, max: 8 })), { open: true }) +
        D.S('open', 'Openings', p.plates.windows ? `${p.plates.windows} on each side` : 'none', g2(n('Openings (0: none)', 'plates.windows', '', { int: true, min: 0, max: 16 }), n('Height, at most', 'plates.winH', 'mm', { min: 1, max: 25 }), n('Plate left between them', 'plates.winEdge', 'mm', { min: 1, max: 12 })) + '<div class="hint">They take weight out. Frame keeps them clear of the slots, the bearings and the motor.</div>', { open: true });
    },
    floor(d) {
      const p = d.raid!, L = raidLayout(d);
      return D.head('Raid', 'Floor and blocks', 'The floor between the plates, and the blocks the plates are screwed to.') +
        D.S('floor', 'Floor', `${D.f2(p.floor.t)} thick`, g2(n('Thickness', 'floor.t', 'mm', { min: 0.6, max: 6 }), n('Room round motor and gear', 'floor.room', 'mm', { min: 0, max: 3 }), n('Openings (0: none)', 'floor.windows', '', { int: true, min: 0, max: 12 }), n('Floor left between them', 'floor.edge', 'mm', { min: 1, max: 15 })) + '<div class="hint">The motor lies in a pocket, so the floor stays closed under it. Where less than 0.6 mm would be left, it goes through.</div>', { open: true }) +
        (p.plates.separate ? D.S('blocks', 'Blocks', `${L.blocks.length} on each side`, g2(n('Length', 'blocks.len', 'mm', { min: 2, max: 20 }), n('Width', 'blocks.w', 'mm', { min: 2, max: 15 }), n('Height', 'blocks.h', 'mm', { min: 2, max: 15 })) + D.chk('Frame picks their places', 'raid.blocks.auto') +
          (p.blocks.auto ? D.kv(L.blocks.map((x, i) => [`Block ${i + 1}`, `${D.f1(x)} mm from the front axle`])) : `${p.blocks.at.map((_, i) => `<div class="g2">${n(`Block ${i + 1}, along`, `blocks.at.${i}`, 'mm', { ax: true })}<button class="btn sm ghost" data-act="raid" data-do="delblock" data-i="${i}">Remove</button></div>`).join('')}<div class="row"><button class="btn sm ghost" data-act="raid" data-do="addblock">Add a block</button></div>`), { open: true }) : '');
    },
    motor(d) {
      const p = d.raid!, L = raidLayout(d), m = motorOf(d), sc = motorScrews(d);
      return D.head('Raid', 'Motor and shaft', 'The motor stands still in the chassis and turns the shaft in the middle.') +
        D.S('motor', 'Motor', `${L.along ? 'lengthwise' : 'across'}`, D.sel('Motor', 'drivetrain.motor', choicesFor(d, 'motor')) + D.sel('Gears', 'drivetrain.gear', choicesFor(d, 'gear')) + D.sel('The gear is on the', 'drivetrain.drives', { right: 'Right side', left: 'Left side' }) +
          g2(n('From the rear axle to the motor', 'motor.back', 'mm', { min: 1, max: 60 }), n('Higher than the rear axle', 'motor.up', 'mm', { min: -10, max: 10 }), n('Off the middle, to the gear’s side', 'motor.side', 'mm', { min: -15, max: 15 }), n('Play round the can', 'motor.play', 'mm', { min: 0, max: 2 }), L.along ? D.num('From the can to the shaft', 'drivetrain.faceGap', 'mm', { min: 4, max: 60 }) : '') +
          D.kv([['Middle shaft', `${D.f1(L.wb - L.lx)} mm ahead of the rear axle`], ['Motor shaft sticks out', `${D.f1(m.shaftOut)} mm`], ...(L.along ? [] : [['It needs', `${D.f1(L.reach)} mm`]])]), { open: true }) +
        D.S('hold', 'What holds it', [L.along && p.motor.screws ? 'its screws' : '', p.motor.bar ? 'a bar' : ''].filter(Boolean).join(' and ') || 'nothing', (L.along ? g2(n('Wall at its shaft end', 'motor.wall', 'mm', { min: 0.8, max: 8 })) + (sc.pitch > 0 ? D.chk('Holes for the motor’s own screws', 'raid.motor.screws') : '') : '') + D.chk('A bar over the motor', 'raid.motor.bar') + (p.motor.bar ? g2(n('Bar, along the car', 'motor.barW', 'mm', { min: 2, max: 20 }), n('Bar, height', 'motor.barT', 'mm', { min: 2, max: 12 }), n('Room over the can', 'motor.barRoom', 'mm', { min: 0, max: 5 })) + '<div class="hint">The bar also ties the two plates together. Put a strip of tape under it if the motor can move.</div>' : ''), { open: true }) +
        D.S('shaft', 'Middle shaft', `Ø${D.f2(p.shaft.d)}`, g2(n('Shaft Ø', 'shaft.d', 'mm', { min: 1, max: 5 }), n('Bearing, outside Ø', 'shaft.seat', 'mm', { min: 1.2, max: 10 }), ...(L.along ? [] : [n('From the plate to the gear', 'shaft.gearGap', 'mm', { min: 0.1, max: 8 }), n('Gear, width with its boss', 'shaft.gearW', 'mm', { min: 0.5, max: 10 }), n('Pinion, width', 'shaft.pinionW', 'mm', { min: 0.5, max: 10 })])));
    },
    belts(d) {
      const p = d.raid!, L = raidLayout(d), both = p.drive === 'both', row = (e: RaidEnd) => D.kv([[`${Name[e]} belt`, `${L.belt[e].teeth} teeth · ${D.f1(L.belt[e].teeth * p.belts.pitch)} mm`], ['Slack, car standing', `${D.f1(L.belt[e].slack)} mm`], ['Pulleys apart', `${D.f1(L.belt[e].c)} mm`]]);
      return D.head('Raid', 'Belts and pulleys', 'A toothed belt from the middle shaft to each axle.') + `<label class="f">The belts drive</label>${seg('drive', [['both', 'All four wheels'], ['rear', 'The rear wheels']], p.drive)}` +
        D.S('rear', 'Rear belt', `${L.belt.rear.teeth} teeth`, g2(n('Pulley on the shaft', 'belts.midRear', 'teeth', { int: true, min: 8 }), n('Pulley on the axle', 'belts.rear', 'teeth', { int: true, min: 8 }), n('Your belt (0: worked out)', 'belts.rearTeeth', 'teeth', { int: true, min: 0 })) + row('rear'), { open: true }) +
        (both ? D.S('front', 'Front belt', `${L.belt.front.teeth} teeth`, g2(n('Pulley on the shaft', 'belts.midFront', 'teeth', { int: true, min: 8 }), n('Pulley on the axle', 'belts.front', 'teeth', { int: true, min: 8 }), n('Your belt (0: worked out)', 'belts.frontTeeth', 'teeth', { int: true, min: 0 })) + row('front'), { open: true }) : '') +
        D.S('size', 'Sizes', `pulleys ${D.f2(p.belts.pulleyW)} wide`, g2(n('Pulley width', 'belts.pulleyW', 'mm', { min: 1, max: 12 }), n('Pulley flange past the belt', 'belts.flange', 'mm', { min: 0, max: 4 }), n('Belt width', 'belts.beltW', 'mm', { min: 0.5, max: 10 }), n('Belt thickness', 'belts.beltT', 'mm', { min: 0.3, max: 4 }), n('Tooth pitch', 'belts.pitch', 'mm', { min: 0.3, max: 5 }), n('Air to the plate (0: worked out)', 'belts.air', 'mm', { min: 0, max: 10 })) + (L.along && both ? D.chk('Swap the belts’ sides', 'raid.belts.swap') : '') + `<div class="hint">Belts for slot cars are MXL: ${MXL} mm from tooth to tooth, 2 to 2.3 mm wide, in 40 to 100 teeth. The pulleys tilt with their axle, so they need some air beside the plate.</div>`) +
        D.about('<div class="note">Frame picks a belt that is long enough for the farthest point of the travel. So it has some slack with the car standing: that is as it should be. A smaller pulley on the front axle runs the front wheels a little faster.</div>');
    },
    arm(d) {
      const p = d.raid!, a = p.arm, L = raidLayout(d), g = guideOf(d, p.guide);
      return D.head('Raid', 'Guide arm', 'A long arm under the front axle that keeps the guide in the slot while the car moves over it.') + D.chk('Use a guide arm', 'raid.arm.on') + (!a.on ? '<div class="note">Without it the car has no guide.</div>' :
        D.S('guide', 'Guide', D.esc(g?.name ?? 'none'), D.sel('Guide', 'raid.guide', choicesFor(d, 'guide')) + g2(n('Guide, along', 'arm.guide', 'mm', { ax: true, max: 0 }), n('Wall round its post', 'arm.wall', 'mm', { min: 0.6, max: 6 }), n('Height round its post', 'arm.bossH', 'mm', { min: 1, max: 20 })) + D.kv([['Hole for the post', `${D.f2(g?.hole ?? 0)} mm`], ['Guide lead', `${D.f1(L.wb - a.guide)} mm`]]), { open: true }) +
        D.S('arm', 'Arm', `${D.f1(L.hinge.len)} long`, g2(n('Width', 'arm.w', 'mm', { min: 2, max: 25 }), n('Thickness', 'arm.t', 'mm', { min: 0.8, max: 8 }), n('Room beside it', 'arm.room', 'mm', { min: 0.1, max: 3 }), n('Hole for a spring or rubber (0: none)', 'arm.hook', 'mm', { min: 0, max: 4 })), { open: true }) +
        D.S('hinge', 'Hinge and drop', `drops ${D.f2(a.drop)}°`, g2(n('Hinge, along', 'arm.hinge', 'mm', { ax: true, min: 2, max: 90 }), n('Hinge over the floor', 'arm.hingeUp', 'mm', { min: -1, max: 8 }), n('Hinge pin Ø', 'arm.pin', 'mm', { min: 0.8, max: 5 }), n('Drops, at most', 'arm.drop', '°', { min: 0, max: 40 }), n('Tail behind the hinge', 'arm.tail', 'mm', { min: 0, max: 30 })) + D.kv([['The guide drops', `${D.f1(L.hinge.len * Math.tan((a.drop * Math.PI) / 180))} mm`]]) + '<div class="hint">The tail runs under a small bridge, which stops the drop. A light spring or a rubber band through the hole pushes the guide down.</div>', { open: true }));
    },
    body(d) {
      const p = d.raid!, b = p.body;
      return D.head('Raid', 'Body posts', 'Lugs on the side plates that the body is screwed to.') +
        D.S('posts', 'Posts', `${b.posts.length}${b.mirror ? ' on each side' : ''}`, D.chk('The same on both sides', 'raid.body.mirror') + b.posts.map((_, i) => `<label class="f">Post ${i + 1}</label>${g2(n('Along', `body.posts.${i}.along`, 'mm', { ax: true }), n('From the middle', `body.posts.${i}.side`, 'mm', { min: -60, max: 60 }), n('Top, over the floor’s underside', `body.posts.${i}.h`, 'mm', { min: 2, max: 80 }), `<button class="btn sm ghost" data-act="raid" data-do="delpost" data-i="${i}">Remove</button>`)}`).join('') + '<div class="row"><button class="btn sm ghost" data-act="raid" data-do="addpost">Add a post</button></div>', { open: true }) +
        D.S('size', 'Sizes', `Ø${D.f2(b.d)} · hole ${D.f2(b.hole)}`, g2(n('Lug Ø', 'body.d', 'mm', { min: 2, max: 15 }), n('Hole for the screw', 'body.hole', 'mm', { min: 0.8, max: 6 }), n('Lug thickness', 'body.t', 'mm', { min: 0.8, max: 8 })), { open: true });
    },
  };
  const panel = (id: string) => (d: Design) => (d.raid ? PAGES[id](d) : '');

  function act(el: Acted) {
    const d = D.design(), p = d.raid, v = el.dataset.v;
    if (!p) return;
    switch (el.dataset.do) {
      case 'turn': { if (d.drivetrain.layout === v) return; const said = turnRaidMotor(d, v as 'inline' | 'sidewinder'); if (said.length) D.toast(`The car got ${said.join(', and ')}.`); break; }
      case 'drive': p.drive = v === 'rear' ? 'rear' : 'both'; break;
      case 'kind': p[el.dataset.k as 'fs' | 'rs'].kind = v as RaidShocks['kind']; break;
      case 'make': p[el.dataset.k as 'fs' | 'rs'].make = v as RaidShocks['make']; break;
      case 'same': p.rs = { ...structuredClone(p.fs), load: p.rs.load }; break;
      case 'addblock': p.blocks.at.push(Math.round(d.car.wheelbase / 3)); break;
      case 'delblock': p.blocks.at.splice(+el.dataset.i, 1); break;
      case 'addpost': p.body.posts.push({ along: Math.round(d.car.wheelbase / 2), side: p.body.posts[0]?.side ?? 18, h: p.body.posts[0]?.h ?? 24 }); break;
      case 'delpost': p.body.posts.splice(+el.dataset.i, 1); break;
      case 'level': Object.assign(pose.front, { at: 0, one: 0 }); Object.assign(pose.rear, { at: 0, one: 0 }); D.sync(); D.panel(); return;
      case 'twist': Object.assign(pose.front, { at: 0, one: 1 }); Object.assign(pose.rear, { at: 0, one: -1 }); D.sync(); D.panel(); return;
      default: return;
    }
    D.commit();
  }
  // A slider moved: the drawing at once, the 3D view as soon as it is built.
  function input(el: HTMLInputElement) {
    const [e, k] = (el.dataset.raid ?? '').split('.') as [RaidEnd, 'at' | 'one'], v = Math.abs(+el.value) < 0.04 ? 0 : +el.value;
    if (!pose[e]) return;
    pose[e][k] = v;
    const box = document.getElementById('raidbox');
    if (box) box.innerHTML = boxes(D.design());
    D.sync();
  }
  // Picking a shock that is sold sets its length, travel and pin.
  function pick(el: HTMLSelectElement) {
    const p = D.design().raid, s = SHOCKS[el.value];
    if (!p || !s) return;
    Object.assign(p[el.dataset.raidpick as 'fs' | 'rs'], { len: s.len, travel: s.travel, pin: s.pin });
    D.commit();
  }
  // After a field changed: blocks set by hand start where Frame had them.
  function changed(path: string) {
    const d = D.design(), p = d.raid!;
    if (path === 'raid.blocks.auto' && !p.blocks.auto) p.blocks.at = raidLayout({ ...d, raid: { ...p, blocks: { ...p.blocks, auto: true } } }).blocks;
  }
  // Which pages differ from a new raid chassis, for the list of steps.
  function changedPages(d: Design): Record<string, number> {
    const a = d.raid!, b = newRaidParts(d.scale === '1/24' ? 'raid107' : 'raid94'), diff = (x: any, y: any): number => (x && typeof x === 'object' ? Object.keys(x).reduce((k, key) => k + diff(x[key], y?.[key]), 0) : x === y ? 0 : 1);
    return { main: a.drive === b.drive ? 0 : 1, axles: diff(a.front, b.front) + diff(a.rear, b.rear), shocks: diff(a.fs, b.fs) + diff(a.rs, b.rs), plates: diff(a.plates, b.plates), floor: diff(a.floor, b.floor) + diff(a.blocks, b.blocks), motor: diff(a.motor, b.motor) + diff(a.shaft, b.shaft), belts: diff(a.belts, b.belts), arm: diff(a.arm, b.arm) + (a.guide === b.guide ? 0 : 1), body: diff(a.body, b.body) };
  }
  const levelOut = () => { Object.assign(pose.front, { at: 0, one: 0 }); Object.assign(pose.rear, { at: 0, one: 0 }); shown = null; asked = ''; };
  return { panel, act, input, pick, posed, changed, changedPages, sideDrawing, level: levelOut, moved: () => !level() };
}
