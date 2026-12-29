import { expect, test, type Page } from "@playwright/test";

async function openGame(page: Page) {
  await page.goto("/games/myth-map");
  const map = page.getByRole("application", {
    name: "World map without labels",
  });
  await expect(map).toBeVisible();
  await expect(page.getByText("Place 1 of 3")).toBeVisible();
  return map;
}

test("Myth Map can be played by keyboard and keeps the day's result", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const map = await openGame(page);

  for (let place = 1; place <= 3; place++) {
    await expect(page.getByText(`Place ${place} of 3`)).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Place your pin" }),
    ).toBeDisabled();
    await map.focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Shift+ArrowUp");
    await expect(
      page.getByRole("button", { name: "Confirm guess" }),
    ).toBeEnabled();
    await page.keyboard.press("Enter");
    await expect(page.getByText(/^\d+ points\.$/)).toBeVisible();
    await page
      .getByRole("button", { name: /Next place|See your result/ })
      .click();
  }

  const score = page.getByRole("heading", { level: 2, name: /^\d+ of 300$/ });
  await expect(score).toBeVisible();
  const finalScore = await score.innerText();

  await page.reload();
  await expect(page.getByText("Today's result")).toBeVisible();
  await expect(score).toHaveText(finalScore);

  // Leaving while the map is still settling used to throw from Leaflet.
  await page.locator('footer a[href="/games/memory"]').click();
  await expect(page).toHaveURL(/\/games\/memory$/);
  await page.waitForTimeout(800);
  expect(errors).toEqual([]);
});

test("Myth Map's hint names the region and stays open after a reload", async ({
  page,
}) => {
  await openGame(page);
  const status = page.locator("main").getByRole("status").first();
  await expect(status).toBeEmpty();
  await page.getByRole("button", { name: "Hint (keeps 75%)" }).click();
  await expect(status).not.toBeEmpty();
  const region = await status.innerText();
  await page.reload();
  await expect(status).toHaveText(region);
  await expect(
    page.getByRole("button", { name: "Hint (keeps 75%)" }),
  ).toHaveCount(0);
});

test("Myth Map shows the whole world again when Next place is clicked at once", async ({
  page,
}) => {
  const map = await openGame(page);
  const box = (await map.boundingBox())!;
  const pinStatus = page.getByText(/^Pin at /);

  /** Longitude the pin gets at a quarter of the map's width. */
  const longitudeAtQuarter = async () => {
    await map.click({ position: { x: box.width / 4, y: box.height / 2 } });
    await expect(pinStatus).toBeAttached();
    return /, (.+)$/.exec(await pinStatus.innerText())![1];
  };

  const before = await longitudeAtQuarter();
  await page.getByRole("button", { name: "Confirm guess" }).click();
  // Without a wait: the map is still zooming in on the answer.
  await page
    .getByRole("button", { name: "Next place" })
    .evaluate((button: HTMLElement) => button.click());
  await expect(page.getByText("Place 2 of 3")).toBeVisible();
  await page.waitForTimeout(1500);
  expect(await longitudeAtQuarter()).toBe(before);
});
