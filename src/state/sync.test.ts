import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isValidCampaign } from "../../api/shared/check";
import published from "../../public/campaign.json?raw";
import type { GameState } from "../types";
import { stateKey } from "./campaign";
import { historyReducer, initialState, normalizeState, type Action } from "./game";
import type { Server } from "./server";
import { createSync, REFRESH_MS } from "./sync";

let n = 0;
const meta = () => ({ id: `id-${++n}`, at: "2026-12-24T10:00:00.000Z" });
const give = (territory: string, holder: string): Action => ({ type: "setHolder", territory, holder, ...meta() });

/** A stand-in for the real server: same rules, plus switches for things going wrong. */
function pretendServer() {
  const s = {
    state: initialState(),
    version: 1,
    passcode: "right-pass",
    online: true,
    loseReply: false, // store the save, but the reply never arrives
    refuse: false,
    hold: null as Promise<void> | null, // replies wait for this
    loads: 0,
    saves: 0,
    /** The other GM saves something. */
    other(action: Action) {
      s.state = historyReducer({ past: [], present: s.state, future: [] }, action).present;
      s.version++;
    },
  };
  const tag = () => `"${s.version}"`;
  const api: Server = {
    async load(have) {
      s.loads++;
      const result = !s.online ? ({ kind: "failed" } as const) : have === tag() ? ({ kind: "same" } as const) : ({ kind: "new", state: s.state, tag: tag() } as const);
      await s.hold;
      return result;
    },
    async save(state, from, passcode) {
      s.saves++;
      await s.hold;
      if (!s.online) return { kind: "failed" };
      if (passcode !== s.passcode) return { kind: "passcode" };
      if (s.refuse) return { kind: "refused" };
      if (from !== tag()) return { kind: "clash" };
      s.state = normalizeState(JSON.parse(JSON.stringify(state)))!;
      s.version++;
      if (s.loseReply) return { kind: "failed" };
      return { kind: "saved", tag: tag() };
    },
    checkPasscode: async (p) => (!s.online ? "unreachable" : p === s.passcode ? "ok" : "wrong"),
  };
  return Object.assign(s, { api });
}

const settle = () => vi.advanceTimersByTimeAsync(0);
const nextCheck = () => vi.advanceTimersByTimeAsync(REFRESH_MS);
const holder = (s: GameState | undefined, t: string) => s?.territories[t].holder;

let server: ReturnType<typeof pretendServer>;
let sync: ReturnType<typeof createSync>;
const shown = () => sync.getSnapshot().hist?.present;
const flags = () => {
  const { gm, unsaved, problem, clash } = sync.getSnapshot();
  return { gm, unsaved, problem, clash };
};
const SAVED = { gm: true, unsaved: false, problem: null, clash: false };

beforeEach(() => {
  vi.useFakeTimers();
  server = pretendServer();
  sync = createSync(server.api, true);
});
afterEach(() => {
  sync.stop();
  vi.useRealTimers();
});
const open = async () => {
  sync.start();
  await settle();
};
const openAsGm = async () => {
  await open();
  expect(await sync.enterGm("right-pass")).toBe("ok");
};

describe("opening the map", () => {
  it("shows no map until the campaign loads, and keeps trying", async () => {
    server.online = false;
    await open();
    expect(sync.getSnapshot()).toMatchObject({ hist: null, cantRefresh: true });
    server.online = true;
    await nextCheck();
    expect(shown()).toEqual(server.state);
    expect(sync.getSnapshot().cantRefresh).toBe(false);
  });
  it("can't be edited before it has loaded", async () => {
    server.online = false;
    await open();
    server.online = true;
    await sync.enterGm("right-pass");
    sync.dispatch(give("winterfell", "bolton"));
    await settle();
    expect(server.saves).toBe(0);
  });
});

describe("live refresh", () => {
  it("shows the other GM's change at the next check", async () => {
    await open();
    server.other(give("winterfell", "bolton"));
    await nextCheck();
    expect(holder(shown(), "winterfell")).toBe("bolton");
  });
  it("leaves the map alone when nothing changed", async () => {
    await open();
    const before = shown();
    await nextCheck();
    expect(server.loads).toBe(2);
    expect(shown()).toBe(before);
  });
  it("pauses while the tab is hidden, and checks at once when it is back", async () => {
    await open();
    sync.setVisible(false);
    await nextCheck();
    await nextCheck();
    expect(server.loads).toBe(1);
    server.other(give("winterfell", "bolton"));
    sync.setVisible(true);
    await settle();
    expect(holder(shown(), "winterfell")).toBe("bolton");
  });
  it("keeps the last map when the connection drops, and says so", async () => {
    await open();
    const before = shown();
    server.online = false;
    await nextCheck();
    expect(shown()).toBe(before);
    expect(sync.getSnapshot().cantRefresh).toBe(true);
    server.online = true;
    await nextCheck();
    expect(sync.getSnapshot().cantRefresh).toBe(false);
  });
  it("ignores a late reply when a change was made and saved in the meantime", async () => {
    await openAsGm();
    server.other(give("pyke", "stark"));
    let release = () => {};
    server.hold = new Promise((r) => (release = r));
    await nextCheck(); // the check is now waiting for its reply
    server.hold = null;
    server.version = 1; // the server is back at the version we have, so our save goes through
    server.state = shown()!;
    sync.dispatch(give("winterfell", "bolton"));
    await settle();
    expect(flags()).toEqual(SAVED);
    release();
    await settle();
    expect(holder(shown(), "winterfell")).toBe("bolton");
  });
});

