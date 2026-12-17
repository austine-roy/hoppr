import { createServer } from "vite";
import { chromium } from "playwright";
process.env.HOPPR_DB = ":memory:";
const server = await createServer({
  mode: "offline",
  server: { host: "127.0.0.1", port: 5215, strictPort: true },
});
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(5000);
  await p.goto("http://127.0.0.1:5215");
  await p.getByText("Sign up", { exact: true }).click();
  const fill = (name, value) => p.locator('[name="' + name + '"]').fill(value);
  await fill("email", "local@rajagiri.edu.in");
  await p.getByText("Generate test code").click();
  await fill("code", await p.locator(".localNote strong").innerText());
  await fill("name", "Test Rider");
  await fill("dept", "IT");
  await fill("password", "testing-only-123");
  await p.getByText("Verify & create account").click();
  await p.getByText("Available rides").waitFor();
  await p.reload();
  await p.getByText("Available rides").waitFor();
  console.log("Local test code, sign-up and session passed");
} finally {
  await browser.close();
  await server.close();
}
