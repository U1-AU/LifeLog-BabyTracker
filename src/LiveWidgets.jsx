import React, { useEffect, useState } from 'react';
import { ArrowUp, ArrowDown, Bell, Clock3, Cloud, CloudRain, Droplets, Laptop, Milk, MoonStar, Smartphone, Sun, Tablet } from 'lucide-react';
import { clock, duration } from './domain.js';
import { computeWidgetStats, formatElapsed } from './widgetStats.js';
import { REGIONS, formatTemp, loadLocalePrefs, saveLocalePrefs } from './regionConfig.js';
import { LANGUAGES } from './i18n.js';

const widgetLabels=['Feed','Sleep','Nappies','Reminder','Weather'];

function WidgetGrid({children,member}){
  const key='lifelog-widget-layout:'+member;
  const defaults=widgetLabels.map((_,id)=>({id,show:true}));
  const [layout,setLayout]=useState(()=>{
    try{
      const saved=JSON.parse(localStorage.getItem(key));
      if(Array.isArray(saved)&&saved.length===defaults.length&&
        defaults.every(({id})=>saved.some(item=>item.id===id&&typeof item.show==='boolean')))return saved;
    }catch{}
    return defaults;
  });
  const [failed,setFailed]=useState(false);
  function update(next){
    setLayout(next);
    try{localStorage.setItem(key,JSON.stringify(next));setFailed(false);}catch{setFailed(true);}
  }
  function move(index,delta){
    const next=[...layout];
    next.splice(index+delta,0,...next.splice(index,1));
    update(next);
  }
  const tiles=React.Children.toArray(children);
  return <>
    <details className="widget-choice">
      <summary>Customise widgets</summary>
      {layout.map(({id,show},index)=><div key={id}>
        <label><input type="checkbox" checked={show} onChange={()=>update(layout.map(row=>row.id===id?{id,show:!show}:row))}/>{widgetLabels[id]}</label>
        <button className="iconbtn" disabled={!index} aria-label={'Move '+widgetLabels[id]+' up'} onClick={()=>move(index,-1)}><ArrowUp size={16}/></button>
        <button className="iconbtn" disabled={index===layout.length-1} aria-label={'Move '+widgetLabels[id]+' down'} onClick={()=>move(index,1)}><ArrowDown size={16}/></button>
      </div>)}
      <button className="link" onClick={()=>update(defaults)}>Restore default widgets</button>
      {failed&&<p role="status">Changes apply until this panel closes.</p>}
    </details>
    <div className="live-widgets-grid">{layout.filter(row=>row.show).map(row=>tiles[row.id])}</div>
  </>;
}

export function WidgetDrawer(props) {
  const [open,setOpen]=useState(false);
  return <details className="widget-drawer" onToggle={event=>setOpen(event.currentTarget.open)}>
    <summary>Live widgets &amp; local time</summary>
    {open&&<LiveWidgetsStrip {...props}/>}
  </details>;
}

