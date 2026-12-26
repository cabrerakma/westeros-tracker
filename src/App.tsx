import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { CAMPAIGN } from "./campaign";
import { SHOWN_CAMPAIGNS } from "./data";
import { MapView, type Layers, type MapHandle } from "./map/MapView";
import { newMeta, type History } from "./state/game";
import { downloadBackup, readBackup } from "./state/persistence";
import { createServer } from "./state/server";
import { createSync, type SaveProblem, type Snapshot } from "./state/sync";
import { BattlePanel, type BattleInput } from "./ui/BattlePanel";
import { FindBox } from "./ui/FindBox";
import { Legend } from "./ui/Legend";
import { LogPanel } from "./ui/LogPanel";
import { PlayersPanel } from "./ui/PlayersPanel";
import { TerritoryPanel } from "./ui/TerritoryPanel";

/** Off: people refresh the page to see changes. On: open maps also check every few seconds. */
const LIVE_UPDATES = false;
const sync = createSync(createServer(document.baseURI, CAMPAIGN.id), LIVE_UPDATES);
const { dispatch } = sync;
const START_FACTIONS = CAMPAIGN.scenarios[CAMPAIGN.defaultScenarioId].factions;
const MANY_CAMPAIGNS = SHOWN_CAMPAIGNS.length > 1;

const LAYER_LABELS: [keyof Layers, string][] = [
  ["regionBorders", "Region borders"],
  ["regionNames", "Region names"],
  ["regionCaptions", "Region captions"],
  ["castleLabels", "Castle labels"],
];

const PROBLEM_TEXT: Record<SaveProblem, string> = {
  offline: "The server can't be reached. Your change is kept here and will save by itself when the connection is back. Keep this page open.",
  passcode: "Your passcode is no longer accepted. Your change is kept here until you enter the right one.",
  refused: "The server didn't accept this change. Undo it and try again, or download a backup from the Changes tab.",
};

export function App() {
  const { hist, gm, unsaved, problem, clash, cantRefresh } = useSyncExternalStore(sync.subscribe, sync.getSnapshot);
  useEffect(() => {
    const onVisibility = () => sync.setVisible(document.visibilityState === "visible");
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    sync.start();
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      sync.stop();
    };
  }, []);

  if (!hist) {
    return (
      <div className="loading" role="status">
        {cantRefresh ? "The map can't be loaded right now. Trying again every few seconds…" : "Loading the map…"}
      </div>
    );
  }
  return <Tracker hist={hist} gm={gm} unsaved={unsaved} problem={problem} clash={clash} cantRefresh={cantRefresh} />;
}

