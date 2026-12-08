// slop.game, direction A. The hero is the brand: the word in the S's print fills with the cast
// in front. Below it the page is a gallery where the video is the design: World clips, game
// clips, then the Cold Blood trailer whole and edge to edge.
import {CAST} from './cast.js';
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

/** Run `on`/`off` as `el` enters and leaves the viewport (with a margin). */
function whenVisible(el, on, off, rootMargin = '0px') {
  const io = new IntersectionObserver(([e]) => (e.isIntersecting ? on() : off?.()), {rootMargin});
  io.observe(el);
  return io;
}

/* ---------- Reveal on scroll ---------- */
const revealer = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); revealer.unobserve(e.target); }
}, {rootMargin: '0px 0px -8% 0px'});
$$('.reveal').forEach((el) => revealer.observe(el));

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

function waitFor(test, timeout = 10000) {
  return new Promise((resolve, reject) => {
    const t0 = performance.now();
    const check = () => (test() ? resolve() : performance.now() - t0 > timeout ? reject(new Error('timeout')) : setTimeout(check, 50));
    check();
  });
}

async function startHero() {
  await waitFor(() => window.THREE);
  const {mountLineup} = await import('./stage.js');
  const el = $('#hero-stage');
  const phone = isPhone();
  const cast = phone ? [CAST[1], CAST[0], CAST[3]] : [CAST[4], CAST[1], CAST[0], CAST[3], CAST[2]];
  await mountLineup(el, cast, phone
    ? {spacing: 0.62, depth: 0.3, fov: 24, cameraZ: 5, cameraY: 0.95, lookY: 0.9, pad: 0.5, parallax: 0.2}
    : {spacing: 0.9, depth: 0.35, fov: 22, cameraZ: 5.5, cameraY: 0.98, lookY: 0.92, pad: 0.6});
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

/* ---------- Worlds: nine large clips; a tap plays the World right here ---------- */
const ORDER = ['sky_parkour_3d', 'slop_kart_3d', 'brawl_plaza_3d', 'crown_tag_3d', 'hex_drop_3d',
  'skyline_skate_3d', 'zombie_outbreak_3d', 'disaster_island_3d', 'glass_bridge_3d'];
const worlds = ORDER.map((id) => WORLDS.find((w) => w.id === id)).filter(Boolean);
function startWorlds() {
  const list = $('#world-list');
  // The list ships as links to each World's own page (written by next/seo/build.mjs), so
  // crawlers can follow them. Here each link becomes a clip; a plain click plays it in place.
  const links = new Map($$('a[data-id]', list).map((a) => [a.dataset.id, a]));
  if (!links.size) list.textContent = '';
  for (const w of worlds) {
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
    a.replaceChildren(lazyVideo(`/media/${w.id}.mp4`, `/media/${w.id}.jpg`), name);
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

/* ---------- The film: the Cold Blood trailer, whole. Silent until asked; sound and full screen are one tap. ---------- */
function startFilm() {
  const frame = $('#film');
  const v = $('#film-video');
  const sound = $('#film-sound');
  const full = $('#film-full');
  const bar = $('#film-bar i');
  const pick = () => (innerWidth * Math.min(2, devicePixelRatio || 1) > 1400 ? v.dataset.srcHd : v.dataset.srcSd);
  let inView = false, userPaused = false;
  const play = () => { if (!v.getAttribute('src')) v.src = pick(); v.play().catch(() => {}); };
  new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    if (inView) { if (!userPaused) play(); }
    else { v.pause(); if (!v.muted) setSound(false); } // never keep talking off screen
  }, {threshold: 0.45}).observe(frame);
  function setSound(on) {
    v.muted = !on;
    sound.setAttribute('aria-pressed', String(on));
    if (on) { userPaused = false; play(); }
  }
  sound.addEventListener('click', () => setSound(v.muted));
  // A click on the picture pauses and resumes it.
  frame.addEventListener('click', () => {
    if (v.paused) { userPaused = false; play(); } else { userPaused = true; v.pause(); }
  });
  full.addEventListener('click', () => {
    setSound(true);
    if (v.requestFullscreen) v.requestFullscreen().catch(() => {});
    else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen(); // iPhone
  });
  if (!v.requestFullscreen && !v.webkitEnterFullscreen) full.hidden = true;
  v.addEventListener('timeupdate', () => { if (v.duration) bar.style.width = `${(v.currentTime / v.duration) * 100}%`; });

  // The studio's other games: silent loops, loaded as they come into view.
  for (const m of $$('#more video')) { posterWatcher.observe(m); videoWatcher.observe(m); }
  window.__film = {video: v, setSound};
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
startCompany();
startFeed();
startHero().catch(() => {});
