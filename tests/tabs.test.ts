// The motor's solder tabs: room for them in the motor seat (tab slots, an open end, or closed), the check that they
// have room on every printed part, and the tabs a design sets for itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'manifold-3d';
import { createEngine } from '../src/geometry/engine.ts';
import { newDesign, find, cleanDesign, partsLayout, solderTabs, motorTabsOf, motorOf } from '../src/model.ts';
import { MOTORS, cleanComponent } from '../src/components.ts';
import type { Check, Design, Layout, MotorSeatParams, Scale } from '../src/model.ts';

const wasm = await Module();
wasm.setup();
const engine = createEngine(wasm);
const seat = (d: Design) => find(d.pod, 'motorSeat')!.params;
const tabNote = (notes: Check[]) => notes.find((n) => /solder tab/i.test(n.title));
const design = (o: { scale?: Scale; motor?: string; layout?: Layout; drives?: 'left' | 'right'; reverse?: boolean; endbell?: MotorSeatParams['endbell'] } = {}) => {
  const d = newDesign(o.scale ?? '1/32');
  if (o.motor) d.drivetrain.motor = o.motor;
  if (o.layout) d.drivetrain.layout = o.layout;
  if (o.drives) d.drivetrain.drives = o.drives;
  if (o.reverse) d.drivetrain.reverse = true;
  if (o.endbell) seat(d).endbell = o.endbell;
  return d;
};

test('a new design gives each tab a slot; old files and own motors get the tabs too', () => {
  const d = newDesign();
  assert.equal(seat(d).endbell, 'slots');
  assert.equal(seat(d).tabOwn, false);
  // A design saved before the tabs: its seat has none of the new settings.
  const raw = JSON.parse(JSON.stringify(d));
  const s = raw.pod.features.find((f: { type: string }) => f.type === 'motorSeat');
  for (const k of ['endbell', 'tabOwn', 'tabA1', 'tabU1', 'tabA2', 'tabU2', 'tabW', 'tabH', 'tabOut', 'tabPlay']) delete s.params[k];
  const old = cleanDesign(raw);
  assert.equal(seat(old).endbell, 'slots');
  assert.deepEqual(solderTabs(old).at, solderTabs(d).at);
  // An own motor kept before the tabs gets the short can's.
  const mine = cleanComponent('motor', { name: 'Old motor', length: 25, width: 20, height: 15 });
  assert.equal(mine.tabSpan, MOTORS.fc130.tabSpan);
  assert.equal(mine.tabOut, MOTORS.fc130.tabOut);
  // Every built-in motor has two tabs, point-symmetric about the shaft.
  for (const m of Object.values(MOTORS)) {
    const t = motorTabsOf(m);
    assert.equal(t.at.length, 2, m.name);
    assert.ok(Math.abs(t.at[0][0] + t.at[1][0]) < 1e-9 && Math.abs(t.at[0][1] + t.at[1][1]) < 1e-9, m.name);
  }
});

test('with tab slots or an open end the tabs have room, for every motor of each scale; closed, they do not', () => {
  const motors: [Scale, string[]][] = [['1/32', ['fc130', 'fk130', 'fk130p', 'ff130', 'fk180', 'ff050', 'ff030']], ['1/24', ['fc130', 'fk180']], ['1/64', ['n20', 'n30']]];
  for (const [scale, list] of motors)
    for (const motor of list)
      for (const drives of ['right', 'left'] as const) {
        for (const endbell of ['slots', 'open'] as const) {
          const n = tabNote(engine.build(design({ scale, motor, drives, endbell })).notes);
          assert.ok(n?.ok, `${scale} ${motor} ${drives} ${endbell}: ${n?.title}`);
        }
        const n = tabNote(engine.build(design({ scale, motor, drives, endbell: 'closed' })).notes);
        assert.ok(n && !n.ok && !n.soft, `${scale} ${motor} ${drives} closed: the tabs run into the bulkhead`);
      }
  // A sidewinder and an anglewinder, driving to the right as they start.
  for (const layout of ['sidewinder', 'anglewinder'] as const) assert.ok(tabNote(engine.build(design({ layout })).notes)?.ok, layout);
});

