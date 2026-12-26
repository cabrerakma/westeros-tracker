// Draws the "Dance of the Dragons" map: one area per noble house, on the real coastline.
// Run: npm run generate:dance. Writes src/data/dance/ (except factions.json, which is edited by hand).
//
// Method: every spot of a region belongs to the house whose seat is nearest, with some noise so borders wander.
// That is worked out on a fine grid, then turned into smooth lines which neighbors share exactly, and cut to the
// region's own outline. The owner approved the result as a picture (2026-12-26), so keep the constants as they are.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import polygonClipping from "polygon-clipping";
import { distToSegment, multiPath, pole, polyArea, r1, root, src, union } from "./map-geometry.mjs";

// id: [house, place, castle (2 = stronghold, 1 = castle), region, seat (source place or [lon, lat]), icon, start, name on the map]
// The icon isn't always at the seat: crowded ones were moved to make room for names.
const HOUSES = {
  // The North
  "winterfell": ["Stark", "Winterfell", 2, "the-north", "Winterfell", [601, 598]],
  "white-harbor": ["Manderly", "White Harbor", 2, "the-north", "White Harbor", [710, 839]],
  "the-dreadfort": ["Bolton", "The Dreadfort", 2, "the-north", "The Dreadfort", [847, 563]],
  "karhold": ["Karstark", "Karhold", 1, "the-north", "Karhold", [1018, 465]],
  "last-hearth": ["Umber", "Last Hearth", 1, "the-north", "Last Hearth", [822, 380]],
  "deepwood-motte": ["Glover", "Deepwood Motte", 1, "the-north", "Deepwood Motte", [421, 471]],
  "bear-island": ["Mormont", "Bear Island", 1, "the-north", [10.52,32], [418, 350]],
  "barrowton": ["Dustin", "Barrowton", 1, "the-north", "Barrowton", [446, 816]],
  "greywater-watch": ["Reed", "Greywater Watch", 1, "the-north", "Greywater Watch", [572, 1012]],
  // The Vale
  "the-eyrie": ["Arryn", "The Eyrie", 2, "the-vale", "The Eyrie", [848, 1260]],
  "gulltown": ["Grafton", "Gulltown", 1, "the-vale", "Gulltown", [1050, 1312]],
  "runestone": ["Royce", "Runestone", 1, "the-vale", "Runestone", [1088, 1260]],
  "redfort": ["Redfort", "Redfort", 1, "the-vale", "Redfort", [928, 1318]],
  "ironoaks": ["Waynwood", "Ironoaks", 1, "the-vale", "Ironoaks", [972, 1253]],
  "hearts-home": ["Corbray", "Heart's Home", 1, "the-vale", "Heart's Home", [890, 1187]],
  "the-three-sisters": ["Sunderland", "The Three Sisters", 1, "the-vale", "Sisterton", [796, 980]],
  // Riverlands
  "riverrun": ["Tully", "Riverrun", 2, "the-riverlands", "Riverrun", [543, 1385]],
  "the-twins": ["Frey", "The Twins", 2, "the-riverlands", "The Twins", [543, 1156]],
  "seagard": ["Mallister", "Seagard", 1, "the-riverlands", "Seagard", [548, 1222]],
  "raventree-hall": ["Blackwood", "Raventree Hall", 1, "the-riverlands", "Raventree Hall", [642, 1446]],
  "stone-hedge": ["Bracken", "Stone Hedge", 1, "the-riverlands", "Stone Hedge", [634, 1372]],
  "harrenhal": ["Strong", "Harrenhal", 2, "the-riverlands", "Harrenhal", [724, 1522], "greens"],
  "darry": ["Darry", "Darry", 1, "the-riverlands", "Darry", [730, 1391]],
  "maidenpool": ["Mooton", "Maidenpool", 1, "the-riverlands", "Maidenpool", [858, 1454]],
  "pinkmaiden": ["Piper", "Pinkmaiden", 1, "the-riverlands", "Pinkmaiden", [529, 1472]],
  // The Iron Islands
  "pyke": ["Greyjoy", "Pyke", 2, "the-iron-islands", "Pyke", [242, 1276]],
  "harlaw": ["Harlaw", "Harlaw", 1, "the-iron-islands", "Ten Towers", [346, 1268]],
  // The Westerlands
  "casterly-rock": ["Lannister", "Casterly Rock", 2, "the-westerlands", "Lannisport", [270, 1572], "greens"],
  "golden-tooth": ["Lefford", "Golden Tooth", 1, "the-westerlands", "Golden Tooth", [420, 1486], "greens"],
  "the-crag": ["Westerling", "The Crag", 1, "the-westerlands", "The Crag", [345, 1392], "greens"],
  "castamere": ["Reyne", "Castamere", 1, "the-westerlands", "Castamere", [326, 1476], "greens"],
  "crakehall": ["Crakehall", "Crakehall", 1, "the-westerlands", "Crakehall", [232, 1716], "greens"],
  "fair-isle": ["Farman", "Fair Isle", 1, "the-westerlands", "Faircastle", [246, 1494], "greens"],
  // Crownsland
  "kings-landing": ["Targaryen", "King's Landing", 2, "the-crownlands", "King's Landing", [809, 1640], "greens", "Aegon II"],
  "dragonstone": ["Targaryen", "Dragonstone", 2, "the-crownlands", "Dragonstone", [1085, 1477], "blacks", "Rhaenyra"],
  "driftmark": ["Velaryon", "Driftmark", 2, "the-crownlands", [23.55,6.6], [1000, 1535], "blacks"],
  "claw-isle": ["Celtigar", "Claw Isle", 1, "the-crownlands", [25.4,8.8], [1106, 1402], "blacks"],
  "duskendale": ["Darklyn", "Duskendale", 1, "the-crownlands", "Duskendale", [894, 1552], "blacks"],
  "rooks-rest": ["Staunton", "Rook's Rest", 1, "the-crownlands", "Rook's Rest", [942, 1478], "blacks"],
  "stonedance": ["Massey", "Stonedance", 1, "the-crownlands", "Stonedance", [1002, 1650], "blacks"],
  "dyre-den": ["Brune", "Dyre Den", 1, "the-crownlands", "Dyre Den", [1038, 1410]],
  // Stormlands
  "storms-end": ["Baratheon", "Storm's End", 2, "the-stormlands", "Storm's End", [978, 1842]],
  "bronzegate": ["Buckler", "Bronzegate", 1, "the-stormlands", "Bronzegate", [945, 1762]],
  "tarth": ["Tarth", "Tarth", 1, "the-stormlands", "Evenfall Hall", [1080, 1810]],
  "nightsong": ["Caron", "Nightsong", 1, "the-stormlands", "Nightsong", [592, 1962]],
  "blackhaven": ["Dondarrion", "Blackhaven", 1, "the-stormlands", "Blackhaven", [753, 1953]],
  "stonehelm": ["Swann", "Stonehelm", 1, "the-stormlands", "Stonehelm", [854, 1962]],
  "estermont": ["Estermont", "Estermont", 1, "the-stormlands", "Greenstone", [1022, 2010]],
  // The Reach
  "highgarden": ["Tyrell", "Highgarden", 2, "the-reach", "Highgarden", [424, 1949]],
  "oldtown": ["Hightower", "Oldtown", 2, "the-reach", "Oldtown", [288, 2124], "greens"],
  "honeyholt": ["Beesbury", "Honeyholt", 1, "the-reach", "Honeyholt", [343, 2068], "blacks"],
  "bitterbridge": ["Caswell", "Bitterbridge", 1, "the-reach", "Bitterbridge", [594, 1788], "blacks"],
  "horn-hill": ["Tarly", "Horn Hill", 1, "the-reach", "Horn Hill", [428, 2026]],
  "goldengrove": ["Rowan", "Goldengrove", 1, "the-reach", "Goldengrove", [427, 1788]],
  "the-arbor": ["Redwyne", "The Arbor", 1, "the-reach", [5.4,-9.9], [206, 2304]],
  "brightwater-keep": ["Florent", "Brightwater Keep", 1, "the-reach", "Brightwater Keep", [272, 2004]],
  "old-oak": ["Oakheart", "Old Oak", 1, "the-reach", "Old Oak", [269, 1830]],
  "cider-hall": ["Fossoway", "Cider Hall", 1, "the-reach", "Cider Hall", [526, 1881]],
  "three-towers": ["Costayne", "Three Towers", 1, "the-reach", "Three Towers", [262, 2194]],
  "tumbleton": ["Footly", "Tumbleton", 1, "the-reach", "Tumbleton", [703, 1714]],
  // Dorne
  "sunspear": ["Martell", "Sunspear", 2, "dorne", "Sunspear", [1052, 2222]],
  "yronwood": ["Yronwood", "Yronwood", 1, "dorne", "Yronwood", [707, 2140]],
  "starfall": ["Dayne", "Starfall", 1, "dorne", "Starfall", [457, 2197]],
  "wyl": ["Wyl", "Wyl", 1, "dorne", "Wyl", [740, 2022]],
  "skyreach": ["Fowler", "Skyreach", 1, "dorne", "Skyreach", [582, 2157]],
  "hellholt": ["Uller", "Hellholt", 1, "dorne", "Hellholt", [676, 2242]],
};
const REGIONS = {
  "the-north": ["The North", "The North"],
  "the-vale": ["The Vale", "The Vale"],
  "the-riverlands": ["The Riverlands", "Riverlands"],
  "the-iron-islands": ["The Iron Islands", "The Iron Islands"],
  "the-westerlands": ["The Westerlands", "The Westerlands"],
  "the-crownlands": ["The Crownlands", "Crownsland"],
  "the-stormlands": ["The Stormlands", "Stormlands"],
  "the-reach": ["The Reach", "The Reach"],
  dorne: ["Dorne", "Dorne"],
};

