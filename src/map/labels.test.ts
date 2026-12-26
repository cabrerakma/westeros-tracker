import { describe, expect, it } from "vitest";
import { CAMPAIGNS } from "../data";
import { placeLabels } from "./labels";

const areas = CAMPAIGNS.dance.territories;
const width = (text: string) => text.length * 0.6;
const at = (zoom: number, first: (string | null)[] = []) => placeLabels(areas, { size: 12 / (0.45 * zoom), iconScale: zoom ** -0.55, first, places: true, width });

describe("placeLabels", () => {
  it("adds names and places as you zoom in, until all are there", () => {
    const counts = [1, 2, 4, 8].map((z) => at(z).length);
    expect(counts).toEqual([...counts].sort((a, b) => a - b));
    expect(at(8)).toHaveLength(areas.length);
    expect(at(8).every((l) => l.place)).toBe(true);
    expect(at(1).filter((l) => l.place).length).toBeLessThan(areas.length / 2);
  });
  it.each([[1], [1.5], [2], [3], [5], [2, "the-twins"], [1, "driftmark"]] as [number, string?][])("never lets two names overlap at zoom %s (selected: %s)", (zoom, selected) => {
    const boxes = at(zoom, [selected ?? null]).flatMap((l) => {
      const box = (y: number, size: number, text: string) => {
        const w = width(text) * size;
        const x = l.anchor === "start" ? l.x : l.anchor === "end" ? l.x - w : l.x - w / 2;
        return [x, y - size * 0.8, x + w, y + size * 0.2];
      };
      return [box(l.nameY, l.size, l.name), ...(l.place ? [box(l.place.y, l.place.size, l.area.name)] : [])];
    });
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]).toBe(false)));
  });
  it("names both leaders from the start", () => {
    expect(at(1).map((l) => l.name)).toEqual(expect.arrayContaining(["AEGON II", "RHAENYRA"]));
  });
  it("always names the selected area", () => {
    const hidden = areas.find((t) => !at(1).some((l) => l.area.id === t.id))!;
    expect(at(1, [hidden.id]).find((l) => l.area.id === hidden.id)?.place).toBeTruthy();
  });
});
