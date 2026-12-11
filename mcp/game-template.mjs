import {readFile} from 'node:fs/promises';
import {multiplayerContract,gameType} from './bundle-rules.mjs';
const targets={
 mobile:'Build for a portrait phone viewport. Use touch-first controls, mobile safe areas, and never require a keyboard or mouse.',
 desktop:'Build for a responsive desktop viewport. Use keyboard and mouse controls and make the complete playfield fit without clipping.',
 'cross-platform':'Build one responsive game for phone and desktop. Provide equivalent touch controls and keyboard/mouse controls over one shared game state.',
};
const index=target=>'<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="slop-runtime" content="creator-v1"><meta name="slop-target" content="'+target+'"><title>Pocket Bounce</title></head><body><script src="slop.js"></script><script src="game.js"></script></body></html>';
const game=`const surface=Slop.create({background:'#faf3e8'}),ctx=surface.ctx;
let points=0,finished=false,announced=false,keyHeld=false;
Slop.onRestart(()=>{points=0;finished=false;keyHeld=false;Slop.score(0);});
Slop.loop(({time,width,height})=>{
 const keyDown=Slop.input.keys.has('Space')||Slop.input.keys.has('Enter');
 if((Slop.input.pressed||keyDown&&!keyHeld)&&!finished){points++;Slop.score(points);Slop.haptic('light');}
 keyHeld=keyDown;
 ctx.fillStyle='#faf3e8';ctx.fillRect(0,0,width,height);
 ctx.fillStyle='#302a3d';ctx.textAlign='center';ctx.font='bold 44px system-ui';ctx.fillText(points,width/2,height*.16);
 const y=height*.56-Math.abs(Math.sin(time*2.4))*36;
 ctx.fillStyle='#faaa47';ctx.beginPath();ctx.arc(width/2,y,48,0,Math.PI*2);ctx.fill();
 if(!points){ctx.fillStyle='#302a3d';ctx.font='bold 18px system-ui';ctx.fillText('Tap to bounce',width/2,height*.80);}
 if(!announced){announced=true;Slop.ready();}
 if(points>=10&&!finished){finished=true;Slop.finished(points);}
});`;
async function arcadeTemplate({target_platform='cross-platform'}={}){if(!Object.hasOwn(targets,target_platform))throw new Error('Choose mobile, desktop, or cross-platform.');const instructions=`Start from these files. ${targets[target_platform]} Keep slop.js unchanged and include both meta tags. Call Slop.ready only after the first usable rendered frame, Slop.score during play, and Slop.finished once at real game over. Use Slop.onRestart, Slop.loop and Slop.input so native/web pause, resume, pointer, keyboard and touch controls work. Render changing gameplay on a canvas so Slop can record real gameplay frames directly as a 30 fps H.264 MP4: 720×1280 portrait or 1280×720 landscape, plus a poster. Never convert a GIF into the feed video; GIFs are legacy compatibility only. Feed framing and HUD: preserve the full canvas with adaptive contain fitting across screen shapes, never crop gameplay or controls. Keep the player, targets and HUD inside the centered ~80% of the width and frame the camera/playfield slightly wide rather than tight. HUD = one big score or number near top-center plus at most 1-2 small icons (lives, a thin progress bar); no sentences, no \"SCORE:\"/\"LEVEL:\" labels, no stat panels in the corners. A control hint is at most 4 words and disappears on the first input; in-game callouts (combo, +10, PERFECT) are 1-2 words and fade quickly. Keep drafts private unless the owner explicitly submits for review or enables Auto-publish for this connection; publication still requires accepted recorded video. Sandbox rules: the game runs in an opaque-origin sandbox, so localStorage/sessionStorage/indexedDB throw and network requests are blocked; ship every file in the bundle (file names: letters, digits, _ or -, one html/js/css/json/svg/txt extension). The only external library is three.js r128 via Slop.three(); for 3D call Slop.create({renderer:'3d'}), render into surface.canvas with new THREE.WebGLRenderer({canvas:surface.canvas,preserveDrawingBuffer:true}) or recorded video and poster capture come back black. Slop captures the largest canvas, so keep one on-screen canvas that visibly moves even before input. Slop owns the start screen, pause, mute, settings, restart, and game-over card: do not draw a title, tap-to-start, play-again screen, DOM Pause/Mute/Settings/How-to-Play buttons, or multi-word instruction walls; at game over call Slop.finished once and keep animating until Slop.onRestart. slop.js calls preventDefault on pointerdown, so use pointer events, not mousedown or mouseup. On desktop, preventDefault wheel events so the page does not scroll, and give pointer lock a fallback. Slop.haptic is limited to 8 per second. Run slop_check_bundle before slop_send_draft.`;return {runtime:'creator-v1',target_platform,instructions,files:{'index.html':index(target_platform),'slop.js':await readFile(new URL('./runtime/creator-v1.js',import.meta.url),'utf8'),'slop-platform.json':JSON.stringify({target_platform}),'game.js':game}};}

const persistentGame=`async function boot(){
 const save=await Slop.persist({
  version:1,
  run:{floor:1,steps:0,__label:'Floor 1'},
  profile:{bestFloor:1,totalSteps:0},
  migrate(old,fromVersion,scope){return old;}
 });
 const surface=Slop.create({background:'#0c120d'}),ctx=surface.ctx;
 let finished=false,announced=false,keyHeld=false;
 Slop.onRestart(()=>{finished=false;keyHeld=false;Slop.score(0);});
 Slop.loop(({time,width,height})=>{
  const keyDown=Slop.input.keys.has('Space')||Slop.input.keys.has('Enter');
  if(!finished&&(Slop.input.pressed||keyDown&&!keyHeld)){
   save.run.steps++;save.profile.totalSteps++;save.commit();
   if(save.run.steps%5===0){
    save.run.floor++;save.run.__label='Floor '+save.run.floor;
    save.profile.bestFloor=Math.max(save.profile.bestFloor,save.run.floor);
    save.checkpoint(save.run.__label);
   }
   Slop.score(save.run.floor);
   if(save.run.floor>=5){finished=true;Slop.finished(save.run.floor);}
  }
  keyHeld=keyDown;
  ctx.fillStyle='#0c120d';ctx.fillRect(0,0,width,height);
  ctx.fillStyle='#c6ff5e';ctx.font='bold 40px system-ui';ctx.textAlign='center';
  ctx.fillText(save.run.floor,width/2,height*.16);
  ctx.beginPath();ctx.arc(width/2,height*.56-Math.abs(Math.sin(time*2))*25,38,0,Math.PI*2);ctx.fill();
  if(!announced){announced=true;Slop.ready();}
 });
}
boot().catch(error=>{console.error('Slop World could not open',error);});`;
export const AVATAR_ANIMATION_CONTRACT = Object.freeze({
  layers: [
    'Layer 1: 96-Clip Mocap Locomotion + setTurnRate(radPerSec) automatic banking & head/torso anticipation',
    'Layer 2: 36 Interruptible Actions via actor.setState(state, on, opts) & actor.act(action, opts)',
    'Layer 3: Analytic 2-Bone Foot/Hand IK inside actor.onPose(\'face\', fn) with smooth sportRigWeight crossfade & landing squash',
    'Layer 4: Expressive Face/Body Reactions via actor.react(event) + active GPU hair/cloth secondary springs'
  ],
  action_states: [
    'dash', 'roll', 'slide', 'dive', 'crouch', 'double_jump', 'wall_slide', 'wall_jump',
    'ledge_hang', 'ledge_climb', 'climb', 'swim', 'glide', 'ground_pound', 'swing', 'carry', 'ride'
  ],
  action_one_shots: ['shove', 'punch', 'kick', 'throw', 'catch', 'lunge', 'pickup', 'use'],
  action_reactions: ['hit_react', 'tumble', 'land_hard', 'get_up', 'stunned', 'frozen', 'fall_out', 'splash', 'respawn', 'victory', 'defeat'],
  emotion_events: [
    'hit', 'hit_hard', 'knocked_out', 'respawned', 'scored', 'won', 'lost', 'near_miss',
    'falling', 'landed_hard', 'picked_up', 'idle_long', 'player_near', 'waved_at',
    'time_low', 'first_place', 'last_place', 'cold', 'embarrassed'
  ],
  mocap_clips: [
    'Crouch_Idle_Loop', 'Crouch_Fwd_Loop', 'Driving_Loop', 'Swim_Idle_Loop', 'Swim_Fwd_Loop',
    'Slide_Start', 'Slide_Loop', 'Slide_Exit', 'ClimbUp_1m_RM', 'Roll', 'Walk_Carry_Loop', 'LayToIdle'
  ]
});

