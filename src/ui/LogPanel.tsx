import { CAMPAIGN } from "../campaign";
import { factionLabel } from "../state/battles";
import type { Faction, LogEntry } from "../types";

interface Props {
  log: LogEntry[];
  factions: Faction[];
  limit?: number;
}

function describe(e: LogEntry, factionName: (id?: string) => string): string {
  const place = CAMPAIGN.territories.find((t) => t.id === e.territory)?.name;
  switch (e.action) {
    case "holder-changed":
      return `${place}: ${factionName(e.from)} to ${factionName(e.to)}`;
    case "battle-recorded":
      if (CAMPAIGN.teams) return `Battle at ${place}: ${factionName(e.from)} ${e.note === "draw" ? "drew with" : "beat"} ${factionName(e.to)}`;
      return `Battle at ${place}: ${factionName(e.from)} attacked ${factionName(e.to)} (${e.note})`;
    case "battle-edited":
      return `Edited a battle at ${place}`;
    case "battle-deleted":
      return `Deleted a battle at ${place}`;
    case "player-added":
      return `New player: ${e.note}, for the ${factionName(e.to)}`;
    case "player-edited":
      return e.from === e.to ? `Player renamed: ${e.note}` : `Player changed sides: ${e.note}, ${factionName(e.from)} to ${factionName(e.to)}`;
    case "player-removed":
      return `Player removed: ${e.note}`;
    case "scenario-loaded":
      return `Map reset to: ${e.note}`;
    case "imported":
      return "Loaded the map from a file";
    case "undo":
      return "Undid the last change";
    case "redo":
      return "Redid a change";
    default:
      return e.action;
  }
}

const when = (iso: string) => new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export function LogPanel({ log, factions, limit = 20 }: Props) {
  const factionName = (id?: string) => (id ? factionLabel(factions, id) : "?");
  return (
    <section className="log">
      <h2>Recent changes</h2>
      {log.length === 0 ? (
        <p className="muted small">Nothing has changed yet.</p>
      ) : (
        <ul>
          {log.slice(0, limit).map((e) => (
            <li key={e.id}>
              <span className="log-text">{describe(e, factionName)}</span>
              <span className="log-time">{when(e.timestamp)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
