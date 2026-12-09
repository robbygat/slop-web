// The homepage never shows a stand-in character. While the live cast loads, and for good if it
// cannot load, the hero shows a still of the real characters; the Worlds draw the real character
// or nothing. These checks fail if a stand-in could become visible or the still goes stale.
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {test} from 'node:test';
import {BUDGETS, stillKeys} from '../tools/hero-still.mjs';
import {staleCopies} from '../tools/hero-glb.mjs';

const next = (path) => new URL(`../next/${path}`, import.meta.url);
const read = (path) => readFileSync(next(path), 'utf8');

test('each hero line-up has a current still of its real characters, one layer each', async () => {
  const {keys, LINEUPS, loadOrder, stillLayer} = await stillKeys();
  const manifest = JSON.parse(read('assets/hero/stills.json'));
  for (const [name, lineup] of Object.entries(LINEUPS)) {
    const still = manifest[name];
    assert.ok(still, `no still for the ${name} line-up: run node tools/hero-still.mjs`);
    assert.equal(still.key, keys[name], `the ${name} still no longer matches its characters, stage or models: run node tools/hero-still.mjs`);
    assert.deepEqual(still.cast, lineup.cast);
    const layers = ['glow', ...loadOrder(lineup.cast.length).map((_, k) => String(k))];
    assert.deepEqual(Object.keys(still.layers).sort(), [...layers].sort());
    let total = 0;
    for (const layer of layers) {
      const src = stillLayer(name, layer);
      assert.equal(still.layers[layer].src, src);
      assert.ok(existsSync(next(src.slice(1))), `${src} is missing`);
      const bytes = readFileSync(next(src.slice(1)));
      assert.equal(bytes.subarray(0, 4).toString('latin1'), 'RIFF');
      assert.equal(bytes.subarray(8, 12).toString('latin1'), 'WEBP');
      if (layer !== 'glow') assert.ok(bytes.length > 8_000, `${src} is too small to be a character`);
      total += bytes.length;
    }
    // The phone's still is the first thing a phone paints.
    assert.ok(total <= BUDGETS[name], `the ${name} still is ${total} bytes, over its ${BUDGETS[name]}`);
  }
  assert.ok(BUDGETS.phone <= 120_000);
});

test('the small copies of the hero models are current', async () => {
  assert.deepEqual(await staleCopies(), [], 'run node tools/hero-glb.mjs');
});

test('the still is in the page itself and sits where the live cast will stand', async () => {
  const {LINEUPS, stillLayer} = await stillKeys();
  const html = read('index.html');
  const stage = /<div class="hero-stage" id="hero-stage"[^>]*>([\s\S]*?)<\/div>/.exec(html)?.[1] ?? '';
  for (const [name, lineup] of Object.entries(LINEUPS)) {
    const {width, height} = lineup.still;
    const n = lineup.cast.length;
    for (let k = 0; k < n; k++) {
      const src = stillLayer(name, k);
      const tag = new RegExp(`<picture data-layer="${k}">[\\s\\S]*?(src|srcset)="${src}" width="${width}" height="${height}"[\\s\\S]*?</picture>`);
      assert.match(stage, tag, `${src} is not in its layer of the hero markup with its size`);
    }
    assert.match(stage, new RegExp(`(src|srcset)="${stillLayer(name, 'glow')}" width="${Math.round(width / 4)}" height="${Math.round(height / 4)}"`));
    assert.ok(Math.abs(width / height - lineup.stage.fit) < 0.002, `the ${name} still must have the line-up's fit as its shape`);
  }
  // Back to front: the glow, then the characters furthest from the middle, the middle one last (on top).
  const order = [...stage.matchAll(/<picture data-layer="(\w+)">/g)].map((m) => m[1]);
  assert.deepEqual(order, ['glow', '4', '3', '2', '1', '0']);
  assert.doesNotMatch(stage, /loading="lazy"/);
  // The stylesheet mirrors each line-up's fit and zoom limit.
  const css = read('css/site.css');
  const fits = [...css.matchAll(/\.hero-stage\s*\{[^}]*--fit:\s*([\d.]+);\s*--zoom-max:\s*([\d.]+)/g)].map((m) => `${+m[1]}/${+m[2]}`);
  for (const lineup of Object.values(LINEUPS)) {
    assert.ok(fits.includes(`${lineup.stage.fit}/${lineup.stage.zoomMax}`), `site.css has no .hero-stage rule with --fit ${lineup.stage.fit} and --zoom-max ${lineup.stage.zoomMax}`);
  }
  // The page preloads the model files of the first character to come alive (the middle one),
  // and that is the same character in every line-up.
  const {CAST, GLB_BASE} = await import('../next/js/cast.js');
  const {resolveSlopAvatarGlbSlots} = await import('../next/vendor/slop-avatar-sdk.js');
  const {heroCopyUrl} = await import('../next/js/hero-models.js');
  const firsts = new Set(Object.values(LINEUPS).map((l) => l.cast[Math.floor((l.cast.length - 1) / 2)]));
  assert.equal(firsts.size, 1, 'every line-up should have the same middle character');
  const first = CAST.find((c) => c.id === [...firsts][0]);
  const files = Object.values(resolveSlopAvatarGlbSlots(first, {glbBaseUrl: GLB_BASE, fullBody: true})).filter(Boolean).map(heroCopyUrl).sort();
  const preloads = [...html.matchAll(/<link rel="preload" href="([^"]+\.glb\.gz)" as="fetch" crossorigin/g)].map((m) => m[1]).sort();
  assert.deepEqual(preloads, files);
  // three.js is fetched by the hero when it wants it, never by the page.
  assert.doesNotMatch(html, /<script[^>]+three\.min\.js/);
});

