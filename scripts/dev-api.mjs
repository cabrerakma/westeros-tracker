import { readFileSync } from "node:fs";
import { getCampaign } from "../api/src/campaign.js";
import { forCampaign } from "../api/src/campaigns.js";
import { findGm } from "../api/src/passcodes.js";
import { saveCampaign } from "../api/src/save.js";

const PASSCODE = "local-test";

/**
 * A pretend server for `npm run dev`, with the real load and save rules but the campaigns kept in memory.
 * Trying things out can therefore never change the real campaign. Restarting starts over.
 */
export function devApi() {
  return {
    name: "dev-api",
    apply: "serve",
    configureServer(vite) {
      let version = 1;
      const files = { "campaign.json": { body: readFileSync(new URL("../public/campaign.json", import.meta.url)), etag: '"dev-1"' } };
      /** The newer campaigns have no published file, so they start from their starting positions. */
      const START = { "board-game.json": "board-game-start", "dance-of-the-dragons.json": "dance-start" };
      const stored = async (name) => {
        if (!files[name]) {
          const { initialState } = await vite.ssrLoadModule("/src/state/game.ts");
          files[name] ??= { body: Buffer.from(JSON.stringify(initialState(START[name]))), etag: '"dev-1"' };
        }
        return files[name];
      };
      const gm = (passcode) => findGm(passcode, { GM_PASSCODE_OWNER: PASSCODE });
      const logError = (err) => console.error("dev-api:", err);
      const write = (name) => async (text, tag) => {
        if (tag !== (await stored(name)).etag) throw Object.assign(new Error("newer version stored"), { statusCode: 412 });
        files[name] = { body: Buffer.from(text), etag: `"dev-${++version}"` };
        return files[name].etag;
      };
      const readText = async (req) => {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        return Buffer.concat(chunks).toString("utf8");
      };

      const answer = async (req) => {
        const { pathname: path, searchParams } = new URL(req.url, "http://localhost");
        const name = searchParams.get("name");
        const passcode = req.headers["x-gm-passcode"];
        if (path === "/api/gm-check" && req.method === "POST") return { status: gm(passcode) ? 204 : 401 };
        if (path !== "/api/campaign") return { status: 404 };
        if (req.method === "GET") return forCampaign(name, ({ file }) => getCampaign(() => stored(file), req.headers["if-none-match"], logError));
        if (req.method !== "PUT") return { status: 405 };
        const { isValidCampaign } = await vite.ssrLoadModule("/api/shared/check.ts");
        return forCampaign(name, ({ id, file }) =>
          saveCampaign({ passcode, ifMatch: req.headers["if-match"], readText: () => readText(req) }, { findGm: gm, check: (data) => isValidCampaign(data, id), write: write(file), logError }),
        );
      };

      vite.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith("/api/campaign") && !req.url?.startsWith("/api/gm-check")) return next();
        answer(req).then(({ status, headers = {}, body, jsonBody }) => {
          res.writeHead(status, { ...(jsonBody ? { "Content-Type": "application/json" } : {}), ...headers });
          res.end(jsonBody ? JSON.stringify(jsonBody) : body);
        }, next);
      });
      vite.config.logger.info(`\n  Pretend campaigns for testing. GM passcode: ${PASSCODE}\n`);
    },
  };
}
