import { useState, type FormEvent } from "react";
import { factionLabel } from "../state/battles";
import { byName, nameProblem } from "../state/players";
import type { Faction, FactionId, Player } from "../types";

interface Props {
  players: Player[];
  teams: [FactionId, FactionId];
  factions: Faction[];
  gm: boolean;
  onAdd(name: string, team: FactionId): void;
  onEdit(id: string, name: string, team: FactionId): void;
  onRemove(id: string): void;
}

/** Who plays for which side. Everyone sees the two lists; the GM keeps them. */
export function PlayersPanel({ players, teams, factions, gm, onAdd, onEdit, onRemove }: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  const label = (id: FactionId) => factionLabel(factions, id);

  return (
    <section className="players">
      <h2>Players</h2>
      <div className="teams">
        {teams.map((team) => {
          const members = players.filter((p) => p.faction === team).sort((a, b) => byName(a.name, b.name));
          return (
            <div key={team}>
              <h3>{label(team)}</h3>
              <ul>
                {members.map((p) => (
                  <li key={p.id}>
                    <span>{p.name}</span>
                    {gm && (
                      <button className="link" aria-label={`Edit ${p.name}`} onClick={() => setEditing(editing === p.id ? null : p.id)}>
                        Edit
                      </button>
                    )}
                  </li>
                ))}
                {members.length === 0 && <li className="muted small">Nobody yet.</li>}
              </ul>
            </div>
          );
        })}
      </div>
      {gm && players.filter((p) => p.id === editing).map((p) => (
        <PlayerForm
          key={p.id}
          title={`Edit ${p.name}`}
          player={p}
          players={players}
          teams={teams}
          label={label}
          onSave={(name, team) => {
            onEdit(p.id, name, team);
            setEditing(null);
          }}
          onCancel={() => setEditing(null)}
          onRemove={() => {
            if (!window.confirm(`Remove ${p.name} from the players?\n\nBattles already recorded keep the name.`)) return;
            onRemove(p.id);
            setEditing(null);
          }}
        />
      ))}
      {gm && editing === null && <PlayerForm title="Add a player" players={players} teams={teams} label={label} onSave={onAdd} />}
    </section>
  );
}

interface FormProps {
  title: string;
  player?: Player;
  players: Player[];
  teams: [FactionId, FactionId];
  label(id: FactionId): string;
  onSave(name: string, team: FactionId): void;
  onCancel?(): void;
  onRemove?(): void;
}

function PlayerForm({ title, player, players, teams, label, onSave, onCancel, onRemove }: FormProps) {
  const [name, setName] = useState(player?.name ?? "");
  const [team, setTeam] = useState<FactionId>(player?.faction ?? "");
  const [error, setError] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const problem = nameProblem(players, name, player?.id) ?? (team ? null : "Pick a side.");
    setError(problem ?? "");
    if (problem) return;
    onSave(name, team);
    if (!player) setName(""); // ready for the next one, on the same side
  };

  return (
    <form className="battle-form" onSubmit={submit}>
      <h3>{title}</h3>
      <label>
        Name
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <fieldset>
        <legend>Side</legend>
        {teams.map((t) => (
          <label key={t} className="check">
            <input type="radio" name={"team-" + (player?.id ?? "new")} checked={team === t} onChange={() => setTeam(t)} /> {label(t)}
          </label>
        ))}
      </fieldset>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="battle-actions">
        <button type="submit">{player ? "Save player" : "Add player"}</button>
        {onCancel && (
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
        {onRemove && (
          <button type="button" className="danger" onClick={onRemove}>
            Remove
          </button>
        )}
      </div>
    </form>
  );
}
