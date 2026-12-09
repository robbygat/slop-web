// The Slop cast: real app characters (same GLBs, rig and shaders as the iOS/Android
// avatar stage), configured from the app's own pop-culture drops. On the homepage every
// character in a line-up shows their eyes: no visor or blindfold (the racer and the sorcerer
// leave theirs off here), because a face with eyes is what makes the cast read as alive.
export const CAST = [
  {
    id: 'cyber_streamer', name: 'Cyber Streamer',
    gender: 'female', skinTone: 'peach', hairId: 'f_twintails_crimson', hairColor: 'sakura',
    jacketId: 'jacket_tech_zip', jacketColor: 'violet', gearId: 'gear_cat_headphones',
    crownTier: 'diamond', expression: 'happy',
  },
  {
    id: 'neo_tokyo_racer', name: 'Neo-Tokyo Racer',
    gender: 'male', skinTone: 'peach', hairId: 'm_spiky_amber', hairColor: 'obsidian',
    jacketId: 'jacket_moto_racer', jacketColor: 'crimson', gearId: 'none',
    crownTier: 'gold', expression: 'cool',
  },
  {
    id: 'midnight_sorcerer', name: 'Midnight Sorcerer',
    gender: 'male', skinTone: 'fair', hairId: 'm_wolf_silver', hairColor: 'silver',
    jacketId: 'jacket_sorcerer_coat', jacketColor: 'obsidian', gearId: 'none',
    crownTier: 'diamond', expression: 'smirk',
  },
  {
    id: 'chrome_starboy', name: 'Chrome Starboy',
    gender: 'male', skinTone: 'warm_tan', hairId: 'm_locs_gold', hairColor: 'amber',
    jacketId: 'jacket_chrome_puffer', jacketColor: 'cobalt', gearId: 'gear_bucket_hat',
    crownTier: 'gold', expression: 'chill',
  },
  {
    id: 'akiba_ronin', name: 'Akiba Ronin',
    gender: 'male', skinTone: 'olive', hairId: 'm_swept_cobalt', hairColor: 'cobalt',
    jacketId: 'jacket_cyber_haori', jacketColor: 'obsidian', gearId: 'gear_cyber_visor',
    crownTier: 'diamond', expression: 'cool',
  },
  {
    id: 'sakura_runner', name: 'Sakura Runner',
    gender: 'female', skinTone: 'fair', hairId: 'f_ponytail_sakura', hairColor: 'sakura',
    jacketId: 'jacket_varsity_bomber', jacketColor: 'ivory', gearId: 'none',
    crownTier: 'none', expression: 'hype',
  },
];

export const GLB_BASE = '/assets/avatars/glb';

// The hero's three line-ups: who stands where (left to right) and how the camera frames them.
// Which one a visitor gets depends on the width of the window (LINEUP_MEDIA, also used by the
// <picture>s in index.html and the .hero-stage rules in css/site.css). Each has a still in
// /assets/hero/ (stillLayer below) made from these exact numbers by tools/hero-still.mjs: run it after any change
// here, in stage.js or to a character above (test/hero-still.test.mjs fails until you do).
// `fit` is the stage's width / height that the cast exactly fills, and `zoomMax` how far it may
// grow on wider stages; both are mirrored in css/site.css (--fit and --zoom-max on .hero-stage)
// so the still sits exactly where the live cast stands. `forward` brings the middle character
// that much nearer the camera, so the line-up reads as a group rather than a row.
export const LINEUP_MEDIA = {
  phone: '(max-width: 599px)',
  fold: '(min-width: 600px) and (max-width: 1100px)',
  wide: '(min-width: 1101px)',
};
/** The order the hero brings its characters to life: the middle one first, then outwards. The
 *  line-up stands in depth the same way (the middle nearest the camera), so each character
 *  that comes alive is in front of every one still waiting. */
export const loadOrder = (n) => Array.from({length: n}, (_, i) => i).sort((a, b) => Math.abs(a - (n - 1) / 2) - Math.abs(b - (n - 1) / 2));
/** A line-up's still is in layers, so each character can come alive on its own: the floor glow,
 *  and one layer per character, numbered in load order (layer 0 is the middle character). */
export const stillLayer = (name, layer) => `/assets/hero/cast-${name}-${layer}.webp`;
export const LINEUPS = {
  phone: {
    cast: ['neo_tokyo_racer', 'cyber_streamer', 'chrome_starboy'],
    still: {width: 800, height: 960},
    stage: {spacing: 0.62, depth: 0.3, forward: 0.12, fov: 27, distance: 5, cameraY: 1.05, lookY: 1.0, fit: 0.8333, zoomMax: 1, parallax: 0.2, shadowPad: 2.4, shadowMapSize: 1024},
  },
  fold: {
    cast: ['midnight_sorcerer', 'sakura_runner', 'cyber_streamer', 'chrome_starboy', 'neo_tokyo_racer'],
    still: {width: 1600, height: 952},
    stage: {spacing: 0.72, depth: 0.42, forward: 0.16, fov: 24.3, distance: 5.5, cameraY: 1.06, lookY: 1.0, fit: 1.6807, zoomMax: 1, parallax: 0.3, shadowPad: 3, shadowMapSize: 1024},
  },
  wide: {
    cast: ['midnight_sorcerer', 'sakura_runner', 'cyber_streamer', 'chrome_starboy', 'neo_tokyo_racer'],
    still: {width: 2200, height: 1215},
    stage: {spacing: 0.8, depth: 0.5, forward: 0.2, fov: 24.3, distance: 5.5, cameraY: 1.06, lookY: 1.0, fit: 1.8107, zoomMax: 1, parallax: 0.45, shadowPad: 3.2, shadowMapSize: 1024},
  },
};

export const EMOTES = [
  {id: 'wave', label: 'Wave'},
  {id: 'celebrate', label: 'Celebrate'},
  {id: 'pose_dance', label: 'Dance'},
  {id: 'pose_cool', label: 'Pose'},
  {id: 'pose_shrug', label: 'Shrug'},
];

// Emotes the hero may play, per line-up and character. The stage plays one at a time across
// the whole cast, 8 to 14 s apart, never the same move or character twice in a row. Each move
// listed was checked frame by frame in the real hero (front and side, figure over 700 px): no
// arm behind, through or touching a neighbour, no hand in the character's own head, headwear
// or body, nothing cut off by the stage's edge, both feet on the floor. Not listed = never played.
//   celebrate  out everywhere: the raised fist leaves the top of the stage and is cut off.
//   pose_shrug out everywhere: the open hands reach a neighbour's sleeve, and it lifts a heel.
//   pose_dance out everywhere: knees bend ~38 deg and a foot leaves the floor (the owner's
//              "leg in the air"); celebrate also bends a knee ~32 deg.
//   pose_cool  out for the sorcerer: skin shows at the armpit of his coat with the arm up.
//   phone (0.62 m apart): every emote but the left character's wave reaches a neighbour,
//   so the middle and right characters only idle there.
export const HERO_EMOTES = {
  phone: {
    neo_tokyo_racer: ['wave'],
    cyber_streamer: [],
    chrome_starboy: [],
  },
  fold: {
    midnight_sorcerer: ['wave'],
    sakura_runner: [],
    cyber_streamer: [],
    chrome_starboy: [],
    neo_tokyo_racer: ['wave'],
  },
  wide: {
    midnight_sorcerer: ['wave'],
    sakura_runner: ['wave'],
    cyber_streamer: ['wave', 'pose_cool'],
    chrome_starboy: ['wave', 'pose_cool'],
    neo_tokyo_racer: ['wave', 'pose_cool'],
  },
};
