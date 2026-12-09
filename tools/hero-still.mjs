// Renders the hero's stills: the first frame of each line-up, straight from the live scene.
//
//   node tools/hero-still.mjs            write next/assets/hero/cast-<line-up>-<layer>.webp and stills.json
//   node tools/hero-still.mjs --check    exit 1 if the stills are older than what they show
//
// The homepage shows these under the canvas while the live cast loads, and keeps them if it
// never does, so they must be the real characters exactly as stage.js draws them. Each still
// is in layers (stillLayer in js/cast.js): the floor glow, at a quarter of the size (it is a
// soft blur), and one layer per character with only that character and its shadow, so the
// live cast can take over from them one at a time. Run this
// after changing a character or a line-up (next/js/cast.js), the stage (next/js/stage.js),
// the avatar kit (next/vendor/slop-avatar-sdk.js) or a model file. Needs Google Chrome
// (CHROME_PATH to point at another build). test/hero-still.test.mjs fails while they are stale.
import {execFile, spawn} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {deflateSync} from 'node:zlib';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const NEXT = join(ROOT, 'next');
const OUT = join(NEXT, 'assets', 'hero');
const MANIFEST = join(OUT, 'stills.json');
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** What a still depends on, as one hash per line-up. Shared with the test. */
export async function stillKeys() {
  const {CAST, GLB_BASE, LINEUPS, loadOrder, stillLayer} = await import(pathToFileURL(join(NEXT, 'js', 'cast.js')).href);
  const {heroCopyUrl} = await import(pathToFileURL(join(NEXT, 'js', 'hero-models.js')).href);
  const {resolveSlopAvatarGlbSlots} = await import(pathToFileURL(join(NEXT, 'vendor', 'slop-avatar-sdk.js')).href);
  const sha = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');
  const code = [join(NEXT, 'js', 'stage.js'), join(NEXT, 'js', 'hero-models.js'), join(NEXT, 'vendor', 'slop-avatar-sdk.js')].map(sha);
  const keys = {};
  for (const [name, lineup] of Object.entries(LINEUPS)) {
    const cast = lineup.cast.map((id) => CAST.find((c) => c.id === id));
    if (cast.some((c) => !c)) throw new Error(`Line-up "${name}" names a character that is not in CAST`);
    const models = cast.flatMap((c) => Object.values(resolveSlopAvatarGlbSlots(c, {glbBaseUrl: GLB_BASE, fullBody: true})).filter(Boolean));
    const hash = createHash('sha256').update(JSON.stringify({cast, stage: lineup.stage, still: lineup.still, order: loadOrder(cast.length), code}));
    for (const url of [...new Set(models)].sort()) {
      // The page draws the hero's copy of a model where there is one (js/hero-models.js).
      const copy = heroCopyUrl(url);
      hash.update(url).update(sha(join(NEXT, url))).update(copy && existsSync(join(NEXT, copy)) ? sha(join(NEXT, copy)) : '-');
    }
    keys[name] = hash.digest('hex').slice(0, 20);
  }
  return {keys, LINEUPS, loadOrder, stillLayer};
}

const freePort = () => new Promise((ok, fail) => {
  const s = createServer();
  s.once('error', fail);
  s.listen(0, '127.0.0.1', () => { const {port} = s.address(); s.close(() => ok(port)); });
});

async function openChrome() {
  const profile = mkdtempSync(join(tmpdir(), 'hero-still-'));
  const gpu = process.platform === 'darwin' ? ['--use-angle=metal'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check',
    '--mute-audio', '--ignore-gpu-blocklist', '--enable-webgl', ...gpu, `--user-data-dir=${profile}`, 'about:blank'], {stdio: 'ignore'});
  const portFile = join(profile, 'DevToolsActivePort');
  const readPort = () => (existsSync(portFile) ? readFileSync(portFile, 'utf8').split('\n')[0].trim() : '');
  for (let i = 0; i < 300 && !/^\d+$/.test(readPort()); i++) await sleep(100);
  const port = readPort();
  if (!/^\d+$/.test(port)) { proc.kill('SIGKILL'); throw new Error(`Chrome did not start (${CHROME})`); }
  let page;
  for (let i = 0; i < 50 && !page; i++) {
    page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
    if (!page) await sleep(100);
  }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = () => fail(new Error('Could not reach Chrome')); });
  let id = 0;
  const waiting = new Map();
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    const w = waiting.get(msg.id);
    if (!w) return;
    waiting.delete(msg.id);
    if (msg.error) w.fail(new Error(msg.error.message)); else w.ok(msg.result);
  };
  const send = (method, params = {}) => new Promise((ok, fail) => { waiting.set(++id, {ok, fail}); ws.send(JSON.stringify({id, method, params})); });
  const run = async (expression) => {
    const r = await send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true});
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  return {send, run, close: () => { try { ws.close(); } catch { /* closing anyway */ } proc.kill('SIGKILL'); }};
}

