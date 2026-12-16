import React, { useState } from 'react';
import { CalendarDays, ChevronRight, Milk, Pill, Plus, Square, CheckSquare, Syringe } from 'lucide-react';
import { clock, dateLabel } from '../../domain.js';
import { Empty } from '../../ui.jsx';

export default function MobilePlanner({ reminders, openRem, tick, state, canEdit, setModal }) {
  const [cat, setCat] = useState('All');
  const [showDone, setShowDone] = useState(false);
  const [switches, setSwitches] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('lifelog-mobile-rem-toggles') || '{"Feeding":true,"Medication":true}');
    } catch {
      return { Feeding: true, Medication: true };
    }
  });

  function toggleGroup(key) {
    setSwitches((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try { localStorage.setItem('lifelog-mobile-rem-toggles', JSON.stringify(next)); } catch {}
      return next;
    });
  }

  const catMatch = {
    All: () => true,
    Feeding: (r) => r.category === 'Feeding',
    Health: (r) => ['Health', 'Medication', 'Vaccination', 'Appointment'].includes(r.category),
    Tasks: (r) => !['Feeding', 'Health', 'Medication', 'Vaccination', 'Appointment'].includes(r.category),
  };

  const rows = reminders
    .filter((r) => r.done === showDone)
    .filter(catMatch[cat] || catMatch.All);

  const sections = [
    { key: 'Feeding', label: 'Feeding Reminders', Icon: Milk, colour: 'violet', hasSwitch: true, list: rows.filter((r) => r.category === 'Feeding') },
    { key: 'Medication', label: 'Medication Reminders', Icon: Pill, colour: 'mint', hasSwitch: true, list: rows.filter((r) => r.category === 'Medication') },
    { key: 'Appointment', label: 'Appointments', Icon: CalendarDays, colour: 'blue', list: rows.filter((r) => r.category === 'Appointment') },
    { key: 'Vaccination', label: 'Vaccinations', Icon: Syringe, colour: 'mint', list: rows.filter((r) => r.category === 'Vaccination') },
    { key: 'Tasks', label: 'Caregiver Tasks', Icon: CheckSquare, colour: 'blue', list: rows.filter((r) => !['Feeding', 'Medication', 'Appointment', 'Vaccination'].includes(r.category)) },
  ].filter((sec) => sec.list.length > 0 || (cat === 'All' && !showDone && sec.hasSwitch));

  return (
    <div className="m-screen-stack">
      <div className="m-subscreen-head">
        <h1 className="m-screen-title">Reminders &amp; Care Planner</h1>
        {canEdit && (
          <button
            type="button"
            className="iconbtn"
            aria-label="Add reminder"
            onClick={() => setModal({ kind: 'reminder' })}
          >
            <Plus size={18} />
          </button>
        )}
      </div>

      <div className="m-filter-row" role="group" aria-label="Reminder categories">
        {['All', 'Feeding', 'Health', 'Tasks'].map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={cat === c}
            className={cat === c ? 'm-filter-chip active' : 'm-filter-chip'}
            onClick={() => { setCat(c); setShowDone(false); }}
          >
            {c}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={showDone}
          className={showDone ? 'm-filter-chip active' : 'm-filter-chip'}
          onClick={() => setShowDone(!showDone)}
        >
          {showDone ? 'Done' : 'History'}
        </button>
      </div>

      {sections.length ? (
        <div className="m-card-list">
          {sections.map((sec) => {
            const SecIcon = sec.Icon;
            const enabled = switches[sec.key] !== false;
            return (
              <section key={sec.key} className="m-planner-group">
                <div className="m-group-head">
                  <span className={'m-tile-ic ' + sec.colour + ' m-tile-sm'} aria-hidden="true">
                    <SecIcon size={14} />
                  </span>
                  <h2>{sec.label}</h2>
                  {sec.hasSwitch && (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={`Toggle ${sec.label}`}
                      className={enabled ? 'm-switch on' : 'm-switch'}
                      onClick={() => toggleGroup(sec.key)}
                    >
                      <span />
                    </button>
                  )}
                </div>

                {sec.list.length ? sec.list.map((r) => {
                  const claimant = state.members.find((person) => person.id === r.claimedBy);
                  const due = !r.done && Date.parse(r.due) <= tick;
                  const isTask = sec.key === 'Tasks';
                  return (
                    <button key={r.id} type="button" className="m-group-row" onClick={() => openRem(r)}>
                      {isTask && (
                        <span className={r.done ? 'm-task-check done' : 'm-task-check'} aria-hidden="true">
                          {r.done ? <CheckSquare size={16} /> : <Square size={16} />}
                        </span>
                      )}
                      <span className="m-rem-copy">
                        <strong>{r.title}</strong>
                        <span>{dateLabel(r.due)}, {clock(r.due)}{claimant ? ` · ${claimant.name}` : ''}</span>
                      </span>
                      {due && <span className="m-due-dot">Due</span>}
                      <ChevronRight size={15} aria-hidden="true" />
                    </button>
                  );
                }) : (
                  <p className="m-group-empty">No {sec.key.toLowerCase()} reminders scheduled.</p>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <Empty>No {showDone ? 'completed' : 'upcoming'} reminders.</Empty>
      )}
    </div>
  );
}
