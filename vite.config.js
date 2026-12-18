import { auth } from "./auth-server.js";
import { loadEnv } from "vite";
import { DatabaseSync } from "node:sqlite";
const db = new DatabaseSync(process.env.HOPPR_DB || "hoppr.sqlite");
db.exec(
  "CREATE TABLE IF NOT EXISTS demo (id INTEGER PRIMARY KEY, version INTEGER, data TEXT); INSERT OR IGNORE INTO demo VALUES(1,0,NULL)",
);
function setup(server) {
  server.middlewares.use(
    "/api",
    auth(
      { ...loadEnv(server.config.mode, process.cwd(), ""), ...process.env },
      server.config.mode === "offline" &&
        server.config.command === "serve" &&
        !server.config.isProduction,
    ),
  );

  server.middlewares.use("/api/demo", async (req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    try {
      if (req.method === "POST") {
        if (req.headers["content-type"] !== "application/json") throw Error();
        let body = "";
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 1000000) throw Error();
        }
        const { version, data } = JSON.parse(body);
        if (
          !["people", "rides", "requests", "alerts"].every((k) =>
            Array.isArray(data[k]),
          )
        )
          throw Error();
        if (
          !db
            .prepare("UPDATE demo SET data=?,version=version+1 WHERE version=?")
            .run(JSON.stringify(data), version).changes
        )
          res.statusCode = 409;
      }
      const row = db.prepare("SELECT * FROM demo").get();
      res.end(
        JSON.stringify({ version: row.version, data: JSON.parse(row.data) }),
      );
    } catch {
      res.statusCode = 400;
      res.end("{}");
    }
  });
}
export default {
  server: {
  allowedHosts: ["hoppr-dhs4.onrender.com"],
  fs: {
    deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/*.sqlite*"],
  },
},
  plugins: [
    { name: "demo", configureServer: setup, configurePreviewServer: setup },
  ],
};
