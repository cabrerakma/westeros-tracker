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
  it.each(["", "{oops", "null", '{"version":2}'])("refuses %j", (text) => expect("error" in readBackup(text, "westeros")).toBe(true));
});
