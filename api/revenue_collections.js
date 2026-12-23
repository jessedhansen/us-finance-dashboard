import { createDatasetHandler } from './_lib/fiscalData.js';

export default createDatasetHandler(
  'U.S. Treasury: U.S. Government Revenue Collections',
  '/v2/revenue/rcm'
);
