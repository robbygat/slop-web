import test from 'node:test';
import assert from 'node:assert/strict';
import {bundleOfflineHtml, formatBytes} from '../src/lib/offline-vault.js';
import {queueOfflineScore, listOfflineScores, flushOfflineScores} from '../src/lib/offline-scores.js';
import {pickDailyGauntlet, readDailyProgress, recordDailyScore, formatDailyShare, utcDayKey} from '../src/lib/daily-gauntlet.js';
import {REMIX_MUTATORS, buildMutatorPrompt} from '../src/lib/remix-mutators.js';
import {evaluateScoreBadge, recordEarnedBadge, listEarnedBadges} from '../src/lib/score-badges.js';
import {saveGuestScoreClaim, consumeGuestScoreClaim} from '../src/lib/guest-score-claim.js';
import {parseRoute} from '../src/lib/router.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: key => map.delete(key),
  };
}

test('bundleOfflineHtml inlines sibling scripts/styles safely, preserves $&/$$, strips Three CDN, and ignores external/parent URLs', async () => {
  const base = 'https://api.slop.game/functions/v1/game-bundle/v1/neon-drift/';
  const entry = `${base}index.html`;
  const rawHtml = [
    '<!doctype html><html><head>',
    '<link rel="stylesheet" href="game.css">',
    '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>',
    '<script src="https://evil.example/pwn.js"></script>',
    '<script src="../escape.js"></script>',
    '<script src="slop.js"></script>',
    '<script type="module" src="./main.js"></script>',
    '</head><body><canvas></canvas></body></html>',
  ].join('');

  const fetched = [];
  const files = {
    [`${base}slop.js`]: 'window.Slop = { token: "$& $$ </script>" };',
    [`${base}main.js`]: 'export const start = () => "ok";',
    [`${base}game.css`]: 'body{color:#fff;/* </style> $& */}',
  };

  const result = await bundleOfflineHtml(entry, rawHtml, {
    fetcher: async url => {
      fetched.push(url);
      const text = files[url];
      if (!text) throw new Error(`unexpected fetch ${url}`);
      return {text, bytes: Buffer.byteLength(text, 'utf8')};
    },
  });

  assert.equal(result.usesThree, true);
  assert.deepEqual(fetched.sort(), [`${base}game.css`, `${base}main.js`, `${base}slop.js`]);
  assert.ok(!result.html.includes('cdnjs.cloudflare.com'), 'Three CDN script should be replaced for offline boot');
  assert.ok(result.html.includes('window.Slop = { token: "$& $$ <\\/script>" };'), 'JS $&/$$ must stay intact and </script> must be escaped');
  assert.ok(result.html.includes('type="module" data-offline-src="./main.js"'));
  assert.ok(result.html.includes('body{color:#fff;/* <\\/style> $& */}'));
  assert.ok(result.html.includes('https://evil.example/pwn.js'), 'untrusted external scripts are never fetched or inlined');
  assert.ok(result.html.includes('../escape.js'), 'path traversal sibling refs are never fetched or inlined');
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(15360), '15 KB');
  assert.equal(formatBytes(2 * 1024 * 1024), '2.0 MB');
});

test('offline score queue deduplicates, retries network failures, drops permanent 4xx errors, and flushes cleanly', async () => {
  const storage = memoryStorage();
  const id1 = '11111111-1111-4111-8111-111111111111';
  const id2 = '22222222-2222-4222-8222-222222222222';
  const id3 = '33333333-3333-4333-8333-333333333333';

  assert.equal(queueOfflineScore({gameSlug: '../bad', score: 100}, {storage}), null);
  assert.equal(queueOfflineScore({gameSlug: 'flappy-duck', score: -5}, {storage}), null);

  queueOfflineScore({gameSlug: 'flappy-duck', gameName: 'Flappy Duck', score: 142, requestId: id1}, {storage});
  queueOfflineScore({gameSlug: 'flappy-duck', gameName: 'Flappy Duck', score: 142, requestId: id1}, {storage});
  queueOfflineScore({gameSlug: 'neon-drift', gameName: 'Neon Drift', score: 900, requestId: id2}, {storage});
  queueOfflineScore({gameSlug: 'sky-hop', gameName: 'Sky Hop', score: 50, requestId: id3}, {storage});
  assert.equal(listOfflineScores({storage}).length, 3);

  const firstFlush = await flushOfflineScores(async item => {
    if (item.requestId === id1) return {state: 'saved'};
    if (item.requestId === id2) throw Object.assign(new Error('offline'), {code: 'service_unavailable'});
    throw Object.assign(new Error('bad score'), {code: 'invalid_response'});
  }, {storage});

  assert.deepEqual(firstFlush, {synced: 1, remaining: 1});
  assert.equal(listOfflineScores({storage})[0].requestId, id2);

  const secondFlush = await flushOfflineScores(async () => ({state: 'saved'}), {storage});
  assert.deepEqual(secondFlush, {synced: 1, remaining: 0});
  assert.equal(listOfflineScores({storage}).length, 0);
});

