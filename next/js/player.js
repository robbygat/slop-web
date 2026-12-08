// The site's one player: a full-screen <dialog id="player"> that the homepage and every
// game page share. Worlds run from their bundle in /worlds/<id>/ with a Slop character;
// published games run in Slop's own embeddable web player (https://slop.game/embed/<slug>).
import {CAST, GLB_BASE} from './cast.js';

const $ = (s, r = document) => r.querySelector(s);
const EMBED = 'https://slop.game/embed/';

const worldHtml = new Map();
async function worldDocument(id) {
  if (!worldHtml.has(id)) worldHtml.set(id, fetch(`/worlds/${id}/index.html`).then((r) => r.text()));
  const html = await worldHtml.get(id);
  const {id: _cid, name: _cname, ...avatar} = CAST[0];
  const boot = `<base href="/worlds/${id}/"><script>window.__slopAvatarGlbBaseUrl=${JSON.stringify(GLB_BASE)};` +
    `window.__slopPlayer={avatar:${JSON.stringify(avatar)},username:'you'};<\/script>`;
  // The parser fetches slop.js before <base> applies, so point it at the World's own copy.
  return html.replace('src="slop.js"', `src="/worlds/${id}/slop.js"`).replace(/<head>/i, `<head>${boot}`);
}

function lockScroll(on) { document.documentElement.style.overflow = on ? 'hidden' : ''; }

function open({title, keys = '', wide = false}) {
  const dlg = $('#player');
  const frame = $('#player-frame');
  $('#player-title').textContent = title;
  $('#player-keys').innerHTML = keys;
  frame.innerHTML = '';
  frame.classList.toggle('is-wide', wide);
  const iframe = document.createElement('iframe');
  iframe.title = title;
  iframe.allow = 'autoplay; fullscreen; gamepad';
  frame.append(iframe);
  dlg.showModal();
  lockScroll(true);
  iframe.addEventListener('load', () => iframe.contentWindow?.focus(), {once: true});
  return iframe;
}

/** Open a World (`{id, name}`, id like "sky_parkour_3d") in the player. */
export async function openWorld(w) {
  const iframe = open({
    title: w.name,
    keys: /kart/.test(w.id) ? '<b>WASD</b> to drive' : '<b>WASD</b> to move<br><b>Space</b> to jump',
  });
  try { iframe.srcdoc = await worldDocument(w.id); } catch { /* the dialog stays, empty, and can be closed */ }
}

/** Open a published game (`{slug, name, wide}`) in Slop's embeddable web player. */
export function openGame(g) {
  const iframe = open({title: g.name, wide: !!g.wide});
  iframe.src = EMBED + encodeURIComponent(g.slug);
}

export function closePlayer() {
  $('#player-frame').innerHTML = '';
  const dlg = $('#player');
  if (dlg.open) dlg.close();
  lockScroll(false);
}

export function wirePlayer() {
  $('#player-close').addEventListener('click', closePlayer);
  $('#player').addEventListener('close', closePlayer);
  $('[data-close-to-get]')?.addEventListener('click', closePlayer);
}