// ---------------------------------------------------------------- grid
// Worked out in the draft picture's pixels, written in map units 1000 wide.
const W = 1311, H = 2374, UNIT = 1000 / W;
const px = ([lon, lat]) => [(lon - 1.5) * 46, (39.6 - lat) * 46];
const toPx = (mp) => mp.map((poly) => poly.map((ring) => ring.map(px)));

const hash = (x, y, s) => { const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); };
const noise = (x, y, s) => {
  const X = Math.floor(x), Y = Math.floor(y), f = x - X, h = y - Y, u = f * f * (3 - 2 * f), v = h * h * (3 - 2 * h);
  return (hash(X, Y, s) * (1 - u) + hash(X + 1, Y, s) * u) * (1 - v) + (hash(X, Y + 1, s) * (1 - u) + hash(X + 1, Y + 1, s) * u) * v - 0.5;
};
const warp = (x, y, s) => noise(x / 70, y / 70, s) * 46 + noise(x / 26, y / 26, s + 9) * 18 + noise(x / 10, y / 10, s + 5) * 6;
const WARP_TOP = 138; // the noise was fixed before land was added at the top of the picture

const ids = Object.keys(HOUSES);
const seats = ids.map((id) => px(Array.isArray(HOUSES[id][4]) ? HOUSES[id][4] : src.locations[HOUSES[id][4]]));

