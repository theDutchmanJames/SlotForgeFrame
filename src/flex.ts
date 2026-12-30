// How stiff a chassis is: a thin plate on a grid of squares, each as stiff as the plastic that is there. Checked against
// textbook answers in tests/flex.test.ts. For comparing: a print is weaker across its lines and layers.
export interface FlexMesh { positions: ArrayLike<number>; indices: ArrayLike<number> }
export type XY = [x: number, y: number];
export interface FlexAsk {
  mesh: FlexMesh; plate: number; E: number;
  hold: XY[]; push: [XY, XY]; // held here; for twist these two are pushed opposite ways
  pressX: number; // for bending the plate is pressed along a line across the car here
  size: number; // of the squares, mm
}
export interface FlexMap { x0: number; y0: number; size: number; nx: number; ny: number; heat: Float32Array; lift: Float32Array }
export interface FlexResult { twist: number; bend: number; map: FlexMap; ms: number }

const NU = 0.38;
type M = number[][];
const p0 = (x: number, y: number) => [1, x, y, x * x, x * y, y * y, x ** 3, x * x * y, x * y * y, y ** 3, x ** 3 * y, x * y ** 3];
const px = (x: number, y: number) => [0, 1, 0, 2 * x, y, 0, 3 * x * x, 2 * x * y, y * y, 0, 3 * x * x * y, y ** 3];
const py = (x: number, y: number) => [0, 0, 1, 0, x, 2 * y, 0, x * x, 2 * x * y, 3 * y * y, x ** 3, 3 * x * y * y];
function invert(A: M): M {
  const n = A.length, B = A.map((q, i) => [...q, ...A.map((_, j) => (i === j ? 1 : 0))]);
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let k = i; k < n; k++) if (Math.abs(B[k][i]) > Math.abs(B[p][i])) p = k;
    [B[i], B[p]] = [B[p], B[i]];
    const d = B[i][i];
    B[i] = B[i].map((v) => v / d);
    for (let k = 0; k < n; k++) if (k !== i && B[k][i]) { const f = B[k][i]; B[k] = B[k].map((v, j) => v - f * B[i][j]); }
  }
  return B.map((q) => q.slice(n));
}
// The stiffness of one square of 2 x 2, split in its share from bending and from twisting.
const CI = invert(([[-1, -1], [1, -1], [1, 1], [-1, 1]] as XY[]).flatMap(([x, y]) => [p0(x, y), px(x, y), py(x, y)]));
const G3 = [-Math.sqrt(0.6), 0, Math.sqrt(0.6)], W3 = [5 / 9, 8 / 9, 5 / 9];
function element(D: M): M {
  const k: M = Array.from({ length: 12 }, () => new Array(12).fill(0));
  G3.forEach((x, i) => G3.forEach((y, j) => {
    const B = [[0, 0, 0, 2, 0, 0, 6 * x, 2 * y, 0, 0, 6 * x * y, 0], [0, 0, 0, 0, 0, 2, 0, 0, 2 * x, 6 * y, 0, 6 * x * y], [0, 0, 0, 0, 2, 0, 0, 4 * x, 4 * y, 0, 6 * x * x, 6 * y * y]]
      .map((q) => CI[0].map((_, c) => q.reduce((s, v, r) => s + v * CI[r][c], 0)));
    for (let p = 0; p < 12; p++) for (let q = 0; q < 12; q++) for (let u = 0; u < 3; u++) for (let v = 0; v < 3; v++) k[p][q] += B[u][p] * D[u][v] * B[v][q] * W3[i] * W3[j];
  }));
  return k;
}
const KB = element([[1, NU, 0], [NU, 1, 0], [0, 0, 0]]), KT = element([[0, 0, 0], [0, 0, 0], [0, 0, (1 - NU) / 2]]);

