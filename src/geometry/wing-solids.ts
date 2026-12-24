// The solids of a rear wing: blades that change across the car, legs with their feet shaped to the body, the ways
// of fixing them, tails that lie on the body, and how it all comes apart to print. Used by the engine (engine.ts),
// which frees every solid made here when it is done. Coordinates as in wings.ts: x along the car, y across, z up.
import type { CrossSection, Manifold, ManifoldToplevel } from 'manifold-3d';
import type { Check, Point } from '../model.ts';
import type { Ground, Wing, XZ } from '../wings.ts';
import { groundZ, holesOf, isShaped, isTail, legPose, legWidth, legYs, pinsOf, placeAt, plateOpenings, put, tailPoint, wingElements, wingSide } from '../wings.ts';

type MeshOut = { positions: Float32Array<ArrayBuffer>; indices: Uint32Array<ArrayBuffer>; volume: number };
interface Kernel {
  K: <T extends { delete(): void }>(o: T) => T;
  poly: (pts: Point[]) => CrossSection;
  box: (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => Manifold;
  cylZ: (x: number, y: number, z0: number, z1: number, r: number) => Manifold;
  u3: (list: Manifold[]) => Manifold;
  meshOf: (solid: Manifold) => MeshOut;
  pieceCount: (solid: Manifold) => number;
}
interface Leg { y: number; solid: Manifold; socket: Manifold; lay: (solid: Manifold) => Manifold }
interface Built { blades: Manifold[]; pads: Manifold[]; plates: Manifold[]; legs: Leg[]; tail: Manifold | null; inner: Manifold[] }
interface Part { name: string; solid: Manifold }

export function createWingSolids(wasm: ManifoldToplevel, { K, poly, box, cylZ, u3, meshOf, pieceCount }: Kernel) {
  const { Manifold, Mesh } = wasm;
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const minus = (a: Manifold, list: Manifold[]) => (list.length ? K(a.subtract(u3(list))) : a);
  // A side-view outline (x, z) pushed across the car from y0 for `len`.
  const across = (cs: CrossSection, y0: number, len: number, cuts = 0) => K(K(cs.extrude(len, cuts)).transform([1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, y0, 0, 1]));

  // ---------- the blades
  // Where the wing is cut across the car: closely enough to follow its curves, closer still at rounded tips.
  function cutsAcross(w: Wing, y0: number, y1: number): number[] {
    const half = w.span / 2, n = Math.min(110, Math.max(16, Math.ceil((y1 - y0) / Math.max(0.6, w.span / 90)))), ys = new Set<number>([y0, y1]);
    const add = (y: number) => { if (y > y0 + 0.02 && y < y1 - 0.02) ys.add(y); };
    for (let i = 1; i < n; i++) add(y0 + ((y1 - y0) * i) / n);
    add(0);
    if (w.tipR > 0) for (let i = 1; i <= 8; i++) for (const s of [1, -1]) add(s * (half - Math.min(w.tipR, half) * (1 - Math.sin((i / 8) * (Math.PI / 2)))));
    const all = [...ys].sort((a, b) => a - b), out = [all[0]];
    for (const y of all.slice(1, -1)) if (y - out[out.length - 1] > 0.05 && y1 - y > 0.05) out.push(y);
    return [...out, y1];
  }
  // A plain section taken across the car, everywhere where the wing has it.
  function sweep(w: Wing, pts: XZ[], y0: number, y1: number): Manifold {
    const cs = poly(pts);
    if (!isShaped(w)) return across(cs, y0, y1 - y0);
    const ys = cutsAcross(w, y0, y1), n = ys.length - 1, places = ys.map((y) => placeAt(w, y));
    const straight = across(cs, 0, n, n - 1);
    return K(straight.warp((v) => {
      const i = Math.min(n, Math.max(0, Math.round(v[1]))), [x, z] = put(w, places[i], [v[0], v[2]]);
      v[0] = x; v[1] = ys[i]; v[2] = z;
    }));
  }
  // The elements, each reaching to y = ±(half + tip) unless it has a width of its own.
  function bladesOf(w: Wing, tip: number): Manifold[] {
    const el = wingElements(w), half = w.span / 2, end = half + tip, flapEnd = w.flapW >= 100 ? end : (half * w.flapW) / 100;
    const last = el.flap ? flapEnd : end, gurneyEnd = w.gurneyW >= 100 ? last : Math.min(last, (half * w.gurneyW) / 100), out = [sweep(w, el.main.pts, -end, end)];
    if (el.flap) out.push(sweep(w, el.flap.pts, -flapEnd, flapEnd));
    if (el.flap2) out.push(sweep(w, el.flap2.pts, -flapEnd, flapEnd));
    if (el.gurney) out.push(sweep(w, el.gurney, -gurneyEnd, gurneyEnd));
    el.upper.forEach((u, i) => out.push(sweep(w, u.pts, i ? -flapEnd : -end, i ? flapEnd : end)));
    // The flap's supports, from end to end of it.
    const reach = Math.min(flapEnd, half) - w.ribT / 2;
    for (const rib of el.ribs) {
      const hull = K(poly(rib).hull());
      for (let i = 0; i < w.ribs; i++) {
        const y = w.ribs === 1 ? 0 : -reach + (2 * reach * i) / (w.ribs - 1);
        out.push(sweep(w, hull.toPolygons()[0] as XZ[], y - w.ribT / 2, y + w.ribT / 2));
      }
    }
    return out;
  }

  // ---------- the endplates
  // Leaned and turned about the middle of the plate, side by side: only sideways, so its outline stays what it was.
  const tilt = (w: Wing, s: number, b: { x0: number; x1: number; z0: number; z1: number }, back = false) => {
    const tz = Math.tan(rad(w.plateLean)) * s * (back ? -1 : 1), tx = Math.tan(rad(w.plateToe)) * s * (back ? -1 : 1), cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
    return (m: Manifold) => (tx || tz ? K(m.transform([1, tx, 0, 0, 0, 1, 0, 0, 0, tz, 1, 0, 0, -tx * cx - tz * cz, 0, 1])) : m);
  };
  function plateSolid(w: Wing, s: number): Manifold {
    const sd = wingSide(w), T = w.plateT, half = w.span / 2, open = plateOpenings(w, sd.box);
    let cs = poly(sd.plate);
    for (const o of open) cs = K(cs.subtract(poly(o)));
    const e = Math.min(w.plateEdge, T * 0.9), y = (from: number, len: number) => (s > 0 ? half + from : -half - from - len), list = [across(cs, y(0, T - e), T - e)];
    // The outer edge, rounded in steps.
    const n = 4;
    for (let i = 0; i < n && e > 0.02; i++) {
      const u = (i + 1) / n, step = K(cs.offset(-e * (1 - Math.sqrt(Math.max(0, 1 - u * u))) - 0.001, 'Round'));
      if (step.area() > 0.05) list.push(across(step, y(T - e + (e * i) / n - 0.001, e / n), e / n + 0.001));
    }
    // A foot along the lower edge, towards the wing (+) or away from it (-).
    if (w.plateFootW) {
      const strip = K(cs.intersect(poly([[sd.box.x0 - 1, sd.box.z0 - 1], [sd.box.x1 + 1, sd.box.z0 - 1], [sd.box.x1 + 1, sd.box.z0 + w.plateFootT], [sd.box.x0 - 1, sd.box.z0 + w.plateFootT]])));
      const W = Math.min(Math.abs(w.plateFootW), w.plateFootW > 0 ? half : Infinity);
      if (strip.area() > 0.02) list.push(w.plateFootW > 0 ? across(strip, s > 0 ? half - W : -half - 0.01, W + 0.01) : across(strip, y(T - e - 0.01, W), W + 0.01));
    }
    return u3(list);
  }

  // ---------- on the body
  // A solid between two heights over a patch of the car: `at` gives the place and the heights at (u, v), each 0..1.
  function patch(nu: number, nv: number, at: (u: number, v: number) => { x: number; y: number; lo: number; hi: number; hx?: number }): Manifold {
    const N = (nu + 1) * (nv + 1), pos = new Float32Array(N * 6), tri: number[] = [], id = (i: number, j: number, top: boolean) => (top ? N : 0) + j * (nu + 1) + i;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const q = at(i / nu, j / nv), a = id(i, j, false) * 3, b = id(i, j, true) * 3;
      pos[a] = q.x; pos[a + 1] = q.y; pos[a + 2] = q.lo;
      pos[b] = q.hx ?? q.x; pos[b + 1] = q.y; pos[b + 2] = Math.max(q.hi, q.lo + 0.02);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = id(i, j, true), b = id(i + 1, j, true), c = id(i + 1, j + 1, true), d = id(i, j + 1, true);
      tri.push(a, b, c, a, c, d, a - N, c - N, b - N, a - N, d - N, c - N);
    }
    const wall = (a: number, b: number) => tri.push(a, b, b + N, a, b + N, a + N);
    for (let i = 0; i < nu; i++) { wall(id(i, 0, false), id(i + 1, 0, false)); wall(id(i + 1, nv, false), id(i, nv, false)); }
    for (let j = 0; j < nv; j++) { wall(id(nu, j, false), id(nu, j + 1, false)); wall(id(0, j + 1, false), id(0, j, false)); }
    return K(new Manifold(new Mesh({ numProp: 3, vertProperties: pos, triVerts: new Uint32Array(tri) })));
  }
  // A flat patch of the car round (x, y), from `lo` under or over the body's surface to `hi`.
  const layer = (w: Wing, g: Ground | null, x: number, y: number, r: number, lo: number, hi: number) => {
    const n = Math.min(60, Math.max(2, Math.ceil((2 * r) / 0.5)));
    return patch(n, n, (u, v) => { const px = x - r + 2 * r * u, py = y - r + 2 * r * v, z = groundZ(w, px, py, g); return { x: px, y: py, lo: z + lo, hi: z + hi }; });
  };

