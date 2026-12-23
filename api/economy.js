// Inflation and jobs data from the Bureau of Labor Statistics.
// Works without a key (25 requests a day). For a higher limit, set BLS_API_KEY in Vercel.
import { createHandler, toNumber } from './_lib/fiscalData.js';

const SERIES = {
  cpi: 'CUUR0000SA0', // CPI-U, all items, not seasonally adjusted
  payrolls: 'CES0000000001', // thousands
  hourlyWage: 'CES0500000003',
  unemploymentRate: 'LNS14000000',
  employed: 'LNS12000000', // thousands
  unemployed: 'LNS13000000', // thousands
  participationRate: 'LNS11300000',
};

const load = async () => {
  const key = process.env.BLS_API_KEY;
  const endYear = new Date().getUTCFullYear();
  const response = await fetch(
    `https://api.bls.gov/publicAPI/${key ? 'v2' : 'v1'}/timeseries/data/`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        seriesid: Object.values(SERIES),
        startyear: String(endYear - 3),
        endyear: String(endYear),
        ...(key && { registrationkey: key }),
      }),
      signal: AbortSignal.timeout(20000),
    }
  );
  if (!response.ok) throw new Error(`BLS API returned ${response.status}`);
  const body = await response.json();
  if (body.status !== 'REQUEST_SUCCEEDED') {
    throw new Error(`BLS API: ${(body.message || []).join(' ') || body.status}`);
  }

  // Monthly values, newest first. Months BLS did not publish are null.
  const series = Object.fromEntries(
    Object.entries(SERIES).map(([name, id]) => {
      const found = body.Results.series.find((s) => s.seriesID === id);
      const points = (found?.data || [])
        .filter((p) => /^M(0[1-9]|1[0-2])$/.test(p.period))
        .map((p) => ({ month: `${p.year}-${p.period.slice(1)}`, value: toNumber(p.value) }));
      if (points.length === 0) throw new Error(`BLS API returned no data for ${id}`);
      return [name, points];
    })
  );

  const cpi = new Map(series.cpi.map((p) => [p.month, p.value]));
  const inflation = series.cpi
    .slice(0, 24)
    .map(({ month, value }) => {
      const [year, mm] = month.split('-');
      const yearAgo = cpi.get(`${year - 1}-${mm}`);
      return {
        month,
        rate: value && yearAgo ? Math.round((value / yearAgo - 1) * 1000) / 10 : null,
      };
    })
    .reverse();

  const latest = (name) => series[name].find((p) => p.value !== null);
  const [current, previous] = series.payrolls;
  return {
    inflation,
    jobs: {
      payrollMonth: current.month,
      payrollChange:
        current.value !== null && previous?.value != null
          ? (current.value - previous.value) * 1000
          : null,
      totalPayrolls: current.value * 1000,
      hourlyWage: latest('hourlyWage').value,
      householdMonth: latest('unemploymentRate').month,
      unemploymentRate: latest('unemploymentRate').value,
      employed: latest('employed').value * 1000,
      unemployed: latest('unemployed').value * 1000,
      participationRate: latest('participationRate').value,
    },
  };
};

// BLS publishes monthly; six hours of caching keeps us inside the daily limit.
export default createHandler('U.S. Bureau of Labor Statistics', load, 21600);
