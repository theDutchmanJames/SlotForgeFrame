// Types of src/geometry/jivko-meshes.js, which tools/jivko-pack.ts generates.
/** Positions per mm. */
export declare const STEP: number;
/** Each model: p the positions (int16, base64) and i the corners (uint16, base64). */
export declare const MESHES: Record<string, { p: string; i: string }>;
