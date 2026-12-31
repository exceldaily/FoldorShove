import { expect, expectAccessible, expectNoSidewaysScroll, test } from "./fixtures";

const PAGES = ["/", "/campaign", "/practice", "/daily", "/weekly", "/leaderboards", "/stats", "/how-to-play"];

for (const path of PAGES) {
  test(`${path} loads, fits the screen and is accessible`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBeLessThan(400);
    await expect(page.locator("h1").first()).toBeVisible();
    await expectNoSidewaysScroll(page);
    await expectAccessible(page);
  });
}
