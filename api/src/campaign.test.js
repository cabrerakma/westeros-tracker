import { describe, expect, it, vi } from "vitest";
import { getCampaign } from "./campaign.js";

const etag = '"0x8DD"';
const body = Buffer.from('{\n  "version": 1\n}\n');
const stored = async () => ({ body, etag });

describe("GET /api/campaign", () => {
  it("returns the stored bytes unchanged, with their version tag", async () => {
    const res = await getCampaign(stored, null, vi.fn());
    expect(res.status).toBe(200);
    expect(res.body.equals(body)).toBe(true);
    expect(res.headers.ETag).toBe(etag);
    expect(res.headers["Cache-Control"]).toBe("no-cache");
  });

  it.each([etag, `W/${etag}`, `"old", ${etag}`])("says nothing changed when the caller has %s", async (tag) => {
    const res = await getCampaign(stored, tag, vi.fn());
    expect(res.status).toBe(304);
    expect(res.body).toBeUndefined();
  });

  it("returns the full file when the caller has an older version", async () => {
    const res = await getCampaign(stored, '"0x000"', vi.fn());
    expect(res.status).toBe(200);
    expect(res.body.equals(body)).toBe(true);
  });

  it("says so when no campaign is stored", async () => {
    const missing = async () => { throw Object.assign(new Error("x"), { code: "BlobNotFound" }); };
    const res = await getCampaign(missing, null, vi.fn());
    expect(res.status).toBe(404);
  });

  it("keeps the details of a storage failure out of the reply", async () => {
    const log = vi.fn();
    const failing = async () => { throw new Error("AccountKey=fake-secret refused"); };
    const res = await getCampaign(failing, null, log);
    expect(res.status).toBe(503);
    expect(JSON.stringify(res)).not.toContain("fake-secret");
    expect(log).toHaveBeenCalledOnce();
  });
});