// How thick the solid is at places on a fine grid: the first stretch of plastic from below, up to the first gap.
export function columns(mesh: FlexMesh, x0: number, y0: number, nx: number, ny: number, st: number): Float64Array {
  const at: number[][] = Array.from({ length: nx * ny }, () => []), P = mesh.positions, I = mesh.indices;
  for (let i = 0; i < I.length; i += 3) {
    const a = 3 * I[i], b = 3 * I[i + 1], c = 3 * I[i + 2], ax = P[a], ay = P[a + 1], bx = P[b], by = P[b + 1], cx = P[c], cy = P[c + 1], area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (Math.abs(area) < 1e-9) continue;
    const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - x0) / st)), i1 = Math.min(nx - 1, Math.floor((Math.max(ax, bx, cx) - x0) / st)), j0 = Math.max(0, Math.ceil((Math.min(ay, by, cy) - y0) / st)), j1 = Math.min(ny - 1, Math.floor((Math.max(ay, by, cy) - y0) / st));
    for (let p = i0; p <= i1; p++) for (let q = j0; q <= j1; q++) {
      const X = x0 + p * st, Y = y0 + q * st, s = ((X - ax) * (cy - ay) - (cx - ax) * (Y - ay)) / area, t = ((bx - ax) * (Y - ay) - (X - ax) * (by - ay)) / area;
      if (s >= 0 && t >= 0 && s + t <= 1) at[p * ny + q].push(P[a + 2] + s * (P[b + 2] - P[a + 2]) + t * (P[c + 2] - P[a + 2]));
    }
  }
  return Float64Array.from(at, (z) => { z.sort((a, b) => a - b); const u = z.filter((v, i) => !i || v - z[i - 1] > 1e-4); return u.length > 1 ? u[1] - u[0] : 0; });
}

