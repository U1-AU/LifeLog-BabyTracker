import { profileInfo } from './domain.js';

const AWAKE_GUIDE = {
  Newborn: { minAwakeMin: 40, maxAwakeMin: 65, feedIntervalMin: 180, label: 'Newborn (0–1 mo)' },
  Baby: { minAwakeMin: 90, maxAwakeMin: 150, feedIntervalMin: 210, label: 'Baby (1–12 mo)' },
  Toddler: { minAwakeMin: 240, maxAwakeMin: 360, feedIntervalMin: 240, label: 'Toddler (1–3 y)' },
  Child: { minAwakeMin: 360, maxAwakeMin: 720, feedIntervalMin: 300, label: 'Child (4–12 y)' },
  Teen: { minAwakeMin: 480, maxAwakeMin: 900, feedIntervalMin: 360, label: 'Teen (13–18 y)' },
  Adult: { minAwakeMin: 480, maxAwakeMin: 960, feedIntervalMin: 360, label: 'Adult' },
};

export function computeSleepFeedSync(p, entries, state, now = Date.now()) {
  if (!p || p.kind === 'pregnancy') return null;
  const info = profileInfo(p);
  const guide = AWAKE_GUIDE[info.stage] || AWAKE_GUIDE.Newborn;
  const active = (entries || []).filter(e => !e.archived);
  const lastFeed = active
    .filter(e => e.type === 'feed' || e.type === 'breastfeed')
    .sort((a, b) => b.at.localeCompare(a.at))[0] || null;
  const lastSleep = active
    .filter(e => e.type === 'sleep')
    .sort((a, b) => b.at.localeCompare(a.at))[0] || null;
  const activeTimer = state?.sleepTimers?.[p.id] || null;

  const lastSleepEndMs = lastSleep ? Date.parse(lastSleep.at) : null;
  const lastFeedMs = lastFeed ? Date.parse(lastFeed.at) : null;

  const targetSleepAtMs = activeTimer
    ? null
    : (lastSleepEndMs ? lastSleepEndMs + Math.round((guide.minAwakeMin + guide.maxAwakeMin) / 2) * 60000 : now + guide.minAwakeMin * 60000);
  const targetFeedAtMs = lastFeedMs
    ? lastFeedMs + guide.feedIntervalMin * 60000
    : now + guide.feedIntervalMin * 60000;

  return {
    stage: info.stage,
    guide,
    activeTimer,
    lastFeed,
    lastSleep,
    targetSleepAtMs,
    targetFeedAtMs,
    eatPlaySleepPhase: activeTimer
      ? 'Sleep (resting now)'
      : (lastFeedMs && (!lastSleepEndMs || lastFeedMs > lastSleepEndMs) ? 'Play / Awake time after feed' : 'Eat · Next feed approaching'),
  };
}
