// Drawing helpers and the source map, shared by generate-territories.mjs and generate-board-map.mjs.
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import polygonClipping from "polygon-clipping";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const src = JSON.parse(readFileSync(join(root, "scripts/source/westeros-source.json"), "utf8"));

export const LON0 = 0.9; // west edge of the map (source units)
export const LON1 = 34.5; // east edge (inside the Essos strip)
export const LAT_TOP = 43.5; // crop line north of the Wall
export const LAT_BOTTOM = -12.5;
export const PAD = 20; // map-space padding
export const EDGE_TOL = 1.2;

// ---------------------------------------------------------------- geometry helpers
export const S = (1000 - 2 * PAD) / (LON1 - LON0);
export const H = Math.round(2 * PAD + (LAT_TOP - LAT_BOTTOM) * S);
export const proj = ([lon, lat]) => [PAD + (lon - LON0) * S, PAD + (LAT_TOP - lat) * S];
export const projRing = (r) => r.map(proj);
export const projMulti = (mp) => mp.map((poly) => poly.map(projRing));
export const r1 = (v) => Math.round(v * 10) / 10;

export const multi = (x) => x; // clarity: a MultiPolygon is [[ring, ...holes], ...]
export const union = (list) => (list.length ? polygonClipping.union(...list) : []);
export const area = (ring) => {
  let a = 0;
  for (let i = 0; i < ring.length - 1; i++) a += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  return Math.abs(a) / 2;
};
export const polyArea = (poly) => area(poly[0]) - poly.slice(1).reduce((s, h) => s + area(h), 0);
export const dropTiny = (mp, minArea = 2) => mp.filter((p) => polyArea(p) >= minArea);

export function pointInRing(p, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
export const pointInPoly = (p, poly) => pointInRing(p, poly[0]) && !poly.slice(1).some((h) => pointInRing(p, h));
export const pointInMulti = (p, mp) => mp.some((poly) => pointInPoly(p, poly));

export function distToSegment(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}
export function distToRing(p, ring) {
  let d = Infinity;
  for (let i = 0; i < ring.length - 1; i++) d = Math.min(d, distToSegment(p, ring[i], ring[i + 1]));
  return d;
}

/** Pole of inaccessibility of a polygon (outer ring + holes), by grid search. */
export function pole(poly, step = 6) {
  const xs = poly[0].map((p) => p[0]), ys = poly[0].map((p) => p[1]);
  let best = { p: poly[0][0], d: -1 };
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += step) {
    for (let y = Math.min(...ys); y <= Math.max(...ys); y += step) {
      if (!pointInPoly([x, y], poly)) continue;
      const d = Math.min(...poly.map((r) => distToRing([x, y], r)));
      if (d > best.d) best = { p: [x, y], d };
    }
  }
  return best;
}

export const ringPath = (ring) => "M" + ring.slice(0, -1).map(([x, y]) => `${r1(x)} ${r1(y)}`).join("L") + "Z";
export const multiPath = (mp) => mp.map((poly) => poly.map(ringPath).join("")).join("");
export const linePath = (pts) => "M" + pts.map(([x, y]) => `${r1(x)} ${r1(y)}`).join("L");

export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
export function rand01(seed) {
  let t = (seed + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function edgesOf(mp) {
  const e = [];
  for (const poly of mp) for (const ring of poly) for (let i = 0; i < ring.length - 1; i++) e.push([ring[i], ring[i + 1]]);
  return e;
}
export function bboxOf(mp) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const poly of mp) for (const [x, y] of poly[0]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return [x0, y0, x1, y1];
}
export function overlapLength([a1, a2], [b1, b2]) {
  const dx = a2[0] - a1[0], dy = a2[1] - a1[1];
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return 0;
  const ux = dx / len, uy = dy / len;
  const dist = (p) => Math.abs((p[0] - a1[0]) * uy - (p[1] - a1[1]) * ux);
  if (dist(b1) > EDGE_TOL || dist(b2) > EDGE_TOL) return 0;
  const proj1 = (p) => (p[0] - a1[0]) * ux + (p[1] - a1[1]) * uy;
  const lo = Math.max(0, Math.min(proj1(b1), proj1(b2)));
  const hi = Math.min(len, Math.max(proj1(b1), proj1(b2)));
  return Math.max(0, hi - lo);
}
export const sharedLength = (pa, pb) => {
  let total = 0;
  for (const ea of edgesOf([pa])) for (const eb of edgesOf([pb])) total += overlapLength(ea, eb);
  return total;
};
