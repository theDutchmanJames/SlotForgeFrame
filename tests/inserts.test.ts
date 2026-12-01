// Wheel inserts: the pattern layers, the solids the engine makes of them, the checks, and keeping them.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, cleanDesign, encodeProject, decodeProject, cleanPart } from '../src/model.ts';
import { PRESETS, presetFor, newLayer, layerShape, insertChecks, directional, cleanInsert, fitToSegment, insertOf, LAYER_TYPES } from '../src/inserts.ts';
import { cleanItem } from '../src/library-core.ts';
import type { Check, Scale } from '../src/model.ts';
// newLayer hands back any kind of layer; the tests name the kind they asked for.
import type { HolesLayer, Insert, Layer, NutsLayer, Pattern, RingLayer, SpokesLayer } from '../src/inserts.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
const bad = (notes: Check[]) => notes.filter((n) => !n.ok && !n.soft).map((n) => n.title);
// Most tests hand over a bare pattern, leaving the print flags (faceDown, mirror) to their defaults.
type Loose = Pattern & Partial<Insert>;
const build = (ins: Loose) => engine.insert({ insert: ins as Insert, nozzle: 0.4, axleD: 2.38 });
const withPreset = (name: string, base = newDesign().inserts.rear.base) => ({ ...presetFor(name, base), faceDown: false, mirror: true });

test('a new design has a rear and a front insert, the same, sized for its scale', () => {
  for (const scale of ['1/32', '1/24'] as Scale[]) {
    const d = newDesign(scale), b = d.inserts.rear.base;
    assert.equal(d.inserts.same, true);
    assert.equal(b.od, Math.round((b.pocketD - 2 * b.clear) * 1000) / 1000, 'the insert fits its pocket');
    assert.ok(b.wheelD > b.pocketD && b.thick < b.pocketDepth);
    assert.equal(insertOf(d, 'front'), d.inserts.rear, 'the front uses the rear while they are the same');
    assert.deepEqual(bad(insertChecks(d.inserts.rear)), [], scale);
  }
});

test('every ready-made pattern builds as one clean piece that fits its pocket', () => {
  for (const name of Object.keys(PRESETS)) {
    const ins = withPreset(name), out = build(ins);
    assert.equal(out.pieces, 1, name);
    assert.deepEqual(bad(out.notes), [], name);
    assert.ok(out.notes.every((n) => n.ok || n.soft), name);
    // A spider is as wide as its spokes reach; every other pattern as wide as the insert.
    if (ins.base.form !== 'stem') assert.ok(Math.abs(out.size[0] - ins.base.od) < 0.02 && Math.abs(out.size[1] - ins.base.od) < 0.02, `${name} is as wide as the insert`);
    // Deep patterns (an edge wall, a dome, a spider on its stem) are meant to stand out of a shallow pocket.
    const deep = ins.base.rimUp > 0 || ins.base.faceForm === 'dome' || ins.base.form === 'stem';
    if (!deep) assert.ok(out.size[2] <= ins.base.pocketDepth + 1e-6, `${name} sits in the pocket`);
    assert.ok(out.top.length >= 1);
  }
});

test('a layer is cut through, sunk or raised', () => {
  const base = newDesign().inserts.rear.base, plain = build({ base, layers: [] }).volume;
  const ring = { ...newLayer('ring', base.od / 2), r: 3.5, w: 1, h: 0.3 };
  const vol = (mode: string) => build({ base, layers: [{ ...ring, mode }] }).volume;
  const ringArea = Math.PI * (4 ** 2 - 3 ** 2);
  assert.ok(Math.abs(plain - vol('cut') - ringArea * base.thick) < 1.5, 'cut through takes the full thickness');
  assert.ok(Math.abs(plain - vol('recess') - ringArea * 0.3) < 0.8, 'sunk takes its depth');
  assert.ok(Math.abs(vol('raise') - plain - ringArea * 0.3) < 0.8, 'raised adds its height');
});

test('spokes keep the spokes and open the gaps between them; split, crossed and bent ones too', () => {
  const R = 5.9, L = newLayer('spokes', R) as SpokesLayer;
  const s = layerShape(L, R);
  assert.equal(s.add.length, 1, 'the ring the spokes run across');
  assert.equal(s.sub.length, 1 + L.count, 'the hub and every spoke stay');
  assert.equal(layerShape({ ...L, split: 0.8 }, R).sub.length, 1 + 2 * L.count);
  assert.equal(layerShape({ ...L, crossed: true }, R).sub.length, 1 + 2 * L.count);
  // A bent spoke ends further round than it starts.
  const bent = layerShape({ ...L, count: 1, curve: 40 }, R).sub[1]!, first = bent[0]!, tip = bent[Math.floor(bent.length / 2) - 1]!;
  assert.ok(Math.atan2(tip[1], tip[0]) - Math.atan2(first[1], first[0]) > 0.5);
  assert.equal(directional({ layers: [{ ...L, curve: 40 }] } as Insert), true);
  assert.equal(directional({ layers: [{ ...L, curve: 40, crossed: true }] } as Insert), false, 'a crossed mesh looks the same both ways');
  assert.equal(directional({ layers: [L] } as Insert), false);
});

