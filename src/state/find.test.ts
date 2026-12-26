import { describe, expect, it } from "vitest";
import { CAMPAIGNS } from "../data";
import { findAreas } from "./find";

const find = (typed: string, campaign = "dance") => findAreas(CAMPAIGNS[campaign].territories, typed).map((t) => t.name);

describe("findAreas", () => {
  it.each([["harren", "Harrenhal"], ["storms end", "Storm's End"], ["STORM\u2019S", "Storm's End"], ["  kings   land", "King's Landing"], ["eyrie", "The Eyrie"], ["the eyr", "The Eyrie"], ["rock", "Casterly Rock"]])("finds %j", (typed, place) => {
    expect(find(typed)[0]).toBe(place);
  });
  it.each([["strong", "Harrenhal"], ["house stark", "Winterfell"], ["aegon", "King's Landing"], ["rhaen", "Dragonstone"]])("finds %j by its house", (typed, place) => {
    expect(find(typed)[0]).toBe(place);
  });
  it("puts places that start with it first, then places before houses", () => {
    expect(find("dar")[0]).toBe("Darry");
    expect(find("dar")).toContain("Duskendale"); // Darklyn
    expect(find("tar").slice(0, 3)).toEqual(["Tarth", "Dragonstone", "Horn Hill"]); // Targaryen, Tarly
  });
  it("finds nothing for nothing, and for nonsense", () => {
    for (const typed of ["", "   ", "'", "narnia", "x("]) expect(find(typed)).toEqual([]);
  });
  it("keeps the list short, and works on every map", () => {
    expect(find("a")).toHaveLength(8);
    expect(find("winter", "westeros")).toContain("Winterfell");
    expect(find("bay", "board-game")).toContain("Bay of Ice");
  });
});
