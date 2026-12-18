import { chromium } from "playwright";
import { createServer } from "vite";
import assert from "node:assert/strict";
process.env.HOPPR_DB = ":memory:";
const server = await createServer({ server: { port: 5244, strictPort: true } });
await server?.listen();
const browser = await chromium.launch({ channel: "chrome" });
const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
p.setDefaultTimeout(4200);
p.on("pageerror", (e) => console.log(e.message));
const click = (page, name) =>
  page.getByRole("button", { name, exact: true }).first().click();
try {
  await p.goto("http://localhost:5244");
  await click(p, "Explore the demo");
  await click(p, "View details");
  await click(p, "Profile & reviews");
  await p.getByText("Sample review").first().waitFor();
  await p.waitForTimeout(400);
  await p.screenshot({ path: "/tmp/driver-profile.png" });
  await click(p, "Back to ride");
  await click(p, "Negotiate");
  await click(p, "A lower price");
  await p.locator("[name=value]").fill("30");
  await click(p, "Send proposal");
  const toggle = () =>
    p
      .getByRole("button", { name: /Demo · Switch/ })
      .first()
      .click();
  await toggle();
  await p.getByRole("button", { name: /Review proposal/ }).click();
  await click(p, "Accept proposal");
  await p.getByText(/Accepted the proposal/).waitFor();
  await toggle();
  await click(p, "Request 1 seat · ₹30");
  await toggle();
  await p.locator("article .link").first().click();
  await click(p, "Approve");
  await click(p, "Start trip");
  await click(p, "Complete trip");
  await click(p, "4 stars");
  await click(p, "Submit rating");
  await p.getByText(/· Rated/).waitFor();
  await toggle();
  await click(p, "5 stars");
  await p.locator(".reviewField textarea").fill("Really helpful at pickup.");
  await click(p, "Submit rating");
  await p.getByText("Thanks for your feedback").waitFor();
  await p.reload();
  await click(p, "My rides");
  await p.locator("article .link").first().click();
  await click(p, "Profile & reviews");
  await p.getByText("Really helpful at pickup.").waitFor();
  assert.equal(await p.locator(".driverReview").count(), 3);
  console.log(
    "Regular demo negotiation, ratings and profile persistence passed",
  );
} finally {
  await p.screenshot({ path: "/tmp/profile-last.png" });
  await browser.close();
  await server.close();
}