test('the slots cut the endbell bulkhead, open to the top; an open end has none', () => {
  const vol = (endbell: MotorSeatParams['endbell']) => engine.build(design({ endbell })).pod!.volume;
  const closed = vol('closed'), slots = vol('slots'), open = vol('open');
  assert.ok(slots < closed - 5, `the slots take material away (${closed.toFixed(1)} → ${slots.toFixed(1)})`);
  assert.ok(open < slots - 5, 'no bulkhead takes more away');
  // More room round the tabs: wider slots.
  const d = design();
  seat(d).tabPlay = 1.6;
  assert.ok(engine.build(d).pod!.volume < slots - 1);
});

test('the tabs are at the endbell end of the motor, and at its shaft end when the motor is turned end for end', () => {
  for (const reverse of [false, true]) {
    const d = design({ reverse }), p = partsLayout(d);
    assert.equal(p.tabs.length, 2);
    // Inline: the shaft points back, at the rear axle (+x).
    for (const t of p.tabs) assert.ok(reverse ? t.x > p.motor.x + motorOf(d).length / 2 : t.x < p.motor.x - motorOf(d).length / 2, `reverse ${reverse}`);
    assert.ok(tabNote(engine.build(d).notes)?.ok, `reverse ${reverse}: the slots are where the tabs are`);
  }
});

test('a design can set its own tabs: they move the slots, and the check holds them to it', () => {
  const d = design(), s = seat(d);
  const motor = solderTabs(d);
  assert.equal(motor.own, false);
  // Set here: the motor's tabs to start with, then moved.
  Object.assign(s, { tabOwn: true, tabA1: 7, tabU1: 3, tabA2: -7, tabU2: -3, tabW: 2.4, tabH: 1, tabOut: 4 });
  const own = solderTabs(d);
  assert.deepEqual(own.at, [[7, 3], [-7, -3]]);
  assert.equal(own.w, 2.4);
  assert.equal(own.h, 1);
  assert.ok(tabNote(engine.build(d).notes)?.ok, 'the slots moved with the tabs');
  // A tab moved out sideways into the seat's side rail: a hard failure, since these are the design's own tabs.
  s.tabA2 = -11;
  const n = tabNote(engine.build(d).notes);
  assert.ok(n && !n.ok && !n.soft, n?.title);
  // Set down level with the floor, its slot goes on through the floor.
  Object.assign(s, { tabA2: -7, tabU2: -6 });
  assert.ok(tabNote(engine.build(d).notes)?.ok, 'a slot through the floor');
  // With the end closed, the bulkhead is in the way.
  s.tabU2 = -3;
  s.endbell = 'closed';
  assert.ok(!tabNote(engine.build(d).notes)?.ok);
  // Following the motor again: its tabs, whatever was set here.
  s.tabOwn = false;
  assert.deepEqual(solderTabs(d).at, motor.at);
  // The motor's tabs follow the motor.
  d.drivetrain.motor = 'n20';
  assert.deepEqual(solderTabs(d).at, motorTabsOf(MOTORS.n20).at);
});

test('where the motor\'s estimated tabs land on a bearing holder, Final check warns rather than fails', () => {
  // A left-hand sidewinder: the lower tab points back towards the rear axle, into the upright beside it.
  const d = design({ layout: 'sidewinder', drives: 'left' });
  const n = tabNote(engine.build(d).notes);
  assert.ok(n && !n.ok && n.soft, n?.title);
});

test('a pod on top of the chassis: the motor drops through its floor, and the tabs\' slots go on through the floor', () => {
  for (const endbell of ['slots', 'open'] as const) {
    const d = design({ endbell }), base = find(d.pod, 'base')!.params;
    Object.assign(base, { onTop: true, drop: -base.thickness });
    const n = tabNote(engine.build(d).notes);
    assert.ok(n?.ok, `${endbell}: ${n?.title}`);
  }
});
