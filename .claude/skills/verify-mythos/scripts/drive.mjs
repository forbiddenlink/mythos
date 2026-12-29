#!/usr/bin/env node
// Drives each feature in a real browser and compares the result with the JSON catalog.
//   node drive.mjs [word]   Run `app.mjs start` first. Exits 1 if any check fails.
// A word runs only the checks whose name contains it.
// Each check has its own browser profile, so checks run together and leave nothing behind.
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
  same,
  saved,
  settle,
  shot,
} from "./session.mjs";

const deities = data("deities");
const stories = data("stories");
const fold = (text) => text.trim().toLowerCase();
const has = (list, value) => (list ?? []).some((x) => fold(x) === fold(value));
const byId = (list, id) => list.find((x) => x.id === id);
const button = (page, name) => page.getByRole("button", { name, exact: true });
const heading = (page) => page.getByRole("heading", { level: 1 });

/** The local calendar day, `days` from now, as YYYY-MM-DD. */
function day(days = 0) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toLocaleDateString("sv-SE");
}

// ---- quiz answer keys, built from the catalog only ----

/** The names that truthfully answer a mythology quiz question. */
function truths(question, imageUrl) {
  if (imageUrl) {
    const catalog = ["deities", "creatures", "artifacts", "locations"].flatMap(
      data,
    );
    return catalog.filter((x) => x.imageUrl === imageUrl).map((x) => x.name);
  }
  let match = question.match(/^Who is the (parent|sibling|spouse) of (.+)\?$/);
  if (match) {
    const [, kind, name] = match;
    const targets = deities.filter((d) => d.name === name).map((d) => d.id);
    return data("relationships")
      .filter((r) => r.relationshipType === `${kind}_of`)
      .flatMap((r) => [
        ...(targets.includes(r.toDeityId) ? [r.fromDeityId] : []),
        // Sibling and spouse run both ways.
        ...(kind !== "parent" && targets.includes(r.fromDeityId)
          ? [r.toDeityId]
          : []),
      ])
      .map((id) => byId(deities, id)?.name);
  }
  match = question.match(/^Which deity is (associated with|symbolized by) (.+)\?$/);
  if (!match) throw new Error(`Unknown question: ${question}`);
  const field = match[1] === "associated with" ? "domain" : "symbols";
  return deities.filter((d) => has(d[field], match[2])).map((d) => d.name);
}

