// Builds the chassis and the pod as watertight solids from a design.
// Runs in the worker (engine.worker.ts) and in Node tests.
// All booleans are done by Manifold, as in SlotForge Foundry.

import { holderUp, guideRecess, noseLift } from '../rally.ts';
import { FEATURE_NAMES } from '../model.ts';
import { steerPoints, steerShape, steering, wheelAngle } from '../steer.ts';
import { BORE, LOOSE_POST, SADDLE, looseLean, lugFor, podShocks, podSprings, shockShape, sleeve, springSpots, stripStrain, type PodSpringParams, type SpringsInfo } from '../springs.ts';
import { centreOf, neckHalf, tailOn, twistHead, podFront, railStrain, railMost, type CentreInfo } from '../centre.ts';
import { axleBar, guideArm, armHalf, chipBoard, type GuideArm } from '../carrera.ts';
import { fixFor, kickedAt, postHeight, podToCar, builtIn, find, on, heights, motorOf, gearOf, motorPlace, podLayout, uprightSpread, uprightInner, seatSize, holderSize, flanged, flangeSides, gearSide, asRight, podShift, unshifted, podRide, activeKicks, profileOf, bearingOf, couponHoles, frontStubs, frontTube, rearRaise, frontEnd, guidePlate, bodyPlate, gearPlaces, motorScrews, crownSlot, braceAuto, gearShape, guideSwing, frontAxleD, solderTabs, partsLayout, drivenFront, podDesign, bracketX, shaftLayout, frontShaftLayout, beltLayout, shaftTail, shaftTailInCar, backShaft, beltTensioner, hasSpacer
} from '../model.ts';
import type { CrossSection, Manifold, ManifoldToplevel, Vec2, Vec3 } from 'manifold-3d';
import type { Design, Check, Point, Wing, Wheel, ShapeType, Feature, TabParams, HolderParams, WireParams, ChipParams, FillParams, BaseParams } from '../model.ts';
import type { BoltsLayer, NutsLayer, SpokesLayer } from '../inserts.ts';
import type { DriveShaft } from '../drive.ts';
import { createClearanceInspector } from './clearance.ts';
import { createAnalyser } from './mesh-measure.ts';
import { layerShape, hubProfile, spinnerPegs, mirrored, insertOf, insertChecks, ringSizes, modelOf, cutsOf, minDepth, modelScale } from '../inserts.ts';
import { MESHES, STEP } from './jivko-meshes.js';
import { buildRaid, raidSweep } from './raid-solids.ts';
import { onePieceSolid, onePieceChecks, rideHeight } from '../onepiece.ts';
import { outlineRing } from '../outline-ring.ts';
import { base64ToBytes } from '../library-core.ts';
import { wingSide, legYs, pinsOf, wingChecks, deckZ, isPlain, type Ground } from '../wings.ts';
import { createWingSolids } from './wing-solids.ts';
import type { TriMesh } from './stl-read.ts';
import { allAreas, areasOf, cutLine, cutPlaces, heightAlong, HIGHEST, inRing, inRings, insetCell, plateHalf, rawCells, risePoints, spanOf, type AreaInfo, type OwnLine, type PlateAreas, type Tops } from '../plate-areas.ts';

// A part printed on its own (a guide plate, a body plate, a mould, axle spacers); `show: false` keeps it off the car.
// own: a part you have already (Carrera's own guide arm): shown, not exported.
// print: the same part as it is exported, when it lies otherwise in the car.
interface Extra { name: string; solid: Manifold; show?: boolean; own?: boolean; print?: Manifold }
// The pod as built: its solid, its outlines from above, and the parts printed with it.
interface PodPart { solid: Manifold; top: number[][][]; window: number[][][]; strap: Manifold | null; spacers: Extra[] }
type Insert = ReturnType<typeof insertOf>;
type BodyPlate = NonNullable<ReturnType<typeof bodyPlate>>;
type FrontEnd = NonNullable<ReturnType<typeof frontEnd>>;

// The areas a kick-up lifts, seen from above: [x0, y0, x1, y1] each. `far` is how far 'everything' reaches.
export function kickAreas(d: Design, far: number) {
  const out: number[][] = [];
  for (const { f, front } of activeKicks(d)) {
    const p = f.params, x0 = front ? -far : p.fold - 0.01, x1 = front ? p.fold + 0.01 : far, zh = Math.max(0.5, p.zoneHalf ?? 10);
    if (p.zone === 'centre') out.push([x0, -zh, x1, zh]);
    else if (p.zone === 'sides') out.push([x0, zh, x1, far], [x0, -far, x1, -zh]);
    else out.push([x0, -far, x1, far]);
  }
  return out;
}

// Larger than any design: cleanDesign keeps every position within ±600 mm.
const BIG = 1000;

export function createEngine(wasm: ManifoldToplevel) {
  const { Manifold, CrossSection } = wasm;
  wasm.setMinCircularAngle(7);
  wasm.setMinCircularEdgeLength(0.2);

  // Imported parts, kept as kernel solids between builds: { key: Manifold }.
  const analyser = createAnalyser(wasm);
  const meshes = new Map<string, Manifold>();
  function setMesh({ key, positions, indices }: { key: string } & TriMesh) {
    const solid = analyser.solidOf({ positions, indices });
    meshes.get(key)?.delete();
    meshes.set(key, solid);
    return { key };
  }
  function dropMesh({ key }: { key: string }) {
    meshes.get(key)?.delete();
    return { dropped: meshes.delete(key) };
  }
  const imported = (key: string, what: string) => {
    const solid = meshes.get(key);
    if (!solid) throw Error(`The imported ${what} has lost its model. Import it again.`);
    return solid;
  };

  // Every kernel object made during a build is kept here and freed at the end.
  let bin: { delete(): void }[] = [];
  const K = <T extends { delete(): void }>(o: T): T => (bin.push(o), o);

  // ---------- 2D
  const poly = (pts: Point[]) => K(new CrossSection([pts] as Vec2[][], 'NonZero'));
  const rect = (x0: number, y0: number, x1: number, y1: number) => K(K(CrossSection.square([x1 - x0, y1 - y0], false)).translate([x0, y0]));
  const disc = (x: number, y: number, r: number) => K(K(CrossSection.circle(r)).translate([x, y]));
  const u2 = (list: CrossSection[]) => (list.length ? K(CrossSection.union(list)) : rect(0, 0, 0, 0));
  const empty2 = () => K(CrossSection.square([0, 0], false));

  // ---------- 3D
  // A shape with no size must be "nothing", never an invalid solid: the kernel turns a
  // union or a cut with an invalid solid into an empty result, which would erase the whole part.
  const none3 = () => K(Manifold.union([]));
  const EPS = 1e-6;
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => (x1 - x0 > EPS && y1 - y0 > EPS && z1 - z0 > EPS ? K(K(Manifold.cube([x1 - x0, y1 - y0, z1 - z0], false)).translate([x0, y0, z0])) : none3());
  const cylZ = (x: number, y: number, z0: number, z1: number, r: number) => (z1 - z0 > EPS && r > EPS ? K(K(Manifold.cylinder(z1 - z0, r, r)).translate([x, y, z0])) : none3());
  const cylY = (x: number, z: number, y0: number, y1: number, r: number) => (y1 - y0 > EPS && r > EPS ? K(K(K(Manifold.cylinder(y1 - y0, r, r)).rotate([-90, 0, 0])).translate([x, y0, z])) : none3());
  const cylX = (y: number, z: number, x0: number, x1: number, r: number) => (x1 - x0 > EPS && r > EPS ? K(K(K(Manifold.cylinder(x1 - x0, r, r)).rotate([0, 90, 0])).translate([x0, y, z])) : none3());
  const u3 = (list: Manifold[]) => K(Manifold.union(list));
  // The radius of a hole once the printer's fix is added; never less than a hair.
  const holeR = (d: number, fix: number) => Math.max(0.1, (d + fix) / 2);
  // A 2D profile (u, v) pushed along a length: u runs along `ud`, v is up, the length runs along `wd`.
  const prism = (profile: Point[], length: number, origin: number[], ud: number[], wd: number[]) =>
    length <= EPS || poly(profile).area() <= EPS ? none3() : K(K(poly(profile).extrude(length)).transform([ud[0], ud[1], 0, 0, 0, 0, 1, 0, wd[0], wd[1], 0, 0, origin[0], origin[1], origin[2], 1]));
  const both = (solid: Manifold, mirror: boolean) => (mirror ? u3([solid, K(solid.mirror([0, 1, 0]))]) : solid);
  const both2 = (cs: CrossSection, mirror: boolean) => (mirror ? u2([cs, K(cs.mirror([0, 1]))]) : cs);
  // A strip of a given width along a line of points.
  function strip(points: Point[], width: number) {
    const out: CrossSection[] = [];
    for (let i = 0; i < points.length; i++) {
      out.push(disc(points[i][0], points[i][1], width / 2));
      if (i === 0) continue;
      const [ax, ay] = points[i - 1], [bx, by] = points[i], len = Math.hypot(bx - ax, by - ay);
      if (len < 1e-6) continue;
      const nx = (-(by - ay) / len) * (width / 2), ny = ((bx - ax) / len) * (width / 2);
      out.push(poly([[ax + nx, ay + ny], [bx + nx, by + ny], [bx - nx, by - ny], [ax - nx, ay - ny]]));
    }
    return u2(out);
  }
  const boxOf = (p: { x0: number; y0: number; x1: number; y1: number }) => rect(Math.min(p.x0, p.x1), Math.min(p.y0, p.y1), Math.max(p.x0, p.x1), Math.max(p.y0, p.y1));
  const ext = (cs: CrossSection, h: number, z0: number) => (h > EPS && cs.area() > EPS ? K(K(cs.extrude(h)).translate([0, 0, z0])) : none3());

  function meshOf(solid: Manifold) {
    const m = solid.getMesh();
    const n = m.numProp, src = m.vertProperties;
    const positions = new Float32Array((src.length / n) * 3);
    for (let i = 0, j = 0; i < src.length; i += n) {
      positions[j++] = src[i]; positions[j++] = src[i + 1]; positions[j++] = src[i + 2];
    }
    return { positions, indices: new Uint32Array(m.triVerts), volume: solid.volume() };
  }
  const polysOf = (cs: CrossSection) => cs.toPolygons().map((ring) => ring.map((p) => [p[0], p[1]]));

  // Loose pieces as they go on the print bed: each on it by itself, turned over when that gives the flat side.
  const onBed = (s: Manifold, over = false) => u3(s.decompose().map(K).map((q) => { const a = over ? K(q.rotate([180, 0, 0])) : q, b = a.boundingBox(), y = over ? q.boundingBox().min[1] - b.min[1] : 0; return K(a.translate([0, y, -b.min[2]])); }));
  // Drops crumbs (under 1 mm³) that a cut can leave behind, and counts the real pieces.
  function tidy(solid: Manifold): [Manifold, number] {
    const all = solid.decompose().map(K), keep = all.filter((p) => p.volume() > 1);
    if (!keep.length) return [solid, all.length];
    return [keep.length === all.length ? solid : u3(keep), keep.length];
  }

  // A rounded root: the cross-section of the fillet where an upright face meets the plate. `u` runs away
  // from the face along the plate, `v` up the face (down, for a rib underneath); the curve is a quarter circle.
  const rootProfile = (r: number, sign = 1, down = false) => {
    const pts = [[0, -0.3], [sign * r, -0.3]];
    for (let k = 0; k <= 6; k++) { const a = (k / 6) * (Math.PI / 2); pts.push([sign * (r - r * Math.sin(a)), r - r * Math.cos(a)]); }
    return down ? pts.map(([u, v]) => [u, -v]) : pts;
  };

  // The full outline from its drawn half, curves and rounded corners included (see outline-ring.ts).
  const outlinePoints = (half: Point[]) => outlineRing(half);


  // ------------------------------------------------------------ chassis

  // The footprint of an imported pod where it passes through the chassis plate (its lugs sit higher and are left out).
  function podFootprint(d: Design) {
    const t = find(d.chassis, 'outline')!.params.thickness;
    return podOutline(d, [0.15, t / 2, Math.max(0.2, t - 0.05)]);
  }
  // What an imported pod takes up between two heights above its underside.
  function podSlices(d: Design, from: number, to: number) {
    const zs = [from];
    for (let z = from + 0.4; z < to; z += 0.4) zs.push(z);
    if (to > from) zs.push(to);
    return podOutline(d, zs);
  }
  function podOutline(d: Design, heights: number[]) {
    const imp = d.pod.imported;
    if (!imp) return null;
    const src = imported(imp.mesh, 'pod'), rings: Vec2[][] = [];
    for (const z of heights)
      for (const ring of K(src.slice(z)).toPolygons()) {
        let area = 0;
        for (let i = 0; i < ring.length; i++) area += ring[i][0] * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * ring[i][1];
        if (area > 0) rings.push(ring);
      }
    if (!rings.length) return null;
    return K(K(new CrossSection(rings, 'NonZero')).translate([podLayout(d).off!, 0]));
  }

  // How far the pod's mounts stand above the plate. A pod that rests on top of the chassis lies on the plate itself.
  const mountRaise = (d: Design) => { const m = find(d.chassis, 'podMounts'); return on(m) && (d.pod.imported || find(d.pod, 'base')?.params.onTop !== true) ? Math.max(0, m.params.padH) : 0; };

  // The pod's floor from above: a rectangle, widened where a motor lies across the car.
  const podBase = (lay: ReturnType<typeof podLayout>) => { const cy = lay.cy ?? 0, floor = rect(lay.x0, cy - lay.width / 2, lay.x1, cy + lay.width / 2); return lay.seatFoot ? u2([floor, poly(lay.seatFoot)]) : floor; };
  // A motor mount built in and standing on the chassis plate has no base plate of its own: under the motor seat
  // (and the strap's blocks) a floor as big as the seat, and under the bearing uprights a bar across from one to the
  // other, as long as the holders. The chassis outline decides the rest; where an upright stands past the plate's
  // edge, the bar's end reaches out to it.
  const onPlate = (d: Design) => builtIn(d) && find(d.pod, 'base')!.params.onPlate === true;
  function mountFoot(d: Design, lay: ReturnType<typeof podLayout>) {
    const m = motorOf(d), place = motorPlace(d), rad = (place.angle * Math.PI) / 180, c = Math.cos(rad), s = Math.sin(rad);
    const seat = find(d.pod, 'motorSeat'), up = find(d.pod, 'uprights'), sp = seat?.params ?? { wall: 2, clear: 0.3 };
    const gp = gearPlaces(d), slide = gp?.mode === 'motor' ? [gp.lo, gp.hi] : [0, 0];
    const L = m.length / 2 + sp.clear + (on(seat) ? sp.wall : 0), W = m.width / 2 + sp.clear + (on(seat) ? sp.wall : 0);
    // A rectangle in the motor's own frame: along it from a0 to a1, across from v0 to v1.
    const box2 = (a0: number, a1: number, v0: number, v1: number) => poly([[a1, v1], [a1, v0], [a0, v0], [a0, v1]].map(([a, v]) => [place.x + c * a - s * v, place.y + s * a + c * v]));
    const parts = [box2(-L, L, -W + slide[0], W + slide[1])];
    const st = seat?.params;
    if (on(seat) && st!.strap && gp?.mode !== 'motor') parts.push(box2(st!.strapAt - st!.strapW / 2, st!.strapAt + st!.strapW / 2, -W - st!.strapEar, W + st!.strapEar));
    if (on(up)) {
      const p = up.params, ax = gp?.mode === 'axle' ? gp : { lo: 0, hi: 0 }, hw = holderSize(p) / 2 + p.wall, yo = uprightSpread(d) / 2, cy = lay.cy ?? 0, wb = d.car.wheelbase;
      parts.push(rect(wb + ax.lo - hw - (p.buttress ? 2.5 : 0), cy - yo, wb + ax.hi + hw, cy + yo));
    }
    return u2(parts);
  }
  const floorOf = (d: Design, lay: ReturnType<typeof podLayout>) => (onPlate(d) ? mountFoot(d, lay) : podBase(lay));

  function buildChassis(d: Design, notes: Check[], footprint: CrossSection | null) {
    // How high the chassis really rides (see podRide): everything below is built at that height.
    if (podRide(d)) d = { ...d, car: { ...d.car, clearance: d.car.clearance - podRide(d) } };
    // Upright holes and sideways holes print differently, so each has its own fix.
    const c = d.chassis, fix = fixFor(d, 'other'), fBody = fixFor(d, 'body'), fPod = fixFor(d, 'pod'), fAxle = fixFor(d, 'axle'), fGuide = fixFor(d, 'guide'), bfix = d.printer.boreFix ?? d.printer.holeFix;
    const outline = find(c, 'outline')!.params;
    const z0 = d.car.clearance, t = outline.thickness, top = z0 + t;
    // The pod's own frame: with front drive, the car turned end for end (podDesign). What the pod brings to the
    // chassis is worked out there and turned onto the front axle (P2, pp); the axle bracket then carries the rear wheels.
    const dp = podDesign(d), fwd = drivenFront(d), wb = d.car.wheelbase;
    const P2 = (cs: CrossSection) => (fwd ? K(K(cs.rotate(180)).translate([wb, 0])) : cs), pp = ([x, y]: number[]) => (fwd ? [wb - x, -y] : [x, y]);
    const AX = (along: number) => bracketX(d, along);
    const h = heights(dp);
    const fmL = shaftLayout(d), fsL = frontShaftLayout(d), blL = beltLayout(d);

    const shapes = <T extends ShapeType>(type: T) => c.features.filter((f) => f.type === type && on(f)) as Feature<T>[];
    // An imported chassis keeps its own shape; features are added to it and cut from it.
    const imp = c.imported;
    let plate: CrossSection, importedSolid: Manifold | null = null;
    if (imp) {
      importedSolid = K(imported(imp.mesh, 'chassis').translate([-imp.frontX, 0, z0]));
      plate = K(importedSolid.project());
    } else {
      plate = poly(outlinePoints(outline.points));
      const r = Math.max(0, outline.round || 0);
      if (r > 0.05) plate = K(K(K(plate.offset(-r, 'Round')).offset(2 * r, 'Round')).offset(-r, 'Round'));
      if (plate.area() < 1) throw Error('The outline has no area. Check its points.');
    }

    // Body supports: tabs that reach out from the edge of the plate, where you put them.
    const tabs = imp ? [] : shapes('tab').map((f) => {
      const p = f.params, x0 = p.along - Math.max(1, p.length) / 2, x1 = p.along + Math.max(1, p.length) / 2;
      const here = K(plate.intersect(rect(x0, 0, x1, BIG)));
      if (here.area() < 0.01) return null;
      const edge = here.bounds().max[1], out = rect(x0, edge - 1.5, x1, edge + Math.max(0, p.reach));
      return { p, edge, shape: both2(out, p.mirror), block: both2(rect(x0, edge + Math.max(0, p.reach) - Math.min(3, p.reach + 1.5), x1, edge + Math.max(0, p.reach)), p.mirror) };
    }).filter(Boolean) as { p: TabParams; edge: number; shape: CrossSection; block: CrossSection }[];
    if (tabs.length) plate = K(plate.add(u2(tabs.map((q) => q.shape))));

    // The guide holder always has plate round it, however narrow the nose: round, inside the braid feeder's reach.
    // Held at the nose, the chassis ends at that ring, with nothing ahead of it. The room the feeder sweeps is cut
    // away below, after the fill.
    const swing = imp ? null : guideSwing(d), gb = find(c, 'guide'), swingCut = swing ? u2(swing.zones.map(poly)) : null;
    if (!imp && on(gb) && gb.params.holds === 'boss') {
      const R = swing ? swing.ring.r : Math.max(gb.params.padD, gb.params.bossD) / 2;
      // A nose too narrow to go round the feeder's opening, with a strip as wide as a wall each side, would leave its
      // tip on its own: it ends at the guide too.
      const tipOff = !!swingCut && !swing!.nose && K(plate.subtract(K(swingCut.offset(Math.max(d.printer.minWall, 1.2), 'Round')))).decompose().some((q) => K(q).bounds().max[0] < gb.params.along - 0.01);
      if (tipOff) notes.push({ ok: true, title: 'The nose ends at the guide', text: 'It is too narrow to go round the braid feeder’s opening, so the tip ahead of it is left off. Hold the guide at the nose (Features › Guide holder) to draw it that way, or draw the nose wider.' });
      if (swing?.nose || tipOff) plate = K(plate.subtract(rect(-BIG, -BIG, gb.params.along, BIG)));
      plate = K(plate.add(disc(gb.params.along, gb.params.side, R)));
    }

    // Free cut-outs: any closed shape, through the plate or sunk into it.
    const freeShape = (f: Feature<'cutout'>) => {
      const pts = f.params.points.slice();
      if (pts.length < 3) return null;
      let area = 0;
      for (let i = 0; i < pts.length; i++) area += pts[i][0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * pts[i][1];
      if (Math.abs(area) < 0.02) return null;
      let shape = poly(area > 0 ? pts : pts.reverse());
      const r = Math.max(0, f.params.round || 0);
      if (r > 0.05) shape = K(K(K(shape.offset(-r, 'Round')).offset(2 * r, 'Round')).offset(-r, 'Round'));
      return shape.area() > 0.05 ? both2(shape, f.params.mirror) : null;
    };

    // Holders, wire guides and chip mounts: their outlines from above, so that a frame carries them.
    const holderShape = (p: HolderParams, grow = 0) => {
      const bar = p.shape === 'bar';
      const one = bar ? K(rect(p.along - p.length / 2 - grow, p.side - p.width / 2 - grow, p.along + p.length / 2 + grow, p.side + p.width / 2 + grow)) : disc(p.along, p.side, p.d / 2 + grow);
      return both2(one, p.mirror && Math.abs(p.side) > 0.01);
    };
    const wirePosts = (p: WireParams) => both2(u2([1, -1].map((s) => rect(p.along - p.length / 2, p.side + s * (p.gap / 2 + p.wall / 2) - p.wall / 2, p.along + p.length / 2, p.side + s * (p.gap / 2 + p.wall / 2) + p.wall / 2))), p.mirror && Math.abs(p.side) > 0.01);
    const chipRect = (p: ChipParams, grow: number) => rect(p.along - p.length / 2 - grow, p.side - p.width / 2 - grow, p.along + p.length / 2 + grow, p.side + p.width / 2 + grow);

    // The pod opening.
    const opening = find(c, 'podOpening'), lay = podLayout(dp);
    // hole2P: the opening in the pod's frame; hole2: in the car.
    let hole2 = empty2(), hole2P = empty2();
    if (on(opening)) {
      const g = opening.params.gap;
      hole2 = footprint ? K(footprint.offset(g, 'Round')) : K(floorOf(dp, lay).offset(g, 'Miter'));
      // An imported pod that is open at its edge for its crown gear: the chassis stays out of there too, but not
      // beyond the pod.
      const cg = footprint && !imp && d.drivetrain.layout === 'inline' && !gearSide(dp) ? gearOf(d) : null;
      if (cg && dp.car.rear.tyreD / 2 + rearRaise(dp) - cg.gearD / 2 < top + 0.3) {
        const cs = crownSlot(dp), R = cg.gearD / 2 + cs.room, side = d.drivetrain.drives === 'left' ? -1 : 1, o = podShift(dp), a = o + side * cs.from, b = o + side * cs.to;
        hole2 = u2([hole2, K(P2(rect(wb - R, Math.min(a, b), wb + R, Math.max(a, b))).intersect(K(hole2.hull())))]);
      }
      // A pod that sits on top of the chassis rests on it all round: the opening is smaller than the pod.
      // Whatever of the motor hangs down to the plate still gets its room.
      const podBaseP = (find(d.pod, 'base')?.params ?? {}) as Partial<BaseParams>;
      if (!footprint && podBaseP.onTop === true) {
        const rest = Math.max(0, podBaseP.rest ?? 2), inner = K(floorOf(dp, lay).offset(-rest, 'Miter'));
        const m = motorOf(d), place = motorPlace(dp), clear = find(d.pod, 'motorSeat')?.params.clear ?? 0.3;
        const motor = h.motorBottom! < t + 0.3 && !fmL ? [K(K(K(CrossSection.square([m.length + 2 * clear + 1, m.width + 2 * clear + 1], true)).rotate(place.angle)).translate([place.x, place.y]))] : [];
        hole2 = u2([inner, ...motor]);
      }
      // A motor mount standing on the plate is not dropped into an opening: the plate stays whole under it (cut
      // apart by the seat and the bar it would leave scraps on a narrow outline), and only where the motor hangs
      // down into it is it cut away, as far as the seat's window in its floor.
      if (!footprint && onPlate(d)) {
        const m = motorOf(d), place = motorPlace(dp), clear = find(d.pod, 'motorSeat')?.params.clear ?? 0.3;
        const gp2 = gearPlaces(dp), sl = gp2?.mode === 'motor' ? [gp2.lo, gp2.hi] : [0, 0];
        hole2 = h.motorBottom! < t + 0.3 && !fmL ? K(K(K(rect(-m.length / 2 - clear, -m.width / 2 - clear + sl[0], m.length / 2 + clear, m.width / 2 + clear + sl[1])).rotate(place.angle)).translate([place.x, place.y])) : empty2();
      }
      hole2P = hole2;
      if (!footprint) hole2 = P2(hole2);
    }

    // Solid pads the features need, whatever the fill.
    const fill = find(c, 'fill'), fp = (fill?.params ?? {}) as Partial<FillParams>;
    const margin = fp.pad ?? 1.6;
    const pads = [];
    const guide = find(c, 'guide'), axle = find(c, 'frontAxle'), mounts = find(c, 'podMounts'), posts = find(c, 'bodyMounts');
    // A guide on a hinged arm: solid plate round the arm's opening, wide enough for the hinge's ears and for the bar
    // that stops the arm to rest on.
    const arm = imp ? null : guideArm(d), armGap = arm ? Math.max(0.2, arm.p.hingeGap) : 0, armShape = arm ? u2(arm.shapes.map(poly2)) : null;
    const EAR = 3, armEarX = arm ? arm.hub + 1.2 : 0;
    const lipAt = arm ? Math.max(...[-1.5, 0, 1.5].map((dx) => armHalf(arm, arm.stopAt + dx))) + armGap : 0, lipW = 1.8;
    // The bar over the arm, from one side of its opening to the other.
    const barX = arm?.screwX ?? null, armBar = arm && barX !== null ? overArm(arm, z0, top, armGap) : null;
    if (arm) {
      pads.push(K(armShape!.offset(armGap + Math.max(d.printer.minWall, 2.6), 'Round')));
      for (const [a, b] of arm.spans) pads.push(rect(arm.hinge - armEarX - margin, a - armGap - EAR - margin * 0.5, arm.hinge + armEarX + margin, b + armGap + EAR + margin * 0.5));
      if (armBar) pads.push(rect(armBar.x0 - margin * 0.5, arm.p.side - armBar.half - EAR - margin * 0.5, armBar.x1 + margin * 0.5, arm.p.side + armBar.half + EAR + margin * 0.5));
    }
    if (on(guide) && !arm) pads.push(disc(guide.params.along, guide.params.side, swing ? swing.ring.r : guide.params.padD / 2));
    // A body plate's mounts stand on solid plate.
    const bp = imp ? null : bodyPlate(d);
    if (bp) for (const [x, y] of bp.mounts) pads.push(disc(x, y, bp.p.mountD / 2 + margin * 0.5));
    // A guide plate lies on solid plate along its length, as far as it slides.
    const gp = imp ? null : guidePlate(d);
    // A guide on a sprung tongue: the tongue's shape, and solid plate round its gap.
    const gq = find(c, 'guide')?.params, tongue = !imp && !gp && on(find(c, 'guide')) && gq!.holds === 'tongue'
      ? u2([disc(gq!.along, gq!.side, gq!.tongueW / 2), rect(gq!.along, gq!.side - gq!.tongueW / 2, gq!.along + gq!.tongueL, gq!.side + gq!.tongueW / 2)]) : null;
    if (tongue) pads.push(K(tongue.offset(Math.max(0.2, gq!.tongueGap) + Math.max(d.printer.minWall, 1.6), 'Round')));
    if (gp) pads.push(rect(gp.front - gp.forward, gp.y - gp.p.plateW / 2, gp.rear + gp.back, gp.y + gp.p.plateW / 2));
    const uprightY = on(axle) && axle.params.mount !== 'steer' ? [axle.params.spread / 2, -axle.params.spread / 2] : [];
    if (on(axle)) for (const y of uprightY) {
      const a = axle.params, bear = a.mount !== 'bracket', hx = bear ? holderSize(a) / 2 + a.wall : a.width / 2, hy = bear ? a.bThick / 2 : a.thick / 2;
      pads.push(rect(AX(a.along) - hx - margin, y - hy - margin, AX(a.along) + hx + margin, y + hy + margin));
    }
    // A front axle upright that stands past the outline is not left loose: the plate reaches out to it in a bar
    // across the car under the front axle, as long as the uprights and from one to the other.
    if (on(axle) && !imp) {
      const a = axle.params, bear = a.mount !== 'bracket', hx = bear ? holderSize(a) / 2 + a.wall : a.width / 2, hy = bear ? a.bThick / 2 : a.thick / 2;
      const yo = a.spread / 2 + hy + margin, bar = rect(AX(a.along) - hx - margin, -yo, AX(a.along) + hx + margin, yo);
      // Loose: less than half of an upright's foot stands on the plate as drawn.
      const foot = (y: number) => rect(AX(a.along) - hx, y - hy, AX(a.along) + hx, y + hy);
      if (uprightY.some((y) => K(foot(y).intersect(plate)).area() < 0.5 * foot(y).area())) {
        plate = K(plate.add(bar));
        notes.push({ ok: true, title: fwd ? 'The plate reaches out to the rear axle uprights' : 'The plate reaches out to the front axle uprights', text: 'They stand past the chassis outline, so a bar across under the front axle joins them to the chassis. Draw the outline out to them to shape it yourself.' });
      }
    }
    if (on(mounts)) for (const [x, y] of lay.points.map(pp)) pads.push(disc(x, y, Math.max(mounts.params.padD / 2 + Math.max(0, mounts.params.mountAround) + Math.max(0, mounts.params.slotL) / 2, mounts.params.recessDepth > 0 ? mounts.params.recessD / 2 + d.printer.minWall + Math.max(0, mounts.params.slotL) / 2 : 0)));
    // The recess the guide turns in, as deep as it goes over the chassis's underside, and the places it reaches.
    const rec = imp ? null : guideRecess(d), recTop = rec?.up ?? 0;
    let recRoom: CrossSection | null = null, recInto = 0;
    if (rec) {
      const p = guide!.params, ring = poly(rec.ring), g2 = p.holds === 'plate' ? guidePlate(d) : null, places = [ring];
      // On a guide plate the guide slides: the recess is as long as it does.
      if (g2) { const n = Math.ceil((g2.forward + g2.back) / 0.5); for (let i = 0; i <= n; i++) places.push(K(ring.translate([-g2.forward + ((g2.forward + g2.back) * i) / Math.max(1, n), 0]))); }
      recRoom = u2(places);
      recInto = Math.min((p.holds === 'tongue' ? Math.max(0, t - p.tongueT) : 0) + rec.deep, t + rec.up - 0.4);
    }
    // Where a screw's head goes that comes up from below: under the recess it starts from its roof.
    const headFrom = (x: number, y: number) => (recRoom && K(recRoom.intersect(disc(x, y, 0.5))).area() > 0.2 ? recInto : 0);
    // A loose body: the mounts take a sleeve each (springs.ts).
    const slack = on(posts) && posts.params.loose ? LOOSE_POST : null, sleeves2: Manifold[] = [], postBore = slack ? slack.hole : posts?.params.hole ?? 0;
    const recess2 = slack ? { d: Math.max(slack.recess, posts!.params.recessD), deep: Math.max(posts!.params.recessDepth, posts!.params.floatBy + slack.under) } : { d: posts?.params.recessD ?? 0, deep: posts?.params.recessDepth ?? 0 };
    const sleeveAt = (x: number, y: number, floor: number, end: number) => {
      if (!slack) return;
      if (end - floor < 1.2) notes.push({ ok: false, title: 'A body mount is too thin for a loose body', text: `Between the recess for the screw and its top there is ${Math.max(0, end - floor).toFixed(1)} mm; it needs 1.2. Make the mounts higher (Features › Body mounts).` });
      sleeves2.push(K(cylZ(x, y, floor - posts!.params.floatBy, end, slack.sleeve / 2).subtract(cylZ(x, y, floor - 3, end + 1, holeR(BORE, fBody)))));
    };
    const postPts = on(posts) ? posts.params.posts.flatMap((p) => (Math.abs(p.side) > 0.01 ? [[p.along, p.side, postHeight(posts.params, p)], [p.along, -p.side, postHeight(posts.params, p)]] : [[p.along, 0, postHeight(posts.params, p)]])) : [];
    // Rails between the pod's mounts: along each side from one to the next, and across at the front and the back.
    const mountRails: CrossSection[] = [], mp = mounts?.params;
    if (on(mounts) && mp!.mountRails !== 'none') {
      const pts = lay.points.map(pp).sort((a, b) => a[0] - b[0]), w = Math.max(d.printer.minWall, mp!.mountRailW), mid = pp([lay.x0, lay.cy ?? 0])[1], sides = [1, -1].map((s) => pts.filter((q) => s * (q[1] - mid) > -0.01)); // (a screw on the pod's middle is on both)
      if (mp!.mountRails !== 'ends') for (const q of sides) for (let i = 1; i < q.length; i++) mountRails.push(strip([q[i - 1], q[i]] as Point[], w));
      if (mp!.mountRails !== 'sides' && sides[0].length && sides[1].length) {
        mountRails.push(strip([sides[0][0], sides[1][0]] as Point[], w));
        if (sides[0].length > 1 && sides[1].length > 1) mountRails.push(strip([sides[0].at(-1)!, sides[1].at(-1)!] as Point[], w));
      }
      pads.push(...mountRails);
    }
    for (const [x, y] of postPts) pads.push(disc(x, y, posts!.params.padD / 2 + margin * 0.5));
    // A motor mount standing on the plate stands on solid plate, whatever the fill.
    if (!imp && onPlate(d)) pads.push(P2(floorOf(dp, lay)));
    // A sliding front end: closed plate under its arms, as far back as they slide, and where they leave the front.
    const fe = imp ? null : frontEnd(d);
    if (fe) {
      const p = fe.p, rim = Math.max(d.printer.minWall, fp.railWidth ?? 1.6), hw = p.armW / 2 + p.play + rim;
      for (const y of [fe.y, -fe.y]) pads.push(rect(p.along, y - hw, p.along + p.armLen + p.gap + p.play + rim, y + hw), rect(p.along - p.gap - Math.max(0.5, p.armRoot) - rim, y - hw, p.along - p.gap, y + hw));
    }
    if (!imp) {
      for (const f of shapes('holder')) pads.push(holderShape(f.params, Math.max(d.printer.minWall, f.params.wall) + margin * 0.5));
      for (const f of shapes('wire')) pads.push(K(wirePosts(f.params).offset(margin * 0.5, 'Miter')));
      for (const f of shapes('chip')) {
        const b = chipBoard(f.params), rim = Math.max(d.printer.minWall, 1.2);
        // Each post and window is tied to the middle of the chassis by a strip.
        const tie = (x: number, y: number, w: number) => { if (Math.abs(y - f.params.side) > 0.5) pads.push(strip([[x, y], [x, f.params.side]], w)); };
        if (f.params.onPosts) for (const [x, y] of b.posts) { pads.push(disc(x, y, f.params.postD / 2 + margin * 0.5)); tie(x, y, f.params.postD); }
        else pads.push(chipRect(f.params, (f.params.clear || 0) + Math.max(d.printer.minWall, f.params.wall)));
        if (b.led) { pads.push(disc(b.led.x, b.led.y, b.led.d / 2 + rim)); tie(b.led.x, b.led.y, 3); }
        if (b.sw) pads.push(rect(b.sw.x - b.sw.l / 2 - rim, b.sw.y - b.sw.w / 2 - rim, b.sw.x + b.sw.l / 2 + rim, b.sw.y + b.sw.w / 2 + rim));
        if (b.sw) tie(b.sw.x, b.sw.y, 3);
      }
      // The screws of a front axle bar stand on solid plate.
      if (on(axle) && axle.params.mount === 'shock') { const q = shockShape(d), x = AX(q.p.along); for (const s of [1, -1]) pads.push(rect(x - q.hw - 2 * q.ps - margin * 0.5, (s * q.p.spread) / 2 - q.p.bThick / 2 - margin * 0.5, x + q.hw + margin * 0.5, (s * q.p.spread) / 2 + q.p.bThick / 2 + margin * 0.5)); }
      if (on(axle) && axle.params.mount === 'bar') for (const s of [1, -1]) pads.push(disc(AX(axle.params.along) - axle.params.capAhead, (s * axle.params.capS) / 2, axle.params.capScrew / 2 + 2 + margin * 0.5));
      for (const q of tabs) pads.push(q.shape);
    }

    // A sidewinder or anglewinder gear sits outside the pod, beside the wheel, and dips through the plate.
    // (All in the pod's frame, gearCutP, and in the car, gearCut.)
    const gs = gearSide(dp);
    // With spare axle holes the gear can sit at any of them.
    const axleAt = gearPlaces(dp)?.mode === 'axle' ? gearPlaces(dp)! : { lo: 0, hi: 0 };
    const gearCutP = gs && !imp && dp.car.rear.tyreD / 2 + rearRaise(dp) - gs.r < top + 0.3 ? rect(wb + axleAt.lo - gs.r - 0.8, gs.y > 0 ? gs.yd - gs.t / 2 - 0.8 : -BIG, wb + axleAt.hi + gs.r + 0.8, gs.y > 0 ? BIG : gs.yd + gs.t / 2 + 0.8) : null;
    const gearCut = gearCutP && P2(gearCutP);

    // An inline crown gear runs inside the pod, but reaches back past the pod's rear edge: the chassis is
    // cut free for it there. (The same slot the pod has in its floor.) An imported pod has its own room for its gear, which the
    // opening follows (above).
    const crown = !gs && !imp && !d.pod.imported && d.drivetrain.layout === 'inline' ? gearOf(d) : null;
    const crownCut = crown && dp.car.rear.tyreD / 2 + rearRaise(dp) - crown.gearD / 2 < top + 0.3 ? (() => {
      const cs = crownSlot(dp), R = crown.gearD / 2 + cs.room, side = d.drivetrain.drives === 'left' ? -1 : 1, o = podShift(dp);
      const a = o + side * cs.from, b = o + side * cs.to;
      return P2(rect(wb + axleAt.lo - R, Math.min(a, b), wb + axleAt.hi + R, Math.max(a, b)));
    })() : null;

    // The kick-up a place on the plate is lifted by, if any.
    const kickAt = (x: number, y: number) => imp ? null : kickedAt(d, x, y);

    // The chassis always runs all the way round the pod and its gear. Where the outline as drawn is too
    // narrow for that, the plate is carried round them by a rail's width.
    const fillP = (find(c, 'fill')?.params ?? {}) as Partial<FillParams>, ringW = Math.max(d.printer.minWall, fillP.railWidth ?? 1.6);
    // A motor mount standing on the chassis plate is no pod in an opening: its seat's own floor and walls close the
    // chassis there, so the plate is not carried round it and ends at the seat's wall.
    let around = on(opening) && !imp && !onPlate(d) ? K(hole2.offset(ringW, 'Miter')) : null;
    // The gear and the tyre run free: nothing of the chassis stands between them, or beyond the gear.
    // On that side the pod is closed in by the strip of plate between the pod and the gear, which passes
    // under the gear's hub. Only where the pod itself reaches the gear is there no room for that strip.
    let gearSlot = gearCut;
    if (gs && !imp) {
      const rear = dp.car.rear, reach = Math.abs(gs.y) + gs.w / 2, tyre = rear.inOut - rear.tyreW / 2;
      if (reach > tyre - 0.1)
        notes.push({ ok: false, title: fwd ? 'The gear touches a front tyre' : 'The gear touches a rear tyre', text: `The gear reaches ${(reach - tyre + 0.3).toFixed(1)} mm too far out. Move the pod away from it (Pod › Base plate, "Move the pod sideways"), bring the bearing holders closer together, move the rear wheels out, or use narrower rear tyres.` });
    }
    if ((around || onPlate(d)) && gearCutP) {
      const keep = K((onPlate(d) ? floorOf(dp, lay) : hole2P).offset(d.printer.minWall, 'Miter'));
      const disc = rect(wb - gs!.r - 0.3, gs!.yd - gs!.t / 2 - 0.3, wb + gs!.r + 0.3, gs!.yd + gs!.t / 2 + 0.3);
      if (K(keep.intersect(disc)).area() > 0.05)
        notes.push({ ok: false, title: 'The chassis is open beside the gear', text: 'The pod reaches right up to the gear\'s teeth there, so no strip of plate fits between them. Move the motor away from the gear (Pod › Drivetrain: "Move motor sideways", or a steeper angle), or make the motor seat\'s wall thinner.' });
      else gearSlot = P2(K(gearCutP.subtract(keep)));
    }
    // Behind the pod the rail goes round the crown gear's slot, so the pod stays closed in there too.
    // A motor mount on the plate keeps that rail too: it ties the bar beside the slot to the seat.
    if ((around || onPlate(d)) && crownCut) around = u2([...(around ? [around] : []), K(crownCut.offset(ringW, 'Miter'))]);
    if (around) {
      const drawn = plate.area();
      // Where the pod reaches past the outline, the plate steps out round it in a bulge with straight sides
      // (as on the Ninco + Slot.it frame) rather than hugging the pod's corner in a point.
      const angle = Math.min(85, Math.max(0, fillP.bulge ?? 0));
      if (angle > 0.5 && !imp) {
        const run = 1 / Math.tan((angle * Math.PI) / 180), bulges = [];
        for (const piece of K(around.subtract(plate)).decompose().map(K)) {
          if (piece.area() < 0.05) continue;
          const pts = piece.toPolygons().flat(), ys = pts.map((q) => q[1]), xs = pts.map((q) => q[0]);
          const up = Math.max(...ys) + Math.min(...ys) > 0 ? 1 : -1, far = up > 0 ? Math.max(...ys) : -Math.min(...ys), near = (up > 0 ? Math.min(...ys) : -Math.max(...ys)) - 1;
          const spread = Math.max(0, far - near) * run;
          // A flat top as wide as the pod reaches out, and sides that fall back to the outline at the angle.
          const x0 = Math.min(...xs), x1 = Math.max(...xs);
          bulges.push(K(poly([[x0, up * far], [x1, up * far], [x1 + spread, up * near], [x0 - spread, up * near]]).hull()));
        }
        // Never out over a tyre: the bulge stops 0.8 short of each.
        const clear = [];
        for (const [x, wh] of [[0, d.car.front], [d.car.wheelbase, d.car.rear]] as [number, Wheel][])
          for (const sg of [1, -1]) { const yi = wh.inOut - wh.tyreW / 2 - 0.8; clear.push(rect(x - wh.tyreD / 2 - 0.8, sg > 0 ? yi : -BIG, x + wh.tyreD / 2 + 0.8, sg > 0 ? BIG : -yi)); }
        if (bulges.length) plate = K(plate.add(K(u2(bulges).subtract(u2(clear)))));
      }
      plate = K(plate.add(around));
      if (plate.area() > drawn + 0.5)
        notes.push({ ok: true, title: 'The plate is widened round the pod', text: 'The outline is narrower than the pod and its gear there. The chassis is carried round them by a rail, so that the pod stays enclosed.' });
    }

    // Fill.
    let base = plate;
    const plan = areasOf(d), style = imp ? 'closed' : plan ? 'areas' : on(fill) ? fp.style : 'closed';
    let rim = null, areaInfo: (AreaInfo & { regions: { cs: CrossSection }[] }) | null = null;
    // Edges and lines that stand taller than the plate, and places that are thinner than it.
    const tall: { cs: CrossSection; h: number; line?: OwnLine }[] = [], thinner: { cs: CrossSection; h: number }[] = [];
    let drawn2: CrossSection | null = null;
    if (style === 'frame' || style === 'lattice' || style === 'areas') {
      const w = Math.max(d.printer.minWall, fp.railWidth!);
      const inner = K(plate.offset(-Math.max(d.printer.minWall, fp.outerRail!), 'Miter'));
      rim = K(plate.subtract(inner));
      // The edge's stretches with a width and height of their own.
      if (plan) for (const e of plan.edge) {
        const pts = outline.points.slice(e.a, e.b + 1).map((q): Point => [q[0], q[1]]);
        if (pts.length < 2) continue;
        const wide = Math.max(e.w, fp.outerRail!) + Math.max(0, outline.round) * 0.5 + 0.6, zone = both2(strip(pts, 2 * wide), true);
        const own = e.w > 0.01 ? K(K(plate.subtract(K(plate.offset(-Math.max(d.printer.minWall, e.w), 'Miter')))).intersect(zone)) : empty2();
        rim = u2([K(rim.subtract(zone)), own]);
        for (const q of tall) q.cs = K(q.cs.subtract(zone));
        tall.push({ cs: own, h: e.h });
      }
      if (rim && plan) tall.unshift({ cs: tall.length ? K(rim.subtract(u2(tall.map((q) => q.cs)))) : rim, h: fp.outerH! });
      const parts = [plan ? rim : K(plate.subtract(inner)), ...pads];
      for (const f of shapes('rail')) parts.push(both2(strip(f.params.points, Math.max(d.printer.minWall, f.params.width)), f.params.mirror));
      if (around) parts.push(around);
      // A rail round the braid feeder's opening: the rails and struts it cuts end on it, and it joins them to the
      // ring round the guide's post.
      if (swingCut) parts.push(K(K(swingCut.offset(w, 'Round')).subtract(swingCut)));
      else if (on(opening)) parts.push(K(hole2.offset(w, 'Miter')));
      // The gear's cut-out takes the side rail beside the wheel away. Nothing can pass the gear there,
      // so the tail is tied in behind the pod instead: a rail along the inner edge of the cut-out, from
      // the pod opening back to the tail. It stays clear of the wheel.
      if (gearCutP) {
        const sg = Math.sign(gs!.y) || 1, inner = gs!.yd - sg * (gs!.t / 2 + 0.8), far = inner - sg * (w + 0.8);
        parts.push(P2(rect(lay.x1 - w, Math.min(inner, far), BIG, Math.max(inner, far))));
        // Beside the pod, round the gear and where a motor lying across the car pushes the opening out,
        // the plate is closed: thin rails there would only be cut to stubs by the gear.
        const out = (lay.seatFoot ?? []).filter((q) => sg * (q[1] - lay.cy) > lay.width / 2).map((q) => q[0]);
        const ahead = Math.min(wb - gs!.r - 0.8 - 4 * w, ...out) - w;
        parts.push(P2(rect(ahead, sg > 0 ? lay.cy + lay.width / 2 : -BIG, lay.x1, sg > 0 ? BIG : lay.cy - lay.width / 2)));
      }
      if (plan) { /* what fills it is worked out below, area by area */ } else if (style === 'frame') {
        for (const x of fp.cross ?? []) parts.push(rect(x - w / 2, -BIG, x + w / 2, BIG));
        for (const y of fp.length ?? []) {
          parts.push(rect(-BIG, y - w / 2, BIG, y + w / 2));
          if (Math.abs(y) > 0.01) parts.push(rect(-BIG, -y - w / 2, BIG, -y + w / 2));
        }
        if (fp.spine !== false) parts.push(rect(-BIG, -w / 2, BIG, w / 2));
        // A rail under the front axle, from bracket to bracket.
        if (fp.axleRail !== false && on(axle)) parts.push(rect(AX(axle.params.along) - w / 2, -axle.params.spread / 2, AX(axle.params.along) + w / 2, axle.params.spread / 2));
        // A rail across the nose through the guide holder, out to the outer rail on both sides.
        if (fp.guideRail !== false && on(guide)) parts.push(rect(guide.params.along - w / 2, -BIG, guide.params.along + w / 2, BIG));
        // Struts in the nose: from the guide out to the front axle brackets, and back to the front corners of the pod opening.
        const struts = fp.struts ?? 'fan';
        if (struts !== 'none' && on(guide)) {
          const from = [guide.params.along, guide.params.side];
          // With front drive the bracket is at the rear: the struts go to the pod round the front axle instead.
          if (on(axle) && !fwd) for (const y of uprightY) parts.push(strip([from, [axle.params.along, y]], w));
          if (struts === 'fan' && on(opening)) for (const s of [1, -1]) parts.push(strip([from, pp([fwd ? lay.x1 : lay.x0, (lay.cy ?? 0) + (s * lay.width) / 2])], w));
        }
      } else {
        const cell = Math.max(3, fp.latticeCell ?? 7), strips = [];
        const pb = plate.bounds(), reach = Math.hypot(Math.max(Math.abs(pb.min[0]), Math.abs(pb.max[0])), Math.max(Math.abs(pb.min[1]), Math.abs(pb.max[1]))) + cell;
        for (let o = -reach; o <= reach; o += cell) strips.push(rect(-reach, o - w / 2, reach, o + w / 2));
        const all = u2(strips);
        parts.push(K(all.rotate(45)), K(all.rotate(-45)));
      }
      // A kicked-up rear is a closed plate.
      // A split needs solid plate to hold its keys: a closed band across the car at the cut.
      const cutAt = find(c, 'split');
      if (on(cutAt)) parts.push(rect(cutAt.params.along - cutAt.params.depth - 2, -BIG, cutAt.params.along + 2.5, BIG));
      // A sliding front end: a rail across the car on each side of the cut, so neither part ends in open rails.
      if (fe) parts.push(rect(fe.p.along - fe.p.gap - w, -BIG, fe.p.along - fe.p.gap, BIG), rect(fe.p.along, -BIG, fe.p.along + w, BIG));
      // A kicked-up area is a closed plate.
      // (In areas you choose what fills it; only the fold itself stays closed.)
      if (plan) for (const { f } of activeKicks(d)) parts.push(rect(f.params.fold - 2 * w, -BIG, f.params.fold + 2 * w, BIG));
      else for (const [x0, y0, x1, y1] of kickAreas(d, BIG)) parts.push(rect(x0, y0, x1, y1));
      // Behind the rear wheels the plate is closed too: a rear plate, as the makers' chassis have.
      if (fp.tail !== false && !plan) parts.push(rect(d.car.wheelbase + d.car.rear.tyreD / 2 + 1.5, -BIG, BIG, BIG));
      // Rails that run side by side with only a slit between them are joined into one: a gap narrower
      // than a rail is of no use, and one wide rail is stronger than two thin ones.
      const join = Math.max(0.6, w * 0.6);
      if (plan) {
        const cuts = [hole2, gearSlot, crownCut, swingCut].filter(Boolean) as CrossSection[];
        const got = fillAreas(d, plan, plate, u2(parts), cuts, t, notes);
        base = got.base; areaInfo = got.info; drawn2 = got.drawn;
        tall.push(...got.tall); thinner.push(...got.thinner);
      } else base = K(K(K(K(u2(parts).offset(join, 'Miter')).offset(-join, 'Miter')).simplify(0.02)).intersect(plate));
    }
    base = K(base.subtract(hole2));
    if (gearSlot) base = K(base.subtract(gearSlot));
    if (crownCut) base = K(base.subtract(crownCut));
    // The guide's braid feeder and the braid swing free: no plate where they go as the guide turns.
    if (swingCut) {
      const before = base.decompose().length;
      base = K(base.subtract(swingCut));
      // A nose too narrow to go round the opening is cut off ahead of it: that tip holds nothing and goes, and the
      // chassis ends at the guide, as if it were held at the nose.
      const lumps = base.decompose().map(K), post = find(c, 'guide')!.params.along;
      const keep = lumps.filter((q) => q.bounds().max[0] > post - 0.01);
      if (keep.length && keep.length < lumps.length) base = u2(keep);
      if (base.decompose().length > before)
        notes.push({ ok: false, title: 'The braid feeder’s room cuts the plate apart', text: 'Where the guide’s braid feeder swings, the plate is cut right across, and a piece of it is left on its own. Hold the guide at the nose (Features › Guide holder), so the chassis ends at the guide, or draw the nose wider, so plate goes round the opening.' });
    }
    // What the cuts leave thinner than half a rail is taken away: such slivers do not print and hold nothing.
    if (style === 'frame' || style === 'lattice') {
      const thin = Math.min(Math.max(d.printer.minWall, fp.railWidth!) * 0.25, d.printer.minWall * 0.4);
      base = K(K(base.offset(-thin, 'Miter')).offset(thin, 'Miter'));
      // So are scraps the cuts leave standing on their own, beside the gear or in a wheel arch.
      const lumps = base.decompose().map(K), whole = base.area();
      if (lumps.length > 1) base = u2(lumps.filter((piece) => piece.area() >= Math.max(4, whole * 0.03)));
      // Growing and shrinking leave corners made of several points a hair apart; one point is enough.
      base = K(base.simplify(0.02));
    }
    if (plan) {
      const thin = d.printer.minWall * 0.12, lumps = K(K(base.offset(-thin, 'Miter')).offset(thin, 'Miter')).decompose().map(K);
      // Scraps go, but never something that was drawn: that is named further down.
      base = K(u2(lumps.filter((q) => q.area() >= 4 || lumps.length === 1 || (q.area() > 0.3 && drawn2 && K(q.intersect(drawn2)).area() > 0.1))).simplify(0.01));
    }
    // Windows are cut through the plate, whatever the fill.
    const wins = shapes('window').map((f) => {
      const r = Math.max(0, Math.min(f.params.round ?? 0, Math.abs(f.params.x1 - f.params.x0) / 2 - 0.05, Math.abs(f.params.y1 - f.params.y0) / 2 - 0.05));
      const w = boxOf(f.params);
      return both2(r > 0.05 ? K(K(w.offset(-r, 'Round')).offset(r, 'Round')) : w, f.params.mirror);
    });
    if (wins.length) base = K(base.subtract(u2(wins)));
    // Cut-outs that go right through.
    const through = imp ? [] : shapes('cutout').filter((f) => !(f.params.sink > 0.01)).map(freeShape).filter(Boolean) as CrossSection[];
    if (through.length) base = K(base.subtract(u2(through)));

    // In areas: what is not joined to the rest, and what hangs on by less than a line.
    if (plan && areaInfo) {
      const lumps = base.decompose().map(K).filter((q) => q.area() > 0.3).sort((a, b) => b.area() - a.area());
      if (lumps.length > 1) {
        areaInfo.loose = lumps.map(polysOf);
        const n = lumps.length - 1;
        notes.push({ ok: false, act: { label: 'Join them for me', act: 'areaJoin' }, title: n === 1 ? 'One part is not joined to the rest' : `${n} parts are not joined to the rest`, text: 'They are marked in the top view. Draw lines to them, close the area round them, or let Frame join them.' });
      } else {
        const strong = K(base.offset(-d.printer.minWall * 0.4, 'Miter')).decompose().map(K).filter((q) => q.area() > Math.max(3, base.area() * 0.02));
        if (strong.length > 1) notes.push({ ok: false, soft: true, title: 'Part of the chassis hangs on by very little', text: `Somewhere less than ${(d.printer.minWall * 0.8).toFixed(1)} mm holds it. Add a line there, or make the lines or the edge wider.` });
      }
      areaInfo.volume = areaInfo.regions.map((q) => K(base.intersect(q.cs)).area() * t - thinner.reduce((s, c) => s + K(K(c.cs.intersect(q.cs)).intersect(base)).area() * (t - c.h), 0));
    }

    // The plate. A bevel steps its top or bottom edge in, a print layer at a time.
    const bevel = (v: number | undefined) => Math.max(0, Math.min(v ?? 0, t / 2 - 0.05, 1.5));
    const bTop = bevel(outline.bevelTop), bBot = bevel(outline.bevelBottom);
    let solid: Manifold;
    if (bTop < 0.05 && bBot < 0.05) solid = ext(base, t, z0);
    else {
      const layers = [ext(base, t - bTop - bBot, z0 + bBot)];
      for (const [b, up] of [[bBot, false], [bTop, true]] as [number, boolean][]) {
        if (b < 0.05) continue;
        const n = Math.max(1, Math.min(8, Math.round(b / 0.2))), h = b / n;
        for (let i = 0; i < n; i++) {
          // Layer i counts from the plate's face inward; the outermost layer is stepped in the most.
          const inset = b * (1 - (i + 0.5) / n), z = up ? top - (i + 1) * h : z0 + i * h;
          layers.push(ext(K(base.offset(-inset, 'Miter')), h + 0.01, up ? z - 0.01 : z));
        }
      }
      solid = u3(layers);
    }
    if (imp) {
      // Openings and windows are cut straight through the imported shape.
      const through = [];
      if (on(opening)) through.push(hole2);
      through.push(...wins);
      solid = through.length ? K(importedSolid!.subtract(ext(u2(through), 2 * BIG, -BIG))) : importedSolid!;
    }
    const add: Manifold[] = [], cut: Manifold[] = [], moulds: (Extra | null)[] = [];

    // The body plate's four mounts: posts with a hole for the screw that holds the plate.
    if (bp) for (const [x, y] of bp.mounts) {
      add.push(cylZ(x, y, z0, top + bp.p.mountH, bp.p.mountD / 2));
      cut.push(cylZ(x, y, z0 - 1, top + bp.p.mountH + 1, holeR(bp.p.mountHole, fix)));
    }
    let plateSolid = null;
    const loose: Extra[] = [], swept: { name: string; solid: Manifold }[] = [];
    let bridge: Manifold | null = null;
    if (gp) {
      // The guide in a plate of its own on the chassis: screw holes for it in the chassis, and a slot through
      // the chassis for the guide's post, as far as the plate slides.
      const p = gp.p, r = holeR(p.hole + 0.6, fGuide), x0 = p.along - gp.forward, x1 = p.along + gp.back;
      for (const h of gp.holes) cut.push(cylZ(h, gp.y, z0 - 1, top + 1, holeR(p.plateScrew, fix)));
      cut.push(cylZ(x0, gp.y, z0 - 1, top + 1, r), cylZ(x1, gp.y, z0 - 1, top + 1, r), box(x0, gp.y - r, z0 - 1, x1, gp.y + r, top + 1));
      // The plate: rounded round the guide's hole at its front, square at its rear, with its slot.
      const sr = holeR(p.plateSlotW, 0), shape = u2([disc(p.along, gp.y, p.plateW / 2), rect(p.along, gp.y - p.plateW / 2, gp.rear, gp.y + p.plateW / 2)]);
      plateSolid = K(ext(shape, p.plateT, top).subtract(u3([cylZ(p.along, gp.y, top - 1, top + p.plateT + 1, holeR(p.hole, fGuide)),
        cylZ(gp.slot[0], gp.y, top - 1, top + p.plateT + 1, sr), cylZ(gp.slot[1], gp.y, top - 1, top + p.plateT + 1, sr), box(gp.slot[0], gp.y - sr, top - 1, gp.slot[1], gp.y + sr, top + p.plateT + 1)])));
      if (p.plateSlotW < p.plateScrew + 0.2) notes.push({ ok: false, title: "The guide plate's slot is too narrow for its screw", text: `A slot ${p.plateSlotW} mm wide over a hole of Ø${p.plateScrew}: the screw has to pass through the slot.` });
      if (gp.slot[0] - sr < p.along + holeR(p.hole, fGuide) + 0.8) notes.push({ ok: false, title: "The guide plate's slot runs into the guide's hole", text: 'Make the plate longer, or its slot shorter.' });
      if (!gp.fits) notes.push({ ok: false, title: "No screw hole lines up with the guide plate's slot", text: 'Where the guide is now, the screw cannot reach a hole through the slot. Move the holes ("First hole behind the guide"), or lengthen the slot.' });
      else notes.push({ ok: true, title: `The guide slides ${gp.back.toFixed(1)} mm back and ${gp.forward.toFixed(1)} mm forward`, text: `Guide lead ${(d.car.wheelbase - p.along - gp.back).toFixed(1)} to ${(d.car.wheelbase - p.along + gp.forward).toFixed(1)} mm.${gp.steps ? ' The holes lie further apart than the slot is long: some places in between cannot be set.' : ''} Export › Chassis STL writes the plate as a part of its own.` });
    } else if (arm) {
      // The arm hangs on a steel pin through ears on the plate, or clips onto a bar in its opening. Its underside is
      // level with the chassis's. (An arm you have, with hooks that point up, hangs from bars over it.)
      const p = arm.p, y = p.side, vee = p.armShape === 'vee', clip = p.hingeBy === 'clips', under = clip && p.hingeOwn, zt = z0 + p.hingeT, X = arm.hinge, legT = armLegT(arm);
      // The arm flat on the bed: a V's legs may be thicker or thinner than its head.
      const flat = () => (vee ? u3([ext(poly2(arm.shapes[0]), p.hingeT, z0), ext(u2(arm.shapes.slice(1).map(poly2)), legT, z0)]) : ext(armShape!, p.hingeT, z0));
      const zh = armHinge(arm, z0, top);
      // A V has no neck for a leaf to push on, and a bar for one would keep hooks from going on; and with a bar over the arm, the coil sits round its screw.
      const leaf = p.press === 'leaf' && !vee && !clip, coil = p.press === 'coil' && barX === null, hubTop = Math.max(zt, zh + arm.hub), barAt = coil ? X - arm.hub - 6 : X, barT = 1.6;
      // What the leaf spring or the coil pushes against: a bar over the arm from ear to ear.
      const barZ = coil ? zt + 3 + (p.hingeRise * (X - barAt)) / p.hingeL : hubTop + 0.9, earTop = leaf ? barZ + barT : clip ? zh + p.rodD / 2 : zh + p.hingeD / 2 + 1.6;
      const later: Manifold[] = [], opening2 = K(armShape!.offset(armGap, 'Round'));
      cut.push(ext(opening2, BIG, z0 - 1));
      for (const [a, b] of arm.spans) for (const [u, v] of [[a - armGap - EAR, a - armGap], [b + armGap, b + armGap + EAR]]) {
        if (!clip || leaf || under) add.push(box(X - armEarX, u, z0, X + armEarX, v, earTop));
        if (coil) add.push(box(barAt - 2.2, u, z0, barAt + 2.2, v, barZ + barT));
      }
      for (const [a, b] of arm.spans) {
        if (leaf || coil) later.push(box(barAt - (coil ? 2.2 : 1.5), a - armGap - 0.01, barZ, barAt + (coil ? 2.2 : 1.5), b + armGap + 0.01, barZ + barT));
        // The bar the hooks hold: round, with a flat foot on the print bed.
        if (clip) later.push(cylY(X, zh, a - armGap - 1, b + armGap + 1, p.rodD / 2), ...(under ? [] : [box(X - p.rodD * 0.28, a - armGap - 1, z0, X + p.rodD * 0.28, b + armGap + 1, zh)]));
      }
      if (!clip) { const all = arm.spans.flat(); cut.push(cylY(X, zh, Math.min(...all) - armGap - EAR - 1, Math.max(...all) + armGap + EAR + 1, holeR(p.hingeD, bfix))); }
      const boss = cylZ(p.along, y, z0, Math.max(zt, top + p.bossH), p.bossD / 2), hole = cylZ(p.along, y, z0 - 1, top + p.bossH + 1, holeR(p.hole, fGuide));
      let solidArm: Manifold;
      if (under) {
        // The arm you have, as far as its photo shows it: hooks up, round the bars.
        const hooks = arm.clips.flatMap(([a, b]) => [K(cylY(X, zh, a, b, arm.hub).subtract(u3([cylY(X, zh, a - 1, b + 1, p.rodD / 2 + 0.15), box(X - p.rodD * 0.44, a - 1, zh, X + p.rodD * 0.44, b + 1, BIG), box(X - BIG, a - 1, zh + p.rodD * 0.3, X + BIG, b + 1, BIG)])))]);
        solidArm = K(u3([K(flat().subtract(u3(arm.clips.map(([a, b]) => cylY(X, zh, a - 1, b + 1, p.rodD / 2 + 0.15))))), ...hooks, boss]).subtract(hole));
      } else {
        // The arm: its shape, the hub round the pin or the hooks, the guide's boss, and without a screw a bar across that
        // comes to rest on the plate when the arm is all the way down.
        const stopZ = top + Math.max(0.2, arm.stopUp), sx = arm.stopAt, reach = lipAt + lipW, parts = [flat(), boss];
        if (barX === null) parts.push(box(sx - 1.5, y - reach, stopZ, sx + 1.5, y + reach, Math.max(stopZ + 1.4, zt + 0.8)), ext(K(armShape!.intersect(rect(sx - 1.5, -BIG, sx + 1.5, BIG))), Math.max(stopZ + 0.5, zt) - z0, z0));
        const gone = clip ? [hole, box(X - arm.hub - 1, -BIG, z0 - BIG, X + arm.hub + 1, BIG, z0)] : [hole];
        for (const [a, b] of clip ? arm.clips : arm.spans) parts.push(cylY(X, zh, a, b, arm.hub), box(X - arm.hub * 1.6, a, z0, X, b, Math.max(zh, z0 + 0.4)));
        for (const [a, b] of arm.spans) {
          if (clip) {
            // The hooks: open downwards, a little narrower than the bar, so that they snap over it; and nothing of
            // the arm beside them within the bar's reach.
            const r = (p.rodD + p.clipPlay) / 2, mouth = hookMouth(p.rodD);
            gone.push(cylY(X, zh, a - 1, b + 1, r), box(X - mouth, a - 1, z0 - BIG, X + mouth, b + 1, zh));
            for (const [u, v] of arm.clips.length > arm.spans.length ? [[arm.clips[0][1], arm.clips[1][0]]] : []) gone.push(box(X - arm.hub - 0.4, u, z0 - 1, X + arm.hub + 1, v, BIG));
          } else gone.push(cylY(X, zh, a - 1, b + 1, holeR(p.hingeD + 0.2, bfix)), box(X, a - 1, z0 - BIG, X + arm.hub + 1, b + 1, zh - arm.hub * 0.8));
        }
        if (coil) gone.push(cylZ(barAt, y, zt - Math.min(1.6, p.hingeT * 0.4), zt + 9, 2.1));
        if (barX !== null) gone.push(cylZ(barX, y, z0 - 1, zt + 1, holeR(p.armScrewD - 0.4, fix)));
        const [one, bits] = tidy(K(u3(parts).subtract(u3(gone))));
        solidArm = one;
        if (bits > 1) notes.push({ ok: false, title: 'The guide arm falls apart', text: 'Its hinge or its screw takes too much of it away. Make it wider or thicker there (Features › Guide holder › Hinged arm).' });
      }
      if (barX !== null) {
        // The bar on the chassis over the arm. The screw stands in the arm and leans with it: the hole is a slot along the car.
        const { x0: b0, x1: b1, s0, s1, over, half: w } = armBar!, hr = holeR(p.armScrewD + 0.3, fix);
        for (const s of [1, -1]) add.push(box(b0, Math.min(y + s * w, y + s * (w + EAR)), z0, b1, Math.max(y + s * w, y + s * (w + EAR)), over + 2));
        later.push(K(box(b0, y - w - 0.01, over, b1, y + w + 0.01, over + 2).subtract(u3([cylZ(s0, y, over - 1, over + 3, hr), cylZ(s1, y, over - 1, over + 3, hr), box(s0, y - hr, over - 1, s1, y + hr, over + 3)]))));
        // With the screw's head, as high as the arm lifts it.
        bridge = K(box(b0, y - w - EAR, top, b1, y + w + EAR, over + 2).add(cylZ(barX, y, over + 2, over + 2 + p.armScrewD * 0.8 + (p.hingeRise * (X - barX)) / p.hingeL, p.armScrewD * 0.95)));
        const place = 'Features › Guide holder › Hinged arm › Bar and screw, behind the guide';
        if (b0 < p.along + p.bossD / 2 + 0.3) notes.push({ ok: false, title: 'The bar over the guide arm runs into the guide\'s boss', text: `Move it back (${place}).` });
        if (b1 > X - armEarX) notes.push({ ok: false, title: 'The bar over the guide arm is at its hinge', text: `Move it forward (${place}).` });
        else if (K(disc(barX, y, p.armScrewD / 2 + 1).subtract(armShape!)).area() > 0.05) notes.push({ ok: false, title: 'The guide arm\'s screw is at the edge of the arm', text: `It has no plastic round it there. Move it forward (${place}).` });
        if (on(posts) && postPts.some(([x, y2]) => [1, -1].some((s) => K(rect(b0, Math.min(y + s * w, y + s * (w + EAR)), b1, Math.max(y + s * w, y + s * (w + EAR))).intersect(disc(x, y2, posts.params.padD / 2))).area() > 0.05))) notes.push({ ok: false, title: 'A body mount stands in the bar over the guide arm', text: `Move the mount out to the side (Features › Body mounts), or the bar along the arm (${place}).` });
        if (hits3(cylZ(barX, y, over + 2, over + 40, p.armScrewD), cylY(AX(on(axle) ? axle.params.along : 0), z0 + h.frontAxle, -BIG, BIG, frontAxleD(d) / 2))) notes.push({ ok: false, soft: true, title: 'The front axle is over the guide arm\'s screw', text: `You can only turn the screw with the axle out. Or move it (${place}).` });
      }
      if (p.press === 'leaf' && !leaf) notes.push({ ok: false, soft: true, title: 'The guide arm has no leaf spring here', text: 'A V-shaped arm and one that clips on have no place for it. Choose a coil spring or the cables (Features › Guide holder › Hinged arm).' });
      if (later.length) loose.push({ name: 'later', solid: u3(later) });
      // The recess the guide turns in goes into the arm.
      const inArm = guideRecess(d);
      if (inArm) {
        const [one, bits] = tidy(K(solidArm.subtract(ext(poly(inArm.ring), inArm.deep + 1, z0 - 1))));
        solidArm = one;
        if (bits > 1) notes.push({ ok: false, title: 'The guide recess cuts the guide arm apart', text: 'Make it shallower or smaller (Features › Guide holder › Guide recess), or the arm thicker.' });
      }
      loose.push({ name: 'guide arm', solid: solidArm, own: p.hingeOwn });
      // All the way up and nearly all the way down, for the check that it runs free.
      const turnBy = (lift: number) => K(K(K(solidArm.translate([-X, 0, -zh])).rotate([0, (Math.atan2(lift, p.hingeL) * 180) / Math.PI, 0])).translate([X, 0, zh]));
      swept.push({ name: 'up', solid: turnBy(p.hingeRise) }, { name: 'down', solid: turnBy(-0.9 * p.hingeDrop) });
      if (clip && !under && p.rodD < 1.6) notes.push({ ok: false, soft: true, title: 'The guide arm\'s bars are thin', text: `Bars of Ø${p.rodD} mm break easily: 2 mm is a good start.` });
      if (vee && Math.min(p.legW, p.legEndW || p.legW) < 2 * d.printer.nozzle) notes.push({ ok: false, title: 'The guide arm\'s legs are very thin', text: `${Math.min(p.legW, p.legEndW || p.legW)} mm is less than two lines wide.` });
      if (K(disc(p.along, y, p.bossD / 2).subtract(armShape!)).area() > 0.3) notes.push({ ok: false, title: 'The guide arm is narrower than its boss', text: 'Make the arm wider round the guide, or the boss thinner.' });
      if (on(posts) && postPts.some(([x, y2]) => K(opening2.intersect(disc(x, y2, posts.params.padD / 2))).area() > 0.05)) notes.push({ ok: false, title: 'A body mount stands in the guide arm\'s opening', text: 'Move it out to the side, or behind the hinge (Features › Body mounts).' });
      if (Math.min(p.hingeT, legT) < 2 * d.printer.nozzle) notes.push({ ok: false, title: 'The guide arm is very thin', text: `${Math.min(p.hingeT, legT)} mm bends and breaks easily.` });
      if (p.press === 'none') notes.push({ ok: false, soft: true, title: 'Nothing presses the guide down', text: 'Only the arm\'s own weight does. Choose a spring, or let the cables press (Features › Guide holder › Hinged arm).' });
    } else if (on(guide)) {
      const p = guide.params;
      add.push(cylZ(p.along, p.side, z0, top + p.bossH, p.bossD / 2));
      cut.push(cylZ(p.along, p.side, z0 - 1, top + Math.max(p.bossH, recTop) + 1, holeR(p.hole, fGuide)));
      if (swingCut) {
        if (p.clipR < p.bossD / 2 + 0.2)
          notes.push({ ok: false, soft: true, title: 'The braid feeder hits the guide boss', text: `The feeder's face is ${p.clipR} mm from the post; the boss reaches ${(p.bossD / 2).toFixed(2)}. Make the boss thinner, or check where your guide's feeder is.` });
        if (on(posts) && postPts.some(([x, y]) => K(swingCut.intersect(disc(x, y, posts.params.padD / 2))).area() > 0.01))
          notes.push({ ok: false, soft: true, title: 'A body post stands where the braid feeder swings', text: 'Move the post (Features › Body mounts) clear of the guide, or the feeder catches on it as the guide turns.' });
      }
      if (tongue) {
        // The guide on a sprung tongue: a gap round it, open only at its root, and the tongue thinned from below.
        const gap = Math.max(0.2, p.tongueGap);
        cut.push(ext(K(K(tongue.offset(gap, 'Round')).subtract(tongue).subtract(rect(p.along + p.tongueL, -BIG, BIG, BIG))), t + Math.max(p.bossH, recTop) + 2, z0 - 1));
        if (p.tongueT < t - 0.05) cut.push(ext(K(tongue.subtract(rect(p.along + p.tongueL, -BIG, BIG, BIG))), t - p.tongueT + 1, z0 - 1));
        const T = Math.min(p.tongueT, t), E = ({ petg: 2100, pla: 3500, abs: 2200, nylon: 1700 } as Record<string, number>)[d.printer.material] ?? 2100;
        const L = p.tongueL, I = (p.tongueW * T ** 3) / 12, perN = L ** 3 / (3 * E * I);
        notes.push({ ok: true, title: `The guide rises ${perN.toFixed(2)} mm under 1 N`, text: `Its tongue is ${L} × ${p.tongueW} × ${T} mm in ${d.printer.material.toUpperCase()}: a finger's light push (about 100 g) lifts the guide that far. Thinner or longer is softer.` });
        if (T < 2 * d.printer.nozzle) notes.push({ ok: false, title: 'The guide tongue is very thin', text: `${T} mm is less than two layers of ${d.printer.nozzle} mm lines across: it may print weak. Make it thicker, or use a finer nozzle.` });
        if (on(posts) && postPts.some(([x, y]) => K(tongue.intersect(disc(x, y, posts.params.padD / 2))).area() > 0.01))
          notes.push({ ok: false, soft: true, title: 'A body post stands on the guide tongue', text: 'The body would move with the guide. Move the post (Features › Body mounts) behind the tongue, or make the tongue shorter.' });
        if (p.tongueW < p.bossD) notes.push({ ok: false, soft: true, title: 'The guide tongue is narrower than its boss', text: `The boss is Ø${p.bossD}; the tongue ${p.tongueW} mm wide.` });
      }
    }
    // The recess the guide turns in: cut from below, as deep into what holds it as asked, with plastic added on top.
    if (rec && recRoom) {
      const p = guide!.params, ring = poly(rec.ring), room = recRoom, into = recInto;
      if (rec.up > 0.01) {
        // A little wider than the recess, so that its edge is no weak line.
        const over = K(K(room.offset(Math.max(1, rec.up), 'Round')).intersect(base));
        if (over.area() > 0.05) add.push(ext(over, rec.up + 0.3, top - 0.3));
        if (bp && rec.up > bp.p.mountH - 0.2) notes.push({ ok: false, title: 'The plastic over the guide recess touches the body plate', text: 'Add less on top of it (Features › Guide holder › Guide recess), or raise the body plate.' });
      }
      cut.push(ext(room, into + 1, z0 - 1));
      const inside = K(room.intersect(base)), thinAt = [...shapes('cutout').filter((f) => f.params.sink > 0.01).map((f) => ({ cs: freeShape(f)!, h: Math.max(0.4, t - f.params.sink) })).filter((q) => q.cs), ...(rec.up > 0.01 ? [] : thinner.map((q) => ({ cs: q.cs, h: q.h }))), ...shapes('level').filter((f) => f.params.offset < -0.01).map((f) => { const q = f.params, a = rect(Math.min(q.x0, q.x1), Math.min(q.y0, q.y1), Math.max(q.x0, q.x1), Math.max(q.y0, q.y1)); return { cs: both2(a, q.mirror), h: Math.max(0.4, t + q.offset) }; })];
      if (thinAt.some((q) => q.h - into < 0.4 && K(q.cs.intersect(inside)).area() > 0.3)) notes.push({ ok: false, title: 'The guide recess comes through a thin part of the plate', text: 'An area, a line or a pocket there is thinner than the rest. Make it thicker, or the recess shallower or smaller (Features › Guide holder › Guide recess).' });
      if (on(axle) && axle.params.mount === 'bracket' && axle.params.grub > 0 && uprightY.some((y) => K(room.intersect(disc(AX(axle.params.along), y, axle.params.grub / 2))).area() > 0.05))
        notes.push({ ok: false, soft: true, title: 'The guide recess takes some of the front grub screws’ thread', text: 'It reaches under the front axle’s mounts. Make it shorter behind the post, or narrower (Features › Guide holder › Guide recess).' });
      if (hasSpacer(d) && K(disc(p.along, p.side, p.spacerD / 2).subtract(ring)).area() > 0.1) notes.push({ ok: false, title: 'The guide spacer does not fit in the recess', text: 'Make the spacer narrower, or the recess wider (Features › Guide holder).' });
    }
    if (!imp && hasSpacer(d)) {
      // The ring under what holds the guide: loose, and as wide as you like round the post's hole.
      const p = guide!.params, zs = z0 + holderUp(d), r = holeR(p.hole, fGuide), R0 = Math.max(p.spacerD / 2, r + 0.4);
      loose.push({ name: 'guide spacer', solid: K(cylZ(p.along, p.side, zs - p.spacerH, zs, R0).subtract(cylZ(p.along, p.side, zs - p.spacerH - 1, zs + 1, r))) });
      if (R0 - r < 1) notes.push({ ok: false, soft: true, title: 'The guide spacer has a thin wall', text: `${(R0 - r).toFixed(2)} mm round the guide's hole. Make it wider (Features › Guide holder › Guide spacer).` });
      if (tongue && 2 * R0 > p.tongueW + 0.05) notes.push({ ok: false, title: 'The guide spacer is wider than the tongue', text: `It would catch on the plate as the guide rises: at most ${p.tongueW} mm (Features › Guide holder › Guide spacer).` });
      if (arm && K(disc(p.along, p.side, R0).subtract(armShape!)).area() > 0.3) notes.push({ ok: false, title: 'The guide spacer is wider than the arm', text: 'It would catch on the chassis as the arm rises. Make it narrower, or the arm wider round the guide (Features › Guide holder).' });
    }
    if (on(axle) && axle.params.mount === 'bar') {
      // The front axle under a loose bar: two saddles on the plate, open at the top, and a bar over both with a screw
      // at each end into a pillar ahead of the axle.
      const p = axle.params, x = AX(p.along), zc = z0 + h.frontAxle, sr = holeR(p.seat - drillUnder(d), bfix), hw = p.seat / 2 + p.wall, yo = p.spread / 2 + p.bThick / 2, up2 = Math.max(0, p.capTravel), ps = p.capScrew / 2 + 2;
      const zt = zc + up2 + p.seat / 2 + p.wall, split = 0.15, px = x - p.capAhead;
      for (const s of [1, -1]) {
        const y = (s * p.spread) / 2;
        add.push(box(x - hw, y - p.bThick / 2, z0, x + hw, y + p.bThick / 2, zc - split));
        cut.push(cylY(x, zc, y - p.bThick, y + p.bThick, sr));
        add.push(cylZ(px, (s * p.capS) / 2, z0, zc - split, ps));
        cut.push(cylZ(px, (s * p.capS) / 2, z0 - 1, zc + 1, holeR(p.capScrew, fAxle)));
      }
      // The bar: a shelf from the screws to the axle, and a block over each bearing.
      const wide = Math.max(yo, p.capS / 2 + ps), ar = frontAxleD(d) / 2 + 0.6, bits = [box(px - ps, -wide, zc, x + hw, wide, zc + 2), box(x - ar - 1.4, -wide, zc, x + ar + 1.4, wide, zc + up2 + ar + 1.4)], gone: Manifold[] = [];
      for (const s of [1, -1]) {
        const y = (s * p.spread) / 2;
        bits.push(box(x - hw, y - p.bThick / 2, zc, x + hw, y + p.bThick / 2, zt));
        gone.push(cylY(x, zc, y - p.bThick / 2 - 1, y + p.bThick / 2 + 1, sr), cylZ(px, (s * p.capS) / 2, zc - 1, zt + 1, holeR(p.capScrew + 0.4, fAxle)));
        if (up2 > 0.01) gone.push(cylY(x, zc + up2, y - p.bThick / 2 - 1, y + p.bThick / 2 + 1, sr), box(x - sr, y - p.bThick / 2 - 1, zc - 1, x + sr, y + p.bThick / 2 + 1, zc + up2));
      }
      const spring = up2 > 0.01 && p.capSpring > 0.5;
      if (spring) bits.push(cylZ(x, 0, zc, zc + up2 + ar + 5, p.capSpring / 2 + 1.4));
      gone.push(cylY(x, zc, -BIG, BIG, ar), box(x - ar, -BIG, zc - 1, x + ar, BIG, zc + up2));
      if (up2 > 0.01) gone.push(cylY(x, zc + up2, -BIG, BIG, ar));
      cut.push(cylY(x, zc, -BIG, BIG, ar));
      if (spring) gone.push(cylZ(x, 0, zc - 1, zc + up2 + ar + 3.6, holeR(p.capSpring + 0.3, fix)));
      const [bar, n] = tidy(K(u3(bits).subtract(u3(gone))));
      loose.push({ name: 'front axle bar', solid: bar });
      if (n > 1) notes.push({ ok: false, title: 'The front axle bar falls apart', text: 'The axle takes too much of it away. Put its screws further ahead of the axle, or make the wall round the bearing thicker (Features › Front axle).' });
      if (p.capAhead - ps < hw - 0.01 && Math.abs(p.capS - p.spread) / 2 < ps + p.bThick / 2 && p.capAhead - p.capScrew / 2 - 0.8 < sr) notes.push({ ok: false, title: 'The front bar\'s screws run into the bearings', text: 'Put them further ahead of the axle, or give them another spacing.' });
      if (zc - p.seat / 2 - p.wall < z0 - 0.01) notes.push({ ok: false, title: 'The front bearings reach below the chassis', text: 'Use larger front tyres, a smaller bearing, or less wall round it.' });
      notes.push({ ok: true, title: up2 > 0.01 ? `The front axle rises up to ${up2.toFixed(1)} mm under its bar` : 'The front axle lies under a loose bar', text: 'Two screws hold the bar. Export › Chassis STL writes it as a file of its own.' });
    }
    if (on(axle) && axle.params.mount === 'shock') {
      // Shock absorbers: at each side a tower with an upright slot for the bearing, and a cap with a spring in it on top.
      const q = shockShape(d), p = q.p, x = AX(p.along), W = p.bThick / 2, sr = holeR(p.seat - drillUnder(d), bfix), ar = frontAxleD(d) / 2 + 0.5, px = x - q.hw - q.ps, pocket = holeR(p.shOD + 0.3, fix), caps: Manifold[] = [], saddles: Manifold[] = [], springs: Manifold[] = [], shims: Manifold[] = [];
      for (const s of [1, -1]) {
        const y = (s * p.spread) / 2;
        // A step behind the cap keeps it from turning on its one screw.
        add.push(box(px - q.ps, y - W, z0, x + q.hw, y + W, q.base), box(x + q.hw - 0.01, y - W, z0, x + q.hw + 1.2, y + W, q.base + 1.4));
        cut.push(cylY(x, q.floor, y - W - 0.01, y + W + 0.01, sr), box(x - sr, y - W - 0.01, q.floor, x + sr, y + W + 0.01, q.base + 1), cylZ(px, y, Math.max(z0 + 0.8, q.base - 9), q.base + 1, holeR(p.capScrew, fAxle)));
        const rings = p.shLook === 'coil' ? [0, 1, 2, 3, 4, 5, 6].map((k) => q.base + 2.2 + 1.2 * k).filter((z) => z + 0.6 < q.top).map((z) => cylZ(x, y, z, z + 0.6, W + 0.4)) : [];
        caps.push(K(u3([box(px - q.ps, y - W, q.base, x + q.hw - 0.2, y + W, q.base + 1.6), cylZ(x, y, q.base, q.top, W), ...rings]).subtract(u3([cylZ(x, y, q.base - 1, q.ceiling, pocket), cylZ(px, y, q.base - 1, q.base + 3, holeR(p.capScrew + 0.4, fAxle))]))));
        saddles.push(u3([box(x - sr + 0.2, y - W + 0.1, q.base - p.shRise - SADDLE, x + sr - 0.2, y + W - 0.1, q.base - p.shRise), cylZ(x, y, q.base - p.shRise - 0.1, q.base - p.shRise + 0.7, Math.max(0.4, p.shOD / 2 - p.shWire - 0.25))]));
        springs.push(K(cylZ(x, y, q.base - p.shRise, q.ceiling, p.shOD / 2).subtract(cylZ(x, y, q.base - p.shRise - 1, q.ceiling + 1, p.shOD / 2 - p.shWire))));
        if (p.shShim > 0.05) shims.push(K(cylZ(x, y, 0, p.shShim, p.shOD / 2).subtract(cylZ(x, y, -1, p.shShim + 1, Math.max(0.5, p.shOD / 2 - p.shWire - 0.6)))));
      }
      cut.push(cylY(x, q.floor, -BIG, BIG, ar), box(x - ar, -BIG, q.floor, x + ar, BIG, q.zc + p.shRise), cylY(x, q.zc + p.shRise, -BIG, BIG, ar));
      loose.push({ name: 'shock caps', solid: u3(caps), print: onBed(u3(caps)) }, { name: 'shock saddles', solid: u3(saddles), print: onBed(u3(saddles)) }, { name: 'shock springs', solid: u3(springs), own: true });
      if (shims.length) loose.push({ name: 'shock shims', solid: u3(shims), show: false });
      if (q.floor - Math.max(p.seat / 2, ar) < top + 0.2) notes.push({ ok: false, title: 'The front axle drops onto the plate', text: 'There is no room under it for this drop. Give it less drop, or use bigger front tyres (Experiments › Shock absorbers).' });
      const inner = d.car.front.inOut - d.car.front.tyreW / 2;
      if (p.spread / 2 + W + (p.shLook === 'coil' ? 0.4 : 0) > inner - 0.3) notes.push({ ok: false, title: 'The front towers run into the tyres', text: `There is ${(inner - p.spread / 2 - W).toFixed(1)} mm between them. Put the towers closer together (Experiments › Shock absorbers).` });
      notes.push({ ok: true, title: `Each front wheel moves on its own: ${p.shRise} mm up, ${p.shDrop} mm down`, text: `The car stands ${Math.max(0, p.shFree - q.rest).toFixed(1)} mm down on its front springs. Export › Chassis STL writes the caps and the saddles as files of their own.` });
    }
    if (on(axle) && axle.params.mount === 'bearing') {
      // Bearing uprights, as on metal chassis: a block up to the axle with a round top, the seat through it.
      // The seats are the rear uprights' own: straight or a spherical socket; closed, snap-in or clamp; a flange
      // on either face, sunk or proud; an eccentric bushing's mark; a shoulder; and one axle tube through both.
      const p = axle.params, ball = p.form === 'sphere', sd = seatSize(p), zc = z0 + h.frontAxle, R = holderSize(p) / 2 + p.wall, half = p.bThick / 2, sr = holeR(sd - drillUnder(d), bfix);
      const yc = p.spread / 2, yo = yc + half, yi = Math.max(0.5, yc - half), zt = zc + R, x = AX(p.along);
      // A stub axle per wheel (no tube then), its seat leaning by the camber.
      const stubs = frontStubs(d), tube = frontTube(p);
      // What runs between the uprights: the axle, or an axle tube round it.
      const between = tube ? p.tubeD : frontAxleD(d);
      const seatFrom = cut.length;
      for (const s of [1, -1]) {
        add.push(box(x - R, s * yc - half, z0, x + R, s * yc + half, zc), cylY(x, zc, s * yc - half, s * yc + half, R));
        if (p.lube) cut.push(cylZ(x, s * yc, z0 - 1, zc, 0.6));
      }
      if (p.brace) { const bw = (p.braceW || 2.4) / 2; add.push(box(x - bw, -yi, z0, x + bw, yi, p.braceH > 0 ? z0 + p.braceH : Math.max(top, Math.min(zc - between / 2 - 1.2, z0 + 5)))); }
      if (ball) {
        for (const s of [1, -1]) cut.push(...socket(x, s * yc, zc, s, p, half, bfix));
        if (p.bThick < p.ballW + 0.4) notes.push({ ok: false, title: 'The front uprights are too thin for the ball', text: `A ball ${p.ballW} mm wide needs uprights at least ${(p.ballW + 0.4).toFixed(1)} mm thick, so that a lip is left on both sides of it.` });
        if (p.opening >= p.ballD - 0.2) notes.push({ ok: false, title: 'The front ball can fall out of its socket', text: `The opening (Ø${p.opening}) has to be smaller than the ball (Ø${p.ballD}): about 0.5 mm is usual.` });
        if (p.opening < frontAxleD(d) + 0.3) notes.push({ ok: false, title: 'The front opening is too small for the axle', text: `The axle (Ø${frontAxleD(d)}) needs room to tilt with the ball: make the opening at least Ø${(d.car.axleD + 0.3).toFixed(2)}.` });
      } else if (p.shoulder && !tube) {
        // The seat goes in from the wheel side only as deep as the bearing; a smaller hole goes on through.
        const wide = bearingOf(d, p.bearing)?.width ?? p.bThick - 0.6, deep = Math.min(wide, p.bThick - 0.6), stop = Math.max(between / 2 + 0.6, sr - 0.5);
        for (const s of [1, -1]) cut.push(cylY(x, zc, s > 0 ? yo - deep : -yo - 1, s > 0 ? yo + 1 : -yo + deep, sr), cylY(x, zc, s > 0 ? yi - 0.01 : -yo - 1, s > 0 ? yo + 1 : -yi + 0.01, stop));
        if (p.bThick - wide < 0.6 - 1e-9) notes.push({ ok: false, title: 'No room for a shoulder in the front uprights', text: 'The bearing is as wide as the upright, so there is nothing left behind it to stop it. Thicken the uprights, or turn the shoulder off.' });
      } else for (const s of [1, -1]) cut.push(cylY(x, zc, s * yc - half - 0.01, s * yc + half + 0.01, sr));
      // An eccentric bushing: a small groove up the wheel side of each upright, above the seat.
      if (!ball && p.ecc > 0 && p.eccMark) for (const s of [1, -1]) cut.push(box(x - 0.25, s > 0 ? yo - 0.3 : -yo - 1, zc + sr + 0.3, x + 0.25, s > 0 ? yo + 1 : -yo + 0.3, zt + 1));
      if (flanged(p)) {
        const fr = holeR(p.flangeD, bfix), t = p.flangeT;
        if (p.flangeRecess) for (const at of flangeSides(p)) for (const s of [1, -1]) {
          const [a, b] = at === 'in' ? [yi - 0.01, yi + t] : [yo - t, yo + 1];
          cut.push(cylY(x, zc, Math.min(s * a, s * b), Math.max(s * a, s * b), fr));
        }
        const width = bearingOf(d, p.bearing)?.width;
        if (p.flangeAt === 'both' && !p.flangeRecess && width && p.bThick > width + 0.05)
          notes.push({ ok: false, title: 'The front upright is thicker than the gap between the flanges', text: `This bearing holds an upright of ${width} mm between its flanges; the front uprights are ${p.bThick} mm. Make them ${width} mm, or use a snap-in holder.` });
        if (p.flangeD < p.seat + 0.4) notes.push({ ok: false, title: 'The front flange is no bigger than the seat', text: `A flange of Ø${p.flangeD} cannot rest against the upright round a seat of Ø${p.seat}: it would slip through. Measure the flange, or turn the flange off.` });
        if (p.flangeRecess && p.bThick - t * flangeSides(p).length < 1) notes.push({ ok: false, title: 'The front upright is too thin for the flange recess', text: `With the recess, ${(p.bThick - t * flangeSides(p).length).toFixed(1)} mm of the upright is left to hold the seat: at least 1 mm is needed. Thicken the uprights, or let the flange stand out of the face.` });
        if (zc - p.flangeD / 2 < z0 - 0.01) notes.push({ ok: false, title: 'The front flange reaches below the chassis', text: 'The front axle sits too low for a flange this big. Use bigger front tyres, or a smaller flange.' });
      }
      if (stubs) {
        // Each stub runs on past the upright's inside to its end, with room round it.
        for (const s of [1, -1]) if (stubs.inner < yi) cut.push(cylY(x, zc, s > 0 ? stubs.inner - 0.5 : -yi + 0.01, s > 0 ? yi - 0.01 : -stubs.inner + 0.5, holeR(frontAxleD(d) + 0.6, bfix)));
        // Camber: each side's seat, and all cut round it, leans about the middle of its upright.
        if (stubs.camber) {
          const seats = cut.splice(seatFrom);
          for (const piece of seats) {
            const bb = piece.boundingBox(), s = bb.min[1] + bb.max[1] >= 0 ? 1 : -1;
            cut.push(K(K(K(piece.translate([0, -s * yc, -zc])).rotate([s * stubs.camber, 0, 0])).translate([0, s * yc, zc])));
          }
        }
        if (stubs.inner > yi + 0.01) notes.push({ ok: false, title: 'The front stub axles stop inside the uprights', text: `Each stub ends ${(stubs.inner - yi).toFixed(1)} mm short of the upright's inside face, so it is not held all the way through the bearing. Use longer stubs (${(d.car.front.inOut + d.car.front.tyreW / 2 - yi).toFixed(1)} mm at least), or move the uprights out.` });
        if (stubs.inner < 0.3) notes.push({ ok: false, title: 'The front stub axles meet in the middle', text: 'The two stubs are too long to pass each other. Use shorter stubs, or one through axle.' });
        if (Math.abs(stubs.camber) > 0.01 && p.bThick * Math.tan((Math.abs(stubs.camber) * Math.PI) / 180) > p.wall * 0.8) notes.push({ ok: false, soft: true, title: 'The camber eats into the wall round the front seats', text: 'Leaning the seat this far leaves little wall at its ends. Thicken the wall, or use less camber.' });
      } else {
        // The axle, or the tube, runs free between the uprights. A tube with ball ends runs into the sockets.
        const inner = tube && ball ? yc : yi - 0.01;
        cut.push(cylY(x, zc, -inner, inner, holeR(between + 0.6, bfix)));
      }
      // A snap-in holder opens at the top so the bearing presses in; a clamp is split there.
      const gap = ball ? 0 : p.holder === 'snap' ? sr * 0.84 : p.holder === 'clamp' ? 0.4 : 0;
      if (gap) for (const s of [1, -1]) cut.push(box(x - gap, s * yc - half - 0.5, zc, x + gap, s * yc + half + 0.5, zt + 1));
      if (p.wall < d.printer.minWall) notes.push({ ok: false, title: 'Thin wall round the front bearings', text: `${p.wall} mm round each bearing; your printer's least wall is ${d.printer.minWall} mm.` });
      if (zc - R < z0 - 0.01) notes.push({ ok: false, title: 'The front bearings reach below the chassis', text: `With these front tyres the bearing's upright goes ${(z0 - (zc - R)).toFixed(2)} mm below the plate. Use bigger front tyres, a smaller bearing or a thinner wall.` });
    } else if (on(axle) && axle.params.mount !== 'bar' && axle.params.mount !== 'shock' && axle.params.mount !== 'steer') {
      const p = { ...axle.params, along: AX(axle.params.along) }, zc = z0 + h.frontAxle, ad = frontAxleD(d);
      // Room for the axle to move up and down, and a grub screw from above as well as from below to hold it.
      const travel = Math.max(0, p.travel || 0), up = travel / 2, fromTop = p.grubTop === true && p.grub > 0;
      // A stub axle needs more upright to hold it than a through axle does.
      const thick = p.independent ? Math.max(p.thick, 5) : p.thick;
      const zt = zc + up + ad / 2 + (fromTop ? 3.5 : 2.5);
      for (const y of uprightY) {
        add.push(box(p.along - p.width / 2, y - thick / 2, z0, p.along + p.width / 2, y + thick / 2, zt));
        if (p.grub > 0) cut.push(cylZ(p.along, y, z0 - 1, zc, holeR(p.grub, fAxle)));
        if (fromTop) cut.push(cylZ(p.along, y, zc, zt + 1, holeR(p.grub, fAxle)));
      }
      const sw = holeR(ad + 0.1 - drillUnder(d), bfix);
      // The axle's hole, or with travel a slot that tall. Open at the top when "slot" is on, unless a grub screw closes it from above.
      cut.push(cylY(p.along, zc - up, -BIG, BIG, sw));
      if (travel > 0.01) cut.push(cylY(p.along, zc + up, -BIG, BIG, sw), box(p.along - sw, -BIG, zc - up, p.along + sw, BIG, zc + up));
      // The open slot is cut in the uprights only, so walls and ribs nearby keep their tops.
      if (p.slot && !fromTop) for (const y of uprightY) cut.push(box(p.along - sw, y - thick / 2 - 0.5, zc, p.along + sw, y + thick / 2 + 0.5, zt + 1));
      if (zc - up - ad / 2 < top + 0.4 && travel > 0.01) notes.push({ ok: false, title: 'The front axle\'s travel reaches the plate', text: 'At the bottom of its slot the axle would touch the plate. Give it less travel, or use bigger front tyres.' });
      if (zc - ad / 2 < top + 0.4) notes.push({ ok: false, title: 'Front axle sits very low', text: 'The front axle is close to the plate. Use bigger front tyres or less clearance.' });
    }
    // An imported pod brings its own screw size.
    if (on(mounts)) {
      const p = mounts.params, pts = lay.points.map(pp), up = mountRaise(d), sunk = p.recessD > 0.01 ? p.recessDepth : 0;
      for (const [x, y] of pts) {
        const hr = holeR(d.pod.imported ? d.pod.imported.holeD : p.hole, fPod), half = Math.max(0, p.slotL) / 2;
        cut.push(half > 0.01 ? K(Manifold.hull([cylZ(x - half, y, z0 - 1, top + up + 1, hr), cylZ(x + half, y, z0 - 1, top + up + 1, hr)])) : cylZ(x, y, z0 - 1, top + up + 1, hr));
        if (sunk > 0.01) cut.push(half > 0.01 ? K(Manifold.hull([cylZ(x - half, y, z0 - 1, z0 + sunk, p.recessD / 2), cylZ(x + half, y, z0 - 1, z0 + sunk, p.recessD / 2)])) : cylZ(x, y, z0 - 1, z0 + sunk, p.recessD / 2));
      }
      if (sunk > 0.01 && t + up - sunk < 0.6) notes.push({ ok: false, title: 'The pod screws have too little left to hold', text: `The head recess leaves ${Math.max(0, t + up - sunk).toFixed(1)} mm of the mount. Make it shallower, or the mounts higher (Features › Pod mounts).` });
      if (sunk > 0.01 && p.recessD <= (d.pod.imported ? d.pod.imported.holeD : p.hole)) notes.push({ ok: false, title: 'The pod screw recess is no wider than its hole', text: 'Make the recess as wide as the screw\'s head (Features › Pod mounts).' });
      // The mounts, and the rails between them, stand above the plate, clear of the pod that drops in past them.
      const railUp = mountRails.length ? p.mountRailH : 0;
      // (The mounts themselves run up to the lugs, also when they are set too high: the checks say so.)
      const lugZ = d.pod.imported ? lugHeight(lay.points, d.pod.imported.holeD, 0, K(imported(d.pod.imported.mesh, 'pod').translate([lay.off!, 0, 0]))) : null;
      const past = (high: number, under: number, mount: boolean) => {
        const out = on(opening) ? [hole2] : [], gap = on(opening) ? opening.params.gap : 0.2;
        if (d.pod.imported) { const q = podSlices(d, t + 0.05, Math.max(t + 0.05, (mount && lugZ !== null && lugZ > t ? Math.min(t + high, lugZ) : t + high) - 0.05)); if (q) out.push(K(q.offset(gap, 'Round'))); }
        // Frame's own pod on top of the plate lies on it all round.
        if (!d.pod.imported && find(dp.pod, 'base')?.params.onTop === true) out.push(P2(K(floorOf(dp, lay).offset(gap, 'Miter'))));
        // And its lugs, where a rail would stand higher than they lie.
        if (!d.pod.imported && high > under + 0.01) {
          const lg = find(dp.pod, 'lugs')?.params, r = (lg?.lugD ?? 6) / 2 + gap;
          for (const [x, y] of lay.points) out.push(P2(strip([[x, y], [Math.min(lay.x1, Math.max(lay.x0, x)), y]], 2 * r)), P2(disc(x, y, r)));
        }
        return out;
      };
      const stand = (shape: CrossSection, high: number, mount: boolean) => {
        const away = past(high, up, mount), cs = K((away.length ? K(shape.subtract(u2(away))) : shape).intersect(base));
        if (cs.area() < 0.05) return;
        // The driven axle turns free above them.
        add.push(K(ext(cs, t + high, z0).subtract(cylY(fwd ? 0 : wb, z0 + h.axle, -BIG, BIG, d.car.axleD / 2 + 0.5))));
      };
      if (up > 0.01) stand(u2(pts.map(([x, y]) => disc(x, y, p.padD / 2 + Math.max(0, p.mountAround)))), up, true);
      if (railUp > 0.01) stand(u2(mountRails), railUp, false);
      if (mountRails.length && on(opening) && hole2 && K(u2(mountRails).intersect(hole2)).area() > 0.5 * u2(mountRails).area())
        notes.push({ ok: false, soft: true, title: 'The pod opening takes most of the rails between the mounts', text: 'The straight way between them crosses the pod. Choose the rails across the ends instead (Features › Pod mounts), or draw your own lines (Inside › Layout and areas).' });
    }
    if (on(posts)) {
      const p = posts.params;
      // A post with no plate under it stands on its own, beside the chassis: name it, rather than only count pieces.
      p.posts.forEach((q, i) => {
        if (K(disc(q.along, Math.abs(q.side), p.padD / 2).intersect(plate)).area() > 0.05) return;
        notes.push({ ok: false, title: `Body mount ${i + 1} stands off the plate`, text: `It is ${Math.abs(q.side).toFixed(1)} mm out from the centre line${Math.abs(q.side) > 0.01 ? ', on each side' : ''}, ${q.along.toFixed(1)} mm along, where there is no plate. Move it in (Features › Body mounts), or widen the outline there.` });
      });
      for (const [x, y, high] of postPts) {
        if (kickAt(x, y)) continue; // on a raised part: built upright once the plate is bent (below)
        if (high > 0) add.push(cylZ(x, y, z0, top + high, p.padD / 2));
        const from = headFrom(x, y), end = top + Math.max(high, from ? recTop : 0);
        cut.push(cylZ(x, y, z0 - 1, top + Math.max(high, recTop) + 1, holeR(postBore, fBody)));
        if (recess2.deep > 0) cut.push(cylZ(x, y, z0 - 1, z0 + from + recess2.deep, recess2.d / 2));
        if (from && end - z0 - from - recess2.deep < 1) notes.push({ ok: false, title: 'A body mount over the guide recess is too thin', text: `Between its screw's head and its top ${Math.max(0, end - z0 - from - recess2.deep).toFixed(1)} mm is left. Make the mount higher or its recess shallower (Features › Body mounts), or move it away from the guide.` });
        sleeveAt(x, y, z0 + from + recess2.deep, top + high);
      }
    }
    // Pickup shoes (HO): for each, a recess in the underside it lies in, a window its hook goes up through, a
    // pocket for its spring (with a boss on top when the plate is too thin to hold it) and a hole for its lead.
    const shoes = find(d.chassis, 'shoes');
    if (on(shoes) && !imp) {
      const p = shoes.params, play = Math.max(0, p.shoePlay), hw = p.shoeW / 2 + play, x0 = p.along - play, x1 = p.along + p.shoeL + play;
      for (const s of [1, -1]) {
        const y = s * p.side, sx = p.along + p.springAt;
        if (p.shoeSink > 0.01) cut.push(box(x0, y - hw, z0 - 1, x1, y + hw, z0 + Math.min(p.shoeSink, t - 0.3)));
        if (p.hookL > 0.01) cut.push(box(p.along, y - hw, z0 - 1, p.along + p.hookL, y + hw, top + 1));
        if (p.springD > 0.01 && p.springDeep > 0.01) {
          const roof = z0 + p.springDeep + 0.4;
          if (roof > top) add.push(cylZ(sx, y, top - 0.3, roof, holeR(p.springD, fix) + Math.max(d.printer.minWall, 0.8)));
          cut.push(cylZ(sx, y, z0 - 1, z0 + p.springDeep, holeR(p.springD, fix)));
        }
        if (p.wireD > 0.01) cut.push(cylZ(Math.min(x1 - p.wireD, sx + p.springD / 2 + p.wireD), y, z0 - 1, top + 5, holeR(p.wireD, fix)));
      }
      const off = Math.abs(p.side - d.track.rail);
      if (off > 0.3) notes.push({ ok: false, soft: true, title: 'The pickup shoes are off the rails', text: `They sit ${p.side} mm either side of the slot, the track's rails ${d.track.rail} mm (Car › Track). Put them on the rails in Features › Pickup shoes.` });
      if (p.springAt > p.shoeL) notes.push({ ok: false, soft: true, title: 'The spring is past the end of the shoe', text: `It sits ${p.springAt} mm from the shoe's front; the shoe is ${p.shoeL} mm long.` });
      if (p.side - hw < 0.8) notes.push({ ok: false, title: 'The pickup shoes run into each other', text: 'Move them further out from the slot, or make them narrower.' });
    }
    // ---- shaping features
    // Levels: a raised area on the plate, or a pocket sunk into it.
    if (!imp) {
      // Cut-outs sunk into the plate from the top.
      for (const f of shapes('cutout').filter((x) => x.params.sink > 0.01)) {
        const shape = freeShape(f), deep = Math.min(f.params.sink, t - 0.4);
        if (shape && deep > 0.05) cut.push(ext(shape, deep + 1, top - deep));
      }
      // A taller outer rail: the frame's edge stands up to outerH from the plate's underside, except on a kick-up.
      if (!plan && rim && fp.outerH! > t + 0.05) tall.push({ cs: rim, h: fp.outerH! });
      const beside = on(opening) && hole2 ? K(hole2.offset(ringW + 1.5, 'Round')) : null;
      for (const q of tall.filter((x) => !x.line && x.h > t + 0.05 && x.cs.area() > 0.05)) {
        let r = plan ? K(q.cs.intersect(base)) : q.cs;
        if (swingCut) r = K(r.subtract(swingCut));
        for (const { f, front } of activeKicks(d)) r = K(r.subtract(front ? rect(-BIG, -BIG, f.params.fold, BIG) : rect(f.params.fold, -BIG, BIG, BIG)));
        // Beside the pod it stays at the plate's height, so the pod drops in past it.
        if (beside) r = K(r.subtract(beside));
        add.push(ext(r, q.h - t + 0.3, top - 0.3));
      }
      // A holder: a wall round a pocket the size of the magnet or weight, standing on the plate.
      for (const f of shapes('holder')) {
        const p = f.params, wall = Math.max(d.printer.minWall, p.wall), floor = Math.min(Math.max(0, p.floor), t), zTop = Math.max(top, z0 + floor + p.deep);
        add.push(ext(holderShape(p, wall), zTop - z0, z0));
        cut.push(ext(holderShape(p, 0.1), zTop - z0 - floor + 2, floor > 0.01 ? z0 + floor : z0 - 1));
      }
      // A casting mould for a holder's weight: a block with the weight's shape sunk into it, a little smaller
      // than the pocket so the casting drops in. One mould serves both of a mirrored pair.
      shapes('holder').filter((f) => f.params.mould).forEach((f, i) => {
        const p = f.params, play = Math.max(0, p.mouldPlay), one = p.shape === 'bar' ? rect(p.along - p.length / 2 + play, p.side - p.width / 2 + play, p.along + p.length / 2 - play, p.side + p.width / 2 - play) : disc(p.along, p.side, p.d / 2 - play);
        moulds.push(castMould(one, p.deep, p.mouldWall, `weight mould ${i + 1}`, notes));
      });
      // A wire guide: two posts with the wire's width between them.
      for (const f of shapes('wire')) add.push(ext(wirePosts(f.params), Math.max(0.5, f.params.height) + 0.3, top - 0.3));
      // A chip mount: a low wall round the chip, open in the middle of each long side for its wires.
      for (const f of shapes('chip')) {
        const p = f.params, wall = Math.max(d.printer.minWall, p.wall), clear = Math.max(0, p.clear || 0), b = chipBoard(p);
        if (b.led) cut.push(cylZ(b.led.x, b.led.y, z0 - 1, top + 1, holeR(b.led.d, fix)));
        if (b.sw) cut.push(box(b.sw.x - b.sw.l / 2, b.sw.y - b.sw.w / 2, z0 - 1, b.sw.x + b.sw.l / 2, b.sw.y + b.sw.w / 2, top + 1));
        if (p.onPosts) {
          for (const [x, y] of b.posts) {
            add.push(cylZ(x, y, z0, top + p.postH, p.postD / 2));
            cut.push(cylZ(x, y, z0 - 1, top + p.postH + 1, holeR(p.postHole, fix)));
            if (K(disc(x, y, p.postD / 2).subtract(base)).area() > 0.05 || (armShape && K(K(armShape.offset(armGap, 'Round')).intersect(disc(x, y, p.postD / 2))).area() > 0.05))
              notes.push({ ok: false, title: 'A decoder post has no plate under it', text: 'Move the decoder, or draw the outline out under it.' });
          }
          continue;
        }
        const ring = K(K(chipRect(p, clear + wall).subtract(chipRect(p, clear))).subtract(rect(p.along - p.length / 6, -BIG, p.along + p.length / 6, BIG)));
        add.push(ext(ring, Math.max(0.5, p.height) + 0.3, top - 0.3));
      }
      // A block on a body support, up to where the body rests.
      for (const q of tabs) if (q.p.rise > 0.01) add.push(ext(q.block, q.p.rise + 0.3, top - 0.3));
    }
    for (const f of shapes('level')) {
      const p = f.params, area = K(both2(boxOf(p), p.mirror).intersect(plate));
      if (p.offset > 0.01) add.push(ext(K(area.subtract(hole2)), p.offset + 0.3, top - 0.3));
      else if (p.offset < -0.01) cut.push(ext(area, Math.min(-p.offset, t - 0.4) + 1, top - Math.min(-p.offset, t - 0.4)));
    }
    // Ribs and strakes: a fin along a line, with its own height at each end.
    for (const f of shapes('rib')) {
      const p = f.params, pts = p.points, w = Math.max(d.printer.minWall, p.width), under = p.side === 'under';
      const lens = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])), total = lens.reduce((a, b) => a + b, 0) || 1;
      const hAt = (s: number) => p.h0 + ((p.h1 - p.h0) * s) / total;
      const bits = [];
      let run = 0;
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i], len = lens[i - 1];
        if (len < 1e-6) continue;
        const tx = (bx - ax) / len, ty = (by - ay) / len, ha = hAt(run), hb = hAt(run + len);
        // Top ribs stand on the plate; under ribs hang from the underside. Both start 0.3 mm inside it.
        const prof = under ? [[0, 0.3], [len, 0.3], [len, -hb], [0, -ha]] : [[0, -0.3], [len, -0.3], [len, hb], [0, ha]];
        bits.push(prism(prof, w, [ax - (ty * w) / 2, ay + (tx * w) / 2, under ? z0 : top], [tx, ty], [ty, -tx]));
        for (const [x, y, hh] of [[ax, ay, ha], [bx, by, hb]])
          if (hh > 0.05) bits.push(under ? cylZ(x, y, z0 - hh, z0 + 0.3, w / 2) : cylZ(x, y, top - 0.3, top + hh, w / 2));
        // A rounded root on both faces of the rib, no taller than the rib is at its lower end.
        const rr = Math.min(Math.max(0, p.root || 0), Math.min(ha, hb) - 0.05);
        if (rr > 0.05) for (const s of [1, -1])
          bits.push(prism(rootProfile(rr, 1, under), len, [ax - s * (ty * w) / 2, ay + s * (tx * w) / 2, under ? z0 : top], [-s * ty, s * tx], [tx, ty]));
        run += len;
      }
      if (bits.length) add.push(both(u3(bits), p.mirror));
    }
    // Edge walls: a wall along part of the outline, leaning outward if asked.
    for (const f of shapes('wall')) {
      const p = f.params, op = outline.points, th = Math.max(d.printer.minWall, p.thick);
      const a = Math.max(0, Math.min(p.from, p.to)), b = Math.min(op.length - 1, Math.max(p.from, p.to));
      const out = Math.tan((Math.max(-45, Math.min(60, p.lean)) * Math.PI) / 180) * p.height;
      const bits = [];
      for (let i = a; i < b; i++) {
        const [ax, ay] = op[i], [bx, by] = op[i + 1], len = Math.hypot(bx - ax, by - ay);
        if (len < 1e-6) continue;
        const tx = (bx - ax) / len, ty = (by - ay) / len;
        // u points outward (to the left of the direction of travel on the +Y side).
        bits.push(prism([[0, -0.3], [-th, -0.3], [-th + out, p.height], [out, p.height]], len, [ax, ay, top], [-ty, tx], [tx, ty]));
        if (i > a) bits.push(cylZ(ax + (ty * th) / 2, ay - (tx * th) / 2, top - 0.3, top + p.height, th / 2));
        // A rounded root on the wall's inner face, where it meets the plate.
        const rr = Math.min(Math.max(0, p.root || 0), p.height - 0.05);
        if (rr > 0.05) bits.push(prism(rootProfile(rr, -1).map(([u, v]) => [u - th, v]), len, [ax, ay, top], [-ty, tx], [tx, ty]));
      }
      if (bits.length) add.push(both(u3(bits), p.mirror));
    }
    // Tunnels: a hollow box duct along the car, open at both ends.
    for (const f of shapes('tunnel')) {
      const p = f.params, x0 = Math.min(p.x0, p.x1), x1 = Math.max(p.x0, p.x1);
      const wl = Math.min(Math.max(d.printer.minWall, p.wall), p.width / 2 - 0.2, p.height - 0.2);
      if (wl <= 0) continue;
      const y0 = p.side - p.width / 2, y1 = p.side + p.width / 2;
      const shell = box(x0, y0, top - 0.3, x1, y1, top + p.height);
      const bore = box(x0 - 1, y0 + wl, p.openFloor ? z0 - 1 : top, x1 + 1, y1 - wl, top + p.height - wl);
      add.push(both(shell, p.mirror));
      cut.push(both(bore, p.mirror));
    }
    // Upright panels: a wall across the car with windows in it.
    const panels: Manifold[] = [];
    for (const f of shapes('panel')) {
      const p = f.params, th = Math.max(d.printer.minWall, p.thick), hw = p.width / 2;
      let panel = box(0, -hw, -0.3, th, hw, p.height);
      const n = Math.min(20, Math.max(0, Math.round(p.windows))), bar = Math.max(d.printer.minWall, p.bar);
      const ww = n > 0 ? (p.width - bar * (n + 1)) / n : 0, wh = p.height - 2 * bar;
      if (n > 0 && ww > 0.5 && wh > 0.5) {
        const holes = [];
        for (let i = 0; i < n; i++) holes.push(box(-1, -hw + bar + i * (ww + bar), bar, th + 1, -hw + bar + i * (ww + bar) + ww, bar + wh));
        panel = K(panel.subtract(u3(holes)));
      }
      if (Math.abs(p.lean) > 0.01) panel = K(panel.rotate([0, p.lean, 0]));
      panels.push(K(panel.translate([p.along, 0, top])));
    }

    // Lines higher than the plate, level or sloping: anywhere on it, also where it kicks up. Where the pod goes, with its
    // lugs, they stay at the plate's height, so that it drops in.
    let raised: Manifold[] = [];
    if (plan && areaInfo && plan.lines.length) {
      const standing = [...add, ...panels], stands = standing.length ? u3(standing) : null;
      let low: CrossSection | null = null;
      if (on(opening) && hole2 && !builtIn(d)) {
        const lg = find(dp.pod, 'lugs')?.params, r = (d.pod.imported ? 6 : lg?.lugD ?? 6) / 2 + 0.6 + (lg?.float ?? 0), hw = lay.width / 2 + 0.5, cy = lay.cy ?? 0;
        const foot = [rect(lay.x0 - 0.5, cy - hw, lay.x1 + 0.5, cy + hw), ...lay.points.map(([x, y]) => strip([[x, y], [Math.min(lay.x1, Math.max(lay.x0, x)), y]], 2 * r))];
        if (lay.seatFoot) foot.push(K(poly(lay.seatFoot as Point[]).offset(0.5, 'Round')));
        low = u2([K(hole2.offset(ringW + 1.5, 'Round')), P2(u2(foot))]);
      }
      // How high what stands at a place reaches above the underside there. A body mount on a raised part comes later,
      // upright: its height is told along the line, which leans with the plate.
      const topAt = (x: number, y: number, r: number) => {
        const post = on(posts) ? postPts.find(([a, b]) => kickAt(a, b) && Math.hypot(a - x, b - y) < posts.params.padD / 2 + r) : null, k = post && kickAt(post[0], post[1]);
        if (post && k && post[2] > 0) {
          const a = (Math.min(80, k.f.params.angle) * Math.PI) / 180, up = Math.abs(post[0] - k.f.params.fold) * Math.tan(a) + profileOf(d).at(k.f.params.fold);
          return Math.round(Math.max(t + post[2] - up, t / Math.cos(a) + 1) * Math.cos(a) * 100) / 100;
        }
        const hit = stands && K(stands.intersect(cylZ(x, y, top + 0.05, top + 200, r)));
        return hit && !hit.isEmpty() && hit.volume() > 0.01 ? Math.round((hit.boundingBox().max[2] - z0) * 100) / 100 : null;
      };
      // What still has to pass: the axles, screws and the guide from above, a holder's magnet, and the gap round a tongue.
      const free: Manifold[] = [], far = z0 + HIGHEST + 5, ax = find(c, 'frontAxle');
      if (on(ax)) {
        const p = ax.params, x = AX(p.along), zc = z0 + h.frontAxle, r = holeR(frontAxleD(d) + 0.6, bfix), snap = p.mount === 'bearing' && p.holder === 'snap', w = snap ? Math.max(r, p.seat / 2 + 0.2) : r;
        free.push(cylY(x, zc, -BIG, BIG, r));
        // Mounts the axle drops into stay open above it.
        if (snap || (p.mount === 'bracket' && p.slot && !(p.grubTop && p.grub > 0))) free.push(box(x - w, -BIG, zc, x + w, BIG, far));
      }
      // The driven axle comes with the pod: free all the way up.
      { const x = fwd ? 0 : wb, r = d.car.axleD / 2 + 0.5; free.push(cylY(x, z0 + h.axle, -BIG, BIG, r), box(x - r, -BIG, z0 + h.axle, x + r, BIG, far)); }
      if (on(posts)) for (const [x, y] of postPts) if (!kickAt(x, y)) free.push(cylZ(x, y, top, far, holeR(posts.params.hole, fBody)));
      if (on(guide) && !gp) free.push(cylZ(guide.params.along, guide.params.side, top, far, holeR(guide.params.hole, fGuide)));
      if (bp) for (const [x, y] of bp.mounts) free.push(cylZ(x, y, top, far, holeR(bp.p.mountHole, fix)));
      for (const f of shapes('holder')) free.push(ext(holderShape(f.params, 0.1), far - top, top));
      if (tongue) free.push(ext(K(K(tongue.offset(Math.max(0.2, gq!.tongueGap), 'Round')).subtract(tongue).subtract(rect(gq!.along + gq!.tongueL, -BIG, BIG, BIG))), far - top, top));
      const away = u3(free);
      plan.lines.forEach((l, i) => {
        const w = Math.max(d.printer.minWall, l.w), tops: Tops = [topAt(l.a[0], l.a[1], w / 2 + 0.3), topAt(l.b[0], l.b[1], w / 2 + 0.3)], pts = risePoints(l, tops, t), high = Math.max(...pts.map((q) => q[1]));
        areaInfo!.tops.push({ a: [l.a[0], l.a[1]], b: [l.b[0], l.b[1]], t: tops });
        if (l.rise && ((l.rise.under0 !== null && tops[0] === null) || (l.rise.under1 !== null && tops[1] === null))) notes.push({ ok: false, soft: true, title: `Line ${i + 1} has nothing to be level with`, text: 'Nothing Frame can measure stands at that end, so the height you typed is used. Move the end onto a mount, or type the height.' });
        const len = Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]);
        if (high < t + 0.05 || len < 0.05) return;
        const hits = new Set<string>();
        let lost = 0, cutLoose = false;
        // Each side by itself, so that the slope of one does not fill that of the other near the centre line.
        for (const m of l.both ? [1, -1] : [1]) {
          const a: Point = [l.a[0], m * l.a[1]], b: Point = [l.b[0], m * l.b[1]], u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
          // Only where there is plate: not across a window, a cut-out, the gear's room or a wheel arch.
          const whole = K(strip([a, b], w).intersect(base)), r = low ? K(whole.subtract(low)) : whole;
          lost += whole.area() - r.area();
          if (r.area() < 0.05) continue;
          // Its side view, just past both ends for its round caps, pushed across its width and cut to its shape from above.
          const past = w / 2 + 0.05, side: Point[] = [[-past, -1], [len + past, -1], [len + past, pts.at(-1)![1]], ...[...pts].reverse(), [-past, pts[0][1]]];
          const bar = K(K(ext(r, high - t + 0.3, top - 0.3).intersect(prism(side, w + 0.2, [a[0] - (u[1] * (w + 0.2)) / 2, a[1] + (u[0] * (w + 0.2)) / 2, z0], u, [u[1], -u[0]]))).subtract(away));
          // What is left hanging above an axle holds on to nothing.
          for (const q of bar.isEmpty() ? [] : bar.decompose().map(K)) {
            if (q.boundingBox().min[2] < top + 0.01 || (stands && K(q.intersect(stands)).volume() > 0.05)) raised.push(q);
            else cutLoose = true;
          }
          const n = Math.max(2, Math.ceil(len / 0.5)), there = polysOf(r);
          for (let k = 0; k <= n; k++) {
            const s = (k / n) * len, x = a[0] + u[0] * s, y = a[1] + u[1] * s, hh = heightAlong(pts, s);
            if (hh < t + 0.05) continue;
            for (const wheel of ['front', 'rear'] as const) {
              const R = d.car[wheel].tyreD / 2, dx = x - (wheel === 'front' ? 0 : wb), zc = (wheel === 'front') === !fwd ? h.frontAxle : h.axle;
              if (Math.abs(dx) < R && [0, w / 2 - 0.02].some((o) => Math.abs(y) + o > d.car[wheel].inOut - d.car[wheel].tyreW / 2 && inRings(there, x, y + (y < 0 ? -o : o))) && hh > zc - Math.sqrt(R * R - dx * dx)) hits.add(wheel);
            }
          }
        }
        if (lost > 0.5) notes.push({ ok: true, title: `Line ${i + 1} stays low beside the pod`, text: `About ${(lost / w / (l.both ? 2 : 1)).toFixed(0)} mm of it is only as high as the plate, so the pod and its lugs drop in.` });
        if (cutLoose) notes.push({ ok: false, soft: true, title: `Line ${i + 1} is cut through by an axle`, text: 'What was left above the axle held on to nothing, so it is left out. Lower the line there, or move it.' });
        for (const wheel of hits) notes.push({ ok: false, title: `Line ${i + 1} touches a ${wheel} tyre`, text: 'It is too high there. Lower it, or move it towards the middle of the car.' });
      });
      if (raised.length) add.push(...raised);
    }
    // Thinner areas and lines: taken off from the top, but not under what stands on the plate.
    if (thinner.length) {
      const standing = [...add, ...panels], feet = standing.length ? K(K(u3(standing).slice(top - 0.15)).offset(0.4, 'Round')) : null;
      solid = K(solid.subtract(u3(thinner.map((q) => ext(feet ? K(q.cs.subtract(feet)) : q.cs, t - q.h + 1, z0 + q.h)))));
    }
    if (add.length) solid = K(solid.add(u3(add)));
    if (cut.length) solid = K(solid.subtract(u3(cut)));
    // Panels go on last, so the holes and ducts cut above do not run through them.
    if (panels.length) solid = K(solid.add(u3(panels)));

    // Side profile: the plate follows a height line along the car. Each stretch between two points is
    // sheared (not turned), so everything standing on it stays upright.
    const lift = profileOf(d);
    if (lift.points.length) {
      const xs = lift.points.map((q) => q[0]), slabs = [];
      for (let i = 0; i <= xs.length; i++) {
        let slab = solid;
        if (i > 0) slab = K(slab.trimByPlane([1, 0, 0], xs[i - 1]));
        if (i < xs.length) slab = K(slab.trimByPlane([-1, 0, 0], -xs[i]));
        if (slab.isEmpty()) continue;
        const x0 = i === 0 ? xs[0] : xs[i - 1], a = lift.at(x0);
        const slope = i === 0 || i === xs.length ? 0 : (lift.at(xs[i]) - a) / (xs[i] - x0);
        slabs.push(K(slab.transform([1, 0, slope, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, a - slope * x0, 1])));
      }
      if (slabs.length) solid = u3(slabs);
    }

    // Kick-ups: what lies behind (or ahead of) a fold line turns upward about the fold.
    // A kick-up can take the full width, only the centre, or only the sides.
    for (const { f, front } of activeKicks(d)) {
      const p = { ...f.params, angle: Math.min(80, f.params.angle) }, bounds = solid.boundingBox(), s = front ? -1 : 1;
      if (!(p.fold > bounds.min[0] + 1 && p.fold < bounds.max[0] - 1)) {
        notes.push({ ok: false, title: `${front ? 'Front kick-up' : 'Kick-up'} fold is off the chassis`, text: 'Move the fold line onto the plate.' });
        continue;
      }
      const keep = [K(solid.trimByPlane([-s, 0, 0], -s * p.fold))];
      let move = K(solid.trimByPlane([s, 0, 0], s * p.fold));
      const zh = Math.max(0.5, p.zoneHalf ?? 10), zoned = p.zone === 'centre' || p.zone === 'sides';
      if (zoned) {
        const mid = K(K(move.trimByPlane([0, 1, 0], -zh)).trimByPlane([0, -1, 0], -zh));
        const outer = u3([K(move.trimByPlane([0, 1, 0], zh)), K(move.trimByPlane([0, -1, 0], zh))]);
        keep.push(p.zone === 'centre' ? outer : mid);
        move = p.zone === 'centre' ? mid : outer;
      }
      const pz = z0 + lift.at(p.fold);
      const pieces = [...keep, K(K(K(move.translate([-p.fold, 0, -pz])).rotate([0, -s * p.angle, 0])).translate([p.fold, 0, pz]))];
      const len = front ? p.fold - bounds.min[0] : bounds.max[0] - p.fold, rad = (p.angle * Math.PI) / 180;
      const count = Math.min(40, Math.max(0, Math.round(p.strakes)));
      if (p.fillFloor && count > 0 && !imp) {
        const side = outline.points.filter(([x]) => (front ? x <= p.fold + 0.01 : x >= p.fold - 0.01)).map(([, y]) => y);
        const halfW = Math.max(...side, 2) - 1.5;
        const from = p.zone === 'sides' ? Math.min(zh + 1, halfW) : 0, to = p.zone === 'centre' ? Math.min(zh - 1, halfW) : halfW;
        // The top edge runs 0.3 mm into the plate, so strake and plate fuse into one piece.
        const tri = [[0, 0], [len * Math.cos(rad), 0], [len * Math.cos(rad), len * Math.sin(rad) + 0.3], [0, 0.3]];
        const strakes = [];
        for (let i = 0; i < count; i++) {
          // Spread over the kicked-up width: across it, or over the two sides when only the sides rise.
          const k = count === 1 ? 0 : -1 + (2 * i) / (count - 1);
          const y = p.zone === 'sides' ? Math.sign(k || 1) * (from + (to - from) * Math.abs(k)) : k * to;
          strakes.push(prism(tri, p.strakeT, [p.fold, y - p.strakeT / 2, pz], [s, 0], [0, 1]));
        }
        // Strakes stay under the plate: a tail that narrows or curves (a traced outline) would otherwise
        // leave their ends standing free beside and behind it. Seen from above, the raised plate is the
        // flat one drawn in towards the fold by the tilt.
        const raised = K(base.intersect(front ? rect(-BIG, -BIG, p.fold, BIG) : rect(p.fold, -BIG, BIG, BIG)));
        // (Kept a hair inside the plate's edge, so that no strake ends exactly on it.)
        const under = K(K(K(K(raised.translate([-p.fold, 0])).scale([Math.cos(rad), 1])).translate([p.fold, 0])).offset(-0.2, 'Miter'));
        pieces.push(K(u3(strakes).intersect(ext(under, len * Math.sin(rad) + 4, pz - 2))));
      }
      solid = u3(pieces);
    }

    // Body mounts on a raised part stand upright, where they were placed, and end at the height
    // set for them, as on the flat: the body's posts come straight down onto them.
    if (on(posts)) {
      const p = posts.params, standing = [], drilled = [];
      for (const [x, y, high] of postPts) {
        const k = kickAt(x, y);
        if (!k) continue;
        const a = (Math.min(80, k.f.params.angle) * Math.PI) / 180;
        const under = z0 + lift.at(k.f.params.fold) + Math.abs(x - k.f.params.fold) * Math.tan(a), over = under + t / Math.cos(a);
        const postTop = Math.max(top + high, over + (high > 0 ? 1 : 0));
        if (high > 0) standing.push(cylZ(x, y, under + 0.3, postTop, p.padD / 2));
        drilled.push(cylZ(x, y, under - 3, raised.length ? postTop + HIGHEST : postTop + 1, holeR(postBore, fBody)));
        if (recess2.deep > 0) drilled.push(cylZ(x, y, under - 3, under + recess2.deep, recess2.d / 2));
        sleeveAt(x, y, under + recess2.deep, postTop);
      }
      if (standing.length) solid = K(solid.add(u3(standing)));
      if (drilled.length) solid = K(solid.subtract(u3(drilled)));
    }

    // ---- drive layouts: the motor seat up front, the drive shafts' supports and the room they turn in, the front
    // crown's room, and the belt's room with its tensioner. Cut from everything built so far, then the seat and the
    // supports go on.
    const driveExtras: Extra[] = [];
    if (sleeves2.length) {
      loose.push({ name: 'body sleeves', solid: u3(sleeves2), print: onBed(u3(sleeves2)) });
      const wall2 = (slack!.sleeve - BORE - fBody) / 2;
      if (wall2 < d.printer.nozzle - 0.01) notes.push({ ok: false, title: 'The sleeves of the loose body have a thin wall', text: `Round the screw ${wall2.toFixed(2)} mm is left, less than one line of your ${d.printer.nozzle} mm nozzle. Print the sleeves with a finer nozzle, or turn the loose body off.` });
      if (posts!.params.padD / 2 - recess2.d / 2 < d.printer.minWall - 0.01) notes.push({ ok: false, title: 'The body mounts are too narrow for a loose body', text: `They need room for a washer: at least ${(recess2.d + 2 * d.printer.minWall).toFixed(1)} mm across (Features › Body mounts).` });
      notes.push({ ok: true, title: `The body floats ${posts!.params.floatBy} mm`, text: `Tighten the screws fully: each clamps a sleeve on the body's own post, and the sleeve leaves the play. The body leans up to ${looseLean(d).toFixed(1)} degrees, and its edge comes ${((d.car.rear.inOut + d.car.rear.tyreW / 2) * Math.sin((looseLean(d) * Math.PI) / 180)).toFixed(1)} mm down: check the room over the tyres.` });
    }
    if (fmL || fsL || blL) {
      const cutD: Manifold[] = [], addD: Manifold[] = [], sp = d.drivetrain.shaft, zc = z0 + h.shaft;
      const room = (run: { shaft: number[]; coupler: number[]; y: number }) => cutD.push(
        cylX(run.y, zc, run.shaft[0] - 0.5, run.shaft[1] + 0.5, sp.shaftD / 2 + sp.room),
        cylX(run.y, zc, run.coupler[0] - 0.5, run.coupler[1] + 0.5, sp.couplerD / 2 + sp.room));
      if (fmL) {
        room(fmL);
        const m = motorOf(d), clear = find(d.pod, 'motorSeat')?.params.clear ?? 0.3, seat = frontSeat(d, notes);
        cutD.push(box(fmL.motor.x - m.length / 2 - clear, fmL.y - m.width / 2 - clear, z0 + h.motorBottom! - clear, fmL.motor.x + m.length / 2 + clear, fmL.y + m.width / 2 + clear, z0 + h.motorBottom! + m.height + 20));
        addD.push(seat.solid);
        if (seat.strap) driveExtras.push({ name: 'motor strap', solid: seat.strap });
        for (const x of fmL.supports) addD.push(shaftSupport(x, fmL.y, zc, z0, sp, bfix));
        if (fmL.blockIn === 'chassis' && fmL.block !== null) addD.push(shaftSupport(fmL.block, fmL.y, zc, z0, sp, bfix));
      }
      if (fsL) {
        room(fsL);
        cutD.push(cylX(fsL.y, zc, fsL.pinX - 3, fsL.pinX + 3, fsL.g.pinionD / 2 + sp.room));
        cutD.push(cylY(fsL.crown.x, z0 + fsL.crown.z, fsL.crown.y - 2.3, fsL.crown.y + 2.3, fsL.crown.d / 2 + 0.8));
        for (const x of [...fsL.supports, fsL.block]) addD.push(shaftSupport(x, fsL.y, zc, z0, sp, bfix));
      }
      if (blL) {
        const b = blL.b, y0 = blL.y - b.beltW / 2 - b.room, y1 = blL.y + b.beltW / 2 + b.room, r = (q: { d: number }) => q.d / 2 + b.beltT + b.room;
        cutD.push(K(Manifold.hull([cylY(blL.front.x, z0 + blL.front.z, y0, y1, r(blL.front)), cylY(blL.rear.x, z0 + blL.rear.z, y0, y1, r(blL.rear))])));
        for (const q of [blL.front, blL.rear]) cutD.push(cylY(q.x, z0 + q.z, blL.y - b.pulleyW / 2 - b.room, blL.y + b.pulleyW / 2 + b.room, q.d / 2 + b.flange + b.room));
        // A tensioner: a post on the inner side of the belt, with a hole across for the roller's pin.
        const tq = beltTensioner(d);
        if (tq) {
          const a = blL.s > 0 ? y0 - 2.6 : y1 + 0.2, bb = blL.s > 0 ? y0 - 0.2 : y1 + 2.6, zr = z0 + tq.z;
          addD.push(K(box(tq.x - 1.6, a, z0, tq.x + 1.6, bb, zr + 2.2).subtract(cylY(tq.x, zr, a - 1, bb + 1, holeR(1.5, bfix)))));
          notes.push({ ok: true, title: 'A belt tensioner', text: `A post ${tq.x.toFixed(1)} mm along the car holds a Ø${b.tensD} roller on a Ø1.5 pin across the belt, pressing its upper run down by 0.5 mm.` });
        }
      }
      if (cutD.length) solid = K(solid.subtract(u3(cutD)));
      if (cutD.length && raised.length) {
        // What the belt or a shaft leaves of a high line above it, holding on to nothing, goes.
        const bits = solid.decompose().map(K), lines3 = bits.length > 1 ? u3(raised) : null, stay = bits.filter((q) => !lines3 || q.boundingBox().min[2] < top + 0.05 || K(q.intersect(lines3)).volume() < 0.9 * q.volume());
        if (stay.length && stay.length < bits.length) {
          solid = u3(stay);
          notes.push({ ok: false, soft: true, title: 'A line is cut through by the belt or a drive shaft', text: 'What was left above it held on to nothing, so it is left out. Lower the line there, or move it.' });
        }
      }
      if (addD.length) solid = K(solid.add(u3(addD)));
    }
    // The motor's shaft past its pinion turns free: a round channel wherever the chassis stands in its way.
    // So does a second shaft out of the endbell.
    {
      const room = d.drivetrain.tipRoom, runs: { x0: number; y0: number; x1: number; y1: number; z: number; d: number }[] = [];
      const tail = shaftTailInCar(d), back = backShaft(d) ? partsLayout(d).back : undefined;
      if (tail) runs.push(tail);
      if (back) runs.push(back);
      const cuts = runs.map((t) => {
        const L0 = Math.hypot(t.x1 - t.x0, t.y1 - t.y0) || 1, ux = (t.x1 - t.x0) / L0, uy = (t.y1 - t.y0) / L0;
        const L = L0 + room;
        return L > EPS ? K(K(cylX(0, 0, 0, L, t.d / 2 + room).rotate([0, 0, (Math.atan2(uy, ux) * 180) / Math.PI])).translate([t.x0, t.y0, t.z])) : none3();
      });
      if (cuts.length) solid = K(solid.subtract(u3(cuts)));
    }

    // Tyres must not touch the plate.
    const tyres = [];
    for (const [x, w] of [[0, d.car.front], [d.car.wheelbase, d.car.rear]] as [number, Wheel][])
      for (const s of [1, -1]) tyres.push(rect(x - w.tyreD / 2, s * w.inOut - w.tyreW / 2, x + w.tyreD / 2, s * w.inOut + w.tyreW / 2));
    const hit = K(u2(tyres).intersect(base)).area();
    notes.push(hit > 0.05
      ? { ok: false, title: 'A tyre touches the chassis', text: 'Narrow the outline at the wheels, or move the wheels out.' }
      : { ok: true, title: 'Tyres clear the chassis', text: 'No overlap between the tyres and the plate.' });

    const low = solid.boundingBox().min[2];
    if (low < z0 - 0.01)
      notes.push({ ok: low >= d.rules.minClearance, title: `Lowest point ${low.toFixed(2)} mm above the track`, text: `Something hangs below the plate. Limit for this rule set: ${d.rules.minClearance} mm.` });

    const floatParts = bp ? floatingPlate(d, bp, top, fix, notes) : [];
    if (bp) {
      if (K(floatParts[0].solid.intersect(solid)).volume() > 0.5) notes.push({ ok: false, title: 'The body plate sits on something', text: 'Something on the chassis stands up into the body plate: the front axle, a mount or a wall perhaps. Raise its mounts, or move or shrink the plate.' });
      const off = bp.mounts.filter(([x, y]) => K(disc(x, y, bp.p.mountD / 2).subtract(base)).area() > 0.05).length;
      if (off) notes.push({ ok: false, title: 'A body plate mount is off the chassis', text: `${off} of its four mounts ${off === 1 ? 'has' : 'have'} no plate under ${off === 1 ? 'it' : 'them'}. Bring the mounts closer together, or move the plate.` });
      const tyres = [];
      for (const [x, w] of [[0, d.car.front], [d.car.wheelbase, d.car.rear]] as [number, Wheel][]) for (const s of [1, -1]) tyres.push(rect(x - w.tyreD / 2, s * w.inOut - w.tyreW / 2, x + w.tyreD / 2, s * w.inOut + w.tyreW / 2));
      if (K(u2(tyres).intersect(floatShape(bp))).area() > 0.05) notes.push({ ok: false, title: 'The body plate reaches a tyre', text: 'Make the plate narrower or shorter, or move it.' });
    }
    if (plateSolid) {
      // Seen from above, the guide plate is to lie free on the plate, wherever it slides.
      const g = guidePlate(d)!, sweep = ext(rect(g.front - g.forward, g.y - g.p.plateW / 2, g.rear + g.back, g.y + g.p.plateW / 2), g.p.plateT, top + 0.05);
      if (K(sweep.intersect(solid)).volume() > 0.5) notes.push({ ok: false, title: 'The guide plate sits on something', text: 'Something stands on the chassis where the guide plate lies, a body mount or the front axle perhaps. Move it, or make the plate shorter or narrower.' });
      const hp = g.p, off = g.holes.filter((h) => K(disc(h, hp.side, hp.plateScrew / 2 + 0.6).subtract(base)).area() > 0.05);
      if (off.length) notes.push({ ok: false, title: 'A guide plate screw hole is off the chassis', text: `${off.length} of its holes ${off.length === 1 ? 'has' : 'have'} no plate round ${off.length === 1 ? 'it' : 'them'}. Move the holes, or the guide.` });
    }
    // The bar the guide arm's spring pushes against goes in after the opening is cut.
    const later = loose.filter((e) => e.name === 'later'), parts2 = loose.filter((e) => e.name !== 'later');
    if (later.length) solid = K(solid.add(u3(later.map((e) => e.solid))));
    carreraNotes(d, solid, parts2, swept, bridge, top, notes);
    let pieces: number;
    [solid, pieces] = tidy(solid);
    // A motor mount standing on the plate may be what joins it: buildBuiltIn counts the pieces with the mount in.
    if (pieces > 1 && !onPlate(d) && !areaInfo?.loose.length) notes.push({ ok: false, title: `The chassis is in ${pieces} separate pieces`, text: 'Something cuts it apart, or a mount is not joined to the rest. Add a rail, widen the outline, or narrow the pod.' });

    // Split part: the chassis cut across in two print parts, keyed together with dovetails.
    // The rear part carries the keys; the front part has the matching sockets, a little larger.
    let split: { front: Manifold; rear: Manifold } | null = null;
    const sp = find(c, 'split');
    if (fe) {
      if (on(sp)) notes.push({ ok: false, soft: true, title: 'Not split', text: 'The sliding front end already makes the chassis two parts: switch off Shape › Split part.' });
      ({ solid, split } = slideFront(d, notes, solid, fe, z0, top, t, fix, hole2));
    } else if (on(sp)) {
      const p = sp.params, n = Math.min(8, Math.max(1, Math.round(p.tabs))), keys = [];
      for (let i = 0; i < n; i++) {
        const y = n === 1 ? 0 : -p.spread + (2 * p.spread * i) / (n - 1);
        keys.push(poly([[p.along + 0.01, y - p.neck / 2], [p.along - p.depth, y - p.head / 2], [p.along - p.depth, y + p.head / 2], [p.along + 0.01, y + p.neck / 2]]));
      }
      const keys2 = u2(keys), tall = (cs: CrossSection) => ext(cs, 2 * BIG, -BIG);
      const rearTool = u3([box(p.along, -BIG, -BIG, BIG, BIG, BIG), tall(keys2)]);
      const frontCut = u3([box(p.along - p.play, -BIG, -BIG, BIG, BIG, BIG), tall(K(keys2.offset(p.play, 'Miter')))]);
      const [rear, rearPieces] = tidy(K(solid.intersect(rearTool))), [frontPart, frontPieces] = tidy(K(solid.subtract(frontCut)));
      const usable = (m: Manifold) => m.status() === 'NoError' && !m.isEmpty() && m.volume() > 0.5;
      if (!usable(rear) || !usable(frontPart))
        notes.push({ ok: false, title: 'The split leaves one part empty', text: 'Move the cut onto the chassis.' });
      else {
        split = { front: frontPart, rear };
        if (rearPieces > 1 || frontPieces > 1)
          notes.push({ ok: false, title: 'A split part falls into pieces', text: 'Move the cut, or its keys, onto solid plate. In a frame or lattice, cut across a closed area.' });
        else notes.push({ ok: true, title: 'The chassis prints in two parts', text: `Cut ${p.along.toFixed(1)} mm behind the front axle, with ${n} dovetail key${n > 1 ? 's' : ''}. Glue the joint.` });
      }
    }

    // A casting mould for the body plate's lead.
    if (bp && bp.p.mould && bp.p.pocketL > 0.5 && bp.p.pocketW > 0.5) {
      const p = bp.p, play = Math.max(0, p.mouldPlay);
      moulds.push(castMould(rect(-p.pocketL / 2 + play, -p.pocketW / 2 + play, p.pocketL / 2 - play, p.pocketW / 2 - play), Math.min(p.pocketDeep, p.thick - 0.4), p.mouldWall, 'body plate weight mould', notes));
    }
    return { solid, swept: swept.map((q) => q.solid), top: polysOf(base), areas: areaInfo && { cells: areaInfo.cells, free: areaInfo.free, loose: areaInfo.loose, volume: areaInfo.volume, big: areaInfo.big, tops: areaInfo.tops }, split, extras: [...(plateSolid ? [{ name: 'guide plate', solid: plateSolid }] : []), ...parts2, ...floatParts, ...(moulds.filter(Boolean) as Extra[]), ...driveExtras] };
  }

  // The decoders' boards that stand on posts, as they lie on the car.
  const boardsOn = (d: Design) => (d.chassis.imported ? [] : d.chassis.features.filter((f): f is Feature<'chip'> => f.type === 'chip' && on(f) && f.params.onPosts).map((f) => {
    const b = chipBoard(f.params), top = d.car.clearance + find(d.chassis, 'outline')!.params.thickness + f.params.postH;
    return box(b.x0, b.y0, top, b.x1, b.y1, top + 1.6);
  }));
  function boardNotes(d: Design, pod: Manifold, notes: Check[], swept: Manifold[] = []) {
    const m = partsLayout(d).motor, can = K(K(box(-m.length / 2, -m.width / 2, -m.height / 2, m.length / 2, m.width / 2, m.height / 2).rotate([0, 0, m.angle])).translate([m.x, m.y, m.z]));
    if (swept.some((a) => K(a.intersect(can)).volume() > 0.3 || K(a.intersect(pod)).volume() > 0.3)) notes.push({ ok: false, title: 'The guide arm runs into the motor mount', text: 'Make the arm shorter, or its legs further apart so that they pass beside it (Features › Guide holder › Hinged arm).' });
    if (boardsOn(d).some((b) => K(b.intersect(can)).volume() > 0.3 || K(b.intersect(pod)).volume() > 0.3)) notes.push({ ok: false, title: 'The decoder runs into the motor mount', text: 'Move it forward (Features › Chip mount).' });
  }
  // The middle of the hinged arm's hinge: on a pin over the plate; on a bar in the arm's opening; or, for an arm you have
  // whose hooks point up, on a bar over the arm.
  const HOOK_UP = 0.6;
  const armLegT = (arm: GuideArm) => (arm.p.armShape === 'vee' && arm.p.legT ? arm.p.legT : arm.p.hingeT);
  const poly2 = (q: Point[]) => poly(ringArea(q) > 0 ? q : q.slice().reverse());
  const armHinge = (arm: GuideArm, z0: number, top: number) => (arm.p.hingeBy !== 'clips' ? top + arm.p.hingeD / 2 + 0.3 : arm.p.hingeOwn ? z0 + armLegT(arm) + arm.p.rodD / 2 + 0.2 : z0 + arm.p.rodD / 2 + HOOK_UP);
  // Half the opening of a hook that snaps over a bar: at least 0.35 mm narrower than the bar.
  const hookMouth = (rod: number) => (rod - Math.max(0.35, rod * 0.18)) / 2;
  const hits3 = (a: Manifold, b: Manifold) => K(a.intersect(b)).volume() > 0.05;
  // The bar on the chassis over the arm: its height, for the arm's rise and a spring; the slot the screw needs in it as
  // it leans with the arm, all the way up to all the way down; and how long and wide that makes the bar.
  function overArm(arm: GuideArm, z0: number, top: number, gap: number) {
    const p = arm.p, L = arm.hinge - arm.screwX!, zh = armHinge(arm, z0, top), over = z0 + Math.max(p.hingeT, armLegT(arm)) + (p.hingeRise * L) / p.hingeL + 0.4 + (p.press === 'coil' ? p.armSpring : 0);
    const at = [-p.hingeRise, 0, p.hingeDrop].flatMap((drop) => { const q = Math.atan2(drop, p.hingeL); return [over, over + 2].map((z) => arm.hinge - L * Math.cos(q) - ((z - zh + L * Math.sin(q)) / Math.cos(q)) * Math.sin(q)); });
    const s0 = Math.min(...at) - 0.1, s1 = Math.max(...at) + 0.1, r = p.armScrewD / 2 + 0.3 + 1.2, x0 = Math.min(arm.screwX! - 2.5, s0 - r), x1 = Math.max(arm.screwX! + 2.5, s1 + r);
    return { over, s0, s1, x0, x1, half: Math.max(armHalf(arm, x0), armHalf(arm, x1), armHalf(arm, arm.screwX!)) + gap };
  }
  // Do the guide arm, the front axle and the decoder's board keep clear of each other and of the chassis?
  function carreraNotes(d: Design, solid: Manifold, parts: Extra[], swept: { name: string; solid: Manifold }[], bridge: Manifold | null, top: number, notes: Check[]) {
    const L = partsLayout(d), fa = L.axles[0], wb = d.car.wheelbase, axles = [fa, L.axles[1]].filter(Boolean).map((a) => cylY(a.x, a.z, -a.half, a.half, a.d / 2));
    const boards = d.chassis.features.filter((f): f is Feature<'chip'> => f.type === 'chip' && on(f) && f.params.onPosts).map((f) => { const b = chipBoard(f.params); return { f, solid: box(b.x0, b.y0, top + f.params.postH, b.x1, b.y1, top + f.params.postH + 1.6) }; });
    const hits = (a: Manifold, b: Manifold) => K(a.intersect(b)).volume() > 0.3;
    const tyres = u3(L.wheels.map((q) => cylY(q.x, q.z, q.y - q.w / 2, q.y + q.w / 2, q.d / 2))), cap = parts.find((e) => e.name === 'front axle bar');
    if (cap && hits(cap.solid, tyres)) notes.push({ ok: false, title: 'The front axle bar runs into a front tyre', text: 'Bring its screws closer together (Features › Front axle › The bar), or move the wheels out.' });
    for (const b of boards) if (hits(b.solid, tyres)) notes.push({ ok: false, title: 'The decoder runs into a tyre', text: 'Move it to the middle, or along the car (Features › Chip mount).' });
    if (swept.length) {
      const [up, down] = swept.map((q) => q.solid), arm = guideArm(d)!, m = L.motor, bar = parts.find((e) => e.name === 'front axle bar');
      const at = Math.min(...[up, down].map((s) => s.boundingBox().min[2]));
      if (hits(up, axles[0])) notes.push({ ok: false, title: 'The guide arm runs into the front axle', text: 'All the way up it touches the axle. Make it thinner, let it rise less, or use larger front tyres (Features › Guide holder › Hinged arm).' });
      if (hits(up, tyres) || hits(down, tyres)) notes.push({ ok: false, title: 'The guide arm runs into a front tyre', text: 'Make it narrower (Features › Guide holder › Hinged arm).' });
      if (bridge && (hits(bridge, axles[0]) || hits(bridge, tyres) || (bar && hits(bridge, bar.solid)) || boards.some((b) => hits(bridge, b.solid)))) notes.push({ ok: false, title: 'The bar over the guide arm runs into something', text: 'The front axle, its bar, a tyre or the decoder is in the way of the bar or of the screw\'s head. Lower the bar: let the cables press instead of a spring, or let the guide rise less. Or move the bar along the arm (Features › Guide holder › Hinged arm › Bar and screw, behind the guide).' });
      const lay = d.pod.imported ? null : podLayout(d), room = lay ? Math.min(lay.x0, ...lay.points.map((q) => q[0] - 3)) - arm.hub - 1.5 : Infinity, ends = arm.spans.flat();
      if (lay && arm.hinge > room && Math.min(...ends.map((q) => Math.abs(q - (lay.cy ?? 0)))) < lay.width / 2 + 4) notes.push({ ok: false, title: 'The guide arm\'s hinge lies in the motor pod\'s place', text: arm.p.hingeOwn ? `This arm needs its hinge ${arm.p.hingeL} mm behind the guide; the pod leaves ${Math.floor(room - arm.p.along)} mm. Use a longer wheelbase or a pod that starts further back, or let Frame make a shorter arm.` : `Make the arm shorter: at most ${Math.floor(room - arm.p.along)} mm from hinge to guide (Features › Guide holder › Hinged arm).` });
      if (boards.some((b) => hits(up, b.solid))) notes.push({ ok: false, title: 'The guide arm runs into the decoder', text: 'Put the decoder on higher posts, or let the arm rise less.' });
      if (hits(up, solid) || hits(down, solid) || (bar && hits(up, bar.solid))) notes.push({ ok: false, title: 'The guide arm catches on the chassis', text: 'Between all the way up and all the way down it touches something. Give it more room round it, or move what stands beside it.' });
      if (arm.p.armShape !== 'vee' && arm.hinge + arm.hub + 1 > m.x - m.width / 2 - 2 && Math.abs(m.angle) > 45) notes.push({ ok: false, title: 'The guide arm\'s hinge runs into the motor mount', text: 'Move the hinge forward (Features › Guide holder › Hinged arm).' });
      if (arm.hinge > wb) notes.push({ ok: false, title: 'The guide arm\'s hinge is behind the rear axle', text: 'Make the arm shorter.' });
      if (!notes.some((n) => !n.ok && n.title.startsWith('The guide arm'))) notes.push({ ok: true, title: `The guide drops ${arm.p.hingeDrop} and rises ${arm.p.hingeRise} mm on its arm`, text: `${at < 0.3 && at > -20 ? 'Down, the arm reaches the track: the slot and the track stop it first. ' : ''}${arm.p.hingeOwn ? 'The arm shown is the one you have, so it is not exported.' : 'Export › Chassis STL writes the arm as a file of its own. ' + (arm.screwX === null ? 'It goes in from above, before the front axle; ' : arm.p.hingeBy === 'clips' ? 'It goes in from below: legs first, up through the opening, then swing the guide up; ' : 'It goes in from below; ') + (arm.p.hingeBy === 'clips' ? 'press its hooks over the bars.' : 'push the pin through the ears.')}` });
    }
    for (const b of boards) {
      if (axles.some((a) => hits(b.solid, a))) notes.push({ ok: false, title: 'The decoder runs into an axle', text: 'Move it along the car, or change the height of its posts (Features › Chip mount).' });
      if (hits(b.solid, solid)) notes.push({ ok: false, title: 'The decoder runs into the chassis', text: 'Something on the plate stands up into the board. Move it, or put the board on higher posts.' });
      if (cap && hits(b.solid, cap.solid)) notes.push({ ok: false, title: 'The decoder runs into the front axle bar', text: 'Move the decoder back.' });
    }
  }

  // The plate in areas: what each area leaves open, seen from above. solid: closed whatever the fill; cuts: gone in
  // any case (the pod's opening, the gear, the braid feeder's room).
  function fillAreas(d: Design, plan: PlateAreas, plate: CrossSection, solid: CrossSection, cuts: CrossSection[], t: number, notes: Check[]) {
    const min = d.printer.minWall, half = plateHalf(d) + 0.5, all = allAreas(plan), n = plan.areas.length, wide = (v: number) => Math.max(min, v);
    const rings = (list: Point[][]) => (list.length ? K(new CrossSection(list as Vec2[][], 'NonZero')) : empty2());
    const avail = cuts.length ? K(plate.subtract(u2(cuts))) : plate;
    const places = cutPlaces(d, plan), ahead = places.map((c) => poly([[-BIG, -BIG], ...cutLine(c, half, BIG), [-BIG, BIG]]));
    const flats = plan.shapes.map((s) => both2(poly(s.pts.map((q): Point => [q[0], q[1]])), s.both));
    // A shape lies over the areas and over the shapes before it.
    const regions = all.map((_, k) => {
      const over = flats.slice(k < n ? 0 : k - n + 1);
      const own = k >= n ? flats[k - n] : k < ahead.length ? (k ? K(ahead[k].subtract(u2(ahead.slice(0, k)))) : ahead[k]) : k ? K(rect(-BIG, -BIG, BIG, BIG).subtract(u2(ahead))) : rect(-BIG, -BIG, BIG, BIG);
      return over.length ? K(own.subtract(u2(over))) : own;
    });
    // A rail where two areas meet, unless both are closed; and round a shape that is not.
    const rails: CrossSection[] = [];
    if (plan.border > 0.01) {
      const b = wide(plan.border);
      places.forEach((c, i) => { if (plan.areas[i].fill !== 'closed' || plan.areas[i + 1].fill !== 'closed') rails.push(strip(cutLine(c, half, half + 2), b)); });
      plan.shapes.forEach((s, i) => {
        if (s.fill === 'closed') return;
        const ring = K(K(flats[i].offset(b / 2, 'Miter')).subtract(K(flats[i].offset(-b / 2, 'Miter'))));
        // Not along closed plate: only where what lies beside it is open too.
        const beside = all.map((a, k) => (a.fill === 'closed' ? regions[k] : null)).filter(Boolean) as CrossSection[];
        rails.push(beside.length ? K(ring.subtract(u2(beside))) : ring);
      });
    }
    const keep = K(u2([solid, ...rails]).intersect(plate));
    const lines = plan.lines.map((l) => ({ cs: K(both2(strip([[l.a[0], l.a[1]], [l.b[0], l.b[1]]], wide(l.w)), l.both).intersect(plate)), h: l.h, line: l })), lines2 = u2(lines.map((l) => l.cs));
    const cells: AreaInfo['cells'] = [], free: number[][][][] = [], open: CrossSection[] = [], bodies: { cs: CrossSection; h: number }[] = [{ cs: keep, h: t }];
    let big = false;
    all.forEach((a, k) => {
      const room = K(K(avail.intersect(regions[k])).subtract(keep)), gaps: CrossSection[] = [];
      free.push(polysOf(room));
      if (a.fill !== 'closed' && room.area() > 0.01) {
        const left = K(room.subtract(lines2));
        if (a.fill === 'open') gaps.push(left);
        else if (a.hand) {
          const h = a.hand, own = both2(u2([...h.lines.filter((l) => h.pts[l[0]] && h.pts[l[1]]).map((l) => strip([[h.pts[l[0]][0], h.pts[l[0]][1]], [h.pts[l[1]][0], h.pts[l[1]][1]]], wide(l[2]))), rings(h.shut)]), a.mirror);
          for (const q of K(left.subtract(own)).decompose().map(K)) if (q.area() > Math.min(0.3, a.min)) gaps.push(q);
        } else {
          const made = rawCells(a, spanOf(d, plan, k), half);
          big ||= made.big;
          const own = made.cells.map((c) => ({ id: c.id, pts: insetCell(c.pts, wide(a.line) / 2) })).filter((c): c is { id: string; pts: Point[] } => !!c.pts);
          for (const s of a.mirror ? [1, -1] : [0]) {
            const here = s < 0 ? own.map((c) => ({ id: c.id, pts: c.pts.map((q): Point => [q[0], -q[1]]) })) : own;
            const side = s ? K(left.intersect(rect(-BIG, s > 0 ? 0 : -BIG, BIG, s > 0 ? BIG : 0))) : left;
            const boxes = here.map((c) => { const xs = c.pts.map((q) => q[0]), ys = c.pts.map((q) => q[1]); return [Math.min(...xs) - 0.01, Math.min(...ys) - 0.01, Math.max(...xs) + 0.01, Math.max(...ys) + 0.01]; });
            for (const q of K(rings(here.map((c) => c.pts)).intersect(side)).decompose().map(K)) {
              const b = q.bounds(), poly = polysOf(q), pts = poly[0] ?? [];
              // A piece lies in one cell, and the middle of its corners lies in that (cells are convex).
              const x = pts.reduce((v, p) => v + p[0], 0) / (pts.length || 1), y = pts.reduce((v, p) => v + p[1], 0) / (pts.length || 1);
              const i = boxes.findIndex((v, j) => x > v[0] && x < v[2] && y > v[1] && y < v[3] && inRing(here[j].pts, x, y));
              if (i < 0) continue;
              // Cut in two by the centre line: the other half counts too.
              const size = q.area() * (s && Math.min(Math.abs(b.min[1]), Math.abs(b.max[1])) < 0.02 ? 2 : 1);
              if (size < 0.15) continue;
              const set = a.cells[here[i].id], isOpen = set === undefined ? size >= a.min : set === 1;
              cells.push({ k, id: here[i].id, open: isOpen, set: set !== undefined, poly });
              if (isOpen) gaps.push(q);
            }
          }
        }
      }
      const gone = u2(gaps);
      open.push(gone);
      bodies.push({ cs: gaps.length ? K(room.subtract(gone)) : room, h: a.t > 0.01 && a.fill !== 'open' ? Math.min(t, Math.max(0.4, a.t)) : t });
    });
    for (const l of lines) bodies.push({ cs: l.cs, h: l.line.rise ? t : Math.min(t, Math.max(0.4, l.h)) });
    const base = K(plate.subtract(u2(open)));
    // What is thinner than the plate: for each height, where nothing taller lies.
    const thinner = [...new Set(bodies.map((b) => b.h))].filter((h) => h < t - 0.04).map((h) => {
      const low = u2(bodies.filter((b) => Math.abs(b.h - h) < 1e-6).map((b) => b.cs)), high = u2(bodies.filter((b) => b.h > h + 1e-6 ).map((b) => b.cs));
      return { cs: K(low.subtract(high)), h };
    });
    if (big) notes.push({ ok: false, soft: true, title: 'A lattice was too fine to build', text: 'It would have thousands of cells, so they were made larger. Give it a larger cell length or width.' });
    const thinLines = [...plan.lines.map((l) => l.w), ...all.flatMap((a) => (a.fill === 'closed' || a.fill === 'open' ? [] : a.hand ? a.hand.lines.map((l) => l[2]) : [a.line]))].filter((v) => v < min - 0.001).length;
    if (thinLines) notes.push({ ok: false, soft: true, act: { label: 'Make them wide enough', act: 'areaThicken' }, title: 'Lines thinner than your printer can make', text: `They are built ${min} mm wide, the thinnest wall set for your printer.` });
    const drawn = u2([lines2, ...flats]);
    return { base, drawn, tall: lines, thinner, info: { cells, free, loose: [], volume: [], big, tops: [], regions: regions.map((cs) => ({ cs })) } as AreaInfo & { regions: { cs: CrossSection }[] } };
  }

  // A support for a drive shaft: a block standing from zBase up round the shaft, with a seat for its bushing or
  // bearing; open at the top for a snap-in seat.
  function shaftSupport(x: number, y: number, zc: number, zBase: number, p: DriveShaft, fix: number) {
    const R = p.seat / 2 + p.wall, half = p.thick / 2, sr = holeR(p.seat, fix);
    const cut = [cylX(y, zc, x - half - 1, x + half + 1, sr)];
    if (p.holder === 'snap') cut.push(box(x - half - 1, y - sr * 0.84, zc, x + half + 1, y + sr * 0.84, zc + R + 1));
    return K(u3([box(x - half, y - R, zBase, x + half, y + R, zc), cylX(y, zc, x - half, x + half, R)]).subtract(u3(cut)));
  }
  // The motor seat of a motor up front: the pod's own seat (its bulkheads, screw holes, solder tab slots and strap),
  // built on the chassis plate where the motor is, without uprights or lugs.
  function frontSeat(d: Design, notes: Check[]) {
    const fm = shaftLayout(d)!, inPod = motorPlace(d);
    const pod = { features: d.pod.features.map((f) => (f.type === 'base' ? { ...f, params: { ...f.params, builtIn: true, onPlate: true, onTop: false, drop: 0, sideways: 0 } } : f.type === 'uprights' || f.type === 'lugs' ? { ...f, enabled: false } : f)) } as Design['pod'];
    const dM: Design = { ...d, pod, drivetrain: { ...d.drivetrain, layout: 'inline', motorAt: 'pod', driven: 'rear', drives: 'right', shiftX: d.drivetrain.shiftX + fm.motor.x - inPod.x, shiftY: fm.y } };
    const part = buildPodRight(dM, notes);
    return { solid: part.solid, strap: part.strap };
  }

  // A casting mould: a block `wall` larger all round than the shape, with the shape sunk `depth` into it.
  // It is printed on its own and never shown on the car.
  const LEAD = 11.34; // g/cm³
  function castMould(shape: CrossSection, depth: number, wall: number, name: string, notes: Check[]): Extra | null {
    if (!(shape.area() > 0.05) || !(depth > 0.05)) return null;
    const floor = Math.max(1.2, wall / 2), block = K(ext(K(shape.offset(Math.max(0.8, wall), 'Round')), depth + floor, 0).subtract(ext(shape, depth + 1, floor)));
    notes.push({ ok: true, title: `Cast in lead, the ${name.replace(/ mould/, '')} weighs ${((shape.area() * depth) / 1000 * LEAD).toFixed(1)} g`, text: 'A printed mould melts long before lead does: use it with a low-melting alloy, for lead shot set in epoxy, or as a pattern for a plaster or silicone mould. Export › Chassis STL writes the mould as a file of its own.' });
    return { name, solid: block, show: false };
  }

  // The floating body plate from above: two side bands and a cross bar, its corners rounded.
  function floatShape(bp: BodyPlate) {
    const p = bp.p, h = bp.half, w = Math.min(p.sideW, h);
    let shape = u2([rect(bp.x0, h - w, bp.x1, h), rect(bp.x0, -h, bp.x1, -h + w), rect(p.crossAt - p.crossW / 2, -h, p.crossAt + p.crossW / 2, h)]);
    const r = Math.max(0, Math.min(p.round || 0, w / 2 - 0.05));
    if (r > 0.05) shape = K(K(K(shape.offset(-r, 'Round')).offset(2 * r, 'Round')).offset(-r, 'Round'));
    return shape;
  }
  // The floating body plate as a part, with its pockets, body posts and brackets, and its washers.
  function floatingPlate(d: Design, bp: BodyPlate, top: number, fix: number, notes: Check[]) {
    const p = bp.p, z = top + p.mountH, zt = z + p.thick, h = bp.half, add: Manifold[] = [], cut: Manifold[] = [];
    let plate = ext(floatShape(bp), p.thick, z);
    for (const [x, y] of bp.mounts) cut.push(cylZ(x, y, z - 1, zt + 1, holeR(p.plateHole, fix)));
    // Pockets for lead in the side bands, sunk from the top.
    const deep = Math.min(p.pocketDeep, p.thick - 0.4);
    if (p.pocketL > 0.5 && p.pocketW > 0.5 && deep > 0.05)
      for (const s of [1, -1]) cut.push(box(p.along - p.pocketL / 2, s * (h - p.sideW / 2) - p.pocketW / 2, zt - deep, p.along + p.pocketL / 2, s * (h - p.sideW / 2) + p.pocketW / 2, zt + 1));
    if (p.pocketW > p.sideW - 2 * d.printer.minWall && p.pocketL > 0.5) notes.push({ ok: false, title: "The body plate's pockets are wider than its sides", text: `A side band ${p.sideW} mm wide leaves no wall round a pocket ${p.pocketW} mm wide. Make the pockets narrower, or the bands wider.` });
    if (p.pocketDeep > p.thick - 0.4 && p.pocketL > 0.5) notes.push({ ok: false, soft: true, title: "The body plate's pockets are as deep as it allows", text: `${(p.thick - 0.4).toFixed(1)} mm deep at most, so that a floor is left under the lead.` });
    // Body posts standing on the plate, a pair where one is off the centre line.
    for (const q of p.posts) for (const y of Math.abs(q.side) > 0.01 ? [q.side, -q.side] : [0]) {
      if (p.postH > 0) add.push(cylZ(q.along, y, zt - 0.3, zt + p.postH, p.postD / 2));
      if (p.postHole > 0) cut.push(cylZ(q.along, y, z - 1, zt + p.postH + 1, holeR(p.postHole, fixFor(d, 'body'))));
    }
    // Side brackets along the plate's edges, with holes across the car for the body's pins.
    if (p.bracket) for (const s of [1, -1]) {
      add.push(box(p.along - p.bracketL / 2, s > 0 ? h - p.bracketT : -h, zt - 0.3, p.along + p.bracketL / 2, s > 0 ? h : -h + p.bracketT, zt + p.bracketH));
      if (p.pinD > 0) for (const x of [p.along - p.bracketL / 2 + p.pinEnd, p.along + p.bracketL / 2 - p.pinEnd]) cut.push(cylY(x, zt + p.bracketH - p.pinDown, s > 0 ? h - p.bracketT - 1 : -h - 1, s > 0 ? h + 1 : -h + p.bracketT + 1, holeR(p.pinD, fix)));
    }
    if (add.length) plate = K(plate.add(u3(add)));
    if (cut.length) plate = K(plate.subtract(u3(cut)));
    const out: Extra[] = [{ name: 'body plate', solid: plate }];
    // A washer on each mount, under the screw's head: larger than the plate's hole, so the plate stays on.
    if (p.washers) out.push({ name: 'washers', solid: u3(bp.mounts.map(([x, y]) => K(cylZ(x, y, zt, zt + p.washerT, p.washerOD / 2).subtract(cylZ(x, y, zt - 1, zt + p.washerT + 1, holeR(p.washerID, fix)))))) });
    if (p.washers && p.washerOD < p.plateHole + 1) notes.push({ ok: false, title: 'The washers would pull through the body plate', text: `Washers of Ø${p.washerOD} over holes of Ø${p.plateHole}: make them at least Ø${(p.plateHole + 1).toFixed(1)}.` });
    if (p.washers && p.washerID < p.screw + 0.1) notes.push({ ok: false, title: "The washers' hole is too small for the screws", text: `Ø${p.washerID} for a screw of Ø${p.screw}.` });
    if (p.plateHole < p.screw + 0.1) notes.push({ ok: false, title: "The body plate's holes are too small for the screws", text: 'They have to be larger than the screws, so the plate can float.' });
    else notes.push({ ok: true, title: `The body plate floats ${bp.float.toFixed(2)} mm each way`, text: `Its holes are Ø${p.plateHole} round screws of Ø${p.screw}. Tighten the screws only so far that the plate still moves. Export › Chassis STL writes the plate${p.washers ? ' and its washers' : ''} as files of their own.` });
    if (p.mountHole > p.screw - 0.1) notes.push({ ok: false, soft: true, title: "The body plate's screws do not bite in their posts", text: `A hole of Ø${p.mountHole} for a screw of Ø${p.screw}: a little smaller than the screw lets it cut its thread.` });
    return out;
  }

  // The sliding front end: the chassis cut in two at the front, the front part with two arms that lie in
  // channels on the rear part's top, each with a slot for a screw into a row of holes. Returns the whole
  // (both parts as they go together, for the views) and the two print parts.
  // ------------------------------------------------------------ steering
  // Forks for the king pins on the plate, room for the turned tyres, a slot for the guide's pin; knuckles, rods and pins loose.
  function steerChassis(d: Design, whole: Manifold, full: Manifold, pod: Manifold, others: Extra[], notes: Check[]): { solid: Manifold; extras: Extra[] } | null {
    const p = steering(d);
    if (!p) return null;
    const q = steerShape(d), { zc, hh, stub, inner, top, gx, za } = q, z0 = d.car.clearance, t = top - z0, e = p.kpAhead, pr = p.kpD / 2, fix = fixFor(d, 'other'), W = d.car.front.tyreW, Rt = d.car.front.tyreD / 2, reach = d.car.front.inOut - p.kpY, WHERE = 'Experiments › Steering', b = (p.armA * Math.PI) / 180;
    const place = (s: Manifold, side: number, deg: number) => K(K(s.rotate([0, 0, deg])).translate([-e, side * p.kpY, 0])), wheel = (s: number) => cylY(e, zc, Math.min(s * (reach - W / 2), s * (reach + W / 2)), Math.max(s * (reach - W / 2), s * (reach + W / 2)), Rt);
    const angles: number[] = [];
    for (let i = 0; i <= 20; i++) angles.push(-p.stMax + (i * p.stMax) / 10);
    const sides = [1, -1] as const, swept = K(u2(sides.flatMap((s) => angles.map((g) => K(place(wheel(s), s, wheelAngle(p, gx, g, s) || 0).project())))).offset(0.6, 'Round'));
    // The knuckle, about its king pin: round there, a block behind it that holds the stub, and an arm on a leg.
    const J = (s: number) => [p.armL * Math.cos(b), -s * p.armL * Math.sin(b)], knuckle = (s: number) => {
      const yo = s * (inner - p.kpY - 0.7), yi = -s * 3.6, j = J(s), lx = e + stub + 1.3, ly = s * 2.2, end = Math.min(p.armL - 0.2, lx);
      return K(u3([box(0, Math.min(yo, yi), zc - hh, e + stub + 1.4, Math.max(yo, yi), zc + hh), cylZ(0, 0, zc - hh, zc + hh, pr + 1.5), cylZ(end, ly, za - 0.7, zc - hh + 1, 1.5), K(Manifold.hull([cylZ(end, ly, za - 0.7, za + 0.7, 1.5), cylZ(j[0], j[1], za - 0.7, za + 0.7, 1.7)]))])
        .subtract(u3([cylZ(0, 0, zc - 20, zc + 20, holeR(p.kpD + 0.15, fix)), cylY(e, zc, -30, 30, holeR(2 * stub, d.printer.boreFix ?? d.printer.holeFix)), cylZ(j[0], j[1], za - 5, za + 5, holeR(1.1, fix))])));
    };
    // The fork stands ahead of the knuckle and holds its pin above and below it.
    const wide = pr + 1.6, back = -e - pr - 2, fork = (s: number) => { const y = s * p.kpY; return K(u3([box(back - 3.2, y - wide, z0, back, y + wide, zc + hh + 2.3), ...[[zc - hh - 2.3, zc - hh - 0.25], [zc + hh + 0.25, zc + hh + 2.3]].flatMap(([a, c]) => [box(back - 1, y - wide, a, -e, y + wide, c), cylZ(-e, y, a, c, wide)])]).subtract(cylZ(-e, y, zc - hh - 2, zc + hh + 5, holeR(p.kpD, fix)))); };
    const forks = K(u3(sides.map(fork)).subtract(ext(swept, BIG, -10)));
    const n = 24, arc: Point[] = [];
    for (let i = 0; i <= n; i++) { const g = ((-p.stMax + (2 * p.stMax * i) / n) * Math.PI) / 180; arc.push([gx + p.gpBack * Math.cos(g), p.gpBack * Math.sin(g)]); }
    const slot = strip(arc, p.gpD + 0.6), pad = u2([K(K(forks.project()).offset(1.2, 'Round')), K(slot.offset(1.6, 'Round')), K(swept.offset(2, 'Round')), rect(back - 4, -p.kpY, back + 6, p.kpY), rect(back + 4, -p.kpY + 5, back + 14, p.kpY - 5)]);
    const add = K(K(full.intersect(ext(pad, t, z0))).subtract(ext(swept, t + 1, z0 - 0.5)));
    // What stands where the tyres turn or the forks go is named before it is cut away.
    const spots = u2([swept, K(forks.project())]), bm = find(d.chassis, 'bodyMounts');
    if (on(bm)) bm.params.posts.forEach((v, i) => { if ((v.side > 0.01 ? [1, -1] : [1]).some((s) => K(spots.intersect(disc(v.along, s * v.side, bm.params.padD / 2))).area() > 0.3)) notes.push({ ok: false, title: `Body mount ${i + 1} stands where the front wheels turn`, text: `The tyres or the forks take its place. Move it (Features › Body mounts, or ${WHERE} › Move the body mounts clear).` }); });
    cutThrough(d, whole, [K(whole.subtract(ext(swept, BIG, -10)))], swept, z0, top, notes, 'The turned front wheels cut through');
    let solid = K(K(K(whole.subtract(ext(swept, BIG, -10))).add(u3([add, forks]))).subtract(ext(slot, t + 1, z0 - 0.5)));
    const [one, bits] = tidy(solid);
    solid = one;
    if (bits > 1) notes.push({ ok: false, title: `The steering leaves the chassis in ${bits} pieces`, text: `The turned tyres take too much of the plate. Close the front of it (Inside › Layout and areas), or let the guide turn less (${WHERE}).` });
    const under = K(K(K(forks.project()).offset(0.5, 'Round')).subtract(swept));
    if (K(K(solid.slice(z0 + t / 2)).intersect(under)).area() < 0.55 * under.area()) notes.push({ ok: false, title: 'The forks of the steering have too little plate to stand on', text: 'Widen the outline between the front wheels, or bring the king pins in.' });
    const rods = (g: number) => u3(sides.map((s) => { const v = steerPoints(d, g, s), z = s > 0 ? q.zl : q.zr; return K(Manifold.hull([cylZ(v.pin[0], v.pin[1], z - 0.5, z + 0.5, 0.5), cylZ(v.joint[0], v.joint[1], z - 0.5, z + 0.5, 0.5)])); }));
    const guidePin = (g: number) => { const v = steerPoints(d, g, 1); return cylZ(v.pin[0], v.pin[1], z0 - 1.5 - q.spacer, q.zr + 1, p.gpD / 2); };
    // Everything together, through the guide's whole swing.
    const seen = new Map<string, number>(), meet = (name: string, x: Manifold, y: Manifold, g: number, most = 0.2) => { if (K(x.intersect(y)).volume() > most) seen.set(name, Math.min(Math.abs(g), seen.get(name) ?? 99)); }, kn = { 1: knuckle(1), [-1]: knuckle(-1) } as Record<number, Manifold>;
    for (const g of angles) {
      const at = sides.map((s) => { const a = wheelAngle(p, gx, g, s) || 0; return { k: place(kn[s], s, a), w: place(wheel(s), s, a) }; }), r = rods(g), pin = guidePin(g);
      const knuckles = u3(at.map((v) => v.k)), wheels = u3(at.map((v) => v.w));
      for (const o of others) meet(`the ${o.name} and the steering or a tyre`, u3([knuckles, wheels, r, pin]), o.solid, g);
      meet('a knuckle and the chassis', knuckles, solid, g); meet('a tyre and the chassis', wheels, solid, g, 0.5); meet('a rod and the chassis', r, solid, g); meet('the guide’s pin and the chassis', pin, solid, g);
      meet('a knuckle and its tyre', knuckles, wheels, g); meet('a rod and a tyre', r, wheels, g); meet('a rod and a knuckle', r, knuckles, g, 0.6); meet('the pod and a rod or knuckle', u3([r, knuckles]), pod, g); meet('a tyre and the pod', wheels, pod, g, 0.5);
    }
    if (seen.size) notes.push({ ok: false, title: 'The steering does not turn free', text: `${[...seen].map(([k, g]) => `${k} touch from ${g.toFixed(0)} degrees`).join('; ')}. Move what stands there, or change the sizes (${WHERE}).`.replace(/^./, (x) => x.toUpperCase()) });
    else notes.push({ ok: true, title: `The guide turns the front wheels, up to ${p.stMax} degrees each way`, text: 'It is there for the looks: it does not make the car faster. The turned tyres reach further out, so check the room in your body.' });
    const knuckles = u3(sides.map((s) => place(kn[s], s, 0)));
    return { solid, extras: [
      { name: 'steering knuckles', solid: knuckles, print: onBed(knuckles, true) },
      { name: 'steering rods and pins', solid: u3([rods(0), guidePin(0), ...sides.flatMap((s) => [cylZ(-e, s * p.kpY, zc - hh - 2, zc + hh + 2.4, pr), place(cylY(e, zc, Math.min(-s * 3.6, s * (reach + W / 2)), Math.max(-s * 3.6, s * (reach + W / 2)), stub), s, 0)])]), own: true },
    ] };
  }
  // ------------------------------------------------------------ a sprung pod
  const topAt = (s: Manifold, x: number, y: number) => { const c = K(s.intersect(cylZ(x, y, -BIG, BIG, 0.3))); return c.isEmpty() ? null : c.boundingBox().max[2]; };
  const magnetSpots = (d: Design, p: PodSpringParams) => { const lay = podLayout(d), x = Math.min(...lay.points.map((q) => q[0])) + p.mgX; return [1, -1].map((s) => ({ x, y: (lay.cy ?? 0) + s * p.mgY })); };
  // What the springs change in the chassis (also in the closed one that lends its plastic to a moving centre).
  function springChassis(d: Design, whole: Manifold, full: () => Manifold, pod: Manifold, notes: Check[]): { solid: Manifold; extras: Extra[]; info: SpringsInfo } | null {
    const p = podSprings(d);
    if (!p) return null;
    const z0 = d.car.clearance, t = find(d.chassis, 'outline')!.params.thickness, top = z0 + t, up = mountRaise(d), sit = top + up, lugT = find(d.pod, 'lugs')!.params.lugT, fix = fixFor(d, 'pod'), bore = holeR(2.2, fix), bite = holeR(1.8, fix), WHERE = 'Experiments › Sprung pod', lay = podLayout(d), pm = find(d.chassis, 'podMounts')!.params;
    let solid = whole;
    const extras: Extra[] = [], sleeves: Manifold[] = [], steel: Manifold[] = [], stops: Manifold[] = [], spots = springSpots(d), info: SpringsInfo = { travel: p.spTravel };
    for (const q of spots) {
      const h = sleeve(p, lugT, q.kind), lift = q.kind === 'strip' ? p.stPre : 0, a = sit + lift;
      sleeves.push(K(u3([cylZ(q.x, q.y, a, a + h.foot, p.spFoot / 2), cylZ(q.x, q.y, a + h.foot, a + h.top, p.spWide / 2)]).subtract(cylZ(q.x, q.y, a - 1, a + h.top + 1, holeR(BORE, fix)))));
      if (q.kind === 'coil') steel.push(K(cylZ(q.x, q.y, sit + lugT, sit + h.top, p.spOD / 2).subtract(cylZ(q.x, q.y, sit, sit + h.top + 1, p.spOD / 2 - p.spWire))));
      steel.push(cylZ(q.x, q.y, a + h.top, a + h.top + 0.4, q.kind === 'coil' ? Math.max(p.spOD / 2, 2.2) : 1.9), cylZ(q.x, q.y, a + h.top + 0.4, a + h.top + 1.9, 1.9));
      // From below: a clear hole with a countersink for the head, and a nut on top.
      if (p.spFrom === 'below' && q.kind !== 'strip') solid = K(solid.subtract(u3([cylZ(q.x, q.y, z0 - 1, sit + 1, bore), K(K(Manifold.cylinder(1.2, 1.95, bore)).translate([q.x, q.y, z0 - 0.001]))])));
    }
    const strips = spots.filter((q) => q.kind === 'strip');
    if (strips.length) {
      const R0 = pm.padD / 2, L = p.stL, W = p.stW / 2, cy = lay.cy ?? 0, w2 = W + p.stSlot + 2.5, at = Math.min(L * 0.45, 8), u = (L - at) / L, share = (3 * u * u - u ** 3) / 2, closed = full();
      for (const q of strips) {
        const s = q.y >= cy ? 1 : -1, sx = q.x - at, sy = q.y + s * (W + p.stSlot + 3.1), shape = u2([disc(q.x, q.y, R0), rect(q.x - L, q.y - W, q.x, q.y + W)]);
        const extra = u2([rect(q.x - L - 4, q.y - w2, q.x + R0, q.y + w2), rect(sx - 3.2, Math.min(q.y, sy), sx + 3.2, Math.max(q.y, sy)), disc(sx, sy, 3.6)]), had = K(closed.intersect(ext(extra, t, z0)));
        solid = K(solid.add(had));
        const slab = ext(rect(q.x - L - 3, q.y - W, q.x - R0, q.y + W), t, z0);
        if (K(had.intersect(slab)).volume() < 0.97 * slab.volume() && !notes.some((n) => n.title === 'A printed spring runs into an opening')) notes.push({ ok: false, title: 'A printed spring runs into an opening', text: `There is not enough plate ahead of the pod’s front screws. Make the strips shorter, or use coil springs (${WHERE}).` });
        const stand = K(ext(u2([K(shape.offset(p.stSlot, 'Round')), disc(sx, sy, 3.2)]), BIG, top + 0.15).intersect(K(solid.subtract(ext(disc(q.x, q.y, R0 + 1), up + 0.2, top)))));
        if (stand.volume() > 0.5 && !notes.some((n) => n.title === 'Something stands on a printed spring')) notes.push({ ok: false, title: 'Something stands on a printed spring', text: `Move it off the strip ahead of the pod’s front screws, or make the strips shorter (${WHERE}).` });
        const slot = K(K(K(shape.offset(p.stSlot, 'Round')).subtract(shape)).intersect(rect(q.x - L, -BIG, BIG, BIG)));
        solid = K(solid.subtract(u3([ext(slot, t + up + 2, z0 - 1), ext(rect(q.x - L, q.y - W, q.x - R0 * 0.8, q.y + W), t, z0 + p.stT), cylZ(sx, sy, z0 - 1, top + 1, bite)])));
        // The stop: a clip screwed on beside the strip, with a finger over it.
        const tip = p.stPre + p.spTravel, zs = z0 + p.stT + tip * share, za = Math.max(zs, top);
        stops.push(K(u3([cylZ(sx, sy, top, za + 1.4, 3), box(sx - 2.5, Math.min(sy, q.y), za, sx + 2.5, Math.max(sy, q.y), za + 1.4), box(sx - 2.5, q.y - W + 0.3, zs, sx + 2.5, q.y + W - 0.3, za + 1)]).subtract(cylZ(sx, sy, z0, za + 3, bore))));
      }
      info.strips = { strain: stripStrain(L, p.stT, p.stPre + p.spTravel), stops: stops.length };
    }
    if (p.spFront === 'magnet') {
      const m = magnetSpots(d, p), z = Math.max(...m.map((q) => topAt(pod, q.x + p.mgD / 2 + 0.6, q.y) ?? sit)), zb = z + p.mgGap, r = p.mgD / 2 + 0.9, gap = find(d.chassis, 'podOpening')!.params.gap, px = Math.min(lay.x0 - gap - 3.6, m[0].x - r - 1, m[0].x - p.mgX - lugFor(p, find(d.pod, 'lugs')!.params.lugD).d / 2 - p.spTravel / 4 - 3.2), cy = lay.cy ?? 0;
      const foot = K(full().intersect(ext(rect(px - 4, cy - p.mgY - 4, px + 3.2, cy + p.mgY + 4), t, z0)));
      if (foot.volume() < 0.7 * 7.2 * (2 * p.mgY + 8) * t) notes.push({ ok: false, title: 'The magnets’ bridge has too little plate to stand on', text: `An opening is just ahead of the pod. Use coil springs, or move what is there (${WHERE}).` });
      solid = K(K(solid.add(u3([foot, ...m.map((q) => cylZ(px, q.y, z0, zb, 2.9))]))).subtract(u3(m.map((q) => cylZ(px, q.y, z0 - 1, zb + 1, bite)))));
      extras.push({ name: 'magnet bridge', solid: K(u3([...m.flatMap((q) => [box(px, q.y - 2.6, zb, q.x, q.y + 2.6, zb + p.mgT + 1.2), cylZ(px, q.y, zb, zb + p.mgT + 1.2, 2.9), cylZ(q.x, q.y, zb, zb + p.mgT + 1.2, r)]), box(m[0].x - 1.5, cy - p.mgY, zb + p.mgT, m[0].x + 1.5, cy + p.mgY, zb + p.mgT + 1.2)]).subtract(u3(m.flatMap((q) => [cylZ(px, q.y, zb - 1, zb + 9, bore), cylZ(q.x, q.y, zb - 1, zb + p.mgT, holeR(p.mgD + 0.1, fixFor(d, 'other')))])))) });
      const bridge = extras.find((e) => e.name === 'magnet bridge')!;
      bridge.print = onBed(bridge.solid, true);
      const nose = K(pod.slice(pod.boundingBox().min[2] + 0.3));
      if (m.some((q) => { const cup = disc(q.x, q.y, r); return K(cup.intersect(nose)).area() < 0.9 * cup.area(); })) notes.push({ ok: false, title: 'The magnets are not over the pod', text: `There is no floor of the pod under them. Move them in, or further back or forward (${WHERE}).` });
      steel.push(...m.flatMap((q) => [cylZ(q.x, q.y, z - p.mgT + 0.02, z, p.mgD / 2 - 0.05), cylZ(q.x, q.y, zb + 0.02, zb + p.mgT - 0.02, p.mgD / 2 - 0.05)]));
      info.magnets = { z, x: m[0].x, y: p.mgY };
    }
    const sh = podShocks(d);
    if (sh) {
      // Two arms on the chassis behind the pod, in line with its ears; a steel pin through both holds the shocks.
      const w = p.psWide / 2, x1 = sh.top.x, foot = K(CrossSection.hull([rect(sh.x + 1.5, top - 0.1, Math.max(sh.x + 9, x1 + w - 2), top + 0.5), K(disc(x1, sh.top.z, w))])), arms: Manifold[] = [], under: CrossSection[] = [];
      for (const s of [1, -1]) {
        const y = sh.cy + s * (sh.arm + p.psArm / 2);
        arms.push(K(K(K(foot.extrude(p.psArm)).rotate([90, 0, 0])).translate([0, y + p.psArm / 2, 0])));
        under.push(rect(sh.x - 1, y - p.psArm / 2 - 2.5, Math.max(sh.x + 11, x1 + w), y + p.psArm / 2 + 2.5));
      }
      const pad = u2(under), had = K(full().intersect(ext(pad, t, z0)));
      if (had.volume() < 0.8 * pad.area() * t) notes.push({ ok: false, title: 'The arms of the pod’s shocks have too little plate to stand on', text: `The chassis ends, or has an opening, behind the pod. Put the shocks closer to the pod, or let them lean less (${WHERE}).` });
      solid = K(K(solid.add(u3([had, ...arms]))).subtract(cylY(x1, sh.top.z, -BIG, BIG, holeR(p.psPin, fixFor(d, 'other')))));
      const len = (q: number) => Math.hypot(sh.top.x - sh.x, sh.top.z - sh.low - q), ang = (Math.atan2(sh.top.x - sh.x, sh.top.z - sh.low) * 180) / Math.PI;
      steel.push(cylY(x1, sh.top.z, sh.cy - sh.arm - p.psArm, sh.cy + sh.arm + p.psArm, p.psPin / 2 - 0.03), cylY(sh.x, sh.low, sh.cy - sh.ear - p.psArm, sh.cy + sh.ear + p.psArm, p.psPin / 2 - 0.03));
      extras.push({ name: 'pod shocks', own: true, solid: u3([1, -1].map((s) => K(K(K(u3([cylZ(0, 0, p.psPin / 2 + 0.6, len(0) - p.psPin / 2 - 0.6, p.psD / 2), cylY(0, 0, -p.psD / 2, p.psD / 2, p.psPin / 2 + 1), cylY(0, len(0), -p.psD / 2, p.psD / 2, p.psPin / 2 + 1)]).subtract(u3([cylY(0, 0, -9, 9, p.psPin / 2 + 0.05), cylY(0, len(0), -9, 9, p.psPin / 2 + 0.05)]))).rotate([0, ang, 0])).translate([sh.x, sh.cy + s * p.psY, sh.low])))) });
    }
    if (sleeves.length) extras.push({ name: 'pod sleeves', solid: u3(sleeves), print: onBed(u3(sleeves)) });
    if (stops.length) extras.push({ name: 'spring stops', solid: u3(stops), print: onBed(u3(stops), true) });
    if (steel.length) extras.push({ name: 'pod springs and screws', solid: u3(steel), own: true });
    if (solid.decompose().map(K).filter((s) => s.volume() > 1).length > whole.decompose().map(K).filter((s) => s.volume() > 1).length) notes.push({ ok: false, title: 'The springs cut the chassis into pieces', text: `Close the plate ahead of the pod, or use coil springs (${WHERE}).` });
    return { solid, extras, info };
  }
  // Does the pod move free from its seat to its stops? It is lifted, rolled and tipped, against everything on the chassis.
  function springSweep(d: Design, chassis: Manifold, extras: Extra[], pod: Manifold, notes: Check[]) {
    const p = podSprings(d);
    if (!p) return;
    const L = partsLayout(d), lay = podLayout(d), wb = d.car.wheelbase, m = L.motor, T = p.spTravel, turn = (s: Manifold) => K(K(s.rotate([0, 0, m.angle])).translate([m.x, m.y, m.z]));
    const move = u3([pod, turn(box(-m.length / 2, -m.width / 2, -m.height / 2, m.length / 2, m.width / 2, m.height / 2)), ...L.wheels.filter((q) => q.x > wb / 2).map((q) => cylY(q.x, q.z, q.y - q.w / 2, q.y + q.w / 2, q.d / 2)), ...L.axles.filter((q) => q.x > wb / 2).map((q) => cylY(q.x, q.z, -q.half, q.half, q.d / 2)), ...(L.gear ? [cylY(L.gear.x, L.gear.z, L.gear.y - L.gear.width / 2, L.gear.y + L.gear.width / 2, L.gear.d / 2)] : [])]);
    const xs = lay.points.map((q) => q[0]), ys = lay.points.map((q) => q[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = lay.cy ?? 0, wx = Math.max(...xs) - Math.min(...xs), wy = Math.max(...ys) - Math.min(...ys), z = d.car.clearance + find(d.chassis, 'outline')!.params.thickness, deg = (v: number) => (Math.atan(v) * 180) / Math.PI;
    const still: [string, Manifold][] = [['the chassis', chassis], ...extras.filter((e) => e.show !== false && !e.own && e.name !== 'pod sleeves').map((e): [string, Manifold] => [`the ${e.name}`, e.solid])];
    const steel = extras.find((e) => e.name === 'pod springs and screws');
    const seen = new Set<string>(), touch = (a: Manifold, b: Manifold) => K(a.intersect(b)).volume();
    if (steel && touch(move, steel.solid) > (p.spFront === 'magnet' ? 0.6 : 0.3)) seen.add('a spring, washer or screw head');
    // What stands on the chassis is clear of the pod at rest too. (The chassis itself is looked at below.)
    for (const [name, s] of still.slice(1)) if (touch(pod, s) > 0.3) seen.add(name);
    if (p.spFront === 'pivot') {
      // On its nose: the tail up, and one side of it up.
      const nx = Math.min(...xs), rx = Math.max(...xs) - nx, ry = Math.max(...ys.map((y) => Math.abs(y - cy)));
      for (const [up, one] of [[0.97 * T, 0], [T / 2, 0], [T / 2, 0.9], [T / 2, -0.9]]) {
        const q = K(K(K(move.translate([-nx, -cy, -z])).rotate([deg((one * T) / 2 / ry), 0, 0]).rotate([0, -deg(up / rx), 0])).translate([nx, cy, z + (one ? Math.abs(one) * 0.12 : 0)]));
        for (const [name, s] of still) if (!/^the pod shocks$/.test(name) && touch(q, s) - touch(move, s) > (one ? 1.5 : 0.6)) seen.add(name);
      }
    } else for (const [roll, pitch, lift] of [[0, 0, 0.97 * T], [deg(T / wy), 0, T / 2], [-deg(T / wy), 0, T / 2], [0, deg(T / wx), T / 2], [0, -deg(T / wx), T / 2]]) {
      const q = K(K(K(move.translate([-cx, -cy, -z])).rotate([roll, pitch, 0])).translate([cx, cy, z + lift]));
      for (const [name, s] of still) if (touch(q, s) - touch(move, s) > (lift === T / 2 ? 2.5 : 0.4)) seen.add(name);
    }
    if (seen.size) notes.push({ ok: false, title: 'The sprung pod does not move free', text: `Between its seat and its stops it meets ${[...seen].join(', and ')}. Give it less travel, or move what is in the way (Experiments › Sprung pod).` });
    else if (p.spFront !== 'none' || p.spRear !== 'none') notes.push({ ok: true, title: `The pod can lift ${T} mm on its springs`, text: `The screws clamp the sleeves on the chassis, so tighten them fully. Rolled that far, the outer edge of a rear tyre comes up ${(((d.car.rear.inOut + d.car.rear.tyreW / 2) * T) / wy + T / 2).toFixed(1)} mm in the body.` });
  }
  // ------------------------------------------------------------ a moving centre
  // Two parts on two short pins (across), or one part on two thin rails with a pin along it (twist).
  type Centre = { solid: Manifold; extras: { name: string; solid: Manifold; show?: boolean }[]; info: CentreInfo; flex: Manifold | null; poses?: { front: Manifold; rear: Manifold; rails: Manifold } };
  const aboutY = (s: Manifold, x: number, z: number, deg: number) => K(K(K(s.translate([-x, 0, -z])).rotate([0, deg, 0])).translate([x, 0, z]));
  const aboutX = (s: Manifold, z: number, deg: number) => K(K(K(s.translate([0, 0, -z])).rotate([deg, 0, 0])).translate([0, 0, z]));
  const MOVE = 'Experiments › Moving centre';
  // `full` gives the same chassis with a closed plate: plastic is only added where that has it, so holes and pockets stay open.
  function movingCentre(d: Design, whole: Manifold, full: () => Manifold, pod: Manifold, others: Manifold[], notes: Check[]): Centre | null {
    const p = centreOf(d); // (Where it cannot go, checks() says why.)
    if (!p) return null;
    return p.cKind === 'across' ? centreAcross(d, whole, full(), pod, others, notes) : centreTwist(d, whole, full(), others, notes);
  }
  // What the gap or the cut goes through: a feature that loses something above or below the plate, or has its pocket opened.
  function cutThrough(d: Design, whole: Manifold, kept: Manifold[], gone: CrossSection, z0: number, top: number, notes: Check[], what = 'The moving centre cuts through') {
    const lost = K(whole.subtract(u3(kept))), bits = [K(lost.trimByPlane([0, 0, 1], top + 0.1)), K(lost.trimByPlane([0, 0, -1], -(z0 - 0.1)))].flatMap((s) => (s.isEmpty() ? [] : s.decompose().map(K))).filter((s) => s.volume() > 1).map((s) => s.boundingBox());
    for (const f of d.chassis.features) {
      if (!on(f)) continue;
      const boxes: [number, number, number, number][] = [], round = (x: number, y: number, a: number, b: number) => boxes.push([x - a, y - b, x + a, y + b]);
      if (f.type === 'holder') { const q = f.params, bar = q.shape === 'bar'; round(q.along, q.side, (bar ? q.length : q.d) / 2 + q.wall, (bar ? q.width : q.d) / 2 + q.wall); }
      else if (f.type === 'chip') round(f.params.along, f.params.side, f.params.length / 2 + f.params.wall, f.params.width / 2 + f.params.wall);
      else if (f.type === 'wire') round(f.params.along, f.params.side, f.params.length / 2, f.params.gap / 2 + f.params.wall);
      else if (f.type === 'tunnel') round((f.params.x0 + f.params.x1) / 2, f.params.side, Math.abs(f.params.x1 - f.params.x0) / 2, f.params.width / 2 + f.params.wall);
      else if (f.type === 'panel') round(f.params.along, 0, f.params.thick, f.params.width / 2);
      else if (f.type === 'level') boxes.push([Math.min(f.params.x0, f.params.x1), Math.min(f.params.y0, f.params.y1), Math.max(f.params.x0, f.params.x1), Math.max(f.params.y0, f.params.y1)]);
      else if (f.type === 'rib') f.params.points.forEach((q, i, all) => { const n = all[i + 1], w = f.params.width / 2; if (n) boxes.push([Math.min(q[0], n[0]) - w, Math.min(q[1], n[1]) - w, Math.max(q[0], n[0]) + w, Math.max(q[1], n[1]) + w]); });
      else continue;
      if ('mirror' in f.params && f.params.mirror) boxes.push(...boxes.map(([a, b, x, y]): [number, number, number, number] => [a, -y, x, -b]));
      if (boxes.some(([a, b, x, y]) => ((f.type === 'holder' || f.type === 'chip' || f.type === 'level') && K(gone.intersect(rect(a, b, x, y))).area() > 0.3) || bits.some((s) => s.min[0] < x && s.max[0] > a && s.min[1] < y && s.max[1] > b)))
        notes.push({ ok: false, title: `${what}: ${FEATURE_NAMES[f.type].toLowerCase()}`, text: what.startsWith('The moving') ? 'Move it wholly onto one of the two parts that move.' : 'Move it out of their way.' });
    }
  }
  function centreAcross(d: Design, whole: Manifold, full: Manifold, pod: Manifold, others: Manifold[], notes: Check[]): Centre {
    const p = centreOf(d)!, z0 = d.car.clearance, t = find(d.chassis, 'outline')!.params.thickness, top = z0 + t, wb = d.car.wheelbase, tr = d.car.rear.tyreD / 2, fix = fixFor(d, 'other'), bfix = d.printer.boreFix ?? d.printer.holeFix, lay = podLayout(d), L = partsLayout(d);
    const g = find(d.chassis, 'guide')!.params, fa = find(d.chassis, 'frontAxle')!.params, bm = find(d.chassis, 'bodyMounts'), neck = neckHalf(d), half = lay.width / 2 + p.cEdge, cy0 = lay.cy ?? 0, x0 = podFront(d), x1 = Math.max(...lay.points.map((q) => q[0])) + 5, gap = p.cGap, ear = 3, tail = tailOn(d);
    const tall = (c: CrossSection) => ext(c, 2 * BIG, -BIG), slab = (c: CrossSection) => ext(c, t, z0), grow = (c: CrossSection, by: number) => K(c.offset(by, by < 0 ? 'Miter' : 'Round'));
    // The plate as if it were closed: extra plastic goes no further than this.
    const shape = u2([poly(outlinePoints(find(d.chassis, 'outline')!.params.points)), K(whole.slice(z0 + Math.min(0.3, t / 2)))]);
    // The inner part from above: the guide's nose, the ring round the pod, and the motor's corners.
    let inner = u2([poly([[g.along - neck, -neck], [x0 - 6, -neck], [x0, cy0 - half], [x1, cy0 - half], [x1, cy0 + half], [x0, cy0 + half], [x0 - 6, neck], [g.along - neck, neck]].map(([x, y]) => [x, y])), disc(g.along, g.side, neck + 0.5), K(grow(K(pod.project()), p.cEdge).intersect(rect(x0, -BIG, wb - tr - 2, BIG)))]);
    if (tail === 'inner') inner = u2([inner, K(shape.intersect(rect(wb - tr - 2, -BIG, BIG, BIG)))]);
    // How far a shape reaches at one side (s), at a place along the car.
    const reach = (c: CrossSection, x: number, s: number) => { const q = K(c.intersect(rect(x - 0.2, -BIG, x + 0.2, BIG))).toPolygons().flat().map((v) => s * v[1]); return q.length ? Math.max(...q) : 0; };
    const wide = (x: number, s: number) => Math.max(...[-4, 0, 4].map((e) => reach(inner, x + e, s))), left = (x: number) => Math.min(...[1, -1].map((s) => Math.min(reach(shape, x - 4, s), reach(shape, x + 4, s)) - wide(x, s))) - gap - ear;
    let px = p.pinX > 0 ? p.pinX : wb - tr - 7;
    if (!(p.pinX > 0)) while (px > x0 + 6 && left(px) < 2) px -= 1;
    if (left(px) < 1.9) notes.push({ ok: false, title: 'The pins of the moving centre have too little plate beside them', text: `Each needs an ear of ${ear} mm and 2 mm of plate outside the inner part. Widen the outline beside the pod, move the pins, or turn the motor along the car (${MOVE}).` });
    if (px + 4 > wb - tr) notes.push({ ok: false, title: 'The pins of the moving centre are beside the rear tyres', text: `Move them forward (${MOVE} › Pins).` });
    const at = [1, -1].map((s) => ({ s, h: wide(px, s) }));
    inner = u2([inner, ...at.map(({ s, h }) => (s > 0 ? rect(px - 3, h - ear, px + 3, h) : rect(px - 3, -h, px + 3, -h + ear)))]);
    const far = grow(inner, gap), pr = p.cPin / 2, zh = top + pr + 0.4, earTop = zh + pr + 1.4, bx = Math.max(p.barX, fa.along + 3), bh = p.cScrew / 2 + 1.5;
    // Plastic of its own, whatever the filling: along both sides of the gap, under the bar's feet and round the ears.
    const podRoom = grow(K(pod.project()), 0.5), bandIn = K(K(inner.subtract(grow(inner, -3))).subtract(podRoom)), bandOut = K(grow(far, 3.2).subtract(far)), feet = u2([rect(bx - bh - 1.5, -neck - gap - 6, bx + bh + 1.5, neck + gap + 6), ...at.map(({ s, h }) => (s > 0 ? rect(px - 5, h + gap, px + 5, h + gap + ear + 2) : rect(px - 5, -h - gap - ear - 2, px + 5, -h - gap)))]);
    let A = K(K(whole.intersect(tall(inner))).add(K(full.intersect(slab(bandIn))))), B = K(K(whole.subtract(tall(far))).add(K(full.intersect(slab(K(u2([bandOut, feet]).subtract(far)))))));
    // Ahead of the guide only a thin strip would be left of the outer part: it is open at the nose. And behind, when the tail went along.
    const open = [rect(-BIG, -neck - gap - 2.9, g.along + 4, neck + gap + 2.9), ...(tail === 'inner' ? [rect(wb - tr - 2 - gap, -BIG, BIG, BIG)] : [])];
    B = K(B.subtract(tall(u2(open))));
    for (const { s, h } of at) {
      const side = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]), [a0, a1] = side(h - ear, h), [b0, b1] = side(h + gap, h + gap + ear), [c0, c1] = side(h - ear - 1, h + gap + ear + 1);
      A = K(K(A.add(K(box(px - 3, a0, z0, px + 3, a1, earTop).subtract(tall(podRoom))))).subtract(cylY(px, zh, c0, c1, holeR(p.cPin + 0.2, bfix))));
      B = K(K(B.add(box(px - 3, b0, z0, px + 3, b1, earTop))).subtract(cylY(px, zh, c0, c1, holeR(p.cPin, bfix))));
    }
    // The stop: a bar of the outer part over the inner one, just above the highest thing under it, with a screw down into it.
    const under = K(A.intersect(box(bx - bh - 0.7, -neck, z0 - 1, bx + bh + 0.7, neck, BIG))), hi = under.isEmpty() ? top : Math.max(top, under.boundingBox().max[2]), per = wb / (wb - g.along), lift = p.cRise * per * ((px - bx) / px), bz = hi + lift, turnMost = Math.atan2(p.cDrop * per, px), headGap = p.cDrop * per * ((px - bx) / px), lean = Math.sin(turnMost) * (bz + 2 - zh) + 0.2;
    const barShape = K(box(bx - bh, -neck - gap - 0.1, bz, bx + bh, neck + gap + 0.1, bz + 2).add(u3([1, -1].map((s) => box(bx - bh, Math.min(s * (neck + gap), s * (neck + gap + 3)), z0, bx + bh, Math.max(s * (neck + gap), s * (neck + gap + 3)), bz + 2)))));
    const sr = holeR(p.cScrew + 0.3, fix), slot = u3([cylZ(bx - lean, 0, bz - 1, bz + 3, sr), cylZ(bx + lean, 0, bz - 1, bz + 3, sr), box(bx - lean, -sr, bz - 1, bx + lean, sr, bz + 3)]);
    B = K(K(B.add(barShape)).subtract(slot));
    // Solid round the screw, also in a frame or a lattice.
    const screwed = slab(disc(bx, 0, p.cScrew / 2 + 2)), firm = K(full.intersect(screwed));
    if (firm.volume() < 0.8 * screwed.volume()) notes.push({ ok: false, title: 'The screw of the stop bar has too little plate under it', text: `An opening is in its place. Move the bar (${MOVE} › Pins and stop).` });
    A = K(K(A.add(firm)).subtract(cylZ(bx, 0, z0 - 1, bz + 1, holeR(p.cScrew - 0.4, fix))));
    const [one, inBits] = tidy(A), [two, outBits] = tidy(B);
    if (inBits > 1) notes.push({ ok: false, title: `The inner part of the moving centre is in ${inBits} pieces`, text: `Something cuts it apart. Close a window or an area there, or make its edge wider (${MOVE}).` });
    if (outBits > 1) notes.push({ ok: false, title: `The outer part of the moving centre is in ${outBits} pieces`, text: `There is too little plate beside the pod to hold it together. Widen the outline, or let the tail go with the inner part (${MOVE}).` });
    if (gap < 1.2 * d.printer.nozzle) notes.push({ ok: false, title: 'The gap of the moving centre is very small', text: `${gap} mm may close up in the print: at least ${(1.2 * d.printer.nozzle).toFixed(1)} mm with a ${d.printer.nozzle} nozzle (${MOVE}).` });
    // Does it run free from all the way up to all the way down, and does it stop there? The inner part stays, the outer one turns.
    const head = cylZ(bx, 0, bz + 2 + headGap + 0.05, bz + 2 + headGap + p.cScrew * 0.8, p.cScrew * 0.95), rearTyres = u3(L.wheels.filter((q) => q.x > wb / 2).map((q) => cylY(q.x, q.z, q.y - q.w / 2, q.y + q.w / 2, q.d / 2))), frontAxle = cylY(L.axles[0].x, L.axles[0].z, -L.axles[0].half, L.axles[0].half, L.axles[0].d / 2), deg = (up: number) => -(Math.atan2(up * per, px) * 180) / Math.PI;
    const touch = (a: Manifold, b: Manifold) => K(a.intersect(b)).volume() > 0.4, seen = new Set<string>();
    for (const up of [0.96 * p.cRise, 0, -0.5 * p.cDrop, -0.98 * p.cDrop]) {
      const out = aboutY(two, px, zh, deg(up)), axle = aboutY(frontAxle, px, zh, deg(up)), loose = others.map((o) => aboutY(o, px, zh, deg(up)));
      if (touch(out, one)) seen.add('its two parts touch');
      if (touch(out, pod) || loose.some((o) => touch(o, pod))) seen.add('the outer part touches the pod');
      if (touch(out, rearTyres)) seen.add('the outer part touches a rear tyre');
      if (touch(axle, one) || touch(axle, head)) seen.add('the front axle touches the inner part or the screw');
      if (loose.some((o) => touch(o, one) || touch(o, head))) seen.add('something on the outer part touches the inner part or the screw');
    }
    if (touch(frontAxle, barShape)) seen.add('the front axle runs into the stop bar');
    // The pins go in from the sides: nothing may stand between their holes and the edge.
    if (at.some(({ s, h }) => { const y = h + gap + ear + 0.2, path = cylY(px, zh, Math.min(s * y, s * BIG), Math.max(s * y, s * BIG), pr * 0.95); return K(path.intersect(two)).volume() > 0.2 || others.some((o) => K(path.intersect(o)).volume() > 0.2); }))
      notes.push({ ok: false, title: 'A body mount or something else stands in the way of the pins', text: `The pins go in from the sides, ${px.toFixed(1)} mm behind the front axle. Keep that line free, or move the pins (${MOVE} › Pins and stop).` });
    if (seen.size) notes.push({ ok: false, title: 'The moving centre does not run free', text: `Between all the way up and all the way down, ${[...seen].join(', and ')}. Give it more room, or let it move less (${MOVE}).` });
    // Everything that carries the body belongs on the outer part.
    if (on(bm) && bm.params.posts.some((q) => (q.side > 0.01 ? [1, -1] : [1]).some((s) => K(far.intersect(disc(q.along, s * q.side, bm.params.padD / 2))).area() > 0.3 || K(u2(open).intersect(disc(q.along, s * q.side, bm.params.padD / 2))).area() > 0.3)))
      notes.push({ ok: false, title: 'A body mount stands on the inner part of the moving centre, or in its gap', text: `The body belongs on the outer part, with the front axle. Move the mount out to the side (${MOVE} › Move the body mounts out).` });
    const bp = find(d.chassis, 'bodyPlate');
    if (on(bp)) { const q = bp.params, spots = [1, -1].flatMap((a) => [1, -1].map((b) => disc(q.along + (a * q.mountX) / 2, (b * q.mountY) / 2, q.mountD / 2))); if (spots.some((s) => K(u2([far, ...open]).intersect(s)).area() > 0.3)) notes.push({ ok: false, title: 'The body plate stands on the inner part of the moving centre, or in its gap', text: 'Its four mounts belong on the outer part: set them further apart (Features › Body plate).' }); }
    cutThrough(d, whole, [one, two], u2([K(far.subtract(inner)), K(u2(open).subtract(inner))]), z0, top, notes);
    notes.push({ ok: true, title: `The guide drops ${p.cDrop} and rises ${p.cRise} mm with the moving centre`, text: `It prints as two parts, joined by two steel pins of ${p.cPin} x ${(2 * ear + gap).toFixed(0)} mm, with an M${p.cScrew} screw through the bar that sets the drop. Runs best on fast, flowing tracks: on tight ones such a car does not recover once it starts to tip.` });
    const lock = K(box(bx - bh, -Math.min(4, neck + gap - 0.3), hi, bx + bh, Math.min(4, neck + gap - 0.3), bz).subtract(cylZ(bx, 0, hi - 1, bz + 1, sr)));
    return { solid: two, extras: [{ name: 'moving centre', solid: one }, ...(lift > 0.15 ? [{ name: 'lock block', solid: lock, show: false }] : [])], info: { kind: 'across', x: px, z: zh, tail, pins: 2 * ear + gap, screw: { long: bz + 2 + headGap - z0, lock: bz + 2 - z0, gap: headGap } }, flex: null };
  }
  function centreTwist(d: Design, whole: Manifold, full: Manifold, others: Manifold[], notes: Check[]): Centre {
    const p = centreOf(d)!, z0 = d.car.clearance, t = find(d.chassis, 'outline')!.params.thickness, top = z0 + t, bfix = d.printer.boreFix ?? d.printer.holeFix, g = find(d.chassis, 'guide')!.params, fa = find(d.chassis, 'frontAxle')!.params, bm = find(d.chassis, 'bodyMounts');
    const hx = fa.mount === 'bracket' ? fa.width / 2 : holderSize(fa) / 2 + fa.wall, c1 = podFront(d) - 1, first = fa.along + hx + 1, cut = Math.min(p.cutL, c1 - first), c0 = c1 - cut, at = p.twAt, inside = at - p.twRail / 2, neck = Math.min(4.5, inside - 0.8), head = twistHead(d), room = 0.8;
    if (cut < 6) { notes.push({ ok: false, title: 'There is no room for the twisting centre', text: `Between the front axle mounts and the pod there is ${Math.max(0, c1 - first).toFixed(1)} mm; it needs at least 6. Use a longer wheelbase or a shorter pod.` }); return { solid: whole, extras: [], info: { kind: 'twist', x: c1, z: top }, flex: null }; }
    if (neck < 2.5 || head < 4) notes.push({ ok: false, title: 'The rails of the twisting centre are too close together', text: `The tongue between them needs at least 5 mm. Move the rails out (${MOVE}).` });
    // The front plate gets a notch for the tongue of the rear one, under a bar that holds the pin and stops the twist.
    const xn = Math.max(g.along + g.bossD / 2 + 7.5, fa.along - 8.5), pr = p.cPin / 2, play = Math.max(0.05, head * Math.sin((p.twTurn * Math.PI) / 180)), bz = top + play, kz = bz + 1.2 + pr, bt = kz + pr + 1.2;
    const strip = (y0: number, y1: number, up = BIG) => box(c0, y0, z0 - 1, c1, y1, up);
    let plain = K(whole.subtract(u3([strip(-inside, inside), strip(at + p.twRail / 2, BIG), strip(-BIG, -at - p.twRail / 2), ...(p.twThick < t - 0.01 ? [box(c0, -BIG, z0 + p.twThick, c1, BIG, BIG)] : [])])));
    // The rails and the plate at both their ends are solid, whatever the filling.
    const shape = u2([poly(outlinePoints(find(d.chassis, 'outline')!.params.points)), K(whole.slice(z0 + Math.min(0.3, t / 2)))]), wide = Math.max(at + p.twRail / 2 + 3, head + room + 4.5);
    const extra = u3([...[1, -1].map((s) => box(c0 - 0.5, Math.min(s * inside, s * (at + p.twRail / 2)), z0, c1 + 0.5, Math.max(s * inside, s * (at + p.twRail / 2)), z0 + Math.min(t, p.twThick))), ext(K(rect(xn - 5.5, -wide, c0, wide).intersect(shape)), t, z0), ext(K(rect(c1, -wide, c1 + 3, wide).intersect(shape)), t, z0),
      // And a closed edge along the cut, so no rail of the frame ends in the air.
      ext(K(u2([rect(c0 - 2, -BIG, c0, BIG), rect(c1, -BIG, c1 + 2, BIG)]).intersect(shape)), t, z0)]);
    plain = K(plain.add(K(full.intersect(extra))));
    const notch = u3([box(xn, -head - room, z0 - 1, xn + 7.6, head + room, bt + 0.01), box(xn + 7, -neck - room, z0 - 1, c0 + 0.01, neck + room, top + 0.01)]);
    const tongue = u3([box(xn + 0.8, -head, z0, xn + 6.8, head, top), box(xn + 6, -neck, z0, c1 + 0.5, neck, top), box(c1 - 6, -3, z0, c1 + 1.5, 3, bt)]);
    const rc = guideRecess(d), room2 = rc ? ext(poly(rc.ring), rc.deep + 1, z0 - 1) : null;
    const bar = u3([box(xn + 1.3, -head - room - 0.1, bz, xn + 5.8, head + room + 0.1, bt), ...[1, -1].map((s) => box(xn + 1.3, Math.min(s * (head + room), s * (head + room + 3.5)), z0, xn + 5.8, Math.max(s * (head + room), s * (head + room + 3.5)), bt)), box(xn - 4.8, -3, z0, xn - 0.6, 3, bt)].map((q) => (room2 ? K(q.subtract(room2)) : q)));
    const [y0x, y1x] = [xn - 6, c1 + 3], pinFront = cylX(0, kz, y0x, xn + 6.5, holeR(p.cPin, bfix)), pinRear = cylX(0, kz, c1 - 7, y1x, holeR(p.cPin + 0.2, bfix));
    const front = K(K(K(K(plain.trimByPlane([-1, 0, 0], -c0)).subtract(notch)).add(bar)).subtract(pinFront)), rear = K(K(K(plain.trimByPlane([1, 0, 0], c1)).add(tongue)).subtract(pinRear)), rails = K(K(plain.trimByPlane([-1, 0, 0], -c1 - 0.02)).trimByPlane([1, 0, 0], c0 - 0.02));
    const [solid, bits] = tidy(u3([front, rear, rails]));
    if (bits > 1) notes.push({ ok: false, title: `The twisting centre falls into ${bits} pieces`, text: `The rails do not reach plate at both ends. Bring them closer together (${MOVE}).` });
    cutThrough(d, whole, [solid], K(K(shape.intersect(u2([rect(c0, -BIG, c1, BIG), rect(xn, -head - room, xn + 7.6, head + room)]))).subtract(K(solid.slice(z0 + Math.min(0.2, t / 3))))), z0, top, notes);
    const long = c1 + 1.5 - xn + 4.8, path = cylX(0, kz, xn - 4.5, c1 + long + 3, pr * 0.95);
    if (K(path.intersect(solid)).volume() > 0.2 || others.some((o) => K(path.intersect(o)).volume() > 0.2)) notes.push({ ok: false, title: 'Something stands in the way of the pin of the twisting centre', text: `It goes in from behind, along the middle, with the pod out: keep the middle free from the nose to ${(c1 + long).toFixed(0)} mm behind the front axle.` });
    const flex = K(plain.subtract(notch)), strain = railStrain(p, t, cut);
    // Free up to the stop, both ways.
    const f2 = K(K(front.trimByPlane([1, 0, 0], xn - 5)).add(none3()));
    if ([0.96, -0.96].some((q) => K(aboutX(rear, kz, q * p.twTurn).intersect(f2)).volume() > 0.4)) notes.push({ ok: false, title: 'The twisting centre does not run free', text: `Something touches before the stop at ${p.twTurn} degrees. Let it twist less, or move what stands beside it (${MOVE}).` });
    if (strain > 1) notes.push({ ok: false, title: `The rails of the twisting centre bend too far (${strain.toFixed(1)} %)`, text: `At the stop they would break sooner or later. At most ${railMost(p, t, cut).toFixed(1)} degrees with these rails; thinner, closer together or a longer cut allows more (${MOVE}).` });
    if (play < d.printer.nozzle * 0.6) notes.push({ ok: false, soft: true, title: 'The stop of the twisting centre has very little room', text: `${play.toFixed(2)} mm under the bar is about one layer: it may print shut. ${p.twTurn} degrees is little; 3 or more is a good start.` });
    if (cut < p.cutL - 0.05) notes.push({ ok: true, title: `The twisting centre is cut ${cut.toFixed(1)} mm long`, text: `There is no room for ${p.cutL} mm between the front axle and the pod.` });
    if (on(bm) && bm.params.posts.some((q) => { const r = bm.params.padD / 2; return q.along + r > xn - 5 && q.along - r < c1 && (q.along + r > c0 || q.side - r < head + room + 3.5); })) notes.push({ ok: false, title: 'A body mount stands where the twisting centre moves', text: `Move it out to the side (${MOVE} › Move the body mounts out).` });
    notes.push({ ok: true, title: `The front and the rear twist ${p.twTurn} degrees each way`, text: `One print, with a steel pin of ${p.cPin} x ${(c1 + 1.5 - xn + 4.8).toFixed(0)} mm along the middle. Push it in from behind, with the pod out.` });
    return { solid, extras: [], info: { kind: 'twist', x: c1, z: kz, cut: [c0, c1], strain, pins: c1 + 1.5 - xn + 4.8 }, flex, poses: { front, rear, rails } };
  }
  function slideFront(d: Design, notes: Check[], solid: Manifold, fe: FrontEnd, z0: number, top: number, t: number, fix: number, hole2: CrossSection): { solid: Manifold; split: { front: Manifold; rear: Manifold } | null } {
    const p = fe.p, ys = [fe.y, -fe.y], deep = Math.max(0, Math.min(p.channel, t - 0.4)), zb = top - deep, zt = zb + p.armT;
    const sr = holeR(p.slotW, 0), back = p.along + p.armLen + p.gap + p.play + 0.5;
    // The arms, from inside the front part back past the cut, with their slots.
    // Each arm's root reaches armRoot into the front part, solid down to its underside, so it holds there.
    const root = p.along - p.gap - Math.max(0.5, p.armRoot);
    const arms = K(u3(ys.flatMap((y) => [box(root, y - p.armW / 2, zb, p.along + p.armLen, y + p.armW / 2, zt), box(root, y - p.armW / 2, z0, p.along - p.gap, y + p.armW / 2, zt)])).subtract(u3(ys.map((y) =>
      u3([cylZ(fe.slot[0], y, zb - 1, zt + 1, sr), cylZ(fe.slot[1], y, zb - 1, zt + 1, sr), box(fe.slot[0], y - sr, zb - 1, fe.slot[1], y + sr, zt + 1)])))));
    // Their channels in the rear part, long enough for the front to slide all the way back, and the screw holes.
    const channels = u3(ys.map((y) => box(p.along - 1, y - p.armW / 2 - p.play, zb, back, y + p.armW / 2 + p.play, BIG)));
    const holes = u3(fe.holes.flatMap((h) => ys.map((y) => cylZ(h, y, z0 - 1, zb + 1, holeR(p.screw, fix)))));
    const rearAll = K(solid.intersect(box(p.along, -BIG, -BIG, BIG, BIG, BIG)));
    // What stands on the plate where the arms run would be cut away by their channels.
    const above = K(rearAll.intersect(u3(ys.map((y) => box(p.along - 1, y - p.armW / 2 - p.play, top + 0.05, back, y + p.armW / 2 + p.play, BIG))))).volume();
    if (above > 0.5) notes.push({ ok: false, title: "The front end's arms run into something on the chassis", text: 'Their channels cut through what stands on the plate there. Move the arms (Features › Sliding front end, "Arms, each side of centre"), shorten them, or move what stands in their way.' });
    if (K(hole2.intersect(u2(ys.map((y) => rect(p.along - 1, y - p.armW / 2 - p.play, back, y + p.armW / 2 + p.play))))).area() > 0.05)
      notes.push({ ok: false, title: "The front end's arms reach the pod opening", text: 'Slid back, the arms would run into the pod. Shorten the arms, move them sideways, or give the front less room to slide back.' });
    const [rear, rearPieces] = tidy(K(K(rearAll.subtract(channels)).subtract(holes)));
    const [front, frontPieces] = tidy(K(K(solid.intersect(box(-BIG, -BIG, -BIG, p.along - p.gap, BIG, BIG))).add(arms)));
    const usable = (m: Manifold) => m.status() === 'NoError' && !m.isEmpty() && m.volume() > 0.5;
    if (!usable(rear) || !usable(front)) {
      notes.push({ ok: false, title: 'The sliding front end leaves one part empty', text: 'Move the cut onto the chassis.' });
      return { solid, split: null };
    }
    if (frontPieces > 1) notes.push({ ok: false, title: 'The front end falls into pieces', text: 'Its arms do not join the front part. Move them onto solid plate, or move the cut further back.' });
    if (rearPieces > 1) notes.push({ ok: false, title: 'The chassis behind the front end falls into pieces', text: 'The channels or the cut part it. Move the arms, or the cut.' });
    // The cut must not run through the front axle's mounts or the guide holder.
    const axle = find(d.chassis, 'frontAxle'), guide = find(d.chassis, 'guide');
    if (on(axle)) {
      const a = axle.params, reach = a.mount !== 'bracket' ? holderSize(a) / 2 + a.wall : a.width / 2;
      if (a.along + reach > p.along - p.gap - 0.01) notes.push({ ok: false, title: 'The cut runs through the front axle mounts', text: `They reach ${(a.along + reach).toFixed(1)} mm behind the axle: move the cut (with its gap) behind that.` });
    }
    if (on(guide) && guide.params.along + guide.params.bossD / 2 > p.along - p.gap - 0.01 && guide.params.along - guide.params.bossD / 2 < p.along)
      notes.push({ ok: false, title: 'The cut runs through the guide holder', text: 'Move the cut, or the guide, so the guide stays on one part.' });
    if (t - deep < 1 - 1e-9) notes.push({ ok: false, soft: true, title: 'Little plate under the front end\'s arms', text: `${(t - deep).toFixed(2)} mm of plate is left under the channels for the screws to bite in. Make the channels shallower, or the plate thicker.` });
    if (p.slotW < p.screw + 0.2) notes.push({ ok: false, title: "The front end's slots are too narrow for its screws", text: `A slot ${p.slotW} mm wide over a hole of Ø${p.screw}: the screw has to pass through the slot. For M2 screws, 2.2 mm slots and 1.8 mm holes are usual.` });
    const wb = d.car.wheelbase;
    if (!fe.fits) notes.push({ ok: false, title: 'No screw hole lines up with the front end\'s slots', text: 'At this wheelbase the screws cannot reach a hole through the slots. Move the holes ("First hole behind the cut"), or lengthen the slots.' });
    else notes.push({ ok: true, title: `Wheelbase ${(wb - fe.shorter).toFixed(1)} to ${(wb + fe.longer).toFixed(1)} mm`, text: `The front end slides ${fe.shorter.toFixed(1)} mm back and ${fe.longer.toFixed(1)} mm forward from where it is drawn.${fe.steps ? ' The holes lie further apart than the slots are long: some wheelbases in between cannot be set.' : ''} Export › Chassis STL writes the two parts.` });
    return { solid: u3([front, rear]), split: { front, rear } };
  }

  // ------------------------------------------------------------ pod

  // A socket for a spherical bushing, centred at (x, y, z) with the axle along Y: a ball-shaped hole, a
  // smaller opening through both faces, and `slits` across the lip on the outer side (`out`: +1 or -1),
  // reaching `half` from the middle to that face. Returns the pieces to cut away.
  function socket(x: number, y: number, z: number, out: number, p: { ballD: number; opening: number; slits: number; slitW: number; wall: number }, half: number, fix: number, grow = 0) {
    const R = holeR(p.ballD + grow, fix), ro = holeR(p.opening + grow, fix), reach = R + Math.max(0.4, p.wall * 0.5);
    const parts = [K(K(Manifold.sphere(R, 48)).translate([x, y, z])), cylY(x, z, y - half - 1, y + half + 1, ro)];
    const y0 = out > 0 ? y : y - half - 1, y1 = out > 0 ? y + half + 1 : y;
    for (let i = 0; i < (p.slits || 0); i++) {
      const a = 45 + (i * 360) / p.slits;
      parts.push(K(K(box(0, y0, -p.slitW / 2, reach, y1, p.slitW / 2).rotate([0, a, 0])).translate([x, 0, z])));
    }
    return parts;
  }

  // A drivetrain on the left is built as its right-hand twin and turned over.
  function buildPod(d: Design, notes: Check[]): PodPart {
    // A front-drive pod is built with the car turned end for end, and turned round onto the front axle.
    if (drivenFront(d)) {
      const wb = d.car.wheelbase, part = buildPod(podDesign(d), notes);
      const T = (m: Manifold) => K(K(m.rotate([0, 0, 180])).translate([wb, 0, 0])), R = (rings: number[][][]) => rings.map((ring) => ring.map(([x, y]) => [wb - x, -y]));
      return { solid: T(part.solid), top: R(part.top), window: R(part.window), strap: part.strap && T(part.strap), spacers: part.spacers.map((e) => ({ ...e, solid: T(e.solid) })) };
    }
    // ...and a pod off the centre line is built on it and moved over.
    const o = podShift(d), left = !d.pod.imported && d.drivetrain.drives === 'left';
    if (!o && !left) return buildPodRight(d, notes);
    let part = buildPodRight(left ? asRight(unshifted(d)) : unshifted(d), notes, left ? o : -o, left);
    const flip = (rings: number[][][]) => rings.map((ring) => ring.map(([x, y]) => [x, -y]).reverse()), over = (rings: number[][][]) => rings.map((ring) => ring.map(([x, y]) => [x, y + o]));
    const each = (list: Extra[], fn: (s: Manifold) => Manifold) => list.map((e) => ({ ...e, solid: fn(e.solid) }));
    if (left) part = { solid: K(part.solid.mirror([0, 1, 0])), top: flip(part.top), window: flip(part.window), strap: part.strap && K(part.strap.mirror([0, 1, 0])), spacers: each(part.spacers, (s) => K(s.mirror([0, 1, 0]))) };
    return o ? { solid: K(part.solid.translate([0, o, 0])), top: over(part.top), window: over(part.window), strap: part.strap && K(part.strap.translate([0, o, 0])), spacers: each(part.spacers, (s) => K(s.translate([0, o, 0]))) } : part;
  }
  // `tyresAt`: where the car's centre line lies, seen from a pod that will be moved over afterwards; `mirrored`: the
  // pod is built right-handed and mirrored for a left-hand drive, so the motor's solder tabs are swapped across first.
  function buildPodRight(d: Design, notes: Check[], tyresAt = 0, mirrored = false): PodPart {
    const pod = d.pod, fix = fixFor(d, 'other'), bfix = d.printer.boreFix ?? d.printer.holeFix;
    const base = find(pod, 'base')!.params, lay = podLayout(d), wb = d.car.wheelbase;
    // The pod's floor: level with the chassis's underside, or on top of the chassis. The motor and the axle
    // keep their place in the car (the wheels decide that), so in the pod they sit `drop` higher or lower.
    const drop = pod.imported ? 0 : base.drop || 0, onTop = !pod.imported && base.onTop === true;
    const z0 = d.car.clearance - drop, real = heights(d);
    const h = { axle: real.axle + drop, shaft: real.shaft + drop, motorBottom: real.motorBottom! + drop };
    const m = motorOf(d), place = motorPlace(d), g = gearOf(d);
    // A motor up front leaves the pod without its seat: only the shaft passes through it, to the pinion.
    const fm = shaftLayout(d), fs = frontShaftLayout(d), bl = beltLayout(d);
    const seatF = find(pod, 'motorSeat'), seat = fm ? undefined : seatF, up = find(pod, 'uprights'), lugs = find(pod, 'lugs');
    const plateT = find(d.chassis, 'outline')!.params.thickness;
    let strap: Manifold | null = null;
    const spacers: Extra[] = [];

    if (pod.imported) {
      const solid = K(imported(pod.imported.mesh, 'pod').translate([lay.off!, 0, z0]));
      return { solid, top: polysOf(K(solid.project())), window: [], strap: null, spacers: [] };
    }

    const turn = (solid: Manifold) => K(K(solid.rotate([0, 0, place.angle])).translate([place.x, place.y, z0]));
    const clear = seatF?.params.clear ?? 0.3, wall = seatF?.params.wall ?? 2;
    // Spare places for other gear sets: axle holes along the car, or a sidewinder motor sliding across itself
    // (in its own frame, +y moves it away from the axle by as much).
    const places = gearPlaces(d), ax = places?.mode === 'axle' ? places : { lo: 0, hi: 0, offsets: [0] }, sl = places?.mode === 'motor' ? places : { lo: 0, hi: 0 };

    // Base plate with a window where the motor hangs through.
    let base2 = floorOf(d, lay);
    base2 = K(K(K(base2.offset(-1, 'Round')).offset(1, 'Round')));
    const top2 = [base2];
    const motorWin = fm ? empty2() : K(K(rect(-m.length / 2 - clear, -m.width / 2 - clear + sl.lo, m.length / 2 + clear, m.width / 2 + clear + sl.hi).rotate(place.angle)).translate([place.x, place.y]));
    if (h.motorBottom < base.thickness + 0.2) base2 = K(base2.subtract(motorWin));

    // The gear needs a slot through the base and the brace.
    const upP = up?.params, seatD = upP?.seat ?? 4.75;
    const cs = crownSlot(d), gearR = g.gearD / 2 + cs.room;
    // An inline crown runs between the bearing holders and needs a slot; other gears sit outside the pod.
    const gearSlot = d.drivetrain.layout === 'inline' && h.axle - g.gearD / 2 - 0.8 < base.thickness + 0.2 ? box(wb + ax.lo - gearR, cs.from, z0 - 1, wb + ax.hi + gearR, cs.to, z0 + h.axle) : null;

    let solid = ext(base2, base.thickness, z0);
    const add: Manifold[] = [], cut: Manifold[] = [];

    if (on(seat)) {
      const L = m.length / 2 + clear, W = m.width / 2 + clear, ya = sl.lo, yb = sl.hi;
      // A hole across the bulkhead, or a slot as wide as the motor slides.
      const across = (y: number, z: number, x0: number, x1: number, r: number) => (yb - ya > 0.01 ? u3([cylX(y + ya, z, x0, x1, r), cylX(y + yb, z, x0, x1, r), box(x0, y + ya, z - r, x1, y + yb, z + r)]) : cylX(y, z, x0, x1, r));
      // A motor turned end for end drives from its endbell: the two bulkheads swap their openings,
      // and the screw holes go with the can's face to the far end.
      const rev = d.drivetrain.reverse === true, fD = rev ? m.endD : m.bossD, rD = rev ? m.bossD : m.endD;
      const fh = h.shaft + fD / 2 + 2, rh = h.shaft + rD / 2 + 2;
      // The two screw holes in the motor's face, on a line through the shaft: level on the 20 mm cans,
      // tilted (30°) on the slimlines; or where the design sets them. Looking at the face, its right is +y here, or
      // −y on a motor turned end for end; a pod built right-handed and mirrored is set the other way first, so the
      // holes stay where the motor's own are.
      const sc = motorScrews(d), flipY = (rev ? -1 : 1) * (mirrored ? -1 : 1);
      const tilt = (sc.line * Math.PI) / 180, sy = (sc.pitch / 2) * Math.cos(tilt), sz = (sc.pitch / 2) * Math.sin(tilt), sr = sc.hole / 2 + bfix / 2;
      const scr = (a: number, u: number, x0: number, x1: number) => across(flipY * (sc.across + a), h.shaft + sc.up + u, x0, x1, sr);
      // A motor without screw holes (pitch 0) is held by the seat alone.
      const screws = (x0: number, x1: number) => (!(sc.pitch > 0) ? [] : [scr(sy, sz, x0, x1), scr(-sy, -sz, x0, x1)]);
      // Shaft-side bulkhead, endbell-side bulkhead and two low side rails, in the motor's own frame.
      const front = K(box(L, -W - wall + ya, 0, L + wall, W + wall + yb, fh)
        .subtract(u3([across(0, h.shaft, L - 1, L + wall + 1, (fD + bfix + 0.1) / 2), box(L - 1, -(fD + bfix + 0.1) / 2 + ya, h.shaft, L + wall + 1, (fD + bfix + 0.1) / 2 + yb, fh + 1),
          ...(rev ? [] : screws(L - 1, L + wall + 1))])));
      const rear = K(box(-L - wall, -W - wall + ya, 0, -L, W + wall + yb, rh)
        .subtract(u3([across(0, h.shaft, -L - wall - 1, -L + 1, (rD + bfix + 0.1) / 2), box(-L - wall - 1, -(rD + bfix + 0.1) / 2 + ya, h.shaft, -L + 1, (rD + bfix + 0.1) / 2 + yb, rh + 1),
          ...(rev ? screws(-L - wall - 1, -L + 1) : [])])));
      const railH = Math.min(Math.max(h.shaft - 1, base.thickness + 1), 5);
      // The endbell end (the shaft end, on a motor turned end for end): a slot for each solder tab, open to the top
      // and right through the bulkhead, so the motor drops in with its tabs and the wires leave out of the back; no
      // bulkhead at all; or a closed one.
      const tabs = solderTabs(d), tabY = (a: number) => (rev ? a : -a) * (mirrored ? -1 : 1);
      let bell = rev ? front : rear;
      const shaftEnd = rev ? rear : front;
      if (tabs.mode === 'slots' && tabs.at.length) {
        const x0 = rev ? L - 0.01 : -L - wall - 1, x1 = rev ? L + wall + 1 : -L + 0.01, top = (rev ? fh : rh) + 1, half = (rD + bfix + 0.1) / 2;
        const minWall = Math.max(0.8, d.printer.minWall || 0);
        // Each opening across the bulkhead, [from, to, from what height], with the room for the boss and the open
        // air past the wall's sides: a strip of wall thinner than minWall left between two goes with them.
        const open: [number, number, number][] = [[-Infinity, -W - wall + ya, -Infinity], [W + wall + yb, Infinity, -Infinity], [-half + ya, half + yb, h.shaft]];
        const slots: [number, number, number][] = tabs.at.map(([a, u]) => [tabY(a) - tabs.w / 2 - tabs.play + ya, tabY(a) + tabs.w / 2 + tabs.play + yb, h.shaft + u - tabs.h / 2 - tabs.play]);
        const all = [...open, ...slots].sort((p, q) => p[0] - q[0]);
        for (let i = 0, end = all[0][1], z = all[0][2]; i + 1 < all.length; i++) {
          const next = all[i + 1], gap = next[0] - end;
          if (gap > 0 && gap < minWall) slots.push([end - 0.01, next[0] + 0.01, Math.max(z, next[2])]);
          if (next[1] > end) [end, z] = [next[1], next[2]];
        }
        bell = K(bell.subtract(u3(slots.map(([y0, y1, z0]) => box(x0, y0, z0, x1, y1, top)))));
      }
      // Where a tab comes down to the pod's floor (a motor set low, a pod on top of the chassis), its slot goes on
      // through the floor.
      if (tabs.mode !== 'closed')
        for (const [a, u] of tabs.at) {
          if (h.shaft + u - tabs.h / 2 - tabs.play > base.thickness + 0.01) continue;
          const e = m.length / 2, reach = tabs.out + tabs.play, y = tabY(a);
          cut.push(turn(box(rev ? e - 0.01 : -e - reach, y - tabs.w / 2 - tabs.play + ya, -1, rev ? e + reach : -e + 0.01, y + tabs.w / 2 + tabs.play + yb, h.shaft + u + tabs.h / 2 + tabs.play)));
        }
      if (tabs.mode === 'open' && !(sc.pitch > 0) && !seat.params.strap)
        notes.push({ ok: false, soft: true, title: 'Nothing holds the motor at its endbell', text: 'The endbell end is open and this motor has no screw holes: put a strap over it (Pod › Motor seat), or close the endbell end.' });
      add.push(turn(u3([shaftEnd, ...(tabs.mode === 'open' ? [] : [bell]), box(-L - wall, W + yb, 0, L + wall, W + wall + yb, railH), box(-L - wall, -W - wall + ya, 0, L + wall, -W + ya, railH)])));
      if (places?.mode === 'motor') notes.push({ ok: true, title: `The motor slides ${(sl.hi - sl.lo).toFixed(2)} mm for other gear sets`, text: 'Its screw holes and the openings for its bosses are slots across the bulkheads: loosen the screws, slide the motor to the gears you fit, and tighten them.' });
      // A strap over the motor's top: a bar across, a leg down each side to the rail, and an ear on each side
      // screwed into a block on the pod.
      const sp = seat.params;
      // Where the rear axle, or its loose bar, is right behind the motor there is no room for a leg and an ear at the
      // back: the strap is held at the front only, by two screws when it is wide enough, and reaches past the middle of the motor.
      const rearLeg = () => turn(box(sp.strapAt - sp.strapW / 2, -(W + wall + sp.strapEar), 0, sp.strapAt + sp.strapW / 2, -W, h.motorBottom + m.height + sp.strapClear + sp.strapT));
      const oneSide = sp.strap && (!!axleBar(d) || K(rearLeg().intersect(cylY(wb, z0 + h.axle, -BIG, BIG, d.car.axleD / 2 + 0.2))).volume() > 0.01), sides = oneSide ? [1] : [1, -1], strapXs = oneSide && sp.strapW >= 3 * sp.strapHole + 2 ? [1, -1].map((s) => sp.strapAt + s * (sp.strapW / 2 - sp.strapHole / 2 - 1)) : [sp.strapAt];
      if (sp.strap && places?.mode === 'motor') notes.push({ ok: false, soft: true, title: 'No strap on a sliding motor', text: 'The strap is left off while the motor slides for other gear sets: its screws hold it.' });
      else if (sp.strap) {
        const x0 = sp.strapAt - sp.strapW / 2, x1 = sp.strapAt + sp.strapW / 2, out = W + wall, ear = out + sp.strapEar, hy = out + sp.strapEar / 2;
        // Heights in the motor's frame start at the pod's underside.
        const mt = h.motorBottom + m.height + sp.strapClear, zTop = mt + sp.strapT;
        // Where a block reaches past the pod's floor it starts above the chassis plate, so the pod still drops in.
        const blocks = turn(u3(sides.map((s) => box(x0, s > 0 ? out - 0.01 : -ear, 0, x1, s > 0 ? ear : -out + 0.01, railH))));
        add.push(K(blocks.intersect(u3([ext(floorOf(d, lay), BIG, z0 - 1), box(-BIG, -BIG, onTop ? -BIG : d.car.clearance + plateT + 0.4, BIG, BIG, BIG)]))));
        if (!onTop && railH < plateT + 0.4 + drop + 1) notes.push({ ok: false, title: "The motor strap's blocks have no room beside the pod", text: 'The side rails are too low for the blocks the strap screws into to stand above the chassis. Make the pod wider, so the blocks stand on its floor.' });
        cut.push(turn(u3(sides.flatMap((s) => strapXs.map((sx) => cylZ(sx, s * hy, -1, railH + 1, holeR(sp.strapScrew, fix)))))));
        const bits = [box(x0, oneSide ? -m.width / 4 : -out, mt, x1, out, zTop)];
        for (const s of sides) bits.push(box(x0, s > 0 ? W : -out, railH, x1, s > 0 ? out : -W, zTop), box(x0, s > 0 ? out - 0.01 : -ear, railH, x1, s > 0 ? ear : -out + 0.01, railH + sp.strapT));
        strap = turn(K(u3(bits).subtract(u3(sides.flatMap((s) => strapXs.map((sx) => cylZ(sx, s * hy, railH - 1, railH + sp.strapT + 1, holeR(sp.strapHole, fix))))))));
        if (Math.abs(sp.strapAt) + sp.strapW / 2 > L - 0.3) notes.push({ ok: false, title: 'The motor strap runs into a bulkhead', text: `It reaches ${(Math.abs(sp.strapAt) + sp.strapW / 2 - L + 0.3).toFixed(1)} mm too far along the motor. Move it nearer the middle, or make it narrower.` });
        if (sp.strapHole < sp.strapScrew + 0.2) notes.push({ ok: false, title: "The motor strap's holes are too small for its screws", text: 'The screws have to pass through the strap and bite in the pod.' });
        notes.push({ ok: true, title: 'The motor is held by a strap', text: `${oneSide ? 'It is held at the front only: at the back the axle is too close. ' : ''}Export › Pod STL writes the strap as a file of its own. Screw it down onto the motor; it stands proud of the pod by its thickness.` });
      }
    }

    // With a loose axle bar the bearing holders are a part of their own.
    const barP = axleBar(d), addU = barP ? [] as Manifold[] : add, cutU = barP ? [] as Manifold[] : cut;
    const tailZ = z0 + (onTop ? 0 : plateT + mountRaise(d)), tailT = lugs?.params.lugT ?? 2, footZ = tailZ + tailT;
    if (on(up)) {
      const p = upP!, ball = p.form === 'sphere', sd = seatSize(p), zc = z0 + h.axle, hw = holderSize(p) / 2 + p.wall, zt = zc + holderSize(p) / 2 + p.wall;
      const yo = uprightSpread(d) / 2, yi = uprightInner(yo, p);
      // The motor may clip a holder's corner (a shallow anglewinder does), but must leave the
      // bearing seat its wall: half the wall around the seat is kept clear.
      const keep = sd / 2 + p.wall / 2;
      const feet = u2([rect(wb + ax.lo - keep, yi, wb + ax.hi + keep, yo), rect(wb + ax.lo - keep, -yo, wb + ax.hi + keep, -yi)]);
      if (K(feet.intersect(motorWin)).area() > 0.05)
        notes.push({ ok: false, title: 'The motor cuts into a bearing holder', text: 'Move the motor, widen the spread of the uprights, or thin them.' });
      for (const s of [1, -1]) {
        const a = Math.min(s * yi, s * yo), b = Math.max(s * yi, s * yo);
        addU.push(box(wb + ax.lo - hw, a, barP ? footZ : z0, wb + ax.hi + hw, b, zt));
        if (p.buttress && !barP) addU.push(box(wb + ax.lo - hw - 2.5, a, z0, wb + ax.hi + hw, b,Math.max(z0 + base.thickness, zc - sd / 2 - 0.5)));
        if (p.lube && !barP) cutU.push(cylZ(wb, s * (yo + yi) / 2, z0 - 1, zc, 0.6));
      }
      // What runs between the uprights: the axle, or an axle tube round it.
      const between = p.tube ? p.tubeD : d.car.axleD;
      if (p.brace && !barP) {
        const bw = (p.braceW || 2.4) / 2, bz = z0 + (p.braceH > 0 ? p.braceH : braceAuto(base.thickness, h.axle, between));
        let brace = box(wb - bw, -yi, z0, wb + bw, yi, bz);
        // An inline crown turns over the brace, its hub towards the upright: the brace keeps clear of both.
        if (d.drivetrain.layout === 'inline') {
          const room = p.braceRoom ?? 0.5, hubR = gearShape(g, 'inline').bossD / 2;
          brace = K(brace.subtract(u3([cylY(wb, zc, cs.from - room, cs.to + room, g.gearD / 2 + room), cylY(wb, zc, cs.from - room, yi + 1, hubR + room)])));
          if (p.braceH > 0 && bz > zc - hubR - room + 0.01) notes.push({ ok: true, title: 'The brace is cut away under the gear', text: `At ${p.braceH} mm it would reach the crown's hub, so it is lowered where the gear turns over it (${(zc - hubR - room - z0).toFixed(2)} mm there).` });
        }
        addU.push(brace);
      }
      const sr = holeR(sd - drillUnder(d), bfix);
      if (barP ? zc - sr < footZ + 0.6 : zc - sr < z0 + 0.6) notes.push({ ok: false, title: 'The axle sits too low in the pod', text: 'The bearing seat reaches the pod\'s floor. Raise the motor and axle in the pod (Pod › Base plate), or use larger rear tyres.' });
      const yc = (yo + yi) / 2, seatFrom = cutU.length;
      if (ball) {
        // A round socket in the middle of each upright, with a lip on both faces: the ball snaps in from
        // the wheel side, where slits let the lip give, and can tilt but not fall out.
        for (const s of [1, -1]) cutU.push(...socket(wb, s * yc, zc, s, p, yo - yc, bfix));
        if (p.thick < p.ballW + 0.4) notes.push({ ok: false, title: 'The uprights are too thin for the ball', text: `A ball ${p.ballW} mm wide needs uprights at least ${(p.ballW + 0.4).toFixed(1)} mm thick, so that a lip is left on both sides of it.` });
        if (p.opening >= p.ballD - 0.2) notes.push({ ok: false, title: 'The ball can fall out of its socket', text: `The opening (Ø${p.opening}) has to be smaller than the ball (Ø${p.ballD}): about 0.5 mm is usual.` });
        if (p.opening < d.car.axleD + 0.3) notes.push({ ok: false, title: 'The opening is too small for the axle', text: `The axle (Ø${d.car.axleD}) needs room to tilt with the ball: make the opening at least Ø${(d.car.axleD + 0.3).toFixed(2)}.` });
      } else if (p.shoulder && !p.tube) {
        // A shoulder: the seat goes in from the wheel side only as deep as the bearing, and a smaller hole
        // goes on through, so a bearing without a flange cannot slide in towards the motor.
        const wide = bearingOf(d, p.bearing)?.width ?? p.thick - 0.6, deep = Math.min(wide, p.thick - 0.6), stop = Math.max(between / 2 + 0.6, sr - 0.5);
        for (const s of [1, -1]) cutU.push(cylY(wb, zc, s > 0 ? yo - deep : -yo - 1, s > 0 ? yo + 1 : -yo + deep, sr));
        cutU.push(cylY(wb, zc, -yo - 1, yo + 1, stop));
        if (p.thick - wide < 0.6 - 1e-9) notes.push({ ok: false, title: 'No room for a shoulder', text: 'The bearing is as wide as the upright, so there is nothing left behind it to stop it. Thicken the uprights, or turn the shoulder off.' });
      } else cutU.push(cylY(wb, zc, -yo - 1, yo + 1, sr));
      // An eccentric bushing: a small groove up the wheel side of each upright, above the seat, to set its mark against.
      if (!ball && p.ecc > 0 && p.eccMark)
        for (const s of [1, -1]) cutU.push(box(wb - 0.25, s > 0 ? yo - 0.3 : -yo - 1, zc + sr + 0.3, wb + 0.25, s > 0 ? yo + 1 : -yo + 0.3, zt + 1));
      if (flanged(p)) {
        // A flanged bearing: its flange rests against the wheel side or the motor side of each upright,
        // in a recess as deep as the flange, or standing out of the face.
        const fr = holeR(p.flangeD, bfix), t = p.flangeT;
        for (const at of flangeSides(p)) {
          const inSide = at === 'in';
          for (const s of [1, -1]) {
            if (p.flangeRecess) {
              const [a, b] = inSide ? [yi - 0.01, yi + t] : [yo - t, yo + 1];
              cutU.push(cylY(wb, zc, Math.min(s * a, s * b), Math.max(s * a, s * b), fr));
            } else if (inSide && K(rect(wb - fr, s > 0 ? yi - t : -yi, wb + fr, s > 0 ? yi : -yi + t).intersect(motorWin)).area() > 0.05)
              notes.push({ ok: false, title: 'The flange touches the motor', text: 'The flange stands out of the upright towards the motor. Sink it into the upright, put it on the wheel side, or move the motor.' });
          }
        }
        // Two flanges hold the upright between them: it must not be thicker than the bearing between its flanges.
        const between2 = bearingOf(d, p.bearing)?.width;
        if (p.flangeAt === 'both' && !p.flangeRecess && between2 && p.thick > between2 + 0.05)
          notes.push({ ok: false, title: 'The upright is thicker than the gap between the flanges', text: `This bearing holds an upright of ${between2} mm between its flanges; the uprights are ${p.thick} mm. Make them ${between2} mm, or use a snap-in holder.` });
        if (p.flangeD < p.seat + 0.4) notes.push({ ok: false, title: 'The flange is no bigger than the seat', text: `A flange of Ø${p.flangeD} cannot rest against the upright round a seat of Ø${p.seat}: it would slip through. Measure the flange, or turn the flange off.` });
        if (p.flangeRecess && p.thick - t < 1) notes.push({ ok: false, title: 'The upright is too thin for the flange recess', text: `With a ${t} mm recess, ${(p.thick - t).toFixed(1)} mm of the upright is left to hold the seat: at least 1 mm is needed. Thicken the uprights, or let the flange stand out of the face.` });
        if (zc - p.flangeD / 2 < z0 + base.thickness) notes.push({ ok: false, title: 'The flange reaches into the pod floor', text: 'The axle sits too low for a flange this big. Raise the axle in the pod (Pod › Base plate), or use a smaller flange.' });
      }
      // Room for the axle, or the axle tube, between the seats. A tube with ball ends runs into the sockets.
      const inner = p.tube && ball ? yc : yi - 0.01;
      cutU.push(cylY(wb, zc, -inner, inner, between / 2 + 0.6));
      if (!ball && p.holder === 'snap') cutU.push(box(wb - sr * 0.84, -yo - 1, zc, wb + sr * 0.84, yo + 1, zt + 1));
      if (!ball && p.holder === 'clamp') cutU.push(box(wb - 0.4, -yo - 1, zc, wb + 0.4, yo + 1, zt + 1));
      // A slot along the car: every seat cut stretched from the nearest place to the farthest, and printed spacers
      // that fill it ahead of and behind the bearing at each place.
      if (places?.mode === 'axle' && p.axleForm === 'slot') {
        const seats = cutU.splice(seatFrom);
        for (const c of seats) cutU.push(K(Manifold.hull([K(c.translate([ax.lo, 0, 0])), K(c.translate([ax.hi, 0, 0]))])));
        if (ball || (p.shoulder && !p.tube)) notes.push({ ok: false, title: 'A slot needs a straight seat', text: 'Spacers fill a straight seat only: use a straight seat without a shoulder, or separate holes.' });
        const play = Math.max(0, p.spacerPlay ?? 0.1), r = sr - play;
        for (const o of ax.offsets) {
          const pieces: Manifold[] = [];
          for (const s of [1, -1]) {
            const a = Math.min(s * yi, s * yo) + play, b = Math.max(s * yi, s * yo) - play;
            const fill = K(K(Manifold.hull([cylY(wb + ax.lo, zc, a, b, r), cylY(wb + ax.hi, zc, a, b, r)])).subtract(cylY(wb + o, zc, a - 1, b + 1, sr + play)));
            pieces.push(K(fill.intersect(box(-BIG, a - 1, -BIG, wb + o, b + 1, BIG))), K(fill.intersect(box(wb + o, a - 1, -BIG, BIG, b + 1, BIG))));
          }
          const kept = pieces.filter((q) => !q.isEmpty() && q.volume() > 0.3);
          if (kept.length) spacers.push({ name: `axle spacers ${o > 0 ? '+' : o < 0 ? '−' : ''}${Math.abs(o).toFixed(2)}`, solid: u3(kept), show: Math.abs(o) < 1e-9 });
        }
        // A spacer is as thick, along the car, as the bearing is from the slot's end.
        const thin = ax.offsets.flatMap((o) => [o - ax.lo, ax.hi - o]).filter((g) => g > 1e-6 && g < d.printer.minWall);
        if (thin.length) notes.push({ ok: false, soft: true, title: 'Some axle spacers are very thin', text: `The thinnest is ${Math.min(...thin).toFixed(2)} mm, below your printer's least wall of ${d.printer.minWall} mm: it may not print. Put the places at least that far from each other and from the slot's ends, or leave that spacer out and shim with a washer.` });
        notes.push({ ok: true, title: `The rear axle runs in a slot, with spacers for ${ax.offsets.length} places`, text: `The slot runs from ${ax.lo.toFixed(2)} to +${ax.hi.toFixed(2)} mm; the wheelbase changes with the axle, from ${(wb + ax.lo).toFixed(1)} to ${(wb + ax.hi).toFixed(1)} mm. Push the bearing to its place and the spacers in beside it from the wheel side. Export › Pod STL writes a set of spacers for each place.` });
      } else if (places?.mode === 'axle') {
        const seats = cutU.slice(seatFrom);
        for (const o of ax.offsets) if (Math.abs(o) > 1e-9) cutU.push(...seats.map((c) => K(c.translate([o, 0, 0]))));
        const gaps = ax.offsets.slice(1).map((o, i) => o - ax.offsets[i]), need = 2 * holderSize(p) / 2 + d.printer.minWall;
        if (gaps.some((g) => g < need - 1e-9)) notes.push({ ok: false, title: 'The spare axle holes run into each other', text: `Seats of Ø${holderSize(p).toFixed(2)} need ${need.toFixed(1)} mm between their centres for a wall to stand between them. Put the places further apart, or leave one out.` });
        else notes.push({ ok: true, title: `The rear axle has ${ax.offsets.length} places for other gear sets`, text: `From ${ax.lo.toFixed(2)} to +${ax.hi.toFixed(2)} mm; the wheelbase changes with the axle, from ${(wb + ax.lo).toFixed(1)} to ${(wb + ax.hi).toFixed(1)} mm. The checks are made with the axle where it is drawn.` });
      }
      if (!barP && wb + ax.hi + hw > lay.x1 + 0.01) notes.push({ ok: false, title: 'Uprights overhang the pod', text: 'The bearing holders reach past the pod base. Move the rear screws back or thin the wall.' });
      // The motor's solder tab reaches past the end of the can, beside the bearing holder there: room for it.
      if (p.tabNotch) {
        const near = partsLayout(d).tabs.filter((t) => Math.abs(t.x - wb) < hw + 3), play = 0.6;
        for (const t of near) {
          const lift = z0 + h.shaft - partsLayout(d).motor.z, rad = (t.angle * Math.PI) / 180, lx = Math.abs(Math.cos(rad)) * t.length / 2 + Math.abs(Math.sin(rad)) * t.width / 2 + play, ly = Math.abs(Math.sin(rad)) * t.length / 2 + Math.abs(Math.cos(rad)) * t.width / 2 + play;
          cutU.push(box(t.x - lx, t.y - ly, t.z + lift - t.height / 2 - play, t.x + lx, t.y + ly, t.z + lift + t.height / 2 + play));
        }
      }
      if (barP) {
        // The bar: the two holders, a spine behind the axle from one to the other, and a foot on the pod's tail with
        // the screws' slots. Open towards the motor: there is barely more than a millimetre between can and axle.
        const inner = between / 2 + 0.6, half = p.barS / 2 + p.barScrew / 2 + 2, x0 = wb + inner, x1 = wb + hw, sr2 = holeR(p.barScrew + 0.4, fix), back = wb + p.barBack + p.barSlot / 2 + sr2 + 1.6;
        const spine = box(x0, -yo, footZ, x1, yo, Math.min(zt, zc + 2)), foot = box(x0, -half, footZ, back, half, footZ + p.barT);
        const xs = wb + p.barBack, screws2 = [1, -1].map((s) => Manifold.hull([cylZ(xs - p.barSlot / 2, s * p.barS / 2, footZ - 1, footZ + p.barT + 0.01, sr2), cylZ(xs + p.barSlot / 2, s * p.barS / 2, footZ - 1, footZ + p.barT + 0.01, sr2)]));
        // A screwdriver reaches the screws from above.
        const reach = [1, -1].map((s) => box(xs - p.barSlot / 2 - 2.2, s * p.barS / 2 - 2.2, footZ + p.barT, xs + p.barSlot / 2 + 2.2, s * p.barS / 2 + 2.2, BIG));
        const [bar, bits] = tidy(K(K(u3([...addU, spine, foot])).subtract(u3([...cutU, ...screws2.map(K), ...reach]))));
        if (bits > 1) notes.push({ ok: false, title: 'The axle bar falls apart', text: 'Its screws take too much of it away. Move them back or closer together (Pod › Axle uprights › Loose bar).' });
        spacers.push({ name: 'axle bar', solid: bar, show: true });
        if (strap && K(strap.intersect(bar)).volume() > 0.1) notes.push({ ok: false, title: 'The motor strap runs into the axle bar', text: 'Make the strap thinner or shorter (Pod › Motor seat › Strap).' });
        // Room in the pod for the bar, wherever it slides.
        const go = p.barSlot / 2 + 0.25, wide = flanged(p) && !p.flangeRecess ? p.flangeT : 0;
        for (const s of [1, -1]) cut.push(box(wb - hw - go, s > 0 ? yi - 0.25 - wide : -yo - 0.25, footZ - 0.01, wb + hw + go, s > 0 ? yo + 0.25 : -yi + 0.25 + wide, BIG));
        cut.push(box(x0 - go, -yo, footZ - 0.01, back + go, yo, BIG), box(wb - inner - go, -BIG, zc - inner, wb + inner + go, BIG, BIG));
        // What the motor seat's wall would leave between a solder tab's slot and the bar is too thin to print.
        const sTabs = solderTabs(d);
        for (const t of partsLayout(d).tabs) if (t.x < wb && wb - t.x < hw + go + t.width / 2 + sTabs.play + 1.2) { const s = Math.sign(t.y || 1), a = t.y - s * (t.length / 2 + 0.05), b = s * (yo + 0.5); cut.push(box(t.x - t.width / 2, Math.min(a, b), footZ + 0.01, wb, Math.max(a, b), BIG)); }
        // The pod's tail, on the chassis plate behind the opening, with the holes the bar's screws bite in.
        const rearY = Math.max(...lay.points.map(([, y]) => Math.abs(y))), deep = Math.max(half, on(lugs) ? rearY + lugs.params.lugD / 2 : 0), end = Math.max(back, on(lugs) ? wb + lugs.params.rearBehindAxle + lugs.params.lugD / 2 : back);
        add.push(box(lay.x1 - 2, -deep, z0, lay.x1, deep, footZ), box(lay.x1 - 2, -deep, tailZ, end, deep, footZ));
        for (const s of [1, -1]) cut.push(cylZ(xs, s * p.barS / 2, tailZ - 1, footZ + 1, holeR(p.barScrew, fix)));
        top2.push(rect(lay.x1 - 2, -deep, end, deep));
        for (const [x, y] of on(lugs) ? lay.points : []) if (x > wb && Math.hypot(Math.max(0, Math.abs(x - xs) - p.barSlot / 2), Math.abs(y) - p.barS / 2) < sr2 + lugs!.params.hole / 2 + 0.8)
          { notes.push({ ok: false, title: 'The axle bar\'s screws meet the pod\'s rear screws', text: 'Give one pair another spacing (Pod › Axle uprights › Loose bar, or Pod › Mount lugs).' }); break; }
        notes.push({ ok: true, title: `The rear axle slides ${p.barSlot.toFixed(1)} mm on its bar`, text: 'Loosen the bar\'s two screws, lay a strip of paper between the gears, press the axle towards the motor and tighten. Export › Pod STL writes the bar as a file of its own.' });
      }
    }

    if (strap && K(strap.intersect(cylY(wb, z0 + h.axle, -BIG, BIG, d.car.axleD / 2 + 0.1))).volume() > 0.05) notes.push({ ok: false, title: 'The motor strap runs into the rear axle', text: 'Lower the gap above the motor or make the strap narrower (Pod › Motor seat › Strap), or hold the motor by its screws.' });
    // The drive shafts pass through the pod; a motor up front has its pinion held in mesh by a block in the pod.
    if (fm || fs) {
      const p = d.drivetrain.shaft, zc = z0 + h.shaft;
      if (fm) {
        cut.push(cylX(fm.y, zc, fm.shaft[0] - 1, fm.shaft[1] + 1, p.shaftD / 2 + p.room), cylX(fm.y, zc, fm.pinX - 3, fm.pinX + 3, g.pinionD / 2 + p.room));
        if (fm.blockIn === 'pod' && fm.block !== null) {
          add.push(shaftSupport(fm.block, fm.y, zc, z0, p, bfix));
          if (fm.block - p.thick / 2 < lay.x0 - 0.01) notes.push({ ok: false, title: 'The pinion block stands off the pod', text: 'The pod’s base does not reach that far forward. Lengthen the pod (Pod › Mount lugs), or put the block on the chassis (Pod › Drivetrain › Front motor).' });
        }
      }
      if (fs) cut.push(cylX(fs.y, zc, fs.shaft[0] - 1, fs.coupler[1] + 0.5, p.shaftD / 2 + p.room), cylX(fs.y, zc, fs.coupler[0] - 0.5, fs.coupler[1] + 0.5, p.couplerD / 2 + p.room));
    }
    // The motor's shaft past its pinion turns free.
    const tailP = fm ? null : shaftTail(d);
    if (tailP) cut.push(turn(cylX(0, h.shaft, tailP.from, tailP.to + d.drivetrain.tipRoom, m.shaftD / 2 + d.drivetrain.tipRoom)));
    // And a second shaft out of the endbell, through the seat's back wall.
    const backP = fm ? null : backShaft(d);
    if (backP) cut.push(turn(cylX(0, h.shaft, -backP.to - d.drivetrain.tipRoom, -backP.from + 0.01, m.shaftD / 2 + d.drivetrain.tipRoom)));
    // A belt to the front axle runs past the pod: its pulley and its runs keep their room.
    if (bl) {
      const b = bl.b, y = mirrored ? tyresAt - bl.y : bl.y + tyresAt, y0 = y - b.beltW / 2 - b.room, y1 = y + b.beltW / 2 + b.room, r = (q: { d: number }) => q.d / 2 + b.beltT + b.room;
      cut.push(K(Manifold.hull([cylY(bl.front.x, z0 + bl.front.z + drop, y0, y1, r(bl.front)), cylY(bl.rear.x, z0 + bl.rear.z + drop, y0, y1, r(bl.rear))])));
      cut.push(cylY(bl.rear.x, z0 + bl.rear.z + drop, y - b.pulleyW / 2 - b.room, y + b.pulleyW / 2 + b.room, bl.rear.d / 2 + b.flange + b.room));
    }
    // A pod that floats needs room to move in its opening as well as on its screws.
    if (on(lugs) && (lugs.params.float || 0) > 0.01 && !onTop) {
      const gap = find(d.chassis, 'podOpening')?.params.gap ?? 0;
      if (gap < lugs.params.float / 2 - 1e-6) notes.push({ ok: false, title: 'The pod cannot float in its opening', text: `With ${lugs.params.float} mm of float the pod needs at least ${(lugs.params.float / 2).toFixed(2)} mm of gap round it; the pod opening leaves ${gap} mm.` });
    }
    if (on(lugs)) {
      // The lugs lie on the chassis's mounts: a plate's thickness, and what the mounts stand up, above the floor of a pod in its opening, level with the floor of one on top.
      const za = z0 + (onTop ? 0 : plateT + mountRaise(d)), zb = za + lugs.params.lugT, sp = podSprings(d), kinds = springSpots(d);
      for (const [i, [x, y]] of lay.points.entries()) {
        // A lug on a spring is wider, for the sleeve through it; over a printed spring it rests on the plate beside that.
        const kind = sp ? kinds[i].kind : 'none', own = sp ? lugFor(sp, lugs.params.lugD) : null, p = own ? { ...lugs.params, lugD: own.d, hole: own.hole } : lugs.params;
        if (sp && kind === 'strip') {
          const r = (find(d.chassis, 'podMounts')?.params.padD ?? 5.8) / 2, reach = r + sp.stSlot + 1.6;
          const low = za - mountRaise(d);
          add.push(box(x - 2, y - reach, low, x + 2, y + reach, zb), cylZ(x, y, za, zb, r + 1));
          cut.push(cylZ(x, y, low - 1, za + sp.stPre + 0.1, r + 0.3));
        }
        const inward = x < (lay.x0 + lay.x1) / 2 ? 1 : -1, end = inward > 0 ? lay.x0 : lay.x1;
        const a = Math.min(x, end + inward * 4), b = Math.max(x, end + inward * 4);
        add.push(cylZ(x, y, za, zb, p.lugD / 2));
        add.push(box(a, y - p.lugD / 2, za, b, y + p.lugD / 2, zb));
        add.push(box(Math.min(end, end + inward * 4), y - p.lugD / 2, z0, Math.max(end, end + inward * 4), y + p.lugD / 2, zb));
        cut.push(cylZ(x, y, z0 - 1, zb + 1, holeR(p.hole + Math.max(0, p.float || 0), fixFor(d, 'pod'))));
        top2.push(disc(x, y, p.lugD / 2), rect(a, y - p.lugD / 2, b, y + p.lugD / 2));
      }
    }

    const tail = on(lugs) ? podShocks(d) : null;
    if (tail) {
      // The pod's tail reaches back over the chassis, with an ear at each side of the shocks for their lower pin.
      const q = tail.p, zb = tail.seat + tail.lugT, W = tail.ear + q.psArm, r = q.psPin / 2 + 1.3;
      add.push(box(lay.x1 - 3, tail.cy - W, tail.seat, tail.x + 1.6, tail.cy + W, zb));
      for (const s of [1, -1]) { const a = tail.cy + s * tail.ear, b = a + s * q.psArm; add.push(box(tail.x - r, Math.min(a, b), tail.seat, tail.x + r, Math.max(a, b), tail.low), cylY(tail.x, tail.low, Math.min(a, b), Math.max(a, b), r)); }
      cut.push(cylY(tail.x, tail.low, tail.cy - W - 1, tail.cy + W + 1, holeR(q.psPin, fix)));
      top2.push(rect(lay.x1 - 3, tail.cy - W, tail.x + r, tail.cy + W));
    }
    if (add.length) solid = K(solid.add(u3(add)));
    if (gearSlot) cut.push(gearSlot);
    // Keep the motor's own space free of pod material.
    if (!fm) cut.push(turn(box(-m.length / 2 - clear, -m.width / 2 - clear + sl.lo, h.motorBottom - clear, m.length / 2 + clear, m.width / 2 + clear + sl.hi, h.motorBottom + m.height + 20)));
    solid = K(solid.subtract(u3(cut)));
    // Nothing of the pod hangs below its underside.
    solid = K(solid.intersect(box(-BIG, -BIG, z0, BIG, BIG, BIG)));
    // Cups on the pod's nose for the magnets that press it down.
    const mags = podSprings(d);
    if (mags?.spFront === 'magnet') for (const q of magnetSpots(d, mags)) {
      const on = topAt(solid, q.x, q.y);
      if (on === null) continue;
      // High enough for the bridge to pass over the lugs, also when the pod is up.
      const z = Math.max(on, z0 + plateT + mountRaise(d) + (lugs?.params.lugT ?? 2) + mags.spTravel + 0.4 - mags.mgGap - mags.mgT);
      solid = K(K(solid.add(cylZ(q.x, q.y, on - 0.2, z + mags.mgT, mags.mgD / 2 + 0.9))).subtract(cylZ(q.x, q.y, z, z + mags.mgT + 0.5, holeR(mags.mgD + 0.1, fix))));
    }

    let pieces: number;
    [solid, pieces] = tidy(solid);
    // A mount standing on the chassis plate is joined by the plate (buildBuiltIn checks that).
    if (pieces > 1 && !onPlate(d)) notes.push({ ok: false, title: `The pod is in ${pieces} separate pieces`, text: 'Part of the pod is not joined to the rest. Widen the base or move the motor.' });

    const bearing = bearingOf(d, upP?.bearing);
    if (on(up) && upP!.form !== 'sphere' && bearing && Math.abs(bearing.seat - seatD) > 0.011)
      notes.push({ ok: false, title: 'Seat differs from the bearing', text: `The ${bearing.name.split(' · ')[0].toLowerCase()} asks for Ø${bearing.seat}; the seat is Ø${seatD}.` });

    // The pod must stay clear of the rear tyres too (a motor lying across the car reaches furthest).
    const footprint = u2([...top2, floorOf(d, lay)]), rear = d.car.rear;
    const tyres = u2([1, -1].map((s) => rect(wb - rear.tyreD / 2, tyresAt + s * rear.inOut - rear.tyreW / 2, wb + rear.tyreD / 2, tyresAt + s * rear.inOut + rear.tyreW / 2)));
    if (K(footprint.intersect(tyres)).area() > 0.05)
      notes.push({ ok: false, title: 'A rear tyre touches the pod', text: 'Move the rear wheels out, use narrower tyres, or narrow the pod.' });

    return { solid, top: polysOf(footprint), window: polysOf(motorWin), strap, spacers };
  }

  // ------------------------------------------------------------ build

  // ------------------------------------------------------------ tracing a body

  // Draws a chassis outline inside a body. It looks at the lowest band of the body (its sills and
  // bumpers), takes how wide that is at every place along the car, pulls the shape in by a gap, and
  // cuts it in at the wheels. Returns the outline's +Y half, from the nose to the tail.
  //   body: { positions, indices } as it sits on the car (X along the car, Y across, Z up)
  //   band: how much of the body's height to look at, from its underside up
  //   gap: how far the chassis stays inside the body
  //   wheels: [{ x, inner, length }] — a tyre's middle, its inner face from the centre line, its diameter
  //   wellSide / wellEnd: the room left beside and ahead of / behind each tyre
  //   plateTop: how high above the track the body must be kept clear of (the top of the plate, and a little)
  //   arches: [{ x, length, inner }] — the body's wheel arches, cleared over their whole length
  function trace({ body, band = 6, gap = 1.5, wheels = [], wellSide = 1, wellEnd = 1.5, plateTop = null, arches = [], extend = null }: {
    body: TriMesh; band?: number; gap?: number; wheels?: { x: number; inner: number; length: number }[]; wellSide?: number; wellEnd?: number;
    plateTop?: number | null; arches?: { x: number; length: number; inner: number }[]; extend?: number | null;
  }) {
    bin = [];
    try {
      const p = body.positions, idx = body.indices, STEP = 0.5;
      // The band is measured up from the body's lower edge where you are along the car, not from its lowest
      // point anywhere: a nose or tail that sits higher than the sills is followed all the same, and a
      // bumper that juts out above the lower edge does not count while the edge below it does.
      const reach = Math.max(0.5, band), NEAR = Math.round(5 / STEP), lowest = new Map<number, number>(), wide = new Map<number, number>();
      const walk = (visit: (x: number, y: number, z: number) => void) => {
        for (let t = 0; t < idx.length; t += 3)
          for (let e = 0; e < 3; e++) {
            const a = idx[t + e] * 3, b = idx[t + ((e + 1) % 3)] * 3;
            const n = Math.min(2000, Math.max(1, Math.ceil(Math.max(Math.abs(p[b] - p[a]) / STEP, Math.abs(p[b + 2] - p[a + 2]) / 0.25))));
            for (let i = 0; i <= n; i++) { const u = i / n; visit(p[a] + (p[b] - p[a]) * u, p[a + 1] + (p[b + 1] - p[a + 1]) * u, p[a + 2] + (p[b + 2] - p[a + 2]) * u); }
          }
      };
      // First where the lower edge is, every half millimetre along the car; then what lies within the band above it.
      // (A place not seen yet reads as undefined, which no comparison holds for.)
      walk((x, _y, z) => { const k = Math.round(x / STEP); if (!((lowest.get(k) as number) <= z)) lowest.set(k, z); });
      const floorAt = new Map<number, number>();
      for (const k of lowest.keys()) {
        let low = Infinity;
        for (let j = k - NEAR; j <= k + NEAR; j++) { const z = lowest.get(j) as number; if (z < low) low = z; }
        floorAt.set(k, low);
      }
      // The body's edge is there on both sides of the car. Something on one side only (an exhaust pipe, a
      // filler cap, a tow hook) is not the edge: each side is measured on its own and the lesser one counts.
      const right = new Map<number, number>(), left = new Map<number, number>();
      walk((x, y, z) => {
        const k = Math.round(x / STEP);
        if (z > floorAt.get(k)! + reach) return;
        if (y >= -0.25 && !((right.get(k) as number) >= y)) right.set(k, Math.max(0, y));
        if (y <= 0.25 && !((left.get(k) as number) >= -y)) left.set(k, Math.max(0, -y));
      });
      for (const [k, v] of right) if (left.has(k)) wide.set(k, Math.min(v, left.get(k)!));
      if (wide.size < 4) throw Error('The body has nothing to trace in that band. Look at more of its height.');
      const keys = [...wide.keys()].sort((a, b) => a - b), k0 = keys[0], k1 = keys.at(-1)!;
      // Where the band is open (a wheel arch), carry the width across from either side.
      const prof: number[] = [];
      for (let k = k0, last = k0; k <= k1; k++) {
        if (wide.has(k)) { last = k; prof.push(wide.get(k)!); continue; }
        let next = k;
        while (!wide.has(next)) next++;
        prof.push(wide.get(last)! + ((wide.get(next)! - wide.get(last)!) * (k - last)) / (next - last));
      }
      // The widths jitter from one half millimetre to the next where the body's edge is faceted or stepped.
      // Each is replaced by the middle one of itself and its two neighbours either side: that takes the jitter
      // out and leaves straight and sloping edges exactly where they are.
      const calm = prof.map((w, i) => {
        if (i < 2 || i > prof.length - 3) return w;
        return prof.slice(i - 2, i + 3).sort((x, y) => x - y)[2];
      });
      const upper = calm.map((w, i) => [(k0 + i) * STEP, Math.max(w, 0.05)]);
      let shape = poly(upper.concat(upper.slice().reverse().map(([x, y]) => [x, -y])));
      // A body's lower edge is full of small steps (panel lines, vents, the facets of a curved corner).
      // The chassis should follow the body's line, not those: notches and teeth narrower than 2 mm are evened out.
      const even = 1;
      shape = K(K(K(shape.offset(even, 'Round')).offset(-2 * even, 'Round')).offset(even, 'Round'));
      // Under the body: the body stands on the plate, which follows its outer line and reaches out from
      // under it by `extend` (or stays that far inside it, when negative). Inside the body: a gap in from it.
      if (extend !== null) { if (Math.abs(extend) > 0.01) shape = K(shape.offset(extend, 'Round')); }
      else if (gap > 0.01) shape = K(shape.offset(-gap, 'Round'));
      // The body itself, as far up as the plate reaches: its walls have a thickness, and bumpers, sills
      // and whatever else hangs down inside take room too. The outline keeps the gap from all of it.
      if (plateTop !== null && extend === null) {
        const solid: Vec2[][] = [];
        for (let t = 0; t < idx.length; t += 3) {
          // The part of this triangle at or below that height, seen from above.
          const v = [0, 1, 2].map((e) => { const a = idx[t + e] * 3; return [p[a], p[a + 1], p[a + 2]]; });
          if (v.every((q) => q[2] > plateTop)) continue;
          const part: Vec2[] = [];
          for (let e = 0; e < 3; e++) {
            const a = v[e], b = v[(e + 1) % 3];
            if (a[2] <= plateTop) part.push([a[0], a[1]]);
            if ((a[2] <= plateTop) !== (b[2] <= plateTop)) { const k = (plateTop - a[2]) / (b[2] - a[2]); part.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
          }
          let area = 0;
          for (let i = 0; i < part.length; i++) { const a = part[i], b = part[(i + 1) % part.length]; area += a[0] * b[1] - b[0] * a[1]; }
          if (Math.abs(area) < 2e-3) continue; // an upright face: it has no width from above
          solid.push(area > 0 ? part : part.reverse());
        }
        if (solid.length) {
          const taken = K(K(new CrossSection(solid, 'NonZero')).offset(gap, 'Round'));
          shape = K(shape.subtract(taken));
        }
      }
      // In at the wheels: nothing of the chassis beside a tyre, with some room around it.
      const wells = wheels.flatMap((w) => [1, -1].map((s) => {
        const y0 = Math.max(0, w.inner - wellSide);
        return rect(w.x - w.length / 2 - wellEnd, s > 0 ? y0 : -BIG, w.x + w.length / 2 + wellEnd, s > 0 ? BIG : -y0);
      }));
      // A wheel arch is open over its whole length: nothing of the chassis shows in it.
      for (const a of arches)
        for (const s of [1, -1]) {
          const y0 = Math.max(0, a.inner - wellSide);
          wells.push(rect(a.x - a.length / 2 - 0.5, s > 0 ? y0 : -BIG, a.x + a.length / 2 + 0.5, s > 0 ? BIG : -y0));
        }
      if (wells.length) shape = K(shape.subtract(u2(wells)));
      // The same on both sides, whatever the body does on one of them.
      shape = K(shape.intersect(K(shape.mirror([0, 1]))));
      const pieces = shape.decompose().map(K).sort((a, b) => b.area() - a.area());
      if (!pieces.length || pieces[0].area() < 50) throw Error('Nothing is left of the outline. Use a smaller gap, check that the body sits over the wheels, or raise the body: it may have a floor at the height of the chassis.');
      // Its outer line only: a post or boss standing free inside the body is not a hole in the chassis.
      const outer = pieces[0].toPolygons().sort((a, b) => Math.abs(ringArea(b)) - Math.abs(ringArea(a)))[0];
      pieces[0] = poly(outer);
      // Fewer points, as long as the shape stays within a fraction of a millimetre.
      let half: number[][] = [];
      for (let tol = 0.15; tol < 3; tol *= 1.6) {
        const ring = K(pieces[0].simplify(tol)).toPolygons().sort((a, b) => b.length - a.length)[0] ?? [];
        half = halfOf(ring);
        if (half.length <= 48) break;
      }
      if (half.length < 3) throw Error('The traced outline came out too small to use.');
      const xs = half.map((q) => q[0]), ys = half.map((q) => q[1]);
      return { points: half, length: Math.max(...xs) - Math.min(...xs), width: 2 * Math.max(...ys) };
    } finally {
      for (const o of bin) try { o.delete(); } catch { /* already freed */ }
      bin = [];
    }
  }
  // ------------------------------------------------------------ a test piece for bought parts
  // The motor's seat, the pod's screw places, the hinge's pin at three sizes with the guide's hole, and the decoder's
  // posts, on one thin plate: to try your own parts in before you print a chassis.
  function fitPiece(d: Design) {
    if (d.raid) throw Error('A raid chassis has no test piece: print a side plate first and try your bearings in its slots.');
    if (d.onePiece) throw Error('A one-piece chassis has no test piece: it is one small print itself.');
    bin = [];
    try {
      const fix = fixFor(d, 'other'), bfix = d.printer.boreFix ?? d.printer.holeFix, T = 2, wall = Math.max(1.6, 2 * d.printer.minWall), m = motorOf(d), clear = find(d.pod, 'motorSeat')?.params.clear ?? 0.3, arm = guideArm(d);
      const lugs = find(d.pod, 'lugs'), chip = d.chassis.features.find((f): f is Feature<'chip'> => f.type === 'chip' && on(f) && f.params.onPosts);
      const add: Manifold[] = [], cut: Manifold[] = [], items: { what: 'motor' | 'screws' | 'pin' | 'bars' | 'guide' | 'board'; x: number; w: number }[] = [];
      let x = 0, deep = 0;
      const room = (what: (typeof items)[number]['what'], w: number, dy: number) => { const x0 = x; items.push({ what, x: x0, w }); x += w; deep = Math.max(deep, dy); return x0 + w / 2; };
      const put: (() => void)[] = [], bars: Manifold[] = [], apart: Manifold[] = [];
      if (!d.pod.imported) {
        const w = m.width + 2 * clear, l = m.length + 2 * clear, cx = room('motor', w + 2 * wall + 4, l + 2 * wall + 4);
        put.push(() => { add.push(K(box(cx - w / 2 - wall, -l / 2 - wall, 0, cx + w / 2 + wall, l / 2 + wall, T + 6).subtract(box(cx - w / 2, -l / 2, -1, cx + w / 2, l / 2, T + 7)))); cut.push(box(cx - w / 2, -l / 2, -1, cx + w / 2, l / 2, T + 1)); const r = m.bossD / 2 + 0.4; for (const s of [1, -1]) cut.push(box(cx - r, s * l / 2 - wall - 1, T, cx + r, s * l / 2 + wall + 1, T + 7)); });
      }
      if (on(lugs)) {
        const pts = podLayout(d).points, xs = pts.map((q) => q[0]), x0 = Math.min(...xs), long = Math.max(...xs) - x0, wide = 2 * Math.max(...pts.map((q) => Math.abs(q[1] - (podLayout(d).cy ?? 0)))), h = d.pod.imported?.holeD ?? lugs.params.hole, cx = room('screws', long + h + 6, wide + h + 6);
        put.push(() => { for (const [px, py] of pts) cut.push(cylZ(cx - long / 2 + px - x0, py - (podLayout(d).cy ?? 0), -1, T + 1, holeR(h, fixFor(d, 'pod')))); });
      }
      if (arm) {
        const p = arm.p, clip = p.hingeBy === 'clips', cx = room(clip ? 'bars' : 'pin', 26, 14);
        // For an arm you have: bars at three sizes, for its hooks. For a printed one: a bar as in the chassis, and three
        // loose hooks with more and more play to try on it, marked with one to three notches.
        if (clip) put.push(() => {
          const zb = p.hingeOwn ? T + p.rodD / 2 + 2 : p.rodD / 2 + HOOK_UP;
          (p.hingeOwn ? [-0.2, 0, 0.2] : [0, 0, 0]).forEach((more, i) => {
            const px = cx + (i - 1) * 8, r = (p.rodD + more) / 2;
            cut.push(box(px - 3, -3.5, -1, px + 3, 3.5, T + 1));
            for (const s of [1, -1]) add.push(box(px - 2.2, s > 0 ? 3.5 : -6, 0, px + 2.2, s > 0 ? 6 : -3.5, zb + r));
            bars.push(cylY(px, zb, -4, 4, r), ...(p.hingeOwn ? [] : [box(px - r * 0.56, -4, 0, px + r * 0.56, 4, zb)]));
          });
          if (p.hingeOwn) return;
          const w = Math.min(4.5, p.armShape === 'vee' ? p.legW : 4) / 2, zh = p.rodD / 2 + HOOK_UP, mouth = hookMouth(p.rodD);
          [-0.1, 0, 0.1].forEach((more, i) => {
            const y = deep / 2 + 6 + i * (2 * w + 3), r = (p.rodD + Math.max(0, p.clipPlay + more)) / 2;
            apart.push(K(u3([cylY(cx, zh, y - w, y + w, arm.hub), box(cx - 14, y - w, 0, cx, y + w, Math.max(armLegT(arm), zh))]).subtract(u3([cylY(cx, zh, y - w - 1, y + w + 1, r), box(cx - mouth, y - w - 1, -9, cx + mouth, y + w + 1, zh), box(cx - 20, y - 99, -9, cx + 9, y + 99, 0), ...Array.from({ length: i + 1 }, (_, k) => box(cx - 13 + k * 2, y - w - 1, -1, cx - 12 + k * 2, y - w + 0.6, 20))]))));
          });
        });
        else put.push(() => [0, 0.1, 0.2].forEach((more, i) => { const px = cx + (i - 1) * 8, z = T + p.hingeD / 2 + 1; add.push(box(px - 3, -4, 0, px + 3, 4, z + p.hingeD / 2 + 1.6)); cut.push(cylY(px, z, -5, 5, holeR(p.hingeD + more, bfix))); }));
      }
      const g = find(d.chassis, 'guide');
      if (on(g)) { const p = g.params, cx = room('guide', p.bossD + 5, p.bossD + 5); put.push(() => { add.push(cylZ(cx, 0, 0, T + Math.min(4, p.bossH), p.bossD / 2)); cut.push(cylZ(cx, 0, -1, T + 9, holeR(p.hole, fixFor(d, 'guide')))); }); }
      if (chip) { const p = chip.params, cx = room('board', p.postD + 4, p.postY + p.postD + 4); put.push(() => { for (const s of [1, -1]) { add.push(cylZ(cx, (s * p.postY) / 2, 0, T + 4, p.postD / 2)); cut.push(cylZ(cx, (s * p.postY) / 2, -1, T + 5, holeR(p.postHole, fix))); } }); }
      if (!items.length) throw Error('This design has no parts to try.');
      add.push(box(0, -deep / 2, 0, x, deep / 2, T));
      for (const fn of put) fn();
      const [plate] = tidy(K(K(u3(add).subtract(u3(cut))).add(bars.length ? u3(bars) : box(0, 0, 0, 1, 1, T / 2))));
      const solid = apart.length ? u3([plate, ...apart]) : plate;
      if (solid.status() !== 'NoError' || solid.isEmpty()) throw Error('The test piece could not be built.');
      const b = solid.boundingBox();
      return { mesh: meshOf(solid), size: [0, 1, 2].map((k) => b.max[k] - b.min[k]), items };
    } finally {
      for (const o of bin) try { o.delete(); } catch { /* already freed */ }
      bin = [];
    }
  }
  const ringArea = (ring: number[][]) => ring.reduce((t, q, i) => t + q[0] * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * q[1], 0) / 2;
  // The +Y half of a closed outline that is the same on both sides: from its nose (lowest X) to its tail.
  function halfOf(ring: number[][]): number[][] {
    if (ring.length < 4) return [];
    const r1 = (v: number) => Math.round(v * 10) / 10;
    let nose = 0, tail = 0;
    ring.forEach(([x], i) => { if (x < ring[nose][0]) nose = i; if (x > ring[tail][0]) tail = i; });
    const walk = (dir: number) => { const out: number[][] = []; for (let i = nose; ; i = (i + dir + ring.length) % ring.length) { out.push(ring[i]); if (i === tail) break; } return out; };
    const sum = (list: number[][]) => list.reduce((t, q) => t + q[1], 0);
    const a = walk(1), b = walk(-1), side = sum(a) >= sum(b) ? a : b;
    const pts: number[][] = [[r1(ring[nose][0]), 0]];
    for (const [x, y] of side) {
      const q = [r1(x), Math.max(0, r1(y))], last = pts.at(-1)!;
      if (q[1] > 0.05 && (Math.abs(q[0] - last[0]) > 0.05 || Math.abs(q[1] - last[1]) > 0.05)) pts.push(q);
    }
    pts.push([r1(ring[tail][0]), 0]);
    return pts;
  }

  // ------------------------------------------------------------ calibration coupon

  // A raised digit, drawn as the strokes of a seven-segment figure. (x, y) is its lower left corner.
  const STROKES: Record<number, string> = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
  function digit(n: number, x: number, y: number, z: number, w = 2.6, hgt = 4.6, s = 0.65, up = 0.5) {
    const m = hgt / 2, seg: Record<string, number[]> = {
      a: [0, hgt - s, w, hgt], g: [0, m - s / 2, w, m + s / 2], d: [0, 0, w, s],
      f: [0, m, s, hgt], b: [w - s, m, w, hgt], e: [0, 0, s, m], c: [w - s, 0, w, m],
    };
    return [...(STROKES[n] ?? '')].map((k) => box(x + seg[k][0], y + seg[k][1], z - 0.2, x + seg[k][2], y + seg[k][3], z + up));
  }

  // A small test piece: every upright hole size of the design in a row, six times, each 0.1 mm larger than
  // the one before (columns 0 to 5: +0.0 to +0.5 mm), with the bearing seats behind and the axle slots in front.
  function coupon(design: Design) {
    bin = [];
    try {
      const spec = couponHoles(design), t = spec.thickness, cols = spec.steps.length;
      const widest = Math.max(4, ...spec.rows.map((r) => r.d), spec.seat ? spec.seat.d + 2 * spec.seat.wall - 3 : 0);
      const P = Math.max(7, widest + 4.5), R = Math.max(7, Math.max(3, ...spec.rows.map((r) => r.d)) + 4);
      const left = 6.5, W = left + cols * P + 2, rowsDeep = Math.max(1, spec.rows.length) * R, D = rowsDeep + 7.5;
      const colX = (i: number) => left + P * (i + 0.5);
      const front = 3, back = spec.seat ? spec.seat.thick : 0;
      const add = [box(0, -front, 0, W, D + back, t)], cut: Manifold[] = [];
      // Column numbers along the back, row numbers down the left side.
      spec.steps.forEach((_, i) => add.push(...digit(i, colX(i) - 1.3, rowsDeep + 1.5, t)));
      spec.rows.forEach((row, r) => {
        const y = R * (r + 0.5);
        add.push(...digit(row.n, 1.5, y - 2.3, t));
        spec.steps.forEach((step, i) => cut.push(cylZ(colX(i), y, -1, t + 1, (row.d + step) / 2)));
      });
      // Axle slots in a low wall along the front: open at the top, as on the front axle brackets.
      const ad = spec.axle.d, az = t + 1.5 + ad / 2, aTop = az + ad / 2 + 2.5;
      add.push(box(left, -front, 0, W, 0, aTop));
      spec.steps.forEach((step, i) => {
        const r = (ad + 0.1 + step) / 2;
        cut.push(cylY(colX(i), az, -front - 1, 1, r), box(colX(i) - r, -front - 1, az, colX(i) + r, 1, aTop + 1));
      });
      // Bearing seats in a wall along the back, as thick as the pod's uprights and in the same holder style.
      if (spec.seat) {
        const s = spec.seat, sz = Math.max(s.d, s.flange?.d ?? 0), zc = t + s.wall + (sz + 0.5) / 2, zt = zc + (sz + 0.5) / 2 + s.wall;
        add.push(box(left, D, 0, W, D + back, zt));
        spec.steps.forEach((step: number, i: number) => {
          // A spherical socket: the ball and its opening both grow by the step; the slits open towards the front.
          if (s.sphere) { cut.push(...socket(colX(i), D + back / 2, zc, -1, { ballD: s.d, opening: s.opening, slits: s.slits, slitW: s.slitW, wall: s.wall }, back / 2, 0, step)); return; }
          const r = (s.d + step) / 2;
          cut.push(cylY(colX(i), zc, D - 1, D + back + 1, r));
          // A flange recess in the front face, growing with the seat.
          if (s.flange) cut.push(cylY(colX(i), zc, D - 1, D + Math.min(s.flange.t, back - 0.6), (s.flange.d + step) / 2));
          if (s.holder === 'snap') cut.push(box(colX(i) - r * 0.84, D - 1, zc, colX(i) + r * 0.84, D + back + 1, zt + 1));
          if (s.holder === 'clamp') cut.push(box(colX(i) - 0.4, D - 1, zc, colX(i) + 0.4, D + back + 1, zt + 1));
        });
      }
      const solid = K(u3(add).subtract(u3(cut)));
      if (solid.status() !== 'NoError' || solid.isEmpty()) throw Error('The calibration coupon could not be built.');
      const b = solid.boundingBox();
      return {
        mesh: meshOf(solid),
        pieces: solid.decompose().map(K).length,
        size: [b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]],
        layout: { cols: spec.steps.map((_, i) => colX(i)), rows: spec.rows.map((_, r) => R * (r + 0.5)), width: W, depth: D + back, front, rowsDeep },
        spec,
      };
    } finally {
      for (const o of bin) try { o.delete(); } catch { /* already freed */ }
      bin = [];
    }
  }

  // A one-piece chassis, as it stands on the car: turned so it runs along x with the front axle at x = 0,
  // its underside as high above the track as the rear tyres and its axle height make it.
  // The raid chassis: a floor, two side plates and its loose parts (raid-solids.ts). While the slider moves the axles
  // (raid.pose) only the shapes are made; whether all moves free was looked at before.
  function buildRaidDesign(d: Design) {
    const S = { Manifold, CrossSection, K, rect, u2, u3, box, cylX, cylY, cylZ }, r = buildRaid(S, d);
    if (r.solid.status() !== 'NoError' || r.solid.isEmpty() || !(r.solid.volume() > 0.5)) throw Error('The chassis came out empty. One of its sizes leaves nothing to build; undo the last change.');
    if (!d.raid!.pose) r.notes.push(...raidSweep(S, d, r));
    const shown = u3([r.solid, ...r.extras.filter((e) => e.show !== false).map((e) => e.solid)]), top = polysOf(K(u3([r.solid, ...r.extras.filter((e) => !e.own && e.show !== false).map((e) => e.solid)]).project()));
    return {
      print: { chassis: meshOf(r.solid), pod: null }, chassis: meshOf(shown), pod: null, split: null,
      extras: r.extras.map((e) => ({ name: e.name, mesh: meshOf(e.solid), part: 'chassis', show: e.show !== false, ...(e.print ? { print: meshOf(e.print) } : {}), ...(e.own ? { own: true } : {}) })),
      top: { chassis: top, pod: [], window: [], areas: null, lugZ: null }, notes: r.notes, volume: r.solid.volume(),
    };
  }
  function onePieceOnCar(d: Design): Manifold {
    const P = d.onePiece!, solid = onePieceSolid({ Manifold, CrossSection, K }, P);
    return K(K(solid.rotate([0, 0, -90])).translate([-P.front.at, 0, rideHeight(P, d.car.rear.tyreD)]));
  }
  function buildOnePiece(design: Design) {
    const solid = onePieceOnCar(design);
    if (solid.status() !== 'NoError' || solid.isEmpty() || !(solid.volume() > 0.5)) throw Error('The chassis came out empty. One of its sizes leaves nothing to build; undo the last change.');
    const notes = onePieceChecks(design.onePiece!, { nozzle: design.printer.nozzle, rearTyreD: design.car.rear.tyreD, minClearance: design.rules.minClearance, maxWidth: design.rules.maxWidth });
    tabNote(design, [solid], notes);
    const pieces = solid.decompose().map(K).filter((p) => p.volume() > 0.05).length;
    if (pieces > 1) notes.push({ ok: false, title: 'The chassis falls apart', text: `It comes out in ${pieces} pieces: a part no longer touches the rest.` });
    return { chassis: meshOf(solid), pod: null, split: null, top: { chassis: polysOf(K(solid.project())), pod: [], window: [] }, notes, volume: solid.volume() };
  }

  // Axle holes and bearing seats printed that much under size, to be drilled or reamed to size (as HWP's HO chassis are).
  const drillUnder = (d: Design) => Math.max(0, d.car.drillUnder || 0);
  function drillNote(d: Design, notes: Check[]) {
    if (drillUnder(d) > 0) notes.push({ ok: false, soft: true, title: `Axle holes printed ${drillUnder(d)} mm small`, text: `Drill them to size after printing: the rear to Ø${find(d.pod, 'uprights')!.params.seat}, the front to Ø${(frontAxleD(d) + 0.1).toFixed(2)} (or the seat of its bearing).` });
  }

  // The motor's solder tabs need room: where one runs into a printed part, the motor does not go in. Looked at on the
  // parts as built (a mirrored pod, a one-piece cradle, a motor mount built in), against where the tabs really are.
  function tabNote(d: Design, solids: Manifold[], notes: Check[]) {
    if (!d.onePiece && !d.raid && d.pod.imported) return;
    const tabs = partsLayout(d).tabs;
    if (!tabs.length) return;
    const boxes = u3(tabs.map((t) => K(K(box(-t.length / 2, -t.width / 2, -t.height / 2, t.length / 2, t.width / 2, t.height / 2).rotate([0, 0, t.angle])).translate([t.x, t.y, t.z]))));
    if (K(boxes.intersect(u3(solids))).volume() > 0.01) {
      const t = d.onePiece ? null : solderTabs(d);
      // The built-in motors' tab places are estimates: until the design sets its own, a tab elsewhere in the way is a warning.
      notes.push({ ok: false, ...(t?.mode !== 'closed' && !t?.own ? { soft: true } : {}), title: `A solder tab runs into the ${d.onePiece ? 'motor cradle' : 'pod'}`, text: t?.mode === 'closed'
        ? 'The endbell end is closed, so the tabs have nowhere to go: choose Tab slots or Open end in Pod › Motor seat, or cut the tabs off.'
        : !t ? 'Make the endbell pocket longer or wider (One piece › Motor), or set where the tabs are on your motor in Library › Motors.'
          : `Something printed, such as a bearing holder, stands where a tab is${t.own ? '' : ' (where this motor’s tabs are thought to be: measure yours)'}. Set where the tabs are on your motor in Pod › Motor seat › Solder tabs, bend the tab, or make room there.` });
    } else notes.push({ ok: true, title: 'The solder tabs have room', text: d.onePiece ? 'Nothing printed stands where the tabs are.' : solderTabs(d).mode === 'open' ? 'The endbell end is open.' : 'Each tab has a slot in the endbell bulkhead, open to the top, for the motor to drop in with its tabs.' });
  }

  // The highest point of the car without its body, above the track: the printed parts, the motor and the tyres,
  // against the rule set's height limit (0: none). The body has to fit within what is left.
  function heightNote(d: Design, solids: Manifold[], notes: Check[]) {
    if (!(d.rules.maxHeight > 0)) return;
    const m = motorOf(d), h = heights(d), z0 = d.car.clearance - podRide(d);
    const high = Math.max(...solids.map((x) => x.boundingBox().max[2]), z0 + h.shaft + m.height / 2, d.car.front.tyreD, d.car.rear.tyreD);
    notes.push({ ok: high <= d.rules.maxHeight, title: `Height ${high.toFixed(1)} mm without the body`, text: high <= d.rules.maxHeight ? `Limit: ${d.rules.maxHeight} mm with the body on, so the body has ${(d.rules.maxHeight - high).toFixed(1)} mm above the highest part.` : `Limit: ${d.rules.maxHeight} mm with the body on. Lower the motor mount, the uprights or the posts, or use smaller tyres.` });
  }

  // A pod built into the chassis: the pod's opening closes round it (overlapping it a little), there are no lugs
  // and no screws, and the two are one part. The motor's and the gear's room is cut as for a pod.
  function buildBuiltIn(design: Design) {
    const d: Design = JSON.parse(JSON.stringify(design)), notes: Check[] = [];
    const opening = find(d.chassis, 'podOpening'), mounts = find(d.chassis, 'podMounts'), lugs = find(d.pod, 'lugs'), split = find(d.chassis, 'split');
    opening!.enabled = true;
    opening!.params.gap = -0.1;
    mounts!.enabled = false;
    lugs!.enabled = false;
    if (on(split)) { split.enabled = false; notes.push({ ok: false, title: 'Not split', text: 'A chassis with its motor mount built in is printed in one piece: switch off Shape › Split part, or use a separate pod.', soft: true }); }
    const chassis = buildChassis(d, notes, null), pod = buildPod(d, notes);
    const solid = u3([chassis.solid, pod.solid]);
    // Pieces the chassis is in on its own (already reported): the mount is joined unless it adds one.
    const before = onPlate(d) ? 1 : chassis.solid.decompose().map(K).filter((p) => p.volume() > 0.05).length;
    if (solid.status() !== 'NoError' || solid.isEmpty() || !(solid.volume() > 0.5)) throw Error('The chassis came out empty. One of its sizes leaves nothing to build; undo the last change.');
    const floating = chassis.extras.find((e) => e.name === 'body plate'), mount = pod.strap ? u3([pod.solid, pod.strap]) : pod.solid;
    if (floating && K(floating.solid.intersect(mount)).volume() > 0.5) notes.push({ ok: false, title: 'The body plate runs into the motor mount', text: 'The motor mount or its motor stands up into the plate. Move the plate’s side bands out past it, its cross bar ahead of or behind it, or raise the plate on taller mounts.' });
    // With a sliding front end the motor mount is part of the chassis behind it.
    const cut = chassis.split ? { front: meshOf(chassis.split.front), rear: meshOf(u3([chassis.split.rear, pod.solid])) } : null;
    heightNote(d, [solid], notes);
    recessNote(d, [solid], notes);
    tabNote(d, [solid], notes);
    drillNote(d, notes);
    const pieces = solid.decompose().map(K).filter((p) => p.volume() > 0.05).length;
    notes.push(pieces > Math.max(1, before)
      ? { ok: false, title: 'The motor mount does not join the chassis', text: onPlate(d)
        ? `It comes out in ${pieces} pieces. Draw the chassis outline under the motor seat and the bearing uprights, make the fill closed round them, or give the mount its own base plate (Pod › Base plate).`
        : `It comes out in ${pieces} pieces. Make the base plate wider, or the fill closed round the mount.` }
      : { ok: true, title: 'Motor mount built in', text: pieces > 1 ? 'The motor mount is joined to the chassis.' : 'The chassis and its motor mount are one part.' });
    const shown = [...chassis.extras.filter((e) => e.show !== false).map((e) => e.solid), ...(pod.strap ? [pod.strap] : []), ...pod.spacers.filter((e) => e.show).map((e) => e.solid)];
    boardNotes(d, pod.solid, notes, chassis.swept);
    return { print: { chassis: meshOf(solid), pod: null }, chassis: meshOf(shown.length ? u3([solid, ...shown]) : solid), pod: null, split: cut, extras: [...chassis.extras.map((e) => ({ name: e.name, mesh: meshOf(e.solid), part: 'chassis', ...(e.print ? { print: meshOf(e.print) } : {}), ...(e.own ? { own: true } : {}) })), ...(pod.strap ? [{ name: 'motor strap', mesh: meshOf(pod.strap), part: 'chassis' }] : []), ...pod.spacers.map((e) => ({ name: e.name, mesh: meshOf(e.solid), part: 'chassis', ...(e.print ? { print: meshOf(e.print) } : {}), ...(e.own ? { own: true } : {}) }))], top: { chassis: chassis.top, pod: pod.top, window: pod.window, areas: chassis.areas }, notes, volume: solid.volume() };
  }

  // How high an imported pod's lugs lie above its underside, read round its screw holes: the lowest of them.
  function lugHeight(points: number[][], hole: number, z0: number, solid: Manifold): number | null {
    const under = points.map(([x, y]) => {
      const ring = K(solid.intersect(K(cylZ(x, y, z0 - 1, z0 + 200, hole / 2 + 1.2).subtract(cylZ(x, y, z0 - 2, z0 + 201, hole / 2 + 0.2)))));
      return ring.isEmpty() || ring.volume() < 0.05 ? null : ring.boundingBox().min[2] - z0;
    }).filter((v): v is number => v !== null);
    return under.length ? Math.round(Math.min(...under) * 100) / 100 : null;
  }
  // An imported pod against the chassis made for it: where its lugs lie, and which side its gear has room on.
  // Gives back how high the lugs lie above the pod's underside.
  function importedPodNotes(d: Design, solid: Manifold, chassis: Manifold, notes: Check[]): number | null {
    const z0 = d.car.clearance, plateT = find(d.chassis, 'outline')!.params.thickness;
    const lugZ = lugHeight(podLayout(d).points.map(([x, y]) => podToCar(d, x, y)), d.pod.imported!.holeD, z0, solid), mf = find(d.chassis, 'podMounts'), sits = plateT + mountRaise(d);
    if (on(mf) && lugZ !== null && lugZ >= plateT - 0.05 && (lugZ - sits > 0.15 || sits - lugZ > 0.04))
      notes.push({ ok: false, title: lugZ > sits ? 'The pod\'s lugs do not rest on its mounts' : 'The pod\'s mounts stand too high', text: lugZ > sits
        ? `They are ${(lugZ - sits).toFixed(1)} mm above them, so the pod would hang that much lower than the chassis.`
        : `They reach ${(sits - lugZ).toFixed(2)} mm into the pod's lugs.`, fix: { label: 'Match the mounts to the lugs', path: `f.${mf.id}.padH`, value: Math.max(0, Math.round((lugZ - plateT) * 100) / 100) } });
    // The gear is drawn on the side the drivetrain says; the pod may have its room for it on the other.
    const g = partsLayout(d).gear, bites = (y: number, part = solid) => K(part.intersect(cylY(g!.x, g!.z, y - g!.width / 2, y + g!.width / 2, g!.d / 2))).volume();
    if (g) {
      const here = bites(g.y), there = bites(2 * podShift(d) - g.y), left = d.drivetrain.drives === 'left';
      if (here > 5 && there < here * 0.4) notes.push({ ok: false, title: 'The gear is on the closed side of the pod', text: 'This pod has its room for the gear on the other side.', fix: { label: `Put the gear on the ${left ? 'right' : 'left'}`, path: 'drivetrain.drives', value: left ? 'right' : 'left' } });
        else if (d.drivetrain.layout === 'inline' && bites(g.y, chassis) > 0.5) notes.push({ ok: false, title: 'The gear touches the chassis by the pod', text: 'It reaches past the opening made for this pod. Cut room for it with a window (Inside › Window), or check the gear and the pod\'s axle place (Pod › Drivetrain, Pod › Imported pod).' });
    }
    return lugZ;
  }

  function build(design: Design) {
    bin = [];
    try {
      if (design.raid) return buildRaidDesign(design);
      if (design.onePiece) return buildOnePiece(design);
      if (builtIn(design)) return buildBuiltIn(design);
      const notes: Check[] = [];
      const chassis = buildChassis(design, notes, podFootprint(design));
      const pod = buildPod(design, notes), lugZ = design.pod.imported ? importedPodNotes(design, pod.solid, chassis.solid, notes) : null;
      for (const [name, part] of [['chassis', chassis], ['pod', pod]] as [string, { solid: Manifold }][])
        if (part.solid.status() !== 'NoError' || part.solid.isEmpty() || !(part.solid.volume() > 0.5))
          throw Error(`The ${name} came out empty. One of its sizes leaves nothing to build; undo the last change.`);
      const floating = chassis.extras.find((e) => e.name === 'body plate');
      if (floating && K(floating.solid.intersect(pod.strap ? u3([pod.solid, pod.strap]) : pod.solid)).volume() > 0.5) notes.push({ ok: false, title: 'The body plate runs into the pod', text: 'The pod or its motor stands up into the plate. Move the plate\'s side bands out past the pod, its cross bar ahead of or behind it, or raise the plate on taller mounts.' });
      heightNote(design, [chassis.solid, pod.solid], notes);
      tabNote(design, [chassis.solid, pod.solid], notes);
      drillNote(design, notes);
      boardNotes(design, pod.solid, notes, chassis.swept);
      const bar = pod.spacers.find((e) => e.name === 'axle bar');
      if (bar && K(bar.solid.intersect(chassis.solid)).volume() > 0.3) notes.push({ ok: false, title: 'The axle bar runs into the chassis', text: 'Make the wall round the bearings thinner, or move what stands beside it.' });
      const full = () => buildChassis({ ...design, chassis: { ...design.chassis, features: design.chassis.features.map((f) => (f.type === 'fill' ? { ...f, params: { ...f.params, style: 'closed', areas: null } } : f)) } }, [], podFootprint(design)).solid;
      const springy = springChassis(design, chassis.solid, full, pod.solid, notes);
      if (springy) { chassis.solid = springy.solid; chassis.extras.push(...springy.extras); chassis.top = polysOf(K(springy.solid.project())); }
      const steer = steerChassis(design, chassis.solid, steering(design) ? (springy ? springChassis(design, full(), full, pod.solid, [])!.solid : full()) : chassis.solid, pod.solid, chassis.extras.filter((e) => e.show !== false), notes);
      if (steer) { chassis.solid = steer.solid; chassis.extras.push(...steer.extras); chassis.top = polysOf(K(steer.solid.project())); }
      const said = notes.length;
      const mid = movingCentre(design, chassis.solid, () => (springy && find(design.chassis, 'podSprings')!.params.spFrom === 'below' ? springChassis(design, full(), full, pod.solid, [])!.solid : full()), pod.solid, chassis.extras.filter((e) => e.show !== false && e.name !== 'guide spacer' && !/^pod sp|^pod sl/.test(e.name)).map((e) => e.solid), notes);
      for (const n of notes.slice(said)) if (!n.ok) n.act = /body mount/i.test(n.title) ? { label: 'Move the body mounts out', act: 'centremounts' } : { label: 'Go to Moving centre', act: 'centreopen' };
      if (mid) { chassis.solid = mid.solid; chassis.extras.push(...mid.extras); chassis.split = null; chassis.top = polysOf(K(u3([mid.solid, ...mid.extras.filter((e) => e.show !== false).map((e) => e.solid)]).project())); }
      // The parts of the springs against the chassis and everything else on it.
      const mine = /^(shock (caps|saddles|springs)|pod sleeves|pod springs and screws|spring stops|magnet bridge)$/, base = mid ? u3([mid.solid, ...mid.extras.map((e) => e.solid)]) : chassis.solid, met = new Set<string>();
      for (const e of chassis.extras) if (mine.test(e.name)) for (const [name, s] of [['chassis', base], ...chassis.extras.filter((q) => q.show !== false && !mine.test(q.name) && !/^moving|^lock/.test(q.name)).map((q): [string, Manifold] => [q.name, q.solid]), ...(e.name.startsWith('shock') ? [['pod', pod.solid]] : [])] as [string, Manifold][])
        if (!met.has(e.name + name) && K(e.solid.intersect(s)).volume() > 0.4) { met.add(e.name + name); notes.push({ ok: false, title: `The ${e.name} ${/s$/.test(e.name) ? 'run' : 'runs'} into the ${name}`, text: 'Move what stands there, or give the springs other sizes or places (Experiments).', act: e.name.startsWith('shock') ? { label: 'Go to Shock absorbers', act: 'shocksopen' } : { label: 'Go to Sprung pod', act: 'springsopen' } }); }
      if (springy) springSweep(design, mid ? u3([mid.solid, ...mid.extras.map((e) => e.solid)]) : chassis.solid, chassis.extras.filter((e) => !/^moving|^lock/.test(e.name)), pod.solid, notes);
      recessNote(design, [chassis.solid, pod.solid, ...chassis.extras.filter((e) => e.show !== false && e.name !== 'guide spacer' && e.name !== 'guide arm').map((e) => e.solid)], notes);
      const overlap = K((mid ? u3([chassis.solid, ...mid.extras.map((e) => e.solid)]) : chassis.solid).intersect(pod.solid)).volume();
      notes.push(overlap > 0.5
        ? { ok: false, title: 'Pod and chassis overlap', text: `${overlap.toFixed(1)} mm³ of the pod sits inside the chassis. Widen the pod opening or its gap.` }
        : { ok: true, title: 'Pod fits its opening', text: 'The pod and the chassis do not overlap.' });
      return {
        ...(springy ? { springs: springy.info } : {}),
        ...(steer ? { steer: { max: steering(design)!.stMax } } : {}),
        ...(mid ? { centre: mid.info, flex: mid.flex ? meshOf(mid.flex) : null, poses: mid.poses ? { front: meshOf(mid.poses.front), rear: meshOf(mid.poses.rear), rails: meshOf(mid.poses.rails) } : null } : {}),
        // chassis and pod are for the eye: with the loose parts in their place. These are the parts as they are printed.
        print: { chassis: meshOf(chassis.solid), pod: meshOf(pod.solid) },
        chassis: meshOf(chassis.extras.some((e) => e.show !== false) ? u3([chassis.solid, ...chassis.extras.filter((e) => e.show !== false).map((e) => e.solid)]) : chassis.solid),
        pod: meshOf(u3([pod.solid, ...(pod.strap ? [pod.strap] : []), ...pod.spacers.filter((e) => e.show).map((e) => e.solid)])),
        // Small parts printed on their own, such as a guide plate, and the part they go with.
        extras: [...chassis.extras.map((e) => ({ name: e.name, mesh: meshOf(e.solid), part: 'chassis', show: e.show !== false, ...(e.print ? { print: meshOf(e.print) } : {}), ...(e.own ? { own: true } : {}) })), ...(pod.strap ? [{ name: 'motor strap', mesh: meshOf(pod.strap), part: 'pod' }] : []), ...pod.spacers.map((e) => ({ name: e.name, mesh: meshOf(e.solid), part: 'pod' }))],
        // When the chassis is split for printing: its two parts.
        split: chassis.split ? { front: meshOf(chassis.split.front), rear: meshOf(chassis.split.rear) } : null,
        top: { chassis: chassis.top, pod: pod.top, window: pod.window, areas: chassis.areas, lugZ },
        notes,
      };
    } finally {
      for (const o of bin) try { o.delete(); } catch { /* already freed */ }
      bin = [];
    }
  }

  // Does anything still stand in the room the guide turns in? (Looked at on a flat nose; a sloping one has its own check.)
  function recessNote(d: Design, solids: Manifold[], notes: Check[]) {
    const rec = guideRecess(d);
    if (!rec || rec.ring.some(([x]) => Math.abs(noseLift(d, x)) > 0.05)) return;
    const z0 = d.car.clearance - podRide(d), room = K(K(poly(rec.ring).offset(-0.1, 'Miter')).extrude(holderUp(d) - 0.05 + 5).translate([0, 0, z0 - 5]));
    if (solids.reduce((s, q) => s + K(q.intersect(room)).volume(), 0) > 1.5) notes.push({ ok: false, soft: true, title: 'Something stands in the guide’s recess', text: 'The guide may catch on it as it turns. Make the recess shorter behind the post, or narrower (Features › Guide holder › Guide recess), or move what stands there.' });
  }

  // ------------------------------------------------------------ body against chassis, in 3D

  // Does the body run into the chassis or the pod anywhere? Both are looked at as a field of heights:
  // for every half millimetre across the car, the lowest and highest point each has there. Where the
  // two spans overlap, they are in each other's way. Works on any mesh, closed or not.
  //   body, parts: { positions, indices }, as they stand on the car
  function bodyClash({ body, parts }: { body: TriMesh; parts: TriMesh[] }) {
    const CELL = 0.5, TOL = 0.15;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const m of parts) for (let i = 0; i < m.positions.length; i += 3) {
      x0 = Math.min(x0, m.positions[i]); x1 = Math.max(x1, m.positions[i]);
      y0 = Math.min(y0, m.positions[i + 1]); y1 = Math.max(y1, m.positions[i + 1]);
    }
    if (!(x1 > x0)) return { area: 0, depth: 0, at: null };
    const nx = Math.ceil((x1 - x0) / CELL) + 1, ny = Math.ceil((y1 - y0) / CELL) + 1;
    const span = () => ({ lo: new Float32Array(nx * ny).fill(Infinity), hi: new Float32Array(nx * ny).fill(-Infinity) });
    type Span = ReturnType<typeof span>;
    const put = (f: Span, x: number, y: number, z: number) => {
      const i = Math.round((x - x0) / CELL), j = Math.round((y - y0) / CELL);
      if (i < 0 || j < 0 || i >= nx || j >= ny) return;
      const k = j * nx + i;
      if (z < f.lo[k]) f.lo[k] = z;
      if (z > f.hi[k]) f.hi[k] = z;
    };
    // Every triangle is sampled finely enough that no cell under it is missed.
    const fill = (f: Span, m: TriMesh) => {
      const p = m.positions, t = m.indices;
      for (let q = 0; q < t.length; q += 3) {
        const a = t[q] * 3, b = t[q + 1] * 3, c = t[q + 2] * 3;
        if (Math.max(p[a], p[b], p[c]) < x0 - CELL || Math.min(p[a], p[b], p[c]) > x1 + CELL || Math.max(p[a + 1], p[b + 1], p[c + 1]) < y0 - CELL || Math.min(p[a + 1], p[b + 1], p[c + 1]) > y1 + CELL) continue;
        const ab = Math.hypot(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]), ac = Math.hypot(p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]);
        const n = Math.min(400, Math.max(1, Math.ceil(Math.max(ab, ac) / (CELL * 0.7))));
        for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
          const u = i / n, v = j / n, w = 1 - u - v;
          put(f, w * p[a] + u * p[b] + v * p[c], w * p[a + 1] + u * p[b + 1] + v * p[c + 1], w * p[a + 2] + u * p[b + 2] + v * p[c + 2]);
        }
      }
    };
    const car = span(), shell = span();
    for (const m of parts) fill(car, m);
    fill(shell, body);
    let cells = 0, depth = 0, at: number[] | null = null;
    for (let k = 0; k < nx * ny; k++) {
      if (car.hi[k] === -Infinity || shell.hi[k] === -Infinity) continue;
      const over = Math.min(car.hi[k], shell.hi[k]) - Math.max(car.lo[k], shell.lo[k]);
      if (over <= TOL) continue;
      cells++;
      if (over > depth) { depth = over; at = [x0 + (k % nx) * CELL, y0 + Math.floor(k / nx) * CELL, Math.max(car.lo[k], shell.lo[k])]; }
    }
    return { area: cells * CELL * CELL, depth, at };
  }

  // ---------- wheel inserts
  // One insert as it prints: the back on the bed (z = 0), the face up. The 2D pattern is drawn as seen
  // from the front of the face (y down); in the solid +y is up, so it is turned over on the way in.
  // Ready-made models, unpacked once and kept: { id: Manifold }.
  const models = new Map<string, Manifold>();
  function modelBase(id: string) {
    if (!models.has(id)) {
      const packed = MESHES[id];
      if (!packed) throw Error('This ready-made insert is missing from this copy of the app.');
      const pb = base64ToBytes(packed.p), ib = base64ToBytes(packed.i);
      const q = new Int16Array(pb.buffer, pb.byteOffset, pb.byteLength / 2), idx = new Uint16Array(ib.buffer, ib.byteOffset, ib.byteLength / 2);
      models.set(id, analyser.solidOf({ positions: Float32Array.from(q, (v) => v / STEP), indices: Uint32Array.from(idx) }));
    }
    return models.get(id)!;
  }
  // A ready-made model: the face as drawn, on a back made deeper or shallower, then scaled across to
  // the insert's diameter. Its height is never scaled, so the face keeps its relief.
  function modelSolid(ins: Insert) {
    const b = ins.base, m = modelOf(ins)!, src = modelBase(m.id), { lo, hi } = cutsOf(m);
    const depth = Math.max(b.depth, minDepth(m)), mid = depth - lo - (m.H - hi), k = modelScale(m, b);
    const slab = (z0: number, z1: number) => K(src.intersect(K(K(Manifold.cube([4 * m.R0, 4 * m.R0, z1 - z0], true)).translate([0, 0, (z0 + z1) / 2]))));
    const parts = [slab(-1, lo), K(slab(hi, m.H + 1).translate([0, 0, lo + mid - hi]))];
    // The plain back between them: the model's own cross-section, as long as the depth needs (overlapping both a little).
    if (mid > -0.005) parts.push(ext(K(src.slice((lo + hi) / 2)), mid + 0.02, lo - 0.01));
    let solid = K(u3(parts).scale([k, k, 1]));
    if (b.hole > 0) solid = K(solid.subtract(cylZ(0, 0, -1, depth + 2, b.hole / 2)));
    return solid;
  }
  // The insert and any part printed apart from it (a spinner on pegs): { solid, spinners: [{ solid, print }] },
  // the spinner's solid where it sits on the face, its print lying on the bed.
  function insertParts(ins: Insert): { solid: Manifold; spinners: { solid: Manifold; print: Manifold }[] } {
    if (modelOf(ins)) return { solid: modelSolid(ins), spinners: [] };
    const b = ins.base, R = b.od / 2, stem = b.form === 'stem', back = b.form === 'cup' ? b.skirt : stem ? Math.max(0.3, b.stemLen) : 0, top = back + b.thick;
    const rings = (list: number[][][]) => u2(list.map((r) => poly(r.map(([x, y]) => [x, -y]))));
    let solid = cylZ(0, 0, back, top, R);
    if (b.form === 'cup') solid = u3([solid, K(cylZ(0, 0, 0, back + 0.01, R).subtract(cylZ(0, 0, -1, back + 1, Math.max(0.1, R - b.wall))))]);
    // A spider stands on its stem, which goes into the wheel's centre bore.
    if (stem) solid = u3([solid, cylZ(0, 0, 0, back + 0.01, Math.max(0.3, b.stemD / 2))]);
    // The face: flush with the outer ring, or sunk `sink` below it inside the ring.
    const sink = Math.min(Math.max(0, b.sink), b.thick - 0.4), face = top - sink, inner = Math.max(0.1, R - b.lip);
    if (sink > 0.001) solid = K(solid.subtract(cylZ(0, 0, face, top + 1, Math.max(0.05, R - b.lip))));
    // The face's form, inside the outer ring: a round hollow (dish), a cone falling to the centre, or a dome rising.
    const form = b.faceForm ?? 'round', dish = form === 'dome' ? Math.max(0, b.dish) : Math.min(b.dish, b.thick - sink - 0.4);
    let low = 0, high = 0; // how far the face lies below, or rises above, its plane at the centre
    if (dish > 0.01 && form === 'round') {
      const Rs = (inner * inner + dish * dish) / (2 * dish);
      solid = K(solid.subtract(K(K(Manifold.sphere(Rs, 192)).translate([0, 0, face - dish + Rs]))));
      low = dish;
    } else if (dish > 0.01 && form === 'cone') {
      solid = K(solid.subtract(K(K(Manifold.cylinder(dish + 1, 0, (inner * (dish + 1)) / dish, 128)).translate([0, 0, face - dish]))));
      low = dish;
    } else if (dish > 0.01 && form === 'dome') {
      const Rs = (inner * inner + dish * dish) / (2 * dish);
      solid = u3([solid, K(K(K(Manifold.sphere(Rs, 192)).translate([0, 0, face + dish - Rs])).intersect(cylZ(0, 0, face - 0.01, face + dish + 1, inner)))]);
      high = dish;
    }
    // An edge wall standing up round the face.
    const rimUp = Math.max(0, b.rimUp ?? 0);
    if (rimUp > 0.01) solid = u3([solid, K(cylZ(0, 0, top - 0.01, top + rimUp, R).subtract(cylZ(0, 0, top - 1, top + rimUp + 1, Math.max(0.05, R - Math.max(0.2, b.lip)))))]);
    // The raised centre: turned about the axle, from just under the face (and the dish) up, before the layers,
    // so they work on it too: a nut raised on it, the gaps between spokes cut into it.
    const hub = hubProfile(b);
    if (hub) {
      const z0 = face - low - 0.02, base = face + high;
      const outline = [[0, z0], [hub.r, z0], ...hub.pts.map(([r, h]) => [r, base + h])];
      solid = u3([solid, K(Manifold.revolve(poly(outline), 96))]);
    }
    // The layers, in order: each is cut through, sunk into the face or raised from it, following its shape.
    const H = top + 10 + rimUp + high + (hub ? hub.up : 0), apart: { L: BoltsLayer; rings: number[][][] }[] = [];
    for (const L of ins.layers) {
      const sh = layerShape(L, R);
      // (Only a spinner that prints apart is.)
      if (sh.apart) apart.push({ L: L as BoltsLayer, rings: sh.apart });
      if (!sh.add.length) continue;
      let area = rings(sh.add);
      if (sh.sub.length) area = K(area.subtract(rings(sh.sub)));
      // Rounded corners: in and out again by the radius, which rounds every corner of the area.
      // (Not every kind of layer has a rounding: undefined then, which is never above 0.01.)
      if ((L as SpokesLayer).round > 0.01) area = K(K(area.offset(-(L as SpokesLayer).round, 'Round', 2, 48)).offset((L as SpokesLayer).round, 'Round', 2, 48));
      if (area.area() <= EPS) continue;
      const column = ext(area, H + 2, -1);
      if (L.mode === 'cut') solid = K(solid.subtract(column));
      else if (L.mode === 'recess') {
        // The top `h` of the face: the solid less itself moved down.
        const skin = K(solid.subtract(K(solid.translate([0, 0, -L.h]))));
        solid = K(solid.subtract(K(skin.intersect(column))));
      } else {
        const shell = K(K(solid.translate([0, 0, L.h])).subtract(solid));
        solid = u3([solid, K(shell.intersect(column))]);
        // Wheel nuts: the end of each stud stands studH higher still, out of its nut.
        if (sh.top?.length && (L as NutsLayer).studH > 0.01) {
          const up = K(K(solid.translate([0, 0, (L as NutsLayer).studH])).subtract(solid));
          solid = u3([solid, K(up.intersect(ext(rings(sh.top), H + 2, -1)))]);
        }
      }
      // Twisted blades: the top of each spoke falls by `twist` across its width, from its trailing edge to its
      // leading one, between the hub and the rim.
      if (L.type === 'spokes' && L.twist > 0.01 && L.count > 0 && !L.crossed) {
        const n = Math.round(L.count), W = Math.max(L.wHub, L.wRim) * 1.6 + 0.4, zt = face + high + (L.mode === 'raise' ? L.h : 0) + 0.02;
        const g = L.split > 0 ? L.split / 2 / ((L.hub + L.rim) / 2) : 0, wedges: Manifold[] = [];
        for (let i = 0; i < n; i++) for (const off of g ? [-g, g] : [0]) {
          // Each wedge keeps to its own blade's share of the circle, so that it never reaches the next blade.
          const a = (i / n) * Math.PI * 2 - Math.PI / 2 + off, x0 = Math.max(0.05, L.hub - 0.05), x1 = L.rim + 0.05, pts: Vec3[] = [], share = Math.PI / (n * (g ? 2 : 1));
          for (const x of [x0, x1]) { const h = Math.min(W / 2, x * Math.sin(share) * 0.98); pts.push([x, -h, zt], [x, h, zt - L.twist], [x, h, zt + 3], [x, -h, zt + 3]); }
          wedges.push(K(K(Manifold.hull(pts)).rotate([0, 0, (-a * 180) / Math.PI])));
        }
        solid = K(solid.subtract(K(u3(wedges).intersect(ext(rings(sh.sub), H + 4, -1)))));
      }
    }
    // A spider: the ring beyond the spokes is taken away, so that only the spokes reach out.
    if (stem) {
      const reachOut = Math.max(0, ...ins.layers.filter((l): l is SpokesLayer => l.type === 'spokes' && l.mode === 'cut' && l.count > 0).map((l) => l.rim));
      if (reachOut > 0) solid = K(solid.subtract(K(cylZ(0, 0, -1, H, R + 1).subtract(cylZ(0, 0, -2, H + 1, reachOut)))));
    }
    // Spinners printed apart: each a part of its own, as high as its layer, on two pegs that go into holes in the face.
    const spinners: { solid: Manifold; print: Manifold }[] = [];
    for (const { L, rings: rs } of apart) {
      const flat = rings(rs), th = Math.max(0.2, L.h), sit = face + high + (hub ? hub.up : 0);
      let part = ext(flat, th, 0);
      const pegs = spinnerPegs(L).map(([x, y]) => [x, -y]);
      part = u3([part, ...pegs.map(([x, y]) => cylZ(x, y, -L.pegLen, 0.01, L.pegD / 2))]);
      if (b.hole > 0) part = K(part.subtract(cylZ(0, 0, -L.pegLen - 1, th + 1, b.hole / 2)));
      for (const [x, y] of pegs) solid = K(solid.subtract(cylZ(x, y, sit - L.pegLen - 0.2, sit + 1, L.pegD / 2 + 0.06)));
      // In place for the views; for printing, upside down on its flat top with the pegs up.
      spinners.push({ solid: K(part.translate([0, 0, sit])), print: K(K(part.rotate([180, 0, 0])).translate([0, 0, th])) });
    }
    if (b.hole > 0) solid = K(solid.subtract(cylZ(0, 0, -1, H, b.hole / 2)));
    return { solid, spinners };
  }
  // Faces down: turned over and back onto the bed. Only sensible for a flat face.
  const placed = (solid: Manifold, faceDown: boolean) => {
    if (!faceDown) return solid;
    const t = K(solid.rotate([180, 0, 0]));
    return K(t.translate([0, 0, -t.boundingBox().min[2]]));
  };
  const pieceCount = (solid: Manifold) => solid.decompose().map(K).filter((p) => p.volume() > 0.05).length;
  // One insert, for the views: its mesh, size and pieces, the notes, and its outline from the front.
  function insert(args: { insert: Insert; nozzle: number; axleD: number }) {
    bin = [];
    try {
      const ins = args.insert, parts = insertParts(ins), solid = parts.solid;
      if (solid.status() !== 'NoError' || solid.isEmpty()) throw Error('The insert could not be built. Check the sizes of its layers.');
      const pieces = pieceCount(solid), shown = parts.spinners.length ? u3([solid, ...parts.spinners.map((x) => x.solid)]) : solid, bb = shown.boundingBox();
      const notes = insertChecks(ins, { nozzle: args.nozzle, axleD: args.axleD });
      if (pieces > 1) notes.push({ ok: false, title: 'The insert falls apart', text: `The pattern cuts it into ${pieces} loose pieces. Make sure every spoke or bar reaches both the hub and the rim.` });
      return {
        mesh: meshOf(shown), volume: solid.volume() + parts.spinners.reduce((v, x) => v + x.solid.volume(), 0), pieces, notes,
        size: [bb.max[0] - bb.min[0], bb.max[1] - bb.min[1], bb.max[2] - bb.min[2]],
        top: polysOf(K(solid.project())).map((ring) => ring.map(([x, y]) => [x, -y])),
      };
    } finally {
      for (const o of bin) try { o.delete(); } catch { /* already freed */ }
      bin = [];
    }
  }
  // The set to print: two rear and two front inserts on one plate. A pattern that bends one way is
  // mirrored for the left-hand wheels, so both sides of the car turn the same way.
  function insertSet(design: Design) {
    bin = [];
    try {
      const list: { ins: Insert; solid: Manifold }[] = [], loose: Manifold[] = [];
      for (const which of ['rear', 'front']) {
        const ins = insertOf(design, which), { solid, spinners } = insertParts(ins), flip = mirrored(ins);
        list.push({ ins, solid }, { ins, solid: flip ? K(solid.mirror([1, 0, 0])) : solid });
        for (const sp of spinners) loose.push(sp.print, flip ? K(sp.print.mirror([1, 0, 0])) : sp.print);
      }
      const gap = Math.max(...list.map((p) => p.ins.base.od)) + 4;
      const all = u3(list.map(({ ins, solid }, i) => K(placed(solid, ins.faceDown).translate([(i % 2) * gap, Math.floor(i / 2) * gap, 0]))));
      if (all.status() !== 'NoError' || all.isEmpty()) throw Error('The inserts could not be built.');
      // Spinners printed apart: on a plate of their own, in a row.
      let spin: { mesh: ReturnType<typeof meshOf>; pieces: number } | null = null;
      if (loose.length) {
        const step = Math.max(...loose.map((q) => { const bb = q.boundingBox(); return Math.max(bb.max[0] - bb.min[0], bb.max[1] - bb.min[1]); })) + 3;
        const plate = u3(loose.map((q, i) => K(q.translate([i * step, 0, 0]))));
        spin = { mesh: meshOf(plate), pieces: pieceCount(plate) };
      }
      return { mesh: meshOf(all), pieces: pieceCount(all), volume: all.volume(), spinners: spin };
    } finally {
      for (const o of bin) try { o.delete(); } catch { /* already freed */ }
      bin = [];
    }
  }
  // A calibration ring: plain discs round the middle size you set, numbered from the smallest.
  // The one that presses in firmly and stays is the size to print.
  function insertRing(args: { ring: Parameters<typeof ringSizes>[0]; insert: Insert }) {
    bin = [];
    try {
      const sizes = ringSizes(args.ring), t = Math.min(1.2, args.insert.base.thick), gap = Math.max(...sizes) + 3;
      const parts = sizes.map((d, i) => {
        const x = i * gap;
        return u3([cylZ(x, 0, 0, t, d / 2), ...digit(i + 1, x - 0.9, -1.6, t, 1.8, 3.2, 0.5, 0.4)]);
      });
      const all = u3(parts);
      return { mesh: meshOf(all), sizes, pieces: sizes.length };
    } finally {
      for (const o of bin) try { o.delete(); } catch { /* already freed */ }
      bin = [];
    }
  }

  // ---------- rear wings
  // A wing with anything that came with 0.21 is built by wing-solids.ts; the plain ones here, as they always were.
  const solids = createWingSolids(wasm, { K, poly, box, cylZ, u3, meshOf, pieceCount });
  // Built as it stands on the car: x along the car, y across it, z up from the body's surface under the
  // wing's leading edge. A side-view outline (x, z) is pushed across the car from y0 for `len`.
  const across = (cs: CrossSection, y0: number, len: number) => (len <= EPS || cs.area() <= EPS ? none3() : K(K(cs.extrude(len)).transform([1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, y0, 0, 1])));
  const side2 = (pts: Point[]) => poly(pts);
  // The wing in its parts: the wing with its flap, Gurney flap and endplates; and the legs with their pins.
  function wingParts(w: Wing) {
    const sd = wingSide(w), half = w.span / 2, T = w.plateT;
    // The wing reaches `tip` into each endplate: just touching when they are one piece, half the plate's
    // thickness into a pocket when the endplates print apart.
    const tip = w.printAs === 'parts' ? T / 2 : 0.01;
    const blade = [across(side2(sd.main.pts), -half - tip, w.span + 2 * tip)];
    if (sd.flap) blade.push(across(side2(sd.flap.pts), -half - tip, w.span + 2 * tip));
    if (sd.gurney) blade.push(across(side2(sd.gurney), -half - tip, w.span + 2 * tip));
    const plates = [1, -1].map((s) => across(side2(sd.plate), s > 0 ? half : -half - T, T));
    const wing = [...blade, ...plates];
    const legs: Manifold[] = [], fx = sd.leg.foot[0];
    for (const y of legYs(w)) {
      legs.push(across(side2(sd.leg.outline), y - w.legW / 2, w.legW));
      // Pins down through the body's wall, from inside the leg's foot.
      for (const p of pinsOf(w, sd)) legs.push(cylZ(p.x, y, p.z - p.below, p.z + 0.6, w.pinD / 2));
      // A collar that sits on the body (melted pins), or a flat foot for the glue: 0.4 mm on the surface.
      if ((w.fix === 'melt' && w.collar) || w.fix === 'glue') {
        const h = w.legD / 2 + (w.fix === 'glue' ? 0.6 : 0.5), a = fx - h, b = fx + h;
        legs.push(across(side2([[a, deckZ(w, a)], [b, deckZ(w, b)], [b, deckZ(w, b) + 0.4], [a, deckZ(w, a) + 0.4]]), y - w.legW / 2 - 0.5, w.legW + 1));
      }
    }
    return { sd, wing: u3(wing), blade: u3(blade), plates, legs: u3(legs) };
  }
  const freeBin = () => { for (const o of bin) try { o.delete(); } catch { /* already freed */ } bin = []; };
  // The wing as it stands on the car, for the views: its mesh, weight, pieces, notes and side outline.
  function wing(args: { wing: Wing; nozzle: number; maxWidth: number; ground?: Ground | null }) {
    bin = [];
    try {
      if (args.ground || !isPlain(args.wing)) return solids.stand(args.wing, args.ground ?? null, wingChecks(args.wing, { nozzle: args.nozzle, maxWidth: args.maxWidth, onBody: !!args.ground }));
      const w = args.wing, { wing: top, legs } = wingParts(w), all = u3([top, legs]);
      if (all.status() !== 'NoError' || all.isEmpty()) throw Error('The wing could not be built. Check its sizes.');
      const pieces = pieceCount(all), legVolume = legs.volume(), notes = wingChecks(w, { nozzle: args.nozzle, maxWidth: args.maxWidth });
      if (pieces > 1) notes.push({ ok: false, title: 'The legs do not reach the wing', text: 'Some part stands on its own. Move where the legs hold the wing, or the legs themselves.' });
      const sideView = K(K(all.rotate([90, 0, 0])).project());
      return { mesh: meshOf(all), volume: all.volume(), legVolume, pieces, notes, side: polysOf(sideView).map((r) => r.map(([x, y]) => [x, y])) };
    } finally { freeBin(); }
  }
  // The wing laid out to print. In one piece it lies upside down, the top of the wing towards the bed.
  // As a kit the legs come apart: they lie on their side, and the wing has sockets they fit into.
  function wingPrint(args: { wing: Wing; ground?: Ground | null; test?: boolean }): { mesh: ReturnType<typeof meshOf>; pieces: number; files?: { name: string; mesh: ReturnType<typeof meshOf> }[] } {
    bin = [];
    try {
      if (args.ground || args.test || !isPlain(args.wing)) return solids.print(args.wing, args.ground ?? null, !!args.test);
      const w = args.wing, { wing: top, legs } = wingParts(w);
      const flip = (solid: Manifold) => { const t = K(solid.rotate([180, 0, 0])); return K(t.translate([0, 0, -t.boundingBox().min[2]])); };
      if (w.printAs === 'one') {
        const one = flip(u3([top, legs]));
        return { mesh: meshOf(one), pieces: pieceCount(one) };
      }
      // Sockets: the legs, 0.1 mm larger all round, cut out of the wing where they meet it.
      const { blade, plates } = wingParts(w), sd = wingSide(w), grown = K(side2(sd.leg.outline).offset(0.1, 'Miter'));
      const sockets = u3(legYs(w).map((y) => across(grown, y - w.legW / 2 - 0.1, w.legW + 0.2)));
      let wingOnly: Manifold, parts: Manifold[];
      if (w.printAs === 'parts' && w.flat !== 'none') {
        // All apart with a flat side: each element is turned level and laid on its flat side (the Gurney flap
        // goes with the last element), so that it prints flat on the bed.
        const half = w.span / 2, tip = w.plateT / 2;
        const el = (pts: Point[]) => across(side2(pts), -half - tip, w.span + 2 * tip);
        const gur = sd.gurney ? el(sd.gurney) : null;
        const elems = [[u3([el(sd.main.pts), ...(gur && !sd.flap ? [gur] : [])]), w.angle], ...(sd.flap ? [[u3([el(sd.flap.pts), ...(gur ? [gur] : [])]), w.angle2]] : [])] as [Manifold, number][];
        let y = 0;
        parts = elems.map(([solid, angle]) => {
          let s = K(K(solid.subtract(sockets)).rotate([0, angle, 0]));
          if (w.flat === 'top') s = K(s.rotate([180, 0, 0]));
          const b = s.boundingBox(), out = K(s.translate([-b.min[0], y - b.min[1], -b.min[2]]));
          y += b.max[1] - b.min[1] + 3;
          return out;
        });
        wingOnly = u3(parts);
      } else {
        wingOnly = flip(K((w.printAs === 'parts' ? blade : top).subtract(sockets)));
        parts = [wingOnly];
      }
      const bb = wingOnly.boundingBox();
      // All apart: each endplate lies flat, with a pocket the wing's end fits into (0.1 mm larger all round).
      if (w.printAs === 'parts') {
        const ends = [side2(sd.main.pts), ...(sd.flap ? [side2(sd.flap.pts)] : []), ...(sd.gurney ? [side2(sd.gurney)] : [])];
        const pocket = K(u2(ends).offset(0.1, 'Miter')), T = w.plateT, half = w.span / 2;
        plates.forEach((plate, i) => {
          const s = i === 0 ? 1 : -1, cut = across(pocket, s > 0 ? half - 0.1 : -half - T / 2 - 0.05, T / 2 + 0.15);
          // On its outer face: the pocket faces up.
          const lay = K(K(plate.subtract(cut)).rotate([s > 0 ? -90 : 90, 0, 0])), lb = lay.boundingBox();
          parts.push(K(lay.translate([bb.max[0] + 3 - lb.min[0] + i * (lb.max[0] - lb.min[0] + 3), bb.min[1] - lb.min[1], -lb.min[2]])));
        });
      }
      // Each leg on its side, in a row behind the wing.
      legs.decompose().map(K).forEach((leg, i) => {
        const lay = K(leg.rotate([90, 0, 0])), lb = lay.boundingBox();
        parts.push(K(lay.translate([bb.min[0] - lb.min[0] + i * (lb.max[0] - lb.min[0] + 3), bb.max[1] + 3 - lb.min[1], -lb.min[2]])));
      });
      const all = u3(parts);
      return { mesh: meshOf(all), pieces: pieceCount(all) };
    } finally { freeBin(); }
  }
  // A drilling template: a thin strip with a hole for every pin, to lay on the body and drill through,
  // with a notch on the car's centre line at the front edge.
  function wingTemplate(args: { wing: Wing; ground?: Ground | null }) {
    bin = [];
    try {
      if (args.ground || !isPlain(args.wing)) return solids.template(args.wing, args.ground ?? null);
      const w = args.wing, sd = wingSide(w), pins = pinsOf(w, sd), ys = legYs(w), t = 0.8;
      // With no pins (glued), the template marks where each leg's foot goes instead: one small hole each.
      const xs = pins.length ? pins.map((p) => p.x) : [sd.leg.foot[0]], x0 = Math.min(...xs) - 4, x1 = Math.max(...xs) + 4, y0 = Math.min(...ys, -w.py) - 5, y1 = Math.max(...ys, -w.py) + 5;
      const cut: Manifold[] = [];
      for (const y of ys) for (const x of xs) cut.push(cylZ(x, y, -1, t + 1, pins.length ? (w.pinD + 0.15) / 2 : 0.4));
      const notch = K(K(poly([[0, -0.8], [1.4, 0], [0, 0.8]]).extrude(t + 2)).translate([x0 - 0.01, -w.py, -1]));
      const strip = K(box(x0, y0, 0, x1, y1, t).subtract(u3([...cut, notch])));
      return { mesh: meshOf(strip), size: [x1 - x0, y1 - y0] };
    } finally { freeBin(); }
  }

  return { inspectClearance: createClearanceInspector(wasm), build, coupon, fitPiece, trace, bodyClash, setMesh, dropMesh, insert, insertSet, insertRing, wing, wingPrint, wingTemplate, analyse: (mesh: TriMesh) => analyser.analyse(mesh) };
}
