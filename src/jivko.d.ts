// Types of src/jivko.js, which tools/jivko-pack.ts generates.
export interface JivkoInsert {
  id: string;
  name: string;
  file: string;
  R0: number;
  H: number;
  zb: number;
  zf: number;
  faceDepth: number;
  hubR: number;
  directional: boolean;
  /** The face's outlines, seen from the front: rings of [x, y] points. */
  rings: [number, number][][];
}
export declare const JIVKO: JivkoInsert[];
