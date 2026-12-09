// Makes the hero's own copies of the character models: next/assets/hero/glb/<name>.glb.gz
//
//   node tools/hero-glb.mjs           write them (and next/assets/hero/glb/manifest.json)
//   node tools/hero-glb.mjs --check   exit 1 if a copy is missing or older than its source
//
// The homepage hero downloads these instead of next/assets/avatars/glb/ (the Worlds keep using
// those). Each copy is the source model with the same meshes, materials and textures, and:
//   - only the clips the hero plays (HERO_CLIPS) and the face shapes its characters can show
//     (their own expression, "happy" while waving, and the blink),
//   - each part of the binary buffer stored in a form that compresses well (see the filters in
//     next/js/hero-models.js; every one is exact except face shapes, kept to 1/65534 of their
//     largest movement),
// then gzip-compressed. next/js/hero-models.js turns a copy back into the plain GLB in the
// browser, and falls back to the source file where it cannot. Run this after changing a model
// the hero uses, a character or the line-ups in js/cast.js; test/hero-still.test.mjs fails
// while a copy is stale.
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {gzipSync, gunzipSync} from 'node:zlib';
import {decodeHeroGlb} from '../next/js/hero-models.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const NEXT = join(ROOT, 'next');
const OUT = join(NEXT, 'assets', 'hero', 'glb');
const MANIFEST = join(OUT, 'manifest.json');
/** The only clips the hero ever plays: idle, and the emotes in HERO_EMOTES. */
export const HERO_CLIPS = ['idle', 'wave', 'pose_cool'];

/** Every model file any hero line-up uses (site paths), with the expressions shown on it. */
export async function heroModels() {
  const {CAST, GLB_BASE, LINEUPS} = await import(pathToFileURL(join(NEXT, 'js', 'cast.js')).href);
  const {resolveSlopAvatarGlbSlots} = await import(pathToFileURL(join(NEXT, 'vendor', 'slop-avatar-sdk.js')).href);
  const models = new Map();
  for (const lineup of Object.values(LINEUPS)) {
    for (const id of lineup.cast) {
      const c = CAST.find((x) => x.id === id);
      for (const u of Object.values(resolveSlopAvatarGlbSlots(c, {glbBaseUrl: GLB_BASE, fullBody: true}))) {
        if (typeof u !== 'string' || !u) continue;
        if (!models.has(u)) models.set(u, new Set(['happy', 'blink']));
        models.get(u).add(c.expression);
      }
    }
  }
  return new Map([...models].sort(([a], [b]) => a.localeCompare(b)));
}
export async function heroModelUrls() { return [...(await heroModels()).keys()]; }

export const heroCopyOf = (url) => `/assets/hero/glb/${url.split('/').pop()}.gz`;
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex').slice(0, 20);
/** The encoder and decoder together: a change to either makes every copy stale. */
const codecKey = () => sha(Buffer.concat([readFileSync(fileURLToPath(import.meta.url)), readFileSync(join(NEXT, 'js', 'hero-models.js'))]));

function readGlb(bytes) {
  if (bytes.toString('latin1', 0, 4) !== 'glTF') throw new Error('not a GLB');
  const jsonLen = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLen).toString('utf8'));
  let bin = Buffer.alloc(0);
  const off = 20 + jsonLen;
  if (off < bytes.length) {
    const binLen = bytes.readUInt32LE(off);
    bin = bytes.subarray(off + 8, off + 8 + binLen);
  }
  return {json, bin};
}

function writeGlb(json, bin) {
  const pad = (buf, fill) => (buf.length % 4 ? Buffer.concat([buf, Buffer.alloc(4 - (buf.length % 4), fill)]) : buf);
  const j = pad(Buffer.from(JSON.stringify(json), 'utf8'), 0x20);
  const b = pad(bin, 0);
  const head = Buffer.alloc(12);
  head.write('glTF', 0, 'latin1'); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + j.length + (b.length ? 8 + b.length : 0), 8);
  const jh = Buffer.alloc(8); jh.writeUInt32LE(j.length, 0); jh.write('JSON', 4, 'latin1');
  const parts = [head, jh, j];
  if (b.length) { const bh = Buffer.alloc(8); bh.writeUInt32LE(b.length, 0); bh.write('BIN\0', 4, 'latin1'); parts.push(bh, b); }
  return Buffer.concat(parts);
}

