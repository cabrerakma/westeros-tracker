// Draws the "War of the Five Kings" map: the areas of A Game of Thrones: The Board Game (second edition).
// Run: npm run generate:board. Writes src/data/board-game/.
//
// Method: scripts/source/board-map.json holds the outline of every area. Connections come from the table
// below, never from the drawing. Areas that touch but aren't connected get a wide river between them. The
// Green Fork and the Trident are drawn in full, with a bridge at the two crossings.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import polygonClipping from "polygon-clipping";
import { bboxOf, edgesOf, linePath, multiPath, distToRing, overlapLength, pointInPoly, pole, polyArea, r1, root, union } from "./map-geometry.mjs";

const drawing = JSON.parse(readFileSync(join(root, "scripts/source/board-map.json"), "utf8"));

// [name, castle, region, connected by land (each pair listed once), home if not its region's]
// castle: 2 = stronghold, 1 = castle, 0 = neither
const AREAS = {
  // The board has one area here, Castle Black, without a castle. The owner split it into the Wall's three manned castles.
  "the-shadow-tower": ["Shadow Tower", 1, "the-north", ["the-gift", "castle-black"], "night-watch"],
  "castle-black": ["Castle Black", 1, "the-north", ["the-gift", "eastwatch"], "night-watch"],
  eastwatch: ["Eastwatch", 1, "the-north", ["karhold"], "night-watch"],
  // Also added by the owner. The board counts this land as Winterfell.
  "the-gift": ["The Gift", 0, "the-north", ["winterfell", "karhold"], "night-watch"],
  karhold: ["Karhold", 0, "the-north", ["winterfell"]],
  winterfell: ["Winterfell", 2, "the-north", ["white-harbor", "the-stony-shore", "moat-cailin"]],
  "white-harbor": ["White Harbor", 1, "the-north", ["widows-watch", "moat-cailin"]],
  "the-stony-shore": ["The Stony Shore", 0, "the-north", []],
  "widows-watch": ["Widow's Watch", 0, "the-north", []],
  "greywater-watch": ["Greywater Watch", 0, "the-north", ["flints-finger", "moat-cailin", "seagard"]],
  "flints-finger": ["Flint's Finger", 1, "the-north", []],
  "moat-cailin": ["Moat Cailin", 1, "the-north", ["the-twins", "seagard"]],
  "the-fingers": ["The Fingers", 0, "the-vale", ["the-twins", "the-mountains-of-the-moon"]],
  seagard: ["Seagard", 2, "the-riverlands", ["the-twins", "riverrun"]],
  "the-twins": ["The Twins", 0, "the-riverlands", ["the-mountains-of-the-moon"]],
  pyke: ["Pyke", 2, "the-iron-islands", []],
  "the-mountains-of-the-moon": ["The Mountains of the Moon", 0, "the-vale", ["the-eyrie", "crackclaw-point"]],
  "the-eyrie": ["The Eyrie", 1, "the-vale", []],
  riverrun: ["Riverrun", 2, "the-riverlands", ["lannisport", "stoney-sept", "harrenhal"]],
  lannisport: ["Lannisport", 2, "the-westerlands", ["stoney-sept", "searoad-marches"]],
  harrenhal: ["Harrenhal", 1, "the-riverlands", ["stoney-sept", "blackwater", "crackclaw-point"]],
  dragonstone: ["Dragonstone", 2, "the-crownlands", []],
  "stoney-sept": ["Stoney Sept", 0, "the-riverlands", ["blackwater", "searoad-marches"]],
  "crackclaw-point": ["Crackclaw Point", 1, "the-crownlands", ["blackwater", "kings-landing"], "lannister"],
  "searoad-marches": ["Searoad Marches", 0, "the-reach-region", ["blackwater", "the-reach", "highgarden"]],
  blackwater: ["Blackwater", 0, "the-crownlands", ["the-reach", "kings-landing"], "lannister"],
  "kings-landing": ["King's Landing", 2, "the-crownlands", ["the-reach", "kingswood"], "lannister"],
  kingswood: ["Kingswood", 0, "the-crownlands", ["the-reach", "storms-end", "the-boneway"], "tyrell"],
  highgarden: ["Highgarden", 2, "the-reach-region", ["the-reach", "oldtown", "dornish-marches"]],
  "the-reach": ["The Reach", 1, "the-reach-region", ["dornish-marches", "the-boneway"]],
  "dornish-marches": ["Dornish Marches", 0, "the-reach-region", ["the-boneway", "three-towers", "oldtown", "princes-pass"]],
  "storms-end": ["Storm's End", 1, "the-stormlands", ["the-boneway"], "tyrell"],
  "the-boneway": ["The Boneway", 0, "dorne", ["yronwood", "princes-pass"]],
  oldtown: ["Oldtown", 2, "the-reach-region", ["three-towers"]],
  "princes-pass": ["Prince's Pass", 0, "dorne", ["three-towers", "starfall", "yronwood"]],
  "three-towers": ["Three Towers", 0, "the-reach-region", []],
  yronwood: ["Yronwood", 1, "dorne", ["sunspear", "salt-shore", "starfall"]],
  sunspear: ["Sunspear", 2, "dorne", ["salt-shore"]],
  "salt-shore": ["Salt Shore", 0, "dorne", ["starfall"]],
  starfall: ["Starfall", 1, "dorne", []],
  "the-arbor": ["The Arbor", 0, "the-reach-region", []],
};
// [name, connected seas (each pair listed once), coasts it touches, who starts with it]
// The starting factions are those with ships there at the start of the board game.
const SEAS = {
  "bay-of-ice": ["Bay of Ice", ["sunset-sea"], ["the-stony-shore", "the-shadow-tower", "winterfell", "greywater-watch", "flints-finger"], "neutral"],
  "the-shivering-sea": ["The Shivering Sea", ["the-narrow-sea"], ["eastwatch", "karhold", "winterfell", "white-harbor", "widows-watch"], "stark"],
  "the-narrow-sea": ["The Narrow Sea", ["shipbreaker-bay"], ["widows-watch", "white-harbor", "moat-cailin", "the-twins", "the-fingers", "the-mountains-of-the-moon", "the-eyrie", "crackclaw-point"], "neutral"],
  "sunset-sea": ["Sunset Sea", ["ironmans-bay", "the-golden-sound", "west-summer-sea"], ["flints-finger", "searoad-marches"], "neutral"],
  "ironmans-bay": ["Ironman's Bay", ["the-golden-sound"], ["pyke", "flints-finger", "greywater-watch", "seagard", "riverrun"], "greyjoy"],
  "the-golden-sound": ["The Golden Sound", [], ["riverrun", "lannisport", "searoad-marches"], "lannister"],
  "west-summer-sea": ["West Summer Sea", ["redwyne-straits", "east-summer-sea"], ["searoad-marches", "highgarden", "the-arbor", "three-towers", "starfall"], "neutral"],
  "redwyne-straits": ["Redwyne Straits", [], ["highgarden", "oldtown", "three-towers", "the-arbor"], "tyrell"],
  "sea-of-dorne": ["Sea of Dorne", ["east-summer-sea"], ["storms-end", "the-boneway", "yronwood", "sunspear"], "martell"],
  "east-summer-sea": ["East Summer Sea", ["shipbreaker-bay"], ["starfall", "salt-shore", "sunspear", "storms-end"], "neutral"],
  "shipbreaker-bay": ["Shipbreaker Bay", ["blackwater-bay"], ["crackclaw-point", "kingswood", "storms-end", "dragonstone"], "baratheon"],
  "blackwater-bay": ["Blackwater Bay", [], ["crackclaw-point", "kings-landing", "kingswood"], "neutral"],
};
// Area with a port: the sea it opens onto. Eastwatch's port is the owner's addition to the board's eight. Whoever holds the area has the port.
const PORTS = { eastwatch: "the-shivering-sea", winterfell: "bay-of-ice", "white-harbor": "the-narrow-sea", pyke: "ironmans-bay", lannisport: "the-golden-sound", dragonstone: "shipbreaker-bay", "storms-end": "shipbreaker-bay", oldtown: "redwyne-straits", sunspear: "east-summer-sea" };
const REGIONS = { "the-north": "The North", "the-riverlands": "The Riverlands", "the-vale": "The Vale", "the-iron-islands": "The Iron Islands", "the-westerlands": "The Westerlands", "the-crownlands": "The Crownlands", "the-reach-region": "The Reach", "the-stormlands": "The Stormlands", dorne: "Dorne" };

