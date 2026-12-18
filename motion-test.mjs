import { chromium } from "playwright";
import { createServer } from "vite";
import assert from "node:assert/strict";
process.env.HOPPR_DB = ":memory:";
const server = await createServer({ server: { port: 5224, strictPort: true } });
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  p.on("pageerror", (e) => {
    throw e;
  });
  p.setDefaultTimeout(4500);
  await p.goto("http://localhost:5224");
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await click("Sign up");
  await click("Log in");
  await click("Explore the demo");
  await click("View details");
  const grip = p.locator(".grip");
  await grip.waitFor();
  await p.waitForTimeout(650);
  const rect = await grip.boundingBox();
  await p.mouse.move(195, rect.y + 12);
  await p.mouse.down();
  await p.mouse.move(195, rect.y + 175, { steps: 15 });
  await p.mouse.up();
  await p.getByRole("dialog").waitFor({ state: "detached" });
  await click("Show map");
  await click("Fit all rides on map");
  await click("Toggle map size");
  await click("Filters");
  await p.keyboard.press("Escape");
  await p.getByRole("dialog").waitFor({ state: "detached" });
  assert.equal(
    await p.evaluate(() => document.activeElement.innerText),
    "Filters",
  );
  await p.emulateMedia({ reducedMotion: "reduce" });
  await click("Switch to dark mode");
  await click("My rides");
  await click("Saved 0");
  await click("Find a ride");
  await p.setViewportSize({ width: 1360, height: 930 });
  await click("View details");
  await p.waitForTimeout(350);
  assert.equal(
    await p
      .locator(".dialog")
      .evaluate((el) => el.getBoundingClientRect().width),
    480,
  );
  await p.screenshot({ path: "/tmp/dialog-desktop.png" });
  console.log(
    "Swipe dismissal, focus restoration, map controls, tabs and reduced motion passed",
  );
} finally {
  await browser.close();
  await server.close();
}