/** Drop clips the hero does not play, then everything only they used, and repack the buffer. */
export function slim(bytes) {
  const {json, bin} = readGlb(bytes);
  if (Array.isArray(json.animations)) {
    json.animations = json.animations.filter((a) => HERO_CLIPS.includes(a.name));
    if (!json.animations.length) delete json.animations;
  }
  // Which accessors and buffer views are still referenced.
  const usedAcc = new Set();
  const useAcc = (i) => { if (typeof i === 'number') usedAcc.add(i); };
  for (const m of json.meshes || []) for (const p of m.primitives || []) {
    Object.values(p.attributes || {}).forEach(useAcc); useAcc(p.indices);
    for (const t of p.targets || []) Object.values(t).forEach(useAcc);
  }
  for (const s of json.skins || []) useAcc(s.inverseBindMatrices);
  for (const a of json.animations || []) for (const s of a.samplers) { useAcc(s.input); useAcc(s.output); }
  const usedBv = new Set();
  for (const i of usedAcc) {
    const a = json.accessors[i];
    if (typeof a.bufferView === 'number') usedBv.add(a.bufferView);
    if (a.sparse) { usedBv.add(a.sparse.indices.bufferView); usedBv.add(a.sparse.values.bufferView); }
  }
  for (const im of json.images || []) if (typeof im.bufferView === 'number') usedBv.add(im.bufferView);
  // New accessor and buffer view lists, in their old order.
  const accMap = new Map(), bvMap = new Map();
  const accessors = [], bufferViews = [], chunks = [];
  let length = 0;
  (json.bufferViews || []).forEach((bv, i) => {
    if (!usedBv.has(i)) return;
    const data = bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
    const align = (8 - (length % 8)) % 8;           // 8: safe for every component type
    if (align) { chunks.push(Buffer.alloc(align)); length += align; }
    bvMap.set(i, bufferViews.length);
    bufferViews.push({...bv, buffer: 0, byteOffset: length});
    chunks.push(data); length += data.length;
  });
  (json.accessors || []).forEach((a, i) => {
    if (!usedAcc.has(i)) return;
    accMap.set(i, accessors.length);
    const b = {...a};
    if (typeof b.bufferView === 'number') b.bufferView = bvMap.get(b.bufferView);
    if (b.sparse) b.sparse = {...b.sparse, indices: {...b.sparse.indices, bufferView: bvMap.get(b.sparse.indices.bufferView)}, values: {...b.sparse.values, bufferView: bvMap.get(b.sparse.values.bufferView)}};
    accessors.push(b);
  });
  const acc = (i) => (typeof i === 'number' ? accMap.get(i) : i);
  for (const m of json.meshes || []) for (const p of m.primitives || []) {
    for (const k of Object.keys(p.attributes || {})) p.attributes[k] = acc(p.attributes[k]);
    if (typeof p.indices === 'number') p.indices = acc(p.indices);
    for (const t of p.targets || []) for (const k of Object.keys(t)) t[k] = acc(t[k]);
  }
  for (const s of json.skins || []) if (typeof s.inverseBindMatrices === 'number') s.inverseBindMatrices = acc(s.inverseBindMatrices);
  for (const a of json.animations || []) for (const s of a.samplers) { s.input = acc(s.input); s.output = acc(s.output); }
  for (const im of json.images || []) if (typeof im.bufferView === 'number') im.bufferView = bvMap.get(im.bufferView);
  json.accessors = accessors;
  json.bufferViews = bufferViews;
  const out = Buffer.concat(chunks);
  if (json.buffers?.length) json.buffers = [{...json.buffers[0], byteLength: out.length}];
  return writeGlb(json, out);
}

