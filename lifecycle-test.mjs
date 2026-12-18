import { createServer } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { day } from "./data.js";
process.env.HOPPR_DB = ":memory:";
const url = "http://127.0.0.1:5220";
const server = await createServer({
  mode: "offline",
  server: { host: "127.0.0.1", port: 5220, strictPort: true },
});
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
const click = (p, name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const fill = (p, name, v) => p.locator('[name="' + name + '"]').fill(v);
async function signup(name) {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  p.on("pageerror", (e) => {
    throw e;
  });
  p.setDefaultTimeout(5500);
  await p.goto(url);
  await click(p, "Sign up");
  await fill(p, "email", name + "@rajagiri.edu.in");
  await click(p, "Generate test code");
  await fill(p, "code", await p.locator(".localNote strong").innerText());
  await fill(p, "name", name);
  await fill(p, "dept", "IT");
  await fill(p, "password", "sample-only-123");
  await click(p, "Verify & create account");
  await p.getByText("Available rides").waitFor();
  return p;
}
try {
  const driver = await signup("Driver");
  await click(driver, "Offer a ride");
  await driver.locator("[role=dialog] [aria-label=to]").selectOption("Kaloor");
  await fill(driver, "date", day(1));
  await fill(driver, "time", "15:00");
  await fill(driver, "car", "Swift");
  await fill(driver, "note", "Gate");
  await click(driver, "Publish ride");
  await driver.getByText("Gate").waitFor();
  const rider = await signup("Passenger");
  await rider.getByLabel("Date", { exact: true }).fill(day(1));
  await click(rider, "Search rides");
  await click(rider, "View details");
  await click(rider, "Request 1 seat · ₹30");
  await rider.getByText(/Pending · 1 seat/).waitFor();
  await driver.reload();
  await click(driver, "My rides");
  await click(driver, "Driving");
  await click(driver, "Approve");
  await driver.getByText("Ready to depart").waitFor();
  await click(driver, "Start trip");
  await click(driver, "Complete trip");
  await driver.getByRole("dialog").getByText("Trip completed").waitFor();
  await rider.reload();
  await click(rider, "My rides");
  await rider.locator("article .link").click();
  await click(rider, "5 stars");
  await rider.locator(".reviewField textarea").fill("Easy pickup");
  await click(rider, "Submit rating");
  await rider.getByText("Thanks for your feedback").waitFor();
  await rider.screenshot({ path: "/tmp/hoppr-review.png" });
  const state = await (await driver.request.get(url + "/api/campus")).json();
  assert.equal(state.data.people[0].rating, 5);
  assert.equal(state.data.requests[0].stars, undefined);
  assert.equal(state.data.requests[0].review, undefined);
  assert.equal(state.data.reviews[0].text, "Easy pickup");
  assert.equal(state.data.reviews[0].user, undefined);
  const replay = await rider.request.post(url + "/api/campus", {
    data: {
      version: state.version,
      uid: 1,
      trip: { action: "rate", ride: 0, stars: 2 },
    },
  });
  assert.equal(replay.status(), 422);
  console.log(
    "Two-account booking, approval, trip start, completion, rating and duplicate rejection passed",
  );
} finally {
  await browser.close();
  await server.close();
}
