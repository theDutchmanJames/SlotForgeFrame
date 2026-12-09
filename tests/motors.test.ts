// Motor screw holes: on a level line through the shaft on the 20 mm cans, on a tilted one on the slimlines.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, motorOf, motorPlace, heights } from '../src/model.ts';
import { MOTORS } from '../src/components.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);

// Is there a hole of radius r along the car at (y, z)? Some of the pod's corners lie on its wall.
function holeAt(mesh: { positions: Float32Array }, y: number, z: number, r: number) {
  const P = mesh.positions;
  for (let i = 0; i < P.length; i += 3) if (Math.abs(Math.hypot(P[i + 1] - y, P[i + 2] - z) - r) < 0.02) return true;
  return false;
}

test('a slimline motor gets its screw holes on a line falling 30° to the right, a short can on a level one', () => {
  for (const [id, tilt] of [['ff050', -30], ['fc130', 0]] as [string, number][]) {
    const d = newDesign();
    d.drivetrain.motor = id;
    const m = motorOf(d), place = motorPlace(d), pod = engine.build(d).pod!;
    assert.equal(MOTORS[id].screwTilt, tilt);
    assert.ok(Math.abs(place.angle) < 1e-9, 'an inline motor lies along the car');
    const fix = d.printer.boreFix ?? d.printer.holeFix, r = 1.1 + fix / 2, zs = d.car.clearance + heights(d).shaft;
    const t = (tilt * Math.PI) / 180, sy = (m.pitch / 2) * Math.cos(t), sz = (m.pitch / 2) * Math.sin(t);
    assert.ok(holeAt(pod, place.y + sy, zs + sz, r) && holeAt(pod, place.y - sy, zs - sz, r), `${id}: both holes where the drawing puts them`);
    if (tilt) assert.ok(!holeAt(pod, place.y + m.pitch / 2, zs, r), `${id}: not on a level line`);
  }
});

// Where the holes should be, looking at the motor's face (its right is +y on an inline motor, shaft to the rear).
function holesAt(d: ReturnType<typeof newDesign>, pitch: number, line: number, across: number, up: number, hole: number) {
  const place = motorPlace(d), pod = engine.build(d).pod!;
  const fix = d.printer.boreFix ?? d.printer.holeFix, r = hole / 2 + fix / 2, zs = d.car.clearance + heights(d).shaft + up;
  const t = (line * Math.PI) / 180, sy = (pitch / 2) * Math.cos(t), sz = (pitch / 2) * Math.sin(t), y = place.y + across;
  return holeAt(pod, y + sy, zs + sz, r) && holeAt(pod, y - sy, zs - sz, r);
}

test('a slimline keeps its screw holes the same way round with the gear on the left', () => {
  const d = newDesign();
  d.drivetrain.motor = 'ff050';
  d.drivetrain.drives = 'left';
  assert.ok(holesAt(d, 10, -30, 0, 0, 2.2), 'the left screw (looking at the face) is the higher one');
  assert.ok(!holesAt(d, 10, 30, 0, 0, 2.2), 'not mirrored with the pod');
});

test('a design can set the motor screw holes itself', () => {
  const d = newDesign();
  d.drivetrain.motor = 'ff050';
  Object.assign(d.pod.features.find((f) => f.type === 'motorSeat')!.params, { screwOwn: true, screwPitch: 9, screwLine: 20, screwHole: 1.8, screwAcross: 0.5, screwUp: 0.4 });
  assert.ok(holesAt(d, 9, 20, 0.5, 0.4, 1.8), 'the holes are where the seat sets them');
  assert.ok(!holesAt(d, 10, -30, 0, 0, 2.2), 'not where the motor puts them');
});