/** Give every accessor in a shared, tightly packed buffer view a view of its own, so the parts
 *  the hero drops really go and each part gets its own filter. Byte-for-byte the same data. */
function explode(bytes) {
  const {json, bin} = readGlb(bytes);
  const views = json.bufferViews || [];
  const users = new Map();
  const note = (v) => users.set(v, (users.get(v) || 0) + 1);
  for (const a of json.accessors || []) {
    if (typeof a.bufferView === 'number') note(a.bufferView);
    if (a.sparse) { note(a.sparse.indices.bufferView); note(a.sparse.values.bufferView); }
  }
  const extra = [];
  const own = (viewIndex, offset, length) => {
    const bv = views[viewIndex];
    const start = (bv.byteOffset || 0) + (offset || 0);
    extra.push(bin.subarray(start, start + length));
    views.push({buffer: 0, byteOffset: -1, byteLength: length, ...(bv.target ? {target: bv.target} : {})});
    return views.length - 1;
  };
  for (const a of json.accessors || []) {
    const size = SIZES[a.componentType] * COMPONENTS[a.type];
    if (typeof a.bufferView === 'number' && users.get(a.bufferView) > 1 && !views[a.bufferView].byteStride) {
      a.bufferView = own(a.bufferView, a.byteOffset, a.count * size);
      delete a.byteOffset;
    }
    if (a.sparse) {
      const s = a.sparse;
      if (users.get(s.indices.bufferView) > 1) { s.indices.bufferView = own(s.indices.bufferView, s.indices.byteOffset, s.count * SIZES[s.indices.componentType]); delete s.indices.byteOffset; }
      if (users.get(s.values.bufferView) > 1) { s.values.bufferView = own(s.values.bufferView, s.values.byteOffset, s.count * size); delete s.values.byteOffset; }
    }
  }
  // Lay the new views after the old buffer; slim() repacks everything afterwards.
  let length = bin.length;
  const parts = [bin];
  let k = 0;
  for (const bv of views) {
    if (bv.byteOffset !== -1) continue;
    const pad = (8 - (length % 8)) % 8;
    if (pad) { parts.push(Buffer.alloc(pad)); length += pad; }
    bv.byteOffset = length;
    parts.push(extra[k]); length += extra[k].length; k++;
  }
  const out = Buffer.concat(parts);
  if (json.buffers?.length) json.buffers = [{...json.buffers[0], byteLength: out.length}];
  return writeGlb(json, out);
}

/** Put each mesh's vertices in the order its triangles first use them. Nothing on screen changes
 *  (every triangle still joins the same three points); the data just becomes far more regular,
 *  which is what the filters and gzip need. Needs explode() first. */
