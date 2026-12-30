// The recess the guide turns in, and the fix for each group of upright holes.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, newRaidDesign, find, checks, cleanDesign, encodeProject, decodeProject, fileVersion, fixFor, podLayout, type Check, type Design, type HoleGroup } from '../src/model.ts';
import { guideRecess, guideSeat, recessFor, fitRecess, setHeight, holderThick } from '../src/rally.ts';
import { anvilChassis } from '../src/anvil.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
type Tri = { positions: ArrayLike<number>; indices: ArrayLike<number> };
type Built = { print: { chassis: Tri; pod: Tri | null }; extras: { name: string; mesh: Tri }[]; notes: Check[] };
const build = (d: Design) => engine.build(d) as unknown as Built;
const solidOf = (m: Tri) => new wasm.Manifold(new wasm.Mesh({ numProp: 3, vertProperties: Float32Array.from(m.positions as number[]), triVerts: Uint32Array.from(m.indices as number[]) }));
const low = (scale = '1/32', holds = 'boss') => { const d = newDesign(scale as '1/32'); d.car.clearance = 0.75; Object.assign(find(d.chassis, 'guide')!.params, { holds }); return d; };
const guide = (d: Design) => find(d.chassis, 'guide')!.params;
const bad = (d: Design, b = build(d)) => [...b.notes, ...checks(d)].filter((n) => !n.ok).map((n) => n.title);
// The lowest plastic over a place, and the highest: a thin rod down through it.
const at = (m: Tri, x: number, y: number) => { const q = solidOf(m).intersect(wasm.Manifold.cylinder(60, 0.05, 0.05, 8, true).translate([x, y, 0])).boundingBox(); return [q.min[2], q.max[2]]; };
// How wide an upright hole is at a height.
const hole = (m: Tri, x: number, y: number, z: number) => { const r = 6, s = solidOf(m).slice(z).intersect(wasm.CrossSection.circle(r, 64).translate([x, y])), holes = wasm.CrossSection.circle(r, 64).translate([x, y]).subtract(s).decompose().filter((q) => { const b = q.bounds(); return b.min[0] < x && b.max[0] > x && b.min[1] < y && b.max[1] > y; }); return holes.length ? holes[0].bounds().max[1] - holes[0].bounds().min[1] : 0; };

test('a guide that is thicker than the clearance is named, and Fit it puts it right', () => {
  for (const scale of ['1/32', '1/24', '1/43']) {
    const d = low(scale);
    assert.ok(bad(d).some((n) => /guide lifts the nose/.test(n)), scale);
    fitRecess(d);
    assert.equal(guide(d).recDeep, 1.1);
    assert.equal(guide(d).recUp, 1.1);
    assert.ok(Math.abs(guideSeat(d)!.gap) < 0.11);
    assert.deepEqual(bad(d).filter((n) => /guide|piece/i.test(n)), [], scale);
  }
  const high = newDesign('1/32');
  assert.equal(recessFor(high), 0, 'a car that stands high enough needs none');
});

test('the recess is where it is asked, as deep as asked, with the plastic on top', () => {
  const d = low(); fitRecess(d);
  const p = guide(d), z0 = d.car.clearance, t = find(d.chassis, 'outline')!.params.thickness, m = build(d).print.chassis;
  const [lo, hi] = at(m, p.along + 1, 4.4);
  assert.ok(Math.abs(lo - (z0 + 1.1)) < 0.01 && Math.abs(hi - (z0 + t + 1.1)) < 0.01, `${lo} ${hi}`);
  assert.ok(Math.abs(at(m, p.along + p.recBack + 3.5, 0)[0] - z0) < 0.01, 'behind it the underside is flat');
  const b = solidOf(m).boundingBox();
  assert.ok(Math.abs(b.min[2] - z0) < 0.01);
});

test('its outline is the turned guide, and nothing more', () => {
  const d = low(); fitRecess(d);
  const p = guide(d), inside = (x: number, y: number) => { const r = guideRecess(d)!.ring; let k = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) k = !k; return k; };
  for (const turn of [0, 25, 40, 90]) {
    p.recTurn = turn;
    for (let x = -16; x <= 16; x += 0.7) for (let y = -16; y <= 16; y += 0.7) {
      let want = false, near = false;
      for (let a = -turn; a <= turn; a += 0.25) {
        const q = (a * Math.PI) / 180, u = x * Math.cos(q) + y * Math.sin(q), v = -x * Math.sin(q) + y * Math.cos(q), m = Math.min(u + p.recFront, p.recBack - u, p.recW / 2 - Math.abs(v));
        if (m > 0) want = true;
        if (m > -0.12) near = true;
      }
      const got = inside(p.along + x, p.side + y);
      if (got) assert.ok(near, `${turn}: ${x} ${y} is cut and need not be`);
      if (want && !got) { const r = Math.hypot(x, y); assert.ok(inside(p.along + (x * (r - 0.12)) / r, p.side + (y * (r - 0.12)) / r), `${turn}: ${x} ${y} is not cut`); }
    }
  }
});

