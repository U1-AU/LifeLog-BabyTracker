const QUEUE_KEY = 'lifelog-offline-queue-v1';

export function listPendingActions() {
  try {
    const raw = sessionStorage.getItem(QUEUE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function enqueuePendingAction(path, body) {
  const items = listPendingActions();
  const next = [...items, { id: crypto.randomUUID(), path, body, queuedAt: new Date().toISOString() }].slice(-50);
  try {
    sessionStorage.setItem(QUEUE_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export function clearPendingActions() {
  try {
    sessionStorage.removeItem(QUEUE_KEY);
  } catch {}
}

export async function flushPendingActions(sender) {
  const items = listPendingActions();
  if (!items.length) return { flushed: 0, remaining: [] };
  const remaining = [];
  let flushed = 0;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    try {
      await sender(item.path, item.body);
      flushed++;
    } catch (error) {
      if (error?.status >= 400 && error?.status < 500) {
        // Drop rejected client errors rather than looping forever
        continue;
      }
      remaining.push(...items.slice(i));
      break;
    }
  }
  try {
    sessionStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
  } catch {}
  return { flushed, remaining };
}