function reorderVertices(bytes) {
  const {json, bin} = readGlb(bytes);
  const out = Buffer.from(bin);
  const views = json.bufferViews || [];
  const accUse = new Map();
  for (const m of json.meshes || []) for (const p of m.primitives || []) {
    for (const v of [...Object.values(p.attributes || {}), ...(p.targets || []).flatMap((t) => Object.values(t))]) accUse.set(v, (accUse.get(v) || 0) + 1);
  }
  const viewOf = (acc) => views[acc.bufferView];
  for (const m of json.meshes || []) for (const p of m.primitives || []) {
    if ((p.mode ?? 4) !== 4 || typeof p.indices !== 'number') continue;
    const vertexAccs = [...Object.values(p.attributes || {}), ...(p.targets || []).flatMap((t) => Object.values(t))];
    // Only when this primitive is the sole user of every vertex accessor it reads.
    if (vertexAccs.some((v) => accUse.get(v) !== 1)) continue;
    const ia = json.accessors[p.indices];
    if (ia.sparse || typeof ia.bufferView !== 'number' || ![5121, 5123, 5125].includes(ia.componentType)) continue;
    const count = json.accessors[p.attributes.POSITION].count;
    const isz = SIZES[ia.componentType];
    const ibv = viewOf(ia), ioff = (ibv.byteOffset || 0) + (ia.byteOffset || 0);
    const readI = (i) => (isz === 1 ? out[ioff + i] : isz === 2 ? out.readUInt16LE(ioff + i * 2) : out.readUInt32LE(ioff + i * 4));
    const writeI = (i, v) => (isz === 1 ? (out[ioff + i] = v) : isz === 2 ? out.writeUInt16LE(v, ioff + i * 2) : out.writeUInt32LE(v, ioff + i * 4));
    const remap = new Int32Array(count).fill(-1);
    let next = 0;
    for (let i = 0; i < ia.count; i++) { const v = readI(i); if (v < count && remap[v] < 0) remap[v] = next++; }
    for (let v = 0; v < count; v++) if (remap[v] < 0) remap[v] = next++;
    for (let i = 0; i < ia.count; i++) { const v = readI(i); if (v < count) writeI(i, remap[v]); }
    for (const ai of vertexAccs) {
      const a = json.accessors[ai];
      if (typeof a.bufferView === 'number') {
        const bv = viewOf(a), size = SIZES[a.componentType] * COMPONENTS[a.type], stride = bv.byteStride || size;
        const base = (bv.byteOffset || 0) + (a.byteOffset || 0);
        const old = Buffer.from(out.subarray(base, base + stride * (a.count - 1) + size));
        for (let v = 0; v < a.count; v++) old.copy(out, base + remap[v] * stride, v * stride, v * stride + size);
      }
      if (a.sparse) {
        const sp = a.sparse, size = SIZES[a.componentType] * COMPONENTS[a.type];
        const ib = views[sp.indices.bufferView], vb = views[sp.values.bufferView];
        const io = (ib.byteOffset || 0) + (sp.indices.byteOffset || 0), vo = (vb.byteOffset || 0) + (sp.values.byteOffset || 0);
        const is = SIZES[sp.indices.componentType];
        const rd = (i) => (is === 1 ? out[io + i] : is === 2 ? out.readUInt16LE(io + i * 2) : out.readUInt32LE(io + i * 4));
        const pairs = [];
        for (let i = 0; i < sp.count; i++) pairs.push([remap[rd(i)], Buffer.from(out.subarray(vo + i * size, vo + (i + 1) * size))]);
        pairs.sort((x, y) => x[0] - y[0]);           // sparse indices must rise
        pairs.forEach(([v, val], i) => {
          if (is === 1) out[io + i] = v; else if (is === 2) out.writeUInt16LE(v, io + i * 2); else out.writeUInt32LE(v, io + i * 4);
          val.copy(out, vo + i * size);
        });
      }
    }
  }
  return writeGlb(json, out);
}

/** Keep only the face shapes in `keep` (by name: expr_<name> or <name>). */
function keepShapes(bytes, keep) {
  const {json, bin} = readGlb(bytes);
  const want = (name) => keep.has(String(name).replace(/^expr_/, ''));
  for (const m of json.meshes || []) {
    const names = m.extras?.targetNames;
    for (const p of m.primitives || []) {
      if (!p.targets?.length) continue;
      const pn = p.extras?.targetNames || names;
      if (!pn) continue;                            // shapes with no names: keep them all
      const idx = pn.map((n, i) => (want(n) ? i : -1)).filter((i) => i >= 0);
      p.targets = idx.map((i) => p.targets[i]);
      if (p.extras?.targetNames) p.extras.targetNames = idx.map((i) => pn[i]);
    }
    if (names) {
      const idx = names.map((n, i) => (want(n) ? i : -1)).filter((i) => i >= 0);
      m.extras.targetNames = idx.map((i) => names[i]);
      if (Array.isArray(m.weights)) m.weights = idx.map((i) => m.weights[i] ?? 0);
    }
  }
  return writeGlb(json, bin);
}

const SIZES = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4};
const COMPONENTS = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16};
const gzLen = (b) => gzipSync(b, {level: 9}).length;

