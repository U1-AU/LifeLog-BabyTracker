export const STORY_PREFS_KEY = 'lifelog-story-prefs';

export const DEFAULT_STORY_PREFS = {
  favourites: [],
  positions: {},
  calmView: false,
  largeText: false,
};

function defaultStorage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function normalizeStoryPrefs(raw) {
  const favourites = Array.isArray(raw?.favourites)
    ? [...new Set(raw.favourites.filter(id => typeof id === 'string' && id.trim()))]
    : [];
  const positions = {};
  if (raw?.positions && typeof raw.positions === 'object' && !Array.isArray(raw.positions)) {
    for (const [key, value] of Object.entries(raw.positions)) {
      if (typeof key === 'string' && Number.isFinite(value) && value >= 0) {
        positions[key] = Math.floor(value);
      }
    }
  }
  return {
    favourites,
    positions,
    calmView: Boolean(raw?.calmView),
    largeText: Boolean(raw?.largeText),
  };
}

export function loadStoryPrefs(storage = defaultStorage()) {
  if (!storage) return { ...DEFAULT_STORY_PREFS, favourites: [], positions: {} };
  try {
    const raw = storage.getItem(STORY_PREFS_KEY);
    if (!raw) return { ...DEFAULT_STORY_PREFS, favourites: [], positions: {} };
    return normalizeStoryPrefs(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_STORY_PREFS, favourites: [], positions: {} };
  }
}

export function saveStoryPrefs(prefs, storage = defaultStorage()) {
  const clean = normalizeStoryPrefs(prefs);
  if (!storage) return clean;
  try {
    storage.setItem(STORY_PREFS_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage quota or private-mode errors
  }
  return clean;
}

export function toggleFavourite(prefs, bookId) {
  const clean = normalizeStoryPrefs(prefs);
  if (typeof bookId !== 'string' || !bookId.trim()) return clean;
  const exists = clean.favourites.includes(bookId);
  return {
    ...clean,
    favourites: exists
      ? clean.favourites.filter(id => id !== bookId)
      : [...clean.favourites, bookId],
  };
}

export function saveReadingPosition(prefs, bookId, pageIndex) {
  const clean = normalizeStoryPrefs(prefs);
  if (typeof bookId !== 'string' || !bookId.trim()) return clean;
  const clamped = Number.isFinite(pageIndex) ? Math.max(0, Math.floor(pageIndex)) : 0;
  const positions = { ...clean.positions };
  if (clamped === 0) delete positions[bookId];
  else positions[bookId] = clamped;
  return { ...clean, positions };
}
