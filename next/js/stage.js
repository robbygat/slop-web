// The hero's live cast: one WebGL renderer, several real Slop characters.
//
// The page already shows a still of the same characters (the .hero-still layers in the stage,
// rendered from this very scene by tools/hero-still.mjs): the floor glow, and one picture per
// character. The live scene comes in one character at a time, the middle one first: each
// takes over from its own layer only once it has drawn, with every texture, the frame that
// layer shows. The middle one stands nearest the camera and the rest step back from it, so
// every live character is in front of every one still waiting, and the canvas (above the
// layers) never draws one over a character that should hide it. If anything fails (no WebGL,
// a model that will not download, a lost context) the still simply stays. There is no
// stand-in body anywhere in this file, and there must never be one: a character is either
// the real one or the still of the real one.
import {GLB_BASE, loadOrder} from './cast.js';
import {fetchHeroModel} from './hero-models.js';

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
/** Let input and painting run before the next piece of work. */
const breathe = () => (globalThis.scheduler?.yield ? globalThis.scheduler.yield() : pause(0));

// One download per file, shared by every character that wears it; three tries each.
const downloads = new Map();
function fetchGlb(url) {
  if (!downloads.has(url)) {
    downloads.set(url, (async () => {
      let failure;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          // The hero's small copy of the model when there is one (js/hero-models.js).
          const bytes = await fetchHeroModel(url, async (original) => {
            const response = await fetch(original);
            if (!response.ok) throw new Error(`HTTP ${response.status} for ${original}`);
            return new Uint8Array(await response.arrayBuffer());
          });
          if (bytes.byteLength < 20) throw new Error(`Empty file ${url}`);
          return bytes;
        } catch (error) {
          failure = error;
          await pause(700 * (attempt + 1) * (attempt + 1));
        }
      }
      downloads.delete(url);
      throw failure;
    })());
  }
  return downloads.get(url);
}

/**
 * Build the line-up in `container`. Resolves to a handle at once; `handle.ready` resolves to
 * true when the live scene has taken over from the still, false when the still stays.
 *
 * `fit` is the stage's width / height at which the cast exactly fills the width at zoom 1
 * (the still has this aspect); narrower stages zoom out, wider ones may zoom in up to `zoomMax`.
 * The camera never moves closer or further, so the still and the live frame are the same
 * picture at every size.
 */
