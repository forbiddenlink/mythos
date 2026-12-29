#!/usr/bin/env node
// Rough-use walk: uses the app like a person in a hurry, at 1280 and 390 wide.
//   node walk.mjs [desktop|phone]   (default: both). Run `app.mjs start` first.
// Counts come from localStorage, where the app keeps them. A step that throws is STUCK, never a pass.
// Writes rough-*.png and rough-walk.json to the evidence folder. Open the screenshots and look.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { EVIDENCE } from "./app.mjs";
import {
  KEYS,
  aim,
  chromium,
  data,
  newContext,
  open,
  saved,
  settle,
  shot,
} from "./session.mjs";

const SIZES = {
  desktop: { width: 1280, height: 800 },
  phone: { width: 390, height: 844 },
};
const button = (page, name) => page.getByRole("button", { name, exact: true });
const bookmarks = async (page) =>
  ((await saved(page, KEYS.bookmarks)) ?? [])
    .map((b) => `${b.type}:${b.id}`)
    .sort();
const heart = (page, type) =>
  page
    .getByRole("button", {
      name: new RegExp(`^(Add ${type} to|Remove ${type} from) bookmarks$`),
    })
    .first();

// Each group has its own browser context, so groups cannot affect each other and run together.
const groups = {
  async save({ tab, step }) {
    const one = await tab();
    await step("double-click the heart", "never two records", one, async () => {
      await open(one, "/deities/odin");
      await heart(one, "deity").dblclick();
      await one.waitForTimeout(800);
      const stored = await bookmarks(one);
      const pressed = await heart(one, "deity").getAttribute("aria-pressed");
      const agrees = (pressed === "true") === (stored.length === 1);
      return { ok: stored.length <= 1 && agrees, saw: { stored, pressed } };
    });
    await step("save, reload, leave, Back", "still saved", one, async () => {
      if ((await bookmarks(one)).length === 0) await heart(one, "deity").click();
      await one.reload();
      await open(one, "/deities/odin");
      const reloaded = await heart(one, "deity").getAttribute("aria-pressed");
      await open(one, "/quiz");
      await one.goBack();
      await heart(one, "deity").waitFor();
      await one.waitForTimeout(800);
      const back = await heart(one, "deity").getAttribute("aria-pressed");
      return {
        ok: reloaded === "true" && back === "true",
        saw: { reloaded, back, stored: await bookmarks(one) },
      };
    });
    await step("save note fits the screen", "whole note visible", one, async () => {
      await open(one, "/deities/thor");
      await heart(one, "deity").click();
      const note = one.getByText("Saved to Bookmarks", { exact: true });
      await note.waitFor();
      const { x, width } = await note.boundingBox();
      const screen = one.viewportSize().width;
      const stored = await bookmarks(one);
      // Take it off again, so the next step counts only its own saves.
      await heart(one, "deity").click();
      await one.waitForTimeout(500);
      return {
        ok: x >= 0 && x + width <= screen,
        saw: { x: Math.round(x), width: Math.round(width), screen, stored },
      };
    });
    const two = await tab();
    await step("save in two open tabs", "both kept, both listed", one, async () => {
      await open(two, "/stories/titanomachy");
      await open(one, "/deities/zeus");
      await heart(two, "story").click();
      await two.waitForTimeout(500);
      await heart(one, "deity").click();
      await one.waitForTimeout(500);
      const stored = await bookmarks(one);
      const lists = [];
      for (const page of [one, two]) {
        await open(page, "/bookmarks");
        await page.locator("main a[href='/deities/zeus']").first().waitFor();
        for (const href of [
          "/deities/odin",
          "/deities/zeus",
          "/stories/titanomachy",
        ])
          lists.push(await page.locator(`main a[href='${href}']`).count());
      }
      return {
        ok: stored.length === 3 && lists.every((n) => n > 0),
        saw: { stored, lists },
      };
    });
  },

  async map({ tab, step }) {
    const page = await tab();
    const guesses = async () =>
      (await saved(page, KEYS.mythMap))?.guesses ?? [];
    const canvas = page.getByRole("application", {
      name: "World map without labels",
    });
    await step("double-click Confirm", "one guess, answer stays", page, async () => {
      await open(page, "/games/myth-map");
      await canvas.waitFor();
      await page.waitForTimeout(1000);
      await canvas.click({ position: { x: 100, y: 100 } });
      await button(page, "Confirm guess").dblclick();
      await page.waitForTimeout(800);
      const stored = (await guesses()).length;
      const answer = await page.getByText(/^\d+ points\.$/).count();
      return { ok: stored === 1 && answer === 1, saw: { stored, answer } };
    });
    await step("reload mid-round", "still on place 2", page, async () => {
      await page.reload();
      await page.getByText("Place 2 of 3").waitFor();
      const stored = (await guesses()).length;
      return { ok: stored === 1, saw: { stored } };
    });
  },

  async mapzoom({ tab, step, size }) {
    const page = await tab();
    const world = page.getByRole("application", {
      name: "World map without labels",
    });
    // Longitude between two clicks, from the map's own "Pin at" announcement.
    const span = async () => {
      const { width } = await world.boundingBox();
      const read = [];
      for (const x of [0.25, 0.75]) {
        await world.click({ position: { x: width * x, y: 100 } });
        await page.waitForTimeout(300);
        const text = await page.getByText(/^Pin at /).innerText();
        const [, degrees, side] = text.match(/(\d+)° (east|west)/);
        read.push(side === "east" ? +degrees : -degrees);
      }
      return read[1] - read[0];
    };
    await step("Next place at once", "the whole world again", page, async () => {
      await open(page, "/games/myth-map");
      await world.waitFor();
      await page.waitForTimeout(1000);
      const before = await span();
      // Guess on today's first place, so the answer view is zoomed far in.
      const name = (await page.locator("main h2").first().innerText()).trim();
      await aim(page, world, data("locations").find((p) => p.name === name));
      await button(page, "Confirm guess").click();
      await button(page, "Next place").click();
      await page.waitForTimeout(3000);
      const after = await span();
      await shot(page, `rough-${size}-next-place-at-once-map`);
      return { ok: after > before * 0.9, saw: { before, after } };
    });
  },

  async quiz({ tab, step }) {
    const page = await tab();
    const score = page.locator("output[aria-label^='Current score']");
    const answers = page
      .getByRole("group", { name: "Select your answer" })
      .getByRole("button");
    await step("double-click an answer", "counted once at most", page, async () => {
      await open(page, "/quiz");
      await answers.first().dblclick();
      await page.getByRole("button", { name: "Next Question" }).waitFor();
      const points = Number(await score.innerText());
      const question = await page.getByText(/^Question \d of 5$/).innerText();
      return {
        // The label is upper-cased by CSS, so compare without case.
        ok: points <= 1 && question.toLowerCase() === "question 1 of 5",
        saw: { points, question },
      };
    });
    await step("leave the quiz half done", "no score saved", page, async () => {
      await open(page, "/progress");
      const progress = await saved(page, KEYS.progress);
      const scores = progress?.quizScores ?? {};
      return { ok: Object.keys(scores).length === 0, saw: { scores } };
    });
  },

  async review({ tab, step }) {
    const page = await tab();
    await step("double-click a rating", "one review, one card on", page, async () => {
      await open(page, "/deities/anubis");
      await settle(
        () => saved(page, KEYS.progress),
        (p) => p?.deitiesViewed?.includes("anubis"),
      );
      await open(page, "/review");
      await page.getByRole("button", { name: /start/i }).first().click();
      await button(page, "Reveal Answer").click();
      await page.getByRole("button", { name: /^Good/ }).dblclick();
      await page.waitForTimeout(1200);
      const state = await saved(page, KEYS.review);
      const reviews = Object.values(state.cards).map((card) => card.reviews);
      const total = state.stats.totalReviewed;
      return {
        ok: total === 1 && Math.max(...reviews) === 1,
        saw: { total, reviews },
      };
    });
  },

  async damaged({ tab, step }) {
    const page = await tab();
    await step("damaged saved data", "pages still work", page, async () => {
      await open(page, "/");
      await page.evaluate((keys) => {
        for (const key of keys) localStorage.setItem(key, "{not json");
      }, Object.values(KEYS));
      const saw = {};
      let ok = true;
      for (const path of ["/progress", "/bookmarks", "/review", "/games/myth-map"]) {
        await open(page, path);
        await page.waitForTimeout(600);
        const crashed = await page
          .getByText(/something went wrong|application error/i)
          .count();
        const title = await page.locator("h1").first().innerText();
        saw[path] = { title, crashed };
        ok &&= crashed === 0 && title.length > 0;
      }
      return { ok, saw };
    });
    await step("search for symbols", "a message, no crash", page, async () => {
      await open(page, "/");
      await page.keyboard.press("Control+k");
      await page
        .getByPlaceholder(/^Search deities/)
        .fill("<img src=x> (*[?\\");
      const message = page.getByText(/^No results found/).first();
      await message.waitFor();
      return { ok: true, saw: await message.innerText() };
    });
  },

  async screens({ tab, step, size }) {
    const page = await tab();
    // Each path waits for content that only appears once that screen has loaded.
    const screens = [
      ["home", "/", "main h1"],
      ["quiz", "/quiz", "#quiz-question"],
      ["quick-quiz", "/quiz/quick", "text=High Score:"],
      ["story", "/stories/titanomachy", "#story-narrative"],
      ["deity", "/deities/anubis", "main h1"],
      ["bookmarks", "/bookmarks", "main h1"],
      ["progress", "/progress", "[role=progressbar]"],
      ["review", "/review", "main button"],
      ["myth-map", "/games/myth-map", "[role=application]"],
    ];
    for (const [name, path, ready] of screens) {
      await step(`screen ${name}`, "no junk, no sideways scroll", page, async () => {
        await open(page, path);
        await page.locator(ready).first().waitFor({ state: "attached" });
        await page.waitForTimeout(1500);
        await shot(page, `rough-${size}-screen-${name}`);
        const saw = await page.evaluate(() => ({
          junk:
            document.body.innerText.match(/\bNaN\b|\bundefined\b|Invalid Date/g) ??
            [],
          extra:
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        }));
        return { ok: saw.junk.length === 0 && saw.extra <= 1, saw };
      });
    }
  },
};

