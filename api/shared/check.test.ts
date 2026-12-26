import { describe, expect, it } from "vitest";
import published from "../../public/campaign.json?raw";
import { initialState } from "../../src/state/game";
import type { GameState } from "../../src/types";
import { isValidCampaign } from "./check";

const withBattle = (): GameState => {
  const s = initialState();
  const side = (faction: string) => ({ faction, players: ["A"] });
  s.battles = [{ id: "b1", timestamp: "2026-12-01T00:00:00Z", territory: "winterfell", attacker: side("bolton"), defender: side("stark"), outcome: "draw", holderBefore: "stark", holderAfter: "stark" }];
  return JSON.parse(JSON.stringify(s));
};
const changed = (change: (s: any) => void) => { const s = withBattle(); change(s); return s; };

describe("isValidCampaign", () => {
  it("accepts the published campaign and a campaign with battles", () => {
    expect(isValidCampaign(JSON.parse(published))).toBe(true);
    expect(isValidCampaign(withBattle())).toBe(true);
  });

  it.each<[string, unknown]>([
    ["nothing", null],
    ["a list", []],
    ["an unknown version", changed((s) => { s.version = 2; })],
    ["a damaged battle", changed((s) => { s.battles[0].outcome = "x"; })],
    ["a battle in an unknown place", changed((s) => { s.battles[0].territory = "narnia"; })],
    ["a missing battle list", changed((s) => { delete s.battles; })],
    ["a damaged log line", changed((s) => { s.log = [{ id: 1 }]; })],
    ["a missing territory", changed((s) => { delete s.territories.winterfell; })],
    ["an extra territory", changed((s) => { s.territories.narnia = { holder: "stark" }; })],
    ["an unknown holder", changed((s) => { s.territories.winterfell.holder = "nobody"; })],
    ["no factions", changed((s) => { s.factions = []; })],
    ["an unknown scenario", changed((s) => { s.scenarioId = "constructor"; })],
    ["extra content", changed((s) => { s.extra = "x"; })],
  ])("refuses %s", (_, raw) => expect(isValidCampaign(raw)).toBe(false));
});

describe("isValidCampaign for each campaign", () => {
  const board = JSON.parse(JSON.stringify(initialState("board-game-start")));
  it("accepts a campaign's own map and refuses the other one's", () => {
    expect(isValidCampaign(board, "board-game")).toBe(true);
    expect(isValidCampaign(withBattle(), "westeros")).toBe(true);
    expect(isValidCampaign(board, "westeros")).toBe(false);
    expect(isValidCampaign(withBattle(), "board-game")).toBe(false);
  });
  it("refuses a map with the other campaign's scenario name on it", () => {
    expect(isValidCampaign({ ...board, scenarioId: "war-of-five-kings" }, "westeros")).toBe(false);
    expect(isValidCampaign({ ...withBattle(), scenarioId: "board-game-start" }, "board-game")).toBe(false);
  });
});

describe("isValidCampaign for the Dance of the Dragons", () => {
  const dance = JSON.parse(JSON.stringify({ ...initialState("dance-start"), players: [{ id: "1", name: "Ann", faction: "greens" }] }));
  const other = { westeros: withBattle(), "board-game": JSON.parse(JSON.stringify(initialState("board-game-start"))) };
  it("accepts its own map with players", () => expect(isValidCampaign(dance, "dance")).toBe(true));
  it.each(["westeros", "board-game"] as const)("is never mixed up with %s", (id) => {
    expect(isValidCampaign(dance, id)).toBe(false);
    expect(isValidCampaign(other[id], "dance")).toBe(false);
    expect(isValidCampaign({ ...other[id], players: [] }, id)).toBe(false);
  });
  it.each<[string, unknown]>([
    ["no player list", undefined],
    ["a player without a team", [{ id: "1", name: "Ann" }]],
    ["a player on an unknown team", [{ id: "1", name: "Ann", faction: "neutral" }]],
    ["two players with one name", [{ id: "1", name: "Ann", faction: "greens" }, { id: "2", name: "ann", faction: "blacks" }]],
  ])("refuses %s", (_, players) => {
    const { players: _old, ...rest } = dance;
    expect(isValidCampaign(players === undefined ? rest : { ...rest, players }, "dance")).toBe(false);
  });
});
