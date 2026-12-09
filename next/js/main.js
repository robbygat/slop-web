// slop.game, the homepage of AI Slop Inc. The hero is the brand: the word in the S's print fills
// with the cast in front. Below it the page is a gallery where the footage is the design: the
// Cold Blood trailer as a film poster that moves, then Slop Worlds, then games from the feed,
// then the company card.
import {CAST, HERO_EMOTES, LINEUPS, LINEUP_MEDIA} from './cast.js';
import {WORLDS} from './worlds.js';
import {fetchFeed, gameUrl} from './api.js';
import {openWorld, wirePlayer} from './player.js';
import {ALL_PATTERNS, createSlopMark, patternTile} from './brand-s.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const phoneMQ = matchMedia('(max-width: 820px)');
const isPhone = () => phoneMQ.matches;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const APP_STORE = 'https://apps.apple.com/app/id6783292057';
const PLAY_STORE = 'https://play.google.com/store/apps/details?id=game.slop.api';
// Cold Blood's page on Steam. Until the owner supplies the game's own address the button goes to
// Steam's front page, as he asked ("a placeholder address until he supplies the real one").
// Paste the game's own address, like 'https://store.steampowered.com/app/1234567/Cold_Blood/',
// and the button links there, tagged so Steam can count the wishlists this page sent.
const COLD_BLOOD_STEAM_URL = '';

/** Run `on`/`off` as `el` enters and leaves the viewport (with a margin). */
function whenVisible(el, on, off, rootMargin = '0px') {
  const io = new IntersectionObserver(([e]) => (e.isIntersecting ? on() : off?.()), {rootMargin});
  io.observe(el);
  return io;
}

/* ---------- Nav ---------- */
const nav = $('#nav');
const onScroll = () => nav.classList.toggle('is-solid', scrollY > 24);
addEventListener('scroll', onScroll, {passive: true});
onScroll();

/* ---------- Videos: poster and file load on approach, play only while on screen ---------- */
const posterWatcher = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    const v = e.target;
    if (v.dataset.poster && !v.getAttribute('poster')) v.poster = v.dataset.poster;
    posterWatcher.unobserve(v);
  }
}, {rootMargin: '600px 0px 600px 0px'});
const videoWatcher = new IntersectionObserver((entries) => {
  for (const e of entries) {
    const v = e.target;
    if (e.isIntersecting) {
      if (v.dataset.poster && !v.getAttribute('poster')) v.poster = v.dataset.poster;
      if (!v.getAttribute('src') && v.dataset.src) v.src = v.dataset.src;
      v.play().catch(() => {});
    } else if (!v.paused) v.pause();
  }
}, {threshold: 0.15});
function lazyVideo(src, poster) {
  const v = document.createElement('video');
  v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
  v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
  if (poster) v.dataset.poster = poster;
  v.dataset.src = src;
  posterWatcher.observe(v);
  videoWatcher.observe(v);
  return v;
}

/* ---------- Hero: the word, its five fills, and the cast in front of it ---------- */
// One artwork unit of the S, in em of the wordmark: cap height (~0.72em) over the S's 837-unit
// height, so the dots, stripes, pixels and grid match the intro's S at the same size.
const FILL_UNIT = 0.72 / 837;
function paintHeroFills() {
  for (const el of $$('#hero-word .w')) {
    const name = el.dataset.fill;
    if (name === 'solid') continue;
    const t = patternTile(name, {scale: 1, tint: name === 'dots' || name === 'pixel' ? 0.16 : 0.22});
    el.style.backgroundImage = t.url;
    el.style.backgroundSize = `${(t.width * FILL_UNIT).toFixed(5)}em ${(t.height * FILL_UNIT).toFixed(5)}em`;
    el.style.backgroundColor = 'transparent';
  }
  const word = $('#hero-word');
  whenVisible(word, () => word.classList.remove('is-paused'), () => word.classList.add('is-paused'));
}

/** three.js is only for the hero's live cast, so it is fetched when that is wanted, not with the page. */
function loadThree() {
  if (window.THREE) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = '/vendor/three.min.js';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('three.js did not load'));
    document.head.append(s);
  });
}

