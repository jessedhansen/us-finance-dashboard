# USFinance.io

Live US budget, spending, inflation and jobs dashboard. Hosted on Vercel.

- `src/components/FinancialDashboard.jsx`: the page
- `api/`: one file per endpoint, e.g. `api/treasury.js` is `/api/treasury`

| Tab | Endpoint | Source |
| --- | --- | --- |
| Budget, Trends | `/api/treasury` | Treasury `/v1/accounting/mts/mts_receipts_outlays_deficit_surplus` |
| Budget pie chart | `/api/spending` | Treasury `/v1/accounting/mts/mts_table_9` |
| Inflation, Jobs | `/api/economy` | Bureau of Labor Statistics |

Ready for new features: `balance_sheets`, `debt_outstanding`, `interest_expense`,
`mts_table9`, `receipts_by_department`, `revenue_collections`.

`npm start` runs the page locally using the deployed endpoints. Pushing to `main` deploys.

Optional: set `BLS_API_KEY` in Vercel (Settings > Environment Variables) for a higher
BLS request limit. Never commit keys or put them in `REACT_APP_` variables.
