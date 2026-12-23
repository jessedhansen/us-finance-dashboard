import { createDatasetHandler } from './_lib/fiscalData.js';

export default createDatasetHandler(
  'U.S. Treasury: Interest Expense on the Public Debt',
  '/v2/accounting/od/interest_expense'
);
