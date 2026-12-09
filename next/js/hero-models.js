// The hero's character models, small. tools/hero-glb.mjs writes a copy of every model the hero
// uses to /assets/hero/glb/<name>.glb.gz: the same meshes, materials and textures, without the
// clips and face shapes the hero never plays, each part of the binary buffer stored in a form
// that compresses well, then gzipped. This file turns a copy back into the ordinary GLB the
// avatar kit reads. Where anything is missing (an old browser, a copy that is not there), the
// original file in /assets/avatars/glb/ is used instead, so a character always loads.
//
// Filters (bufferView.extras.hero.f):
//   'd'  delta then byte-shuffle by the element size s (vertex data: positions, normals, ...)
//   'w'  16-bit triangle indices, each stored as (highest index so far + 1 - index)
//   'q'  32-bit floats stored as 16-bit integers times k / 32767 (face shapes; error < k / 65534)
//   'p'  integer vertex data (n components of type ct) predicted from the triangle it first
//        appears in (view i holds that triangle list, as ib-byte indices): the first new
//        corner from the vertex before it, the second from the first corner, the third from
//        the middle of the first two; the difference is stored, byte-shuffled by component
// A view with no filter is stored as it is.

const GLB = 0x46546c67, JSON_CHUNK = 0x4e4f534a, BIN_CHUNK = 0x004e4942;

/** Turn an encoded GLB (Uint8Array) back into a plain one. A GLB without filters is returned as it is. */
export function decodeHeroGlb(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (dv.getUint32(0, true) !== GLB) throw new Error('not a GLB');
  const jsonLen = dv.getUint32(12, true);
  if (dv.getUint32(16, true) !== JSON_CHUNK) throw new Error('bad GLB');
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + jsonLen)));
  if (!json.extras?.heroCodec) return bytes;
  const binStart = 20 + jsonLen + 8;
  const binLen = binStart - 8 < bytes.length ? dv.getUint32(20 + jsonLen, true) : 0;
  const bin = bytes.subarray(binStart, binStart + binLen);

  const views = json.bufferViews || [];
  const plain = new Array(views.length);
  // Every view but the predicted ones first: those need their (decoded) triangle list.
  for (const pass of [0, 1]) {
    views.forEach((bv, i) => {
      const h = bv.extras?.hero;
      if ((h?.f === 'p') !== (pass === 1)) return;
      const src = bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
      plain[i] = !h ? src : h.f === 'p' ? unpredict(src, h, plain[h.i]) : unfilter(src, h);
    });
  }
  const parts = [];
  let length = 0;
  for (const [vi, bv] of views.entries()) {
    const h = bv.extras?.hero;
    const out = plain[vi];
    const align = (8 - (length % 8)) % 8;
    if (align) { parts.push(new Uint8Array(align)); length += align; }
    bv.byteOffset = length;
    bv.byteLength = out.length;
    if (h) { delete bv.extras.hero; if (!Object.keys(bv.extras).length) delete bv.extras; }
    parts.push(out); length += out.length;
  }
  delete json.extras.heroCodec;
  if (!Object.keys(json.extras).length) delete json.extras;
  if (json.buffers?.length) json.buffers[0].byteLength = length;

  let jsonBytes = new TextEncoder().encode(JSON.stringify(json));
  const jpad = (4 - (jsonBytes.length % 4)) % 4;
  const bpad = (4 - (length % 4)) % 4;
  const total = 12 + 8 + jsonBytes.length + jpad + (length ? 8 + length + bpad : 0);
  const out = new Uint8Array(total);
  const odv = new DataView(out.buffer);
  odv.setUint32(0, GLB, true); odv.setUint32(4, 2, true); odv.setUint32(8, total, true);
  odv.setUint32(12, jsonBytes.length + jpad, true); odv.setUint32(16, JSON_CHUNK, true);
  out.set(jsonBytes, 20);
  out.fill(0x20, 20 + jsonBytes.length, 20 + jsonBytes.length + jpad);
  if (length) {
    let p = 20 + jsonBytes.length + jpad;
    odv.setUint32(p, length + bpad, true); odv.setUint32(p + 4, BIN_CHUNK, true);
    p += 8;
    for (const part of parts) { out.set(part, p); p += part.length; }
  }
  return out;
}

const INT = {5120: [1, true], 5121: [1, false], 5122: [2, true], 5123: [2, false]};

