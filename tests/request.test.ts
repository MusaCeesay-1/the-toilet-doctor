import { expect, it } from "vitest";
import { requestUrl } from "../src/request";
const base = "https://wa.me/220877000451?text=Repair%20help";
it("preserves the service and encodes user details as message text", () => {
  const url = new URL(requestUrl(base, "  Bijilo ", "Tap & pipe #1? + 50%"));
  expect(url.searchParams.get("text")).toBe(
    "Repair help\nArea: Bijilo\nTap & pipe #1? + 50%",
  );
  expect(url.pathname).toBe("/220877000451");
});
it("keeps an untouched draft unchanged", () =>
  expect(requestUrl(base, " ", "")).toBe(base));
it("supports a general request on the second line", () => {
  const url = new URL(requestUrl("https://wa.me/220833998241", "", "Fix tap"));
  expect(url.pathname).toBe("/220833998241");
  expect(url.searchParams.get("text")).toBe(
    "Hello, I need help with plumbing.\nFix tap",
  );
});

it("adds timing without requiring area or details", () => {
  expect(
    new URL(requestUrl(base, "", "", "Today")).searchParams.get("text"),
  ).toBe("Repair help\nPreferred timing: Today");
});
