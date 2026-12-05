const BADGES_KEY = 'slop.score-badges.v1';

export const BADGE_TIERS = Object.freeze([
  {id: 'legend', label: 'Crown Legend', rank: 4, minRatio: 1.0, tone: 'gold'},
  {id: 'gold', label: 'Gold Challenger', rank: 3, minRatio: 0.85, tone: 'gold'},
  {id: 'silver', label: 'Silver Rival', rank: 2, minRatio: 0.5, tone: 'sky'},
  {id: 'bronze', label: 'Contender', rank: 1, minRatio: 0, tone: 'lime'},
]);

export function evaluateScoreBadge(score, crownScore = null) {
  const s = Number(score);
  if (!Number.isSafeInteger(s) || s <= 0) return null;
  const crown = Number(crownScore);
  if (Number.isSafeInteger(crown) && crown > 0) {
    if (s >= crown) return {...BADGE_TIERS[0], target: crown, ratio: 1};
    const ratio = s / crown;
    if (ratio >= 0.85) return {...BADGE_TIERS[1], target: crown, nextLabel: 'Crown Legend', pointsToNext: crown - s, ratio};
    if (ratio >= 0.5) return {...BADGE_TIERS[2], target: Math.ceil(crown * 0.85), nextLabel: 'Gold Challenger', pointsToNext: Math.ceil(crown * 0.85) - s, ratio};
    return {...BADGE_TIERS[3], target: Math.ceil(crown * 0.5), nextLabel: 'Silver Rival', pointsToNext: Math.ceil(crown * 0.5) - s, ratio};
  }
  return {...BADGE_TIERS[3], target: null, nextLabel: null, pointsToNext: null, ratio: 1};
}

function safeStorage() {
  try { return globalThis.localStorage; } catch { return null; }
}

export function listEarnedBadges({storage = safeStorage()} = {}) {
  try {
    const raw = JSON.parse(storage?.getItem(BADGES_KEY) || '{}');
    if (!raw || typeof raw !== 'object') return [];
    return Object.values(raw).sort((a, b) => (b.rank - a.rank) || ((b.earnedAt || 0) - (a.earnedAt || 0)));
  } catch {
    return [];
  }
}

export function recordEarnedBadge({slug, name, score, crownScore = null}, {storage = safeStorage()} = {}) {
  const badge = evaluateScoreBadge(score, crownScore);
  if (!badge || !slug) return null;
  try {
    const all = JSON.parse(storage?.getItem(BADGES_KEY) || '{}');
    const prev = all?.[slug];
    if (!prev || badge.rank > prev.rank || score > (prev.score || 0)) {
      all[slug] = {
        slug,
        name: name || slug,
        id: badge.id,
        label: badge.label,
        rank: badge.rank,
        tone: badge.tone,
        score,
        earnedAt: Date.now(),
      };
      storage?.setItem(BADGES_KEY, JSON.stringify(all));
    }
  } catch {}
  return badge;
}