function unpredict(src, h, indices) {
  const [size] = INT[h.ct], n = h.n, count = h.c, el = n * size;
  const out = new Uint8Array(count * el);
  const ov = new DataView(out.buffer);
  const iv = new DataView(indices.buffer, indices.byteOffset, indices.byteLength);
  const ib = h.ib, triCount = Math.floor(indices.byteLength / ib / 3);
  const idx = (k) => (ib === 1 ? indices[k] : ib === 2 ? iv.getUint16(k * 2, true) : iv.getUint32(k * 4, true));
  const mask = size === 1 ? 0xff : 0xffff;
  const get = (v, c) => (size === 1 ? out[v * el + c] : ov.getUint16(v * el + c * 2, true));
  const set = (v, c, x) => (size === 1 ? (out[v * el + c] = x & 0xff) : ov.setUint16(v * el + c * 2, x & 0xffff, true));
  const sgn = (x) => (INT[h.ct][1] ? (size === 1 ? (x << 24) >> 24 : (x << 16) >> 16) : x);
  const stored = (v, c) => (size === 1 ? src[c * count + v] : src[(c * 2) * count + v] | (src[(c * 2 + 1) * count + v] << 8));
  let next = 0;
  const take = (v, pred) => {
    for (let c = 0; c < n; c++) set(v, c, (pred(c) + stored(v, c)) & mask);
    next = v + 1;
  };
  for (let t = 0; t < triCount; t++) {
    const a = idx(t * 3), b = idx(t * 3 + 1), c = idx(t * 3 + 2);
    if (a === next) take(a, (k) => (a > 0 ? get(a - 1, k) : 0));
    if (b === next) take(b, (k) => get(a, k));
    if (c === next) take(c, (k) => (sgn(get(a, k)) + sgn(get(b, k))) >> 1);
  }
  for (let v = next; v < count; v++) take(v, (k) => (v > 0 ? get(v - 1, k) : 0));
  return out;
}

function unfilter(src, h) {
  if (h.f === 'd') {
    const s = h.s, n = Math.floor(src.length / s), out = new Uint8Array(src.length);
    for (let k = 0; k < s; k++) for (let i = 0; i < n; i++) out[i * s + k] = src[k * n + i];
    out.set(src.subarray(n * s), n * s);
    for (let i = s; i < n * s; i++) out[i] = (out[i] + out[i - s]) & 255;
    return out;
  }
  if (h.f === 'w') {
    const n = src.length >> 1, out = new Uint8Array(src.length);
    const b = new DataView(out.buffer);
    // Stored byte-shuffled: all low bytes, then all high bytes.
    let hi = 0;
    for (let i = 0; i < n; i++) {
      const code = src[i] | (src[n + i] << 8);
      const v = (hi - code) & 0xffff;
      b.setUint16(i * 2, v, true);
      if (v >= hi) hi = v + 1;
    }
    return out;
  }
  if (h.f === 'q') {
    const n = src.length >> 1, out = new Uint8Array(n * 4);
    const b = new DataView(out.buffer);
    const k = h.k / 32767;
    // Stored byte-shuffled: all low bytes, then all high bytes.
    for (let i = 0; i < n; i++) {
      let v = src[i] | (src[n + i] << 8);
      if (v & 0x8000) v -= 0x10000;
      b.setFloat32(i * 4, v * k, true);
    }
    return out;
  }
  throw new Error(`unknown filter ${h.f}`);
}

const ungzip = async (bytes) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());

/** The hero's copy of a model URL from /assets/avatars/glb/, or null for any other file. */
export const heroCopyUrl = (url) => (/^\/assets\/avatars\/glb\/[\w-]+\.glb$/.test(url) ? `/assets/hero/glb/${url.split('/').pop()}.gz` : null);

/**
 * Fetch a model for the hero: its small copy if it has one and this browser can open it,
 * otherwise the original. Resolves to the bytes of a plain GLB.
 */
export async function fetchHeroModel(url, fetchOriginal) {
  const copy = heroCopyUrl(url);
  if (copy && typeof DecompressionStream === 'function') {
    try {
      const response = await fetch(copy);
      if (response.ok) {
        let bytes = new Uint8Array(await response.arrayBuffer());
        if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = await ungzip(bytes); // a server may already have unzipped it
        return decodeHeroGlb(bytes);
      }
    } catch { /* the original below */ }
  }
  return fetchOriginal(url);
}
