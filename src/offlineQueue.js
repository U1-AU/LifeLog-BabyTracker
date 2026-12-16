const LEGACY_KEY = 'lifelog-offline-queue-v1';
const LIMIT = 50;

export function removeLegacyDrafts() {
  try {
    const oldQueue = sessionStorage.getItem(LEGACY_KEY);
    sessionStorage.removeItem(LEGACY_KEY);
    return Boolean(oldQueue && oldQueue !== '[]');
  } catch {
    return false;
  }
}

export function createOfflineQueue() {
  const pending = new Map();
  let owner;
  let inFlight;
  let revision = 0;

  const list = () => Array.from(pending.values());

  function bind(memberId) {
    if (memberId !== owner) {
      revision++;
      pending.clear();
      owner = memberId;
    }
  }

  function enqueue(body) {
    if (!owner) throw Error('Unlock your workspace to queue an entry.');
    if (pending.has(body.requestId)) return list();
    if (pending.size >= LIMIT) throw Error('The offline queue is full. Reconnect before adding another entry.');
    pending.set(body.requestId, body);
    return list();
  }

  async function sendPending(sender) {
    const currentRevision = revision;
    let flushed = 0;
    let error;
    for (const body of list()) {
      if (revision !== currentRevision) break;
      try {
        await sender(body);
      } catch (failure) {
        error = failure;
        break;
      }
      if (revision !== currentRevision) break;
      pending.delete(body.requestId);
      flushed++;
    }
    return {flushed, error};
  }

  function flush(sender) {
    if (!inFlight) {
      inFlight = sendPending(sender).finally(() => { inFlight = undefined; });
    }
    return inFlight;
  }

  return {bind, enqueue, list, flush};
}