// Before any page script: no intro, and animation frames never fire, so every character stays
// on the first frame of its idle (the frame the live scene opens on) until we draw it.
const HOLD = `try { sessionStorage.setItem('slop.intro', '1'); } catch {}
window.requestAnimationFrame = () => 0; window.cancelAnimationFrame = () => {};`;

// Supersampling: each still is drawn at SS times its size, in SS x SS tiles through the hero's own
// camera (setViewOffset, so the picture is exactly the live one), and brought down with a
// Lanczos-3 filter. Edges come out smooth whatever the GPU's own antialiasing does.
const SS = 3;

// Runs in the page. Returns the still as straight (not premultiplied) RGBA, base64.
// - The tiles are read back premultiplied (what WebGL holds) and filtered premultiplied, so a
//   half-covered edge pixel keeps the colour of what covers it: no dark fringe.
// - Fully transparent pixels then take the colour of their nearest visible neighbours ("edge
//   bleed"), so neither the WebP encoder nor the browser's scaling can pull black into an edge.
// `show` picks what is drawn: 'glow' (the floor glow alone), 'all' (the whole scene, to compare
// the layers against), or {k, i}: layer k, character i. A character's layer is what the live
// canvas draws for it the moment it takes over (stage.js), in two passes laid one over the other:
//   A  the character, with the shadows every other character throws on it (they cast, but draw
//      nothing and hide nothing);
//   B  its own shadow on the floor, hidden where a character still waiting (one further back,
//      whose layer is under this one) stands in front of it, as stage.js's hold() does live,
//      and left out where a character in front of it already shades the floor.
const draw = (width, height, show, ss = SS) => `(() => {
  const {renderer, scene, camera, actors, glow, floor, order, hold} = window.__hero;
  const show = ${JSON.stringify(show)};
  const mats = (o) => (Array.isArray(o.material) ? o.material : [o.material]).filter(Boolean);
  actors.forEach((a) => hold(a, false));                 // everyone as built
  // how: 'on' as built; 'off' not there; 'caster' casts a shadow, nothing else; 'shape' hides what
  // is behind it, nothing else; 'shadow' its shadow and the hole its body makes, no colour.
  const set = (a, how) => {
    a.group.visible = how !== 'off';
    a.group.traverse((o) => {
      if (!o.isMesh) return;
      if (!o.userData.stillDepth) o.userData.stillDepth = mats(o).map((m) => m.depthWrite);
      o.castShadow = how === 'shape' ? false : o.userData.heroCast;
      mats(o).forEach((m, j) => { m.colorWrite = how === 'on'; m.depthWrite = how === 'caster' ? false : o.userData.stillDepth[j]; });
    });
  };
  const W = ${width}, H = ${height}, SS = ${ss}, BW = W * SS, BH = H * SS;
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  camera.zoom = 1;
  renderer.setClearColor(0x000000, 0);
  const gl = renderer.getContext();
  const tile = new Uint8Array(W * H * 4);
  const capture = () => {
    const big = new Uint8Array(BW * BH * 4);
    for (let ty = 0; ty < SS; ty++) {
      for (let tx = 0; tx < SS; tx++) {
        camera.setViewOffset(BW, BH, tx * W, ty * H, W, H);
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
        gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, tile);
        for (let y = 0; y < H; y++) {           // WebGL rows run bottom-up
          const src = (H - 1 - y) * W * 4;
          big.set(tile.subarray(src, src + W * 4), ((ty * H + y) * BW + tx * W) * 4);
        }
      }
    }
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    return big;
  };
  let big;
  if (show === 'all' || show === 'glow') {
    actors.forEach((a) => set(a, show === 'all' ? 'on' : 'off'));
    floor.visible = show === 'all';
    glow.visible = true;
    big = capture();
  } else {
    glow.visible = false;
    const rank = (j) => order.indexOf(j);
    actors.forEach((a, j) => set(a, j === show.i ? 'on' : 'caster'));
    floor.visible = false;
    const A = capture();
    // B is the floor shadow this character adds to those of the ones in front (already in the
    // layers above, or live in the canvas): with them as casters, minus what they shade alone.
    // One shadow map shades a spot once however many characters cover it, so two layers must
    // never both darken the same spot.
    floor.visible = true;
    actors.forEach((a, j) => set(a, j === show.i ? 'shadow' : rank(j) < show.k ? 'caster' : 'shape'));
    const B = capture();
    if (show.k > 0) {
      actors.forEach((a, j) => set(a, j === show.i ? 'shape' : rank(j) < show.k ? 'caster' : 'shape'));
      const F = capture();
      for (let o = 0; o < B.length; o += 4) B[o + 3] = Math.max(0, B[o + 3] - F[o + 3]);
    }
    big = A;                                     // A over B, both premultiplied (B is black)
    for (let o = 0; o < big.length; o += 4) {
      const t = 255 - A[o + 3];
      if (!t) continue;
      big[o + 3] = A[o + 3] + Math.round(B[o + 3] * t / 255);
    }
  }
  // Back as the page left it: every character as built, the floor on, the glow off.
  actors.forEach((a) => set(a, 'on'));
  floor.visible = true; glow.visible = false;

  // Lanczos-3 at scale 1/SS (SS odd): output pixel i is centred on input pixel SS*i + (SS-1)/2,
  // and input pixel j steps from it weigh L(j / SS).
  const sinc = (x) => (x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x));
  const taps = [];
  let sum = 0;
  for (let j = -3 * SS + 1; j < 3 * SS; j++) {
    const w = sinc(j / SS) * sinc(j / SS / 3);
    taps.push([j, w]); sum += w;
  }
  for (const t of taps) t[1] /= sum;
  const c0 = (SS - 1) / 2;   // SS = 1: every tap but the middle one weighs 0, a plain copy
  // Horizontal pass: BW -> W, every input row.
  const mid = new Float32Array(W * BH * 4);
  for (let y = 0; y < BH; y++) {
    for (let x = 0; x < W; x++) {
      const cx = x * SS + c0;
      let r = 0, g = 0, b = 0, a = 0;
      for (const [k, w] of taps) {
        const sx = Math.min(BW - 1, Math.max(0, cx + k));
        const o = (y * BW + sx) * 4;
        r += big[o] * w; g += big[o + 1] * w; b += big[o + 2] * w; a += big[o + 3] * w;
      }
      const o = (y * W + x) * 4;
      mid[o] = r; mid[o + 1] = g; mid[o + 2] = b; mid[o + 3] = a;
    }
  }
  // Vertical pass: BH -> H, then back to straight alpha.
  const out = new Uint8Array(W * H * 4);
  const clear = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    const cy = y * SS + c0;
    for (let x = 0; x < W; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (const [k, w] of taps) {
        const sy = Math.min(BH - 1, Math.max(0, cy + k));
        const o = (sy * W + x) * 4;
        r += mid[o] * w; g += mid[o + 1] * w; b += mid[o + 2] * w; a += mid[o + 3] * w;
      }
      a = Math.min(255, Math.max(0, a));
      const A = Math.round(a);
      const o = (y * W + x) * 4;
      if (A === 0) { clear[y * W + x] = 1; continue; }
      const k = 255 / a;
      out[o] = Math.min(255, Math.max(0, Math.round(Math.min(r, a) * k)));
      out[o + 1] = Math.min(255, Math.max(0, Math.round(Math.min(g, a) * k)));
      out[o + 2] = Math.min(255, Math.max(0, Math.round(Math.min(b, a) * k)));
      out[o + 3] = A;
    }
  }
  // Edge bleed: each pass gives still-empty pixels the mean colour of their filled neighbours.
  for (let pass = 0; pass < 12; pass++) {
    const fill = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (clear[i] !== 1) continue;
      let r = 0, g = 0, b = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if ((dx || dy) && nx >= 0 && ny >= 0 && nx < W && ny < H && clear[ny * W + nx] !== 1) {
          const o = (ny * W + nx) * 4; r += out[o]; g += out[o + 1]; b += out[o + 2]; n++;
        }
      }
      if (n) fill.push(i, Math.round(r / n), Math.round(g / n), Math.round(b / n));
    }
    if (!fill.length) break;
    for (let j = 0; j < fill.length; j += 4) {
      const o = fill[j] * 4;
      out[o] = fill[j + 1]; out[o + 1] = fill[j + 2]; out[o + 2] = fill[j + 3];
      clear[fill[j]] = 2;
    }
  }
  let s = '';
  for (let i = 0; i < out.length; i += 0x8000) s += String.fromCharCode.apply(null, out.subarray(i, i + 0x8000));
  return btoa(s);
})()`;