export const AVATAR_SDK_GUIDE = `# Slop 3D Avatar & World Toolkit (\`SlopAvatarSDK\` + \`SlopWorldSDK\`)

## Natural-Language 3D World Builder Workflow
When a creator describes **any 3D game in plain English** (racing, parkour, skatepark, snowboarding, waterpark, battle arena, wingsuit, obstacle course, social hangout):
1. Call \`slop_game_template\` with \`game_type: "single-player", avatar_world: true, target_platform: "cross-platform"\` to get the landscape-first 3D Slop Avatar World starter with \`slop.js\`, \`slop-avatar-sdk.js\`, and \`slop-world-sdk.js\` pre-bundled.
2. Build a complete, rich, cel-shaded **Landscape-First (\`820x340\` & \`1280x720\`) 3D Slop Avatar World** using the exact 4-Layer Animation Engine, 8-player \`SlopWorldSDK.join\` pattern, and iOS WKWebView \`resolveGlbBaseUrl()\` below. Keep total bundle size **strictly \`< 4 MB\`** (first-load \`<= 5 MB\`).
3. Verify locally with \`slop_check_bundle\` (zero problems, zero warnings), then upload via \`slop_send_draft\` (and \`slop_publish\` when the user wants it live).

---

## Non-Negotiable Runtime, iOS WKWebView & Rendering Rules
- **Runtime Meta Tag (HYPHEN, NEVER COLON!):**
  - MCP persistent Avatar Worlds (\`slop.spec.json\` with \`persistent: true\` + \`await Slop.persist(...)\` + \`save.commit()\`/\`save.checkpoint()\`, which unlocks the 8 MB per-file budget for \`slop-avatar-sdk.js\`): use \`<meta name="slop-runtime" content="persistent-v1">\`.
  - Standalone single-file Creator Worlds (\`< 4 MB\`): use \`<meta name="slop-runtime" content="creator-v1">\`.
  - **NEVER** write a colon (\`creator:v1\` or \`persistent:v1\`) — always hyphen!
- **Exact Working iOS WKWebView + Chrome \`resolveGlbBaseUrl()\`** (NEVER gate on the removed \`SlopBridge\` global!):
  \`\`\`js
  function resolveGlbBaseUrl() {
    const g = window;
    if (typeof g.__slopAvatarGlbBaseUrl === 'string' && g.__slopAvatarGlbBaseUrl) return g.__slopAvatarGlbBaseUrl;
    const pb = new URLSearchParams((g.location && g.location.search) || '').get('glbBase');
    if (pb && /^(\\/|https?:\\/\\/|slop-)/i.test(pb)) return pb;
    if (!g.SlopAvatarSDK) return '';
    if (g.Slop && g.Slop.mp && typeof g.Slop.mp.emit === 'function' && (
      g.__slopPlayer || g.SlopAvatar2D ||
      (g.location && (g.location.hostname === 'slop.game' || g.location.protocol === 'slop-asset:'))
    )) return 'slop-bridge://avatars/glb';
    if (g.location && (g.location.hostname === '127.0.0.1' || g.location.hostname === 'localhost')) return '../../../assets/avatars/glb';
    return '';
  }
  \`\`\`
- **ZERO Dynamic \`PointLight.visible\` Toggling:** Keep every \`THREE.PointLight\` permanently \`light.visible = true\` and animate \`light.intensity = 0\` when idle (toggling \`.visible\` triggers full shader recompilation hitches on iOS WKWebView).
- **WebGL Capture:** Always create \`new THREE.WebGLRenderer({ canvas: surface.canvas, antialias: true, preserveDrawingBuffer: true })\` and call \`Slop.ready()\` after the first rendered frame.
- **Landscape-First UI + \`.swh-rotate\` Portrait Gate:** Design HUD & touch controls for \`820x340\` (mobile landscape) and \`1280x720\` (16:9). Keep HUD minimal at top-center, floating left-thumb joystick on the left, frosted tactile action buttons bottom-right, and mount a \`.swh-rotate\` portrait gate whenever \`innerHeight > innerWidth && innerWidth >= 200\` (auto-hidden when \`?cover=1\` / \`?preview=1\` / \`?capture=1\`).

---

## 8-Player \`SlopWorldSDK.join\` Multiplayer + Smart Bots Pattern
Spawn the local player's **exact customized 83-GLB 3D Slop Avatar** plus **7 animated bots** that cleanly yield seats when real multiplayer peers join:
\`\`\`js
const glbBaseUrl = resolveGlbBaseUrl();
const world = await window.SlopWorldSDK.join({
  THREE, scene, worldId: 'my-3d-world', maxPlayers: 8,
  spawnPoint: { x: 0, y: 0, z: 0 },
  glbBaseUrl, avatarSdk: window.SlopAvatarSDK,
  autoLodOutlineCutoff: 8, ambientPeers: false,
  height: 1.80, maxRunSpeed: 5.5, sprintSpeed: 7.2,
  autoRotateToVelocity: false, camera
});
const localPlayer = world.localPlayer; // Real full-body customized Slop Avatar!

// Spawn 7 distinct rival bots (use valid core GLB IDs from SlopAvatarSDK.GLB_ALLOWLIST)
const bot = await window.SlopAvatarSDK.spawnPlayableSlopAvatar(THREE, null, {
  gender: 'female', skinTone: 'fair', hairId: 'f_ponytail_sakura', hairColor: 'sakura',
  jacketId: 'jacket_cyber_haori', jacketColor: 'hotpink', gearId: 'gear_cat_headphones',
  crownTier: 'none', expression: 'hype'
}, { glbBaseUrl, height: 1.80, quality: 'low', footIK: false, contactShadow: false, autoAddToScene: false, autoRotateToVelocity: false });

// Yield/restore bot seats seamlessly when real friends join the room
world.onPeerJoin((peer) => { /* hide one active bot & bind peer.peerId */ });
world.onPeerLeave((peer) => { /* restore the yielded bot seat */ });
\`\`\`

---

## 4-Layer Slop Character Animation Engine (AAA Fluidity)
Combine all 4 layers so every Slop Avatar moves like a flagship console character (zero stiff sine-wave walking, zero robotic snap-turning):

### Layer 1 — 96-Clip Mocap Locomotion + \`setTurnRate\` Banking
Damp velocity and facing yaw exponentially (\`1 - Math.exp(-k * dt)\`, \`k = 10..14\`), feed \`setMoveVelocity(vx, vz, vy)\` (note: **\`vz\` is the 2nd arg, \`vy\` is the 3rd arg!**), and call \`actor.setTurnRate(radPerSec)\` **every frame** so automatic body banking (\`turnBankNorm\`), torso/head anticipation lead, and pivot-turn blends run natively:
\`\`\`js
const actor = player.actor || player;
const damp = 1 - Math.exp(-12 * dt);
velX += (wantVx - velX) * damp;
velZ += (wantVz - velZ) * damp;
const prevYaw = yaw;
yaw = prevYaw + shortestAngle(prevYaw, targetYaw) * (1 - Math.exp(-12 * dt));
const turnRate = shortestAngle(prevYaw, yaw) / Math.max(0.001, dt);

player.setGrounded(grounded);
player.setMoveVelocity(velX, velZ, velY); // (vx, vz, vy)!
if (typeof actor.setTurnRate === 'function') actor.setTurnRate(turnRate);
\`\`\`
Built-in mocap clips include: \`Crouch_Idle_Loop\`, \`Crouch_Fwd_Loop\`, \`Driving_Loop\`, \`Swim_Idle_Loop\`, \`Swim_Fwd_Loop\`, \`Slide_Start\`, \`Slide_Loop\`, \`Slide_Exit\`, \`ClimbUp_1m_RM\`, \`Roll\`, \`Walk_Carry_Loop\`, \`LayToIdle\`.

### Layer 2 — 36 Interruptible Actions (\`setState\` & \`act\`)
- **Sustained states** (\`actor.setState(name, true/false, opts)\` — 17 states): \`dash\`, \`roll\`, \`slide\`, \`dive\`, \`crouch\`, \`double_jump\`, \`wall_slide\`, \`wall_jump\`, \`ledge_hang\`, \`ledge_climb\`, \`climb\`, \`swim\`, \`glide\`, \`ground_pound\`, \`swing\`, \`carry\`, \`ride\`.
- **One-shot attacks/moves** (\`actor.act(name, opts)\` — 8 moves): \`shove\`, \`punch\`, \`kick\`, \`throw\`, \`catch\`, \`lunge\`, \`pickup\`, \`use\`.
- **Physical reactions** (\`actor.act(name, opts)\` — 11 reactions): \`hit_react\`, \`tumble\`, \`land_hard\`, \`get_up\`, \`stunned\`, \`frozen\`, \`fall_out\`, \`splash\`, \`respawn\`, \`victory\`, \`defeat\`.
- **Weapons**: \`const gun = SlopAvatarSDK.createSlopWeapon(THREE, 'rifle' | 'blaster' | 'pistol'); const arms = SlopAvatarSDK.equipSlopWeapon(player, gun); arms.fire();\`

### Layer 3 — Analytic 2-Bone Foot/Hand IK inside \`actor.onPose('face', fn)\`
For custom sports/vehicles/parkour (skateboards, snowboards, steering wheels, cube stacks, wingsuits, aerial leaps), hook \`actor.onPose('face', fn)\` **AFTER mixer evaluation**, disable default ground foot IK (\`actor.setFootIK(false)\`), and smoothly crossfade \`sportRigWeight\` (\`0 -> 1\`) over the live \`J_Bip_*\` skeleton (\`jbipchips\`, \`jbipcspine\`, \`jbipcchest\`, \`jbipcupperchest\`, \`jbipcneck\`, \`jbipchead\`, \`jbipl/rshoulder\`, \`upperarm\`, \`lowerarm\`, \`hand\`, \`upperleg\`, \`lowerleg\`, \`foot\`, \`toebase\`):
\`\`\`js
function attachSportRigIK(THREE, actor) {
  const b = actor && actor.bones;
  if (!b || !b.jbipchips || !b.jbiplupperleg || !b.jbiprupperleg || !b.jbipllowerleg || !b.jbiprlowerleg || !b.jbiplfoot || !b.jbiprfoot) return null;
  if (typeof actor.setFootIK === 'function') actor.setFootIK(false);
  const rig = { weight: 0, squashDip: 0, leanX: 0, bankZ: 0, footTargetL: new THREE.Vector3(), footTargetR: new THREE.Vector3() };
  const qTmp = new THREE.Quaternion(), eTmp = new THREE.Euler();
  const restHipY = b.jbipchips.userData?.restPos?.y ?? b.jbipchips.position.y;
  rig.unsub = actor.onPose('face', () => {
    // Impact-scaled landing squash dip (runs cleanly at any IK weight)
    if (Math.abs(rig.squashDip) > 0.002) b.jbipchips.position.y = restHipY + rig.squashDip;
    if (rig.weight <= 0.005) return;
    // Crossfade athletic torso lean/bank & custom limb targets smoothly by rig.weight (0..1)
    eTmp.set(rig.leanX, 0, rig.bankZ);
    qTmp.setFromEuler(eTmp);
    if (b.jbipcspine) b.jbipcspine.quaternion.slerp(qTmp, rig.weight * 0.55);
    if (b.jbipcchest) b.jbipcchest.quaternion.slerp(qTmp, rig.weight * 0.45);
    b.jbipchips.updateMatrixWorld(true);
  });
  return rig;
}
\`\`\`
For full locked foot/hand placement (e.g., feet locked to a skateboard/snowboard or hands gripping a steering wheel), snapshot \`restP\`/\`restQ\` in \`actor.root\` local space and run a 2-bone law-of-cosines IK solve (\`ik(hip, target, l1, l2, kneePole)\`) inside \`actor.onPose('face', ...)\`, then flush \`bones[hipsI].updateMatrixWorld(true)\` so secondary hair/jacket springs stay 100% locked!

### Layer 4 — Expressive Face/Body Reactions + GPU Hair/Cloth Springs
Call \`actor.react(event)\` on gameplay beats (\`'scored'\`, \`'near_miss'\`, \`'hit'\`, \`'hit_hard'\`, \`'landed_hard'\`, \`'picked_up'\`, \`'won'\`, \`'lost'\`, \`'first_place'\`, \`'time_low'\`), and keep \`world.update(dt)\` + bot \`ctrl.update(dt)\` running every frame so GPU hair, jacket hem, and gear springs react dynamically!

## Scoring & End-of-Run Contract
- Emit live \`Slop.score(n)\` as points climb.
- Persist progress with \`await Slop.persist(...)\` BEFORE \`Slop.ready()\`, calling \`save.commit()\` and \`save.checkpoint(label)\` on milestones.
- At end of run, emit \`Slop.score(final)\` and \`Slop.finished(final)\` (or \`Slop.gameOver(final, { headline })\` with \`Slop.finished(final)\` fallback), and reset cleanly in \`Slop.onRestart(...)\`.`;

