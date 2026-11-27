# HearthLedger — Household Budget Site

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/idham-munandar/hearthledger-household-budget/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/idham-munandar/hearthledger-household-budget/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

HearthLedger is a calm, private household budget tracker that runs entirely
in the browser from its own static files — no server, no account, no network.
It opens with realistic demo books for a fictional household (the Hartleys)
and every figure can be changed, added to or deleted; edits persist in the
browser's local storage on the device.

## What it does

- **Dashboard** — total balance, this month's income vs spending, savings
  rate, a six-month cash-flow bar chart, a spending-by-category donut,
  recent activity, upcoming bills and a budget watch list.
- **Transactions** — the full ledger with search, category and type
  filters, and working add / edit / delete through a modal form.
- **Budgets** — a monthly limit per category with progress bars, spent vs
  remaining, amber warnings at 75% and red over-budget highlighting;
  limits are editable and new budgets can be added.
- **Goals** — savings goals with progress rings, remaining amounts and
  target dates; add funds in place or create a new goal.
- **Bills** — recurring bills in due-date order with paid / due-soon /
  overdue status and a mark-paid toggle; new bills can be added.
- **Reports** — a six-month income vs spending trend, a per-month category
  breakdown table with a month switcher, and headline statistics.

The layout is a sidebar on desktop and a bottom navigation bar on phones.
All charts are hand-drawn inline SVG; the type is the system font stack;
there are no external requests of any kind.

## Layout of this entry

- `main.ts` — the hand-in program: copies `app/` and `screenshots/` to the
  output directory and writes `dossier.json` with the vendored library.
- `app/` — the site itself (plain HTML, CSS and JavaScript, no build step).
  Serve it with any static server, e.g. `node serve.ts`, then open the page.
- `screenshots/` — real renders of the running site (desktop and phone).
- `vendor/makefun-frontend.ts` — the kit's dossier library, unchanged.
