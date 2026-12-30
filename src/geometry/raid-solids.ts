// The solids of the raid chassis (raid.ts): the floor with its blocks, the side plates with their slots and arms, the bar
// over the motor, the guide's arm and the shocks. And whether everything moves free: see raidSweep.
import type { CrossSection, Manifold, ManifoldToplevel } from 'manifold-3d';
import { fixFor, gearOf, guideOf, motorOf, motorScrews, type Check, type Design } from '../model.ts';
import { raidChecks, raidLayout, raidPose, type RaidEnd, type RaidLayout, type RaidShocks } from '../raid.ts';

/** What the engine lends: its kernel and the small shapes it has made of it. */
export interface Shapes {
  Manifold: ManifoldToplevel['Manifold']; CrossSection: ManifoldToplevel['CrossSection'];
  K: <T extends { delete(): void }>(o: T) => T;
  rect(x0: number, y0: number, x1: number, y1: number): CrossSection; u2(l: CrossSection[]): CrossSection; u3(l: Manifold[]): Manifold;
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Manifold;
  cylX(y: number, z: number, x0: number, x1: number, r: number): Manifold; cylY(x: number, z: number, y0: number, y1: number, r: number): Manifold; cylZ(x: number, y: number, z0: number, z1: number, r: number): Manifold;
}
export interface RaidPart { name: string; solid: Manifold; print?: Manifold; show?: boolean; own?: boolean }
export interface RaidBuilt { solid: Manifold; extras: RaidPart[]; notes: Check[]; floor: Manifold; plates: Manifold[] }

const D2R = Math.PI / 180, ENDS: RaidEnd[] = ['front', 'rear'];
const go = (tool: string) => ({ label: 'Go there', act: `raid-${tool}` });

