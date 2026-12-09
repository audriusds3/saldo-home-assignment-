# Currency rate widget: automated tests

Every time a developer changes the [historical currency rate widget](https://www.xe.com/currencytables/), these
tests open the widget in a real browser, use it the way a customer would, and check what it shows against the facts the team knows for certain.
If something is wrong, the result says which check failed and what was on screen at that moment.

They automate the core of the manual check that used to happen before each release. They verify one known day (two rates) and that the controls drive the table; they do not verify every rate. A full round takes under a minute.

> Engineers: setup, commands and code structure are in [For engineers](#for-engineers), at the bottom.

## Current status

On 2026-12-09 all five tests passed on the author's machine. There is no automatic run yet, and the tests visit a live website that we do not own.

- Run once at a time, a full round of five tests takes under a minute. In five rounds spaced two minutes apart, all 20 test runs passed (measured when there were four tests, before test 3 was split in two).
- Run ten rounds back to back (40 runs in four minutes), only 24 passed (60%). Most failures were the website refusing the test browser, which the result labels "ENVIRONMENT PROBLEM". So run the tests when needed, not in a tight loop.
- Not yet proven: the automatic run after every change (it needs the code on GitHub first) and the published report link. Once those exist, the link to the latest report goes here.

## What is checked

The assignment allowed at most four tests. There are five: test 3 was split in two on purpose (see below the table). Each test is named after what it proves.

| # | Test | What it does | Why it matters |
|---|---|---|---|
| 1 | **shows the known EUR rates for 1 February 2023** | Chooses Euro and 1 February 2023 and presses Confirm. Checks that 1 EUR is worth exactly 1.0918121631244302 US dollars and 0.8871386636267415 British pounds, to the last digit. | These are the two rates the team knows for certain. If this fails, the widget is showing wrong numbers. |
| 2 | **a shared link opens the table it describes** | Opens a link straight to the US dollar table for 1 February 2023, the way a customer would from an email or bookmark. Checks that the form already shows US dollars and that date, that the table below matches, that 1 EUR costs exactly 1.0918121631244302 USD, and that the table has all its currencies (not cut short). | Customers arrive through shared links, not only through the form. If a link opens the wrong table, or the form and the table disagree, the customer is misled. |
| 3 | **switching the currency shows the table for the new currency** | Starts on the Euro table for 1 February 2023, switches to US dollars and confirms. Checks that the title, the date shown on the table and the page address are all for US dollars, and that the dollar table agrees with the euro table (1 EUR costs exactly 1.0918121631244302 USD). | The worst thing a rates widget can do is show believable numbers for the wrong currency. |
| 4 | **changing the date shows the rates for the new day** | Starts on the Euro table for 1 February 2023, moves the date to 2 February 2023 and confirms. Checks that the title, the date shown on the table and the page address all match, and that the US dollar rate is a proper number that is no longer the 1 February one. | The same danger for the day: yesterday's numbers under today's date, or the same numbers for every day. |
| 5 | **says so when a date has no rates, and clears the previous table** | Starting from a table with rates, asks for the euro on 31 December 1998, before the euro existed. Checks that a message says rates are not available and that the old rates are gone. | When there is nothing to show, the customer must be told, and must not be left looking at another day's numbers. |

**Why five and not four.** Test 3 used to change the currency and then the date in one go. When it failed, nobody could tell from the title which of the two controls was broken, and the second half never ran if the first half failed, so a date problem could hide behind a currency problem. Splitting it gives each control its own test, its own name in the report and its own pass or fail. The cost is one more page load per round, and a fifth test beyond the assignment's limit of four. If the team must stay at four, the first candidate to merge back is tests 3 and 4. I would not drop or weaken any other.

## How to read a result

Open the report (the link is in "Current status"). Each test appears as a short list of sentences:

- **Given** is where the test starts, **When** is what the customer does, and **Then / And** are the things that must be true afterwards.
- A green tick means that sentence held. If a test fails, the **first red sentence** is where it broke. Click it to see what was expected and what the widget actually showed. A screenshot of the page at that moment is attached.
- Each test also carries a note, "What this proves", in plain words.
- Ignore "Before Hooks", "After Hooks" and the file names on the right; they are for engineers.

![What a passing test looks like in the report](docs/report-example.png)

A failure that says **ENVIRONMENT PROBLEM, NOT A WIDGET DEFECT** means the website itself refused the test browser (it blocks bursts of automated visits). It says nothing about the widget. Run the tests again a few minutes later.

## What was deliberately left out, and why

| Left out | Why |
|---|---|
| **Choosing today's date** | The widget shows nothing sensible for today until that day's rates exist. Rates appear to be published once a day (every table is stamped 17:00 UTC; I could not confirm the publication time), yet the calendar already offers today. So what the widget shows depends on the time of day the test runs. A test would then pass or fail with the clock, not with the widget, and a test nobody can trust is worse than none. Test 5 covers the "no rates for this date" behaviour on a date that never changes. Worth adding if the team can control which date and data the widget sees. What the widget should do here is an open question for the product team (Q-3 in the bug list). |
| **Cross-checking the whole table** (the EUR and USD tables agree for all 178 currencies) | I built this and confirmed with a throw-away script (not kept in this repository) that the two tables agree to about 15 decimal places on two different days, and that the check fails when a rate is changed by 0.01%. I dropped it for value. Both tables come from the same stored rates, so it can only catch faults in how the widget converts between currencies. A rate that is wrong in the data itself would pass. Switching currency is already tested on a real row in test 3. It also needs two page loads, and the website blocks bursts of automated visits. It is the first thing to add back if a sixth test is allowed or a conversion fault ever slips through. |
| **Broken or unusual web links** | Real problems (see the bug list), but the customer sees "Page not found", which is annoying and not misleading. First candidate for a sixth test. |
| **Other browsers and phones** | Only Chrome on a computer. The rates come from the same data on every device, so the five tests give more value than repeating one test on four browsers. The calendar is the part most likely to differ and the next thing to cover. |
| **Every currency and every date** | One known day covers the main flow. More dates, and a real check that other rates are correct, need more known-correct rates, which only the business can supply. |
| **Sorting the table** | A convenience feature; if it breaks, rates are not wrong. |
| **Appearance, accessibility, speed** | Valuable, but they answer different questions from "are the rates right?". |
| **A second, independent source of rates** | We only have one fact we are sure of. Tests 2 and 3 check it from both sides, in the EUR table and in the USD table, but nothing checks other rates. |
| **Testing against fake data instead of the live website** | The tests use the real website, so they can fail for reasons the team does not control, such as an outage or the site blocking test visits. In a real team these tests would run against a test version of the widget with fixed data, which would make them steadier and faster. |

## Problems found in the widget

While exploring the widget I found several problems and a couple of questions for the product team. They are
described, with how to see each one, in [BUGS.md](BUGS.md). None of them is covered by the five tests: the tests are
there to guard what must never break, and the list is there to be prioritised.

---

## For engineers

The sections above are for everyone. This one is for people who run or change the tests.

Stack: [Playwright](https://playwright.dev) with TypeScript, Chromium, one test at a time.

### Running the tests

You need [Node.js](https://nodejs.org) 22 or newer (CI uses 22; developed on 26). Versions are pinned by `package-lock.json`.

```bash
npm ci                              # install, once
npx playwright install chromium     # download the browser, once
npm test                            # run the five scenarios
npm run report                      # open the HTML report
```

| Command | Use |
|---|---|
| `npm run check` | Type-check and lint. Lint forbids fixed waits, conditions inside tests and other habits that make tests flaky or hard to read |
| `npm run test:headed` | Watch the browser while the tests run |
| `npm run test:ui` | Step through a test interactively, with time travel |
| `npx playwright test -g "known EUR rates"` | Run one scenario |
| `BASE_URL=https://staging.example.com npm test` | Run against another environment |

### After every change (CI)

[.github/workflows/tests.yml](.github/workflows/tests.yml) runs type-check and lint (one job) and the tests (another job, so a lint mistake never hides the test result) on every push and pull
request, on demand, and every morning at 08:00 UTC. The HTML report is attached to each run under
**Artifacts → playwright-report**, and published to GitHub Pages from the main branch so non-technical colleagues can open it.
Never two rounds at once: the site blocks bursts of automated traffic.

### When a test fails

1. **Read the red step and its message.** Messages stand on their own, for example, under the step
   "And 1 EUR is worth exactly 1.0918121631244302 USD and 0.8871386636267415 GBP": `Expected: "1.0918121631244302"  Received: "1.09"`.
2. **Look at the screenshot** attached to the test: the page at the moment of failure.
3. **Open the trace** to replay the test step by step, with the page as it looked at each one.

| Failing scenario | Likely meaning |
|---|---|
| 1 only | The rates shown are wrong, or rounded differently |
| 2 only | A link no longer opens the table it describes, the form does not show the link's currency or date, or the table is cut short |
| 3 | The currency control no longer drives the table or the link |
| 4 | The date control no longer drives the table or the link, or the rates do not change with the date |
| 5 | The "no rates" message is gone, or old rates stay on screen |
| All five at the first step | The page did not load: see below |

**"ENVIRONMENT PROBLEM, NOT A WIDGET DEFECT ... HTTP 403"** means xe.com's bot protection refused the test browser.
It happens when the site is hit too often in a short time. Wait a few minutes and run again. We do not try to disguise
the test browser. GitHub's shared runners may be blocked more often than a developer's machine; if so, the answer is a
self-hosted runner or a test environment, not a weaker test.

In CI a failed test is retried once. A test that passes on the retry is reported as **flaky**, not passed, so it stays visible.

### How the code is organised

```
tests/currency-tables.spec.ts       the five scenarios: steps and checks only, no selectors, no logic
src/fixtures.ts                     hands every test a ready-to-use widget; handles the cookie banner and 403 reporting
src/pages/currency-tables.page.ts   how to operate the widget: pick a currency, pick a date, read the table
src/data/known-rates.ts             the facts: known rates, dates
playwright.config.ts                timeouts, retries, reporting
eslint.config.mjs                   lint rules
```

Common changes:

- **Add or change a known rate:** edit `KNOWN_DAY.rates` in [src/data/known-rates.ts](src/data/known-rates.ts).
  To check one more currency, add `CHF: '...'` there and one line to scenario 1's rates step.
- **The widget's markup changed:** update the locators in [src/pages/currency-tables.page.ts](src/pages/currency-tables.page.ts). Tests do not contain selectors.

Design choices worth knowing:

- **Rates are compared as text, not numbers.** `1.0918121631244302` has 17 significant digits; comparing as text checks every digit as the user sees it.
- **Tests drive the real page.** Scenario 1 goes through the full form, scenario 2 opens a link directly (that is what it tests), and scenarios 3, 4 and 5 start from a direct link to save time.
- **No fixed waits.** Every check waits for the page to reach the expected state and fails with what it saw.
- **Tests share nothing.** Each starts in a fresh browser and can run alone or in any order.
- **Scenario 5 relies on there being no EUR data before 1999.** If the data vendor ever backfills those days, pick another day without data in `src/data/known-rates.ts`.
- **Steps are the report.** Each scenario is wrapped in `test.step` blocks worded as Given / When / Then; the HTML report shows them as a readable list.

### Left out for technical reasons

| Left out | Why |
|---|---|
| **Automatic formatting** | Lint is set up; a formatter (Prettier) is not, since there is one author. Add it when a second person contributes. |
| **Tests below the user interface (API)** | In a real team these would be the faster, steadier layer. We do not own xe.com's API, so everything goes through the page. |
| **Cross-browser** | Chromium only. Adding Firefox or WebKit is three lines in `playwright.config.ts`. |
| **Test environment with fixed data** | The tests use the live site and can fail for reasons outside the team's control. In a real team they would run against an environment with fixed data. |
