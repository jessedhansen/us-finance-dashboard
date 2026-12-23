// Shared helpers for the Treasury Fiscal Data API (public, no key needed).
// Folders starting with "_" are not turned into endpoints by Vercel.
const BASE_URL = 'https://api.fiscaldata.treasury.gov/services/api/fiscal_service';

export async function fetchFiscalData(endpoint, params = {}) {
  const query = Object.entries(params)
    .map(([key, value]) => `${key}=${value}`)
    .join('&');
  const response = await fetch(`${BASE_URL}${endpoint}?${query}`, {
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) {
    throw new Error(`Treasury API returned ${response.status} for ${endpoint}`);
  }
  const body = await response.json();
  if (!Array.isArray(body.data) || body.data.length === 0) {
    throw new Error(`Treasury API returned no data for ${endpoint}`);
  }
  return body;
}

// The API sends missing values as the string "null".
export const toNumber = (value) => {
  const number = parseFloat(value);
  return Number.isFinite(number) ? number : null;
};

// Fetches every page, so totals are never added up from an incomplete set of rows.
export async function fetchAllFiscalData(endpoint, params) {
  const getPage = (page) =>
    fetchFiscalData(endpoint, { ...params, 'page[size]': 10000, 'page[number]': page });
  const first = await getPage(1);
  const rest = await Promise.all(
    Array.from({ length: first.meta['total-pages'] - 1 }, (_, i) => getPage(i + 2))
  );
  return [first, ...rest].flatMap((page) => page.data);
}

// Wraps a loader as an endpoint. Errors are reported, never replaced by made-up data.
export function createHandler(source, load, cacheSeconds = 3600) {
  return async function handler(req, res) {
    try {
      const result = await load();
      res.setHeader(
        'Cache-Control',
        `public, s-maxage=${cacheSeconds}, stale-while-revalidate=86400`
      );
      res.status(200).json({
        success: true,
        source,
        timestamp: new Date().toISOString(),
        ...result,
      });
    } catch (error) {
      console.error(`${source}:`, error.message);
      res.setHeader('Cache-Control', 'no-store');
      res.status(502).json({ success: false, source, error: error.message });
    }
  };
}

// Endpoint that passes through the newest rows of one dataset.
export const createDatasetHandler = (source, endpoint) =>
  createHandler(source, async () => {
    const { data, meta } = await fetchFiscalData(endpoint, {
      sort: '-record_date',
      'page[size]': 500,
    });
    return { data, meta };
  });
