// The chassis outline from its one drawn side: the points mirrored across the centre line, with their curves.
// Shared by the engine (which builds the plate from it) and the top view (which draws it), so both agree.
//
// An outline point is [x, y, curve?, round?, moves?]:
//   x      along the car from the front axle; y its distance from the centre line (half the width there).
//   curve  1: the outline bends past the point, from the middle of the line before it to the middle of the line
//          after it (as Frame has always done). The line never leaves the shape the points span.
//   round  a radius in millimetres: the corner is rounded with a circle that size (as far as its two lines allow).
//   moves  what the point follows when the wheelbase changes: 0 the nearer axle (by the middle of the wheelbase),
//          1 the front axle, 2 the rear axle, 3 both (it stretches with the wheelbase).
import type { Point } from './model.ts';

export const ROUND_MAX = 50;
export const isCurved = (q: Point) => q[2] === 1;
export const roundOf = (q: Point) => (q[2] === 1 ? 0 : Math.max(0, q[3] || 0));

export function outlineRing(half: Point[]): number[][] {
  const pts = half.map((q) => [q[0], Math.max(0, q[1]), isCurved(q) ? 1 : 0, roundOf(q)]);
  const back = pts.slice().reverse().filter(([, y]) => y > 1e-6).map(([x, y, c, r]) => [x, -y, c, r]);
  const ring = pts.concat(back);
  if (!ring.some((q) => q[2] || q[3] > 0.01)) return ring.map(([x, y]) => [x, y]);
  const out: number[][] = [], n = ring.length, STEPS = 10;
  for (let i = 0; i < n; i++) {
    const cur = ring[i], prev = ring[(i + n - 1) % n], next = ring[(i + 1) % n];
    if (cur[2]) {
      const a = [(prev[0] + cur[0]) / 2, (prev[1] + cur[1]) / 2], b = [(cur[0] + next[0]) / 2, (cur[1] + next[1]) / 2];
      for (let k = 0; k <= STEPS; k++) {
        const u = k / STEPS, v = 1 - u;
        out.push([v * v * a[0] + 2 * v * u * cur[0] + u * u * b[0], v * v * a[1] + 2 * v * u * cur[1] + u * u * b[1]]);
      }
      continue;
    }
    if (cur[3] > 0.01) {
      const ux = prev[0] - cur[0], uy = prev[1] - cur[1], vx = next[0] - cur[0], vy = next[1] - cur[1];
      const la = Math.hypot(ux, uy), lb = Math.hypot(vx, vy);
      if (la > 1e-6 && lb > 1e-6) {
        const u = [ux / la, uy / la], v = [vx / lb, vy / lb];
        const theta = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])));
        // A corner that is (nearly) straight has nothing to round.
        if (theta > 0.02 && theta < Math.PI - 0.02) {
          // How far along each line the curve starts: never past half the line, so two rounded corners can meet.
          let r = cur[3], t = r / Math.tan(theta / 2);
          const tMax = Math.min(la, lb) / 2;
          if (t > tMax) { t = tMax; r = t * Math.tan(theta / 2); }
          const p1 = [cur[0] + u[0] * t, cur[1] + u[1] * t], p2 = [cur[0] + v[0] * t, cur[1] + v[1] * t];
          const bx = u[0] + v[0], by = u[1] + v[1], bl = Math.hypot(bx, by), dc = r / Math.sin(theta / 2);
          const c = [cur[0] + (bx / bl) * dc, cur[1] + (by / bl) * dc];
          let a1 = Math.atan2(p1[1] - c[1], p1[0] - c[0]), a2 = Math.atan2(p2[1] - c[1], p2[0] - c[0]), sweep = a2 - a1;
          while (sweep > Math.PI) sweep -= 2 * Math.PI;
          while (sweep < -Math.PI) sweep += 2 * Math.PI;
          const steps = Math.max(3, Math.ceil(Math.abs(sweep) / (Math.PI / 16)));
          for (let k = 0; k <= steps; k++) { const a = a1 + (sweep * k) / steps; out.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); }
          continue;
        }
      }
    }
    out.push([cur[0], cur[1]]);
  }
  // Two curved points in a row share the middle of their line: once is enough.
  return out.filter((q, i) => { const p = out[(i + out.length - 1) % out.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) > 1e-6; });
}
