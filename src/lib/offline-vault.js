import {useEffect, useState} from 'react';
import {gameEntry, previewVideo, trustedEntry, trustedMedia} from './contracts.js';

const DB_NAME = 'slop-offline-vault-v1';
const STORE = 'games';
const MAX_GAME_BYTES = 8 * 1024 * 1024;
const MAX_COVER_BYTES = 450 * 1024;

const memoryVault = new Map();
const listeners = new Set();
let dbPromise = null;

function notify() {
  for (const listener of listeners) {
    try { listener(); } catch {}
  }
}

export function subscribeOfflineVault(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function openDb() {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (!dbPromise) {
    dbPromise = new Promise(resolve => {
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE)) {
            const store = db.createObjectStore(STORE, {keyPath: 'slug'});
            store.createIndex('entryUrl', 'entryUrl', {unique: false});
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }
  return dbPromise;
}

async function idbAll() {
  const db = await openDb();
  if (!db) return [...memoryVault.values()];
  return new Promise(resolve => {
    try {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve([...memoryVault.values()]);
    } catch {
      resolve([...memoryVault.values()]);
    }
  });
}

async function idbGet(slug) {
  if (memoryVault.has(slug)) return memoryVault.get(slug);
  const db = await openDb();
  if (!db) return null;
  return new Promise(resolve => {
    try {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(slug);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGetByUrl(entryUrl) {
  for (const item of memoryVault.values()) {
    if (item.entryUrl === entryUrl) return item;
  }
  const db = await openDb();
  if (!db) return null;
  return new Promise(resolve => {
    try {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).index('entryUrl').get(entryUrl);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbPut(record) {
  memoryVault.set(record.slug, record);
  const db = await openDb();
  if (!db) { notify(); return; }
  await new Promise(resolve => {
    try {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
  notify();
}

async function idbDelete(slug) {
  memoryVault.delete(slug);
  const db = await openDb();
  if (!db) { notify(); return; }
  await new Promise(resolve => {
    try {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(slug);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
  notify();
}

async function idbClear() {
  memoryVault.clear();
  const db = await openDb();
  if (!db) { notify(); return; }
  await new Promise(resolve => {
    try {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
  notify();
}

function resolveSiblingUrl(base, rawRef) {
  const clean = typeof rawRef === 'string' ? rawRef.trim() : '';
  if (!clean || /^(?:data:|blob:|mailto:|javascript:|#)/i.test(clean)) return null;
  try {
    const resolved = new URL(clean, base);
    if (!resolved.href.startsWith(base)) return null;
    return resolved.href;
  } catch {
    return null;
  }
}

const THREE_CDN_RE = /^https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/r128\/three(?:\.min)?\.js$/i;

async function fetchTextBounded(url, maxBytes, signal) {
  const res = await fetch(url, {
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(20000)]) : AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error('Could not download game file.');
  const buf = await res.arrayBuffer();
  if (buf.byteLength > maxBytes) throw new Error('Game exceeds offline size limit.');
  return {text: new TextDecoder('utf-8', {fatal: true}).decode(buf), bytes: buf.byteLength};
}

async function fetchCoverDataUrl(game) {
  const coverUrl = previewVideo(game)?.poster || trustedMedia(game?.thumb);
  if (!coverUrl) return null;
  try {
    const res = await fetch(coverUrl, {credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000)});
    if (!res.ok) return null;
    const blob = await res.blob();
    if (blob.size > MAX_COVER_BYTES) return null;
    return await new Promise(resolve => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

// Inline relative JS & CSS sibling assets so the downloaded game boots 100% offline in airplane mode.
export async function bundleOfflineHtml(entryUrl, rawHtml, {fetcher = fetchTextBounded, signal} = {}) {
  const base = entryUrl.slice(0, entryUrl.lastIndexOf('/') + 1);
  let totalBytes = new TextEncoder().encode(rawHtml).length;
  let usesThree = /three(?:\.min)?\.js|Slop\.three\s*\(/i.test(rawHtml);

  const scriptRegex = /<script\b([^>]*?)\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)')([^>]*)>\s*<\/script\s*>/gi;
  const styleRegex = /<link\b([^>]*?)\brel\s*=\s*(?:"stylesheet"|'stylesheet')([^>]*?)>/gi;

  let output = rawHtml;
  const scriptMatches = [...rawHtml.matchAll(scriptRegex)];
  for (const match of scriptMatches) {
    const src = match[2] || match[3];
    if (THREE_CDN_RE.test(src.trim())) {
      usesThree = true;
      output = output.replace(match[0], () => '<!-- three-r128 supplied offline by Slop -->');
      continue;
    }
    const sibling = resolveSiblingUrl(base, src);
    if (!sibling) continue;
    const file = await fetcher(sibling, MAX_GAME_BYTES - totalBytes, signal);
    totalBytes += file.bytes;
    if (/Slop\.three\s*\(|THREE\./.test(file.text)) usesThree = true;
    const attrs = `${match[1] || ''} ${match[4] || ''}`;
    const typeMatch = /\btype\s*=\s*(?:"([^"]+)"|'([^']+)')/i.exec(attrs);
    const typeAttr = typeMatch ? ` type="${typeMatch[1] || typeMatch[2]}"` : '';
    const safeJs = file.text.replace(/<\/script/gi, '<\\/script');
    const safeSrc = src.replace(/"/g, '&quot;');
    output = output.replace(match[0], () => `<script${typeAttr} data-offline-src="${safeSrc}">${safeJs}</script>`);
  }

  const styleMatches = [...output.matchAll(styleRegex)];
  for (const match of styleMatches) {
    const hrefMatch = /\bhref\s*=\s*(?:"([^"]+)"|'([^']+)')/i.exec(match[0]);
    const href = hrefMatch?.[1] || hrefMatch?.[2];
    const sibling = resolveSiblingUrl(base, href);
    if (!sibling) continue;
    const file = await fetcher(sibling, MAX_GAME_BYTES - totalBytes, signal);
    totalBytes += file.bytes;
    const safeCss = file.text.replace(/<\/style/gi, '<\\/style');
    const safeHref = href.replace(/"/g, '&quot;');
    output = output.replace(match[0], () => `<style data-offline-href="${safeHref}">${safeCss}</style>`);
  }

  return {html: output, bytes: totalBytes, usesThree};
}

export async function downloadGameForOffline(game, {signal} = {}) {
  if (!game?.slug || game.multiplayer_mode) throw new Error('Only single-player games can be saved for offline play.');
  const entryUrl = gameEntry(game);
  if (!trustedEntry(entryUrl, {preview: false})) throw new Error('This game URL cannot be cached offline.');

  const {text: indexHtml} = await fetchTextBounded(entryUrl, MAX_GAME_BYTES, signal);
  const [{html, bytes, usesThree}, coverDataUrl] = await Promise.all([
    bundleOfflineHtml(entryUrl, indexHtml, {signal}),
    fetchCoverDataUrl(game),
  ]);

  // Warm the shared 3D runtime in browser Cache Storage if the game uses Three.js.
  if (usesThree && typeof fetch === 'function') {
    fetch('/game-frame/three-r128.min.js', {credentials: 'same-origin', cache: 'force-cache'}).catch(() => {});
  }

  const record = {
    id: game.id,
    slug: game.slug,
    public_name: game.public_name || null,
    name: game.name,
    description: game.description || '',
    category: game.category || null,
    status: 'published',
    published_bundle_path: game.published_bundle_path || null,
    bundle_version: game.bundle_version || '1.0.0',
    supported_platforms: game.supported_platforms || ['mobile', 'desktop'],
    preview_width: game.preview_width || null,
    preview_height: game.preview_height || null,
    profiles: game.profiles || null,
    remix_of: game.remix_of || null,
    thumb: coverDataUrl || game.thumb || null,
    coverDataUrl,
    entryUrl,
    html,
    bytes,
    usesThree,
    savedAt: Date.now(),
  };
  await idbPut(record);
  return record;
}

export async function downloadOfflinePack(games, {count = 10, onProgress, signal} = {}) {
  const existing = new Set((await idbAll()).map(item => item.slug));
  const candidates = games.filter(g => g?.slug && !g.multiplayer_mode && !existing.has(g.slug)).slice(0, count);
  if (!candidates.length) return {saved: 0, failed: 0, total: 0};

  let done = 0, saved = 0, failed = 0;
  const queue = [...candidates];
  const worker = async () => {
    while (queue.length && !signal?.aborted) {
      const next = queue.shift();
      if (!next) break;
      onProgress?.({done, total: candidates.length, current: next.name, saved, failed});
      try {
        await downloadGameForOffline(next, {signal});
        saved++;
      } catch {
        failed++;
      }
      done++;
      onProgress?.({done, total: candidates.length, current: next.name, saved, failed});
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  return {saved, failed, total: candidates.length};
}

export async function getOfflineGame(slug) {
  return slug ? idbGet(slug) : null;
}

export async function getOfflineGameByUrl(entryUrl) {
  return entryUrl ? idbGetByUrl(entryUrl) : null;
}

export async function listOfflineGames() {
  const items = await idbAll();
  for (const item of items) memoryVault.set(item.slug, item);
  return items.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
}

export async function removeOfflineGame(slug) {
  if (slug) await idbDelete(slug);
}

export async function clearOfflineVault() {
  await idbClear();
}

export function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function useOfflineVault() {
  const [items, setItems] = useState([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    const refresh = () => {
      listOfflineGames().then(list => {
        if (alive) { setItems(list); setReady(true); }
      }).catch(() => {
        if (alive) setReady(true);
      });
    };
    refresh();
    return subscribeOfflineVault(refresh);
  }, []);

  const slugs = new Set(items.map(item => item.slug));
  const totalBytes = items.reduce((sum, item) => sum + (Number(item.bytes) || 0), 0);
  return {items, slugs, count: items.length, totalBytes, ready};
}