/**
 * The hero opens on a still of the cast. The live cast replaces it when it is fully ready,
 * and never when the visitor asked for less motion or less data: then the still is the hero.
 */
async function startHero() {
  const el = $('#hero-stage');
  // The same media queries pick the still in index.html, so the live cast is the one in the still.
  const name = Object.keys(LINEUP_MEDIA).find((k) => matchMedia(LINEUP_MEDIA[k]).matches) || 'wide';
  const lineup = LINEUPS[name];
  const cast = lineup.cast.map((id) => CAST.find((c) => c.id === id));
  const emotes = cast.map((c) => HERO_EMOTES[name][c.id] || []);
  window.__hero = {lineup: name, cast: lineup.cast, live: false, ready: Promise.resolve(false)};
  if (reduceMotion || navigator.connection?.saveData) return;
  // The word and the still paint first; then three.js, the avatar kit and the stage arrive together.
  if (document.hidden) {
    await new Promise((r) => document.addEventListener('visibilitychange', function seen() {
      if (!document.hidden) { document.removeEventListener('visibilitychange', seen); r(); }
    }));
  }
  await new Promise((r) => {
    const late = setTimeout(r, 500);
    requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(late); r(); }));
  });
  await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, {timeout: 800}) : setTimeout(r, 200)));
  const [, {mountLineup}] = await Promise.all([loadThree(), import('./stage.js'), import('/vendor/slop-avatar-sdk.js')]);
  window.__hero = Object.assign(mountLineup(el, cast, {...lineup.stage, emotes}), {lineup: name});
}

/* ---------- Rows of clips: drag with a mouse, swipe with a finger ---------- */
/** Mouse drag for a sideways-scrolling row (touch scrolls natively). Returns {dragging()}. */
function dragScroll(row, onMove) {
  let drag = null;
  row.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = {x: e.clientX, left: row.scrollLeft, moved: false};
  });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 6) { drag.moved = true; row.classList.add('is-dragging'); }
    if (drag.moved) { row.scrollLeft = drag.left - dx; onMove?.(drag); }
  });
  addEventListener('pointerup', () => {
    if (!drag) return;
    const moved = drag.moved;
    drag = null;
    row.classList.remove('is-dragging');
    // A drag must not also open the clip it started on.
    if (moved) row.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); }, {capture: true, once: true});
  });
  return {dragging: () => !!drag};
}

