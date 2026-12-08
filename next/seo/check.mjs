// Checks the site the way a search engine reads it: the raw HTML, with no JavaScript.
//
//   node next/serve.mjs &            # http://127.0.0.1:5180
//   node next/seo/check.mjs          # exits 1 on any failure
//
// Crawls every internal link from the homepage and every sitemap URL, then checks:
//   pages     HTTP 200, backed by a real file (the local server falls back to the homepage),
//             exactly one <title>, meta description, canonical and <h1>; canonical = its own URL;
//             og:title/description/image present; images have alt, width and height
//   site      no duplicate titles or descriptions; no broken internal links or #fragments;
//             every sitemap URL resolves, is canonical, indexable and allowed by robots.txt;
//             every generated page is in the sitemap
//   JSON-LD   every block parses; per-type required properties (rules in RULES below); URLs
//             absolute https; dates ISO 8601; no ratings, reviews, offers or prices (nothing invented)
import {existsSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const NEXT = fileURLToPath(new URL('..', import.meta.url));
const BASE = process.env.SITE || 'http://127.0.0.1:5180';
const ORIGIN = 'https://slop.game';
const problems = [];
const bad = (where, msg) => problems.push(`${where}: ${msg}`);

const fileFor = (path) => {
  const clean = decodeURIComponent(path.split(/[?#]/)[0]);
  for (const rel of [clean, join(clean, 'index.html')]) {
    const f = join(NEXT, rel);
    if (f.startsWith(NEXT) && existsSync(f) && statSync(f).isFile()) return f;
  }
  return null;
};
const all = (html, re) => [...html.matchAll(re)];
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`, 'i'))?.[1] ?? null;
const unesc = (s) => s?.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const isHttps = (u) => typeof u === 'string' && /^https:\/\/[^\s/]+\.[^\s/]+/.test(u);
const isIso = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:\d{2}))?$/.test(d) && !Number.isNaN(Date.parse(d));

// Required properties per type: schema.org's own expectations for these types plus what
// Google reads for the knowledge panel (Organization: name, url, logo). Google offers no
// VideoGame rich result; its SoftwareApplication result needs offers and ratings, which we
// deliberately do not state, so that result is not targeted.
const RULES = {
  Organization: ['name', 'url', 'logo'],
  WebSite: ['name', 'url'],
  MobileApplication: ['name', 'operatingSystem', 'applicationCategory', 'installUrl'],
  SoftwareApplication: ['name', 'operatingSystem', 'applicationCategory'],
  VideoGame: ['name', 'url', 'description', 'image', 'gamePlatform'],
};
const FORBIDDEN = ['aggregateRating', 'review', 'offers', 'price'];
const URL_KEYS = ['url', 'logo', 'image', 'installUrl', 'sameAs', '@id'];

function checkLd(where, text, canonical) {
  let data;
  try { data = JSON.parse(text); } catch (e) { bad(where, `JSON-LD does not parse: ${e.message}`); return []; }
  if (data['@context'] !== 'https://schema.org') bad(where, 'JSON-LD @context is not https://schema.org');
  const nodes = Array.isArray(data['@graph']) ? data['@graph'] : [data];
  const types = [];
  for (const n of nodes) {
    const type = n['@type'];
    types.push(type);
    const need = RULES[type];
    if (!need) { bad(where, `JSON-LD type ${type} has no rule`); continue; }
    for (const k of need) {
      const v = n[k];
      if (v == null || v === '' || (Array.isArray(v) && !v.length)) bad(where, `${type} is missing ${k}`);
    }
    for (const k of FORBIDDEN) if (k in n) bad(where, `${type} states ${k} (not shown on the page)`);
    for (const k of URL_KEYS) {
      const vals = [n[k]].flat().filter((v) => v != null).map((v) => (typeof v === 'object' ? v.url : v));
      for (const v of vals) if (!isHttps(v)) bad(where, `${type}.${k} is not an absolute https URL: ${v}`);
    }
    for (const k of ['datePublished', 'dateModified']) if (k in n && !isIso(n[k])) bad(where, `${type}.${k} is not ISO 8601`);
    if (type === 'VideoGame' && canonical && n.url !== canonical && !n.url.startsWith(`${ORIGIN}/#`)) bad(where, `VideoGame.url ${n.url} differs from canonical`);
  }
  return types;
}

const pages = new Map();
const queue = ['/'];
const seen = new Set(queue);
let ldBlocks = 0;
const ldTypes = {};

async function visit(path) {
  const res = await fetch(BASE + path, {redirect: 'manual'});
  const html = await res.text();
  const page = {path, status: res.status, html, ids: new Set(all(html, /\sid="([^"]+)"/g).map((m) => m[1]))};
  pages.set(path, page);
  if (res.status !== 200) return bad(path, `HTTP ${res.status}`);
  if (!fileFor(path)) return bad(path, 'no such file (the local server answered with its homepage fallback)');
  if (!/text\/html/.test(res.headers.get('content-type') || '')) return;

  const titles = all(html, /<title>([^<]*)<\/title>/g);
  const descs = all(html, /<meta name="description" content="([^"]*)"/g);
  const canons = all(html, /<link rel="canonical" href="([^"]*)"/g);
  const h1s = all(html, /<h1[\s>]/g);
  if (titles.length !== 1) bad(path, `${titles.length} <title> tags`);
  if (descs.length !== 1) bad(path, `${descs.length} meta descriptions`);
  if (canons.length !== 1) bad(path, `${canons.length} canonical links`);
  if (h1s.length !== 1) bad(path, `${h1s.length} <h1> tags`);
  page.title = unesc(titles[0]?.[1]);
  page.desc = unesc(descs[0]?.[1]);
  page.canonical = canons[0]?.[1];
  page.noindex = /<meta name="robots" content="[^"]*noindex/.test(html);
  if (page.canonical && page.canonical !== ORIGIN + path) bad(path, `canonical ${page.canonical} is not this page`);
  if (page.title && page.title.length > 65) bad(path, `title is ${page.title.length} characters`);
  if (page.desc && page.desc.length > 160) bad(path, `description is ${page.desc.length} characters`);
  if (!/<html lang="en"/.test(html)) bad(path, 'no <html lang>');
  for (const p of ['og:title', 'og:description', 'og:image', 'og:url']) if (!html.includes(`property="${p}"`)) bad(path, `no ${p}`);
  if (!html.includes('name="twitter:card"')) bad(path, 'no twitter:card');

  for (const [tag] of all(html, /<img\s[^>]*>/g)) {
    if (attr(tag, 'alt') === null) bad(path, `img without alt: ${tag.slice(0, 80)}`);
    if (!attr(tag, 'width') || !attr(tag, 'height')) bad(path, `img without width/height: ${tag.slice(0, 80)}`);
  }
  for (const [tag] of all(html, /<video\s[^>]*>/g)) if (!attr(tag, 'width') || !attr(tag, 'height')) bad(path, `video without width/height`);

  for (const [, text] of all(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    ldBlocks++;
    for (const t of checkLd(path, text, page.canonical)) ldTypes[t] = (ldTypes[t] || 0) + 1;
  }

  page.links = [];
  for (const [tag] of all(html, /<a\s[^>]*>/g)) {
    const href = unesc(attr(tag, 'href'));
    if (!href || /^(mailto:|https?:\/\/(?!127\.0\.0\.1))/.test(href) && !href.startsWith(BASE)) continue;
    const u = new URL(href, BASE + path);
    page.links.push(u.pathname + u.hash);
    if (!seen.has(u.pathname) && /\/$|\.html$/.test(u.pathname)) { seen.add(u.pathname); queue.push(u.pathname); }
  }
}

while (queue.length) await visit(queue.shift());

// Internal links: target file exists and #fragments exist on the target page.
let linkCount = 0;
for (const page of pages.values()) for (const link of page.links || []) {
  linkCount++;
  const [p, frag] = link.split('#');
  if (!fileFor(p)) { bad(page.path, `broken link ${link}`); continue; }
  const target = pages.get(p) || page;
  if (frag && pages.get(p) && !target.ids.has(frag)) bad(page.path, `link ${link}: no #${frag} on the target`);
}

// Duplicates.
const dup = (key) => {
  const m = new Map();
  for (const p of pages.values()) if (p[key] && !p.noindex) m.set(p[key], [...(m.get(p[key]) || []), p.path]);
  for (const [v, ps] of m) if (ps.length > 1) bad(ps.join(', '), `duplicate ${key}: ${v}`);
};
dup('title'); dup('desc');

// Sitemap and robots.
const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
const locs = all(sitemap, /<loc>([^<]+)<\/loc>/g).map((m) => m[1]);
const lastmods = all(sitemap, /<lastmod>([^<]+)<\/lastmod>/g).map((m) => m[1]);
if (lastmods.some((d) => !isIso(d))) bad('sitemap.xml', 'a lastmod is not a date');
const robots = await (await fetch(`${BASE}/robots.txt`)).text();
const disallow = all(robots, /^Disallow:\s*(\S+)/gm).map((m) => m[1]);
if (!robots.includes(`Sitemap: ${ORIGIN}/sitemap.xml`)) bad('robots.txt', 'does not point to the sitemap');
for (const loc of locs) {
  if (!loc.startsWith(`${ORIGIN}/`)) { bad('sitemap.xml', `foreign URL ${loc}`); continue; }
  const path = loc.slice(ORIGIN.length);
  if (!pages.has(path)) await visit(path);
  const p = pages.get(path);
  if (p.status !== 200) bad('sitemap.xml', `${loc} answers ${p.status}`);
  if (p.canonical !== loc) bad('sitemap.xml', `${loc} is not canonical (${p.canonical})`);
  if (p.noindex) bad('sitemap.xml', `${loc} is noindex`);
  if (disallow.some((d) => path.startsWith(d))) bad('sitemap.xml', `${loc} is blocked by robots.txt`);
}
for (const p of pages.values()) if (p.html?.includes('generated by next/seo/build.mjs') && !locs.includes(ORIGIN + p.path)) bad(p.path, 'generated page missing from the sitemap');

const html = [...pages.values()].filter((p) => p.title);
console.log(`crawled ${pages.size} URLs (${html.length} HTML pages), ${linkCount} internal links, ${locs.length} sitemap URLs`);
console.log(`JSON-LD: ${ldBlocks} blocks, types ${JSON.stringify(ldTypes)}`);
console.log(`unique titles ${new Set(html.map((p) => p.title)).size}/${html.length}, unique descriptions ${new Set(html.map((p) => p.desc)).size}/${html.length}`);
if (problems.length) {
  console.log(`\n${problems.length} problem(s):\n${problems.slice(0, 80).join('\n')}`);
  process.exit(1);
}
console.log('no problems found');
