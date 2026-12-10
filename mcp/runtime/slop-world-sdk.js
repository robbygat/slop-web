/**
 * @slop/world-sdk (`Slop.world`) — Zero-Dependency 3D Multiplayer World SDK
 *
 * Bridges 3D Three.js Worlds seamlessly across:
 *   1. Native iOS / Android `LiveGamePlayer` (`Slop.mp.emit` / `Slop.mp.onEvent` `world.*` events)
 *   2. Web / iframe (`window.parent.postMessage` fallback)
 *   3. Solo / offline preview (living ambient parkour/social peers that yield cleanly as humans join)
 *
 * Exposes `window.Slop.world` and `window.SlopWorldSDK`.
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory(root);
  } else {
    const api = factory(root);
    root.SlopWorldSDK = api;
    attachToSlopNamespace(root, api);
  }

  function attachToSlopNamespace(g, api) {
    if (!g) return;
    try {
      if (!g.Slop) {
        g.Slop = { world: api };
        return;
      }
      if (Object.isExtensible(g.Slop)) {
        g.Slop.world = api;
        return;
      }
      // Preserve every own descriptor (including getters like `safeArea`) from frozen creator-v1 `Slop`
      const clone = {};
      const descs = Object.getOwnPropertyDescriptors(g.Slop);
      Object.defineProperties(clone, descs);
      clone.world = api;
      g.Slop = Object.freeze(clone);
    } catch (_) {
      // Fallback: `window.SlopWorldSDK` is always available
    }
  }
}(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this), function (g) {
  'use strict';

  const WORLD_SDK_VERSION = '1.0.0';
  // Shared camera for emotion LOD (set by join({ camera }) or world.setCamera(cam)).
  const worldCamera = { current: null };
  // Resting moods handed round to peers that do not carry one (no two idle alike).
  const PEER_MOODS = Object.freeze(['cheerful', 'cool', 'neutral', 'smug', 'focused', 'shy', 'grumpy', 'sleepy']);

  const EMOTE_TO_ANIM = Object.freeze({
    wave: 'wave',
    too_easy: 'pose_shrug',
    pose_shrug: 'pose_shrug',
    main_char: 'pose_cool',
    pose_cool: 'pose_cool',
    groove: 'pose_dance',
    pose_dance: 'pose_dance',
    celebrate: 'celebrate'
  });

  const SKIN_HEX = Object.freeze({
    fair: '#F7D4BC',
    peach: '#F6CEA8',
    warm_tan: '#E4A374',
    olive: '#D49E72',
    chestnut: '#AC6E4A',
    espresso: '#825038',
    alien_mint: '#7CEEC0',
    cyber_cyan: '#5CE8FF',
    oni_violet: '#B28DFF',
    ember_crimson: '#F25C54',
    android_chrome: '#D8E2F0',
    void_obsidian: '#1E2233'
  });

  const HAIR_HEX = Object.freeze({
    obsidian: '#1B2032',
    amber: '#F08C34',
    sakura: '#F886B8',
    cobalt: '#2E70F5',
    silver: '#E4EEFC',
    crimson: '#E4364E',
    midnight: '#243260',
    emerald: '#28BC80',
    violet: '#8E54F6',
    honey: '#F4C462'
  });

  const JACKET_HEX = Object.freeze({
    obsidian: '#252C3E',
    cobalt: '#2658C8',
    crimson: '#B82840',
    slate: '#4A5A76',
    sage: '#2E6E5E',
    ivory: '#E4E2DA',
    violet: '#6438BA',
    gold: '#C48C26'
  });

  // Ambient bots: avatar looks only. They are labelled BOT in-world, carry no crowns and
  // never count as players online.
  const DEFAULT_AMBIENT_PROFILES = Object.freeze([
    {
      peerId: 'bot_1', userId: 'bot_1', handle: 'bot', displayName: 'Bot', crowns: 0, crownTier: 'none',
      avatar: { gender: 'male', skinTone: 'warm_tan', hairId: 'm_swept_cobalt', hairColor: 'obsidian', eyeColor: 'blue', jacketId: 'jacket_cyber_haori', jacketColor: 'cobalt', gearId: 'gear_shades', crownTier: 'none', expression: 'cool' }
    },
    {
      peerId: 'bot_2', userId: 'bot_2', handle: 'bot', displayName: 'Bot', crowns: 0, crownTier: 'none',
      avatar: { gender: 'female', skinTone: 'fair', hairId: 'f_ponytail_sakura', hairColor: 'sakura', eyeColor: 'pink', jacketId: 'jacket_moto_racer', jacketColor: 'crimson', gearId: 'gear_cat_headphones', crownTier: 'none', expression: 'happy' }
    },
    {
      peerId: 'bot_3', userId: 'bot_3', handle: 'bot', displayName: 'Bot', crowns: 0, crownTier: 'none',
      avatar: { gender: 'male', skinTone: 'peach', hairId: 'm_wolf_silver', hairColor: 'silver', eyeColor: 'teal', jacketId: 'jacket_chrome_puffer', jacketColor: 'obsidian', gearId: 'gear_cyber_visor', crownTier: 'none', expression: 'fierce' }
    },
    {
      peerId: 'bot_4', userId: 'bot_4', handle: 'bot', displayName: 'Bot', crowns: 0, crownTier: 'none',
      avatar: { gender: 'female', skinTone: 'peach', hairId: 'f_bob_midnight', hairColor: 'violet', eyeColor: 'violet', jacketId: 'jacket_sorcerer_coat', jacketColor: 'violet', gearId: 'gear_headphones', crownTier: 'none', expression: 'smirk' }
    },
    {
      peerId: 'bot_5', userId: 'bot_5', handle: 'bot', displayName: 'Bot', crowns: 0, crownTier: 'none',
      avatar: { gender: 'male', skinTone: 'rich_brown', hairId: 'm_locs_gold', hairColor: 'obsidian', eyeColor: 'amber', jacketId: 'jacket_varsity_gold', jacketColor: 'gold', gearId: 'gear_shades', crownTier: 'none', expression: 'cool' }
    },
    {
      peerId: 'bot_6', userId: 'bot_6', handle: 'bot', displayName: 'Bot', crowns: 0, crownTier: 'none',
      avatar: { gender: 'female', skinTone: 'warm_tan', hairId: 'f_waves_honey', hairColor: 'honey', eyeColor: 'emerald', jacketId: 'jacket_street_hoodie', jacketColor: 'sage', gearId: 'gear_round_glasses', crownTier: 'none', expression: 'happy' }
    },
    {
      peerId: 'bot_7', userId: 'bot_7', handle: 'bot', displayName: 'Bot', crowns: 0, crownTier: 'none',
      avatar: { gender: 'male', skinTone: 'fair', hairId: 'm_spiky_amber', hairColor: 'amber', eyeColor: 'blue', jacketId: 'jacket_tech_zip', jacketColor: 'cobalt', gearId: 'gear_headphones', crownTier: 'none', expression: 'hype' }
    },
    {
      peerId: 'bot_8', userId: 'bot_8', handle: 'bot', displayName: 'Bot', crowns: 0, crownTier: 'none',
      avatar: { gender: 'female', skinTone: 'deep_espresso', hairId: 'f_space_buns', hairColor: 'crimson', eyeColor: 'amber', jacketId: 'jacket_bomber_slate', jacketColor: 'crimson', gearId: 'gear_hair_clip', crownTier: 'none', expression: 'cool' }
    },
    {
      peerId: 'bot_9', userId: 'bot_9', handle: 'bot', displayName: 'Bot', crowns: 0, crownTier: 'none',
      avatar: { gender: 'male', skinTone: 'peach', hairId: 'm_taper_fade', hairColor: 'obsidian', eyeColor: 'teal', jacketId: 'jacket_cyber_haori', jacketColor: 'ivory', gearId: 'gear_shades', crownTier: 'none', expression: 'chill' }
    },
    {
      peerId: 'bot_10', userId: 'bot_10', handle: 'bot', displayName: 'Bot', crowns: 0, crownTier: 'none',
      avatar: { gender: 'male', skinTone: 'fair', hairId: 'm_swept_cobalt', hairColor: 'cobalt', eyeColor: 'blue', jacketId: 'jacket_moto_racer', jacketColor: 'obsidian', gearId: 'gear_cyber_visor', crownTier: 'none', expression: 'fierce' }
    },
    {
      peerId: 'bot_11', userId: 'bot_11', handle: 'bot', displayName: 'Bot', crowns: 0, crownTier: 'none',
      avatar: { gender: 'female', skinTone: 'peach', hairId: 'f_ponytail_sakura', hairColor: 'honey', eyeColor: 'emerald', jacketId: 'jacket_varsity_gold', jacketColor: 'cobalt', gearId: 'gear_cat_headphones', crownTier: 'none', expression: 'happy' }
    },
    {
      peerId: 'bot_12', userId: 'bot_12', handle: 'bot', displayName: 'Bot', crowns: 0, crownTier: 'none',
      avatar: { gender: 'male', skinTone: 'warm_tan', hairId: 'm_wolf_silver', hairColor: 'obsidian', eyeColor: 'amber', jacketId: 'jacket_street_hoodie', jacketColor: 'violet', gearId: 'gear_headphones', crownTier: 'none', expression: 'smirk' }
    }
  ]);

  function selectAmbientProfilesForWorld(worldId) {
    const id = String(worldId || '');
    let offset = 0;
    if (id.includes('hex')) offset = 4;
    else if (id.includes('skyline') || id.includes('skate')) offset = 8;
    else if (id && !id.includes('parkour')) {
      let h = 0;
      for (let i = 0; i < id.length; i++) h = ((h * 31) + id.charCodeAt(i)) | 0;
      offset = Math.abs(h) % DEFAULT_AMBIENT_PROFILES.length;
    }
    const out = [];
    for (let i = 0; i < 4; i++) {
      out.push(DEFAULT_AMBIENT_PROFILES[(offset + i) % DEFAULT_AMBIENT_PROFILES.length]);
    }
    return out;
  }

  function clamp(v, lo, hi) {
    const n = Number(v);
    if (!Number.isFinite(n)) return lo;
    return n < lo ? lo : (n > hi ? hi : n);
  }

  function safeStr(v, fallback, maxLen) {
    if (typeof v !== 'string') return fallback;
    const trimmed = v.trim();
    if (!trimmed) return fallback;
    return trimmed.slice(0, maxLen || 40);
  }

  function shortestAngleDelta(a, b) {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function resolveColor(map, val, fallback) {
    if (typeof val === 'string') {
      const k = val.toLowerCase().trim();
      if (map[k]) return map[k];
      if (/^#[0-9a-f]{6}$/i.test(k)) return k;
    }
    return fallback;
  }

  /**
   * Crisp cel-shaded stylized humanoid fallback used ONLY when the host origin
   * does not expose the `.glb` pack (e.g. standalone Arcade MCP preview).
   * Matches the exact `spawnPlayableSlopAvatar` controller contract.
   */
  function createStylizedFallbackAvatar(THREE, rawConfig, opts) {
    const cfg = rawConfig && typeof rawConfig === 'object' ? rawConfig : {};
    const targetH = typeof opts.height === 'number' && opts.height > 0.5 ? opts.height : 1.82;
    const scale = targetH / 1.82;

    const skinHex = resolveColor(SKIN_HEX, cfg.skinTone, SKIN_HEX.peach);
    const hairHex = resolveColor(HAIR_HEX, cfg.hairColor, HAIR_HEX.amber);
    const jacketHex = resolveColor(JACKET_HEX, cfg.jacketColor, JACKET_HEX.obsidian);
    const isVoid = cfg.skinTone === 'void_obsidian';
    const isChrome = cfg.skinTone === 'android_chrome';
    const crownTier = cfg.crownTier === 'diamond' ? 'diamond' : (cfg.crownTier === 'gold' ? 'gold' : 'none');

    const group = new THREE.Group();
    group.name = opts.name || 'slop_fallback_avatar';

    const rig = new THREE.Group();
    rig.scale.setScalar(scale);
    // Owner rule (2026-12-09): the box-built stand-in body is never drawn. The rig is still
    // built and animated (sockets, props and getState keep working for game code that holds
    // it), but only the soft contact shadow below shows until the real character fades in.
    rig.visible = opts.showStandInBody === true;
    group.add(rig);

    const mkMat = (hex, metalness, roughness, emissiveHex, emissiveInt) =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(hex),
        metalness: metalness || 0.08,
        roughness: roughness == null ? 0.58 : roughness,
        emissive: emissiveHex ? new THREE.Color(emissiveHex) : new THREE.Color(0x000000),
        emissiveIntensity: emissiveInt || 0
      });

    const skinMat = mkMat(skinHex, isChrome ? 0.72 : 0.05, isChrome ? 0.22 : 0.55, isVoid ? '#38bdf8' : null, isVoid ? 0.16 : 0);
    const hairMat = mkMat(hairHex, 0.12, 0.45);
    const jacketMat = mkMat(jacketHex, 0.18, 0.50);
    const pantsMat = mkMat('#1c2234', 0.10, 0.68);
    const shoeMat = mkMat('#f1f5f9', 0.12, 0.45);
    const eyeMat = mkMat('#0b1020', 0.2, 0.2);

    const hips = new THREE.Group();
    hips.position.y = 0.88;
    rig.add(hips);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.25), jacketMat);
    torso.position.y = 0.26;
    torso.castShadow = true;
    hips.add(torso);

    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.24), mkMat('#eef2ff', 0.1, 0.5));
    collar.position.y = 0.54;
    hips.add(collar);

    const headPivot = new THREE.Group();
    headPivot.position.y = 0.58;
    hips.add(headPivot);

    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.20, 14, 12), skinMat);
    headMesh.position.y = 0.18;
    headMesh.scale.set(0.96, 1.04, 0.96);
    headMesh.castShadow = true;
    headPivot.add(headMesh);

    // Eyes facing +Z
    const eyeGeo = new THREE.BoxGeometry(0.055, 0.065, 0.025);
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.072, 0.18, 0.18);
    eyeR.position.set(0.072, 0.18, 0.18);
    headPivot.add(eyeL, eyeR);

    // Stylized sculpted hair cap + fringe
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.218, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
    hairCap.position.set(0, 0.20, -0.01);
    hairCap.castShadow = true;
    headPivot.add(hairCap);

    const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.12), hairMat);
    fringe.position.set(0, 0.30, 0.13);
    fringe.rotation.x = 0.22;
    headPivot.add(fringe);

    // Earned 24K Gold / Ice-Diamond Crown
    if (crownTier !== 'none') {
      const isDia = crownTier === 'diamond';
      const crownMat = mkMat(
        isDia ? '#7ceeff' : '#ffd242',
        0.78,
        0.22,
        isDia ? '#38d9ff' : '#f59e0b',
        0.35
      );
      const crownGrp = new THREE.Group();
      crownGrp.position.set(0, 0.43, -0.01);
      crownGrp.rotation.x = -0.14;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.12, 0.075, 10), crownMat);
      crownGrp.add(band);
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.10, 4), crownMat);
        spike.position.set(Math.sin(ang) * 0.115, 0.075, Math.cos(ang) * 0.115);
        crownGrp.add(spike);
      }
      headPivot.add(crownGrp);
    }

    // Articulated two-segment Limbs (upper + elbow/knee joint for crisp athletic fallback!)
    function makeArticulatedArm(w, uLen, lLen, mat, handMat) {
      const piv = new THREE.Group();
      const upper = new THREE.Mesh(new THREE.BoxGeometry(w, uLen, w), mat);
      upper.position.y = -uLen * 0.5;
      upper.castShadow = true;
      piv.add(upper);
      const elbow = new THREE.Group();
      elbow.position.y = -uLen;
      const lower = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, lLen, w * 0.92), mat);
      lower.position.y = -lLen * 0.5;
      lower.castShadow = true;
      elbow.add(lower);
      const hand = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.08, w * 0.86), handMat);
      hand.position.y = -lLen - 0.03;
      elbow.add(hand);
      piv.add(elbow);
      return { piv, elbow };
    }

    function makeArticulatedLeg(w, uLen, lLen, mat, footMat) {
      const piv = new THREE.Group();
      const upper = new THREE.Mesh(new THREE.BoxGeometry(w, uLen, w), mat);
      upper.position.y = -uLen * 0.5;
      upper.castShadow = true;
      piv.add(upper);
      const knee = new THREE.Group();
      knee.position.y = -uLen;
      const lower = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, lLen, w * 0.92), mat);
      lower.position.y = -lLen * 0.5;
      lower.castShadow = true;
      knee.add(lower);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(w * 1.18, 0.10, w * 1.55), footMat);
      shoe.position.set(0, -lLen + 0.04, 0.04);
      shoe.castShadow = true;
      knee.add(shoe);
      piv.add(knee);
      return { piv, knee };
    }

    const armLObj = makeArticulatedArm(0.13, 0.25, 0.24, jacketMat, skinMat);
    const armRObj = makeArticulatedArm(0.13, 0.25, 0.24, jacketMat, skinMat);
    const armL = armLObj.piv;
    const armR = armRObj.piv;
    const elbowL = armLObj.elbow;
    const elbowR = armRObj.elbow;
    armL.position.set(-0.30, 0.48, 0);
    armR.position.set(0.30, 0.48, 0);
    hips.add(armL, armR);

    // Sockets on the stand-in. Hand sockets follow the grip convention (+Z barrel, +Y up,
    // origin in the palm) so a held item already looks right before the GLB avatar swaps in.
    const fallbackSockets = {};
    const addFallbackSocket = (name, parent, x, y, z, rx, ry) => {
      const sock = new THREE.Group();
      sock.name = 'fallback_socket_' + name;
      sock.position.set(x, y, z);
      sock.rotation.set(rx || 0, ry || 0, 0);
      parent.add(sock);
      fallbackSockets[name] = sock;
    };
    addFallbackSocket('rightHand', elbowR, 0, -0.27, 0, Math.PI / 2, 0);
    addFallbackSocket('leftHand', elbowL, 0, -0.27, 0, Math.PI / 2, 0);
    addFallbackSocket('back', hips, 0, 0.36, -0.17, 0, Math.PI);
    addFallbackSocket('holster', hips, -0.22, -0.04, 0.02, 0, 0);
    addFallbackSocket('chest', hips, 0, 0.4, 0.15, 0, 0);
    let fallbackHeld = null;
    let fallbackAim = 0;
    let fallbackAimPitch = 0;

    const legLObj = makeArticulatedLeg(0.16, 0.39, 0.39, pantsMat, shoeMat);
    const legRObj = makeArticulatedLeg(0.16, 0.39, 0.39, pantsMat, shoeMat);
    const legL = legLObj.piv;
    const legR = legRObj.piv;
    const kneeL = legLObj.knee;
    const kneeR = legRObj.knee;
    legL.position.set(-0.125, 0.02, 0);
    legR.position.set(0.125, 0.02, 0);
    hips.add(legL, legR);

    // Contact shadow disc
    let shadowMesh = null;
    if (opts.contactShadow !== false) {
      const sGeo = new THREE.CircleGeometry(0.42, 18);
      sGeo.rotateX(-Math.PI * 0.5);
      const sMat = new THREE.MeshBasicMaterial({ color: 0x050814, transparent: true, opacity: 0.30, depthWrite: false });
      shadowMesh = new THREE.Mesh(sGeo, sMat);
      shadowMesh.position.y = 0.015;
      group.add(shadowMesh);
    }

    let vx = 0, vy = 0, vz = 0;
    let grounded = true;
    let facingYaw = typeof opts.rotationY === 'number' ? opts.rotationY : 0;
    let smoothYawVel = 0;
    let phase = 0;
    let emoteName = null;
    let emoteTimer = 0;
    let activeAction = 'idle';
    let disposed = false;

    group.rotation.y = facingYaw;

    return {
      group,
      isFallback: true,
      actor: {
        group,
        config: cfg,
        get activeAction() { return activeAction; },
        setAction(a) { activeAction = a; return true; },
        setExpression() { return true; },
        update() {},
        dispose() {}
      },
      setMoveVelocity(nvx, nvz, nvy) {
        vx = Number.isFinite(nvx) ? nvx : 0;
        vz = Number.isFinite(nvz) ? nvz : 0;
        vy = Number.isFinite(nvy) ? nvy : 0;
      },
      setGrounded(gFlag) { grounded = Boolean(gFlag); },
      playEmote(name) {
        emoteName = EMOTE_TO_ANIM[name] || name;
        emoteTimer = (emoteName === 'pose_dance' || emoteName === 'pose_cool') ? 3.2 : 1.8;
        activeAction = emoteName;
        return true;
      },
      clearActionOverride() { emoteName = null; emoteTimer = 0; },
      setExpression() { return true; },
      async setConfig() {},
      getState() { return { action: activeAction, grounded, velocity: { x: vx, y: vy, z: vz }, speed: Math.hypot(vx, vz), yaw: facingYaw }; },
      update(rawDt) {
        if (disposed) return;
        const dt = clamp(rawDt || 0.016, 0, 0.05);
        const hSpd = Math.hypot(vx, vz);
        const prevYaw = facingYaw;
        if (hSpd > 0.14 && opts.autoRotateToVelocity !== false) {
          const targetYaw = Math.atan2(vx, vz);
          facingYaw += shortestAngleDelta(facingYaw, targetYaw) * Math.min(1, dt * 13);
          group.rotation.y = facingYaw;
        }
        const rawYv = dt > 0.001 ? clamp(shortestAngleDelta(prevYaw, facingYaw) / dt, -6, 6) : 0;
        smoothYawVel += (rawYv - smoothYawVel) * Math.min(1, dt * 11);
        const turnBank = clamp(smoothYawVel / 4.2, -1, 1) * Math.min(1, hSpd / 5.0);
        if (emoteTimer > 0) {
          emoteTimer -= dt;
          if (emoteTimer <= 0 || hSpd > 0.45) { emoteName = null; emoteTimer = 0; }
        }
        phase += dt * (hSpd > 0.2 ? (6.5 + hSpd * 1.15) : 2.3);
        const s = Math.sin(phase);

        if (emoteName) {
          activeAction = emoteName;
          hips.position.y = 0.88 + Math.abs(Math.sin(phase * 1.6)) * (emoteName === 'celebrate' || emoteName === 'pose_dance' ? 0.14 : 0.03);
          legL.rotation.x = 0;
          legR.rotation.x = 0;
          if (emoteName === 'wave') {
            armR.rotation.z = -2.45 + Math.sin(phase * 3.4) * 0.42;
            armR.rotation.x = -0.3;
            armL.rotation.z = 0.14;
            armL.rotation.x = 0;
          } else if (emoteName === 'celebrate') {
            armL.rotation.z = 2.55 + s * 0.25;
            armR.rotation.z = -2.55 - s * 0.25;
            armL.rotation.x = 0; armR.rotation.x = 0;
          } else if (emoteName === 'pose_dance') {
            hips.rotation.y = s * 0.35;
            armL.rotation.z = 1.4 + s * 0.6;
            armR.rotation.z = -1.4 + s * 0.6;
            armL.rotation.x = s * 0.5; armR.rotation.x = -s * 0.5;
          } else if (emoteName === 'pose_shrug') {
            armL.rotation.z = 0.95; armR.rotation.z = -0.95;
            armL.rotation.x = -0.55; armR.rotation.x = -0.55;
          } else {
            armL.rotation.z = 0.35; armR.rotation.z = -0.35;
            armL.rotation.x = -0.65; armR.rotation.x = -0.65;
          }
        } else if (!grounded) {
          activeAction = vy > 0.35 ? 'jump' : 'fall';
          hips.position.y = 0.92;
          hips.rotation.x = vy > 0.35 ? 0.08 : 0.15;
          hips.rotation.y = vy > 0.35 ? -0.10 : 0;
          legL.rotation.x = vy > 0.35 ? -0.95 : -0.52;
          kneeL.rotation.x = vy > 0.35 ? 1.45 : 0.92;
          legR.rotation.x = vy > 0.35 ? 0.32 : -0.35;
          kneeR.rotation.x = vy > 0.35 ? 0.55 : 0.78;
          armR.rotation.x = vy > 0.35 ? -1.15 : -0.42;
          elbowR.rotation.x = -1.42;
          armL.rotation.x = vy > 0.35 ? 0.52 : -0.42;
          elbowL.rotation.x = -1.25;
          armL.rotation.z = vy > 0.35 ? 0.14 : 0.42;
          armR.rotation.z = vy > 0.35 ? -0.14 : -0.42;
        } else if (hSpd > 0.22) {
          const isSprint = hSpd > 6.8;
          const isWalk = hSpd < 2.8;
          activeAction = isSprint ? 'sprint' : (isWalk ? 'walk' : 'run');
          const amp = isSprint ? 0.92 : (isWalk ? 0.42 : 0.72);
          hips.position.y = 0.88 + Math.abs(s) * (isWalk ? 0.025 : 0.07);
          hips.rotation.x = isSprint ? 0.24 : (isWalk ? 0.06 : 0.16);
          hips.rotation.y = s * (isSprint ? 0.18 : 0.12);
          hips.rotation.z = -turnBank * 0.18;
          legL.rotation.x = s * amp;
          legR.rotation.x = -s * amp;
          kneeL.rotation.x = Math.max(0.14, (Math.cos(phase) * 0.5 + 0.5) * (isWalk ? 0.75 : 1.35));
          kneeR.rotation.x = Math.max(0.14, (-Math.cos(phase) * 0.5 + 0.5) * (isWalk ? 0.75 : 1.35));
          // Opposite-phase sagittal athletic arm pump with 85-95 deg bent elbows!
          armL.rotation.x = -s * amp * 0.96;
          armR.rotation.x = s * amp * 0.96;
          elbowL.rotation.x = -(isWalk ? 0.45 : (1.38 + Math.max(0, s) * 0.24));
          elbowR.rotation.x = -(isWalk ? 0.45 : (1.38 + Math.max(0, -s) * 0.24));
          armL.rotation.z = 0.08 + Math.max(0, -turnBank) * 0.10;
          armR.rotation.z = -0.08 - Math.max(0, turnBank) * 0.10;
        } else {
          activeAction = 'idle';
          hips.position.y = 0.88 + Math.sin(phase) * 0.015;
          hips.rotation.x *= 0.82;
          hips.rotation.y = Math.sin(phase * 0.5) * 0.04;
          hips.rotation.z *= 0.82;
          legL.rotation.x *= 0.82;
          legR.rotation.x *= 0.82;
          kneeL.rotation.x += (0.06 - kneeL.rotation.x) * 0.2;
          kneeR.rotation.x += (0.06 - kneeR.rotation.x) * 0.2;
          armL.rotation.x += (-0.06 - armL.rotation.x) * 0.2;
          armR.rotation.x += (-0.06 - armR.rotation.x) * 0.2;
          elbowL.rotation.x += (-0.42 - elbowL.rotation.x) * 0.22;
          elbowR.rotation.x += (-0.42 - elbowR.rotation.x) * 0.22;
          armL.rotation.z = 0.09;
          armR.rotation.z = -0.09;
        }
        if (fallbackAim > 0.01 && fallbackHeld) {
          // Aimed hold: right arm straight out along the facing, pitched with the aim.
          const a = Math.min(1, fallbackAim);
          armR.rotation.x += (-Math.PI / 2 - fallbackAimPitch - armR.rotation.x) * a;
          armR.rotation.z += (0 - armR.rotation.z) * a;
          elbowR.rotation.x += (0 - elbowR.rotation.x) * a;
        }
        if (shadowMesh) {
          shadowMesh.visible = grounded;
        }
      },
      getBoneSocket(slot) { return fallbackSockets[slot] || null; },
      attachProp(slot, object3D, offset) {
        const sock = fallbackSockets[slot];
        if (!sock || !object3D) return false;
        sock.add(object3D);
        if (offset && offset.position) object3D.position.set(offset.position[0] || 0, offset.position[1] || 0, offset.position[2] || 0);
        if (offset && offset.rotation) object3D.rotation.set(offset.rotation[0] || 0, offset.rotation[1] || 0, offset.rotation[2] || 0);
        return true;
      },
      detachProp(slot, object3D) {
        const sock = fallbackSockets[slot];
        if (!sock) return 0;
        const list = object3D ? [object3D] : sock.children.slice();
        let n = 0;
        list.forEach((o) => { if (o.parent === sock) { sock.remove(o); n++; } });
        return n;
      },
      hold(item) {
        if (!item) return false;
        if (fallbackHeld && fallbackHeld.parent) fallbackHeld.parent.remove(fallbackHeld);
        fallbackHeld = item;
        fallbackSockets.rightHand.add(item);
        return true;
      },
      release() {
        if (fallbackHeld && fallbackHeld.parent) fallbackHeld.parent.remove(fallbackHeld);
        const was = fallbackHeld;
        fallbackHeld = null;
        return was;
      },
      setAim(aim) {
        if (!aim) return;
        if (Number.isFinite(aim.pitch)) fallbackAimPitch = clamp(aim.pitch, -0.8, 0.8);
        if (Number.isFinite(aim.raise)) fallbackAim = clamp(aim.raise, 0, 1);
      },
      setUpperBodyAction(action) {
        const a = String(action || 'none');
        fallbackAim = (a === 'aim_blaster' || a === 'aim_rifle' || a === 'shoot_recoil' || a === 'hold_twohand') ? 1 : 0;
        return true;
      },
      get heldItem() { return fallbackHeld; },
      dispose() {
        disposed = true;
        if (group.parent) group.parent.remove(group);
      }
    };
  }

  /**
   * Crisp zero-emoji floating `@handle` + Crown tag billboard sprite above avatars.
   * `tagOpts.bot` renders a small grey `BOT` tag instead (no handle, no crown).
   */
  function createNametagSprite(THREE, handle, crownTier, tagOpts) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');

    const isBot = Boolean(tagOpts && tagOpts.bot);
    if (isBot) {
      ctx.font = '800 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      const bw = 84;
      const bx = (256 - bw) * 0.5;
      ctx.fillStyle = 'rgba(30, 36, 48, 0.72)';
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx + 16, 14);
      ctx.arcTo(bx + bw, 14, bx + bw, 50, 16);
      ctx.arcTo(bx + bw, 50, bx, 50, 16);
      ctx.arcTo(bx, 50, bx, 14, 16);
      ctx.arcTo(bx, 14, bx + bw, 14, 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#CBD5E1';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('BOT', 128, 33);
      const btex = new THREE.CanvasTexture(canvas);
      btex.needsUpdate = true;
      const bspr = new THREE.Sprite(new THREE.SpriteMaterial({ map: btex, transparent: true, depthTest: true, depthWrite: false }));
      bspr.scale.set(1.2, 0.3, 1);
      bspr.position.y = 2.2;
      bspr.userData.isBotTag = true;
      return bspr;
    }

    const label = '@' + safeStr(handle, 'player', 16);
    const hasCrown = crownTier === 'gold' || crownTier === 'diamond';

    ctx.font = '700 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    const textW = ctx.measureText(label).width;
    const padX = 18;
    const crownW = hasCrown ? 26 : 0;
    const pillW = Math.min(246, Math.max(92, textW + padX * 2 + crownW));
    const pillH = 44;
    const x0 = (256 - pillW) * 0.5;
    const y0 = 10;

    // Frosted obsidian pill
    ctx.fillStyle = 'rgba(8, 12, 24, 0.78)';
    ctx.strokeStyle = crownTier === 'diamond'
      ? 'rgba(104, 232, 255, 0.88)'
      : (crownTier === 'gold' ? 'rgba(250, 204, 72, 0.88)' : 'rgba(255, 255, 255, 0.28)');
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    const r = 22;
    ctx.moveTo(x0 + r, y0);
    ctx.arcTo(x0 + pillW, y0, x0 + pillW, y0 + pillH, r);
    ctx.arcTo(x0 + pillW, y0 + pillH, x0, y0 + pillH, r);
    ctx.arcTo(x0, y0 + pillH, x0, y0, r);
    ctx.arcTo(x0, y0, x0 + pillW, y0, r);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    let textX = x0 + padX;
    if (hasCrown) {
      // Crisp vector crown silhouette (ZERO emojis)
      const cx = x0 + padX + 9;
      const cy = y0 + 29;
      ctx.fillStyle = crownTier === 'diamond' ? '#7CEEFF' : '#FFD242';
      ctx.beginPath();
      ctx.moveTo(cx - 9, cy);
      ctx.lineTo(cx - 10, cy - 11);
      ctx.lineTo(cx - 4, cy - 5);
      ctx.lineTo(cx, cy - 13);
      ctx.lineTo(cx + 4, cy - 5);
      ctx.lineTo(cx + 10, cy - 11);
      ctx.lineTo(cx + 9, cy);
      ctx.closePath();
      ctx.fill();
      textX += 24;
    }

    ctx.fillStyle = '#F8FAFC';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, textX, y0 + pillH * 0.5 + 1);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true, depthWrite: false });
    const spr = new THREE.Sprite(mat);
    spr.scale.set(1.52, 0.38, 1);
    spr.position.y = 2.26;
    return spr;
  }

  // ---- NATIVE 1:1 GLB STREAMING BRIDGE (`world.load_glb` <-> `world.glb_data`) ----
  // Streams allowlisted `.glb` files straight from the native iOS/Android app bundle
  // via `Slop.mp` with per-file RAM caching, in-flight dedupe, and automatic backoff
  // so 5–20 avatars share `base_male_full.glb` / outfits with zero redundant transfers!
  const _nativeGlbCache = new Map();
  const _nativeGlbInflight = new Map();
  const _nativeGlbPending = new Map();
  let _nativeGlbWired = false;
  let _nativeGlbSeq = 0;

  function decodeBase64ToUint8(b64) {
    if (typeof b64 !== 'string' || b64.length < 16) return null;
    const clean = b64.indexOf(',') !== -1 ? b64.slice(b64.indexOf(',') + 1) : b64;
    const bin = g.atob(clean);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function handleNativeGlbMessage(evType, payload) {
    if (!payload || typeof payload !== 'object') return;
    if (evType === 'world.glb_data') {
      const reqId = typeof payload.reqId === 'string' ? payload.reqId : '';
      const file = typeof payload.file === 'string' ? payload.file : '';
      const bytes = decodeBase64ToUint8(payload.b64 || payload.data || '');
      if (bytes && bytes.byteLength >= 20 && file) {
        _nativeGlbCache.set(file, bytes);
      }
      // Resolve matching reqId or any pending request waiting for this exact file
      const toResolve = [];
      _nativeGlbPending.forEach((entry, k) => {
        if ((reqId && k === reqId) || (file && entry.file === file)) {
          toResolve.push(k);
        }
      });
      for (let i = 0; i < toResolve.length; i++) {
        const k = toResolve[i];
        const entry = _nativeGlbPending.get(k);
        if (!entry) continue;
        _nativeGlbPending.delete(k);
        clearTimeout(entry.timer);
        if (bytes && bytes.byteLength >= 20) entry.resolve(bytes);
        else entry.reject(new Error(`Empty GLB data for ${file || reqId}`));
      }
    } else if (evType === 'world.glb_error') {
      const reqId = typeof payload.reqId === 'string' ? payload.reqId : '';
      const file = typeof payload.file === 'string' ? payload.file : '';
      const errMsg = typeof payload.code === 'string'
        ? payload.code
        : (typeof payload.error === 'string' ? payload.error : 'world.glb_error');
      const toReject = [];
      _nativeGlbPending.forEach((entry, k) => {
        if ((reqId && k === reqId) || (file && entry.file === file)) toReject.push(k);
      });
      for (let i = 0; i < toReject.length; i++) {
        const k = toReject[i];
        const entry = _nativeGlbPending.get(k);
        if (!entry) continue;
        _nativeGlbPending.delete(k);
        clearTimeout(entry.timer);
        entry.reject(new Error(errMsg));
      }
    }
  }

  function ensureNativeGlbBridge() {
    if (_nativeGlbWired) return true;
    const hasMp = Boolean(g.Slop && g.Slop.mp && typeof g.Slop.mp.emit === 'function' && typeof g.Slop.mp.onEvent === 'function');
    if (!hasMp) return false;
    _nativeGlbWired = true;
    g.Slop.mp.onEvent((evType, payload) => {
      if (evType === 'world.glb_data' || evType === 'world.glb_error') {
        handleNativeGlbMessage(evType, payload);
      }
    });
    g.__slopLoadGlbBytes = function loadGlbViaNativeBridge(urlOrName, filename) {
      const clean = String(filename || urlOrName || '').split('?')[0].split('#')[0];
      const slash = clean.lastIndexOf('/');
      const file = slash >= 0 ? clean.slice(slash + 1) : clean;
      if (!file || !/^[a-z0-9_]+\.glb$/i.test(file)) {
        return Promise.reject(new Error('Invalid GLB filename'));
      }
      if (_nativeGlbCache.has(file)) {
        return Promise.resolve(_nativeGlbCache.get(file));
      }
      if (_nativeGlbInflight.has(file)) {
        return _nativeGlbInflight.get(file);
      }
      const p = new Promise((resolve, reject) => {
        const reqId = `g_${++_nativeGlbSeq}_${file.slice(0, 12)}`;
        let retries = 0;
        const timer = setTimeout(() => {
          _nativeGlbPending.delete(reqId);
          reject(new Error(`Timeout loading ${file} via world.load_glb`));
        }, 9000);
        _nativeGlbPending.set(reqId, { file, resolve, reject, timer });

        const tryEmit = () => {
          if (!_nativeGlbPending.has(reqId)) return;
          let sent = false;
          try {
            sent = g.Slop.mp.emit('world.load_glb', { reqId, file }) !== false;
          } catch (_) {
            sent = false;
          }
          if (!sent) {
            if (retries++ < 25) {
              setTimeout(tryEmit, 120);
            } else {
              _nativeGlbPending.delete(reqId);
              clearTimeout(timer);
              reject(new Error(`Rate-limited world.load_glb for ${file}`));
            }
          }
        };
        tryEmit();
      }).finally(() => {
        _nativeGlbInflight.delete(file);
      });
      _nativeGlbInflight.set(file, p);
      return p;
    };
    return true;
  }

  /**
   * Instant zero-block avatar spawner with seamless background 1:1 GLB hot-swap!
   * Mounts a crisp stylized humanoid immediately on Frame 0 so `Slop.ready()`
   * fires in <200ms, then swaps in the real 1:1 Tier-B GLB actor the instant
   * bytes finish streaming without losing position, yaw, visibility, or nametag.
   */
  /**
   * Fades a freshly loaded character in over `ms` (default 200) by easing every mesh
   * material's opacity from 0, then restores each material's own transparent/opacity/
   * depthWrite. Materials that cannot fade (custom shaders without an opacity) just appear.
   */
  function fadeInObject(root, ms) {
    const dur = typeof ms === 'number' && ms > 0 ? ms : 200;
    const mats = [];
    try {
      root.traverse((o) => {
        if (!o || !o.isMesh || !o.material) return;
        const list = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of list) {
          if (!m || m.__slopFading || typeof m.opacity !== 'number') continue;
          if (m.isShaderMaterial && !(m.uniforms && m.uniforms.opacity)) continue;
          m.__slopFading = true;
          mats.push({ m, t: m.transparent, o: m.opacity, d: m.depthWrite });
          m.transparent = true;
          m.opacity = 0;
          if (m.uniforms && m.uniforms.opacity) m.uniforms.opacity.value = 0;
          m.needsUpdate = true;
        }
      });
    } catch (_) { return; }
    if (!mats.length) return;
    const raf = typeof g.requestAnimationFrame === 'function' ? g.requestAnimationFrame.bind(g) : (f) => setTimeout(() => f(Date.now()), 16);
    const now = () => (g.performance && typeof g.performance.now === 'function' ? g.performance.now() : Date.now());
    const t0 = now();
    const step = () => {
      const k = Math.min(1, (now() - t0) / dur);
      const e = k * k * (3 - 2 * k);
      for (const r of mats) {
        const v = r.o * e;
        r.m.opacity = v;
        if (r.m.uniforms && r.m.uniforms.opacity) r.m.uniforms.opacity.value = v;
      }
      if (k < 1) { raf(step); return; }
      for (const r of mats) {
        r.m.opacity = r.o;
        if (r.m.uniforms && r.m.uniforms.opacity) r.m.uniforms.opacity.value = r.o;
        r.m.transparent = r.t;
        r.m.depthWrite = r.d;
        r.m.needsUpdate = true;
        delete r.m.__slopFading;
      }
    };
    raf(step);
  }

  function spawnAvatarInstantWithHotSwap(THREE, scene, avatarConfig, opts) {
    const sdk = opts.avatarSdk || g.SlopAvatarSDK;
    const glbBaseUrl = opts.glbBaseUrl || g.__slopAvatarGlbBaseUrl || '';
    const autoRotate = opts.autoRotateToVelocity !== false;
    const turnSpeed = typeof opts.turnSpeed === 'number' ? opts.turnSpeed : 12.0;
    // Body yaw never turns faster than this (rad/s): reversals read as a turn, not a snap.
    const maxTurnRate = typeof opts.maxTurnRate === 'number' && opts.maxTurnRate > 0 ? opts.maxTurnRate : 12.0;
    let yawVel = 0;

    const group = new THREE.Group();
    group.name = opts.name || 'world_avatar_slot';
    if (scene) scene.add(group);

    let activeCtrl = createStylizedFallbackAvatar(THREE, avatarConfig, Object.assign({}, opts, {
      autoRotateToVelocity: false
    }));
    group.add(activeCtrl.group);

    let isFallback = true;
    let disposed = false;
    let curVx = 0;
    let curVy = 0;
    let curVz = 0;
    let curGrounded = true;
    let pendingAction = null;
    let pendingExpr = null;
    let pendingUpperBody = null;
    let pendingHold = null; // { item, opts } handed to the real GLB actor when it swaps in
    let pendingAim = null;
    const pendingProps = []; // { slot, obj, offset } transferred seamlessly when real 1:1 GLB swaps in!
    let pendingConfig = null;
    let facingYaw = group.rotation.y;
    // Emotion layer (slop-avatar-emotion.js), attached when the real GLB actor arrives.
    const emotionSdk = opts.emotion === false ? null : (opts.emotionSdk || g.SlopAvatarEmotion || null);
    let emotion = null;
    const pendingFeel = [];
    // (x, z) => world ground height under that point (the world's own collision). Lets
    // each foot stand on stairs, kerbs and slopes; null = flat ground under the root.
    let groundSampler = typeof opts.groundHeightAt === 'function' ? opts.groundHeightAt : null;
    let supportVx = 0;
    let supportVz = 0;

    let glbReadyPromise = Promise.resolve(false);
    if (sdk && typeof sdk.spawnPlayableSlopAvatar === 'function' && glbBaseUrl) {
      const startDelayMs = typeof opts.glbDelayMs === 'number' && opts.glbDelayMs > 0 ? opts.glbDelayMs : 0;
      glbReadyPromise = (async () => {
        if (startDelayMs > 0) {
          await new Promise((r) => setTimeout(r, startDelayMs));
        }
        if (disposed) return false;
        // The stand-in body is never shown, so a failed load is retried (3 tries) rather
        // than leaving the player as a shadow.
        for (let attempt = 0; attempt < 3; attempt++) {
        if (attempt > 0) {
          await new Promise((r) => setTimeout(r, attempt === 1 ? 1200 : 3500));
          if (disposed) return false;
        }
        try {
          const cfgToLoad = pendingConfig || avatarConfig;
          const realCtrl = await sdk.spawnPlayableSlopAvatar(THREE, null, cfgToLoad, {
            glbBaseUrl,
            height: opts.height || 1.82,
            quality: opts.quality || 'high',
            maxRunSpeed: opts.maxRunSpeed || 6.2,
            sprintSpeed: opts.sprintSpeed || 8.8,
            contactShadow: opts.contactShadow !== false,
            addDefaultLighting: false,
            autoAddToScene: false,
            autoRotateToVelocity: false,
            groundHeightAt: groundSampler || undefined,
            // The world attaches the emotion layer itself (below, with its camera and mood).
            emotion: false
          });
          if (disposed) {
            try { realCtrl.dispose(); } catch (_) {}
            return false;
          }
          // Transfer live locomotion/emote/expression state seamlessly
          realCtrl.group.position.set(0, 0, 0);
          realCtrl.group.rotation.set(0, 0, 0);
          realCtrl.setGrounded(curGrounded);
          realCtrl.setMoveVelocity(curVx, curVz, curVy);
          if (groundSampler && typeof realCtrl.setGroundSampler === 'function') realCtrl.setGroundSampler(groundSampler);
          if ((supportVx || supportVz) && typeof realCtrl.setSupportVelocity === 'function') realCtrl.setSupportVelocity(supportVx, supportVz);
          if (pendingExpr && typeof realCtrl.setExpression === 'function') {
            realCtrl.setExpression(pendingExpr);
          }
          if (pendingAction && typeof realCtrl.setAction === 'function') {
            realCtrl.setAction(pendingAction);
          }
          if (pendingUpperBody && typeof realCtrl.setUpperBodyAction === 'function') {
            realCtrl.setUpperBodyAction(pendingUpperBody.action, pendingUpperBody.opts);
          }
          for (let pi = 0; pi < pendingProps.length; pi++) {
            const pp = pendingProps[pi];
            if (pp && typeof realCtrl.attachProp === 'function') {
              realCtrl.attachProp(pp.slot, pp.obj, pp.offset);
            }
          }
          if (pendingHold && typeof realCtrl.hold === 'function') {
            realCtrl.hold(pendingHold.item, pendingHold.opts);
          }
          if (pendingAim && typeof realCtrl.setAim === 'function') {
            realCtrl.setAim(pendingAim);
          }
          if (emotionSdk && typeof emotionSdk.attach === 'function') {
            try {
              emotion = emotionSdk.attach(realCtrl, { THREE, mood: opts.mood, seed: opts.emotionSeed, camera: opts.camera || worldCamera.current || null });
              for (const f of pendingFeel.splice(0)) emotion[f[0]].apply(emotion, f[1]);
            } catch (_) { emotion = null; }
          }
          realCtrl.update(0);

          const oldCtrl = activeCtrl;
          activeCtrl = realCtrl;
          isFallback = false;
          group.add(realCtrl.group);
          if (opts.fadeInMs !== 0) fadeInObject(realCtrl.group, opts.fadeInMs || 200);
          if (oldCtrl && oldCtrl.group && oldCtrl.group.parent === group) {
            group.remove(oldCtrl.group);
          }
          try { if (oldCtrl) oldCtrl.dispose(); } catch (_) {}
          return true;
        } catch (_) {
          // Try again; the invisible stand-in (shadow only) stays with zero errors meanwhile.
        }
        }
        return false;
      })();
    }

    return {
      group,
      get isFallback() { return isFallback; },
      get actor() { return activeCtrl.actor; },
      get config() { return activeCtrl.config || avatarConfig; },
      get glbReadyPromise() { return glbReadyPromise; },
      /** Emotion controller (null on the stand-in or without slop-avatar-emotion.js). */
      get emotion() { return emotion; },
      /** avatar.feel('joy', 0.8): optional manual emotion. Safe on the stand-in. */
      feel(name, strength, feelOpts) {
        if (emotion) return emotion.feel(name, strength, feelOpts);
        if (emotionSdk && pendingFeel.length < 4) pendingFeel.push(['feel', [name, strength, feelOpts]]);
        return false;
      },
      /** Camera used for the emotion layer's distance LOD (far = no cost). */
      setCamera(cam) { opts.camera = cam || null; if (emotion) emotion.setCamera(cam); },
      /** avatar.react('hit', { from }): optional event. Safe on the stand-in. */
      react(name, reactOpts) {
        if (emotion) return emotion.react(name, reactOpts);
        return false;
      },
      setMoveVelocity(nvx, nvz, nvy) {
        curVx = Number.isFinite(nvx) ? nvx : 0;
        curVz = Number.isFinite(nvz) ? nvz : 0;
        if (typeof nvy === 'number' && Number.isFinite(nvy)) curVy = nvy;
        if (activeCtrl && typeof activeCtrl.setMoveVelocity === 'function') {
          activeCtrl.setMoveVelocity(curVx, curVz, curVy);
        }
      },
      setGrounded(gFlag) {
        curGrounded = Boolean(gFlag);
        if (activeCtrl && typeof activeCtrl.setGrounded === 'function') {
          activeCtrl.setGrounded(curGrounded);
        }
      },
      /** Velocity (world m/s) of a moving platform under the feet; null / 0,0 = solid ground. */
      setSupportVelocity(svx, svz) {
        supportVx = Number.isFinite(svx) ? svx : 0;
        supportVz = Number.isFinite(svz) ? svz : 0;
        if (activeCtrl && typeof activeCtrl.setSupportVelocity === 'function') {
          activeCtrl.setSupportVelocity(supportVx || supportVz ? supportVx : null, supportVz);
        }
      },
      /** The ground sampler the feet use now (null = flat ground under the root). */
      get groundSampler() { return groundSampler; },
      /** Per-foot terrain: fn(x, z) -> world ground height (or null to go back to flat). */
      setGroundSampler(fn) {
        groundSampler = typeof fn === 'function' ? fn : null;
        if (activeCtrl && typeof activeCtrl.setGroundSampler === 'function') {
          activeCtrl.setGroundSampler(groundSampler);
        }
      },
      playEmote(name) {
        pendingAction = null;
        if (activeCtrl && typeof activeCtrl.playEmote === 'function') {
          return activeCtrl.playEmote(name);
        }
        return false;
      },
      setAction(name) {
        pendingAction = name;
        if (activeCtrl && typeof activeCtrl.setAction === 'function') {
          return activeCtrl.setAction(name);
        }
        return false;
      },
      clearActionOverride() {
        pendingAction = null;
        if (activeCtrl && typeof activeCtrl.clearActionOverride === 'function') {
          activeCtrl.clearActionOverride();
        } else if (activeCtrl && typeof activeCtrl.setAction === 'function') {
          activeCtrl.setAction('auto');
        }
      },
      setExpression(expr) {
        pendingExpr = expr;
        if (activeCtrl && typeof activeCtrl.setExpression === 'function') {
          return activeCtrl.setExpression(expr);
        }
        return false;
      },
      getBoneSocket(slot) {
        if (activeCtrl && typeof activeCtrl.getBoneSocket === 'function') {
          return activeCtrl.getBoneSocket(slot);
        }
        return null;
      },
      attachProp(slot, obj, offset) {
        if (!obj) return false;
        pendingProps.push({ slot, obj, offset });
        if (activeCtrl && typeof activeCtrl.attachProp === 'function') {
          return activeCtrl.attachProp(slot, obj, offset);
        }
        return true;
      },
      detachProp(slot, obj) {
        for (let i = pendingProps.length - 1; i >= 0; i--) {
          if (pendingProps[i].slot === slot && (!obj || pendingProps[i].obj === obj)) {
            pendingProps.splice(i, 1);
          }
        }
        if (activeCtrl && typeof activeCtrl.detachProp === 'function') {
          return activeCtrl.detachProp(slot, obj);
        }
        return 0;
      },
      setUpperBodyAction(action, actionOpts) {
        pendingUpperBody = { action, opts: actionOpts };
        if (activeCtrl && typeof activeCtrl.setUpperBodyAction === 'function') {
          return activeCtrl.setUpperBodyAction(action, actionOpts);
        }
        return true;
      },
      /** Holds an item with a grip preset (see SlopAvatarSDK actor.hold). */
      hold(item, holdOpts) {
        if (!item) return false;
        pendingHold = { item, opts: holdOpts };
        if (activeCtrl && typeof activeCtrl.hold === 'function') {
          return activeCtrl.hold(item, holdOpts);
        }
        // Stylized fallback: show the item in the hand until the real actor arrives.
        if (activeCtrl && typeof activeCtrl.attachProp === 'function') {
          return activeCtrl.attachProp('rightHand', item);
        }
        return true;
      },
      release(releaseOpts) {
        const item = pendingHold ? pendingHold.item : null;
        pendingHold = null;
        if (activeCtrl && typeof activeCtrl.release === 'function') {
          return activeCtrl.release(releaseOpts) || item;
        }
        if (item && item.parent) item.parent.remove(item);
        return item;
      },
      setAim(aim) {
        if (!aim || typeof aim !== 'object') return false;
        pendingAim = Object.assign({}, pendingAim || {}, aim);
        if (activeCtrl && typeof activeCtrl.setAim === 'function') {
          return activeCtrl.setAim(aim);
        }
        return true;
      },
      get heldItem() { return pendingHold ? pendingHold.item : null; },
      get activeUpperBodyAction() {
        if (activeCtrl && typeof activeCtrl.activeUpperBodyAction === 'string') {
          return activeCtrl.activeUpperBodyAction;
        }
        return pendingUpperBody ? pendingUpperBody.action : 'none';
      },
      async setConfig(nextCfg) {
        pendingConfig = nextCfg;
        await glbReadyPromise;
        if (disposed) return;
        if (activeCtrl && typeof activeCtrl.setConfig === 'function') {
          await activeCtrl.setConfig(nextCfg);
        }
      },
      getState() {
        return activeCtrl && typeof activeCtrl.getState === 'function'
          ? activeCtrl.getState()
          : { action: 'idle', grounded: curGrounded, velocity: { x: curVx, y: curVy, z: curVz }, speed: Math.hypot(curVx, curVz), yaw: facingYaw };
      },
      update(rawDt) {
        if (disposed) return;
        const dt = clamp(rawDt || 0.016, 0, 0.05);
        const hSpd = Math.hypot(curVx, curVz);
        if (autoRotate && hSpd > 0.14) {
          const targetYaw = Math.atan2(curVx, curVz);
          const delta = shortestAngleDelta(facingYaw, targetYaw);
          if (dt > 0) {
            const cap = maxTurnRate * (hSpd < 2.0 ? 0.8 : 1.0);
            const wantVel = clamp(delta * turnSpeed, -cap, cap);
            yawVel += (wantVel - yawVel) * (1 - Math.exp(-dt * 30));
            let stepYaw = yawVel * dt;
            if (stepYaw * delta < 0) stepYaw = 0;
            if (Math.abs(stepYaw) > Math.abs(delta)) stepYaw = delta;
            facingYaw += stepYaw;
          } else {
            facingYaw = targetYaw;
          }
          group.rotation.y = facingYaw;
        } else {
          yawVel = 0;
          facingYaw = group.rotation.y;
        }
        if (activeCtrl && typeof activeCtrl.update === 'function') {
          activeCtrl.update(dt);
        }
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        try { if (emotion) emotion.dispose(); } catch (_) {}
        try { if (activeCtrl) activeCtrl.dispose(); } catch (_) {}
        if (group.parent) group.parent.remove(group);
      }
    };
  }

  /**
   * Main `Slop.world.join(options)` entry point.
   */
  async function join(options) {
    const opts = options && typeof options === 'object' ? options : {};
    const THREE = opts.THREE || g.THREE;
    const scene = opts.scene;
    if (!THREE || !scene) {
      throw new Error('Slop.world.join requires { THREE, scene }');
    }

    // Wire native `world.load_glb` <-> `world.glb_data` bridge whenever `Slop.mp` is active!
    ensureNativeGlbBridge();

    const worldId = safeStr(opts.worldId, 'sky-parkour-3d', 48);
    if (opts.camera) worldCamera.current = opts.camera;
    const maxPlayers = clamp(opts.maxPlayers || 20, 2, 20);
    const autoLodCutoff = clamp(opts.autoLodOutlineCutoff || 8, 2, 20);
    const spawnPoint = opts.spawnPoint || { x: 0, y: 0, z: 0 };
    const ambientWaypoints = Array.isArray(opts.ambientWaypoints) ? opts.ambientWaypoints : [];

    const playerMeta = (g.__slopPlayer && typeof g.__slopPlayer === 'object')
      ? g.__slopPlayer
      : ((g.Slop && g.Slop.player && typeof g.Slop.player === 'object') ? g.Slop.player : {});
    const selfAvatar = opts.selfAvatar || playerMeta.avatar || {
      gender: 'male',
      skinTone: 'peach',
      hairId: 'm_swept_cobalt',
      hairColor: 'obsidian',
      eyeColor: 'blue',
      jacketId: 'jacket_varsity',
      jacketColor: 'cobalt',
      gearId: 'gear_shades',
      crownTier: 'gold',
      expression: 'cool'
    };
    const selfHandle = safeStr(playerMeta.handle || playerMeta.displayName, 'you', 20);

    // Mount local player synchronously on Frame 0 + stream real 1:1 GLBs immediately at priority 0!
    const localPlayer = spawnAvatarInstantWithHotSwap(THREE, scene, selfAvatar, {
      glbBaseUrl: opts.glbBaseUrl,
      avatarSdk: opts.avatarSdk,
      height: opts.height || 1.82,
      quality: 'high',
      maxRunSpeed: opts.maxRunSpeed || 6.4,
      sprintSpeed: opts.sprintSpeed || 9.0,
      autoRotateToVelocity: opts.autoRotateToVelocity !== false,
      glbDelayMs: 0,
      groundHeightAt: opts.groundHeightAt,
      name: 'world_local_player',
      mood: opts.mood || (selfAvatar && selfAvatar.mood),
      camera: opts.camera || null,
      emotion: opts.emotion
    });
    localPlayer.group.position.set(spawnPoint.x || 0, spawnPoint.y || 0, spawnPoint.z || 0);

    const listeners = {
      peerJoin: [],
      peerLeave: [],
      emote: [],
      playerTap: [],
      error: []
    };
    if (typeof opts.onPeerJoin === 'function') listeners.peerJoin.push(opts.onPeerJoin);
    if (typeof opts.onPeerLeave === 'function') listeners.peerLeave.push(opts.onPeerLeave);
    if (typeof opts.onEmote === 'function') listeners.emote.push(opts.onEmote);
    if (typeof opts.onPlayerTap === 'function') listeners.playerTap.push(opts.onPlayerTap);

    const peers = new Map();
    const ambientIds = [];
    // Ground under the feet learned from the local motor state (world.update(dt, state) with
    // state.groundHeightAt), shared with every bot and remote player.
    let worldGround = null;
    let selfPeerId = 'local_self';
    let shardId = 'local_preview';
    let transport = 'local_ambient';
    let remoteOnlineCount = 0;
    let seq = 0;
    let sendAccum = 0;
    let lastSentX = spawnPoint.x || 0;
    let lastSentY = spawnPoint.y || 0;
    let lastSentZ = spawnPoint.z || 0;
    let lastSentYaw = 0;
    let disposed = false;

    function emitBridge(eventType, payload) {
      if (disposed) return;
      try {
        if (g.Slop && g.Slop.mp && typeof g.Slop.mp.emit === 'function') {
          g.Slop.mp.emit(eventType, payload || {});
          return;
        }
        if (g.parent && g.parent !== g) {
          g.parent.postMessage(JSON.stringify({ type: 'mp-event', eventType, payload: payload || {} }), '*');
        }
      } catch (_) {}
    }

    function countHumanPeers() {
      let n = 0;
      peers.forEach((p) => { if (!p.isAmbient) n++; });
      return n;
    }

    function addPeer(rawPeer, isAmbient, staggerMs) {
      if (disposed || !rawPeer || !rawPeer.peerId) return null;
      const peerId = safeStr(String(rawPeer.peerId), '', 64);
      if (!peerId || peerId === selfPeerId) return null;
      if (peers.has(peerId)) return peers.get(peerId);
      if (peers.size >= maxPlayers) return null;

      // Phase out ambient bots gracefully whenever real human players join!
      if (!isAmbient && ambientIds.length > 0) {
        const dropId = ambientIds.shift();
        removePeer(dropId);
      }

      const quality = peers.size >= autoLodCutoff ? 'low' : 'medium';
      const isBot = Boolean(isAmbient);
      // Bots keep playing but never pose as people: no handle, no crowns.
      const avatarCfg = isBot ? Object.assign({}, rawPeer.avatar || {}, { crownTier: 'none' }) : (rawPeer.avatar || {});
      const crownTier = isBot ? 'none' : (rawPeer.crownTier || avatarCfg.crownTier || 'none');
      const handle = isBot ? 'bot' : safeStr(rawPeer.handle || rawPeer.displayName, 'player', 20);

      const ctrl = spawnAvatarInstantWithHotSwap(THREE, scene, Object.assign({}, avatarCfg, { crownTier }), {
        glbBaseUrl: opts.glbBaseUrl,
        avatarSdk: opts.avatarSdk,
        height: opts.height || 1.82,
        quality,
        autoRotateToVelocity: true,
        glbDelayMs: typeof staggerMs === 'number' ? staggerMs : (isAmbient ? 90 : 0),
        groundHeightAt: opts.groundHeightAt || worldGround || undefined,
        name: `world_peer_${peerId}`,
        mood: (rawPeer.avatar && rawPeer.avatar.mood) || PEER_MOODS[peers.size % PEER_MOODS.length],
        camera: opts.camera || null,
        emotion: opts.emotion
      });

      const tag = createNametagSprite(THREE, handle, crownTier, { bot: isBot });
      ctrl.group.add(tag);

      // Attach invisible raycast hitbox cylinder for clean 1-tap player inspection!
      const hitGeo = new THREE.CylinderGeometry(0.55, 0.55, 2.05, 8);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.y = 1.02;
      hitMesh.userData = { worldPeerId: peerId };
      ctrl.group.add(hitMesh);

      const px = Number.isFinite(rawPeer.x) ? rawPeer.x : (spawnPoint.x || 0);
      const py = Number.isFinite(rawPeer.y) ? rawPeer.y : (spawnPoint.y || 0);
      const pz = Number.isFinite(rawPeer.z) ? rawPeer.z : (spawnPoint.z || 0);
      ctrl.group.position.set(px, py, pz);

      const peerObj = {
        peerId,
        userId: safeStr(rawPeer.userId, peerId, 64),
        handle,
        displayName: isBot ? 'Bot' : safeStr(rawPeer.displayName, handle, 24),
        crownTier,
        crowns: isBot ? 0 : (Number.isFinite(rawPeer.crowns) ? rawPeer.crowns : (crownTier === 'diamond' ? 50 : (crownTier === 'gold' ? 12 : 0))),
        avatar: avatarCfg,
        isAmbient: Boolean(isAmbient),
        isBot,
        actor: ctrl,
        hitMesh,
        tag,
        targetX: px,
        targetY: py,
        targetZ: pz,
        targetYaw: Number.isFinite(rawPeer.yaw) ? rawPeer.yaw : 0,
        vx: 0,
        vy: 0,
        vz: 0,
        grounded: true,
        lastSeq: -1,
        // Ambient autonomous parkour/roam state
        wpIdx: Math.floor(Math.random() * Math.max(1, ambientWaypoints.length)),
        wpWait: Math.random() * 1.2,
        roamPhase: Math.random() * Math.PI * 2,
        jumpArc: 0
      };

      peers.set(peerId, peerObj);
      if (isAmbient) ambientIds.push(peerId);
      listeners.peerJoin.forEach((fn) => { try { fn(peerObj); } catch (_) {} });
      return peerObj;
    }

    function removePeer(peerId) {
      const p = peers.get(peerId);
      if (!p) return;
      peers.delete(peerId);
      const ai = ambientIds.indexOf(peerId);
      if (ai >= 0) ambientIds.splice(ai, 1);
      try { p.actor.dispose(); } catch (_) {}
      listeners.peerLeave.forEach((fn) => { try { fn(p); } catch (_) {} });
    }

    function applyRemoteState(data) {
      if (!data || !data.peerId) return;
      const p = peers.get(String(data.peerId));
      if (!p || p.isAmbient) return;
      if (typeof data.seq === 'number' && p.lastSeq >= 0) {
        const diff = (data.seq - p.lastSeq + 65536) % 65536;
        if (diff === 0 || diff > 32768) return; // drop stale/duplicate frame
      }
      if (typeof data.seq === 'number') p.lastSeq = data.seq;
      if (Number.isFinite(data.x)) p.targetX = clamp(data.x, -200, 200);
      if (Number.isFinite(data.y)) p.targetY = clamp(data.y, -20, 120);
      if (Number.isFinite(data.z)) p.targetZ = clamp(data.z, -200, 200);
      if (Number.isFinite(data.vx)) p.vx = clamp(data.vx, -40, 40);
      if (Number.isFinite(data.vy)) p.vy = clamp(data.vy, -40, 40);
      if (Number.isFinite(data.vz)) p.vz = clamp(data.vz, -40, 40);
      if (Number.isFinite(data.yaw)) p.targetYaw = data.yaw;
      p.packetAge = 0;
      if (typeof data.grounded === 'boolean') p.grounded = data.grounded;
      if (typeof data.emote === 'string' && EMOTE_TO_ANIM[data.emote]) {
        p.actor.playEmote(EMOTE_TO_ANIM[data.emote]);
      }
    }

    function handleInbound(eventType, payload) {
      if (disposed || typeof eventType !== 'string') return;
      const data = payload && typeof payload === 'object' ? payload : {};
      if (eventType === 'world.joined') {
        shardId = safeStr(data.shardId, shardId, 80);
        selfPeerId = safeStr(data.selfPeerId, selfPeerId, 64);
        transport = safeStr(data.transport, 'supabase_realtime', 40);
        if (Number.isFinite(data.onlineCount)) remoteOnlineCount = Math.max(1, Math.round(data.onlineCount));
        if (Array.isArray(data.peers)) {
          data.peers.forEach((p) => { addPeer(p, false); });
        }
      } else if (eventType === 'world.peer_join') {
        addPeer(data.peer || data, false);
      } else if (eventType === 'world.peer_leave') {
        removePeer(String(data.peerId || ''));
      } else if (eventType === 'world.peer_update') {
        applyRemoteState(data);
      } else if (eventType === 'world.peers_sync' && Array.isArray(data.peers)) {
        data.peers.forEach((p) => {
          if (peers.has(String(p.peerId))) applyRemoteState(p);
          else addPeer(p, false);
        });
      } else if (eventType === 'world.peer_emote') {
        const pid = String(data.peerId || '');
        const anim = EMOTE_TO_ANIM[data.emote] || 'wave';
        const p = peers.get(pid);
        if (p) {
          p.actor.playEmote(anim);
          if (anim === 'wave' && p.actor.group.position.distanceTo(localPlayer.group.position) < 9) {
            localPlayer.react('waved_at', { from: p.actor.group.position });
            if (localPlayer.emotion) localPlayer.emotion.lookAt(p.actor.group.position.clone().setY(p.actor.group.position.y + 1.45), 2.5);
          }
        }
        listeners.emote.forEach((fn) => { try { fn(pid, anim); } catch (_) {} });
      } else if (eventType === 'world.error') {
        listeners.error.forEach((fn) => { try { fn(data); } catch (_) {} });
      }
    }

    // Bind native `Slop.mp.onEvent` + web `message` + direct test hook
    let unsubMp = null;
    if (g.Slop && g.Slop.mp && typeof g.Slop.mp.onEvent === 'function') {
      unsubMp = g.Slop.mp.onEvent((evType, payload) => handleInbound(evType, payload));
    }
    const onWinMsg = (ev) => {
      let m = ev && ev.data;
      if (typeof m === 'string') {
        try { m = JSON.parse(m); } catch (_) { return; }
      }
      if (!m || typeof m !== 'object') return;
      if (m.type === 'mp-event' && typeof m.eventType === 'string') {
        handleInbound(m.eventType, m.payload);
      } else if (typeof m.type === 'string' && m.type.startsWith('world.')) {
        handleInbound(m.type, m);
      }
    };
    g.addEventListener('message', onWinMsg);
    g.__slopWorldReceive = handleInbound;

    // Emit initial `world.join` to native host (`live_game_player.dart` -> `WorldRoomClient`)
    emitBridge('world.join', {
      worldId,
      maxPlayers,
      spawn: { x: spawnPoint.x || 0, y: spawnPoint.y || 0, z: spawnPoint.z || 0 }
    });

    // Spawn lively ambient peers synchronously on Frame 0 (real 1:1 GLBs hot-swap cleanly right after local player!)
    if (opts.ambientPeers !== false) {
      const profiles = Array.isArray(opts.ambientProfiles) && opts.ambientProfiles.length > 0
        ? opts.ambientProfiles
        : selectAmbientProfilesForWorld(worldId);
      profiles.forEach((prof, idx) => {
        const startWp = ambientWaypoints.length > 0
          ? ambientWaypoints[(idx * 2) % ambientWaypoints.length]
          : { x: (idx - 1.5) * 3.4, y: 0, z: (spawnPoint.z || 0) - 2.5 - (idx % 2) * 3.0 };
        addPeer(Object.assign({}, prof, { x: startWp.x, y: startWp.y, z: startWp.z }), true, 70 + idx * 55);
      });
    }

    const raycaster = new THREE.Raycaster();
    const ndcVec = new THREE.Vector2();

    // Emotion: hear Slop.score / Slop.finished for the local player (silent if unavailable).
    let celebratedAt = -1e9;
    const nowSec = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
    let unwatchGame = null;
    const emoSdk = opts.emotion === false ? null : (opts.emotionSdk || g.SlopAvatarEmotion || null);
    if (emoSdk && typeof emoSdk.watchGame === 'function' && g.Slop) {
      try {
        unwatchGame = emoSdk.watchGame(g.Slop, { react: (e, d) => localPlayer.react(e, d) }, { wonRecently: () => nowSec() - celebratedAt < 3 });
      } catch (_) { unwatchGame = null; }
    }
    let nearbyAccum = 0;
    const nearbyList = [];
    function feedNearby(dt) {
      nearbyAccum += dt;
      if (nearbyAccum < 0.1) return;
      const step = nearbyAccum;
      nearbyAccum = 0;
      const lp = localPlayer.group.position;
      nearbyList.length = 0;
      peers.forEach((p) => {
        const pos = p.actor.group.position;
        const last = p._emoLast || { x: pos.x, z: pos.z };
        const speed = Math.hypot(pos.x - last.x, pos.z - last.z) / step;
        p._emoLast = { x: pos.x, z: pos.z };
        if (Math.abs(pos.x - lp.x) < 12 && Math.abs(pos.z - lp.z) < 12) nearbyList.push({ id: p.peerId, x: pos.x, y: pos.y, z: pos.z, speed });
      });
      const em = localPlayer.emotion;
      if (em) em.setNearby(nearbyList);
    }

    function updateAmbientPeer(p, dt) {
      p.roamPhase += dt;
      if (ambientWaypoints.length >= 2) {
        const cur = p.actor.group.position;
        const wp = ambientWaypoints[p.wpIdx % ambientWaypoints.length];
        if (p.wpWait > 0) {
          p.wpWait -= dt;
          p.actor.setMoveVelocity(0, 0, 0);
          p.actor.setGrounded(true);
          p.actor.update(dt);
          return;
        }
        const dx = wp.x - cur.x;
        const dz = wp.z - cur.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.35) {
          // No x/z snap: a 35 cm teleport reads as the feet skating.
          cur.y = wp.y;
          p.wpIdx = (p.wpIdx + 1) % ambientWaypoints.length;
          p.wpWait = wp.pause || (0.28 + Math.random() * 0.45);
          if (p.wpIdx === 0) {
            // Reached end -> loop cleanly back to start pad
            const s0 = ambientWaypoints[0];
            cur.set(s0.x + (Math.random() - 0.5) * 2.4, s0.y, s0.z + (Math.random() - 0.5) * 1.4);
          } else if (wp.emote && Math.random() < 0.55) {
            p.actor.playEmote(wp.emote);
          }
          p.actor.setMoveVelocity(0, 0, 0);
          p.actor.setGrounded(true);
          p.actor.update(dt);
          return;
        }
        const spd = wp.jump ? 5.6 : 4.2;
        const step = Math.min(dist, spd * dt);
        const dirX = dx / dist;
        const dirZ = dz / dist;
        cur.x += dirX * step;
        cur.z += dirZ * step;

        const prevWp = ambientWaypoints[(p.wpIdx - 1 + ambientWaypoints.length) % ambientWaypoints.length];
        const segLen = Math.max(0.5, Math.hypot(wp.x - prevWp.x, wp.z - prevWp.z));
        const frac = clamp(1 - dist / segLen, 0, 1);
        const baseY = prevWp.y + (wp.y - prevWp.y) * frac;
        const arcH = wp.jump ? Math.sin(frac * Math.PI) * (1.35 + Math.max(0, wp.y - prevWp.y) * 0.45) : 0;
        const prevY = cur.y;
        cur.y = baseY + arcH;
        const effVy = (cur.y - prevY) / Math.max(0.008, dt);
        p.actor.setMoveVelocity(dirX * spd, dirZ * spd, effVy);
        p.actor.setGrounded(!wp.jump || frac < 0.08 || frac > 0.92);
        p.actor.update(dt);
      } else {
        const cur = p.actor.group.position;
        const targetX = Math.sin(p.roamPhase * 0.45) * 5.0;
        const targetZ = Math.cos(p.roamPhase * 0.35) * 5.0;
        const dx = targetX - cur.x;
        const dz = targetZ - cur.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.3) {
          const spd = 2.6;
          cur.x += (dx / d) * spd * dt;
          cur.z += (dz / d) * spd * dt;
          p.actor.setMoveVelocity((dx / d) * spd, (dz / d) * spd, 0);
        } else {
          p.actor.setMoveVelocity(0, 0, 0);
        }
        p.actor.setGrounded(true);
        p.actor.update(dt);
      }
    }

    function update(rawDt, localState) {
      if (disposed) return;
      const dt = clamp(rawDt || 0.016, 0, 0.05);

      if (localState) {
        const pos = localState.position || localPlayer.group.position;
        const vel = localState.velocity || { x: 0, y: 0, z: 0 };
        localPlayer.group.position.set(pos.x, pos.y, pos.z);
        localPlayer.setMoveVelocity(vel.x || 0, vel.z || 0, vel.y || 0);
        if (typeof localState.grounded === 'boolean') localPlayer.setGrounded(localState.grounded);
        // The legs stand on the world the motor stands on: a motor state (world-feel
        // avatarState / characterState) carries its ground sampler and the platform
        // velocity. A sampler the World passed to join() itself always wins.
        if (!opts.groundHeightAt && typeof localState.groundHeightAt === 'function' && localState.groundHeightAt !== worldGround) {
          worldGround = localState.groundHeightAt;
          localPlayer.setGroundSampler(worldGround);
          // Bots and other players walk the same world.
          peers.forEach((pp) => { if (pp.actor && typeof pp.actor.setGroundSampler === 'function') pp.actor.setGroundSampler(worldGround); });
        }
        if (localState.supportVelocity && typeof localState.supportVelocity === 'object') {
          localPlayer.setSupportVelocity(localState.supportVelocity.x || 0, localState.supportVelocity.z || 0);
        }
        localPlayer.update(dt);

        // Throttled 10 Hz moving / 2 Hz idle state emit over `Slop.mp.emit('world.update', ...)`
        sendAccum += dt;
        const moved = Math.hypot(pos.x - lastSentX, pos.y - lastSentY, pos.z - lastSentZ) > 0.04 ||
                      Math.abs(shortestAngleDelta(lastSentYaw, localState.yaw || 0)) > 0.06;
        const interval = moved ? 0.10 : 0.50;
        if (sendAccum >= interval) {
          sendAccum = 0;
          seq = (seq + 1) & 0xffff;
          lastSentX = pos.x; lastSentY = pos.y; lastSentZ = pos.z;
          lastSentYaw = localState.yaw || 0;
          emitBridge('world.update', {
            seq,
            x: Math.round(pos.x * 100) / 100,
            y: Math.round(pos.y * 100) / 100,
            z: Math.round(pos.z * 100) / 100,
            vx: Math.round((vel.x || 0) * 100) / 100,
            vy: Math.round((vel.y || 0) * 100) / 100,
            vz: Math.round((vel.z || 0) * 100) / 100,
            yaw: Math.round((localState.yaw || 0) * 1000) / 1000,
            pitch: Math.round((localState.pitch || 0) * 1000) / 1000,
            grounded: localState.grounded !== false,
            sprinting: Boolean(localState.sprinting),
            jumping: Boolean(localState.jumping),
            emote: localState.emote || ''
          });
        }
      } else {
        localPlayer.update(dt);
      }

      if (localPlayer.emotion) feedNearby(dt);

      // Smoothly interpolate remote peers with bounded dead-reckoning & exact rendered velocity
      // (eliminates online remote-player foot sliding by matching gait velocity 1:1 to rendered displacement!)
      const interpAlpha = 1 - Math.exp(-14.0 * dt);
      const yawAlpha = 1 - Math.exp(-14.0 * dt);
      peers.forEach((p) => {
        if (p.isAmbient) {
          updateAmbientPeer(p, dt);
        } else {
          const cur = p.actor.group.position;
          const prevX = cur.x, prevY = cur.y, prevZ = cur.z;
          p.packetAge = (p.packetAge || 0) + dt;
          // Bounded dead-reckoning between 10 Hz network packets (decays smoothly after 160 ms)
          if (p.packetAge < 0.22) {
            const drFade = p.packetAge < 0.14 ? 1.0 : Math.max(0, 1.0 - (p.packetAge - 0.14) / 0.08);
            p.targetX = clamp(p.targetX + p.vx * dt * drFade, -200, 200);
            p.targetZ = clamp(p.targetZ + p.vz * dt * drFade, -200, 200);
          }
          cur.x += (p.targetX - cur.x) * interpAlpha;
          cur.y += (p.targetY - cur.y) * interpAlpha;
          cur.z += (p.targetZ - cur.z) * interpAlpha;
          const invDt = dt > 1e-4 ? (1 / dt) : 60;
          const rvx = (cur.x - prevX) * invDt;
          const rvy = (cur.y - prevY) * invDt;
          const rvz = (cur.z - prevZ) * invDt;
          // Smooth remote facing yaw (orient cleanly toward motion if running so peers never run backwards)
          const rSpd = Math.hypot(rvx, rvz);
          let wantYaw = Number.isFinite(p.targetYaw) ? p.targetYaw : p.actor.group.rotation.y;
          if (rSpd > 0.45 && Number.isFinite(wantYaw)) {
            const moveYaw = Math.atan2(rvx, rvz);
            const diffBack = Math.abs(shortestAngleDelta(wantYaw, moveYaw));
            if (diffBack > 2.25) wantYaw = moveYaw;
          }
          p.actor.group.rotation.y += shortestAngleDelta(p.actor.group.rotation.y, wantYaw) * yawAlpha;
          p.actor.setMoveVelocity(rvx, rvz, rvy);
          p.actor.setGrounded(p.grounded);
          p.actor.update(dt);
        }
      });
    }

    function playEmote(emoteId) {
      const anim = EMOTE_TO_ANIM[emoteId] || 'wave';
      if (anim === 'celebrate') celebratedAt = nowSec();
      if (typeof localPlayer.playEmote === 'function') {
        localPlayer.playEmote(anim);
      }
      emitBridge('world.emote', { emote: anim });
      listeners.emote.forEach((fn) => { try { fn(selfPeerId, anim); } catch (_) {} });
      // Nearby friendly ambient peers wave or celebrate back!
      const lp = localPlayer.group.position;
      peers.forEach((p) => {
        if (p.isAmbient && p.actor.group.position.distanceTo(lp) < 9.0) {
          p.actor.playEmote(anim === 'celebrate' ? 'celebrate' : 'wave');
        }
      });
      return anim;
    }

    function tapPlayer(peerId) {
      const p = peers.get(String(peerId || ''));
      if (!p) return null;
      emitBridge('world.tap_player', {
        peerId: p.peerId,
        userId: p.userId,
        handle: p.handle
      });
      listeners.playerTap.forEach((fn) => { try { fn(p); } catch (_) {} });
      return p;
    }

    function pickPeerAtNdc(ndcX, ndcY, camera) {
      if (!camera || peers.size === 0) return null;
      const targets = [];
      peers.forEach((p) => { if (p.hitMesh) targets.push(p.hitMesh); });
      if (targets.length === 0) return null;
      ndcVec.set(ndcX, ndcY);
      raycaster.setFromCamera(ndcVec, camera);
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length > 0 && hits[0].object && hits[0].object.userData) {
        return tapPlayer(hits[0].object.userData.worldPeerId);
      }
      return null;
    }

    function leave() {
      if (disposed) return;
      emitBridge('world.leave', {});
      disposed = true;
      if (typeof unsubMp === 'function') { try { unsubMp(); } catch (_) {} }
      if (typeof unwatchGame === 'function') { try { unwatchGame(); } catch (_) {} }
      g.removeEventListener('message', onWinMsg);
      Array.from(peers.keys()).forEach((id) => removePeer(id));
      try { localPlayer.dispose(); } catch (_) {}
    }

    return {
      version: WORLD_SDK_VERSION,
      worldId,
      get shardId() { return shardId; },
      get transport() { return transport; },
      get selfHandle() { return selfHandle; },
      localPlayer,
      update,
      playEmote,
      tapPlayer,
      pickPeerAtNdc,
      whenGlbsReady: () => Promise.all([
        localPlayer.glbReadyPromise,
        ...Array.from(peers.values()).map((p) => p.actor && p.actor.glbReadyPromise)
      ]),
      getPeers: () => Array.from(peers.values()),
      // Real people only (you included). Bots are never counted.
      getOnlineCount: () => Math.max(remoteOnlineCount, 1 + countHumanPeers()),
      // Other real people in this world (0 when you are alone with bots).
      getHumanPeerCount: () => Math.max(remoteOnlineCount - 1, countHumanPeers()),
      /** Lets the avatars' emotion layer skip work far from this camera. */
      setCamera(cam) {
        worldCamera.current = cam || null;
        localPlayer.setCamera(cam);
        peers.forEach((p) => { if (p.actor && typeof p.actor.setCamera === 'function') p.actor.setCamera(cam); });
      },
      onPeerJoin(fn) { if (typeof fn === 'function') listeners.peerJoin.push(fn); },
      onPeerLeave(fn) { if (typeof fn === 'function') listeners.peerLeave.push(fn); },
      onEmote(fn) { if (typeof fn === 'function') listeners.emote.push(fn); },
      onPlayerTap(fn) { if (typeof fn === 'function') listeners.playerTap.push(fn); },
      onError(fn) { if (typeof fn === 'function') listeners.error.push(fn); },
      leave
    };
  }

  return Object.freeze({
    version: WORLD_SDK_VERSION,
    EMOTES: Object.freeze(['wave', 'pose_shrug', 'pose_cool', 'pose_dance', 'celebrate']),
    join,
    createStylizedFallbackAvatar,
    createNametagSprite
  });
}));