export function buildRaid(S: Shapes, d: Design): RaidBuilt {
  const { CrossSection, K, rect, u2, u3, box, cylX, cylY } = S, L = raidLayout(d), p = L.p, m = motorOf(d), notes: Check[] = [], extras: RaidPart[] = [];
  const fix = fixFor(d, 'other'), bfix = d.printer.boreFix ?? d.printer.holeFix, hole = (dia: number, by = fix) => Math.max(0.1, (dia + by) / 2), fBody = fixFor(d, 'body'), seat = (dia: number) => Math.max(0.1, (dia + bfix) / 2), round = (x: number, z: number, r: number) => K(K(CrossSection.circle(r, 48)).translate([x, z]));
  const z0 = L.floor, zt = z0 + p.floor.t, sep = p.plates.separate, xs = (end: RaidEnd) => (end === 'front' ? 0 : L.wb), za = (end: RaidEnd) => (end === 'front' ? L.zf : L.zr), hull = (l: CrossSection[]) => K(CrossSection.hull(l));
  // A side view (x along the car, z up) made into a plate from y0 to y1.
  const plate = (cs: CrossSection, y0: number, y1: number) => K(K(K(cs.extrude(y1 - y0)).rotate([90, 0, 0])).translate([0, y1, 0]));

  // ---- the side plates, seen from the side
  const slot = (end: RaidEnd, extra = 0) => { const q = p[end], sl = Math.tan(q.lean * D2R), r = seat(q.seat + 2 * q.play) + extra, x = xs(end), z = za(end); return hull([round(x + q.up * sl, z + q.up, r), round(x - q.down * sl, z - q.down, r)]); };
  const lugT = p.body.t, posts = p.body.posts.flatMap((q) => (p.body.mirror && Math.abs(q.side) > 0.01 ? [q, { ...q, side: -q.side }] : [q]));
  const blockZ = zt + p.blocks.h / 2, barAt = L.barZ + p.motor.barT / 2, bw = p.blocks.w;
  const side = (i: 0 | 1) => {
    const out = i ? -1 : 1, r = p.plates.round, tab = Math.max(p.plates.screw + 3, p.plates.hole + 2.6) / 2 + 0.6;
    const parts = [K(CrossSection.ofPolygons([[[L.x0, z0], [L.x1, z0], [L.x1, L.roof.rear + p.plates.high], [L.x0, L.roof.front + p.plates.high]]]))];
    for (const end of ENDS) if ((end === 'front' ? p.fs : p.rs).kind !== 'none') {
      const a = L.arm[end], w = p.plates.armW / 2, foot = Math.max(z0 + w, L.roof[end] + p.plates.high - w), x = xs(end) + (a.x - xs(end)) * 0.25;
      parts.push(hull([round(x, foot, w), round(a.x, a.z, w)]));
    }
    if (p.motor.bar) for (const x of L.barAt) parts.push(hull([rect(x - tab, z0 + 1, x + tab, z0 + 2), round(x, barAt, tab)]));
    for (const q of posts) if (Math.sign(q.side || 1) === out && Math.abs(q.side) > Math.abs(L.yo[i])) parts.push(rect(q.along - p.body.d / 2 - 1, z0 + 1, q.along + p.body.d / 2 + 1, z0 + q.h));
    let cs = u2(parts);
    // Rounded corners, inside and out: the arms run into the plate without a sharp notch.
    if (r > 0.05) cs = K(K(K(cs.offset(r, 'Round')).offset(-2 * r, 'Round')).offset(r, 'Round'));
    const cut: CrossSection[] = [slot('front'), slot('rear'), round(L.lx, L.zl, seat(p.shaft.seat))];
    for (const end of ENDS) { const q = end === 'front' ? p.fs : p.rs; if (q.kind !== 'none') cut.push(round(L.arm[end].x, L.arm[end].z, hole(q.pin))); }
    if (!L.along) {
      // The motor drops in from above: an opening for its boss or its endbell, up to the top.
      const face = (L.s > 0) === (i === 0) ? m.bossD : m.endD, w = seat(face) + 0.1;
      cut.push(round(L.mx, L.zm, w), rect(L.mx - w, L.zm, L.mx + w, 400));
    }
    if (p.motor.bar) for (const x of L.barAt) cut.push(round(x, barAt, hole(p.plates.hole)));
    // In one part with the floor the hinge's pin goes in through the plates.
    if (!sep && p.arm.on) cut.push(round(L.hinge.x, L.hinge.z, hole(p.arm.pin) + 0.1));
    if (sep) for (const x of L.blocks) cut.push(round(x, blockZ, hole(p.plates.hole)));
    // Openings that take weight out, clear of everything that needs its wall.
    if (p.plates.windows > 0) {
      const e = p.plates.winEdge, n = p.plates.windows, a = p.front.seat / 2 + e + 1, b = L.wb - p.rear.seat / 2 - e - 1, step = (b - a + e) / n, lo = Math.max(z0 + e, zt + (sep ? p.blocks.h : 1) + 1.2), hi = Math.min(L.roof.front, L.roof.rear) + p.plates.high - e, h = Math.min(p.plates.winH, hi - lo);
      if (h > 2.4 && step - e > 1.5) {
        let win = u2(Array.from({ length: n }, (_, k) => { const x0 = a + k * step, x1 = x0 + step - e, rr = Math.min(1.2, h / 2 - 0.05, (x1 - x0) / 2 - 0.05), z1 = (lo + hi) / 2; return K(K(rect(x0 + rr, z1 - h / 2 + rr, x1 - rr, z1 + h / 2 - rr)).offset(rr, 'Round')); }));
        const keep = u2([slot('front', e), slot('rear', e), round(L.lx, L.zl, seat(p.shaft.seat) + e), ...(p.motor.bar ? L.barAt.map((x) => round(x, barAt, hole(p.plates.hole) + e)) : []), ...(!sep && p.arm.on ? [round(L.hinge.x, L.hinge.z, hole(p.arm.pin) + e)] : []), ...(L.along ? [] : [rect(L.mx - m.width / 2 - 1, 0, L.mx + m.width / 2 + 1, 400)])]);
        win = K(K(K(win.subtract(keep)).offset(-0.7, 'Round')).offset(0.7, 'Round'));
        if (!win.isEmpty()) cut.push(win);
      }
    }
    return K(cs.subtract(u2(cut)));
  };
  const plates = ([0, 1] as const).map((i) => {
    const y0 = Math.min(L.yi[i], L.yo[i]), y1 = Math.max(L.yi[i], L.yo[i]), lugs: Manifold[] = [];
    // A lug for each body post past the plate: its top is the post's height.
    for (const q of posts) if (Math.sign(q.side || 1) === (i ? -1 : 1) && Math.abs(q.side) > Math.abs(L.yo[i])) {
      const s = i ? -1 : 1, w = p.body.d / 2, flat = K(K(CrossSection.hull([rect(q.along - w - 1, Math.min(L.yi[i], L.yo[i]) + 0.01, q.along + w + 1, Math.max(L.yi[i], L.yo[i]) - 0.01), round(q.along, q.side, w)])).subtract(round(q.along, q.side, hole(p.body.hole, fBody))));
      lugs.push(K(K(flat.extrude(lugT)).translate([0, 0, z0 + q.h - lugT])));
      // A brace under it, so it stands on more than its own edge.
      if (Math.abs(q.side) - hole(p.body.hole, fBody) - 0.8 > Math.abs(L.yo[i]) + 0.8) lugs.push(plateY(q.along, L.yo[i], s * Math.min(Math.abs(q.side) - hole(p.body.hole, fBody) - 0.8, Math.abs(L.yo[i]) + 5), z0 + q.h - lugT, s));
    }
    return u3([plate(side(i), y0, y1), ...lugs]);
  });
  // A thin upright triangle across the car, from the plate at `y0` out to `y1`, under z.
  function plateY(x: number, y0: number, y1: number, z: number, s: number) {
    const h = Math.abs(y1 - y0), tri = K(CrossSection.ofPolygons([[[0, -h], [h, 0.01], [0, 0.01]]]));
    return K(K(K(tri.extrude(1.6)).rotate([90, 0, s > 0 ? 90 : -90])).translate([x + (s > 0 ? -0.8 : 0.8), y0 - s * 0.05, z]));
  }

  // ---- the floor, seen from above
  const inY = (i: 0 | 1) => (sep ? L.yi[i] : L.yi[i] + (i ? -0.2 : 0.2)), fr = p.floor.room, arm = p.arm, wa = arm.w / 2 + arm.room;
  let floor2 = rect(L.x0, inY(1), L.x1, inY(0));
  const holes: CrossSection[] = [];
  const mw = L.along ? [L.mx - L.half - 0.05, L.my - m.width / 2 - p.motor.play, L.mx + L.half + m.endL + fr, L.my + m.width / 2 + p.motor.play] : [L.mx - m.width / 2 - fr, Math.max(L.yi[1] + 0.6, L.my - L.half), L.mx + m.width / 2 + fr, Math.min(L.yi[0] - 0.6, L.my + L.half)];
  // Where the motor comes down into the floor it lies in a pocket; only where too little floor is left does it go through.
  const under = L.zm - m.height / 2 - 0.15 - z0, pocket = under < p.floor.t && under >= 0.6;
  if (under < 0.6) holes.push(rect(mw[0], mw[1], mw[2], mw[3]));
  if (L.along && L.zl - L.gr < zt + 0.4) { const r = Math.sqrt(Math.max(1, (L.gr + 0.6) ** 2 - Math.max(0, L.zl - zt) ** 2)); holes.push(rect(L.lx - r, L.gy - 2.6 - fr, L.lx + r, L.gy + 2.6 + fr)); }
  if (arm.on) holes.push(rect(L.x0 - 1, -wa, L.hinge.x + Math.max(arm.tail, arm.t / 2 + arm.pin / 2 + 1) + 1.2, wa));
  if (p.floor.windows > 0) {
    const e = p.floor.edge, a = (arm.on ? L.hinge.x + arm.tail + 6 : p.front.seat) + e, b = (L.along ? L.lx - L.gr : L.lx - 6) - 4 - e, n = p.floor.windows, step = (b - a + e) / n, y0 = L.yi[1] + bw + e, y1 = L.yi[0] - bw - e;
    if (step - e > 2 && y1 - y0 > 2) for (let k = 0; k < n; k++) holes.push(K(K(rect(a + k * step + 1, y0 + 1, a + (k + 1) * step - e - 1, y1 - 1)).offset(1, 'Round')));
  }
  if (holes.length) floor2 = K(floor2.subtract(u2(holes)));
  const add: Manifold[] = [K(K(floor2.extrude(p.floor.t)).translate([0, 0, z0]))], cut: Manifold[] = [];
  if (sep) for (const x of L.blocks) for (const i of [0, 1] as const) {
    const s = i ? 1 : -1, a = L.yi[i], b = a + s * bw;
    add.push(box(x - p.blocks.len / 2, Math.min(a, b), z0, x + p.blocks.len / 2, Math.max(a, b), zt + p.blocks.h));
    cut.push(cylY(x, blockZ, Math.min(a, b) - 0.01, Math.max(a, b) + 0.01, Math.max(0.3, (p.plates.screw + fix) / 2)));
  }
  // The motor along the car: a wall at its shaft end, with its screw holes.
  const wallX = L.mx - L.half - 0.05;
  if (L.along) {
    const x1 = wallX, x0 = x1 - p.motor.wall, top = Math.min(L.zm + m.bossD / 2 + 2.4, L.barZ - 0.2), sc = motorScrews(d);
    add.push(box(x0, L.yi[1] + (sep ? 0.1 : -0.2), z0, x1, L.yi[0] - (sep ? 0.1 : -0.2), top));
    const br = seat(m.bossD) + 0.1;
    cut.push(cylX(L.my, L.zm, x0 - 1, x1 + 1, br), box(x0 - 1, L.my - br, L.zm, x1 + 1, L.my + br, top + 1));
    if (p.motor.screws && sc.pitch > 0) for (const s of [1, -1]) { const a = sc.line * D2R; cut.push(cylX(L.my + sc.across + (s * sc.pitch * Math.cos(a)) / 2, L.zm + sc.up + (s * sc.pitch * Math.sin(a)) / 2, x0 - 1, x1 + 1, hole(sc.hole))); }
    // The crown turns next to it.
    cut.push(cylY(L.lx, L.zl, L.gy - 2.6 - fr, L.gy + 2.6 + fr, L.gr + 0.6));
  }
  // The hinge of the guide's arm: two blocks beside the slit, and a bridge over its tail that stops the drop.
  const hr = Math.max(arm.t / 2, arm.pin / 2 + 1), h = L.hinge;
  if (arm.on) {
    const bh = h.z + arm.pin / 2 + 1.4, bx1 = h.x + Math.max(arm.tail + 1.5, 3.2), bz = tailTop(L) + Math.tan(arm.drop * D2R) * Math.max(1, arm.tail - 0.8);
    for (const s of [1, -1]) add.push(box(h.x - 3.2, s > 0 ? wa : -wa - 3, z0, bx1, s > 0 ? wa + 3 : -wa, Math.max(bh, arm.tail > 2 ? bz + 1.6 : 0)));
    if (arm.tail > 2) add.push(box(h.x + arm.tail - 1.5, -wa - 0.1, bz, bx1, wa + 0.1, bz + 1.6));
    cut.push(cylY(h.x, h.z, -wa - 4, wa + 4, hole(arm.pin)));
  }
  if (pocket) cut.push(box(mw[0], L.along ? mw[1] : L.yi[1] - 1, z0 + under, mw[2], L.along ? mw[3] : L.yi[0] + 1, zt + 0.01));
  let floor = u3(add);
  if (cut.length) floor = K(floor.subtract(u3(cut)));
  const solid = sep ? floor : u3([floor, ...plates]);

  // ---- the loose parts
  const flat = (s: Manifold, turn: [number, number, number]) => { const q = K(s.rotate(turn)), b = q.boundingBox(); return K(q.translate([0, 0, -b.min[2]])); };
  if (sep) plates.forEach((s, i) => extras.push({ name: i ? 'left side plate' : 'right side plate', solid: s, print: flat(s, [i ? -90 : 90, 0, 0]) }));
  if (p.motor.bar) {
    const bite = Math.max(0.3, (p.plates.screw + fix) / 2), s = K(box(L.barX - L.barW / 2, L.yi[1] + 0.1, L.barZ, L.barX + L.barW / 2, L.yi[0] - 0.1, L.barZ + p.motor.barT).subtract(u3(L.barAt.flatMap((x) => [cylY(x, barAt, L.yi[1], L.yi[1] + 9, bite), cylY(x, barAt, L.yi[0] - 9, L.yi[0], bite)]))));
    extras.push({ name: 'motor bar', solid: s, print: flat(s, [0, 0, 0]) });
    if (p.motor.barT < p.plates.screw + 1.6 || L.barW < p.plates.screw + 1.8) notes.push({ ok: false, title: 'The motor bar is too thin for its screws', text: `Make it at least ${(p.plates.screw + 1.8).toFixed(1)} mm both ways.`, act: go('motor') });
  }
  if (arm.on) { const a = armSolid(S, d, L, hr); extras.push({ name: 'guide arm', solid: a, print: flat(K(a.rotate([0, armTilt(L), 0])), [0, 0, 0]) }); extras.push({ name: 'hinge pin', solid: cylY(h.x, h.z, -wa - 3, wa + 3, arm.pin / 2 - 0.02), own: true }); }
  for (const end of ENDS) {
    const q = end === 'front' ? p.fs : p.rs;
    if (q.kind === 'none') continue;
    extras.push({ name: `${end} shock pin`, solid: cylY(L.arm[end].x, L.arm[end].z, L.yo[1], L.yo[0], q.pin / 2 - 0.02), own: true });
    const pose = raidPose(L, end, p.pose?.[end].at ?? 0, p.pose?.[end].one ?? 0), all = shockYs(L, q).map((y) => shock(S, L, end, y, pose.t, pose.tilt));
    if (q.make === 'printed') {
      const stand = shockYs(L, q).map((y) => shock(S, L, end, y, 0, 0, fix)), parts = (k: 'low' | 'cap') => u3(stand.map((s, i) => { const t = K(s[k].translate([0, -shockYs(L, q)[i], 0])), up = K(K(t.translate([-L.arm[end].x, 0, -L.arm[end].z])).rotate([0, -s.angle, 0])), b = up.boundingBox(); return K(up.translate([i * 12, 0, -b.min[2]])); }));
      extras.push({ name: `${end} shock eyes`, solid: u3(all.map((s) => s.low)), print: parts('low') }, { name: `${end} shock caps`, solid: u3(all.map((s) => s.cap)), print: parts('cap') }, { name: `${end} shock springs`, solid: u3(all.flatMap((s) => [s.spring, s.rod])), own: true });
    } else extras.push({ name: `${end} shocks`, solid: u3(all.flatMap((s) => [s.low, s.cap, s.spring, s.rod])), own: true });
  }
  // The belts, as they run now.
  extras.push({ name: 'belts', solid: u3(ENDS.filter((e) => e === 'rear' || p.drive === 'both').map((e) => { const q = raidPose(L, e, p.pose?.[e].at ?? 0, p.pose?.[e].one ?? 0); return belt(S, L, e, q.t, q.tilt); })), own: true });

  // ---- all there, and in one piece?
  for (const e of extras) if (e.solid.status() !== 'NoError' || !(e.solid.volume() > 0.05)) throw Error(`The ${e.name} came out empty. One of its sizes leaves nothing to build; undo the last change.`);
  const parts = solid.decompose().map(K).filter((s) => s.volume() > 0.05).length;
  if (parts > 1) notes.push({ ok: false, title: sep ? 'The floor comes out in pieces' : 'The chassis comes out in pieces', text: `It is in ${parts} pieces. ${arm.on ? 'Make the guide arm narrower or shorter, or t' : 'T'}he openings in the floor smaller.`, act: go('floor') });
  else notes.push({ ok: true, title: sep ? 'A floor and two side plates' : 'One part', text: sep ? `They are screwed together with ${2 * L.blocks.length} small screws${p.motor.bar ? ', and two more for the bar over the motor' : ''}.` : 'Floor and side plates are printed as one part, standing up.' });
  if (!sep) notes.push({ ok: false, soft: true, title: 'The arms are printed standing up', text: 'A knock can break them off between two layers. Side plates of their own are printed lying flat and are far stronger (Plates › Side plates of their own).', act: go('plates') });
  for (const s of plates) if (s.decompose().map(K).filter((q) => q.volume() > 0.05).length > 1) { notes.push({ ok: false, title: 'A side plate comes out in pieces', text: 'Its openings cut it through. Make the openings smaller, or the plate higher.', act: go('plates') }); break; }
  // Is there plastic round every hole that a screw or a pin goes through?
  const thin = new Set<string>(), holesAt: [string, number, number, number][] = [...(sep ? L.blocks.map((x): [string, number, number, number] => ['the screws in the blocks', x, blockZ, hole(p.plates.hole)]) : []), ...(p.motor.bar ? L.barAt.map((x): [string, number, number, number] => ['the screws of the motor bar', x, barAt, hole(p.plates.hole)]) : []), ...ENDS.filter((e) => (e === 'front' ? p.fs : p.rs).kind !== 'none').map((e): [string, number, number, number] => [`the ${e} shocks’ pin`, L.arm[e].x, L.arm[e].z, hole((e === 'front' ? p.fs : p.rs).pin)]), ['the middle shaft', L.lx, L.zl, seat(p.shaft.seat)]];
  for (const [i, s] of plates.entries()) for (const [what, x, z, r] of holesAt) {
    const y0 = Math.min(L.yi[i], L.yo[i]) + 0.1, y1 = Math.max(L.yi[i], L.yo[i]) - 0.1, ring = K(cylY(x, z, y0, y1, r + 0.8).subtract(cylY(x, z, y0 - 1, y1 + 1, r + 0.1)));
    if (K(ring.intersect(s)).volume() < 0.93 * ring.volume()) thin.add(what);
  }
  if (thin.size) notes.push({ ok: false, title: 'A hole in the side plates has too little plastic round it', text: `Look at ${[...thin].join(', and ')}. Move it, or make the plate higher or its openings smaller.`, act: go('plates') });
  notes.push(...raidChecks(d));
  return { solid, extras, notes, floor, plates };
}