// The grid with its stiffness, ready to be held and pushed anywhere.
// open: rings of holes to leave out of it. cols: the thicknesses, when they were looked up before for this mesh and size.
export function flexGrid(mesh: FlexMesh, plate: number, E: number, size: number, open: number[][][] = [], cols?: Float64Array) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  const P = mesh.positions;
  for (let i = 0; i < P.length; i += 3) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); y0 = Math.min(y0, P[i + 1]); y1 = Math.max(y1, P[i + 1]); }
  const m = 5, st = size / m, nx = Math.max(1, Math.ceil((x1 - x0) / size)), ny = Math.max(1, Math.ceil((y1 - y0) / size)), sx = nx * m, sy = ny * m;
  // (A hair off the middle, so that no sample falls exactly on an edge.)
  const X0 = x0 + st * 0.5003, Y0 = y0 + st * 0.4997, whole = cols ?? columns(mesh, X0, Y0, sx, sy, st), H = open.length ? whole.slice() : whole;
  for (const ring of open) eachIn(ring, X0, Y0, sx, sy, st, (k) => { H[k] = 0; });
  const W = new Float64Array(sx * sy).fill(1e9);
  // How narrow a tall edge or rib is there: it twists as easily as its narrow side says.
  const runs = (n: number, len: number, at: (i: number, j: number) => number) => {
    for (let i = 0; i < n; i++) for (let j = 0, s = 0; j <= len; j++) {
      if (j < len && H[at(i, j)] > plate + 0.05) continue;
      for (let k = s; k < j; k++) W[at(i, k)] = Math.min(W[at(i, k)], (j - s) * st);
      s = j + 1;
    }
  };
  runs(sx, sy, (i, j) => i * sy + j);
  runs(sy, sx, (i, j) => j * sy + i);
  const N = (nx + 1) * (ny + 1) * 3, bw = 3 * (ny + 2) + 3, K = new Float64Array(N * bw), share = new Float64Array(nx * ny), kb = new Float64Array(nx * ny), kt = new Float64Array(nx * ny), half = size / 2, scale = Array.from({ length: 12 }, (_, i) => (i % 3 ? half : 1));
  const nodes = (i: number, j: number) => [i * (ny + 1) + j, (i + 1) * (ny + 1) + j, (i + 1) * (ny + 1) + j + 1, i * (ny + 1) + j + 1].flatMap((q) => [3 * q, 3 * q + 1, 3 * q + 2]);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    let b = 0, t = 0;
    const e = i * ny + j;
    for (let u = 0; u < m; u++) for (let v = 0; v < m; v++) {
      const k = (i * m + u) * sy + j * m + v, h = H[k];
      if (!h) continue;
      share[e] += 1 / (m * m);
      b += h ** 3;
      t += h > plate + 0.05 ? Math.min(h ** 3, plate ** 3 + (h - plate) * W[k] ** 2) : h ** 3;
    }
    const s = ((E / 12 / (1 - NU * NU) / (m * m)) * 4) / (size * size), n = nodes(i, j);
    kb[e] = Math.max(b, 1e-5) * s;
    kt[e] = Math.max(t, 1e-5) * s;
    for (let c = 0; c < 12; c++) for (let d = 0; d < 12; d++) if (n[d] >= n[c]) K[n[c] * bw + n[d] - n[c]] += (KB[c][d] * kb[e] + KT[c][d] * kt[e]) * scale[c] * scale[d];
  }
  const node = (x: number, y: number) => 3 * (Math.min(nx, Math.max(0, Math.round((x - x0) / size))) * (ny + 1) + Math.min(ny, Math.max(0, Math.round((y - y0) / size))));
  const solid = (x: number, y: number) => { const i = Math.floor((x - x0) / size), j = Math.floor((y - y0) / size); return i >= 0 && j >= 0 && i < nx && j < ny ? share[i * ny + j] : 0; };
  // Held still at these places: gives a function that takes forces in newtons and says how far each point moves, in mm.
  const hold = (pins: number[]) => {
    const L = K.slice();
    for (const q of new Set(pins)) L[q * bw] += 1e7;
    for (let i = 0; i < N; i++) {
      const d = L[i * bw];
      for (let k = 1; k < bw && i + k < N; k++) {
        const v = L[i * bw + k];
        if (!v) continue;
        const c = v / d, row = (i + k) * bw - k, from = i * bw;
        for (let q = k; q < bw && i + q < N; q++) L[row + q] -= c * L[from + q];
      }
      for (let k = 1; k < bw && i + k < N; k++) L[i * bw + k] /= d;
    }
    return (loads: [number, number][]) => {
      const f = new Float64Array(N);
      for (const [q, v] of loads) f[q] += v;
      for (let i = 0; i < N; i++) { const v = f[i]; if (v) for (let k = 1; k < bw && i + k < N; k++) f[i + k] -= L[i * bw + k] * v; f[i] = v / L[i * bw]; }
      for (let i = N - 1; i >= 0; i--) for (let k = 1; k < bw && i + k < N; k++) f[i] -= L[i * bw + k] * f[i + k];
      return f;
    };
  };
  const solve = (pins: number[], loads: [number, number][]) => hold(pins)(loads);
  // How much of the bending each square takes, for its colour.
  const energy = (u: Float64Array) => Float32Array.from(share, (s, e) => {
    if (s < 0.2) return -1;
    const n = nodes(Math.floor(e / ny), e % ny);
    let w = 0;
    for (let c = 0; c < 12; c++) for (let d = 0; d < 12; d++) w += u[n[c]] * u[n[d]] * (KB[c][d] * kb[e] + KT[c][d] * kt[e]) * scale[c] * scale[d];
    return Math.max(0, w) / s;
  });
  // The plastic in the grid, mm³.
  let volume = 0;
  for (const h of H) volume += h * st * st;
  return { x0, y0, x1, y1, nx, ny, size, node, solid, hold, solve, energy, cols: whole, volume };
}

