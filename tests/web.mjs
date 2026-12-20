import { preview } from "vite";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const server = await preview({ preview: { port: 0 } });
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
  });
  const page = await browser.newPage({ hasTouch: true });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error));
  page.on("response", (response) => {
    if (response.status() >= 400) errors.push(response.url());
  });
  await page.route("**/rest/v1/booking_requests", async (route) => {
    const body = route.request().postDataJSON();
    assert.equal(body.service, "Boreholes");
    assert.equal(body.phone, "0000000");
    assert.equal(body.status, undefined);
    await route.fulfill({
      status: 201,
      headers: { "access-control-allow-origin": "*" },
      body: "",
    });
  });
  const base = server.resolvedUrls.local[0];
  async function checkEmail() {
    const email = page.locator('#contact a[href^="mailto:"]');
    assert.equal(await email.innerText(), "info@toiletdoctorgambia.com");
    assert.equal(await email.getAttribute("href"), "mailto:info@toiletdoctorgambia.com");
  }
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 740 });
    await page.goto(base);
    await checkEmail();
    await page.locator("[data-booking]").click();
    const booking = page.locator(".booking");
    await booking.locator("select").selectOption({ label: "Boreholes" });
    await booking.locator("[name=customer]").fill("Test");
    await booking.locator("[name=phone]").fill("0000000");
    await booking.locator("[name=area]").fill("Test area");
    await booking
      .locator("[name=date]")
      .fill(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
    assert.ok(
      await page
        .locator("dialog")
        .evaluate((d) => d.scrollWidth <= d.clientWidth),
    );
    await booking.locator("[type=submit]").click();
    await page.locator(".receipt").waitFor();
    await page.getByText("Done", { exact: true }).click();
    const link = page.locator(".whatsapp-continue");
    await page.getByLabel("Next service").click();
    assert.match(
      await page.locator(".carousel span").innerText(),
      /Installation/,
    );
    if (width === 390) {
      const touch = await page.context().newCDPSession(page);
      const box = await page.locator(".visual").boundingBox();
      for (const [type, x] of [
        ["touchStart", 280],
        ["touchMove", 150],
        ["touchEnd", 0],
      ]) {
        await touch.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: x ? [{ x, y: Math.round(box.y + 65) }] : [],
        });
      }
      await touch.detach();
      await page
        .locator(".carousel span")
        .filter({ hasText: "General plumbing" })
        .waitFor();
    }
    await page.locator(".hero-actions .button-accent").click();
    assert.equal(
      await page
        .locator(".job-fields select")
        .first()
        .locator("option:checked")
        .innerText(),
      width === 390 ? "General plumbing" : "Installation",
    );
    await page.keyboard.press("Escape");
    await page.locator(".request").first().click();
    const service = page.locator(".job-fields select").first();
    assert.equal(
      await service.locator("option:checked").innerText(),
      "Repairs",
    );
    await page.locator(".job-fields input").fill("Bijilo");
    await page.locator(".job-fields textarea").fill("Leaking tap & pipe");
    let draft = new URL(await link.getAttribute("href"));
    assert.match(
      draft.searchParams.get("text"),
      /plumbing repair\.\nArea: Bijilo\nLeaking tap & pipe/,
    );
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
    assert.ok(
      await page
        .locator("dialog")
        .evaluate((d) => d.scrollWidth <= d.clientWidth),
    );
    await page.keyboard.press("Escape");
    await page.locator("#contact [data-whatsapp-number]").last().click();
    assert.equal(await page.locator(".job-fields textarea").inputValue(), "");
    await service.selectOption({ label: "Swimming pools" });
    await page
      .getByLabel("Preferred timing")
      .selectOption({ label: "This week" });
    await page.locator(".draft summary").click();
    const changed = new URL(await link.getAttribute("href"));
    assert.equal(changed.pathname, "/220833998241");
    const message = changed.searchParams.get("text");
    assert.match(
      message,
      /swimming pool plumbing.*\nPreferred timing: This week/,
    );
    assert.equal(await page.locator(".draft p").innerText(), message);
    await page.keyboard.press("Escape");
    await page.locator(".faq summary").first().click();
    assert.ok(await page.locator(".faq details p").first().isVisible());
    if (width <= 390) {
      await page.locator(".faq").evaluate((el) => el.scrollIntoView());
      await page.locator(".quick-contact").waitFor();
      await page.locator(".quick-contact [data-whatsapp-number]").click();
      assert.equal(
        await service.locator("option:checked").innerText(),
        "Not sure yet",
      );
      await page.keyboard.press("Escape");
    }
    await page.locator('.site-nav [href="tranquil-wifi.html"]').click();
    await page.waitForURL("**/tranquil-wifi.html");
    await checkEmail();
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
    for (const period of ["24 hours", "7 days", "1 month"]) {
      await page.getByLabel("Ask about " + period + " on WhatsApp").click();
      await page.locator("dialog[open]").waitFor();
      assert.equal(await page.locator(".job-fields").count(), 0);
      assert.ok(
        new URL(await link.getAttribute("href")).searchParams
          .get("text")
          .includes(period),
      );
      await page.keyboard.press("Escape");
    }
  }
  assert.deepEqual(errors, []);
  console.log("Plumbing and WiFi browser checks passed.");
} finally {
  await browser?.close();
  await server.close();
}
