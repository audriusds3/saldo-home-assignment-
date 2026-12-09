import { DAY_BEFORE_THE_EURO, KNOWN_DAY, MIN_CURRENCIES, NEXT_DAY } from '../src/data/known-rates';
import { expect, proves, test } from '../src/fixtures';

const { base, date, dateOnPage, rates } = KNOWN_DAY;

/** How far apart two numbers are, as a fraction of the second one. */
const relativeGap = (a: number, b: number) => Math.abs(a - b) / Math.abs(b);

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

      await test.step(`And 1 EUR is worth exactly ${rates.USD} USD and ${rates.GBP} GBP`, async () => {
        await expect(widget.rate('USD')).toHaveText(rates.USD);
        await expect(widget.rate('GBP')).toHaveText(rates.GBP);
      });
    },
  );

  test(
    'lists every currency once, and the EUR and USD tables agree for all of them',
    proves(
      'The whole table can be trusted, not only the two rows we know by heart. No currency is missing or ' +
        'duplicated, and every rate seen from EUR matches the same rate seen from USD, so a wrong, stale or ' +
        'mis-converted row shows up.',
    ),
    async ({ widget }) => {
      await test.step('Given the EUR table for 2023-02-01 is open', async () => {
        await widget.goto({ base, date });
      });

      const euroTable = await test.step('When it is read', async () => {
        return widget.readTable();
      });

      await test.step('And the USD table for the same day is opened and read', async () => {
        await widget.goto({ base: 'USD', date });
      });

      const dollarTable = await widget.readTable();

      // Soft checks: one run reports every broken rule, not just the first.
      await test.step('Then each table lists at least 150 currencies, none twice', async () => {
        for (const table of [euroTable, dollarTable]) {
          expect.soft(table.length, 'number of currencies').toBeGreaterThanOrEqual(MIN_CURRENCIES);
          expect.soft(new Set(table.map((row) => row.code)).size, 'currencies listed twice').toBe(table.length);
        }
      });

      await test.step('And both tables list the same currencies', async () => {
        const codes = (table: typeof euroTable) => table.map((row) => row.code).sort();
        expect.soft(codes(dollarTable)).toEqual(codes(euroTable));
      });

      await test.step('And for every currency, its USD-table rate equals its EUR-table rate divided by the EUR-table USD rate', async () => {
        const dollarRate = new Map(dollarTable.map((row) => [row.code, Number(row.rate)]));
        const dollarsPerEuro = Number(euroTable.find((row) => row.code === 'USD')?.rate);
        for (const row of euroTable) {
          const expected = Number(row.rate) / dollarsPerEuro;
          expect.soft(relativeGap(expected, dollarRate.get(row.code) ?? NaN), `${row.code}: gap between the two tables`).toBeLessThan(1e-9);
        }
      });
    },
  );

  test(
    'switching the currency and the date shows the table for the new choice',
    proves(
      'The currency and date the user picks are the ones the table shows. It guards against the widget ' +
        'ignoring a choice, or showing rates for a different currency or day than the one on screen.',
    ),
    async ({ widget, page }) => {
      await test.step('Given the EUR table for 2023-02-01 is open', async () => {
        await widget.goto({ base, date });
      });

      await test.step('When the user switches the currency to USD and confirms', async () => {
        await widget.chooseCurrency('USD');
        await widget.confirm();
      });

      await test.step('Then the table, and the link to it, are for USD on the same day', async () => {
        await expect(widget.tableHeading).toContainText('USD');
        await expect(widget.tableDate).toContainText(dateOnPage);
        await expect(page).toHaveURL(/from=USD&date=2023-02-01/);
      });

      await test.step(`And it agrees with the EUR table: 1 EUR costs ${rates.USD} USD`, async () => {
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

      await test.step('And the EUR rate is a proper number that is no longer the one from 1 February', async () => {
        await expect(widget.rate('EUR')).toHaveText(/^\d+\.\d+$/);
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
      await test.step('Given the EUR table for 2023-02-01 is open, with rates on screen', async () => {
        await widget.goto({ base, date });
        await expect(widget.tableHeading).toBeVisible();
      });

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