const avatarWorldIndex = target => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="slop-runtime" content="persistent-v1">
<meta name="slop-target" content="${target}">
<title>Slop 3D Avatar World</title>
<style>
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  html, body { margin: 0; width: 100%; height: 100%; overflow: hidden; overscroll-behavior: none; touch-action: none; user-select: none; -webkit-user-select: none; background: #0e1634; font-family: ui-rounded, "SF Pro Rounded", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
  #hud-top { position: fixed; top: max(10px, env(safe-area-inset-top, 0px)); left: 50%; transform: translateX(-50%); z-index: 12; pointer-events: none; text-align: center; color: #fff; text-shadow: 0 2px 0 #101936, 0 4px 14px rgba(0,0,0,0.45); }
  #hud-score { font-size: 28px; font-weight: 900; line-height: 1; font-variant-numeric: tabular-nums; }
  #hud-sub { font-size: 11px; font-weight: 800; letter-spacing: 0.08em; opacity: 0.9; text-transform: uppercase; margin-top: 2px; }
  #steer-ring { position: fixed; width: 92px; height: 92px; margin: -46px 0 0 -46px; border-radius: 50%; border: 2.5px solid rgba(255,255,255,0.62); background: rgba(16,28,58,0.28); pointer-events: none; z-index: 14; opacity: 0; transition: opacity 90ms ease; }
  #steer-ring.on { opacity: 1; }
  #steer-knob { position: absolute; left: 50%; top: 50%; width: 34px; height: 34px; border-radius: 50%; transform: translate(-50%,-50%); background: rgba(255,255,255,0.92); border: 2px solid #101936; }
  #controls { position: fixed; right: max(14px, env(safe-area-inset-right, 0px)); bottom: max(10px, env(safe-area-inset-bottom, 0px)); z-index: 15; display: flex; align-items: flex-end; gap: 10px; pointer-events: none; }
  .act-btn { pointer-events: auto; appearance: none; border-radius: 50%; border: 2.5px solid rgba(255,255,255,0.72); color: #fff; font: 900 12px/1 inherit; letter-spacing: 0.04em; cursor: pointer; touch-action: none; backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); box-shadow: 0 3px 0 #101936; }
  .act-btn:active { transform: translateY(2px) scale(0.93); }
  #btn-jump { width: 64px; height: 64px; background: linear-gradient(155deg, rgba(64,224,255,0.92), rgba(42,126,255,0.92)); }
  #btn-dash { width: 52px; height: 52px; font-size: 10.5px; background: linear-gradient(155deg, rgba(255,96,216,0.90), rgba(132,64,255,0.92)); }
  .swh-rotate { position: fixed; inset: 0; z-index: 99; display: none; flex-direction: column; align-items: center; justify-content: center; gap: 10px; background: rgba(8,12,28,0.94); color: #fff; text-align: center; padding: 24px; }
  .swh-rotate.swh-rotate-on { display: flex; }
  .swh-rotate-title { font-size: 20px; font-weight: 900; }
  .swh-rotate-sub { font-size: 13px; opacity: 0.78; }
  @media (orientation: landscape) and (max-height: 360px) { #btn-jump { width: 58px; height: 58px; } #btn-dash { width: 46px; height: 46px; } }
</style>
</head>
<body>
<div id="hud-top"><div id="hud-score">0</div><div id="hud-sub">ARENA · 8 PLAYERS</div></div>
<div id="steer-ring"><div id="steer-knob"></div></div>
<div id="controls">
  <button id="btn-dash" class="act-btn" type="button">DASH</button>
  <button id="btn-jump" class="act-btn" type="button">JUMP</button>
</div>
<div class="swh-rotate" id="rotate-gate" role="status" aria-live="polite">
  <div class="swh-rotate-title">Turn your phone</div>
  <div class="swh-rotate-sub">Slop 3D Worlds play in landscape</div>
</div>
<script src="slop.js"></script>
<script src="slop-avatar-sdk.js"></script>
<script src="slop-world-sdk.js"></script>
<script src="game.js"></script>
</body>
</html>`;

const avatarWorldGame = `// Slop Landscape-First 3D Avatar World Starter (8 Players + 4-Layer Animation Engine)
const g = window;
const params = new URLSearchParams((g.location && g.location.search) || '');
const COVER_MODE = params.get('cover') === '1' || params.get('preview') === '1' || params.get('capture') === '1';

// Exact iOS WKWebView + Chrome GLB resolver (mirrors drum_roll_3d)
function resolveGlbBaseUrl() {
  if (typeof g.__slopAvatarGlbBaseUrl === 'string' && g.__slopAvatarGlbBaseUrl) return g.__slopAvatarGlbBaseUrl;
  const pb = params.get('glbBase');
  if (pb && /^(\\/|https?:\\/\\/|slop-)/i.test(pb)) return pb;
  if (!g.SlopAvatarSDK) return '';
  if (g.Slop && g.Slop.mp && typeof g.Slop.mp.emit === 'function' && (
    g.__slopPlayer || g.SlopAvatar2D ||
    (g.location && (g.location.hostname === 'slop.game' || g.location.protocol === 'slop-asset:'))
  )) return 'slop-bridge://avatars/glb';
  if (g.location && (g.location.hostname === '127.0.0.1' || g.location.hostname === 'localhost')) return '../../../assets/avatars/glb';
  return '';
}

function shortestAngle(from, to) {
  let d = (to - from + Math.PI) % (Math.PI * 2);
  if (d < 0) d += Math.PI * 2;
  return d - Math.PI;
}

// Layer 3: Crossfaded athletic pose & landing-squash IK inside actor.onPose('face')
function attachParkourRigIK(THREE, actor) {
  const b = actor && actor.bones;
  if (!b || !b.jbipchips) return null;
  if (typeof actor.setFootIK === 'function') { try { actor.setFootIK(false); } catch (_) {} }
  const restHipY = (b.jbipchips.userData && b.jbipchips.userData.restPos) ? b.jbipchips.userData.restPos.y : b.jbipchips.position.y;
  const qLean = new THREE.Quaternion(), eLean = new THREE.Euler();
  const rig = { weight: 0, squashDip: 0, leanX: 0, bankZ: 0 };
  rig.unsub = actor.onPose('face', () => {
    if (Math.abs(rig.squashDip) > 0.002) b.jbipchips.position.y = restHipY + rig.squashDip;
    if (rig.weight > 0.005) {
      eLean.set(rig.leanX, 0, rig.bankZ);
      qLean.setFromEuler(eLean);
      if (b.jbipcspine) b.jbipcspine.quaternion.slerp(qLean, rig.weight * 0.5);
      if (b.jbipcchest) b.jbipcchest.quaternion.slerp(qLean, rig.weight * 0.4);
    }
    b.jbipchips.updateMatrixWorld(true);
  });
  return rig;
}

const BOT_LOOKS = [
  { gender: 'female', skinTone: 'fair', hairId: 'f_ponytail_sakura', hairColor: 'sakura', jacketId: 'jacket_cyber_haori', jacketColor: 'hotpink', gearId: 'gear_cat_headphones', crownTier: 'none', expression: 'hype' },
  { gender: 'male', skinTone: 'peach', hairId: 'm_swept_cobalt', hairColor: 'cobalt', jacketId: 'jacket_chrome_puffer', jacketColor: 'cobalt', gearId: 'gear_cyber_visor', crownTier: 'none', expression: 'cool' },
  { gender: 'female', skinTone: 'olive', hairId: 'f_twintails_crimson', hairColor: 'crimson', jacketId: 'jacket_tech_zip', jacketColor: 'violet', gearId: 'gear_goggles', crownTier: 'none', expression: 'smirk' },
  { gender: 'male', skinTone: 'chestnut', hairId: 'm_locs_gold', hairColor: 'amber', jacketId: 'jacket_varsity_bomber', jacketColor: 'gold', gearId: 'gear_shades', crownTier: 'none', expression: 'happy' },
  { gender: 'female', skinTone: 'espresso', hairId: 'f_bob_midnight', hairColor: 'violet', jacketId: 'jacket_moto_racer', jacketColor: 'hivis', gearId: 'gear_headphones', crownTier: 'none', expression: 'fierce' },
  { gender: 'male', skinTone: 'fair', hairId: 'm_wolf_silver', hairColor: 'silver', jacketId: 'jacket_tactical', jacketColor: 'crimson', gearId: 'gear_beanie', crownTier: 'none', expression: 'cool' },
  { gender: 'female', skinTone: 'warm_tan', hairId: 'f_layered_clip', hairColor: 'honey', jacketId: 'jacket_hoodie', jacketColor: 'sage', gearId: 'gear_halo', crownTier: 'none', expression: 'happy' }
];

async function boot() {
  // 1. Durable World state (must await Slop.persist BEFORE Slop.ready!)
  const save = await Slop.persist({
    version: 1,
    run: { score: 0, orbs: 0, __label: 'Sky Arena' },
    profile: { bestScore: 0, totalOrbs: 0 },
    migrate: (old) => old
  });

  // 2. Landscape-first portrait gate (.swh-rotate)
  const rotateGate = document.getElementById('rotate-gate');
  const hudTop = document.getElementById('hud-top');
  const hudScore = document.getElementById('hud-score');
  const controls = document.getElementById('controls');
  const steerRing = document.getElementById('steer-ring');
  const steerKnob = document.getElementById('steer-knob');
  if (COVER_MODE) {
    if (hudTop) hudTop.style.display = 'none';
    if (controls) controls.style.display = 'none';
  }
  function syncOrientationGate() {
    if (!rotateGate || COVER_MODE) return;
    const portrait = g.innerHeight > g.innerWidth && g.innerWidth >= 200;
    g.__slopPortraitLocked = portrait;
    rotateGate.classList.toggle('swh-rotate-on', portrait);
  }
  syncOrientationGate();
  g.addEventListener('resize', syncOrientationGate);

  // 3. Renderer, Scene & Lighting (NEVER toggle PointLight.visible dynamically!)
  const THREE = await Slop.three();
  const surface = Slop.create({ renderer: '3d', background: '#14244d' });
  const renderer = new THREE.WebGLRenderer({ canvas: surface.canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(g.devicePixelRatio || 1, 1.75));
  renderer.setSize(surface.width || g.innerWidth || 820, surface.height || g.innerHeight || 340, false);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x14244d);
  scene.fog = new THREE.Fog(0x14244d, 36, 120);
  scene.add(new THREE.HemisphereLight(0xcce6ff, 0x3b4e78, 1.05));
  const sun = new THREE.DirectionalLight(0xfff5e0, 1.45);
  sun.position.set(12, 22, 10);
  scene.add(sun);
  const pulseLight = new THREE.PointLight(0x4fd6ff, 0.0, 16, 1.6);
  pulseLight.visible = true; // Always visible; animate .intensity only!
  scene.add(pulseLight);

  // Sculpted Arena Floor + Glowing Rim Ring + Collectible Orbs
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(20, 21.5, 1.2, 40),
    new THREE.MeshStandardMaterial({ color: 0x263868, roughness: 0.42, metalness: 0.25 })
  );
  floor.position.y = -0.6;
  scene.add(floor);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(20.1, 0.22, 10, 48),
    new THREE.MeshBasicMaterial({ color: 0x4fd6ff })
  );
  rim.rotation.x = Math.PI * 0.5;
  scene.add(rim);

  const orbGeo = new THREE.OctahedronGeometry(0.45, 0);
  const orbMat = new THREE.MeshStandardMaterial({ color: 0xffdf5a, emissive: 0xff9b26, emissiveIntensity: 0.75, roughness: 0.2 });
  const orbs = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const m = new THREE.Mesh(orbGeo, orbMat);
    m.position.set(Math.cos(a) * 11, 1.1, Math.sin(a) * 11);
    scene.add(m);
    orbs.push({ mesh: m, angle: a, collected: false });
  }

  const camera = new THREE.PerspectiveCamera(56, (surface.width || 820) / Math.max(1, surface.height || 340), 0.1, 220);

  // 4. Join 8-Player World + Spawn 7 Bots Yielding Seats to Real Peers
  const glbBaseUrl = resolveGlbBaseUrl();
  const world = await g.SlopWorldSDK.join({
    THREE, scene, worldId: 'custom-avatar-world', maxPlayers: 8,
    spawnPoint: { x: 0, y: 0, z: 0 },
    glbBaseUrl, avatarSdk: g.SlopAvatarSDK,
    autoLodOutlineCutoff: 8, ambientPeers: false,
    height: 1.80, maxRunSpeed: 5.8, sprintSpeed: 8.2,
    autoRotateToVelocity: false, camera
  });
  const localPlayer = world.localPlayer;
  let localRig = attachParkourRigIK(THREE, localPlayer.actor || localPlayer);
  if (localPlayer.glbReadyPromise) {
    localPlayer.glbReadyPromise.then((ok) => { if (ok) localRig = attachParkourRigIK(THREE, localPlayer.actor || localPlayer); }).catch(() => {});
  }

  const bots = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const bState = {
      idx: i, x: Math.cos(a) * 8, z: Math.sin(a) * 8, yaw: a + Math.PI * 0.5,
      vx: 0, vz: 0, orbitAngle: a, orbitR: 6.5 + (i % 3) * 3.5, speed: 4.4 + (i % 3) * 0.7,
      ctrl: null, rig: null, dropped: false, peerId: null
    };
    if (g.SlopAvatarSDK && typeof g.SlopAvatarSDK.spawnPlayableSlopAvatar === 'function') {
      g.SlopAvatarSDK.spawnPlayableSlopAvatar(THREE, scene, BOT_LOOKS[i % BOT_LOOKS.length], {
        glbBaseUrl, height: 1.80, quality: 'low', footIK: false, contactShadow: false, autoRotateToVelocity: false
      }).then((real) => {
        bState.ctrl = real;
        bState.rig = attachParkourRigIK(THREE, real.actor || real);
        if (bState.dropped && real.group) real.group.visible = false;
      }).catch(() => {});
    }
    bots.push(bState);
  }
  world.onPeerJoin((peer) => {
    if (!peer || peer.isBot || peer.isAmbient) return;
    const seat = bots.slice().reverse().find((b) => !b.dropped);
    if (seat) { seat.dropped = true; seat.peerId = peer.peerId; if (seat.ctrl && seat.ctrl.group) seat.ctrl.group.visible = false; }
  });
  world.onPeerLeave((peer) => {
    const seat = bots.find((b) => b.dropped && b.peerId === (peer && peer.peerId));
    if (seat) { seat.dropped = false; seat.peerId = null; if (seat.ctrl && seat.ctrl.group) seat.ctrl.group.visible = true; }
  });

  // 5. Landscape Touch + Keyboard Controls
  let px = 0, py = 0, pz = 0, vx = 0, vy = 0, vz = 0, yaw = 0;
  let grounded = true, dashT = 0, squashDip = 0, finished = false, ready = false;
  let joyId = null, joyX0 = 0, joyY0 = 0, joyDx = 0, joyDz = 0;
  const keys = new Set();

  function triggerJump() {
    if (finished || !grounded) return;
    grounded = false; vy = 10.2;
    const actor = localPlayer.actor || localPlayer;
    if (actor && typeof actor.setState === 'function') actor.setState('double_jump', false);
    Slop.haptic('light');
  }
  function triggerDash() {
    if (finished || dashT > 0) return;
    dashT = 0.32;
    const actor = localPlayer.actor || localPlayer;
    if (actor && typeof actor.setState === 'function') actor.setState('dash', true);
    if (actor && typeof actor.act === 'function') actor.act('lunge');
    Slop.haptic('medium');
  }

  surface.canvas.addEventListener('pointerdown', (e) => {
    if (COVER_MODE || joyId !== null) return;
    joyId = e.pointerId; joyX0 = e.clientX; joyY0 = e.clientY; joyDx = 0; joyDz = 0;
    if (steerRing) { steerRing.style.left = joyX0 + 'px'; steerRing.style.top = joyY0 + 'px'; steerRing.classList.add('on'); }
  });
  g.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyId) return;
    const dx = e.clientX - joyX0, dy = e.clientY - joyY0;
    const mag = Math.hypot(dx, dy), cap = 36;
    const k = mag > cap ? cap / mag : 1;
    joyDx = (dx * k) / cap; joyDz = (dy * k) / cap;
    if (steerKnob) steerKnob.style.transform = 'translate(calc(-50% + ' + (dx * k).toFixed(1) + 'px), calc(-50% + ' + (dy * k).toFixed(1) + 'px))';
  });
  const endJoy = (e) => {
    if (e.pointerId !== joyId) return;
    joyId = null; joyDx = 0; joyDz = 0;
    if (steerRing) steerRing.classList.remove('on');
    if (steerKnob) steerKnob.style.transform = 'translate(-50%,-50%)';
  };
  g.addEventListener('pointerup', endJoy);
  g.addEventListener('pointercancel', endJoy);

  const btnJump = document.getElementById('btn-jump');
  const btnDash = document.getElementById('btn-dash');
  if (btnJump) btnJump.addEventListener('pointerdown', (e) => { e.stopPropagation(); triggerJump(); });
  if (btnDash) btnDash.addEventListener('pointerdown', (e) => { e.stopPropagation(); triggerDash(); });
  g.addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (e.code === 'Space') { e.preventDefault(); triggerJump(); }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { e.preventDefault(); triggerDash(); }
  });
  g.addEventListener('keyup', (e) => keys.delete(e.code));

  function resetRun() {
    px = 0; py = 0; pz = 0; vx = 0; vy = 0; vz = 0; yaw = 0;
    grounded = true; dashT = 0; squashDip = 0; finished = false;
    save.run.score = 0; save.run.orbs = 0; save.run.__label = 'Sky Arena';
    for (const o of orbs) { o.collected = false; o.mesh.visible = true; }
    if (hudScore) hudScore.textContent = '0';
    Slop.score(0);
  }
  Slop.onRestart(resetRun);

  // 6. Main 4-Layer Animation & Gameplay Loop
  Slop.loop(({ dt: rawDt, time, width, height }) => {
    const dt = Math.min(rawDt || 0.016, 0.05);
    const actor = localPlayer.actor || localPlayer;
    if (!g.__slopPortraitLocked && !finished) {
      let ix = joyDx, iz = joyDz;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) iz -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) iz += 1;
      const len = Math.hypot(ix, iz);
      if (len > 1) { ix /= len; iz /= len; }

      const speedCap = dashT > 0 ? 11.5 : 6.4;
      const damp = 1 - Math.exp(-12 * dt);
      vx += (ix * speedCap - vx) * damp;
      vz += (iz * speedCap - vz) * damp;
      const prevYaw = yaw;
      if (len > 0.08) {
        const wantYaw = Math.atan2(ix, iz);
        yaw += shortestAngle(yaw, wantYaw) * (1 - Math.exp(-12 * dt));
      }
      const turnRate = shortestAngle(prevYaw, yaw) / Math.max(0.001, dt);

      if (dashT > 0) {
        dashT = Math.max(0, dashT - dt);
        if (dashT === 0 && actor && typeof actor.setState === 'function') actor.setState('dash', false);
      }

      px += vx * dt; pz += vz * dt;
      const rad = Math.hypot(px, pz);
      if (rad > 18.8) { px *= 18.8 / rad; pz *= 18.8 / rad; }

      if (!grounded) {
        vy -= 26 * dt; py += vy * dt;
        if (py <= 0) {
          const hard = -vy > 11;
          py = 0; vy = 0; grounded = true; squashDip = hard ? -0.11 : -0.05;
          if (hard && actor && typeof actor.act === 'function') actor.act('land_hard');
          if (hard && actor && typeof actor.react === 'function') actor.react('landed_hard');
        }
      }
      squashDip *= Math.exp(-14 * dt);

      // Layer 1 + 3 + 4 updates
      localPlayer.group.position.set(px, py, pz);
      localPlayer.group.rotation.y = yaw;
      localPlayer.setGrounded(grounded);
      localPlayer.setMoveVelocity(vx, vz, vy);
      if (actor && typeof actor.setTurnRate === 'function') actor.setTurnRate(turnRate);
      if (localRig) {
        localRig.weight = dashT > 0 ? 0.75 : (!grounded ? 0.45 : 0.0);
        localRig.leanX = dashT > 0 ? 0.34 : 0.14;
        localRig.bankZ = Math.max(-0.25, Math.min(0.25, -turnRate * 0.05));
        localRig.squashDip = squashDip;
      }

      // Collectible Orbs -> live Slop.score + durable save.commit / checkpoint + Layer 4 react!
      for (const o of orbs) {
        o.mesh.rotation.y = time * 2.2 + o.angle;
        if (!o.collected && Math.hypot(px - o.mesh.position.x, pz - o.mesh.position.z) < 1.35) {
          o.collected = true; o.mesh.visible = false;
          save.run.orbs += 1; save.run.score += 100;
          save.profile.totalOrbs += 1;
          save.profile.bestScore = Math.max(save.profile.bestScore, save.run.score);
          save.commit();
          if (save.run.orbs % 4 === 0) save.checkpoint('Orbs ' + save.run.orbs);
          if (hudScore) hudScore.textContent = String(save.run.score);
          Slop.score(save.run.score);
          pulseLight.intensity = 2.4;
          if (actor && typeof actor.react === 'function') actor.react('scored');
          if (save.run.orbs >= orbs.length) {
            finished = true;
            if (actor && typeof actor.act === 'function') actor.act('victory');
            if (actor && typeof actor.react === 'function') actor.react('won');
            if (typeof Slop.gameOver === 'function') {
              try { Slop.gameOver(save.run.score, { headline: 'ARENA CLEARED!' }); } catch (_) { Slop.finished(save.run.score); }
            } else {
              Slop.finished(save.run.score);
            }
          }
        }
      }
    }

    // Step 7 autonomous rival bots with Layer 1 turn-rate banking
    for (const b of bots) {
      if (b.dropped || !b.ctrl) continue;
      b.orbitAngle += (b.speed / b.orbitR) * dt;
      const nx = Math.cos(b.orbitAngle) * b.orbitR;
      const nz = Math.sin(b.orbitAngle) * b.orbitR;
      const bvx = (nx - b.x) / Math.max(0.001, dt);
      const bvz = (nz - b.z) / Math.max(0.001, dt);
      const prevBYaw = b.yaw;
      b.yaw = Math.atan2(bvx, bvz);
      const bTurn = shortestAngle(prevBYaw, b.yaw) / Math.max(0.001, dt);
      b.x = nx; b.z = nz;
      b.ctrl.group.position.set(b.x, 0, b.z);
      b.ctrl.group.rotation.y = b.yaw;
      b.ctrl.setGrounded(true);
      b.ctrl.setMoveVelocity(bvx, bvz, 0);
      const ba = b.ctrl.actor || b.ctrl;
      if (ba && typeof ba.setTurnRate === 'function') ba.setTurnRate(bTurn);
      b.ctrl.update(dt);
    }

    pulseLight.position.set(px, py + 1.8, pz);
    pulseLight.intensity *= Math.exp(-6 * dt);
    world.update(dt);

    const w = Math.max(1, width || g.innerWidth || 820);
    const h = Math.max(1, height || g.innerHeight || 340);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    camera.position.set(px, py + 4.4, pz + 7.8);
    camera.lookAt(px, py + 1.3, pz);
    renderer.render(scene, camera);
    if (!ready) { ready = true; Slop.ready(); }
  });
}
boot().catch((e) => console.error('Avatar World boot failed', e));`;

export async function gameTemplate({game_type,target_platform='cross-platform',persistent=false,avatar_world=false,multiplayer}={}){
 gameType(game_type);
 if(multiplayer!==undefined&&multiplayer!==(game_type==='multiplayer'))throw new Error('game_type_mismatch');
 multiplayer=game_type==='multiplayer';
 if(persistent&&multiplayer)throw new Error('Slop Worlds and turn-based matches are separate game modes.');
 const template=await arcadeTemplate({target_platform});
 const baseInstructions=template.instructions;
 template.game_type=game_type;
 template.files['slop.spec.json']=JSON.stringify({game_type,multiplayer:false});
 template.instructions=`Game type: single-player. Build for one human, including any CPU opponents. This type cannot enter an online room or use Slop.match. A World is still single-player. Keep game_type in slop.spec.json and pass the same game_type to slop_check_bundle, slop_send_draft and slop_publish. ${template.instructions}`;
 if(multiplayer){
  const contract=multiplayerContract({protocol:'turns-v1',mode:'match',seats:2,max_turns:20,action_schema:{choice:{type:'enum',values:['left','right']}}});
  return {game_type,runtime:'multiplayer-v1',target_platform,multiplayer:contract,
   instructions:`Game type: multiplayer. Build online turn-based play for two authenticated humans using turns-v1, not a CPU-only game, local hot-seat, or real-time networking. Keep game_type in slop.spec.json and pass the same game_type to slop_check_bundle, slop_send_draft and slop_publish. ${baseInstructions}\nUse the unchanged multiplayer-v1 runtime and slop.spec.json multiplayer contract. Multiplayer belongs in Slop's Multiplayer tab. Slop.match.active distinguishes a live assigned room from solo preview/recording. Slop.match.snapshot() returns null until the authenticated host supplies a snapshot; subscribe(callback) returns an unsubscribe function. Wait for that snapshot before live input. Rebuild deterministic gameplay from snapshot.seed and the ordered actions on reconnect. Snapshot fields include room, seat, epoch, revision, status, turn, players, actions[{revision,seat,actionId,action}], releaseDigest and rematchVotes. Submit only your turn with await Slop.match.submit({actionId,expectedRevision:snapshot.revision,epoch:snapshot.epoch,action}); use a stable unique actionId for retries. The host owns authentication, room selection and transport. Never send user IDs, room IDs or opponent seats. The service validates action_schema, turn order, epoch and revision and stores the ordered action log; game physics and scoring remain deterministic client logic, not trusted server adjudication. max_turns bounds every round; there are no monetary rewards. await Slop.match.rematch() votes; both players must consent before a new epoch. Ignore old epoch/revision snapshots and reconstruct on rejoin. Render smoothly between accepted turns, never stream per-frame input. Provide clearly labeled practice for standalone previews and video recording; practice must never replace a live opponent or submit to a live room. Do not add your own lobby, start or result screen. No authored network or storage. Multiplayer needs the corresponding deployed host and match authority; local validation is not proof of live rollout.`,
   files:{...template.files,'index.html':index(target_platform).replace('creator-v1','multiplayer-v1'),
    'slop.js':await readFile(new URL('./runtime/multiplayer-v1.js',import.meta.url),'utf8'),
    'slop.spec.json':JSON.stringify({game_type,multiplayer:contract}),
    'game.js':multiplayerGame}};
 }
 if(avatar_world){
  if(multiplayer)throw new Error('Avatar Worlds use single-player persistent-v1 with SlopWorldSDK.');
  const runtime='persistent-v1';
  return {
   game_type,runtime,target_platform,persistent:true,avatar_world:true,
   animation_contract:AVATAR_ANIMATION_CONTRACT,
   instructions:`Landscape-first 3D Slop Avatar World starter with SlopAvatarSDK (83-GLB customized player avatars, 96 mocap clips, 36 actions, 2-bone IK onPose('face'), expressive reactions, weapons) and 8-player SlopWorldSDK pre-bundled!\n\n${AVATAR_SDK_GUIDE}\n\nKeep slop.js, slop-avatar-sdk.js, and slop-world-sdk.js unchanged, keep slop.spec.json persistent:true with first_load listing every boot file, stay under 4 MB total, run slop_check_bundle, and send via slop_send_draft / slop_publish.`,
   files:{
    'index.html':avatarWorldIndex(target_platform),
    'slop.js':await readFile(new URL('./runtime/persistent-v1.js',import.meta.url),'utf8'),
    'slop-avatar-sdk.js':await readFile(new URL('./runtime/slop-avatar-sdk.js',import.meta.url),'utf8'),
    'slop-world-sdk.js':await readFile(new URL('./runtime/slop-world-sdk.js',import.meta.url),'utf8'),
    'slop-platform.json':JSON.stringify({target_platform}),
    'slop.spec.json':JSON.stringify({game_type,multiplayer:false,persistent:true,avatar_world:true,first_load:['index.html','slop.js','slop-avatar-sdk.js','slop-world-sdk.js','game.js','slop-platform.json']}),
    'game.js':avatarWorldGame
   }
  };
 }
 if(!persistent)return template;
 const runtime='persistent-v1';
 return {
  game_type,runtime,target_platform,persistent:true,
  instructions:`Game type: single-player. Build a Slop World with durable run and profile progress for one human. Keep game_type in slop.spec.json and pass the same type to check, send and publish. Slop.match and online multiplayer are unavailable in a World. ${targets[target_platform]}
Keep slop.js unchanged and the slop-runtime persistent-v1 marker. Await Slop.persist({version,run,profile,migrate(old,fromVersion,scope)}) BEFORE Slop.ready and before gameplay starts. save.run and save.profile are live plain JSON objects; call save.commit after meaningful changes and save.checkpoint(label) at rooms/floors. Set save.run.__label for the platform Continue sheet. Do not draw a Continue, start or New run menu: Slop owns these. Slop.persist.newRun() is asynchronous; await it when your authored logic genuinely resets a run. Normal platform restart already clears run before Slop.onRestart; profile stays. Slop.finished(score) ends a genuine run and preserves profile. It is still a client-authored score, not proof of a reward.
Use Slop.create, Slop.loop(frame), Slop.input, Slop.onRestart and one real canvas. Call Slop.ready after the first usable rendered frame. Provide equivalent controls for the selected target, keep a terse centered HUD inside ~80% width, and preserve full gameplay with contain fitting. Capture a genuine moving H.264 MP4 plus poster, never synthetic gameplay.
Declare slop.spec.json persistent:true and first_load:[relative paths]. Include index.html, slop.js, game.js and every static HTML/CSS/module dependency needed before the first frame. Limits are decimal: 50,000,000 decoded bytes total, 8,000,000 per file, 400 files including metadata, and 5,000,000 first load. Arcade limits stay unchanged. run <=262,144 UTF-8 JSON bytes; profile <=131,072.
Text files stay strings. Binary .glb/.bin/.jpg/.webp/.ktx2/.ogg files use {encoding:'base64',data:'canonical base64'}; bytes and hashes are decoded bytes, not base64 length. Lazy load later zones with await Slop.asset('zones/forge.glb') -> {url,arrayBuffer()}; the host serves only verified files in this immutable release. Assets requested before ready must appear in first_load. Never fetch external URLs or use localStorage/sessionStorage/indexedDB. For 3D use await Slop.three() and await Slop.loadGLTF('model.glb'), self-contained GLB only; external GLTF resources and unsupported compressed decoders are rejected. KTX2 can be retrieved as bytes, not an advertised GLTF decoder. Set preserveDrawingBuffer:true for real captures.
Save commits are acknowledged after durable device storage; cloud sync is separate and may be offline. In-app closes await a flush; a browser/OS hard kill can only retain the most recent durable checkpoint, never promise zero loss from an unacknowledged write. Check slop_check_bundle before slop_send_draft. Keep drafts private until owner-approved publication. Worlds require deployed compatible host/authority; local template validation does not prove that rollout is live.`,
  files:{'index.html':index(target_platform).replace('creator-v1',runtime).replace('Pocket Bounce','Pocket World'),
   'slop.js':await readFile(new URL('./runtime/persistent-v1.js',import.meta.url),'utf8'),
   'slop-platform.json':JSON.stringify({target_platform}),
   'slop.spec.json':JSON.stringify({game_type,multiplayer:false,persistent:true,first_load:['index.html','slop.js','game.js','slop-platform.json']}),
   'game.js':persistentGame}
 };
}

