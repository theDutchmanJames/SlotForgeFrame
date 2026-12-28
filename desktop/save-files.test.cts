'use strict';
const test: typeof import('node:test') = require('node:test');
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const fs: typeof import('node:fs') = require('node:fs');
const os: typeof import('node:os') = require('node:os');
const path: typeof import('node:path') = require('node:path');
const { SaveFiles }: import('./save-files.cts').SaveFilesModule = require('./save-files.cts');
type TestContext = import('node:test').TestContext;

function setUp(t: TestContext) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'frame-save-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const dir = (name: string) => { const d = path.join(root, name); fs.mkdirSync(d); return d; };
  const profile = dir('profile'), downloads = dir('downloads'), prints = dir('prints');
  const asked: string[] = [], failed: string[] = [], answers: string[] = [];
  let open = 0, most = 0, n = 0;
  const start = () => new SaveFiles({
    profile, downloads,
    ask: async (o) => {
      asked.push(o.defaultPath!);
      most = Math.max(most, ++open);
      await new Promise((r) => setTimeout(r, 5));
      open--;
      const filePath = answers.shift() ?? '';
      return { canceled: !filePath, filePath };
    },
    failed: (name) => failed.push(name),
  });
  const temp = (text: string) => { const f = path.join(root, `t${n++}.tmp`); fs.writeFileSync(f, text); return f; };
  return { profile, downloads, prints, asked, failed, answers, start, temp, most: () => most };
}

test('the first save starts in Downloads, the next in the folder used last, also after a restart', async (t) => {
  const s = setUp(t), a = s.start(), temp = s.temp('one');
  s.answers.push(path.join(s.prints, 'mine.stl'), path.join(s.prints, 'pod.stl'));
  await a.save(temp, 'chassis.stl');
  await a.save(s.temp('two'), 'pod.stl');
  await s.start().save(s.temp('three'), 'car.frame');
  assert.deepEqual(s.asked, [path.join(s.downloads, 'chassis.stl'), path.join(s.prints, 'pod.stl'), path.join(s.prints, 'car.frame')]);
  assert.equal(fs.readFileSync(path.join(s.prints, 'mine.stl'), 'utf8'), 'one');
  assert.equal(fs.existsSync(temp), false);
});

test('files exported together are asked for one at a time, each in the folder of the one before', async (t) => {
  const s = setUp(t), a = s.start();
  s.answers.push(path.join(s.prints, 'chassis.stl'), path.join(s.prints, 'pod.stl'));
  await Promise.all([a.save(s.temp('1'), 'chassis.stl'), a.save(s.temp('2'), 'pod.stl')]);
  assert.equal(s.most(), 1);
  assert.equal(s.asked[1], path.join(s.prints, 'pod.stl'));
});

test('cancelling saves nothing, removes the temporary file and keeps the folder', async (t) => {
  const s = setUp(t), a = s.start(), temp = s.temp('1');
  await a.save(temp, 'chassis.stl');
  assert.equal(a.folder(), s.downloads);
  assert.equal(fs.existsSync(temp), false);
  assert.equal(fs.existsSync(path.join(s.profile, 'save-folder.json')), false);
});

test('a folder that is gone, or a damaged file, falls back to Downloads', async (t) => {
  const s = setUp(t), a = s.start();
  a.remember(s.prints);
  fs.rmdirSync(s.prints);
  assert.equal(s.start().folder(), s.downloads);
  for (const text of ['{', 'null', '{"folder":5}', '{"folder":"prints"}']) {
    fs.writeFileSync(path.join(s.profile, 'save-folder.json'), text);
    assert.equal(s.start().folder(), s.downloads);
  }
});

test('a file that cannot be written is reported, and the next one is still asked for', async (t) => {
  const s = setUp(t), a = s.start();
  s.answers.push(path.join(s.prints, 'missing', 'a.stl'), path.join(s.prints, 'b.stl'));
  await a.save(s.temp('1'), 'a.stl');
  await a.save(s.temp('2'), 'b.stl');
  assert.deepEqual(s.failed, ['a.stl']);
  assert.equal(fs.existsSync(path.join(s.prints, 'b.stl')), true);
});