// Skagos and the islets around it are scenery, like everything from the Night's Watch north.
const isFarNorth = (poly) => poly[0].every(([x, y]) => x > 940 && y < 320);
const regionShape = {};
const scenery = [...toPx(src.political["The Gift"]), ...toPx(src.political.Wildlings)];
for (const [id, [, source]] of Object.entries(REGIONS)) {
  const all = toPx(src.political[source]);
  regionShape[id] = union(all.filter((p) => !isFarNorth(p)).map((p) => [p]));
  scenery.push(...all.filter(isFarNorth));
}

const own = new Int16Array(W * H).fill(-1); // which house holds each grid cell
const regionOf = new Int8Array(W * H).fill(-1);
Object.values(regionShape).forEach((mp, r) => {
  for (let y = 0; y < H; y++) {
    const cuts = [];
    for (const poly of mp) for (const ring of poly) for (let i = 0; i + 1 < ring.length; i++) {
      const [ax, ay] = ring[i], [bx, by] = ring[i + 1], Y = y + 0.5;
      if (ay > Y !== by > Y) cuts.push(ax + ((Y - ay) * (bx - ax)) / (by - ay));
    }
    cuts.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2) for (let x = Math.max(0, Math.ceil(cuts[i] - 0.5)); x + 0.5 < cuts[i + 1] && x < W; x++) regionOf[y * W + x] = r;
  }
});
const inRegion = Object.keys(REGIONS).map((r) => ids.map((id, i) => i).filter((i) => HOUSES[ids[i]][3] === r));
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const r = regionOf[y * W + x];
  if (r < 0) continue;
  const X = x + warp(x, y - WARP_TOP, 1), Y = y + warp(x, y - WARP_TOP, 2);
  let best = Infinity;
  for (const i of inRegion[r]) {
    const d = (X - seats[i][0]) ** 2 + (Y - seats[i][1]) ** 2;
    if (d < best) { best = d; own[y * W + x] = i; }
  }
}