// The two loads on a grid: the front mounts pushed opposite ways, and a press between the axle and the pod with those
// mounts held too. Both from one held chassis: what holds the mounts is worked out from how they would move.
function loads(G: ReturnType<typeof flexGrid>, q: FlexAsk) {
  // The nearest plastic to a place, within 4 mm.
  const near = ([x, y]: XY): XY => {
    for (let r = 0; r <= 4; r += 0.5) for (let a = 0; a < 16; a++) { const X = x + r * Math.cos((a * Math.PI) / 8), Y = y + r * Math.sin((a * Math.PI) / 8); if (G.solid(X, Y) > 0.6) return [X, Y]; }
    throw Error('There is no plastic where the test holds or pushes the chassis: at the pod mounts or the front axle mounts.');
  };
  const held = q.hold.map((h) => G.node(...near(h))), a = near(q.push[0]), b = near(q.push[1]), A = G.node(...a), B = G.node(...b), wide = Math.abs(a[1] - b[1]);
  if (A === B || wide < 1) throw Error('The front axle mounts are too close together for the test.');
  const line: number[] = [];
  for (let y = G.y0; y <= G.y1; y += G.size) if (G.solid(q.pressX, y) > 0.3) line.push(G.node(q.pressX, y));
  if (!line.length) throw Error('There is no plastic between the front axle and the pod to press on.');
  const move = G.hold(held), ua = move([[A, 1]]), ub = move([[B, 1]]), free = move(line.map((n) => [n, 1 / line.length] as [number, number])), det = ua[A] * ub[B] - ua[B] * ub[A];
  const fa = -(free[A] * ub[B] - free[B] * ub[A]) / det, fb = -(free[B] * ua[A] - free[A] * ua[B]) / det;
  const u = ua.map((v, i) => 0.5 * (v - ub[i])), v = free.map((w, i) => w + fa * ua[i] + fb * ub[i]), turn = (Math.atan(Math.abs(u[A] - u[B]) / wide) * 180) / Math.PI, sag = line.reduce((s, n) => s + v[n], 0) / line.length;
  return { u, v, twist: (0.5 * wide) / Math.max(turn, 1e-6), bend: 1000 / Math.max(sag, 1e-9) / 9.81 };
}
export function flexTest(q: FlexAsk): FlexResult {
  const t0 = Date.now(), G = flexGrid(q.mesh, q.plate, q.E, q.size), { u, twist, bend } = loads(G, q);
  const lift = new Float32Array((G.nx + 1) * (G.ny + 1));
  for (let i = 0; i < lift.length; i++) lift[i] = u[3 * i];
  return { twist, bend, map: { x0: G.x0, y0: G.y0, size: G.size, nx: G.nx, ny: G.ny, heat: G.energy(u), lift }, ms: Date.now() - t0 };
}

