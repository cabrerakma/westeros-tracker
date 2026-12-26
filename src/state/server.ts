import { WESTEROS_ID, campaignOf } from "../data";
import type { GameState } from "../types";
import { normalizeState } from "./game";

export type LoadResult = { kind: "same" } | { kind: "new"; state: GameState; tag: string } | { kind: "failed" };
export type SaveResult =
  | { kind: "saved"; tag: string }
  | { kind: "clash" } // a newer version is stored
  | { kind: "passcode" } // not accepted (any more)
  | { kind: "refused" } // the data itself; trying again won't help
  | { kind: "failed" }; // no connection or a server problem; worth trying again
export type PasscodeResult = "ok" | "wrong" | "unreachable";

export interface Server {
  load(tag: string | null): Promise<LoadResult>;
  save(state: GameState, tag: string, passcode: string): Promise<SaveResult>;
  checkPasscode(passcode: string): Promise<PasscodeResult>;
}

/** Without a limit, a phone that loses signal mid-request could wait for minutes. */
const TIMEOUT_MS = 15_000;

/** The API for one campaign (see api/). It never throws: every problem becomes a result the map can act on. */
export function createServer(base: string = document.baseURI, campaignId: string = WESTEROS_ID): Server {
  const address = campaignId === WESTEROS_ID ? "api/campaign" : `api/campaign?name=${campaignId}`;
  const call = (path: string, init: RequestInit) => fetch(new URL(path, base), { cache: "no-store", signal: AbortSignal.timeout?.(TIMEOUT_MS), ...init }); // ?. for older phones without it

  return {
    async load(tag) {
      try {
        const res = await call(address, { headers: tag ? { "If-None-Match": tag } : {} });
        if (res.status === 304) return { kind: "same" };
        const newTag = res.headers.get("ETag");
        if (!res.ok || !newTag) return { kind: "failed" };
        const state = normalizeState(await res.json());
        return state && campaignOf(state.scenarioId).id === campaignId ? { kind: "new", state, tag: newTag } : { kind: "failed" };
      } catch {
        return { kind: "failed" };
      }
    },

    async save(state, tag, passcode) {
      try {
        const res = await call(address, {
          method: "PUT",
          headers: { "Content-Type": "application/json", "If-Match": tag, "X-GM-Passcode": passcode },
          body: JSON.stringify(state),
        });
        const newTag = res.headers.get("ETag");
        if (res.ok && newTag) return { kind: "saved", tag: newTag };
        if (res.status === 401) return { kind: "passcode" };
        if (res.status === 412) return { kind: "clash" };
        if ([400, 413, 428].includes(res.status)) return { kind: "refused" };
        return { kind: "failed" };
      } catch {
        return { kind: "failed" };
      }
    },

    async checkPasscode(passcode) {
      if (!/^[\x20-\x7e]+$/.test(passcode)) return "wrong"; // browsers can't send other characters in a header
      try {
        const res = await call("api/gm-check", { method: "POST", headers: { "X-GM-Passcode": passcode } });
        return res.status === 204 ? "ok" : res.status === 401 ? "wrong" : "unreachable";
      } catch {
        return "unreachable";
      }
    },
  };
}
