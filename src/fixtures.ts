import { test as base } from '@playwright/test';
import { blockedBySiteMessage, CurrencyTablesPage } from './pages/currency-tables.page';

/**
 * Tests import `test` from here and receive a ready-to-use `widget`.
 * Setup that every test needs lives here, not in the tests.
 */
export const test = base.extend<{ widget: CurrencyTablesPage }>({
  widget: async ({ page }, use, testInfo) => {
    const widget = new CurrencyTablesPage(page);

    // Remember every page the site refused to serve, including the one loaded by pressing Confirm.
    const blockedPages: string[] = [];
    page.on('response', (response) => {
      if (response.status() === 403 && response.request().isNavigationRequest()) blockedPages.push(response.url());
    });

    // The cookie banner appears at an unpredictable moment; accept it only if it blocks an action.
    await page.addLocatorHandler(widget.cookieBanner, () => widget.acceptCookiesButton.click());

    await use(widget);

    // A test that failed after the site blocked us failed because of that, not because of the widget.
    if (testInfo.status !== testInfo.expectedStatus && blockedPages.length > 0) {
      throw new Error(blockedBySiteMessage(blockedPages.join(', ')));
    }
  },
});

export { expect } from '@playwright/test';

/** Attaches a plain-language "What this proves" note to a test; it is shown in the HTML report. */
export function proves(description: string) {
  return { annotation: { type: 'What this proves', description } };
}