// ------------------------------------------------------------ lighten it
// Which samples of a fine grid lie in a ring.
function eachIn(ring: number[][], x0: number, y0: number, nx: number, ny: number, st: number, put: (k: number) => void) {
  let ax = Infinity, bx = -Infinity;
  for (const q of ring) { ax = Math.min(ax, q[0]); bx = Math.max(bx, q[0]); }
  for (let i = Math.max(0, Math.ceil((ax - x0) / st)); i <= Math.min(nx - 1, Math.floor((bx - x0) / st)); i++) {
    const x = x0 + i * st, ys: number[] = [];
    ring.forEach((q, k) => { const r = ring[(k + 1) % ring.length]; if (q[0] <= x !== r[0] <= x) ys.push(q[1] + ((x - q[0]) / (r[0] - q[0])) * (r[1] - q[1])); });
    ys.sort((a, b) => a - b);
    for (let k = 0; k + 1 < ys.length; k += 2) for (let j = Math.max(0, Math.ceil((ys[k] - y0) / st)); j <= Math.min(ny - 1, Math.floor((ys[k + 1] - y0) / st)); j++) put(i * ny + j);
  }
}
// ask: the chassis with every cell closed. cells: what may be opened, each with its rings (both sides of the car).
// keep: how much of the stiffness has to stay, 0 to 1.
export interface LightAsk { ask: FlexAsk; cells: { id: string; rings: number[][][] }[]; keep: number; steps: number; fine: number }
export interface LightStep { open: number; volume: number; twist: number; bend: number }
// order: the cells, those that do least first; step: how many are open at each step. pick: the step that keeps enough, checked fine.
export interface LightResult { order: string[]; steps: LightStep[]; pick: number; checked: LightStep; ms: number }
export function lighten(q: LightAsk, progress: (done: number, of: number) => void = () => {}): LightResult {
  const t0 = Date.now(), { ask } = q, shut = q.cells.slice(), order: typeof q.cells = [], steps: LightStep[] = [], each = Math.max(1, Math.ceil(q.cells.length / q.steps)), of = Math.ceil(q.cells.length / each) + 4;
  let cols: Float64Array | undefined;
  for (;;) {
    const G = flexGrid(ask.mesh, ask.plate, ask.E, ask.size, order.flatMap((c) => c.rings), cols), r = loads(G, ask);
    cols = G.cols;
    steps.push({ open: order.length, volume: G.volume, twist: r.twist, bend: r.bend });
    progress(steps.length, of);
    if (!shut.length) break;
    // What each square does in twist and in bend, each against its own total.
    const e = [G.energy(r.u), G.energy(r.v)], sum = e.map((m) => m.reduce((s, v) => s + Math.max(0, v), 0) || 1), work = new Map<string, number>();
    for (const c of shut) {
      let s = 0, n = 0;
      for (const ring of c.rings) eachIn(ring, G.x0 + G.size / 10, G.y0 + G.size / 10, G.nx * 5, G.ny * 5, G.size / 5, (k) => { const i = Math.floor(k / (G.ny * 5) / 5), j = Math.floor((k % (G.ny * 5)) / 5), m = i * G.ny + j; s += Math.max(0, e[0][m]) / sum[0] + Math.max(0, e[1][m]) / sum[1]; n++; });
      work.set(c.id, n ? s / n : 0);
    }
    shut.sort((a, b) => work.get(a.id)! - work.get(b.id)!);
    order.push(...shut.splice(0, each));
  }
  // The quick grid reads too stiff: it is set right by one fine look at the start, and the choice is looked at finely too.
  let fcols: Float64Array | undefined;
  const look = (open: number): LightStep => { const G = flexGrid(ask.mesh, ask.plate, ask.E, q.fine, order.slice(0, open).flatMap((c) => c.rings), fcols), r = loads(G, ask); fcols = G.cols; return { open, volume: G.volume, twist: r.twist, bend: r.bend }; };
  const start = look(0), kt = start.twist / steps[0].twist, kb = start.bend / steps[0].bend;
  for (const s of steps) { s.twist *= kt; s.bend *= kb; }
  progress(steps.length + 1, of);
  const good = (s: LightStep) => s.twist >= q.keep * start.twist && s.bend >= q.keep * start.bend;
  let pick = 0;
  steps.forEach((s, i) => { if (good(s)) pick = i; });
  let checked = pick ? look(steps[pick].open) : start;
  while (pick > 0 && !good(checked)) { pick--; checked = pick ? look(steps[pick].open) : start; }
  progress(of, of);
  return { order: order.map((c) => c.id), steps, pick, checked, ms: Date.now() - t0 };
}

// ------------------------------------------------------------ the material
export const STIFF: Record<string, number> = { petg: 2100, pla: 3500, abs: 2200, asa: 2200, nylon: 1700 };
export const stiffnessOf = (material: string) => STIFF[material] ?? 2100;
// The test strip, clamped with `out` mm sticking out and a weight at its tip: how stiff its plastic is, in N/mm2.
export const STRIP = { length: 100, width: 10, thick: 2, out: 80 };
export function fromStrip(grams: number, sag: number, thick = STRIP.thick, width = STRIP.width, out = STRIP.out) {
  return grams > 0 && sag > 0.05 && thick > 0.3 && width > 1 ? (4 * grams * 0.00981 * out ** 3) / (width * thick ** 3 * sag) : null;
}
