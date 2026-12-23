import { describe, expect, it, vi } from "vitest";
import { MAX_BYTES, saveCampaign } from "./save.js";

const SECRET = "owner-pass-1";
const setup = (over = {}) => ({
  findGm: (p) => (p === SECRET ? "owner" : null),
  check: () => true,
  write: vi.fn(async () => '"new"'),
  logError: vi.fn(),
  ...over,
});
const request = (over = {}) => ({ passcode: SECRET, ifMatch: '"old"', readText: async () => '{"version":1}', ...over });

/** Refused with this status, nothing written, and the passcode is not in the reply. */
async function expectRefused(status, req, tools = setup()) {
  const res = await saveCampaign(req, tools);
  expect(res.status).toBe(status);
  expect(res.jsonBody.error).toBeTruthy();
  expect(tools.write).not.toHaveBeenCalled();
  expect(JSON.stringify(res)).not.toContain(SECRET);
}

describe("PUT /api/campaign", () => {
  it("stores a good save once, against the version it started from, and returns the new tag", async () => {
    const tools = setup();
    const res = await saveCampaign(request({ ifMatch: 'W/"old"' }), tools);
    expect(res.status).toBe(200);
    expect(res.headers.ETag).toBe('"new"');
    expect(tools.write).toHaveBeenCalledOnce();
    expect(tools.write).toHaveBeenCalledWith('{\n  "version": 1\n}\n', '"old"', "owner");
    expect(JSON.stringify(res)).not.toContain(SECRET);
  });

  it.each([null, "", "wrong"])("refuses passcode %j before reading the data", async (passcode) => {
    const readText = vi.fn();
    await expectRefused(401, request({ passcode, readText }));
    expect(readText).not.toHaveBeenCalled();
  });

  it.each([null, "", "*", "old", '"a", "b"'])("refuses version tag %j", (ifMatch) => expectRefused(428, request({ ifMatch })));

  it("refuses data that is too big, not JSON, or fails the check", async () => {
    await expectRefused(413, request({ readText: async () => "x".repeat(MAX_BYTES + 1) }));
    await expectRefused(400, request({ readText: async () => "{oops" }));
    await expectRefused(400, request(), setup({ check: () => false }));
  });

  it("says someone else saved first when the stored version is newer", async () => {
    const tools = setup({ write: async () => { throw Object.assign(new Error("x"), { statusCode: 412 }); } });
    const res = await saveCampaign(request(), tools);
    expect(res.status).toBe(412);
    expect(res.jsonBody.error).toMatch(/someone else saved first/i);
    expect(tools.logError).not.toHaveBeenCalled();
  });

  it("logs a storage failure without telling the caller the details or logging the passcode", async () => {
    const tools = setup({ write: async () => { throw new Error("AccountKey=fake-secret refused"); } });
    const res = await saveCampaign(request(), tools);
    expect(res.status).toBe(503);
    expect(JSON.stringify(res)).not.toContain("fake-secret");
    expect(tools.logError).toHaveBeenCalledOnce();
    expect(String(tools.logError.mock.calls)).not.toContain(SECRET);
  });
});
