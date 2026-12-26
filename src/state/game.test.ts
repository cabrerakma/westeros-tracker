import { describe, expect, it } from "vitest";
import { historyReducer, initialHistory, initialState, normalizeState, type Action, type History } from "./game";
import { fromTeamResult } from "./battles";

let n = 0;
const meta = () => ({ id: `id${++n}`, at: "2026-11-24T12:00:00.000Z" });
const run = (h: History, ...actions: Action[]) => actions.reduce(historyReducer, h);
const setHolder = (territory: string, holder: string): Action => ({ type: "setHolder", territory, holder, ...meta() });
const fresh = () => initialHistory(initialState("war-of-five-kings"));

describe("setHolder", () => {
  it("changes the holder and logs it", () => {
    const h = run(fresh(), setHolder("casterly-rock", "stark"));
    expect(h.present.territories["casterly-rock"].holder).toBe("stark");
    expect(h.present.log[0]).toMatchObject({ territory: "casterly-rock", action: "holder-changed", from: "lannister", to: "stark" });
  });
  it("ignores a no-op, an unknown territory and an unknown faction", () => {
    const h = fresh();
    expect(run(h, setHolder("casterly-rock", "lannister"))).toBe(h);
    expect(run(h, setHolder("nowhere", "stark"))).toBe(h);
    expect(run(h, setHolder("casterly-rock", "nobody"))).toBe(h);
  });
  it("does not mutate the previous state", () => {
    const h = fresh();
    run(h, setHolder("casterly-rock", "stark"));
    expect(h.present.territories["casterly-rock"].holder).toBe("lannister");
  });
});

describe("undo and redo", () => {
  it("undo restores the holder and appends to the log (never rewrites it)", () => {
    const h = run(fresh(), setHolder("casterly-rock", "stark"), { type: "undo", ...meta() });
    expect(h.present.territories["casterly-rock"].holder).toBe("lannister");
    expect(h.present.log.map((e) => e.action)).toEqual(["undo", "holder-changed"]);
  });
  it("redo re-applies it", () => {
    const h = run(fresh(), setHolder("casterly-rock", "stark"), { type: "undo", ...meta() }, { type: "redo", ...meta() });
    expect(h.present.territories["casterly-rock"].holder).toBe("stark");
    expect(h.present.log.map((e) => e.action)).toEqual(["redo", "undo", "holder-changed"]);
  });
  it("a new change clears redo", () => {
    const h = run(fresh(), setHolder("casterly-rock", "stark"), { type: "undo", ...meta() }, setHolder("pyke", "stark"));
    expect(h.future).toHaveLength(0);
  });
  it("undo with nothing to undo is a no-op", () => {
    const h = fresh();
    expect(run(h, { type: "undo", ...meta() })).toBe(h);
  });
});

describe("notes", () => {
  it("sets and clears a note", () => {
    let h = run(fresh(), { type: "setNote", territory: "winterfell", note: "  Besieged by Roose  ", ...meta() });
    expect(h.present.territories["winterfell"].note).toBe("Besieged by Roose");
    h = run(h, { type: "setNote", territory: "winterfell", note: "", ...meta() });
    expect(h.present.territories["winterfell"].note).toBeUndefined();
  });
});

describe("loadScenario (reset)", () => {
  it("resets holders and clears the log, and can be undone", () => {
    let h = run(fresh(), setHolder("casterly-rock", "stark"), { type: "loadScenario", scenarioId: "blank", ...meta() });
    expect(h.present.territories["casterly-rock"].holder).toBe("neutral");
    expect(h.present.log.map((e) => e.action)).toEqual(["scenario-loaded"]);
    h = run(h, { type: "undo", ...meta() });
    expect(h.present.territories["casterly-rock"].holder).toBe("stark");
  });
  it("ignores an unknown scenario", () => {
    const h = fresh();
    expect(run(h, { type: "loadScenario", scenarioId: "nope", ...meta() })).toBe(h);
  });
});

