'use strict';
import type { LibraryModule } from './library.cts';
const test: typeof import('node:test') = require('node:test');
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const os: typeof import('node:os') = require('node:os');
const path: typeof import('node:path') = require('node:path');
const { Library }: LibraryModule = require('./library.cts');

const item = (over = {}) => ({ id: 'i1', kind: 'pod', name: 'Inline pod', scale: '1/32', source: 'made', note: '', updated: 1000, thumb: { vb: [0, 0, 10, 10], d: 'M0 0L1 1Z' }, data: { features: [] }, mesh: null, ...over });

test('parts are stored, listed newest first, read back whole and removed', () => {
  const lib = new Library('', ':memory:');
  lib.put(item());
  lib.put(item({ id: 'i2', kind: 'chassis', name: 'GT chassis', updated: 2000, source: 'imported', mesh: { p: 'AAAA', i: 'BBBB' } }));
  const list = lib.list();
  assert.deepEqual(list.map((x) => x.id), ['i2', 'i1']);
  assert.equal(list[0].hasMesh, true);
  assert.equal(list[0].mesh, undefined, 'the list leaves the heavy model out');
  assert.deepEqual(lib.get('i2')!.mesh, { p: 'AAAA', i: 'BBBB' });
  assert.deepEqual(lib.get('i1')!.thumb, { vb: [0, 0, 10, 10], d: 'M0 0L1 1Z' });
  assert.equal(lib.all().length, 2);
  lib.put(item({ name: 'Renamed', updated: 3000 }));
  assert.equal(lib.get('i1')!.name, 'Renamed');
  assert.equal(lib.list().length, 2, 'putting the same id again replaces the part');
  assert.equal(lib.remove('i1').removed, true);
  assert.equal(lib.remove('i1').removed, false);
  assert.equal(lib.get('i1'), null);
  lib.close();
});

test('bad parts are refused and odd values are tamed', () => {
  const lib = new Library('', ':memory:');
  assert.throws(() => lib.put(item({ id: "x'; DROP TABLE items; --" })), /valid id/);
  assert.throws(() => lib.put(item({ kind: 'spaceship' })), /not a kind this library keeps/);
  assert.throws(() => lib.put(null), /valid id/);
  lib.put(item({ id: 'ok-1', name: 'n'.repeat(500), scale: 'huge', source: 'stolen' }));
  const back = lib.get('ok-1')!;
  assert.equal(back.name.length, 80);
  assert.equal(back.scale, '1/32');
  assert.equal(back.source, 'made');
  assert.equal(lib.get("' OR 1=1 --"), null);
  lib.close();
});

test('the library is a file that is still there after reopening', () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'slotforge-frame-lib-'));
  const open: { close(): void }[] = [];
  try {
    const a = new Library(folder);
    open.push(a);
    a.put(item());
    a.close();
    assert.ok(fs.existsSync(path.join(folder, 'library.sqlite')));
    const b = new Library(folder);
    open.push(b);
    assert.equal(b.get('i1')!.name, 'Inline pod');
    b.close();
  } finally {
    // After a failure a library is still open, and Windows keeps an open file: close it first.
    for (const lib of open) try { lib.close(); } catch {}
    try {
      fs.rmSync(folder, { recursive: true, force: true });
    } catch (e) {
      console.warn(`The test folder could not be removed: ${folder} (${(e as Error).message})`);
    }
  }
});

test('Your designs are kept in a table of their own, listed newest first without their text', () => {
  const lib = new Library('', ':memory:');
  const design = (over = {}) => ({ id: 'd1', name: 'Nissan GTP', scale: '1/24', updated: 1000, info: { everSaved: false }, thumb: { vb: [0, 0, 1, 1], plate: 'M0 0Z' }, text: '{"format":"x"}', ...over });
  lib.putDesign(design());
  lib.putDesign(design({ id: 'd2', name: 'AFX Camaro', scale: '1/64', updated: 2000 }));
  assert.deepEqual(lib.listDesigns().map((d) => [d.id, d.scale]), [['d2', '1/64'], ['d1', '1/24']]);
  assert.equal(lib.listDesigns()[0].text, undefined, 'the list leaves the design itself out');
  assert.equal(lib.getDesign('d1')!.text, '{"format":"x"}');
  assert.deepEqual(lib.getDesign('d1')!.info, { everSaved: false });
  assert.equal(lib.list().length, 0, 'designs are not parts of the library');
  assert.throws(() => lib.putDesign(design({ id: 'bad id!' })), /valid id/);
  assert.throws(() => lib.putDesign(design({ text: '' })), /empty/);
  assert.equal(lib.removeDesign('d1').removed, true);
  assert.equal(lib.getDesign('d1'), null);
  lib.close();
});

test('parts keep their scale, 1/43 and 1/64 included', () => {
  const lib = new Library('', ':memory:');
  lib.put(item({ id: 'h', scale: '1/64' }));
  lib.put(item({ id: 'p', scale: '1/43' }));
  assert.equal(lib.get('h')!.scale, '1/64');
  assert.equal(lib.get('p')!.scale, '1/43');
  lib.close();
});