  // ---------- the legs
  const plan = (L: number, W: number, r: number) => {
    const k = Math.min(r, L / 2 - 0.01, W / 2 - 0.01), a = L / 2 - Math.max(0, k), b = W / 2 - Math.max(0, k), core = poly([[-a, -b], [a, -b], [a, b], [-a, b]]);
    return k > 0.02 ? K(core.offset(k, 'Round')) : core;
  };
  const footSize = (w: Wing) => ({ L: w.legD + 2 * (w.footX || (w.fix === 'glue' ? 0.6 : 0.5)), W: legWidth(w) + 2 * (w.footY || 0.5) });
  const upright = (cs: CrossSection, x: number, y: number, turn: number, z0: number, z1: number) => K(K(K(cs.extrude(z1 - z0)).rotate([0, 0, turn])).translate([x, y, z0]));
  // What goes through the body from a place on it (a printed pin or a peg), and what is taken out of the leg there (a hole).
  function fixing(w: Wing, g: Ground | null, x: number, y: number, below: number, turn: number): { add: Manifold[]; cut: Manifold[] } {
    const z = groundZ(w, x, y, g), r = w.pinD / 2;
    if (w.fix === 'wire' || w.fix === 'screw') return { add: [], cut: [cylZ(x, y, z - 6, z + w.holeUp, (w.pinD + (w.fix === 'wire' ? w.fit : 0)) / 2)] };
    if (w.fix !== 'peg') return { add: [cylZ(x, y, z - below, z + 0.6, r)], cut: [] };
    // A peg: a shaft through the wall, a head that is wider under it, and a slot so that the head can close.
    const neck = w.wall + 0.15, head = below - neck, add = [cylZ(x, y, z - below + 0.05, z + 0.6, r * 0.7), cylZ(x, y, z - neck - 0.01, z + 0.6, r)];
    add.push(K(K(Manifold.cylinder(head, r * 0.65, r + w.barb)).translate([x, y, z - below])));
    const slot = r > 0.55 && w.legMaterial !== 'tpu' && !(w.legMaterial === '' && w.material === 'tpu') ? [K(K(box(-0.2, -r * 3, -below - 1, 0.2, r * 3, -Math.min(0.3, w.wall * 0.3)).rotate([0, 0, turn])).translate([x, y, z]))] : [];
    return { add: [minus(u3(add), slot)], cut: [] };
  }
  function legSolid(w: Wing, g: Ground | null, y: number): Leg {
    const side = wingSide(w, y), leg = side.leg, pose = legPose(w, y, side, g), W = legWidth(w), half = w.legD / 2, D = 20 + Math.abs(w.crown);
    // On past the body's surface, then cut off by it: the foot meets the body all over.
    const f = leg.foot[0], base = poly(leg.outline), down = poly([[f - half, leg.foot[1] + 0.8], [f + half, leg.foot[1] + 0.8], [f + half, leg.foot[1] - D], [f - half, leg.foot[1] - D]]);
    // Only below its lowest corners, so that a leaning or a bent leg keeps its own shape above the body.
    const zb = Math.min(...leg.outline.map((q) => q[1])), foot = K(down.intersect(poly([[f - 99, zb + 0.02], [f + 99, zb + 0.02], [f + 99, -99], [f - 99, -99]])));
    const wedge = K(poly([[f - half, groundLine(w, f - half)], [f + half, groundLine(w, f + half)], [f + half, zb - 0.02], [f - half, zb - 0.02]]).hull()), cs = K(K(base.add(foot)).add(wedge));
    const thin = w.legs === 'swan' ? w.neckT || Math.max(0.6, Math.min(w.legD * 0.45, 2)) : (w.legD * Math.min(100, w.legTop)) / 100, e = Math.min(w.legEdge, W * 0.45, thin * 0.35);
    // Softer edges, in steps: the leg narrows towards both of its sides.
    const n = e > 0.02 ? 3 : 0, slabs = [across(cs, -W / 2 + e, W - 2 * e)];
    for (let i = 0; i < n; i++) {
      const u = (i + 1) / n, step = K(cs.offset(-e * (1 - Math.sqrt(Math.max(0, 1 - u * u))) - 0.001, 'Round')), t = e / n;
      if (step.area() < 0.05) continue;
      slabs.push(across(step, W / 2 - e + t * i - 0.001, t + 0.001), across(step, -W / 2 + e - t * (i + 1), t + 0.001));
    }
    const stand = (m: Manifold) => K(K(K(K(m.translate([-pose.att[0], 0, -pose.att[1]])).rotate([pose.lean, 0, 0])).rotate([0, 0, pose.turn])).translate([pose.att[0], y, pose.att[1]]));
    const lay = (m: Manifold) => K(K(K(m.translate([-pose.att[0], -y, -pose.att[1]])).rotate([0, 0, -pose.turn])).rotate([-pose.lean, 0, 0]));
    const size = footSize(w), [fx, fy] = pose.foot, R = Math.max(size.L, size.W, w.bossD) * 0.75 + 3;
    const list = [stand(u3(slabs))], z = groundZ(w, fx, fy, g), under = layer(w, g, fx, fy, R + 2, -D - 30, 0);
    // A splayed leg goes on sideways past that patch: everything lower than the patch goes too.
    const wideR = w.splay ? (R + 2) * 2.5 : R + 2, wide = w.splay ? [layer(w, g, fx, fy, wideR, -D - 60, -0.03)] : [];
    const lowest = Math.min(...[-1, -0.5, 0, 0.5, 1].flatMap((a) => [-1, -0.5, 0, 0.5, 1].map((b) => groundZ(w, fx + a * wideR, fy + b * wideR, g)))), deep = box(fx - 99, fy - 99, lowest - 99, fx + 99, fy + 99, lowest - 0.01);
    if (w.fix === 'glue' || w.collar) list.push(K(upright(plan(size.L, size.W, w.footR), fx, fy, pose.turn, z - 15, z + 15).intersect(layer(w, g, fx, fy, R, -1, w.footT))));
    // An endplate that prints on its outer face has no foot on that side.
    if (w.legs === 'plates' && (w.printAs === 'parts' || w.printAs === 'stand') && list.length > 1) { const o = w.span / 2 + w.plateT; list[1] = K(list[1].intersect(box(-999, y > 0 ? -999 : -o, -999, 999, y > 0 ? o : 999, 999))); }
    const cuts: Manifold[] = [], pins: Manifold[] = [];
    for (const p of pose.pins) {
      const pz = groundZ(w, p.x, p.y, g);
      if (w.fix === 'wire' || w.fix === 'screw') list.push(cylZ(p.x, p.y, pz - 3, pz + w.bossH, w.bossD / 2));
      const q = fixing(w, g, p.x, p.y, p.below, pose.turn);
      pins.push(...q.add);
      cuts.push(...q.cut);
    }
    const solid = minus(minus(u3(list), [under, ...wide, deep]), cuts), grown = K(cs.offset(Math.max(0.001, w.fit), 'Miter'));
    return { y, solid: pins.length ? u3([solid, ...pins]) : solid, socket: stand(across(grown, -W / 2 - w.fit, W + 2 * w.fit)), lay };
  }
  const groundLine = (w: Wing, x: number) => -Math.tan(rad(w.deck)) * x + 0.05;
  // Where a leg holds the wing: a pad that follows the section, in two steps, on the leg's side of it.
  function padSolid(w: Wing, y: number): Manifold[] {
    if (w.padL <= 0 || w.legs === 'plates') return [];
    const side = wingSide(w, y), s = side.main, up = w.legs === 'swan', f = w.attach / 100, a = s.top(f), b = s.bottom(f), mid: XZ = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const att = side.leg.att, neck = up ? (w.neckT || Math.max(0.6, Math.min(w.legD * 0.45, 2))) / 2 : 0, c = Math.cos(rad(s.angle)), d = Math.sin(rad(s.angle)), cs = poly(s.pts);
    const out: Manifold[] = [], ox = mid[0] + (att[0] + neck - mid[0]) * (up ? 1 : 0), H = 40;
    for (const [k, t] of [[1, 0.5], [0.72, 1]] as const) {
      const h = (w.padL / 2) * k, sgn = up ? 1 : -1, at = (u: number, v: number): XZ => [ox + u * c - v * d, mid[1] + u * d + v * c];
      const window = poly([at(-h, 0), at(h, 0), at(h, sgn * H), at(-h, sgn * H)]), shape = K(K(cs.offset(w.padT * t, 'Round')).intersect(window));
      const W = Math.max(legWidth(w) * 0.6, w.padW) * (k === 1 ? 1 : 0.8);
      if (shape.area() > 0.01) out.push(across(shape, y - W / 2, W));
    }
    return out;
  }