test('the hero has no stand-in body: the real character or the still, nothing else', () => {
  const solids = /\b(Box|Capsule|Cylinder|Sphere|Cone|Torus|Icosahedron|Octahedron|Dodecahedron|Tetrahedron|Lathe|Tube|Extrude)(Buffer)?Geometry\b/;
  for (const file of ['js/stage.js', 'js/main.js', 'js/cast.js', 'js/player.js', 'js/game-page.js', 'vendor/slop-avatar-sdk.js']) {
    const code = read(file);
    assert.doesNotMatch(code, solids, `${file} builds a solid shape: characters must never be assembled from shapes`);
    assert.doesNotMatch(code, /createStylizedFallbackAvatar|slop_fallback_avatar/, `${file} mentions a stand-in avatar`);
  }
  const stage = read('js/stage.js');
  // The canvas is only ever shown by takeOver(i), once character i and all its textures are in,
  // and a character's layer steps aside only after the canvas has drawn it.
  assert.equal(stage.match(/classList\.add\('is-live'\)/g)?.length, 1);
  const take = stage.slice(stage.indexOf('async function takeOver('));
  assert.ok(take.indexOf('texturesOf(a)') < take.indexOf("classList.add('is-live')"));
  assert.ok(take.indexOf('renderer.render(scene, camera)') < take.indexOf("classList.add('is-off')"));
  assert.ok(take.indexOf('await nextFrame()') < take.indexOf("classList.add('is-off')"));
  // A character still waiting never moves: it holds the frame its layer shows.
  assert.match(stage, /if \(live\[i\]\) actors\[i\]\.update\(dt\)/);
  assert.match(stage, /handle\.ready = build\(\)\.catch\(/, 'a failed build must fall back to the still');
  // The stylesheet keeps the canvas invisible until then, and only hides the still once the live cast is up.
  const css = read('css/site.css');
  assert.match(css, /\.hero-stage canvas\s*\{[^}]*opacity:\s*0/);
  assert.match(css, /\.hero-stage\.is-ready \.hero-still\s*\{[^}]*visibility:\s*hidden/);
  assert.match(css, /\.hero-still \.is-off\s*\{[^}]*visibility:\s*hidden/);
  assert.doesNotMatch(css, /\.hero-still[^{]*\{[^}]*display:\s*none/);
});

test('no World ever draws its stand-in figure', () => {
  const worlds = readdirSync(next('worlds'), {withFileTypes: true}).filter((d) => d.isDirectory()).map((d) => d.name);
  assert.ok(worlds.length >= 9);
  for (const id of worlds) {
    const html = read(`worlds/${id}/index.html`);
    const calls = html.match(/createStylizedFallbackAvatar\(/g) ?? [];
    if (!calls.length) continue; // a World with no stand-in at all is fine
    assert.equal(calls.length, 2, `${id}: the stand-in may only be built inside spawnAvatarInstantWithHotSwap`);
    const start = html.indexOf('function spawnAvatarInstantWithHotSwap(');
    assert.ok(start > 0, `${id}: spawnAvatarInstantWithHotSwap not found`);
    const spawn = html.slice(start, html.indexOf('get isFallback()', start));
    assert.match(spawn, /createStylizedFallbackAvatar\([\s\S]{0,200}?\)\);\s*group\.add\(activeCtrl\.group\);[\s\S]{0,400}?activeCtrl\.group\.visible = false;/,
      `${id}: the stand-in must be hidden the moment it is created`);
    assert.doesNotMatch(spawn, /\.visible\s*=\s*true/, `${id}: nothing may show the stand-in again`);
    assert.doesNotMatch(spawn, /Keep stylized fallback/, `${id}: a failed load must retry, not settle for the stand-in`);
  }
});
