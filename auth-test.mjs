import { createServer } from "vite";
import { chromium } from "playwright";
import nodemailer from "nodemailer";
import assert from "node:assert/strict";
Object.assign(process.env, {
  HOPPR_DB: ":memory:",
  SMTP_HOST: "test.invalid",
  SMTP_FROM: "noreply@test.invalid",
  COLLEGE_DOMAIN: "rajagiritech.edu.in",
});
let code;
nodemailer.createTransport = () => ({
  sendMail: async ({ text }) => {
    code = text.match(/\d{6}/)[0];
  },
});
const server = await createServer({ server: { port: 5212, strictPort: true } });
await server.listen();
const b = await chromium.launch({ channel: "chrome" });
try {
  const url = "http://localhost:5212";
  const p = await b.newPage({ viewport: { width: 1300, height: 850 } });
  p.on("pageerror", (err) => {
    throw err;
  });
  p.setDefaultTimeout(5000);
  await p.goto(url);
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).last().click();
  const fill = (name, value) => p.locator('[name="' + name + '"]').fill(value);
  const email = "test@rajagiritech.edu.in",
    password = "example-only-password";
  assert.equal((await fetch(url + "/api/campus")).status, 401);
  await p.getByText("Welcome back").waitFor();
  await p.waitForTimeout(450);
  await p.screenshot({ path: "/tmp/auth.png" });
  await click("Sign up");
  await p.setViewportSize({ width: 390, height: 844 });
  await fill("email", "test@example.com");
  await click("Send verification code");
  await p.getByRole("alert").waitFor();
  await fill("email", email);
  await click("Send verification code");
  await fill("code", "000000");
  await fill("name", "Test Rider");
  await fill("dept", "IT");
  await fill("password", password);
  await click("Verify & create account");
  await p.getByRole("alert").waitFor();
  await fill("code", code);
  await click("Verify & create account");
  await p.getByText("Available rides").waitFor();
  await p.reload();
  await click("Profile");
  assert.equal(await p.getByText("Switch demo account").count(), 0);
  await click("Log out");
  await fill("email", email);
  await fill("password", password);
  await click("Log in");
  await click("Profile");
  await click("Log out");
  const now = Date.now;
  Date.now = () => now() + 65000;
  await click("Forgot password?");
  await fill("email", email);
  await click("Send verification code");
  await p.locator("[name=code]").waitFor();
  await fill("code", code);
  await fill("password", password + "2");
  await click("Reset password");
  await p.getByText("Available rides").waitFor();
  await click("Offer a ride");
  const modal = p.getByRole("dialog");
  await modal.locator('[aria-label="to"]').selectOption("Kaloor");
  await modal.locator("[name=time]").fill("20:30");
  await modal.locator("[name=car]").fill("Mini");
  await modal.locator("[name=note]").fill("Gate");
  await click("Publish ride");
  await modal.getByText("Gate").waitFor();
  console.log("Passed reset and authenticated ride creation");
  console.log("Passed domain restriction, OTP, session, logout and login");
} finally {
  await b.close();
  await server.close();
}
