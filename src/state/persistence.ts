import type { GameState } from "../types";

/** Download a timestamped copy of the whole map. The campaign itself is stored on the server (see sync.ts). */
export function downloadBackup(state: GameState, label = "westeros-backup"): void {
  const stamp = new Date().toISOString().replace(/[:T]/g, "-").slice(0, 16);
  const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2) + "\n"], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${label}-${stamp}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
