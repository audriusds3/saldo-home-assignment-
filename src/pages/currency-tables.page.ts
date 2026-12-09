import type { Locator, Page } from '@playwright/test';

/** One row of the rates table, as text, exactly as the user sees it. */
export interface RateRow {
  code: string;
  name: string;
  /** "Units per <base>" column. */
  rate: string;
  /** "<base> per unit" column. */
  inverseRate: string;
}

/**
 * How to operate the widget. It only finds things and performs actions;
 * every check lives in the tests. If the markup changes, this is the one file to update.
 */
export class CurrencyTablesPage {
  // The form
  readonly currencyField: Locator;
  readonly dateField: Locator;
  readonly confirmButton: Locator;
  readonly noRatesMessage: Locator;

  // The result
  readonly tableHeading: Locator;
  readonly tableDate: Locator;
  readonly tableRows: Locator;

  // Cookie banner
  readonly cookieBanner: Locator;
  readonly acceptCookiesButton: Locator;

  private readonly currencySearch: Locator;
  private readonly calendar: Locator;

  constructor(private readonly page: Page) {
    const form = page.locator('form').filter({ hasText: 'Select currency & date' });
    // The "Currency" label points at this id; the field is a custom dropdown, not a native control.
    this.currencyField = form.locator('#currency');
    this.currencySearch = form.getByRole('combobox');
    this.dateField = form.getByRole('button', { name: /^\d{4}-\d{2}-\d{2}$/ });
    this.confirmButton = form.getByRole('button', { name: 'Confirm' });
    this.noRatesMessage = form.getByText('Rates are not available for the selected date');
    this.calendar = page.getByRole('dialog').filter({ has: page.getByLabel('Choose the Year') });

    const result = page.locator('#table-section');
    this.tableHeading = result.getByRole('heading', { name: /^Currency Table:/ });
    this.tableDate = result.getByText(/\d{4}, \d{2}:\d{2} UTC$/);
    this.tableRows = result.getByRole('table').locator('tbody').getByRole('row');

    this.cookieBanner = page.getByRole('heading', { name: 'Allow optional cookies?' });
    this.acceptCookiesButton = page.getByRole('button', { name: 'Accept', exact: true });
  }

  /** Opens the widget: empty, or directly on a table through its shareable link. */
  async goto(table?: { base: string; date: string }) {
    const path = table ? `/currencytables/?from=${table.base}&date=${table.date}` : '/currencytables/';
    const response = await this.page.goto(path);

    // xe.com answers 403 to bursts of automated traffic. Say so, instead of failing later on a missing element.
    if (response?.status() === 403) throw new Error(blockedBySiteMessage(path));
  }

  /** Picks a base currency by typing its code into the Currency field. */
  async chooseCurrency(code: string) {
    await this.currencyField.click();
    await this.currencySearch.fill(code);
    // Matched on visible text ("USD US Dollar"); the accessible name also carries the flag's alt text.
    await this.page.getByRole('option').filter({ hasText: new RegExp(`^\\s*${code}\\b`) }).click();
  }

  /** Picks a day, given as YYYY-MM-DD, in the calendar. */
  async chooseDate(date: string) {
    const [year, month] = date.split('-');
    await this.dateField.click();
    await this.calendar.getByLabel('Choose the Year').selectOption(year);
    await this.calendar.getByLabel('Choose the Month').selectOption({ index: Number(month) - 1 });
    // Each day cell carries its ISO date; simpler and steadier than "Wednesday, February 1st, 2023".
    await this.calendar.locator(`[data-day="${date}"]`).getByRole('button').click();
  }

  async confirm() {
    await this.confirmButton.click();
  }

  /** The "Units per <base>" value shown for one currency. */
  rate(code: string): Locator {
    return this.row(code).getByRole('cell').nth(1);
  }

  /** The "<base> per unit" value shown for one currency. */
  inverseRate(code: string): Locator {
    return this.row(code).getByRole('cell').nth(2);
  }

  /** Every row of the table currently on screen. */
  async readTable(): Promise<RateRow[]> {
    await this.tableRows.first().waitFor();
    const rows = await this.tableRows.evaluateAll((trs) =>
      trs.map((tr) => Array.from(tr.children, (cell) => (cell.textContent ?? '').trim())),
    );
    return rows.map(([code, name, rate, inverseRate]) => ({ code, name, rate, inverseRate }));
  }

  private row(code: string): Locator {
    return this.tableRows.filter({ has: this.page.getByRole('rowheader', { name: code, exact: true }) });
  }
}

/** Said whenever the site refuses the test browser, so nobody hunts for a widget defect that is not there. */
export function blockedBySiteMessage(where: string): string {
  return (
    `ENVIRONMENT PROBLEM, NOT A WIDGET DEFECT: the site blocked the automated browser (HTTP 403) on ${where}. ` +
    'Wait a few minutes and run again; see "When a test fails" in README.md.'
  );
}
