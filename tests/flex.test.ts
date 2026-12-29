import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { flexGrid, flexTest, fromStrip } from '../src/flex.ts';

const wasm = await Module();
wasm.setup();
const { Manifold } = wasm;
type Solid = ReturnType<typeof Manifold.cube>;
const mesh = (s: Solid) => { const q = s.getMesh(); return { positions: q.vertProperties, indices: q.triVerts }; };
const box = (l: number, w: number, h: number) => Manifold.cube([l, w, h]), E = 2100, NU = 0.38;
const near = (got: number, want: number, off: number, what: string) => assert.ok(Math.abs(got / want - 1) <= off, `${what}: ${got} for ${want}`);

test('a narrow rail bends as the textbook says, wherever it lies on the grid', () => {
  for (const off of [0, 0.5, 1, 1.5]) {
    const s = box(60, 1.6, 1.5).translate([0, off, 0]).add(box(1, 1, 1.5).translate([-10, -10, 0])).add(box(1, 1, 1.5).translate([70, 12, 0])), G = flexGrid(mesh(s), 1.5, E, 2), y = off + 0.8, pins: number[] = [];
    for (let x = -2; x <= 0; x += 2) for (let q = -4; q <= 4; q += 2) { const n = G.node(x, y + q); pins.push(n, n + 1); }
    const n = G.node(58, y);
    near(G.solve(pins, [[n, 1]])[n], 58 ** 3 / ((3 * E * 1.6 * 1.5 ** 3) / 12), 0.05, `rail at ${off}`);
  }
});

test('a rail lying askew too', () => {
  const a = 20, c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180), rail = box(64, 1.6, 1.5).translate([-4, -0.8, 0]).rotate([0, 0, a]), G = flexGrid(mesh(rail), 1.5, E, 1), pins: number[] = [];
  for (let x = -5; x <= 0; x++) for (let y = -4; y <= 2; y++) { if (x * c + y * s > 0) continue; const n = G.node(x, y); pins.push(n, n + 1, n + 2); }
  const n = G.node(58 * c, 58 * s);
  near(G.solve(pins, [[n, 1]])[n], 58 ** 3 / ((3 * E * 1.6 * 1.5 ** 3) / 12), 0.12, 'askew');
});

test('a plate twists as the textbook says, on both grids, and twice as thick is eight times as stiff', () => {
  const twist = (t: number, size: number) => { const G = flexGrid(mesh(box(40, 40, t)), t, E, size), n = G.node; return G.solve([n(0, 0), n(0, 40), n(40, 0)], [[n(40, 40), 1]])[n(40, 40)]; };
  const want = (t: number) => (3 * 1600) / ((E / 2 / (1 + NU)) * t ** 3);
  near(twist(2, 2), want(2), 0.02, '2 mm grid');
  near(twist(2, 1), want(2), 0.02, '1 mm grid');
  near(twist(1, 2) / twist(2, 2), 8, 0.01, 'twice as thick');
});

test('a tall narrow edge adds little to twist, and much to bending', () => {
  const plain = box(80, 20, 1.5), edged = plain.add(box(80, 1.6, 6).translate([0, 10, 0]));
  const run = (s: Solid) => { const G = flexGrid(mesh(s), 1.5, E, 2), n = G.node, pins = Array.from({ length: 11 }, (_, i) => n(0, 2 * i)), u = G.solve(pins, [[n(80, 20), 0.5], [n(80, 0), -0.5]]), v = G.solve(pins.flatMap((p) => [p, p + 1]), Array.from({ length: 11 }, (_, i) => [n(80, 2 * i), 1 / 11] as [number, number])); return { twist: u[n(80, 20)] - u[n(80, 0)], sag: v[n(80, 10)] }; };
  const a = run(plain), b = run(edged);
  near(b.twist, (10 * 80 * 20) / (((E / 2 / (1 + NU)) * (18.4 * 1.5 ** 3 + 6 * 1.6 ** 3)) / 3), 0.05, 'twist with an edge');
  assert.ok(a.sag / b.sag > 4, `${a.sag / b.sag}`);
});

test('plastic over a gap does not count as joined to the plate', () => {
  const s = box(40, 40, 2).add(box(40, 40, 2).translate([0, 0, 3])), alone = flexGrid(mesh(box(40, 40, 2)), 2, E, 2), both = flexGrid(mesh(s), 2, E, 2), f = (G: typeof alone) => G.solve([G.node(0, 0), G.node(0, 40), G.node(40, 0)], [[G.node(40, 40), 1]])[G.node(40, 40)];
  near(f(both), f(alone), 0.001, 'with a bar over it');
});

test('without plastic at a holding point there is a message, not a number', () => {
  const ask = { mesh: mesh(box(40, 40, 2)), plate: 2, E, hold: [[60, 20], [60, 10]] as [number, number][], push: [[2, 5], [2, 35]] as [[number, number], [number, number]], pressX: 20, size: 2 };
  assert.throws(() => flexTest(ask), /no plastic/);
  const r = flexTest({ ...ask, hold: [[38, 5], [38, 35], [30, 5], [30, 35]] });
  assert.ok(r.twist > 0 && r.bend > 0 && r.map.heat.length === r.map.nx * r.map.ny);
});

test('the test strip gives the stiffness of its plastic back', () => {
  const sag = (0.1 * 9.81 * 80 ** 3) / (3 * 2100 * ((10 * 2 ** 3) / 12));
  near(fromStrip(100, sag)!, 2100, 0.001, 'from 100 g');
  assert.equal(fromStrip(0, 3), null);
  assert.equal(fromStrip(100, 0), null);
});
