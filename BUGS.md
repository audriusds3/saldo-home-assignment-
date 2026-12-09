# Problems found in the widget

Found by hand while exploring the widget on 2026-12-09, in Chrome on a computer. None is covered by the four
automated tests; the tests guard what must never break, and this list is for the team to prioritise.

**How serious:**

- **Medium**: a customer is confused or blocked, but not shown wrong information.
- **Low**: a small inconvenience or untidiness.

(No problem found makes the widget show a wrong rate. If one did, it would be High.) These ratings are the author's judgement; the product owner should confirm them.

| ID | Severity | In one sentence |
|---|---|---|
| BUG-02 | Medium | A few rates are shown as `4.098849033351101e-7`, which most customers cannot read |
| BUG-03 | Medium | A shared link that has tracking added to it (for example by a newsletter) shows "Page not found" |
| BUG-04 | Medium | A link with an impossible or future date, or a mistyped currency, shows "Page not found" with no explanation |
| BUG-05 | Low | A link with a date but no currency ignores the date |
| BUG-06 | Low | The calendar opens on the current month, not on the date already chosen |
| BUG-07 | Low | The calendar lists 70 years (1926 to 1995) in which no day can be picked |
| BUG-08 | Low | Two currencies have no real name, and Bitcoin is listed twice |

The IDs start at BUG-02 because BUG-01 was withdrawn. It concerned picking today's date, whose outcome depends on the time of day and on when rates are published, which I could not confirm. It is described under "Choosing today's date" in the README.

---

## BUG-02: A few rates are shown in scientific notation

**What the customer sees:** most rates read like `1.0918121631244302`, but VEF shows `4.098849033351101e-7` and LUNA
shows `6.845420676416696e+40`. Most people do not know how to read the "e" notation, and a spreadsheet may not accept it when copied.

**What it should be:** ordinary numbers like every other row.

**How to see it:** open `/currencytables/?from=EUR&date=2023-02-01` and look at the rows for VEF and LUNA.

## BUG-03: A link with extra tracking shows "Page not found"

**What the customer sees:** a link such as `…?from=EUR&date=2023-02-01&utm_source=newsletter` leads to "Page not found".

**Why it matters:** newsletters, adverts and social networks routinely add tracking to links. Every shared link that
picks up tracking is dead for the person who clicks it.

**What it should be:** the same table as without the tracking; extra parts of the link should be ignored.

**How to see it:** open `/currencytables/?from=EUR&date=2023-02-01&utm_source=newsletter`.

## BUG-04: A link with an unusable date or currency shows a bare "Page not found"

**What the customer sees:** a plain "Page not found" page, with no form and no hint about what was wrong. This
happens for a future date, a date before records begin, a day that does not exist (30 February), a currency in
lower case (`eur`) or an unknown currency.

**Why it matters:** the customer cannot tell whether the site is broken or their link was mistyped. The widget already
has a helpful message for a date without rates, so the capability exists. Typing `eur` in lower case is an ordinary
mistake and should simply work.

**How to see it:** open any of these (all start with `/currencytables/`):

- `?from=EUR&date=2030-01-01` (future)
- `?from=EUR&date=1990-01-01` (before records begin on 16 November 1995)
- `?from=EUR&date=2023-02-30` (no such day)
- `?from=eur&date=2023-02-01` (lower-case currency)
- `?from=ZZZ&date=2023-02-01` (unknown currency)

## BUG-05: A link with a date but no currency ignores the date

**What the customer sees:** no table, and the date box shows yesterday instead of the date in the link.

**Why it matters:** the customer's request is silently dropped.

**How to see it:** open `/currencytables/?date=2023-02-01`.

## BUG-06: The calendar opens on the wrong month

**What the customer sees:** with a table for February 2023 on screen, clicking the date box opens the calendar on the
current month (December 2026), not on February 2023.

**Why it matters:** moving to the next day takes two drop-down choices and a click, instead of one click.

**How to see it:** open `/currencytables/?from=EUR&date=2023-02-01` and click the date box.

## BUG-07: The calendar offers years in which nothing can be picked

**What the customer sees:** the year list starts at 1926, but every day before 16 November 1995 is greyed out.

**Why it matters:** the customer can spend time looking for data that is not there. The list should start at 1995.

**How to see it:** click the date box and open the year list.

## BUG-08: Two currencies have no real name, and Bitcoin is listed twice

**What the customer sees:** in the Name column, VED and XBT show their own code instead of a name. XBT is another code
for Bitcoin and has exactly the same rate as the BTC row, so Bitcoin appears twice.

**How to see it:** open `/currencytables/?from=EUR&date=2023-02-01` and find VED and XBT.

---

# Questions for the product team

Behaviour that may be intended. These are not counted as problems until someone decides.

## Q-1: Should searching "USD" also list unrelated currencies?

Typing `USD` in the Currency field lists US Dollar first, then Guyanese Dollar and Surinamese Dollar (both contain
"dollar"), then Guernsey Pound (GGP) and Sudanese Pound (SDG), which match neither by code nor by name. This may be deliberate loose matching.

## Q-2: Should LUNA (Terra) and VEF still be listed with these values?

On 1 February 2023, 1 EUR = 68 followed by 39 zeros LUNA, and VEF is a very small number. The data may be a faithful record of what the market
did (Terra collapsed in 2022). The question is whether such rows belong in the table, and how to show them (see BUG-02).

## Q-3: What should the widget do when today's date is picked before today's rates exist?

Seen twice (2026-12-09, 05:35 and 06:04 UTC): picking today in the calendar and pressing Confirm leaves the previous
table on screen. The date box and the page address say today, but the table is still stamped with the earlier day
("Feb 1, 2023, 17:00 UTC", or "Dec 8, 2026, 17:00 UTC" when starting from yesterday). Opening the same link for today
directly shows "Page not found", and opening the widget without a date defaults to yesterday.

This probably follows from rates being published once a day (every table is stamped 17:00 UTC; unconfirmed), so having
no rates for today yet is expected. What is open is what the customer should see meanwhile: for dates without rates the widget already
shows "Rates are not available for the selected date" and clears the table. Not checked: whether today works after 17:00 UTC.

**How to see it:** open `/currencytables/?from=EUR&date=2023-02-01`, pick today in the calendar, press Confirm.
