import React, { lazy, Suspense, useEffect, useState } from 'react';
import { ArrowRight, Bell, BookOpen, CalendarDays, ChartNoAxesCombined, Check, ChevronLeft, Home, LockKeyhole, Moon, Menu, Plus, Sun } from 'lucide-react';
import { localDay, profileInfo } from '../domain.js';
import { AsyncForm } from '../ui.jsx';
import { BrandMark, PageAtmosphere, ThemeEmoji } from '../Identity.jsx';
import { pageFor } from '../navigation.js';
import Forms from '../Forms.jsx';
import Pages from '../Pages.jsx';
import {useWorkspace} from '../useWorkspace.js';
import {DraftStatus} from '../DraftStatus.jsx';
import {useReminderAlerts} from '../reminderAlerts.js';
import ReminderSettings from '../ReminderSettings.jsx';
import AssistantDock from '../AssistantDock.jsx';
import {LiveNotch} from '../LiveWidgets.jsx';
import { linkLocalAccount, loadAccountPlan } from '../accountPlans.js';
import '../astra-ui.css';
import MobileHome from './screens/MobileHome.jsx';
import MobileMore from './screens/MobileMore.jsx';
const MobileGrowth=lazy(()=>import('./screens/MobileGrowth.jsx'));
const MobileTimeline=lazy(()=>import('./screens/MobileTimeline.jsx'));
const MobileAssistant=lazy(()=>import('./screens/MobileAssistant.jsx'));
const MobilePlanner=lazy(()=>import('./screens/MobilePlanner.jsx'));
const MobileReport=lazy(()=>import('./screens/MobileReport.jsx'));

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
  More: 'Workspace menu',
  'Pregnancy studio': 'Pregnancy Studio',
  'Feeding lab': 'Feeding Lab',
  'Sleep tracker': 'Sleep Studio',
  'Storybooks': 'Storybooks',
  'Sleep sounds': 'Sleep Sounds',
  'Baby catalogue': 'Baby Catalogue',
  'Family achievements': 'Family Achievements',
  'Health visits': 'Health Visits',
  'Connected devices': 'Devices & Install',
  'Care team': 'Care Team',
  'Privacy & access': 'Privacy & Access',
  Appearance: 'Appearance',
};

