import { chromium } from "playwright";
import { createServer } from "vite";
import assert from "node:assert/strict";
process.env.HOPPR_DB = ":memory:";
const server = process.env.TEST_BUILT
  ? null
  : await createServer({ server: { port: 5243, strictPort: true } });
await server?.listen();
const browser = await chromium.launch({ channel: "chrome" });
const p = await browser.newPage({ viewport: { width: 1370, height: 930 } });
p.setDefaultTimeout(4200);
p.on("pageerror", (e) => console.log(e.message));
const click = (page, name) =>
  page.getByRole("button", { name, exact: true }).first().click();
try {
  await p.goto(server ? "http://localhost:5243" : "http://127.0.0.1:3000");
  await click(p, "Try passenger and driver together");
  const rider = p.frameLocator("iframe[title=Passenger]"),
    driver = p.frameLocator("iframe[title=Driver]");
  await rider.getByText("View details").first().waitFor();
  await driver.getByText("Driving", { exact: true }).first().waitFor();
  await p.waitForTimeout(700);

  await click(p, "Open passenger ride");
  await click(rider, "Negotiate");
  assert.equal(await rider.locator(".topic").count(), 5);
  await click(rider, "A lower price");
  await rider.locator("[name=value]").fill("30");
  await click(rider, "Send proposal");
  await rider.getByText("Waiting for the driver").waitFor();
  await click(p, "Open driver ride");
  await driver.getByRole("button", { name: /Review proposal/ }).click();
  await driver.getByLabel("Negotiation message").fill("See you there");
  await click(driver, "Send message");
  await rider.getByText("See you there", { exact: false }).waitFor();
  await click(driver, "Accept proposal");
  await click(rider, "Continue to booking");
  await click(rider, "Request 1 seat · ₹30");
  await click(driver, "Ride details");
  await click(driver, "Approve");
  await click(driver, "Start trip");
  await driver.getByText("₹30 suggested").waitFor();
  await click(driver, "Complete trip");
  await click(driver, "4 stars");
  await click(driver, "Submit rating");
  await driver.getByText(/· Rated/).waitFor();
  await rider.getByText("1 ride completed").first().waitFor();
  await click(rider, "5 stars");
  await click(rider, "Submit rating");
  await rider.getByText("Thanks for your feedback").waitFor();
  await click(p, "Restart");
  await click(p, "Restart demo");
  await p.setViewportSize({ width: 390, height: 844 });
  await click(rider, "View details");
  await rider.locator(".bookingActions").scrollIntoViewIfNeeded();
  await p.waitForTimeout(400);
  await p.screenshot({ path: "/tmp/neg-mobile.png" });
  await click(rider, "Negotiate");
  await rider.locator(".topic").first().waitFor();
  await p.waitForTimeout(400);
  assert.ok(
    await rider
      .locator(".dialog")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  );
  console.log("Negotiated fare, chat, count and two-sided reviews passed");
} finally {
  await p.screenshot({ path: "/tmp/neg-test.png" });
  await browser.close();
  await server?.close();
}