// The faction each region normally belongs to, as on the first map. The Vale stays unclaimed.
const REGION_HOME = { "the-north": "stark", "the-riverlands": "stark", "the-vale": "neutral", "the-iron-islands": "greyjoy", "the-westerlands": "lannister", "the-crownlands": "baratheon", "the-reach-region": "tyrell", "the-stormlands": "baratheon", dorne: "martell" };

const ids = Object.keys(AREAS);
const seaIds = Object.keys(SEAS);
const area = Object.fromEntries(ids.map((id) => { const [name, castle, region, links, home] = AREAS[id]; return [id, { name, castle, region, links, home }]; }));
const problems = [];

// ---------------------------------------------------------------- areas
const largest = (mp) => mp.reduce((m, p) => (polyArea(p) > polyArea(m) ? p : m));
const mix = ([ax, ay], [bx, by], t) => [ax + (bx - ax) * t, ay + (by - ay) * t];
/** Round off corners (Chaikin). Closed shapes repeat their first point at the end. */
function smooth(points, times, closed) {
  let p = points;
  for (let n = 0; n < times; n++) {
    const next = p.flatMap((a, i) => (i < p.length - 1 || closed ? [mix(a, p[(i + 1) % p.length], 0.25), mix(a, p[(i + 1) % p.length], 0.75)] : []));
    p = closed ? next : [p[0], ...next.slice(1, -1), p.at(-1)];
  }
  return closed ? [...p, p[0]] : p;
}
const close = (points) => [...points, points[0]];
// An area can have small islands of its own: Tarth belongs to Storm's End.
const islets = (id) => (drawing.islets[id] ?? []).map((ring) => [smooth(ring, 2, true)]);
const shapes = Object.fromEntries(ids.map((id) => [id, drawing.areas[id] ? [[close(drawing.areas[id])], ...islets(id)] : []]));
for (const id of ids) {
  if (!shapes[id].length) problems.push(`${id} has no land`);
  else if (!shapes[id].some((p) => pointInPoly(drawing.seats[id], p))) problems.push(`${id}: its castle is outside it`);
}