function filterView(data, h) {
  if (h.f === 'd') {
    const s = h.s, n = Math.floor(data.length / s), d = Buffer.from(data), out = Buffer.alloc(data.length);
    for (let i = n * s - 1; i >= s; i--) d[i] = (data[i] - data[i - s]) & 255;
    for (let k = 0; k < s; k++) for (let i = 0; i < n; i++) out[k * n + i] = d[i * s + k];
    d.copy(out, n * s, n * s);
    return out;
  }
  if (h.f === 'w') {
    const n = data.length >> 1, out = Buffer.alloc(data.length);
    let hi = 0;
    for (let i = 0; i < n; i++) {
      const v = data.readUInt16LE(i * 2), code = (hi - v) & 0xffff;
      out[i] = code & 255; out[n + i] = code >> 8;
      if (v >= hi) hi = v + 1;
    }
    return out;
  }
  if (h.f === 'q') {
    const n = data.length >> 2, out = Buffer.alloc(n * 2);
    for (let i = 0; i < n; i++) {
      const v = Math.max(-32767, Math.min(32767, Math.round((data.readFloatLE(i * 4) / h.k) * 32767))) & 0xffff;
      out[i] = v & 255; out[n + i] = v >> 8;
    }
    return out;
  }
  throw new Error(h.f);
}

const INT = {5120: [1, true], 5121: [1, false], 5122: [2, true], 5123: [2, false]};
/** The 'p' filter (see next/js/hero-models.js): predict each vertex from its first triangle. */
function predict(data, h, indices) {
  const [size, signed] = INT[h.ct], n = h.n, count = h.c, el = n * size, ib = h.ib;
  const triCount = Math.floor(indices.length / ib / 3);
  const idx = (k) => (ib === 1 ? indices[k] : ib === 2 ? indices.readUInt16LE(k * 2) : indices.readUInt32LE(k * 4));
  const mask = size === 1 ? 0xff : 0xffff;
  const get = (v, c) => (size === 1 ? data[v * el + c] : data.readUInt16LE(v * el + c * 2));
  const sgn = (x) => (signed ? (size === 1 ? (x << 24) >> 24 : (x << 16) >> 16) : x);
  const out = Buffer.alloc(count * el);
  const put = (v, c, x) => { x &= mask; if (size === 1) out[c * count + v] = x; else { out[(c * 2) * count + v] = x & 255; out[(c * 2 + 1) * count + v] = x >> 8; } };
  let next = 0;
  const take = (v, pred) => { for (let c = 0; c < n; c++) put(v, c, get(v, c) - pred(c)); next = v + 1; };
  for (let t = 0; t < triCount; t++) {
    const a = idx(t * 3), b = idx(t * 3 + 1), c = idx(t * 3 + 2);
    if (a === next) take(a, (k) => (a > 0 ? get(a - 1, k) : 0));
    if (b === next) take(b, (k) => get(a, k));
    if (c === next) take(c, (k) => (sgn(get(a, k)) + sgn(get(b, k))) >> 1);
  }
  for (let v = next; v < count; v++) take(v, (k) => (v > 0 ? get(v - 1, k) : 0));
  return out;
}

