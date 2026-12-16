// Lightweight SVG charts (no chart library needed).
// Rules followed: thin marks, one y-axis, legend for 2+ series, hover tooltips,
// and a screen-reader table for every chart.
import { useState } from 'react';

const SERIES_COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)'];

// Rounds the axis maximum up so that 4 equal steps are whole numbers
function niceMax(value) {
  const step = 10 ** Math.floor(Math.log10(Math.max(1, value / 4)));
  return Math.max(4, Math.ceil(value / (4 * step)) * 4 * step);
}

function Legend({ series }) {
  if (series.length < 2) return null;
  return (
    <ul className="chart__legend">
      {series.map((s, i) => (
        <li key={s.key}><span className="chart__swatch" style={{ background: SERIES_COLORS[i] }} aria-hidden="true" />{s.label}</li>
      ))}
    </ul>
  );
}

// Accessible data table (hidden visually)
function DataTableFallback({ data, series, title }) {
  return (
    <div className="sr-only">
    <table>
      <caption>{title}</caption>
      <thead><tr><th scope="col">Label</th>{series.map((s) => <th key={s.key} scope="col">{s.label}</th>)}</tr></thead>
      <tbody>{data.map((d) => <tr key={d.label}><th scope="row">{d.label}</th>{series.map((s) => <td key={s.key}>{d[s.key]}</td>)}</tr>)}</tbody>
    </table>
    </div>
  );
}

/**
 * BarChart: data [{ label, value }] or grouped with series [{ key, label }]
 */
export function BarChart({ data, series = [{ key: 'value', label: 'Value' }], height = 220, title = 'Bar chart', valueSuffix = '' }) {
  const [hover, setHover] = useState(null);
  const width = 560;
  const pad = { top: 12, right: 8, bottom: 28, left: 32 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const max = niceMax(Math.max(1, ...data.flatMap((d) => series.map((s) => d[s.key] || 0))));
  const groupW = innerW / Math.max(1, data.length);
  const gap = 2;
  const barW = Math.min(28, (groupW * 0.7 - gap * (series.length - 1)) / series.length);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => max * t);

  return (
    <figure className="chart" style={{ margin: 0 }}>
      <Legend series={series} />
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={title}>
        {ticks.map((t) => {
          const y = pad.top + innerH - (t / max) * innerH;
          return (
            <g key={t}>
              <line className="grid-line" x1={pad.left} x2={width - pad.right} y1={y} y2={y} />
              <text x={pad.left - 6} y={y + 4} textAnchor="end">{t}</text>
            </g>
          );
        })}
        {data.map((d, i) => {
          const groupX = pad.left + i * groupW + (groupW - (barW * series.length + gap * (series.length - 1))) / 2;
          return (
            <g key={d.label}>
              {series.map((s, si) => {
                const v = d[s.key] || 0;
                const h = Math.max(v > 0 ? 2 : 0, (v / max) * innerH);
                const x = groupX + si * (barW + gap);
                const y = pad.top + innerH - h;
                const r = Math.min(4, barW / 2, h);
                // Rounded top only, square at the baseline
                const path = h > 0 ? `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + barW - r} Q${x + barW},${y} ${x + barW},${y + r} V${y + h} Z` : '';
                return <path key={s.key} className="bar" d={path} fill={SERIES_COLORS[si]} />;
              })}
              <text x={pad.left + i * groupW + groupW / 2} y={height - 8} textAnchor="middle">{d.label}</text>
              {/* large invisible hit target for the tooltip */}
              <rect className="hit" x={pad.left + i * groupW} y={pad.top} width={groupW} height={innerH}
                onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0}
                aria-label={`${d.label}: ${series.map((s) => `${s.label} ${d[s.key] || 0}`).join(', ')}`} />
            </g>
          );
        })}
      </svg>
      {hover !== null && (
        <div className="chart__tooltip" style={{ left: `${((pad.left + hover * groupW + groupW / 2) / width) * 100}%`, top: `${(pad.top / height) * 100 + 10}%` }}>
          <strong>{data[hover].label}</strong>
          {series.map((s) => <div key={s.key}>{s.label}: {data[hover][s.key] || 0}{valueSuffix}</div>)}
        </div>
      )}
      <DataTableFallback data={data} series={series} title={title} />
    </figure>
  );
}

/**
 * LineChart: data [{ label, a, b }], series [{ key, label }]
 */
