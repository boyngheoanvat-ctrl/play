import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { testDemo } from "./demo.mjs";

const local = process.argv.includes("--local");
const target = new URL(local ? "https://eri.test/" :
  process.env.TARGET_URL || "https://eri-play-together-45bbb9.pages.dev/");
if (!["http:", "https:"].includes(target.protocol) || target.username || target.password || target.search) {
  throw new Error("TARGET_URL cần là địa chỉ web Eri, không chứa thông tin đăng nhập hoặc tham số.");
}
target.hash = "tongquan";
const portal = "https://account.id.zing.vn/login?gameID=ptg";
const nickname = "Eri Kiểm Thử";

async function routeApp(route) {
  const req = route.request();
  const url = new URL(req.url());
  // Simulate the new tab without connecting to the identity provider.
  if (url.href === portal) return route.fulfill({ contentType: "text/plain", body: "Zing ID (test)" });
  if (url.origin !== target.origin || req.method() !== "GET" ||
      !["document", "script", "stylesheet"].includes(req.resourceType())) {
    return route.abort();
  }
  if (!local) return route.continue();

  // Serve the checked-out app from disk. No web server or network needed.
  const path = url.pathname === "/" ? "/index.html" : url.pathname;
  if (!/^\/[a-z0-9-]+\.(html|css|js)$/.test(path)) return route.abort();
  return route.fulfill({ path: fileURLToPath(new URL(".." + path, import.meta.url)) });
}

async function testProfile(browser) {
  let storageState;
  for (const resume of [false, true]) {
    const context = await browser.newContext({ storageState, serviceWorkers: "block" });
    try {
      await context.route("**/*", routeApp);
      context.setDefaultTimeout(15000);
      const page = await context.newPage();
      const response = await page.goto(target.href, { waitUntil: "domcontentloaded" });
      assert.ok(response?.ok(), `Không mở được trang Eri (HTTP ${response?.status()}).`);
      assert.equal(new URL(page.url()).origin, target.origin);
      const home = page.locator('[data-page="tongquan"]');
      const name = home.locator(".profileName");
      if (!resume) {
        const link = home.locator("a[data-portal]");
        assert.equal(await link.getAttribute("href"), portal);
        const [tab] = await Promise.all([page.waitForEvent("popup"), link.click()]);
        await tab.waitForURL(portal);
        await tab.close();
        const dialog = page.locator("#profileDialog");
        await dialog.locator("#profileNick").fill(nickname);
        await dialog.locator("#saveProfile").click();
        await dialog.waitFor({ state: "hidden" });
      }
      await home.locator(".profileLine.hasProfile").waitFor();
      assert.equal(await name.innerText(), nickname);
      assert.equal(await home.locator("#sTotal").innerText(), "1");

      const current = new URL(page.url());
      const location = current.origin + current.pathname;
      if (!resume) {
        console.log("Trang sau khi lưu hồ sơ", location, "·", await page.title());
        // Eri stores the selected name in localStorage and the list in IndexedDB.
        const state = await context.storageState({ indexedDB: true });
        const app = state.origins.find(o => o.origin === target.origin);
        assert.ok(app, "Không tìm thấy dữ liệu hồ sơ Eri.");
        storageState = { cookies: [], origins: [{
          origin: app.origin,
          localStorage: app.localStorage.filter(item =>
            ["eriActiveProfile", "ptg:records:v1"].includes(item.name)),
          indexedDB: app.indexedDB?.filter(db => db.name === "zgwenTools"),
        }] };
      } else {
        console.log("✓ Đã khôi phục đúng biệt danh và danh sách có một hồ sơ tại", location);
      }
    } finally {
      await context.close();
    }
  }
}

const browser = await chromium.launch({
  headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
});
try {
  await testDemo(browser);
  await testProfile(browser);
} finally {
  await browser.close();
}
