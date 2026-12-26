import { useState } from "react";
import { factionLabel, fromDateInput, fromTeamResult, toDateInput, toTeamResult } from "../state/battles";
import { cleanName, nameProblem, teamNames } from "../state/players";
import type { Battle, Faction, FactionId, Player, Territory } from "../types";
import type { BattleInput } from "./BattlePanel";

interface Props {
  territory: Territory;
  factions: Faction[];
  teams: [FactionId, FactionId];
  players: Player[];
  existing?: Battle;
  onAddPlayer(name: string, team: FactionId): void;
  onSave(input: BattleInput): void;
  onCancel(): void;
}

/** A battle between the two teams: one player for each, and who won. The winner gets the area. */
export function TeamBattleForm({ territory, factions, teams, players, existing, onAddPlayer, onSave, onCancel }: Props) {
  const before = existing && toTeamResult(existing);
  const [date, setDate] = useState(toDateInput(existing?.timestamp ?? new Date().toISOString()));
  const [picked, setPicked] = useState<Record<FactionId, string>>(before?.players ?? {});
  const [winner, setWinner] = useState<FactionId | null | undefined>(before?.winner); // undefined: not chosen yet
  const [note, setNote] = useState(existing?.note ?? "");
  const [error, setError] = useState("");
  const label = (id: FactionId) => factionLabel(factions, id);

  // People in this battle who have since moved or left can still be picked for the side they fought on.
  const names = (team: FactionId) => [...new Set([...teamNames(players, team), ...(before?.players[team] ? [before.players[team]] : [])])];
  const chosen = (team: FactionId) => (names(team).includes(picked[team]) ? picked[team] : "");

  const submit = () => {
    const empty = teams.find((t) => !chosen(t));
    if (!date) return setError("Pick a date.");
    if (empty) return setError(`Pick a player for the ${label(empty)}.`);
    if (winner === undefined) return setError("Pick who won.");
    onSave({ date: fromDateInput(date), note, ...fromTeamResult(teams, { players: Object.fromEntries(teams.map((t) => [t, chosen(t)])), winner }) });
  };

  return (
    <div className="battle-form">
      <h3>{existing ? "Edit battle" : `Record a battle at ${territory.name}`}</h3>
      <label>
        Date
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      {teams.map((team) => (
        <PlayerPicker
          key={team}
          team={label(team)}
          names={names(team)}
          chosen={chosen(team)}
          problem={(name) => nameProblem(players, name)}
          onChange={(name) => setPicked({ ...picked, [team]: name })}
          onNew={(name) => {
            onAddPlayer(name, team);
            setPicked({ ...picked, [team]: cleanName(name) });
          }}
        />
      ))}
      <fieldset>
        <legend>Who won?</legend>
        {[...teams, null].map((w) => (
          <label key={w ?? "draw"} className="check">
            <input type="radio" name="winner" checked={winner === w} onChange={() => setWinner(w)} /> {w ? label(w) : "Nobody, a draw"}
          </label>
        ))}
      </fieldset>
      {!existing && winner !== undefined && (
        <p className="muted small">{winner ? `${territory.name} goes to the ${label(winner)}.` : `${territory.name} stays as it is.`}</p>
      )}
      <label>
        Notes
        <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" />
      </label>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="battle-actions">
        <button onClick={submit}>{existing ? "Save changes" : "Save battle"}</button>
        <button onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

interface PickerProps {
  team: string;
  names: string[];
  chosen: string;
  problem(name: string): string | null;
  onChange(name: string): void;
  onNew(name: string): void;
}

const NEW = "\n"; // no player can have this name

function PlayerPicker({ team, names, chosen, problem, onChange, onNew }: PickerProps) {
  const [newName, setNewName] = useState<string | null>(null); // null: not adding anyone
  const [error, setError] = useState("");

  const close = () => {
    setNewName(null);
    setError("");
  };
  const pick = (value: string) => {
    if (value === NEW) return setNewName("");
    close();
    onChange(value);
  };
  const add = () => {
    const wrong = problem(newName ?? "");
    setError(wrong ?? "");
    if (wrong) return;
    onNew(newName!);
    close();
  };

  return (
    <div className="picker">
      <label>
        {team}
        <select value={newName === null ? chosen : NEW} onChange={(e) => pick(e.target.value)}>
          <option value="" disabled>
            Choose a player…
          </option>
          {names.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
          <option value={NEW}>+ Add a new player…</option>
        </select>
      </label>
      {newName !== null && (
        <div className="new-player">
          <input
            type="text"
            autoFocus
            aria-label={`New player for the ${team}`}
            placeholder={`New ${team} player`}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
          />
          <button type="button" onClick={add}>
            Add
          </button>
          <button type="button" onClick={close}>
            Cancel
          </button>
        </div>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
