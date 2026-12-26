import { WESTEROS_ID, campaignOf } from "../../src/data";
import { normalizeState } from "../../src/state/game";

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

/** Same content, ignoring the order of object keys. For plain JSON values only. */
function same(a: unknown, b: unknown): boolean {
  if (!isObject(a) || !isObject(b)) return a === b;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => Object.prototype.hasOwnProperty.call(b, k) && same(a[k], b[k]));
}

/**
 * May this be stored as this campaign? Data for the other campaign's map is refused. normalizeState repairs bad data by dropping it, which is fine when
 * opening a file but would silently erase history when saving. So anything it would change is refused.
 */
export function isValidCampaign(raw: unknown, campaignId: string = WESTEROS_ID): boolean {
  try {
    const state = normalizeState(raw);
    return state !== null && campaignOf(state.scenarioId).id === campaignId && same(raw, state);
  } catch {
    return false;
  }
}