const tailTop = (L: RaidLayout) => L.hinge.z + L.p.arm.t / 2;
/** How far the arm slopes from its hinge down to the guide, in degrees. */
export const armTilt = (L: RaidLayout) => (Math.atan((L.hinge.z - (L.hinge.gz + L.p.arm.t / 2)) / L.hinge.len) / D2R) * -1;
function armSolid(S: Shapes, d: Design, L: RaidLayout, hr: number): Manifold {
  const { K, CrossSection, u3, cylY, cylZ, box } = S, a = L.p.arm, h = L.hinge, fix = fixFor(d, 'other'), g = guideOf(d, L.p.guide), bore = ((g?.hole ?? 3.7) + fixFor(d, 'guide')) / 2, R = bore + a.wall;
  const c = (x: number, z: number, r: number) => K(K(CrossSection.circle(r, 32)).translate([x, z])), t = a.t / 2, side = (l: CrossSection[]) => K(K(K(K(CrossSection.hull(l)).extrude(a.w)).rotate([90, 0, 0])).translate([0, a.w / 2, 0]));
  const parts = [side([c(h.gx, h.gz + t, t), c(h.x, h.z, t)]), cylY(h.x, h.z, -a.w / 2, a.w / 2, hr), cylZ(h.gx, 0, h.gz, h.gz + a.bossH, R)];
  if (a.tail > 2) parts.push(box(h.x, -a.w / 2, h.z - t, h.x + a.tail, a.w / 2, h.z + t));
  const cut = [cylZ(h.gx, 0, h.gz - 3, h.gz + a.bossH + 1, bore), cylY(h.x, h.z, -a.w, a.w, (a.pin + fix) / 2 + 0.05), box(h.gx - 20, -40, h.gz - 9, h.gx + R + 0.5, 40, h.gz)];
  if (a.hook > 0.2) cut.push(cylZ(h.x - h.len * 0.35, 0, -9, 40, (a.hook + fix) / 2));
  return K(u3(parts).subtract(u3(cut)));
}
const shockYs = (L: RaidLayout, q: RaidShocks) => (q.kind === 'one' ? [L.mid] : q.kind === 'two' ? [L.yi[0] - q.side, L.yi[1] + q.side] : []);
// One shock, with its axle `t` up from standing and tilted `tilt` degrees: the eye round the axle, the rod, the spring and the
// cap on its pin. The rod passes beside the pin, so it can go up past it.
function shock(S: Shapes, L: RaidLayout, end: RaidEnd, y: number, t: number, tilt: number, fix = 0) {
  const { Manifold, K, u3, cylY, cylZ } = S, q = end === 'front' ? L.p.fs : L.p.rs, k = L.arm[end], lean = Math.tan(L.p[end].lean * D2R), rise = t + Math.tan(tilt * D2R) * (y - L.mid), x = (end === 'front' ? 0 : L.wb) + rise * lean, z = (end === 'front' ? L.zf : L.zr) + rise;
  const off = q.make === 'printed' ? q.offset : 0, D = Math.hypot(k.x - x, k.z - z), len = Math.sqrt(Math.max(1, D * D - off * off)), ang = (Math.atan2(k.x - x, k.z - z) - Math.atan2(off, len)) / D2R;
  const place = (s: Manifold) => K(K(s.rotate([0, ang, 0])).translate([x, y, z])), er = L.ar + 0.15 + q.eyeWall, boss = er + 2.6, cap0 = len - q.capL / 2, eyeB = L.ar + 0.15 + fix / 2, w = q.eyeW / 2;
  // The eye's bore opens to both sides: the axle tilts in it.
  const flare = Math.max(0.05, w * Math.tan(Math.max(L.tilt[end], 4) * D2R) + 0.1);
  const bore = (s: 1 | -1) => K(K(Manifold.cylinder(w + 0.01, eyeB, eyeB + flare, 32)).rotate([s > 0 ? -90 : 90, 0, 0]));
  const rod = Math.max(cap0 + q.capL + 0.5, end ? q.len - q.capL / 2 + q.capL * 0.7 : 0);
  const low = place(K(u3([cylY(0, 0, -w, w, er + flare * 0.6), cylZ(0, 0, L.ar + 0.6, boss, Math.min(q.capD / 2, q.springD / 2 - 0.1))]).subtract(u3([bore(1), bore(-1), cylZ(0, 0, eyeB + 0.4, boss + 1, (q.rod + fix) / 2)]))));
  const cap = place(K(u3([cylZ(0, 0, cap0, cap0 + q.capL, q.capD / 2), ...(off ? [cylY(off, len, -q.capD / 2, q.capD / 2, q.pin / 2 + 1.4), S.box(0, -q.capD / 2, len - q.pin / 2 - 0.6, off, q.capD / 2, len + q.pin / 2 + 0.6)] : [])]).subtract(u3([cylZ(0, 0, cap0 - 1, cap0 + q.capL + 1, (q.rod + fix) / 2 + 0.1), cylY(off, len, -9, 9, (q.pin + fix) / 2 + 0.05)]))));
  const sr = q.springD / 2, spring = place(K(cylZ(0, 0, boss, Math.max(boss + 0.5, cap0), sr).subtract(cylZ(0, 0, boss - 1, cap0 + 1, Math.max(0.3, sr - 0.5)))));
  return { low, cap, spring, rod: place(cylZ(0, 0, eyeB + 0.4, q.make === 'printed' ? rod : cap0 + 1, q.rod / 2)), angle: ang, len: D };
}
// A belt from the middle shaft to its axle's pulley, which stands where the axle is.
function belt(S: Shapes, L: RaidLayout, end: RaidEnd, t: number, tilt: number) {
  const { Manifold, K, cylY } = S, b = L.p.belts, y = end === 'front' ? L.yf : L.yr, w = b.beltW / 2, a = end === 'front' ? L.pmf : L.pmr, c = end === 'front' ? L.pf : L.pr;
  const run = (ra: number, rc: number, half: number) => K(Manifold.hull([cylY(L.lx, L.zl, y - half, y + half, ra), tilted(S, L, end, t, tilt, (x, z) => cylY(x, z, y - half, y + half, rc))]));
  return K(run(a + b.beltT * 0.55, c + b.beltT * 0.55, w).subtract(run(Math.max(0.5, a - b.beltT * 0.45), Math.max(0.5, c - b.beltT * 0.45), w + 0.5)));
}
// Something round the axle, turned with it.
function tilted(S: Shapes, L: RaidLayout, end: RaidEnd, t: number, tilt: number, make: (x: number, z: number) => Manifold) {
  const x = (end === 'front' ? 0 : L.wb) + t * Math.tan(L.p[end].lean * D2R), z = (end === 'front' ? L.zf : L.zr) + t, s = make(x, z);
  // In slots that lean, one end up is also further back: the axle turns a little as seen from above.
  const yaw = Math.atan(Math.tan(tilt * D2R) * Math.tan(L.p[end].lean * D2R)) / D2R;
  return tilt ? S.K(S.K(S.K(S.K(s.translate([-x, -L.mid, -z])).rotate([tilt, 0, 0])).rotate([0, 0, -yaw])).translate([x, L.mid, z])) : s;
}