// A scrap of land cut off from the rest of its house goes to the neighbor it touches most. Islands touch nobody and stay.
{
  const seen = new Uint8Array(W * H), parts = [];
  for (let start = 0; start < W * H; start++) {
    if (seen[start] || own[start] < 0) continue;
    const house = own[start], cells = [start], touches = {};
    seen[start] = 1;
    for (let q = 0; q < cells.length; q++) for (const n of [cells[q] - 1, cells[q] + 1, cells[q] - W, cells[q] + W]) {
      if (n < 0 || n >= W * H || own[n] < 0 || regionOf[n] !== regionOf[start]) continue;
      if (own[n] !== house) touches[own[n]] = (touches[own[n]] ?? 0) + 1;
      else if (!seen[n]) { seen[n] = 1; cells.push(n); }
    }
    parts.push({ house, cells, touches });
  }
  const main = {};
  for (const p of parts) if (!main[p.house] || p.cells.length > main[p.house].cells.length) main[p.house] = p;
  for (const p of parts) {
    const to = Object.entries(p.touches).sort((a, b) => b[1] - a[1])[0];
    if (main[p.house] !== p && to) for (const c of p.cells) own[c] = +to[0];
  }
}

// ---------------------------------------------------------------- neighbors
const border = {};
for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) for (const n of [1, W]) {
  const a = own[y * W + x], b = own[y * W + x + n];
  if (a >= 0 && b >= 0 && a !== b) { const k = Math.min(a, b) + "," + Math.max(a, b); border[k] = (border[k] ?? 0) + 1; }
}
const adjacent = Object.fromEntries(ids.map((id) => [id, []]));
for (const [k, length] of Object.entries(border)) {
  if (length < 5) continue; // meeting at a corner doesn't count
  const [a, b] = k.split(",").map((i) => ids[i]);
  adjacent[a].push(b);
  adjacent[b].push(a);
}

