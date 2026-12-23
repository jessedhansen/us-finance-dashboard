import { createDatasetHandler } from './_lib/fiscalData.js';

export default createDatasetHandler(
  'U.S. Treasury: Historical Debt Outstanding',
  '/v2/accounting/od/debt_outstanding'
);