  // ---------- tails that lie on the body
  function tailSolid(w: Wing, g: Ground | null): Manifold {
    const half = w.span / 2, nv = Math.min(120, Math.max(24, Math.ceil(w.span / 0.6))), nu = Math.min(80, Math.max(20, Math.ceil(w.chord / 0.35)));
    const pins: Manifold[] = [], cuts: Manifold[] = [];
    const solid = patch(nu, nv, (u, v) => { const y = -half + w.span * v; return { y, ...tailPoint(w, u, y, g) }; });
    for (const y of legYs(w)) for (const p of pinsOf(w)) { const q = fixing(w, g, p.x, y, p.below, 0); pins.push(...q.add); cuts.push(...q.cut); }
    if (w.fix === 'wire' || w.fix === 'screw') {
      const boss = holesOf(w).map((h) => { const z = groundZ(w, h.x, h.y, g); return cylZ(h.x, h.y, z - 3, z + w.bossH, w.bossD / 2); });
      const under = patch(20, 20, (u, v) => { const x = -10 + (w.chord + 20) * u, y = -half - 5 + (w.span + 10) * v, z = groundZ(w, x, y, g); return { x, y, lo: z - 40, hi: z }; });
      return minus(minus(u3([solid, ...boss]), [under]), cuts);
    }
    return u3([solid, ...pins]);
  }
  // A small plate for inside the body, with the same holes: it spreads the load on a thin body.
  function innerPlates(w: Wing, g: Ground | null): Manifold[] {
    if (!w.inner) return [];
    const holes = holesOf(w, g), tail = isTail(w), size = footSize(w), d = w.fix === 'screw' ? w.pinD + 0.3 : w.pinD + 2 * w.fit;
    return legYs(w).map((y) => {
      const pose = tail ? null : legPose(w, y, undefined, g), mine = tail ? holes.filter((h) => h.y === y) : pose!.pins, c = tail ? [w.chord * 0.45, y] : pose!.foot;
      const L = (tail ? w.chord * 0.45 : size.L) + 3, W = (tail ? 5 : size.W) + 3;
      const flat = upright(plan(L, W, 1.2), 0, 0, 0, 0, w.innerT), t = rad(-(pose?.turn ?? 0));
      return minus(flat, mine.map((h) => { const dx = h.x - c[0], dy = h.y - c[1]; return cylZ(dx * Math.cos(t) - dy * Math.sin(t), dx * Math.sin(t) + dy * Math.cos(t), -1, w.innerT + 1, d / 2); }));
    });
  }

