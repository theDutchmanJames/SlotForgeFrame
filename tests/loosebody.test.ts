import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, find, checks, fileVersion, type Design, type Check } from '../src/model.ts';
import { newRally } from '../src/rally.ts';
import type { AreaInfo } from '../src/plate-areas.ts';
import { looseLean } from '../src/springs.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
type Tri = { positions: Float32Array; indices: Uint32Array; volume?: number };
type Built = { print: { chassis: Tri; pod: Tri }; extras: { name: string; mesh: Tri; own?: boolean; print?: Tri }[]; notes: Check[]; top: { areas: AreaInfo } };
const build = (d: Design) => engine.build(d) as unknown as Built;
const solidOf = (m: Tri) => new wasm.Manifold(new wasm.Mesh({ numProp: 3, vertProperties: Float32Array.from(m.positions), triVerts: Uint32Array.from(m.indices) }));
const faults = (d: Design, b = build(d)) => [...b.notes, ...checks(d)].filter((n) => !n.ok && !/test-fit/.test(n.title)).map((n) => n.title);

test('a loose body: the sleeve is as much longer as the body floats, on every kind of post', () => {
  for (const make of [() => newDesign('1/32'), () => newDesign('1/24'), () => newDesign('1/43'), () => newRally('r32r')]) for (const floatBy of [0.3, 1]) {
    const d = make(), p = find(d.chassis, 'bodyMounts')!.params, was = faults(make());
    Object.assign(p, { loose: true, floatBy, padD: 7.2 });
    const b = build(d), c = solidOf(b.print.chassis), s = solidOf(b.extras.find((e) => e.name === 'body sleeves')!.mesh);
    assert.deepEqual(faults(d, b).filter((t) => !was.includes(t)), []);
    assert.ok(s.intersect(c).volume() < 0.01, 'loose in its hole');
    // A washer on the sleeve meets the recess when the body is up by the float, and not before.
    for (const q of s.decompose()) {
      const o = q.boundingBox(), x = (o.min[0] + o.max[0]) / 2, y = (o.min[1] + o.max[1]) / 2, washer = (up: number) => wasm.Manifold.cylinder(0.4, 2.5, 2.5, 48).translate([x, y, o.min[2] - 0.4 + up]).intersect(c).volume();
      assert.ok(washer(floatBy - 0.04) < 0.02 && washer(floatBy + 0.06) > 0.02, `${d.scale} ${floatBy}`);
      assert.ok(o.min[2] - 1.7 > d.car.clearance - 0.01, 'the head stays inside the chassis');
    }
  }
  const d = newDesign('1/32'), p = find(d.chassis, 'bodyMounts')!.params;
  Object.assign(p, { loose: true, padD: 7.2 });
  assert.ok(looseLean(d) > 2 && looseLean(d) < 4);
  assert.equal(fileVersion(d), 5);
  p.height = 0.5;
  assert.ok(faults(d).includes('A body mount is too thin for a loose body'));
  p.padD = 5;
  assert.ok(faults(d).includes('The body mounts are too narrow for a loose body'));
});
