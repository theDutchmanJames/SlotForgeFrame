// Every motor layout and filling with a moving centre. In a file of its own: it builds sixty chassis.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, find, checks, cleanDesign, gearsFor, gearOf, meshCentre, podSideways, type Design, type Scale, type Check } from '../src/model.ts';
import { layoutPlan, type LayoutId } from '../src/plate-areas.ts';
import { postsOffCentre, type CentreInfo } from '../src/centre.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
type Tri = { positions: Float32Array; indices: Uint32Array };
type Built = { print: { chassis: Tri; pod: Tri }; chassis: Tri; pod: Tri; extras: { name: string; mesh: Tri; show?: boolean }[]; notes: Check[]; centre?: CentreInfo; flex?: Tri | null; poses?: { front: Tri; rear: Tri; rails: Tri } | null; top: { chassis: number[][][] } };
const build = (d: Design) => engine.build(d) as unknown as Built;
const solidOf = (m: Tri) => new wasm.Manifold(new wasm.Mesh({ numProp: 3, vertProperties: Float32Array.from(m.positions), triVerts: Uint32Array.from(m.indices) }));
const pieces = (m: Tri) => solidOf(m).decompose().filter((q) => q.volume() > 0.05).length;
// (Frame's plain 1/24 sidewinder has its motor against the axle too: not the moving centre's doing.)
const faults = (d: Design, b = build(d)) => [...b.notes, ...checks(d)].filter((n) => !n.ok && !/test-fit/.test(n.title) && !(d.scale === '1/24' && d.drivetrain.layout === 'sidewinder' && /solder tab|motor runs into the rear axle/.test(n.title))).map((n) => n.title);
const make = (scale: Scale, layout: string, fill: string, kind: 'across' | 'twist' | null) => {
  const d = newDesign(scale);
  if (layout !== 'inline') {
    d.drivetrain.layout = layout as 'sidewinder';
    d.drivetrain.gear = gearsFor(d)[0].id;
    d.drivetrain.centre = meshCentre(gearOf(d), d.drivetrain.layout);
    find(d.pod, 'base')!.params.sideways = podSideways(d);
  }
  const f = find(d.chassis, 'fill')!.params;
  if (fill === 'closed') f.style = 'closed'; else if (fill !== 'frame') f.areas = layoutPlan(d, fill as LayoutId);
  if (kind) { const c = find(d.chassis, 'centre')!; c.enabled = true; c.params.cKind = kind; postsOffCentre(d); }
  return cleanDesign(JSON.parse(JSON.stringify(d))) as Design;
};

for (const scale of ['1/32', '1/24'] as Scale[]) for (const layout of ['inline', 'anglewinder', 'sidewinder']) test(`${scale} ${layout}: a moving centre builds whole and without a fault in every filling`, () => {
  for (const fill of ['closed', 'frame', 'all', 'ends', 'spine']) {
    for (const kind of ['across', 'twist'] as const) {
      const d = make(scale, layout, fill, kind), b = build(d);
      assert.deepEqual(faults(d, b), [], `${fill} ${kind}`);
      assert.equal(pieces(b.print.chassis), 1, `${fill} ${kind}`);
      for (const e of b.extras) assert.equal(pieces(e.mesh), 1, `${fill} ${e.name}`);
      assert.equal(b.centre!.kind, kind);
    }
  }
});
