import {primaryGenre} from './game-genres.js';

const STORAGE_KEY = 'slop.daily-gauntlet.v1';
const EPOCH_MS = Date.UTC(2026, 0, 1);
const DAY_MS = 86_400_000;

export function utcDayKey(now = Date.now()) {
  const d = new Date(now);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

export function dailyNumber(now = Date.now()) {
  return Math.max(1, Math.floor((now - EPOCH_MS) / DAY_MS) + 1);
}

function hashSeed(input) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

// Deterministically pick 3 diverse single-player games identical for every player on Earth today.
export function pickDailyGauntlet(games, now = Date.now()) {
  const pool = (games || []).filter(g => g?.slug && !g.multiplayer_mode);
  if (pool.length < 3) return pool;
  const day = utcDayKey(now);
  const buckets = [
    pool.filter(g => ['runner', 'action'].includes(primaryGenre(g))),
    pool.filter(g => ['racing', 'sports'].includes(primaryGenre(g))),
    pool.filter(g => ['arcade', 'puzzle'].includes(primaryGenre(g))),
  ];
  const chosen = [];
  const used = new Set();
  for (let slot = 0; slot < 3; slot++) {
    const candidates = (buckets[slot].length ? buckets[slot] : pool).filter(g => !used.has(g.slug));
    const list = candidates.length ? candidates : pool.filter(g => !used.has(g.slug));
    if (!list.length) break;
    const sorted = [...list].sort((a, b) => a.slug.localeCompare(b.slug));
    const index = hashSeed(`${day}:slot:${slot}`) % sorted.length;
    const pick = sorted[index];
    used.add(pick.slug);
    chosen.push(pick);
  }
  return chosen;
}

function safeStorage() {
  try { return globalThis.localStorage; } catch { return null; }
}

export function readDailyProgress(now = Date.now(), {storage = safeStorage()} = {}) {
  const day = utcDayKey(now);
  try {
    const all = JSON.parse(storage?.getItem(STORAGE_KEY) || '{}');
    const entry = all?.[day];
    return entry && typeof entry === 'object' ? entry : {};
  } catch {
    return {};
  }
}

export function recordDailyScore(slug, score, now = Date.now(), {storage = safeStorage()} = {}) {
  if (!slug || !Number.isSafeInteger(score) || score < 0) return readDailyProgress(now, {storage});
  const day = utcDayKey(now);
  const current = readDailyProgress(now, {storage});
  const best = Math.max(Number(current[slug]) || 0, score);
  const next = {...current, [slug]: best};
  try {
    const all = JSON.parse(storage?.getItem(STORAGE_KEY) || '{}');
    // Keep only the most recent 7 days to keep storage tiny.
    const keys = Object.keys(all || {}).sort().slice(-6);
    const trimmed = {};
    for (const k of keys) trimmed[k] = all[k];
    trimmed[day] = next;
    storage?.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {}
  return next;
}

export function formatDailyShare({games, progress, now = Date.now()}) {
  const num = dailyNumber(now);
  const lines = games.map(g => {
    const s = progress[g.slug];
    return s != null ? `✓ ${g.name}: ${s.toLocaleString()}` : `○ ${g.name}: —`;
  });
  const completed = games.filter(g => progress[g.slug] != null).length;
  const total = games.reduce((sum, g) => sum + (Number(progress[g.slug]) || 0), 0);
  return `Slop Daily #${num} · ${completed}/${games.length} · ${total.toLocaleString()} pts\n${lines.join('\n')}\nhttps://slop.game/`;
}
