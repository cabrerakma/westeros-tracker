import type { GameState } from "../types";
import { stateKey } from "./campaign";
import { historyReducer, initialHistory, type Action, type History } from "./game";
import type { PasscodeResult, Server } from "./server";

export const REFRESH_MS = 5000; // how often to retry a failed load or save, and to look for updates when live

/** Why a GM's change isn't saved yet. */
export type SaveProblem = "offline" | "passcode" | "refused";

export interface Snapshot {
  hist: History | null; // null until the campaign has loaded
  gm: boolean;
  unsaved: boolean;
  problem: SaveProblem | null;
  clash: boolean; // the other GM saved first, and this GM's change was dropped
  cantRefresh: boolean; // the last check for a newer map failed
}

export type Sync = ReturnType<typeof createSync>;

/**
 * Keeps the map on screen and the stored campaign the same. It owns the history, so a change and an
 * arriving update can never overlap: whichever comes first is fully applied before the other is looked at.
 * With `live` off, the map is loaded once when the page opens, and only a page refresh shows newer changes.
 */
export function createSync(server: Server, live: boolean) {
  let snap: Snapshot = { hist: null, gm: false, unsaved: false, problem: null, clash: false, cantRefresh: false };
  const listeners = new Set<() => void>();

  let stored: { state: GameState; key: string; tag: string } | null = null; // what the server has, as far as we know
  let passcode: string | null = null; // kept in memory only
  let sending = false;
  let loading = false;
  let visible = true;
  let session = 0; // goes up when a GM leaves, so replies meant for them are ignored
  let unanswered: string[] = []; // saves that may have been stored although no reply arrived
  let timer: ReturnType<typeof setInterval> | undefined;

  const update = (changes: Partial<Snapshot>) => {
    snap = { ...snap, ...changes };
    snap.unsaved = !!snap.hist && !!stored && stateKey(snap.hist.present) !== stored.key;
    listeners.forEach((l) => l());
  };

  /** Show the server's map. This empties the undo list, so nobody can undo the other GM's work. */
  const adopt = (state: GameState, tag: string, changes: Partial<Snapshot> = {}) => {
    stored = { state, key: stateKey(state), tag };
    unanswered = [];
    update({ hist: initialHistory(state), cantRefresh: false, ...changes });
  };

  async function save(): Promise<void> {
    if (sending || !snap.unsaved || !snap.hist || !stored || passcode === null) return;
    if (snap.problem === "passcode" || snap.problem === "refused") return; // waiting for the GM
    const mine = session;
    const state = snap.hist.present;
    const key = stateKey(state);
    sending = true;
    let result = await server.save(state, stored.tag, passcode);
    if (mine !== session) return;

    if (result.kind === "clash") {
      const latest = await server.load(null);
      if (mine !== session) return;
      if (latest.kind !== "new") {
        result = { kind: "failed" }; // the next try meets the same clash
      } else if (unanswered.includes(stateKey(latest.state))) {
        // Not the other GM: an earlier save of ours was stored, but its reply got lost.
        stored = { state: latest.state, key: stateKey(latest.state), tag: latest.tag };
        unanswered = [];
        sending = false;
        update({ problem: null });
        return save();
      } else {
        sending = false;
        return adopt(latest.state, latest.tag, { problem: null, clash: true });
      }
    }

    sending = false;
    switch (result.kind) {
      case "saved":
        stored = { state, key, tag: result.tag };
        unanswered = [];
        update({ problem: null, cantRefresh: false });
        return save(); // changes made in the meantime
      case "failed":
        if (!unanswered.includes(key)) unanswered.push(key);
        return update({ problem: "offline" }); // tick() tries again
      case "passcode":
      case "refused":
        return update({ problem: result.kind });
    }
  }

  async function refresh(): Promise<void> {
    if (loading || sending) return;
    loading = true;
    const before = stored;
    const result = await server.load(before?.tag ?? null);
    loading = false;
    // A change made or saved while waiting is newer than this reply.
    if (sending || snap.unsaved || stored !== before) return;
    if (result.kind === "new") adopt(result.state, result.tag);
    else if (snap.cantRefresh !== (result.kind === "failed")) update({ cantRefresh: result.kind === "failed" });
  }

  const tick = () => (snap.unsaved ? save() : visible && (live || !snap.hist) ? refresh() : Promise.resolve());

  return {
    getSnapshot: () => snap,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    start() {
      void tick();
      timer = setInterval(() => void tick(), REFRESH_MS);
    },
    stop: () => clearInterval(timer),
    /** A hidden tab doesn't ask for updates. When live, it asks at once when it is shown again. */
    setVisible(now: boolean) {
      const shown = now && !visible;
      visible = now;
      if (shown) void tick();
    },
    /** Make a change. Only in GM mode, and only once the campaign has loaded. */
    dispatch(action: Action) {
      if (!snap.hist || passcode === null) return;
      const hist = historyReducer(snap.hist, action);
      if (hist === snap.hist) return;
      update({ hist, clash: false, problem: snap.problem === "refused" ? null : snap.problem });
      void save();
    },
    /** Enter GM mode, or give a new passcode when the old one stopped working. */
    async enterGm(typed: string): Promise<PasscodeResult> {
      const result = await server.checkPasscode(typed.trim());
      if (result === "ok") {
        passcode = typed.trim();
        update({ gm: true, problem: snap.problem === "passcode" ? null : snap.problem });
        void save();
      }
      return result;
    },
    /** Leave GM mode. An unsaved change is dropped, so the app asks first. */
    leaveGm() {
      session++;
      passcode = null;
      sending = false;
      if (snap.unsaved && stored) adopt(stored.state, stored.tag, { gm: false, problem: null });
      else update({ gm: false, problem: null });
    },
    dismissClash: () => update({ clash: false }),
  };
}