  // ---------- together
  // `pocket`: the wing's ends go half way into the endplates, which print apart.
  function make(w: Wing, g: Ground | null, pocket: boolean): Built {
    if (isTail(w)) return { blades: [], pads: [], plates: [], legs: [], tail: tailSolid(w, g), inner: innerPlates(w, g) };
    const T = w.plateT, half = w.span / 2, b = wingSide(w).box, lean = !!(w.plateLean || w.plateToe), none = w.plate === 'none';
    const swing = lean ? Math.abs(Math.tan(rad(w.plateLean))) * (b.z1 - b.z0) + Math.abs(Math.tan(rad(w.plateToe))) * (b.x1 - b.x0) : 0, tip = none ? 0 : pocket ? T / 2 : T * 0.4;
    let blades = bladesOf(w, tip + swing / 2);
    if (lean && !none) {
      // The ends follow a leaning endplate: whatever would stick out of it is cut off.
      const off = [1, -1].map((s) => tilt(w, s, b)(box(b.x0 - 20, s > 0 ? half + tip : -half - tip - 60, b.z0 - 20, b.x1 + 20, s > 0 ? half + tip + 60 : -half - tip, b.z1 + 20)));
      blades = blades.map((m) => minus(m, off));
    }
    return { blades, pads: pocket && padOnFlat(w) ? [] : legYs(w).flatMap((y) => padSolid(w, y)), plates: none ? [] : [1, -1].map((s) => tilt(w, s, b)(plateSolid(w, s))), legs: legYs(w).map((y) => legSolid(w, g, y)), tail: null, inner: innerPlates(w, g) };
  }
  // Printed apart on its flat side, the wing has no pads there: it would stand on them.
  const padOnFlat = (w: Wing) => w.profile === 'race' && w.flat === (w.legs === 'swan' ? 'top' : 'under');
  const whole = (b: Built) => u3([...b.blades, ...b.pads, ...b.plates, ...b.legs.map((l) => l.solid), ...(b.tail ? [b.tail] : [])]);
  function check(solid: Manifold, what = 'The wing') {
    if (solid.status() !== 'NoError' || solid.isEmpty()) throw Error(`${what} could not be built. Check its sizes.`);
    return solid;
  }
  // The wing as it stands on the car.
  function stand(w: Wing, g: Ground | null, notes: Check[]) {
    const b = make(w, g, false), all = check(whole(b)), pieces = pieceCount(all), flat = K(K(all.rotate([90, 0, 0])).project());
    if (pieces > 1) notes.push({ ok: false, title: 'The legs do not reach the wing', text: 'Some part stands on its own. Move where the legs hold the wing, or the legs themselves.' });
    return { mesh: meshOf(all), volume: all.volume(), legVolume: b.legs.reduce((m, l) => m + l.solid.volume(), 0), pieces, notes, side: flat.toPolygons().map((r) => r.map(([x, y]) => [x, y])) };
  }