const sizes = process.argv[2] ? [process.argv[2]] : Object.keys(SIZES);
if (!sizes.every((size) => SIZES[size]))
  throw new Error("Usage: walk.mjs [desktop|phone]");
const browser = await chromium.launch();
const results = [];

async function run(size, name, group) {
  const context = await newContext(browser, SIZES[size]);
  const errors = [];
  const tab = async () => {
    const page = await context.newPage();
    page.on("pageerror", (error) => errors.push(error.message.slice(0, 200)));
    return page;
  };
  const step = async (title, expected, page, fn) => {
    let result;
    try {
      result = await fn();
    } catch (error) {
      const text = error.message.replace(/\s+/g, " ").slice(0, 300);
      result = { ok: false, saw: `STUCK: ${text}` };
    }
    if (errors.length) {
      result = { ok: false, saw: { saw: result.saw, errors: [...errors] } };
      errors.length = 0;
    }
    const slug = title.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    if (!title.startsWith("screen "))
      await shot(page, `rough-${size}-${slug}`).catch(() => {});
    results.push({ size, group: name, title, expected, ...result });
  };
  await group({ tab, step, size });
  await context.close();
}

await Promise.all(
  sizes.flatMap((size) =>
    Object.entries(groups).map(([name, group]) => run(size, name, group)),
  ),
);
await browser.close();
writeFileSync(
  join(EVIDENCE, "rough-walk.json"),
  JSON.stringify(results, null, 2),
);
results.sort((a, b) => `${a.size}${a.group}`.localeCompare(`${b.size}${b.group}`));
for (const r of results) {
  console.log(`${r.ok ? "PASS" : "FAIL"} ${r.size} ${r.title}`);
  if (!r.ok)
    console.log(`     expected ${r.expected}; saw ${JSON.stringify(r.saw)}`);
}
const failed = results.filter((r) => !r.ok).length;
console.log(`walk: ${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
