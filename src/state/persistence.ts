import { CAMPAIGNS, campaignOf } from "../data";
import type { GameState } from "../types";
import { normalizeState } from "./game";

/** Download a timestamped copy of the whole map. The campaign itself is stored on the server (see sync.ts). */
export function downloadBackup(state: GameState, suffix = "backup"): void {
  const stamp = new Date().toISOString().replace(/[:T]/g, "-").slice(0, 16);
  const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2) + "\n"], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${campaignOf(state.scenarioId).fileName}-${suffix}-${stamp}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Read a backup file for this campaign, or say in plain words why it can't be used. */
export function readBackup(text: string, campaignId: string): { state: GameState } | { error: string } {
  let state: GameState | null = null;
  try {
    state = normalizeState(JSON.parse(text));
  } catch {
    // not JSON: same message as any other unusable file
  }
  if (!state) return { error: "That file could not be read as a campaign backup. Nothing was changed." };
  const from = campaignOf(state.scenarioId);
  if (from.id === campaignId) return { state };
  return { error: `That file is a backup of "${from.name}", and this is "${CAMPAIGNS[campaignId].name}". Nothing was changed. Switch to "${from.name}" to load it.` };
}