const checks = {
  "search: a name, another name and a story lead to the right page": async (
    page,
  ) => {
    const saw = {};
    const search = async (term) => {
      await page.keyboard.press("Control+k");
      const input = page.getByPlaceholder(/^Search deities/);
      await input.fill(term);
      await page.getByText(/^\d+ results$|^No results found/).first().waitFor();
      await page.waitForTimeout(400);
    };
    // Only one deity may carry this alternate name, or the check proves nothing.
    const [byAlias, ...others] = deities.filter((d) =>
      has(d.alternateNames, "Anpu"),
    );
    const story = byId(stories, "death-of-baldur");
    await open(page, "/");
    let ok = others.length === 0;
    for (const [term, path, title] of [
      ["Odin", `/deities/${byId(deities, "odin").slug}`, "Odin"],
      ["Anpu", `/deities/${byAlias.slug}`, byAlias.name],
      [story.title, `/stories/${story.slug}`, story.title],
    ]) {
      await search(term);
      await page.keyboard.press("Enter");
      await page.waitForURL(`**${path}`).catch(() => {});
      await heading(page).filter({ hasText: title }).waitFor().catch(() => {});
      saw[term] = new URL(page.url()).pathname;
      ok &&= saw[term] === path;
    }
    await search("zzqxv");
    saw.nonsense = await page.getByText(/^No results found/).first().innerText();
    return { ok: ok && saw.nonsense.includes("zzqxv"), saw };
  },

  "quick quiz: score and best score match the answers given": async (page) => {
    await page.clock.install();
    await open(page, "/quiz/quick");
    await button(page, "Start Quiz").click();
    const question = page.locator("#quick-quiz-question");
    const options = page.getByRole("group").getByRole("button");
    // Four right and two wrong, judged by the catalog's own domains.
    const plan = [true, false, true, true, false, true];
    const verdicts = [];
    let right = 0;
    for (const [i, correct] of plan.entries()) {
      await options.and(page.locator(":enabled")).first().waitFor();
      const text = await question.innerText();
      const domain = text.match(/“(.+)”/)[1];
      const names = (await options.allInnerTexts()).map((x) => x.trim());
      const good = names.filter((name) =>
        deities.some((d) => d.name.trim() === name && has(d.domain, domain)),
      );
      if (good.length !== 1) return { ok: false, saw: { text, names, good } };
      const pick = correct ? good[0] : names.find((n) => n !== good[0]);
      await options.filter({ hasText: pick }).first().click();
      const status = page.getByText(/^(Correct|Not quite)\./);
      const said = await status.innerText();
      verdicts.push(said.startsWith("Correct.") === correct);
      if (correct) right++;
      if (i === 0) await shot(page, "drive-quick-quiz-question");
      await status.waitFor({ state: "hidden" }).catch(() => {});
    }
    await page.clock.fastForward("01:05");
    await page.getByRole("heading", { name: "Time's Up!" }).or(page.getByText("Time's Up!")).first().waitFor();
    const shown = Number(
      await page.getByText("correct answers").locator("..").locator("div").first().innerText(),
    );
    const progress = await settle(
      () => saved(page, KEYS.progress),
      (p) => p?.quickQuizHighScore === right,
    );
    const saw = {
      expected: right,
      shown,
      savedBest: progress?.quickQuizHighScore,
      verdictsAgree: verdicts.every(Boolean),
    };
    return {
      ok: saw.verdictsAgree && shown === right && saw.savedBest === right,
      saw,
    };
  },

  "mythology quiz: five answers give the right total": async (page) => {
    await open(page, "/quiz");
    const group = page.getByRole("group", { name: "Select your answer" });
    const score = page.locator("output[aria-label^='Current score']");
    const saw = { ambiguous: [], disagreed: [] };
    let right = 0;
    for (let n = 1; n <= 5; n++) {
      await page.getByText(`Question ${n} of 5`, { exact: true }).waitFor();
      const question = (await page.locator("#quiz-question").innerText()).trim();
      const image = page.locator("img[alt='Identify this deity']");
      let imageUrl = null;
      if (await image.count()) {
        const src = new URL(await image.getAttribute("src"), page.url());
        imageUrl = src.searchParams.get("url") ?? src.pathname;
      }
      const names = (await group.getByRole("button").allInnerTexts()).map((x) =>
        x.trim(),
      );
      const truth = new Set(truths(question, imageUrl));
      const good = names.filter((name) => truth.has(name));
      if (good.length === 0)
        return { ok: false, saw: { question, names, truth: [...truth] } };
      if (good.length > 1) saw.ambiguous.push({ question, good });
      // Get the last one wrong on purpose, when a wrong option exists.
      const wrong = names.find((name) => !truth.has(name));
      const correct = n < 5 || !wrong;
      const before = Number(await score.innerText());
      const pick = correct ? good[0] : wrong;
      await group.getByRole("button", { name: pick, exact: true }).click();
      const after = Number(
        await settle(
          () => score.innerText(),
          (x) => !correct || Number(x) === before + 1,
          3000,
        ),
      );
      const counted = after - before === 1;
      // With one truthful option the app must agree. With two it may pick either.
      if (counted !== correct && (good.length === 1 || !correct))
        saw.disagreed.push({ question, pick, correct });
      if (counted) right++;
      await page
        .getByRole("button", { name: n < 5 ? "Next Question" : "See Results" })
        .click();
    }
    await page.getByText("Quiz Complete!").waitFor();
    const percent = right * 20;
    saw.expected = `${right}/5 ${percent}% Mastery`;
    saw.shown = `${await page.getByText(/^\d\/5$/).innerText()} ${await page.getByText(/% Mastery/).innerText()}`;
    const progress = await settle(
      () => saved(page, KEYS.progress),
      (p) => p?.quizScores?.["mythology-quiz"] !== undefined,
    );
    saw.savedPercent = progress?.quizScores?.["mythology-quiz"];
    const ok =
      saw.disagreed.length === 0 &&
      saw.shown === saw.expected &&
      saw.savedPercent === percent;
    return { ok, saw };
  },

  "reading: stories show their text and progress counts them": async (page) => {
    const read = ["titanomachy", "death-of-baldur"].map((id) =>
      byId(stories, id),
    );
    const anubis = byId(deities, "anubis");
    const missing = [];
    for (const story of read) {
      await open(page, `/stories/${story.slug}`);
      await heading(page).filter({ hasText: story.title }).waitFor();
      const body = await page.locator("main").innerText();
      const titles = [...story.fullNarrative.matchAll(/^## (.+)$/gm)].map(
        (match) => match[1].trim(),
      );
      for (const title of titles)
        if (!body.toLowerCase().includes(title.toLowerCase()))
          missing.push(`${story.id}: ${title}`);
      await settle(
        () => saved(page, KEYS.progress),
        (p) => p?.storiesRead?.includes(story.id),
      );
    }
    await open(page, `/deities/${anubis.slug}`);
    await settle(
      () => saved(page, KEYS.progress),
      (p) => p?.deitiesViewed?.includes(anubis.id),
    );
    await open(page, "/progress");
    const traditions = new Set(
      [...read, anubis].map((x) => x.pantheonId),
    ).size;
    const expected = {
      "Deities Viewed": `1 of ${deities.length}`,
      "Stories Read": `${read.length} of ${stories.length}`,
      "Pantheons Explored": `${traditions} of ${data("pantheons").length}`,
    };
    const shown = {};
    for (const label of Object.keys(expected)) {
      const bar = page.getByRole("progressbar", { name: `${label} progress` });
      await bar.waitFor();
      shown[label] = (await bar.getAttribute("aria-label")).split(": ")[1];
    }
    const progress = await saved(page, KEYS.progress);
    const stored = [...progress.storiesRead].sort();
    const ok =
      missing.length === 0 &&
      same(shown, expected) &&
      same(stored, read.map((s) => s.id).sort());
    return { ok, saw: { missing, shown, expected, stored } };
  },

  "bookmarks: saved entries are listed, survive reload and can be removed": async (
    page,
  ) => {
    const odin = byId(deities, "odin");
    const story = byId(stories, "titanomachy");
    const add = async (path, type) => {
      await open(page, path);
      await button(page, `Add ${type} to bookmarks`).first().click();
      await button(page, `Remove ${type} from bookmarks`).first().waitFor();
    };
    const listed = async () => {
      await open(page, "/bookmarks");
      await page.waitForTimeout(500);
      const links = await page
        .locator("main a[href^='/deities/'], main a[href^='/stories/']")
        .evaluateAll((all) => all.map((a) => a.getAttribute("href")));
      return [...new Set(links)].sort();
    };
    const stored = async () =>
      ((await saved(page, KEYS.bookmarks)) ?? [])
        .map((b) => `${b.type}:${b.id}`)
        .sort();
    await add(`/deities/${odin.slug}`, "deity");
    await add(`/stories/${story.slug}`, "story");
    const expected = [`/deities/${odin.slug}`, `/stories/${story.slug}`];
    const first = await listed();
    await shot(page, "drive-bookmarks-list", true);
    await page.reload();
    const afterReload = await listed();
    const both = await stored();
    await button(page, "Remove deity from bookmarks").first().click();
    await page.waitForTimeout(800);
    const afterRemove = await listed();
    const saw = { first, afterReload, both, afterRemove, left: await stored() };
    const ok =
      same(first, expected) &&
      same(afterReload, expected) &&
      same(both, [`deity:${odin.id}`, `story:${story.id}`]) &&
      same(afterRemove, [expected[1]]) &&
      same(saw.left, [`story:${story.id}`]);
    return { ok, saw };
  },

  "myth map: each pin is scored by its real distance": async (page) => {
    const places = data("locations");
    await open(page, "/games/myth-map");
    const map = page.getByRole("application", {
      name: "World map without labels",
    });
    await map.waitFor();
    await page.waitForTimeout(1000);
    // "How scoring works": full marks within 50 km, about 74 at 500 km and 53 at
    // 1,000 km, and a hint keeps 75%.
    const km = (a, b) => {
      const r = (x) => (x * Math.PI) / 180;
      const h =
        Math.sin(r(b.lat - a.lat) / 2) ** 2 +
        Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
      return 12742 * Math.asin(Math.sqrt(h));
    };
    const away = (d) =>
      d < 50
        ? "under 50 km"
        : `${(Math.round(d / (d < 1000 ? 10 : 100)) * (d < 1000 ? 10 : 100)).toLocaleString("en-US")} km`;
    const rounds = [];
    let total = 0;
    for (let n = 1; n <= 3; n++) {
      await page.getByText(`Place ${n} of 3`).waitFor();
      const name = (await page.locator("main h2").first().innerText()).trim();
      const place = places.find((p) => p.name === name);
      const hint = n === 2;
      if (hint) await button(page, "Hint (keeps 75%)").click();
      // Aim near the real place, or every pin scores about 0 and hides a scoring bug.
      // Exact, then a few degrees off, so the three pins land at different distances.
      const offset = [0, 3, 8][n - 1];
      await aim(page, map, {
        latitude: place.latitude,
        longitude: place.longitude + (place.longitude > 0 ? -offset : offset),
      });
      await button(page, "Confirm guess").click();
      const line = page.getByText(/^\d+ points\.$/);
      await line.waitFor();
      const shown = await line.locator("..").innerText();
      const guess = (await saved(page, KEYS.mythMap)).guesses[n - 1];
      const distance = km({ lat: place.latitude, lng: place.longitude }, guess);
      const full = Math.exp(-Math.max(0, distance - 50) / 1500) * 100;
      const points = Math.round(hint ? full * 0.75 : full);
      total += points;
      rounds.push({
        name,
        km: Math.round(distance),
        near: points > 30,
        hint: guess.hint === hint,
        expected: `${points} points. Your pin was ${away(distance)} away.`,
        shown: shown.slice(0, shown.indexOf(" away.") + 6),
      });
      // Read the answer first. walk.mjs covers clicking on while the map still moves.
      await page.waitForTimeout(1500);
      await page
        .getByRole("button", { name: /^(Next place|See your result)$/ })
        .click();
    }
    const result = page.getByRole("heading", { level: 2, name: /of 300$/ });
    const shownTotal = await result.innerText();
    await shot(page, "drive-myth-map-result", true);
    await page.reload();
    const afterReload = await result.innerText();
    const saw = { rounds, shownTotal, expected: `${total} of 300`, afterReload };
    const ok =
      rounds.every((r) => r.hint && r.near && r.shown === r.expected) &&
      new Set(rounds.map((r) => r.name)).size === 3 &&
      shownTotal === saw.expected &&
      afterReload === saw.expected;
    return { ok, saw };
  },

  "review: a viewed deity makes three cards and ratings set the next date": async (
    page,
  ) => {
    const anubis = byId(deities, "anubis");
    const tradition = byId(data("pantheons"), anubis.pantheonId)
      .name.split(" ")[0];
    await open(page, `/deities/${anubis.slug}`);
    await settle(
      () => saved(page, KEYS.progress),
      (p) => p?.deitiesViewed?.includes(anubis.id),
    );
    await open(page, "/review");
    await page.getByRole("button", { name: /start/i }).first().click();
    // Question -> the card it is, the answer it must show and the rating to give.
    const cards = {
      [`Which deity is associated with ${anubis.domain.slice(0, 2).join(" and ")}?`]:
        ["domain-match", anubis.name, "Good"],
      [`Which deity is symbolized by ${anubis.symbols[0]}?`]: [
        "symbol-match",
        anubis.name,
        "Good",
      ],
      [`Which pantheon does ${anubis.name} belong to?`]: [
        "pantheon-match",
        tradition,
        "Forgot",
      ],
    };
    const seen = [];
    const answers = [];
    for (let n = 0; n < 3; n++) {
      const reveal = button(page, "Reveal Answer");
      await reveal.waitFor();
      const question = (
        await page.getByRole("heading", { name: /^Which .+\?$/ }).innerText()
      ).trim();
      const card = cards[question];
      if (!card || seen.includes(question))
        return { ok: false, saw: { question, seen } };
      seen.push(question);
      await reveal.click();
      const answer = page.getByText("Answer", { exact: true }).locator("..");
      const text = (await answer.locator("h3").innerText()).trim();
      answers.push(text.includes(card[1]));
      await page.getByRole("button", { name: new RegExp(`^${card[2]}`) }).click();
      await reveal.waitFor({ state: "detached" }).catch(() => {});
      await page.waitForTimeout(500);
    }
    await page.getByText("Session Complete!").waitFor();
    const score = await page.getByText(/^\d\/\d$/).innerText();
    const state = await settle(
      () => saved(page, KEYS.review),
      (s) => s?.stats?.totalReviewed === 3,
    );
    // SM-2 on a new card: Good moves it 1 x 2.5 = 3 days, Forgot brings it back tomorrow.
    const got = {};
    const want = {};
    for (const [type, , rating] of Object.values(cards)) {
      const card = state.cards[`${type}:${anubis.id}`];
      got[type] = [card?.reviews, card?.nextReview];
      want[type] = [1, day(rating === "Good" ? 3 : 1)];
    }
    const saw = { answers, score, got, want, total: state.stats.totalReviewed };
    const ok =
      answers.every(Boolean) &&
      score === "2/3" &&
      same(got, want) &&
      saw.total === 3;
    return { ok, saw };
  },
};

const only = process.argv[2];
const chosen = Object.entries(checks).filter(([n]) => !only || n.includes(only));
if (chosen.length === 0) throw new Error(`No check matches "${only}"`);
const browser = await chromium.launch();

async function check([name, fn]) {
  const context = await newContext(browser);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message.slice(0, 200)));
  let result;
  try {
    result = await fn(page);
  } catch (error) {
    const text = error.message.replace(/\s+/g, " ").slice(0, 400);
    result = { ok: false, saw: `STUCK: ${text}` };
  }
  if (errors.length) result = { ok: false, saw: result.saw, errors };
  await shot(page, `drive-${name.split(":")[0].replaceAll(" ", "-")}`).catch(
    () => {},
  );
  await context.close();
  return { name, ...result };
}

const results = await Promise.all(chosen.map(check));
await browser.close();
writeFileSync(join(EVIDENCE, "drive.json"), JSON.stringify(results, null, 2));
for (const r of results) {
  console.log(`${r.ok ? "PASS" : "FAIL"} ${r.name}`);
  if (!r.ok) console.log(`     ${JSON.stringify(r.saw)} ${r.errors ?? ""}`);
}
const failed = results.filter((r) => !r.ok).length;
console.log(`drive: ${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
