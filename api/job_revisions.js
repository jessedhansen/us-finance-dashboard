// How each month's job change was first reported, and how it was revised.
// FRED keeps every past version of the BLS payroll series. Needs FRED_API_KEY in Vercel.
import { createHandler, toNumber } from './_lib/fiscalData.js';

const FIRST_MONTH = '2015-01';

const load = async () => {
  const key = process.env.FRED_API_KEY;
  if (!key) throw new Error('FRED_API_KEY is not set in Vercel');

  const query = new URLSearchParams({
    series_id: 'PAYEMS', // total nonfarm jobs, seasonally adjusted, thousands
    api_key: key,
    file_type: 'json',
    observation_start: '2014-12-01', // one month earlier, to calculate the first change
    realtime_start: '2015-01-15', // after December 2014 was published, before January 2015
    realtime_end: '9999-12-31',
  });
  const response = await fetch(`https://api.stlouisfed.org/fred/series/observations?${query}`, {
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`FRED API returned ${response.status}`);
  const { observations = [] } = await response.json();

  // Each row is a job total for one month, valid from realtime_start to realtime_end.
  const versions = {};
  const releases = new Set();
  for (const row of observations) {
    const jobs = toNumber(row.value);
    if (jobs === null) continue;
    (versions[row.date.slice(0, 7)] ??= []).push({ from: row.realtime_start, to: row.realtime_end, jobs });
    releases.add(row.realtime_start);
  }
  const releaseDates = [...releases].sort();
  const jobsAsOf = (month, date) =>
    versions[month]?.find((v) => v.from <= date && date <= v.to)?.jobs ?? null;

  const allMonths = Object.keys(versions).sort();
  const months = [];
  allMonths.forEach((month, index) => {
    if (month < FIRST_MONTH) return;
    const previous = allMonths[index - 1];
    const firstDate = versions[month].map((v) => v.from).sort()[0];
    const dates = releaseDates.filter((date) => date >= firstDate);
    const changeAsOf = (date) => {
      if (!date) return null;
      const now = jobsAsOf(month, date);
      const before = jobsAsOf(previous, date);
      return now === null || before === null ? null : Math.round((now - before) * 1000);
    };
    const first = changeAsOf(dates[0]);
    const latest = changeAsOf(dates[dates.length - 1]);
    if (first === null || latest === null) return;
    months.push({
      month,
      first,
      second: changeAsOf(dates[1]),
      third: changeAsOf(dates[2]),
      latest,
      revision: latest - first,
    });
  });
  if (months.length === 0) throw new Error('FRED API returned no usable data');
  return { months };
};

export default createHandler('FRED, Federal Reserve Bank of St. Louis (BLS data)', load, 21600);
