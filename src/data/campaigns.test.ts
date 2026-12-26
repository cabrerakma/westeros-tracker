import { describe, expect, it } from "vitest";
import { CAMPAIGNS, SHOWN_CAMPAIGNS, campaignFromAddress, campaignOf } from ".";

const { "board-game": board, westeros, dance } = CAMPAIGNS;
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

/** The house list the owner approved: "name on the map=place". */
const HOUSES: Record<string, string> = {
  "Stronghold, Undeclared":
    "Stark=Winterfell|Manderly=White Harbor|Bolton=The Dreadfort|Arryn=The Eyrie|Tully=Riverrun|Frey=The Twins|Greyjoy=Pyke|Baratheon=Storm's End|Tyrell=Highgarden|Martell=Sunspear",
  "Castle, Undeclared":
    "Karstark=Karhold|Umber=Last Hearth|Glover=Deepwood Motte|Mormont=Bear Island|Dustin=Barrowton|Reed=Greywater Watch|Grafton=Gulltown|Royce=Runestone|Redfort=Redfort|Waynwood=Ironoaks|Corbray=Heart's Home|Sunderland=The Three Sisters|Mallister=Seagard|Blackwood=Raventree Hall|Bracken=Stone Hedge|Darry=Darry|Mooton=Maidenpool|Piper=Pinkmaiden|Harlaw=Harlaw|Brune=Dyre Den|Buckler=Bronzegate|Tarth=Tarth|Caron=Nightsong|Dondarrion=Blackhaven|Swann=Stonehelm|Estermont=Estermont|Tarly=Horn Hill|Rowan=Goldengrove|Redwyne=The Arbor|Florent=Brightwater Keep|Oakheart=Old Oak|Fossoway=Cider Hall|Costayne=Three Towers|Footly=Tumbleton|Yronwood=Yronwood|Dayne=Starfall|Wyl=Wyl|Fowler=Skyreach|Uller=Hellholt",
  "Stronghold, Greens":
    "Strong=Harrenhal|Lannister=Casterly Rock|Aegon II=King's Landing|Hightower=Oldtown",
  "Castle, Greens":
    "Lefford=Golden Tooth|Westerling=The Crag|Reyne=Castamere|Crakehall=Crakehall|Farman=Fair Isle",
  "Stronghold, Blacks":
    "Rhaenyra=Dragonstone|Velaryon=Driftmark",
  "Castle, Blacks":
    "Celtigar=Claw Isle|Darklyn=Duskendale|Staunton=Rook's Rest|Massey=Stonedance|Beesbury=Honeyholt|Caswell=Bitterbridge",
};

describe("the Dance of the Dragons map", () => {
  const { territories, scenarios, defaultScenarioId } = CAMPAIGNS.dance;
  it("has the approved houses, places, castles and starting sides", () => {
    const sides: Record<string, string> = { greens: "Greens", blacks: "Blacks", neutral: "Undeclared" };
    const found: Record<string, string[]> = {};
    for (const t of territories) (found[`${t.tier === "fortress" ? "Stronghold" : "Castle"}, ${sides[scenarios[defaultScenarioId].territories[t.id].holder]}`] ??= []).push(`${t.label}=${t.name}`);
    const sorted = (list: string[]) => [...list].sort();
    expect(Object.fromEntries(Object.entries(found).map(([k, v]) => [k, sorted(v)]))).toEqual(Object.fromEntries(Object.entries(HOUSES).map(([k, v]) => [k, sorted(v.split("|"))])));
  });
  it("starts with 9 Greens, 8 Blacks and 49 Undeclared", () => {
    const counts: Record<string, number> = {};
    for (const { holder } of Object.values(scenarios[defaultScenarioId].territories)) counts[holder] = (counts[holder] ?? 0) + 1;
    expect(counts).toEqual({ greens: 9, blacks: 8, neutral: 49 });
  });
  it("has the Night's Watch and the far north as scenery only", () => {
    expect(territories.filter((t) => /watch$|wall|skagos|castle black/i.test(t.name)).map((t) => t.name)).toEqual(["Greywater Watch"]);
  });
});

describe("campaigns", () => {
  it("never share a scenario id, so a saved map always belongs to one of them", () => {
    const ids = Object.values(CAMPAIGNS).flatMap((c) => Object.keys(c.scenarios));
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of Object.values(CAMPAIGNS)) for (const id of Object.keys(c.scenarios)) expect(campaignOf(id)).toBe(c);
  });
  it.each([["", "board-game"], ["?campaign=westeros", "westeros"], ["?campaign=board-game", "board-game"], ["?campaign=narnia", "board-game"], ["?campaign=constructor", "board-game"]])("address %j opens %s when the second campaign is on", (search, id) => {
    expect(campaignFromAddress(search, [board, westeros]).id).toBe(id);
  });
  it.each(["", "?campaign=board-game", "?campaign=dance", "?campaign=westeros"])("address %j opens Westeros when the others are off", (search) => {
    expect(campaignFromAddress(search, [westeros]).id).toBe("westeros");
  });
  it("opens the Dance of the Dragons from its own link only", () => {
    expect(campaignFromAddress("?campaign=dance", [dance, westeros]).id).toBe("dance");
    expect(campaignFromAddress("", [dance, westeros]).id).toBe("westeros");
    expect(campaignFromAddress("", [board, dance, westeros]).id).toBe("board-game");
  });
  it("shows Dance of the Dragons and Westeros for now, and the plain link opens Westeros", () => {
    expect(SHOWN_CAMPAIGNS.map((c) => c.id)).toEqual(["dance", "westeros"]);
    expect(campaignFromAddress("").id).toBe("westeros");
  });
});
