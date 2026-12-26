import { CAMPAIGN } from "../campaign";
import { holderFill } from "../map/colors";
import type { Faction, FactionId } from "../types";

interface Props {
  factions: Faction[];
  holders: Record<string, FactionId>;
  /** GM mode: rows are buttons that pick the faction to paint with. */
  gm?: boolean;
  paintId?: FactionId | null;
  onPick?(id: FactionId): void;
}

const SEAS = CAMPAIGN.territories.filter((t) => t.sea).map((t) => t.id);

/** Colour key: who holds how many territories, with the same colours as the map. Seas are counted apart. */
export function Legend({ factions, holders, gm, paintId, onPick }: Props) {
  const counts: Record<string, number> = {};
  for (const h of Object.values(holders)) counts[h] = (counts[h] ?? 0) + 1;
  const seas: Record<string, number> = {};
  for (const id of SEAS) seas[holders[id]] = (seas[holders[id]] ?? 0) + 1;
  const countText = (id: FactionId) => {
    const sea = seas[id] ?? 0;
    return `${(counts[id] ?? 0) - sea}${sea ? ` + ${sea} sea${sea > 1 ? "s" : ""}` : ""}`;
  };
  const real = factions.filter((f) => f.id !== "neutral");
  const rows = CAMPAIGN.teams ? real : [...real].sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0));
  const nobody = factions.find((f) => f.id === "neutral");
  const unclaimed = counts["neutral"] ?? 0;

  return (
    <section className="legend">
      <h2>Who holds what</h2>
      {gm && <p className="muted small">{CAMPAIGN.teams ? "Pick a side, then click areas on the map to give them to it." : "Pick a faction, then click territories on the map to give them to it."}</p>}
      <ul>
        {rows.map((f) => (
          <li key={f.id}>
            <button
              className={"legend-row" + (counts[f.id] ? "" : " none") + (paintId === f.id ? " active" : "")}
              onClick={() => onPick?.(f.id)}
              disabled={!gm}
              aria-pressed={gm ? paintId === f.id : undefined}
            >
              <span className="swatch" style={{ background: f.accent ? `linear-gradient(135deg, ${f.color} 50%, ${f.accent} 50%)` : holderFill(f.color) }} />
              <span className="legend-name">
                {f.name}
                {f.leader && ` (${f.leader})`}
              </span>
              <span className="legend-count">{countText(f.id)}</span>
            </button>
          </li>
        ))}
        {(unclaimed > 0 || gm) && (
          <li>
            <button
              className={"legend-row" + (unclaimed ? "" : " none") + (paintId === "neutral" ? " active" : "")}
              onClick={() => onPick?.("neutral")}
              disabled={!gm}
              aria-pressed={gm ? paintId === "neutral" : undefined}
            >
              {CAMPAIGN.teams ? <span className="swatch" style={{ background: nobody?.color }} /> : <span className="swatch hatch" />}
              <span className="legend-name">{nobody?.name ?? "Unclaimed"}</span>
              <span className="legend-count">{countText("neutral")}</span>
            </button>
          </li>
        )}
      </ul>
      {!CAMPAIGN.teams && (
        <p className="muted small">
          <span className="swatch ring" /> A coloured edge on a territory shows its original owner when someone else holds it.
        </p>
      )}
    </section>
  );
}
