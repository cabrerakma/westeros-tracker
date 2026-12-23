import { app } from "@azure/functions";
import { BlobServiceClient } from "@azure/storage-blob";
import { getCampaign } from "./campaign.js";

async function readFile() {
  const connection = process.env.CAMPAIGN_STORAGE;
  if (!connection) throw new Error("The CAMPAIGN_STORAGE setting is missing");
  const blob = BlobServiceClient.fromConnectionString(connection).getContainerClient("campaign").getBlobClient("campaign.json");
  // One download gives the file and its tag together, so they always belong to the same version.
  const res = await blob.download();
  const chunks = [];
  for await (const chunk of res.readableStreamBody) chunks.push(chunk);
  return { body: Buffer.concat(chunks), etag: res.etag };
}

app.http("campaign", {
  route: "campaign",
  methods: ["GET"],
  authLevel: "anonymous",
  handler: (request, context) =>
    getCampaign(readFile, request.headers.get("if-none-match"), (err) => context.error("Reading the campaign failed:", err?.code ?? err?.name, err?.message)),
});
