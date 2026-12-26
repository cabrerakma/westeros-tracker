import { app } from "@azure/functions";
import { BlobServiceClient } from "@azure/storage-blob";
import { isValidCampaign } from "../generated/check.js"; // built from shared/check.ts by `npm run build:api`
import { getCampaign } from "./campaign.js";
import { forCampaign } from "./campaigns.js";
import { findGm } from "./passcodes.js";
import { saveCampaign } from "./save.js";

function campaignFile(file) {
  const connection = process.env.CAMPAIGN_STORAGE;
  if (!connection) throw new Error("The CAMPAIGN_STORAGE setting is missing");
  // CAMPAIGN_FILE_PREFIX is for trying things locally without touching the real files.
  return BlobServiceClient.fromConnectionString(connection).getContainerClient("campaign").getBlockBlobClient((process.env.CAMPAIGN_FILE_PREFIX ?? "") + file);
}

async function readFile(file) {
  // One download gives the file and its tag together, so they always belong to the same version.
  const res = await campaignFile(file).download();
  const chunks = [];
  for await (const chunk of res.readableStreamBody) chunks.push(chunk);
  return { body: Buffer.concat(chunks), etag: res.etag };
}

/** Storage itself compares the tag, so two saves at the same moment can't both succeed. */
async function writeFile(file, text, tag, gm) {
  const res = await campaignFile(file).upload(text, Buffer.byteLength(text), {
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
  handler: (request, context) =>
    forCampaign(request.query.get("name"), ({ file }) => getCampaign(() => readFile(file), request.headers.get("if-none-match"), logger(context, `Reading ${file}`))),
});

app.http("campaign-save", {
  route: "campaign",
  methods: ["PUT"],
  authLevel: "anonymous",
  handler: (request, context) =>
    forCampaign(request.query.get("name"), ({ id, file }) =>
      saveCampaign(
        { passcode: request.headers.get("x-gm-passcode"), ifMatch: request.headers.get("if-match"), readText: () => request.text() },
        { findGm: gmFor, check: (data) => isValidCampaign(data, id), write: (...args) => writeFile(file, ...args), logError: logger(context, `Saving ${file}`) },
      ),
    ),
});

/** Lets the map check a passcode when a GM enters GM mode, without saving anything. */
app.http("gm-check", {
  route: "gm-check",
  methods: ["POST"],
  authLevel: "anonymous",
  handler: (request) => ({ status: gmFor(request.headers.get("x-gm-passcode")) ? 204 : 401, headers: { "Cache-Control": "no-store" } }),
});