export function LineChart({ data, series, height = 220, title = 'Line chart' }) {
  const [hover, setHover] = useState(null);
  const width = 560;
  const pad = { top: 14, right: 16, bottom: 28, left: 32 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const max = niceMax(Math.max(1, ...data.flatMap((d) => series.map((s) => d[s.key] || 0))));
  const x = (i) => pad.left + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
  const y = (v) => pad.top + innerH - (v / max) * innerH;
  const ticks = [0, 0.5, 1].map((t) => max * t);

  return (
    <figure className="chart" style={{ margin: 0 }}>
      <Legend series={series} />
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={title} onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line className="grid-line" x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} />
            <text x={pad.left - 6} y={y(t) + 4} textAnchor="end">{t}</text>
          </g>
        ))}
        {data.map((d, i) => <text key={d.label} x={x(i)} y={height - 8} textAnchor="middle">{d.label}</text>)}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={pad.top} y2={pad.top + innerH} stroke="var(--color-border-strong)" strokeDasharray="3 3" />}
        {series.map((s, si) => (
          <g key={s.key}>
            <polyline fill="none" stroke={SERIES_COLORS[si]} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"
              points={data.map((d, i) => `${x(i)},${y(d[s.key] || 0)}`).join(' ')} />
            {data.map((d, i) => (
              <circle key={d.label} cx={x(i)} cy={y(d[s.key] || 0)} r={hover === i ? 5 : 4} fill={SERIES_COLORS[si]} stroke="var(--color-surface)" strokeWidth="2" />
            ))}
          </g>
        ))}
        {data.map((d, i) => (
          <rect key={`hit-${d.label}`} className="hit" x={x(i) - innerW / data.length / 2} y={pad.top} width={innerW / data.length} height={innerH}
            onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0}
            aria-label={`${d.label}: ${series.map((s) => `${s.label} ${d[s.key] || 0}`).join(', ')}`} />
        ))}
      </svg>
      {hover !== null && (
        <div className="chart__tooltip" style={{ left: `${(x(hover) / width) * 100}%`, top: `${(pad.top / height) * 100 + 8}%` }}>
          <strong>{data[hover].label}</strong>
          {series.map((s) => <div key={s.key}>{s.label}: {data[hover][s.key] || 0}</div>)}
        </div>
      )}
      <DataTableFallback data={data} series={series} title={title} />
    </figure>
  );
}

/**
 * DonutChart: data [{ label, value }] — at most 5 parts, labelled list beside it.
 */
export function DonutChart({ data, title = 'Distribution', size = 180 }) {
  const [hover, setHover] = useState(null);
  const palette = [...SERIES_COLORS, 'var(--color-border-strong)'];
  // Keep 4 biggest slices; fold the rest into "Other"
  const sorted = [...data].sort((a, b) => b.value - a.value);
  const parts = sorted.length > 5 ? [...sorted.slice(0, 4), { label: 'Other', value: sorted.slice(4).reduce((s, d) => s + d.value, 0) }] : sorted;
  const total = parts.reduce((s, d) => s + d.value, 0) || 1;
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  // start position of each slice = sum of the slices before it (no mutation during render)
  const offsets = parts.map((_, i) => parts.slice(0, i).reduce((sum, d) => sum + (d.value / total) * circumference, 0));

  return (
    <figure className="chart row row--wrap" style={{ margin: 0, gap: 'var(--space-6)', alignItems: 'center' }}>
      <svg viewBox="0 0 180 180" width={size} height={size} role="img" aria-label={title} style={{ maxWidth: size, flexShrink: 0 }}>
        <g transform="rotate(-90 90 90)">
          {parts.map((d, i) => {
            const length = (d.value / total) * circumference;
            return (
              <circle key={d.label} cx="90" cy="90" r={radius} fill="none" stroke={palette[i]} strokeWidth={hover === i ? 24 : 20}
                strokeDasharray={`${Math.max(0, length - 2)} ${circumference}`} strokeDashoffset={-offsets[i]}
                onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} style={{ transition: 'stroke-width 150ms' }} />
            );
          })}
        </g>
        <text x="90" y="86" textAnchor="middle" style={{ fontSize: 24, fontWeight: 700, fill: 'var(--color-text-heading)' }}>
          {hover !== null ? parts[hover].value : total}
        </text>
        <text x="90" y="106" textAnchor="middle">{hover !== null ? parts[hover].label : 'Total'}</text>
      </svg>
      <ul className="list-plain flex-1" style={{ minWidth: 160 }}>
        {parts.map((d, i) => (
          <li key={d.label} className="row row--between text-sm" style={{ padding: '6px 0' }} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <span className="row" style={{ gap: 8 }}><span className="chart__swatch" style={{ background: palette[i] }} aria-hidden="true" /><span className="capitalize">{d.label}</span></span>
            <strong style={{ color: 'var(--color-text-heading)' }}>{d.value} <span className="text-xs text-muted">({Math.round((d.value / total) * 100)}%)</span></strong>
          </li>
        ))}
      </ul>
    </figure>
  );
}
