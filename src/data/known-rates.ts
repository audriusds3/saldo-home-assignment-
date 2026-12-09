/**
 * The facts the tests rely on.
 *
 * Rates are text, not numbers, on purpose: the widget shows 17 significant
 * digits and the tests compare them character by character.
 */

/** The one day the team knows for sure: on 2023-02-01, 1 EUR was worth this much. */
export const KNOWN_DAY = {
  base: 'EUR',
  date: '2023-02-01',
  rates: {
    USD: '1.0918121631244302',
    GBP: '0.8871386636267415',
  },
} as const;

/** The day after, to prove that changing the date changes the rates. */
export const NEXT_DAY = {
  date: '2023-02-02',
} as const;

/**
 * Selectable in the calendar, but EUR has no rates yet: the euro was introduced on 1999-01-01.
 * If the data vendor ever backfills pre-euro days, pick another day without data.
 */
export const DAY_BEFORE_THE_EURO = '1998-12-31';

/** The table for the known day lists 178 currencies; far fewer means rows went missing. */
export const MIN_CURRENCIES = 150;

/** "2023-02-01" -> "Feb 1, 2023": how the widget prints the day above the table. */
export function dateOnPage(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