  // ---------- to print
  const drop = (m: Manifold) => { const q = m.boundingBox(); return K(m.translate([-q.min[0], -q.min[1], -q.min[2]])); };
  const flip = (m: Manifold) => K(m.rotate([180, 0, 0]));
  // Everything beside each other on the bed, 3 mm apart, in rows.
  function layOut(parts: Part[], width: number): Manifold[] {
    let x = 0, y = 0, row = 0;
    return parts.map(({ solid }) => {
      const m = drop(solid), [L, W] = m.boundingBox().max;
      if (x > 0 && x + L > width) { x = 0; y += row + 3; row = 0; }
      const out = K(m.translate([x, y, 0]));
      x += L + 3; row = Math.max(row, W);
      return out;
    });
  }
  function print(w: Wing, g: Ground | null, test: boolean) {
    const parts = test ? testPieces(w, g) : partsOf(w, g);
    // Spare legs, then the whole set as often as asked.
    const legs = parts.filter((p) => p.name.startsWith('leg'));
    if (!test) for (let i = 0; i < w.spareLegs && legs.length; i++) parts.push({ name: `spare ${legs[i % legs.length].name} ${i + 1}`, solid: legs[i % legs.length].solid });
    const n = test ? 1 : w.copies, all = Array.from({ length: n }, () => parts).flat();
    for (const p of parts) check(p.solid, `The ${p.name}`);
    const laid = u3(layOut(all, Math.max(w.span * 1.3, 60)));
    return { mesh: meshOf(laid), pieces: pieceCount(laid), files: parts.map((p) => ({ name: p.name, mesh: meshOf(drop(p.solid)) })) };
  }
  function partsOf(w: Wing, g: Ground | null): Part[] {
    const b = make(w, g, w.printAs === 'parts'), inner = b.inner.map((solid, i) => ({ name: `inside plate ${i + 1}`, solid }));
    if (b.tail) {
      // On the slope it stands on, so that its underside lies on the bed.
      const flat = K(b.tail.rotate([0, -w.deck, 0]));
      return [...(w.printAs === 'split' ? halves(w, flat) : [{ name: 'tail', solid: flat }]), ...inner];
    }
    if (w.printAs === 'one') return [{ name: 'wing', solid: flip(whole(b)) }, ...inner];
    // Endplates that reach the body keep their legs; other legs come apart and fit into sockets.
    const fixed = w.legs === 'plates', sockets = fixed ? [] : b.legs.map((l) => l.socket), side = b.legs.map((l) => l.solid);
    const legs = fixed ? [] : b.legs.map((l, i) => ({ name: `leg ${i + 1}`, solid: K(l.lay(l.solid).rotate([90, 0, 0])) })), T = w.plateT, half = w.span / 2;
    if (w.printAs === 'parts') {
      const body = minus(u3([...b.blades, ...b.pads]), sockets), out: Part[] = [];
      // Each piece turns by the angle of the largest element in it.
      const spots = [0, half * 0.5, half * 0.9].map((y) => { const s = wingSide(w, y); return [s.main, s.flap, s.flap2, ...s.upper].filter((q) => !!q); });
      const angleOf = (p: Manifold) => {
        const q = p.boundingBox(), size = (s: { lead: XZ; te: XZ }) => Math.hypot(s.te[0] - s.lead[0], s.te[1] - s.lead[1]);
        const inIt = spots.flat().filter((s) => { const x = (s.lead[0] + s.te[0]) / 2, z = (s.lead[1] + s.te[1]) / 2; return x > q.min[0] && x < q.max[0] && z > q.min[2] - 0.5 && z < q.max[2] + 0.5; });
        return inIt.sort((a, b) => size(b) - size(a))[0]?.angle ?? w.angle;
      };
      const pieces = body.decompose().map(K).filter((p) => p.volume() > 0.05).sort((p, q) => p.boundingBox().min[0] - q.boundingBox().min[0]);
      pieces.forEach((p, i) => {
        // On its flat side if it has one, else upside down.
        const level = w.flat === 'none' ? p : K(p.rotate([0, pieces.length > 1 ? angleOf(p) : w.angle, 0]));
        out.push({ name: pieces.length === 1 ? 'blade' : `blade ${i + 1}`, solid: w.flat === 'under' ? level : flip(level) });
      });
      const sd = wingSide(w, half), box0 = wingSide(w).box, shapes = [sd.main, ...(w.flapW >= 100 ? [sd.flap, sd.flap2] : []), ...sd.upper.filter((_, i) => !i || w.flapW >= 100)].flatMap((s) => (s ? [poly(s.pts)] : []));
      if (sd.gurney && w.gurneyW >= 100 && (!sd.flap || w.flapW >= 100)) shapes.push(poly(sd.gurney));
      const ends = K(K(wasm.CrossSection.union(shapes)).offset(Math.max(0.001, w.fit), 'Miter'));
      if (w.plate !== 'none') [1, -1].forEach((s, i) => {
        const cut = across(ends, s > 0 ? half - 0.1 : -half - T / 2 - 0.05, T / 2 + 0.15), plate = fixed ? b.plates[i] : tilt(w, s, box0, true)(b.plates[i]), legHere = fixed ? [side[s > 0 ? 1 : 0]] : [];
        // On its outer face: the pocket faces up.
        out.push({ name: s > 0 ? 'endplate right' : 'endplate left', solid: K(u3([minus(plate, [cut]), ...legHere]).rotate([s > 0 ? -90 : 90, 0, 0])) });
      });
      return [...out, ...legs, ...inner];
    }
    const top = minus(u3([...b.blades, ...b.pads, ...b.plates, ...(fixed ? side : [])]), sockets);
    // Standing on its left endplate, the span straight up.
    if (w.printAs === 'stand') return [{ name: 'wing', solid: K(top.rotate([90, 0, 0])) }, ...legs, ...inner];
    if (w.printAs === 'split') return [...halves(w, top).map((p) => ({ ...p, solid: flip(p.solid) })), ...legs, ...inner];
    return [{ name: 'wing', solid: flip(top) }, ...legs, ...inner];
  }
  // Cut in the middle, the right half with a tongue that locks into the left one, seen from above.
  function halves(w: Wing, solid: Manifold): Part[] {
    const q = solid.boundingBox(), m = placeAt(w, 0), L = w.chord * m.k, cx = m.back + L * 0.5, a = L * 0.13, b = L * 0.22, t = Math.min(4, L * 0.35), far = w.span + 50;
    const right = K(poly([[-99 + q.min[0], 0], [q.max[0] + 99, 0], [q.max[0] + 99, far], [q.min[0] - 99, far]]).add(poly([[cx - a, 0.01], [cx - b, -t], [cx + b, -t], [cx + a, 0.01]])));
    const prism = (cs: CrossSection) => K(K(cs.extrude(q.max[2] - q.min[2] + 4)).translate([0, 0, q.min[2] - 2]));
    return [{ name: 'right half', solid: K(solid.intersect(prism(right))) }, { name: 'left half', solid: K(solid.subtract(prism(K(right.offset(Math.max(0.001, w.fit), 'Miter'))))) }];
  }
  // One leg, and the piece of the wing it goes into: to try the fit, and the hole in the body, before printing it all.
  function testPieces(w: Wing, g: Ground | null): Part[] {
    if (isTail(w) || w.legs === 'plates') throw Error('A test piece needs a wing on legs of their own.');
    const b = make(w, g, false), leg = b.legs[b.legs.length - 1], r = Math.max(4, w.padW / 2 + 2), q = wingSide(w, leg.y).main.pts, xs = q.map((p) => p[0]), zs = q.map((p) => p[1]);
    const slice = K(minus(u3([b.blades[0], ...b.pads]), [leg.socket]).intersect(box(Math.min(...xs) - 5, leg.y - r, Math.min(...zs) - 9, Math.max(...xs) + 5, leg.y + r, Math.max(...zs) + 9)));
    return [{ name: 'piece of the wing', solid: flip(slice) }, { name: 'leg', solid: K(leg.lay(leg.solid).rotate([90, 0, 0])) }];
  }
  // The strip to drill through: flat, or shaped to the body so that it cannot slide.
  function template(w: Wing, g: Ground | null) {
    const holes = holesOf(w, g), feet = isTail(w) ? legYs(w).map((y): [number, number] => [w.chord * 0.45, y]) : legYs(w).map((y) => legPose(w, y, undefined, g).foot);
    const at = holes.length ? holes.map((h): [number, number] => [h.x, h.y]) : feet, x0 = Math.min(...at.map((p) => p[0])) - 4, x1 = Math.max(...at.map((p) => p[0])) + 4, y0 = Math.min(...at.map((p) => p[1]), -w.py) - 5, y1 = Math.max(...at.map((p) => p[1]), -w.py) + 5;
    const shaped = w.templateShaped, t = shaped ? 1.2 : 0.8, nx = Math.max(2, Math.ceil((x1 - x0) / 0.5)), ny = Math.max(2, Math.ceil((y1 - y0) / 0.5));
    const base = shaped ? patch(nx, ny, (u, v) => { const x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * v, z = groundZ(w, x, y, g); return { x, y, lo: z, hi: z + t }; }) : box(x0, y0, 0, x1, y1, t);
    const q = base.boundingBox(), cut = at.map(([x, y]) => cylZ(x, y, q.min[2] - 1, q.max[2] + 1, holes.length ? holes[0].d / 2 : 0.4));
    cut.push(K(K(poly([[0, -0.8], [1.4, 0], [0, 0.8]]).extrude(q.max[2] - q.min[2] + 2)).translate([x0 - 0.01, -w.py, q.min[2] - 1])));
    return { mesh: meshOf(check(minus(base, cut), 'The template')), size: [x1 - x0, y1 - y0] };
  }
  return { stand, print, template };
}
