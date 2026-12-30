// Help & Guides: every tool in every menu has an article, and the articles hang together.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GROUPS, HELP_TOPICS, topicOfTool } from '../src/help.ts';
import { ONE_PIECE_PARTS } from '../src/onepiece.ts';

// The tools of Frame's menus, read from the MENUS list in src/main.ts (which runs only in the page).
const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
const block = main.slice(main.indexOf('const MENUS = ['), main.indexOf('const POD_TOOLS'));
const TOOLS = [
  // A tool is ['id', 'Name', 'icon']; a menu's own entry goes on with its list of tools, so it does not match.
  ...[...block.matchAll(/\['(\w+)', '[^']+', '\w+'\]/g)].map((m) => m[1]),
  ...['main', ...ONE_PIECE_PARTS].map((p) => `op-${p}`),
  ...['main', 'axles', 'shocks', 'plates', 'floor', 'motor', 'belts', 'arm', 'body'].map((p) => `raid-${p}`),
  'check',
];

test('every tool in every menu has an article', () => {
  assert.ok(TOOLS.length > 50, `found ${TOOLS.length} tools`);
  const missing = [...new Set(TOOLS)].filter((t) => !topicOfTool(t));
  assert.deepEqual(missing, [], 'tools without an article');
});

test('article ids are unique, every related id exists, and each article has its parts', () => {
  const ids = HELP_TOPICS.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length, 'ids are unique');
  const all = new Set(ids);
  for (const t of HELP_TOPICS) {
    assert.ok(t.title && t.note && t.body, `${t.id} has a title, a plain-words line and a body`);
    for (const r of t.related ?? []) assert.ok(all.has(r), `${t.id} is related to ${r}, which does not exist`);
    // Only the help's own classes, and no links or styles of their own.
    for (const [, cls] of t.body.matchAll(/class="([^"]+)"/g)) assert.ok(['help-list', 'help-howto', 'help-tip', 'help-more'].includes(cls), `${t.id}: class ${cls}`);
    assert.ok(!/<a\s|style=|<script/i.test(t.body), `${t.id} has no links, styles or scripts`);
  }
  assert.ok(!all.has('home'), '"home" is the start page of Help itself, not an article');
  assert.ok(all.has('first-chassis'), 'the guide the start page opens');
  for (const id of ['homepage', 'wheels', 'outline', 'drivetrain', 'check']) assert.ok(all.has(id), `first step ${id}`);
  assert.equal(GROUPS.length, 14);
});
