import { readFileSync } from "node:fs";
import { getCampaign } from "../api/src/campaign.js";
import { findGm } from "../api/src/passcodes.js";
import { saveCampaign } from "../api/src/save.js";

const PASSCODE = "local-test";

/**
 * A pretend server for `npm run dev`, with the real load and save rules but the campaign kept in memory.
 * Trying things out can therefore never change the real campaign. Restarting starts over.
 */
export function devApi() {
  return {
    name: "dev-api",
    apply: "serve",
    configureServer(vite) {
      let version = 1;
      let file = { body: readFileSync(new URL("../public/campaign.json", import.meta.url)), etag: '"dev-1"' };
      const gm = (passcode) => findGm(passcode, { GM_PASSCODE_OWNER: PASSCODE });
      const logError = (err) => console.error("dev-api:", err);
      const write = async (text, tag) => {
        if (tag !== file.etag) throw Object.assign(new Error("newer version stored"), { statusCode: 412 });
        file = { body: Buffer.from(text), etag: `"dev-${++version}"` };
        return file.etag;
      };
      const readText = async (req) => {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        return Buffer.concat(chunks).toString("utf8");
      };

      const answer = async (req) => {
        const path = req.url.split("?")[0];
        const passcode = req.headers["x-gm-passcode"];
        if (path === "/api/gm-check" && req.method === "POST") return { status: gm(passcode) ? 204 : 401 };
        if (path !== "/api/campaign") return { status: 404 };
        if (req.method === "GET") return getCampaign(async () => file, req.headers["if-none-match"], logError);
        if (req.method !== "PUT") return { status: 405 };
        const { isValidCampaign } = await vite.ssrLoadModule("/api/shared/check.ts");
        return saveCampaign({ passcode, ifMatch: req.headers["if-match"], readText: () => readText(req) }, { findGm: gm, check: isValidCampaign, write, logError });
      };

      vite.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith("/api/campaign") && !req.url?.startsWith("/api/gm-check")) return next();
        answer(req).then(({ status, headers = {}, body, jsonBody }) => {
          res.writeHead(status, { ...(jsonBody ? { "Content-Type": "application/json" } : {}), ...headers });
          res.end(jsonBody ? JSON.stringify(jsonBody) : body);
        }, next);
      });
      vite.config.logger.info(`\n  Pretend campaign for testing. GM passcode: ${PASSCODE}\n`);
    },
  };
}
