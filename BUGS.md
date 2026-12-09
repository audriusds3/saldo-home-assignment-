# Defects found in the widget, and questions for the product team

Found by hand while exploring the widget, on 2026-12-09 (Chromium, desktop).
Ordered by how much they can mislead a user. "Covered" says whether one of the four automated scenarios would catch it.

| ID | Severity | Summary | Covered |
|---|---|---|---|
| BUG-02 | Medium | Some rates are shown in scientific notation | No |
| BUG-03 | Medium | A link with any extra parameter (e.g. `utm_source`) shows "Page not found" | No |
| BUG-04 | Medium | A link with an unusable date or currency shows a bare "Page not found" | No |
| BUG-05 | Low | A link with a date but no currency silently ignores the date | No |
| BUG-06 | Low | The calendar opens on the current month, not on the selected date | No |
| BUG-07 | Low | The calendar offers 70 years in which no day can be picked | No |
| BUG-08 | Low | Two currencies have no name; one of them duplicates Bitcoin | No |

---

## BUG-02 — Some rates are shown in scientific notation

**Steps:** open `/currencytables/?from=EUR&date=2023-02-01` and find VEF and LUNA.

**Expected:** plain decimal numbers, like every other row.

**Actual:** VEF "EUR per unit" is `4.098849033351101e-7`; LUNA shows `6.845420676416696e+40` and `1.4608306008790975e-41`.

**Why it matters:** most users cannot read this notation, and copying it into a spreadsheet may not work.
Not automated: the suite is limited to four scenarios and the table's other rules matter more.

## BUG-03 — A link with any extra parameter shows "Page not found"

**Steps:** open `/currencytables/?from=EUR&date=2023-02-01&utm_source=newsletter`.

**Expected:** the EUR table for 2023-02-01; unknown parameters ignored.

**Actual:** "Page not found" (HTTP 404).

**Why it matters:** links shared through newsletters, ads or social networks routinely get tracking parameters added.

## BUG-04 — A link with an unusable date or currency shows a bare "Page not found"

**Steps:** open any of:

- `/currencytables/?from=EUR&date=2030-01-01` (future)
- `/currencytables/?from=EUR&date=1990-01-01` (before records begin on 1995-11-16)
- `/currencytables/?from=EUR&date=2023-02-30` (no such day)
- `/currencytables/?from=eur&date=2023-02-01` (lower-case currency)
- `/currencytables/?from=ZZZ&date=2023-02-01` (unknown currency)

**Expected:** the widget, with a message explaining what is wrong (as it already does for a date without rates).
Lower-case `eur` should simply work.

**Actual:** a generic "Page not found" page with no form and no hint.

## BUG-05 — A link with a date but no currency silently ignores the date

**Steps:** open `/currencytables/?date=2023-02-01`.

**Expected:** either a table for a default currency on 2023-02-01, or the form with 2023-02-01 pre-selected.

**Actual:** no table, and the date field shows yesterday's date instead of 2023-02-01.

## BUG-06 — The calendar opens on the current month, not on the selected date

**Steps:** open `/currencytables/?from=EUR&date=2023-02-01` and click the date field.

**Expected:** the calendar shows February 2023 with the 1st highlighted.

**Actual:** it shows the current month (December 2026). Moving one day forward from a past date takes two dropdowns and a click.

## BUG-07 — The calendar offers 70 years in which no day can be picked

**Steps:** open the calendar and open the year list.

**Expected:** years from 1995, the first year with data.

**Actual:** years from 1926; every day before 1995-11-16 is greyed out.

## BUG-08 — Two currencies have no name; one of them duplicates Bitcoin

**Steps:** open `/currencytables/?from=EUR&date=2023-02-01` and find VED and XBT.

**Actual:** the Name column repeats the code ("VED", "XBT"). XBT is another code for Bitcoin and has exactly the
same rate as the BTC row, so Bitcoin is listed twice.

---

# Questions for the product team

Behaviour that may be intended. Not counted as defects until someone decides.

## Q-1 — Is it intended that searching "USD" also lists unrelated currencies?

Typing `USD` in the Currency field lists US Dollar first, then Guyanese Dollar and Surinamese Dollar (they contain
"dollar"), then Guernsey Pound (GGP) and Sudanese Pound (SDG), which match neither by code nor by name. This may be
deliberate fuzzy matching.

## Q-2 — Should LUNA (Terra) and VEF still be listed with these values?

On 2023-02-01, 1 EUR = 6.8 × 10^40 LUNA, and VEF is shown as `4.098849033351101e-7`. The data may be faithful to what
the market did (Terra collapsed in 2022), in which case the question is whether such rows belong in the table,
and how they should be formatted (see BUG-02).
