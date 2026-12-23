import React, { useState } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { note } from './shared';

const CATEGORY_COLORS = ['#2563eb', '#dc2626', '#16a34a', '#ea580c', '#7c3aed', '#0891b2', '#d946ef', '#ca8a04', '#94a3b8'];
const GROUP_COLORS = ['#2563eb', '#ea580c', '#94a3b8'];
const COVERED_COLOR = '#86c79b';
const STRIPES = 'repeating-linear-gradient(45deg, #dc2626 0 3px, #fecaca 3px 5px)';
const TOP_CATEGORIES = 8;

const VIEWS = [
  { id: 'groups', label: 'Entitlements vs. interest vs. everything else' },
  { id: 'categories', label: 'By category' },
];

export const billions = (value) =>
  `${value < 0 ? '-' : ''}$${Math.abs(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}B`;

const sum = (items) => items.reduce((total, item) => total + item.value, 0);

// One line of the list. Lines with parts can be opened, at any depth.
const Row = ({ item, total, color, open, onToggle }) => {
  const [openPart, setOpenPart] = useState(null);
  const hasParts = item.items?.length > 0;
  const Line = hasParts ? 'button' : 'div';
  return (
    <li>
      <Line
        {...(hasParts && { type: 'button', onClick: onToggle, 'aria-expanded': open })}
        style={{
          display: 'flex', gap: '10px', alignItems: 'center', width: '100%', boxSizing: 'border-box', padding: '9px 4px',
          border: 'none', borderBottom: '1px solid #f0f0f0', background: open ? '#f1f5f9' : 'transparent',
          font: 'inherit', color: 'inherit', textAlign: 'left', cursor: hasParts ? 'pointer' : 'default',
        }}
      >
        <span aria-hidden="true" style={{ width: '10px', color: '#666', fontSize: '11px' }}>{hasParts ? (open ? '▼' : '▶') : ''}</span>
        {color && <span style={{ width: '12px', height: '12px', borderRadius: '3px', flexShrink: 0, background: color }} />}
        <span style={{ flex: 1, minWidth: 0 }}>{item.name}</span>
        <strong style={{ whiteSpace: 'nowrap' }}>{billions(item.value)}</strong>
        <span style={{ color: '#666', width: '48px', textAlign: 'right' }}>{((item.value / total) * 100).toFixed(1)}%</span>
      </Line>
      {open && hasParts && (
        <ul style={{ listStyle: 'none', margin: 0, padding: '0 0 6px 20px', fontSize: '13px' }}>
          {item.items.map((part) => (
            <Row
              key={part.name}
              item={part}
              total={total}
              open={openPart === part.name}
              onToggle={() => setOpenPart(openPart === part.name ? null : part.name)}
            />
          ))}
        </ul>
      )}
    </li>
  );
};

// Key for the outer ring: how much of the spending was paid for.
const RingKey = ({ label, value, share, background }) => (
  <div style={{ display: 'flex', gap: '10px', alignItems: 'center', padding: '4px 0', fontSize: '14px' }}>
    <span style={{ width: '16px', height: '16px', borderRadius: '3px', flexShrink: 0, background }} />
    <span style={{ flex: 1 }}>{label}</span>
    <strong>{billions(value)}</strong>
    <span style={{ color: '#666', width: '48px', textAlign: 'right' }}>{(share * 100).toFixed(1)}%</span>
  </div>
);