export function LiveWidgetsStrip({ p, entries, reminders, state, add, repeat, go, canEdit, compact = false, locale, setLocale }) {
  const [now, setNow] = useState(() => Date.now());
  const [weather, setWeather] = useState(null);
  const [wBusy, setWBusy] = useState(false);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const loc = locale || loadLocalePrefs();
  const reg = REGIONS[loc.country] || REGIONS.AU;
  const city = loc.city || reg.defaultCity;
  const zone = reg.cities.find(c => c.name === city)?.timezone || 'Australia/Melbourne';
  const liveClock = new Intl.DateTimeFormat(reg.locale, { timeZone: zone, hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true }).format(now);
  async function fetchQuickWeather() {
    setWBusy(true);
    try {
      const r = await fetch('/api/weather?' + new URLSearchParams({ city }), { cache: 'no-store' });
      const data = await r.json();
      if (r.ok) {
        setWeather(data);
        try { sessionStorage.setItem('lifelog-weather:' + city, JSON.stringify(data)); } catch {}
      }
    } catch {}
    finally { setWBusy(false); }
  }
  const CondIcon = weather?.code >= 51 ? CloudRain : weather?.code >= 2 ? Cloud : Sun;

  const stats = computeWidgetStats(p, entries, reminders, state, now);
  const feedUntilMs = stats.nextFeedRem ? Date.parse(stats.nextFeedRem.due) - now : null;
  const remUntilMs = stats.nextAnyRem ? Date.parse(stats.nextAnyRem.due) - now : null;

  return (
    <section className={compact ? 'live-widgets compact' : 'card live-widgets'} aria-label="Live care widgets">
      <div className="live-widgets-head">
        <strong><Clock3 size={14} aria-hidden="true" /> Live Care Widgets</strong>
        <small>{p.name} · Auto-updating</small>
      </div>
      <WidgetGrid member={state.me.id} key={state.me.id}>
        <button
          type="button"
          className="lw-tile lw-mint"
          onClick={() => (canEdit ? (repeat ? repeat() : add('feed')) : go('Feeding lab'))}
        >
          <span className="lw-top"><Milk size={15} aria-hidden="true" /> <span aria-hidden="true">🍼</span> Next / Last Feed</span>
          <strong>{stats.feedElapsedMs != null ? `${formatElapsed(stats.feedElapsedMs)} ago` : 'No feed yet'}</strong>
          <small>
            {stats.lastFeed?.value ? `${stats.lastFeed.value} ${stats.lastFeed.type === 'feed' ? 'mL' : 'min'} · ` : ''}
            {feedUntilMs != null
              ? (feedUntilMs <= 0 ? 'Feed reminder due' : `Next in ${formatElapsed(feedUntilMs)}`)
              : `${stats.todayMl} mL today`}
          </small>
        </button>

        <button type="button" className="lw-tile lw-violet" onClick={() => go('Sleep tracker')}>
          <span className="lw-top"><MoonStar size={15} aria-hidden="true" /> <span aria-hidden="true">🌙</span> {stats.activeSleep ? 'Sleep Timer' : 'Awake Window'}</span>
          <strong>
            {stats.activeSleep
              ? formatElapsed(now - Date.parse(stats.activeSleep.at))
              : (stats.lastSleep ? duration(stats.lastSleep.awakeMinutes) : 'Ready')}
          </strong>
          <small>
            {stats.activeSleep
              ? `Sleeping since ${clock(stats.activeSleep.at)}`
              : (stats.lastSleep ? `Awake since ${clock(stats.lastSleep.entry.at)}` : 'Tap to time sleep')}
          </small>
        </button>

        <button
          type="button"
          className="lw-tile lw-blue"
          onClick={() => (canEdit ? add('nappy') : go('Daily log'))}
        >
          <span className="lw-top"><Droplets size={15} aria-hidden="true" /> <span aria-hidden="true">🧷</span> Nappies Today</span>
          <strong>{stats.nappyCount} {stats.nappyCount === 1 ? 'change' : 'changes'}</strong>
          <small>Wet, dirty or mixed · Tap to log</small>
        </button>

        <button type="button" className="lw-tile lw-peach" onClick={() => go('Care planner')}>
          <span className="lw-top"><Bell size={15} aria-hidden="true" /> <span aria-hidden="true">🔔</span> Next Care Alert</span>
          <strong>
            {remUntilMs == null
              ? 'All caught up'
              : (remUntilMs <= 0 ? 'Due now' : `In ${formatElapsed(remUntilMs)}`)}
          </strong>
          <small>{stats.nextAnyRem ? `${stats.nextAnyRem.title} · ${clock(stats.nextAnyRem.due)}` : 'No pending tasks'}</small>
        </button>

        <button type="button" className="lw-tile lw-cyan" onClick={fetchQuickWeather} disabled={wBusy}>
          <span className="lw-top"><CondIcon size={15} aria-hidden="true" /> {city} · {reg.currency}</span>
          <strong className="local-time-readout">{liveClock}</strong>
          <small>{wBusy ? 'Checking weather…' : (weather ? `${formatTemp(weather.temp, reg.code)} · ${weather.condition}` : 'Tap for local weather')}</small>
        </button>
      </WidgetGrid>
      {!compact && setLocale && (
        <div className="wrap" role="region" aria-label="Local time and weather" style={{ marginTop: 10, justifyContent: 'flex-end', alignItems: 'center' }}>
          <select aria-label="Country or region" value={reg.code} onChange={e => {
            const nextReg = REGIONS[e.target.value] || REGIONS.AU;
            const next = { country: nextReg.code, city: nextReg.defaultCity, lang: nextReg.defaultLang, autoTranslate: nextReg.code !== 'AU' && nextReg.defaultLang !== 'en' };
            setLocale(next); saveLocalePrefs(next); setWeather(null);
            try { localStorage.setItem('lifelog-city', nextReg.defaultCity); } catch {}
          }}>{Object.values(REGIONS).map(r => <option key={r.code} value={r.code}>{r.name} ({r.currency})</option>)}</select>
          <select aria-label={reg.code === 'AU' ? 'Australian city' : 'Local city'} value={city} onChange={e => {
            const next = { ...loc, city: e.target.value };
            setLocale(next); saveLocalePrefs(next); setWeather(null);
            try { localStorage.setItem('lifelog-city', e.target.value); } catch {}
          }}>{reg.cities.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}</select>
          <select aria-label="App language" value={loc.lang} onChange={e => {
            const next = { ...loc, lang: e.target.value, autoTranslate: e.target.value !== 'en' };
            setLocale(next); saveLocalePrefs(next);
          }}>{Object.entries(LANGUAGES).map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select>
        </div>
      )}
    </section>
  );
}

export function LiveWidgetShowcase({ p, entries, reminders, state }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const stats = computeWidgetStats(p, entries, reminders, state, now);
  const devices = [
    {
      name: 'iPhone Lock Screen & StandBy',
      Icon: Smartphone,
      badge: 'iOS 27.3 Widget',
      line1: stats.feedElapsedMs != null ? `Feed: ${formatElapsed(stats.feedElapsedMs)} ago` : 'Feed: Ready',
      line2: stats.activeSleep ? `Sleeping · ${formatElapsed(now - Date.parse(stats.activeSleep.at))}` : `Awake · ${stats.lastSleep ? duration(stats.lastSleep.awakeMinutes) : '0m'}`,
      line3: `${stats.nappyCount} nappies · ${stats.todayMl} mL`,
    },
    {
      name: 'iPadOS Home & Today View',
      Icon: Tablet,
      badge: 'iPadOS 27 Medium',
      line1: `${p.name} · ${stats.info.stage}`,
      line2: stats.nextAnyRem ? `Next: ${stats.nextAnyRem.title} (${clock(stats.nextAnyRem.due)})` : 'All reminders complete',
      line3: `Last feed ${stats.lastFeed?.value ? stats.lastFeed.value + (stats.lastFeed.type==='feed'?' mL':' min') : '—'} at ${stats.lastFeed ? clock(stats.lastFeed.at) : '—'}`,
    },
    {
      name: 'Android Material Glance',
      Icon: Smartphone,
      badge: 'Android 17 Widget',
      line1: `${stats.todayMl} mL formula/milk today`,
      line2: stats.lastSleep ? `Awake ${duration(stats.lastSleep.awakeMinutes)}` : 'Sleep tracker ready',
      line3: `${stats.nappyCount} wet/soiled nappies`,
    },
    {
      name: 'macOS & Windows Desktop Widget',
      Icon: Laptop,
      badge: 'Desktop Notification Bar',
      line1: `Care Handoff · ${stats.info.age}`,
      line2: stats.feedElapsedMs != null ? `Last bottle ${formatElapsed(stats.feedElapsedMs)} ago` : 'Ready to log bottle',
      line3: stats.nextAnyRem ? `Due ${clock(stats.nextAnyRem.due)}` : 'No overdue alerts',
    },
  ];

  return (
    <section className="card stack" aria-label="Multi-device live widgets preview">
      <div className="spread">
        <div>
          <h2>Live Widgets for iPhone, iPad, Android &amp; PC</h2>
          <p className="contextline">Real-time feed countdowns, sleep/awake timers, nappy totals and next reminders across every device format. Native OS home/lock-screen WidgetKit &amp; Android Glance extensions require Xcode/Android Studio builds.</p>
        </div>
      </div>
      <div className="platform-grid">
        {devices.map(({ name, Icon, badge, line1, line2, line3 }) => (
          <article className="platform-card" key={name}>
            <div className="spread">
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Icon size={16} aria-hidden="true" />{name}</strong>
              <span className="pill">{badge}</span>
            </div>
            <p><strong>{line1}</strong></p>
            <small className="contextline">{line2}</small>
            <small className="contextline">{line3}</small>
          </article>
        ))}
      </div>
    </section>
  );
}

export function LiveNotch({ p, entries, reminders, state, go, compact = false }) {
  const [now, setNow] = useState(() => Date.now());
  const loc = loadLocalePrefs();
  const reg = REGIONS[loc.country] || REGIONS.AU;
  const city = loc.city || reg.defaultCity;
  let cachedWeather = null;
  try { cachedWeather = JSON.parse(sessionStorage.getItem('lifelog-weather:' + city) || 'null'); } catch {}

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  if (!p) return null;
  const zone = reg.cities.find(c => c.name === city)?.timezone || 'Australia/Melbourne';
  const shortTime = new Intl.DateTimeFormat(reg.locale, { timeZone: zone, hour: 'numeric', minute: '2-digit', hour12: true }).format(now);
  const stats = computeWidgetStats(p, entries, reminders, state, now);
  const feedUntilMs = stats.nextFeedRem ? Date.parse(stats.nextFeedRem.due) - now : null;
  const remDue = stats.nextAnyRem && Date.parse(stats.nextAnyRem.due) <= now;
  const CareIcon = stats.activeSleep ? MoonStar : (remDue ? Bell : Milk);
  const WeatherIcon = cachedWeather?.code >= 51 ? CloudRain : cachedWeather?.code >= 2 ? Cloud : Sun;
  const compactElapsed = ms => {
    const min = Math.max(0, Math.floor(ms / 60000));
    const h = Math.floor(min / 60);
    const m = min % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };
  const primary = stats.activeSleep
    ? `Sleep ${compact ? compactElapsed(now - Date.parse(stats.activeSleep.at)) : formatElapsed(now - Date.parse(stats.activeSleep.at))}`
    : (stats.feedElapsedMs != null
      ? (compact ? `Feed ${compactElapsed(stats.feedElapsedMs)}` : `Feed ${formatElapsed(stats.feedElapsedMs)} ago`)
      : 'Feed ready');
  const secondary = stats.activeSleep
    ? `${city} ${shortTime}`
    : (feedUntilMs != null
      ? (feedUntilMs <= 0 ? `Feed due · ${shortTime}` : `Next ${formatElapsed(feedUntilMs)} · ${city} ${shortTime}`)
      : `${city} ${shortTime}`);
  const target = stats.activeSleep ? 'Sleep tracker' : 'Overview';

  return (
    <button
      type="button"
      className={compact ? 'live-notch compact' : 'live-notch'}
      title={`Live care counter: ${primary}, ${secondary}`}
      onClick={() => go(target)}
    >
      <span className={stats.activeSleep ? 'notch-dot sleeping' : 'notch-dot'} aria-hidden="true" />
      <CareIcon size={14} className="notch-care-icon" aria-hidden="true" />
      <span className="notch-primary">{primary}</span>
      {!compact && <span className="notch-sep" aria-hidden="true">·</span>}
      {!compact && <span className="notch-secondary">{secondary}</span>}
      {!compact && cachedWeather?.temp != null && (
        <span className="notch-weather" aria-hidden="true"><WeatherIcon size={12} /> {formatTemp(cachedWeather.temp, reg.code)}</span>
      )}
    </button>
  );
}
