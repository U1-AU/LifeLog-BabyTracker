import CareWeek from '../../CareWeek.jsx';
import CareHandoff from '../../CareHandoff.jsx';
import React from 'react';
import { Activity, Baby, Bell, ChevronRight, Droplets, Milk, MoonStar, NotebookPen, Orbit, Sparkles } from 'lucide-react';
import { clock, dateLabel, duration, kinds, localDay, profileInfo, shiftDay, sleepMinutesOnDay, stamp } from '../../domain.js';
import { Avatar } from '../../ui.jsx';
import { CareHeroArt, GrowthRings } from '../../Identity.jsx';
import { WidgetDrawer } from '../../LiveWidgets.jsx';

export default function MobileHome({ p, entries, reminders, day, setDay, tick, add, canEdit, go, openEntry, openRem, setModal, state, refresh, toast, mutate }) {
  const info = profileInfo(p);
  const firstName = p.name.split(' ')[0];
  const prenatal = p.kind === 'pregnancy';
  const hour = new Date(tick).getHours();
  const greeting = hour < 12 ? 'Good morning!' : hour < 18 ? 'Good afternoon!' : 'Good evening!';

  const isToday=day===localDay(tick);
  const today = entries.filter((e) => localDay(e.at) === day);
  const todayFeeds = today.filter((e) => e.type === 'feed');
  const todayNappies = today.filter((e) => e.type === 'nappy');
  const sleepMins = entries
    .filter((e) => e.type === 'sleep')
    .reduce((sum, row) => sum + sleepMinutesOnDay(row, day), 0);
  const sleepCount = entries.filter(e=>sleepMinutesOnDay(e,day)>0).length;

  const lastFeed = (isToday?entries:today).find((e) => e.type === 'feed' || e.type === 'breastfeed');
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

  const nappyWet = todayNappies.filter((e) => /\bwet\b/i.test(e.detail || '')).length;
  const nappyDirty = todayNappies.filter((e) => /\bdirty|soiled|poo\b/i.test(e.detail || '')).length;
  const nappyMixed = todayNappies.filter((e) => /\bmixed|both\b/i.test(e.detail || '')).length;
  const nappyMeta = [nappyWet && `${nappyWet} wet`, nappyDirty && `${nappyDirty} dirty`, nappyMixed && `${nappyMixed} mixed`]
    .filter(Boolean)
    .join(' · ') || (todayNappies.length ? `${todayNappies.length} logged` : 'Tap to log');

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
        <span className="m-greeting-kicker">{stamp(tick, { weekday: 'long', day: 'numeric', month: 'short' })}</span>
        <h1 className="m-h1">{greeting}</h1>
        <p className="m-subcopy">Here’s how {firstName} is doing today.</p>
      </div>

      <button type="button" className="m-child-card" data-profile-kind={p.kind} onClick={() => setModal({ kind: 'switch' })}>
        {!prenatal&&<span className="m-hero-media" aria-hidden="true"><CareHeroArt/></span>}
        <GrowthRings/>
        <span className="m-child-art" aria-hidden="true">
          <Avatar id={p.avatar || (prenatal ? 'moon' : 'bear')} />
        </span>
        <div className="m-child-meta">
          <strong>{p.name}</strong>
          <small>{info.age}{latestWeight ? ` · ${latestWeight.value} kg` : ''}</small>
          <span className="m-stage-tag">{info.stage}</span>
        </div>
        <ChevronRight size={16} aria-hidden="true" />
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
          <span>{nextRem ? `${localDay(nextRem.due) === localDay(tick) ? 'Today' : dateLabel(nextRem.due)}, ${clock(nextRem.due)}` : 'Tap to add a reminder'}</span>
        </div>
        <ChevronRight size={16} aria-hidden="true" />
      </button>

      {!prenatal&&<section className="card" aria-label="Day at a glance">
        <div className="spread"><h2>{isToday?'Today':dateLabel(day)}</h2>
          {!isToday&&<button className="link" onClick={()=>setDay(localDay(tick))}>Return to today</button>}
        </div>
        <CareWeek {...{day,setDay,tick,entries}}/>
      </section>}
      {!prenatal && (
        <div className="m-stat-pair">
          <button
            type="button"
            className="m-mini-card metric-feed"
            onClick={() => (lastFeed ? openEntry(lastFeed) : canEdit&&isToday?add('feed'):go('Daily log'))}
          >
            <div className="m-mini-head">
              <span className="m-tile-ic mint m-tile-sm" aria-hidden="true"><Milk size={14} /></span>
              <small>Last feed</small>
            </div>
            <strong>{lastFeed?.value ? `${lastFeed.value} ${kinds[lastFeed.type].unit}` : `${todayFeeds.length} feeds`}</strong>
            <span>{todayFeeds.length ? `${Math.round(todayFeeds.reduce((s, e) => s + (e.value || 0), 0))} mL · ` : ''}{lastFeed ? clock(lastFeed.at) : 'No feed logged'}</span>
          </button>

          <button
            type="button"
            className="m-mini-card"
            onClick={() => (canEdit&&isToday ? add('nappy') : go('Daily log'))}
          >
            <div className="m-mini-head">
              <span className="m-tile-ic blue m-tile-sm" aria-hidden="true"><Droplets size={14} /></span>
              <small>Nappy changes</small>
            </div>
            <strong>{todayNappies.length} {isToday?'today':'logged'}</strong>
            <span>{nappyMeta}</span>
          </button>
        </div>
      )}

      {!prenatal&&<button type="button" className="m-sleep-card" onClick={() => go('Sleep tracker')}>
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
      </button>}

      {!prenatal&&<CareHandoff key={p.id} {...{p,state,entries,reminders,openEntry,openRem,go,tick,refresh,toast,mutate,canEdit}}/>}
      {!prenatal&&<WidgetDrawer compact p={p} entries={entries} reminders={reminders} state={state} add={add} repeat={repeatBottle} go={go} canEdit={canEdit}/>}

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

    </div>
  );
}
