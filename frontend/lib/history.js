const STORAGE_PREFIX = 'jansahayak.history.';

function historyKey(ownerKey = 'guest') {
  return `${STORAGE_PREFIX}${ownerKey}`;
}

export function loadHistory(ownerKey = 'guest') {
  if (typeof window === 'undefined') {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(historyKey(ownerKey));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function getHistoryCount(ownerKey = 'guest') {
  return loadHistory(ownerKey).length;
}

export function saveHistoryEntry(entry, ownerKey = 'guest') {
  if (typeof window === 'undefined') {
    return [];
  }

  const nextHistory = [entry, ...loadHistory(ownerKey)].slice(0, 20);
  window.localStorage.setItem(historyKey(ownerKey), JSON.stringify(nextHistory));
  return nextHistory;
}

export function clearHistory(ownerKey = 'guest') {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.removeItem(historyKey(ownerKey));
}