import React, { useEffect, useId, useRef, useState } from 'react';
import {
  Activity, ArrowRight, ArrowUpRight, Baby, Bell, BookOpen, CalendarDays,
  ChartNoAxesCombined, Check, ChevronLeft, ChevronRight, Clock3, Download,
  Droplets, FileText, Flag, Heart, Home, LockKeyhole, Milk, Monitor, Moon,
  MoonStar, NotebookPen, Orbit, Pill, Plus, RefreshCw, Send, ShieldCheck,
  ShoppingBag, Sparkles, Square, CheckSquare, Sun, Syringe, UsersRound,
} from 'lucide-react';
import {
  clock, dateLabel, duration, guides, kinds, localDay, profileInfo,
  shiftDay, sleepMinutesOnDay,
} from '../domain.js';
import { answer } from '../assistant.js';
import { AsyncForm, Avatar, DatePick, Empty, Tile } from '../ui.jsx';
import Forms from '../Forms.jsx';
import Pages from '../Pages.jsx';
import { reportRows } from '../Report.jsx';
import {
  clearPendingActions, enqueuePendingAction, flushPendingActions, listPendingActions,
} from '../offlineQueue.js';

const simDevice = typeof location !== 'undefined'
  ? new URLSearchParams(location.search).get('sim') || ''
  : '';

const ROUTE_TITLES = {
  Overview: 'LifeLog',
  'Daily log': 'Daily Log',
  'Growth & profile': 'Profile & Growth',
  'Care planner': 'Reminders & Care Planner',
  'LifeLog assistant': 'LifeLog AI',
  'Health reports': 'Health Summary',
  More: 'More Tools',
  'Pregnancy studio': 'Pregnancy Studio',
  'Feeding lab': 'Feeding Lab',
  'Sleep tracker': 'Sleep Studio',
  'Sleep sounds': 'Sleep Sounds',
  'Baby catalogue': 'Baby Catalogue',
  'Health visits': 'Health Visits',
  'Connected devices': 'Devices & Install',
  'Care team': 'Care Team',
  'Privacy & access': 'Privacy & Access',
};