/* ---------- Games: a row of real clips that drifts until someone takes hold of it ---------- */
let feedGames = null;
let beltLoop = 0; // distance after which the belt repeats
function tile(g, hidden) {
  const a = document.createElement('a');
  a.className = 'tile';
  a.href = gameUrl(g);
  a.draggable = false;
  if (hidden) { a.tabIndex = -1; a.setAttribute('aria-hidden', 'true'); }
  else a.setAttribute('aria-label', `Play ${g.name}`);
  const name = document.createElement('span');
  name.className = 'tile-name';
  name.textContent = g.name;
  a.append(lazyVideo(g.video.src, g.video.poster), name);
  return a;
}
function buildBelt() {
  const belt = $('#feed-wall');
  belt.innerHTML = '';
  if (!feedGames?.length) { belt.classList.add('is-empty'); return; }
  belt.classList.remove('is-empty');
  feedGames.forEach((g) => belt.append(tile(g, false)));
  feedGames.forEach((g) => belt.append(tile(g, true))); // second copy: a seamless loop
  const measure = () => { beltLoop = belt.children[feedGames.length].offsetLeft - belt.children[0].offsetLeft; };
  measure();
  new ResizeObserver(measure).observe(belt);
}
function driveBelt() {
  const belt = $('#feed-wall');
  let pos = 0, hold = 0, visible = false, running = false, last = 0;
  const pause = (ms = 2600) => { hold = Math.max(hold, performance.now() + ms); };
  for (const t of ['wheel', 'touchstart', 'keydown']) belt.addEventListener(t, () => pause(), {passive: true});
  belt.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hold = Infinity; });
  belt.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hold = performance.now() + 500; });
  const wrap = (drag) => {
    if (!beltLoop) return;
    if (belt.scrollLeft >= beltLoop) { belt.scrollLeft -= beltLoop; if (drag) drag.left -= beltLoop; }
    else if (belt.scrollLeft <= 0 && drag) { belt.scrollLeft += beltLoop; drag.left += beltLoop; }
  };
  const mouse = dragScroll(belt, wrap);
  function frame(now) {
    if (!visible || document.hidden) { running = false; return; }
    const dt = Math.min(50, last ? now - last : 16);
    last = now;
    if (!mouse.dragging() && now > hold && beltLoop > 0 && !reduceMotion) {
      if (Math.abs(belt.scrollLeft - pos) > 1.5) pos = belt.scrollLeft; // the visitor moved it
      pos += dt * 0.03;
      if (pos >= beltLoop) pos -= beltLoop;
      belt.scrollLeft = pos;
    } else {
      if (!mouse.dragging()) wrap();
      pos = belt.scrollLeft;
    }
    requestAnimationFrame(frame);
  }
  const kick = () => { if (running || !visible || document.hidden) return; running = true; last = 0; requestAnimationFrame(frame); };
  whenVisible(belt, () => { visible = true; kick(); }, () => { visible = false; }, '100px');
  document.addEventListener('visibilitychange', kick);
}
async function startFeed() {
  try {
    const {games} = await fetchFeed(40);
    feedGames = games.filter((g) => g.video).slice(0, 16);
  } catch {
    feedGames = [];
  }
  buildBelt();
  driveBelt();
}

/* ---------- Worlds: nine large pictures; a tap plays the World right here ---------- */
// Order, still and clip for each World come from js/worlds.js, the one manifest.
function stillImage(src) {
  const img = document.createElement('img');
  img.alt = ''; img.width = 720; img.height = 1280;
  img.loading = 'lazy'; img.decoding = 'async'; img.draggable = false;
  img.src = src;
  return img;
}
function startWorlds() {
  const list = $('#world-list');
  // The list ships as links to each World's own page (written by next/seo/build.mjs), so
  // crawlers can follow them. Here each link becomes a picture; a plain click plays it in place.
  const links = new Map($$('a[data-id]', list).map((a) => [a.dataset.id, a]));
  if (!links.size) list.textContent = '';
  for (const w of WORLDS) {
    let a = links.get(w.id);
    if (!a) {
      const li = document.createElement('li');
      a = document.createElement('a');
      a.href = '#worlds';
      a.dataset.id = w.id;
      li.append(a);
      list.append(li);
    }
    a.className = 'tile';
    a.draggable = false;
    a.setAttribute('aria-label', `Play ${w.name}`);
    const name = document.createElement('span');
    name.className = 'tile-name';
    name.textContent = w.name;
    // A World with no clip shows its still alone.
    a.replaceChildren(w.clip ? lazyVideo(w.clip, w.still) : stillImage(w.still), name);
    a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return; // let "open in a new tab" through
      e.preventDefault();
      openWorld(w);
    });
  }
  dragScroll(list);
}

wirePlayer(); // the player dialog lives in js/player.js, shared with the game pages

/* ---------- Make: the command for people who build with their own AI ---------- */
function startMake() {
  const toggle = $('#mcp-toggle');
  const box = $('#mcp');
  toggle.addEventListener('click', () => {
    const open = box.hidden;
    box.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  });
  $('#mcp-copy').addEventListener('click', async (e) => {
    const b = e.currentTarget;
    const line = $('#mcp-line').textContent;
    try { await navigator.clipboard.writeText(line); b.textContent = 'Copied'; }
    catch {
      const r = document.createRange(); r.selectNodeContents($('#mcp-line'));
      getSelection().removeAllRanges(); getSelection().addRange(r);
      b.textContent = 'Selected';
    }
    setTimeout(() => { b.textContent = 'Copy'; }, 1600);
  });
}

