import type { Campaign, Faction, Region, Scenario, Territory } from "../types";
import factions from "./factions.json";
import regions from "./regions.json";
import territories from "./territories.json";
import warOfFiveKings from "./scenarios/war-of-five-kings.json";
import blank from "./scenarios/blank.json";
import boardRegions from "./board-game/regions.json";
import boardTerritories from "./board-game/territories.json";
import danceFactions from "./dance/factions.json";
import danceRegions from "./dance/regions.json";
import danceTerritories from "./dance/territories.json";

/**
 * The second campaign, "War of the Five Kings" on the board game map. Off until the owner has decided how it
 * will be played: no menu, and every link opens Westeros. Before turning it on, board-game.json must exist in Azure.
 */
export const SECOND_CAMPAIGN: boolean = false;

/** The third campaign, "Dance of the Dragons". Off until the owner says so. First, dance-of-the-dragons.json must exist in Azure. */
export const DANCE_CAMPAIGN: boolean = false;

export const FACTIONS = factions as Faction[];

const byId = <T extends { id: string }>(list: T[]): Record<string, T> => Object.fromEntries(list.map((x) => [x.id, x]));

const BOARD_TERRITORIES = boardTerritories as unknown as Territory[];
const DANCE_TERRITORIES = danceTerritories as unknown as Territory[];
/** The newer maps' starting positions follow from their areas, so they can't drift apart. */
const scenarioFor = (territories: Territory[], sides: Faction[]) => (id: string, name: string, holder: (t: Territory) => string): Scenario => ({
  id,
  name,
  factions: sides,
  territories: Object.fromEntries(territories.map((t) => [t.id, { holder: holder(t) }])),
});
const boardScenario = scenarioFor(BOARD_TERRITORIES, FACTIONS);
const danceScenario = scenarioFor(DANCE_TERRITORIES, danceFactions as Faction[]);

/** Each campaign has its own map, starting positions and stored file. Scenario ids are unique across campaigns. */
export const CAMPAIGNS: Record<string, Campaign> = byId([
  {
    id: "board-game",
    name: "War of the Five Kings",
    fileName: "war-of-the-five-kings",
    regions: boardRegions as unknown as Region[],
    territories: BOARD_TERRITORIES,
    scenarios: byId([
      boardScenario("board-game-start", "War of the Five Kings", (t) => t.homeFaction),
      boardScenario("board-game-blank", "Blank (everything unclaimed)", () => "neutral"),
    ]),
    defaultScenarioId: "board-game-start",
  },
  {
    id: "dance",
    name: "Dance of the Dragons",
    fileName: "dance-of-the-dragons",
    regions: danceRegions as unknown as Region[],
    territories: DANCE_TERRITORIES,
    scenarios: byId([
      danceScenario("dance-start", "Right after Aegon's crowning", (t) => t.homeFaction),
      danceScenario("dance-blank", "Blank (everything undeclared)", () => "neutral"),
    ]),
    defaultScenarioId: "dance-start",
    teams: ["greens", "blacks"],
  },
  {
    id: "westeros",
    name: "Westeros",
    fileName: "westeros",
    regions: regions as Region[],
    territories: territories as Territory[],
    // Renamed only next to the other campaign, which has the same name.
    scenarios: byId([{ ...(warOfFiveKings as Scenario), name: SECOND_CAMPAIGN ? "Original setup" : warOfFiveKings.name }, blank as Scenario]),
    defaultScenarioId: "war-of-five-kings",
  },
]);

/** The older campaign. A server request without a name, or a file without a known scenario, means this one. */
export const WESTEROS_ID = "westeros";

/** The campaigns people can open. With only one there is no menu. */
export const SHOWN_CAMPAIGNS: Campaign[] = Object.values(CAMPAIGNS).filter((c) => (c.id === "board-game" ? SECOND_CAMPAIGN : c.id === "dance" ? DANCE_CAMPAIGN : true));

const own = <T>(record: Record<string, T>, key: string): T | undefined => (Object.prototype.hasOwnProperty.call(record, key) ? record[key] : undefined);

/** Which campaign a scenario, and so any saved map, belongs to. */
export function campaignOf(scenarioId: string): Campaign {
  return Object.values(CAMPAIGNS).find((c) => own(c.scenarios, scenarioId)) ?? CAMPAIGNS[WESTEROS_ID];
}

/**
 * The campaign in an address like "?campaign=westeros". The plain link, or anything unknown or switched off, opens
 * the board game one if it is on, and Westeros if not.
 */
export function campaignFromAddress(search: string, shown: Campaign[] = SHOWN_CAMPAIGNS): Campaign {
  const find = (id: string | null) => shown.find((c) => c.id === id);
  return find(new URLSearchParams(search).get("campaign")) ?? find("board-game") ?? CAMPAIGNS[WESTEROS_ID];
}
