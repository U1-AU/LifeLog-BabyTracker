import { shiftDay, sleepMinutesOnDay } from './domain.js';

export function latestCompletedSleep(entries, nowMs = Date.now()) {
  let latest = null;
  let latestEndMs = -Infinity;
  for (const entry of entries || []) {
    if (entry?.type !== 'sleep' || entry.archived) continue;
    const endMs = Date.parse(entry.at);
    if (!Number.isFinite(endMs) || endMs > nowMs) continue;
    if (endMs > latestEndMs) {
      latestEndMs = endMs;
      latest = entry;
    }
  }
  if (!latest) return null;
  return {
    entry: latest,
    endedAtMs: latestEndMs,
    awakeMinutes: Math.max(0, Math.floor((nowMs - latestEndMs) / 60000)),
  };
}

export function compareSleepWindows(entries, todayDay) {
  const sleepRows = (entries || []).filter(entry => entry?.type === 'sleep' && !entry.archived);
  let currentTotal = 0;
  let previousTotal = 0;
  let napTotal = 0;
  let nightTotal = 0;

  for (let i = 0; i < 7; i += 1) {
    const currDay = shiftDay(todayDay, -i);
    const prevDay = shiftDay(todayDay, -7 - i);
    for (const row of sleepRows) {
      const currMins = sleepMinutesOnDay(row, currDay);
      currentTotal += currMins;
      if (row.sleepKind === 'nap') napTotal += currMins;
      else if (row.sleepKind === 'night') nightTotal += currMins;
      previousTotal += sleepMinutesOnDay(row, prevDay);
    }
  }

  return {
    currentTotal,
    previousTotal,
    deltaMinutes: currentTotal - previousTotal,
    napTotal,
    nightTotal,
  };
}
