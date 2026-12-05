import {SLUG, UUID} from './contracts.js';
import {validRunScore} from './score-contracts.js';

export const GUEST_SCORE_CLAIM_KEY = 'slop.guest-score-claim.v1';
const TTL_MS = 10 * 60_000;

function safeStorage() {
  try { return globalThis.sessionStorage; } catch { return null; }
}

export function saveGuestScoreClaim({gameSlug, gameName = '', score, requestId = crypto.randomUUID()}, {storage = safeStorage(), now = Date.now()} = {}) {
  clearGuestScoreClaim({storage});
  if (!SLUG.test(gameSlug) || !validRunScore(score) || score <= 0 || !UUID.test(requestId) || !Number.isFinite(now)) return false;
  try {
    if (!storage) return false;
    storage.setItem(GUEST_SCORE_CLAIM_KEY, JSON.stringify({
      version: 1,
      gameSlug,
      gameName: String(gameName || gameSlug).slice(0, 80),
      score,
      requestId,
      at: now,
    }));
    return true;
  } catch {
    return false;
  }
}

export function clearGuestScoreClaim({storage = safeStorage()} = {}) {
  try { storage?.removeItem(GUEST_SCORE_CLAIM_KEY); } catch {}
}

export function consumeGuestScoreClaim({storage = safeStorage(), now = Date.now()} = {}) {
  try {
    const raw = storage?.getItem(GUEST_SCORE_CLAIM_KEY);
    storage?.removeItem(GUEST_SCORE_CLAIM_KEY);
    if (!raw) return null;
    const item = JSON.parse(raw);
    if (
      item?.version === 1 &&
      SLUG.test(item.gameSlug) &&
      validRunScore(item.score) &&
      item.score > 0 &&
      UUID.test(item.requestId) &&
      Number.isFinite(item.at) &&
      item.at <= now &&
      now - item.at <= TTL_MS
    ) {
      return item;
    }
  } catch {}
  return null;
}