const SpendingBreakdown = ({ spending, revenue, deficit }) => {
  const [view, setView] = useState('groups');
  const [open, setOpen] = useState(null);
  const toggle = (name) => setOpen(open === name ? null : name);

  let slices = spending.groups;
  let negative = [];
  if (view === 'categories') {
    // A pie can't show negative amounts, so offsetting receipts are listed separately.
    const positive = spending.categories.filter((c) => c.value > 0);
    negative = spending.categories.filter((c) => c.value < 0);
    const rest = positive.slice(TOP_CATEGORIES);
    slices = positive.slice(0, TOP_CATEGORIES);
    if (rest.length > 0) slices.push({ name: 'All other categories', value: sum(rest), items: rest });
  }
  const colors = view === 'groups' ? GROUP_COLORS : CATEGORY_COLORS;
  const total = sum(slices);

  const overBudget = deficit > 0;
  const ring = [
    { name: 'Covered by revenue', value: revenue, fill: COVERED_COLOR },
    { name: 'Over budget (deficit)', value: deficit, fill: 'url(#over-budget)' },
  ];

  return (
    <>
      <div role="group" aria-label="Chart view" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
        {VIEWS.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={view === option.id}
            onClick={() => { setView(option.id); setOpen(null); }}
            style={{
              padding: '10px 14px', borderRadius: '6px', border: '1px solid #2563eb', cursor: 'pointer', fontSize: '14px',
              background: view === option.id ? '#2563eb' : 'white', color: view === option.id ? 'white' : '#2563eb',
            }}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px', alignItems: 'flex-start' }}>
        <div style={{ flex: '1 1 260px', minWidth: 0 }}>
          <ResponsiveContainer width="100%" height={320}>
            <PieChart>
              <defs>
                <pattern id="over-budget" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <rect width="7" height="7" fill="#fecaca" />
                  <rect width="4" height="7" fill="#dc2626" />
                </pattern>
              </defs>
              {overBudget && (
                <Pie data={ring} dataKey="value" nameKey="name" innerRadius="84%" outerRadius="97%" isAnimationActive={false}>
                  {ring.map((part) => <Cell key={part.name} fill={part.fill} />)}
                </Pie>
              )}
              <Pie
                data={slices}
                dataKey="value"
                nameKey="name"
                outerRadius={overBudget ? '79%' : '90%'}
                isAnimationActive={false}
                onClick={(_, index) => toggle(slices[index].name)}
                style={{ cursor: 'pointer', outline: 'none' }}
              >
                {slices.map((slice, index) => (
                  <Cell key={slice.name} fill={colors[index]} fillOpacity={open && open !== slice.name ? 0.4 : 1} />
                ))}
              </Pie>
              <Tooltip formatter={billions} />
            </PieChart>
          </ResponsiveContainer>
          {overBudget && (
            <div style={{ marginTop: '8px' }}>
              <div style={{ ...note, fontWeight: 700 }}>Outer ring: was it paid for?</div>
              {ring.map((part, index) => (
                <RingKey
                  key={part.name}
                  label={part.name}
                  value={part.value}
                  share={part.value / (revenue + deficit)}
                  background={index ? STRIPES : COVERED_COLOR}
                />
              ))}
              <div style={note}>The ring covers all spending together. It isn't tied to the slices next to it.</div>
            </div>
          )}
        </div>
        <div style={{ flex: '1 1 300px', minWidth: 0 }}>
          <p style={{ ...note, margin: '0 0 6px' }}>Click any item with an arrow to see what's inside.</p>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, fontSize: '14px' }}>
            {slices.map((slice, index) => (
              <Row
                key={slice.name}
                item={slice}
                total={total}
                color={colors[index]}
                open={open === slice.name}
                onToggle={() => toggle(slice.name)}
              />
            ))}
          </ul>
        </div>
      </div>

      {view === 'groups' ? (
        <p style={{ ...note, marginBottom: 0 }}>
          <strong>How this is grouped:</strong> entitlements are programs that pay everyone who qualifies under the law. Treasury
          doesn't label spending that way, so this is the closest match by sub-category. Federal and veterans' pensions count as
          entitlements. Housing assistance and veterans' hospitals don't, because Congress sets their budgets each year. Interest is
          net of interest the government receives. Negative amounts are income that offsets spending.
        </p>
      ) : negative.length > 0 && (
        <p style={{ ...note, marginBottom: 0 }}>
          Not in the chart, because they reduced spending: {negative.map((c) => `${c.name} (${billions(c.value)})`).join('; ')}.
        </p>
      )}
    </>
  );
};

export default SpendingBreakdown;
