// One WebGL renderer, several real Slop characters. Used for the hero line-up and the
// closing scene. Renders only while visible, pauses when the tab is hidden.
import {createSlopAvatarActor, createSlopStudioLighting} from '/vendor/slop-avatar-sdk.js';
import {GLB_BASE} from './cast.js';

const THREE = window.THREE;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

export async function mountLineup(container, cast, {
  spacing = 1.15, depth = 0.55, cameraZ = 9.2, cameraY = 1.08, lookY = 0.98, fov = 26,
  emoteEvery = [5.5, 9], firstEmote = 'wave', onReady, pad = 1.2, parallax = 0.45, emotes: slotEmotes,
} = {}) {
  if (!THREE?.WebGLRenderer) return null;
  const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true, powerPreference: 'high-performance'});
  if ('outputEncoding' in renderer && THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 60);
  const lights = createSlopStudioLighting(THREE, scene, {castShadow: true, distance: 9, shadowBounds: 5, shadowMapSize: 2048});
  scene.add(new THREE.HemisphereLight(0xa9c8ff, 0x0b1020, 0.55));
  const rim = new THREE.DirectionalLight(0x7fb2ff, 0.9);
  rim.position.set(-3, 4, -6);
  scene.add(rim);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({opacity: 0.38}));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const n = cast.length;
  const actors = new Array(n).fill(null);
  const timers = cast.map((_, i) => 1.2 + i * 1.3 + Math.random() * 2);
  const emotes = ['wave', 'celebrate', 'pose_cool', 'pose_dance', 'pose_shrug'];
  // Per-slot emote lists (see HERO_EMOTES in cast.js): only moves checked clean for that
  // character in that line-up. An empty list = this character only idles.
  const emotesOf = (i) => (Array.isArray(slotEmotes?.[i]) ? slotEmotes[i] : emotes);

  // Place every slot before loading so the line-up never reflows.
  const slots = cast.map((_, i) => {
    const t = n === 1 ? 0 : i / (n - 1) - 0.5;          // -0.5 .. 0.5
    const x = t * spacing * (n - 1);
    const z = -Math.abs(t) * depth * 2 + 0.15;
    const yaw = -t * 0.55;
    return {x, z, yaw};
  });

  const loads = cast.map(async (config, i) => {
    const actor = await createSlopAvatarActor(THREE, config, {
      glbBaseUrl: GLB_BASE, quality: 'high', fullBody: true, outlines: true, castShadow: true,
    });
    const {x, z, yaw} = slots[i];
    actor.group.position.set(x, 0, z);
    actor.group.rotation.y = yaw;
    actor.group.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(actor.group);
    actors[i] = actor;
    if (i === Math.floor(n / 2) && firstEmote && emotesOf(i).includes(firstEmote) && !reduceMotion) {
      setTimeout(() => actor.setAction(firstEmote, {fadeSec: 0.3}), 650);
      timers[i] = 4.5;
    }
    return actor;
  });

  let w = 0, h = 0;
  function resize() {
    const r = container.getBoundingClientRect();
    if (r.width === w && r.height === h) return;
    w = r.width; h = r.height;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    camera.aspect = w / Math.max(1, h);
    // Keep the whole cast in frame on narrow screens by pulling the camera back.
    const castWidth = spacing * (n - 1) + pad;
    const fitZ = (castWidth / 2) / Math.tan((fov * Math.PI / 360)) / camera.aspect;
    camera.userData.z = Math.max(cameraZ, fitZ * 1.05);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(container);
  resize();

  let px = 0, py = 0, sx = 0, sy = 0;
  addEventListener('pointermove', (e) => {
    px = (e.clientX / innerWidth - 0.5) * 2;
    py = (e.clientY / innerHeight - 0.5) * 2;
  }, {passive: true});

  let visible = true, running = false, last = 0;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }, {rootMargin: '120px'}).observe(container);
  document.addEventListener('visibilitychange', kick);

  function frame(now) {
    if (!visible || document.hidden) { running = false; return; }
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    sx += (px - sx) * Math.min(1, dt * 2.5);
    sy += (py - sy) * Math.min(1, dt * 2.5);
    const z = camera.userData.z || cameraZ;
    camera.position.set(sx * parallax, cameraY - sy * 0.12, z);
    camera.lookAt(sx * 0.1, lookY, 0);
    for (let i = 0; i < n; i++) {
      const a = actors[i];
      if (!a) continue;
      if (!reduceMotion) {
        timers[i] -= dt;
        if (timers[i] <= 0) {
          const list = emotesOf(i);
          if (list.length) a.setAction(list[(Math.random() * list.length) | 0], {fadeSec: 0.35});
          timers[i] = emoteEvery[0] + Math.random() * (emoteEvery[1] - emoteEvery[0]);
        }
      }
      a.update(dt);
    }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  function kick() {
    if (running || !visible || document.hidden) return;
    running = true; last = 0;
    requestAnimationFrame(frame);
  }

  Promise.allSettled(loads).then(() => { container.classList.add('is-ready'); onReady?.(); });
  kick();

  return {
    actors, scene, camera, renderer,
    emote(i, name) { actors[i]?.setAction(name, {fadeSec: 0.3}); timers[i] = 6; },
    dispose() { visible = false; actors.forEach((a) => a?.dispose()); lights.dispose(); renderer.dispose(); },
  };
}
