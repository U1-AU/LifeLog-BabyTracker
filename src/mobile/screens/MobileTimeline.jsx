import React, { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { clock, dateLabel, duration, kinds, localDay, shiftDay } from '../../domain.js';
import { DatePick, Empty, Tile } from '../../ui.jsx';

export default function MobileTimeline({ entries, removed, day, setDay, openEntry, canEdit, setModal }) {
  const [scope, setScope] = useState('day');
  const [filter, setFilter] = useState('all');

  const rows = (scope === 'day' ? entries.filter((e) => localDay(e.at) === day) : entries)
    .filter((e) => filter === 'all' || e.type === filter);

  return (
    <div className="m-screen-stack">
      <div className="m-subscreen-head">
        <h1 className="m-screen-title">Daily Log</h1>
        <button
          type="button"
          className="iconbtn"
          aria-label={scope === 'day' ? 'Show lifetime records' : 'Show single day records'}
          onClick={() => setScope(scope === 'day' ? 'all' : 'day')}
        >
          <CalendarDays size={18} />
        </button>
      </div>

      {scope === 'day' && (
        <div className="m-date-bar">
          <button type="button" className="iconbtn" aria-label="Previous day" onClick={() => setDay(shiftDay(day, -1))}>
            <ChevronLeft size={16} />
          </button>
          <DatePick value={day} onChange={setDay} />
          <button type="button" className="iconbtn" aria-label="Next day" onClick={() => setDay(shiftDay(day, 1))}>
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      <div className="m-filter-row">
        {['all', 'feed', 'sleep', 'nappy', 'symptom', 'note'].map((type) => (
          <button
            key={type}
            type="button"
            className={filter === type ? 'm-filter-chip active' : 'm-filter-chip'}
            onClick={() => setFilter(type)}
          >
            {type === 'all' ? 'All' : kinds[type].label}
          </button>
        ))}
      </div>

      {rows.length ? (
        <div className="m-rail-list">
          {rows.map((entry) => {
            const k = kinds[entry.type];
            const metric = k.unit
              ? (entry.type === 'sleep' || entry.type === 'breastfeed'
                ? duration(entry.value)
                : `${entry.value} ${k.unit}`)
              : '';
            const subtitle = [metric, entry.detail].filter(Boolean).join(' · ');
            return (
              <button
                key={entry.id}
                type="button"
                className="m-rail-row"
                onClick={() => openEntry(entry)}
              >
                <span className="m-rail-dot" aria-hidden="true">
                  <Tile type={entry.type} size={15} />
                </span>
                <span className="m-rail-time">
                  {scope === 'all' ? `${dateLabel(entry.at)} · ` : ''}{clock(entry.at)}
                </span>
                <span className="m-rail-body">
                  <strong>{k.title}</strong>
                  {subtitle && <span>{subtitle}</span>}
                </span>
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      ) : (
        <Empty>No care records recorded for this selection.</Empty>
      )}

      {removed.length > 0 && (
        <details className="m-removed">
          <summary>Recently removed ({removed.length})</summary>
          <div className="stack">
            {removed.map((row) => (
              <button key={row.id} type="button" className="m-removed-row" onClick={() => openEntry(row)}>
                <strong>{kinds[row.type].title}</strong>
                <small>{dateLabel(row.at)} · {clock(row.at)}</small>
              </button>
            ))}
          </div>
        </details>
      )}

      {canEdit && (
        <button
          type="button"
          className="m-primary-cta"
          onClick={() => setModal({ kind: 'logpicker' })}
        >
          <Plus size={18} />
          Add a Log
        </button>
      )}
    </div>
  );
}
