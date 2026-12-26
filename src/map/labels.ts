import type { Territory } from "../types";

type Box = [x0: number, y0: number, x1: number, y1: number];
const overlap = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

export interface AreaLabel {
  area: Territory;
  name: string;
  size: number;
  x: number;
  anchor: "middle" | "start" | "end"; // under its castle, or to the right or left of it
  nameY: number;
  place: { y: number; size: number } | null; // null: no room for the place name at this zoom
}

interface Options {
  size: number; // letter height in map units
  iconScale: number;
  /** Always named, even on top of others: the selected and the hovered area. */
  first: (string | null)[];
  /** Show place names too. Off on a small screen until you zoom in. */
  places: boolean;
  /** Width of a text at letter height 1. */
  width(text: string, kind: "stronghold" | "castle" | "place"): number;
}

/** The icon around its spot, before scaling (see BoardIcon). `right` leaves room for the side's badge. */
const ICON = { bottom: 8, top: -20, half: 13, right: 28 };

/**
 * Which names fit at this zoom, without covering each other or a castle. Strongholds come first, then castles, then
 * the place names, so zooming in keeps adding names. A name goes under its castle, or beside it if that is taken.
 */
export function placeLabels(areas: Territory[], { size, iconScale, first, places, width }: Options): AreaLabel[] {
  const rank = (t: Territory) => (first.includes(t.id) ? 0 : t.tier === "fortress" ? 1 : 2);
  const order = [...areas].sort((a, b) => rank(a) - rank(b));
  const icons = areas.map((t) => ({ id: t.id, box: [t.seat[0] - ICON.half * iconScale, t.seat[1] + ICON.top * iconScale * (t.tier === "fortress" ? 1 : 0.5), t.seat[0] + ICON.half * iconScale, t.seat[1] + ICON.bottom * iconScale] as Box }));
  const taken: Box[] = [];
  const fits = (t: Territory, box: Box) => {
    if (rank(t) > 0 && (taken.some((b) => overlap(b, box)) || icons.some((i) => i.id !== t.id && overlap(i.box, box)))) return false;
    taken.push(box);
    return true;
  };
  const boxFor = (x: number, anchor: AreaLabel["anchor"], y: number, s: number, w: number): Box => {
    const left = anchor === "start" ? x : anchor === "end" ? x - w * s : x - (w * s) / 2;
    return [left - s * 0.15, y - s * 0.85, left + w * s + s * 0.15, y + s * 0.3];
  };

  const addPlace = (label: AreaLabel) => {
    const s = size * 0.9;
    const y = label.nameY + size * 1.1;
    if (fits(label.area, boxFor(label.x, label.anchor, y, s, width(label.area.name, "place")))) label.place = { y, size: s };
  };

  const labels: AreaLabel[] = [];
  for (const area of order) {
    const big = area.tier === "fortress";
    const name = big ? (area.label ?? area.name).toUpperCase() : (area.label ?? area.name);
    const [x, y] = area.seat;
    const spots: Pick<AreaLabel, "x" | "anchor" | "nameY">[] = [
      { x, anchor: "middle", nameY: y + ICON.bottom * iconScale + size },
      { x: x + ICON.right * iconScale, anchor: "start", nameY: y + size * 0.35 },
      { x: x - ICON.half * iconScale - size * 0.3, anchor: "end", nameY: y + size * 0.35 },
    ];
    const spot = spots.find((s) => fits(area, boxFor(s.x, s.anchor, s.nameY, size, width(name, big ? "stronghold" : "castle"))));
    if (!spot) continue;
    const label: AreaLabel = { area, name, size, ...spot, place: null };
    labels.push(label);
    if (rank(area) === 0) addPlace(label); // before the others, so they make room for it
  }
  if (places) for (const label of labels) if (!label.place && rank(label.area) > 0) addPlace(label);
  return labels;
}
