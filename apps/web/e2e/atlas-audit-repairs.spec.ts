import { expect, test } from "@playwright/test";

test("cosmology cards jump to the destination section", async ({ page }) => {
  await page.goto("/cosmology");
  const greek = page.locator('a[href^="/pantheons/greek#"]');
  await expect(greek).toHaveAttribute("href", "/pantheons/greek#cosmology");
  await greek.click();

  await expect(page).toHaveURL(/\/pantheons\/greek#cosmology$/);
  await expect(page.locator("#cosmology h2")).toBeInViewport();
});

test("the chart scrolls with the keyboard at phone width", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/guides/greek-roman-gods-chart#chart");

  const chart = page.getByRole("region", {
    name: "Greek and Roman gods chart",
  });
  await expect(chart).toHaveAccessibleDescription(
    "Scroll sideways to see every column.",
  );
  await chart.focus();
  await expect(chart).toBeFocused();
  await chart.press("ArrowRight");
  await expect
    .poll(() => chart.evaluate((node) => node.scrollLeft))
    .toBeGreaterThan(0);
  const firstPair = chart.getByRole("row").nth(1);
  const comparison = firstPair.getByRole("link").last();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(comparison).toBeFocused();
  await expect(comparison).toBeInViewport();
});

test("an invalid confirmation links straight to the signup form", async ({
  page,
}) => {
  await page.goto("/newsletter/confirm");
  await page.getByRole("link", { name: "Go to newsletter signup" }).click();

  await expect(page).toHaveURL(/\/newsletter#newsletter-signup$/);
  await expect(
    page
      .locator("#newsletter-signup")
      .getByRole("textbox", { name: "Email address" }),
  ).toBeVisible();
});

test("the Egyptian unit connects the reading, sources and questions", async ({
  page,
}) => {
  await page.goto("/teachers");
  const units = page.getByRole("region", { name: "Lesson units" });
  await units
    .getByRole("link", { name: "Egyptian gods and the afterlife" })
    .click();

  await page.getByRole("link", { name: "Read the story", exact: true }).click();
  await expect(page).toHaveURL(/\/stories\/weighing-heart\/read$/);
  await page
    .getByRole("link", { name: "Sources and context for this myth" })
    .click();
  await expect(page).toHaveURL(/\/stories\/weighing-heart#story-sources$/);
  await expect(page.locator("#story-sources")).toBeVisible();

  await page.goto("/teachers/egyptian-gods-afterlife");
  await page.getByRole("link", { name: "Answer the unit questions" }).click();
  await expect(page).toHaveURL(/#unit-questions$/);
  await expect(page.locator("#unit-questions")).toBeInViewport();
});

test("the full family tree retains the selected tradition, view and starting figure", async ({
  page,
}) => {
  await page.goto("/deities/thor");
  await page.getByRole("link", { name: "Open the full tree" }).click();

  await expect(page).toHaveURL((url) => url.pathname === "/family-tree");
  const url = new URL(page.url());
  expect(url.searchParams.get("pantheon")).toBe("norse-pantheon");
  expect(url.searchParams.get("view")).toBe("network");
  expect(url.searchParams.get("figure")).toBe("thor");

  await page.getByRole("button", { name: "Connection path view" }).click();
  await expect(page).toHaveURL(
    (url) => url.searchParams.get("view") === "connection",
  );
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Connection path view" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("combobox", { name: "From figure" })).toHaveValue(
    "thor",
  );
});

for (const path of [
  "/teachers/egyptian-gods-afterlife",
  "/teachers/greek-vs-norse",
  "/pantheons/greek/worksheet",
]) {
  test(`student print mode keeps the title and omits the key on ${path}`, async ({
    page,
  }) => {
    await page.goto(path);
    const version = page.getByRole("group", { name: "Print version" });
    const title = page.locator(".worksheet h1");
    const key = page.locator(".worksheet-answer-key");

    await expect(
      version.getByRole("radio", { name: "With answer key" }),
    ).toBeChecked();
    await page.emulateMedia({ media: "print" });
    await expect(title).toBeVisible();
    await expect(key).toBeVisible();

    await page.emulateMedia({ media: "screen" });
    await version.getByRole("radio", { name: "Student handout" }).check();
    await expect(key).toBeVisible();
    await page.emulateMedia({ media: "print" });

    await expect(title).toBeVisible();
    await expect(key).toBeHidden();
  });
}
