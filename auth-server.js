import { roadRoute } from "./routing.js";
import { positions } from "./positions.js";
import { tripAction } from "./trips.js";
import { DatabaseSync } from "node:sqlite";
import {
  randomBytes,
  randomInt,
  scrypt,
  createHash,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { homedir } from "node:os";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import nodemailer from "nodemailer";
import { view, change } from "./campus.js";
const token = () => randomBytes(32).toString("hex");
const hash = (v) => createHash("sha256").update(v).digest("hex");
const derive = (pass, salt) =>
  promisify(scrypt)(pass, salt, 64, {
    N: 131072,
    r: 8,
    p: 1,
    maxmem: 160 * 1024 * 1024,
  });
const fail = (status, message) => {
  throw Object.assign(Error(message), { status });
};
export function auth(env, local = false) {
  const dir = join(homedir(), ".hoppr");
  const testing = env.HOPPR_DB === ":memory:";
  if (!testing) mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(
    testing
      ? ":memory:"
      : join(dir, local ? "local-test.sqlite" : "accounts.sqlite"),
  );
  db.exec(`CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE,salt TEXT,digest BLOB);
 CREATE TABLE IF NOT EXISTS sessions(key TEXT PRIMARY KEY,uid INTEGER,expires INTEGER);
 CREATE TABLE IF NOT EXISTS codes(email TEXT PRIMARY KEY,key TEXT,expires INTEGER,tries INTEGER);
 CREATE TABLE IF NOT EXISTS network(id INTEGER PRIMARY KEY,version INTEGER,data TEXT);
 INSERT OR IGNORE INTO network VALUES(1,0,'{"people":[],"rides":[],"requests":[],"alerts":[]}');`);
  const sql = (s) => db.prepare(s);
  const domain = (env.COLLEGE_DOMAIN || "rajagiri.edu.in").toLowerCase();
  const port = Number(env.SMTP_PORT || 587);
  const mail =
    env.SMTP_HOST &&
    env.SMTP_FROM &&
    nodemailer.createTransport({
      host: env.SMTP_HOST,
      port,
      secure: port === 465,
      requireTLS: true,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
      auth: env.SMTP_USER
        ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
        : undefined,
    });
  function sender() {
    if (mail) return { transport: mail, from: env.SMTP_FROM };
    if (testing) return null;
    try {
      const { user, pass } = JSON.parse(
        readFileSync(join(dir, "gmail.json"), "utf8"),
      );
      return {
        from: { name: "Hoppr", address: user },
        transport: nodemailer.createTransport({
          host: "smtp.gmail.com",
          port: 465,
          secure: true,
          auth: { user, pass },
          connectionTimeout: 10000,
          greetingTimeout: 10000,
          socketTimeout: 15000,
        }),
      };
    } catch {
      return null;
    }
  }
  const limits = new Map();
  function limit(key, count, duration) {
    const now = Date.now();
    for (const [k, v] of limits) if (v.until <= now) limits.delete(k);
    if (!limits.has(key)) limits.set(key, { until: now + duration, n: 0 });
    if (++limits.get(key).n > count)
      fail(429, "Too many attempts. Please try again later.");
  }
  const locations = positions();
  let active = 0;
  return async (req, res, next) => {
    if (req.url.startsWith("/demo")) return next();
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/json");
    const send = (v) => res.end(JSON.stringify(v));
    try {
      if (
        local &&
        (!["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(
          req.socket.remoteAddress,
        ) ||
          !/^127[.]0[.]0[.]1(:[0-9]+)?$/.test(req.headers.host))
      )
        fail(403, "Local testing only");
      const path = req.url,
        post = req.method === "POST";
      if (
        req.headers["sec-fetch-site"] === "cross-site" ||
        (req.headers.origin &&
          new URL(req.headers.origin).host !== req.headers.host)
      )
        fail(403, "Invalid origin");
      if (
        post
          ? req.headers["content-type"] !== "application/json"
          : req.method !== "GET"
      )
        fail(400, "Invalid request");
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > (path === "/campus" ? 4000000 : 4096))
          fail(413, "Request too large");
      }
      const v = JSON.parse(body || "{}");
      const key = hash(
        req.headers.cookie?.match(
          local
            ? /(?:^|; *)hoppr_test=([a-f0-9]{64})/
            : /(?:^|; *)hoppr=([a-f0-9]{64})/,
        )?.[1] || "",
      );
      const now = Date.now();
      const user = sql(
        "SELECT id,email FROM users JOIN sessions ON users.id=sessions.uid WHERE key=? AND expires>?",
      ).get(key, now);
      const cookie = (value, age) =>
        res.setHeader(
          "Set-Cookie",
          (local ? "hoppr_test=" : "hoppr=") +
            value +
            "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" +
            age +
            (req.socket.encrypted || env.HOPPR_SECURE === "true"
              ? "; Secure"
              : ""),
        );
      if (!post && path.startsWith("/route/")) {
        const route = await roadRoute(path.slice(7), env.ROUTING_URL);
        res.setHeader("Cache-Control", "private, max-age=1800");
        return send(route);
      }
      if (/^\/tracking\/\d+$/.test(path)) {
        if (!user || local)
          fail(403, "Sign in with a verified account to use live location.");
        const data = JSON.parse(sql("SELECT data FROM network").get().data);
        return send(
          locations.access({
            data,
            id: Number(path.slice(10)),
            user: user.id,
            session: key,
            body: v,
            post,
          }),
        );
      }
      if (path === "/session") return send({ user, domain, local });
      if (path === "/logout" && post) {
        sql("DELETE FROM sessions WHERE key=?").run(key);
        locations.forgetSession(key);
        cookie("", 0);
        return send({});
      }
      if (path === "/campus") {
        if (!user || (post && v.uid !== user.id)) fail(401, "Sign in again.");
        const { version, data } = sql("SELECT * FROM network").get();
        if (
          !post &&
          req.headers["if-none-match"] === '"' + user.id + "-" + version + '"'
        ) {
          res.statusCode = 304;
          return res.end();
        }
        if (post && v.version === version) {
          const updated = JSON.parse(data);
          if (v.trip) tripAction(updated, user.id, v.trip);
          else change(updated, user.id, v.data);
          const written = sql(
            "UPDATE network SET version=version+1,data=? WHERE version=?",
          ).run(JSON.stringify(updated), version);
          if (!written.changes) res.statusCode = 409;
          else if (v.trip?.action === "complete") locations.drop(v.trip.ride);
        } else if (post) res.statusCode = 409;
        const latest = post
          ? sql("SELECT * FROM network").get()
          : { version, data };
        res.setHeader("ETag", '"' + user.id + "-" + latest.version + '"');
        const d = JSON.parse(latest.data);
        return send({
          version: latest.version,
          data: view(d, user.id),
          uid: user.id,
        });
      }
      if (!post || !["/login", "/code", "/signup", "/reset"].includes(path))
        fail(404, "Unknown request");
      const email = String(v.email || "")
        .trim()
        .toLowerCase();
      if (
        !/^[a-z0-9._+-]{1,64}@/.test(email) ||
        email.split("@").length !== 2 ||
        email.split("@")[1] !== domain
      )
        fail(400, "Use your @" + domain + " college email.");
      const ip = req.socket.remoteAddress;
      limit("ip" + ip, 40, 600000);
      sql("DELETE FROM sessions WHERE expires<=?").run(now);
      sql("DELETE FROM codes WHERE expires<=?").run(now);
      if (path === "/code") {
        const smtp = local ? null : sender();
        if (!local && !smtp)
          fail(
            503,
            "Email delivery is not configured. Ask the Hoppr administrator to connect SMTP or explore the demo.",
          );
        limit("mail" + email, 1, 60000);
        limit("hour" + email, 6, 3600000);
        const code = String(randomInt(100000, 1000000));
        sql("INSERT OR REPLACE INTO codes VALUES(?,?,?,0)").run(
          email,
          hash(email + code),
          now + 600000,
        );
        if (local) return send({ localCode: code });
        try {
          await smtp.transport.sendMail({
            from: smtp.from,
            to: email,
            subject: "Your Hoppr verification code",
            text:
              "Your Hoppr code is " +
              code +
              ". It expires in 10 minutes. Do not share this code. If you did not request it, ignore this email.",
          });
        } catch {
          sql("DELETE FROM codes WHERE email=? AND key=?").run(
            email,
            hash(email + code),
          );
          fail(502, "Email delivery failed. Try again in one minute.");
        }
        return send({ sent: true });
      }
      if (
        typeof v.password !== "string" ||
        v.password.length < 10 ||
        v.password.length > 128
      )
        fail(400, "Use a password with 10–128 characters.");
      const existing = sql("SELECT * FROM users WHERE email=?").get(email);
      if (path === "/login") limit("login" + email, 10, 600000);
      else {
        const row = sql("SELECT * FROM codes WHERE email=?").get(email);
        if (
          !row ||
          row.tries >= 5 ||
          typeof v.code !== "string" ||
          hash(email + v.code) !== row.key
        ) {
          sql("UPDATE codes SET tries=tries+1 WHERE email=?").run(email);
          fail(
            400,
            "Invalid or expired code. Request a new code after five attempts.",
          );
        }
        if (path === "/signup" && existing)
          fail(409, "Already registered. Log in or reset your password.");
        if (path === "/reset" && !existing)
          fail(400, "Create an account first.");
        if (
          path === "/signup" &&
          (!v.name?.trim() ||
            v.name.length > 50 ||
            !v.dept?.trim() ||
            v.dept.length > 25 ||
            !["1", "2", "3", "4", "5"].includes(v.year))
        )
          fail(400, "Check your profile details.");
      }
      if (active >= 2) fail(503, "Please retry in a moment.");
      const salt = path === "/login" && existing ? existing.salt : token();
      active++;
      let digest;
      try {
        digest = await derive(v.password, salt);
      } finally {
        active--;
      }
      let id = existing?.id;
      if (path === "/login") {
        const current = sql("SELECT * FROM users WHERE email=?").get(email);
        if (!current || !timingSafeEqual(current.digest, digest))
          fail(401, "Incorrect email or password.");
      } else {
        if (
          !sql(
            "DELETE FROM codes WHERE email=? AND key=? AND expires>? AND tries<5",
          ).run(email, hash(email + v.code), Date.now()).changes
        )
          fail(400, "Code expired. Try again.");
        if (path === "/signup") {
          db.exec("BEGIN IMMEDIATE");
          try {
            const d = JSON.parse(sql("SELECT data FROM network").get().data);
            id = d.people.length;
            d.people.push({
              name: v.name.trim(),
              dept: v.dept.trim(),
              year: +v.year,
              women: !!v.women,
            });
            sql("INSERT INTO users VALUES(?,?,?,?)").run(
              id,
              email,
              salt,
              digest,
            );
            sql("UPDATE network SET version=version+1,data=?").run(
              JSON.stringify(d),
            );
            db.exec("COMMIT");
          } catch (e) {
            db.exec("ROLLBACK");
            throw e;
          }
        } else {
          sql("UPDATE users SET salt=?,digest=? WHERE id=?").run(
            salt,
            digest,
            id,
          );
          for (const row of sql("SELECT key FROM sessions WHERE uid=?").all(id))
            locations.forgetSession(row.key);
          sql("DELETE FROM sessions WHERE uid=?").run(id);
        }
      }
      const session = token();
      sql("INSERT INTO sessions VALUES(?,?,?)").run(
        hash(session),
        id,
        now + 604800000,
      );
      cookie(session, 604800);
      send({ user: { id, email } });
    } catch (e) {
      res.statusCode = e.status || 400;
      send({
        error: e.status ? e.message : "Invalid request. Please try again.",
      });
    }
  };
}
