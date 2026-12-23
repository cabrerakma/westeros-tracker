import { app } from "@azure/functions";
import { BlobServiceClient } from "@azure/storage-blob";
import { isValidCampaign } from "../generated/check.js"; // built from shared/check.ts by `npm run build:api`
import { getCampaign } from "./campaign.js";
import { findGm } from "./passcodes.js";
import { saveCampaign } from "./save.js";

function campaignFile() {
  const connection = process.env.CAMPAIGN_STORAGE;
  if (!connection) throw new Error("The CAMPAIGN_STORAGE setting is missing");
  // CAMPAIGN_FILE is for trying things locally without touching the real file.
  return BlobServiceClient.fromConnectionString(connection).getContainerClient("campaign").getBlockBlobClient(process.env.CAMPAIGN_FILE || "campaign.json");
}

async function readFile() {
  // One download gives the file and its tag together, so they always belong to the same version.
  const res = await campaignFile().download();
  const chunks = [];
  for await (const chunk of res.readableStreamBody) chunks.push(chunk);
  return { body: Buffer.concat(chunks), etag: res.etag };
}

/** Storage itself compares the tag, so two saves at the same moment can't both succeed. */
async function writeFile(text, tag, gm) {
  const res = await campaignFile().upload(text, Buffer.byteLength(text), {
    conditions: { ifMatch: tag },
    metadata: { savedby: gm },
    blobHTTPHeaders: { blobContentType: "application/json" },
  });
  return res.etag;
}

const logger = (context, what) => (err) => context.error(`${what} failed:`, err?.code ?? err?.name, err?.message);
const gmFor = (passcode) => findGm(passcode, process.env);

app.http("campaign", {
  route: "campaign",
  methods: ["GET"],
  authLevel: "anonymous",
  handler: (request, context) => getCampaign(readFile, request.headers.get("if-none-match"), logger(context, "Reading the campaign")),
});

app.http("campaign-save", {
  route: "campaign",
  methods: ["PUT"],
  authLevel: "anonymous",
  handler: (request, context) =>
    saveCampaign(
      { passcode: request.headers.get("x-gm-passcode"), ifMatch: request.headers.get("if-match"), readText: () => request.text() },
      { findGm: gmFor, check: isValidCampaign, write: writeFile, logError: logger(context, "Saving the campaign") },
    ),
});

/** Lets the map check a passcode when a GM enters GM mode, without saving anything. */
app.http("gm-check", {
  route: "gm-check",
  methods: ["POST"],
  authLevel: "anonymous",
  handler: (request) => ({ status: gmFor(request.headers.get("x-gm-passcode")) ? 204 : 401, headers: { "Cache-Control": "no-store" } }),
});
