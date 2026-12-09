import { DAY_BEFORE_THE_EURO, KNOWN_DAY, MIN_CURRENCIES, NEXT_DAY, dateOnPage } from '../src/data/known-rates';
import { expect, proves, test } from '../src/fixtures';

const { base, date, rates } = KNOWN_DAY;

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
        await expect(widget.tableDate).toContainText(dateOnPage(date));
      });

      await test.step(`And 1 EUR is worth exactly ${rates.USD} USD and ${rates.GBP} GBP`, async () => {
        await expect(widget.rate('USD')).toHaveText(rates.USD);
        await expect(widget.rate('GBP')).toHaveText(rates.GBP);
      });
    },
  );

  test(
    'a shared link opens the table it describes',
    proves(
      'Customers arrive through shared links and bookmarks, not only through the form. The link must open ' +
        'the right table, and the form must show the same currency and date as the table below it.',
    ),
    async ({ widget }) => {
      await test.step('When the customer opens the link for USD on 2023-02-01', async () => {
        await widget.goto({ base: 'USD', date });
      });

      await test.step('Then the form already shows USD and 2023-02-01', async () => {
        await expect(widget.currencyField).toContainText('USD');
        await expect(widget.dateField).toHaveText(date);
      });

      await test.step('And the table is for USD on 1 February 2023', async () => {
        await expect(widget.tableHeading).toContainText('USD');
        await expect(widget.tableDate).toContainText(dateOnPage(date));
      });

      await test.step(`And it agrees with the known rate: 1 EUR costs ${rates.USD} USD`, async () => {
        await expect(widget.inverseRate('EUR')).toHaveText(rates.USD);
      });

      await test.step(`And the table is complete: at least ${MIN_CURRENCIES} currencies`, async () => {
        await expect.poll(() => widget.tableRows.count()).toBeGreaterThanOrEqual(MIN_CURRENCIES);
      });
    },
  );

  test(
    'switching the currency shows the table for the new currency',
    proves(
      'The currency the user picks is the one the table shows. It guards against the widget ignoring the ' +
        'choice, or keeping the old currency in the table or in the link.',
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
        await expect(widget.tableDate).toContainText(dateOnPage(date));
        await expect(page).toHaveURL(/from=USD&date=2023-02-01/);
      });

      await test.step(`And it agrees with the EUR table: 1 EUR costs ${rates.USD} USD`, async () => {
        await expect(widget.inverseRate('EUR')).toHaveText(rates.USD);
      });
    },
  );

  test(
    'changing the date shows the rates for the new day',
    proves(
      'The date the user picks is the one the table shows. It guards against the widget showing the same ' +
        'rates for every day, or rates for a different day than the one on screen.',
    ),
    async ({ widget, page }) => {
      await test.step(`Given the EUR table for 2023-02-01 is open, where 1 EUR is ${rates.USD} USD`, async () => {
        await widget.goto({ base, date });
        await expect(widget.rate('USD')).toHaveText(rates.USD);
      });

      await test.step('When the user changes the date to 2023-02-02 and confirms', async () => {
        await widget.chooseDate(NEXT_DAY.date);
        await widget.confirm();
      });

      await test.step('Then the table, and the link to it, are for EUR on 2 February 2023', async () => {
        await expect(widget.tableHeading).toContainText(base);
        await expect(widget.tableDate).toContainText(dateOnPage(NEXT_DAY.date));
        await expect(page).toHaveURL(/from=EUR&date=2023-02-02/);
      });

      await test.step('And the USD rate is a proper number that is no longer the one from 1 February', async () => {
        await expect(widget.rate('USD')).toHaveText(/^\d+\.\d+$/);
        await expect(widget.rate('USD')).not.toHaveText(rates.USD);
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
        await expect(widget.tableRows).toHaveCount(0);
      });
    },
  );
});
