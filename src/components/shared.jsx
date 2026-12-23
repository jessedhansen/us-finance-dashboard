import React, { useState, useEffect } from 'react';

export const card = { background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' };
export const heading = { fontSize: '28px', fontWeight: '700', marginBottom: '20px' };
export const note = { fontSize: '13px', color: '#666', lineHeight: 1.5 };
export const selectStyle = { padding: '10px 15px', fontSize: '16px', borderRadius: '6px', border: '1px solid #ddd', background: 'white' };

export const monthLabel = (date, month = 'short') =>
  new Date(`${date.slice(0, 7)}-01T00:00:00Z`).toLocaleDateString('en-US', { month, year: 'numeric', timeZone: 'UTC' });

// Loads one endpoint. Each section depends only on its own data, so one outage doesn't break the rest.
export const useApi = (path) => {
  const [state, setState] = useState({ loading: true, result: null, error: null });
  useEffect(() => {
    let active = true;
    fetch(path)
      .then((response) => response.json())
      .then((result) => {
        if (!result.success) throw new Error(result.error);
        if (active) setState({ loading: false, result, error: null });
      })
      .catch((error) => {
        console.error(`${path}:`, error);
        if (active) setState({ loading: false, result: null, error });
      });
    return () => { active = false; };
  }, [path]);
  return state;
};

export const Status = ({ loading }) => (
  <div style={{ ...card, textAlign: 'center', padding: '40px', color: '#666' }}>
    {loading ? 'Loading live data...' : 'Live data is unavailable right now. Please try again in a few minutes.'}
  </div>
);

export const Stat = ({ label, value, color }) => (
  <div style={{ ...card, borderLeft: `4px solid ${color}` }}>
    <div style={{ fontSize: '13px', color: '#666', marginBottom: '8px' }}>{label}</div>
    <div style={{ fontSize: '28px', fontWeight: '700', color }}>{value}</div>
  </div>
);