// ---------------------------------------------------------------- connections
const adj = Object.fromEntries([...ids, ...seaIds].map((id) => [id, new Set()]));
const link = (a, b) => { if (!adj[a] || !adj[b] || adj[a].has(b)) throw new Error(`bad connection ${a} ~ ${b}`); adj[a].add(b); adj[b].add(a); };
for (const id of ids) for (const n of area[id].links) link(id, n);
const landPairs = new Set(ids.flatMap((a) => [...adj[a]].map((b) => [a, b].sort().join("~"))));
for (const id of seaIds) for (const n of [...SEAS[id][1], ...SEAS[id][2]]) link(id, n);
for (const [id, sea] of Object.entries(PORTS)) if (!adj[id].has(sea)) problems.push(`the port of ${id} opens onto ${sea}, which it isn't connected to`);

const MIN_TOUCH = 9; // map units; a shorter border is too small to see
// Wide rivers that can be crossed, at a bridge.
const BRIDGED = [["seagard", "the-twins"], ["the-mountains-of-the-moon", "crackclaw-point"]].map((p) => p.sort().join("~"));
const barriers = [];
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
  const [a, b] = [ids[i], ids[j]];
  const segs = [];
  let total = 0;
  for (const ea of edgesOf(shapes[a])) for (const eb of edgesOf(shapes[b])) {
    const l = overlapLength(ea, eb);
    if (l > 0.01) { total += l; segs.push(Math.hypot(ea[1][0] - ea[0][0], ea[1][1] - ea[0][1]) <= Math.hypot(eb[1][0] - eb[0][0], eb[1][1] - eb[0][1]) ? ea : eb); }
  }
  const linked = landPairs.has([a, b].sort().join("~"));
  if (linked && total < MIN_TOUCH) problems.push(`${a} ~ ${b} are connected but share only ${total.toFixed(1)}`);
  const bridged = BRIDGED.includes([a, b].sort().join("~"));
  if ((!linked || bridged) && total > 1) { barriers.push({ a, b, total, segs }); console.log(`  river between ${a} and ${b} (${total.toFixed(0)})${bridged ? ", bridged" : ""}`); }
}

