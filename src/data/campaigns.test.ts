import { describe, expect, it } from "vitest";
import { CAMPAIGNS, campaignFromAddress, campaignOf } from ".";

const board = CAMPAIGNS["board-game"];
const land = board.territories.filter((t) => !t.sea);
const get = (id: string) => board.territories.find((t) => t.id === id)!;

describe("the board game map", () => {
  it("has the approved areas, castles, seas and ports", () => {
    const count = (tier: string) => land.filter((t) => t.tier === tier).length;
    expect([land.length, board.territories.length - land.length, count("fortress"), count("castle"), count("none")]).toEqual([41, 12, 10, 13, 18]);
    expect(land.filter((t) => t.port).map((t) => t.id).sort()).toEqual(["dragonstone", "eastwatch", "lannisport", "oldtown", "pyke", "storms-end", "sunspear", "white-harbor", "winterfell"]);
  });
  it("starts with the approved holders", () => {
    const start = board.scenarios[board.defaultScenarioId].territories;
    const held: Record<string, number> = {};
    for (const t of land) held[start[t.id].holder] = (held[start[t.id].holder] ?? 0) + 1;
    expect(held).toEqual({ stark: 13, tyrell: 9, martell: 6, lannister: 4, "night-watch": 4, neutral: 3, baratheon: 1, greyjoy: 1 });
    expect(["the-eyrie", "kings-landing", "storms-end", "the-gift", "shipbreaker-bay", "the-narrow-sea"].map((id) => start[id].holder)).toEqual(["neutral", "lannister", "tyrell", "night-watch", "baratheon", "neutral"]);
  });
  it("connects areas as the board does, with rivers in the way and bridges across", () => {
    expect(get("winterfell").adjacent).not.toContain("greywater-watch");
    expect(get("three-towers").adjacent).not.toContain("starfall");
    expect(get("seagard").adjacent).toContain("the-twins");
    expect(get("the-gift").adjacent).toEqual(["castle-black", "karhold", "the-shadow-tower", "winterfell"]);
    expect(get("pyke").adjacent).toEqual(["ironmans-bay"]);
  });
});

describe("campaigns", () => {
  it("never share a scenario id, so a saved map always belongs to one of them", () => {
    const ids = Object.values(CAMPAIGNS).flatMap((c) => Object.keys(c.scenarios));
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of Object.values(CAMPAIGNS)) for (const id of Object.keys(c.scenarios)) expect(campaignOf(id)).toBe(c);
  });
  it.each([["", "board-game"], ["?campaign=westeros", "westeros"], ["?campaign=board-game", "board-game"], ["?campaign=narnia", "board-game"], ["?campaign=constructor", "board-game"]])("address %j opens %s when the second campaign is on", (search, id) => {
    expect(campaignFromAddress(search, true).id).toBe(id);
  });
  it.each(["", "?campaign=board-game", "?campaign=westeros"])("address %j opens Westeros when it is off", (search) => {
    expect(campaignFromAddress(search, false).id).toBe("westeros");
  });
});
