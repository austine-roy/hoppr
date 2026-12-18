import { rehearsal } from "./rehearsal-server.js";
import { DatabaseSync } from "node:sqlite";
const db = new DatabaseSync(process.env.HOPPR_DB || "hoppr.sqlite");
db.exec(
  "CREATE TABLE IF NOT EXISTS demo (id INTEGER PRIMARY KEY, version INTEGER, data TEXT); INSERT OR IGNORE INTO demo VALUES(1,0,NULL)",
);
export async function demo(req, res) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  try {
    const params = new URL(req.url, "http://localhost").searchParams;
    if (params.has("room")) return await rehearsal(req, res, params);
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
}
