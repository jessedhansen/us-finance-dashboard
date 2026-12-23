import { createDatasetHandler } from './_lib/fiscalData.js';

export default createDatasetHandler(
  'U.S. Treasury: Balance Sheets',
  '/v2/accounting/od/balance_sheets'
);
