// Receipts, outlays and deficit per fiscal year, in billions of dollars.
import { createHandler, fetchAllFiscalData, toNumber } from './_lib/fiscalData.js';

const round = (value) => Math.round(value * 100) / 100;

export default createHandler('U.S. Treasury: Monthly Treasury Statement', async () => {
  const rows = await fetchAllFiscalData(
    '/v1/accounting/mts/mts_receipts_outlays_deficit_surplus',
    { filter: 'record_fiscal_year:gte:2015', sort: '-record_date' }
  );

  const years = {};
  for (const row of rows) {
    const field = { Receipts: 'revenue', Outlays: 'spent' }[row.amt_category];
    const millions = toNumber(row.mil_amt);
    if (!field || millions === null) continue;

    const year = (years[row.record_fiscal_year] ??= {
      year: Number(row.record_fiscal_year),
      revenue: 0,
      spent: 0,
      months: 0,
      through: row.record_date, // rows are newest first
    });
    year[field] += millions / 1000;
    if (field === 'revenue') year.months += 1;
  }

  for (const year of Object.values(years)) {
    year.deficit = round(year.spent - year.revenue);
    year.revenue = round(year.revenue);
    year.spent = round(year.spent);
    year.complete = year.months === 12;
  }
  return { data: years };
});
