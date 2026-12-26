import type { FactionId, Player } from "../types";

export const MAX_NAME = 40;
export const cleanName = (name: string): string => name.trim().replace(/\s+/g, " ");
/** Battles hold players' names, so two players may not share one, whatever the capitals. */
export const sameName = (a: string, b: string): boolean => cleanName(a).toLowerCase() === cleanName(b).toLowerCase();

/** What is wrong with a name, in plain words, or null when it can be used. `selfId` is the player being renamed. */
export function nameProblem(players: Player[], name: string, selfId?: string): string | null {
  const clean = cleanName(name);
  if (!clean) return "Type a name.";
  if (clean.length > MAX_NAME) return `Use at most ${MAX_NAME} letters.`;
  if (players.some((p) => p.id !== selfId && sameName(p.name, clean))) return `There is already a player called ${clean}.`;
  return null;
}

export const byName = (a: string, b: string): number => a.localeCompare(b);

/** Names on one team, sorted. */
export const teamNames = (players: Player[], team: FactionId): string[] =>
  players
    .filter((p) => p.faction === team)
    .map((p) => p.name)
    .sort(byName);
