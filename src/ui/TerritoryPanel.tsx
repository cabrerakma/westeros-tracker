import { useState } from "react";
import { CAMPAIGN } from "../campaign";
import { controlState } from "../state/status";
import type { Faction, FactionId, Territory } from "../types";

interface Props {
  territory: Territory;
  holder: FactionId;
  note?: string;
  factions: Faction[];
  gm: boolean;
  onHolder(holder: FactionId): void;
  onNote(note: string): void;
  onSelect(id: string): void;
  onZoom(): void;
}

const areaName = (id?: string) => CAMPAIGN.territories.find((x) => x.id === id)?.name;
/** The board game map has no seat houses, but castles matter there. */
const castleText = (t: Territory) => (t.tier === "fortress" ? "Stronghold" : t.tier === "castle" ? "Castle" : "None");
const STATE_TEXT = { controlled: "Held by its home faction", occupied: "Occupied (held by another faction)", unclaimed: "Unclaimed" } as const;

export function TerritoryPanel({ territory: t, holder, note, factions, gm, onHolder, onNote, onSelect, onZoom }: Props) {
  const name = (id: string) => factions.find((f) => f.id === id)?.name ?? (id === "neutral" ? "Unclaimed" : id);
  const [draft, setDraft] = useState<string | null>(null); // the note being typed; an arriving update must not replace it
  const state = controlState(holder, t.homeFaction);
  const ports = CAMPAIGN.territories.filter((x) => x.port === t.id);

  return (
    <section className="territory-panel">
      <h2>{t.name}</h2>
      <dl>
        {t.seatHouse && (
          <>
            <dt>{CAMPAIGN.teams ? "House" : "Seat house"}</dt>
            <dd>
              {t.seatHouse}
              {t.label && !t.seatHouse.endsWith(t.label) && ` (${t.label})`}
            </dd>
          </>
        )}
        {t.sea ? (
          <>
            <dt>Type</dt>
            <dd>Sea</dd>
          </>
        ) : (
          <>
            <dt>Region</dt>
            <dd>{CAMPAIGN.regions.find((r) => r.id === t.region)?.name}</dd>
          </>
        )}
        {(!t.seatHouse || CAMPAIGN.teams) && !t.sea && (
          <>
            <dt>Castle</dt>
            <dd>{castleText(t)}</dd>
          </>
        )}
        {t.port && (
          <>
            <dt>Port</dt>
            <dd>On {areaName(t.port)}</dd>
          </>
        )}
        {ports.length > 0 && (
          <>
            <dt>Ports</dt>
            <dd>{ports.map((p) => p.name).join(", ")}</dd>
          </>
        )}
        <dt>{CAMPAIGN.teams ? "Side" : "Held by"}</dt>
        <dd>
          {gm ? (
            <select value={holder} onChange={(e) => onHolder(e.target.value)} aria-label="Holder">
              {factions.map((f) => (
                <option key={f.id} value={f.id}>
                  {name(f.id)}
                </option>
              ))}
            </select>
          ) : (
            name(holder)
          )}
        </dd>
        {!t.sea && !CAMPAIGN.teams && (
          <>
            <dt>Home faction</dt>
            <dd>{name(t.homeFaction)}</dd>
            <dt>State</dt>
            <dd>{STATE_TEXT[state]}</dd>
          </>
        )}
        <dt>Neighbors</dt>
        <dd>
          {t.adjacent.length === 0 && "None by land"}
          {t.adjacent.map((n) => (
            <button key={n} className="link" onClick={() => onSelect(n)}>
              {areaName(n)}
            </button>
          ))}
        </dd>
      </dl>

      <label className="note-label">
        Notes
        {gm ? (
          <textarea
            value={draft ?? note ?? ""}
            rows={3}
            placeholder="Anything to remember about this place"
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => {
              if (draft !== null && draft.trim() !== (note ?? "")) onNote(draft);
              setDraft(null);
            }}
          />
        ) : (
          <p className="note-text">{note || <span className="muted">No notes.</span>}</p>
        )}
      </label>

      <button onClick={onZoom}>Zoom to territory</button>
    </section>
  );
}
