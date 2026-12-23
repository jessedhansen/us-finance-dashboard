import { createDatasetHandler } from './_lib/fiscalData.js';

export default createDatasetHandler(
  'U.S. Treasury: Monthly Treasury Statement, Table 9',
  '/v1/accounting/mts/mts_table_9'
);
