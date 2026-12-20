import { preview } from "vite";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const server = await preview({ preview: { port: 0 } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 780 } });
  page.setDefaultTimeout(15000);
  page.on("pageerror", (err) => console.error(err.message));
  let staff = false;
  let rejectLogin = true;
  let activating = false;
  const row = {
    id: "12345678-1000-4010-8420-816354abcde0",
    service: "Repairs",
    phone: "0000000",
    customer_name: "Test",
    status: "pending",
    preferred_date: "2035-01-05",
    details: "<b>tap</b>",
    area: "Test area",
    customer_email: "test@example.invalid",
  };
  await page.route("https://*.supabase.co/**", async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    let json = {};
    let status = 200;
    if (path.endsWith("/activate-staff")) {
      assert.equal(req.postDataJSON().code, "a".repeat(64));
      status = activating ? 201 : 403;
    }
    if (path.endsWith("/token") && rejectLogin) {
      return route.fulfill({
        status: 400,
        json: { code: "invalid_credentials" },
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    }
    if (path.endsWith("/token"))
      json = { access_token: "test", expires_in: 3600 };
    if (path.endsWith("/is_booking_staff")) json = staff;
    if (path.endsWith("/booking_requests")) {
      assert.equal(staff, true);
      if (req.method() === "PATCH") {
        assert.equal(req.postDataJSON().confirmed_at, "2035-01-05T10:00:00Z");
        Object.assign(row, req.postDataJSON());
      }
      json = [row];
    }
    await route.fulfill({
      status,
      json,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  });
  await page.goto(server.resolvedUrls.local[0] + "staff.html");
  async function login() {
    await page.locator("[name=email]").fill("test@example.invalid");
    await page.locator("[name=password]").fill("fictional password");
    await page.locator("#login button").click();
  }
  await login();
  await page
    .locator("#message")
    .filter({ hasText: "Sign-in failed" })
    .waitFor();
  assert.doesNotMatch(await page.locator("#message").innerText(), /visit time/);
  await page.goto(
    server.resolvedUrls.local[0] +
      "staff.html?test=1#activate=" +
      "a".repeat(64),
  );
  await page.getByText("Set your password", { exact: true }).waitFor();
  assert.ok(!page.url().includes("#activate"));
  await login();
  await page
    .locator("#message")
    .filter({ hasText: "received this invitation" })
    .waitFor();
  activating = true;
  await login();
  await page
    .locator("#message")
    .filter({ hasText: "Account activated" })
    .waitFor();
  assert.equal(await page.locator("[name=password]").inputValue(), "");
  rejectLogin = false;
  await login();
  await page
    .locator("#message")
    .filter({ hasText: "no staff access" })
    .waitFor();
  staff = true;
  await login();
  await page.locator("article").waitFor();
  assert.equal(await page.locator(".notes").innerText(), "<b>tap</b>");
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 320);
  page.on("dialog", (d) => d.accept());
  await page.locator(".schedule button").click();
  await page.locator("#counts").filter({ hasText: "1 confirmed" }).waitFor();
  await page.locator("#filter").selectOption("confirmed");
  assert.match(await page.locator(".when").innerText(), /10:00 GMT/);
  assert.match(
    await page.getByText("Draft email confirmation").getAttribute("href"),
    /^mailto:test@example.invalid/,
  );
  await page.locator("#logout").click();
  assert.equal(await page.locator("article").count(), 0);
  console.log("Staff checks passed");
} finally {
  await browser.close();
  await server.close();
}