/** Store each buffer view in the form that compresses best (see next/js/hero-models.js). */
export function encode(bytes) {
  const {json, bin} = readGlb(bytes);
  const use = new Map();                             // bufferView -> {kinds, size}
  const mark = (accIndex, kind) => {
    const a = json.accessors?.[accIndex];
    if (!a) return;
    const views = [];
    if (typeof a.bufferView === 'number') views.push([a.bufferView, SIZES[a.componentType] * COMPONENTS[a.type], a.componentType]);
    if (a.sparse) views.push([a.sparse.indices.bufferView, 0, -1], [a.sparse.values.bufferView, 0, -1]);
    for (const [v, size, ct] of views) {
      const u = use.get(v) || {kinds: new Set(), sizes: new Set(), types: new Set()};
      u.kinds.add(kind); u.sizes.add(size); u.types.add(ct);
      use.set(v, u);
    }
  };
  const triangles = new Map();                       // vertex view -> its primitive's index view
  for (const m of json.meshes || []) for (const p of m.primitives || []) {
    if ((p.mode ?? 4) === 4 && typeof p.indices === 'number') {
      const ia = json.accessors[p.indices];
      if (typeof ia.bufferView === 'number' && !ia.sparse && !ia.byteOffset) {
        for (const v of Object.values(p.attributes || {})) {
          const a = json.accessors[v];
          if (typeof a.bufferView === 'number' && INT[a.componentType] && !a.byteOffset && !(json.bufferViews[a.bufferView].byteStride > SIZES[a.componentType] * COMPONENTS[a.type])) {
            triangles.set(a.bufferView, {i: ia.bufferView, ib: SIZES[ia.componentType], ct: a.componentType, n: COMPONENTS[a.type], c: a.count, plain: !json.bufferViews[ia.bufferView].byteStride});
          }
        }
      }
    }
    for (const v of Object.values(p.attributes || {})) mark(v, 'vertex');
    if (typeof p.indices === 'number') mark(p.indices, json.accessors[p.indices].componentType === 5123 && (p.mode ?? 4) === 4 ? 'index16' : 'other');
    for (const t of p.targets || []) for (const v of Object.values(t)) mark(v, 'shape');
  }
  for (const s of json.skins || []) mark(s.inverseBindMatrices, 'other');
  for (const a of json.animations || []) for (const s of a.samplers) { mark(s.input, 'other'); mark(s.output, 'other'); }
  const predicted = new Map();
  const original = (i) => { const bv = json.bufferViews[i]; return bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength); };
  const chunks = [];
  let length = 0;
  (json.bufferViews || []).forEach((bv, i) => {
    const data = bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
    const u = use.get(i);
    let h = null;
    if (u && u.kinds.size === 1 && !u.sizes.has(0)) {
      const kind = [...u.kinds][0];
      const stride = bv.byteStride || (u.sizes.size === 1 ? [...u.sizes][0] : 0);
      if (kind === 'shape' && u.types.size === 1 && u.types.has(5126) && data.length % 4 === 0) {
        let k = 0;
        for (let j = 0; j < data.length; j += 4) k = Math.max(k, Math.abs(data.readFloatLE(j)));
        if (k > 0 && Number.isFinite(k)) h = {f: 'q', k};
      } else if (kind === 'index16' && !bv.byteStride && data.length % 2 === 0) {
        h = {f: 'w'};
      } else if ((kind === 'vertex' || kind === 'other') && stride > 0) {
        h = {f: 'd', s: stride};
      }
      // Keep a filter only where it pays.
      if (h && h.f !== 'q' && gzLen(filterView(data, h)) >= gzLen(data)) h = null;
      // Integer vertex data: try predicting it from its triangles.
      const tri = triangles.get(i);
      if (kind === 'vertex' && tri && data.length === tri.c * tri.n * INT[tri.ct][0]) {
        const ph = {f: 'p', i: tri.i, ib: tri.ib, ct: tri.ct, n: tri.n, c: tri.c};
        const pd = predict(data, ph, original(tri.i));
        if (gzLen(pd) < (h ? gzLen(filterView(data, h)) : gzLen(data))) { h = ph; predicted.set(i, pd); }
      }
    }
    const stored = h?.f === 'p' ? predicted.get(i) : h ? filterView(data, h) : data;
    const align = (8 - (length % 8)) % 8;
    if (align) { chunks.push(Buffer.alloc(align)); length += align; }
    bv.byteOffset = length;
    bv.byteLength = stored.length;
    if (h) bv.extras = {...(bv.extras || {}), hero: h};
    chunks.push(stored); length += stored.length;
  });
  json.extras = {...(json.extras || {}), heroCodec: 1};
  const out = Buffer.concat(chunks);
  if (json.buffers?.length) json.buffers = [{...json.buffers[0], byteLength: out.length}];
  return writeGlb(json, out);
}

