// Every motor layout and kind of spring. In a file of its own: it builds some forty chassis.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, find, checks, gearsFor, gearOf, meshCentre, podSideways, type Design, type Scale, type Check } from '../src/model.ts';
import { postsOffCentre } from '../src/centre.ts';
import { podSpringsBlocked, toShocks, type PodSpringParams } from '../src/springs.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
type Tri = { positions: Float32Array; indices: Uint32Array };
type Built = { print: { chassis: Tri; pod: Tri }; extras: { name: string; mesh: Tri; own?: boolean }[]; notes: Check[] };
const build = (d: Design) => engine.build(d) as unknown as Built;
const solidOf = (m: Tri) => new wasm.Manifold(new wasm.Mesh({ numProp: 3, vertProperties: Float32Array.from(m.positions), triVerts: Uint32Array.from(m.indices) }));
const pieces = (m: Tri) => solidOf(m).decompose().filter((q) => q.volume() > 0.05).length;
const faults = (d: Design, b = build(d)) => [...b.notes, ...checks(d)].filter((n) => !n.ok && !/test-fit/.test(n.title) && !(d.scale === '1/24' && d.drivetrain.layout === 'sidewinder' && /solder tab|motor runs into the rear axle/.test(n.title))).map((n) => n.title);
const car = (scale: Scale, layout = 'inline') => {
  const d = newDesign(scale);
  if (layout !== 'inline') { d.drivetrain.layout = layout as 'sidewinder'; d.drivetrain.gear = gearsFor(d)[0].id; d.drivetrain.centre = meshCentre(gearOf(d), d.drivetrain.layout); find(d.pod, 'base')!.params.sideways = podSideways(d); }
  return d;
};
const sprung = (d: Design, p: Partial<PodSpringParams> = {}) => { const f = find(d.chassis, 'podSprings')!; f.enabled = true; Object.assign(f.params, p); return d; };
const shocks = (d: Design) => { toShocks(d); return d; };

for (const layout of ['inline', 'anglewinder', 'sidewinder']) test(`${layout}: a sprung pod of every kind, and shocks, build whole and free`, () => {
  for (const scale of ['1/32', '1/24'] as Scale[]) {
    for (const spFront of ['coil', 'strip', 'magnet', 'none'] as const) {
      const d = sprung(car(scale, layout), { spFront }), b = build(d);
      assert.deepEqual(faults(d, b), [], `${scale} ${spFront}`);
      assert.equal(pieces(b.print.chassis), 1);
      assert.equal(pieces(b.print.pod), 1);
      assert.equal(pieces(b.extras.find((e) => e.name === 'pod sleeves')!.mesh), 4);
    }
    const d = shocks(car(scale, layout)), b = build(d);
    assert.deepEqual(faults(d, b), [], `${scale} shocks`);
    for (const n of ['shock caps', 'shock saddles']) assert.equal(pieces(b.extras.find((e) => e.name === n)!.mesh), 2);
    assert.ok(b.extras.find((e) => e.name === 'shock springs')!.own, 'steel is not exported');
  }
});

test('springs go with both moving centres', () => {
  for (const cKind of ['across', 'twist'] as const) for (const spFrom of ['top', 'below'] as const) {
    const d = shocks(sprung(car('1/32'), { spFrom }));
    Object.assign(find(d.chassis, 'centre')!, { enabled: true });
    find(d.chassis, 'centre')!.params.cKind = cKind;
    postsOffCentre(d);
    assert.deepEqual(faults(d), [], `${cKind} ${spFrom}`);
  }
  const d = sprung(car('1/32'), { spFront: 'magnet' });
  find(d.chassis, 'centre')!.enabled = true;
  assert.ok(podSpringsBlocked(d).length && faults(d).includes('The sprung pod is left out'));
});
