'use strict';
// The parts library: one SQLite file in the user's data folder (library.sqlite),
// as in SlotForge Paddock and Timing. The page checks every item before it is
// stored (src/library-core.ts); this file only keeps and returns them.
import type { DatabaseSync as Database, SQLOutputValue } from 'node:sqlite';
const { DatabaseSync }: typeof import('node:sqlite') = require('node:sqlite');
const path: typeof import('node:path') = require('node:path');

/** A row as SQLite returns it. */
type Row = Record<string, SQLOutputValue>;

const SCHEMA = 1;
// Parts, then components (src/components.ts).
const KINDS = ['chassis', 'pod', 'motor', 'gear', 'bearing', 'guide', 'printer', 'rules', 'car'];
const SCALES = ['1/24', '1/32', '1/43', '1/64'];
const scaleOf = (s: unknown) => (SCALES.includes(s as string) ? (s as string) : '1/32');
const ID = /^[\w-]{1,64}$/;

class Library {
  declare file: string;
  declare db: Database;

  constructor(folder: string, fileName = 'library.sqlite') {
    this.file = fileName === ':memory:' ? fileName : path.join(folder, fileName);
    this.db = new DatabaseSync(this.file);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS items (
        id TEXT PRIMARY KEY,
        kind TEXT NOT NULL,
        name TEXT NOT NULL,
        scale TEXT NOT NULL,
        source TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        updated INTEGER NOT NULL,
        thumb TEXT,
        data TEXT NOT NULL,
        mesh TEXT
      );
      CREATE INDEX IF NOT EXISTS items_kind ON items (kind, updated DESC);
      CREATE TABLE IF NOT EXISTS designs (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        scale TEXT NOT NULL,
        updated INTEGER NOT NULL,
        info TEXT NOT NULL,
        thumb TEXT,
        text TEXT NOT NULL
      );`);
    const row = this.db.prepare('SELECT value FROM meta WHERE key = ?').get('schema') as Row | undefined;
    if (row && Number(row.value) > SCHEMA) throw Error('This library was made by a newer SlotForge Frame.');
    this.db.prepare('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)').run('schema', String(SCHEMA));
  }

  static row(r: Row, full: boolean) {
    const item: LibraryItem = {
      id: r.id as string, kind: r.kind as string, name: r.name as string, scale: r.scale as string, source: r.source as string, note: r.note as string, updated: Number(r.updated),
      thumb: r.thumb ? JSON.parse(r.thumb as string) : null, data: JSON.parse(r.data as string),
    };
    if (full) item.mesh = r.mesh ? JSON.parse(r.mesh as string) : null;
    else item.hasMesh = !!r.has_mesh;
    return item;
  }

  list() {
    return this.db
      .prepare('SELECT id, kind, name, scale, source, note, updated, thumb, data, mesh IS NOT NULL AS has_mesh FROM items ORDER BY updated DESC')
      .all()
      .map((r) => Library.row(r as Row, false));
  }
  get(id: unknown) {
    const r = this.db.prepare('SELECT * FROM items WHERE id = ?').get(String(id)) as Row | undefined;
    return r ? Library.row(r, true) : null;
  }
  all() {
    return this.db.prepare('SELECT * FROM items ORDER BY updated DESC').all().map((r) => Library.row(r as Row, true));
  }
  // The page sends what it checked; the shell still checks the id and kind (untrusted input).
  put(item: any) {
    if (!item || typeof item.id !== 'string' || !ID.test(item.id)) throw Error('The part has no valid id.');
    if (!KINDS.includes(item.kind)) throw Error('The part is not a kind this library keeps.');
    this.db
      .prepare(`INSERT OR REPLACE INTO items (id, kind, name, scale, source, note, updated, thumb, data, mesh) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(item.id, item.kind, String(item.name).slice(0, 80), scaleOf(item.scale), item.source === 'imported' ? 'imported' : 'made',
        String(item.note ?? '').slice(0, 80), Number(item.updated) || Date.now(), item.thumb ? JSON.stringify(item.thumb) : null, JSON.stringify(item.data ?? {}),
        item.mesh ? JSON.stringify(item.mesh) : null);
    return { id: item.id };
  }
  remove(id: unknown) {
    return { removed: this.db.prepare('DELETE FROM items WHERE id = ?').run(String(id)).changes > 0 };
  }

  // Your designs (Home): every design worked on, as its project text, with a picture and a few facts for its card.
  static design(r: Row, full: boolean) {
    const d: DesignEntry = { id: r.id as string, name: r.name as string, scale: r.scale as string, updated: Number(r.updated), info: JSON.parse(r.info as string), thumb: r.thumb ? JSON.parse(r.thumb as string) : null };
    if (full) d.text = r.text as string;
    return d;
  }
  listDesigns() {
    return this.db.prepare('SELECT id, name, scale, updated, info, thumb FROM designs ORDER BY updated DESC').all().map((r) => Library.design(r as Row, false));
  }
  getDesign(id: unknown) {
    const r = this.db.prepare('SELECT * FROM designs WHERE id = ?').get(String(id)) as Row | undefined;
    return r ? Library.design(r, true) : null;
  }
  // Untrusted input, checked here as for put().
  putDesign(d: any) {
    if (!d || typeof d.id !== 'string' || !ID.test(d.id)) throw Error('The design has no valid id.');
    if (typeof d.text !== 'string' || !d.text) throw Error('The design is empty.');
    this.db
      .prepare('INSERT OR REPLACE INTO designs (id, name, scale, updated, info, thumb, text) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(d.id, String(d.name ?? '').slice(0, 80), scaleOf(d.scale), Number(d.updated) || Date.now(), JSON.stringify(d.info ?? {}), d.thumb ? JSON.stringify(d.thumb) : null, d.text);
    return { id: d.id };
  }
  removeDesign(id: unknown) {
    return { removed: this.db.prepare('DELETE FROM designs WHERE id = ?').run(String(id)).changes > 0 };
  }
  close() {
    this.db.close();
  }
}

/** A part or component as the library returns it (the page checks what it reads). */
export interface LibraryItem {
  id: string;
  kind: string;
  name: string;
  scale: string;
  source: string;
  note: string;
  updated: number;
  thumb: unknown;
  data: unknown;
  mesh?: unknown;
  hasMesh?: boolean;
}
/** A design on Home: its card, and with getDesign() its project text. */
export interface DesignEntry {
  id: string;
  name: string;
  scale: string;
  updated: number;
  info: unknown;
  thumb: unknown;
  text?: string;
}
/** What `require('./library.cts')` returns. */
export type LibraryModule = { Library: typeof Library };
module.exports = { Library };
