# Currency rate widget — automated tests

Automated checks for the historical currency rate widget at [xe.com/currencytables](https://www.xe.com/currencytables/).
They run after every change and answer two questions: **does the widget still work, and if not, what broke?**

- Four scenarios, about 30 seconds in total.
- Every scenario is written as plain-language steps. The same steps appear in the report, so you can follow a test without reading code.
- Defects found while building this are listed in [BUGS.md](BUGS.md).

## What is tested

| # | Scenario (as named in the report) | What the test does | What it proves |
|---|---|---|---|
| 1 | **shows the known EUR rates for 1 February 2023** | Opens the widget, chooses EUR and 2023-02-01, presses Confirm. Checks that USD shows exactly `1.0918121631244302` and GBP exactly `0.8871386636267415`. | A user who picks a currency and a date sees the correct rates, to the last digit. This replaces the manual pre-release check. |
| 2 | **lists every currency once, with rates that agree with each other** | Opens the same table and checks it has enough currencies, none twice, and that in every row the two rate columns are each other's inverse. | The whole table can be trusted, not just the two rows we know by heart. |
| 3 | **switching the currency and the date shows the table for the new choice** | From the EUR table, switches to USD, then to 2023-02-02. After each switch, checks the heading, the date stamp and the link; also that the USD table agrees with the EUR one, and that the EUR rate changes with the date. | The table on screen is the one the user asked for, not another currency or day. |
| 4 | **says so when a date has no rates, and clears the previous table** | From a table with rates, asks for EUR on 1998-12-31 (the euro did not exist yet). Checks that a message appears and the old rates disappear. | When there is nothing to show, the user is told so and is not left looking at another day's rates. |

Why these four: 1 is the fact we know; 2 extends that trust to every row; 3 and 4 guard against the worst thing a
rates widget can do, which is to show plausible numbers for the wrong currency or day.

## Running the tests

You need [Node.js](https://nodejs.org) 22 or newer (CI uses 22; developed on 26). Versions are pinned by `package-lock.json`.

```bash
npm ci                              # install, once
npx playwright install chromium     # download the browser, once
npm test                            # run the four scenarios
npm run report                      # open the report in your browser
```

Other useful commands:

| Command | Use |
|---|---|
| `npm run test:headed` | Watch the browser while the tests run |
| `npm run test:ui` | Step through a test interactively, with time travel |
| `npx playwright test -g "known EUR rates"` | Run one scenario |
| `BASE_URL=https://staging.example.com npm test` | Run against another environment |

### After every change

[.github/workflows/tests.yml](.github/workflows/tests.yml) runs the tests on every push and pull request, on
demand, and every morning at 06:00 UTC. The report is attached to each run under **Artifacts → playwright-report**.

## Reading the report

Each scenario shows its steps, worded as Given / When / Then, and a "What this proves" note. A green tick next to a step means that
check passed. In a failed scenario the first red step is where it broke; open it to see what was expected and
what the widget showed.

## When a test fails

1. **Read the red step and its message.** Messages are written to be read on their own, for example
   under the step "And 1 EUR is worth exactly 1.0918121631244302 USD": `Expected: "1.0918121631244302"  Received: "1.09"`.
2. **Look at the screenshot** attached to the test. It shows the page at the moment of failure.
3. **Open the trace** (the "Traces" section of the failed test) to replay the test step by step, with the page as it looked at each one.

What each failure usually means:

| Failing scenario | Likely meaning |
|---|---|
| 1 only | The rates shown are wrong, or rounded differently |
| 2 only | A row is missing, duplicated, empty or contradicts itself; the message lists the rows |
| 3 | The currency or date controls no longer drive the table |
| 4 | The "no rates" message is gone, or old rates stay on screen |
| All four at the first step | The page did not load: see below |

**"ENVIRONMENT PROBLEM, NOT A WIDGET DEFECT ... HTTP 403"** means xe.com's bot protection refused the test
browser. It happens when the site is hit too often in a short time. Wait a few minutes and run again. To keep this
rare the tests run one at a time, and CI never runs two rounds at once. We do not try to disguise the test browser.

GitHub's shared runners may be blocked by the site more often than a developer's machine. If that happens, the run fails with the same "ENVIRONMENT PROBLEM" message; the answer is a self-hosted runner or a test environment, not a weaker test.

In CI a failed test is retried once. A test that passes on the retry is reported as **flaky**, not as passed, so it stays visible.

## How the code is organised

```
tests/currency-tables.spec.ts       the four scenarios: steps and checks only, no selectors, no logic
src/fixtures.ts                     hands every test a ready-to-use widget; handles the cookie banner
src/pages/currency-tables.page.ts   how to operate the widget: pick a currency, pick a date, read the table
src/data/known-rates.ts             the facts: known rates, dates, known issues
playwright.config.ts                timeouts, retries, reporting
BUGS.md                             defects found in the widget
```

Common changes:

- **Add or change a known rate:** edit `KNOWN_DAY.rates` in [src/data/known-rates.ts](src/data/known-rates.ts).
  To check one more currency, add `CHF: '...'` there and one step to scenario 1.
- **The widget's markup changed:** update the locators in [src/pages/currency-tables.page.ts](src/pages/currency-tables.page.ts). Tests do not contain selectors.

Design choices worth knowing:

- **Rates are compared as text, not numbers.** `1.0918121631244302` has 17 significant digits; comparing as text checks every digit exactly as the user sees it.
- **Tests drive the real page**, through the same controls a user clicks. Scenario 1 goes through the full form; the others start from a direct link to save time and to prove links work.
- **No fixed waits.** Every check waits for the page to reach the expected state and fails with what it saw instead.
- **Tests do not share anything.** Each starts in a fresh browser and can run alone or in any order.
- **Scenario 2 uses soft checks**, so one run reports every broken rule, not only the first.

## What is deliberately left out

There was room for four scenarios. These were considered and left out, in rough order of what I would add next:

| Left out | Why |
|---|---|
| **Today's date** | Left out because of the way the widget is made. Rates appear to be published once a day (every table is stamped 17:00 UTC; I could not confirm the publication time), and the calendar offers today's date before then. What the widget shows for today therefore depends on the time the test runs: early in the day there are no rates yet, later there are. A test would pass or fail with the clock, not with the widget, so it could not be relied on. Scenario 4 covers the "no rates for this date" behaviour on a date that never changes. Worth adding once the team can control the date and data the widget sees. |
| **Broken or unusual links** (BUG-03, BUG-04) | Real defects, but a "Page not found" is at least not misleading. Next candidate for a fifth scenario. |
| **Other browsers and phones** | Chromium on desktop only. The rates come from the same data everywhere, so the first four scenarios buy more than the same scenario on four browsers. Adding one is three lines in `playwright.config.ts`. |
| **Every currency and every date** | One known day plus consistency rules covers the logic. More dates need more known-correct rates from the business. |
| **Sorting the table** | Convenience feature; a failure does not show wrong rates. |
| **Checking rates against an independent source** | We only have one known fact. Scenario 2 and 3 check the table against itself instead. |
| **Linting and formatting** | Not set up for four scenarios and one author; add ESLint with the Playwright plugin and Prettier when a second person contributes. |
| **Visual appearance, accessibility, speed** | Valuable, but they answer different questions than "are the rates right". |
| **Tests below the user interface (API)** | In a real team these would be the faster and steadier layer. We do not own xe.com's API, so everything here goes through the page. |
| **Fake data instead of the live site** | The tests use the live site, so they can fail for reasons outside the team's control (outage, bot protection). In a real team I would run them against a test environment with fixed data. |
