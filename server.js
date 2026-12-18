import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { resolve, extname } from "node:path";
import { auth } from "./auth-server.js";
import { demo } from "./demo-server.js";
for (const file of [".env.local", ".env"])
  if (existsSync(file)) process.loadEnvFile(file);
if (!existsSync("dist/index.html")) throw Error("Run npm run build first.");
const api = auth(process.env);
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
};
const assets = new Map();
const server = createServer((req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "X-Frame-Options",
    req.url.startsWith("/?sandbox=") ? "SAMEORIGIN" : "DENY",
  );
  function missing() {
    res.writeHead(404);
    res.end("Not found");
  }
  const path = req.url.split("?")[0];
  if (path === "/api/health") {
    res.setHeader("Content-Type", "application/json");
    return res.end('{"status":"ok"}');
  }
  if (path.startsWith("/api/")) {
    req.url = path === "/api/demo" ? req.url.slice(4) : path.slice(4);
    return path === "/api/demo" ? demo(req, res) : api(req, res, missing);
  }
  if (!["GET", "HEAD"].includes(req.method)) return missing();
  const file = path === "/" ? "index.html" : path.slice(1);
  const type = types[extname(file)];
  if (!type || !/^(assets\/)?[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(file))
    return missing();
  try {
    if (!assets.has(file))
      assets.set(file, readFileSync(resolve("dist", file)));
    res.setHeader("Content-Type", type);
    res.setHeader(
      "Cache-Control",
      file.startsWith("assets/")
        ? "public,max-age=31536000,immutable"
        : "no-cache",
    );
    res.end(assets.get(file));
  } catch {
    missing();
  }
});
server.listen(Number(process.env.PORT || 3000), "127.0.0.1", () =>
  console.log("Hoppr · http://127.0.0.1:" + server.address().port),
);
