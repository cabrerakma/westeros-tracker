import { describe, expect, it } from "vitest";
import { findGm } from "./passcodes.js";

const settings = { GM_PASSCODE_OWNER: "owner-pass-1", GM_PASSCODE_BACKUP: "backup-pass-1" };

describe("findGm", () => {
  it("tells the two GMs apart", () => {
    expect(findGm("owner-pass-1", settings)).toBe("owner");
    expect(findGm(" backup-pass-1 ", settings)).toBe("backup");
  });

  it.each([null, undefined, "", "   ", "wrong-pass", "OWNER-PASS-1"])("refuses %j", (typed) => {
    expect(findGm(typed, settings)).toBeNull();
  });

  it("stops accepting a passcode once its setting is removed, without affecting the other", () => {
    const { GM_PASSCODE_BACKUP: _, ...left } = settings;
    expect(findGm("backup-pass-1", left)).toBeNull();
    expect(findGm("owner-pass-1", left)).toBe("owner");
  });

  it("never matches when nothing is set up, or a passcode is under 8 characters", () => {
    expect(findGm("anything-at-all", {})).toBeNull();
    expect(findGm("", { GM_PASSCODE_OWNER: "" })).toBeNull();
    expect(findGm("1234567", { GM_PASSCODE_OWNER: "1234567" })).toBeNull();
    expect(findGm("12345678", { GM_PASSCODE_OWNER: "12345678" })).toBe("owner");
  });
});
