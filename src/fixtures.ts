import { test as base } from '@playwright/test';
import { CurrencyTablesPage } from './pages/currency-tables.page';

/**
 * Tests import `test` from here and receive a ready-to-use `widget`.
 * Setup that every test needs lives here, not in the tests.
 */
export const test = base.extend<{ widget: CurrencyTablesPage }>({
  widget: async ({ page }, use) => {
    const widget = new CurrencyTablesPage(page);

    // The cookie banner appears at an unpredictable moment; accept it only if it blocks an action.
    await page.addLocatorHandler(widget.cookieBanner, () => widget.acceptCookiesButton.click());

    await use(widget);
  },
});

export { expect } from '@playwright/test';

/** Attaches a plain-language "What this proves" note to a test; it is shown in the HTML report. */
export function proves(description: string) {
  return { annotation: { type: 'What this proves', description } };
}
