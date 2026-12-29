import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

// The entire form and its response live inside Playwright, on a reserved test domain.
const url = "https://login-sim.test/";
const demoUser = "tai_khoan_test";
const demoPass = "mat_khau_test";
const form = `<!doctype html><meta charset="utf-8"><title>Đăng nhập mẫu</title>
  <form method="post">
    <input name="username" required>
    <input name="password" type="password" required>
    <button type="submit">Đăng nhập mẫu</button>
  </form>`;
const success = '<main id="signed-in">Đã đăng nhập mẫu</main>';

async function demoRoute(route) {
  const request = route.request();
  if (request.url() !== url) return route.abort();
  const html = { contentType: "text/html; charset=utf-8" };
  if (request.method() === "POST") {
    const data = new URLSearchParams(request.postData());
    if (data.get("username") !== demoUser || data.get("password") !== demoPass) {
      return route.fulfill({ ...html, status: 401, body: "Sai dữ liệu mẫu" });
    }
    return route.fulfill({
      ...html, body: success,
      headers: { "Set-Cookie": "demo=ok; Path=/; Secure; HttpOnly; SameSite=Lax" },
    });
  }
  const signedIn = (await request.headerValue("cookie")) === "demo=ok";
  return route.fulfill({ ...html, body: signedIn ? success : form });
}

export async function testDemo(browser) {
  const { TEST_USER, TEST_PASS } = process.env;
  if ((TEST_USER !== undefined || TEST_PASS !== undefined) &&
      (TEST_USER !== demoUser || TEST_PASS !== demoPass)) {
    throw new Error("Chỉ dùng cặp dữ liệu mẫu trong README hoặc bỏ cả TEST_USER và TEST_PASS.");
  }

  const dir = await mkdtemp(join(tmpdir(), "eri-login-sim-"));
  const session = join(dir, "session.json");
  try {
    for (const resume of [false, true]) {
      const context = await browser.newContext({
        serviceWorkers: "block", storageState: resume ? session : undefined,
      });
      try {
        await context.route("**/*", demoRoute);
        const page = await context.newPage();
        page.setDefaultTimeout(15000);
        await page.goto(url, { waitUntil: "domcontentloaded" });
        if (!resume) {
          await page.locator('input[name="username"]').fill(TEST_USER ?? demoUser);
          await page.locator('input[type="password"]').fill(TEST_PASS ?? demoPass);
          await page.locator('button[type="submit"]').click();
        }
        await page.locator("#signed-in").waitFor();
        assert.equal(await page.locator("form").count(), 0);
        if (!resume) await context.storageState({ path: session });
      } finally {
        await context.close();
      }
    }
    console.log("✓ Đã mở lại phiên mẫu mà không cần nhập lại mật khẩu.");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
