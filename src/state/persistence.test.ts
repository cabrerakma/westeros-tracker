import { describe, expect, it } from "vitest";
import published from "../../public/campaign.json?raw";
import { stateKey } from "./campaign";
import { initialState } from "./game";
import { readBackup } from "./persistence";

const board = initialState("board-game-start");

describe("readBackup", () => {
  it("reads a backup of the campaign that is open", () => {
    const r = readBackup(JSON.stringify(board), "board-game");
    expect("state" in r && stateKey(r.state)).toBe(stateKey(board));
    expect("state" in readBackup(published, "westeros")).toBe(true);
  });
  it("refuses a backup of the other campaign and says which one it is", () => {
    expect(readBackup(published, "board-game")).toEqual({ error: expect.stringContaining('backup of "Westeros"') });
    expect(readBackup(JSON.stringify(board), "westeros")).toEqual({ error: expect.stringContaining('backup of "War of the Five Kings"') });
  });
  it("keeps the Dance of the Dragons apart from both, with its players", () => {
    const dance = JSON.stringify({ ...initialState("dance-start"), players: [{ id: "1", name: "Ann", faction: "greens" }] });
    const r = readBackup(dance, "dance");
    expect("state" in r && r.state.players).toEqual([{ id: "1", name: "Ann", faction: "greens" }]);
    for (const id of ["westeros", "board-game"]) expect(readBackup(dance, id)).toEqual({ error: expect.stringContaining('backup of "Dance of the Dragons"') });
    expect("error" in readBackup(JSON.stringify(board), "dance")).toBe(true);
  });
  it.each(["", "{oops", "null", '{"version":2}'])("refuses %j", (text) => expect("error" in readBackup(text, "westeros")).toBe(true));
});
