import { describe, expect, it } from "vitest";
import type { Player } from "../types";
import { nameProblem, teamNames } from "./players";

const players: Player[] = [
  { id: "1", name: "Mike S", faction: "greens" },
  { id: "2", name: "Ann", faction: "greens" },
  { id: "3", name: "Bob", faction: "blacks" },
];

describe("players", () => {
  it("lists one team by name", () => {
    expect(teamNames(players, "greens")).toEqual(["Ann", "Mike S"]);
    expect(teamNames(players, "blacks")).toEqual(["Bob"]);
  });
  it("says what is wrong with a name", () => {
    expect(nameProblem(players, " ")).toBe("Type a name.");
    expect(nameProblem(players, " mike   s ")).toContain("already a player called mike s");
    expect(nameProblem(players, "x".repeat(41))).toContain("at most 40");
    expect(nameProblem(players, "Mike R")).toBeNull();
    expect(nameProblem(players, "ANN", "2")).toBeNull(); // fixing the capitals of her own name
  });
});
