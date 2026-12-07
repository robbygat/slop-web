import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  APP_ROUTES,
  DEFAULT_OG_IMAGE,
  FALLBACK_BADGE_IMAGE,
  renderAppRoutePage,
  renderGamePage,
  renderGenreHubPage,
  renderHomePage,
  renderNotFoundPage,
  renderProfilePage,
  renderSitemapXml,
  resolveGameImage,
  SEO_GENRE_HUBS,
} from '../tools/seo-pages.mjs';

const template = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

const sampleGame = (overrides = {}) => ({
  slug: 'mcp-test-01',
  public_name: 'night-drift',
  name: 'Night Drift',
  description: 'Drift through midnight city corners and chain boosts.',
  thumb: 'releases/abc123/mcp-test-01/1.0.0/covers/cover.jpg',
  status: 'published',
  media_delete_authorized: false,
  persistent: false,
  supported_platforms: ['mobile', 'desktop'],
  category: 'racing',
  multiplayer_mode: null,
  play_count: 100,
  qualified_play_count: 50,
  created_at: '2026-10-01T00:00:00.000Z',
  updated_at: '2026-11-15T00:00:00.000Z',
  owner_id: 'owner-1',
  profiles: {username: 'rob', display_name: 'Robato', avatar_url: null},
  ...overrides,
});

test('resolveGameImage resolves relative Supabase storage paths and blocks untrusted origins', () => {
  assert.equal(
    resolveGameImage('releases/abc/game/1.0.0/cover.jpg'),
    'https://api.slop.game/storage/v1/object/public/games/releases/abc/game/1.0.0/cover.jpg',
  );
  assert.equal(
    resolveGameImage('https://yqlolbebqfsodqgjlbeh.supabase.co/storage/v1/object/public/games/a.jpg'),
    'https://yqlolbebqfsodqgjlbeh.supabase.co/storage/v1/object/public/games/a.jpg',
  );
  assert.equal(resolveGameImage('https://evil.example/cover.jpg'), FALLBACK_BADGE_IMAGE);
  assert.equal(resolveGameImage(null), FALLBACK_BADGE_IMAGE);
});

test('renderGamePage emits VideoGame JSON-LD, resolved cover image, trailing-slash canonical, and safe XSS escaping', () => {
  const game = sampleGame({
    name: 'Drift $1 </script><img src=x>',
    description: 'Fast car $& drifting!',
  });
  const peer = sampleGame({slug: 'rally-storm', public_name: 'rally-storm', name: 'Rally Storm'});
  const html = renderGamePage(template, game, 'https://slop.game/night-drift/', [peer]);
  assert.ok(html.includes('<link rel="canonical" href="https://slop.game/night-drift/">'));
  assert.ok(html.includes('property="og:image" content="https://api.slop.game/storage/v1/object/public/games/releases/abc123/mcp-test-01/1.0.0/covers/cover.jpg"'));
  assert.ok(!html.includes('og:image:width'));
  assert.ok(html.includes('"@type":"VideoGame"'));
  assert.ok(html.includes('"@type":"BreadcrumbList"'));
  assert.ok(html.includes('href="/@rob/"'));
  assert.ok(html.includes('href="https://slop.game/rally-storm/"'));
  assert.ok(!html.includes('</script><img src=x>'));
  assert.ok(html.includes('Fast car $&amp; drifting!'));
});

test('renderProfilePage creates HTTP-200 creator profile HTML with ProfilePage JSON-LD and authored games', () => {
  const html = renderProfilePage(
    template,
    {id: 'owner-1', username: 'rob', display_name: 'Robato', bio: 'founder of slop.game', avatar_url: 'https://api.slop.game/storage/v1/object/public/avatars/rob.jpg'},
    [sampleGame()],
    [sampleGame()],
  );
  assert.ok(html.includes('<link rel="canonical" href="https://slop.game/@rob/">'));
  assert.ok(html.includes('"@type":"ProfilePage"'));
  assert.ok(html.includes('"@type":"Person"'));
  assert.ok(html.includes('founder of slop.game'));
  assert.ok(html.includes('https://slop.game/night-drift/'));
});

test('renderNotFoundPage marks 404 as noindex and removes homepage canonical', () => {
  const html = renderNotFoundPage(template);
  assert.ok(html.includes('<meta name="robots" content="noindex">'));
  assert.ok(!html.includes('rel="canonical"'));
  assert.ok(!html.includes('application/ld+json'));
});

test('renderAppRoutePage sets trailing-slash canonicals and marks utility routes noindex', () => {
  const playRoute = APP_ROUTES.find(r => r.segment === 'play');
  const settingsRoute = APP_ROUTES.find(r => r.segment === 'settings');
  const playHtml = renderAppRoutePage(template, playRoute, [sampleGame()]);
  const settingsHtml = renderAppRoutePage(template, settingsRoute, [sampleGame()]);
  assert.ok(playHtml.includes('<link rel="canonical" href="https://slop.game/play/">'));
  assert.ok(!playHtml.includes('noindex'));
  assert.ok(settingsHtml.includes('<meta name="robots" content="noindex, follow">'));
});

test('renderHomePage preserves wide hero OG image and injects popular games and genre links', () => {
  const html = renderHomePage(template, [sampleGame()], SEO_GENRE_HUBS);
  assert.ok(html.includes(DEFAULT_OG_IMAGE));
  assert.ok(html.includes('https://slop.game/night-drift/'));
  assert.ok(html.includes('/games/racing/'));
});

test('renderGenreHubPage produces CollectionPage JSON-LD and canonical game cards', () => {
  const racingHub = SEO_GENRE_HUBS.find(h => h.id === 'racing');
  const html = renderGenreHubPage(racingHub, [sampleGame()], SEO_GENRE_HUBS, '2026-12-07T00:00:00.000Z');
  assert.ok(html.includes('<link rel="canonical" href="https://slop.game/games/racing/">'));
  assert.ok(html.includes('"@type":"CollectionPage"'));
  assert.ok(html.includes('https://slop.game/night-drift/'));
});

test('renderSitemapXml includes only canonical trailing-slash URLs and excludes noindex and .html duplicates', () => {
  const xml = renderSitemapXml({
    appRoutes: APP_ROUTES,
    genreHubs: [SEO_GENRE_HUBS[0]],
    games: [sampleGame()],
    profiles: [{username: 'rob'}],
    generatedAt: '2026-12-07T00:00:00.000Z',
  });
  assert.ok(xml.includes('<loc>https://slop.game/</loc>'));
  assert.ok(xml.includes('<loc>https://slop.game/play/</loc>'));
  assert.ok(xml.includes('<loc>https://slop.game/games/action/</loc>'));
  assert.ok(xml.includes('<loc>https://slop.game/night-drift/</loc><lastmod>2026-11-15</lastmod>'));
  assert.ok(xml.includes('<loc>https://slop.game/@rob/</loc>'));
  assert.ok(!xml.includes('/settings/'));
  assert.ok(!xml.includes('/you/'));
  assert.ok(!xml.includes('/embed/'));
  assert.ok(!xml.includes('.html'));
  assert.ok(!xml.includes('/play/mcp-test-01/'));
});
