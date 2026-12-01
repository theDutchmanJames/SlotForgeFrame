// Ideas from the chassis study: a taller outer rail, a clean bulge round the pod, and the guide on a sprung tongue.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, cleanDesign, find, GEARS } from '../src/model.ts';
import type { Check, Design } from '../src/model.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
type Out = ReturnType<typeof engine.build>;
// The two-part build, pod and chassis apart: the one with a top view of the chassis plate.
type TwoPart = Extract<Out, { top: { chassis: unknown } }>;
const hard = (notes: Check[]) => notes.filter((n) => !n.ok && !n.soft).map((n) => n.title);
const top = ({ positions }: { positions: Float32Array }) => { let z = -Infinity; for (let i = 2; i < positions.length; i += 3) z = Math.max(z, positions[i]); return z; };
const wide = ({ positions }: { positions: Float32Array }) => { let y = 0; for (let i = 1; i < positions.length; i += 3) y = Math.max(y, Math.abs(positions[i])); return y; };

// An anglewinder in a narrow outline: its motor reaches past the drawn edge.
function narrowAW(over: (d: Design) => void = () => {}) {
  const d = newDesign('1/32');
  d.drivetrain.layout = 'anglewinder';
  d.drivetrain.gear = GEARS.anglewinder[0].id;
  const o = find(d.chassis, 'outline')!.params;
  o.points = o.points.map(([x, y, c]) => [x, Math.min(y, 20), ...(c ? [c] : [])]);
  over(d);
  return d;
}

test('where the pod reaches past the outline the plate steps out in a bulge, clear of the tyres', () => {
  assert.equal(find(newDesign().chassis, 'fill')!.params.bulge, 45);
  const hug = engine.build(narrowAW((d) => { find(d.chassis, 'fill')!.params.bulge = 0; }));
  const bulge = engine.build(narrowAW());
  for (const out of [hug, bulge]) {
    assert.deepEqual(hard(out.notes), []);
    assert.ok(out.notes.some((n) => n.title === 'The plate is widened round the pod'));
  }
  assert.ok(Math.abs(wide(bulge.chassis!) - wide(hug.chassis!)) < 0.05, 'no wider than the pod needs');
  // The bulge fills in round the motor's corner: more plate than hugging it.
  const area = (o: Out) => Math.abs((o as TwoPart).top.chassis.reduce((s, ring) => s + ring.reduce((a, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return a + x * v - u * y; }, 0) / 2, 0));
  assert.ok(area(bulge) > area(hug) + 5, `${area(bulge)} > ${area(hug)}`);
});

test('the frame\'s outer rail can stand taller than the plate, and stays low beside the pod', () => {
  const plain = engine.build(narrowAW()), d = narrowAW((x) => { find(x.chassis, 'fill')!.params.outerH = 4; });
  const tall = engine.build(d);
  assert.deepEqual(hard(tall.notes), []);
  assert.ok(tall.notes.find((n) => n.title === 'Pod fits its opening')?.ok, 'the pod still drops in');
  assert.ok(top(tall.chassis!) >= d.car.clearance + 4 - 0.01 || top(tall.chassis!) > top(plain.chassis!) - 0.01);
  // A closed plate has no frame rail to raise.
  const closed = narrowAW((x) => Object.assign(find(x.chassis, 'fill')!.params, { outerH: 4, style: 'closed' }));
  assert.ok(Math.abs(top(engine.build(closed).chassis!) - top(plain.chassis!)) < 0.01);
  assert.equal(cleanDesign(JSON.parse(JSON.stringify(d))).chassis.features.find((f) => f.type === 'fill')!.params.outerH, 4);
});

test('the guide can sit on a sprung tongue, which says how far it rises', () => {
  const boss = engine.build(newDesign());
  const d = newDesign(), g = find(d.chassis, 'guide')!.params;
  g.holds = 'tongue';
  const out = engine.build(d);
  assert.deepEqual(hard(out.notes), []);
  const rise = out.notes.find((n) => n.title.startsWith('The guide rises'));
  assert.ok(rise?.ok, 'a note on how far it rises');
  assert.ok(out.notes.some((n) => n.title === 'A body post stands on the guide tongue' && n.soft), 'the default front post is on it');
  assert.notEqual(out.chassis!.positions.length, boss.chassis!.positions.length);
  // Thinner is softer.
  const soft = structuredClone(d);
  find(soft.chassis, 'guide')!.params.tongueT = 0.8;
  const mm = (o: { notes: Check[] }) => Number(o.notes.find((n) => n.title.startsWith('The guide rises'))!.title.match(/[\d.]+/)![0]);
  assert.ok(mm(engine.build(soft)) > mm(out));
  // Too thin to print well.
  find(soft.chassis, 'guide')!.params.tongueT = 0.5;
  assert.ok(hard(engine.build(soft).notes).includes('The guide tongue is very thin'));
  assert.equal(cleanDesign(JSON.parse(JSON.stringify(d))).chassis.features.find((f) => f.type === 'guide')!.params.holds, 'tongue');
});

test('choosing the tongue moves a body post on it back behind the tongue', async () => {
  const { postsOffTongue } = await import('../src/model.ts');
  const d = newDesign(), g = find(d.chassis, 'guide')!.params, posts = find(d.chassis, 'bodyMounts')!.params.posts;
  const rear = posts[1].along;
  assert.equal(postsOffTongue(d), 0, 'a boss moves nothing');
  g.holds = 'tongue';
  assert.equal(postsOffTongue(d), 1);
  assert.ok(posts[0].along > g.along + g.tongueL, 'behind the root');
  assert.equal(posts[1].along, rear, 'the rear post stays');
  const out = engine.build(d);
  assert.ok(!out.notes.some((n) => n.title === 'A body post stands on the guide tongue'));
  assert.deepEqual(hard(out.notes), []);
  assert.equal(postsOffTongue(d), 0, 'nothing left to move');
});
