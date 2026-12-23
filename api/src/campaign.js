/** Logic for GET /api/campaign. No Azure imports, so it can be tested without an Azure account. */

const problem = (status, error) => ({ status, jsonBody: { error }, headers: { "Cache-Control": "no-store" } });

/** Azure may add a W/ prefix when it compresses a reply. The version itself is the same. */
const plainTag = (tag) => tag.trim().replace(/^W\//, "");

const hasLatest = (ifNoneMatch, etag) => !!ifNoneMatch && ifNoneMatch.split(",").some((t) => plainTag(t) === plainTag(etag));

/**
 * @param readFile returns { body, etag } for the stored campaign; throws if it can't be read
 * @param ifNoneMatch the version tag the caller already has, if any
 * @param logError receives the details of a failure, which are never sent to the caller
 */
export async function getCampaign(readFile, ifNoneMatch, logError) {
  let file;
  try {
    file = await readFile();
  } catch (err) {
    if (err?.code === "BlobNotFound") return problem(404, "No campaign has been stored yet.");
    logError(err);
    return problem(503, "The campaign can't be loaded right now.");
  }
  // no-cache: browsers may keep a copy, but must check it is still the latest before using it.
  const headers = { ETag: file.etag, "Cache-Control": "no-cache" };
  if (hasLatest(ifNoneMatch, file.etag)) return { status: 304, headers };
  return { status: 200, headers: { ...headers, "Content-Type": "application/json; charset=utf-8" }, body: file.body };
}
