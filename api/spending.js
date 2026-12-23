// Spending by category (budget function) per fiscal year, in billions of dollars.
// MTS Table 9 is used because it is updated monthly and adds up to total outlays.
import { createHandler, fetchAllFiscalData, toNumber } from './_lib/fiscalData.js';

export default createHandler('U.S. Treasury: Monthly Treasury Statement, Table 9', async () => {
  const rows = await fetchAllFiscalData('/v1/accounting/mts/mts_table_9', {
    fields:
      'record_date,record_fiscal_year,line_code_nbr,classification_desc,current_fytd_rcpt_outly_amt',
    // record type F = the budget function rows, without receipts or totals
    filter: 'record_type_cd:eq:F,record_fiscal_year:gte:2015',
    sort: '-record_date',
  });

  const years = {};
  for (const row of rows) {
    const amount = toNumber(row.current_fytd_rcpt_outly_amt);
    if (amount === null) continue;
    const year = (years[row.record_fiscal_year] ??= {
      through: row.record_date,
      categories: [],
    });
    // Amounts are year-to-date, so only the newest month of each year counts.
    if (row.record_date !== year.through) continue;
    year.categories.push({
      name: row.classification_desc,
      value: Math.round(amount / 1e7) / 100,
    });
  }
  for (const year of Object.values(years)) {
    year.categories.sort((a, b) => b.value - a.value);
  }
  return { data: years };
});
