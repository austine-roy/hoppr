import { createServer } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import nodemailer from "nodemailer";
import { day } from "./data.js";

Object.assign(process.env, {
  HOPPR_DB: ":memory:",
  SMTP_HOST: "test.invalid",
  SMTP_FROM: "test@test.invalid",
  COLLEGE_DOMAIN: "rajagiri.edu.in",
});
let code;
nodemailer.createTransport = () => ({
  sendMail: async ({ text }) => {
    code = text.match(/\d{6}/)[0];
  },
});
const url = "http://localhost:5227";
const server = await createServer({ server: { port: 5227, strictPort: true } });
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
const click = (p, name) =>
  p.getByRole("button", { name, exact: true }).first().click();
async function user(name) {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    permissions: ["geolocation"],
    geolocation: { latitude: 10.012, longitude: 76.348, accuracy: 12 },
  });
  p.setDefaultTimeout(8500);
  p.on("pageerror", (e) => {
    throw e;
  });
  const email = name + "@rajagiri.edu.in";
  const send = async (path, data) => {
    const r = await p.request.post(url + "/api/" + path, { data });
    assert.equal(r.status(), 200);
    return r.json();
  };
  await send("code", { email });
  await send("signup", {
    name,
    email,
    code,
    password: "testing-only-2026",
    dept: "CS",
    year: "2",
  });
  return p;
}
async function change(p, edit) {
  const state = await (await p.request.get(url + "/api/campus")).json();
  edit(state);
  const r = await p.request.post(url + "/api/campus", { data: state });
  assert.equal(r.status(), 200);
}
try {
  const driver = await user("Driver"),
    rider = await user("Passenger"),
    other = await user("Other");
  await change(driver, (s) =>
    s.data.rides.push({
      from: "RSET Campus",
      to: "Edappally Metro",
      via: "Kakkanad",
      seats: 2,
      date: day(),
      time: "17:00",
      note: "Main gate",
      car: "Honda",
      price: 30,
    }),
  );
  await change(rider, (s) =>
    s.data.requests.push({
      ride: 0,
      count: 1,
      from: "RSET Campus",
      to: "Edappally Metro",
    }),
  );
  await change(driver, (s) => (s.data.requests[0].status = "Confirmed"));
  await change(driver, (s) => (s.trip = { action: "start", ride: 0 }));
  const endpoint = url + "/api/tracking/0";
  assert.equal((await other.request.get(endpoint)).status(), 403);
  assert.equal(
    (
      await rider.request.post(endpoint, { data: { action: "begin" } })
    ).status(),
    403,
  );
  for (const p of [driver, rider]) {
    await p.goto(url);
    await click(p, "My rides");
    await click(p, "On the way");
    await click(p, "Live tracking");
  }
  await click(driver, "Share live location");
  await rider.locator(".driverDot").waitFor();
  assert.equal(
    (await (await rider.request.get(endpoint)).json()).fix.lat,
    10.012,
  );
  await driver.waitForTimeout(2000);
  await driver
    .context()
    .setGeolocation({ latitude: 10.015, longitude: 76.343, accuracy: 8 });

  await rider.getByText(/GPS accuracy ±8 m/).waitFor({ timeout: 15000 });
  assert.equal(
    (await (await rider.request.get(endpoint)).json()).fix.lng,
    76.343,
  );
  await rider.waitForTimeout(1450);
  await rider.screenshot({ path: "/tmp/live-hoppr.png" });
  await click(driver, "Stop sharing");
  await rider.locator(".driverDot").waitFor({ state: "detached" });
  await click(driver, "Share live location");
  await rider.locator(".driverDot").waitFor();
  await click(driver, "Ride details");
  await rider.locator(".driverDot").waitFor({ state: "detached" });
  await change(driver, (s) => (s.trip = { action: "complete", ride: 0 }));
  assert.equal((await rider.request.get(endpoint)).status(), 409);
  console.log(
    "Passed GPS update, access control, explicit stop, map close and trip completion",
  );
} finally {
  await browser.close();
  await server.close();
}