test('daily gauntlet picks 3 deterministic distinct single-player games per UTC day and formats share card', () => {
  const sampleGames = [
    {slug: 'flappy-duck', name: 'Flappy Duck', description: 'Tap to dodge pipes'},
    {slug: 'turbo-drift', name: 'Turbo Drift', description: 'Drift racing circuit'},
    {slug: 'block-blast', name: 'Block Blast', description: 'Match puzzle blocks'},
    {slug: 'pixel-sword', name: 'Pixel Sword', description: 'Action dungeon fighter'},
    {slug: 'duo-chess', name: 'Duo Chess', description: 'Board duel', multiplayer_mode: 'turns'},
  ];
  const dayA = Date.UTC(2026, 11, 5, 12, 0, 0);
  const pick1 = pickDailyGauntlet(sampleGames, dayA);
  const pick2 = pickDailyGauntlet([...sampleGames].reverse(), dayA);

  assert.equal(utcDayKey(dayA), '2026-12-05');
  assert.equal(pick1.length, 3);
  assert.deepEqual(pick1.map(g => g.slug), pick2.map(g => g.slug));
  assert.equal(new Set(pick1.map(g => g.slug)).size, 3);
  assert.ok(pick1.every(g => !g.multiplayer_mode));

  const storage = memoryStorage();
  recordDailyScore(pick1[0].slug, 120, dayA, {storage});
  recordDailyScore(pick1[0].slug, 90, dayA, {storage});
  recordDailyScore(pick1[1].slug, 450, dayA, {storage});
  const progress = readDailyProgress(dayA, {storage});
  assert.equal(progress[pick1[0].slug], 120);
  assert.equal(progress[pick1[1].slug], 450);

  const shareText = formatDailyShare({games: pick1, progress, now: dayA});
  assert.match(shareText, /Slop Daily #\d+ · 2\/3 · 570 pts/);
  assert.ok(shareText.includes(`✓ ${pick1[0].name}: 120`));
  assert.ok(shareText.includes(`○ ${pick1[2].name}: —`));
});

test('remix mutators generate clean remix prompts', () => {
  assert.equal(REMIX_MUTATORS.length, 4);
  const prompt = buildMutatorPrompt({name: 'Flappy Duck', description: 'Tap to fly through pipes'}, REMIX_MUTATORS[0]);
  assert.ok(prompt.includes('Flappy Duck'));
  assert.ok(prompt.includes(REMIX_MUTATORS[0].label));
  assert.ok(prompt.includes(REMIX_MUTATORS[0].twist));
});

test('score badges evaluate tier thresholds and retain best earned badge per game', () => {
  assert.equal(evaluateScoreBadge(0, 100), null);
  assert.equal(evaluateScoreBadge(25, 100).id, 'bronze');
  assert.equal(evaluateScoreBadge(50, 100).id, 'silver');
  assert.equal(evaluateScoreBadge(85, 100).id, 'gold');
  assert.equal(evaluateScoreBadge(100, 100).id, 'legend');

  const storage = memoryStorage();
  recordEarnedBadge({slug: 'flappy-duck', name: 'Flappy Duck', score: 60, crownScore: 100}, {storage});
  recordEarnedBadge({slug: 'flappy-duck', name: 'Flappy Duck', score: 40, crownScore: 100}, {storage});
  recordEarnedBadge({slug: 'neon-drift', name: 'Neon Drift', score: 200, crownScore: 180}, {storage});
  const earned = listEarnedBadges({storage});
  assert.equal(earned.length, 2);
  assert.equal(earned[0].slug, 'neon-drift');
  assert.equal(earned[0].id, 'legend');
  assert.equal(earned[1].slug, 'flappy-duck');
  assert.equal(earned[1].score, 60);
});

test('guest score claim is one-time, bounded by TTL, and rejects invalid or zero scores', () => {
  const storage = memoryStorage();
  const now = 1_770_000_000_000;
  assert.equal(saveGuestScoreClaim({gameSlug: 'flappy-duck', score: 0}, {storage, now}), false);
  assert.equal(saveGuestScoreClaim({gameSlug: '../hack', score: 50}, {storage, now}), false);

  assert.equal(saveGuestScoreClaim({gameSlug: 'flappy-duck', gameName: 'Flappy Duck', score: 215}, {storage, now}), true);
  const first = consumeGuestScoreClaim({storage, now: now + 30_000});
  assert.equal(first?.gameSlug, 'flappy-duck');
  assert.equal(first?.score, 215);
  assert.equal(consumeGuestScoreClaim({storage, now: now + 35_000}), null, 'claim must be consumed once');

  saveGuestScoreClaim({gameSlug: 'flappy-duck', score: 99}, {storage, now});
  assert.equal(consumeGuestScoreClaim({storage, now: now + 11 * 60_000}), null, 'expired claims must be rejected');
});

test('router resolves /embed/<slug>, /offline, and /play/<slug>?beat=&by= cleanly', () => {
  const embed = parseRoute({pathname: '/embed/flappy-duck-7prm', search: '', hash: ''});
  assert.equal(embed.path, 'embed');
  assert.equal(embed.params.get('game'), 'flappy-duck-7prm');

  const offline = parseRoute({pathname: '/offline', search: '', hash: ''});
  assert.equal(offline.path, 'download');

  const challenge = parseRoute({pathname: '/play/flappy-duck', search: '?beat=163&by=rob', hash: ''});
  assert.equal(challenge.path, 'home');
  assert.equal(challenge.params.get('game'), 'flappy-duck');
  assert.equal(challenge.params.get('beat'), '163');
  assert.equal(challenge.params.get('by'), 'rob');
});
