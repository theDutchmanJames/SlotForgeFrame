// A pod on a pivot at its nose, with two shock absorbers behind it (Experiments › Sprung pod).
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, cleanDesign, checks, find, on, gearsFor, gearOf, meshCentre, podLayout, podSideways, type Check, type Design, type Scale } from '../src/model.ts';
import { flatTail, podShocks, podSpringsBlocked } from '../src/springs.ts';
import { newRally } from '../src/rally.ts';

const wasm = await Module(); wasm.setup();
const engine = createEngine(wasm);
type Mesh = { positions: Float32Array; indices: Uint32Array };
type Built = { print: { chassis: Mesh; pod: Mesh }; extras: { name: string; mesh: Mesh; own?: boolean }[]; notes: Check[] };
const build = (d: Design) => engine.build(d) as unknown as Built;
const solidOf = (m: Mesh) => new wasm.Manifold(new wasm.Mesh({ numProp: 3, vertProperties: new Float32Array(m.positions), triVerts: new Uint32Array(m.indices) }));
const pieces = (m: Mesh) => solidOf(m).decompose().filter((s) => s.volume() > 0.05).length;
const faults = (d: Design, b: Built) => [...b.notes, ...checks(d)].filter((n) => !n.ok && !n.soft && !/test-fit/.test(n.title)).map((n) => n.title);
function car(scale: Scale, layout: 'inline' | 'anglewinder' | 'sidewinder' = 'inline') {
  const d = newDesign(scale);
  if (layout !== 'inline') { d.drivetrain.layout = layout; d.drivetrain.gear = gearsFor(d)[0].id; d.drivetrain.centre = meshCentre(gearOf(d), layout); find(d.pod, 'base')!.params.sideways = podSideways(d); }
  return d;
}
function pivot(d: Design, more: object = {}) {
  const f = find(d.chassis, 'podSprings')!;
  f.enabled = true;
  Object.assign(f.params, { spFront: 'pivot', spRear: 'shock', spTravel: Math.min(3, Math.floor((d.car.clearance - 0.6) * 10) / 10) }, more);
  flatTail(d);
  return d;
}

test('it builds and moves free in every motor layout, on both scales and on a raid car', () => {
  for (const d of [car('1/32'), car('1/32', 'sidewinder'), car('1/24', 'anglewinder'), newRally('r32r')]) {
    pivot(d);
    const b = build(d), q = podShocks(d)!;
    assert.deepEqual(faults(d, b), []);
    assert.deepEqual([pieces(b.print.chassis), pieces(b.print.pod)], [1, 1]);
    // One screw at the nose, in the middle; the shocks press the tail down, between two arms on the chassis.
    const nose = podLayout(d).points.filter((p) => p[0] < d.car.wheelbase / 2);
    assert.ok(nose.every((p) => Math.abs(p[1] - (podLayout(d).cy ?? 0)) < 0.01));
    assert.ok(q.top.z > q.low + 5 && q.top.x > q.x);
    assert.ok(solidOf(b.print.chassis).boundingBox().max[2] > q.top.z, 'the arms reach their pin');
    assert.ok(b.extras.some((e) => e.name === 'pod shocks' && e.own));
  }
});

test('its checks: pressed flat, a spring that is too soft, a kick-up in the way, and what it does not go with', () => {
  const says = (d: Design) => checks(d).filter((c) => !c.ok).map((c) => c.title).join(' | ');
  assert.match(says(pivot(car('1/32'), { psTravel: 2.2 })), /pressed flat/);
  assert.match(says(pivot(car('1/32'), { psRate: 2 })), /sinks on the pod/);
  assert.match(says(pivot(car('1/32'), { spRear: 'none' })), /Nothing presses the pod down/);
  const d = pivot(car('1/32')), k = find(d.chassis, 'kickup')!;
  assert.equal(on(k), false, 'the tail is flat');
  k.enabled = true;
  assert.match(says(d), /kick-up is in the way/);
  k.enabled = false;
  find(d.chassis, 'centre')!.enabled = true;
  assert.ok(podSpringsBlocked(d).some((t) => /moving centre/.test(t)));
  assert.equal(cleanDesign(JSON.parse(JSON.stringify(pivot(car('1/32'), { spTravel: 99, psLean: 'x' })))).chassis.features.find((f) => f.type === 'podSprings')!.params.spTravel, 5);
});
