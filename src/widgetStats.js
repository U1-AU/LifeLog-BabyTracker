import { localDay, profileInfo } from './domain.js';
import { latestCompletedSleep } from './sleepSummary.js';

export function formatElapsed(ms) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${String(s).padStart(2, '0')}s`;
  return `${s}s`;
}

export function computeWidgetStats(p, entries = [], reminders = [], state = {}, now = Date.now()) {
  const today = localDay(now);
  const todayRows = entries.filter(e => !e.archived && localDay(e.at) === today);
  const feeds = entries.filter(e => !e.archived && (e.type === 'feed' || e.type === 'breastfeed'));
  const lastFeed = feeds[0] || null;
  const feedElapsedMs = lastFeed ? Math.max(0, now - Date.parse(lastFeed.at)) : null;

  const nextFeedRem = reminders.find(r => !r.done && r.category === 'Feeding') || null;
  const nextAnyRem = reminders.find(r => !r.done) || null;
  const activeSleep = state?.sleepTimers?.[p.id] || null;
  const lastSleep = latestCompletedSleep(entries, now);

  const nappyCount = todayRows.filter(e => e.type === 'nappy').length;
  const todayMl = todayRows
    .filter(e => e.type === 'feed' && Number.isFinite(e.value))
    .reduce((sum, e) => sum + e.value, 0);

  return {
    todayMl,
    nappyCount,
    lastFeed,
    feedElapsedMs,
    nextFeedRem,
    nextAnyRem,
    activeSleep,
    lastSleep,
    info: profileInfo(p, today),
  };
}
