import { createDatasetHandler } from './_lib/fiscalData.js';

export default createDatasetHandler(
  'U.S. Treasury: Receipts by Department',
  '/v1/accounting/od/receipts_by_department'
);
