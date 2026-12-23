// Spending per fiscal year, in billions of dollars, as nested lists:
//   categories: by budget function, each with its sub-categories
//   groups: entitlements, interest, everything else
import { createHandler, fetchAllFiscalData, toNumber } from './_lib/fiscalData.js';

const ENTITLEMENTS = 'Entitlements';
const INTEREST = 'Interest on the debt';
const OTHER = 'Everything else';

// Sub-categories made up mainly of benefits owed by law to everyone who qualifies.
const ENTITLEMENT_ITEMS = {
  'Social Security': /./,
  Medicare: /./,
  Health: /^Health care services/,
  'Income Security': /^(Federal employee retirement|Food and nutrition|General retirement|Other income security|Unemployment)/,
  'Veterans Benefits and Services': /^(Income security for veterans|Veterans education)/,
};

const RENAME = [
  [/^Health care services$/, 'Medicaid and other health care services'],
  [/^General retirement and disability insurance.*/, 'General retirement and disability (not Social Security)'],
  [/^Other income security$/, 'Other income security (SSI, tax credits, family aid)'],
];

const groupOf = (category, item) => {
  if (category === 'Net Interest') return INTEREST;
  return ENTITLEMENT_ITEMS[category]?.test(item) ? ENTITLEMENTS : OTHER;
};

const round = (value) => Math.round(value * 100) / 100;

// Turns { name: amount or nested object } into a sorted list with totals.
const toList = (tree) =>
  Object.entries(tree)
    .map(([name, value]) => {
      if (typeof value === 'number') return { name, exact: value };
      const items = toList(value);
      const exact = items.reduce((sum, item) => sum + item.exact, 0);
      // A category with a single part doesn't need another level.
      if (items.length === 1) {
        const [only] = items;
        return { name: only.name.toLowerCase() === name.toLowerCase() ? name : only.name, exact, items: only.items };
      }
      return { name, exact, items };
    })
    .sort((a, b) => b.exact - a.exact);

const clean = (list) =>
  list.map(({ name, exact, items }) => ({
    name,
    value: round(exact),
    ...(items && { items: clean(items) }),
  }));

export default createHandler('U.S. Treasury: Monthly Treasury Statement, Table 9', async () => {
  const rows = await fetchAllFiscalData(
    '/v1/accounting/mts/mts_table_9_outlays_functions_subfunctions',
    {
      fields:
        'record_date,record_fiscal_year,function_desc,sub_function_desc,current_fytd_outly_amt,src_line_nbr',
      filter: 'record_fiscal_year:gte:2015',
      sort: '-record_date,src_line_nbr',
    }
  );

  const years = {};
  for (const row of rows) {
    const amount = toNumber(row.current_fytd_outly_amt);
    if (amount === null) continue;
    const year = (years[row.record_fiscal_year] ??= {
      through: row.record_date,
      categories: {},
      groups: { [ENTITLEMENTS]: {}, [INTEREST]: {}, [OTHER]: {} },
    });
    // Amounts are year-to-date, so only the newest month of each year counts.
    if (row.record_date !== year.through) continue;

    const category = row.function_desc;
    const item = RENAME.reduce((name, [from, to]) => name.replace(from, to), row.sub_function_desc);
    const group = year.groups[groupOf(category, row.sub_function_desc)];
    for (const parent of [year.categories, group]) {
      const list = (parent[category] ??= {});
      list[item] = (list[item] || 0) + amount / 1e9;
    }
  }

  const data = {};
  for (const [name, year] of Object.entries(years)) {
    const { [INTEREST]: interest, ...others } = year.groups;
    const groups = toList({ ...others, [INTEREST]: interest['Net Interest'] });
    const order = [ENTITLEMENTS, INTEREST, OTHER];
    groups.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
    data[name] = {
      through: year.through,
      categories: clean(toList(year.categories)),
      groups: clean(groups),
    };
  }
  return { data };
});