/* ---------- Cold Blood: a film poster that moves ----------
   No controls. The trailer plays silent and looping while it is on screen and rests when it is
   not. Until it is moving, a still of its own frame at data-still-at covers it, and the first
   play starts from that same frame, so the change from picture to film cannot be seen. */
function startFilm() {
  const frame = $('#film');
  const v = $('#film-video');
  const steam = $('#steam-link');
  if (COLD_BLOOD_STEAM_URL.startsWith('https://store.steampowered.com/app/')) {
    const u = new URL(COLD_BLOOD_STEAM_URL);
    u.searchParams.set('utm_source', 'slopgame'); // lets Steam count the wishlists this page sent
    u.searchParams.set('utm_campaign', 'homepage');
    steam.href = u.href;
  }
  if (reduceMotion) return; // the still stays; nothing moves

  const net = navigator.connection;
  const light = !!net && (net.saveData || ['slow-2g', '2g'].includes(net.effectiveType));
  const pick = () => (!light && innerWidth * Math.min(2, devicePixelRatio || 1) > 1400 ? v.dataset.srcHd : v.dataset.srcSd);
  const stillAt = Number(v.dataset.stillAt) || 0;
  let inView = false, userPaused = false;
  const load = () => {
    if (v.getAttribute('src')) return;
    v.preload = 'auto';
    v.src = pick();
    // First play only: begin on the frame the still shows.
    v.addEventListener('loadedmetadata', () => { if (stillAt < v.duration) v.currentTime = stillAt; }, {once: true});
  };
  const play = () => { load(); v.play().catch(() => {}); };
  // Once the film's clock is moving, the still is dropped.
  const running = () => {
    if (v.paused || v.seeking || v.currentTime <= stillAt) return;
    frame.classList.add('is-playing');
    v.removeEventListener('timeupdate', running);
  };
  v.addEventListener('timeupdate', running);
  // Nothing is fetched while the visitor is still on the hero: the file starts to arrive with
  // the first scroll, about a screen before the film is in view.
  const arm = () => whenVisible(frame, load, null, '0px 0px 100% 0px');
  if (scrollY > 0) arm(); else addEventListener('scroll', arm, {passive: true, once: true});
  new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    if (inView && !userPaused && !document.hidden) play(); else v.pause();
  }, {threshold: 0.3}).observe(frame);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) v.pause(); else if (inView && !userPaused) play();
  });
  // There is nothing to press. A tap or click on the picture, or Space or Enter while it has the
  // keyboard's focus, still pauses and resumes it (and starts it where a browser refused to).
  const toggle = () => {
    if (v.paused) { userPaused = false; play(); } else { userPaused = true; v.pause(); }
  };
  frame.tabIndex = 0;
  frame.setAttribute('role', 'button');
  frame.setAttribute('aria-label', 'The Cold Blood trailer, playing without sound. Press to pause or play.');
  frame.addEventListener('click', toggle);
  frame.addEventListener('keydown', (e) => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    toggle();
  });
  window.__film = {video: v};
}

/* ---------- The studio's other games: silent loops, loaded as they come into view ---------- */
function startLoops() {
  for (const m of $$('#more video')) { posterWatcher.observe(m); videoWatcher.observe(m); }
}

/* ---------- Company: the S, cycling its fills ---------- */
function startCompany() {
  const el = $('#company-mark');
  const mark = createSlopMark(el, {size: '100%', pattern: 'solid'});
  if (reduceMotion) return;
  whenVisible(el, () => mark.cycle({interval: 1800, patterns: ALL_PATTERNS}), () => mark.stop());
}

/* ---------- Store links ---------- */
function storeLink() {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua)) return APP_STORE;
  if (/Android/i.test(ua)) return PLAY_STORE;
  return '#get';
}
$$('[data-store-link]').forEach((a) => { a.href = storeLink(); });

/* ---------- Boot ---------- */
paintHeroFills();
startWorlds();
startMake();
startFilm();
startLoops();
startCompany();
startFeed();
startHero().catch(() => {});