function Tracker({ hist, gm, unsaved, problem, clash, cantRefresh }: Omit<Snapshot, "hist"> & { hist: History }) {
  const state = hist.present;
  const [checking, setChecking] = useState(false); // waiting for the server to check a passcode
  const [paintId, setPaintId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<"key" | "territory" | "changes">("key");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [layers, setLayers] = useState<Layers>(CAMPAIGN.id !== "westeros" ? { regionBorders: true, regionNames: false, regionCaptions: false, castleLabels: true } : { regionBorders: true, regionNames: true, regionCaptions: true, castleLabels: true });
  const [resetTo, setResetTo] = useState(CAMPAIGN.defaultScenarioId);

  // Closing or refreshing with unsaved edits would lose them, so the browser asks first.
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);
  const map = useRef<MapHandle>(null);

  const factions = state.factions;
  // Color-blind-safe palette: only changes how colors are drawn, never the data.
  const [cbSafe, setCbSafe] = useState(false);
  const shownFactions = useMemo(
    () => (cbSafe ? factions.map((f) => ({ ...f, color: START_FACTIONS.find((d) => d.id === f.id)?.altColor ?? f.color })) : factions),
    [cbSafe, factions],
  );
  const holders = useMemo(() => Object.fromEntries(Object.entries(state.territories).map(([id, s]) => [id, s.holder])), [state.territories]);
  const selected = CAMPAIGN.territories.find((t) => t.id === selectedId);
  const paintFaction = paintId ? factions.find((f) => f.id === paintId) : undefined;
  const paintName = paintFaction?.name;

  const setHolder = useCallback((territory: string, holder: string) => dispatch({ type: "setHolder", territory, holder, ...newMeta() }), []);
  const addPlayer = useCallback((name: string, faction: string) => dispatch({ type: "addPlayer", playerId: newMeta().id, name, faction, ...newMeta() }), []);
  const undo = useCallback(() => dispatch({ type: "undo", ...newMeta() }), []);
  const redo = useCallback(() => dispatch({ type: "redo", ...newMeta() }), []);

  const enterGm = async () => {
    const typed = window.prompt("GM passcode");
    if (!typed?.trim()) return;
    setChecking(true);
    const result = await sync.enterGm(typed);
    setChecking(false);
    if (result === "wrong") window.alert("That passcode is not right.");
    if (result === "unreachable") window.alert("The passcode can't be checked right now. Try again in a moment.");
  };
  const leaveGm = () => {
    if (unsaved && !window.confirm("Your last change isn't saved yet.\n\nLeave GM mode and lose it?")) return;
    sync.leaveGm();
    setPaintId(null);
  };

  const handleSelect = useCallback(
    (id: string | null) => {
      const painting = !!(id && gm && paintId);
      if (painting) setHolder(id!, paintId!);
      setSelectedId(id);
      if (id && !painting) setTab("territory"); // while painting, stay on the key
      if (id === null && tab === "territory") setTab("key");
    },
    [gm, paintId, setHolder, tab],
  );

  /** From the Find box: show the area, zoom to it and open its panel. Never paints, even while painting. */
  const goTo = (id: string) => {
    setSelectedId(id);
    setTab("territory");
    setSidebarOpen(true);
    map.current?.zoomTo(id);
  };

  // Keyboard: Esc stops painting; Ctrl/Cmd+Z undoes; Shift+Ctrl/Cmd+Z or Ctrl+Y redoes (GM mode only).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = ["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement)?.tagName);
      if (e.key === "Escape") setPaintId(null);
      if (!gm || typing) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [gm, undo, redo]);

  const reset = () => {
    const name = CAMPAIGN.scenarios[resetTo].name;
    if (!window.confirm(`Reset the "${CAMPAIGN.name}" campaign to "${name}"?\n\nThis also clears its battle history and change log. ${CAMPAIGN.teams ? "The players stay. " : ""}${MANY_CAMPAIGNS ? "The other campaigns aren't touched. " : ""}Everyone sees the change when they open or refresh the map. A backup file of everything is downloaded first, and you can still undo.`)) return;
    downloadBackup(state, "backup-before-reset");
    dispatch({ type: "loadScenario", scenarioId: resetTo, ...newMeta() });
    setPaintId(null);
  };

  const loadFromFile = async (file: File | undefined) => {
    if (!file) return;
    const read = readBackup(await file.text().catch(() => ""), CAMPAIGN.id);
    if ("error" in read) return window.alert(read.error);
    if (!window.confirm(`Replace the "${CAMPAIGN.name}" campaign with the one in "${file.name}"?\n\nEveryone sees the change when they open or refresh the map. You can still undo.`)) return;
    dispatch({ type: "importState", state: read.state, ...newMeta() });
    setPaintId(null);
  };

  return (
    <div className="app">
      <header className="topbar">
        <h1>Westeros Tracker</h1>
        {/* Opens the campaign's own address, so the page loads again and nothing carries over. If an unsaved
            change makes the browser ask first and the GM stays, the menu still shows this campaign. */}
        {MANY_CAMPAIGNS && (
          <select className="campaign" aria-label="Campaign" value={CAMPAIGN.id} onChange={(e) => window.location.assign(`?campaign=${e.target.value}`)}>
            {SHOWN_CAMPAIGNS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}
        {gm && <span className="badge">GM mode</span>}
        <span role="status">
          {gm && <span className={problem ? "badge warn" : "badge info"}>{problem ? "Not saved" : unsaved ? "Saving…" : "Saved"}</span>}
          {cantRefresh && !unsaved && <span className="badge warn">Can't update, retrying</span>}
        </span>
        <div className="spacer" />
        {gm && (
          <>
            <button onClick={undo} disabled={hist.past.length === 0} title="Undo (Ctrl+Z)">
              Undo
            </button>
            <button onClick={redo} disabled={hist.future.length === 0} title="Redo (Shift+Ctrl+Z)">
              Redo
            </button>
          </>
        )}
        <FindBox onPick={goTo} />
        <button onClick={() => map.current?.fit()}>Fit all</button>
        <details className="layers">
          <summary>Layers</summary>
          <div className="layer-menu">
            {LAYER_LABELS.map(([key, label]) => (
              <label key={key}>
                <input type="checkbox" checked={layers[key]} onChange={(e) => setLayers({ ...layers, [key]: e.target.checked })} /> {label}
              </label>
            ))}
            {START_FACTIONS.some((f) => f.altColor) && (
              <label>
                <input type="checkbox" checked={cbSafe} onChange={(e) => setCbSafe(e.target.checked)} /> Color-blind friendly colors
              </label>
            )}
          </div>
        </details>
        <button onClick={() => setSidebarOpen(!sidebarOpen)} aria-expanded={sidebarOpen}>
          {sidebarOpen ? "Hide panel" : "Show panel"}
        </button>
        <button className={gm ? "gm-on" : ""} onClick={gm ? leaveGm : enterGm} disabled={checking}>
          {gm ? "Exit GM mode" : "GM mode"}
        </button>
      </header>
      {problem && (
        <div className="notice-banner" role="alert">
          <span>{PROBLEM_TEXT[problem]}</span>
          {problem === "passcode" && (
            <button onClick={enterGm} disabled={checking}>
              Enter passcode
            </button>
          )}
        </div>
      )}
      {clash && (
        <div className="notice-banner" role="alert">
          <span>The other GM saved first, so your last change wasn't kept. Check the map and make it again.</span>
          <button onClick={sync.dismissClash}>Dismiss</button>
        </div>
      )}
      {gm && paintId && (
        <div className="paint-banner">
          Painting with <b>{paintName}</b>. Click territories to give them to it.
          <button onClick={() => setPaintId(null)}>Stop (Esc)</button>
        </div>
      )}
      <div className="body">
        <MapView ref={map} holders={holders} factions={shownFactions} selectedId={selectedId} onSelect={handleSelect} layers={layers} paintMode={gm && !!paintId} />
        {sidebarOpen && (
          <aside className="sidebar">
            <nav className="tabs" role="tablist">
              {(
                [
                  ["key", "Key"],
                  ["territory", selected ? selected.name : "Territory"],
                  ["changes", "Changes"],
                ] as const
              ).map(([id, label]) => (
                <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? "tab active" : "tab"} onClick={() => setTab(id)}>
                  {label}
                </button>
              ))}
            </nav>
            <div hidden={tab !== "key"}>
              <Legend factions={shownFactions} holders={holders} gm={gm} paintId={paintId} onPick={(id) => setPaintId(paintId === id ? null : id)} />
              {CAMPAIGN.teams && (
                <PlayersPanel
                  players={state.players ?? []}
                  teams={CAMPAIGN.teams}
                  factions={factions}
                  gm={gm}
                  onAdd={addPlayer}
                  onEdit={(playerId, name, faction) => dispatch({ type: "editPlayer", playerId, name, faction, ...newMeta() })}
                  onRemove={(playerId) => dispatch({ type: "removePlayer", playerId, ...newMeta() })}
                />
              )}
            </div>
            <div hidden={tab !== "territory"}>
            {selected ? (
              <TerritoryPanel
                key={selected.id}
                territory={selected}
                holder={holders[selected.id]}
                note={state.territories[selected.id]?.note}
                factions={factions}
                gm={gm}
                onHolder={(h) => setHolder(selected.id, h)}
                onNote={(note) => dispatch({ type: "setNote", territory: selected.id, note, ...newMeta() })}
                onSelect={setSelectedId}
                onZoom={() => map.current?.zoomTo(selected.id)}
              />
            ) : (
              <section>
                <h2>{CAMPAIGN.name}</h2>
                <p>Click a territory to see its details. Drag to pan, scroll or pinch to zoom.</p>
              </section>
            )}
            {selected && (
              <BattlePanel
                key={"battles-" + selected.id}
                territory={selected}
                holder={holders[selected.id]}
                battles={state.battles}
                factions={factions}
                gm={gm}
                teams={CAMPAIGN.teams}
                teamPlayers={state.players}
                onAddPlayer={addPlayer}
                onAdd={(i: BattleInput, applyHolder) =>
                  dispatch({ type: "addBattle", battleId: newMeta().id, territory: selected.id, date: i.date, attacker: i.attacker, defender: i.defender, outcome: i.outcome, note: i.note, applyHolder, ...newMeta() })
                }
                onEdit={(id, i) => dispatch({ type: "editBattle", battleId: id, changes: { timestamp: i.date, attacker: i.attacker, defender: i.defender, outcome: i.outcome, note: i.note }, ...newMeta() })}
                onDelete={(id) => dispatch({ type: "deleteBattle", battleId: id, ...newMeta() })}
                onSetHolder={(h) => setHolder(selected.id, h)}
              />
            )}
            </div>
            <div hidden={tab !== "changes"}>
            <LogPanel log={state.log} factions={factions} />
            {gm && (
              <section className="reset">
                <h2>Backup</h2>
                <p className="muted small">Your changes save by themselves, and everyone sees them when they open or refresh the map. A backup file is a copy to keep, which you can load again later.</p>
                <div className="battle-actions">
                  <button onClick={() => downloadBackup(state)}>Download backup</button>
                  <label className="file-button">
                    Load from file…
                    <input
                      type="file"
                      accept="application/json,.json"
                      onChange={(e) => {
                        loadFromFile(e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
                <h2>Reset the map</h2>
                <p className="muted small">Puts every holder back to a starting position and clears the battle history and change log. A backup file of everything downloads first, and you can undo.</p>
                <select value={resetTo} onChange={(e) => setResetTo(e.target.value)} aria-label="Starting position">
                  {Object.values(CAMPAIGN.scenarios).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <button className="danger" onClick={reset}>
                  Reset…
                </button>
              </section>
            )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
