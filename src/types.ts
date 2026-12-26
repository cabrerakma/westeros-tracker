// Data model (spec section 7). Static data is separate from mutable GameState.
export type FactionId = string; // e.g. "stark", "neutral"
export type TerritoryId = string; // e.g. "winterfell"
export type RegionId = string; // e.g. "the-north"

export interface Faction {
  id: FactionId;
  name: string;
  color: string; // hex
  altColor?: string; // color-blind-safe override
  accent?: string; // second color, for castles and names (Dance of the Dragons)
  leader?: string; // shown after the name in the key
  glyph: string; // id in glyphs.json; "none" is built in
  isPlayer: boolean;
  playerName?: string;
}

export interface Region {
  id: RegionId;
  name: string;
  labelPos: [number, number];
  labelSize?: number; // font size in map units (default 32)
  labelRotate?: number; // degrees
}

export type Tier = "city" | "fortress" | "castle" | "holdfast" | "none";

export interface Territory {
  id: TerritoryId;
  name: string;
  label?: string; // the name on the map, when that isn't the place's: "Stark", "Aegon II"
  seatHouse?: string; // not on the board game map
  region: RegionId;
  homeFaction: FactionId; // may be "neutral" (the Vale)
  tier: Tier; // on the board game map: fortress = stronghold, none = no castle
  sea?: boolean; // a sea area
  port?: TerritoryId; // the sea this area's port opens onto
  seat: [number, number];
  path?: string; // merged from territories.geo.json (generated in M1)
  adjacent: TerritoryId[]; // land and sea links, symmetric
}

export interface TerritoryState {
  holder: FactionId;
  note?: string;
}

export interface LogEntry {
  id: string;
  timestamp: string; // ISO 8601
  territory?: TerritoryId;
  action: string; // "holder-changed", "battle-recorded", "undo", ...
  from?: string;
  to?: string;
  note?: string;
}

export interface Battle {
  id: string;
  timestamp: string; // when it was recorded; the date is what the history shows
  territory: TerritoryId;
  attacker: { faction: FactionId; players: string[] };
  defender: { faction: FactionId; players: string[] };
  outcome: "captured" | "repelled" | "draw";
  holderBefore: FactionId;
  holderAfter: FactionId; // equals holderBefore unless captured
  note?: string;
}

/** Someone in the campaign, kept by the GM. Only for campaigns with teams. */
export interface Player {
  id: string;
  name: string;
  faction: FactionId; // one of the campaign's teams
}

export interface GameState {
  version: 1;
  scenarioId: string;
  territories: Record<TerritoryId, TerritoryState>;
  factions: Faction[]; // state copy so GM edits persist
  log: LogEntry[];
  battles: Battle[]; // the only store of battles
  players?: Player[]; // present exactly when the campaign has teams
}

export interface Scenario {
  id: string;
  name: string;
  factions: Faction[];
  territories: Record<TerritoryId, TerritoryState>;
}

/** One of the maps on the site, with its own holders, battles and stored file. */
export interface Campaign {
  id: string;
  name: string;
  fileName: string; // start of a backup file's name
  regions: Region[];
  territories: Territory[];
  scenarios: Record<string, Scenario>;
  defaultScenarioId: string;
  /** Two sides that fight each other, each with its own players. The winner of a battle gets the area. */
  teams?: [FactionId, FactionId];
}