const multiplayerGame=`const surface=Slop.create({background:'#faf3e8'}),ctx=surface.ctx;
let snapshot=null,points=0,finished=false,announced=false,pending=false,keyHeld=false;
Slop.match.subscribe(value=>{snapshot=value;points=value.actions.length;Slop.score(points);});
Slop.onRestart(()=>{finished=false;keyHeld=false;points=0;Slop.score(0);});
Slop.loop(({time,width,height})=>{
 const key=Slop.input.keys.has('Space')||Slop.input.keys.has('Enter');
 if((Slop.input.pressed||key&&!keyHeld)&&!pending&&!finished){
  if(Slop.match.active){
   if(snapshot&&snapshot.status==='active'&&snapshot.turn===snapshot.seat){
    pending=true;Slop.match.submit({actionId:'turn-'+snapshot.epoch+'-'+snapshot.revision,expectedRevision:snapshot.revision,epoch:snapshot.epoch,action:{choice:Slop.input.x<width/2?'left':'right'}}).catch(()=>{}).finally(()=>{pending=false;});
   }
  }else{points++;Slop.score(points);}
 }
 keyHeld=key;
 ctx.fillStyle='#faf3e8';ctx.fillRect(0,0,width,height);ctx.fillStyle='#302a3d';ctx.textAlign='center';ctx.font='bold 44px system-ui';ctx.fillText(points,width/2,height*.16);
 if(!Slop.match.active){ctx.font='14px system-ui';ctx.fillText('Practice',width/2,height*.24);}
 ctx.fillStyle='#faaa47';ctx.beginPath();ctx.arc(width/2,height*.56-Math.abs(Math.sin(time*2.4))*36,48,0,Math.PI*2);ctx.fill();
 if(!announced){announced=true;Slop.ready();}
 if(!finished&&(snapshot?.status==='complete'||!Slop.match.active&&points>=10)){finished=true;Slop.finished(points);}
});`;