function decodeRoute(hash) {
  try {
    const raw = decodeURIComponent((hash || '').replace(/^#/, ''));
    return ROUTE_TITLES[raw] ? raw : 'Overview';
  } catch {
    return 'Overview';
  }
}

async function api(path, body, csrf) {
  const res = await fetch('/api/' + path, body === undefined ? { cache: 'no-store' } : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf || '' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw Object.assign(Error(data.error || 'Request failed'), { status: res.status });
  return data;
}

function MobileBotIllustration() {
  return (
    <div className="m-ai-halo" aria-hidden="true">
      <svg className="ai-bot-svg" viewBox="0 0 88 88" fill="none">
        <defs>
          <linearGradient id="mBotShell" x1="12" y1="8" x2="76" y2="78" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#e9d5ff" />
          </linearGradient>
          <linearGradient id="mBotVisor" x1="20" y1="28" x2="68" y2="62" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1e1b4b" />
            <stop offset="100%" stopColor="#312e81" />
          </linearGradient>
        </defs>
        <circle cx="44" cy="46" r="35" fill="rgba(167,139,250,0.22)" />
        <rect x="41" y="6" width="6" height="10" rx="3" fill="#c4b5fd" />
        <circle cx="44" cy="6" r="4" fill="#6ee7b7" />
        <rect x="14" y="16" width="60" height="50" rx="24" fill="url(#mBotShell)" stroke="rgba(196,181,253,0.9)" strokeWidth="2" />
        <circle cx="13" cy="42" r="5" fill="#c4b5fd" />
        <circle cx="75" cy="42" r="5" fill="#c4b5fd" />
        <rect x="22" y="27" width="44" height="27" rx="13" fill="url(#mBotVisor)" />
        <circle cx="35" cy="40" r="4.2" fill="#67e8f9" />
        <circle cx="53" cy="40" r="4.2" fill="#67e8f9" />
        <path d="M38 47c2.4 2.2 9.6 2.2 12 0" stroke="#a5f3fc" strokeWidth="2.4" strokeLinecap="round" />
        <rect x="29" y="68" width="30" height="9" rx="4.5" fill="rgba(196,181,253,0.55)" />
      </svg>
    </div>
  );
}

function MobileHome({ p, entries, reminders, day, tick, add, canEdit, go, openEntry, openRem, setModal }) {
  const info = profileInfo(p);
  const firstName = p.name.split(' ')[0];
  const prenatal = p.kind === 'pregnancy';
  const hour = new Date(tick).getHours();
  const greeting = hour < 12 ? 'Good morning!' : hour < 18 ? 'Good afternoon!' : 'Good evening!';

  const today = entries.filter((e) => localDay(e.at) === day);
  const todayFeeds = today.filter((e) => e.type === 'feed');
  const todayNappies = today.filter((e) => e.type === 'nappy');
  const sleepMins = entries
    .filter((e) => e.type === 'sleep')
    .reduce((sum, row) => sum + sleepMinutesOnDay(row, day), 0);
  const sleepCount = today.filter((e) => e.type === 'sleep').length;

  const lastFeed = entries.find((e) => e.type === 'feed' || e.type === 'breastfeed');
  const lastBottle = entries.find((e) => e.type === 'feed');
  const latestWeight = entries.find((e) => e.type === 'weight');
  const nextRem = reminders.find((r) => !r.done);

  const remDeltaMin = nextRem ? Math.round((Date.parse(nextRem.due) - tick) / 60000) : null;
  const remCountdown = nextRem
    ? (remDeltaMin <= 0
      ? 'Due now'
      : remDeltaMin < 60
        ? `in ${remDeltaMin} min`
        : `in ${duration(remDeltaMin)}`)
    : 'All caught up';

  const spark = Array.from({ length: 7 }, (_, i) => {
    const target = shiftDay(day, i - 6);
    return entries
      .filter((e) => e.type === 'sleep')
      .reduce((sum, row) => sum + sleepMinutesOnDay(row, target), 0);
  });
  const maxSpark = Math.max(60, ...spark);

  const repeatBottle = () => (lastBottle
    ? setModal({
      kind: 'entry',
      type: 'feed',
      repeat: true,
      value: lastBottle.value,
      product: lastBottle.bottle?.label || lastBottle.formula?.label,
      scoops: lastBottle.bottle?.scoops,
      formula: lastBottle.formula,
      detail: lastBottle.detail,
    })
    : add('feed'));

  return (
    <div className="m-screen-stack">
      <div className="m-greeting-block">
        <h1 className="m-h1">{greeting}</h1>
        <p className="m-subcopy">Here’s how {firstName} is doing today.</p>
      </div>

      <button type="button" className="m-child-card" onClick={() => setModal({ kind: 'switch' })}>
        <span className="m-child-art" aria-hidden="true">
          <Avatar id={p.avatar || (prenatal ? 'moon' : 'bear')} />
        </span>
        <div className="m-child-meta">
          <strong>{p.name}</strong>
          <small>{info.age}</small>
          {latestWeight && <span className="m-child-wt">{latestWeight.value} kg</span>}
          <span className="m-stage-tag">{info.stage}</span>
        </div>
        <ChevronRight size={16} aria-hidden="true" />
      </button>

      <button
        type="button"
        className="guidance-banner m-guidance-card"
        onClick={() => go(prenatal ? 'Pregnancy studio' : 'Growth & profile')}
      >
        <span className="guidance-ic" aria-hidden="true"><Sparkles size={15} /></span>
        <span className="guidance-copy">
          <strong>Age-based guidance active</strong>
          <small>{info.stage} care insights tailored for {info.age}</small>
        </span>
        <ChevronRight size={16} aria-hidden="true" />
      </button>

      <button
        type="button"
        className="m-next-card"
        onClick={() => (nextRem ? openRem(nextRem) : go('Care planner'))}
      >
        <span className="m-tile-ic violet m-tile-lg" aria-hidden="true">
          {nextRem?.category === 'Feeding' ? <Milk size={22} /> : <Bell size={22} />}
        </span>
        <div className="m-next-copy">
          <small>{nextRem ? nextRem.title : 'Care reminders'}</small>
          <strong>{remCountdown}</strong>
          <span>{nextRem ? `${localDay(nextRem.due) === day ? 'Today' : dateLabel(nextRem.due)}, ${clock(nextRem.due)}` : 'Tap to add a reminder'}</span>
        </div>
        <ChevronRight size={16} aria-hidden="true" />
      </button>

      {!prenatal && (
        <div className="m-stat-pair">
          <button
            type="button"
            className="m-mini-card"
            onClick={() => (lastFeed ? openEntry(lastFeed) : add('feed'))}
          >
            <div className="m-mini-head">
              <span className="m-tile-ic mint m-tile-sm" aria-hidden="true"><Milk size={14} /></span>
              <small>Last feed</small>
            </div>
            <strong>{lastFeed?.value ? `${lastFeed.value} ${kinds[lastFeed.type].unit}` : `${todayFeeds.length} feeds`}</strong>
            <span>{lastFeed ? clock(lastFeed.at) : 'Tap to log'}</span>
          </button>

          <button
            type="button"
            className="m-mini-card"
            onClick={() => (canEdit ? add('nappy') : go('Daily log'))}
          >
            <div className="m-mini-head">
              <span className="m-tile-ic blue m-tile-sm" aria-hidden="true"><Droplets size={14} /></span>
              <small>Wet nappies</small>
            </div>
            <strong>{todayNappies.length} today</strong>
            <span>Recorded</span>
          </button>
        </div>
      )}

      <button type="button" className="m-sleep-card" onClick={() => go('Sleep tracker')}>
        <div className="m-sleep-copy">
          <div className="m-sleep-head">
            <span className="m-tile-ic violet m-tile-sm" aria-hidden="true"><MoonStar size={14} /></span>
            <small>Sleep</small>
          </div>
          <strong>{duration(sleepMins)}</strong>
          <span>({sleepCount} {sleepCount === 1 ? 'session' : 'sessions'})</span>
        </div>
        <div className="m-sparkline" aria-hidden="true">
          {spark.map((mins, idx) => (
            <i
              key={idx}
              style={{ height: `${Math.max(22, Math.round((mins / maxSpark) * 100))}%` }}
            />
          ))}
        </div>
      </button>

      {canEdit && (
        <div className="m-quick-chips" role="group" aria-label="One-handed quick care actions">
          {prenatal ? (
            <>
              <button type="button" className="m-chip-btn" onClick={() => go('Pregnancy studio')}><Orbit size={14} />3D Studio</button>
              <button type="button" className="m-chip-btn" onClick={() => add('kick')}><Activity size={14} />Kicks</button>
              <button type="button" className="m-chip-btn" onClick={() => add('note')}><NotebookPen size={14} />Note</button>
            </>
          ) : (
            <>
              <button type="button" className="m-chip-btn" onClick={repeatBottle}><Milk size={14} />Repeat bottle</button>
              <button type="button" className="m-chip-btn" onClick={() => add('nappy')}><Baby size={14} />Log nappy</button>
              <button type="button" className="m-chip-btn" onClick={() => go('Sleep tracker')}><MoonStar size={14} />Time sleep</button>
              <button type="button" className="m-chip-btn" onClick={() => go('LifeLog assistant')}><Sparkles size={14} />AI Helper</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function MobileGrowth({ p, entries, canEdit, add, openEntry }) {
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

function MobileTimeline({ entries, removed, day, setDay, openEntry, canEdit, setModal }) {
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

function MobileAssistant({ p, entries, reminders, openEntry, openRem, add, go, canEdit }) {
  const [chat, setChat] = useState([]);
  const [q, setQ] = useState('');
  const end = useRef(null);

  function submit(question) {
    if (!question.trim()) return;
    setChat((prev) => [...prev, { q: question, ...answer(question, p, entries, reminders) }].slice(-20));
    setQ('');
  }

  useEffect(() => {
    if (chat.length) end.current?.scrollIntoView({ block: 'nearest' });
  }, [chat]);

  return (
    <div className="m-screen-stack">
      <div className="m-subscreen-head center">
        <span className="m-ai-badge"><Sparkles size={14} aria-hidden="true" /> LifeLog AI</span>
      </div>

      <div className="m-ai-intro">
        <MobileBotIllustration />
        <h1 className="m-screen-title">Your parenting assistant</h1>
        <p className="m-subcopy">Get personalised, age-appropriate advice, anytime.</p>
      </div>

      <div className="m-filter-row center" role="group" aria-label="Suggested questions">
        {['Summarise today’s log', 'When was the last feed?', 'I feel overwhelmed'].map((prompt) => (
          <button key={prompt} type="button" className="m-filter-chip" onClick={() => submit(prompt)}>
            {prompt}
          </button>
        ))}
      </div>

      <div className="m-ai-feed" aria-live="polite">
        {chat.length ? chat.map((message, i) => {
          const records = (message.recordIds || [])
            .map((rid) => entries.find((row) => row.id === rid))
            .filter(Boolean);
          const reminder = reminders.find((row) => row.id === message.reminderId);
          return (
            <React.Fragment key={i}>
              <p className="m-q-bubble">{message.q}</p>
              <div className="m-a-bubble">
                {message.basis && <small><Sparkles size={12} aria-hidden="true" /> {message.basis}</small>}
                <p>{message.text}</p>
                {message.url && (
                  <a href={message.url} target="_blank" rel="noreferrer">
                    {message.sourceName || 'Read Australian guidance'} ↗
                  </a>
                )}
                {records.map((row) => (
                  <button key={row.id} type="button" className="link" onClick={() => openEntry(row)}>
                    {kinds[row.type].title} · {clock(row.at)} <ArrowRight size={13} />
                  </button>
                ))}
                {reminder && (
                  <button type="button" className="link" onClick={() => openRem(reminder)}>
                    Open {reminder.title} <ArrowRight size={13} />
                  </button>
                )}
              </div>
            </React.Fragment>
          );
        }) : (
          <div className="m-a-bubble">
            <small><Sparkles size={12} aria-hidden="true" /> Age-appropriate guidance</small>
            <p>Ask about {p.name.split(' ')[0]}’s latest feeds, sleep patterns, GP check-up preparation, or overwhelmed parent support. For health advice call healthdirect on 1800 022 222 or PANDA on 1300 726 306.</p>
          </div>
        )}
        <div ref={end} />
      </div>

      <div className="m-stat-pair">
        <button type="button" className="m-action-card" onClick={() => (canEdit ? add('feed') : go('Feeding lab'))}>
          <span className="m-action-dot violet" aria-hidden="true"><Milk size={14} /></span>
          Log Feed
        </button>
        <button type="button" className="m-action-card" onClick={() => (canEdit ? add('symptom') : go('Daily log'))}>
          <span className="m-action-dot rose" aria-hidden="true"><Activity size={14} /></span>
          Log Symptom
        </button>
        <button type="button" className="m-action-card" onClick={() => go('Care planner')}>
          <span className="m-action-dot peach" aria-hidden="true"><Bell size={14} /></span>
          Set Reminder
        </button>
        <button type="button" className="m-action-card" onClick={() => go('Health reports')}>
          <span className="m-action-dot blue" aria-hidden="true"><ChartNoAxesCombined size={14} /></span>
          View Report
        </button>
      </div>

      <form className="m-ask-bar" onSubmit={(e) => { e.preventDefault(); submit(q); }}>
        <input
          aria-label="Ask LifeLog AI anything"
          value={q}
          maxLength={400}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ask LifeLog AI anything…"
        />
        <button type="submit" className="m-send-btn" aria-label="Send question" disabled={!q.trim()}>
          <Send size={15} />
        </button>
      </form>
    </div>
  );
}

function MobilePlanner({ reminders, openRem, tick, state, canEdit, setModal }) {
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

function MobileReport({ p, entries }) {
  const [period, setPeriod] = useState('7');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const firstName = p.name.split(' ')[0];

  const es = entries.filter((e) => period === 'all' || localDay(e.at) >= shiftDay(localDay(), 1 - Number(period)));
  const rows = reportRows(es);
  const feeds = es.filter((e) => e.type === 'feed');
  const avgFeed = feeds.length
    ? Math.round(feeds.reduce((sum, f) => sum + (f.value || 0), 0) / feeds.length)
    : 0;
  const symptoms = es.filter((e) => e.type === 'symptom');
  const milestones = es.filter((e) => e.type === 'milestone');
  const weight = es.find((e) => e.type === 'weight') || entries.find((e) => e.type === 'weight');
  const height = es.find((e) => e.type === 'height') || entries.find((e) => e.type === 'height');

  async function exportPdf() {
    setBusy(true);
    setErr('');
    try {
      const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
      const doc = await PDFDocument.create();
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const bold = await doc.embedFont(StandardFonts.HelveticaBold);
      doc.setTitle('LifeLog fictional care report');
      let page;
      let y;
      function newPage() {
        page = doc.addPage([595, 842]);
        y = 790;
        page.drawText('LifeLog  /  Private Family Care', { font: bold, size: 13, x: 42, y, color: rgb(0.43, 0.28, 0.65) });
        y -= 30;
      }
      function line(text, f = font, size = 10) {
        if (y < 56) newPage();
        page.drawText(text, { x: 42, y, size, font: f });
        y -= size + 6;
      }
      newPage();
      line(`${firstName}’s Health Summary`, bold, 20);
      line(`${p.name} · ${profileInfo(p).age} · ${rows.length} entries`);
      y -= 10;
      for (const [at, type, detail, by] of rows) {
        line(`${at}  /  ${type}`, bold);
        line(`${detail} (${by})`);
      }
      const pdf = await doc.save();
      const url = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'LifeLog-care-report.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      setErr('Print report to save a PDF in this browser.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="m-screen-stack">
      <div className="m-subscreen-head">
        <h1 className="m-screen-title">{firstName}’s Health Summary</h1>
        <button type="button" className="iconbtn" aria-label="Export health report PDF" disabled={busy} onClick={exportPdf}>
          <Download size={17} />
        </button>
      </div>

      <div className="m-filter-row center" role="group" aria-label="Report period">
        {[['7', 'This week'], ['30', 'This month'], ['all', 'All time']].map(([val, label]) => (
          <button
            key={val}
            type="button"
            aria-pressed={period === val}
            className={period === val ? 'm-filter-chip active' : 'm-filter-chip'}
            onClick={() => setPeriod(val)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="m-card-list">
        <div className="m-sum-card">
          <span className="m-tile-ic violet" aria-hidden="true"><Milk size={17} /></span>
          <div className="m-sum-copy">
            <strong>Feeding</strong>
            <small>{feeds.length ? `Avg. ${avgFeed} mL per feed · ${feeds.length} feeds` : 'No bottle feeds in period'}</small>
          </div>
          <div className="m-mini-bars" aria-hidden="true">
            <i style={{ height: '55%' }} /><i style={{ height: '75%' }} /><i style={{ height: '90%' }} /><i style={{ height: '68%' }} />
          </div>
          <ChevronRight size={15} aria-hidden="true" />
        </div>

        <div className="m-sum-card">
          <span className="m-tile-ic mint" aria-hidden="true"><ChartNoAxesCombined size={17} /></span>
          <div className="m-sum-copy">
            <strong>Growth</strong>
            <small>{weight ? `${weight.value} kg` : '—'}{height ? ` · ${height.value} cm` : ''}</small>
          </div>
          <div className="m-mini-bars mint" aria-hidden="true">
            <i style={{ height: '50%' }} /><i style={{ height: '65%' }} /><i style={{ height: '80%' }} /><i style={{ height: '95%' }} />
          </div>
          <ChevronRight size={15} aria-hidden="true" />
        </div>

        <div className="m-sum-card">
          <span className="m-tile-ic rose" aria-hidden="true"><Activity size={17} /></span>
          <div className="m-sum-copy">
            <strong>Symptoms</strong>
            <small>{symptoms.length ? `${symptoms.length} observed` : 'No concerning patterns'}</small>
          </div>
          <ChevronRight size={15} aria-hidden="true" />
        </div>

        <div className="m-sum-card">
          <span className="m-tile-ic peach" aria-hidden="true"><Flag size={17} /></span>
          <div className="m-sum-copy">
            <strong>Milestones</strong>
            <small>{milestones.length ? `${milestones.length} recorded moments` : `Stage: ${profileInfo(p).stage} · Age-aligned`}</small>
          </div>
          <ChevronRight size={15} aria-hidden="true" />
        </div>
      </div>

      <section className="m-doctor-card">
        <div className="m-sum-card compact">
          <span className="m-tile-ic violet" aria-hidden="true"><FileText size={17} /></span>
          <div className="m-sum-copy">
            <strong>Doctor-ready report</strong>
            <small>A clear, chronological summary of feeds, growth, symptoms and more ({rows.length} entries).</small>
          </div>
        </div>
        <button type="button" className="m-primary-cta" disabled={busy} onClick={exportPdf}>
          <Download size={16} />
          Export Report (PDF)
        </button>
        {err && <p role="alert" className="error">{err}</p>}
      </section>

      <div className="privacy-reassurance-card">
        <span className="guidance-ic" aria-hidden="true"><ShieldCheck size={17} /></span>
        <div>
          <strong>No child photos stored</strong>
          <small>Your family’s data stays private and secure.</small>
        </div>
      </div>
    </div>
  );
}

function MobileMore({ go }) {
  const tools = [
    ['LifeLog assistant', 'LifeLog AI', Sparkles, 'violet'],
    ['Care planner', 'Reminders & Planner', CalendarDays, 'blue'],
    ['Health reports', 'Health Summary', FileText, 'mint'],
    ['Pregnancy studio', 'Pregnancy Studio', Orbit, 'rose'],
    ['Feeding lab', 'Feeding Lab', Milk, 'mint'],
    ['Sleep tracker', 'Sleep Studio', Clock3, 'violet'],
    ['Sleep sounds', 'Sleep Sounds', MoonStar, 'blue'],
    ['Baby catalogue', 'AU Baby Catalogue', ShoppingBag, 'peach'],
    ['Health visits', 'Doctors & Visits', Heart, 'rose'],
    ['Care team', 'Care Team', UsersRound, 'mint'],
    ['Privacy & access', 'Privacy & Access', ShieldCheck, 'mint'],
  ];

  return (
    <div className="m-screen-stack">
      <h1 className="m-screen-title">Care Studios &amp; Tools</h1>
      <div className="m-tools-grid">
        {tools.map(([route, label, Icon, colour]) => (
          <button key={route} type="button" className="m-tool-card" onClick={() => go(route)}>
            <Tile icon={Icon} colour={colour} size={18} />
            <strong>{label}</strong>
          </button>
        ))}
      </div>

      <a className="btn m-full-btn" href="./LifeLog-Presentation.mp4" download="LifeLog-Presentation.mp4">
        <Download size={15} />
        Download Demo Video (MP4)
      </a>

      {!simDevice && (
        <a className="btn m-full-btn" href="/">
          <Monitor size={15} />
          Switch to PC / Browser Version
        </a>
      )}
    </div>
  );
}

export default function MobileApp() {
  const [state, setState] = useState(null);
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState('');
  const [id, setId] = useState('');
  const [page, setPage] = useState(() => decodeRoute(location.hash));
  const [day, setDay] = useState(localDay());
  const [filter, setFilter] = useState('all');
  const [modal, setModal] = useState(null);
  const [message, setMessage] = useState('');
  const [dark, setDark] = useState(() => localStorage.getItem('lifelog-theme') === 'dark');
  const [tick, setTick] = useState(Date.now());
  const [pendingCount, setPendingCount] = useState(() => listPendingActions().length);
  const toastT = useRef();

  const toast = (text, undo) => {
    clearTimeout(toastT.current);
    setMessage({ text, undo });
    toastT.current = setTimeout(() => setMessage(''), undo ? 15000 : 3400);
  };

  const refresh = async () => {
    const s = await api('state');
    setState(s);
    setLocked(false);
    setError('');
    return s;
  };

  const syncOffline = async (csrfToken) => {
    const { flushed, remaining } = await flushPendingActions((path, body) => api(path, body, csrfToken));
    setPendingCount(remaining.length);
    if (flushed > 0) {
      await refresh();
      toast(`Synced ${flushed} offline ${flushed === 1 ? 'entry' : 'entries'}.`);
    }
  };

  const enter = async (code) => {
    await api(code ? 'login' : 'demo', code ? { code } : {});
    sessionStorage.setItem('lifelog-returning', '1');
    const s = await refresh();
    await syncOffline(s.csrf);
  };

  useEffect(() => {
    refresh()
      .then((s) => syncOffline(s.csrf))
      .catch(async (e) => {
        if (e.status === 401) {
          if (location.protocol === 'https:' || sessionStorage.getItem('lifelog-returning')) setLocked(true);
          else try { await enter(); } catch (err) { setError(err.message); }
        } else {
          setError(e.message);
        }
      });
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    localStorage.setItem('lifelog-theme', dark ? 'dark' : 'light');
  }, [dark]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'lifelog-theme') setDark(e.newValue === 'dark');
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setTick(Date.now()), 5000);
    const onHash = () => {
      setPage(decodeRoute(location.hash));
      setModal(null);
    };
    window.addEventListener('hashchange', onHash);
    return () => {
      clearInterval(t);
      window.removeEventListener('hashchange', onHash);
    };
  }, []);

  const go = (next) => {
    setModal(null);
    setPage(next);
    location.hash = encodeURIComponent(next);
    window.scrollTo(0, 0);
  };

  const mutate = async (path, body) => {
    try {
      const result = await api(path, body, state.csrf);
      if (path !== 'logout') await refresh();
      return result;
    } catch (e) {
      if (!e.status && path === 'entry') {
        const next = enqueuePendingAction(path, body);
        setPendingCount(next.length);
        return { ok: true, queued: true };
      }
      if (e.status === 401) {
        clearPendingActions();
        setPendingCount(0);
        setState(null);
        setModal(null);
        setLocked(true);
      } else if (e.status === 409) {
        await refresh().catch(() => {});
      }
      throw e;
    }
  };

  if (!state) {
    return (
      <div className="gate">
        <img src="./icon.svg" width="52" alt="" />
        <h1>LifeLog Mobile</h1>
        <p>{locked ? 'Unlock your private workspace' : error || 'Opening your mobile family care…'}</p>
        {locked && (
          <>
            <AsyncForm button="Unlock workspace" save={(v) => enter(v.code)}>
              <label>Workspace access key<input name="code" type="password" required autoComplete="off" /></label>
            </AsyncForm>
            {location.protocol !== 'https:' && (
              <button type="button" className="link" onClick={() => enter().catch((e) => setError(e.message))}>
                Open fictional demo <ArrowRight size={15} />
              </button>
            )}
            {error && <p role="alert">{error}</p>}
          </>
        )}
      </div>
    );
  }

  const p = state.profiles.find((x) => x.id === id) || state.profiles[0];
  const info = profileInfo(p);
  const reminders = state.reminders.filter((r) => r.profile === p.id).sort((a, b) => a.due.localeCompare(b.due));
  const canEdit = state.me.role !== 'viewer';
  const owner = state.me.role === 'owner';
  const records = state.entries.filter((row) => row.profile === p.id).slice().sort((a, b) => b.at.localeCompare(a.at));
  const entries = records.filter((row) => !row.archived);
  const removed = records.filter((row) => row.archived);
  const due = reminders.filter((r) => !r.done && Date.parse(r.due) <= tick);

  const selectProfile = (nextId) => {
    setId(nextId);
    setModal(null);
    setFilter('all');
    setDay(localDay());
  };

  const add = (type = 'feed') => setModal({ kind: 'entry', type });
  const openEntry = (entry) => setModal({ kind: 'detail', entry });
  const openRem = (rem) => setModal({ kind: 'remdetail', rem });

  const sharedProps = {
    p,
    entries,
    removed,
    reminders,
    go,
    day,
    setDay,
    filter,
    setFilter,
    openEntry,
    openRem,
    canEdit,
    owner,
    add,
    mutate,
    state,
    setModal,
    toast,
    selectProfile,
    tick,
    refresh,
    filterLog: (type, d) => { setFilter(type); setDay(d); go('Daily log'); },
    alerts: { supported: false, enabled: false, quietEnabled: false, quietStart: '22:00', quietEnd: '07:00', setEnabled: () => {}, setQuietEnabled: () => {}, setQuietRange: () => {}, testAlert: () => {} },
  };

  const isHome = page === 'Overview';
  const backTarget = ['Overview', 'Daily log', 'Growth & profile', 'More'].includes(page) ? 'Overview' : 'More';

  return (
    <div className="m-shell">
      <header className="m-header">
        {isHome ? (
          <div className="m-brand">
            <img src="./icon.svg" width="26" height="26" alt="" />
            <span>LifeLog</span>
          </div>
        ) : (
          <div className="m-header-route">
            <button type="button" className="iconbtn" aria-label="Go back" onClick={() => go(backTarget)}>
              <ChevronLeft size={20} />
            </button>
            <span>{ROUTE_TITLES[page]}</span>
          </div>
        )}

        <div className="m-header-actions">
          <button type="button" className="iconbtn" onClick={() => setDark(!dark)} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}>
            {dark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button type="button" className="iconbtn bell" aria-label="Open reminders" onClick={() => go('Care planner')}>
            <Bell size={17} />{due.length > 0 && <i />}
          </button>
        </div>
      </header>

      <main id="main-content" className="m-main" tabIndex={-1}>
        {pendingCount > 0 && (
          <div className="dueAlert" role="status">
            <span>{pendingCount} offline entry pending</span>
            <button type="button" className="btn" onClick={() => syncOffline(state.csrf)}>
              <RefreshCw size={13} />Sync
            </button>
          </div>
        )}

        {page === 'Overview' && <MobileHome {...sharedProps} />}
        {page === 'Growth & profile' && <MobileGrowth {...sharedProps} />}
        {page === 'Daily log' && <MobileTimeline {...sharedProps} />}
        {page === 'LifeLog assistant' && <MobileAssistant {...sharedProps} />}
        {page === 'Care planner' && <MobilePlanner {...sharedProps} />}
        {page === 'Health reports' && <MobileReport {...sharedProps} />}
        {page === 'More' && <MobileMore go={go} />}
        {!['Overview', 'Growth & profile', 'Daily log', 'LifeLog assistant', 'Care planner', 'Health reports', 'More'].includes(page) && (
          <div className="m-studio-wrap">
            <h1 className="m-screen-title">{ROUTE_TITLES[page] || page}</h1>
            <Pages {...sharedProps} page={page} />
          </div>
        )}

        <footer className="m-footer">
          <span><LockKeyhole size={12} /> Encrypted mobile app</span>
          <span>{info.stage}</span>
        </footer>
      </main>

      <nav className="m-tabbar" aria-label="Mobile navigation">
        {[
          ['Overview', 'Home', Home],
          ['Daily log', 'Log', BookOpen],
          ['Growth & profile', 'Insights', ChartNoAxesCombined],
          [canEdit ? 'new-entry' : 'Care planner', canEdit ? 'Add' : 'Plan', canEdit ? Plus : CalendarDays],
          ['More', 'More', Sparkles],
        ].map(([target, label, Icon]) => {
          if (target === 'new-entry') return (
            <button key={target} type="button" className="m-tab m-tab-add"
              aria-label="Add care entry" onClick={() => setModal({ kind: 'logpicker' })}>
              <span className="m-tab-add-icon"><Icon size={20} /></span>
              <span>{label}</span>
            </button>
          );
          const active = page === target || (target === 'More' && !['Overview', 'Daily log', 'Growth & profile'].includes(page));
          return (
            <button
              key={target}
              type="button"
              className={active ? 'm-tab active' : 'm-tab'}
              aria-current={page === target ? 'page' : undefined}
              onClick={() => go(target)}
            >
              <Icon size={20} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {modal && (
        <Forms
          key={modal.kind + (modal.type || '')}
          {...sharedProps}
          modal={modal}
          close={() => setModal(null)}
          logout={async () => {
            clearPendingActions();
            setPendingCount(0);
            await mutate('logout', {});
            setState(null);
            setLocked(true);
            setModal(null);
          }}
        />
      )}

      {message && (
        <div className="toast m-toast">
          <span role="status"><Check size={16} />{message.text}</span>
          {message.undo && (
            <button
              type="button"
              className="btn"
              onClick={async () => {
                const undo = message.undo;
                toast('Undoing…');
                try { await undo(); toast('Entry undone.'); } catch (err) { toast(err.message); }
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
