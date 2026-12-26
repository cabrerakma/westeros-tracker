import type { Battle, Faction, FactionId, TerritoryId } from "../types";

/** Battles on one territory, newest first. */
export function battlesFor(battles: Battle[], territory: TerritoryId): Battle[] {
  return battles
    .map((b, i) => ({ b, i }))
    .filter(({ b }) => b.territory === territory)
    .sort((x, y) => (y.b.timestamp < x.b.timestamp ? -1 : y.b.timestamp > x.b.timestamp ? 1 : y.i - x.i))
    .map(({ b }) => b);
}

/** Derived, never stored: how often a territory was fought over and how often it changed hands. */
export function territoryStats(battles: Battle[], territory: TerritoryId) {
  const here = battles.filter((b) => b.territory === territory);
  return { fought: here.length, changedHands: here.filter((b) => b.outcome === "captured" && b.holderAfter !== b.holderBefore).length };
}

/** Every player name used so far, for suggestions in the form. */
export function knownPlayers(battles: Battle[]): string[] {
  const names = new Set<string>();
  for (const b of battles) for (const p of [...b.attacker.players, ...b.defender.players]) names.add(p);
  return [...names].sort((a, b) => a.localeCompare(b));
}

export const parsePlayers = (text: string): string[] =>
  text
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

export const factionLabel = (factions: Faction[], id: FactionId): string => factions.find((f) => f.id === id)?.name.replace(/^House /, "") ?? (id === "neutral" ? "Unclaimed" : id);

/** A battle between two teams as the form shows it: who played for each, and who won (null = a draw). */
export interface TeamResult {
  /** One player for each team. */
  players: Record<FactionId, string>;
  winner: FactionId | null;
}

/**
 * Stored like any other battle, with the winner as the attacker who captured the area. So giving the area to the
 * winner, undo and "changed hands" need no rules of their own.
 */
export function fromTeamResult(teams: [FactionId, FactionId], { players, winner }: TeamResult): Pick<Battle, "attacker" | "defender" | "outcome"> {
  const [first, second] = winner === teams[1] ? [teams[1], teams[0]] : teams;
  const side = (faction: FactionId) => ({ faction, players: [players[faction]] });
  return { attacker: side(first), defender: side(second), outcome: winner ? "captured" : "draw" };
}

export const toTeamResult = (b: Battle): TeamResult => ({
  players: { [b.attacker.faction]: b.attacker.players[0] ?? "", [b.defender.faction]: b.defender.players[0] ?? "" },
  winner: b.outcome === "draw" ? null : b.outcome === "captured" ? b.attacker.faction : b.defender.faction,
});

/** "YYYY-MM-DD" for a date input, in local time. */
export function toDateInput(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Noon local time on that day, so the date never shifts with the timezone. */
export function fromDateInput(value: string): string {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12).toISOString();
}
