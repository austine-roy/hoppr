import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { homedir } from "node:os";
import { join } from "node:path";
import { mkdirSync, writeFileSync, renameSync } from "node:fs";
import nodemailer from "nodemailer";
const dir = join(homedir(), ".hoppr");
if (!process.stdin.isTTY) throw Error("Run this command in Terminal.");
let hidden = false;
const output = new Writable({
  write(chunk, _, done) {
    if (!hidden) process.stdout.write(chunk);
    done();
  },
});
const rl = createInterface({
  input: process.stdin,
  output,
  terminal: true,
  historySize: 0,
});
try {
  console.log(
    "Hoppr · Gmail sender setup\nCreate a Google app password at https://myaccount.google.com/apppasswords\nUse the sender account, not the student receiving the code. Press Ctrl+C to cancel.\n",
  );
  for (;;) {
    const user = (await rl.question("Gmail sender address: ")).trim();
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(user)) {
      console.log("Enter a full email address.");
      continue;
    }
    process.stdout.write("Google app password (16 characters, hidden): ");
    hidden = true;
    const pass = (await rl.question("")).replace(/\s/g, "");
    hidden = false;
    console.log();
    if (!/^[a-zA-Z0-9]{16}$/.test(pass)) {
      console.log(
        "Use a 16-character app password, not your Google login password.",
      );
      continue;
    }
    const transport = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user, pass },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
    console.log("Checking Gmail sign-in…");
    try {
      await transport.verify();
    } catch (e) {
      console.log(
        e.code === "EAUTH"
          ? "Gmail rejected the credentials. Check the address and app password."
          : "Could not reach Gmail. Check your connection and retry.",
      );
      continue;
    } finally {
      transport.close();
    }
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const tmp = join(dir, "gmail-" + process.pid + ".tmp");
    writeFileSync(tmp, JSON.stringify({ user, pass }), {
      mode: 0o600,
      flag: "wx",
    });
    renameSync(tmp, join(dir, "gmail.json"));
    console.log("Gmail verified. Hoppr is ready to send verification codes.");
    break;
  }
} finally {
  rl.close();
}
