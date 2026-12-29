// Browser helpers. The app keeps a reader's data in localStorage, so that is the store to check.
// Expected values come from the JSON catalog in apps/web/src/data, never from app code.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { BASE, EVIDENCE, WEB } from "./app.mjs";

export const { chromium } = createRequire(join(WEB, "package.json"))(
  "@playwright/test",
);

export const data = (name) =>
  JSON.parse(readFileSync(join(WEB, "src/data", `${name}.json`), "utf8"));

export const KEYS = {
  bookmarks: "mythos-atlas-bookmarks",
  progress: "mythos-atlas-progress",
  review: "mythos-atlas-review",
  mythMap: "mythos-atlas-myth-map",
};

export async function newContext(browser, size = { width: 1280, height: 900 }) {
  const context = await browser.newContext({ baseURL: BASE, viewport: size });
  context.setDefaultTimeout(30000);
  context.setDefaultNavigationTimeout(120000);
  await context.addInitScript(() => {
    // Turn analytics down the way a visitor would, so the banner does not cover controls.
    localStorage.setItem("mythos-cookie-consent", "rejected");
    // The Next.js dev badge covers buttons and does not exist in production.
    addEventListener("DOMContentLoaded", () => {
      const css = document.createElement("style");
      css.textContent = "nextjs-portal { display: none }";
      document.head.append(css);
    });
  });
  return context;
}

/** What the app has saved under one localStorage key. */
export const saved = (page, key) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "null"), key);

/** Opens a route and waits until React is running: the theme button renders only on the client. */
export async function open(page, path) {
  await page.goto(path);
  await page
    .getByRole("button", { name: /Switch to (light|dark) mode/ })
    .first()
    .waitFor({ state: "attached" });
  await page.waitForLoadState("networkidle").catch(() => {});
}

/** Waits until `read` returns something `good` accepts, then returns the last value seen. */
export async function settle(read, good, ms = 10000) {
  const end = Date.now() + ms;
  let value = await read();
  while (!good(value) && Date.now() < end) {
    await new Promise((done) => setTimeout(done, 200));
    value = await read();
  }
  return value;
}

export const shot = (page, name, fullPage = false) =>
  page.screenshot({ path: join(EVIDENCE, `${name}.png`), fullPage });

export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Clicks the Myth Map at a latitude and longitude. The map is Web Mercator, so two probe
 * clicks, read back from its own "Pin at" announcement, give the screen position of any point.
 */
export async function aim(page, map, { latitude, longitude }) {
  const box = await map.boundingBox();
  const status = page.getByText(/^Pin at /);
  const merc = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
  const read = async () => ((await status.count()) ? status.innerText() : "");
  const probe = async (x, y) => {
    const before = await read();
    await map.click({ position: { x, y } });
    const text = await settle(read, (t) => t !== before);
    const [, lat, ns, lng, ew] = text.match(
      /(\d+)° (north|south), (\d+)° (east|west)/,
    );
    return {
      x,
      y,
      lat: merc(ns === "north" ? +lat : -lat),
      lng: ew === "east" ? +lng : -lng,
    };
  };
  const a = await probe(box.width * 0.25, box.height * 0.3);
  const b = await probe(box.width * 0.75, box.height * 0.7);
  const x = a.x + ((longitude - a.lng) * (b.x - a.x)) / (b.lng - a.lng);
  const y = a.y + ((merc(latitude) - a.lat) * (b.y - a.y)) / (b.lat - a.lat);
  await map.click({ position: { x, y } });
}
