// Public catalog: the same published games the app's feed serves.
const API = 'https://api.slop.game';
const KEY = 'sb_publishable_hR6MXJRNM9VuADkU8z-2mg_K9t7FBQL';
const STORAGE = `${API}/storage/v1/object/public/games/`;
const media = (p) => (!p ? null : /^https?:/i.test(p) ? p : STORAGE + p.replace(/^\/+/, ''));

export async function fetchFeed(limit = 40) {
  const q = new URLSearchParams({
    select: 'slug,name,thumb,preview_mp4_url,preview_url,qualified_play_count,persistent',
    status: 'eq.published',
    persistent: 'eq.false',
    preview_status: 'eq.ready',
    preview_mp4_url: 'not.is.null',
    order: 'qualified_play_count.desc.nullslast,created_at.desc',
    limit: String(limit),
  });
  // Each game's own page path (written by next/seo/build.mjs); without it, links fall back to /g/<slug>.
  const routes = fetch('/data/game-routes.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  const res = await fetch(`${API}/rest/v1/games?${q}`, {
    headers: {apikey: KEY, authorization: `Bearer ${KEY}`, Prefer: 'count=exact'},
  });
  if (!res.ok) throw new Error(`feed ${res.status}`);
  const total = Number((res.headers.get('content-range') || '').split('/')[1]) || 0;
  const rows = await res.json();
  const paths = await routes;
  const games = rows.map((g) => ({
    slug: g.slug,
    path: typeof paths[g.slug] === 'string' ? paths[g.slug] : null,
    name: g.name,
    video: g.preview_mp4_url && g.thumb ? {src: media(g.preview_mp4_url), poster: media(g.thumb)} : null,
  }));
  return {games, total};
}

export const gameUrl = (g) => g.path || `https://slop.game/g/${encodeURIComponent(g.slug)}`;