function decodeRoute(hash) {
  try {
    const raw = decodeURIComponent((hash || '').replace(/^#/, ''));
    return ROUTE_TITLES[raw] ? raw : 'Overview';
  } catch {
    return 'Overview';
  }
}

export default function MobileApp() {
  const [id, setId] = useState('');
  const [page, setPage] = useState(() => decodeRoute(location.hash));
  const [day, setDay] = useState(localDay());
  const [filter, setFilter] = useState('all');
  const [modal, setModal] = useState(null);
  const workspace = useWorkspace(setModal);
  const { state, locked, error, setError, message, dark, setDark, tick, toast, refresh, mutate, enter, logout } = workspace;
  const alerts = useReminderAlerts(state?.reminders,tick,state?.me);

  useEffect(() => {
    const onHash = () => {
      setPage(decodeRoute(location.hash));
      setModal(null);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = (next) => {
    setModal(null);
    setPage(next);
    location.hash = encodeURIComponent(next);
    window.scrollTo(0, 0);
  };

  if (!state) {
    return (
      <div className="gate">
        <BrandMark/>
        <h1>LifeLog Mobile</h1>
        <p>{locked ? 'Unlock your private workspace' : error || 'Opening your mobile family care…'}</p>
        {locked && (
          <>
            <AsyncForm button="Unlock workspace" save={(v) => enter(v.code)}>
              <label>Workspace access key<input name="code" type="password" required autoComplete="off" /></label>
            </AsyncForm>
            {location.protocol !== 'https:' && (
              <div className="stack" style={{gap:8,width:'100%',maxWidth:340}}>
                <button type="button" className="btn" onClick={() => { linkLocalAccount(loadAccountPlan(), { provider: 'apple', email: 'alex.bennett@icloud.example', name: 'Apple Account' }); return enter().catch((e) => setError(e.message)); }}>
                  Continue with Apple
                </button>
                <button type="button" className="btn" onClick={() => { linkLocalAccount(loadAccountPlan(), { provider: 'google', email: 'alex.bennett@gmail.example', name: 'Google Account' }); return enter().catch((e) => setError(e.message)); }}>
                  Continue with Google
                </button>
                <form className="stack" style={{gap:6}} onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  const email = String(fd.get('email') || '').trim();
                  if (!email) return;
                  linkLocalAccount(loadAccountPlan(), { provider: 'email', email, name: email.split('@')[0] });
                  enter().catch((err) => setError(err.message));
                }}>
                  <input type="email" name="email" required placeholder="Sign up or sign in with email…" />
                  <button type="submit" className="primary">Sign up / Sign in with Email</button>
                </form>
              </div>
            )}
            {error && <p role="alert">{error}</p>}
          </>
        )}
      </div>
    );
  }

  if(!state.profiles.length){
    return <div className="gate"><BrandMark/><h1>No profiles shared</h1>
      <p>Ask the workspace owner to share an active family profile.</p>
      <AsyncForm button="Lock workspace" save={logout}/>
    </div>;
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
    preferences: workspace,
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
  };

  const mood=pageFor(page).mood||(page==='More'?'privacy':'daily');
  const isHome = page === 'Overview';
  const backTarget = ['Overview', 'Daily log', 'Growth & profile', 'More'].includes(page) ? 'Overview' : 'More';

  return (
    <div className="m-shell">
      <header className="m-header">
        {isHome ? (
          <div className="m-brand">
            <BrandMark/>
            <span>LifeLog</span>
            <ThemeEmoji/>
          </div>
        ) : (
          <div className="m-header-route">
            <button type="button" className="iconbtn" aria-label="Go back" onClick={() => go(backTarget)}>
              <ChevronLeft size={20} />
            </button>
            <BrandMark/>
            <span className="m-route-title">{ROUTE_TITLES[page]}</span>
            <ThemeEmoji kind={mood}/>
          </div>
        )}

        <LiveNotch p={p} entries={entries} reminders={reminders} state={state} go={go} compact/>
        <div className="m-header-actions">
          <button type="button" className="iconbtn" onClick={() => setDark(!dark)} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}>
            {dark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button type="button" className="iconbtn bell" aria-label="Open reminders" onClick={() => go('Care planner')}>
            <Bell size={17} />{due.length > 0 && <i />}
          </button>
        </div>
      </header>

      <main id="main-content" className="m-main" data-mood={mood} tabIndex={-1}>
        <PageAtmosphere key={page}/>
        <DraftStatus workspace={workspace}/>

        <Suspense fallback={<p className="contextline" role="status">Opening view…</p>}>
        {page === 'Overview' && <MobileHome {...sharedProps} />}
        {page === 'Growth & profile' && <MobileGrowth {...sharedProps} />}
        {page === 'Daily log' && <MobileTimeline {...sharedProps} />}
        {page === 'LifeLog assistant' && <MobileAssistant key={p.id} {...sharedProps} />}
        {page === 'Care planner' && <><MobilePlanner {...sharedProps}/><ReminderSettings alerts={alerts} csrf={state.csrf}/></>}
        {page === 'Health reports' && <MobileReport {...sharedProps} />}
        {page === 'More' && <MobileMore go={go} simDevice={simDevice}/>}
        {!['Overview', 'Growth & profile', 'Daily log', 'LifeLog assistant', 'Care planner', 'Health reports', 'More'].includes(page) && (
          <div className="m-studio-wrap" data-mood={pageFor(page).mood}>
            <h1 className="m-screen-title">{ROUTE_TITLES[page] || page}</h1>
            <Pages {...sharedProps} page={page} />
          </div>
        )}

        </Suspense>

        <footer className="m-footer">
          <span><LockKeyhole size={12} /> Encrypted mobile app</span>
          <span>{info.stage}</span>
        </footer>
      </main>

      <AssistantDock key={p.id} {...{p,entries,reminders,page,go,openEntry,state,setModal,canEdit}}/>
      <nav className="m-tabbar" aria-label="Mobile navigation">
        {[
          ['Overview', 'Home', Home],
          ['Daily log', 'Log', BookOpen],
          [canEdit ? 'new-entry' : 'Care planner', canEdit ? 'Add' : 'Plan', canEdit ? Plus : CalendarDays],
          ['Growth & profile', 'Insights', ChartNoAxesCombined],
          ['More', 'More', Menu],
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
          logout={logout}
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
