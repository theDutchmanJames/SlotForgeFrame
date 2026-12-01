'use strict';
// Writes desktop/preload.cjs from desktop/preload.cts. Electron runs the preload in a sandbox that cannot
// strip types, so it gets plain JavaScript (generated, not kept in git). Part of npm run build.
const fs: typeof import('node:fs') = require('node:fs');
const path: typeof import('node:path') = require('node:path');
const { stripTypeScriptTypes }: typeof import('node:module') = require('node:module');

const from = path.join(__dirname, 'preload.cts');
const code = stripTypeScriptTypes(fs.readFileSync(from, 'utf8'));
fs.writeFileSync(path.join(__dirname, 'preload.cjs'), '// Generated from desktop/preload.cts by desktop/build-preload.cts: do not edit.\n' + code);
