import { afterEach, describe, expect, it, vi } from "vitest";
import { stateKey } from "./campaign";
import { initialState } from "./game";
import { createServer } from "./server";

afterEach(() => vi.unstubAllGlobals());

const server = createServer("https://map.test/");
const respond = (status: number, body: unknown = null, headers: Record<string, string> = {}) => {
  const fetch = vi.fn(async (_url: URL, _init: RequestInit) => new Response(body === null ? null : JSON.stringify(body), { status, headers }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
};
const offline = () => vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("offline"))));

describe("loading", () => {
  it("returns the campaign and its version tag", async () => {
    const fetch = respond(200, initialState(), { ETag: '"1"' });
    const r = await server.load(null);
    expect(String(fetch.mock.calls[0][0])).toBe("https://map.test/api/campaign");
    expect(r.kind === "new" && [stateKey(r.state), r.tag]).toEqual([stateKey(initialState()), '"1"']);
  });
  it("says which version it has, and accepts 'nothing changed'", async () => {
    const fetch = respond(304);
    expect(await server.load('"1"')).toEqual({ kind: "same" });
    expect(fetch.mock.calls[0][1].headers).toEqual({ "If-None-Match": '"1"' });
  });
  it("fails on server errors, a web page instead of data, other data, a missing tag and no connection", async () => {
    respond(503, { error: "x" });
    expect(await server.load(null)).toEqual({ kind: "failed" });
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>", { headers: { ETag: '"1"' } })));
    expect(await server.load(null)).toEqual({ kind: "failed" });
    respond(200, { hello: "world" }, { ETag: '"1"' });
    expect(await server.load(null)).toEqual({ kind: "failed" });
    respond(200, initialState());
    expect(await server.load(null)).toEqual({ kind: "failed" });
    offline();
    expect(await server.load(null)).toEqual({ kind: "failed" });
  });
});

describe("saving", () => {
  it("sends the map, the version it started from and the passcode", async () => {
    const fetch = respond(200, { saved: true }, { ETag: '"2"' });
    expect(await server.save(initialState(), '"1"', "a passcode")).toEqual({ kind: "saved", tag: '"2"' });
    const init = fetch.mock.calls[0][1];
    expect(init.method).toBe("PUT");
    expect(init.headers).toMatchObject({ "If-Match": '"1"', "X-GM-Passcode": "a passcode" });
    expect(init.body).toBe(stateKey(initialState()));
  });
  it.each([[401, "passcode"], [412, "clash"], [400, "refused"], [413, "refused"], [428, "refused"], [503, "failed"]])("turns %i into '%s'", async (status, kind) => {
    respond(status, { error: "x" });
    expect(await server.save(initialState(), '"1"', "a passcode")).toEqual({ kind });
  });
  it("fails without a connection", async () => {
    offline();
    expect(await server.save(initialState(), '"1"', "a passcode")).toEqual({ kind: "failed" });
  });
});

describe("checking a passcode", () => {
  it("tells right, wrong and unreachable apart", async () => {
    respond(204);
    expect(await server.checkPasscode("a passcode")).toBe("ok");
    respond(401);
    expect(await server.checkPasscode("nope")).toBe("wrong");
    respond(503);
    expect(await server.checkPasscode("a passcode")).toBe("unreachable");
    offline();
    expect(await server.checkPasscode("a passcode")).toBe("unreachable");
  });
  it("treats characters a browser can't send as wrong", async () => {
    const fetch = respond(204);
    expect(await server.checkPasscode("drag\u{1F409}ons")).toBe("wrong");
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("the board game campaign", () => {
  const board = createServer("https://map.test/?campaign=board-game", "board-game");
  it("loads from and saves to its own address", async () => {
    const start = initialState("board-game-start");
    const get = respond(200, start, { ETag: '"1"' });
    expect((await board.load(null)).kind).toBe("new");
    const put = respond(200, { saved: true }, { ETag: '"2"' });
    expect((await board.save(start, '"1"', "a passcode")).kind).toBe("saved");
    expect([get, put].map((f) => String(f.mock.calls[0][0]))).toEqual(Array(2).fill("https://map.test/api/campaign?name=board-game"));
  });
  it("never shows the other campaign's data", async () => {
    respond(200, initialState(), { ETag: '"1"' });
    expect(await board.load(null)).toEqual({ kind: "failed" });
    respond(200, initialState("board-game-start"), { ETag: '"1"' });
    expect(await server.load(null)).toEqual({ kind: "failed" });
  });
});
