import { useState } from "react";
import { CAMPAIGN } from "../campaign";
import { findAreas } from "../state/find";

/** Type part of a place or house name, pick a match, and the map goes there. */
export function FindBox({ onPick }: { onPick(id: string): void }) {
  const [typed, setTyped] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const matches = findAreas(CAMPAIGN.territories, typed);
  const showing = open && typed.trim() !== "";

  const pick = (id: string) => {
    setTyped("");
    setOpen(false);
    onPick(id);
  };

  return (
    <div className="find" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <input
        type="search"
        role="combobox"
        aria-label="Find a place or house"
        aria-expanded={showing}
        aria-controls="find-matches"
        aria-autocomplete="list"
        aria-activedescendant={showing && matches[active] ? `find-${matches[active].id}` : undefined}
        placeholder="Find a place…"
        autoComplete="off"
        value={typed}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setTyped(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && matches[active]) {
            e.currentTarget.blur(); // closes a phone's keyboard, so the map is visible
            pick(matches[active].id);
          } else if (e.key === "Escape") {
            setTyped("");
            setOpen(false);
          } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && matches.length) {
            e.preventDefault();
            setActive((active + (e.key === "ArrowDown" ? 1 : matches.length - 1)) % matches.length);
          }
        }}
      />
      {showing && (
        <ul id="find-matches" role="listbox" aria-label="Matches">
          {matches.map((t, i) => (
            <li key={t.id} id={`find-${t.id}`} role="option" aria-selected={i === active} onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setActive(i)} onClick={() => pick(t.id)}>
              {t.name}
              {t.seatHouse && <span className="muted"> {t.seatHouse}</span>}
            </li>
          ))}
          {matches.length === 0 && <li className="muted">No place or house matches.</li>}
        </ul>
      )}
    </div>
  );
}
