import React, { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine, ResponsiveContainer } from 'recharts';
import { card, note, selectStyle, monthLabel, useApi, Status, Stat } from './shared';

const signed = (value) => (value === null ? '–' : `${value > 0 ? '+' : ''}${value.toLocaleString('en-US')}`);
const colorOf = (value) => (value < 0 ? '#dc2626' : value > 0 ? '#15803d' : '#666');
const shortMonth = (month) => monthLabel(month).split(' ')[0];
const total = (rows, field) => rows.reduce((sum, row) => sum + row[field], 0);

// Counts only months that have been reported more than once.
const tally = (rows) => {
  const revised = rows.filter((row) => row.second !== null);
  return {
    count: revised.length,
    down: revised.filter((row) => row.revision < 0).length,
    up: revised.filter((row) => row.revision > 0).length,
    average: revised.length ? Math.round(total(revised, 'revision') / revised.length) : 0,
  };
};

const cell = { padding: '9px 10px', textAlign: 'right', borderBottom: '1px solid #f0f0f0', whiteSpace: 'nowrap' };

const JobRevisions = () => {
  const { loading, result } = useApi('/api/job_revisions');
  const [chosenYear, setYear] = useState(null);
  const [month, setMonth] = useState('all');

  const title = <h3 style={{ marginTop: '40px' }}>How the Jobs Numbers Were Revised</h3>;
  if (!result) return <>{title}<Status loading={loading} /></>;

  const months = result.months;
  const years = [...new Set(months.map((row) => row.month.slice(0, 4)))].reverse();
  const year = chosenYear || years[0];
  const inYear = months.filter((row) => row.month.startsWith(year));
  const selected = inYear.find((row) => row.month === month);
  const yearTally = tally(inYear);
  const allTally = tally(months);

  return (
    <>
      {title}
      <p style={note}>
        Each month's job change is first reported within weeks, then updated as more employers respond and again in yearly
        corrections. Compare what was first reported with what the number is now.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center', marginBottom: '20px' }}>
        <label>Year:{' '}
          <select style={selectStyle} value={year} onChange={(e) => { setYear(e.target.value); setMonth('all'); }}>
            {years.map((y) => <option key={y}>{y}</option>)}
          </select>
        </label>
        <label>Month:{' '}
          <select style={selectStyle} value={month} onChange={(e) => setMonth(e.target.value)}>
            <option value="all">All months</option>
            {inYear.map((row) => <option key={row.month} value={row.month}>{monthLabel(row.month, 'long').split(' ')[0]}</option>)}
          </select>
        </label>
      </div>

      {selected ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '20px' }}>
          <Stat label="First reported" value={signed(selected.first)} color="#475569" />
          <Stat label="Second report" value={signed(selected.second)} color="#475569" />
          <Stat label="Third report" value={signed(selected.third)} color="#475569" />
          <Stat label="Number now" value={signed(selected.latest)} color="#2563eb" />
          <Stat
            label="Total revision"
            value={selected.second === null ? 'Not yet revised' : signed(selected.revision)}
            color={colorOf(selected.revision)}
          />
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '20px' }}>
            <Stat label={`${year} job change, as first reported`} value={signed(total(inYear, 'first'))} color="#475569" />
            <Stat label={`${year} job change, as of now`} value={signed(total(inYear, 'latest'))} color="#2563eb" />
            <Stat label={`${year} total revision`} value={signed(total(inYear, 'revision'))} color={colorOf(total(inYear, 'revision'))} />
          </div>
          <div style={card}>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={inYear}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" tickFormatter={shortMonth} />
                <YAxis width={64} tickFormatter={(v) => (Math.abs(v) >= 1e6 ? `${v / 1e6}M` : `${v / 1000}K`)} />
                <Tooltip labelFormatter={(m) => monthLabel(m, 'long')} formatter={signed} />
                <Legend />
                <ReferenceLine y={0} stroke="#666" />
                <Bar dataKey="first" name="First reported" fill="#94a3b8" isAnimationActive={false} />
                <Bar dataKey="latest" name="Number now" fill="#2563eb" isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px', marginTop: '12px' }}>
                <thead>
                  <tr>
                    {['Month', 'First', 'Second', 'Third', 'Now', 'Revision'].map((name, i) => (
                      <th key={name} style={{ ...cell, textAlign: i ? 'right' : 'left', color: '#666' }}>{name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {inYear.map((row) => (
                    <tr key={row.month}>
                      <td style={{ ...cell, textAlign: 'left' }}>{shortMonth(row.month)}</td>
                      <td style={cell}>{signed(row.first)}</td>
                      <td style={cell}>{signed(row.second)}</td>
                      <td style={cell}>{signed(row.third)}</td>
                      <td style={cell}>{signed(row.latest)}</td>
                      <td style={{ ...cell, fontWeight: 700, color: colorOf(row.revision) }}>{row.second === null ? '–' : signed(row.revision)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <p style={note}>
        <strong>{year}:</strong> {yearTally.down} of {yearTally.count} revised months were lowered and {yearTally.up} were raised
        (average {signed(yearTally.average)}).{' '}
        <strong>Since {years[years.length - 1]}:</strong> {allTally.down} of {allTally.count} were lowered and {allTally.up} were
        raised (average {signed(allTally.average)}).
      </p>
      <p style={note}>
        Seasonally adjusted. October 2025 was first reported a month late because of the government shutdown. This product uses the
        FRED® API but is not endorsed or certified by the Federal Reserve Bank of St. Louis.
      </p>
    </>
  );
};

export default JobRevisions;
