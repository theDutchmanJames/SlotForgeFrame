// Library items and share files. Pure functions, so they run in the page, in the desktop shell and in tests.
//
// An item is a chassis or a pod: either made in SlotForge Frame (its features) or imported from an STL (its mesh).
// A share file (.framelib) carries one or more items between SlotForge Frame users.
// Everything read from a file is treated as untrusted and is checked or rebuilt here.

export const LIB_FORMAT = 'slotforge-frame-library';
export const LIB_VERSION = 5;
// A chassis built in areas needs version 2: older versions of Frame then say so, instead of dropping the areas.
// 4: a raid chassis, or a pod on a pivot or on shock absorbers.
const hasRecess = (it: LibraryItem) => ((it.data as { features?: { type?: string; enabled?: boolean; params?: { recDeep?: number } }[] } | undefined)?.features ?? []).some((f) => f?.type === 'guide' && f.enabled !== false && (f.params?.recDeep ?? 0) > 0.05);
const hasRaid = (it: LibraryItem) => { const q = it.data as { raid?: unknown; features?: { type?: string; enabled?: boolean; params?: { spFront?: string; spRear?: string } }[] } | undefined; return !!q?.raid || (q?.features ?? []).some((f) => f?.type === 'podSprings' && f.enabled !== false && (f.params?.spFront === 'pivot' || f.params?.spRear === 'shock')); };
// 3: a chassis with a moving centre, a sprung pod or shock absorbers, which an older Frame would leave out.
const hasCentre = (it: LibraryItem) => ((it.data as { features?: { type?: string; enabled?: boolean; params?: { mount?: string; loose?: boolean } }[] } | undefined)?.features ?? []).some((f) => f?.enabled !== false && (f?.type === 'centre' || f?.type === 'podSprings' || (f?.type === 'frontAxle' && (f.params?.mount === 'shock' || f.params?.mount === 'steer')) || (f?.type === 'bodyMounts' && f.params?.loose === true)));
const hasAreas = (it: LibraryItem) => ((it.data as { features?: { params?: { areas?: unknown } }[] } | undefined)?.features ?? []).some((f) => f?.params?.areas);
import { COMPONENT_KINDS } from './components.ts';

export const PART_KINDS = ['chassis', 'pod', 'insert', 'wing'];
export const KINDS = [...PART_KINDS, ...COMPONENT_KINDS];
const MAX_ITEMS = 500, MAX_VERTS = 3_000_000, MAX_TEXT = 80;

let counter = 0;
/** A model as two flat arrays: x, y, z for each point, and three point numbers for each triangle. */
export interface MeshArrays {
  positions: Float32Array;
  indices: Uint32Array;
}
/** A model as text, for a file or the library: the two arrays' bytes in base64. */
export interface PackedMesh {
  p: string;
  i: string;
}
/** A drawing of a part from above: a view box and one SVG path. */
export interface Thumb {
  vb: number[];
  d: string;
}
/** A part's settings as the design model's check returns them; an imported part says so, a component carries its name. */
interface PartInfo {
  imported?: unknown;
  name?: string;
}
/** The design model's own check of a part's settings (model.ts › cleanPart). */
export type CleanData<D> = (kind: string, data: any, hasMesh: boolean) => D; // data: untrusted, read from a file
/** One item in the library or in a share file. */
export interface LibraryItem<D = unknown> {
  id: string;
  kind: string;
  name: string;
  scale: string;
  source: string;
  note: string;
  updated: number;
  thumb: Thumb | null;
  data: D;
  mesh: PackedMesh | null;
}