test('a pattern that cannot print, or cannot fit, says so', () => {
  const base = newDesign().inserts.rear.base, R = base.od / 2;
  const titles = (layers: Layer[], b = base) => insertChecks({ base: b, layers } as Loose as Insert, { nozzle: 0.4, axleD: 2.38 }).filter((n) => !n.ok).map((n) => n.title);
  assert.ok(titles([{ ...(newLayer('spokes', R) as SpokesLayer), wHub: 0.2 }]).some((t) => /thinner than the nozzle/.test(t)));
  assert.ok(titles([{ ...(newLayer('spokes', R) as SpokesLayer), rim: R }]).some((t) => /cuts through the rim/.test(t)));
  assert.ok(titles([{ ...(newLayer('holes', R) as HolesLayer), count: 14, size: 2 }]).some((t) => /run into each other/.test(t)));
  assert.ok(titles([], { ...base, hole: 2 }).includes('The centre hole is smaller than the axle'));
  assert.ok(titles([], { ...base, dish: 1.1 }).includes('The dish is too deep'));
  assert.ok(titles([], { ...base, od: 12.5 }).includes('The insert does not match the pocket'));
  assert.ok(titles([{ ...newLayer('ring', R), h: 0.8 }]).includes('The insert stands out of the pocket'));
  // A spoke pattern that cuts the rim off leaves loose pieces: the engine counts them.
  const loose = build({ base, layers: [{ ...(newLayer('ring', R) as RingLayer), mode: 'cut', r: 4.5, w: 0.6 }] });
  assert.equal(loose.pieces, 2);
  assert.ok(bad(loose.notes).includes('The insert falls apart'));
});

test('the face is flush with the outer ring, or sunk below it as deep as you set', () => {
  const base = newDesign().inserts.rear.base, R = base.od / 2, spokes = newLayer('spokes', R);
  assert.equal(base.sink, 0, 'flush to start with');
  const flush = build({ base, layers: [spokes] });
  assert.ok(Math.abs(flush.size[2] - base.thick) < 1e-6, 'nothing stands above the face');
  // Sunk 0.4 mm: the outer ring keeps the full thickness, the face and its spokes lose 0.4 mm.
  const sunk = build({ base: { ...base, sink: 0.4, lip: 0.5 }, layers: [spokes] });
  assert.ok(Math.abs(sunk.size[2] - base.thick) < 1e-6, 'the ring stands as tall as before');
  assert.ok(flush.volume - sunk.volume > 0.4 * 0.5 * Math.PI * (R - 0.5) ** 2 * 0.3, 'material came off the face');
  const titles = (ins: Loose) => insertChecks(ins as Insert).filter((n) => !n.ok).map((n) => n.title);
  assert.ok(titles({ base: { ...base, sink: 1 }, layers: [] }).includes('The face sits too deep'));
  // A raised layer below the ring's top does not stand out of the pocket.
  assert.ok(!titles({ base: { ...base, sink: 0.4 }, layers: [{ ...(newLayer('ring', R) as RingLayer), r: 2, h: 0.3 }] }).includes('The insert stands out of the pocket'));
  // Nuts that reach the outer ring rise from the ring, not the face, so the same height stands out.
  const h = base.pocketDepth - base.thick + 0.2;
  const nuts = (pcd: number): Loose => ({ base: { ...base, sink: 0.4, lip: 0.5 }, layers: [{ ...(newLayer('nuts', R) as NutsLayer), count: 5, pcd, d: 0.6, h, stud: false }] });
  assert.ok(!titles(nuts(R / 2)).includes('The insert stands out of the pocket'), 'nuts on the face');
  assert.ok(build(nuts(R - 0.6)).size[2] > base.pocketDepth + 0.01, 'the built nuts stand out');
  assert.ok(titles(nuts(R - 0.6)).includes('The insert stands out of the pocket'), 'nuts on the ring');
});

test('face down needs a flat face, and a cup asks to be printed face down', () => {
  const base = newDesign().inserts.rear.base, R = base.od / 2;
  const titles = (ins: Loose) => insertChecks(ins as Insert).filter((n) => !n.ok).map((n) => n.title);
  const FLAT = 'The face is not flat for printing face down';
  assert.ok(!titles({ base, layers: [newLayer('spokes', R)], faceDown: true }).includes(FLAT), 'cut spokes in a flush face are flat');
  assert.ok(titles({ base: { ...base, sink: 0.3 }, layers: [], faceDown: true }).includes(FLAT), 'a sunk face is not');
  assert.ok(titles({ base, layers: [newLayer('bolts', R)], faceDown: true }).includes(FLAT), 'raised studs are not');
  assert.ok(titles({ base: { ...base, form: 'cup' }, layers: [], faceDown: false }).includes('A cup prints best face down'));
  assert.ok(!titles({ base: { ...base, form: 'cup' }, layers: [], faceDown: true }).includes('A cup prints best face down'));
});

