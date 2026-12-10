// The cross brace between the rear axle uprights: it keeps clear of an inline crown and its hub, and its height,
// width and room can be set.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, cleanDesign, find, partsLayout, gearOf, gearShape } from '../src/model.ts';
import type { Design, Scale } from '../src/model.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
const solidOf = (m: { positions: Float32Array; indices: Uint32Array }) => {
  const mesh = new wasm.Mesh({ numProp: 3, vertProperties: m.positions, triVerts: m.indices });
  mesh.merge();
  return new wasm.Manifold(mesh);
};
// How much of the pod stands where the crown's hub turns: round the axle, from the crown out towards the upright.
function inHub(d: Design) {
  const p = partsLayout(d), g = p.gear!, hubR = gearShape(gearOf(d), 'inline').bossD / 2 + 0.4; // with some room
  const hub = wasm.Manifold.cylinder(7, hubR, hubR, 48).rotate([-90, 0, 0]).translate([g.x, g.y - 2, g.z]);
  const pod = solidOf(engine.build(d).pod as never);
  const axle = wasm.Manifold.cylinder(40, d.car.axleD / 2 + 0.2, d.car.axleD / 2 + 0.2, 48).rotate([-90, 0, 0]).translate([g.x, -20, g.z]);
  return { hub: pod.intersect(hub.subtract(axle)).volume(), brace: pod.intersect(wasm.Manifold.cube([2.4, 6, 20]).translate([g.x - 1.2, -g.y - 6, g.z - 20])).volume() };
}

for (const scale of ['1/32', '1/24'] as Scale[]) test(`${scale} inline: the brace keeps clear of the crown's hub, and still stands on the other side`, () => {
  const d = newDesign(scale);
  assert.equal(d.drivetrain.layout, 'inline');
  assert.ok(find(d.pod, 'uprights')!.params.brace);
  const r = inHub(d);
  assert.ok(r.hub < 0.01, `pod inside the hub's room: ${r.hub.toFixed(3)} mm³`);
  assert.ok(r.brace > 1, `the brace on the motor side: ${r.brace.toFixed(2)} mm³`);
  // A brace set taller is still cut away round the hub.
  find(d.pod, 'uprights')!.params.braceH = 8;
  assert.ok(inHub(d).hub < 0.01);
});

test('the brace settings survive a save, and old files get the worked-out brace', () => {
  const d = newDesign('1/32'), up = find(d.pod, 'uprights')!.params;
  assert.deepEqual([up.braceH, up.braceW, up.braceRoom], [0, 2.4, 0.5]);
  Object.assign(up, { braceH: 3.5, braceW: 4, braceRoom: 0.8 });
  const e = cleanDesign(JSON.parse(JSON.stringify(d))), q = find(e.pod, 'uprights')!.params;
  assert.deepEqual([q.braceH, q.braceW, q.braceRoom], [3.5, 4, 0.8]);
  const raw = JSON.parse(JSON.stringify(newDesign('1/32')));
  for (const f of raw.pod.features) if (f.type === 'uprights') { delete f.params.braceH; delete f.params.braceW; delete f.params.braceRoom; }
  const old = find(cleanDesign(raw).pod, 'uprights')!.params;
  assert.deepEqual([old.braceH, old.braceW, old.braceRoom], [0, 2.4, 0.5]);
});
