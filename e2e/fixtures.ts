import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type Page } from "@playwright/test";

/**
 * Every test gets a page that cannot reach anything but the local server, so a
 * test can never place an order, send mail or touch a live database. A test
 * that needs a backend should answer the request itself with page.route().
 * Uncaught page errors fail the test.
 */
export const test = base.extend<{ guard: void }>({
  guard: [
    async ({ context, page }, use) => {
      const errors: string[] = [];
      await context.route(
        (url) =>
          !["localhost", "127.0.0.1"].includes(url.hostname) && url.protocol.startsWith("http"),
        (route) => route.abort("blockedbyclient"),
      );
      page.on("pageerror", (error) => errors.push(error.message));
      await use();
      expect(errors, "uncaught errors on the page").toEqual([]);
    },
    { auto: true },
  ],
});

/** Serious and critical accessibility problems. `known` lists rule ids already on the fix list. */
export async function expectAccessible(page: Page, known: string[] = []) {
  const { violations } = await new AxeBuilder({ page }).disableRules(known).analyze();
  const bad = violations.filter(
    (entry) => entry.impact === "serious" || entry.impact === "critical",
  );
  expect(
    bad.map(
      (entry) =>
        `${entry.id}: ${entry.help} (${entry.nodes.length}x, first: ${entry.nodes[0]?.target.join(" ")})`,
    ),
  ).toEqual([]);
}

/** Nothing sticks out sideways, which is the usual way a phone layout breaks. */
export async function expectNoSidewaysScroll(page: Page) {
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra, "pixels of sideways scroll").toBeLessThanOrEqual(1);
}

export { expect };