export const newItemId = () => `i${Date.now().toString(36)}${(counter++).toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;

// ------------------------------------------------------------ meshes as text

export function bytesToBase64(bytes: Uint8Array) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000) as unknown as number[]);
  return btoa(s);
}
export function base64ToBytes(text: string) {
  const s = atob(text), out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
export const packMesh = (mesh: MeshArrays): PackedMesh => ({
  p: bytesToBase64(new Uint8Array(mesh.positions.buffer, mesh.positions.byteOffset, mesh.positions.byteLength)),
  i: bytesToBase64(new Uint8Array(mesh.indices.buffer, mesh.indices.byteOffset, mesh.indices.byteLength)),
});
// Unpacks and checks a mesh: whole triangles, finite numbers, every corner pointing at a real point.
export function unpackMesh(packed: any): MeshArrays { // packed: untrusted, read from a file or the library
  if (!packed || typeof packed.p !== 'string' || typeof packed.i !== 'string') throw Error('The part holds no model.');
  let pb: Uint8Array, ib: Uint8Array;
  try {
    pb = base64ToBytes(packed.p);
    ib = base64ToBytes(packed.i);
  } catch {
    throw Error('The model in this part is damaged.');
  }
  if (pb.length % 12 || ib.length % 12 || !pb.length || !ib.length) throw Error('The model in this part is damaged.');
  if (pb.length / 12 > MAX_VERTS || ib.length / 12 > MAX_VERTS) throw Error('The model in this part is too large.');
  const positions = new Float32Array(pb.buffer.slice(pb.byteOffset, pb.byteOffset + pb.byteLength));
  const indices = new Uint32Array(ib.buffer.slice(ib.byteOffset, ib.byteOffset + ib.byteLength));
  const count = positions.length / 3;
  for (let i = 0; i < positions.length; i++) if (!Number.isFinite(positions[i])) throw Error('The model in this part is damaged.');
  for (let i = 0; i < indices.length; i++) if (indices[i] >= count) throw Error('The model in this part is damaged.');
  return { positions, indices };
}

// ------------------------------------------------------------ items

const text = <F>(v: unknown, fallback: F) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, MAX_TEXT) : fallback);

// A thumbnail is a drawing of the part from above: a view box and one SVG path made of straight lines.
export function cleanThumb(t: any): Thumb | null { // t: untrusted, read from a file or the library
  if (!t || !Array.isArray(t.vb) || t.vb.length !== 4 || !t.vb.every(Number.isFinite) || typeof t.d !== 'string') return null;
  if (t.d.length > 200_000 || !/^[MLZ0-9eE .,\-]*$/.test(t.d)) return null;
  return { vb: t.vb.map(Number), d: t.d };
}
export function thumbOf(rings: number[][][]): Thumb | null {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const r2 = (v: number) => Math.round(v * 100) / 100;
  const d = rings.map((ring) => 'M' + ring.map(([x, y]) => {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    return `${r2(x)} ${r2(y)}`;
  }).join('L') + 'Z').join('');
  if (!Number.isFinite(minX)) return null;
  return { vb: [r2(minX - 2), r2(minY - 2), r2(maxX - minX + 4), r2(maxY - minY + 4)], d };
}

// Checks one item and returns a clean copy with a fresh id.
// `cleanData(kind, data)` is the design model's own check of the part's settings (model.ts › cleanPart).
// raw: untrusted, read from a file or the library.
export function cleanItem<D extends object>(raw: any, cleanData: CleanData<D>): LibraryItem<D> {
  if (!raw || typeof raw !== 'object' || !KINDS.includes(raw.kind)) throw Error('An entry in this file is not a kind of part this app knows.');
  const part = PART_KINDS.includes(raw.kind);
  const mesh = part && raw.mesh ? packMesh(unpackMesh(raw.mesh)) : null;
  const data = cleanData(raw.kind, raw.data, !!mesh);
  if ((data as PartInfo).imported && !mesh) throw Error(`"${text(raw.name, 'A part')}" is an imported part without its model.`);
  return {
    id: newItemId(),
    kind: raw.kind,
    // A component's name lives with its values.
    name: part ? text(raw.name, ({ pod: 'Pod', chassis: 'Chassis', insert: 'Wheel insert', wing: 'Rear wing' } as Record<string, string>)[raw.kind]) : (data as PartInfo).name as string,
    scale: ['1/24', '1/43', '1/64'].includes(raw.scale) ? raw.scale : '1/32',
    source: (data as PartInfo).imported ? 'imported' : 'made',
    note: text(raw.note, ''),
    updated: Number.isFinite(raw.updated) ? raw.updated : Date.now(),
    thumb: cleanThumb(raw.thumb),
    data,
    mesh,
  };
}

// ------------------------------------------------------------ share files

export function encodeShare(items: LibraryItem[]) {
  return JSON.stringify({
    format: LIB_FORMAT,
    version: items.some(hasRecess) ? LIB_VERSION : items.some(hasRaid) ? 4 : items.some(hasCentre) ? 3 : items.some(hasAreas) ? 2 : 1,
    exported: new Date().toISOString(),
    items: items.map(({ kind, name, scale, source, note, updated, thumb, data, mesh }) => ({ kind, name, scale, source, note, updated, thumb, data, mesh })),
  });
}
export function decodeShare<D extends object>(textIn: string, cleanData: CleanData<D>) {
  let file; // untrusted: whatever the file holds
  try {
    file = JSON.parse(textIn);
  } catch {
    throw Error('This is not a SlotForge Frame library file.');
  }
  if (file?.format !== LIB_FORMAT || !Array.isArray(file.items)) throw Error('This is not a SlotForge Frame library file.');
  if (file.version > LIB_VERSION) throw Error('This library file was made by a newer SlotForge Frame.');
  if (file.items.length > MAX_ITEMS) throw Error(`This file holds more than ${MAX_ITEMS} parts.`);
  const items: LibraryItem<D>[] = [], skipped: string[] = [];
  for (const raw of file.items) {
    try {
      items.push(cleanItem(raw, cleanData));
    } catch (e) {
      skipped.push((e as Error).message);
    }
  }
  if (!items.length) throw Error(skipped[0] ?? 'This library file holds no parts.');
  return { items, skipped };
}

// The row shown in a list: everything but the heavy model.
export const summaryOf = <T extends { mesh?: unknown }>({ mesh, ...rest }: T) => ({ ...rest, hasMesh: !!mesh });