// ---------------------------------------------------------------- grid to shapes
/** Average each point with its neighbors on the line. Ends stay put, so lines that meet still meet. */
function smooth(line, rounds) {
  const loop = String(line[0]) === String(line[line.length - 1]);
  let p = line;
  for (let r = 0; r < rounds; r++) {
    const n = p.length - 1;
    const at = (i) => p[loop ? (i + n) % n : i];
    p = p.map((q, i) => (!loop && (i === 0 || i === n) ? q : [0, 1].map((d) => (at(i - 1)[d] + 2 * q[d] + at(i + 1)[d]) / 4)));
    if (loop) p[n] = p[0];
  }
  return p;
}
/** Drop points that lie within `tolerance` of the line without them (Douglas-Peucker). */
function simplify(line, tolerance) {
  if (line.length < 3) return line;
  const a = line[0], b = line[line.length - 1];
  let far = 0, at = 0;
  for (let i = 1; i < line.length - 1; i++) {
    const d = String(a) === String(b) ? Math.hypot(line[i][0] - a[0], line[i][1] - a[1]) : distToSegment(line[i], a, b);
    if (d > far) { far = d; at = i; }
  }
  if (far <= tolerance) return [a, b];
  return [...simplify(line.slice(0, at + 1), tolerance).slice(0, -1), ...simplify(line.slice(at), tolerance)];
}
const round = ([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100];

/** House index -> shape, for one region. */
function regionToHouses(r, outline) {
  const all = outline.flat(2);
  const x0 = Math.max(0, Math.floor(Math.min(...all.map((p) => p[0]))) - 4), x1 = Math.min(W, Math.ceil(Math.max(...all.map((p) => p[0]))) + 4);
  const y0 = Math.max(0, Math.floor(Math.min(...all.map((p) => p[1]))) - 4), y1 = Math.min(H, Math.ceil(Math.max(...all.map((p) => p[1]))) + 4);
  const w = x1 - x0, h = y1 - y0, lab = new Int16Array(w * h).fill(-1);
  // Spread each house over the sea and the regions beside it. The region's outline cuts that off again.
  const queue = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = (y + y0) * W + x + x0; if (regionOf[c] === r) { lab[y * w + x] = own[c]; queue.push(y * w + x); } }
  for (let q = 0; q < queue.length; q++) {
    const c = queue[q], x = c % w;
    for (const n of [x > 0 ? c - 1 : -1, x < w - 1 ? c + 1 : -1, c - w, c + w]) if (n >= 0 && n < w * h && lab[n] < 0) { lab[n] = lab[c]; queue.push(n); }
  }
  // Two cells of a house touching only at a corner would make its outline cross itself.
  for (let again = true; again; ) {
    again = false;
    for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
      const c = y * w + x, a = lab[c], b = lab[c + 1], d = lab[c + w], e = lab[c + w + 1];
      if ((a === e && a !== b && a !== d) || (b === d && b !== a && b !== e)) { lab[c + 1] = a; if (b === d) lab[c + w + 1] = d; again = true; }
    }
  }
  const L = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : lab[y * w + x]);
  // Border steps leaving a grid corner: [dx, dy, house on the left, house on the right].
  const steps = (x, y) => [[1, 0, L(x, y - 1), L(x, y)], [-1, 0, L(x - 1, y), L(x - 1, y - 1)], [0, 1, L(x, y), L(x - 1, y)], [0, -1, L(x - 1, y - 1), L(x, y - 1)]].filter((s) => s[2] !== s[3]);
  const used = new Set(), key = (x, y, dx, dy) => (dx + dy > 0 ? `${x},${y},${dx}` : `${x + dx},${y + dy},${-dx || 0}`);
  const lines = [];
  const walk = (x, y, step) => {
    const line = [[x, y]], [, , left, right] = step;
    let [dx, dy] = step;
    for (;;) {
      used.add(key(x, y, dx, dy));
      x += dx; y += dy;
      line.push([x, y]);
      const next = steps(x, y);
      if (next.length !== 2) break;
      const on = next.find((s) => !used.has(key(x, y, s[0], s[1])));
      if (!on) break;
      [dx, dy] = on;
    }
    const drawn = simplify(smooth(line, 14), 0.35).map(([a, b]) => round([a + x0, b + y0]));
    if (drawn.length > 1) lines.push({ left, right, points: drawn });
  };
  for (const junctionsOnly of [true, false]) for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) {
    const out = steps(x, y);
    if (junctionsOnly && out.length === 2) continue;
    for (const s of out) if (!used.has(key(x, y, s[0], s[1]))) walk(x, y, s);
  }
  const shapes = {};
  for (const i of inRegion[r]) {
    const sides = lines.flatMap((l) => [...(l.left === i ? [l.points] : []), ...(l.right === i ? [[...l.points].reverse()] : [])]);
    const rings = [];
    while (sides.length) {
      const ring = [...sides.pop()];
      while (String(ring[0]) !== String(ring[ring.length - 1])) {
        const k = sides.findIndex((s) => String(s[0]) === String(ring[ring.length - 1]));
        if (k < 0) throw new Error(`${ids[i]}: its border doesn't close`);
        ring.push(...sides.splice(k, 1)[0].slice(1));
      }
      if (ring.length > 3) rings.push([ring]);
    }
    shapes[i] = polygonClipping.intersection(polygonClipping.xor(...rings), outline).filter((p) => polyArea(p) >= 6);
  }
  return shapes;
}

