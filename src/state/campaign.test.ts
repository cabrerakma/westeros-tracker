import { describe, expect, it } from "vitest";
import published from "../../public/campaign.json?raw";
import { initialState, normalizeState } from "./game";

describe("public/campaign.json", () => {
  it("is a valid map for the current territories", () => {
    const raw = JSON.parse(published);
    const s = normalizeState(raw);
    expect(s).not.toBeNull();
    expect(Object.keys(raw.territories).sort()).toEqual(Object.keys(initialState().territories).sort());
  });
});