// Do both axles, their pulleys, belts, shocks and tyres move free, through the whole travel, straight and with one wheel up
// and the other down? And the guide's arm? Against everything that stands still, and against each other.
export function raidSweep(full: Shapes, d: Design, built: RaidBuilt): Check[] {
  // Round things as polygons of 20 sides, as big as the circle at their corners: quicker, and hardly smaller between them.
  const { K: keep, Manifold } = full, round = (h: number, r: number) => keep(Manifold.cylinder(h, r, r, 20)), S: Shapes = { ...full, cylY: (x, z, y0, y1, r) => keep(keep(round(y1 - y0, r).rotate([-90, 0, 0])).translate([x, y0, z])), cylZ: (x, y, z0, z1, r) => keep(round(z1 - z0, r).translate([x, y, z0])) };
  const { K, u3, cylY, box } = S, L = raidLayout(d), p = L.p, m = motorOf(d), g = gearOf(d), met = new Map<string, { a: string; b: string; end: string; v: number }>(), boxes = new Map<Manifold, { min: number[]; max: number[] }>(), boxOf = (a: Manifold) => { let q = boxes.get(a); if (!q) boxes.set(a, (q = a.boundingBox())); return q; };
  const vol = (a: Manifold, b: Manifold) => { const p1 = boxOf(a), p2 = boxOf(b); return [0, 1, 2].some((i) => p1.min[i] > p2.max[i] || p1.max[i] < p2.min[i]) ? 0 : K(a.intersect(b)).volume(); };
  const mw = L.along ? [m.length, m.width] : [m.width, m.length], b = p.belts;
  const part = (n: string) => built.extras.find((e) => e.name === n)?.solid;
  const still: [string, Manifold][] = [['the floor', built.floor], ['a side plate', u3(built.plates)], ['the motor', box(L.mx - mw[0] / 2, L.my - mw[1] / 2, L.zm - m.height / 2, L.mx + mw[0] / 2 + (L.along ? m.endL : 0), L.my + mw[1] / 2, L.zm + m.height / 2)]];
  if (part('motor bar')) still.push(['the motor bar', part('motor bar')!]);
  still.push([L.along ? 'the crown gear' : 'the gear', cylY(L.lx, L.zl, L.gy - (L.along ? 2 : p.shaft.gearW / 2), L.gy + (L.along ? 2 : p.shaft.gearW / 2), L.gr)]);
  if (!L.along) still.push(['the pinion', cylY(L.mx, L.zm, L.py - p.shaft.pinionW / 2, L.py + p.shaft.pinionW / 2, g.pinionD / 2)]);
  const hub = (y: number, r: number) => cylY(L.lx, L.zl, y - b.pulleyW / 2, y + b.pulleyW / 2, r + b.flange), hubs = { rear: hub(L.yr, L.pmr), front: hub(L.yf, L.pmf) };
  const look = (end: string, a: string, sa: Manifold, bName: string, sb: Manifold, least = 0.25) => { const v = vol(sa, sb), key = `${a}|${bName}|${end}`; if (v > least && v > (met.get(key)?.v ?? 0)) met.set(key, { a, b: bName, end, v }); };
  // Still parts against each other.
  for (let i = 0; i < still.length; i++) for (let j = Math.max(i + 1, 2); j < still.length; j++) if (!/gear|pinion/.test(still[i][0]) || !/gear|pinion/.test(still[j][0])) look('', still[i][0], still[i][1], still[j][0], still[j][1], 0.6);
  const armS = part('guide arm');
  for (const end of ENDS) {
    const q = p[end], sh = end === 'front' ? p.fs : p.rs, w = d.car[end], used = end === 'rear' || p.drive === 'both', y = end === 'front' ? L.yf : L.yr, r = end === 'front' ? L.pf : L.pr, tilt = L.tilt[end] * 0.98, c0 = (q.up - q.down) / 2;
    for (const [t, ro] of [[-q.down, 0], [0, 0], [q.up, 0], [c0 / 2, tilt / 2], [c0 / 2, -tilt / 2], [c0, tilt], [c0, -tilt]] as [number, number][]) {
      const T = (make: (x: number, z: number) => Manifold) => tilted(S, L, end, t, ro, make), s = shockYs(L, sh).map((sy) => shock(S, L, end, sy, t, ro));
      const axle = T((x, z) => cylY(x, z, -w.inOut, w.inOut, L.ar)), tyres = T((x, z) => u3([1, -1].map((k) => cylY(x, z, k * w.inOut - w.tyreW / 2, k * w.inOut + w.tyreW / 2, w.tyreD / 2))));
      const mv: [string, Manifold][] = [['axle', axle], ['tyres', tyres]];
      if (used) mv.push(['pulley', T((x, z) => cylY(x, z, y - b.pulleyW / 2, y + b.pulleyW / 2, r + b.flange))], ['belt', belt(S, L, end, t, ro)]);
      if (s.length) mv.push(['shocks', u3(s.flatMap((k) => [k.low, k.cap, k.spring]))]);
      for (const [n, a] of mv) {
        for (const [bn, sb] of still) look(end, n, a, bn, sb);
        if (n !== 'belt') look(end, n, a, `the middle shaft’s ${end} pulley`, hubs[end]);
        look(end, n, a, `the ${end === 'front' ? 'rear' : 'front'} belt’s pulley`, hubs[end === 'front' ? 'rear' : 'front']);
        for (const [bn, sb] of mv) if (n < bn && !/^(axle|belt)\|(pulley|tyres)$/.test(`${n}|${bn}`)) look(end, n, a, `the ${bn}`, sb);
      }
      // The arm, with the guide on the track: the nose is down by as much as the front axle is up.
      if (end === 'front' && armS && !ro) {
        const a = Math.max(-p.arm.drop, Math.atan(t / L.hinge.len) / D2R), up = K(K(K(armS.translate([-L.hinge.x, 0, -L.hinge.z])).rotate([0, a, 0])).translate([L.hinge.x, 0, L.hinge.z]));
        for (const [n, s2] of [...still, ...mv.filter(([n]) => n !== 'belt').map(([n, s3]): [string, Manifold] => [`the front ${n}`, s3])]) look('', 'guide arm', up, n, s2, 0.4);
      }
    }
  }
  const TOOL: Record<string, string> = { axle: 'axles', tyres: 'axles', pulley: 'belts', belt: 'belts', shocks: 'shocks', 'guide arm': 'arm', 'the motor': 'motor', 'the floor': 'floor' };
  const said = [...met.values()].sort((a, c) => c.v - a.v).slice(0, 8).map(({ a, b: bn, end }): Check => ({ ok: false, title: `${end ? `The ${end} ${a}` : a[0].toUpperCase() + a.slice(1)} ${/s$/.test(a) ? 'run' : 'runs'} into ${bn}`, text: end ? 'Somewhere in the travel, or with one wheel up and the other down. Give it more room, or less travel.' : 'Move one of them, or make it smaller.', act: go(TOOL[a] ?? 'plates') }));
  return said.length ? said : [{ ok: true, title: 'Everything moves free', text: 'Tried through the whole travel, straight and with one wheel up and the other hanging down: axles, tyres, pulleys, belts, shocks and the guide arm.' }];
}