/** A PNG (8-bit RGBA, straight alpha) from raw pixels, with no dependency. */
function png(width, height, rgba) {
  const crcTable = Array.from({length: 256}, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => {
    const head = Buffer.alloc(8); head.writeUInt32BE(data.length, 0); head.write(type, 4, 'latin1');
    const tail = Buffer.alloc(4); tail.writeUInt32BE(crc(Buffer.concat([head.subarray(4), data])), 0);
    return Buffer.concat([head, data, tail]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, {level: 9})), chunk('IEND', Buffer.alloc(0))]);
}

// WebP with lossless alpha: the colour is lossy (it is behind a smooth, bled edge, so the loss
// never shows at the outline), the cut-out itself is exact. -exact keeps the bled colour under
// transparent pixels. Needs cwebp (libwebp: `brew install webp`).
const CWEBP = process.env.CWEBP ?? 'cwebp';
async function webp(pngFile, outFile, quality) {
  await promisify(execFile)(CWEBP, ['-quiet', '-mt', '-m', '6', '-q', String(quality), '-alpha_q', '100', '-alpha_filter', 'best',
    '-exact', '-sharp_yuv', '-metadata', 'none', pngFile, '-o', outFile]);
  return readFileSync(outFile);
}
const VIEWPORTS = {phone: [390, 844], fold: [768, 884], wide: [1440, 900]};
// Bytes for all the layers of a still together (the cut-outs are lossless, so most of a layer is
// its outline). The phone's is the first paint on a phone, so it is the smallest; the wide one
// is for computers. test/hero-still.test.mjs holds these.
export const BUDGETS = {phone: 120_000, fold: 200_000, wide: 300_000};
const QUALITIES = [92, 88, 84, 80, 76, 72, 68, 64, 60];