describe("with live updates off", () => {
  beforeEach(() => {
    sync = createSync(server.api, false);
  });
  it("shows the other GM's change only after the page is refreshed", async () => {
    await open();
    server.other(give("winterfell", "bolton"));
    await nextCheck();
    sync.setVisible(false);
    sync.setVisible(true);
    await nextCheck();
    expect(server.loads).toBe(1);
    expect(holder(shown(), "winterfell")).toBe("stark");
    sync.stop();
    sync = createSync(server.api, false); // a refreshed page
    await open();
    expect(holder(shown(), "winterfell")).toBe("bolton");
  });
  it("still keeps trying until the map has loaded", async () => {
    server.online = false;
    await open();
    server.online = true;
    await nextCheck();
    expect(shown()).toEqual(server.state);
  });
  it("still retries a failed save", async () => {
    await openAsGm();
    server.online = false;
    sync.dispatch(give("winterfell", "bolton"));
    await settle();
    server.online = true;
    await nextCheck();
    expect(flags()).toEqual(SAVED);
    expect(holder(server.state, "winterfell")).toBe("bolton");
  });
  it("still protects the other GM's change from a save made on an old map", async () => {
    await openAsGm();
    server.other(give("pyke", "stark"));
    sync.dispatch(give("winterfell", "bolton"));
    await settle();
    expect(flags()).toEqual({ ...SAVED, clash: true });
    expect(shown()).toEqual(server.state);
  });
});

describe("GM mode", () => {
  it("opens only with the right passcode", async () => {
    await open();
    expect(await sync.enterGm("wrong-pass")).toBe("wrong");
    server.online = false;
    expect(await sync.enterGm("right-pass")).toBe("unreachable");
    expect(flags().gm).toBe(false);
    sync.dispatch(give("winterfell", "bolton"));
    expect(holder(shown(), "winterfell")).toBe("stark");
  });
  it("drops an unsaved change when leaving, and can't edit any more", async () => {
    await openAsGm();
    server.online = false;
    sync.dispatch(give("winterfell", "bolton"));
    await settle();
    sync.leaveGm();
    expect(flags()).toEqual({ gm: false, unsaved: false, problem: null, clash: false });
    expect(shown()).toEqual(server.state);
    sync.dispatch(give("winterfell", "bolton"));
    expect(holder(shown(), "winterfell")).toBe("stark");
  });
});

describe("autosave", () => {
  it("saves a change straight away", async () => {
    await openAsGm();
    sync.dispatch(give("winterfell", "bolton"));
    expect(flags().unsaved).toBe(true);
    await settle();
    expect(flags()).toEqual(SAVED);
    expect(holder(server.state, "winterfell")).toBe("bolton");
  });
  it("sends one save at a time, and then everything that changed meanwhile", async () => {
    await openAsGm();
    let release = () => {};
    server.hold = new Promise((r) => (release = r));
    sync.dispatch(give("winterfell", "bolton"));
    sync.dispatch(give("pyke", "stark"));
    sync.dispatch(give("sunspear", "stark"));
    await nextCheck();
    expect(server.saves).toBe(1);
    server.hold = null;
    release();
    await settle();
    expect(server.saves).toBe(2);
    expect(stateKey(server.state)).toBe(stateKey(shown()!));
    expect(flags()).toEqual(SAVED);
  });
  it("saves undo too", async () => {
    await openAsGm();
    sync.dispatch(give("winterfell", "bolton"));
    await settle();
    sync.dispatch({ type: "undo", ...meta() });
    await settle();
    expect(holder(server.state, "winterfell")).toBe("stark");
    expect(server.state.log.map((e) => e.action)).toEqual(["undo", "holder-changed"]);
  });
});