const toUnits = (mp) => mp.map((poly) => poly.map((ring) => ring.map(([x, y]) => [x * UNIT, y * UNIT])));
const shapes = {};
Object.values(regionShape).forEach((outline, r) => {
  const rounded = outline.map((poly) => poly.map((ring) => ring.map(round)));
  for (const [i, mp] of Object.entries(regionToHouses(r, rounded))) shapes[ids[i]] = toUnits(mp);
});

// ---------------------------------------------------------------- write
const largest = (mp) => mp.reduce((a, b) => (polyArea(b) > polyArea(a) ? b : a));
const ABOVE = -300; // the far north runs off the top of the map
const crop = [[[-2000, ABOVE], [4000, ABOVE], [4000, H], [-2000, H], [-2000, ABOVE]]];
const wall = [[20.82, 34.77], ...src.wall, [16.05, 35.08], [15.6, 34.85], [15.2, 34.45]].map(px); // reaches both coasts
const geo = {
  _comment: "Generated by scripts/generate-dance-map.mjs. Re-running overwrites it.",
  _viewBox: [0, 0, 1000, 1840], // a little sea below, for the name of The Arbor
  ...Object.fromEntries(ids.map((id) => [id, multiPath(shapes[id])])),
  _regions: Object.fromEntries(Object.entries(regionShape).map(([r, mp]) => [r, multiPath(toUnits(mp))])),
  _scenery: multiPath(toUnits(polygonClipping.intersection(union(scenery.map((p) => [p])), crop))),
  _sceneryLabels: [{ name: "Beyond the Wall", pos: [558, 79], size: 15 }, { name: "The Night's Watch", pos: [603, 203], size: 15 }],
  _wall: wall.map(([x, y]) => [r1(x * UNIT), r1(y * UNIT)]),
  _seaLinks: [], _lakes: [], _rivers: [], _roads: [], _mountains: [],
};
const territories = ids.map((id) => {
  const [house, name, castle, region, , icon, start = "neutral", label = house] = HOUSES[id];
  return { id, name, label, seatHouse: `House ${house}`, region, homeFaction: start, tier: castle === 2 ? "fortress" : "castle", seat: icon.map((v) => r1(v * UNIT)), adjacent: adjacent[id].sort() };
});
const regions = Object.entries(REGIONS).map(([id, [name]]) => {
  const spot = pole(largest(toUnits(regionShape[id])));
  return { id, name, labelPos: spot.p.map(r1), labelSize: 22 };
});
const out = join(root, "src/data/dance");
mkdirSync(out, { recursive: true });
const write = (file, data, indent) => writeFileSync(join(out, file), JSON.stringify(data, null, indent) + "\n");
write("territories.geo.json", geo);
write("territories.json", territories, 2);
write("regions.json", regions, 2);

const missing = ids.filter((id) => !shapes[id]?.length);
const land = (mp) => mp.reduce((s, p) => s + polyArea(p), 0);
const gap = Object.keys(REGIONS).map((r) => [r, land(toUnits(regionShape[r])) - ids.filter((id) => HOUSES[id][3] === r).reduce((s, id) => s + land(shapes[id]), 0)]);
console.log(`Wrote ${ids.length} areas, ${Object.values(adjacent).flat().length / 2} land borders. Land not in any area, by region: ${gap.map(([r, a]) => `${r} ${a.toFixed(1)}`).join(", ")}`);
if (missing.length) { console.error("No shape for: " + missing.join(", ")); process.exit(1); }
