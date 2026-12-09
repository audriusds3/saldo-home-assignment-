import { DAY_BEFORE_THE_EURO, KNOWN_DAY, MIN_CURRENCIES, NEXT_DAY } from '../src/data/known-rates';
import { expect, proves, test } from '../src/fixtures';

const { base, date, dateOnPage, rates } = KNOWN_DAY;

test.describe('Historical currency rate widget', () => {
  test(
    'shows the known EUR rates for 1 February 2023',
    proves(
      'A user who chooses a currency and a date sees the correct rates for that day, to the last digit. ' +
        'This is the automated version of the manual pre-release check.',
    ),
    async ({ widget }) => {
      await test.step('Given the widget is open', async () => {
        await widget.goto();
      });

      await test.step('When the user chooses EUR and 2023-02-01 and confirms', async () => {
        await widget.chooseCurrency(base);
        await widget.chooseDate(date);
        await widget.confirm();
      });

      await test.step('Then the table is for EUR on 1 February 2023', async () => {
        await expect(widget.tableHeading).toContainText(base);
        await expect(widget.tableDate).toContainText(dateOnPage);
      });

      await test.step('And 1 EUR is worth exactly 1.0918121631244302 USD and 0.8871386636267415 GBP', async () => {
        await expect(widget.rate('USD')).toHaveText(rates.USD);
        await expect(widget.rate('GBP')).toHaveText(rates.GBP);
      });
    },
  );

  test(
    'lists every currency once, with rates that agree with each other',
    proves(
      'The whole table can be trusted, not only the two rows we know by heart: no currency is missing or ' +
        'duplicated, and the two rate columns never contradict each other.',
    ),
    async ({ widget }) => {
      await widget.goto({ base, date });
      const table = await widget.readTable();

      // Soft checks: one run reports every broken rule, not just the first.
      expect.soft(table.length, 'number of currencies').toBeGreaterThanOrEqual(MIN_CURRENCIES);
      expect.soft(new Set(table.map((row) => row.code)).size, 'currencies listed twice').toBe(table.length);

      // "Units per EUR" × "EUR per unit" must come to 1.
      for (const row of table) {
        expect.soft(Number(row.rate) * Number(row.inverseRate), `${row.code}: rate × inverse rate`).toBeCloseTo(1, 9);
      }
    },
  );

  test(
    'switching the currency and the date shows the table for the new choice',
    proves(
      'The currency and date the user picks are the ones the table shows. It guards against the widget ' +
        'ignoring a choice, or showing rates for a different currency or day than the one on screen.',
    ),
    async ({ widget, page }) => {
      await widget.goto({ base, date });

      await test.step('When the user switches the currency to USD and confirms', async () => {
        await widget.chooseCurrency('USD');
        await widget.confirm();
      });

      await test.step('Then the table, and the link to it, are for USD on the same day', async () => {
        await expect(widget.tableHeading).toContainText('USD');
        await expect(widget.tableDate).toContainText(dateOnPage);
        await expect(page).toHaveURL(/from=USD&date=2023-02-01/);
      });

      await test.step('And it agrees with the EUR table: 1 EUR costs 1.0918121631244302 USD', async () => {
        await expect(widget.inverseRate('EUR')).toHaveText(rates.USD);
      });

      const euroRateOnFirstDay = await widget.rate('EUR').innerText();

      await test.step('When the user changes the date to 2023-02-02 and confirms', async () => {
        await widget.chooseDate(NEXT_DAY.date);
        await widget.confirm();
      });

      await test.step('Then the table, and the link to it, are for USD on 2 February 2023', async () => {
        await expect(widget.tableDate).toContainText(NEXT_DAY.dateOnPage);
        await expect(page).toHaveURL(/from=USD&date=2023-02-02/);
      });

      await test.step('And the EUR rate is no longer the one from 1 February', async () => {
        await expect(widget.rate('EUR')).not.toHaveText(euroRateOnFirstDay);
      });
    },
  );

  test(
    'says so when a date has no rates, and clears the previous table',
    proves(
      'When there is nothing to show (the euro did not exist yet on that day), the user is told so, ' +
        'and the rates of the previously viewed day do not stay on screen pretending to be the answer.',
    ),
    async ({ widget }) => {
      await widget.goto({ base, date });
      await expect(widget.tableHeading).toBeVisible();

      await test.step('When the user changes the date to 1998-12-31 and confirms', async () => {
        await widget.chooseDate(DAY_BEFORE_THE_EURO);
        await widget.confirm();
      });

      await test.step('Then a message says rates are not available, and the old table is gone', async () => {
        await expect(widget.noRatesMessage).toBeVisible();
        await expect(widget.tableHeading).toBeHidden();
      });
    },
  );
});