/** True when `decoded` is `plain` except for face shapes, which may differ by their stated error. */
function sameModel(plain, decoded) {
  const a = readGlb(plain), b = readGlb(Buffer.from(decoded));
  if (a.json.bufferViews?.length !== b.json.bufferViews?.length) return false;
  const shapeViews = new Set();
  for (const m of a.json.meshes || []) for (const p of m.primitives || []) for (const t of p.targets || []) for (const v of Object.values(t)) {
    const acc = a.json.accessors[v]; if (typeof acc.bufferView === 'number') shapeViews.add(acc.bufferView);
  }
  for (let i = 0; i < (a.json.bufferViews || []).length; i++) {
    const va = a.json.bufferViews[i], vb = b.json.bufferViews[i];
    const da = a.bin.subarray(va.byteOffset || 0, (va.byteOffset || 0) + va.byteLength);
    const db = b.bin.subarray(vb.byteOffset || 0, (vb.byteOffset || 0) + vb.byteLength);
    if (da.length !== db.length) return false;
    if (shapeViews.has(i)) {
      let k = 0;
      for (let j = 0; j < da.length; j += 4) k = Math.max(k, Math.abs(da.readFloatLE(j)));
      for (let j = 0; j < da.length; j += 4) if (Math.abs(da.readFloatLE(j) - db.readFloatLE(j)) > k / 65000 + 1e-9) return false;
    } else if (Buffer.compare(da, db) !== 0) return false;
  }
  return true;
}

async function build() {
  mkdirSync(OUT, {recursive: true});
  const manifest = {clips: HERO_CLIPS, codec: codecKey(), files: {}};
  let before = 0, after = 0;
  for (const [url, shapes] of await heroModels()) {
    // Sources may be packed (EXT_meshopt_compression); the hero copy is made from the plain model.
    const packed = readFileSync(join(NEXT, url));
    const {decodeSlopAvatarGlb} = await import(pathToFileURL(join(NEXT, 'vendor', 'slop-avatar-sdk.js')).href);
    const src = Buffer.from(decodeSlopAvatarGlb(new Uint8Array(packed)));
    const slimmed = slim(keepShapes(reorderVertices(explode(src)), shapes));
    const gz = gzipSync(encode(slimmed), {level: 9, memLevel: 9});
    if (!sameModel(slimmed, decodeHeroGlb(new Uint8Array(gunzipSync(gz))))) throw new Error(`round trip failed for ${url}`);
    const copy = heroCopyOf(url);
    writeFileSync(join(NEXT, copy), gz);
    manifest.files[url] = {copy, source: sha(packed), shapes: [...shapes].sort(), bytes: gz.length};
    before += packed.length; after += gz.length;
    console.log(`${copy}  ${(src.length / 1024).toFixed(0)} KB -> ${(gz.length / 1024).toFixed(0)} KB`);
  }
  writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`all: ${(before / 1e6).toFixed(2)} MB -> ${(after / 1e6).toFixed(2)} MB`);
}

/** Missing or stale copies, as messages. Shared with the test. */
export async function staleCopies() {
  const manifest = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : {files: {}};
  const out = [];
  if (JSON.stringify(manifest.clips) !== JSON.stringify(HERO_CLIPS)) out.push('the clip list changed');
  if (manifest.codec !== codecKey()) out.push('the codec changed');
  for (const [url, shapes] of await heroModels()) {
    const m = manifest.files?.[url];
    if (!m || !existsSync(join(NEXT, m.copy))) out.push(`${url} has no copy`);
    else if (JSON.stringify(m.shapes) !== JSON.stringify([...shapes].sort())) out.push(`${url} needs other face shapes`);
    else if (m.source !== sha(readFileSync(join(NEXT, url)))) out.push(`${url} changed since its copy was made`);
  }
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) {
    const stale = await staleCopies();
    if (stale.length) { console.error(`Stale hero models: ${stale.join('; ')}. Run: node tools/hero-glb.mjs`); process.exit(1); }
    console.log('Hero models are current.');
  } else await build();
}
