// The floating body plate: an H-shaped plate of its own on four posts, for the body to mount on.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, find, bodyPlate, cleanDesign } from '../src/model.ts';
import type { Design, Check, BuiltMesh, FillParams } from '../src/model.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
// A two-part build (not one-piece), which always hands over its extras.
type Out = Extract<ReturnType<typeof engine.build>, { extras: unknown }>;
const fails = (r: { notes: Check[] }) => r.notes.filter((n) => !n.ok && !n.soft).map((n) => n.title);
const box = ({ positions }: BuiltMesh) => {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], positions[i + k]); hi[k] = Math.max(hi[k], positions[i + k]); }
  return { lo, hi };
};
const plated = (scale: Design['scale']) => { const d = newDesign(scale); find(d.chassis, 'bodyPlate')!.enabled = true; return d; };

test('switched on as it comes, at both scales and in every fill, the plate and its washers are parts of their own', () => {
  for (const scale of ['1/32', '1/24'] as const) for (const style of ['frame', 'closed', 'lattice'] as FillParams['style'][]) {
    const d = plated(scale);
    find(d.chassis, 'fill')!.params.style = style;
    const r = engine.build(d) as Out, bp = bodyPlate(d)!, p = bp.p;
    assert.deepEqual(fails(r), [], `${scale} ${style}`);
    assert.deepEqual(r.extras.map((e) => e.name), ['body plate', 'washers']);
    const b = box(r.extras[0].mesh), top = d.car.clearance + find(d.chassis, 'outline')!.params.thickness;
    assert.ok(Math.abs(b.lo[2] - (top + p.mountH)) < 0.01, 'it rests on its mounts');
    assert.ok(Math.abs(b.hi[0] - b.lo[0] - p.length) < 0.05 && Math.abs(b.hi[1] - b.lo[1] - p.width) < 0.05, 'as long and as wide as asked for');
    assert.ok(r.notes.some((n) => n.ok && n.title === `The body plate floats ${bp.float.toFixed(2)} mm each way`));
  }
});

test('posts, brackets and pockets go on the plate; the washers can be left out', () => {
  const d = plated('1/24'), p = find(d.chassis, 'bodyPlate')!.params;
  const plain = (engine.build(d) as Out).extras[0].mesh;
  p.posts.push({ along: p.along, side: 0 }, { along: p.along - 10, side: 20 });
  p.bracket = true;
  const r = engine.build(d) as Out, b = box(r.extras[0].mesh), top = d.car.clearance + 2 + p.mountH + p.thick;
  assert.deepEqual(fails(r), []);
  assert.ok(Math.abs(b.hi[2] - (top + Math.max(p.postH, p.bracketH))) < 0.01, 'the tallest of the posts and the brackets');
  assert.ok(r.extras[0].mesh.volume > plain.volume, 'more plate with posts and brackets on it');
  p.pocketL = 0;
  assert.ok((engine.build(d) as Out).extras[0].mesh.volume > r.extras[0].mesh.volume, 'pockets take plate away');
  p.washers = false;
  assert.deepEqual((engine.build(d) as Out).extras.map((e) => e.name), ['body plate']);
});

test('it warns when the plate cannot float, the washers fall through, or it sits on something', () => {
  const d = plated('1/24'), p = find(d.chassis, 'bodyPlate')!.params;
  p.plateHole = 2;
  assert.ok(fails(engine.build(d)).some((t) => /holes are too small for the screws/.test(t)));
  p.plateHole = 6.5;
  assert.ok(fails(engine.build(d)).some((t) => /washers would pull through/.test(t)));
  p.plateHole = 3.5; p.pocketW = 11;
  assert.ok(fails(engine.build(d)).some((t) => /pockets are wider than its sides/.test(t)));
  p.pocketW = 7; p.along = 10; p.mountH = 2;
  assert.ok(fails(engine.build(d)).some((t) => /body plate sits on something|reaches a tyre|mount is off the chassis/.test(t)));
  p.along = 50; p.mountH = 4; p.sideW = 30;
  assert.ok(fails(engine.build(d)).some((t) => /runs into the pod/.test(t)));
});

test('with the motor mount built in, the plate is still a part of its own and must clear the mount', () => {
  const d = plated('1/24');
  find(d.pod, 'base')!.params.builtIn = true;
  const r = engine.build(d) as Out;
  assert.deepEqual(fails(r), []);
  assert.equal(r.extras[0].name, 'body plate');
  find(d.chassis, 'bodyPlate')!.params.sideW = 30;
  assert.ok(fails(engine.build(d)).some((t) => /runs into the motor mount/.test(t)));
});

test('the body plate is kept in the file, and an older file has it switched off', () => {
  const d = plated('1/24'), p = find(d.chassis, 'bodyPlate')!.params;
  p.posts.push({ along: 40, side: 12 });
  p.bracket = true; p.washerOD = 8;
  const back = find(cleanDesign(JSON.parse(JSON.stringify(d))).chassis, 'bodyPlate')!;
  assert.equal(back.enabled, true);
  assert.deepEqual(back.params.posts, [{ along: 40, side: 12 }]);
  assert.equal(back.params.bracket, true);
  assert.equal(back.params.washerOD, 8);
  const old = JSON.parse(JSON.stringify(d));
  old.chassis.features = old.chassis.features.filter((f: { type: string }) => f.type !== 'bodyPlate');
  assert.equal(find(cleanDesign(old).chassis, 'bodyPlate')!.enabled, false);
});

test('casting moulds for the weights: printed on their own, never shown on the car', async () => {
  const { newShape } = await import('../src/model.ts');
  const d = plated('1/24'), p = find(d.chassis, 'bodyPlate')!.params;
  const h = newShape('holder', d);
  h.params.shape = 'bar';
  d.chassis.features.push(h);
  const shown = (engine.build(d) as Out).chassis.volume;
  p.mould = true; h.params.mould = true;
  const r = engine.build(d) as Out, moulds = r.extras.filter((e) => / mould/.test(e.name));
  assert.deepEqual(moulds.map((e) => e.name).sort(), ['body plate weight mould', 'weight mould 1']);
  assert.ok(Math.abs(r.chassis.volume - shown) < 1e-6, 'the moulds are not on the car');
  assert.deepEqual(fails(r), []);
  // The lead it casts: the pocket less the play all round, as deep as the pocket.
  const q = h.params, grams = ((q.length - 2 * q.mouldPlay) * (q.width - 2 * q.mouldPlay) * q.deep / 1000) * 11.34;
  assert.ok(r.notes.some((n) => n.ok && n.title === `Cast in lead, the weight ${1} weighs ${grams.toFixed(1)} g`), r.notes.map((n) => n.title).join(' | '));
});
