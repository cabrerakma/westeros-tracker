import { describe, expect, it } from "vitest";
// @ts-expect-error plain .mjs module without types
import { loadBoardData, loadDanceData, loadData, validateData } from "./validate-data.mjs";

const find = (d: any, id: string) => d.territories.find((t: any) => t.id === id);

describe("data files", () => {
  it("pass validation", () => {
    expect(validateData(loadData())).toEqual([]);
  });

  it("has the expected counts from the spec", () => {
    const d = loadData();
    expect(d.factions).toHaveLength(13);
    expect(d.regions).toHaveLength(11);
    expect(d.territories).toHaveLength(42);
    const perRegion: Record<string, number> = {};
    for (const t of d.territories) perRegion[t.region] = (perRegion[t.region] ?? 0) + 1;
    expect(perRegion).toEqual({
      "beyond-the-wall": 3, "the-wall": 1, "the-north": 8, "the-riverlands": 5,
      "the-westerlands": 4, "the-iron-islands": 2, "the-crownlands": 3, "the-reach": 6,
      "the-stormlands": 4, dorne: 4, "the-free-cities": 2,
    });
  });

  it("matches the home-faction decisions", () => {
    const d = loadData();
    expect(find(d, "dreadfort").homeFaction).toBe("bolton");
    expect(find(d, "riverrun").homeFaction).toBe("stark");
    expect(find(d, "eyrie")).toBeUndefined(); // the Vale is scenery
    expect(find(d, "pentos").homeFaction).toBe("targaryen");
    expect(find(d, "braavos").homeFaction).toBe("targaryen");
  });
});

describe("validator catches problems", () => {
  const fresh = () => structuredClone(loadData());

  it("asymmetric adjacency", () => {
    const d = fresh();
    find(d, "winterfell").adjacent.push("sunspear");
    expect(validateData(d).join("\n")).toMatch(/not symmetric/);
  });

  it("unknown adjacent id", () => {
    const d = fresh();
    d.territories[0].adjacent.push("nowhere");
    expect(validateData(d).join("\n")).toMatch(/does not exist/);
  });

  it("disconnected graph", () => {
    const d = fresh();
    for (const t of d.territories) t.adjacent = t.adjacent.filter((n: string) => n !== "castle-black");
    find(d, "castle-black").adjacent = [];
    expect(validateData(d).join("\n")).toMatch(/not connected/);
  });

  it("bad faction color, glyph and duplicate id", () => {
    const d = fresh();
    d.factions[0].color = "red";
    d.factions[1].glyph = "missing";
    d.factions[2].id = d.factions[3].id;
    const msg = validateData(d).join("\n");
    expect(msg).toMatch(/invalid hex color/);
    expect(msg).toMatch(/unknown glyph/);
    expect(msg).toMatch(/duplicate id/);
  });

  it("scenario missing a holder or with an unknown holder", () => {
    const d = fresh();
    delete d.scenarios[0].territories["winterfell"];
    d.scenarios[1].territories["pyke"].holder = "nobody";
    const msg = validateData(d).join("\n");
    expect(msg).toMatch(/no holder for "winterfell"/);
    expect(msg).toMatch(/holder "nobody"/);
  });

  it("a published campaign.json for an older map", () => {
    const d = fresh();
    expect(d.campaign).not.toBeNull();
    delete d.campaign.territories["winterfell"];
    d.campaign.territories["eyrie"] = { holder: "stark" };
    d.campaign.territories["pyke"].holder = "ghost";
    const msg = validateData(d).join("\n");
    expect(msg).toMatch(/no holder for "winterfell"/);
    expect(msg).toMatch(/unknown territory "eyrie"/);
    expect(msg).toMatch(/holder "ghost"/);
  });

  it("a campaign.json battle with unknown territory or faction", () => {
    const d = fresh();
    d.campaign.battles = [{ territory: "nowhere", attacker: { faction: "stark" }, defender: { faction: "nobody" } }];
    const msg = validateData(d).join("\n");
    expect(msg).toMatch(/unknown territory "nowhere"/);
    expect(msg).toMatch(/unknown faction "nobody"/);
  });

  it("empty region", () => {
    const d = fresh();
    d.regions.push({ id: "empty", name: "Empty", labelPos: [0, 0] });
    expect(validateData(d).join("\n")).toMatch(/has no territories/);
  });
});

describe("board game map", () => {
  it("is valid", () => expect(validateData(loadBoardData())).toEqual([]));
  it("catches a port that opens onto a sea next to nothing", () => {
    const data = loadBoardData();
    data.territories.find((t: { id: string }) => t.id === "winterfell").port = "sea-of-dorne";
    expect(validateData(data)).toHaveLength(1);
  });
});

describe("Dance of the Dragons map", () => {
  it("is valid", () => expect(validateData(loadDanceData())).toEqual([]));
  it("draws every area and keeps the far north out of them", () => {
    const { geo, territories } = loadDanceData();
    expect(Object.keys(geo).filter((k) => !k.startsWith("_")).sort()).toEqual(territories.map((t: { id: string }) => t.id).sort());
    expect(geo._scenery.length).toBeGreaterThan(100);
  });
});