test('every way of holding the guide takes a recess, in one piece', () => {
  for (const holds of ['boss', 'tongue', 'arm', 'plate']) {
    const d = low('1/24', holds); find(d.chassis, 'fill')!.params.style = 'closed'; fitRecess(d);
    const without = structuredClone(d); guide(without).recDeep = 0;
    const b = build(d), b0 = build(without), part = (q: Built) => (holds === 'arm' ? q.extras.find((e) => e.name === 'guide arm')!.mesh : q.print.chassis);
    assert.equal(solidOf(b.print.chassis).decompose().length, solidOf(b0.print.chassis).decompose().length, holds);
    assert.equal(solidOf(part(b)).decompose().length, 1, holds);
    const x = guide(d).along + 5.5, was = at(part(b0), x, 3.2)[0], now = at(part(b), x, 3.2)[0];
    assert.ok(Math.abs(now - was - guideRecess(d)!.deep) < 0.02, `${holds}: ${was} to ${now}`);
  }
});

test('the plate is never cut through, and Final check says when the recess stops', () => {
  const d = low(); Object.assign(guide(d), { recDeep: 6 });
  assert.ok(Math.abs(guideRecess(d)!.left - 0.4) < 1e-9);
  assert.ok(bad(d).includes('The guide recess is deeper than the plate allows'));
  Object.assign(guide(d), { recDeep: 0.9 });
  assert.ok(bad(d).includes('There is little plate over the guide recess'));
  assert.equal(holderThick(d), 1.5);
});

test('setting the height takes the recess along, and back again', () => {
  const from = low(); fitRecess(from);
  const d = structuredClone(from);
  setHeight(d, from, { clearance: 1.2 }, true);
  assert.equal(guide(d).recDeep, 0.6);
  setHeight(d, from, { clearance: 0.75 }, true);
  assert.deepEqual(guide(d), guide(from));
});

test('each group of holes has its own fix', () => {
  const d0 = newDesign('1/32'), where = (d: Design): Record<string, [number, number, number]> => { const a = find(d.chassis, 'frontAxle')!.params, z = d.car.clearance; return {
    axle: [a.along, a.spread / 2, z + 0.7], guide: [guide(d).along, 0, z + 0.7], pod: [...(podLayout(d).points[0] as [number, number]), z + 0.7], body: [find(d.chassis, 'bodyMounts')!.params.posts[0].along, 0, z + 1.4] }; };
  const size = { axle: find(d0.chassis, 'frontAxle')!.params.grub, guide: guide(d0).hole, pod: find(d0.chassis, 'podMounts')!.params.hole, body: find(d0.chassis, 'bodyMounts')!.params.hole } as Record<string, number>;
  const read = (d: Design) => { const m = build(d).print.chassis; return Object.fromEntries(Object.entries(where(d)).map(([k, [x, y, z]]) => [k, hole(m, x, y, z)])); };
  for (const one of [null, 'axle', 'guide', 'pod', 'body'] as (HoleGroup | null)[]) for (const v of [0, 0.4]) {
    const d = newDesign('1/32'); if (one) d.printer.fixes = { [one]: v };
    const got = read(d);
    for (const k of Object.keys(size)) assert.ok(Math.abs(got[k] - size[k] - (k === one ? v : 0.2)) < 0.03, `${one} ${v}: ${k} is ${got[k]}`);
  }
  assert.equal(fixFor(d0, 'pod'), 0.2);
});

test('grub screws with nothing to grip are named', () => {
  const d = newDesign('1/32'), named = () => checks(d).some((n) => !n.ok && /grub screws have little to grip/.test(n.title));
  assert.ok(!named());
  d.printer.holeFix = 0.5; assert.ok(named());
  d.printer.fixes = { axle: 0.1 }; assert.ok(!named());
});

test('files keep both, older versions of Frame refuse them, and Anvil gets a finished model', () => {
  const plain = newDesign('1/32'), a = low(), b = newDesign('1/32'), r = newRaidDesign('raid94' as never);
  fitRecess(a); b.printer.fixes = { axle: 0, body: 0.35 };
  assert.ok(fileVersion(plain) < 4);
  assert.equal(fileVersion(r), 6);
  for (const d of [a, b]) {
    assert.equal(fileVersion(d), 7);
    const back = decodeProject(encodeProject(d)) as Design;
    assert.deepEqual(back.printer, d.printer);
    assert.deepEqual(guide(back), guide(d));
    assert.equal((anvilChassis(d, engine.build(d) as never) as unknown as { chassis: { frame?: unknown } }).chassis.frame, undefined);
  }
  const wild = cleanDesign({ ...JSON.parse(JSON.stringify(b)), printer: { ...b.printer, fixes: { axle: 99, pod: 'x', nope: 1 } } });
  assert.deepEqual(wild.printer.fixes, { axle: 1 });
  assert.equal(cleanDesign({ printer: { fixes: {} } }).printer.fixes, undefined);
});

