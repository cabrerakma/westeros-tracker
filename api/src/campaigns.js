/** The campaigns the server accepts, and the file each one is stored in. */
const FILES = { westeros: "campaign.json", "board-game": "board-game.json", dance: "dance-of-the-dragons.json" };

/**
 * Runs `answer` with the campaign a request is for. No name means Westeros, which was the only campaign
 * before names existed. The name never becomes part of a file name, so a request can't reach other files.
 */
export async function forCampaign(name, answer) {
  const id = name ?? "westeros";
  if (!Object.hasOwn(FILES, id)) return { status: 404, jsonBody: { error: "There is no such campaign." }, headers: { "Cache-Control": "no-store" } };
  return answer({ id, file: FILES[id] });
}
