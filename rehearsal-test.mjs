import { chromium } from "playwright";
import { createServer } from "vite";
import assert from "node:assert/strict";
process.env.HOPPR_DB = ":memory:";
const server = process.env.TEST_BUILT
  ? null
  : await createServer({ server: { port: 5242, strictPort: true } });
await server?.listen();
const browser = await chromium.launch({ channel: "chrome" });
const p = await browser.newPage({ viewport: { width: 1370, height: 930 } });
p.setDefaultTimeout(4200);
p.on("pageerror", (e) => console.log(e.message));
const click = (page, name) =>
  page.getByRole("button", { name, exact: true }).first().click();
try {
  await p.goto(server ? "http://localhost:5242" : "http://127.0.0.1:3000");
  await click(p, "Try passenger and driver together");
  const rider = p.frameLocator("iframe[title=Passenger]"),
    driver = p.frameLocator("iframe[title=Driver]");
  await rider.getByText("View details").first().waitFor();
  await driver.getByText("Driving", { exact: true }).first().waitFor();
  await p.waitForTimeout(700);
  await p.screenshot({ path: "/tmp/paired.png" });
  await click(p, "Open passenger ride");
  await click(rider, "Request 1 seat · ₹40");
  await p.getByText("Review request").waitFor();
  await p.reload();
  await p.getByText("Review request").waitFor();
  await p.locator(".labRole button").first().click();
  await click(p, "Open driver ride");
  await click(driver, "Approve");
  await p.getByText("Meet at pickup").waitFor();
  await click(driver, "Trip chat");
  await driver.getByLabel("Message", { exact: true }).fill("Meet by the gate");
  await click(driver, "Send message");
  await rider.getByRole("button", { name: /^Trip chat/ }).click();
  await rider.getByText("Meet by the gate").waitFor();
  await click(driver, "Trip details");
  await click(driver, "Start trip");
  await click(driver, "Complete trip");
  await p.getByText("Rate the driver").waitFor();
  await click(p, "Open passenger ride");
  await click(rider, "5 stars");
  await click(rider, "Submit rating");
  await p.getByText("Trip complete", { exact: true }).waitFor();
  await click(p, "Restart");
  await click(p, "Restart demo");
  await p.setViewportSize({ width: 390, height: 844 });
  await click(rider, "View details");
  await click(rider, "Request 1 seat · ₹40");
  await p.getByText("Review request").waitFor();
  await click(rider, "Cancel request");
  await p.getByText("Request a seat", { exact: true }).waitFor();
  await click(p, "Driver");
  await click(driver, "Driving");
  await click(driver, "Cancel ride");
  await click(driver, "Confirm cancellation");
  await p.getByText("Ride closed").waitFor();
  assert.equal(await p.evaluate(() => document.body.scrollWidth), 390);
  console.log(
    "Paired trip, chat, rating, mobile reset and cancellations passed",
  );
} finally {
  await p.screenshot({ path: "/tmp/paired-last.png" });
  await browser.close();
  await server?.close();
}