async function render() {
  const {keys, LINEUPS, loadOrder, stillLayer} = await stillKeys();
  const port = await freePort();
  const server = spawn(process.execPath, [join(NEXT, 'serve.mjs')], {env: {...process.env, PORT: String(port)}, stdio: 'ignore'});
  const chrome = await openChrome();
  const manifest = {};
  const failures = [];
  try {
    await chrome.send('Page.enable');
    await chrome.send('Runtime.enable');
    await chrome.send('Page.addScriptToEvaluateOnNewDocument', {source: HOLD});
    mkdirSync(OUT, {recursive: true});
    for (const [name, lineup] of Object.entries(LINEUPS)) {
      // A window each line-up is used at (LINEUP_MEDIA in js/cast.js).
      const [vw, vh] = VIEWPORTS[name] || [1440, 900];
      await chrome.send('Emulation.setDeviceMetricsOverride', {width: vw, height: vh, deviceScaleFactor: 1, mobile: vw < 821});
      await chrome.send('Page.navigate', {url: `http://127.0.0.1:${port}/`});
      let ok = false;
      for (let i = 0; i < 600 && !ok; i++) {
        await sleep(100);
        ok = await chrome.run(`!!(window.__hero && window.__hero.lineup === ${JSON.stringify(name)} && window.__hero.actors && window.__hero.actors.every(Boolean) && window.__hero.texturesReady())`).catch(() => false);
      }
      if (!ok) throw new Error(`The ${name} line-up did not finish loading: ${await chrome.run('String(window.__hero && window.__hero.error)').catch(() => '?')}`);
      // Each character's materials are its own (a layer switches them off one by one).
      const shared = await chrome.run(`(() => { const seen = new Map(); let n = 0;
        window.__hero.actors.forEach((a, i) => a.group.traverse((o) => { if (!o.isMesh) return;
          for (const m of [].concat(o.material)) { if (seen.has(m) && seen.get(m) !== i) n++; seen.set(m, i); } }));
        return n; })()`);
      if (shared) throw new Error(`${name}: ${shared} materials are shared between characters`);
      const {width, height} = lineup.still;
      if (Math.abs(width / height - lineup.stage.fit) > 0.002) throw new Error(`${name}: still is ${width}x${height} but fit is ${lineup.stage.fit}`);
      const work = mkdtempSync(join(tmpdir(), 'hero-still-png-'));
      // Layer 0 is the first character to come alive (the middle one), and so on (js/cast.js).
      const layers = [['glow', 'glow', Math.round(width / 4), Math.round(height / 4), 1],
        ...loadOrder(lineup.cast.length).map((i, k) => [String(k), {k, i}, width, height, SS])];
      if (process.env.HERO_STILL_KEEP_PNG) layers.push(['all', 'all', width, height, SS]);
      for (const [layer, show, w, h, ss] of layers) {
        const rgba = Buffer.from(await chrome.run(draw(w, h, show, ss)), 'base64');
        writeFileSync(join(work, `${layer}.png`), png(w, h, rgba));
        if (process.env.HERO_STILL_KEEP_PNG) writeFileSync(join(process.env.HERO_STILL_KEEP_PNG, `${name}-${layer}.png`), readFileSync(join(work, `${layer}.png`)));
      }
      // The best quality at which every layer together fits the budget.
      const files = layers.filter(([layer]) => layer !== 'all').map(([layer]) => layer);
      // Size only grows with quality, so a binary search over QUALITIES (best first) finds it.
      const tries = new Map();
      const attempt = async (quality) => {
        if (!tries.has(quality)) {
          const out = await Promise.all(files.map((layer) => webp(join(work, `${layer}.png`), join(work, `${layer}-${quality}.webp`), quality)));
          tries.set(quality, {out, total: out.reduce((sum, b) => sum + b.length, 0)});
        }
        return tries.get(quality);
      };
      let lo = 0, hi = QUALITIES.length - 1;
      if ((await attempt(QUALITIES[hi])).total > BUDGETS[name]) {
        failures.push(`the ${name} still is ${tries.get(QUALITIES[hi]).total} bytes even at quality ${QUALITIES[hi]} (budget ${BUDGETS[name]})`);
        continue;
      }
      while (lo < hi) {                          // the first (best) quality that fits
        const mid = (lo + hi) >> 1;
        if ((await attempt(QUALITIES[mid])).total <= BUDGETS[name]) hi = mid; else lo = mid + 1;
      }
      const quality = QUALITIES[lo];
      const {out, total} = await attempt(quality);
      const entry = {width, height, quality, bytes: total, cast: lineup.cast, key: keys[name], layers: {}};
      files.forEach((layer, j) => {
        const src = stillLayer(name, layer);
        writeFileSync(join(NEXT, src), out[j]);
        entry.layers[layer] = {src, bytes: out[j].length};
      });
      manifest[name] = entry;
      console.log(`${name}  ${width}x${height}  quality ${quality}  ${files.map((l, j) => `${l} ${(out[j].length / 1024).toFixed(1)}`).join(', ')}  = ${(total / 1024).toFixed(1)} KB`);
    }
    if (failures.length) throw new Error(`Nothing written: ${failures.join('; ')}`);
    writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
  } finally {
    chrome.close();
    server.kill('SIGKILL');
  }
}

async function check() {
  const {keys} = await stillKeys();
  const manifest = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : {};
  const stale = Object.keys(keys).filter((name) => manifest[name]?.key !== keys[name] || !Object.values(manifest[name].layers || {}).length ||
    Object.values(manifest[name].layers).some((l) => !existsSync(join(NEXT, l.src))));
  if (stale.length) { console.error(`Stale hero stills: ${stale.join(', ')}. Run: node tools/hero-still.mjs`); process.exit(1); }
  console.log('Hero stills are current.');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await (process.argv.includes('--check') ? check() : render());
}