// ---------------------------------------------------------------- seas
// The drawn seas run under the coast, so cutting the land away leaves shapes that fit it exactly.
const land = union(ids.map((id) => shapes[id]));
const [mapW, mapH] = drawing.size;
const frame = [[close([[0, 0], [mapW, 0], [mapW, mapH], [0, mapH]])]];
const seaShapes = Object.fromEntries(seaIds.map((id) => [id, polygonClipping.difference(polygonClipping.intersection([[close(drawing.seas[id])]], frame), land).filter((p) => polyArea(p) > 3)]));
const uncovered = polygonClipping.difference(frame, land, ...Object.values(seaShapes)).filter((p) => polyArea(p) > 3);
for (const p of uncovered) problems.push(`water near ${p[0][0].map(r1)} belongs to no sea (${polyArea(p).toFixed(0)})`);
/** Length of coast or border two shapes share, sampled along the first one. */
const near = (a, b) => {
  let total = 0;
  for (const poly of a) for (const ring of poly) for (let i = 0; i < ring.length - 1; i++) {
    const [p, q] = [ring[i], ring[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(l / 2);
    for (let k = 0; k < n; k++) { const m = mix(p, q, (k + 0.5) / n); if (b.some((r) => r.some((x) => distToRing(m, x) < 0.3))) total += l / n; }
  }
  return total;
};
for (const [i, id] of seaIds.entries()) {
  if (!seaShapes[id].some((p) => pointInPoly(drawing.seaSpots[id], p))) problems.push(`${id}: its name is outside it`);
  for (const o of [...seaIds.slice(i + 1), ...ids]) {
    const touch = near(seaShapes[id], seaShapes[o] ?? shapes[o]), linked = adj[id].has(o);
    if (linked && touch < MIN_TOUCH) problems.push(`${id} ~ ${o} are connected but share only ${touch.toFixed(1)}`);
    if (!linked && touch > 1) problems.push(`${id} ~ ${o} touch (${touch.toFixed(1)}) but aren't connected`);
  }
}
// Borders between seas, each drawn once: drawn from both sides, the dashes would fill each other's gaps.
const seaBorders = [];
for (const [i, a] of seaIds.entries()) for (const b of seaIds.slice(i + 1)) {
  if (!adj[a].has(b)) continue;
  for (const poly of seaShapes[a]) for (const ring of poly) {
    const shared = ring.slice(0, -1).map((p, k) => { const m = mix(p, ring[k + 1], 0.5); return seaShapes[b].some((q) => q.some((r) => distToRing(m, r) < 0.05)); });
    const n = shared.length, start = shared.findIndex((on, k) => on && !shared[(k + n - 1) % n]);
    let run = null;
    for (let j = 0; start >= 0 && j <= n; j++) {
      const k = (start + j) % n;
      if (j < n && shared[k]) (run ??= [ring[k]]).push(ring[k + 1]);
      else if (run) { seaBorders.push(linePath(run)); run = null; }
    }
  }
}

// ---------------------------------------------------------------- write
const regionShapes = Object.fromEntries(Object.keys(REGIONS).map((r) => [r, union(ids.filter((id) => area[id].region === r).flatMap((id) => shapes[id]).map((p) => [p]))]));
const geo = {
  _comment: "Generated by scripts/generate-board-map.mjs. Re-running overwrites it.",
  _viewBox: [0, 0, ...drawing.size],
  ...Object.fromEntries(ids.map((id) => [id, multiPath(shapes[id])])),
  ...Object.fromEntries(seaIds.map((id) => [id, multiPath(seaShapes[id])])),
  _regions: Object.fromEntries(Object.entries(regionShapes).map(([r, mp]) => [r, multiPath(mp)])),
  _sceneryLabels: [],
  _seaLinks: [],
  _seaBorders: seaBorders,
  _ports: Object.fromEntries(Object.keys(PORTS).map((id) => [id, drawing.ports[id]])),
  _lakes: [],
  _rivers: [
    ...drawing.rivers.map((line) => ({ name: null, size: 0, d: linePath(smooth(line, 2, false)) })),
    ...barriers.map((b) => ({ name: null, size: 3, d: b.segs.map(linePath).join("") })),
  ],
  _bridges: drawing.bridges,
  // The holder's ship goes under the sea's name, or beside it where there is no room below.
  _shipBeside: ["ironmans-bay"],
  _roads: [],
  _mountains: drawing.peaks,
  _trees: drawing.trees,
  _scenery: multiPath(drawing.scenery.map((ring) => [smooth(ring, 2, true)])),
};
const landAreas = ids.map((id) => ({ id, name: area[id].name, region: area[id].region, homeFaction: area[id].home ?? REGION_HOME[area[id].region], tier: ["none", "castle", "fortress"][area[id].castle], ...(PORTS[id] && { port: PORTS[id] }), seat: drawing.seats[id], adjacent: [...adj[id]].sort() }));
const seaAreas = seaIds.map((id) => ({ id, name: SEAS[id][0], region: "the-seas", homeFaction: SEAS[id][3], tier: "none", sea: true, seat: drawing.seaSpots[id], adjacent: [...adj[id]].sort() }));
const territories = [...landAreas, ...seaAreas];
const regions = Object.entries(REGIONS).map(([id, name]) => {
  const biggest = largest(regionShapes[id]);
  const spot = pole(biggest);
  if (id === "the-iron-islands") { const b = bboxOf(regionShapes[id]); return { id, name, labelPos: [r1(b[0] - 12), r1((b[1] + b[3]) / 2)], labelSize: 15, labelRotate: -90 }; }
  return { id, name, labelPos: spot.p.map(r1), labelSize: r1(Math.max(13, Math.min(36, (2.1 * spot.d) / (name.replace(/^The /, "").length * 0.85)))) };
});
const out = join(root, "src/data/board-game");
mkdirSync(out, { recursive: true });
const write = (file, data, indent) => writeFileSync(join(out, file), JSON.stringify(data, null, indent) + "\n");
write("territories.geo.json", geo);
write("territories.json", territories, 2);
write("regions.json", regions, 2);
console.log(`Wrote ${ids.length} land areas, ${seaIds.length} seas (${seaBorders.length} border lines), ${Object.keys(PORTS).length} ports and ${landPairs.size} land connections.`);
if (problems.length) {
  console.error("PROBLEMS:\n  - " + problems.join("\n  - "));
  process.exit(1);
}