describe("normalizeState", () => {
  it("accepts a valid state", () => {
    const s = initialState();
    expect(normalizeState(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
  it("rejects garbage and unknown versions", () => {
    expect(normalizeState(null)).toBeNull();
    expect(normalizeState("x")).toBeNull();
    expect(normalizeState({ version: 2, territories: {} })).toBeNull();
  });
  it("drops unknown territories and fixes unknown holders", () => {
    const s = initialState();
    const raw = JSON.parse(JSON.stringify(s));
    raw.territories["eyrie"] = { holder: "stark" }; // no longer on the map
    raw.territories["pyke"] = { holder: "ghost-faction" };
    const out = normalizeState(raw)!;
    expect("eyrie" in out.territories).toBe(false);
    expect(out.territories["pyke"].holder).toBe("greyjoy");
  });
});

describe("battles", () => {
  const side = (faction: string, players: string[] = []) => ({ faction, players });
  const add = (over: Partial<Extract<Action, { type: "addBattle" }>> = {}): Action => ({
    type: "addBattle",
    battleId: `b${++n}`,
    territory: "winterfell",
    date: "2026-11-20T12:00:00.000Z",
    attacker: side("lannister", ["Sam"]),
    defender: side("stark", ["Alex"]),
    outcome: "captured",
    applyHolder: true,
    ...meta(),
    ...over,
  } as Action);

  it("a capture records the battle and gives the territory to the attacker", () => {
    const h = run(fresh(), add());
    expect(h.present.battles).toHaveLength(1);
    expect(h.present.battles[0]).toMatchObject({ territory: "winterfell", holderBefore: "stark", holderAfter: "lannister", outcome: "captured" });
    expect(h.present.territories["winterfell"].holder).toBe("lannister");
    expect(h.present.log[0].action).toBe("battle-recorded");
  });
  it("a capture without 'apply holder' leaves the holder alone", () => {
    const h = run(fresh(), add({ applyHolder: false }));
    expect(h.present.territories["winterfell"].holder).toBe("stark");
    expect(h.present.battles[0].holderAfter).toBe("stark");
  });
  it("repelled and draw never change the holder", () => {
    const h = run(fresh(), add({ outcome: "repelled" }), add({ outcome: "draw" }));
    expect(h.present.territories["winterfell"].holder).toBe("stark");
    expect(h.present.battles).toHaveLength(2);
  });
  it("rejects a battle with no attacker or the same faction on both sides", () => {
    const h = fresh();
    expect(run(h, add({ attacker: side("") }))).toBe(h);
    expect(run(h, add({ attacker: side("stark") }))).toBe(h);
    expect(run(h, add({ territory: "nowhere" }))).toBe(h);
  });
  it("undo removes the battle and restores the holder", () => {
    const h = run(fresh(), add(), { type: "undo", ...meta() });
    expect(h.present.battles).toHaveLength(0);
    expect(h.present.territories["winterfell"].holder).toBe("stark");
  });
  it("editing changes only the history (not the holder) and recomputes the result", () => {
    let h = run(fresh(), add());
    const id = h.present.battles[0].id;
    h = run(h, { type: "editBattle", battleId: id, changes: { outcome: "repelled", note: "Roose held on" }, ...meta() });
    expect(h.present.battles[0]).toMatchObject({ outcome: "repelled", holderAfter: "stark", note: "Roose held on" });
    expect(h.present.territories["winterfell"].holder).toBe("lannister"); // unchanged: the app prompts instead
    expect(h.present.log[0].action).toBe("battle-edited");
  });
  it("deleting removes only the battle", () => {
    let h = run(fresh(), add());
    h = run(h, { type: "deleteBattle", battleId: h.present.battles[0].id, ...meta() });
    expect(h.present.battles).toHaveLength(0);
    expect(h.present.territories["winterfell"].holder).toBe("lannister");
    expect(h.present.log[0].action).toBe("battle-deleted");
  });
  it("deleting can be undone", () => {
    let h = run(fresh(), add());
    h = run(h, { type: "deleteBattle", battleId: h.present.battles[0].id, ...meta() }, { type: "undo", ...meta() });
    expect(h.present.battles).toHaveLength(1);
  });
  it("a reset clears the battles, and undo brings them back", () => {
    let h = run(fresh(), add(), { type: "loadScenario", scenarioId: "blank", ...meta() });
    expect(h.present.battles).toHaveLength(0);
    h = run(h, { type: "undo", ...meta() });
    expect(h.present.battles).toHaveLength(1);
  });
  it("saved battles are validated on load", () => {
    const s = run(fresh(), add()).present;
    const raw = JSON.parse(JSON.stringify(s));
    raw.battles.push({ id: "junk" }, { ...raw.battles[0], id: "x", territory: "eyrie" });
    expect(normalizeState(raw)!.battles).toHaveLength(1);
  });
});

describe("importState", () => {
  it("replaces the map with a loaded state, logs it, and can be undone", () => {
    const other = initialState("blank");
    let h = run(fresh(), { type: "importState", state: other, ...meta() });
    expect(h.present.territories["winterfell"].holder).toBe("neutral");
    expect(h.present.log[0].action).toBe("imported");
    h = run(h, { type: "undo", ...meta() });
    expect(h.present.territories["winterfell"].holder).toBe("stark");
  });
});

describe("replaceHistory", () => {
  it("loads a map as the new starting point with no log entry and nothing to undo", () => {
    const h = run(fresh(), setHolder("pyke", "stark"), { type: "replaceHistory", state: initialState("blank") });
    expect(h.present.territories["pyke"].holder).toBe("neutral");
    expect(h.past).toHaveLength(0);
    expect(h.future).toHaveLength(0);
    expect(h.present.log).toHaveLength(0);
  });
});

describe("the board game campaign", () => {
  const board = () => initialHistory(initialState("board-game-start"));
  it("changes, undoes and resets land and seas", () => {
    let h = run(board(), setHolder("winterfell", "greyjoy"), setHolder("the-narrow-sea", "stark"));
    expect([h.present.territories.winterfell.holder, h.present.territories["the-narrow-sea"].holder]).toEqual(["greyjoy", "stark"]);
    h = run(h, { type: "undo", ...meta() });
    expect(h.present.territories["the-narrow-sea"].holder).toBe("neutral");
    h = run(h, { type: "loadScenario", scenarioId: "board-game-blank", ...meta() });
    expect(new Set(Object.values(h.present.territories).map((t) => t.holder))).toEqual(new Set(["neutral"]));
    expect(h.present.scenarioId).toBe("board-game-blank");
  });
  it("can't load the other map's starting position or a backup of it, and the reverse", () => {
    const b = board();
    const w = fresh();
    expect(run(b, { type: "loadScenario", scenarioId: "blank", ...meta() })).toBe(b);
    expect(run(b, { type: "importState", state: w.present, ...meta() })).toBe(b);
    expect(run(w, { type: "loadScenario", scenarioId: "board-game-blank", ...meta() })).toBe(w);
    expect(run(w, { type: "importState", state: b.present, ...meta() })).toBe(w);
  });
  it("survives saving and loading, with a battle at sea", () => {
    const side = (faction: string) => ({ faction, players: ["A"] });
    const h = run(board(), { type: "addBattle", battleId: "b1", territory: "ironmans-bay", date: "2026-12-26T12:00:00.000Z", attacker: side("lannister"), defender: side("greyjoy"), outcome: "captured", applyHolder: true, ...meta() });
    expect(normalizeState(JSON.parse(JSON.stringify(h.present)))).toEqual(h.present);
    expect(h.present.territories["ironmans-bay"].holder).toBe("lannister");
  });
});

describe("the Dance of the Dragons campaign", () => {
  const dance = () => initialHistory(initialState("dance-start"));
  const add = (name: string, faction: string, playerId = name.toLowerCase()): Action => ({ type: "addPlayer", playerId, name, faction, ...meta() });
  const edit = (playerId: string, name: string, faction: string): Action => ({ type: "editPlayer", playerId, name, faction, ...meta() });
  const fight = (territory: string, winner: string | null, battleId = "b1"): Action => ({
    type: "addBattle", battleId, territory, date: "2026-12-26T12:00:00.000Z", applyHolder: true, ...fromTeamResult(["greens", "blacks"], { players: { greens: "Ann", blacks: "Bob" }, winner }), ...meta(),
  });
  const team = (h: History) => h.present.players!.map((p) => [p.name, p.faction]);

  it("changes an area by hand, undoes it and resets to its own starting positions", () => {
    let h = run(dance(), setHolder("winterfell", "blacks"));
    expect([h.present.territories.winterfell.holder, h.present.log[0].action]).toEqual(["blacks", "holder-changed"]);
    expect(run(h, { type: "undo", ...meta() }).present.territories.winterfell.holder).toBe("neutral");
    expect(run(h, setHolder("winterfell", "stark"))).toBe(h);
    h = run(h, { type: "loadScenario", scenarioId: "dance-start", ...meta() });
    expect(h.present.territories.winterfell.holder).toBe("neutral");
    expect(run(h, { type: "loadScenario", scenarioId: "board-game-start", ...meta() })).toBe(h);
  });
  it.each([["winterfell", "greens"], ["harrenhal", "blacks"], ["harrenhal", "greens"], ["dragonstone", "greens"]])("gives %s to the winner, the %s, whoever held it", (place, winner) => {
    const before = dance();
    const h = run(before, fight(place, winner));
    expect(h.present.territories[place].holder).toBe(winner);
    expect(run(h, { type: "undo", ...meta() }).present.territories).toEqual(before.present.territories);
  });
  it("leaves the area alone after a draw", () => {
    const h = run(dance(), fight("winterfell", null));
    expect([h.present.territories.winterfell.holder, h.present.battles.length]).toEqual(["neutral", 1]);
  });
  it("adds players, with a name each", () => {
    const h = run(dance(), add(" Ann  Lee ", "greens"), add("Bob", "blacks"));
    expect(team(h)).toEqual([["Ann Lee", "greens"], ["Bob", "blacks"]]);
    for (const bad of [add("ann lee", "blacks", "x"), add("  ", "greens"), add("Cy", "neutral"), add("n".repeat(41), "greens")]) expect(run(h, bad)).toBe(h);
    expect(team(run(h, { type: "undo", ...meta() }))).toEqual([["Ann Lee", "greens"]]);
  });
  it("keeps recorded battles when a player moves or leaves, and corrects them on a new name", () => {
    let h = run(dance(), add("Ann", "greens"), add("Bob", "blacks"), fight("winterfell", "greens"));
    const { battles } = h.present;
    h = run(h, edit("ann", "Ann", "blacks"));
    expect([team(h)[0], h.present.battles]).toEqual([["Ann", "blacks"], battles]);
    h = run(h, edit("ann", "Anna", "blacks"));
    expect(h.present.battles[0].attacker).toEqual({ faction: "greens", players: ["Anna"] });
    expect(run(h, edit("ann", "bob", "blacks"))).toBe(h);
    h = run(h, { type: "removePlayer", playerId: "ann", ...meta() });
    expect([team(h), h.present.battles[0].attacker.players]).toEqual([[["Bob", "blacks"]], ["Anna"]]);
  });
  it("keeps the players on a reset, and in a saved copy", () => {
    const h = run(dance(), add("Ann", "greens"), fight("winterfell", "greens"));
    const reset = run(h, { type: "loadScenario", scenarioId: "dance-blank", ...meta() });
    expect([team(reset), reset.present.battles]).toEqual([[["Ann", "greens"]], []]);
    expect(normalizeState(JSON.parse(JSON.stringify(h.present)))).toEqual(h.present);
  });
  it("drops unusable players when loading, and gives the other campaigns none", () => {
    const players = [{ id: "1", name: "Ann", faction: "greens" }, { id: "2", name: "ANN", faction: "blacks" }, { id: "3", name: "Cy", faction: "stark" }, { id: "1", name: "Di", faction: "greens" }, null, "x"];
    expect(normalizeState({ ...dance().present, players })!.players).toEqual([players[0]]);
    expect(normalizeState({ ...dance().present, players: undefined })!.players).toEqual([]);
    for (const other of [initialState(), initialState("board-game-start")]) {
      expect("players" in other).toBe(false);
      expect("players" in normalizeState({ ...other, players })!).toBe(false);
      expect(run(initialHistory(other), add("Ann", "greens")).past).toEqual([]);
    }
  });
});