describe("when a save fails", () => {
  it("keeps the change and saves it when the connection is back, even in a hidden tab", async () => {
    await openAsGm();
    server.online = false;
    sync.dispatch(give("winterfell", "bolton"));
    await settle();
    expect(flags()).toEqual({ ...SAVED, unsaved: true, problem: "offline" });
    sync.setVisible(false);
    await nextCheck();
    expect(holder(shown(), "winterfell")).toBe("bolton");
    server.online = true;
    await nextCheck();
    expect(flags()).toEqual(SAVED);
    expect(holder(server.state, "winterfell")).toBe("bolton");
  });
  it("shows the other GM's map when they saved first, and says the change was dropped", async () => {
    await openAsGm();
    server.other(give("pyke", "stark"));
    sync.dispatch(give("winterfell", "bolton"));
    await settle();
    expect(flags()).toEqual({ ...SAVED, clash: true });
    expect(shown()).toEqual(server.state);
    expect(holder(server.state, "pyke")).toBe("stark");
    expect(holder(server.state, "winterfell")).toBe("stark");
    sync.dispatch(give("winterfell", "bolton")); // making it again works
    await settle();
    expect(flags()).toEqual(SAVED);
    expect(holder(server.state, "winterfell")).toBe("bolton");
    expect(holder(server.state, "pyke")).toBe("stark");
  });
  it("doesn't mistake its own save for the other GM's when the reply got lost", async () => {
    await openAsGm();
    server.loseReply = true;
    sync.dispatch(give("winterfell", "bolton"));
    await settle();
    expect(flags().problem).toBe("offline");
    server.loseReply = false;
    sync.dispatch(give("pyke", "stark"));
    await settle();
    await nextCheck();
    expect(flags()).toEqual(SAVED);
    expect(holder(server.state, "winterfell")).toBe("bolton");
    expect(holder(server.state, "pyke")).toBe("stark");
  });
  it("keeps the change until the new passcode is given", async () => {
    await openAsGm();
    server.passcode = "new-pass";
    sync.dispatch(give("winterfell", "bolton"));
    await settle();
    await nextCheck();
    expect(server.saves).toBe(1); // no pointless retries
    expect(flags()).toEqual({ ...SAVED, unsaved: true, problem: "passcode" });
    expect(await sync.enterGm("right-pass")).toBe("wrong");
    expect(flags().problem).toBe("passcode");
    await sync.enterGm("new-pass");
    await settle();
    expect(flags()).toEqual(SAVED);
    expect(holder(server.state, "winterfell")).toBe("bolton");
  });
  it("doesn't retry data the server refuses, but does save after an undo", async () => {
    await openAsGm();
    server.refuse = true;
    sync.dispatch(give("winterfell", "bolton"));
    await settle();
    await nextCheck();
    expect(server.saves).toBe(1);
    expect(flags().problem).toBe("refused");
    server.refuse = false;
    sync.dispatch({ type: "undo", ...meta() });
    await settle();
    expect(flags()).toEqual(SAVED);
  });
});

describe("undo with two GMs", () => {
  it("never removes the other GM's changes", async () => {
    await openAsGm();
    sync.dispatch(give("winterfell", "bolton"));
    await settle();
    server.other(give("pyke", "stark"));
    await nextCheck();
    expect(sync.getSnapshot().hist?.past).toEqual([]);
    sync.dispatch({ type: "undo", ...meta() });
    await settle();
    expect(holder(server.state, "pyke")).toBe("stark");
    expect(holder(server.state, "winterfell")).toBe("bolton");
  });
});

describe("every kind of GM change", () => {
  const campaign = normalizeState(JSON.parse(published))!;
  const side = (faction: string, players: string[] = []) => ({ faction, players });
  const battle: Action = { type: "addBattle", battleId: "b1", territory: "winterfell", date: "2026-12-24T12:00:00.000Z", attacker: side("bolton", ["Ann"]), defender: side("stark"), outcome: "captured", note: " snow ", applyHolder: true, ...meta() };
  const cases: [string, Action[]][] = [
    ["holder", [give("winterfell", "neutral")]],
    ["note", [{ type: "setNote", territory: "winterfell", note: " cold ", ...meta() }]],
    ["note removed", [{ type: "setNote", territory: "winterfell", note: "x", ...meta() }, { type: "setNote", territory: "winterfell", note: "", ...meta() }]],
    ["battle", [battle]],
    ["battle edited", [battle, { type: "editBattle", battleId: "b1", changes: { outcome: "draw", note: "" }, ...meta() }]],
    ["battle deleted", [battle, { type: "deleteBattle", battleId: "b1", ...meta() }]],
    ["reset", [{ type: "loadScenario", scenarioId: "blank", ...meta() }]],
    ["file loaded", [{ type: "importState", state: campaign, ...meta() }]],
    ["undo and redo", [battle, { type: "undo", ...meta() }, { type: "redo", ...meta() }]],
  ];
  it.each(cases)("%s: is accepted by the server and reads back the same", (_name, actions) => {
    const end = actions.reduce((h, a) => {
      const next = historyReducer(h, a);
      expect(next).not.toBe(h);
      return next;
    }, { past: [], present: campaign, future: [] } as Parameters<typeof historyReducer>[0]);
    const sent = JSON.parse(stateKey(end.present));
    expect(isValidCampaign(sent)).toBe(true);
    expect(stateKey(normalizeState(sent)!)).toBe(stateKey(end.present));
  });
});
