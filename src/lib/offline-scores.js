import {SLUG, UUID} from './contracts.js';
import {validRunScore} from './score-contracts.js';

const KEY = 'slop.offline-scores.v1';
const MAX_QUEUED = 40;
const listeners = new Set();

function notify() {
  for (const fn of listeners) {
    try { fn(); } catch {}
  }
}

export function subscribeOfflineScores(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function read(storage = safeStorage()) {
  try {
    const raw = JSON.parse(storage?.getItem(KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw.filter(item =>
      item && SLUG.test(item.gameSlug) && validRunScore(item.score) && UUID.test(item.requestId),
    );
  } catch {
    return [];
  }
}

function write(items, storage = safeStorage()) {
  try {
    storage?.setItem(KEY, JSON.stringify(items.slice(-MAX_QUEUED)));
  } catch {}
  notify();
}

function safeStorage() {
  try { return globalThis.localStorage; } catch { return null; }
}

export function listOfflineScores({storage} = {}) {
  return read(storage);
}

export function queueOfflineScore({gameSlug, gameName = '', score, requestId = crypto.randomUUID()}, {storage} = {}) {
  if (!SLUG.test(gameSlug) || !validRunScore(score) || !UUID.test(requestId)) return null;
  const items = read(storage);
  if (items.some(item => item.requestId === requestId)) return items.find(item => item.requestId === requestId);
  const entry = {
    gameSlug,
    gameName: String(gameName || gameSlug).slice(0, 80),
    score,
    requestId,
    playedAt: Date.now(),
  };
  write([...items, entry], storage);
  return entry;
}

export async function flushOfflineScores(submitScore, {storage} = {}) {
  const items = read(storage);
  if (!items.length) return {synced: 0, remaining: 0};
  const remaining = [];
  let synced = 0;
  for (const item of items) {
    try {
      await submitScore(item);
      synced++;
    } catch (error) {
      if (['authentication_required', 'account_changed'].includes(error?.code)) {
        remaining.push(item);
        continue;
      }
      // Keep retryable network failures in queue; drop permanently rejected invalid rows.
      if (!['invalid_response', '22023'].includes(error?.code)) remaining.push(item);
    }
  }
  write(remaining, storage);
  return {synced, remaining: remaining.length};
}
