// Home: what its cards say, how Your designs are found and ordered, and the pictures.
import test from 'node:test';
import assert from 'node:assert/strict';
import { when, standing, shownDesigns, thumbOf, thumbSVG, SAMPLES, renderHome, cardName } from '../src/home.ts';

test('when a design was changed, in words', () => {
  const now = new Date(2026, 10, 30, 15, 0).getTime();
  assert.equal(when(now - 20e3, now), 'just now');
  assert.equal(when(now - 12 * 60e3, now), '12 minutes ago');
  assert.equal(when(now - 3 * 3600e3, now), '3 hours ago');
  assert.equal(when(new Date(2026, 10, 29, 20, 0).getTime(), now), 'yesterday');
  assert.equal(when(new Date(2026, 10, 25).getTime(), now), '5 days ago');
  assert.equal(when(new Date(2026, 10, 2).getTime(), now), '4 weeks ago');
  assert.match(when(new Date(2026, 6, 1).getTime(), now), /2026/);
});

test('a card says where the design stands', () => {
  assert.deepEqual(standing({ error: true }), ['bad', 'Cannot be built']);
  assert.deepEqual(standing({ bad: 2 }), ['bad', '2 problems to fix']);
  assert.deepEqual(standing({ everSaved: false }), ['kept', 'Only kept here']);
  assert.deepEqual(standing({ everSaved: true, saved: false }), ['un', 'Changed since saved']);
  assert.deepEqual(standing({ everSaved: true, saved: true }), ['ok', 'Saved to a file']);
});

test('Your designs are filtered by scale, found by name or detail, and ordered', () => {
  const list = [
    { id: 'a', name: 'Porsche 962C', scale: '1/32', updated: 3, info: { detail: 'Anglewinder · V12' } },
    { id: 'b', name: 'AFX Camaro', scale: '1/64', updated: 1, info: { detail: 'One part · N20' } },
    { id: 'c', name: 'Nissan GTP', scale: '1/24', updated: 2, info: { detail: 'Inline · Falcon' } },
  ];
  assert.deepEqual(shownDesigns(list).map((d) => d.id), ['a', 'c', 'b']);
  assert.deepEqual(shownDesigns(list, { sort: 'name' }).map((d) => d.id), ['b', 'c', 'a']);
  assert.deepEqual(shownDesigns(list, { sort: 'scale' }).map((d) => d.id), ['c', 'a', 'b']);
  assert.deepEqual(shownDesigns(list, { scale: '1/64' }).map((d) => d.id), ['b']);
  assert.deepEqual(shownDesigns(list, { query: 'n20' }).map((d) => d.id), ['b']);
  assert.deepEqual(shownDesigns(list, { query: 'nissan' }).map((d) => d.id), ['c']);
});

test('the picture holds the plate, the pod and four wheels, and none without a build', () => {
  const car = { wheelbase: 80, front: { inOut: 28, tyreW: 10 }, rear: { inOut: 29, tyreW: 12 } };
  const built = { top: { chassis: [[[-15, -25], [100, -25], [100, 25], [-15, 25]]], pod: [[[50, -15], [95, -15], [95, 15], [50, 15]]] } };
  const t = thumbOf({ car }, built, () => 20)!;
  assert.equal(t.wheels.length, 4);
  assert.match(t.plate, /^M-15 -25L/);
  assert.match(t.pod, /^M50 -15L/);
  const [x, y, w, h] = t.vb;
  assert.ok(x <= -15 && x + w >= 100 && y <= -35 && y + h >= 35, 'the wheels are inside the picture');
  assert.equal(thumbOf({ car }, null, () => 20), null);
  assert.match(thumbSVG(null), /class="none"/);
  assert.match(thumbSVG(t), /class="pd"/);
  for (const k of ['1/32', '1/24', '1/64 HO', '1/43']) assert.ok(SAMPLES[k]?.plate, k);
});

test('Home: names are written safely, the open design is shown once, and a design not yet named is called after what it is', () => {
  const open = { id: 'o', name: '<b>Mine</b>', scale: '1/32', updated: Date.now(), info: { kind: 'Chassis + pod', detail: 'Inline', everSaved: false }, thumb: null };
  const other = { id: 'x', name: 'New chassis', scale: '1/24', updated: Date.now() - 1000, info: { kind: 'Chassis + pod', detail: 'Sidewinder · Long can' }, thumb: null };
  const view = { open, list: [open, other], filter: { scale: 'all', query: '', sort: 'latest' }, menu: 'x', version: '0.20.3', library: { rows: [] }, printer: { name: 'P', line: '' } };
  const html = renderHome(view);
  assert.ok(!html.includes('<b>Mine</b>'));
  assert.ok(html.includes('&lt;b&gt;Mine&lt;/b&gt;'));
  assert.equal(html.match(/class="dc"/g)?.length, 1, 'the open design is Continue, not a card as well');
  assert.ok(!html.includes('data-id="o"'));
  assert.match(html, /<b class="auto">1\/24 Sidewinder · Long can<\/b>/);
  assert.equal(cardName(other), '1/24 Sidewinder · Long can');
  assert.ok(html.includes('data-act="homerename"') && html.includes('data-act="homeremove"'));
  // The scale is picked once, and every way to start uses it.
  const picked = renderHome({ ...view, pick: '1/43' });
  for (const act of ['homeguided', 'homenew', 'homeblank', 'homebodynew', 'homelibnew']) assert.ok(picked.includes(`data-act="${act}" data-scale="1/43"`), act);
  // Three ways from scratch, no body needed, then two from what you have; a one-part scale says motor mount.
  assert.match(html, /From scratch<\/b> · no body needed[\s\S]*homeguided[\s\S]*homenew[\s\S]*homeblank[\s\S]*From what you have[\s\S]*homebodynew[\s\S]*homelibnew/);
  assert.match(picked, /only the axles, the guide and the motor mount/);
  assert.match(html, /A ready-made 1\/32 chassis/);
  // One red on Home: with other designs, Guided is marked quietly and Continue is the main action.
  assert.ok(!html.includes('class="way big"') && html.includes('First chassis?'));
  const alone = renderHome({ ...view, list: [open] });
  assert.ok(alone.includes('class="way big"') && alone.includes('First time? Start here'), 'the first-time card while there is nothing else');
  assert.match(picked, /class="sc on"[^>]*data-scale="1\/43"/);
  assert.match(html, /New in 0\.20/);
  assert.ok(!renderHome({ ...view, newsSeen: true }).includes('class="hnews"'), 'the news, once put away, stays away');
});
