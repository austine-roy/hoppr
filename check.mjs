import { createServer } from "vite";
process.env.HOPPR_DB = ":memory:";
const server = await createServer({ server: { port: 5210, strictPort: true } });
await server.listen();
import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
const p = await browser.newPage({
  viewport: { width: 1380, height: 950 },
  colorScheme: "light",
});
p.on("pageerror", (error) => {
  throw error;
});
p.setDefaultTimeout(3500);
await p.goto("http://localhost:5210");
await p.getByText("Explore the demo").click();
await p.waitForTimeout(2400);
await p.screenshot({ path: "/tmp/web.png" });
await p.setViewportSize({ width: 390, height: 844 });
await p.waitForTimeout(400);
await p.screenshot({ path: "/tmp/mobile.png" });
const click = (name) => p.getByRole("button", { name }).first().click();
await click("Switch to dark mode");
await p.reload();
await p.getByLabel("Switch to light mode").waitFor();
await p.screenshot({ path: "/tmp/dark.png" });
await p.setViewportSize({ width: 1380, height: 950 });
await p.waitForTimeout(900);
await p.screenshot({ path: "/tmp/night.png" });
await click("Switch to light mode");
await p.setViewportSize({ width: 390, height: 844 });
await click("Compare ride to Edappally Metro");
await click("Compare ride to Vyttila Hub");
await p.locator(".compareBar .primary").click();
await p.getByText("Lowest", { exact: true }).waitFor();
await p.screenshot({ path: "/tmp/compare.png" });
await click("Close");
await click("Clear comparison");
await click("Edappally Metro");
await click("Notify me");
await p.getByText("Alert on").waitFor();
await click("Save ride");
await click("Saved · 1");
await p.getByLabel("Remove saved ride").waitFor();
await click("View details");
await click("Add seat");
await p.getByText("Request 2 seats · ₹80").waitFor();
await p.screenshot({ path: "/tmp/trip.png" });
await click("Remove seat");
await click("Request 1 seat");
await click("Demo · Switch");
await p.locator("article .link").first().click();
await click("Approve");
await p.getByText("1 seat · Confirmed").waitFor();
await click("Trip chat");
await p.getByLabel("Message", { exact: true }).fill("Meet at the main gate");
await click("Send message");
await p.getByText("Meet at the main gate").waitFor();
await p.reload();
await click("Profile");
await click("Aditya");
await p.locator("article .link").first().click();
await p.getByText("Confirmed · 1 seat · ₹40").waitFor();
const download = p.waitForEvent("download");
await click("Add to calendar");
if (!(await download).suggestedFilename().endsWith(".ics"))
  throw Error("Calendar failed");
await click("Trip chat");
await p.getByText("Meet at the main gate").waitFor();
await click("Close");
await click("Offer a ride");
const modal = p.getByRole("dialog");
await modal.locator('[aria-label="to"]').selectOption("Kaloor");
await modal.locator("[name=time]").fill("20:30");
await modal.locator("[name=car]").fill("Mini");
await modal.locator("[name=note]").fill("Main gate");
await click("Publish ride");
await modal.getByText("Main gate").waitFor();
const url = "http://localhost:5210/api/demo";
const s = await (await fetch(url)).json();
const statuses = await Promise.all(
  [2, 3].map(async (user) => {
    const body = structuredClone(s);
    body.data.requests.push({ ride: 16, user, count: 1, status: "Confirmed" });
    return (
      await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
    ).status;
  }),
);
if (statuses.sort().join() != "200,409") throw Error("concurrent write failed");
console.log("Passed booking, approval, reload, offer and concurrent updates");
await browser.close();
await server.close();
