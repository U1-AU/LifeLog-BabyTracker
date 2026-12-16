import React, { useId, useState } from 'react';
import { ArrowUpRight, Baby, Plus, Sparkles } from 'lucide-react';
import { dateLabel, guides, kinds, profileInfo } from '../../domain.js';
import { Empty } from '../../ui.jsx';

export default function MobileGrowth({ p, entries, canEdit, add, openEntry }) {
  const [metric, setMetric] = useState('weight');
  const [selected, setSelected] = useState(null);
  const info = profileInfo(p);
  const firstName = p.name.split(' ')[0];
  const gid = useId();

  const stages = ['Newborn', 'Baby', 'Toddler', 'Child', 'Teen'];
  const measurements = entries.filter((e) => e.type === metric).reverse();
  const current = measurements.find((e) => e.id === selected) || measurements.at(-1);
  const values = measurements.map((e) => e.value);
  const low = values.length ? Math.min(...values) : 0;
  const high = values.length ? Math.max(...values) : 1;
  const pad = Math.max((high - low) * 0.2, metric === 'weight' ? 0.02 : 0.2);
  const min = Math.max(0, low - pad);
  const max = high + pad;
  const start = Date.parse(measurements[0]?.at);
  const elapsed = Date.parse(measurements.at(-1)?.at) - start;
  const points = measurements.map((entry) => ({
    x: elapsed > 0 ? 36 + 248 * (Date.parse(entry.at) - start) / elapsed : 160,
    y: 112 - 86 * (entry.value - min) / (max - min),
    entry,
  }));
  const plotted = points.map((pt) => `${pt.x},${pt.y}`).join(' ');

  const latestWeight = entries.find((e) => e.type === 'weight');
  const latestHeight = entries.find((e) => e.type === 'height');

  return (
    <div className="m-screen-stack">
      <div className="m-subscreen-head">
        <h1 className="m-screen-title">{firstName}’s Profile &amp; Growth</h1>
      </div>

      <div className="m-stage-pills" aria-label="Life stages">
        {stages.map((name) => (
          <span key={name} className={info.stage === name ? 'm-stage-pill active' : 'm-stage-pill'}>
            {name}
          </span>
        ))}
      </div>

      <div className="guidance-banner m-guidance-card">
        <span className="guidance-ic" aria-hidden="true"><Sparkles size={15} /></span>
        <span className="guidance-copy">
          <strong>The app adapts as {firstName} grows</strong>
          <small>Your tools, guidance and dashboards update automatically for each stage.</small>
        </span>
      </div>

      <div className="m-stat-pair">
        <div className="m-info-card">
          <small>Age</small>
          <strong>{info.age}</strong>
        </div>
        <div className="m-info-card">
          <small>{p.kind === 'pregnancy' ? 'Due date' : 'Date of birth'}</small>
          <strong>{dateLabel(p.date)}</strong>
        </div>
      </div>

      <div className="m-stat-pair m-stat-triple">
        <button type="button" className="m-info-card" onClick={() => latestWeight && openEntry(latestWeight)}>
          <small>Weight</small>
          <strong>{latestWeight ? `${latestWeight.value} kg` : '—'}</strong>
        </button>
        <button type="button" className="m-info-card" onClick={() => latestHeight && openEntry(latestHeight)}>
          <small>Height</small>
          <strong>{latestHeight ? `${latestHeight.value} cm` : '—'}</strong>
        </button>
        <div className="m-info-card">
          <small>Stage</small>
          <strong>{info.stage}</strong>
        </div>
      </div>

      <section className="m-chart-card">
        <div className="spread">
          <h2>Growth Chart — {kinds[metric].label}</h2>
          <div className="seg" role="group" aria-label="Growth measurement">
            {['weight', 'height'].map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={metric === key}
                className={metric === key ? 'sel' : ''}
                onClick={() => { setMetric(key); setSelected(null); }}
              >
                {kinds[key].label}
              </button>
            ))}
          </div>
        </div>

        {current ? (
          <svg className="m-growth-svg" viewBox="0 0 300 132" role="img" aria-label={`Caregiver-recorded ${metric} chart`}>
            <defs>
              <linearGradient id={gid} x2="0%" y2="100%">
                <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {[0, 1, 2].map((i) => (
              <g key={i}>
                <line x1="34" y1={24 + 44 * i} x2="290" y2={24 + 44 * i} stroke="currentColor" strokeOpacity="0.1" />
                <text x="2" y={28 + 44 * i} fontSize="9" fill="currentColor" opacity="0.6">
                  {(max - (max - min) * i / 2).toFixed(metric === 'weight' ? 1 : 0)}
                </text>
              </g>
            ))}
            {points.length > 0 && (
              <>
                <polygon points={`${points[0].x},114 ${plotted} ${points.at(-1).x},114`} fill={`url(#${gid})`} />
                <polyline points={plotted} fill="none" stroke="#7c3aed" strokeWidth="2.8" strokeLinejoin="round" />
                {points.map(({ x, y, entry }) => (
                  <circle
                    key={entry.id}
                    cx={x}
                    cy={y}
                    r={current.id === entry.id ? 5.5 : 4}
                    fill={current.id === entry.id ? '#7c3aed' : '#ffffff'}
                    stroke="#7c3aed"
                    strokeWidth="2"
                    onClick={() => setSelected(entry.id)}
                  />
                ))}
              </>
            )}
          </svg>
        ) : (
          <Empty>Record a measurement to start this chart.</Empty>
        )}

        {canEdit && (
          <button type="button" className="btn m-full-btn" onClick={() => add(metric)}>
            <Plus size={15} />
            Add {metric} measurement
          </button>
        )}
      </section>

      <div className="m-growth-trio">
        <div className="m-trio-tile mint">
          <small>Weight</small>
          <strong>{latestWeight ? `${latestWeight.value} kg` : '—'}</strong>
          <span>Logged</span>
        </div>
        <div className="m-trio-tile blue">
          <small>Height</small>
          <strong>{latestHeight ? `${latestHeight.value} cm` : '—'}</strong>
          <span>Logged</span>
        </div>
        <div className="m-trio-tile violet">
          <small>Stage</small>
          <strong>{info.stage}</strong>
          <span>{info.age}</span>
        </div>
      </div>

      <a
        href={p.kind === 'pregnancy' ? guides.pregnancy : guides.parent}
        rel="noreferrer"
        target="_blank"
        className="m-aus-note"
      >
        Tracking uses caregiver-recorded measurements for {firstName}’s age and stage. <ArrowUpRight size={13} />
      </a>
    </div>
  );
}
