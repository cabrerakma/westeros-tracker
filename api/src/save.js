/** Logic for PUT /api/campaign. No Azure imports, so it can be tested without an Azure account. */

/** Far above today's 28 KB, and small enough that nobody can fill the storage with one request. */
export const MAX_BYTES = 1024 * 1024;

const reply = (status, jsonBody, headers = {}) => ({ status, jsonBody, headers: { "Cache-Control": "no-store", ...headers } });
const refuse = (status, error) => reply(status, { error });

/** One exact version tag. "*" would mean "whatever is stored", which would switch off clash protection. */
function exactTag(ifMatch) {
  const tag = ifMatch?.trim().replace(/^W\//, "") ?? "";
  return /^"[^"]+"$/.test(tag) ? tag : null;
}

/**
 * @param request { passcode, ifMatch, readText } where readText returns the request body
 * @param tools { findGm, check, write, logError }. `write(text, tag, gm)` must store only if the stored
 *   version still has that tag, and otherwise throw an error with statusCode 412.
 */
export async function saveCampaign({ passcode, ifMatch, readText }, { findGm, check, write, logError }) {
  const gm = findGm(passcode);
  if (!gm) return refuse(401, "That passcode is not right.");
  const tag = exactTag(ifMatch);
  if (!tag) return refuse(428, "The save must say which version of the map it started from.");

  const text = await readText();
  if (Buffer.byteLength(text) > MAX_BYTES) return refuse(413, "The map file is too big to save.");
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return refuse(400, "The map data is not valid, so it was not saved.");
  }
  if (!check(data)) return refuse(400, "The map data is not valid, so it was not saved.");

  try {
    const etag = await write(JSON.stringify(data, null, 2) + "\n", tag, gm);
    return reply(200, { saved: true }, { ETag: etag });
  } catch (err) {
    if (err?.statusCode === 412) return refuse(412, "Someone else saved first. Load the latest map and make your change again.");
    logError(err);
    return refuse(503, "The map can't be saved right now.");
  }
}
