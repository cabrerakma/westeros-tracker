import type { Territory } from "../types";

/** Lower case, without accents, apostrophes or other marks: "Storm's End" and "storms end" are the same. */
const plain = (s: string): string =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** 0 = the name starts with it, 1 = one of its words does, 2 = it is somewhere inside, null = no match. */
function rank(name: string | undefined, query: string): number | null {
  const n = plain(name ?? "");
  if (n.replace(/^(the|house) /, "").startsWith(query) || n.startsWith(query)) return 0;
  if (n.includes(" " + query)) return 1;
  return n.includes(query) ? 2 : null;
}

/** Areas whose place or house name matches what was typed, best first. */
export function findAreas(areas: Territory[], typed: string, limit = 8): Territory[] {
  const query = plain(typed);
  if (!query) return [];
  return areas
    .map((t) => {
      const place = rank(t.name, query);
      const house = [rank(t.label, query), rank(t.seatHouse, query)].filter((r): r is number => r !== null);
      // On a tie the place comes before the house: players usually name the place.
      const scores = [...(place === null ? [] : [place]), ...house.map((r) => r + 0.5)];
      return { t, score: scores.length ? Math.min(...scores) : null };
    })
    .filter((x): x is { t: Territory; score: number } => x.score !== null)
    .sort((a, b) => a.score - b.score || a.t.name.localeCompare(b.t.name))
    .slice(0, limit)
    .map((x) => x.t);
}
