// The Slop cast: real app characters (same GLBs, rig and shaders as the iOS/Android
// avatar stage), configured from the app's own pop-culture drops.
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
    jacketId: 'jacket_moto_racer', jacketColor: 'crimson', gearId: 'gear_cyber_visor',
    crownTier: 'gold', expression: 'cool',
  },
  {
    id: 'midnight_sorcerer', name: 'Midnight Sorcerer',
    gender: 'male', skinTone: 'fair', hairId: 'm_wolf_silver', hairColor: 'silver',
    jacketId: 'jacket_sorcerer_coat', jacketColor: 'obsidian', gearId: 'gear_sorcerer_blindfold',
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
    jacketId: 'jacket_varsity_bomber', jacketColor: 'cobalt', gearId: 'none',
    crownTier: 'none', expression: 'hype',
  },
];

export const GLB_BASE = '/assets/avatars/glb';

export const EMOTES = [
  {id: 'wave', label: 'Wave'},
  {id: 'celebrate', label: 'Celebrate'},
  {id: 'pose_dance', label: 'Dance'},
  {id: 'pose_cool', label: 'Pose'},
  {id: 'pose_shrug', label: 'Shrug'},
];

// Emotes the hero may play, per line-up and character. Each was checked frame by frame in
// the real hero (2026-12-09, HANDOFF-HANDS.md): no arm behind, through or touching a
// neighbour, no hand in the character's own head, headwear or body, nothing cut off by
// the stage's edge. Not listed = never played.
//   celebrate  out everywhere: the raised fist leaves the top of the stage and is cut off.
//   pose_shrug out everywhere: the open hands reach a neighbour's sleeve, and it lifts a heel.
//   pose_dance out everywhere: knees bend ~38 deg and a foot leaves the floor (the owner's
//              "leg in the air"); celebrate also bends a knee ~32 deg.
//   phone (0.62 m apart): every emote but the left character's wave reaches a neighbour,
//   so the middle and right characters only idle there.
export const HERO_EMOTES = {
  phone: {
    neo_tokyo_racer: ['wave'],
    cyber_streamer: [],
    chrome_starboy: [],
  },
  wide: {
    akiba_ronin: ['wave', 'pose_cool'],
    neo_tokyo_racer: ['wave', 'pose_cool'],
    cyber_streamer: ['wave', 'pose_cool'],
    chrome_starboy: ['wave', 'pose_cool'],
    midnight_sorcerer: ['wave', 'pose_cool'],
  },
};
