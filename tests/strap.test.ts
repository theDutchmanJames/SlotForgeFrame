// The motor strap: a part of its own over the motor's top, screwed into blocks on the pod.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, find, gearsFor, heights, motorOf, cleanDesign } from '../src/model.ts';
import type { Check, Scale, Layout } from '../src/model.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
type Out = ReturnType<typeof engine.build>;
// The two-part builds, separate pod or built in: the ones that carry extras.
type WithExtras = Extract<Out, { extras: unknown }>;
const fails = (r: { notes: Check[] }) => r.notes.filter((n) => !n.ok && !n.soft).map((n) => n.title);
const top = ({ positions }: { positions: ArrayLike<number> }) => { let hi = -Infinity; for (let i = 2; i < positions.length; i += 3) hi = Math.max(hi, positions[i]); return hi; };

test('a strap over the motor in every layout, with a separate pod and built in, adds nothing that fails', () => {
  for (const scale of ['1/32', '1/24'] as Scale[]) for (const layout of ['inline', 'sidewinder', 'anglewinder'] as Layout[]) for (const built of [false, true]) {
    const d = newDesign(scale);
    d.drivetrain.layout = layout; d.drivetrain.gear = gearsFor(d)[0].id;
    find(d.pod, 'base')!.params.builtIn = built;
    const before = fails(engine.build(d)), s = find(d.pod, 'motorSeat')!.params;
    s.strap = true;
    const r = engine.build(d), strap = (r as WithExtras).extras.find((e) => e.name === 'motor strap');
    assert.deepEqual(fails(r), before, `${scale} ${layout}${built ? ', built in' : ''}`);
    assert.ok(strap, 'a part of its own');
    assert.equal(strap!.part, built ? 'chassis' : 'pod', 'exported with the pod, or with the chassis it is built into');
    const motorTop = d.car.clearance + heights(d).motorBottom! + motorOf(d).height;
    assert.ok(Math.abs(top(strap!.mesh) - (motorTop + s.strapClear + s.strapT)) < 0.01, 'just above the motor, as thick as asked');
  }
});

test('it warns when the strap runs into a bulkhead or its holes are too small, and it is kept in the file', () => {
  const d = newDesign('1/24'), s = find(d.pod, 'motorSeat')!.params;
  s.strap = true; s.strapAt = 40;
  assert.ok(fails(engine.build(d)).some((t) => /strap runs into a bulkhead/.test(t)));
  s.strapAt = 0; s.strapHole = 1.8;
  assert.ok(fails(engine.build(d)).some((t) => /strap's holes are too small/.test(t)));
  s.strapW = 8;
  const back = find(cleanDesign(JSON.parse(JSON.stringify(d))).pod, 'motorSeat')!.params;
  assert.equal(back.strap, true);
  assert.equal(back.strapW, 8);
});