test('a cup has a skirt behind the face, and a drawn layer is copied round', () => {
  const base = { ...newDesign().inserts.rear.base, form: 'cup', skirt: 1, wall: 0.6 };
  const out = build({ base, layers: [] });
  assert.ok(Math.abs(out.size[2] - (base.thick + 1)) < 1e-6, 'skirt and face, the face flush with the ring');
  const draw = newLayer('draw', base.od / 2), shape = layerShape(draw, base.od / 2);
  assert.equal(shape.add.length, draw.count);
  assert.ok(build({ base, layers: [draw] }).volume < out.volume);
  // An imported outline is fitted into the segment that points up (y is down in the drawing).
  const fitted = fitToSegment([[0, 0], [100, 0], [100, 300], [0, 300]], base.od / 2, 6);
  assert.ok(fitted.every(([x, y]) => y < 0 && Math.hypot(x, y) < base.od / 2));
});

test('the set of four mirrors a pattern that bends one way, and lays the inserts out apart', () => {
  const d = newDesign();
  d.inserts.rear = withPreset('Turbine');
  const set = engine.insertSet(d);
  assert.equal(set.pieces, 4);
  const one = build(d.inserts.rear);
  assert.ok(Math.abs(set.volume - 4 * one.volume) < 0.5);
  // Front and rear can differ.
  d.inserts.same = false;
  d.inserts.front = withPreset('Plain');
  const mixed = engine.insertSet(d);
  assert.ok(Math.abs(mixed.volume - 2 * one.volume - 2 * build(d.inserts.front).volume) < 0.5);
  // Face down: a flat face goes on the bed, the same size.
  d.inserts.front.faceDown = true;
  assert.equal(engine.insertSet(d).pieces, 4);
});

test('the calibration ring has seven numbered discs round a middle size you set', () => {
  const d = newDesign();
  assert.equal(d.inserts.ring.centre, d.inserts.rear.base.od, 'it starts at the insert size');
  d.inserts.ring = { centre: 15.3, step: 0.05 };
  const ring = engine.insertRing({ insert: d.inserts.rear, ring: d.inserts.ring });
  assert.equal(ring.pieces, 7);
  assert.deepEqual(ring.sizes, [15.15, 15.2, 15.25, 15.3, 15.35, 15.4, 15.45]);
  // Kept in the file, and kept in range.
  assert.deepEqual(decodeProject(encodeProject(d)).inserts.ring, { centre: 15.3, step: 0.05 });
  const raw = JSON.parse(encodeProject(d));
  raw.inserts.ring = { centre: 99, step: 0 };
  assert.deepEqual(cleanDesign(raw).inserts.ring, { centre: 50, step: 0.01 });
});

test('inserts are kept in the design file and in the library, and cleaned on the way in', () => {
  const d = newDesign();
  d.inserts = { same: false, rear: withPreset('Slots'), front: withPreset('Mesh'), ring: { centre: 11.7, step: 0.04 } };
  d.inserts.front.layers.push(newLayer('draw'));
  const back = decodeProject(encodeProject(d));
  assert.deepEqual(back.inserts, JSON.parse(JSON.stringify(d.inserts)));
  // An old file without inserts gets the default ones; a broken one is put right.
  const old = JSON.parse(encodeProject(newDesign()));
  delete old.inserts;
  assert.deepEqual(cleanDesign(old).inserts, newDesign().inserts);
  const broken = cleanInsert({ base: { od: 900, form: 'bowl' }, layers: [{ type: 'spokes', count: 3.6, mode: 'melt' }, { type: 'laser' }, null] });
  assert.equal(broken.base.od, 50);
  assert.equal(broken.base.form, 'disc');
  assert.deepEqual(broken.layers.map((l) => [l.type, l.count, l.mode]), [['spokes', 4, 'cut']]);
  assert.deepEqual(LAYER_TYPES.map((t) => cleanInsert({ layers: [newLayer(t)] }).layers[0]), LAYER_TYPES.map((t) => newLayer(t)), 'a fresh layer of every kind survives cleaning');
  // The library keeps an insert as a part of its own.
  const item = cleanItem({ kind: 'insert', name: 'Mesh', scale: '1/32', data: { insert: d.inserts.front } }, cleanPart);
  assert.equal(item.kind, 'insert');
  assert.deepEqual(item.data.insert, JSON.parse(JSON.stringify(d.inserts.front)));
});
