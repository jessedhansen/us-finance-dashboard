import React, { useState } from 'react';
import {
  BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { card, heading, note, monthLabel, useApi, Status, Stat } from './shared';
import SpendingBreakdown, { billions } from './SpendingBreakdown';
import JobRevisions from './JobRevisions';

const TABS = [
  { id: 'overview', label: 'Budget' },
  { id: 'historical', label: 'Trends' },
  { id: 'inflation', label: 'Inflation' },
  { id: 'jobs', label: 'Jobs' },
];

const millionsOfPeople = (value) => `${(value / 1e6).toFixed(1)}M`;

const FinancialDashboard = () => {
  const [currentPage, setCurrentPage] = useState('overview');
  const [chosenYear, setChosenYear] = useState(null);
  const budget = useApi('/api/treasury');
  const spending = useApi('/api/spending');
  const economy = useApi('/api/economy');

  const years = Object.values(budget.result?.data || {}).sort((a, b) => b.year - a.year);
  const current = years.find((y) => y.year === chosenYear) || years[0];
  const currentSpending = current && spending.result?.data[current.year];
  const trends = [...years].reverse().map((y) => ({ ...y, label: y.complete ? `${y.year}` : `${y.year} YTD` }));

  const inflation = economy.result?.inflation;
  const latestInflation = inflation && [...inflation].reverse().find((p) => p.rate !== null);
  const jobs = economy.result?.jobs;

  const source = {
    inflation: 'U.S. Bureau of Labor Statistics',
    jobs: 'U.S. Bureau of Labor Statistics; past versions from FRED, Federal Reserve Bank of St. Louis',
  }[currentPage] || 'U.S. Treasury Fiscal Data';

  return (
    <div style={{ background: '#f8f9fa', minHeight: '100vh', fontFamily: 'sans-serif' }}>
      <div style={{ background: 'white', borderBottom: '1px solid #e5e7eb', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: '700' }}>USFinance.io 💰</h1>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setCurrentPage(tab.id)}
                style={{
                  padding: '10px 16px', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: '500',
                  background: currentPage === tab.id ? '#2563eb' : 'transparent',
                  color: currentPage === tab.id ? 'white' : '#666',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '32px 16px' }}>
        {currentPage === 'overview' && (
          <>
            <h2 style={heading}>Federal Budget Analysis</h2>
            {!current ? <Status loading={budget.loading} /> : (
              <>
                <div style={{ marginBottom: '24px', display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
                  <label htmlFor="year" style={{ fontSize: '16px', fontWeight: '500' }}>Fiscal year:</label>
                  <select
                    id="year"
                    value={current.year}
                    onChange={(e) => setChosenYear(Number(e.target.value))}
                    style={{ padding: '10px 15px', fontSize: '16px', borderRadius: '6px', border: '1px solid #ddd', background: 'white' }}
                  >
                    {years.map((y) => (
                      <option key={y.year} value={y.year}>{y.year}{y.complete ? '' : ' (year to date)'}</option>
                    ))}
                  </select>
                  <span style={note}>
                    {current.complete
                      ? `Full year: October ${current.year - 1} to September ${current.year}`
                      : `Year to date: October ${current.year - 1} to ${monthLabel(current.through, 'long')}`}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '24px' }}>
                  <Stat label="Budget (Tax Revenue)" value={billions(current.revenue)} color="#16a34a" />
                  <Stat
                    label={current.deficit >= 0 ? 'Deficit (Overspending)' : 'Surplus'}
                    value={billions(Math.abs(current.deficit))}
                    color={current.deficit >= 0 ? '#dc2626' : '#16a34a'}
                  />
                  <Stat label="Total Spent" value={billions(current.spent)} color="#2563eb" />
                </div>

                <div style={card}>
                  <h3 style={{ marginTop: 0 }}>Where the Money Goes ({current.year})</h3>
                  {currentSpending ? (
                    <>
                      {currentSpending.through !== current.through && (
                        <p style={note}>Categories are available through {monthLabel(currentSpending.through, 'long')}.</p>
                      )}
                      <SpendingBreakdown
                        key={current.year}
                        spending={currentSpending}
                        revenue={current.revenue}
                        deficit={current.deficit}
                      />
                    </>
                  ) : <Status loading={spending.loading} />}
                </div>
              </>
            )}
          </>
        )}

        {currentPage === 'historical' && (
          <>
            <h2 style={heading}>Spending & Deficit Trends</h2>
            {!current ? <Status loading={budget.loading} /> : (
              <div style={card}>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={trends}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" />
                    <YAxis width={64} tickFormatter={(v) => `$${v / 1000}T`} />
                    <Tooltip formatter={billions} />
                    <Legend />
                    <Bar dataKey="revenue" name="Budget (Revenue)" stackId="spent" fill="#16a34a" isAnimationActive={false} />
                    <Bar dataKey="deficit" name="Deficit (Overspending)" stackId="spent" fill="#dc2626" isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
                <p style={{ ...note, marginBottom: 0 }}>
                  By fiscal year. The full height of each bar is total spending. YTD = year to date.
                </p>
              </div>
            )}
          </>
        )}

        {currentPage === 'inflation' && (
          <>
            <h2 style={heading}>Inflation Rate Monitor</h2>
            {!latestInflation ? <Status loading={economy.loading} /> : (
              <>
                <div style={{ maxWidth: '360px', marginBottom: '24px' }}>
                  <Stat label={`Annual inflation, ${monthLabel(latestInflation.month)}`} value={`${latestInflation.rate.toFixed(1)}%`} color="#c2410c" />
                </div>
                <div style={card}>
                  <ResponsiveContainer width="100%" height={400}>
                    <LineChart data={inflation}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="month" tickFormatter={(m) => monthLabel(m)} minTickGap={24} />
                      <YAxis width={48} tickFormatter={(v) => `${v}%`} />
                      <Tooltip labelFormatter={(m) => monthLabel(m)} formatter={(v) => `${v.toFixed(1)}%`} />
                      <Line type="linear" dataKey="rate" name="Inflation" stroke="#ea580c" strokeWidth={3} dot={{ r: 3 }} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                  <p style={{ ...note, marginBottom: 0 }}>
                    Consumer Price Index (CPI-U), change from the same month a year earlier.
                    {inflation.some((p) => p.rate === null) && ' Gaps are months without published data to compare.'}
                  </p>
                </div>
              </>
            )}
          </>
        )}

        {currentPage === 'jobs' && (
          <>
            <h2 style={heading}>Employment Reports</h2>
            {!jobs ? <Status loading={economy.loading} /> : (
              <>
                <h3>Establishment Survey, {monthLabel(jobs.payrollMonth, 'long')}</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>
                  <Stat
                    label="Change in jobs from prior month"
                    value={jobs.payrollChange === null ? 'Not available' : `${jobs.payrollChange > 0 ? '+' : ''}${jobs.payrollChange.toLocaleString('en-US')}`}
                    color={jobs.payrollChange < 0 ? '#dc2626' : '#16a34a'}
                  />
                  <Stat label="Total jobs" value={millionsOfPeople(jobs.totalPayrolls)} color="#2563eb" />
                  <Stat label="Average hourly wage" value={`$${jobs.hourlyWage.toFixed(2)}`} color="#7c3aed" />
                </div>
                <h3 style={{ marginTop: '32px' }}>Household Survey, {monthLabel(jobs.householdMonth, 'long')}</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>
                  <Stat label="Unemployment rate" value={`${jobs.unemploymentRate.toFixed(1)}%`} color="#2563eb" />
                  <Stat label="Employed" value={millionsOfPeople(jobs.employed)} color="#16a34a" />
                  <Stat label="Unemployed" value={millionsOfPeople(jobs.unemployed)} color="#dc2626" />
                  <Stat label="Labor force participation" value={`${jobs.participationRate.toFixed(1)}%`} color="#7c3aed" />
                </div>
                <p style={note}>The latest monthly figures are preliminary and may be revised.</p>
              </>
            )}
            <JobRevisions />
          </>
        )}
      </div>

      <div style={{ background: '#1a202c', color: 'white', padding: '32px 20px', textAlign: 'center', marginTop: '40px' }}>
        <p>USFinance.io - US Government Financial Data</p>
        <p style={{ color: '#a0aec0', fontSize: '13px' }}>Source: {source}. Not affiliated with the U.S. government.</p>
      </div>
    </div>
  );
};

export default FinancialDashboard;
