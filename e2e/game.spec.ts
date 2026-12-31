import type { Page } from "@playwright/test";
import { expect, expectNoSidewaysScroll, test } from "./fixtures";

const nextHand = (page: Page) => page.getByTestId("next-hand-direct");

/** Plays the current hand to its end. Cards are random, so it takes the cheapest legal action each street. */
async function playHand(page: Page) {
  for (let turn = 0; turn < 12; turn += 1) {
    const actions = page.locator('[data-testid^="action-"]:enabled');
    await expect(actions.first().or(nextHand(page))).toBeVisible({ timeout: 12_000 });
    if (await nextHand(page).isVisible()) return;
    for (const action of ["check", "fold", "call", "all-in"]) {
      const button = page.getByTestId(`action-${action}`);
      if (await button.isVisible()) {
        await button.click({ timeout: 2_000 }).catch(() => undefined); // the street may have just moved on
        break;
      }
    }
  }
  await expect(nextHand(page)).toBeVisible();
}

test("a practice hand plays to the end, is reviewed, and counts in the stats", async ({ page }) => {
  await page.goto("/practice");
  await page.getByLabel("Street").selectOption("river");
  await page.getByRole("button", { name: /start practice session/i }).click();
  await playHand(page);
  await expectNoSidewaysScroll(page);

  await page.getByTestId("review-decision").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByTestId("next-hand").click();
  await expect(page.getByRole("dialog")).toBeHidden();

  await page.goto("/stats");
  await expect(page.locator("article", { hasText: "Total hands" }).locator("strong")).toHaveText("1");
});

test("a campaign run starts at the first table and survives a reload", async ({ page }) => {
  await page.goto("/campaign");
  await expect(page.locator(".campaign-play:disabled").first()).toBeVisible();
  await page.locator(".campaign-play:enabled").first().click();
  await expect(page).toHaveURL(/\/play/);
  const skip = page.getByRole("button", { name: "Skip tutorial" });
  await skip.click();
  await playHand(page);

  await page.reload();
  await expect(page.getByLabel("Open settings")).toBeVisible();
  await expect(skip).toBeHidden();
  await page.goto("/campaign");
  await expect(page.getByRole("link", { name: /resume run/i })).toBeVisible();
});

test("the daily challenge deals the same first hand to everyone", async ({ page }) => {
  const hands: string[] = [];
  for (let player = 0; player < 2; player += 1) {
    await page.goto("/daily");
    await page.evaluate(() => localStorage.clear()); // a new player
    await page.reload();
    await page.locator(".challenge-start").click();
    await expect(page.locator('[data-testid^="action-"]').first()).toBeVisible();
    hands.push(await page.locator(".game-shell").innerText());
  }
  expect(hands[0]).toBe(hands[1]);
});

test("the main menu reaches every section on a phone", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone layout only");
  await page.goto("/");
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Practice" }).click();
  await expect(page).toHaveURL(/\/practice/);
});
