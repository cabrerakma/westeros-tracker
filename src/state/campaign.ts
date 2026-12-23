import type { GameState } from "../types";

/** Stable text form of a state, to tell whether two copies of the map are the same. */
export const stateKey = (s: GameState): string => JSON.stringify(s);
