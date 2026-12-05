# Restaurant app automated UI checks

These Playwright checks run against the repository's local MSW demo mode. They do not need Supabase credentials and should not be pointed at a production deployment.

## Setup

```bash
npm install
npm install --save-dev @playwright/test
npx playwright install chromium
```

## Run

```bash
npx playwright test
npx playwright show-report
```

The Playwright config starts Vite with `VITE_DEMO_MODE=true` and `VITE_SHOW_DEMO_CREDENTIALS=true`. Each test saves a full-page PNG screenshot in its test output folder. The HTML report, screenshots, traces, and failure videos are written under `playwright-report/` and `test-results/`.

## Notes

- `Restaurant_Testing_Scenarios_300.xlsx` contains 300 documented scenarios in the supplied template.
- The initial Playwright suite is a smoke/regression starter set for the main role journeys and key pages. It does **not** yet automate all 300 spreadsheet scenarios.
- Actual Result, Executed By, and Attachments are intentionally blank; Status is `Not Run` until the suite is executed and evidence is reviewed.
- Demo data is browser-local and may persist between test cases in the same browser context. Add an explicit demo-state reset fixture before expanding destructive workflow coverage.