export function mountLineup(container, cast, {
  spacing = 0.9, depth = 0.35, fov = 22, distance = 5.5, cameraY = 0.98, lookY = 0.92,
  fit = 2.06, zoomMax = 1, parallax = 0.45, forward = 0, shadowPad = 5, shadowMapSize = 2048,
  emoteEvery = [8, 14], firstEmote = 'wave', emotes: slotEmotes, look = true,
} = {}) {
  const THREE = window.THREE;
  const n = cast.length;
  const actors = new Array(n).fill(null);
  const live = new Array(n).fill(false);     // which characters have taken over from their layer
  const order = loadOrder(n);
  const handle = {actors, liveActors: live, order, cast: cast.map((c) => c.id), scene: null, camera: null, renderer: null, live: false, ready: null, error: null};
  if (!THREE?.WebGLRenderer) { handle.ready = Promise.resolve(false); return handle; }

  // Ask for the drawing context ourselves: where there is none, the still stays and nothing is logged.
  let renderer;
  try {
    const canvas = document.createElement('canvas');
    const attrs = {alpha: true, antialias: true, depth: true, stencil: true, premultipliedAlpha: true, powerPreference: 'high-performance'};
    const context = canvas.getContext('webgl2', attrs) || canvas.getContext('webgl', attrs);
    if (!context) throw new Error('No WebGL');
    renderer = new THREE.WebGLRenderer({canvas, context, ...attrs});
  } catch (error) {
    handle.error = error;
    handle.ready = Promise.resolve(false);
    return handle;
  }
  if ('outputEncoding' in renderer && THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const rimBlue = new THREE.Color('#61a6e4');
  if (!(THREE.ColorManagement && THREE.ColorManagement.enabled) && rimBlue.convertSRGBToLinear) rimBlue.convertSRGBToLinear();
  /** Run an actor's clock forward by `sec` with a seeded random, so it lands on the same frame every time. */
  function settle(actor, sec) {
    // Blinks are timed from the real random number at load, so keep them out of the frame the
    // still shows: none while settling, the first one a moment after the character comes alive.
    actor.holdBlink?.(sec + 0.8 + (sec % 1));
    if (!sec) { actor.update(0); return; }
    const random = Math.random;
    let seed = 0x2f6b1a + Math.round(sec * 1000);
    Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    try { for (let t = 0; t < sec - 1e-6; t += 0.05) actor.update(Math.min(0.05, sec - t)); }
    finally { Math.random = random; }
  }
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 60);
  Object.assign(handle, {scene, camera, renderer});

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({opacity: 0.38}));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  handle.floor = floor;

  // Every slot has its place before anything loads, so the line-up never reflows.
  // A group, not a row: the ends stand further back and turn in, and the middle one steps
  // `forward` towards the camera, so neighbours overlap a little at different depths.
  const slots = cast.map((_, i) => {
    const t = n === 1 ? 0 : i / (n - 1) - 0.5;          // -0.5 .. 0.5
    const centre = Math.max(0, 1 - Math.abs(t) * (n - 1)); // 1 for the middle slot, 0 from its neighbours out
    return {x: t * spacing * (n - 1), z: -Math.abs(t) * depth * 2 + 0.15 + centre * forward, yaw: -t * 0.55};
  });
  // Each character starts at its own point in the idle, so nobody breathes or shifts in step.
  // The offsets are fixed and the clock is stepped with a seeded random, so the first frame is
  // the same every time (the still is made from it).
  const IDLE_OFFSETS = [0, 1.3, 2.6, 0.65, 1.95, 3.25];
  const emotesOf = (i) => (Array.isArray(slotEmotes?.[i]) ? slotEmotes[i] : []);
  // One emote at a time across the whole cast, never the same move or the same character twice
  // in a row, with a quiet gap between them.
  let emoteTimer = 2.5, lastEmote = null, lastSlot = -1, queuedSlot = -1, queuedName = null;
  const busy = new Array(n).fill(0);         // seconds left in the emote a character is playing

  let w = 0, h = 0;
  function resize() {
    const r = container.getBoundingClientRect();
    if (!r.width || !r.height || (r.width === w && r.height === h)) return;
    w = r.width; h = r.height;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.zoom = Math.min(zoomMax, camera.aspect / fit);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(container);
  resize();

  let px = 0, py = 0, sx = 0, sy = 0;
  // Where the cast looks: the mouse while it moves; on a touch screen the last touch, for two
  // seconds. Otherwise now and then one of them glances at the visitor.
  let gazeX = 0, gazeY = 0, lookUntil = 0, lookFromInput = false;
  addEventListener('pointermove', (e) => {
    px = (e.clientX / innerWidth - 0.5) * 2;
    py = (e.clientY / innerHeight - 0.5) * 2;
    if (e.pointerType === 'mouse') { gazeX = px; gazeY = py; lookUntil = performance.now() + 2500; lookFromInput = true; }
  }, {passive: true});
  addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    gazeX = (e.clientX / innerWidth - 0.5) * 2;
    gazeY = (e.clientY / innerHeight - 0.5) * 2;
    lookUntil = performance.now() + 2000; lookFromInput = true;
  }, {passive: true});

  function aim() {
    camera.position.set(sx * parallax, cameraY - sy * 0.12, distance);
    camera.lookAt(sx * 0.1, lookY, 0);
  }
  aim();

  let visible = true, running = false, last = 0, lost = false, disposed = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }, {rootMargin: '120px'}).observe(container);
  document.addEventListener('visibilitychange', kick);

  function frame(now) {
    if (!visible || document.hidden || lost || disposed || !handle.live) { running = false; return; }
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    // The camera holds still until the whole cast is live: the layers still showing were drawn
    // from this exact camera. Then it eases from there towards the pointer.
    const all = live.every(Boolean);
    if (all) {
      sx += (px - sx) * Math.min(1, dt * 2.5);
      sy += (py - sy) * Math.min(1, dt * 2.5);
    }
    aim();
    emoteTimer -= dt;
    if (emoteTimer <= 0 && queuedSlot >= 0 && !live[queuedSlot]) emoteTimer = 0.5; // not here yet
    else if (emoteTimer <= 0) {
      let slot = queuedSlot, name = queuedName;
      queuedSlot = -1; queuedName = null;
      if (slot < 0) {
        const choices = [];
        for (let i = 0; i < n; i++) {
          if (i === lastSlot || !live[i]) continue;
          for (const e of emotesOf(i)) if (e !== lastEmote) choices.push([i, e]);
        }
        [slot, name] = choices[(Math.random() * choices.length) | 0] || [-1, null];
      }
      if (slot >= 0 && name) {
        actors[slot].setAction(name, {fadeSec: 0.35});
        busy[slot] = 3.2;
        lastSlot = slot; lastEmote = name;
      }
      emoteTimer = emoteEvery[0] + Math.random() * (emoteEvery[1] - emoteEvery[0]);
    }
    for (let i = 0; i < n; i++) {
      busy[i] = Math.max(0, busy[i] - dt);
      if (live[i]) actors[i].update(dt);       // one still waiting holds the pose its layer shows
    }
    if (look) gaze(now, dt);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  // Gaze: eyes first and fast, the head late and slow, each character with its own delay and
  // strength. Applied on top of whatever the body is doing (the kit restores the pose before
  // every update), never during an emote.
  const gazeState = cast.map((_, i) => ({yaw: 0, pitch: 0, eyeYaw: 0, eyePitch: 0, gain: 0.7 + ((i * 37) % 30) / 100, delay: ((i * 53) % 25) / 100}));
  let glanceSlot = -1, glanceUntil = 0, nextGlance = 4;
  const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(0, 0, 0, 'YXZ');
  const invQ = new THREE.Quaternion();
  const DEG = Math.PI / 180;
  function turn(bone, pitch, yaw) {
    if (!bone) return;
    tmpE.set(pitch, yaw, 0, 'YXZ');
    bone.quaternion.premultiply(tmpQ.setFromEuler(tmpE));
  }
  function gaze(now, dt) {
    const t = now / 1000;
    const fromInput = lookFromInput && now < lookUntil;
    if (!fromInput) {
      lookFromInput = false;
      nextGlance -= dt;
      if (glanceSlot >= 0 && t > glanceUntil) { glanceSlot = -1; nextGlance = 4 + Math.random() * 5; }
      if (glanceSlot < 0 && nextGlance <= 0) {
        glanceSlot = (Math.random() * n) | 0;
        glanceUntil = t + 0.6 + Math.random() * 0.6;
      }
    }
    // The point being looked at, in the scene: in front of the cast, where the camera is.
    const target = tmpV.set(gazeX * 2.4, cameraY + 0.25 - gazeY * 0.9, distance * 0.8);
    for (let i = 0; i < n; i++) {
      if (!live[i]) continue;
      const a = actors[i], g = gazeState[i], b = a.bones;
      const head = b.jbipchead;
      let wantYaw = 0, wantPitch = 0;
      const engaged = busy[i] <= 0 && (fromInput || i === glanceSlot);
      if (engaged && head) {
        const p = head.getWorldPosition(new THREE.Vector3());
        const d = (fromInput ? target.clone() : camera.position.clone()).sub(p);
        d.applyQuaternion(invQ.copy(a.group.quaternion).invert());
        wantYaw = Math.atan2(d.x, d.z);
        wantPitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
        wantYaw = Math.max(-25 * DEG, Math.min(25 * DEG, wantYaw * g.gain));
        wantPitch = Math.max(-12 * DEG, Math.min(12 * DEG, wantPitch * g.gain));
      }
      // Eyes in about 0.15 s, the head in 0.4 to 0.7 s (each character its own pace).
      const ke = 1 - Math.exp(-dt / 0.05), kh = 1 - Math.exp(-dt / (0.14 + g.delay * 0.4));
      g.eyeYaw += (wantYaw - g.eyeYaw) * ke;
      g.eyePitch += (wantPitch - g.eyePitch) * ke;
      g.yaw += (wantYaw - g.yaw) * kh;
      g.pitch += (wantPitch - g.pitch) * kh;
      if (Math.abs(g.yaw) < 1e-4 && Math.abs(g.pitch) < 1e-4 && Math.abs(g.eyeYaw) < 1e-4) continue;
      // Small shifts are the eyes' job; the head takes over past about 12 degrees.
      const share = Math.min(1, Math.max(0, (Math.abs(g.yaw) / DEG - 6) / 14));
      const hy = g.yaw * share, hp = -g.pitch * Math.min(1, share + 0.3);
      turn(b.jbipcneck, hp / 3, hy / 3);
      turn(head, hp * 2 / 3, hy * 2 / 3);
      const ey = Math.max(-10 * DEG, Math.min(10 * DEG, (g.eyeYaw - hy) * 0.5));
      const ep = Math.max(-6 * DEG, Math.min(6 * DEG, -(g.eyePitch * 0.4)));
      for (const eye of a.__eyes || []) turn(eye, ep, ey);
    }
  }

  function kick() {
    if (running || !visible || document.hidden || lost || disposed || !handle.live) return;
    running = true; last = 0;
    requestAnimationFrame(frame);
  }

  /** The still layer of the character in slot i (by load order, see stillLayer in cast.js). */
  const layerOf = (i) => container.querySelector(`.hero-still [data-layer="${order.indexOf(i)}"]`);

  /** Go back to the still for good (or until the context returns). */
  function showStill() {
    handle.live = false;
    live.fill(false);
    if (handle.glow) handle.glow.visible = false;
    container.classList.remove('is-live', 'is-ready');
    container.querySelectorAll('.hero-still .is-off').forEach((el) => el.classList.remove('is-off'));
  }
  renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; showStill(); });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    lost = false;
    if (disposed) return;
    let chain = Promise.resolve();
    for (const i of order) if (actors[i]) chain = chain.then(() => takeOver(i));
    chain.catch(() => {});
  });

  /**
   * A character still waiting for its takeOver() is in the scene only as an invisible shape: it
   * hides what is behind it (so the canvas never draws a live character's floor shadow over the
   * layer of one standing in front of that shadow), draws nothing and casts no shadow (its layer
   * has its own). Every live character is in front of every waiting one, so nothing it should
   * shade is missing. `waiting` false puts it back as it was built.
   */
  function hold(actor, waiting) {
    actor.group.traverse((o) => {
      if (!o.isMesh) return;
      if (o.userData.heroCast === undefined) o.userData.heroCast = o.castShadow;
      o.castShadow = waiting ? false : o.userData.heroCast;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m) m.colorWrite = !waiting;
    });
  }
  handle.hold = hold;

  /** True when every texture of character `a` has decoded (they decode after the meshes exist). */
  function texturesOf(a) {
    let pending = false;
    a.group.traverse((o) => {
      if (pending || !o.isMesh) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (m?.map?.userData?.loaded === false) pending = true;
      }
    });
    return !pending;
  }
  /** True when every character is built and every texture has decoded. */
  const texturesReady = () => actors.every((a) => a && texturesOf(a));
  handle.texturesReady = texturesReady;

  /**
   * Character i takes over from its layer: drawn in the canvas on the frame its layer shows
   * (it has not moved since it was built), then the layer steps aside and its time runs.
   */
  async function takeOver(i) {
    const a = actors[i];
    const t0 = performance.now();
    while (!texturesOf(a)) {
      if (performance.now() - t0 > 20000) throw new Error('Character textures did not decode');
      await pause(60);
    }
    if (lost || disposed) return false;
    resize();
    aim();
    hold(a, false);
    renderer.compile(scene, camera);
    await breathe();
    if (lost || disposed) return false;
    renderer.render(scene, camera);
    const first = !container.classList.contains('is-live');
    container.classList.add('is-live');          // the canvas fades in over the still (same picture)
    await nextFrame();
    if (first) await pause(240);
    if (lost || disposed) return false;
    const last = live.every((on, j) => on || j === i);
    if (last && handle.glow) {
      // The whole cast is in: the floor glow moves into the scene too (it has to move with the
      // floor once the camera follows the pointer), on the same frame, then every layer goes.
      handle.glow.visible = true;
      renderer.render(scene, camera);
      await nextFrame();
      if (lost || disposed) return false;
      container.classList.add('is-ready');
    }
    layerOf(i)?.classList.add('is-off');         // its layer steps aside
    live[i] = true;                              // and its time runs (the camera too, after the last)
    handle.live = true;
    kick();
    return true;
  }

  async function build() {
    const {createSlopAvatarActor, createSlopStudioLighting, resolveSlopAvatarGlbSlots} = await import('/vendor/slop-avatar-sdk.js');
    // The shadow box is fitted to the cast, not to the room, so a smaller map is just as sharp.
    const lights = createSlopStudioLighting(THREE, scene, {castShadow: true, distance: 9, shadowBounds: shadowPad, shadowMapSize});
    lights.focusOn(new THREE.Vector3(0, 0.85, 0), shadowPad);
    scene.add(new THREE.HemisphereLight(0xa9c8ff, 0x0b1020, 0.55));
    const rim = new THREE.DirectionalLight(0x7fb2ff, 0.9);
    rim.position.set(-3, 4, -6);
    scene.add(rim);
    // A soft pool of the wordmark's blue on the floor, so the shadows fall on something.
    const pool = document.createElement('canvas');
    pool.width = pool.height = 128;
    const pg = pool.getContext('2d');
    const grad = pg.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(97,166,228,0.30)');
    grad.addColorStop(0.55, 'rgba(97,166,228,0.12)');
    grad.addColorStop(1, 'rgba(97,166,228,0)');
    pg.fillStyle = grad; pg.fillRect(0, 0, 128, 128);
    const glowMap = new THREE.CanvasTexture(pool);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map: glowMap, transparent: true, depthWrite: false, toneMapped: false}));
    glow.rotation.x = -Math.PI / 2;
    // Kept inside the cast's frame, so it fades out before any edge of the still or the stage.
    glow.position.set(0, -0.002, -0.05);
    glow.scale.set(spacing * (n - 1) + 1.1, 1.15, 1); // no wider than the cast's frame
    glow.renderOrder = -2;
    // The glow is its own still layer under the characters, so the live scene leaves it out until
    // the whole cast is live (takeOver); tools/hero-still.mjs shows it alone to draw that layer.
    glow.visible = false;
    handle.glow = glow;
    scene.add(glow);
    floor.renderOrder = -1;
    handle.dispose = () => {
      disposed = true; showStill();
      actors.forEach((a) => a?.dispose()); lights.dispose(); renderer.dispose(); renderer.domElement.remove();
    };

    // Download character by character, middle first, so the first one arrives as early as it
    // can (the files of one character come together); build them in the same order, each while
    // the next downloads, with a pause between them so a tap or a scroll is never stuck behind a
    // parse; and bring each to life as soon as it is built, in that order.
    const filesOf = (i) => Object.values(resolveSlopAvatarGlbSlots(cast[i], {glbBaseUrl: GLB_BASE, fullBody: true})).filter((u) => typeof u === 'string' && u);
    (async () => {
      for (const i of order) await Promise.all(filesOf(i).map((u) => fetchGlb(u).catch(() => {})));
    })();
    let comingAlive = Promise.resolve(true);
    for (const i of order) {
      const actor = await createSlopAvatarActor(THREE, cast[i], {
        glbBaseUrl: GLB_BASE, quality: 'high', fullBody: true, outlines: true, castShadow: true, fetchGlb,
      });
      if (disposed) { actor.dispose(); return false; }
      const {x, z, yaw} = slots[i];
      actor.group.position.set(x, 0, z);
      actor.group.rotation.y = yaw;
      actor.group.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true;
        // A thin rim of the wordmark's blue on every silhouette, so dark clothes do not sink into
        // the dark page, and a little more of the built-in rim on clothes (not on skin).
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          const u = m?.userData?.celUniforms;
          if (!u?.uActorRimBoost) continue;
          u.uActorRimTint.value = rimBlue;
          u.uActorRimBoost.value = 0.26;
          if (u.uRimStr && !/skin|face/.test(o.userData?.role || m.name || '')) u.uRimStr.value = Math.max(u.uRimStr.value, 0.62);
        }
      });
      const eyes = [];
      actor.group.traverse((o) => { if (o.isBone && /FaceEye$/i.test(o.name)) eyes.push(o); });
      actor.__eyes = eyes;
      hold(actor, true);                         // until its takeOver()
      scene.add(actor.group);
      settle(actor, IDLE_OFFSETS[i % IDLE_OFFSETS.length]);
      actors[i] = actor;
      comingAlive = comingAlive.then((ok) => ok && takeOver(i));
      comingAlive.catch(() => {});               // reported once, by handle.ready below
      await breathe();
    }
    const first = [Math.floor(n / 2), ...cast.map((_, i) => i)].find((i) => emotesOf(i).includes(firstEmote));
    if (firstEmote && first !== undefined) {
      queuedSlot = first; queuedName = firstEmote;
      emoteTimer = 0.9;
    }
    return comingAlive;
  }

  handle.emote = (i, name) => { actors[i]?.setAction(name, {fadeSec: 0.3}); busy[i] = 3.2; emoteTimer = Math.max(emoteTimer, 6); };
  handle.dispose = () => { disposed = true; showStill(); renderer.dispose(); renderer.domElement.remove(); };
  handle.ready = build().catch((error) => {
    // Any failure at all: remove the half-built scene and leave the still of the real characters.
    handle.error = error;
    try { handle.dispose(); } catch { /* the still is already showing */ }
    return false;
  });
  return handle;
}