// ---- what the review found
const P = (d: Design, type: string) => find(d.chassis, type as 'guide')!.params as unknown as Record<string, unknown>;

test('the spacer leaves the braid its room too', () => {
  const from = low(); guide(from).recBraid = 0.5; fitRecess(from);
  const d = structuredClone(from);
  setHeight(d, from, { clearance: 1 }, true);
  assert.equal(guide(d).spacerH, 0);
  assert.ok(guideSeat(d)!.gap > -0.05);
});

test('a sunk cut-out over the recess is named, and a mount without height keeps its hole', () => {
  const d = low(); P(d, 'fill').style = 'closed'; Object.assign(guide(d), { recDeep: 0.8 });
  const x = guide(d).along, q = cleanDesign({ ...JSON.parse(JSON.stringify(d)), chassis: { features: [...JSON.parse(JSON.stringify(d.chassis.features)), { type: 'cutout', enabled: true, params: { points: [[x + 5, 0], [x + 5, 2], [x + 8, 2], [x + 8, 0]], sink: 1, round: 0, mirror: false } }] } });
  assert.ok(bad(q).includes('The guide recess comes through a thin part of the plate'));
  const m = low(); fitRecess(m); guide(m).recUp = 2;
  const post = find(m.chassis, 'bodyMounts')!.params.posts[0]; Object.assign(post, { along: guide(m).along + 9, side: 0, h: 0 });
  assert.equal(at(build(m).print.chassis, post.along, 0)[0], Infinity, 'open all the way');
});

test('the plate round an arm gets the same recess as the arm, or Final check says it cannot', () => {
  const d = low('1/32', 'arm'); d.car.clearance = 0.5; fitRecess(d);
  assert.ok(guideRecess(d)!.deep <= find(d.chassis, 'outline')!.params.thickness - 0.4 + 1e-9);
  assert.ok(bad(d).includes('The guide recess is deeper than the plate allows'));
});

test('a hole made for an M2 screw is not taken for a smaller one', () => {
  const d = newDesign('1/32'), named = () => checks(d).some((n) => !n.ok && /grub screws have little to grip/.test(n.title));
  for (const [hole, fix, want] of [[1.3, 0.2, false], [1.5, 0.25, false], [1.6, 0.25, false], [1.8, 0.25, false], [1.9, 0.2, false], [1.6, 0.5, true], [1.5, 0.6, true]] as const) {
    P(d, 'frontAxle').grub = hole; d.printer.holeFix = fix;
    assert.equal(named(), want, `${hole} + ${fix}`);
  }
});

test('a nose that is bent up over the recess is named', () => {
  const d = low(), k = find(d.chassis, 'kickfront')!; k.enabled = true; Object.assign(k.params, { fold: -8, angle: 5 });
  fitRecess(d);
  assert.ok(guide(d).recDeep > 0);
  assert.ok(bad(d).includes('The guide recess is too shallow where the nose slopes'));
});

test('the twisting centre and a low boss on a tongue leave the recess and the gap open', () => {
  const d = low('1/24'), c = find(d.chassis, 'centre')!; c.enabled = true; Object.assign(c.params, { cKind: 'twist' }); fitRecess(d);
  assert.ok(!bad(d).includes('Something stands in the guide’s recess'));
  const t = low('1/32', 'tongue'); Object.assign(guide(t), { recDeep: 0.6, recUp: 3, bossH: 1 });
  const y = guide(t).tongueW / 2 + guide(t).tongueGap / 2;
  assert.equal(at(build(t).print.chassis, guide(t).along + 2, y)[0], Infinity, 'the gap is open');
});

test('after Fit it nothing is left in the guide’s room at any scale, and a screw head beside the guide stays sunk', () => {
  for (const scale of ['1/32', '1/24', '1/43']) { const d = low(scale); fitRecess(d); assert.ok(!bad(d).some((n) => /stands in the guide|too thin/.test(n)), scale); }
  const d = low(); fitRecess(d);
  const post = find(d.chassis, 'bodyMounts')!.params, m = build(d).print.chassis;
  assert.ok(Math.abs(at(m, post.posts[0].along, post.recessD / 2 - 0.3)[0] - (d.car.clearance + 1.1 + post.recessDepth)) < 0.02);
});
