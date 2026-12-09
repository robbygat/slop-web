/**
 * @slop/avatar-sdk — Standalone 1:1 Three.js 3D Avatar SDK (ES Module)
 *
 * Achieves 1:1 visual, material, shader, skeleton, and rig parity with Slop 4.0's
 * native iOS/Android `avatar_3d_stage.html` (V9.3) using the exact same 83 Tier-B
 * compressed `.glb` files (~900 KB loaded per character).
 *
 * Zero runtime dependencies (peer `three` >= r128 through modern r170+).
 *
 * Core exports:
 * - `createSlopAvatarActor(THREE, avatarConfig, opts)`
 * - `mountSlopAvatarStage(container, avatarConfig, opts)`
 * - `spawnPlayableSlopAvatar(THREE, scene, avatarConfig, opts)`
 * - `createSlopStudioLighting(THREE, scene, opts)`
 * - `normalizeAvatarConfig(config)`
 * - `resolveSlopAvatarGlbSlots(config, opts)`
 * - `parseSlopAvatarGlb(THREE, bytes, slotName, opts)`
 */

export const SLOP_AVATAR_SDK_VERSION = '2.0.0';

// ---------------------------------------------------------------------------
// 1. Canonical V9.3 Palettes (12 Skins), Static 83-GLB Allowlist & Crown Transforms
// ---------------------------------------------------------------------------

function makeDict(entries) {
  const d = Object.create(null);
  const keys = Object.keys(entries);
  for (let i = 0; i < keys.length; i++) {
    d[keys[i]] = entries[keys[i]];
  }
  return d;
}

const SKIN_PALETTES = makeDict({
  // 6 Natural Skins
  fair:           { hi: '#FCE6D4', lit: '#F7D4BC', term: '#F2866C', shd: '#D0969E', ao: '#AA6674', fill: '#B6B9EA', rim: '#FFF3E4', blush: '#FF7882', ink: '#6E3B3E', crease: '#B26860', teeth: '#FDFCFB', tongue: '#D86C7E', cavity: '#6E2438', detailGamma: 1.04 },
  peach:          { hi: '#FCE2CA', lit: '#F6CEA8', term: '#EC7C5C', shd: '#C98984', ao: '#9C5A5E', fill: '#ADB0E2', rim: '#FFF0DA', blush: '#F57072', ink: '#643234', crease: '#A65E54', teeth: '#FDFBF9', tongue: '#D26678', cavity: '#682134', detailGamma: 1.06 },
  warm_tan:       { hi: '#F4C294', lit: '#E4A374', term: '#D06B46', shd: '#B27262', ao: '#844844', fill: '#A88C98', rim: '#FFE2BE', blush: '#DC625A', ink: '#4F2426', crease: '#844A3C', teeth: '#FAF6F2', tongue: '#BE5868', cavity: '#581B2C', detailGamma: 1.18 },
  olive:          { hi: '#E8BC8E', lit: '#D49E72', term: '#BE6E4A', shd: '#A06D60', ao: '#744542', fill: '#9C8A96', rim: '#F8DAB2', blush: '#CE625C', ink: '#472424', crease: '#784638', teeth: '#F9F5F0', tongue: '#B65464', cavity: '#521A2A', detailGamma: 1.20 },
  chestnut:       { hi: '#C98E68', lit: '#AC6E4A', term: '#9A5038', shd: '#7C483E', ao: '#542A2A', fill: '#8E6868', rim: '#F4BF94', blush: '#B84D42', ink: '#34171A', crease: '#582B22', teeth: '#F4ECE4', tongue: '#9E4856', cavity: '#421420', detailGamma: 1.34 },
  espresso:       { hi: '#A06C50', lit: '#825038', term: '#743D2C', shd: '#5B332C', ao: '#3B1C1E', fill: '#745254', rim: '#DCA07C', blush: '#963D34', ink: '#241014', crease: '#401C18', teeth: '#EEE4DA', tongue: '#8A3E4A', cavity: '#320E18', detailGamma: 1.48 },
  // 6 V9.3 Stylized Non-Human Skins (100% bit-exact 1:1 with avatar_3d_stage.html #1103)
  alien_mint:     { hi: '#B4FFE2', lit: '#7CEEC0', term: '#52C89C', shd: '#3AA882', ao: '#1F6C58', fill: '#6AE0DC', rim: '#C8FFF0', blush: '#4CE4B4', ink: '#144438', crease: '#287A62', teeth: '#F8FFFC', tongue: '#56C8A8', cavity: '#184A42', detailGamma: 1.06, rimStr: 0.58, rimOmni: 0.30, blushAmt: 0.11 },
  cyber_cyan:     { hi: '#B0F8FF', lit: '#5CE8FF', term: '#2EBCE0', shd: '#1F88B8', ao: '#104C78', fill: '#7C9EFF', rim: '#D4FCFF', blush: '#70B8FF', ink: '#0A3252', crease: '#166494', teeth: '#F4FCFF', tongue: '#5AA8F0', cavity: '#103462', detailGamma: 1.08, rimStr: 0.64, rimOmni: 0.38, blushAmt: 0.10 },
  oni_violet:     { hi: '#DEC8FF', lit: '#B28DFF', term: '#8C62DB', shd: '#6240A8', ao: '#381E6E', fill: '#9C8AF4', rim: '#F0DEFF', blush: '#E468D8', ink: '#26124E', crease: '#4E2C8E', teeth: '#FAF6FF', tongue: '#C868B8', cavity: '#3A145C', detailGamma: 1.12, rimStr: 0.58, rimOmni: 0.32, blushAmt: 0.13 },
  ember_crimson:  { hi: '#FF9A84', lit: '#F25C54', term: '#D03634', shd: '#9A2328', ao: '#5E1018', fill: '#B6627E', rim: '#FFD08A', blush: '#FF8444', ink: '#3E0A10', crease: '#7A1A20', teeth: '#FFF7F2', tongue: '#E04C44', cavity: '#4A0A12', detailGamma: 1.16, rimStr: 0.62, rimOmni: 0.34, blushAmt: 0.12 },
  android_chrome: { hi: '#FFFFFF', lit: '#D8E2F0', term: '#94A8C4', shd: '#6C7E9C', ao: '#34425C', fill: '#90B8EA', rim: '#F2FAFF', blush: '#8CC4EC', ink: '#222E44', crease: '#546684', teeth: '#F6FAFF', tongue: '#8EA2BE', cavity: '#2A364C', detailGamma: 1.02, rimStr: 0.78, rimOmni: 0.48, skinMetal: 1.0, blushAmt: 0.02 },
  void_obsidian:  { hi: '#4A5680', lit: '#252B42', term: '#181C2E', shd: '#0B0D16', ao: '#05060C', fill: '#5260A4', rim: '#6EE7FF', rim2: '#B488FF', blush: '#727CF0', ink: '#60CCFF', crease: '#68B4F4', teeth: '#EAF8FF', tongue: '#7C8CE0', cavity: '#0E142C', detailGamma: 0.86, rimStr: 0.94, rimOmni: 1.0, blushAmt: 0.10, isVoid: true }
});

const HAIR_PALETTES = makeDict({
  obsidian: { hi: '#2C344C', lit: '#1B2032', shd: '#0E111E', deep: '#070912', halo: '#6E94E8', halo2: '#3B4D7C', rim: '#78D4FF', ink: '#070912', brow: '#181C2C', dark: true },
  amber:    { hi: '#FFB65C', lit: '#F08C34', shd: '#B24626', deep: '#78241C', halo: '#FFF0B0', halo2: '#FFBF66', rim: '#FFEAA8', ink: '#592210', brow: '#7A3A1B', dark: false },
  sakura:   { hi: '#FFB8D8', lit: '#F886B8', shd: '#BC4686', deep: '#7E245E', halo: '#FFF0FA', halo2: '#FFC4E2', rim: '#FFE6F7', ink: '#662048', brow: '#8A3660', dark: false },
  cobalt:   { hi: '#60A0FF', lit: '#2E70F5', shd: '#18389A', deep: '#0E2064', halo: '#B8E0FF', halo2: '#6CA8FF', rim: '#A6E4FF', ink: '#0F1E54', brow: '#1C387A', dark: false },
  silver:   { hi: '#FFFFFF', lit: '#E4EEFC', shd: '#94A6CB', deep: '#5E6E98', halo: '#FFFFFF', halo2: '#D8E8FF', rim: '#FFFFFF', ink: '#3C4866', brow: '#566380', dark: false },
  crimson:  { hi: '#FF6478', lit: '#E4364E', shd: '#8E1838', deep: '#580B26', halo: '#FFB4C2', halo2: '#FF768C', rim: '#FFC0CE', ink: '#4F0E22', brow: '#721C32', dark: false },
  midnight: { hi: '#3C4F8A', lit: '#243260', shd: '#121A3B', deep: '#090E24', halo: '#7CA4F2', halo2: '#465FA6', rim: '#8CC8FF', ink: '#0A0E24', brow: '#1B2548', dark: true },
  emerald:  { hi: '#5CE0A4', lit: '#28BC80', shd: '#146E58', deep: '#0A423C', halo: '#B2FFE0', halo2: '#64E8B2', rim: '#B4FFE8', ink: '#0C3E32', brow: '#185A45', dark: false },
  violet:   { hi: '#B686FF', lit: '#8E54F6', shd: '#4C24A2', deep: '#2E126C', halo: '#EAD6FF', halo2: '#BA92FF', rim: '#E6D2FF', ink: '#29115C', brow: '#472288', dark: false },
  honey:    { hi: '#FFE498', lit: '#F4C462', shd: '#B67C2E', deep: '#7C4C1C', halo: '#FFF9D8', halo2: '#FFE49E', rim: '#FFF6D0', ink: '#5E3C12', brow: '#7C5422', dark: false }
});

const HAIR_HEX_TO_ID = makeDict({
  '#e08c3e': 'amber', '#2b6ef2': 'cobalt', '#222530': 'obsidian', '#d6deec': 'silver',
  '#f282ae': 'sakura', '#e5be65': 'honey', '#d93848': 'crimson', '#2b355c': 'midnight',
  '#22a876': 'emerald', '#864df2': 'violet'
});

const JACKET_PALETTES = makeDict({
  obsidian: { hi: '#3C465E', lit: '#252C3E', shd: '#141928', deep: '#090C16', rim: '#7EB2EC', fill: '#4E5E96', ink: '#0A0E18' },
  cobalt:   { hi: '#467CE6', lit: '#2658C8', shd: '#153184', deep: '#0B1A52', rim: '#8CC4FA', fill: '#5270DC', ink: '#0C1A48' },
  crimson:  { hi: '#DE4A60', lit: '#B82840', shd: '#72152E', deep: '#440A1E', rim: '#F298AA', fill: '#88426E', ink: '#3C0A1A' },
  slate:    { hi: '#6C7E9C', lit: '#4A5A76', shd: '#283248', deep: '#161D2E', rim: '#9EBCE8', fill: '#5E70A4', ink: '#141A28' },
  sage:     { hi: '#4A947E', lit: '#2E6E5E', shd: '#18423E', deep: '#0C282A', rim: '#8AE0CE', fill: '#427280', ink: '#0C2422' },
  ivory:    { hi: '#F4F2EC', lit: '#E4E2DA', shd: '#AEB4C4', deep: '#7C849A', rim: '#FAF8F4', fill: '#AEBADC', ink: '#3E465C' },
  violet:   { hi: '#885ED8', lit: '#6438BA', shd: '#361B74', deep: '#1E0E4A', rim: '#BEA0F4', fill: '#6E58B8', ink: '#1A0C40' },
  gold:     { hi: '#E6B852', lit: '#C48C26', shd: '#7E4E14', deep: '#4E2C0A', rim: '#F6E098', fill: '#8C6C48', ink: '#422608' }
});

const JACKET_HEX_TO_ID = makeDict({
  '#1b1e28': 'obsidian', '#235ce0': 'cobalt', '#c92c3e': 'crimson', '#465266': 'slate',
  '#2d6b5e': 'sage', '#e6e8ef': 'ivory', '#6339b8': 'violet', '#c99422': 'gold'
});

const EYE_PALETTES = makeDict({
  violet:  { pupil: '#0C0422', dark: '#260E66', mid: '#8544FF', bright: '#E8CEFF', glow: '#C89EFF' },
  blue:    { pupil: '#040E2C', dark: '#0C2876', mid: '#1C8CFF', bright: '#B6F4FF', glow: '#78DCFF' },
  teal:    { pupil: '#031A22', dark: '#084252', mid: '#10D6C6', bright: '#BEFFFA', glow: '#72FFF4' },
  amber:   { pupil: '#220A02', dark: '#5A2006', mid: '#FF9618', bright: '#FFF094', glow: '#FFD056' },
  crimson: { pupil: '#24030C', dark: '#620A22', mid: '#F82C50', bright: '#FFBAC8', glow: '#FF7692' },
  emerald: { pupil: '#031C10', dark: '#0A4C2A', mid: '#1EDB74', bright: '#BCFFD8', glow: '#74FFAE' },
  pink:    { pupil: '#220416', dark: '#5C1242', mid: '#F4429E', bright: '#FFC8E8', glow: '#FF8CC8' },
  gold:    { pupil: '#201202', dark: '#5C3608', mid: '#F2B61E', bright: '#FFF4A6', glow: '#FFE068' }
});

const EYE_HEX_TO_ID = makeDict({
  '#f5a02a': 'amber', '#2e90ff': 'blue', '#1cc6b6': 'teal', '#e83a52': 'crimson',
  '#28c96f': 'emerald', '#9b5cff': 'violet', '#ff5ca8': 'pink', '#f6c84c': 'gold'
});

export const SLOP_AVATAR_PALETTES = Object.freeze({
  skin: SKIN_PALETTES,
  hair: HAIR_PALETTES,
  jacket: JACKET_PALETTES,
  eye: EYE_PALETTES
});

const ALLOWED_BASE_GLBS = makeDict({
  male: 'base_male.glb',
  female: 'base_female.glb'
});

const ALLOWED_FULL_BASE_GLBS = makeDict({
  male: 'base_male_full.glb',
  female: 'base_female_full.glb'
});

const ALLOWED_HAIR_GLBS = makeDict({
  m_spiky_amber: 'hair_m_spiky_amber.glb',
  m_swept_cobalt: 'hair_m_swept_cobalt.glb',
  m_locs_gold: 'hair_m_locs_gold.glb',
  m_wolf_silver: 'hair_m_wolf_silver.glb',
  m_taper_fade: 'hair_m_taper_fade.glb',
  m_high_locs: 'hair_m_high_locs.glb',
  f_ponytail_sakura: 'hair_f_ponytail_sakura.glb',
  f_layered_clip: 'hair_f_layered_clip.glb',
  f_twintails_crimson: 'hair_f_twintails_crimson.glb',
  f_bob_midnight: 'hair_f_bob_midnight.glb'
});

const ALLOWED_JACKET_GLBS = makeDict({
  jacket_tech_zip: 'jacket_tech_zip.glb',
  jacket_hoodie: 'jacket_hoodie.glb',
  jacket_varsity: 'jacket_varsity.glb',
  jacket_tactical: 'jacket_tactical.glb',
  jacket_moto_racer: 'jacket_moto_racer.glb',
  jacket_sorcerer_coat: 'jacket_sorcerer_coat.glb',
  jacket_chrome_puffer: 'jacket_chrome_puffer.glb',
  jacket_cyber_haori: 'jacket_cyber_haori.glb',
  jacket_tactical_vest: 'jacket_tactical_vest.glb',
  jacket_varsity_bomber: 'jacket_varsity_bomber.glb',
  jacket_samurai_armor: 'jacket_samurai_armor.glb',
  jacket_skate_flannel: 'jacket_skate_flannel.glb'
});

const ALLOWED_GENDER_JACKET_GLBS = makeDict({
  jacket_tech_zip_male: 'jacket_tech_zip_male.glb',
  jacket_tech_zip_female: 'jacket_tech_zip_female.glb',
  jacket_hoodie_male: 'jacket_hoodie_male.glb',
  jacket_hoodie_female: 'jacket_hoodie_female.glb',
  jacket_varsity_male: 'jacket_varsity_male.glb',
  jacket_varsity_female: 'jacket_varsity_female.glb',
  jacket_tactical_male: 'jacket_tactical_male.glb',
  jacket_tactical_female: 'jacket_tactical_female.glb',
  jacket_moto_racer_male: 'jacket_moto_racer_male.glb',
  jacket_moto_racer_female: 'jacket_moto_racer_female.glb',
  jacket_sorcerer_coat_male: 'jacket_sorcerer_coat_male.glb',
  jacket_sorcerer_coat_female: 'jacket_sorcerer_coat_female.glb',
  jacket_chrome_puffer_male: 'jacket_chrome_puffer_male.glb',
  jacket_chrome_puffer_female: 'jacket_chrome_puffer_female.glb',
  jacket_cyber_haori_male: 'jacket_cyber_haori_male.glb',
  jacket_cyber_haori_female: 'jacket_cyber_haori_female.glb',
  jacket_tactical_vest_male: 'jacket_tactical_vest_male.glb',
  jacket_tactical_vest_female: 'jacket_tactical_vest_female.glb',
  jacket_varsity_bomber_male: 'jacket_varsity_bomber_male.glb',
  jacket_varsity_bomber_female: 'jacket_varsity_bomber_female.glb',
  jacket_samurai_armor_male: 'jacket_samurai_armor_male.glb',
  jacket_samurai_armor_female: 'jacket_samurai_armor_female.glb',
  jacket_skate_flannel_male: 'jacket_skate_flannel_male.glb',
  jacket_skate_flannel_female: 'jacket_skate_flannel_female.glb'
});

const ALLOWED_GEAR_GLBS = makeDict({
  gear_glasses: 'gear_glasses.glb',
  gear_shades: 'gear_shades.glb',
  gear_goggles: 'gear_goggles.glb',
  gear_cap_front: 'gear_cap_front.glb',
  gear_cap_back: 'gear_cap_back.glb',
  gear_headphones: 'gear_headphones.glb',
  gear_hair_clip: 'gear_hair_clip.glb',
  gear_cat_headphones: 'gear_cat_headphones.glb',
  gear_cyber_visor: 'gear_cyber_visor.glb',
  gear_sorcerer_blindfold: 'gear_sorcerer_blindfold.glb',
  gear_bucket_hat: 'gear_bucket_hat.glb',
  gear_oni_half_mask: 'gear_oni_half_mask.glb',
  gear_tactical_earpiece: 'gear_tactical_earpiece.glb'
});

const ALLOWED_GENDER_GEAR_GLBS = makeDict({
  gear_glasses_male: 'gear_glasses_male.glb',
  gear_glasses_female: 'gear_glasses_female.glb',
  gear_shades_male: 'gear_shades_male.glb',
  gear_shades_female: 'gear_shades_female.glb',
  gear_goggles_male: 'gear_goggles_male.glb',
  gear_goggles_female: 'gear_goggles_female.glb',
  gear_cap_front_male: 'gear_cap_front_male.glb',
  gear_cap_front_female: 'gear_cap_front_female.glb',
  gear_cap_back_male: 'gear_cap_back_male.glb',
  gear_cap_back_female: 'gear_cap_back_female.glb',
  gear_headphones_male: 'gear_headphones_male.glb',
  gear_headphones_female: 'gear_headphones_female.glb',
  gear_hair_clip_male: 'gear_hair_clip_male.glb',
  gear_hair_clip_female: 'gear_hair_clip_female.glb'
});

const ALLOWED_CROWN_GLBS = makeDict({
  gold: 'crown_gold.glb',
  diamond: 'crown_diamond.glb'
});

const ALLOWED_GENDER_CROWN_GLBS = makeDict({
  gold_male: 'crown_gold_male.glb',
  gold_female: 'crown_gold_female.glb',
  diamond_male: 'crown_diamond_male.glb',
  diamond_female: 'crown_diamond_female.glb'
});

export const SLOP_AVATAR_GLB_ALLOWLIST = Object.freeze([
  ...Object.values(ALLOWED_FULL_BASE_GLBS),
  ...Object.values(ALLOWED_BASE_GLBS),
  ...Object.values(ALLOWED_HAIR_GLBS),
  ...Object.values(ALLOWED_JACKET_GLBS),
  ...Object.values(ALLOWED_GENDER_JACKET_GLBS),
  ...Object.values(ALLOWED_GEAR_GLBS),
  ...Object.values(ALLOWED_GENDER_GEAR_GLBS),
  ...Object.values(ALLOWED_CROWN_GLBS),
  ...Object.values(ALLOWED_GENDER_CROWN_GLBS)
]);

const ALLOWED_GLB_SET = new Set(SLOP_AVATAR_GLB_ALLOWLIST);

// Exact per-hairstyle / per-gender Crown placement anchors synced 1:1 with `assets/avatars/manifest.json`.
export const SLOP_AVATAR_CROWN_TRANSFORMS = makeDict({
  m_spiky_amber_male:       { pos: [0, 0.7238, -0.0605], rot_deg: [-10.5, 0, 0], scale: [1.095,  1.0,    1.0944] },
  m_spiky_amber:            { pos: [0, 0.7238, -0.0605], rot_deg: [-10.5, 0, 0], scale: [1.095,  1.0,    1.0944] },
  m_swept_cobalt_male:      { pos: [0, 0.7238, -0.0602], rot_deg: [-10.5, 0, 0], scale: [0.9988, 1.0,    0.9982] },
  m_swept_cobalt:           { pos: [0, 0.7238, -0.0602], rot_deg: [-10.5, 0, 0], scale: [0.9988, 1.0,    0.9982] },
  m_locs_gold_male:         { pos: [0, 0.7238, -0.0408], rot_deg: [-9.8,  0, 0], scale: [0.9868, 1.0,    0.989]  },
  m_locs_gold:              { pos: [0, 0.7238, -0.0408], rot_deg: [-9.8,  0, 0], scale: [0.9868, 1.0,    0.989]  },
  m_wolf_silver_male:       { pos: [0, 0.7238, -0.0598], rot_deg: [-10.5, 0, 0], scale: [1.0028, 1.0,    1.0041] },
  m_wolf_silver:            { pos: [0, 0.7238, -0.0598], rot_deg: [-10.5, 0, 0], scale: [1.0028, 1.0,    1.0041] },
  m_taper_fade_male:        { pos: [0, 0.728,  -0.056],  rot_deg: [-10.5, 0, 0], scale: [1.06,   1.0,    1.06]   },
  m_taper_fade:             { pos: [0, 0.728,  -0.056],  rot_deg: [-10.5, 0, 0], scale: [1.06,   1.0,    1.06]   },
  m_taper_fade_female:      { pos: [0, 0.728,  -0.056],  rot_deg: [-10.5, 0, 0], scale: [1.06,   1.0,    1.06]   },
  m_high_locs_male:         { pos: [0, 0.762,  -0.062],  rot_deg: [-10.5, 0, 0], scale: [1.11,   1.0,    1.11]   },
  m_high_locs:              { pos: [0, 0.762,  -0.062],  rot_deg: [-10.5, 0, 0], scale: [1.11,   1.0,    1.11]   },
  m_high_locs_female:       { pos: [0, 0.762,  -0.062],  rot_deg: [-10.5, 0, 0], scale: [1.11,   1.0,    1.11]   },
  f_ponytail_sakura_male:   { pos: [0, 0.7268, -0.0406], rot_deg: [-9.8,  0, 0], scale: [1.0368, 1.0,    1.035]  },
  f_layered_clip_male:      { pos: [0, 0.7628, -0.053],  rot_deg: [-10.0, 0, 0], scale: [1.0986, 1.0,    1.1011] },
  f_twintails_crimson_male: { pos: [0, 0.7268, -0.0421], rot_deg: [-9.8,  0, 0], scale: [1.0347, 1.0,    1.0331] },
  f_bob_midnight_male:      { pos: [0, 0.7238, -0.0553], rot_deg: [-10.2, 0, 0], scale: [1.0792, 1.0,    1.0806] },
  m_spiky_amber_female:     { pos: [0, 0.7384, -0.0574], rot_deg: [-10.5, 0, 0], scale: [1.0627, 0.9923, 1.0621] },
  m_swept_cobalt_female:    { pos: [0, 0.7384, -0.0571], rot_deg: [-10.5, 0, 0], scale: [0.9692, 0.9923, 0.9741] },
  m_locs_gold_female:       { pos: [0, 0.7384, -0.0375], rot_deg: [-9.8,  0, 0], scale: [0.9575, 0.9923, 0.9616] },
  m_wolf_silver_female:     { pos: [0, 0.7384, -0.0567], rot_deg: [-10.5, 0, 0], scale: [0.9732, 0.9923, 0.9759] },
  f_ponytail_sakura_female: { pos: [0, 0.7414, -0.0374], rot_deg: [-9.8,  0, 0], scale: [1.0062, 0.9923, 1.0152] },
  f_ponytail_sakura:        { pos: [0, 0.7414, -0.0374], rot_deg: [-9.8,  0, 0], scale: [1.0062, 0.9923, 1.0152] },
  f_layered_clip_female:    { pos: [0, 0.7774, -0.0499], rot_deg: [-10.0, 0, 0], scale: [1.0663, 0.9923, 1.0698] },
  f_layered_clip:           { pos: [0, 0.7774, -0.0499], rot_deg: [-10.0, 0, 0], scale: [1.0663, 0.9923, 1.0698] },
  f_twintails_crimson_female:{ pos: [0, 0.7414, -0.039], rot_deg: [-9.8,  0, 0], scale: [1.0041, 0.9923, 1.0133] },
  f_twintails_crimson:      { pos: [0, 0.7414, -0.039],  rot_deg: [-9.8,  0, 0], scale: [1.0041, 0.9923, 1.0133] },
  f_bob_midnight_female:    { pos: [0, 0.7384, -0.0522], rot_deg: [-10.2, 0, 0], scale: [1.0474, 0.9923, 1.0514] },
  f_bob_midnight:           { pos: [0, 0.7384, -0.0522], rot_deg: [-10.2, 0, 0], scale: [1.0474, 0.9923, 1.0514] },
  default_male:             { pos: [0, 0.7238, -0.0605], rot_deg: [-10.5, 0, 0], scale: [1.095,  1.0,    1.0944] },
  default_female:           { pos: [0, 0.7414, -0.0374], rot_deg: [-9.8,  0, 0], scale: [1.0062, 0.9923, 1.0152] },
  default:                  { pos: [0, 0.7238, -0.0605], rot_deg: [-10.5, 0, 0], scale: [1.095,  1.0,    1.0944] }
});

export const SLOP_AVATAR_EXPRESSIONS = Object.freeze(['chill', 'happy', 'smirk', 'hype', 'cool', 'shock', 'fierce', 'zen']);
export const SLOP_AVATAR_CAMERA_PRESETS = Object.freeze(['full', 'bust', 'front_bust', 'closeup', 'crown']);
export const SLOP_AVATAR_ANIMATIONS = Object.freeze([
  'idle',
  'walk',
  'run',
  'sprint',
  'jump',
  'fall',
  'land',
  'wave',
  'celebrate',
  'pose_cool',
  'pose_shrug',
  'pose_dance',
  'steal_grab',
  'steal_victim',
  'shove_winner',
  'shove_victim',
  'sneak_winner',
  'sneak_victim'
]);

const PROCEDURAL_LOCOMOTION_SET = new Set(['walk', 'run', 'sprint', 'jump', 'fall', 'land']);
const LOOPING_CLIP_SET = new Set(['idle', 'pose_cool', 'pose_dance']);
const ALLOWED_EXPR_SET = new Set(SLOP_AVATAR_EXPRESSIONS);
const ALLOWED_ANIM_SET = new Set(SLOP_AVATAR_ANIMATIONS);

export const SLOP_AVATAR_BONE_SOCKETS = Object.freeze(['rightHand', 'leftHand', 'head', 'back', 'chest']);
export const SLOP_AVATAR_POSES = Object.freeze([
  'stand',
  'seated_kart',
  'seated_chair',
  'crouch',
  'climb',
  'swim',
  'fly_jetpack'
]);
export const SLOP_AVATAR_UPPER_BODY_ACTIONS = Object.freeze([
  'none',
  'aim_blaster',
  'shoot_recoil',
  'swing_melee',
  'hold_twohand',
  'wave',
  'aim_rifle',
  'reload_mag',
  'throw_item',
  'revive_ally',
  'shield_block',
  'celebrate'
]);
const ALLOWED_BONE_SOCKET_SET = new Set(SLOP_AVATAR_BONE_SOCKETS);
const ALLOWED_POSE_SET = new Set(SLOP_AVATAR_POSES);
const ALLOWED_UPPER_BODY_ACTION_SET = new Set(SLOP_AVATAR_UPPER_BODY_ACTIONS);

export const SLOP_AVATAR_DEFAULT_CONFIG = Object.freeze({
  gender: 'male',
  skinTone: 'peach',
  expression: 'chill',
  hairId: 'm_spiky_amber',
  hairColor: 'amber',
  eyeColor: 'blue',
  eyeGlow: false,
  jacketId: 'jacket_tech_zip',
  jacketColor: 'obsidian',
  gearId: 'none',
  crownTier: 'gold',
  bodyHeight: 1.0,
  bodyWidth: 1.0,
  profilePose: 'idle',
  stealTaunt: 'yoink'
});

function safeNum(v, fallback, minV, maxV) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.max(minV, Math.min(maxV, v));
}

function normName(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function hasAnyToken(haystack, tokens) {
  for (let i = 0; i < tokens.length; i++) {
    if (haystack.indexOf(tokens[i]) !== -1) return true;
  }
  return false;
}

function isUnsafeSegment(id) {
  return typeof id !== 'string' ||
    id.length === 0 ||
    id.includes('..') ||
    id.includes('/') ||
    id.includes('\\') ||
    id.includes('\0') ||
    id !== id.trim();
}

export function normalizeAvatarConfig(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const gender = src.gender === 'female' ? 'female' : 'male';
  const rawSkin = String(src.skinTone || SLOP_AVATAR_DEFAULT_CONFIG.skinTone).toLowerCase();
  const skinTone = SKIN_PALETTES[rawSkin] ? rawSkin : 'peach';
  const rawExpr = String(src.expression || 'chill').toLowerCase();
  const expression = ALLOWED_EXPR_SET.has(rawExpr) ? rawExpr : 'chill';
  const defaultHair = gender === 'female' ? 'f_ponytail_sakura' : 'm_spiky_amber';
  const rawHairInput = typeof src.hairId === 'string' && !isUnsafeSegment(src.hairId)
    ? src.hairId.replace(/^hair_/, '')
    : '';
  const hairId = (rawHairInput && ALLOWED_HAIR_GLBS[rawHairInput])
    ? rawHairInput
    : defaultHair;
  const rawJacket = typeof src.jacketId === 'string' && !isUnsafeSegment(src.jacketId)
    ? (ALLOWED_JACKET_GLBS[src.jacketId] ? src.jacketId : `jacket_${src.jacketId}`)
    : 'jacket_tech_zip';
  const jacketId = ALLOWED_JACKET_GLBS[rawJacket] ? rawJacket : 'jacket_tech_zip';
  const rawGear = typeof src.gearId === 'string' && !isUnsafeSegment(src.gearId)
    ? (src.gearId === 'none' || ALLOWED_GEAR_GLBS[src.gearId] ? src.gearId : `gear_${src.gearId}`)
    : 'none';
  const gearId = (rawGear === 'none' || ALLOWED_GEAR_GLBS[rawGear]) ? rawGear : 'none';
  const rawCrown = String(src.crownTier || 'none').toLowerCase();
  const crownTier = (rawCrown === 'gold' || rawCrown === 'diamond') ? rawCrown : 'none';

  return {
    gender,
    skinTone,
    expression,
    hairId,
    hairColor: typeof src.hairColor === 'string' && src.hairColor.trim() ? src.hairColor.trim() : (gender === 'female' ? 'sakura' : 'amber'),
    hairHighlight: typeof src.hairHighlight === 'string' ? src.hairHighlight : undefined,
    hairShadow: typeof src.hairShadow === 'string' ? src.hairShadow : undefined,
    eyeColor: typeof src.eyeColor === 'string' && src.eyeColor.trim() ? src.eyeColor.trim() : 'blue',
    eyeHighlight: typeof src.eyeHighlight === 'string' ? src.eyeHighlight : undefined,
    eyeGlow: src.eyeGlow === true,
    eyeGlowColor: typeof src.eyeGlowColor === 'string' ? src.eyeGlowColor : undefined,
    jacketId,
    jacketColor: typeof src.jacketColor === 'string' && src.jacketColor.trim() ? src.jacketColor.trim() : 'obsidian',
    jacketHighlight: typeof src.jacketHighlight === 'string' ? src.jacketHighlight : undefined,
    jacketShadow: typeof src.jacketShadow === 'string' ? src.jacketShadow : undefined,
    gearId,
    crownTier,
    bodyHeight: safeNum(src.bodyHeight, 1.0, 0.85, 1.15),
    bodyWidth: safeNum(src.bodyWidth, 1.0, 0.82, 1.32),
    profilePose: typeof src.profilePose === 'string' ? src.profilePose : 'idle',
    stealTaunt: typeof src.stealTaunt === 'string' ? src.stealTaunt : 'yoink',
    crownTransform: (src.crownTransform && typeof src.crownTransform === 'object') ? src.crownTransform : undefined
  };
}

function joinGlbUrl(baseUrl, filename) {
  if (!filename) return null;
  if (!baseUrl) return filename;
  const clean = String(baseUrl).replace(/\/+$/, '');
  return `${clean}/${filename}`;
}

/**
 * Resolves canonical allowlisted `.glb` slot filenames & URLs matching iOS
 * `resolveNativeStreamGlbSlots()` 1:1.
 */
export function resolveSlopAvatarGlbSlots(avatarConfig, opts = {}) {
  const cfg = normalizeAvatarConfig(avatarConfig);
  const fullBody = opts.fullBody !== false;
  const glbBaseUrl = typeof opts.glbBaseUrl === 'string' ? opts.glbBaseUrl : '';

  const baseFile = fullBody ? ALLOWED_FULL_BASE_GLBS[cfg.gender] : ALLOWED_BASE_GLBS[cfg.gender];
  const hairFile = ALLOWED_HAIR_GLBS[cfg.hairId] || null;
  const jacketFile = ALLOWED_GENDER_JACKET_GLBS[`${cfg.jacketId}_${cfg.gender}`] || ALLOWED_JACKET_GLBS[cfg.jacketId] || null;
  const gearFile = cfg.gearId === 'none'
    ? null
    : (ALLOWED_GENDER_GEAR_GLBS[`${cfg.gearId}_${cfg.gender}`] || ALLOWED_GEAR_GLBS[cfg.gearId] || null);
  const crownFile = cfg.crownTier === 'none'
    ? null
    : (ALLOWED_CROWN_GLBS[cfg.crownTier] || ALLOWED_GENDER_CROWN_GLBS[`${cfg.crownTier}_${cfg.gender}`] || null);

  const files = {
    base: baseFile,
    hair: hairFile,
    jacket: jacketFile,
    gear: gearFile,
    crown: crownFile
  };

  if (!glbBaseUrl) {
    return files;
  }
  return {
    base: joinGlbUrl(glbBaseUrl, files.base),
    hair: joinGlbUrl(glbBaseUrl, files.hair),
    jacket: joinGlbUrl(glbBaseUrl, files.jacket),
    gear: joinGlbUrl(glbBaseUrl, files.gear),
    crown: joinGlbUrl(glbBaseUrl, files.crown)
  };
}

// ---------------------------------------------------------------------------
// 2. Three.js Compatibility, Color Helpers & Shared Linear Gradient Map
// ---------------------------------------------------------------------------

function isModernThree(THREE) {
  const colorManaged = Boolean(THREE.ColorManagement && THREE.ColorManagement.enabled);
  const rev = typeof THREE.REVISION !== 'undefined' ? parseInt(String(THREE.REVISION), 10) : 128;
  return colorManaged || (Number.isFinite(rev) && rev >= 152);
}

function isColorManaged(THREE) {
  return Boolean(THREE.ColorManagement && THREE.ColorManagement.enabled);
}

function hexColor(THREE, hex) {
  const c = new THREE.Color(hex);
  if (!isColorManaged(THREE) && typeof c.convertSRGBToLinear === 'function') {
    c.convertSRGBToLinear();
  }
  return c;
}

function setColorFromGltfLinear(target, rgb) {
  const r = rgb[0] !== undefined ? rgb[0] : 1;
  const g = rgb[1] !== undefined ? rgb[1] : 1;
  const b = rgb[2] !== undefined ? rgb[2] : 1;
  target.setRGB(r, g, b);
  return target;
}

function configureColorTexture(THREE, tex) {
  if (!tex) return;
  if ('colorSpace' in tex && THREE.SRGBColorSpace) {
    tex.colorSpace = THREE.SRGBColorSpace;
  } else if ('encoding' in tex && THREE.sRGBEncoding) {
    tex.encoding = THREE.sRGBEncoding;
  }
  tex.flipY = false;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
}

const _linGradByThree = new WeakMap();
function getSharedLinearGrad(THREE) {
  let tex = _linGradByThree.get(THREE);
  if (tex) return tex;
  const data = new Uint8Array(256 * 4);
  for (let i = 0; i < 256; i++) {
    data[i * 4 + 0] = i;
    data[i * 4 + 1] = i;
    data[i * 4 + 2] = i;
    data[i * 4 + 3] = 255;
  }
  tex = new THREE.DataTexture(data, 256, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  tex.userData = { isSharedSlopGrad: true };
  _linGradByThree.set(THREE, tex);
  return tex;
}

function shiftHexToHex(hex, valMult, satMult, hueShift) {
  let clean = String(hex || '#808080').replace(/^#/, '');
  if (clean.length === 3) {
    clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
  }
  let n = parseInt(clean, 16);
  if (!Number.isFinite(n)) n = 0x808080;
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  let l = (maxC + minC) * 0.5;
  if (maxC !== minC) {
    const d = maxC - minC;
    s = l > 0.5 ? d / (2 - maxC - minC) : d / (maxC + minC);
    if (maxC === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (maxC === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  h = (h + (hueShift || 0) + 1) % 1;
  s = Math.max(0, Math.min(1, s * (satMult || 1)));
  l = Math.max(0.03, Math.min(0.96, l * (valMult || 1)));
  const h2r = (p, q, t) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q2 = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p2 = 2 * l - q2;
  const r2 = s === 0 ? l : h2r(p2, q2, h + 1 / 3);
  const g2 = s === 0 ? l : h2r(p2, q2, h);
  const b2 = s === 0 ? l : h2r(p2, q2, h - 1 / 3);
  const hr = Math.max(0, Math.min(255, Math.round(r2 * 255))).toString(16).padStart(2, '0');
  const hg = Math.max(0, Math.min(255, Math.round(g2 * 255))).toString(16).padStart(2, '0');
  const hb = Math.max(0, Math.min(255, Math.round(b2 * 255))).toString(16).padStart(2, '0');
  return `#${hr}${hg}${hb}`;
}

function resolveSkinPal(spec) {
  const k = String((spec && spec.skinTone) || 'peach').toLowerCase();
  return SKIN_PALETTES[k] || SKIN_PALETTES.peach;
}

function resolveHairPal(spec) {
  const raw = String((spec && spec.hairColor) || '#e08c3e').toLowerCase();
  const id = HAIR_PALETTES[raw] ? raw : HAIR_HEX_TO_ID[raw];
  if (id && HAIR_PALETTES[id]) return HAIR_PALETTES[id];
  return {
    hi: spec && spec.hairHighlight ? spec.hairHighlight : shiftHexToHex(raw, 1.18, 0.92, 0.0),
    lit: raw,
    shd: spec && spec.hairShadow ? spec.hairShadow : shiftHexToHex(raw, 0.66, 1.14, -0.04),
    deep: spec && spec.hairShadow ? shiftHexToHex(spec.hairShadow, 0.68, 1.10, -0.02) : shiftHexToHex(raw, 0.42, 1.16, -0.05),
    halo: spec && spec.hairHighlight ? spec.hairHighlight : shiftHexToHex(raw, 1.55, 0.48, 0.0),
    halo2: shiftHexToHex(raw, 1.24, 0.85, 0.0),
    rim: shiftHexToHex(raw, 1.48, 0.55, 0.0),
    ink: shiftHexToHex(raw, 0.30, 1.05, -0.04),
    brow: spec && spec.hairShadow ? spec.hairShadow : shiftHexToHex(raw, 0.48, 0.85, 0.0),
    dark: false
  };
}

function resolveJacketPal(spec) {
  const raw = String((spec && spec.jacketColor) || '#1b1e28').toLowerCase();
  const id = JACKET_PALETTES[raw] ? raw : JACKET_HEX_TO_ID[raw];
  if (id && JACKET_PALETTES[id]) return JACKET_PALETTES[id];
  const litCol = shiftHexToHex(raw, 0.92, 0.88, 0.0);
  return {
    hi: spec && spec.jacketHighlight ? spec.jacketHighlight : shiftHexToHex(litCol, 1.24, 0.86, 0.0),
    lit: litCol,
    shd: spec && spec.jacketShadow ? spec.jacketShadow : shiftHexToHex(litCol, 0.56, 1.12, -0.04),
    deep: spec && spec.jacketShadow ? shiftHexToHex(spec.jacketShadow, 0.62, 1.10, -0.02) : shiftHexToHex(litCol, 0.34, 1.14, -0.05),
    rim: shiftHexToHex(litCol, 1.48, 0.52, 0.0),
    fill: shiftHexToHex(litCol, 0.88, 0.72, -0.06),
    ink: shiftHexToHex(litCol, 0.24, 1.05, -0.04)
  };
}

function resolveEyePal(spec) {
  const raw = String((spec && spec.eyeColor) || '#2e90ff').toLowerCase();
  const id = EYE_PALETTES[raw] ? raw : EYE_HEX_TO_ID[raw];
  if (id && EYE_PALETTES[id]) return EYE_PALETTES[id];
  return {
    pupil: '#0B0B1E',
    dark: raw,
    mid: raw,
    bright: (spec && spec.eyeHighlight) || '#FFFFFF',
    glow: (spec && spec.eyeGlowColor) || '#88E8FF'
  };
}

// ---------------------------------------------------------------------------
// 3. Calibrated V9.1 Studio 3-Point Lighting & Custom GLSL Cel Shaders
// ---------------------------------------------------------------------------

const STUDIO_KEY_DIR = [-0.30, 0.30, 0.91];
const STUDIO_FILL_DIR = [0.76, 0.24, 0.50];
const STUDIO_RIM_DIR = [0.56, 0.62, -0.52];

function makeNormVec3(THREE, arr) {
  return new THREE.Vector3(arr[0], arr[1], arr[2]).normalize();
}

/**
 * Adds Slop 4.0's calibrated V9.1 3-point portrait/studio key light rig to any
 * Three.js scene so characters look 1:1 identical to iOS.
 */
export function createSlopStudioLighting(THREE, scene, opts = {}) {
  const modern = isModernThree(THREE);
  const keyDir = makeNormVec3(THREE, STUDIO_KEY_DIR);
  const keyIntensity = modern ? Math.PI : 1.0;
  const keyLight = new THREE.DirectionalLight(0xffffff, keyIntensity);
  keyLight.position.copy(keyDir).multiplyScalar(opts.distance || 4.4);
  keyLight.castShadow = opts.castShadow !== false;
  if (keyLight.shadow) {
    const mapSize = opts.shadowMapSize || 1024;
    keyLight.shadow.mapSize.width = mapSize;
    keyLight.shadow.mapSize.height = mapSize;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14.0;
    const pad = opts.shadowBounds || 1.65;
    keyLight.shadow.camera.left = -pad;
    keyLight.shadow.camera.right = pad;
    keyLight.shadow.camera.top = pad;
    keyLight.shadow.camera.bottom = -pad;
    keyLight.shadow.bias = -0.00095;
    if ('normalBias' in keyLight.shadow) {
      keyLight.shadow.normalBias = 0.032;
    }
    keyLight.shadow.radius = 2.2;
  }
  if (scene) {
    scene.add(keyLight);
    scene.add(keyLight.target);
  }
  return {
    keyLight,
    keyDir,
    focusOn(targetPos, pad) {
      if (targetPos) {
        keyLight.target.position.copy(targetPos);
        keyLight.target.updateMatrixWorld();
        keyLight.position.copy(targetPos).addScaledVector(keyDir, opts.distance || 4.4);
      }
      if (typeof pad === 'number' && keyLight.shadow && keyLight.shadow.camera) {
        keyLight.shadow.camera.left = -pad;
        keyLight.shadow.camera.right = pad;
        keyLight.shadow.camera.top = pad;
        keyLight.shadow.camera.bottom = -pad;
        keyLight.shadow.camera.updateProjectionMatrix();
      }
    },
    dispose() {
      if (keyLight.parent) keyLight.parent.remove(keyLight);
      if (keyLight.target && keyLight.target.parent) keyLight.target.parent.remove(keyLight.target);
      if (typeof keyLight.dispose === 'function') keyLight.dispose();
    }
  };
}

function makeNextGenCelMaterial(THREE, opts) {
  const modern = isModernThree(THREE);
  const linGradTex = getSharedLinearGrad(THREE);
  const matParams = {
    color: new THREE.Color(0xffffff),
    map: opts.map || null,
    vertexColors: Boolean(opts.vertexColors),
    gradientMap: linGradTex,
    toneMapped: false,
    side: opts.doubleSided ? THREE.DoubleSide : THREE.FrontSide
  };
  if (!modern && opts.hasMorphTargets) matParams.morphTargets = true;
  if (!modern && opts.hasSkinning) matParams.skinning = true;
  const mat = new THREE.MeshToonMaterial(matParams);

  const uniforms = {
    uMode:          { value: opts.mode || 1 },
    uDeep:          { value: hexColor(THREE, opts.deep || '#884455') },
    uShd:           { value: hexColor(THREE, opts.shd || '#CC8988') },
    uTerm:          { value: hexColor(THREE, opts.term || '#F27E5E') },
    uLit:           { value: hexColor(THREE, opts.lit || '#FDD8BA') },
    uHi:            { value: hexColor(THREE, opts.hi || '#FFEBD4') },
    uFill:          { value: hexColor(THREE, opts.fill || '#A6ACE8') },
    uRim:           { value: hexColor(THREE, opts.rim || '#FFF1DC') },
    uHalo:          { value: hexColor(THREE, opts.halo || '#8EB4FF') },
    uHalo2:         { value: hexColor(THREE, opts.halo2 || '#5975B8') },
    uBlush:         { value: hexColor(THREE, opts.blush || '#F57072') },
    uBlushCenter:   { value: new THREE.Vector3(0.19, 0.325, 0.36) },
    uBlushScale:    { value: new THREE.Vector3(0.125, 0.075, 0.16) },
    uKeyDir:        { value: makeNormVec3(THREE, STUDIO_KEY_DIR) },
    uFillDir:       { value: makeNormVec3(THREE, STUDIO_FILL_DIR) },
    uRimDir:        { value: makeNormVec3(THREE, STUDIO_RIM_DIR) },
    uHaloY:         { value: opts.haloY !== undefined ? opts.haloY : 0.80 },
    uRimStr:        { value: opts.rimStr !== undefined ? opts.rimStr : 0.45 },
    uFillStr:       { value: opts.fillStr !== undefined ? opts.fillStr : 0.20 },
    uUseMap:        { value: (opts.map && (!opts.map.userData || opts.map.userData.loaded !== false)) ? 1.0 : 0.0 },
    uIsFace:        { value: opts.isFace ? 1.0 : 0.0 },
    uBlushAmt:      { value: opts.blushAmt !== undefined ? opts.blushAmt : 0.11 },
    uDetailGamma:   { value: opts.detailGamma !== undefined ? opts.detailGamma : 1.06 },
    uMouthBounds:   { value: new THREE.Vector4(0.24, 0.04, 0.28, 0.16) },
    uSkinMetal:     { value: 0.0 },
    uSkinRimOmni:   { value: 0.0 },
    uSkinRim2:      { value: hexColor(THREE, '#A882FF') },
    uShadowWeight:  { value: opts.useSceneShadow === false ? 0.0 : 1.0 },
    uActorDim:      { value: 1.0 },
    uActorRimBoost: { value: 0.0 },
    uActorRimTint:  { value: hexColor(THREE, '#FFD858') }
  };

  if (opts.map && opts.map.userData && opts.map.userData.loaded === false && Array.isArray(opts.map.userData.listeners)) {
    opts.map.userData.listeners.push(() => {
      uniforms.uUseMap.value = 1.0;
    });
  }

  mat.userData = mat.userData || {};
  mat.userData.celUniforms = uniforms;
  mat.customProgramCacheKey = () =>
    `slop_v93_cel_m${opts.mode || 1}_t${opts.hasMorphTargets ? '1' : '0'}_s${opts.hasSkinning ? '1' : '0'}`;

  mat.onBeforeCompile = (shader) => {
    const uKeys = Object.keys(uniforms);
    for (let i = 0; i < uKeys.length; i++) {
      shader.uniforms[uKeys[i]] = uniforms[uKeys[i]];
    }

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vCelWorldPos;\nvarying vec3 vCelLocalPos;\nvarying vec3 vCelWorldNorm;'
      )
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvec4 celWP = modelMatrix * vec4( transformed, 1.0 );\nvCelWorldPos = celWP.xyz;\nvCelLocalPos = position;\nvCelWorldNorm = normalize( mat3( modelMatrix ) * objectNormal );'
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        [
          '#include <common>',
          'uniform int uMode;',
          'uniform vec3 uDeep, uShd, uTerm, uLit, uHi, uFill, uRim, uHalo, uHalo2, uBlush;',
          'uniform vec3 uBlushCenter, uBlushScale;',
          'uniform vec3 uKeyDir, uFillDir, uRimDir;',
          'uniform vec4 uMouthBounds;',
          'uniform float uHaloY, uRimStr, uFillStr, uUseMap, uIsFace, uBlushAmt, uDetailGamma;',
          'uniform float uSkinMetal, uSkinRimOmni, uShadowWeight;',
          'uniform vec3 uSkinRim2;',
          'uniform float uActorDim, uActorRimBoost;',
          'uniform vec3 uActorRimTint;',
          'varying vec3 vCelWorldPos;',
          'varying vec3 vCelLocalPos;',
          'varying vec3 vCelWorldNorm;',
          'float celHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
          'float celNoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(celHash(i), celHash(i+vec2(1.,0.)), f.x), mix(celHash(i+vec2(0.,1.)), celHash(i+vec2(1.,1.)), f.x), f.y); }'
        ].join('\n')
      )
      .replace(
        '#include <map_fragment>',
        'if (uUseMap > 0.5) {\n#include <map_fragment>\n}'
      )
      .replace(
        'vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;',
        [
          'vec3 N = normalize(vCelWorldNorm);',
          'if (!gl_FrontFacing) N = -N;',
          'vec3 V = normalize(cameraPosition - vCelWorldPos);',
          'float camDist = length(cameraPosition - vCelWorldPos);',
          'float dcLuma = max(dot(diffuseColor.rgb, vec3(0.3333)), 0.002);',
          'float rawIrr = dot(reflectedLight.directDiffuse, vec3(0.3333)) / dcLuma;',
          'float rawDot = max(dot(N, uKeyDir), 0.0);',
          'float expectedHalf = rawDot * 0.5 + 0.5;',
          'float rawShadow = clamp(rawIrr / max(expectedHalf, 0.15), 0.0, 1.0);',
          'float shadowMask = mix(1.0, rawShadow, uShadowWeight);',
          'float keyIrr = clamp(rawDot * shadowMask, 0.0, 1.0);',
          'float fres = pow(1.0 - max(dot(N, V), 0.0), 2.2);',
          'float rimDirW = smoothstep(0.02, 0.36, dot(N, uRimDir));',
          'float rimMask = smoothstep(0.45, 0.60, fres) * (0.10 + 0.90 * rimDirW);',
          'float shdMask = 1.0 - smoothstep(0.24, 0.31, keyIrr);',
          'float fillW = smoothstep(0.02, 0.85, dot(N, uFillDir)) * shdMask * uFillStr;',
          'vec3 H1 = normalize(V + uKeyDir);',
          'float ndh1 = max(dot(N, H1), 0.0);',
          'vec3 col = uLit;',

          'if (uMode == 1) {', // V9.3 LUMINOUS PAINTERLY-CEL SKIN (1:1 WITH AVATAR_3D_STAGE.HTML!)
          '  vec3 baseRamp = mix(uDeep, uShd, smoothstep(0.02, 0.21, keyIrr));',
          '  baseRamp = mix(baseRamp, uTerm, smoothstep(0.215, 0.252, keyIrr));',
          '  baseRamp = mix(baseRamp, uLit,  smoothstep(0.252, 0.285, keyIrr));',
          '  baseRamp = mix(baseRamp, uHi,   smoothstep(0.56, 0.94, keyIrr) * 0.58);',
          '  col = mix(baseRamp, uFill, fillW);',
          '  float creaseMask = 1.0;',
          '  if (uUseMap > 0.5) {',
          '    vec3 detClamped = clamp(diffuseColor.rgb, vec3(0.02), vec3(1.0));',
          '    vec3 detAdj = pow(detClamped, vec3(uDetailGamma));',
          '    float detLum = dot(detClamped, vec3(0.299, 0.587, 0.114));',
          '    creaseMask = smoothstep(0.56, 0.93, detLum);',
          '    col *= detAdj;',
          '    float lineInk = (1.0 - creaseMask) * 0.26;',
          '    col = mix(col, uDeep * 0.72, lineInk);',
          '  }',
          '  float mouthSuppress = 1.0;',
          '  if (uIsFace > 0.5) {',
          '    vec3 bp = vec3((abs(vCelLocalPos.x) - uBlushCenter.x) / max(uBlushScale.x, 0.01), (vCelLocalPos.y - uBlushCenter.y) / max(uBlushScale.y, 0.01), (vCelLocalPos.z - uBlushCenter.z) / max(uBlushScale.z, 0.01));',
          '    float bl = smoothstep(1.0, 0.12, dot(bp, bp)) * uBlushAmt * creaseMask;',
          '    col = mix(col, uBlush, bl);',
          '    float mx = 1.0 - smoothstep(uMouthBounds.x * 0.65, uMouthBounds.x, abs(vCelLocalPos.x));',
          '    float my = smoothstep(uMouthBounds.y - 0.04, uMouthBounds.y + 0.02, vCelLocalPos.y) * (1.0 - smoothstep(uMouthBounds.z - 0.02, uMouthBounds.z + 0.04, vCelLocalPos.y));',
          '    float mz = smoothstep(uMouthBounds.w - 0.06, uMouthBounds.w + 0.03, vCelLocalPos.z);',
          '    mouthSuppress = 1.0 - clamp(mx * my * mz, 0.0, 1.0);',
          '  }',
          '  if (uSkinMetal > 0.01) {', // V9.3 ANDROID CHROME METALLIC FRESNEL SHADER!
          '    vec3 R = reflect(-V, N);',
          '    float skyBand = smoothstep(-0.30, 0.50, R.y);',
          '    float horLine = exp(-pow((R.y - 0.06) / 0.12, 2.0));',
          '    vec3 envCol = mix(uDeep * 0.86, uLit * 1.08, skyBand);',
          '    envCol = mix(envCol, uHi * 1.12, horLine * 0.68);',
          '    float mFres = pow(1.0 - max(dot(N, V), 0.0), 2.4);',
          '    vec3 mSpecH2 = normalize(V + normalize(vec3(0.55, 0.68, 0.48)));',
          '    float mSpec = max(smoothstep(0.82, 0.93, ndh1) * 0.92, smoothstep(0.88, 0.95, max(dot(N, mSpecH2), 0.0)) * 0.74);',
          '    vec3 metalCol = mix(col, envCol, 0.68 * creaseMask);',
          '    metalCol = mix(metalCol, uRim * 1.18, clamp(mSpec * creaseMask * (0.35 + 0.65 * mouthSuppress), 0.0, 0.92));',
          '    metalCol = mix(metalCol, uRim * 1.16, smoothstep(0.28, 0.76, mFres) * 0.62 * creaseMask);',
          '    col = mix(col, metalCol, uSkinMetal);',
          '  }',
          '  float dew = smoothstep(0.90, 0.975, ndh1) * smoothstep(0.32, 0.40, keyIrr) * 0.065 * creaseMask * mouthSuppress;',
          '  col = mix(col, uHi * 1.01, dew);',
          '  col = mix(col, uRim * 1.06, rimMask * uRimStr * creaseMask * (0.20 + 0.80 * mouthSuppress));',
          '  if (uSkinRimOmni > 0.01) {', // V9.3 VOID OBSIDIAN CYAN-VIOLET & STYLIZED SILHOUETTE RIM!
          '    float omniF = smoothstep(0.24, 0.72, fres);',
          '    vec3 omniTint = mix(uRim, uSkinRim2, smoothstep(0.34, 0.78, fres) * 0.45);',
          '    col = mix(col, omniTint * 1.16, omniF * uSkinRimOmni * (0.50 + 0.50 * creaseMask) * (0.30 + 0.70 * mouthSuppress));',
          '  }',
          '} else if (uMode == 2) {',
          '  vec3 baseRamp = mix(uDeep, uShd, 0.30 + 0.70 * smoothstep(0.04, 0.24, keyIrr));',
          '  baseRamp = mix(baseRamp, uLit, smoothstep(0.242, 0.278, keyIrr));',
          '  baseRamp = mix(baseRamp, uHi,  smoothstep(0.36, 0.90, keyIrr));',
          '  col = mix(baseRamp, uFill, fillW);',
          '  float st = celNoise(vec2(vCelLocalPos.x * 10.5 + vCelLocalPos.z * 5.8, vCelLocalPos.y * 1.1));',
          '  float stSharp = smoothstep(0.24, 0.78, st) * 0.44 + 0.56;',
          '  float waveY = vCelLocalPos.y + sin(vCelLocalPos.x * 15.0) * 0.018 + (st - 0.5) * 0.015;',
          '  float band = 1.0 - smoothstep(0.068, 0.108, abs(waveY - uHaloY));',
          '  float litG = smoothstep(0.25, 0.29, keyIrr);',
          '  float secSpec = smoothstep(0.65, 0.86, ndh1) * stSharp * litG * 0.25;',
          '  col = mix(col, uHalo2, secSpec);',
          '  float haloW = smoothstep(0.72, 0.79, ndh1) * band * stSharp * litG * 0.84;',
          '  col = mix(col, uHalo * 1.14, haloW);',
          '  col = mix(col, uRim * 1.16, rimMask * uRimStr);',
          '} else if (uMode == 3) {',
          '  #ifdef USE_COLOR',
          '    float vAo = clamp(dot(vColor.rgb, vec3(0.3333)), 0.18, 1.0);',
          '  #else',
          '    float vAo = 1.0;',
          '  #endif',
          '  float clothIrr = clamp(keyIrr * (0.48 + 0.52 * vAo) - (1.0 - vAo) * 0.28, 0.0, 1.0);',
          '  vec3 baseRamp = mix(uDeep, uShd, smoothstep(0.06, 0.22, clothIrr));',
          '  baseRamp = mix(baseRamp, uLit, smoothstep(0.29, 0.35, clothIrr));',
          '  baseRamp = mix(baseRamp, uHi,  smoothstep(0.68, 0.96, clothIrr) * 0.42);',
          '  baseRamp = mix(uDeep * 0.84, baseRamp, smoothstep(0.18, 0.72, vAo));',
          '  float distFade = 1.0 - smoothstep(3.2, 6.2, camDist);',
          '  float weave1 = celNoise(vec2(vCelLocalPos.x * 32.0 + vCelLocalPos.y * 16.0, vCelLocalPos.z * 32.0 - vCelLocalPos.y * 16.0));',
          '  float weave2 = celNoise(vCelLocalPos.xz * 14.0 + vCelLocalPos.y * 10.0);',
          '  float fabricTex = mix(1.0, 0.965 + 0.042 * weave1 + 0.022 * (weave2 - 0.5), distFade);',
          '  col = mix(baseRamp * fabricTex, uFill, fillW * 0.80);',
          '  col = mix(col, mix(uRim, uHi, 0.55), rimMask * uRimStr * 0.65);',
          '} else if (uMode == 6) {',
          '  vec3 baseCol = diffuseColor.rgb;',
          '  vec3 shCol = baseCol * vec3(0.54, 0.50, 0.62);',
          '  vec3 hiCol = min(baseCol * 1.16 + vec3(0.04), vec3(1.0));',
          '  col = mix(shCol, baseCol, smoothstep(0.25, 0.29, keyIrr));',
          '  col = mix(col, hiCol, smoothstep(0.45, 0.90, keyIrr));',
          '  col = mix(col, uFill, fillW * 0.7);',
          '  col = mix(col, uRim * 1.14, rimMask * 0.44);',
          '} else {',
          '  vec3 baseRamp = mix(uDeep, uShd, smoothstep(0.10, 0.24, keyIrr));',
          '  baseRamp = mix(baseRamp, uLit, smoothstep(0.245, 0.295, keyIrr));',
          '  baseRamp = mix(baseRamp, uHi,  smoothstep(0.55, 0.92, keyIrr));',
          '  col = baseRamp;',
          '  if (uMode == 5) {',
          '    vec3 irid = mix(vec3(0.12, 0.68, 1.0), vec3(0.68, 0.45, 1.0), smoothstep(0.38, 0.68, fres));',
          '    irid = mix(irid, vec3(0.96, 1.0, 1.0), smoothstep(0.68, 0.90, fres));',
          '    col = mix(col, irid, smoothstep(0.42, 0.86, fres) * 0.52);',
          '  }',
          '  vec3 H2 = normalize(V + normalize(vec3(0.58, 0.70, 0.42)));',
          '  float sp = max(smoothstep(0.89, 0.95, ndh1), smoothstep(0.92, 0.97, max(dot(N, H2), 0.0)) * 0.88);',
          '  col = mix(col, uRim * 1.25, sp);',
          '  col = mix(col, uRim * 1.18, rimMask * 0.52);',
          '}',
          'col = mix(col * vec3(0.42, 0.46, 0.68), col, clamp(uActorDim, 0.0, 1.0));',
          'col += uActorRimTint * smoothstep(0.30, 0.72, fres) * uActorRimBoost;',
          'vec3 outgoingLight = col;'
        ].join('\n')
      );
  };
  return mat;
}

function makeLiveIrisMaterial(THREE, baseMap, hasMorphTargets, hasSkinning) {
  const modern = isModernThree(THREE);
  const params = {
    color: new THREE.Color(0xffffff),
    map: baseMap,
    transparent: true,
    depthWrite: false,
    alphaTest: 0.02,
    toneMapped: false,
    side: THREE.DoubleSide
  };
  if (!modern && hasMorphTargets) params.morphTargets = true;
  if (!modern && hasSkinning) params.skinning = true;
  const mat = new THREE.MeshBasicMaterial(params);
  const uniforms = {
    uPupil:  { value: hexColor(THREE, '#0C0422') },
    uDark:   { value: hexColor(THREE, '#260E66') },
    uMid:    { value: hexColor(THREE, '#8544FF') },
    uBright: { value: hexColor(THREE, '#E8CEFF') },
    uBoost:  { value: 1.08 }
  };
  mat.userData = { irisUniforms: uniforms };
  mat.customProgramCacheKey = () => `slop_v7_iris_${hasMorphTargets ? '1' : '0'}_${hasSkinning ? '1' : '0'}`;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uPupil, uDark, uMid, uBright;\nuniform float uBoost;')
      .replace(
        '#include <map_fragment>',
        [
          '#include <map_fragment>',
          'vec3 srgbTex = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(1.0 / 2.2));',
          'float luma = clamp(dot(srgbTex, vec3(0.299, 0.587, 0.114)) / 0.68, 0.0, 1.0);',
          'float u1 = clamp(luma / 0.16, 0.0, 1.0);',
          'float u2 = smoothstep(0.16, 0.54, luma);',
          'float u3 = smoothstep(0.54, 0.88, luma);',
          'vec3 jc = mix(uPupil, uDark, u1);',
          'jc = mix(jc, uMid, u2);',
          'jc = mix(jc, uBright, u3);',
          'float hiSpark = smoothstep(0.86, 1.0, luma) * 0.70;',
          'diffuseColor.rgb = mix(jc, vec3(1.0), hiSpark) * uBoost;'
        ].join('\n')
      );
  };
  return mat;
}

function makeLiveEyelineMaterial(THREE, baseMap, hasMorphTargets, hasSkinning) {
  const modern = isModernThree(THREE);
  const params = {
    color: new THREE.Color(0xffffff),
    map: baseMap,
    transparent: true,
    depthWrite: false,
    alphaTest: 0.02,
    toneMapped: false,
    side: THREE.DoubleSide
  };
  if (!modern && hasMorphTargets) params.morphTargets = true;
  if (!modern && hasSkinning) params.skinning = true;
  const mat = new THREE.MeshBasicMaterial(params);
  const uniforms = {
    uLash:   { value: hexColor(THREE, '#1C1E2E') },
    uCrease: { value: hexColor(THREE, '#A65E54') }
  };
  mat.userData = { eyelineUniforms: uniforms };
  mat.customProgramCacheKey = () => `slop_v7_eyeline_${hasMorphTargets ? '1' : '0'}_${hasSkinning ? '1' : '0'}`;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uLash, uCrease;')
      .replace(
        '#include <map_fragment>',
        [
          '#include <map_fragment>',
          'vec3 srgbL = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(1.0 / 2.2));',
          'float ll = dot(srgbL, vec3(0.299, 0.587, 0.114));',
          'float fw = smoothstep(0.48, 0.66, ll);',
          'diffuseColor.rgb = mix(uLash, uCrease, fw);',
          'diffuseColor.a *= (1.0 - fw * 0.48);'
        ].join('\n')
      );
  };
  return mat;
}

function makeLiveBrowMaterial(THREE, baseMap, hasMorphTargets, hasSkinning) {
  const modern = isModernThree(THREE);
  const params = {
    color: new THREE.Color(0xffffff),
    map: baseMap,
    transparent: true,
    depthWrite: false,
    alphaTest: 0.02,
    toneMapped: false,
    side: THREE.DoubleSide
  };
  if (!modern && hasMorphTargets) params.morphTargets = true;
  if (!modern && hasSkinning) params.skinning = true;
  const mat = new THREE.MeshBasicMaterial(params);
  const uniforms = { uBrow: { value: hexColor(THREE, '#20253A') } };
  mat.userData = { browUniforms: uniforms };
  mat.customProgramCacheKey = () => `slop_v7_brow_${hasMorphTargets ? '1' : '0'}_${hasSkinning ? '1' : '0'}`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uBrow = uniforms.uBrow;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uBrow;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = uBrow;');
  };
  return mat;
}

function makeLiveMouthMaterial(THREE, baseMap, hasMorphTargets, hasSkinning) {
  const modern = isModernThree(THREE);
  const params = {
    color: new THREE.Color(0xffffff),
    map: baseMap,
    gradientMap: getSharedLinearGrad(THREE),
    toneMapped: false,
    side: THREE.DoubleSide
  };
  if (!modern && hasMorphTargets) params.morphTargets = true;
  if (!modern && hasSkinning) params.skinning = true;
  const mat = new THREE.MeshToonMaterial(params);
  const uniforms = {
    uTeeth:  { value: hexColor(THREE, '#FDFBF9') },
    uTongue: { value: hexColor(THREE, '#D26678') },
    uCavity: { value: hexColor(THREE, '#682134') },
    uKeyDir: { value: makeNormVec3(THREE, STUDIO_KEY_DIR) }
  };
  mat.userData = { mouthUniforms: uniforms };
  mat.customProgramCacheKey = () => `slop_v9_mouth_toon_${hasMorphTargets ? '1' : '0'}_${hasSkinning ? '1' : '0'}`;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMouthWorldNorm;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvMouthWorldNorm = normalize( mat3( modelMatrix ) * objectNormal );');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uTeeth, uTongue, uCavity, uKeyDir;\nvarying vec3 vMouthWorldNorm;')
      .replace(
        'vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;',
        [
          'vec3 srgbM = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(1.0 / 2.2));',
          'float mMax = max(max(srgbM.r, srgbM.g), srgbM.b);',
          'float mMin = min(min(srgbM.r, srgbM.g), srgbM.b);',
          'float mSat = (mMax - mMin) / max(mMax, 0.001);',
          'float mLum = dot(srgbM, vec3(0.299, 0.587, 0.114));',
          'float teethW = smoothstep(0.18, 0.06, mSat) * smoothstep(0.74, 0.90, mLum);',
          'float tongueW = smoothstep(0.60, 0.655, mLum);',
          'vec3 mN = normalize(vMouthWorldNorm);',
          'if (!gl_FrontFacing) mN = -mN;',
          'float mWrap = clamp(dot(mN, uKeyDir) * 0.5 + 0.5, 0.0, 1.0);',
          'float cavShade = mix(0.76, 0.96, smoothstep(0.15, 0.78, mWrap));',
          'float teethShade = mix(0.84, 0.98, smoothstep(0.18, 0.72, mWrap));',
          'vec3 cavCol = mix(uCavity, uTongue, tongueW) * cavShade;',
          'vec3 outgoingLight = mix(cavCol, uTeeth * teethShade, teethW);'
        ].join('\n')
      );
  };
  return mat;
}

function makeAnimeLensMaterial(THREE, isShades) {
  const mat = new THREE.MeshBasicMaterial({
    color: hexColor(THREE, isShades ? '#181D34' : '#B8E4FF'),
    transparent: true,
    opacity: isShades ? 0.84 : 0.18,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide
  });
  mat.customProgramCacheKey = () => `slop_v7_lens_${isShades ? 'shd' : 'clr'}`;
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLensPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLensPos = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLensPos;')
      .replace(
        '#include <color_fragment>',
        isShades
          ? [
              '#include <color_fragment>',
              'float diag = sin(vLensPos.x * 8.0 + vLensPos.y * 10.5);',
              'float band = smoothstep(0.56, 0.72, diag);',
              'float glint = smoothstep(0.86, 0.94, diag);',
              'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.08, 0.22, 0.78), band);',
              'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.98, 1.0), glint);'
            ].join('\n')
          : [
              '#include <color_fragment>',
              'float diag = sin(vLensPos.x * 9.0 + vLensPos.y * 11.5);',
              'float slash = smoothstep(0.74, 0.88, diag);',
              'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), slash);',
              'diffuseColor.a = clamp(diffuseColor.a + slash * 0.38, 0.0, 0.85);'
            ].join('\n')
      );
  };
  return mat;
}

function makeWeldedOutlineGroup(THREE, meshEntries, inkHex, thickness, pinBottomY) {
  const modern = isModernThree(THREE);
  const accum = Object.create(null);
  for (let m = 0; m < meshEntries.length; m++) {
    const g = meshEntries[m].geometry;
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    if (!pos || !norm) continue;
    for (let i = 0; i < pos.count; i++) {
      const key = `${Math.round(pos.getX(i) * 400)},${Math.round(pos.getY(i) * 400)},${Math.round(pos.getZ(i) * 400)}`;
      let a = accum[key];
      if (!a) { a = [0, 0, 0]; accum[key] = a; }
      a[0] += norm.getX(i);
      a[1] += norm.getY(i);
      a[2] += norm.getZ(i);
    }
  }

  const grp = new THREE.Group();
  grp.name = 'cel_outline_group';
  for (let j = 0; j < meshEntries.length; j++) {
    const srcMesh = meshEntries[j];
    const og = srcMesh.geometry.clone();
    const opos = og.attributes.position;
    if (opos) {
      for (let vi = 0; vi < opos.count; vi++) {
        const k2 = `${Math.round(opos.getX(vi) * 400)},${Math.round(opos.getY(vi) * 400)},${Math.round(opos.getZ(vi) * 400)}`;
        const v = accum[k2];
        if (!v) continue;
        const len = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1.0;
        const th = (pinBottomY !== null && opos.getY(vi) < pinBottomY) ? 0.0 : thickness;
        opos.setXYZ(
          vi,
          opos.getX(vi) + (v[0] / len) * th,
          opos.getY(vi) + (v[1] / len) * th,
          opos.getZ(vi) + (v[2] / len) * th
        );
      }
      opos.needsUpdate = true;
    }
    const hasMorph = Boolean(og.morphAttributes && og.morphAttributes.position && og.morphAttributes.position.length > 0);
    const isSkinned = Boolean(srcMesh.isSkinnedMesh && srcMesh.skeleton);
    const omParams = {
      color: hexColor(THREE, inkHex),
      side: THREE.BackSide,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: 1.5,
      polygonOffsetUnits: 2.0
    };
    if (!modern && hasMorph) omParams.morphTargets = true;
    if (!modern && isSkinned) omParams.skinning = true;
    const om = new THREE.MeshBasicMaterial(omParams);
    const outMesh = isSkinned ? new THREE.SkinnedMesh(og, om) : new THREE.Mesh(og, om);
    if (isSkinned) {
      outMesh.bind(srcMesh.skeleton, srcMesh.bindMatrix);
      outMesh.frustumCulled = false;
    }
    if (hasMorph && srcMesh.morphTargetInfluences) {
      outMesh.morphTargetDictionary = srcMesh.morphTargetDictionary;
      outMesh.morphTargetInfluences = srcMesh.morphTargetInfluences;
    }
    outMesh.castShadow = false;
    outMesh.receiveShadow = false;
    outMesh.userData = {
      isOutline: true,
      sourceMesh: srcMesh,
      outlineRole: (srcMesh.userData && srcMesh.userData.outlineRole) || 'default'
    };
    grp.add(outMesh);
  }
  return grp;
}

function buildStageMaterial(THREE, matDef, hasVertexColors, glbTextures, slotName, nameHints, hasMorphTargets, hasSkinning) {
  const modern = isModernThree(THREE);
  const pbr = (matDef && matDef.pbrMetallicRoughness) || {};
  const factor = Array.isArray(pbr.baseColorFactor) ? pbr.baseColorFactor : [1, 1, 1, 1];
  const baseColor = setColorFromGltfLinear(new THREE.Color(), factor);
  const metallic = typeof pbr.metallicFactor === 'number' ? pbr.metallicFactor : 0.0;
  let baseMap = null;
  if (pbr.baseColorTexture && typeof pbr.baseColorTexture.index === 'number' && glbTextures) {
    baseMap = glbTextures[pbr.baseColorTexture.index] || null;
  }
  const doubleSided = Boolean(matDef && matDef.doubleSided);

  if (slotName === 'base') {
    if (hasAnyToken(nameHints, ['eyeiris', 'iris'])) {
      return { material: makeLiveIrisMaterial(THREE, baseMap, hasMorphTargets, hasSkinning), role: 'eye_iris', outlineRole: null, castShadow: false, receiveShadow: false, renderOrder: 2 };
    }
    if (hasAnyToken(nameHints, ['eyehighlight', 'eyehl', 'highlight'])) {
      const hlParams = { color: new THREE.Color(0xffffff), map: baseMap, transparent: true, depthWrite: false, alphaTest: 0.02, toneMapped: false, side: THREE.DoubleSide };
      if (!modern && hasMorphTargets) hlParams.morphTargets = true;
      if (!modern && hasSkinning) hlParams.skinning = true;
      return { material: new THREE.MeshBasicMaterial(hlParams), role: 'eye_highlight', outlineRole: null, castShadow: false, receiveShadow: false, renderOrder: 3 };
    }
    if (hasAnyToken(nameHints, ['eyeline', 'lash'])) {
      return { material: makeLiveEyelineMaterial(THREE, baseMap, hasMorphTargets, hasSkinning), role: 'eyeline', outlineRole: null, castShadow: false, receiveShadow: false, renderOrder: 4 };
    }
    if (hasAnyToken(nameHints, ['brow'])) {
      return { material: makeLiveBrowMaterial(THREE, baseMap, hasMorphTargets, hasSkinning), role: 'brow', outlineRole: null, castShadow: false, receiveShadow: false, renderOrder: 5 };
    }
    if (hasAnyToken(nameHints, ['mouth'])) {
      return { material: makeLiveMouthMaterial(THREE, baseMap, hasMorphTargets, hasSkinning), role: 'mouth', outlineRole: null, castShadow: false, receiveShadow: false, renderOrder: 1 };
    }
    if (hasAnyToken(nameHints, ['eyewhite', 'sclera'])) {
      const wmParams = { color: new THREE.Color(0xffffff), map: baseMap, toneMapped: false, side: THREE.DoubleSide };
      if (!modern && hasMorphTargets) wmParams.morphTargets = true;
      if (!modern && hasSkinning) wmParams.skinning = true;
      return { material: new THREE.MeshBasicMaterial(wmParams), role: 'eye_white', outlineRole: null, castShadow: false, receiveShadow: false, renderOrder: 1 };
    }
    const isFace = hasAnyToken(nameHints, ['face', 'head']);
    const skinMat = makeNextGenCelMaterial(THREE, {
      mode: 1,
      map: baseMap,
      isFace,
      hasMorphTargets,
      hasSkinning,
      doubleSided,
      rimStr: 0.42,
      fillStr: 0.19
    });
    return { material: skinMat, role: isFace ? 'face_skin' : 'body_skin', outlineRole: 'skin', castShadow: true, receiveShadow: true, renderOrder: 0 };
  }

  if (slotName === 'hair') {
    if (hasAnyToken(nameHints, ['gold', 'cuff', 'clip', 'hoop', 'ring', 'metal'])) {
      return {
        material: makeNextGenCelMaterial(THREE, { mode: 4, hasSkinning, deep: '#692E06', shd: '#B56212', lit: '#FFD242', hi: '#FFE888', rim: '#FFFCE0' }),
        role: 'hair_gold', outlineRole: 'gold', castShadow: true, receiveShadow: true, renderOrder: 0
      };
    }
    if (hasAnyToken(nameHints, ['band', 'ribbon', 'bow', 'tie', 'accent'])) {
      return {
        material: makeNextGenCelMaterial(THREE, { mode: 3, hasSkinning, deep: '#520A22', shd: '#861634', lit: '#DC3048', hi: '#FA566C', fill: '#9A4C7C', rim: '#FFA8B8', rimStr: 0.48 }),
        role: 'hair_band', outlineRole: 'band', castShadow: true, receiveShadow: true, renderOrder: 0
      };
    }
    return {
      material: makeNextGenCelMaterial(THREE, { mode: 2, hasSkinning, doubleSided, rimStr: 0.64, fillStr: 0.20 }),
      role: 'hair', outlineRole: 'hair', castShadow: true, receiveShadow: true, renderOrder: 0
    };
  }

  if (slotName === 'jacket') {
    if (hasAnyToken(nameHints, ['jacketgold', 'gold', 'brass', 'gilded'])) {
      return {
        material: makeNextGenCelMaterial(THREE, { mode: 4, hasSkinning, deep: '#692E06', shd: '#B56212', lit: '#FFD242', hi: '#FFE888', rim: '#FFFCE0' }),
        role: 'jacket_gold', outlineRole: 'gold', castShadow: true, receiveShadow: true, renderOrder: 0
      };
    }
    if (hasAnyToken(nameHints, ['gunmetal', 'slateaccent', 'anodized'])) {
      return {
        material: makeNextGenCelMaterial(THREE, { mode: 4, hasSkinning, deep: '#181D29', shd: '#2E3749', lit: '#4D5970', hi: '#7E8DA6', rim: '#D2E2FA' }),
        role: 'jacket_gunmetal', outlineRole: 'jacket_detail', castShadow: true, receiveShadow: true, renderOrder: 0
      };
    }
    if (metallic > 0.5 || hasAnyToken(nameHints, ['jacketmetal', 'matmetal', 'matjmetal', 'chrome', 'buckle', 'hardware', 'zipper', 'rivet', 'snap', 'aglet', 'dring'])) {
      return {
        material: makeNextGenCelMaterial(THREE, { mode: 5, hasSkinning, deep: '#2A3550', shd: '#6C7E9E', lit: '#D8E4F4', hi: '#F8FBFF', rim: '#FFFFFF' }),
        role: 'jacket_metal', outlineRole: 'jacket_detail', castShadow: true, receiveShadow: true, renderOrder: 0
      };
    }
    if (hasAnyToken(nameHints, ['sneakeraccent', 'shoeaccent', 'kickaccent', 'kicksaccent'])) {
      return {
        material: makeNextGenCelMaterial(THREE, { mode: 3, hasSkinning, vertexColors: hasVertexColors, rimStr: 0.40, fillStr: 0.20 }),
        role: 'jacket_main', outlineRole: 'jacket', castShadow: true, receiveShadow: true, renderOrder: 0
      };
    }
    if (hasAnyToken(nameHints, ['innertee', 'heathertee', 'undertee', 'layeredtee', 'crewtee', 'bonetee'])) {
      return {
        material: makeNextGenCelMaterial(THREE, { mode: 3, hasSkinning, vertexColors: hasVertexColors, deep: '#84889A', shd: '#B8B8C2', lit: '#E6E4DC', hi: '#F4F2EC', fill: '#B2B8D4', rim: '#FAF8F4', rimStr: 0.22 }),
        role: 'jacket_inner_tee', outlineRole: 'jacket_trim', castShadow: true, receiveShadow: true, renderOrder: 0
      };
    }
    if (hasAnyToken(nameHints, ['creamsleeve', 'varsitysleeve', 'creamleather'])) {
      return {
        material: makeNextGenCelMaterial(THREE, { mode: 3, hasSkinning, vertexColors: hasVertexColors, deep: '#827F84', shd: '#B9B4AE', lit: '#EAE6DC', hi: '#F6F3EC', fill: '#B4B4CC', rim: '#FFFDF8', rimStr: 0.26 }),
        role: 'jacket_leather', outlineRole: 'jacket_trim', castShadow: true, receiveShadow: true, renderOrder: 0
      };
    }
    if (hasAnyToken(nameHints, ['midsole', 'outsole', 'sole', 'lace', 'trim', 'ivory', 'white', 'cord', 'drawstring', 'stripe', 'rib'])) {
      return {
        material: makeNextGenCelMaterial(THREE, { mode: 3, hasSkinning, vertexColors: hasVertexColors, deep: '#7C849A', shd: '#AEB4C4', lit: '#ECEAE4', hi: '#F8F7F2', fill: '#B0BCD8', rim: '#FAF8F4', rimStr: 0.26 }),
        role: 'jacket_trim', outlineRole: 'jacket_trim', castShadow: true, receiveShadow: true, renderOrder: 0
      };
    }
    if (hasAnyToken(nameHints, ['khaki', 'chino', 'sand', 'stone', 'beige', 'tanpant'])) {
      return {
        material: makeNextGenCelMaterial(THREE, { mode: 3, hasSkinning, vertexColors: hasVertexColors, deep: '#4A4038', shd: '#766A5C', lit: '#AE9F8A', hi: '#C6B8A2', fill: '#7A768C', rim: '#DED4C2', rimStr: 0.20 }),
        role: 'jacket_pants', outlineRole: 'jacket_dark', castShadow: true, receiveShadow: true, renderOrder: 0
      };
    }
    if (hasAnyToken(nameHints, ['olivepant', 'olivecargo', 'sagecargo', 'armycargo'])) {
      return {
        material: makeNextGenCelMaterial(THREE, { mode: 3, hasSkinning, vertexColors: hasVertexColors, deep: '#161E1C', shd: '#28342E', lit: '#445448', hi: '#5C6E60', fill: '#4A5C6A', rim: '#8EA89A', rimStr: 0.20 }),
        role: 'jacket_pants', outlineRole: 'jacket_dark', castShadow: true, receiveShadow: true, renderOrder: 0
      };
    }
    if (hasAnyToken(nameHints, ['denim', 'jean', 'selvedge', 'skaterpant', 'indigo'])) {
      return {
        material: makeNextGenCelMaterial(THREE, { mode: 3, hasSkinning, vertexColors: hasVertexColors, deep: '#0E1322', shd: '#1B243B', lit: '#2E3C5C', hi: '#46587E', fill: '#4C5E92', rim: '#7EA2D8', rimStr: 0.22 }),
        role: 'jacket_denim', outlineRole: 'jacket_dark', castShadow: true, receiveShadow: true, renderOrder: 0
      };
    }
    if (hasAnyToken(nameHints, ['pant', 'jogger', 'cargo', 'trouser', 'trackpant', 'bottom', 'legwear'])) {
      return {
        material: makeNextGenCelMaterial(THREE, { mode: 3, hasSkinning, vertexColors: hasVertexColors, deep: '#0B0F1A', shd: '#151B28', lit: '#242B3A', hi: '#3A445C', fill: '#48568A', rim: '#6E96D8', rimStr: 0.22 }),
        role: 'jacket_pants', outlineRole: 'jacket_dark', castShadow: true, receiveShadow: true, renderOrder: 0
      };
    }
    if (hasAnyToken(nameHints, ['sneaker', 'shoe', 'boot', 'kick', 'dunk'])) {
      return {
        material: makeNextGenCelMaterial(THREE, { mode: 3, hasSkinning, vertexColors: hasVertexColors, deep: '#0E121E', shd: '#181F30', lit: '#283044', hi: '#44526E', fill: '#52649C', rim: '#82B4EC', rimStr: 0.28 }),
        role: 'jacket_sneaker', outlineRole: 'jacket_dark', castShadow: true, receiveShadow: true, renderOrder: 0
      };
    }
    if (hasAnyToken(nameHints, ['dark', 'char', 'neck', 'inner', 'shirt', 'tee', 'lining', 'strap', 'harness', 'cuff', 'collar'])) {
      return {
        material: makeNextGenCelMaterial(THREE, { mode: 3, hasSkinning, vertexColors: hasVertexColors, deep: '#0A0E18', shd: '#141B2B', lit: '#222A3C', hi: '#36415A', fill: '#445486', rim: '#6A94D6', rimStr: 0.22 }),
        role: 'jacket_dark', outlineRole: 'jacket_dark', castShadow: true, receiveShadow: true, renderOrder: 0
      };
    }
    return {
      material: makeNextGenCelMaterial(THREE, { mode: 3, hasSkinning, vertexColors: hasVertexColors, rimStr: 0.34, fillStr: 0.20 }),
      role: 'jacket_main', outlineRole: 'jacket', castShadow: true, receiveShadow: true, renderOrder: 0
    };
  }

  if (slotName === 'gear') {
    if (hasAnyToken(nameHints, ['shadeslens', 'shadelens', 'tintedlens'])) {
      return { material: makeAnimeLensMaterial(THREE, true), role: 'gear_lens', outlineRole: null, castShadow: false, receiveShadow: false, renderOrder: 6 };
    }
    if (hasAnyToken(nameHints, ['clearlens', 'lens', 'glass'])) {
      const isShd = hasAnyToken(nameHints, ['shade', 'goggle', 'goglens', 'visor']);
      return { material: makeAnimeLensMaterial(THREE, isShd), role: 'gear_lens', outlineRole: null, castShadow: false, receiveShadow: false, renderOrder: 6 };
    }
    if (hasAnyToken(nameHints, ['hpneon', 'neon', 'led', 'emissive', 'glow'])) {
      const lumG = baseColor.r * 0.299 + baseColor.g * 0.587 + baseColor.b * 0.114;
      const spreadG = Math.max(baseColor.r, baseColor.g, baseColor.b) - Math.min(baseColor.r, baseColor.g, baseColor.b);
      const neonCol = (spreadG > 0.12 && lumG > 0.08) ? baseColor.clone() : hexColor(THREE, '#4EEAFF');
      return {
        material: new THREE.MeshBasicMaterial({ color: neonCol, toneMapped: false, side: THREE.DoubleSide }),
        role: 'gear_neon', outlineRole: null, castShadow: false, receiveShadow: false, renderOrder: 1
      };
    }
    if (hasAnyToken(nameHints, ['pearl'])) {
      return {
        material: makeNextGenCelMaterial(THREE, { mode: 5, deep: '#765B54', shd: '#B49888', lit: '#FFF8F2', hi: '#FFFFFF', rim: '#FFFFFF' }),
        role: 'gear_pearl', outlineRole: 'gear_thin', castShadow: false, receiveShadow: true, renderOrder: 0
      };
    }
    if (hasAnyToken(nameHints, ['eyewearpad', 'nosepad', 'pad'])) {
      const padMat = makeNextGenCelMaterial(THREE, { mode: 6, rimStr: 0.25 });
      padMat.color.copy(hexColor(THREE, '#E4E8F0'));
      return { material: padMat, role: 'gear_pad', outlineRole: null, castShadow: false, receiveShadow: false, renderOrder: 0 };
    }
    if (hasAnyToken(nameHints, ['eyeweargold', 'gold'])) {
      return {
        material: makeNextGenCelMaterial(THREE, { mode: 4, deep: '#692E06', shd: '#B56212', lit: '#FFD242', hi: '#FFE888', rim: '#FFFCE0' }),
        role: 'gear_gold', outlineRole: hasAnyToken(nameHints, ['eyewear']) ? 'gear_thin' : 'gold', castShadow: false, receiveShadow: true, renderOrder: 0
      };
    }
    if (hasAnyToken(nameHints, ['eyewearsilver'])) {
      return {
        material: makeNextGenCelMaterial(THREE, { mode: 4, deep: '#4A566E', shd: '#7C8CA8', lit: '#D8E2F2', hi: '#FFFFFF', rim: '#FFFFFF' }),
        role: 'gear_silver', outlineRole: 'gear_thin', castShadow: false, receiveShadow: true, renderOrder: 0
      };
    }
    if (hasAnyToken(nameHints, ['eyewearframe', 'frame', 'rim', 'temple', 'bridge', 'acetate'])) {
      return {
        material: makeNextGenCelMaterial(THREE, { mode: 4, deep: '#0B0E18', shd: '#181E2E', lit: '#2A3248', hi: '#5C6C92', rim: '#B8DCFF' }),
        role: 'gear_frame', outlineRole: 'gear_thin', castShadow: false, receiveShadow: true, renderOrder: 0
      };
    }
    if (metallic > 0.5 || hasAnyToken(nameHints, ['metal', 'steel', 'silver', 'chrome'])) {
      return {
        material: makeNextGenCelMaterial(THREE, { mode: 4, deep: '#46526A', shd: '#7888A6', lit: '#D0DCEE', hi: '#FFFFFF', rim: '#FFFFFF' }),
        role: 'gear_metal', outlineRole: 'gear', castShadow: true, receiveShadow: true, renderOrder: 0
      };
    }
    const gMat = makeNextGenCelMaterial(THREE, { mode: 6, map: baseMap, vertexColors: hasVertexColors, rimStr: 0.44 });
    gMat.color.copy(baseColor);
    return { material: gMat, role: 'gear_body', outlineRole: 'gear', castShadow: true, receiveShadow: true, renderOrder: 0 };
  }

  if (slotName === 'crown') {
    const isDia = hasAnyToken(nameHints, ['dia', 'plat', 'saph', 'ice', 'crystal']);
    const isInlay = hasAnyToken(nameHints, ['inlay', 'velvet', 'enamel', 'saph']);
    const isRuby = hasAnyToken(nameHints, ['ruby', 'center']) && !isDia;
    const isPearl = hasAnyToken(nameHints, ['pearl', 'gem']) && !isDia;
    let cMat;
    if (isInlay && isDia) {
      cMat = makeNextGenCelMaterial(THREE, { mode: 4, deep: '#08164E', shd: '#0E2C82', lit: '#2268F0', hi: '#6CA8FF', rim: '#B8E8FF' });
    } else if (isInlay) {
      cMat = makeNextGenCelMaterial(THREE, { mode: 4, deep: '#3A1104', shd: '#66260A', lit: '#B8561A', hi: '#F09444', rim: '#FFE098' });
    } else if (isRuby) {
      cMat = makeNextGenCelMaterial(THREE, { mode: 4, deep: '#460416', shd: '#860C28', lit: '#FF2A52', hi: '#FF7896', rim: '#FFE2EA' });
    } else if (isPearl) {
      cMat = makeNextGenCelMaterial(THREE, { mode: 5, deep: '#765B54', shd: '#B49888', lit: '#FFF8EA', hi: '#FFFFFF', rim: '#FFFFFF' });
    } else if (isDia) {
      const isDiaGem = hasAnyToken(nameHints, ['gem', 'center', 'spire', 'crystal']);
      cMat = makeNextGenCelMaterial(THREE, { mode: 5, deep: '#103078', shd: '#2872C8', lit: isDiaGem ? '#7CEEFF' : '#DCECFB', hi: '#E8FEFF', rim: '#FFFFFF' });
    } else {
      cMat = makeNextGenCelMaterial(THREE, { mode: 4, deep: '#692E06', shd: '#B56212', lit: '#FFD242', hi: '#FFE888', rim: '#FFFCE0' });
    }
    return { material: cMat, role: isDia ? 'crown_diamond' : 'crown_gold', outlineRole: isDia ? 'crown_diamond' : 'crown_gold', castShadow: true, receiveShadow: true, renderOrder: 0 };
  }

  const fallbackMat = makeNextGenCelMaterial(THREE, { mode: 6, hasSkinning, map: baseMap, vertexColors: hasVertexColors });
  fallbackMat.color.copy(baseColor);
  return { material: fallbackMat, role: 'other', outlineRole: null, castShadow: true, receiveShadow: true, renderOrder: 0 };
}

// ---------------------------------------------------------------------------
// 4. Zero-Dependency glTF 2.0 (.glb) Parser + Tier-B `slopQuantBox` Decoder
// ---------------------------------------------------------------------------

const GLB_MAGIC = 0x46546C67;
const GLB_CHUNK_JSON = 0x4E4F534A;
const GLB_CHUNK_BIN = 0x004E4942;
const MAX_GLB_IMAGES = 8;
const MAX_GLB_IMAGE_BYTES = 2 * 1024 * 1024;
const MAX_MORPH_TARGETS = 16;
const MAX_GLB_BONES = 128;
const MAX_GLB_ANIMATIONS = 16;
const MAX_ANIM_CHANNELS = 256;

const COMPONENT_INFO = {
  5120: { Ctor: Int8Array, size: 1, read: (dv, o) => dv.getInt8(o) },
  5121: { Ctor: Uint8Array, size: 1, read: (dv, o) => dv.getUint8(o) },
  5122: { Ctor: Int16Array, size: 2, read: (dv, o) => dv.getInt16(o, true) },
  5123: { Ctor: Uint16Array, size: 2, read: (dv, o) => dv.getUint16(o, true) },
  5125: { Ctor: Uint32Array, size: 4, read: (dv, o) => dv.getUint32(o, true) },
  5126: { Ctor: Float32Array, size: 4, read: (dv, o) => dv.getFloat32(o, true) }
};

const TYPE_COMPONENTS = {
  SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16
};

// ---- BEGIN slop-meshopt (generated by tool/avatar/rig/gen_meshopt_section.mjs) ----
// EXT_meshopt_compression + KHR_mesh_quantization reader for avatar GLBs packed by
// tool/avatar/rig/meshopt.mjs. Files without the extension are untouched (old assets keep loading).
// Decoders: meshoptimizer 1.1, MIT License, Copyright (c) 2016-2026 Arseny Kapoulkine
// (packages/slop-avatar-sdk/THIRD-PARTY-LICENSES.md). The WebAssembly decoder is used once it is
// ready; before that, or where WebAssembly is unavailable, the pure-JS reference decoder runs.
var SLOP_MESHOPT_WASM = (function () {
  try {
    if (typeof WebAssembly !== 'object') return null;
// This file is part of meshoptimizer library and is distributed under the terms of MIT License.
// Copyright (C) 2016-2026, by Arseny Kapoulkine (arseny.kapoulkine@gmail.com)
return (function () {
	// Built with clang version 22.1.0-wasi-sdk
	// Built from meshoptimizer 1.1
	var wasm_base =
		'b9H79Tebbbe8Fv9Gbb9Gvuuuuueu9Giuuub9Geueu9Giuuueuixkbeeeddddillviebeoweuecj:Gdkr;Neqo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbeY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVbdE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbiL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtblK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949WboY9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVJ9V29VVbrl79IV9Rbwq:VZkdbk:XYi5ud9:du8Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxcj;abad9Uc;WFbGcjdadca0EhmaialfgPar9Rgoadfhsavaoadz:jjjjbgzceVhHcbhOdndninaeaO9nmeaPax9RaD6mdamaeaO9RaOamfgoae6EgAcsfglc9WGhCabaOad2fhXaAcethQaxaDfhiaOaeaoaeao6E9RhLalcl4cifcd4hKazcj;cbfaAfhYcbh8AazcjdfhEaHh3incbh5dnawTmbaxa8Acd4fRbbh5kcbh8Eazcj;cbfhqinaih8Fdndndndna5a8Ecet4ciGgoc9:fPdebdkaPa8F9RaA6mrazcj;cbfa8EaA2fa8FaAz:jjjjb8Aa8FaAfhixdkazcj;cbfa8EaA2fcbaAz:kjjjb8Aa8FhixekaPa8F9RaK6mva8FaKfhidnaCTmbaPai9RcK6mbaocdtc:q:G:cjbfcj:G:cjbawEhaczhrcbhlinargoc9Wfghaqfhrdndndndndndnaaa8Fahco4fRbbalcoG4ciGcdtfydbPDbedvivvvlvkar9cb83bwar9cb83bbxlkarcbaiRbdai8Xbb9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbaqaofgrcGfcbaicdfa8J9c8N1:NfghRbbag9cjjjjjw:dg8J9qE86bbarcVfcbaha8J9c8M1:NfghRbbag9cjjjjjl:dg8J9qE86bbarc7fcbaha8J9c8L1:NfghRbbag9cjjjjjd:dg8J9qE86bbarctfcbaha8J9c8K1:NfghRbbag9cjjjjje:dg8J9qE86bbarc91fcbaha8J9c8J1:NfghRbbag9cjjjj;ab:dg8J9qE86bbarc4fcbaha8J9cg1:NfghRbbag9cjjjja:dg8J9qE86bbarc93fcbaha8J9ch1:NfghRbbag9cjjjjz:dgg9qE86bbarc94fcbahag9ca1:NfghRbbai8Xbe9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbarc95fcbaha8J9c8N1:NfgiRbbag9cjjjjjw:dg8J9qE86bbarc96fcbaia8J9c8M1:NfgiRbbag9cjjjjjl:dg8J9qE86bbarc97fcbaia8J9c8L1:NfgiRbbag9cjjjjjd:dg8J9qE86bbarc98fcbaia8J9c8K1:NfgiRbbag9cjjjjje:dg8J9qE86bbarc99fcbaia8J9c8J1:NfgiRbbag9cjjjj;ab:dg8J9qE86bbarc9:fcbaia8J9cg1:NfgiRbbag9cjjjja:dg8J9qE86bbarcufcbaia8J9ch1:NfgiRbbag9cjjjjz:dgg9qE86bbaiag9ca1:NfhixikaraiRblaiRbbghco4g8Ka8KciSg8KE86bbaqaofgrcGfaiclfa8Kfg8KRbbahcl4ciGg8La8LciSg8LE86bbarcVfa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc7fa8Ka8Lfg8KRbbahciGghahciSghE86bbarctfa8Kahfg8KRbbaiRbeghco4g8La8LciSg8LE86bbarc91fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc4fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc93fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc94fa8Kahfg8KRbbaiRbdghco4g8La8LciSg8LE86bbarc95fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc96fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc97fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc98fa8KahfghRbbaiRbigico4g8Ka8KciSg8KE86bbarc99faha8KfghRbbaicl4ciGg8Ka8KciSg8KE86bbarc9:faha8KfghRbbaicd4ciGg8Ka8KciSg8KE86bbarcufaha8KfgrRbbaiciGgiaiciSgiE86bbaraifhixdkaraiRbwaiRbbghcl4g8Ka8KcsSg8KE86bbaqaofgrcGfaicwfa8Kfg8KRbbahcsGghahcsSghE86bbarcVfa8KahfghRbbaiRbeg8Kcl4g8La8LcsSg8LE86bbarc7faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarctfaha8KfghRbbaiRbdg8Kcl4g8La8LcsSg8LE86bbarc91faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc4faha8KfghRbbaiRbig8Kcl4g8La8LcsSg8LE86bbarc93faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc94faha8KfghRbbaiRblg8Kcl4g8La8LcsSg8LE86bbarc95faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc96faha8KfghRbbaiRbvg8Kcl4g8La8LcsSg8LE86bbarc97faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc98faha8KfghRbbaiRbog8Kcl4g8La8LcsSg8LE86bbarc99faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc9:faha8KfghRbbaiRbrgicl4g8Ka8KcsSg8KE86bbarcufaha8KfgrRbbaicsGgiaicsSgiE86bbaraifhixekarai8Pbw83bwarai8Pbb83bbaiczfhikdnaoaC9pmbalcdfhlaoczfhraPai9RcL0mekkaoaC6moaimexokaCmva8FTmvkaqaAfhqa8Ecefg8Ecl9hmbkdndndndnawTmbasa8Acd4fRbbgociGPlbedrbkaATmdaza8Afh8Fazcj;cbfhhcbh8EaEhaina8FRbbhraahocbhlinaoahalfRbbgqce4cbaqceG9R7arfgr86bbaoadfhoaAalcefgl9hmbkaacefhaa8Fcefh8FahaAfhha8Ecefg8Ecl9hmbxikkaATmeaza8Afhaazcj;cbfhhcbhoceh8EaYh8FinaEaofhlaa8Vbbhrcbhoinala8FaofRbbcwtahaofRbbgqVc;:FiGce4cbaqceG9R7arfgr87bbaladfhlaLaocefgofmbka8FaQfh8FcdhoaacdfhaahaQfhha8EceGhlcbh8EalmbxdkkaATmbaocl4h8Eaza8AfRbbhqcwhoa3hlinalRbbaotaqVhqalcefhlaocwfgoca9hmbkcbhhaEh8FaYhainazcj;cbfahfRbbhrcwhoaahlinalRbbaotarVhralaAfhlaocwfgoca9hmbkara8E94aq7hqcbhoa8Fhlinalaqao486bbalcefhlaocwfgoca9hmbka8Fadfh8FaacefhaahcefghaA9hmbkkaEclfhEa3clfh3a8Aclfg8Aad6mbkaXazcjdfaAad2z:jjjjb8AazazcjdfaAcufad2fadz:jjjjb8AaAaOfhOaihxaimbkc9:hoxdkcbc99aPax9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaok:ysezu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnalaeci9UgrcHf6mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecjez:kjjjb8Aav9cu83iUav9cu83i8Wav9cu83iyav9cu83iaav9cu83iKav9cu83izav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbavaiaqaDcsGfRbbgscl4gP9RcsGcdtfydbaxcefgOaPEhDavaias9RcsGcdtfydbaOaPTgzfgOascsGgPEhsaPThPdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiazfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaPfhiaOaPfhxxekaxcbalRbbgsEgHaDc;:eSgDfhOascsGhAdndnascl4gCmbaOcefhzxekaOhzavaiaC9RcsGcdtfydbhOkdndnaAmbazcefhxxekazhxavaias9RcsGcdtfydbhzkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhHascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaHhDxekaDcefhDkasce4cbasceG9R7amfgmhHkdndnaCcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhOaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkaOhsxekascefhskaPce4cbaPceG9R7amfgmhOkdndnaAcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhzaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkazhlxekalcefhlkaPce4cbaPceG9R7amfgmhzkdndnadcd9hmbabarcetfgDaH87ebaDclfaz87ebaDcdfaO87ebxekabarcdtfgDaHBdbaDcwfazBdbaDclfaOBdbkavc;abfaocitfgDaOBdbaDaHBdlavaicdtfaHBdbavc;abfaocefcsGcitfgDazBdbaDaOBdlavaicefgicsGcdtfaOBdbavc;abfaocdfcsGcitfgDaHBdbaDazBdlavaiaCTaCcsSVfgicsGcdtfazBdbaiaATaAcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnalaecvf9pmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:Lvoeue99dud99eud99dndnadcl9hmbaeTmeindndnabcdfgd8Sbb:Yab8Sbbgi:Ygl:l:tabcefgv8Sbbgo:Ygr:l:tgwJbb;:9cawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai86bbdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad86bbdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad86bbabclfhbaecufgembxdkkaeTmbindndnabclfgd8Ueb:Yab8Uebgi:Ygl:l:tabcdfgv8Uebgo:Ygr:l:tgwJb;:FSawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai87ebdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad87ebdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad87ebabcwfhbaecufgembkkk:4ioiue99dud99dud99dnaeTmbcbhiabhlindndnal8Uebgv:YgoJ:ji:1Salcof8UebgrciVgw:Y:vgDNJbbbZJbbb:;avcu9kEMgq:lJbbb9p9DTmbaq:Ohkxekcjjjj94hkkalclf8Uebhvalcdf8UebhxalarcefciGcetfak87ebdndnax:YgqaDNJbbbZJbbb:;axcu9kEMgm:lJbbb9p9DTmbam:Ohxxekcjjjj94hxkabaiarciGgkfcd7cetfax87ebdndnav:YgmaDNJbbbZJbbb:;avcu9kEMgP:lJbbb9p9DTmbaP:Ohvxekcjjjj94hvkalarcufciGcetfav87ebdndnawaw2:ZgPaPMaoaoN:taqaqN:tamamN:tgoJbbbbaoJbbbb9GE:raDNJbbbZMgD:lJbbb9p9DTmbaD:Ohrxekcjjjj94hrkalakcetfar87ebalcwfhlaiclfhiaecufgembkkk9mbdnadcd4ae2gdTmbinababydbgecwtcw91:Yaece91cjjj98Gcjjj;8if::NUdbabclfhbadcufgdmbkkk:Tvirud99eudndnadcl9hmbaeTmeindndnabRbbgiabcefgl8Sbbgvabcdfgo8Sbbgrf9R:YJbbuJabcifgwRbbgdce4adVgDcd4aDVgDcl4aDVgD:Z:vgqNJbbbZMgk:lJbbb9p9DTmbak:Ohxxekcjjjj94hxkaoax86bbdndnaraif:YaqNJbbbZMgk:lJbbb9p9DTmbak:Ohoxekcjjjj94hokalao86bbdndnavaifar9R:YaqNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabai86bbdndnaDadcetGadceGV:ZaqNJbbbZMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkawad86bbabclfhbaecufgembxdkkaeTmbindndnab8Vebgiabcdfgl8Uebgvabclfgo8Uebgrf9R:YJbFu9habcofgw8Vebgdce4adVgDcd4aDVgDcl4aDVgDcw4aDVgD:Z:vgqNJbbbZMgk:lJbbb9p9DTmbak:Ohxxekcjjjj94hxkaoax87ebdndnaraif:YaqNJbbbZMgk:lJbbb9p9DTmbak:Ohoxekcjjjj94hokalao87ebdndnavaifar9R:YaqNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabai87ebdndnaDadcetGadceGV:ZaqNJbbbZMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkawad87ebabcwfhbaecufgembkkk9teiucbcbyd:K:G:cjbgeabcifc98GfgbBd:K:G:cjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;LeeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiclfaeclfydbBdbaicwfaecwfydbBdbaicxfaecxfydbBdbaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk;aeedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdbaicxfalBdbaicwfalBdbaiclfalBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabkk83dbcj:Gdk8Kbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbc:K:Gdkl8W:qbb'; // embed! base
	var wasm_simd =
		'b9H79TebbbeKl9Gbb9Gvuuuuueu9Giuuub9Geueuixkbbebeeddddilve9Weeeviebeoweuecj:Gdkr;Neqo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbdY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVblE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtboK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbrL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949WbwY9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVJ9V29VVbDl79IV9Rbqq:W9Dklbzik94evu8Jjjjjbcz9Rhbcbheincbhdcbhiinabcwfadfaicjuaead4ceGglE86bbaialfhiadcefgdcw9hmbkaeai86b:q:W:cjbaecitab8Piw83i:q:G:cjbaecefgecjd9hmbkk:JBl8Aud97dur978Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaialfgxar9RhodnadTgmmbavaoad;8qbbkaicefhPcj;abad9Uc;WFbGcjdadca0EhsdndndnadTmbaoadfhzcbhHinaeaH9nmdaxaP9RaD6miabaHad2fhOaPaDfhAasaeaH9RaHasfae6EgCcsfgocl4cifcd4hXavcj;cbfaoc9WGgQcetfhLavcj;cbfaQci2fhKavcj;cbfaQfhYcbh8Aaoc;ab6hEincbh3dnawTmbaPa8Acd4fRbbh3kcbh5avcj;cbfh8Eindndndndna3a5cet4ciGgoc9:fPdebdkaxaA9RaQ6mwdnaQTmbavcj;cbfa5aQ2faAaQ;8qbbkaAaCfhAxdkaQTmeavcj;cbfa5aQ2fcbaQ;8kbxekaxaA9RaX6moaoclVcbawEhraAaXfhocbhidnaEmbaxao9Rc;Gb6mbcbhlina8EalfhidndndndndndnaAalco4fRbbgqciGarfPDbedibledibkaipxbbbbbbbbbbbbbbbbpklbxlkaiaopbblaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLg8Fcdp:mea8FpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogapxiiiiiiiiiiiiiiiip8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaoclffagRb:q:W:cjbfhoxikaiaopbbwaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogapxssssssssssssssssp8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaocwffagRb:q:W:cjbfhoxdkaiaopbbbpklbaoczfhoxekaiaopbbdaoRbbghcitpbi:q:G:cjbahRb:q:W:cjbghpsaoRbeggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpklbahaocdffagRb:q:W:cjbfhokdndndndndndnaqcd4ciGarfPDbedibledibkaiczfpxbbbbbbbbbbbbbbbbpklbxlkaiczfaopbblaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLg8Fcdp:mea8FpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogapxiiiiiiiiiiiiiiiip8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaoclffagRb:q:W:cjbfhoxikaiczfaopbbwaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogapxssssssssssssssssp8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaocwffagRb:q:W:cjbfhoxdkaiczfaopbbbpklbaoczfhoxekaiczfaopbbdaoRbbghcitpbi:q:G:cjbahRb:q:W:cjbghpsaoRbeggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpklbahaocdffagRb:q:W:cjbfhokdndndndndndnaqcl4ciGarfPDbedibledibkaicafpxbbbbbbbbbbbbbbbbpklbxlkaicafaopbblaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLg8Fcdp:mea8FpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogapxiiiiiiiiiiiiiiiip8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaoclffagRb:q:W:cjbfhoxikaicafaopbbwaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogapxssssssssssssssssp8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbahaocwffagRb:q:W:cjbfhoxdkaicafaopbbbpklbaoczfhoxekaicafaopbbdaoRbbghcitpbi:q:G:cjbahRb:q:W:cjbghpsaoRbeggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpklbahaocdffagRb:q:W:cjbfhokdndndndndndnaqco4arfPDbedibledibkaic8Wfpxbbbbbbbbbbbbbbbbpklbxlkaic8Wfaopbblaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLg8Fcdp:mea8FpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogapxiiiiiiiiiiiiiiiip8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Ngicitpbi:q:G:cjbaiRb:q:W:cjbgipsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbaiaoclffaqRb:q:W:cjbfhoxikaic8Wfaopbbwaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogapxssssssssssssssssp8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Ngicitpbi:q:G:cjbaiRb:q:W:cjbgipsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spklbaiaocwffaqRb:q:W:cjbfhoxdkaic8Wfaopbbbpklbaoczfhoxekaic8WfaopbbdaoRbbgicitpbi:q:G:cjbaiRb:q:W:cjbgipsaoRbegqcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpklbaiaocdffaqRb:q:W:cjbfhokalc;abfhialcjefaQ0meaihlaxao9Rc;Fb0mbkkdnaiaQ9pmbaici4hlinaxao9RcK6mwa8EaifhqdndndndndndnaAaico4fRbbalcoG4ciGarfPDbedibledibkaqpxbbbbbbbbbbbbbbbbpkbbxlkaqaopbblaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLg8Fcdp:mea8FpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogapxiiiiiiiiiiiiiiiip8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spkbbahaoclffagRb:q:W:cjbfhoxikaqaopbbwaopbbbg8Fclp:mea8FpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogapxssssssssssssssssp8Jg8Fp5b9cjF;8;4;W;G;ab9:9cU1:Nghcitpbi:q:G:cjbahRb:q:W:cjbghpsa8Fp5e9cjF;8;4;W;G;ab9:9cU1:Nggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPaaa8Fp9spkbbahaocwffagRb:q:W:cjbfhoxdkaqaopbbbpkbbaoczfhoxekaqaopbbdaoRbbghcitpbi:q:G:cjbahRb:q:W:cjbghpsaoRbeggcitpbi:q:G:cjbp9UpmbedilvorzHOACXQLpPpkbbahaocdffagRb:q:W:cjbfhokalcdfhlaiczfgiaQ6mbkkaohAaoTmoka8EaQfh8Ea5cefg5cl9hmbkdndndndnawTmbaza8Acd4fRbbglciGPlbedwbkaQTmdavcjdfa8Afhlava8Afpbdbh8Jcbhoinalavcj;cbfaofpblbg8KaYaofpblbg8LpmbzeHdOiAlCvXoQrLg8MaLaofpblbg8NaKaofpblbgypmbzeHdOiAlCvXoQrLg8PpmbezHdiOAlvCXorQLg8Fcep9Ta8Fpxeeeeeeeeeeeeeeeegap9op9Hp9rg8Fa8Jp9Ug8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp9Ug8Jp9Abbbaladfgla8Ja8Ma8PpmwDKYqk8AExm35Ps8E8Fg8Fcep9Ta8Faap9op9Hp9rg8Fp9Ug8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp9Ug8Jp9Abbbaladfgla8Ja8Ka8LpmwKDYq8AkEx3m5P8Es8Fg8Ka8NaypmwKDYq8AkEx3m5P8Es8Fg8LpmbezHdiOAlvCXorQLg8Fcep9Ta8Faap9op9Hp9rg8Fp9Ug8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp9Ug8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp9Ug8Jp9Abbbaladfgla8Ja8Ka8LpmwDKYqk8AExm35Ps8E8Fg8Fcep9Ta8Faap9op9Hp9rg8Fp9Ugap9Abbbaladfglaaa8Fa8Fpmlvorlvorlvorlvorp9Ugap9Abbbaladfglaaa8Fa8FpmwDqkwDqkwDqkwDqkp9Ugap9Abbbaladfglaaa8Fa8FpmxmPsxmPsxmPsxmPsp9Ug8Jp9AbbbaladfhlaoczfgoaQ6mbxikkaQTmeavcjdfa8Afhlava8Afpbdbh8Jcbhoinalavcj;cbfaofpblbg8KaYaofpblbg8LpmbzeHdOiAlCvXoQrLg8MaLaofpblbg8NaKaofpblbgypmbzeHdOiAlCvXoQrLg8PpmbezHdiOAlvCXorQLg8Fcep:nea8Fpxebebebebebebebebgap9op:bep9rg8Fa8Jp:oeg8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp:oeg8Jp9Abbbaladfgla8Ja8Ma8PpmwDKYqk8AExm35Ps8E8Fg8Fcep:nea8Faap9op:bep9rg8Fp:oeg8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp:oeg8Jp9Abbbaladfgla8Ja8Ka8LpmwKDYq8AkEx3m5P8Es8Fg8Ka8NaypmwKDYq8AkEx3m5P8Es8Fg8LpmbezHdiOAlvCXorQLg8Fcep:nea8Faap9op:bep9rg8Fp:oeg8Jp9Abbbaladfgla8Ja8Fa8Fpmlvorlvorlvorlvorp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmwDqkwDqkwDqkwDqkp:oeg8Jp9Abbbaladfgla8Ja8Fa8FpmxmPsxmPsxmPsxmPsp:oeg8Jp9Abbbaladfgla8Ja8Ka8LpmwDKYqk8AExm35Ps8E8Fg8Fcep:nea8Faap9op:bep9rg8Fp:oegap9Abbbaladfglaaa8Fa8Fpmlvorlvorlvorlvorp:oegap9Abbbaladfglaaa8Fa8FpmwDqkwDqkwDqkwDqkp:oegap9Abbbaladfglaaa8Fa8FpmxmPsxmPsxmPsxmPsp:oeg8Jp9AbbbaladfhlaoczfgoaQ6mbxdkkaQTmbcbhocbalcl4gl9Rc8FGhiavcjdfa8Afhrava8Afpbdbhainaravcj;cbfaofpblbg8JaYaofpblbg8KpmbzeHdOiAlCvXoQrLg8LaLaofpblbg8MaKaofpblbg8NpmbzeHdOiAlCvXoQrLgypmbezHdiOAlvCXorQLg8Faip:Rea8Falp:Tep9qg8Faap9rgap9Abbbaradfgraaa8Fa8Fpmlvorlvorlvorlvorp9rgap9Abbbaradfgraaa8Fa8FpmwDqkwDqkwDqkwDqkp9rgap9Abbbaradfgraaa8Fa8FpmxmPsxmPsxmPsxmPsp9rgap9Abbbaradfgraaa8LaypmwDKYqk8AExm35Ps8E8Fg8Faip:Rea8Falp:Tep9qg8Fp9rgap9Abbbaradfgraaa8Fa8Fpmlvorlvorlvorlvorp9rgap9Abbbaradfgraaa8Fa8FpmwDqkwDqkwDqkwDqkp9rgap9Abbbaradfgraaa8Fa8FpmxmPsxmPsxmPsxmPsp9rgap9Abbbaradfgraaa8Ja8KpmwKDYq8AkEx3m5P8Es8Fg8Ja8Ma8NpmwKDYq8AkEx3m5P8Es8Fg8KpmbezHdiOAlvCXorQLg8Faip:Rea8Falp:Tep9qg8Fp9rgap9Abbbaradfgraaa8Fa8Fpmlvorlvorlvorlvorp9rgap9Abbbaradfgraaa8Fa8FpmwDqkwDqkwDqkwDqkp9rgap9Abbbaradfgraaa8Fa8FpmxmPsxmPsxmPsxmPsp9rgap9Abbbaradfgraaa8Ja8KpmwDKYqk8AExm35Ps8E8Fg8Faip:Rea8Falp:Tep9qg8Fp9rgap9Abbbaradfgraaa8Fa8Fpmlvorlvorlvorlvorp9rgap9Abbbaradfgraaa8Fa8FpmwDqkwDqkwDqkwDqkp9rgap9Abbbaradfgraaa8Fa8FpmxmPsxmPsxmPsxmPsp9rgap9AbbbaradfhraoczfgoaQ6mbkka8Aclfg8Aad6mbkdnaCad2goTmbaOavcjdfao;8qbbkdnammbavavcjdfaCcufad2fad;8qbbkaCaHfhHc9:hoaAhPaAmbxlkkaeTmbaDalfhrcbhocuhlinaralaD9RglfaD6mdasaeao9Raoasfae6Eaofgoae6mbkaial9RhPkcbc99axaP9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaokwbz:bjjjbkNsezu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnalaeci9UgrcHf6mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecje;8kbav9cu83iUav9cu83i8Wav9cu83iyav9cu83iaav9cu83iKav9cu83izav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbavaiaqaDcsGfRbbgscl4gP9RcsGcdtfydbaxcefgOaPEhDavaias9RcsGcdtfydbaOaPTgzfgOascsGgPEhsaPThPdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiazfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaPfhiaOaPfhxxekaxcbalRbbgsEgHaDc;:eSgDfhOascsGhAdndnascl4gCmbaOcefhzxekaOhzavaiaC9RcsGcdtfydbhOkdndnaAmbazcefhxxekazhxavaias9RcsGcdtfydbhzkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhHascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaHhDxekaDcefhDkasce4cbasceG9R7amfgmhHkdndnaCcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhOaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkaOhsxekascefhskaPce4cbaPceG9R7amfgmhOkdndnaAcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhzaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkazhlxekalcefhlkaPce4cbaPceG9R7amfgmhzkdndnadcd9hmbabarcetfgDaH87ebaDclfaz87ebaDcdfaO87ebxekabarcdtfgDaHBdbaDcwfazBdbaDclfaOBdbkavc;abfaocitfgDaOBdbaDaHBdlavaicdtfaHBdbavc;abfaocefcsGcitfgDazBdbaDaOBdlavaicefgicsGcdtfaOBdbavc;abfaocdfcsGcitfgDaHBdbaDazBdlavaiaCTaCcsSVfgicsGcdtfazBdbaiaATaAcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnalaecvf9pmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk;Toio97eue97aec98Ghedndnadcl9hmbaeTmecbhdinababpbbbgicKp:RecKp:Sep;6eglaicwp:RecKp:Sep;6ealp;Geaiczp:RecKp:Sep;6egvp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egralpxbbbjbbbjbbbjbbbjgwp9op9rp;Keglpxbb;:9cbb;:9cbb;:9cbb;:9calalp;Meaoaop;Meavaravawp9op9rp;Keglalp;Mep;Kep;Kep;Jep;Negvp;Mepxbbn0bbn0bbn0bbn0grp;KepxFbbbFbbbFbbbFbbbp9oaipxbbbFbbbFbbbFbbbFp9op9qalavp;Mearp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaoavp;Mearp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpkbbabczfhbadclfgdae6mbxdkkaeTmbcbhdinabczfgDaDpbbbgipxbbbbbbFFbbbbbbFFgwp9oabpbbbgoaipmbediwDqkzHOAKY8AEgvczp:Reczp:Sep;6eglaoaipmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;6eavczp:Sep;6egvp;Gealp;Gep;Kep;Legipxbbbbbbbbbbbbbbbbp:2egralpxbbbjbbbjbbbjbbbjgqp9op9rp;Keglpxb;:FSb;:FSb;:FSb;:FSalalp;Meaiaip;Meavaravaqp9op9rp;Keglalp;Mep;Kep;Kep;Jep;Negvp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbp9oaiavp;Mearp;Keczp:Rep9qgialavp;Mearp;KepxFFbbFFbbFFbbFFbbp9oglpmwDKYqk8AExm35Ps8E8Fp9qpkbbabaoawp9oaialpmbezHdiOAlvCXorQLp9qpkbbabcafhbadclfgdae6mbkkk;2ileue97euo97dnaec98GgiTmbcbheinabcKfpx:ji:1S:ji:1S:ji:1S:ji:1SabpbbbglabczfgvpbbbgopmlvorxmPsCXQL358E8Fgrczp:Segwpxibbbibbbibbbibbbp9qp;6egDp;NegqaDaDp;MegDaDp;KealaopmbediwDqkzHOAKY8AEgDczp:Reczp:Sep;6eglalp;MeaDczp:Sep;6egoaop;Mearczp:Reczp:Sep;6egrarp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jep;Mepxbbn0bbn0bbn0bbn0gDp;KepxFFbbFFbbFFbbFFbbgkp9oaqaop;MeaDp;Keczp:Rep9qgoaqalp;MeaDp;Keakp9oaqarp;MeaDp;Keczp:Rep9qgDpmwDKYqk8AExm35Ps8E8Fglp5eawclp:RegqpEi:T:j83ibavalp5baqpEd:T:j83ibabcwfaoaDpmbezHdiOAlvCXorQLgDp5eaqpEe:T:j83ibabaDp5baqpEb:T:j83ibabcafhbaeclfgeai6mbkkkuee97dnadcd4ae2c98GgeTmbcbhdinababpbbbgicwp:Recwp:Sep;6eaicep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepkbbabczfhbadclfgdae6mbkkk:Sodw97euaec98Ghedndnadcl9hmbaeTmecbhdinabpxbbuJbbuJbbuJbbuJabpbbbgicKp:TeglaicYp:Tep9qgvcdp:Teavp9qgvclp:Teavp9qgop;6ep;Negvaicwp:RecKp:SegraipxFbbbFbbbFbbbFbbbgwp9ogDp:Uep;6ep;Mepxbbn0bbn0bbn0bbn0gqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9oavaDarp:Xeaiczp:RecKp:Segip:Uep;6ep;Meaqp;Keawp9op9qavaDaraip:Uep:Xep;6ep;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qavaoalcep:Rep9oalpxebbbebbbebbbebbbp9op9qp;6ep;Meaqp;KecKp:Rep9qpkbbabczfhbadclfgdae6mbxdkkaeTmbcbhdinabczfgkpxbFu9hbFu9hbFu9hbFu9habpbbbglakpbbbgrpmlvorxmPsCXQL358E8Fgvczp:TegqavcHp:Tep9qgicdp:Teaip9qgiclp:Teaip9qgicwp:Teaip9qgop;6ep;NegialarpmbediwDqkzHOAKY8AEgDpxFFbbFFbbFFbbFFbbglp9ograDczp:Segwp:Ueavczp:Reczp:SegDp:Xep;6ep;Mepxbbn0bbn0bbn0bbn0gvp;Kealp9oaiarawaDp:Uep:Xep;6ep;Meavp;Keczp:Rep9qgwaiaoaqcep:Rep9oaqpxebbbebbbebbbebbbp9op9qp;6ep;Meavp;Keczp:ReaiaDarp:Uep;6ep;Meavp;Kealp9op9qgipmwDKYqk8AExm35Ps8E8FpkbbabawaipmbezHdiOAlvCXorQLpkbbabcafhbadclfgdae6mbkkk9teiucbcbydj:G:cjbgeabcifc98GfgbBdj:G:cjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaikkxebcj:Gdklz:zbb'; // embed! simd

	var detector = new Uint8Array([
		0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 3, 3, 2, 0, 0, 5, 3, 1, 0, 1, 12, 1, 0, 10, 22, 2, 12, 0, 65, 0, 65, 0, 65, 0, 252, 10, 0, 0,
		11, 7, 0, 65, 0, 253, 15, 26, 11,
	]);
	var wasmpack = new Uint8Array([
		32, 0, 65, 2, 1, 106, 34, 33, 3, 128, 11, 4, 13, 64, 6, 253, 10, 7, 15, 116, 127, 5, 8, 12, 40, 16, 19, 54, 20, 9, 27, 255, 113, 17, 42, 67,
		24, 23, 146, 148, 18, 14, 22, 45, 70, 69, 56, 114, 101, 21, 25, 63, 75, 136, 108, 28, 118, 29, 73, 115,
	]);

	if (typeof WebAssembly !== 'object') {
		return {
			supported: false,
		};
	}

	var wasm = WebAssembly.validate(detector) ? unpack(wasm_simd) : unpack(wasm_base);

	var instance;

	var ready = WebAssembly.instantiate(wasm, {}).then(function (result) {
		instance = result.instance;
		instance.exports.__wasm_call_ctors();
	});

	function unpack(data) {
		var result = new Uint8Array(data.length);
		for (var i = 0; i < data.length; ++i) {
			var ch = data.charCodeAt(i);
			result[i] = ch > 96 ? ch - 97 : ch > 64 ? ch - 39 : ch + 4;
		}
		var write = 0;
		for (var i = 0; i < data.length; ++i) {
			result[write++] = result[i] < 60 ? wasmpack[result[i]] : (result[i] - 60) * 64 + result[++i];
		}
		return result.buffer.slice(0, write);
	}

	function decode(instance, fun, target, count, size, source, filter) {
		var sbrk = instance.exports.sbrk;
		var count4 = (count + 3) & ~3;
		var tp = sbrk(count4 * size);
		var sp = sbrk(source.length);
		var heap = new Uint8Array(instance.exports.memory.buffer);
		heap.set(source, sp);
		var res = fun(tp, count, size, sp, source.length);
		if (res == 0 && filter) {
			filter(tp, count4, size);
		}
		target.set(heap.subarray(tp, tp + count * size));
		sbrk(tp - sbrk(0));
		if (res != 0) {
			throw new Error('Malformed buffer data: ' + res);
		}
	}

	var filters = {
		NONE: '',
		OCTAHEDRAL: 'meshopt_decodeFilterOct',
		QUATERNION: 'meshopt_decodeFilterQuat',
		EXPONENTIAL: 'meshopt_decodeFilterExp',
		COLOR: 'meshopt_decodeFilterColor',
	};

	var decoders = {
		ATTRIBUTES: 'meshopt_decodeVertexBuffer',
		TRIANGLES: 'meshopt_decodeIndexBuffer',
		INDICES: 'meshopt_decodeIndexSequence',
	};

	var workers = [];
	var requestId = 0;

	function createWorker(url) {
		var worker = {
			object: new Worker(url),
			pending: 0,
			requests: {},
		};

		worker.object.onmessage = function (event) {
			var data = event.data;

			worker.pending -= data.count;
			worker.requests[data.id][data.action](data.value);
			delete worker.requests[data.id];
		};

		return worker;
	}

	function initWorkers(count) {
		var source =
			'self.ready = WebAssembly.instantiate(new Uint8Array([' +
			new Uint8Array(wasm) +
			']), {})' +
			'.then(function(result) { result.instance.exports.__wasm_call_ctors(); return result.instance; });' +
			'self.onmessage = ' +
			workerProcess.name +
			';' +
			decode.toString() +
			workerProcess.toString();

		var blob = new Blob([source], { type: 'text/javascript' });
		var url = URL.createObjectURL(blob);

		for (var i = workers.length; i < count; ++i) {
			workers[i] = createWorker(url);
		}

		for (var i = count; i < workers.length; ++i) {
			workers[i].object.postMessage({});
		}

		workers.length = count;

		URL.revokeObjectURL(url);
	}

	function decodeWorker(count, size, source, mode, filter) {
		var worker = workers[0];

		for (var i = 1; i < workers.length; ++i) {
			if (workers[i].pending < worker.pending) {
				worker = workers[i];
			}
		}

		return new Promise(function (resolve, reject) {
			var data = new Uint8Array(source);
			var id = ++requestId;

			worker.pending += count;
			worker.requests[id] = { resolve: resolve, reject: reject };
			worker.object.postMessage({ id: id, count: count, size: size, source: data, mode: mode, filter: filter }, [data.buffer]);
		});
	}

	function workerProcess(event) {
		var data = event.data;
		self.ready.then(function (instance) {
			if (!data.id) {
				return self.close();
			}
			try {
				var target = new Uint8Array(data.count * data.size);
				decode(instance, instance.exports[data.mode], target, data.count, data.size, data.source, instance.exports[data.filter]);
				self.postMessage({ id: data.id, count: data.count, action: 'resolve', value: target }, [target.buffer]);
			} catch (error) {
				self.postMessage({ id: data.id, count: data.count, action: 'reject', value: error });
			}
		});
	}

	return {
		ready: ready,
		supported: true,
		useWorkers: function (count) {
			initWorkers(count);
		},
		decodeVertexBuffer: function (target, count, size, source, filter) {
			decode(instance, instance.exports.meshopt_decodeVertexBuffer, target, count, size, source, instance.exports[filters[filter]]);
		},
		decodeIndexBuffer: function (target, count, size, source) {
			decode(instance, instance.exports.meshopt_decodeIndexBuffer, target, count, size, source);
		},
		decodeIndexSequence: function (target, count, size, source) {
			decode(instance, instance.exports.meshopt_decodeIndexSequence, target, count, size, source);
		},
		decodeGltfBuffer: function (target, count, size, source, mode, filter) {
			decode(instance, instance.exports[decoders[mode]], target, count, size, source, instance.exports[filters[filter]]);
		},
		decodeGltfBufferAsync: function (count, size, source, mode, filter) {
			if (workers.length > 0) {
				return decodeWorker(count, size, source, decoders[mode], filters[filter]);
			}

			return ready.then(function () {
				var target = new Uint8Array(count * size);
				decode(instance, instance.exports[decoders[mode]], target, count, size, source, instance.exports[filters[filter]]);
				return target;
			});
		},
	};
})();


  } catch (_) {
    return null;
  }
})();
var SLOP_MESHOPT_WASM_READY = false;
if (SLOP_MESHOPT_WASM && SLOP_MESHOPT_WASM.supported && SLOP_MESHOPT_WASM.ready) {
  SLOP_MESHOPT_WASM.ready.then(function () { SLOP_MESHOPT_WASM_READY = true; }, function () {});
}
var SLOP_MESHOPT_REF = (function () {
// This file is part of meshoptimizer library and is distributed under the terms of MIT License.
// Copyright (C) 2016-2026, by Arseny Kapoulkine (arseny.kapoulkine@gmail.com)

// This is the reference decoder implementation by Jasper St. Pierre.
// It follows the decoder interface and should be a drop-in replacement for the actual decoder from meshopt_decoder module
// It is provided for educational value and is not recommended for use in production because it's not performance-optimized.

const MeshoptDecoder = {};
MeshoptDecoder.supported = true;
MeshoptDecoder.ready = Promise.resolve();

function assert(cond) {
	if (!cond) {
		throw new Error('Assertion failed');
	}
}

function dezig(v) {
	return (v & 1) !== 0 ? ~(v >>> 1) : v >>> 1;
}

MeshoptDecoder.decodeVertexBuffer = (target, elementCount, byteStride, source, filter) => {
	assert(source[0] === 0xa0 || source[0] === 0xa1);
	const version = source[0] & 0x0f;

	const maxBlockElements = Math.min((0x2000 / byteStride) & ~0x000f, 0x100);

	const deltas = new Uint8Array(maxBlockElements * byteStride);

	const tailSize = version === 0 ? byteStride : byteStride + byteStride / 4;
	const tailDataOffs = source.length - tailSize;

	// What deltas are stored relative to
	const tempData = source.slice(tailDataOffs, tailDataOffs + byteStride);

	// Channel modes for v1
	const channels = version === 0 ? null : source.slice(tailDataOffs + byteStride, tailDataOffs + tailSize);

	let srcOffs = 1; // Skip header byte

	const headerModes = [
		[0, 2, 4, 8], // v0
		[0, 1, 2, 4], // v1, when control is 0
		[1, 2, 4, 8], // v1, when control is 1
	];

	// Attribute blocks
	for (let dstElemBase = 0; dstElemBase < elementCount; dstElemBase += maxBlockElements) {
		const attrBlockElementCount = Math.min(elementCount - dstElemBase, maxBlockElements);
		const groupCount = ((attrBlockElementCount + 0x0f) & ~0x0f) >>> 4;
		const headerByteCount = ((groupCount + 0x03) & ~0x03) >>> 2;

		// Control modes for v1
		const controlBitsOffs = srcOffs;
		srcOffs += version === 0 ? 0 : byteStride / 4;

		// Zero out deltas to simplify logic
		deltas.fill(0x00);

		// Data blocks
		for (let byte = 0; byte < byteStride; byte++) {
			const deltaBase = byte * attrBlockElementCount;

			// Control mode for current byte for v1
			const controlMode = version === 0 ? 0 : (source[controlBitsOffs + (byte >>> 2)] >>> ((byte & 0x03) << 1)) & 0x03;

			if (controlMode === 2) {
				// All byte deltas are 0; no data is stored for this byte
				continue;
			} else if (controlMode === 3) {
				// Byte deltas are stored uncompressed with no header bits
				deltas.set(source.subarray(srcOffs, srcOffs + attrBlockElementCount), deltaBase);
				srcOffs += attrBlockElementCount;
				continue;
			}

			// Header bits are omitted for v1 when using control modes 2/3
			const headerBitsOffs = srcOffs;
			srcOffs += headerByteCount;

			for (let group = 0; group < groupCount; group++) {
				const mode = (source[headerBitsOffs + (group >>> 2)] >>> ((group & 0x03) << 1)) & 0x03;
				const modeBits = headerModes[version === 0 ? 0 : controlMode + 1][mode];

				const deltaOffs = deltaBase + (group << 4);

				if (modeBits === 0) {
					// All 16 byte deltas are 0; the size of the encoded block is 0 bytes
				} else if (modeBits === 1) {
					// Deltas are using 1-bit sentinel encoding; the size of the encoded block is [2..18] bytes
					const srcBase = srcOffs;
					srcOffs += 0x02;
					for (let m = 0; m < 0x10; m++) {
						// Bits are stored from least significant to most significant for 1-bit encoding
						const shift = m & 0x07;
						let delta = (source[srcBase + (m >>> 3)] >>> shift) & 0x01;
						if (delta === 1) delta = source[srcOffs++];
						deltas[deltaOffs + m] = delta;
					}
				} else if (modeBits === 2) {
					// Deltas are using 2-bit sentinel encoding; the size of the encoded block is [4..20] bytes
					const srcBase = srcOffs;
					srcOffs += 0x04;
					for (let m = 0; m < 0x10; m++) {
						// 0 = >>> 6, 1 = >>> 4, 2 = >>> 2, 3 = >>> 0
						const shift = 6 - ((m & 0x03) << 1);
						let delta = (source[srcBase + (m >>> 2)] >>> shift) & 0x03;
						if (delta === 3) delta = source[srcOffs++];
						deltas[deltaOffs + m] = delta;
					}
				} else if (modeBits === 4) {
					// Deltas are using 4-bit sentinel encoding; the size of the encoded block is [8..24] bytes
					const srcBase = srcOffs;
					srcOffs += 0x08;
					for (let m = 0; m < 0x10; m++) {
						// 0 = >>> 6, 1 = >>> 4, 2 = >>> 2, 3 = >>> 0
						const shift = 4 - ((m & 0x01) << 2);
						let delta = (source[srcBase + (m >>> 1)] >>> shift) & 0x0f;
						if (delta === 0xf) delta = source[srcOffs++];
						deltas[deltaOffs + m] = delta;
					}
				} else {
					// All 16 byte deltas are stored verbatim; the size of the encoded block is 16 bytes
					deltas.set(source.subarray(srcOffs, srcOffs + 0x10), deltaOffs);
					srcOffs += 0x10;
				}
			}
		}

		// Go through and apply deltas to data
		for (let elem = 0; elem < attrBlockElementCount; elem++) {
			const dstElem = dstElemBase + elem;

			for (let byteGroup = 0; byteGroup < byteStride; byteGroup += 4) {
				let channelMode = version === 0 ? 0 : channels[byteGroup >>> 2] & 0x03;
				assert(channelMode !== 0x03);

				if (channelMode === 0) {
					// Channel 0 (byte deltas): Byte deltas are stored as zigzag-encoded differences between the byte values of the element and the byte values of the previous element in the same position.
					for (let byte = byteGroup; byte < byteGroup + 4; byte++) {
						const delta = dezig(deltas[byte * attrBlockElementCount + elem]);
						const temp = (tempData[byte] + delta) & 0xff; // wrap around

						const dstOffs = dstElem * byteStride + byte;
						target[dstOffs] = tempData[byte] = temp;
					}
				} else if (channelMode === 1) {
					// Channel 1 (2-byte deltas): 2-byte deltas are computed as zigzag-encoded differences between 16-bit values of the element and the previous element in the same position.
					for (let byte = byteGroup; byte < byteGroup + 4; byte += 2) {
						const delta = dezig(deltas[byte * attrBlockElementCount + elem] + (deltas[(byte + 1) * attrBlockElementCount + elem] << 8));
						let temp = tempData[byte] + (tempData[byte + 1] << 8);

						temp = (temp + delta) & 0xffff; // wrap around

						const dstOffs = dstElem * byteStride + byte;
						target[dstOffs] = tempData[byte] = temp & 0xff;
						target[dstOffs + 1] = tempData[byte + 1] = temp >>> 8;
					}
				} else if (channelMode === 2) {
					// Channel 2 (4-byte XOR deltas): 4-byte deltas are computed as XOR between 32-bit values of the element and the previous element in the same position, with an additional rotation applied based on the high 4 bits of the channel mode byte.
					const byte = byteGroup;
					const delta =
						deltas[byte * attrBlockElementCount + elem] +
						(deltas[(byte + 1) * attrBlockElementCount + elem] << 8) +
						(deltas[(byte + 2) * attrBlockElementCount + elem] << 16) +
						(deltas[(byte + 3) * attrBlockElementCount + elem] << 24);
					let temp = tempData[byte] + (tempData[byte + 1] << 8) + (tempData[byte + 2] << 16) + (tempData[byte + 3] << 24);

					const rot = channels[byteGroup >>> 2] >>> 4;
					temp = temp ^ ((delta >>> rot) | (delta << (32 - rot))); // rotate and XOR

					const dstOffs = dstElem * byteStride + byte;
					target[dstOffs] = tempData[byte] = temp & 0xff;
					target[dstOffs + 1] = tempData[byte + 1] = (temp >>> 8) & 0xff;
					target[dstOffs + 2] = tempData[byte + 2] = (temp >>> 16) & 0xff;
					target[dstOffs + 3] = tempData[byte + 3] = temp >>> 24;
				}
			}
		}
	}

	const tailSizePadded = Math.max(tailSize, version === 0 ? 32 : 24);
	assert(srcOffs == source.length - tailSizePadded);

	// Filters - only applied if filter isn't undefined or NONE
	if (filter === 'OCTAHEDRAL') {
		assert(byteStride === 4 || byteStride === 8);

		const dst = byteStride === 4 ? new Int8Array(target.buffer) : new Int16Array(target.buffer);
		const maxInt = byteStride === 4 ? 127 : 32767;

		for (let i = 0; i < 4 * elementCount; i += 4) {
			let x = dst[i + 0],
				y = dst[i + 1],
				one = dst[i + 2];
			x /= one;
			y /= one;
			const z = 1.0 - Math.abs(x) - Math.abs(y);
			const t = Math.max(-z, 0.0);
			x -= x >= 0 ? t : -t;
			y -= y >= 0 ? t : -t;
			const h = maxInt / Math.hypot(x, y, z);
			dst[i + 0] = Math.round(x * h);
			dst[i + 1] = Math.round(y * h);
			dst[i + 2] = Math.round(z * h);
			// keep dst[i + 3] as is
		}
	} else if (filter === 'QUATERNION') {
		assert(byteStride === 8);

		const dst = new Int16Array(target.buffer);

		for (let i = 0; i < 4 * elementCount; i += 4) {
			const inputW = dst[i + 3];
			const maxComponent = inputW & 0x03;
			const s = Math.SQRT1_2 / (inputW | 0x03);
			let x = dst[i + 0] * s;
			let y = dst[i + 1] * s;
			let z = dst[i + 2] * s;
			let w = Math.sqrt(Math.max(0.0, 1.0 - x ** 2 - y ** 2 - z ** 2));
			dst[i + ((maxComponent + 1) % 4)] = Math.round(x * 32767);
			dst[i + ((maxComponent + 2) % 4)] = Math.round(y * 32767);
			dst[i + ((maxComponent + 3) % 4)] = Math.round(z * 32767);
			dst[i + ((maxComponent + 0) % 4)] = Math.round(w * 32767);
		}
	} else if (filter === 'EXPONENTIAL') {
		assert((byteStride & 0x03) === 0x00);

		const src = new Int32Array(target.buffer);
		const dst = new Float32Array(target.buffer);
		for (let i = 0; i < (byteStride * elementCount) / 4; i++) {
			const v = src[i],
				exp = v >> 24,
				mantissa = (v << 8) >> 8;
			dst[i] = 2.0 ** exp * mantissa;
		}
	} else if (filter === 'COLOR') {
		assert(byteStride === 4 || byteStride === 8);

		const maxInt = (1 << (byteStride * 2)) - 1;

		const data = byteStride === 4 ? new Uint8Array(target.buffer) : new Uint16Array(target.buffer, 0, elementCount * 4);
		const dataSigned = byteStride === 4 ? new Int8Array(target.buffer) : new Int16Array(target.buffer, 0, elementCount * 4);

		for (let i = 0; i < elementCount * 4; i += 4) {
			const y = data[i + 0];
			const co = dataSigned[i + 1];
			const cg = dataSigned[i + 2];
			const alphaInput = data[i + 3];

			// Recover scale from alpha high bit - find highest bit set
			const alphaBit = 31 - Math.clz32(alphaInput);
			const as = (1 << (alphaBit + 1)) - 1;

			// YCoCg to RGB conversion
			const r = y + co - cg;
			const g = y + cg;
			const b = y - co - cg;

			// Expand alpha by one bit, replicating last bit
			let a = alphaInput & (as >> 1);
			a = (a << 1) | (a & 1);

			// Scale to full range
			const ss = maxInt / as;

			// Store result
			data[i + 0] = Math.round(r * ss);
			data[i + 1] = Math.round(g * ss);
			data[i + 2] = Math.round(b * ss);
			data[i + 3] = Math.round(a * ss);
		}
	}
};

function pushfifo(fifo, n) {
	for (let i = fifo.length - 1; i > 0; i--) fifo[i] = fifo[i - 1];
	fifo[0] = n;
}

MeshoptDecoder.decodeIndexBuffer = (target, count, byteStride, source) => {
	assert(source[0] === 0xe1);
	assert(count % 3 === 0);
	assert(byteStride === 2 || byteStride === 4);

	let dst;
	if (byteStride === 2) dst = new Uint16Array(target.buffer);
	else dst = new Uint32Array(target.buffer);

	const triCount = count / 3;

	let codeOffs = 0x01;
	let dataOffs = codeOffs + triCount;
	let codeauxOffs = source.length - 0x10;

	function readLEB128() {
		let n = 0;
		for (let i = 0; ; i += 7) {
			const b = source[dataOffs++];
			n |= (b & 0x7f) << i;

			if (b < 0x80) return n;
		}
	}

	let next = 0,
		last = 0;
	const edgefifo = new Uint32Array(32);
	const vertexfifo = new Uint32Array(16);

	function decodeIndex(v) {
		return (last += dezig(v));
	}

	let dstOffs = 0;
	for (let i = 0; i < triCount; i++) {
		const code = source[codeOffs++];
		const b0 = code >>> 4,
			b1 = code & 0x0f;

		if (b0 < 0x0f) {
			const a = edgefifo[(b0 << 1) + 0],
				b = edgefifo[(b0 << 1) + 1];
			let c = -1;

			if (b1 === 0x00) {
				c = next++;
				pushfifo(vertexfifo, c);
			} else if (b1 < 0x0d) {
				c = vertexfifo[b1];
			} else if (b1 === 0x0d) {
				c = --last;
				pushfifo(vertexfifo, c);
			} else if (b1 === 0x0e) {
				c = ++last;
				pushfifo(vertexfifo, c);
			} else if (b1 === 0x0f) {
				const v = readLEB128();
				c = decodeIndex(v);
				pushfifo(vertexfifo, c);
			}

			// fifo pushes happen backwards
			pushfifo(edgefifo, b);
			pushfifo(edgefifo, c);
			pushfifo(edgefifo, c);
			pushfifo(edgefifo, a);

			dst[dstOffs++] = a;
			dst[dstOffs++] = b;
			dst[dstOffs++] = c;
		} else {
			// b0 === 0x0F
			let a = -1,
				b = -1,
				c = -1;

			if (b1 < 0x0e) {
				const e = source[codeauxOffs + b1];
				const z = e >>> 4,
					w = e & 0x0f;

				a = next++;

				if (z === 0x00) b = next++;
				else b = vertexfifo[z - 1];

				if (w === 0x00) c = next++;
				else c = vertexfifo[w - 1];

				pushfifo(vertexfifo, a);
				if (z === 0x00) pushfifo(vertexfifo, b);
				if (w === 0x00) pushfifo(vertexfifo, c);
			} else {
				const e = source[dataOffs++];
				if (e === 0x00) next = 0;

				const z = e >>> 4,
					w = e & 0x0f;

				if (b1 === 0x0e) a = next++;
				else a = decodeIndex(readLEB128());

				if (z === 0x00) b = next++;
				else if (z === 0x0f) b = decodeIndex(readLEB128());
				else b = vertexfifo[z - 1];

				if (w === 0x00) c = next++;
				else if (w === 0x0f) c = decodeIndex(readLEB128());
				else c = vertexfifo[w - 1];

				pushfifo(vertexfifo, a);
				if (z === 0x00 || z === 0x0f) pushfifo(vertexfifo, b);
				if (w === 0x00 || w === 0x0f) pushfifo(vertexfifo, c);
			}

			pushfifo(edgefifo, a);
			pushfifo(edgefifo, b);
			pushfifo(edgefifo, b);
			pushfifo(edgefifo, c);
			pushfifo(edgefifo, c);
			pushfifo(edgefifo, a);

			dst[dstOffs++] = a;
			dst[dstOffs++] = b;
			dst[dstOffs++] = c;
		}
	}
};

MeshoptDecoder.decodeIndexSequence = (target, count, byteStride, source) => {
	assert(source[0] === 0xd1);
	assert(byteStride === 2 || byteStride === 4);

	let dst;
	if (byteStride === 2) dst = new Uint16Array(target.buffer);
	else dst = new Uint32Array(target.buffer);

	let dataOffs = 0x01;

	function readLEB128() {
		let n = 0;
		for (let i = 0; ; i += 7) {
			const b = source[dataOffs++];
			n |= (b & 0x7f) << i;

			if (b < 0x80) return n;
		}
	}

	const last = new Uint32Array(2);

	for (let i = 0; i < count; i++) {
		const v = readLEB128();
		const b = v & 0x01;
		const delta = dezig(v >>> 1);
		dst[i] = last[b] += delta;
	}
};

MeshoptDecoder.decodeGltfBuffer = (target, count, size, source, mode, filter) => {
	const table = {
		ATTRIBUTES: MeshoptDecoder.decodeVertexBuffer,
		TRIANGLES: MeshoptDecoder.decodeIndexBuffer,
		INDICES: MeshoptDecoder.decodeIndexSequence,
	};
	assert(table[mode] !== undefined);
	table[mode](target, count, size, source, filter);
};

MeshoptDecoder.decodeGltfBufferAsync = (count, size, source, mode, filter) => {
	const target = new Uint8Array(count * size);
	MeshoptDecoder.decodeGltfBuffer(target, count, size, source, mode, filter);
	return Promise.resolve(target);
};

// node.js interface:
// for (let k in MeshoptDecoder) exports[k] = MeshoptDecoder[k];

return MeshoptDecoder;
})();

// Decodes every compressed bufferView of a parsed GLB into one plain BIN and points the views at it.
// Mutates gltf.bufferViews; returns the new BIN bytes (or the input when nothing is compressed).
function slopInflateMeshoptGlb(gltf, binBytes) {
  var used = gltf && Array.isArray(gltf.extensionsUsed) && gltf.extensionsUsed.indexOf('EXT_meshopt_compression') >= 0;
  if (!used || !binBytes || !Array.isArray(gltf.bufferViews)) return binBytes;
  var fallbackLen = 0;
  if (Array.isArray(gltf.buffers)) {
    for (var b = 0; b < gltf.buffers.length; b++) {
      var bx = gltf.buffers[b] && gltf.buffers[b].extensions && gltf.buffers[b].extensions.EXT_meshopt_compression;
      if (bx && bx.fallback) fallbackLen = Math.max(fallbackLen, gltf.buffers[b].byteLength || 0);
    }
  }
  var shift = (binBytes.byteLength + 3) & ~3;
  if (fallbackLen <= 0 || fallbackLen > 64 * 1024 * 1024) return binBytes;
  var out = new Uint8Array(shift + fallbackLen);
  out.set(binBytes, 0);
  var dec = SLOP_MESHOPT_WASM_READY ? SLOP_MESHOPT_WASM : SLOP_MESHOPT_REF;
  for (var i = 0; i < gltf.bufferViews.length; i++) {
    var bv = gltf.bufferViews[i];
    var ext = bv && bv.extensions && bv.extensions.EXT_meshopt_compression;
    if (!ext) continue;
    var count = ext.count | 0, stride = ext.byteStride | 0, dst = shift + (bv.byteOffset || 0);
    var srcStart = ext.byteOffset || 0, srcLen = ext.byteLength | 0;
    if (count <= 0 || stride <= 0 || dst + count * stride > out.byteLength || srcStart + srcLen > binBytes.byteLength) continue;
    var target = new Uint8Array(count * stride);
    var source = binBytes.subarray(srcStart, srcStart + srcLen);
    try {
      dec.decodeGltfBuffer(target, count, stride, source, ext.mode, ext.filter);
    } catch (err) {
      if (dec === SLOP_MESHOPT_REF) throw err;
      SLOP_MESHOPT_REF.decodeGltfBuffer(target, count, stride, source, ext.mode, ext.filter);
    }
    out.set(target, dst);
    bv.byteOffset = dst;
    bv.buffer = 0;
  }
  return out;
}

// KHR_mesh_quantization morph deltas arrive as normalized integers; the stage keeps float32 morphs.
function slopDequantizeMorph(ta) {
  if (!ta || !ta.normalized || ta.array instanceof Float32Array) return ta;
  var div = ta.array instanceof Int16Array ? 32767 : ta.array instanceof Int8Array ? 127
    : ta.array instanceof Uint16Array ? 65535 : ta.array instanceof Uint8Array ? 255 : 0;
  if (!div) return ta;
  var f = new Float32Array(ta.array.length);
  for (var k = 0; k < f.length; k++) f[k] = Math.max(ta.array[k] / div, -1);
  return { array: f, itemSize: ta.itemSize, normalized: false, count: ta.count, componentType: 5126, extras: ta.extras };
}

// Packed GLB bytes -> plain GLB bytes (one BIN, float32 morphs), for tools and caches that read
// GLBs themselves. Plain input comes back unchanged. (The SDK exports it as decodeSlopAvatarGlb.)
function slopDecodeAvatarGlbBytes(bytes) {
  var dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.byteLength < 20 || dv.getUint32(0, true) !== 0x46546C67) return bytes;
  var jsonLen = dv.getUint32(12, true);
  var gltf = JSON.parse(new TextDecoder('utf-8').decode(bytes.subarray(20, 20 + jsonLen)));
  if (!Array.isArray(gltf.extensionsUsed) || gltf.extensionsUsed.indexOf('EXT_meshopt_compression') < 0) return bytes;
  var binOff = 20 + jsonLen;
  var bin = binOff + 8 <= bytes.byteLength ? bytes.subarray(binOff + 8, binOff + 8 + dv.getUint32(binOff, true)) : new Uint8Array(0);
  bin = slopInflateMeshoptGlb(gltf, bin);
  var extra = [], len = (bin.byteLength + 3) & ~3;
  var morph = Object.create(null);
  (gltf.meshes || []).forEach(function (m) {
    (m.primitives || []).forEach(function (p) {
      (p.targets || []).forEach(function (t) { if (t.POSITION !== undefined) morph[t.POSITION] = true; });
    });
  });
  (gltf.accessors || []).forEach(function (a, i) {
    if (!morph[i] || !a.normalized || a.componentType === 5126) return;
    if (a.bufferView === undefined && !a.sparse) { a.componentType = 5126; delete a.normalized; return; }   // all zeros, no data
    var ta = slopDequantizeMorph(readAccessor(gltf, bin, i));
    var fb = new Uint8Array(ta.array.buffer);
    extra.push({ at: len, bytes: fb });
    a.bufferView = gltf.bufferViews.push({ buffer: 0, byteOffset: len, byteLength: fb.byteLength }) - 1;
    delete a.byteOffset; delete a.normalized; delete a.sparse;
    a.componentType = 5126;
    len += (fb.byteLength + 3) & ~3;
  });
  var outBin = new Uint8Array(len);
  outBin.set(bin, 0);
  for (var k = 0; k < extra.length; k++) outBin.set(extra[k].bytes, extra[k].at);
  gltf.bufferViews.forEach(function (bv) {
    if (bv.extensions) { delete bv.extensions.EXT_meshopt_compression; if (!Object.keys(bv.extensions).length) delete bv.extensions; }
    bv.buffer = 0;
  });
  gltf.buffers = [{ byteLength: len }];
  ['extensionsUsed', 'extensionsRequired'].forEach(function (key) {
    if (!gltf[key]) return;
    gltf[key] = gltf[key].filter(function (e) { return e !== 'EXT_meshopt_compression' && e !== 'KHR_mesh_quantization'; });
    if (!gltf[key].length) delete gltf[key];
  });
  var json = new TextEncoder().encode(JSON.stringify(gltf));
  var jl = (json.byteLength + 3) & ~3;
  var out = new Uint8Array(12 + 8 + jl + 8 + len);
  var o = new DataView(out.buffer);
  o.setUint32(0, 0x46546C67, true); o.setUint32(4, 2, true); o.setUint32(8, out.byteLength, true);
  o.setUint32(12, jl, true); o.setUint32(16, 0x4E4F534A, true);
  out.set(json, 20);
  for (var sp = json.byteLength; sp < jl; sp++) out[20 + sp] = 0x20;
  o.setUint32(20 + jl, len, true); o.setUint32(24 + jl, 0x004E4942, true);
  out.set(outBin, 28 + jl);
  return out;
}
// ---- END slop-meshopt ----

function decodeUtf8(bytes) {
  if (typeof TextDecoder !== 'undefined') {
    return new TextDecoder('utf-8').decode(bytes);
  }
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return decodeURIComponent(escape(s));
}

function readBufferSlice(binBytes, bufferView, byteOffset, count, numComponents, compInfo) {
  const total = count * numComponents;
  const out = new compInfo.Ctor(total);
  if (!bufferView || !binBytes) return out;
  const base = (bufferView.byteOffset || 0) + (byteOffset || 0);
  const elemBytes = numComponents * compInfo.size;
  const stride = bufferView.byteStride || elemBytes;
  const aligned = ((binBytes.byteOffset + base) % compInfo.size) === 0;

  if (stride === elemBytes && aligned && base + total * compInfo.size <= binBytes.byteLength) {
    out.set(new compInfo.Ctor(binBytes.buffer, binBytes.byteOffset + base, total));
    return out;
  }
  const dv = new DataView(binBytes.buffer, binBytes.byteOffset, binBytes.byteLength);
  const maxByte = binBytes.byteLength - compInfo.size;
  for (let i = 0; i < count; i++) {
    const row = base + i * stride;
    for (let k = 0; k < numComponents; k++) {
      const pos = row + k * compInfo.size;
      out[i * numComponents + k] = pos <= maxByte ? compInfo.read(dv, pos) : 0;
    }
  }
  return out;
}

function readAccessor(gltf, binBytes, accessorIndex) {
  const acc = gltf.accessors && gltf.accessors[accessorIndex];
  if (!acc) return null;
  const compInfo = COMPONENT_INFO[acc.componentType];
  const numComponents = TYPE_COMPONENTS[acc.type];
  if (!compInfo || !numComponents) return null;
  const count = acc.count || 0;
  if (count < 0 || count > 200000) return null;
  const bv = acc.bufferView !== undefined && gltf.bufferViews ? gltf.bufferViews[acc.bufferView] : null;
  const array = readBufferSlice(binBytes, bv, acc.byteOffset || 0, count, numComponents, compInfo);

  if (acc.sparse && acc.sparse.count > 0 && acc.sparse.count <= 200000 && gltf.bufferViews) {
    const sparseCount = acc.sparse.count;
    const idxInfo = COMPONENT_INFO[acc.sparse.indices.componentType];
    const idxBv = gltf.bufferViews[acc.sparse.indices.bufferView];
    const valBv = gltf.bufferViews[acc.sparse.values.bufferView];
    if (idxInfo && idxBv && valBv) {
      const indices = readBufferSlice(binBytes, idxBv, acc.sparse.indices.byteOffset || 0, sparseCount, 1, idxInfo);
      const values = readBufferSlice(binBytes, valBv, acc.sparse.values.byteOffset || 0, sparseCount, numComponents, compInfo);
      for (let s = 0; s < sparseCount; s++) {
        const dst = indices[s] * numComponents;
        const src = s * numComponents;
        for (let c = 0; c < numComponents; c++) {
          if (dst + c < array.length) array[dst + c] = values[src + c];
        }
      }
    }
  }

  return {
    array,
    itemSize: numComponents,
    normalized: acc.normalized === true,
    count,
    componentType: acc.componentType,
    extras: acc.extras || null
  };
}

function convertPrimitiveIndices(rawIndices, mode, vertexCount) {
  if (mode === undefined || mode === 4) return rawIndices;
  const srcLen = rawIndices ? rawIndices.length : vertexCount;
  if (srcLen < 3) return null;
  const out = [];
  const idxAt = (i) => (rawIndices ? rawIndices[i] : i);
  if (mode === 5) {
    for (let i = 0; i < srcLen - 2; i++) {
      if ((i & 1) === 0) out.push(idxAt(i), idxAt(i + 1), idxAt(i + 2));
      else out.push(idxAt(i + 1), idxAt(i), idxAt(i + 2));
    }
    return vertexCount > 65535 ? new Uint32Array(out) : new Uint16Array(out);
  }
  if (mode === 6) {
    const v0 = idxAt(0);
    for (let j = 1; j < srcLen - 1; j++) out.push(v0, idxAt(j), idxAt(j + 1));
    return vertexCount > 65535 ? new Uint32Array(out) : new Uint16Array(out);
  }
  return rawIndices;
}

function decodeEmbeddedGlbTextures(THREE, gltf, binBytes, onTextureReady) {
  const textures = [];
  if (!gltf || !binBytes || !Array.isArray(gltf.textures) || !Array.isArray(gltf.images) || !Array.isArray(gltf.bufferViews)) {
    return textures;
  }
  const imageCount = Math.min(gltf.images.length, MAX_GLB_IMAGES);
  const decodedByImageIdx = Object.create(null);

  function getOrDecodeImageTexture(imgIdx) {
    if (imgIdx < 0 || imgIdx >= imageCount) return null;
    if (decodedByImageIdx[imgIdx]) return decodedByImageIdx[imgIdx];
    const imgDef = gltf.images[imgIdx];
    if (!imgDef || imgDef.bufferView === undefined || imgDef.uri !== undefined) return null;
    const mime = imgDef.mimeType;
    if (mime !== 'image/png' && mime !== 'image/jpeg' && mime !== 'image/webp') return null;
    const bv = gltf.bufferViews[imgDef.bufferView];
    if (!bv) return null;
    const start = bv.byteOffset || 0;
    const len = bv.byteLength || 0;
    if (len <= 0 || len > MAX_GLB_IMAGE_BYTES || start < 0 || start + len > binBytes.byteLength) return null;
    const slice = binBytes.subarray(start, start + len);
    const tex = new THREE.Texture();
    tex.userData = { disposed: false, loaded: false, listeners: [] };
    configureColorTexture(THREE, tex);
    decodedByImageIdx[imgIdx] = tex;

    const markTexReady = () => {
      tex.userData.loaded = true;
      const ls = tex.userData.listeners;
      if (Array.isArray(ls)) {
        for (let li = 0; li < ls.length; li++) {
          try { ls[li](); } catch (_) {}
        }
        tex.userData.listeners = [];
      }
      if (typeof onTextureReady === 'function') onTextureReady(tex);
    };

    const decodeViaImageElement = (blob) => {
      if (typeof Image === 'undefined') return;
      const loadFromSrc = (src, revoke) => {
        const imgEl = new Image();
        imgEl.onload = () => {
          if (revoke && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
            try { URL.revokeObjectURL(src); } catch (_) {}
          }
          if (tex.userData && tex.userData.disposed) return;
          tex.image = imgEl;
          tex.needsUpdate = true;
          markTexReady();
        };
        imgEl.onerror = () => {
          if (revoke && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
            try { URL.revokeObjectURL(src); } catch (_) {}
          }
          if (revoke) {
            // Final fallback: inline data: URL (100% allowed by strictCreator img-src data:)
            let bin = '';
            for (let si = 0; si < slice.length; si += 0x8000) {
              bin += String.fromCharCode.apply(null, slice.subarray(si, si + 0x8000));
            }
            loadFromSrc(`data:${mime};base64,${btoa(bin)}`, false);
          }
        };
        imgEl.src = src;
      };
      if (blob && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
        loadFromSrc(URL.createObjectURL(blob), true);
      } else {
        let bin = '';
        for (let si = 0; si < slice.length; si += 0x8000) {
          bin += String.fromCharCode.apply(null, slice.subarray(si, si + 0x8000));
        }
        loadFromSrc(`data:${mime};base64,${btoa(bin)}`, false);
      }
    };

    try {
      if (typeof Blob !== 'undefined') {
        const blob = new Blob([slice], { type: mime });
        if (typeof createImageBitmap === 'function') {
          createImageBitmap(blob).then((bitmap) => {
            if (tex.userData && tex.userData.disposed) {
              if (bitmap && typeof bitmap.close === 'function') bitmap.close();
              return;
            }
            tex.image = bitmap;
            tex.needsUpdate = true;
            markTexReady();
          }).catch(() => decodeViaImageElement(blob));
        } else {
          decodeViaImageElement(blob);
        }
      } else {
        decodeViaImageElement(null);
      }
    } catch (_) {
      decodeViaImageElement(null);
    }

    return tex;
  }

  for (let t = 0; t < gltf.textures.length; t++) {
    const texDef = gltf.textures[t];
    textures[t] = (texDef && typeof texDef.source === 'number') ? getOrDecodeImageTexture(texDef.source) : null;
  }
  return textures;
}

/**
 * Parses a Slop Tier-B (or uncompressed) binary `.glb` buffer directly into a
 * Three.js Group with V9.1 cel shaders, welded ink outlines, morph targets,
 * bounded glTF skinning, and keyframe animations.
 */
/** Packed avatar GLB -> plain GLB bytes (float32 morphs); plain input is returned as it is. */
export function decodeSlopAvatarGlb(bytes) {
  return slopDecodeAvatarGlbBytes(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes));
}

export function parseSlopAvatarGlb(THREE, rawBytes, slotName, opts = {}) {
  const bytes = rawBytes instanceof Uint8Array
    ? rawBytes
    : (rawBytes instanceof ArrayBuffer ? new Uint8Array(rawBytes) : null);
  if (!bytes || bytes.byteLength < 20) return null;

  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (dv.getUint32(0, true) !== GLB_MAGIC || dv.getUint32(4, true) !== 2) return null;
  const totalLen = Math.min(dv.getUint32(8, true), bytes.byteLength);

  let gltf = null;
  let binBytes = null;
  let offset = 12;
  while (offset + 8 <= totalLen) {
    const chunkLen = dv.getUint32(offset, true);
    const chunkType = dv.getUint32(offset + 4, true);
    const start = offset + 8;
    if (start + chunkLen > totalLen) break;
    if (chunkType === GLB_CHUNK_JSON) {
      try {
        gltf = JSON.parse(decodeUtf8(bytes.subarray(start, start + chunkLen)));
      } catch (_) {
        return null;
      }
    } else if (chunkType === GLB_CHUNK_BIN) {
      binBytes = bytes.subarray(start, start + chunkLen);
    }
    offset = start + chunkLen;
  }
  if (!gltf || !Array.isArray(gltf.meshes)) return null;
  try {
    binBytes = slopInflateMeshoptGlb(gltf, binBytes);
  } catch (_) {
    return null;
  }

  const quality = opts.quality || 'high';
  const enableOutlines = opts.outlines !== undefined ? Boolean(opts.outlines) : (quality !== 'low');
  const allowCastShadow = opts.castShadow !== false;
  const allowReceiveShadow = opts.receiveShadow !== false;
  const glbTextures = decodeEmbeddedGlbTextures(THREE, gltf, binBytes, opts.onTextureReady);

  const jointNodeSet = Object.create(null);
  if (Array.isArray(gltf.skins)) {
    for (let si = 0; si < Math.min(gltf.skins.length, 4); si++) {
      const skDef = gltf.skins[si];
      if (!skDef || !Array.isArray(skDef.joints)) continue;
      const jLim = Math.min(skDef.joints.length, MAX_GLB_BONES);
      for (let ji = 0; ji < jLim; ji++) jointNodeSet[skDef.joints[ji]] = true;
    }
  }

  const nodesByIndex = Object.create(null);
  const skinnedEntries = [];
  const outlineBuckets = Object.create(null);
  const pushOutlineMesh = (role, mesh) => {
    if (!role || !enableOutlines) return;
    if (!outlineBuckets[role]) outlineBuckets[role] = [];
    outlineBuckets[role].push(mesh);
  };

  function buildMeshObject(meshIndex, nodeName, skinIndex) {
    const meshDef = gltf.meshes[meshIndex];
    if (!meshDef || !Array.isArray(meshDef.primitives)) return null;
    const container = meshDef.primitives.length === 1 ? null : new THREE.Group();
    if (container) container.name = nodeName || meshDef.name || '';
    const builtMeshes = [];

    const meshTargetNames = (meshDef.extras && Array.isArray(meshDef.extras.targetNames))
      ? meshDef.extras.targetNames
      : null;
    const skinDef = (skinIndex !== undefined && gltf.skins && gltf.skins[skinIndex]) ? gltf.skins[skinIndex] : null;
    const maxJointBound = (skinDef && Array.isArray(skinDef.joints))
      ? Math.min(skinDef.joints.length, MAX_GLB_BONES)
      : 0;

    for (let p = 0; p < meshDef.primitives.length; p++) {
      const prim = meshDef.primitives[p];
      if (!prim || !prim.attributes || prim.attributes.POSITION === undefined) continue;
      let pos = readAccessor(gltf, binBytes, prim.attributes.POSITION);
      if (!pos || pos.count === 0) continue;

      // Wave 17 Tier-B INT16 quantized POSITION dequantizer (1:1 identical to iOS stage!)
      if (pos.componentType === 5122 && pos.extras && Array.isArray(pos.extras.slopQuantBox) && pos.extras.slopQuantBox.length === 6) {
        const qBox = pos.extras.slopQuantBox;
        if (qBox.every(Number.isFinite)) {
          const qSx = (qBox[3] - qBox[0]) / 65534;
          const qSy = (qBox[4] - qBox[1]) / 65534;
          const qSz = (qBox[5] - qBox[2]) / 65534;
          const qOut = new Float32Array(pos.count * 3);
          for (let qi = 0; qi < pos.count; qi++) {
            const q3 = qi * 3;
            qOut[q3]     = qBox[0] + (pos.array[q3]     + 32767) * qSx;
            qOut[q3 + 1] = qBox[1] + (pos.array[q3 + 1] + 32767) * qSy;
            qOut[q3 + 2] = qBox[2] + (pos.array[q3 + 2] + 32767) * qSz;
          }
          pos = { array: qOut, itemSize: 3, normalized: false, count: pos.count, componentType: 5126, extras: pos.extras };
        }
      }

      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.BufferAttribute(pos.array, pos.itemSize, pos.normalized));

      let hasExportedNormals = false;
      if (prim.attributes.NORMAL !== undefined) {
        const norm = readAccessor(gltf, binBytes, prim.attributes.NORMAL);
        if (norm) {
          geom.setAttribute('normal', new THREE.BufferAttribute(norm.array, norm.itemSize, norm.normalized));
          hasExportedNormals = true;
        }
      }
      if (prim.attributes.TEXCOORD_0 !== undefined) {
        const uv = readAccessor(gltf, binBytes, prim.attributes.TEXCOORD_0);
        if (uv) geom.setAttribute('uv', new THREE.BufferAttribute(uv.array, uv.itemSize, uv.normalized));
      }

      let hasVertexColors = false;
      if (prim.attributes.COLOR_0 !== undefined) {
        const col = readAccessor(gltf, binBytes, prim.attributes.COLOR_0);
        if (col && (col.itemSize === 3 || col.itemSize === 4)) {
          const floatColors = new Float32Array(col.count * 3);
          const divisor = col.componentType === 5121 ? 255 : col.componentType === 5123 ? 65535 : 1;
          for (let ci = 0; ci < col.count; ci++) {
            floatColors[ci * 3 + 0] = col.array[ci * col.itemSize + 0] / divisor;
            floatColors[ci * 3 + 1] = col.array[ci * col.itemSize + 1] / divisor;
            floatColors[ci * 3 + 2] = col.array[ci * col.itemSize + 2] / divisor;
          }
          geom.setAttribute('color', new THREE.BufferAttribute(floatColors, 3));
          hasVertexColors = true;
        }
      }

      let hasSkinning = false;
      if (maxJointBound > 0 && prim.attributes.JOINTS_0 !== undefined && prim.attributes.WEIGHTS_0 !== undefined) {
        const jointsAcc = readAccessor(gltf, binBytes, prim.attributes.JOINTS_0);
        const weightsAcc = readAccessor(gltf, binBytes, prim.attributes.WEIGHTS_0);
        if (jointsAcc && weightsAcc && jointsAcc.count === pos.count && weightsAcc.count === pos.count) {
          const skinIdx = new Uint16Array(pos.count * 4);
          const skinWts = new Float32Array(pos.count * 4);
          const wDiv = weightsAcc.componentType === 5121 ? 255 : weightsAcc.componentType === 5123 ? 65535 : 1;
          const jMax = maxJointBound - 1;
          for (let vi = 0; vi < pos.count; vi++) {
            const b4 = vi * 4;
            let wSum = 0.0;
            for (let k4 = 0; k4 < 4; k4++) {
              let jVal = jointsAcc.array[b4 + k4] | 0;
              if (jVal < 0) jVal = 0;
              else if (jVal > jMax) jVal = jMax;
              skinIdx[b4 + k4] = jVal;
              let wVal = Number(weightsAcc.array[b4 + k4]) / wDiv;
              if (!Number.isFinite(wVal) || wVal < 0) wVal = 0;
              skinWts[b4 + k4] = wVal;
              wSum += wVal;
            }
            if (wSum > 1e-5) {
              const invSum = 1.0 / wSum;
              skinWts[b4 + 0] *= invSum;
              skinWts[b4 + 1] *= invSum;
              skinWts[b4 + 2] *= invSum;
              skinWts[b4 + 3] *= invSum;
            } else {
              skinWts[b4 + 0] = 1.0;
            }
          }
          geom.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIdx, 4));
          geom.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWts, 4));
          hasSkinning = true;
        }
      }

      let hasMorphTargets = false;
      let targetDict = null;
      let targetCount = 0;
      if (Array.isArray(prim.targets) && prim.targets.length > 0) {
        const tLimit = Math.min(prim.targets.length, MAX_MORPH_TARGETS);
        const posTargets = [];
        const tNames = (prim.extras && Array.isArray(prim.extras.targetNames))
          ? prim.extras.targetNames
          : meshTargetNames;
        targetDict = Object.create(null);
        for (let ti = 0; ti < tLimit; ti++) {
          const td = prim.targets[ti];
          if (!td || td.POSITION === undefined) continue;
          const ta = slopDequantizeMorph(readAccessor(gltf, binBytes, td.POSITION));
          if (!ta || ta.count !== pos.count) continue;
          posTargets.push(new THREE.BufferAttribute(ta.array, ta.itemSize, ta.normalized));
          const tName = (tNames && typeof tNames[ti] === 'string') ? tNames[ti] : `target_${ti}`;
          targetDict[tName] = posTargets.length - 1;
          targetDict[normName(tName)] = posTargets.length - 1;
        }
        if (posTargets.length > 0) {
          geom.morphAttributes.position = posTargets;
          geom.morphTargetsRelative = true;
          hasMorphTargets = true;
          targetCount = posTargets.length;
        }
      }

      const rawIdx = prim.indices !== undefined ? readAccessor(gltf, binBytes, prim.indices) : null;
      const triIndices = convertPrimitiveIndices(rawIdx ? rawIdx.array : null, prim.mode, pos.count);
      if (triIndices) geom.setIndex(new THREE.BufferAttribute(triIndices, 1));
      if (!hasExportedNormals) geom.computeVertexNormals();
      geom.computeBoundingBox();

      const matDef = gltf.materials && prim.material !== undefined ? gltf.materials[prim.material] : null;
      const nameHints = `${normName(nodeName)} ${normName(meshDef.name)} ${normName(matDef && matDef.name)}`;
      const pack = buildStageMaterial(THREE, matDef, hasVertexColors, glbTextures, slotName, nameHints, hasMorphTargets, hasSkinning);
      if (opts.useSceneShadow === false && pack.material && pack.material.userData && pack.material.userData.celUniforms && pack.material.userData.celUniforms.uShadowWeight) {
        pack.material.userData.celUniforms.uShadowWeight.value = 0.0;
      }
      const mesh = hasSkinning ? new THREE.SkinnedMesh(geom, pack.material) : new THREE.Mesh(geom, pack.material);
      mesh.name = nodeName || meshDef.name || '';
      mesh.castShadow = allowCastShadow && pack.castShadow;
      mesh.receiveShadow = allowReceiveShadow && pack.receiveShadow;
      mesh.renderOrder = pack.renderOrder;
      if (hasSkinning) mesh.frustumCulled = false;

      if (hasMorphTargets) {
        mesh.morphTargetDictionary = targetDict;
        mesh.morphTargetInfluences = new Array(targetCount).fill(0);
      }
      mesh.userData = {
        slot: slotName,
        role: pack.role,
        outlineRole: pack.outlineRole,
        nodeName: nodeName || '',
        meshName: meshDef.name || '',
        materialName: (matDef && matDef.name) || ''
      };
      if (hasSkinning) skinnedEntries.push({ mesh, skinIndex });
      pushOutlineMesh(pack.outlineRole, mesh);
      builtMeshes.push(mesh);
    }

    if (builtMeshes.length === 0) return null;
    if (builtMeshes.length === 1 && !container) return builtMeshes[0];
    const grp = container || new THREE.Group();
    for (let m = 0; m < builtMeshes.length; m++) grp.add(builtMeshes[m]);
    return grp;
  }

  function buildNode(nodeIndex, depth) {
    const curDepth = depth || 0;
    if (curDepth > 32) return null;
    const nodeDef = gltf.nodes && gltf.nodes[nodeIndex];
    if (!nodeDef) return null;
    const nodeName = nodeDef.name || '';
    let obj = null;

    if (jointNodeSet[nodeIndex]) {
      obj = new THREE.Bone();
      obj.name = nodeName || `bone_${nodeIndex}`;
      if (nodeDef.mesh !== undefined) {
        const bMeshObj = buildMeshObject(nodeDef.mesh, nodeName, nodeDef.skin);
        if (bMeshObj) obj.add(bMeshObj);
      }
    } else if (nodeDef.mesh !== undefined && (!nodeDef.children || nodeDef.children.length === 0)) {
      obj = buildMeshObject(nodeDef.mesh, nodeName, nodeDef.skin);
    }
    if (!obj) {
      obj = new THREE.Group();
      obj.name = nodeName;
      if (nodeDef.mesh !== undefined) {
        const meshObj = buildMeshObject(nodeDef.mesh, nodeName, nodeDef.skin);
        if (meshObj) obj.add(meshObj);
      }
    }
    if (nodeName && !obj.name) obj.name = nodeName;
    nodesByIndex[nodeIndex] = obj;

    if (Array.isArray(nodeDef.matrix) && nodeDef.matrix.length === 16) {
      new THREE.Matrix4().fromArray(nodeDef.matrix).decompose(obj.position, obj.quaternion, obj.scale);
    } else {
      if (Array.isArray(nodeDef.translation) && nodeDef.translation.length === 3) {
        obj.position.set(nodeDef.translation[0], nodeDef.translation[1], nodeDef.translation[2]);
      }
      if (Array.isArray(nodeDef.rotation) && nodeDef.rotation.length === 4) {
        obj.quaternion.set(nodeDef.rotation[0], nodeDef.rotation[1], nodeDef.rotation[2], nodeDef.rotation[3]);
      }
      if (Array.isArray(nodeDef.scale) && nodeDef.scale.length === 3) {
        obj.scale.set(nodeDef.scale[0], nodeDef.scale[1], nodeDef.scale[2]);
      }
    }

    if (Array.isArray(nodeDef.children)) {
      for (let c = 0; c < nodeDef.children.length; c++) {
        const child = buildNode(nodeDef.children[c], curDepth + 1);
        if (child) obj.add(child);
      }
    }
    return obj;
  }

  const root = new THREE.Group();
  root.name = `glb_${slotName}`;
  root.userData.glbTextures = glbTextures;
  root.userData.attachBone = (gltf.asset && gltf.asset.extras && typeof gltf.asset.extras.attachBone === 'string')
    ? gltf.asset.extras.attachBone
    : ((gltf.extras && typeof gltf.extras.attachBone === 'string') ? gltf.extras.attachBone : null);

  let rootIndices = null;
  if (Array.isArray(gltf.scenes) && gltf.scenes.length > 0) {
    const sceneDef = gltf.scenes[gltf.scene || 0] || gltf.scenes[0];
    if (sceneDef && Array.isArray(sceneDef.nodes)) rootIndices = sceneDef.nodes;
  }
  if (!rootIndices && Array.isArray(gltf.nodes)) {
    const referenced = Object.create(null);
    for (let ni = 0; ni < gltf.nodes.length; ni++) {
      const ch = gltf.nodes[ni].children;
      if (Array.isArray(ch)) {
        for (let ci2 = 0; ci2 < ch.length; ci2++) referenced[ch[ci2]] = true;
      }
    }
    rootIndices = [];
    for (let ri = 0; ri < gltf.nodes.length; ri++) {
      if (!referenced[ri]) rootIndices.push(ri);
    }
  }
  if (rootIndices) {
    for (let k = 0; k < rootIndices.length; k++) {
      const rootNode = buildNode(rootIndices[k], 0);
      if (rootNode) root.add(rootNode);
    }
  }

  root.updateMatrixWorld(true);
  const bonesByName = Object.create(null);
  let headBone = null;
  let rightHandBone = null;
  let leftHandBone = null;
  const skinnedMeshMeta = [];
  const builtSkins = Object.create(null);

  if (skinnedEntries.length > 0 && Array.isArray(gltf.skins)) {
    for (let se = 0; se < skinnedEntries.length; se++) {
      const entry = skinnedEntries[se];
      const sIdx = entry.skinIndex;
      let skinPack = builtSkins[sIdx];
      if (!skinPack) {
        const sDef = gltf.skins[sIdx];
        if (!sDef || !Array.isArray(sDef.joints)) continue;
        const jCount = Math.min(sDef.joints.length, MAX_GLB_BONES);
        const bones = [];
        const jointNames = [];
        for (let j = 0; j < jCount; j++) {
          let jNode = nodesByIndex[sDef.joints[j]];
          if (!jNode) {
            jNode = new THREE.Bone();
            jNode.name = `missing_bone_${j}`;
            root.add(jNode);
          }
          bones.push(jNode);
          const nKey = normName(jNode.name);
          jointNames.push(nKey);
          bonesByName[nKey] = jNode;
          if (!headBone && (nKey === 'jbipchead' || nKey === 'head' || nKey.includes('bipchead'))) headBone = jNode;
          if (!rightHandBone && (nKey === 'jbiprhand' || nKey === 'righthand' || nKey.includes('biprhand'))) rightHandBone = jNode;
          if (!leftHandBone && (nKey === 'jbiplhand' || nKey === 'lefthand' || nKey.includes('biplhand'))) leftHandBone = jNode;
        }
        const boneInverses = [];
        const ibmAcc = sDef.inverseBindMatrices !== undefined ? readAccessor(gltf, binBytes, sDef.inverseBindMatrices) : null;
        for (let b = 0; b < bones.length; b++) {
          const invM = new THREE.Matrix4();
          if (ibmAcc && ibmAcc.itemSize === 16 && (b + 1) * 16 <= ibmAcc.array.length) {
            invM.fromArray(ibmAcc.array, b * 16);
          } else {
            invM.copy(bones[b].matrixWorld).invert();
          }
          boneInverses.push(invM);
        }
        skinPack = { skeleton: new THREE.Skeleton(bones, boneInverses), jointNames, boneInverses };
        builtSkins[sIdx] = skinPack;
      }
      entry.mesh.bind(skinPack.skeleton, entry.mesh.matrixWorld.clone());
      skinnedMeshMeta.push({ mesh: entry.mesh, jointNames: skinPack.jointNames, boneInverses: skinPack.boneInverses });
    }
  }

  const animClips = [];
  if (Array.isArray(gltf.animations) && gltf.animations.length > 0 && THREE.AnimationClip) {
    const animLimit = Math.min(gltf.animations.length, MAX_GLB_ANIMATIONS);
    for (let ai = 0; ai < animLimit; ai++) {
      const animDef = gltf.animations[ai];
      if (!animDef || !Array.isArray(animDef.channels) || !Array.isArray(animDef.samplers)) continue;
      const tracks = [];
      const chLimit = Math.min(animDef.channels.length, MAX_ANIM_CHANNELS);
      for (let ci3 = 0; ci3 < chLimit; ci3++) {
        const chDef = animDef.channels[ci3];
        if (!chDef || !chDef.target || chDef.target.node === undefined) continue;
        const targetObj = nodesByIndex[chDef.target.node];
        if (!targetObj) continue;
        const sampler = animDef.samplers[chDef.sampler];
        if (!sampler || sampler.input === undefined || sampler.output === undefined) continue;
        const tAcc = readAccessor(gltf, binBytes, sampler.input);
        const vAcc = readAccessor(gltf, binBytes, sampler.output);
        if (!tAcc || !vAcc || tAcc.count === 0) continue;

        const path = chDef.target.path;
        const prop = path === 'translation' ? '.position'
          : path === 'rotation' ? '.quaternion'
          : path === 'scale' ? '.scale'
          : null;
        if (!prop) continue;

        const stride = path === 'rotation' ? 4 : 3;
        const times = new Float32Array(tAcc.array);
        let vals;
        if (sampler.interpolation === 'CUBICSPLINE') {
          const qNormDiv = (vAcc.normalized && vAcc.componentType === 5122) ? 32767.0 : 1.0;
          vals = new Float32Array(tAcc.count * stride);
          for (let ki = 0; ki < tAcc.count; ki++) {
            const srcOff = (ki * 3 + 1) * stride;
            const dstOff = ki * stride;
            for (let s2 = 0; s2 < stride; s2++) {
              const rawVal = srcOff + s2 < vAcc.array.length ? vAcc.array[srcOff + s2] : 0;
              vals[dstOff + s2] = qNormDiv > 1.0 ? Math.max(-1.0, rawVal / qNormDiv) : rawVal;
            }
          }
        } else if (vAcc.normalized && vAcc.componentType === 5122) {
          vals = new Float32Array(vAcc.array.length);
          for (let qi2 = 0; qi2 < vAcc.array.length; qi2++) {
            vals[qi2] = Math.max(-1.0, vAcc.array[qi2] / 32767.0);
          }
        } else {
          vals = new Float32Array(vAcc.array);
        }

        if (path === 'rotation' && vAcc.normalized && vAcc.componentType === 5122) {
          for (let qk = 0; qk + 3 < vals.length; qk += 4) {
            const qx = vals[qk], qy = vals[qk + 1], qz = vals[qk + 2], qw = vals[qk + 3];
            const ql = Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw);
            if (ql > 1e-6) {
              const qInv = 1.0 / ql;
              vals[qk] = qx * qInv; vals[qk + 1] = qy * qInv; vals[qk + 2] = qz * qInv; vals[qk + 3] = qw * qInv;
            } else {
              vals[qk] = 0; vals[qk + 1] = 0; vals[qk + 2] = 0; vals[qk + 3] = 1;
            }
          }
        }

        const TrackCtor = path === 'rotation' ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack;
        const track = new TrackCtor(targetObj.uuid + prop, times, vals);
        if (sampler.interpolation === 'STEP' && THREE.InterpolateDiscrete !== undefined && typeof track.setInterpolation === 'function') {
          track.setInterpolation(THREE.InterpolateDiscrete);
        }
        tracks.push(track);
      }
      if (tracks.length > 0) {
        animClips.push(new THREE.AnimationClip(animDef.name || `clip_${ai}`, -1, tracks));
      }
    }
  }

  root.userData.bonesByName = bonesByName;
  root.userData.headBone = headBone;
  root.userData.rightHandBone = rightHandBone;
  root.userData.leftHandBone = leftHandBone;
  root.userData.skinnedMeshMeta = skinnedMeshMeta;
  root.userData.animations = animClips;
  root.userData.hasSkeleton = skinnedMeshMeta.length > 0;

  if (enableOutlines) {
    const hasSkel = skinnedMeshMeta.length > 0;
    const oRoles = Object.keys(outlineBuckets);
    for (let oi = 0; oi < oRoles.length; oi++) {
      const rName = oRoles[oi];
      const th = rName === 'skin' ? (hasSkel ? 0.0020 : 0.0022)
        : rName === 'hair' ? 0.0024
        : rName === 'jacket' ? 0.0028
        : rName === 'gear_thin' ? 0.0014
        : (rName === 'crown_gold' || rName === 'crown_diamond') ? 0.0021
        : 0.0022;
      const defInk = rName === 'crown_diamond' ? '#143874'
        : (rName === 'crown_gold' || rName === 'gold') ? '#4E2406'
        : rName === 'band' ? '#4A0C1E'
        : rName === 'jacket_trim' ? '#3A445C'
        : '#101420';
      const pinY = (rName === 'skin' && !hasSkel) ? -0.50 : null;
      root.add(makeWeldedOutlineGroup(THREE, outlineBuckets[rName], defInk, th, pinY));
    }
  }

  return root;
}

function disposeObjectTree(object) {
  if (!object) return;
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();

  if (object.userData && Array.isArray(object.userData.glbTextures)) {
    for (let ti = 0; ti < object.userData.glbTextures.length; ti++) {
      if (object.userData.glbTextures[ti]) textures.add(object.userData.glbTextures[ti]);
    }
  }
  object.traverse((node) => {
    if (node.geometry) geometries.add(node.geometry);
    if (node.material) {
      const list = Array.isArray(node.material) ? node.material : [node.material];
      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        if (!m) continue;
        materials.add(m);
        if (m.map && !(m.map.userData && m.map.userData.isSharedSlopGrad)) textures.add(m.map);
      }
    }
  });
  textures.forEach((t) => {
    if (t.userData) t.userData.disposed = true;
    if (t.image && typeof t.image.close === 'function') {
      try { t.image.close(); } catch (_) {}
    }
    t.dispose();
  });
  materials.forEach((m) => m.dispose());
  geometries.forEach((g) => g.dispose());
}

// ---------------------------------------------------------------------------
// 5. Shared Bounded GLB Byte Cache (Coalesced In-Flight Fetches)
// ---------------------------------------------------------------------------

const _glbByteCache = new Map();
const _glbInflight = new Map();
const MAX_CACHED_GLBS = 67;

function extractGlbFilename(pathOrUrl) {
  if (typeof pathOrUrl !== 'string') return null;
  const clean = pathOrUrl.split('?')[0].split('#')[0];
  const idx = clean.lastIndexOf('/');
  const name = idx >= 0 ? clean.slice(idx + 1) : clean;
  return ALLOWED_GLB_SET.has(name) ? name : null;
}

function coerceGlbBytes(raw) {
  if (!raw) return null;
  if (raw instanceof Uint8Array) return raw;
  if (raw instanceof ArrayBuffer) return new Uint8Array(raw);
  if (ArrayBuffer.isView(raw)) return new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
  if (typeof raw === 'string' && raw.length >= 16) {
    const clean = raw.indexOf(',') !== -1 ? raw.slice(raw.indexOf(',') + 1) : raw;
    const bin = typeof atob === 'function' ? atob(clean) : Buffer.from(clean, 'base64').toString('binary');
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  return null;
}

async function fetchAllowlistedGlbBytes(urlOrName, opts) {
  if (!urlOrName) return null;
  const filename = extractGlbFilename(urlOrName);
  if (!filename) {
    throw new Error(`SlopAvatarSDK: Rejected non-allowlisted GLB "${urlOrName}".`);
  }

  if (opts.glbBytes && opts.glbBytes[filename]) {
    const b = coerceGlbBytes(opts.glbBytes[filename]);
    if (b) return b;
  }
  if (opts.glbBytes && opts.glbBytes[urlOrName]) {
    const b = coerceGlbBytes(opts.glbBytes[urlOrName]);
    if (b) return b;
  }

  const isExplicitHttp = /^(https?:\/\/|\/|\.\/)/i.test(urlOrName);
  const hasGlobalBridge = typeof globalThis !== 'undefined' && typeof globalThis.__slopLoadGlbBytes === 'function';
  const useGlobalBridge = hasGlobalBridge && (!isExplicitHttp || /^slop-(bridge|asset):\/\//i.test(urlOrName));

  const cacheKey = opts.fetchGlb
    ? `${filename}::custom`
    : (useGlobalBridge ? `${filename}::bridge` : urlOrName);
  if (!opts.bypassCache && _glbByteCache.has(cacheKey)) {
    const cached = _glbByteCache.get(cacheKey);
    _glbByteCache.delete(cacheKey);
    _glbByteCache.set(cacheKey, cached);
    return cached;
  }
  if (!opts.bypassCache && _glbInflight.has(cacheKey)) {
    return _glbInflight.get(cacheKey);
  }

  const work = (async () => {
    let bytes;
    if (typeof opts.fetchGlb === 'function') {
      bytes = coerceGlbBytes(await opts.fetchGlb(urlOrName, filename));
    } else if (useGlobalBridge) {
      bytes = coerceGlbBytes(await globalThis.__slopLoadGlbBytes(urlOrName, filename));
    } else {
      const resp = await fetch(urlOrName, { credentials: 'omit' });
      if (!resp.ok) {
        throw new Error(`SlopAvatarSDK: HTTP ${resp.status} loading "${urlOrName}".`);
      }
      bytes = new Uint8Array(await resp.arrayBuffer());
    }
    if (!bytes || bytes.byteLength < 20) {
      throw new Error(`SlopAvatarSDK: Empty or corrupt GLB "${urlOrName}".`);
    }
    if (!opts.bypassCache) {
      if (_glbByteCache.size >= MAX_CACHED_GLBS) {
        const oldest = _glbByteCache.keys().next().value;
        _glbByteCache.delete(oldest);
      }
      _glbByteCache.set(cacheKey, bytes);
    }
    return bytes;
  })();

  if (!opts.bypassCache) _glbInflight.set(cacheKey, work);
  try {
    return await work;
  } finally {
    _glbInflight.delete(cacheKey);
  }
}

export function clearSlopAvatarGlbCache() {
  _glbByteCache.clear();
}

// ---------------------------------------------------------------------------
// 6. Skeletal Rig, Body Shaping, Contrapposto Idle Life & Gameplay Locomotion
// ---------------------------------------------------------------------------

function resolveAnimClipKey(rawName) {
  const n = normName(rawName);
  if (n === 'idle' || n.includes('idle')) return 'idle';
  if (n === 'wave' || n.includes('wave')) return 'wave';
  if (n === 'celebrate' || n.includes('celebrat') || n.includes('victory')) return 'celebrate';
  if (n === 'poseshrug' || n.includes('shrug') || n.includes('tooeasy')) return 'pose_shrug';
  if (n === 'posedance' || n.includes('dance') || n.includes('groove')) return 'pose_dance';
  if (n === 'posecool' || n.includes('pose') || n.includes('cool')) return 'pose_cool';
  if (n === 'shovewinner' || (n.includes('shove') && (n.includes('win') || n.includes('grab')))) return 'shove_winner';
  if (n === 'shovevictim' || (n.includes('shove') && (n.includes('vic') || n.includes('los')))) return 'shove_victim';
  if (n === 'sneakwinner' || (n.includes('sneak') && (n.includes('win') || n.includes('grab')))) return 'sneak_winner';
  if (n === 'sneakvictim' || (n.includes('sneak') && (n.includes('vic') || n.includes('los')))) return 'sneak_victim';
  if (n === 'stealgrab' || n.includes('grab') || n.includes('winner')) return 'steal_grab';
  if (n === 'stealvictim' || n.includes('victim') || n.includes('loser') || n.includes('recoil')) return 'steal_victim';
  return null;
}

function findMorphIdx(dict, names) {
  for (let i = 0; i < names.length; i++) {
    if (Object.prototype.hasOwnProperty.call(dict, names[i])) return dict[names[i]];
    const nk = normName(names[i]);
    if (Object.prototype.hasOwnProperty.call(dict, nk)) return dict[nk];
  }
  return -1;
}

function addLocalEuler(THREE, bone, rx, ry, rz, tmpQ, tmpE) {
  if (!bone) return;
  tmpE.set(rx, ry, rz, 'XYZ');
  tmpQ.setFromEuler(tmpE);
  bone.quaternion.multiply(tmpQ);
}

function premultiplyEuler(THREE, bone, rx, ry, rz, tmpQ, tmpE) {
  if (!bone) return;
  tmpE.set(rx, ry, rz, 'XYZ');
  tmpQ.setFromEuler(tmpE);
  bone.quaternion.premultiply(tmpQ);
}

function relaxActorHandFingers(THREE, b, side, amt, tmpQ, tmpE) {
  if (!b || amt <= 0.001) return;
  const DEG = Math.PI / 180;
  const s = side === 'l' ? -1.0 : 1.0;
  const p = side === 'l' ? 'jbipl' : 'jbipr';
  const idx1 = b[p + 'index1'], mid1 = b[p + 'middle1'], rng1 = b[p + 'ring1'], lit1 = b[p + 'little1'];
  const idx2 = b[p + 'index2'], mid2 = b[p + 'middle2'], rng2 = b[p + 'ring2'], lit2 = b[p + 'little2'];
  if (idx1) addLocalEuler(THREE, idx1, 0, 0, s * 8.0 * amt * DEG, tmpQ, tmpE);
  if (mid1) addLocalEuler(THREE, mid1, 0, 0, s * 11.0 * amt * DEG, tmpQ, tmpE);
  if (rng1) addLocalEuler(THREE, rng1, 0, 0, s * 13.5 * amt * DEG, tmpQ, tmpE);
  if (lit1) addLocalEuler(THREE, lit1, 0, 0, s * 15.0 * amt * DEG, tmpQ, tmpE);
  if (idx2) addLocalEuler(THREE, idx2, 0, 0, s * 7.0 * amt * DEG, tmpQ, tmpE);
  if (mid2) addLocalEuler(THREE, mid2, 0, 0, s * 9.0 * amt * DEG, tmpQ, tmpE);
  if (rng2) addLocalEuler(THREE, rng2, 0, 0, s * 11.0 * amt * DEG, tmpQ, tmpE);
  if (lit2) addLocalEuler(THREE, lit2, 0, 0, s * 12.0 * amt * DEG, tmpQ, tmpE);
}

// ---------------------------------------------------------------------------
// Hands (ported from the app SDK's applyActorHandsAndArms finger layer, 2026-12-09).
// The baked idle clip bends every finger (25-60 deg) and leaves the thumb pointing
// forward; adding relaxActorHandFingers curl on top of it read as a claw. Instead, each
// finger is set ABSOLUTELY from the bind pose from one table per state, and the thumb
// bends on axes measured from the bind pose so both hands bend the same way.
// Runs last in update(), after every body layer.
// ---------------------------------------------------------------------------

// Per finger [knuckle, middle, tip, splay] (deg, + splay = toward the thumb side);
// thumb [add toward the index, flex across the palm, roll of the pad toward the fingers,
// joint 2 bend, joint 3 bend]. Values are the app SDK's HAND_POSES.
const HAND_POSES = Object.freeze({
  relaxed: { index: [17, 27, 15, 1], middle: [21, 33, 18, 0], ring: [25, 37, 20, -1.5], little: [29, 41, 22, -3], thumb: [32, 12, 30, 14, 16] },
  loose: { index: [22, 33, 18, 0.5], middle: [27, 39, 21, 0], ring: [31, 42, 23, -1], little: [35, 45, 25, -2], thumb: [42, 6, 36, 18, 22] },
  firm: { index: [54, 72, 38, 0], middle: [60, 78, 40, 0], ring: [64, 80, 42, -0.5], little: [68, 82, 44, -1.5], thumb: [58, 18, 88, 48, 55] },
  open: { index: [4, 6, 3, 3], middle: [4, 6, 3, 0.5], ring: [5, 7, 4, -2.5], little: [6, 8, 4, -5.5], thumb: [18, 4, 20, 8, 8] },
  fist: { index: [72, 92, 50, 0], middle: [76, 94, 52, 0], ring: [79, 95, 54, -0.5], little: [83, 96, 55, -1], thumb: [55, 22, 90, 52, 60] },
  grip: { index: [55, 70, 38, 0], middle: [60, 74, 40, 0], ring: [64, 76, 42, -0.5], little: [68, 78, 43, -1], thumb: [55, 22, 90, 52, 58] }
});
const HAND_POSE_FINGERS = Object.freeze(['index', 'middle', 'ring', 'little']);
// Emote clips: which hand takes a pose (null = the clip keeps its own fingers).
const HAND_CLIP_POSES = Object.freeze({
  wave: { l: 'relaxed', r: 'open' },
  pose_cool: { l: 'relaxed', r: null },
  pose_shrug: { l: 'open', r: 'open' }
});
const HAND_STATE_POSES = Object.freeze({ seated_kart: 'fist', climb: 'grip', fly_jetpack: 'firm', seated_chair: 'relaxed' });

function handPoseVec(name) {
  const cache = handPoseVec.cache || (handPoseVec.cache = Object.create(null));
  if (cache[name]) return cache[name];
  const p = HAND_POSES[name] || HAND_POSES.relaxed;
  const v = new Float32Array(21);
  let k = 0;
  for (const f of HAND_POSE_FINGERS) for (let j = 0; j < 4; j++) v[k++] = +p[f][j] || 0;
  for (let j = 0; j < 5; j++) v[k++] = +p.thumb[j] || 0;
  cache[name] = v;
  return v;
}

// Thumb axes in thumb1's local frame, from the bind pose.
function measureHandGeo(THREE, b) {
  const geo = {};
  for (const side of ['l', 'r']) {
    const p = 'jbip' + side;
    const t1 = b[p + 'thumb1'], t2 = b[p + 'thumb2'], i1 = b[p + 'index1'], m1 = b[p + 'middle1'], l1 = b[p + 'little1'];
    if (!b[p + 'hand'] || !t1 || !t2 || !b[p + 'thumb3'] || !i1 || !m1 || !l1) return null;
    const r1 = (t1.userData && t1.userData.restQuat) || t1.quaternion;
    const d = t2.position.clone().applyQuaternion(r1).normalize();
    const f = m1.position.clone().normalize();
    const s = i1.position.clone().sub(l1.position).normalize();
    const n = new THREE.Vector3().crossVectors(f, s).multiplyScalar(side === 'l' ? 1 : -1).normalize();
    const inv1 = r1.clone().invert();
    const dL = d.clone().applyQuaternion(inv1);
    const nL = n.clone().applyQuaternion(inv1);
    const fL = f.clone().applyQuaternion(inv1);
    geo[side] = {
      add: new THREE.Vector3().crossVectors(dL, fL).normalize(),
      flex: new THREE.Vector3().crossVectors(dL, nL).normalize(),
      roll: dL.clone().multiplyScalar(new THREE.Vector3().crossVectors(dL, nL).dot(fL) >= 0 ? 1 : -1)
    };
  }
  return geo;
}

function setHandPoseVec(state, side, vec, w) {
  const b = state.bonesByName;
  const HS = state.handPose;
  const sgn = side === 'l' ? -1 : 1;
  const DEG = Math.PI / 180;
  const p = 'jbip' + side;
  const q = HS.q1, e = HS.e1;
  let k = 0;
  for (const f of HAND_POSE_FINGERS) {
    const splay = vec[k + 3];
    for (let j = 1; j <= 3; j++) {
      const bone = b[p + f + j];
      if (!bone || !bone.userData || !bone.userData.restQuat) continue;
      e.set(0, j === 1 ? sgn * splay * DEG : 0, sgn * vec[k + j - 1] * DEG, 'YZX');
      q.setFromEuler(e).premultiply(bone.userData.restQuat);
      bone.quaternion.slerp(q, w);
    }
    k += 4;
  }
  const g = HS.geo && HS.geo[side];
  if (!g) return;
  const t1 = b[p + 'thumb1'], t2 = b[p + 'thumb2'], t3 = b[p + 'thumb3'];
  if (t1 && t1.userData && t1.userData.restQuat) {
    q.setFromAxisAngle(g.add, vec[16] * DEG);
    q.multiply(HS.q2.setFromAxisAngle(g.flex, vec[17] * DEG));
    q.multiply(HS.q2.setFromAxisAngle(g.roll, vec[18] * DEG));
    q.premultiply(t1.userData.restQuat);
    t1.quaternion.slerp(q, w);
  }
  if (t2 && t2.userData && t2.userData.restQuat) {
    q.setFromAxisAngle(g.flex, vec[19] * DEG).premultiply(t2.userData.restQuat);
    t2.quaternion.slerp(q, w);
  }
  if (t3 && t3.userData && t3.userData.restQuat) {
    q.setFromAxisAngle(g.flex, vec[20] * DEG).premultiply(t3.userData.restQuat);
    t3.quaternion.slerp(q, w);
  }
}

// Which pose each hand wants now (null = the clip drives the fingers).
function handPoseTarget(state, side) {
  const pose = state.activePose || 'stand';
  if (pose !== 'stand' && pose !== 'crouch' && (state.poseWeight || 0) > 0.5 && HAND_STATE_POSES[pose]) return HAND_STATE_POSES[pose];
  const act = state.activeAction;
  if (act === 'idle') return 'relaxed';
  if (act === 'walk') return 'loose';
  if (act === 'run' || act === 'sprint') return 'firm';
  if (act === 'jump' || act === 'fall' || act === 'land') return 'loose';
  const clip = HAND_CLIP_POSES[act];
  return clip ? clip[side] : null;
}

function applyActorHandPoses(THREE, state, dt) {
  const b = state.bonesByName;
  if (!b || !b.jbiprindex1 || !b.jbiplindex1) return;
  let HS = state.handPose;
  if (!HS || HS.bones !== b) {
    HS = state.handPose = {
      bones: b,
      geo: measureHandGeo(THREE, b),
      cur: { l: Float32Array.from(handPoseVec('relaxed')), r: Float32Array.from(handPoseVec('relaxed')) },
      w: { l: 1, r: 1 },
      q1: new THREE.Quaternion(), q2: new THREE.Quaternion(), e1: new THREE.Euler()
    };
  }
  // ease 90 ms between poses and in/out of clip-driven fingers
  const a = dt > 0 ? 1 - Math.exp(-dt / 0.09) : 1;
  for (const side of ['l', 'r']) {
    const name = handPoseTarget(state, side);
    HS.w[side] += ((name ? 1 : 0) - HS.w[side]) * a;
    if (name) {
      const tv = handPoseVec(name);
      const cv = HS.cur[side];
      for (let i = 0; i < cv.length; i++) cv[i] += (tv[i] - cv[i]) * a;
    }
    if (HS.w[side] > 0.002) setHandPoseVec(state, side, HS.cur[side], Math.min(1, HS.w[side]));
  }
}

/**
 * Post-mixer Fortnite / Genshin / Zepeto-grade contrapposto standing life
 * engine — synced 1:1 with iOS `avatar_3d_stage.html` `applyActorNaturalIdleAndLife`!
 * Runs after `mixer.update()` + `applyActorBodyShape()` with analytical 2-bone
 * foot-locked IK so sneakers stay 100.0% planted on y = 0.
 */
function applyActorNaturalIdleAndLife(THREE, state, clock, dt) {
  const b = state.bonesByName;
  if (!b || !b.jbipchips) return;
  const hips = b.jbipchips;

  const wantIdle = (state.activeAction === 'idle' && state.locomotionWeight < 0.01) ? 1.0 : 0.0;
  if (dt > 0) {
    const step = dt / 0.30;
    if (state.idleLifeBlend < wantIdle) state.idleLifeBlend = Math.min(wantIdle, state.idleLifeBlend + step);
    else if (state.idleLifeBlend > wantIdle) state.idleLifeBlend = Math.max(wantIdle, state.idleLifeBlend - step);
  } else {
    state.idleLifeBlend = wantIdle;
  }

  let fitEnv = 0.0;
  let fitU = 0.0;
  if (state.fitCheckTimer > 0) {
    if (dt > 0) state.fitCheckTimer = Math.max(0, state.fitCheckTimer - dt);
    fitU = 1.0 - Math.max(0, Math.min(1, state.fitCheckTimer / 0.85));
    fitEnv = Math.pow(Math.sin(fitU * Math.PI), 0.78);
  }

  const k = state.idleLifeBlend;
  const tmpQ = state._tmpQ;
  const tmpE = state._tmpE;
  const DEG = Math.PI / 180;
  const isFem = state.config.gender === 'female';
  const bw = safeNum(state.config.bodyWidth, 1.0, 0.82, 1.32);
  const bh = safeNum(state.config.bodyHeight, 1.0, 0.85, 1.15);
  const wideOut = Math.max(0.0, Math.min(1.0, (bw - 1.0) / 0.30));
  const narrowKeep = Math.max(0.28, Math.min(1.0, 1.0 - (bw - 1.08) / 0.32));
  const dh = bh - 1.0;
  const legH = 1.0 + (dh >= 0.0 ? dh * 0.86 : dh * 0.90);
  const legSpan = ((state.legSpan && state.legSpan > 1.5) ? state.legSpan : (isFem ? 3.3009 : 3.6294)) * legH;

  if (k <= 0.001 && fitEnv <= 0.001) {
    // Apply pose_cool & wave off-hand drape parity when non-idle emote is playing
    if (state.locomotionWeight < 0.01 && (state.activeAction === 'pose_cool' || state.activeAction === 'wave')) {
      const breathP = 0.5 + 0.5 * Math.sin(clock * (Math.PI * 2.0 / 3.71));
      const swayP = Math.sin(clock * (Math.PI * 2.0 / 5.9));
      if (state.activeAction === 'pose_cool') {
        premultiplyEuler(THREE, b.jbiplshoulder, 0, 0, (-2.8 + breathP * 1.8) * DEG, tmpQ, tmpE);
        // Off-hand beside the thigh (was -32 / -24, which sank the hand into the hip).
        premultiplyEuler(THREE, b.jbiplupperarm, (-5.5 + swayP * 1.4) * DEG, -8.0 * DEG, (-23.0 * narrowKeep - swayP * 1.6 * narrowKeep) * DEG, tmpQ, tmpE);
        addLocalEuler(THREE, b.jbipllowerarm, 0, (-18.0 - breathP * 1.8) * DEG, -4.0 * DEG, tmpQ, tmpE);
        addLocalEuler(THREE, b.jbiplhand, -2.0 * DEG, 0, -6.5 * DEG, tmpQ, tmpE);
        premultiplyEuler(THREE, b.jbipcchest, -breathP * 1.6 * DEG, swayP * 1.4 * DEG, -swayP * 1.0 * DEG, tmpQ, tmpE);
        premultiplyEuler(THREE, b.jbipchead, -breathP * 0.8 * DEG, -swayP * 1.6 * DEG, swayP * 1.2 * DEG, tmpQ, tmpE);
      } else {
        premultiplyEuler(THREE, b.jbiplshoulder, 0, 0, (-2.0 + breathP * 1.6) * DEG, tmpQ, tmpE);
        // Off-hand hangs beside the thigh (was -12.5 deg across the body + 14 deg elbow,
        // which parked the hand on the front of the trousers).
        premultiplyEuler(THREE, b.jbiplupperarm, -4.0 * DEG, 3.0 * DEG, -3.0 * narrowKeep * DEG, tmpQ, tmpE);
        addLocalEuler(THREE, b.jbipllowerarm, 0, -8.0 * DEG, 0, tmpQ, tmpE);
        addLocalEuler(THREE, b.jbiplhand, -2.0 * DEG, 0, -5.5 * DEG, tmpQ, tmpE);
        premultiplyEuler(THREE, b.jbipcchest, -breathP * 1.4 * DEG, 0, 0, tmpQ, tmpE);
      }
    }
    return;
  }

  const t = clock;
  const bCycle = ((t / 3.71) % 1.0 + 1.0) % 1.0;
  const breath = bCycle < 0.40
    ? (0.5 - 0.5 * Math.cos((bCycle / 0.40) * Math.PI))
    : (0.5 + 0.5 * Math.cos(((bCycle - 0.40) / 0.60) * Math.PI));

  const swayRaw = Math.sin(t * (Math.PI * 2.0 / 6.23)) * 0.72 + Math.sin(t * (Math.PI * 2.0 / 10.87) + 1.15) * 0.28;
  const sway = swayRaw * 0.80 + 0.20;
  const tLag = t - 0.35;
  const swayLagRaw = Math.sin(tLag * (Math.PI * 2.0 / 6.23)) * 0.72 + Math.sin(tLag * (Math.PI * 2.0 / 10.87) + 1.15) * 0.28;
  const swayLag = swayLagRaw * 0.80 + 0.20;
  const swayVel = sway - swayLag;

  if (k > 0.001) {
    // 1:1 with avatar_3d_stage.html #1103: Lateral contrapposto hip shift + exact analytical 2-bone foot-locked IK!
    const hipDx = sway * (isFem ? 0.21 : 0.19) * k;
    const pelvisZ = -sway * (isFem ? 4.4 : 3.6) * k;
    const pelvisY = sway * 5.2 * k;
    const pelvisX = (0.7 - breath * 0.6) * k;

    const legCounterRad = -Math.atan2(hipDx, legSpan);
    const legCounterDeg = legCounterRad / DEG;
    const leftLoad = Math.max(0.0, Math.min(1.0, 0.5 + sway * 0.5));
    const rightLoad = 1.0 - leftLoad;
    const kneeLDeg = (2.6 + (1.0 - leftLoad) * 5.4) * k;
    const kneeRDeg = (2.6 + (1.0 - rightLoad) * 5.4) * k;
    const thighLDeg = -kneeLDeg * 0.52;
    const thighRDeg = -kneeRDeg * 0.52;

    const L1 = legSpan * 0.460;
    const L2 = legSpan * 0.540;
    const loadedKneeRad = Math.min(kneeLDeg, kneeRDeg) * DEG;
    const loadedThighRad = -loadedKneeRad * 0.52;
    const dropLean = legSpan * (1.0 - Math.cos(legCounterRad));
    const dropKnee = Math.max(0.0, (L1 + L2) - (L1 * Math.cos(loadedThighRad) + L2 * Math.cos(loadedThighRad + loadedKneeRad)));

    hips.position.x += hipDx;
    hips.position.y -= (dropLean + dropKnee);
    premultiplyEuler(THREE, hips, pelvisX * DEG, pelvisY * DEG, pelvisZ * DEG, tmpQ, tmpE);

    // Counter-rotate thighs, soften knees & level sneaker soles flat on ground (pelvisZ + legZ + footZ = 0!)
    premultiplyEuler(THREE, b.jbiplupperleg, thighLDeg * DEG, -pelvisY * 0.34 * DEG, (legCounterDeg - pelvisZ) * DEG, tmpQ, tmpE);
    premultiplyEuler(THREE, b.jbiprupperleg, thighRDeg * DEG, -pelvisY * 0.34 * DEG, (legCounterDeg - pelvisZ) * DEG, tmpQ, tmpE);
    premultiplyEuler(THREE, b.jbipllowerleg, kneeLDeg * DEG, 0, 0, tmpQ, tmpE);
    premultiplyEuler(THREE, b.jbiprlowerleg, kneeRDeg * DEG, 0, 0, tmpQ, tmpE);
    premultiplyEuler(THREE, b.jbiplfoot, -(thighLDeg + kneeLDeg) * DEG, 0, -legCounterDeg * DEG, tmpQ, tmpE);
    premultiplyEuler(THREE, b.jbiprfoot, -(thighRDeg + kneeRDeg) * DEG, 0, -legCounterDeg * DEG, tmpQ, tmpE);

    // Counter-balanced Spine + Chest S-curve & organic ribcage breathing
    premultiplyEuler(THREE, b.jbipcspine, -breath * 1.5 * k * DEG, -pelvisY * 0.44 * DEG, -pelvisZ * 0.56 * DEG, tmpQ, tmpE);
    premultiplyEuler(THREE, b.jbipcchest, -breath * 2.4 * k * DEG, -pelvisY * 0.46 * DEG, -pelvisZ * 0.52 * DEG, tmpQ, tmpE);

    // Soft breathing shoulders + relaxed Nintendo/Fortnite athletic idle hang
    // (gentle ~34° forward elbow micro-bend, inward palms, ZERO stiff straight arms or outward twist!)
    const shBreath = breath * 2.6 * k;
    premultiplyEuler(THREE, b.jbiplshoulder, -breath * 0.9 * k * DEG, 0, (-1.8 + shBreath - swayLag * 1.4) * k * DEG, tmpQ, tmpE);
    premultiplyEuler(THREE, b.jbiprshoulder, -breath * 0.9 * k * DEG, 0, (1.8 - shBreath - swayLag * 1.4) * k * DEG, tmpQ, tmpE);

    const sideBaseZ = -4.2 + 4.0 * wideOut;
    const lAdduct = (sideBaseZ - swayLag * 2.0 * narrowKeep + swayVel * 3.4 * narrowKeep) * k;
    const rAdduct = (-sideBaseZ - swayLag * 2.0 * narrowKeep + swayVel * 3.4 * narrowKeep) * k;
    const lSwingX = (2.6 + breath * 1.1 + swayVel * 4.2) * k;
    const rSwingX = (2.6 + breath * 1.1 - swayVel * 4.2) * k;
    premultiplyEuler(THREE, b.jbiplupperarm, lSwingX * DEG, (5.5 + 2.2 * wideOut) * k * DEG, lAdduct * DEG, tmpQ, tmpE);
    premultiplyEuler(THREE, b.jbiprupperarm, rSwingX * DEG, (-5.5 - 2.2 * wideOut) * k * DEG, rAdduct * DEG, tmpQ, tmpE);

    // VRoid anatomical elbow bend forward is Ry(-deg) on Left and Ry(+deg) on Right!
    const lElbowAdd = (-9.5 - breath * 1.8 - swayLag * 2.2) * k;
    const rElbowAdd = (9.5 + breath * 1.8 - swayLag * 2.2) * k;
    addLocalEuler(THREE, b.jbipllowerarm, -2.0 * k * DEG, lElbowAdd * DEG, 0, tmpQ, tmpE);
    addLocalEuler(THREE, b.jbiprlowerarm, -2.0 * k * DEG, rElbowAdd * DEG, 0, tmpQ, tmpE);
    addLocalEuler(THREE, b.jbiplhand, 2.5 * k * DEG, -3.5 * k * DEG, -4.5 * k * DEG, tmpQ, tmpE);
    addLocalEuler(THREE, b.jbiprhand, 2.5 * k * DEG, 3.5 * k * DEG, 4.5 * k * DEG, tmpQ, tmpE);

    // Warm gaze-locked Neck & curious micro-life Head + V9.3 `fierce` / `zen` pitch bias!
    const headYaw = (Math.sin(t * (Math.PI * 2.0 / 7.93)) * 0.65 + Math.sin(t * (Math.PI * 2.0 / 13.13) + 0.9) * 0.35) * 4.8 * k;
    const headRoll = ((Math.sin(t * (Math.PI * 2.0 / 9.41) + 0.5) * 0.70 + Math.sin(t * (Math.PI * 2.0 / 15.3) + 2.1) * 0.30) * 3.4 - sway * 1.6) * k;
    const exprPitchBias = state.activeExpression === 'fierce' ? 4.2 : (state.activeExpression === 'zen' ? -2.2 : 0.0);
    const headPitch = ((-breath * 1.0 + Math.sin(t * (Math.PI * 2.0 / 11.7) + 1.4) * 1.8) + exprPitchBias) * k;
    premultiplyEuler(THREE, b.jbipcneck, 0, -pelvisY * 0.14 * DEG, -sway * 0.9 * k * DEG, tmpQ, tmpE);
    premultiplyEuler(THREE, b.jbipchead, headPitch * DEG, headYaw * DEG, headRoll * DEG, tmpQ, tmpE);
  }

  if (fitEnv > 0.001) {
    const nod = Math.sin(fitU * Math.PI * 2.0) * 5.8 * fitEnv;
    premultiplyEuler(THREE, b.jbipcspine, -1.8 * fitEnv * DEG, 5.8 * fitEnv * DEG, -1.8 * fitEnv * DEG, tmpQ, tmpE);
    premultiplyEuler(THREE, b.jbipcchest, -2.6 * fitEnv * DEG, 7.2 * fitEnv * DEG, -2.2 * fitEnv * DEG, tmpQ, tmpE);
    premultiplyEuler(THREE, b.jbiplshoulder, 0, 0, 5.2 * fitEnv * DEG, tmpQ, tmpE);
    premultiplyEuler(THREE, b.jbiplupperarm, -8.5 * fitEnv * DEG, 4.0 * fitEnv * DEG, 3.0 * fitEnv * DEG, tmpQ, tmpE);
    premultiplyEuler(THREE, b.jbipchead, (nod - 1.5 * fitEnv) * DEG, -8.2 * fitEnv * DEG, 4.8 * fitEnv * DEG, tmpQ, tmpE);
  }
}

/**
 * AAA Biomechanical Procedural Locomotion Synthesizer (`walk`, `run`, `sprint`, `jump`, `fall`, `land`).
 *
 * Uses exact verified VRoid identity-rest bone world axes (+X Left, +Y Up, +Z Forward) with
 * character-space quaternion composition so arms swing strictly along the sagittal plane
 * ("cheek-to-hip" athletic pump with 80-104 deg bent elbows & inward palms — ZERO sideways
 * chicken-wing flapping, ZERO axial screwdriver twist, ZERO jacket clip!), paired with
 * C-infinity 2-harmonic running gait legs, 2x vertical bounce, hip/chest counter-twist,
 * and exponential cross-state pose smoothing.
 */
function applyActorProceduralLocomotion(THREE, state, dt) {
  const b = state.bonesByName;
  if (!b || !b.jbipchips) return;

  const isLoc = PROCEDURAL_LOCOMOTION_SET.has(state.activeAction);
  const targetW = isLoc ? 1.0 : 0.0;
  if (dt > 0) {
    const rate = 1.0 - Math.exp(-dt * 15.0);
    state.locomotionWeight += (targetW - state.locomotionWeight) * rate;
    if (Math.abs(targetW - state.locomotionWeight) < 0.003) state.locomotionWeight = targetW;
  } else {
    state.locomotionWeight = targetW;
  }

  const lw = state.locomotionWeight;
  if (lw < 0.003) {
    state.hasPrevLocoPose = false;
    return;
  }

  const act = state.activeAction;
  const tmpQ = state._tmpQ;
  const tmpQ2 = state._tmpQ2;
  const tmpQ3 = state._tmpQ3;
  const tmpQ4 = state._tmpQ4;
  const tmpE = state._tmpE;
  const xAxis = state._xAxis;
  const yAxis = state._yAxis;
  const zAxis = state._zAxis;
  const DEG = Math.PI / 180;
  const legSpan = state.legSpan || 3.5;
  const bw = safeNum(state.config.bodyWidth, 1.0, 0.82, 1.32);
  const wideOut = Math.max(0.0, Math.min(1.0, (bw - 1.0) / 0.30));

  // Smooth continuous gait intensity blend (0 = walk, 1 = run, 2 = sprint)
  const isGait = act === 'walk' || act === 'run' || act === 'sprint';
  const targetGait = act === 'sprint' ? 2.0 : (act === 'run' ? 1.0 : 0.0);
  if (isGait) {
    if (dt > 0) {
      state.locoGaitBlend += (targetGait - state.locoGaitBlend) * (1.0 - Math.exp(-dt * 11.0));
    } else {
      state.locoGaitBlend = targetGait;
    }
    const g = state.locoGaitBlend;
    const speedNorm = safeNum(state.moveSpeedNormalized, g >= 1.5 ? 1.1 : (g >= 0.5 ? 0.8 : 0.42), 0.20, 1.45);
    let freqHz;
    if (g <= 1.0) {
      const fWalk = 1.52 + speedNorm * 0.55;
      const fRun = 2.25 + speedNorm * 0.52;
      freqHz = fWalk + (fRun - fWalk) * g;
    } else {
      const fRun = 2.25 + speedNorm * 0.52;
      const fSprint = 2.95 + speedNorm * 0.58;
      freqHz = fRun + (fSprint - fRun) * (g - 1.0);
    }
    state.locoPhase = (state.locoPhase + dt * freqHz * Math.PI * 2) % (Math.PI * 2);
  } else if (act === 'land') {
    state.landTimer = Math.max(0, state.landTimer - dt);
  } else {
    state.airPhase += dt;
  }

  // Smooth cross-state pose slerp alpha (eliminates snaps on run -> jump -> fall -> land!)
  const poseSmooth = (dt > 0 && state.hasPrevLocoPose) ? (1.0 - Math.exp(-dt * 20.0)) : 1.0;

  const applyBoneTargetQuat = (bone, targetWorldLocalQ) => {
    if (!bone || !bone.userData || !bone.userData.restQuat) return;
    tmpQ4.copy(bone.userData.restQuat).multiply(targetWorldLocalQ);
    if (!bone.userData.prevLocoQuat) bone.userData.prevLocoQuat = tmpQ4.clone();
    if (poseSmooth >= 0.995) {
      bone.userData.prevLocoQuat.copy(tmpQ4);
    } else {
      bone.userData.prevLocoQuat.slerp(tmpQ4, poseSmooth);
    }
    if (lw >= 0.995) {
      bone.quaternion.copy(bone.userData.prevLocoQuat);
    } else {
      bone.quaternion.slerp(bone.userData.prevLocoQuat, lw);
    }
  };

  const setFromRestEuler = (bone, rx, ry, rz) => {
    tmpE.set(rx, ry, rz, 'XYZ');
    tmpQ.setFromEuler(tmpE);
    applyBoneTargetQuat(bone, tmpQ);
  };

  // Exact anatomical arm solver (verified against base_male_full.glb rest axes:
  // +X Left, +Y Up, +Z Forward).
  // `downDeg`: 76 = tucked beside torso (ZERO scarecrow flare, clears wide coats cleanly!)
  // `swingDeg`: + = forward drive (+Z), - = back drive (-Z) strictly in sagittal plane!
  // `crossDeg`: + = slight athletic inward cross toward chest midline on forward drive
  // `elbowDeg`: pure 1-axis anatomical elbow bend forward/up (palms face ~95% inward!)
  const solveNaturalArm = (side, downDeg, swingDeg, crossDeg, elbowDeg, shLiftDeg, shFwdDeg, handCurl, wristPitchDeg) => {
    const sgn = side === 'l' ? 1 : -1;
    const shBone = side === 'l' ? b.jbiplshoulder : b.jbiprshoulder;
    const uaBone = side === 'l' ? b.jbiplupperarm : b.jbiprupperarm;
    const laBone = side === 'l' ? b.jbipllowerarm : b.jbiprlowerarm;
    const hBone = side === 'l' ? b.jbiplhand : b.jbiprhand;

    // 1. Clavicle shoulder follow-through
    setFromRestEuler(shBone, 0, -sgn * (shFwdDeg || 0) * DEG, sgn * (shLiftDeg || 0) * DEG);

    // 2. Upper arm: qSwingX(-swing) * qCrossY(-sgn * cross) * qDownZ(-sgn * effDown)
    const effDown = Math.max(24, downDeg - wideOut * 8.0);
    tmpQ.setFromAxisAngle(zAxis, -sgn * effDown * DEG);
    tmpQ2.setFromAxisAngle(yAxis, -sgn * crossDeg * DEG);
    tmpQ3.setFromAxisAngle(xAxis, -swingDeg * DEG);
    tmpQ3.multiply(tmpQ2).multiply(tmpQ);
    applyBoneTargetQuat(uaBone, tmpQ3);

    // 3. Forearm: strict 1-axis anatomical elbow hinge Ry(-sgn * elbowDeg)
    const clampedElbow = Math.max(6, Math.min(108, elbowDeg));
    tmpQ.setFromAxisAngle(yAxis, -sgn * clampedElbow * DEG);
    applyBoneTargetQuat(laBone, tmpQ);

    // 4. Hand alignment + runner finger curl
    setFromRestEuler(hBone, (wristPitchDeg || 0) * DEG, -sgn * 4.0 * DEG, -sgn * 5.0 * DEG);
    if (handCurl > 0.01) {
      relaxActorHandFingers(THREE, b, side, handCurl * lw, tmpQ, tmpE);
    }
  };

  // Smooth C-infinity 2-harmonic running / walking leg evaluator (Richard Williams 4-phase gait!)
  // ph = 0°   -> L Contact / Strike (L reaching forward, R trailing)
  // ph = 45°  -> L Mid-Stance (L firmly planted on floor under CoM, R at 94° heel kick!)
  // ph = 95°  -> L Push-Off (L straightening behind pushing off toe, R knee driving forward!)
  // ph = 135° -> Airborne Flight Peak (both feet off ground, wide athletic scissor split!)
  const evalLegAngles = (ph, gait) => {
    const s = Math.sin(ph);
    const c = Math.cos(ph);
    const c2 = Math.cos(2 * ph);
    const s2 = Math.sin(2 * ph);

    // Walk angles (gait = 0): smooth grounded stride
    const wThigh = -22.0 * c - 4.0 * s - 2.0;
    const wStance = Math.pow(Math.max(0, Math.cos(ph - 0.65)), 2.5) * 12.0;
    const wSwingBell = Math.pow(0.5 + 0.5 * Math.cos(ph - 4.10), 2.2) * 44.0;
    const wKnee = 8.0 + wStance + wSwingBell;
    const wFoot = -10.0 * c + 14.0 * s - 2.0;
    const wToe = Math.max(0, Math.sin(ph - 2.1)) * 22.0;

    // Run angles (gait = 1): grounded stance cushion -> straight push-off -> high trailing heel kick
    const rThigh = -35.0 * c + 16.0 * s - 5.0 * c2 + 4.0 * s2 - 4.0;
    const rStance = Math.pow(Math.max(0, Math.cos(ph - 0.72)), 3.2) * 26.0;
    const rSwingBell = Math.pow(0.5 + 0.5 * Math.cos(ph - 3.92), 2.3) * 84.0;
    const rKnee = 10.0 + rStance + rSwingBell;
    const rFoot = -16.0 * c - 10.0 * s + 8.0 * c2 + 2.0;
    const rToe = Math.max(0, Math.cos(ph - 2.35)) * 28.0;

    // Sprint angles (gait = 2): explosive high-knee drive + power extension
    const spThigh = (-35.0 * c + 16.0 * s - 5.0 * c2 + 4.0 * s2 - 6.0) * 1.18;
    const spKnee = Math.min(108.0, 10.0 + rStance * 1.05 + rSwingBell * 1.15);
    const spFoot = (-17.0 * c - 11.0 * s + 9.0 * c2 + 3.0) * 1.14;
    const spToe = Math.max(0, Math.cos(ph - 2.35)) * 34.0;

    if (gait <= 1.0) {
      return {
        thigh: wThigh + (rThigh - wThigh) * gait,
        knee: Math.min(104, wKnee + (rKnee - wKnee) * gait),
        foot: wFoot + (rFoot - wFoot) * gait,
        toe: wToe + (rToe - wToe) * gait
      };
    }
    const u = gait - 1.0;
    return {
      thigh: rThigh + (spThigh - rThigh) * u,
      knee: Math.min(108, rKnee + (spKnee - rKnee) * u),
      foot: rFoot + (spFoot - rFoot) * u,
      toe: rToe + (spToe - rToe) * u
    };
  };

  if (isGait) {
    const g = state.locoGaitBlend;
    const ph = state.locoPhase;
    const lerp3 = (v0, v1, v2) => (g <= 1.0 ? v0 + (v1 - v0) * g : v1 + (v2 - v1) * (g - 1.0));

    // Double-frequency vertical stride bounce:
    // LOWEST at mid-stance (ph=42°, foot planted flush on floor!) & HIGHEST at flight peak (ph=132°)!
    const bobAmp = lerp3(0.08, 0.21, 0.25);
    const bobOffset = lerp3(-0.07, -0.02, -0.02);
    const bobPhase = lerp3(0.65, 0.72, 0.72);
    const bob = (-Math.cos(2.0 * (ph - bobPhase)) * bobAmp + bobOffset) * lw;
    b.jbipchips.position.y += bob;

    // Athletic forward lean + acceleration surge + dynamic Nintendo-style cornering bank + gaze-locked look-ahead!
    const speedNorm = safeNum(state.moveSpeedNormalized, g >= 1.5 ? 1.1 : (g >= 0.5 ? 0.8 : 0.42), 0.20, 1.45);
    const accelLean = Math.max(-4.5, Math.min(5.5, (state.accelSurge || 0) * 5.2));
    const leanFwd = Math.max(1.5, lerp3(4.5, 10.5, 15.5) + accelLean);
    const yawAmp = lerp3(5.5, 9.2, 12.5);
    const rollAmp = lerp3(2.8, 4.2, 5.2);
    const armDrive = Math.cos(ph + 0.22); // +1 when L leg is forward (R arm forward!), -1 when R leg forward
    const hipYaw = armDrive * yawAmp;
    const hipRoll = -Math.sin(ph) * rollAmp;
    // Dynamic upper-body bank into turns (turning Left [+Y] tilts head toward +X [-Z roll] + head looks into turn!)
    const turnBankNorm = Math.max(-1, Math.min(1, (state.turnRate || 0) / 4.2)) * Math.max(0.28, Math.min(1.2, speedNorm));
    const bankRollDeg = -turnBankNorm * lerp3(5.5, 10.5, 13.5);
    const headLookAheadYaw = turnBankNorm * lerp3(9.0, 15.0, 18.0);
    const hipSwayX = (-Math.sin(ph) * lerp3(0.06, 0.09, 0.11) + turnBankNorm * 0.14) * lw;
    b.jbipchips.position.x += hipSwayX;

    setFromRestEuler(b.jbipchips, leanFwd * 0.24 * DEG, (hipYaw + turnBankNorm * 3.5) * DEG, (hipRoll + bankRollDeg * 0.34) * DEG);
    setFromRestEuler(b.jbipcspine, leanFwd * 0.42 * DEG, (-hipYaw * 0.62 + turnBankNorm * 4.0) * DEG, (-hipRoll * 0.48 + bankRollDeg * 0.42) * DEG);
    setFromRestEuler(b.jbipcchest, leanFwd * 0.38 * DEG, (-hipYaw * 0.66 + turnBankNorm * 4.5) * DEG, (-hipRoll * 0.48 + bankRollDeg * 0.38) * DEG);
    setFromRestEuler(b.jbipcupperchest, 1.5 * DEG, (-hipYaw * 0.26 + turnBankNorm * 2.0) * DEG, bankRollDeg * 0.14 * DEG);
    // Keep head & eyes level on horizon while anticipating turn direction!
    setFromRestEuler(b.jbipcneck, -leanFwd * 0.46 * DEG, (hipYaw * 0.26 + headLookAheadYaw * 0.42) * DEG, (-hipRoll * 0.18 - bankRollDeg * 0.30) * DEG);
    setFromRestEuler(b.jbipchead, (-leanFwd * 0.48 + Math.sin(2.0 * ph) * 1.2) * DEG, (hipYaw * 0.28 + headLookAheadYaw * 0.58) * DEG, (-hipRoll * 0.28 - bankRollDeg * 0.42) * DEG);

    // Legs (L at `ph`, R at `ph + PI`)
    const legL = evalLegAngles(ph, g);
    const legR = evalLegAngles(ph + Math.PI, g);
    setFromRestEuler(b.jbiplupperleg, legL.thigh * DEG, -hipYaw * 0.22 * DEG, (1.4 - hipRoll * 0.35 - bankRollDeg * 0.18) * DEG);
    setFromRestEuler(b.jbipllowerleg, legL.knee * DEG, 0, 0);
    setFromRestEuler(b.jbiplfoot, legL.foot * DEG, 0, 0);
    if (b.jbipltoebase) setFromRestEuler(b.jbipltoebase, -legL.toe * DEG, 0, 0);

    setFromRestEuler(b.jbiprupperleg, legR.thigh * DEG, -hipYaw * 0.22 * DEG, (-1.4 - hipRoll * 0.35 - bankRollDeg * 0.18) * DEG);
    setFromRestEuler(b.jbiprlowerleg, legR.knee * DEG, 0, 0);
    setFromRestEuler(b.jbiprfoot, legR.foot * DEG, 0, 0);
    if (b.jbiprtoebase) setFromRestEuler(b.jbiprtoebase, -legR.toe * DEG, 0, 0);

    // Arms: Exact opposite phase to legs! When L leg is forward (`armDrive > 0`), R arm drives forward & L arm drives back!
    const downBase = lerp3(78.5, 76.0, 74.0);
    const swingFwd = lerp3(24.0, 46.0, 58.0);
    const swingBack = lerp3(20.0, 40.0, 50.0);
    const elbowMin = lerp3(20.0, 80.0, 88.0);
    const elbowMax = lerp3(44.0, 96.0, 106.0);
    const crossMin = lerp3(3.0, 4.0, 5.0);
    const crossMax = lerp3(8.0, 13.0, 16.0);
    const shFwdAmp = lerp3(2.2, 4.8, 7.2);
    const handCurl = lerp3(0.64, 1.02, 1.15);

    const lDrive = -armDrive; // +1 when L arm drives forward (R leg forward)
    const rDrive = armDrive;  // +1 when R arm drives forward (L leg forward)
    const lSwing = lDrive >= 0 ? (lDrive * swingFwd) : (lDrive * swingBack);
    const rSwing = rDrive >= 0 ? (rDrive * swingFwd) : (rDrive * swingBack);
    const lU = lDrive * 0.5 + 0.5;
    const rU = rDrive * 0.5 + 0.5;
    // Slight outer-arm flare when carving tight turns (feels super grounded & athletic!)
    const lTurnFlare = Math.max(0, -turnBankNorm) * 6.5;
    const rTurnFlare = Math.max(0, turnBankNorm) * 6.5;

    solveNaturalArm(
      'l',
      downBase - lU * 2.0 - lTurnFlare,
      lSwing,
      crossMin + (crossMax - crossMin) * lU - lTurnFlare * 0.4,
      elbowMin + (elbowMax - elbowMin) * lU,
      -2.0 + lU * 3.5,
      lDrive * shFwdAmp,
      handCurl,
      lDrive * 4.5
    );
    solveNaturalArm(
      'r',
      downBase - rU * 2.0 - rTurnFlare,
      rSwing,
      crossMin + (crossMax - crossMin) * rU - rTurnFlare * 0.4,
      elbowMin + (elbowMax - elbowMin) * rU,
      -2.0 + rU * 3.5,
      rDrive * shFwdAmp,
      handCurl,
      rDrive * 4.5
    );
    state.hasPrevLocoPose = true;
    return;
  }

  if (act === 'jump') {
    const airT = Math.min(1.0, state.airPhase * 3.4);
    b.jbipchips.position.y += (0.18 + airT * 0.06) * lw;
    setFromRestEuler(b.jbipchips, 6.0 * DEG, -8.0 * DEG, 2.5 * DEG);
    setFromRestEuler(b.jbipcspine, -3.5 * DEG, 5.5 * DEG, -1.8 * DEG);
    setFromRestEuler(b.jbipcchest, -5.5 * DEG, 6.5 * DEG, -2.0 * DEG);
    setFromRestEuler(b.jbipcupperchest, -2.0 * DEG, 2.0 * DEG, 0);
    setFromRestEuler(b.jbipcneck, 2.5 * DEG, 1.5 * DEG, 0);
    setFromRestEuler(b.jbipchead, -4.5 * DEG, 3.0 * DEG, 0);

    // Explosive asymmetric athletic knee-tuck takeoff (lead knee tucked high, trailing leg extended back)
    setFromRestEuler(b.jbiplupperleg, -(58.0 + airT * 10.0) * DEG, 4.0 * DEG, 4.5 * DEG);
    setFromRestEuler(b.jbipllowerleg, (86.0 + airT * 10.0) * DEG, 0, 0);
    setFromRestEuler(b.jbiplfoot, 22.0 * DEG, 0, 0);

    setFromRestEuler(b.jbiprupperleg, (16.0 + airT * 4.0) * DEG, -3.0 * DEG, -4.5 * DEG);
    setFromRestEuler(b.jbiprlowerleg, (32.0 + airT * 8.0) * DEG, 0, 0);
    setFromRestEuler(b.jbiprfoot, 28.0 * DEG, 0, 0);

    // Heroic sagittal jump drive: right arm punches cleanly forward-up clearing face, left balances back!
    solveNaturalArm('r', 64.0, 52.0 + airT * 8.0, 5.0, 82.0, 6.5, 5.5, 1.12, 0.0);
    solveNaturalArm('l', 68.0, -(30.0 + airT * 6.0), 3.0, 78.0, -3.0, -4.5, 0.96, -3.0);
    state.hasPrevLocoPose = true;
    return;
  }

  if (act === 'fall') {
    const fl = Math.sin(state.airPhase * 7.8);
    const fl2 = Math.cos(state.airPhase * 5.2);
    setFromRestEuler(b.jbipchips, 8.0 * DEG, fl2 * 3.0 * DEG, fl * 2.0 * DEG);
    setFromRestEuler(b.jbipcspine, 4.0 * DEG, -fl2 * 2.2 * DEG, -fl * 1.4 * DEG);
    setFromRestEuler(b.jbipcchest, 3.0 * DEG, -fl2 * 2.2 * DEG, -fl * 1.2 * DEG);
    setFromRestEuler(b.jbipcupperchest, 1.5 * DEG, 0, 0);
    setFromRestEuler(b.jbipcneck, -4.5 * DEG, 0, 0);
    setFromRestEuler(b.jbipchead, -7.5 * DEG, fl2 * 2.5 * DEG, 0);

    // Alive mid-air hovering balance — shock-ready bent knees + gentle cycling counterbalance
    setFromRestEuler(b.jbiplupperleg, (-36.0 + fl * 6.5) * DEG, 0, 5.5 * DEG);
    setFromRestEuler(b.jbipllowerleg, (64.0 - fl * 5.5) * DEG, 0, 0);
    setFromRestEuler(b.jbiplfoot, 18.0 * DEG, 0, 0);

    setFromRestEuler(b.jbiprupperleg, (-20.0 - fl * 6.5) * DEG, 0, -5.5 * DEG);
    setFromRestEuler(b.jbiprlowerleg, (46.0 + fl * 5.5) * DEG, 0, 0);
    setFromRestEuler(b.jbiprfoot, 16.0 * DEG, 0, 0);

    // Wide athletic parkour air-balance arms: held out to sides with bent elbows (ZERO zombie forward reach!)
    solveNaturalArm('l', 38.0 + fl * 4.5, -4.0 + fl * 9.0, -12.0, 70.0 - fl * 6.0, 5.5, -2.0 + fl * 3.0, 0.56, -4.0);
    solveNaturalArm('r', 38.0 - fl * 4.5, -4.0 - fl * 9.0, -12.0, 70.0 + fl * 6.0, 5.5, -2.0 - fl * 3.0, 0.56, -4.0);
    state.hasPrevLocoPose = true;
    return;
  }

  if (act === 'land') {
    const u = Math.max(0, Math.min(1, state.landTimer / 0.18));
    const impact = Math.sin(u * Math.PI);
    const kneeDeg = 64.0 * impact + 10.0;
    const thighDeg = -(kneeDeg * 0.54);
    b.jbipchips.position.y -= legSpan * (1.0 - Math.cos(kneeDeg * 0.54 * DEG)) * 0.78 * lw;

    setFromRestEuler(b.jbipchips, 13.0 * impact * DEG, 0, 0);
    setFromRestEuler(b.jbipcspine, 9.5 * impact * DEG, 0, 0);
    setFromRestEuler(b.jbipcchest, 7.5 * impact * DEG, 0, 0);
    setFromRestEuler(b.jbipcupperchest, 2.5 * impact * DEG, 0, 0);
    setFromRestEuler(b.jbipcneck, -7.0 * impact * DEG, 0, 0);
    setFromRestEuler(b.jbipchead, -12.0 * impact * DEG, 0, 0);

    setFromRestEuler(b.jbiplupperleg, thighDeg * DEG, 0, 4.0 * DEG);
    setFromRestEuler(b.jbipllowerleg, kneeDeg * DEG, 0, 0);
    setFromRestEuler(b.jbiplfoot, -(thighDeg + kneeDeg) * 0.85 * DEG, 0, 0);

    setFromRestEuler(b.jbiprupperleg, thighDeg * DEG, 0, -4.0 * DEG);
    setFromRestEuler(b.jbiprlowerleg, kneeDeg * DEG, 0, 0);
    setFromRestEuler(b.jbiprfoot, -(thighDeg + kneeDeg) * 0.85 * DEG, 0, 0);

    // Tactile parkour landing cushion: arms sweep cleanly out-and-back (ZERO thigh contact!)
    solveNaturalArm('l', 62.0 - 10.0 * impact, -26.0 * impact, -7.0 * impact, 54.0 + 18.0 * impact, -3.0 * impact, -4.0 * impact, 0.85, 2.0);
    solveNaturalArm('r', 62.0 - 10.0 * impact, -26.0 * impact, -7.0 * impact, 54.0 + 18.0 * impact, -3.0 * impact, -4.0 * impact, 0.85, 2.0);
    state.hasPrevLocoPose = true;
  }
}

/**
 * SlopAvatarSDK v2 — Universal Full-Body Posture Engine (`stand`, `seated_kart`,
 * `seated_chair`, `crouch`, `climb`, `swim`, `fly_jetpack`).
 *
 * Applies smoothly damped procedural bone-layer overrides over the 59-bone GLB rig
 * right after locomotion and BEFORE `applyActorUpperBodyLayer`, so upper-body actions
 * (`aim_rifle`, `reload_mag`, `throw_item`, `wave`, etc.), facial expressions, custom
 * outfit GLBs, crowns, and `attachProp` sockets all layer cleanly with ZERO joint break.
 */
function applyActorFullBodyPoseLayer(THREE, state, dt) {
  const b = state.bonesByName;
  if (!b || !b.jbipchips) return;

  const pose = state.activePose || 'stand';
  const params = state.poseParams || {};
  const cur = state.poseParamsCur || (state.poseParamsCur = {
    steer: 0,
    boost: 0,
    drift: 0,
    climbSpeed: 1,
    swimSpeed: 1,
    pitch: 0,
    roll: 0,
    intensity: 1
  });

  const targetIntensity = pose !== 'stand'
    ? Math.max(0.0, Math.min(1.0, typeof params.intensity === 'number' ? params.intensity : 1.0))
    : 0.0;

  if (dt > 0) {
    const rate = state.poseBlendRate || 14.0;
    const alpha = 1.0 - Math.exp(-dt * rate);
    state.poseWeight += (targetIntensity - state.poseWeight) * alpha;
    if (Math.abs(targetIntensity - state.poseWeight) < 0.003) state.poseWeight = targetIntensity;

    const pAlpha = 1.0 - Math.exp(-dt * 12.0);
    const dampKeys = ['steer', 'boost', 'drift', 'climbSpeed', 'swimSpeed', 'pitch', 'roll', 'intensity'];
    for (let i = 0; i < dampKeys.length; i++) {
      const k = dampKeys[i];
      const tv = typeof params[k] === 'number' && Number.isFinite(params[k]) ? params[k] : (k === 'climbSpeed' || k === 'swimSpeed' || k === 'intensity' ? 1.0 : 0.0);
      cur[k] += (tv - cur[k]) * pAlpha;
    }
    if (pose !== 'stand') {
      state.poseTime += dt;
    }
  } else {
    state.poseWeight = targetIntensity;
    cur.steer = safeNum(params.steer, 0, -1, 1);
    cur.boost = safeNum(params.boost, 0, 0, 1);
    cur.drift = safeNum(params.drift, 0, -1, 1);
    cur.climbSpeed = safeNum(params.climbSpeed, 1, 0, 3);
    cur.swimSpeed = safeNum(params.swimSpeed, 1, 0, 3);
    cur.pitch = safeNum(params.pitch, 0, -1, 1);
    cur.roll = safeNum(params.roll, 0, -1, 1);
    cur.intensity = targetIntensity;
  }

  const pw = state.poseWeight;
  if (pw < 0.003) return;

  // When fading back to 'stand', keep evaluating the last non-stand pose so the blend-out is smooth
  const evalPose = pose !== 'stand' ? pose : (state.lastNonStandPose || 'stand');
  if (evalPose === 'stand') return;

  const tmpQ = state._tmpQ;
  const tmpQ2 = state._tmpQ2;
  const tmpQ3 = state._tmpQ3;
  const tmpQ4 = state._tmpQ4;
  const tmpE = state._tmpE;
  const xAxis = state._xAxis;
  const yAxis = state._yAxis;
  const zAxis = state._zAxis;
  const DEG = Math.PI / 180;
  const isFem = state.config.gender === 'female';
  const bh = safeNum(state.config.bodyHeight, 1.0, 0.85, 1.15);
  const bw = safeNum(state.config.bodyWidth, 1.0, 0.82, 1.32);
  const wideOut = Math.max(0.0, Math.min(1.0, (bw - 1.0) / 0.30));
  const dh = bh - 1.0;
  const legH = 1.0 + (dh >= 0.0 ? dh * 0.86 : dh * 0.90);
  const legSpan = ((state.legSpan && state.legSpan > 1.5) ? state.legSpan : (isFem ? 3.3009 : 3.6294)) * legH;
  const t = state.poseTime;
  const steer = Math.max(-1, Math.min(1, cur.steer || 0));
  const boost = Math.max(0, Math.min(1, cur.boost || 0));
  const drift = Math.max(-1, Math.min(1, cur.drift || 0));
  const extraPitch = Math.max(-1, Math.min(1, cur.pitch || 0));
  const extraRoll = Math.max(-1, Math.min(1, cur.roll || 0));

  const blendRestQuat = (bone, localTargetQ, weight) => {
    if (!bone || !bone.userData || !bone.userData.restQuat || weight <= 0.002) return;
    tmpQ4.copy(bone.userData.restQuat).multiply(localTargetQ);
    if (weight >= 0.995) {
      bone.quaternion.copy(tmpQ4);
    } else {
      bone.quaternion.slerp(tmpQ4, weight);
    }
  };

  const setPoseEuler = (bone, rxDeg, ryDeg, rzDeg, weight = pw) => {
    if (!bone || weight <= 0.002) return;
    tmpE.set(rxDeg * DEG, ryDeg * DEG, rzDeg * DEG, 'XYZ');
    tmpQ.setFromEuler(tmpE);
    blendRestQuat(bone, tmpQ, weight);
  };

  const setPoseArm = (side, downDeg, swingDeg, crossDeg, elbowDeg, shLiftDeg, shFwdDeg, handCurl, wristPitchDeg, wristYawDeg, weight = pw) => {
    const sgn = side === 'l' ? 1 : -1;
    const shBone = side === 'l' ? b.jbiplshoulder : b.jbiprshoulder;
    const uaBone = side === 'l' ? b.jbiplupperarm : b.jbiprupperarm;
    const laBone = side === 'l' ? b.jbipllowerarm : b.jbiprlowerarm;
    const hBone = side === 'l' ? b.jbiplhand : b.jbiprhand;

    setPoseEuler(shBone, 0, -sgn * (shFwdDeg || 0), sgn * (shLiftDeg || 0), weight);

    const effDown = Math.max(16, downDeg - wideOut * 6.0);
    tmpQ.setFromAxisAngle(zAxis, -sgn * effDown * DEG);
    tmpQ2.setFromAxisAngle(yAxis, -sgn * crossDeg * DEG);
    tmpQ3.setFromAxisAngle(xAxis, -swingDeg * DEG);
    tmpQ3.multiply(tmpQ2).multiply(tmpQ);
    blendRestQuat(uaBone, tmpQ3, weight);

    const clampedElbow = Math.max(6, Math.min(114, elbowDeg));
    tmpQ.setFromAxisAngle(yAxis, -sgn * clampedElbow * DEG);
    blendRestQuat(laBone, tmpQ, weight);

    setPoseEuler(hBone, wristPitchDeg || 0, -sgn * (wristYawDeg || 4.0), -sgn * 5.0, weight);
    if (handCurl > 0.01) {
      relaxActorHandFingers(THREE, b, side, handCurl * weight, tmpQ, tmpE);
    }
  };

  if (evalPose === 'seated_kart') {
    // Mario Kart cockpit posture: hips dropped into seat, thighs forward ~78 deg,
    // knees bent ~72 deg toward pedals, both arms gripping steering wheel with live
    // steer (-1..1), drift (-1..1), and boost (0..1) reactions!
    const seatDropFrac = typeof params.seatDrop === 'number' && Number.isFinite(params.seatDrop)
      ? Math.max(0.15, Math.min(0.68, params.seatDrop))
      : 0.46;
    const engineVib = Math.sin(t * 26.0) * (0.018 + boost * 0.025);
    const boostBounce = boost * Math.sin(t * 14.0) * 0.04;
    b.jbipchips.position.y -= (legSpan * seatDropFrac - engineVib - boostBounce) * pw;

    const cornerBank = (drift * 13.5 + steer * 5.5 + extraRoll * 8.0);
    const boostLeanBack = -boost * 11.0;
    const headLookYaw = steer * 15.0 + drift * 11.0;

    setPoseEuler(b.jbipchips, -6.0 + boostLeanBack * 0.25 + extraPitch * 8.0, drift * 5.0, -cornerBank * 0.28);
    setPoseEuler(b.jbipcspine, 8.0 + boostLeanBack * 0.45, drift * 6.0, -cornerBank * 0.42);
    setPoseEuler(b.jbipcchest, 9.0 + boostLeanBack * 0.35, steer * 6.0 + drift * 6.0, -cornerBank * 0.36);
    setPoseEuler(b.jbipcupperchest, 2.0, steer * 3.0, -cornerBank * 0.14);
    setPoseEuler(b.jbipcneck, -5.0 - boostLeanBack * 0.3, headLookYaw * 0.42, cornerBank * 0.26);
    setPoseEuler(b.jbipchead, -6.0 - boostLeanBack * 0.35, headLookYaw * 0.58, cornerBank * 0.34);

    // Thighs pitched forward ~78 deg, knees bent ~72 deg toward pedals, slight splay
    const gasPedal = boost * 8.0;
    setPoseEuler(b.jbiplupperleg, -78.0, -4.0, 9.0);
    setPoseEuler(b.jbipllowerleg, 72.0, 0, 0);
    setPoseEuler(b.jbiplfoot, -12.0, 0, 0);

    setPoseEuler(b.jbiprupperleg, -78.0 - gasPedal * 0.25, 4.0, -9.0);
    setPoseEuler(b.jbiprlowerleg, 72.0 - gasPedal * 0.45, 0, 0);
    setPoseEuler(b.jbiprfoot, -8.0 + gasPedal * 1.1, 0, 0);

    // Arms reaching forward onto steering wheel; steer turns wheel hands up/down,
    // high boost (> 0.65) pumps right fist triumphantly!
    const wheelTurn = steer * 12.0;
    const lSwing = 54.0 - wheelTurn * 0.85;
    const lElbow = 34.0 + Math.max(0, steer) * 12.0;
    const lCross = 12.0 - steer * 6.0;
    setPoseArm('l', 74.0 - Math.max(0, -steer) * 6.0, lSwing, lCross, lElbow, 1.0 - steer * 3.0, 6.0 - steer * 2.5, 1.15, -6.0, 8.0);

    const fistPump = Math.max(0, (boost - 0.55) / 0.45);
    const pumpWave = fistPump * (0.5 + 0.5 * Math.sin(t * 13.0));
    const rSwing = 54.0 + wheelTurn * 0.85 + fistPump * (52.0 + pumpWave * 16.0);
    const rDown = 74.0 - Math.max(0, steer) * 6.0 - fistPump * 36.0;
    const rElbow = 34.0 + Math.max(0, -steer) * 12.0 + fistPump * (26.0 - pumpWave * 16.0);
    const rCross = 12.0 + steer * 6.0 - fistPump * 10.0;
    setPoseArm('r', rDown, rSwing, rCross, rElbow, 1.0 + steer * 3.0 + fistPump * 10.0, 6.0 + steer * 2.5, 1.18, -6.0, 8.0);
  } else if (evalPose === 'seated_chair') {
    // Relaxed seated hangout posture (hips lowered, thighs horizontal, feet flat, arms resting)
    const seatDropFrac = typeof params.seatDrop === 'number' && Number.isFinite(params.seatDrop)
      ? Math.max(0.15, Math.min(0.65, params.seatDrop))
      : 0.415;
    const breath = Math.sin(t * 1.85);
    b.jbipchips.position.y -= legSpan * seatDropFrac * pw;

    setPoseEuler(b.jbipchips, -4.0, 0, 0);
    setPoseEuler(b.jbipcspine, 3.0 + breath * 0.8, 0, 0);
    setPoseEuler(b.jbipcchest, 2.5 + breath * 0.9, 0, 0);
    setPoseEuler(b.jbipcupperchest, 1.0, 0, 0);
    setPoseEuler(b.jbipcneck, -1.5, Math.sin(t * 0.65) * 3.5, 0);
    setPoseEuler(b.jbipchead, -1.0 + breath * 0.6, Math.sin(t * 0.65) * 4.5, Math.sin(t * 0.45) * 1.8);

    setPoseEuler(b.jbiplupperleg, -84.0, -3.0, 7.5);
    setPoseEuler(b.jbipllowerleg, 86.0, 0, 0);
    setPoseEuler(b.jbiplfoot, -2.0, 0, 0);

    setPoseEuler(b.jbiprupperleg, -84.0, 3.0, -7.5);
    setPoseEuler(b.jbiprlowerleg, 86.0, 0, 0);
    setPoseEuler(b.jbiprfoot, -2.0, 0, 0);

    setPoseArm('l', 76.0, 16.0 + breath * 1.0, 12.0, 78.0, -2.0, 2.0, 0.36, 4.0, 4.0);
    setPoseArm('r', 76.0, 16.0 + breath * 1.0, 12.0, 78.0, -2.0, 2.0, 0.36, 4.0, 4.0);
  } else if (evalPose === 'crouch') {
    // Tactical low cover crouch: IK-grounded hip drop, deep bent knees, forward torso lean
    const breath = Math.sin(t * 2.5);
    const moveBlend = state.locomotionWeight || 0;
    const thighDeg = -52.0;
    const kneeDeg = 96.0;
    const L1 = legSpan * 0.460;
    const L2 = legSpan * 0.540;
    const tRad = thighDeg * DEG;
    const kRad = kneeDeg * DEG;
    const drop = Math.max(0, (L1 + L2) - (L1 * Math.cos(tRad) + L2 * Math.cos(tRad + kRad)));
    b.jbipchips.position.y -= drop * pw;

    const crouchLegW = pw * (1.0 - moveBlend * 0.42);
    setPoseEuler(b.jbipchips, 12.0, -6.0, 0);
    setPoseEuler(b.jbipcspine, 14.0 + breath * 0.9, 4.0, 0);
    setPoseEuler(b.jbipcchest, 12.0 + breath * 0.9, 6.0, 0);
    setPoseEuler(b.jbipcupperchest, 3.0, 2.0, 0);
    setPoseEuler(b.jbipcneck, -14.0, -3.0, 0);
    setPoseEuler(b.jbipchead, -16.0, -5.0, 0);

    // Staggered athletic tactical base (L foot slightly forward, R foot braced back)
    setPoseEuler(b.jbiplupperleg, thighDeg - 8.0, -5.0, 9.0, crouchLegW);
    setPoseEuler(b.jbipllowerleg, kneeDeg - 6.0, 0, 0, crouchLegW);
    setPoseEuler(b.jbiplfoot, -30.0, 0, 0, crouchLegW);

    setPoseEuler(b.jbiprupperleg, thighDeg + 6.0, 5.0, -9.0, crouchLegW);
    setPoseEuler(b.jbiprlowerleg, kneeDeg + 4.0, 0, 0, crouchLegW);
    setPoseEuler(b.jbiprfoot, -40.0, 0, 0, crouchLegW);

    // Compact tactical guard arms (overridden cleanly if aim_rifle / aim_blaster / revive_ally is active!)
    setPoseArm('l', 72.0, 32.0 + breath * 1.2, 16.0, 74.0, 0.0, 4.0, 0.85, 0.0, 4.0);
    setPoseArm('r', 72.0, 28.0 + breath * 1.2, 14.0, 78.0, 0.0, 3.0, 0.85, 0.0, 4.0);
  } else if (evalPose === 'climb') {
    // Vertical alternating arm reach + opposite high knee drive (ladder / wall climb)
    const speed = Math.max(0.0, Math.min(3.0, cur.climbSpeed || 1.0));
    const ph = t * 4.4 * speed;
    const s = Math.sin(ph);
    const c = Math.cos(ph);

    b.jbipchips.position.y += (-0.18 + Math.sin(ph * 2.0) * 0.14) * pw;
    b.jbipchips.position.x += s * 0.10 * pw;

    setPoseEuler(b.jbipchips, 10.0, s * 8.0, -s * 5.0);
    setPoseEuler(b.jbipcspine, 6.0, -s * 7.0, s * 4.0);
    setPoseEuler(b.jbipcchest, 5.0, -s * 8.0, s * 3.0);
    setPoseEuler(b.jbipcneck, -16.0, 0, 0);
    setPoseEuler(b.jbipchead, -22.0, s * 4.0, 0);

    // Alternating high knee drive (L high when s > 0, R high when s < 0)
    const lLift = 0.5 + 0.5 * s;
    const rLift = 0.5 - 0.5 * s;
    setPoseEuler(b.jbiplupperleg, -(24.0 + lLift * 54.0), -6.0, 11.0);
    setPoseEuler(b.jbipllowerleg, 34.0 + lLift * 62.0, 0, 0);
    setPoseEuler(b.jbiplfoot, -12.0 - lLift * 14.0, 0, 0);

    setPoseEuler(b.jbiprupperleg, -(24.0 + rLift * 54.0), 6.0, -11.0);
    setPoseEuler(b.jbiprlowerleg, 34.0 + rLift * 62.0, 0, 0);
    setPoseEuler(b.jbiprfoot, -12.0 - rLift * 14.0, 0, 0);

    // Opposite vertical arm reach (R reaches high when L knee drives high!)
    const lReach = 0.5 - 0.5 * s;
    const rReach = 0.5 + 0.5 * s;
    setPoseArm('l', 46.0 - lReach * 16.0, 62.0 + lReach * 76.0, 10.0, 74.0 - lReach * 44.0, lReach * 12.0, 6.0, 1.15, -10.0, 4.0);
    setPoseArm('r', 46.0 - rReach * 16.0, 62.0 + rReach * 76.0, 10.0, 74.0 - rReach * 44.0, rReach * 12.0, 6.0, 1.15, -10.0, 4.0);
    void c;
  } else if (evalPose === 'swim') {
    // Horizontal pitched swim cycle: streamlined torso, flutter kicks, rhythmic arm sweep
    const speed = Math.max(0.0, Math.min(3.0, cur.swimSpeed || 1.0));
    const ph = t * 4.8 * speed;
    const kickPh = t * 9.6 * speed;
    const stroke = Math.sin(ph);
    const strokeC = Math.cos(ph);

    // Keep body suspended cleanly at mid-torso height rather than sinking into ground plane
    b.jbipchips.position.y += (legSpan * 0.14 + Math.sin(ph * 2.0) * 0.08) * pw;

    const bodyRoll = stroke * 12.0 + steer * 16.0;
    setPoseEuler(b.jbipchips, 74.0 + extraPitch * 10.0, steer * 8.0, bodyRoll * 0.45);
    setPoseEuler(b.jbipcspine, -4.0, 0, bodyRoll * 0.35);
    setPoseEuler(b.jbipcchest, -8.0, 0, bodyRoll * 0.35);
    setPoseEuler(b.jbipcneck, -26.0, steer * 8.0, -bodyRoll * 0.35);
    setPoseEuler(b.jbipchead, -30.0, steer * 10.0, -bodyRoll * 0.40);

    // Rhythmic flutter kicks with pointed toes
    const kL = Math.sin(kickPh);
    const kR = -kL;
    setPoseEuler(b.jbiplupperleg, 8.0 + kL * 18.0, 0, 3.5);
    setPoseEuler(b.jbipllowerleg, 18.0 + Math.max(0, -kL) * 28.0, 0, 0);
    setPoseEuler(b.jbiplfoot, 32.0 + kL * 10.0, 0, 0);

    setPoseEuler(b.jbiprupperleg, 8.0 + kR * 18.0, 0, -3.5);
    setPoseEuler(b.jbiprlowerleg, 18.0 + Math.max(0, -kR) * 28.0, 0, 0);
    setPoseEuler(b.jbiprfoot, 32.0 + kR * 10.0, 0, 0);

    // Breaststroke / freestyle hybrid arm sweep (clean, readable in 3rd-person camera!)
    const lSweep = 0.5 + 0.5 * stroke;
    const rSweep = 0.5 - 0.5 * stroke;
    setPoseArm('l', 34.0 + (1.0 - lSweep) * 24.0, 26.0 + lSweep * 114.0, 6.0 - strokeC * 12.0, 26.0 + (1.0 - lSweep) * 44.0, lSweep * 8.0, 6.0, 0.22, -12.0, 0.0);
    setPoseArm('r', 34.0 + (1.0 - rSweep) * 24.0, 26.0 + rSweep * 114.0, 6.0 + strokeC * 12.0, 26.0 + (1.0 - rSweep) * 44.0, rSweep * 8.0, 6.0, 0.22, -12.0, 0.0);
  } else if (evalPose === 'fly_jetpack') {
    // Heroic forward-angled aerial hover with swept staggered legs & stabilizing arms
    const hoverBob = Math.sin(t * 3.4) * 0.18 + Math.sin(t * 7.2) * 0.04 * (0.4 + boost);
    const lift = legSpan * 0.16 + hoverBob;
    b.jbipchips.position.y += lift * pw;

    const fwdPitch = 20.0 + boost * 16.0 + extraPitch * 14.0;
    const bankRoll = -(steer * 18.0 + drift * 12.0 + extraRoll * 14.0);

    setPoseEuler(b.jbipchips, fwdPitch, steer * 6.0, bankRoll * 0.55);
    setPoseEuler(b.jbipcspine, 4.0 + boost * 4.0, 0, bankRoll * 0.25);
    setPoseEuler(b.jbipcchest, -4.0, 0, bankRoll * 0.20);
    setPoseEuler(b.jbipcupperchest, -2.0, 0, 0);
    setPoseEuler(b.jbipcneck, -fwdPitch * 0.45, steer * 8.0, -bankRoll * 0.35);
    setPoseEuler(b.jbipchead, -fwdPitch * 0.52, steer * 10.0, -bankRoll * 0.42);

    // Heroic staggered swept-back legs (L trailing long, R knee slightly tucked)
    const windFlutter = Math.sin(t * 4.6) * 3.5;
    setPoseEuler(b.jbiplupperleg, 16.0 + boost * 10.0 + windFlutter, -3.0, 5.5);
    setPoseEuler(b.jbipllowerleg, 26.0 + boost * 8.0, 0, 0);
    setPoseEuler(b.jbiplfoot, 28.0, 0, 0);

    setPoseEuler(b.jbiprupperleg, -12.0 + boost * 12.0 - windFlutter, 3.0, -5.5);
    setPoseEuler(b.jbiprlowerleg, 48.0 - boost * 6.0, 0, 0);
    setPoseEuler(b.jbiprfoot, 26.0, 0, 0);

    // Stabilizing arms swept slightly out & back (Iron-Man / jetpack thruster balance!)
    const armSweep = -18.0 - boost * 14.0;
    setPoseArm('l', 54.0 - Math.max(0, -steer) * 10.0, armSweep + windFlutter, -8.0, 26.0, -2.0, -6.0, 0.55, 10.0, -6.0);
    setPoseArm('r', 54.0 - Math.max(0, steer) * 10.0, armSweep - windFlutter, -8.0, 26.0, -2.0, -6.0, 0.55, 10.0, -6.0);
  }
}

/**
 * Developer Toolkit v2 — Layered Upper-Body Bone Mask (`aim_blaster`, `shoot_recoil`,
 * `swing_melee`, `hold_twohand`, `wave`, `aim_rifle`, `reload_mag`, `throw_item`,
 * `revive_ally`, `shield_block`, `celebrate`, `none`).
 *
 * Runs cleanly ON TOP of lower-body locomotion AND full-body poses (`crouch`,
 * `seated_kart`, `fly_jetpack`, etc.) using verified VRoid character-space arm
 * quaternions so players can run-and-gun, reload mid-crouch, throw items, or
 * celebrate with ZERO joint break!
 */
function applyActorUpperBodyLayer(THREE, state, dt) {
  const b = state.bonesByName;
  if (!b || !b.jbipcchest) return;

  const act = state.upperBodyAction || 'none';
  if (act !== 'none') {
    state.upperBodyTime += dt;
    if (state.upperBodyDuration > 0 && state.upperBodyTime >= state.upperBodyDuration) {
      const nextAct = state.upperBodyReturnAction || 'none';
      state.upperBodyAction = nextAct;
      state.upperBodyTime = 0;
      state.upperBodyDuration = 0;
      state.upperBodyReturnAction = 'none';
    }
  }

  const activeAct = state.upperBodyAction || 'none';
  const targetW = activeAct !== 'none' ? Math.max(0.0, Math.min(1.0, state.upperBodyIntensity)) : 0.0;
  if (dt > 0) {
    const blendRate = state.upperBodyBlendRate || 18.0;
    state.upperBodyWeight += (targetW - state.upperBodyWeight) * (1.0 - Math.exp(-dt * blendRate));
    if (Math.abs(targetW - state.upperBodyWeight) < 0.004) state.upperBodyWeight = targetW;
  } else {
    state.upperBodyWeight = targetW;
  }

  const uw = state.upperBodyWeight;
  if (uw < 0.004 || activeAct === 'none') return;

  const tmpQ = state._tmpQ;
  const tmpQ2 = state._tmpQ2;
  const tmpQ3 = state._tmpQ3;
  const tmpQ4 = state._tmpQ4;
  const tmpE = state._tmpE;
  const xAxis = state._xAxis;
  const yAxis = state._yAxis;
  const zAxis = state._zAxis;
  const DEG = Math.PI / 180;
  const t = state.upperBodyTime;
  const bw = safeNum(state.config.bodyWidth, 1.0, 0.82, 1.32);
  const wideOut = Math.max(0.0, Math.min(1.0, (bw - 1.0) / 0.30));

  const blendBoneRestQuat = (bone, targetLocalQ, weight) => {
    if (!bone || !bone.userData || !bone.userData.restQuat) return;
    tmpQ4.copy(bone.userData.restQuat).multiply(targetLocalQ);
    if (weight >= 0.995) bone.quaternion.copy(tmpQ4);
    else bone.quaternion.slerp(tmpQ4, weight);
  };

  const blendEulerAdditive = (bone, rx, ry, rz, weight) => {
    if (!bone) return;
    tmpE.set(rx * weight, ry * weight, rz * weight, 'XYZ');
    tmpQ.setFromEuler(tmpE);
    bone.quaternion.premultiply(tmpQ);
  };

  const layerArm = (side, downDeg, swingDeg, crossDeg, elbowDeg, shLiftDeg, shFwdDeg, handCurl, wristPitchDeg, wristYawDeg, weight) => {
    const sgn = side === 'l' ? 1 : -1;
    const shBone = side === 'l' ? b.jbiplshoulder : b.jbiprshoulder;
    const uaBone = side === 'l' ? b.jbiplupperarm : b.jbiprupperarm;
    const laBone = side === 'l' ? b.jbipllowerarm : b.jbiprlowerarm;
    const hBone = side === 'l' ? b.jbiplhand : b.jbiprhand;

    tmpE.set(0, -sgn * (shFwdDeg || 0) * DEG, sgn * (shLiftDeg || 0) * DEG, 'XYZ');
    tmpQ.setFromEuler(tmpE);
    blendBoneRestQuat(shBone, tmpQ, weight);

    const effDown = Math.max(20, downDeg - wideOut * 8.0);
    tmpQ.setFromAxisAngle(zAxis, -sgn * effDown * DEG);
    tmpQ2.setFromAxisAngle(yAxis, -sgn * crossDeg * DEG);
    tmpQ3.setFromAxisAngle(xAxis, -swingDeg * DEG);
    tmpQ3.multiply(tmpQ2).multiply(tmpQ);
    blendBoneRestQuat(uaBone, tmpQ3, weight);

    const clampedElbow = Math.max(6, Math.min(108, elbowDeg));
    tmpQ.setFromAxisAngle(yAxis, -sgn * clampedElbow * DEG);
    blendBoneRestQuat(laBone, tmpQ, weight);

    tmpE.set((wristPitchDeg || 0) * DEG, -sgn * (wristYawDeg || 4.0) * DEG, -sgn * 5.0 * DEG, 'XYZ');
    tmpQ.setFromEuler(tmpE);
    blendBoneRestQuat(hBone, tmpQ, weight);
    if (handCurl > 0.01) {
      relaxActorHandFingers(THREE, b, side, handCurl * weight, tmpQ, tmpE);
    }
  };

  if (activeAct === 'aim_blaster' || activeAct === 'shoot_recoil') {
    const kick = activeAct === 'shoot_recoil'
      ? Math.sin(Math.min(1, t / Math.max(0.08, state.upperBodyDuration || 0.22)) * Math.PI)
      : 0.0;
    const breathMicro = Math.sin(state.clock * 2.4) * 1.2;
    blendEulerAdditive(b.jbipcchest, -kick * 5.5 * DEG, 12.0 * DEG, 0, uw);
    blendEulerAdditive(b.jbipchead, kick * 2.5 * DEG, -10.0 * DEG, 0, uw);
    // Right arm aimed squarely forward (+86 deg pitch + recoil kick)
    layerArm('r', 80.0, 86.0 + kick * 18.0 + breathMicro, 6.0, 14.0 + kick * 16.0, 2.5 + kick * 4.0, 6.0, 1.15, -kick * 10.0, 4.0, uw);
    // Left arm poised athletically at guard (only lightly blended when running so stride stays natural)
    layerArm('l', 72.0, 34.0 + breathMicro * 0.6, 14.0, 80.0, 0.0, 3.0, 0.85, 0.0, 4.0, uw * 0.85);
  } else if (activeAct === 'swing_melee') {
    const dur = Math.max(0.18, state.upperBodyDuration || 0.38);
    const u = Math.min(1.0, t / dur);
    // 3-beat athletic diagonal slash: wind-up (0..0.28) -> explosive cleave (0.28..0.68) -> follow-through (0.68..1.0)
    let swingDeg, crossDeg, elbowDeg, torsoYaw;
    if (u < 0.28) {
      const k = u / 0.28;
      swingDeg = 35.0 + k * 58.0;
      crossDeg = -28.0 * k;
      elbowDeg = 76.0 - k * 14.0;
      torsoYaw = -22.0 * k;
    } else if (u < 0.68) {
      const k = (u - 0.28) / 0.40;
      const ease = 1.0 - Math.pow(1.0 - k, 3.0);
      swingDeg = 93.0 - ease * 108.0;
      crossDeg = -28.0 + ease * 72.0;
      elbowDeg = 62.0 - Math.sin(k * Math.PI) * 34.0;
      torsoYaw = -22.0 + ease * 50.0;
    } else {
      const k = (u - 0.68) / 0.32;
      swingDeg = -15.0 + k * 25.0;
      crossDeg = 44.0 - k * 24.0;
      elbowDeg = 62.0 + k * 14.0;
      torsoYaw = 28.0 * (1.0 - k);
    }
    blendEulerAdditive(b.jbipcspine, 4.0 * DEG, torsoYaw * 0.45 * DEG, 0, uw);
    blendEulerAdditive(b.jbipcchest, 5.0 * DEG, torsoYaw * 0.55 * DEG, 0, uw);
    blendEulerAdditive(b.jbipchead, -3.0 * DEG, -torsoYaw * 0.65 * DEG, 0, uw);
    layerArm('r', 66.0, swingDeg, crossDeg, elbowDeg, 5.0, torsoYaw * 0.2, 1.18, 10.0, 6.0, uw);
    layerArm('l', 68.0, -18.0 - torsoYaw * 0.4, 4.0, 74.0, -2.0, -3.0, 0.85, 0.0, 4.0, uw * 0.8);
  } else if (activeAct === 'hold_twohand') {
    const breathMicro = Math.sin(state.clock * 2.2) * 1.4;
    blendEulerAdditive(b.jbipcchest, 3.0 * DEG, 6.0 * DEG, 0, uw);
    layerArm('r', 74.0, 48.0 + breathMicro, 24.0, 78.0, 1.5, 4.5, 1.15, 4.0, 6.0, uw);
    layerArm('l', 74.0, 60.0 + breathMicro, 30.0, 64.0, 2.0, 6.0, 1.15, 4.0, 6.0, uw);
  } else if (activeAct === 'wave') {
    // Relaxed chest-height friendly Xbox-360 wave (works cleanly even while running/jumping!)
    const sway = Math.sin(t * 7.2);
    blendEulerAdditive(b.jbipcchest, -2.0 * DEG, -4.0 * DEG, -2.5 * DEG, uw);
    blendEulerAdditive(b.jbipchead, -1.5 * DEG, 4.0 * DEG, (4.5 + sway * 2.0) * DEG, uw);
    layerArm('r', 64.0, 56.0 + sway * 4.0, 4.0 - sway * 6.0, 88.0, 3.0, 2.0, 0.38, sway * 18.0, -12.0 + sway * 16.0, uw);
  } else if (activeAct === 'aim_rifle') {
    // Two-handed CoD Zombies assault rifle stance: right hand on grip/stock at chest level,
    // left arm extended forward supporting barrel/foregrip, tactical torso angle & crisp sightline!
    const breathMicro = Math.sin(state.clock * 2.2) * 0.9;
    blendEulerAdditive(b.jbipcspine, 3.5 * DEG, 8.0 * DEG, 0, uw);
    blendEulerAdditive(b.jbipcchest, 4.0 * DEG, 18.0 * DEG, 0, uw);
    if (b.jbipcupperchest) blendEulerAdditive(b.jbipcupperchest, 1.5 * DEG, 5.0 * DEG, 0, uw);
    blendEulerAdditive(b.jbipcneck, -2.0 * DEG, -10.0 * DEG, 0, uw);
    blendEulerAdditive(b.jbipchead, -2.5 * DEG, -14.0 * DEG, 2.0 * DEG, uw);
    // Right arm tucked firmly on trigger grip & shoulder stock (chest height, clears face cleanly!)
    layerArm('r', 78.0, 52.0 + breathMicro, 14.0, 46.0, 1.0, 4.0, 1.15, -4.0, 6.0, uw);
    // Left arm extended forward supporting barrel / handguard
    layerArm('l', 76.0, 78.0 + breathMicro * 0.8, 22.0, 22.0, 1.5, 8.0, 1.05, 4.0, -6.0, uw);
  } else if (activeAct === 'reload_mag') {
    // 0.75s 3-beat tactical magazine swap (drop -> fresh mag slap -> bolt rack),
    // auto-returns to aim_rifle / aim_blaster!
    const dur = Math.max(0.24, state.upperBodyDuration || 0.75);
    const u = Math.min(1.0, t / dur);
    let lSwing, lCross, lElbow, lDown, rTilt, chestPitch, chestYaw;
    if (u < 0.34) {
      // Beat 1: dip left hand to waist mag pouch while canting rifle inward
      const k = u / 0.34;
      const ease = k * k * (3.0 - 2.0 * k);
      lSwing = 78.0 - ease * 62.0;
      lCross = 22.0 - ease * 10.0;
      lElbow = 22.0 + ease * 46.0;
      lDown = 76.0 + ease * 4.0;
      rTilt = ease * 12.0;
      chestPitch = 4.0 + ease * 5.0;
      chestYaw = 18.0 - ease * 6.0;
    } else if (u < 0.70) {
      // Beat 2: drive fresh magazine briskly up into receiver with seated slap!
      const k = (u - 0.34) / 0.36;
      const ease = 1.0 - Math.pow(1.0 - k, 3.0);
      const slap = Math.sin(Math.min(1.0, Math.max(0.0, (k - 0.65) / 0.35)) * Math.PI);
      lSwing = 16.0 + ease * 54.0 + slap * 5.0;
      lCross = 12.0 + ease * 16.0;
      lElbow = 68.0 - ease * 32.0;
      lDown = 80.0 - ease * 4.0;
      rTilt = 12.0 - slap * 6.0;
      chestPitch = 9.0 - ease * 4.0 - slap * 3.0;
      chestYaw = 12.0 + ease * 5.0;
    } else {
      // Beat 3: rack charging handle & return crisply onto foregrip
      const k = (u - 0.70) / 0.30;
      const rack = Math.sin(k * Math.PI);
      lSwing = 70.0 + k * 8.0 - rack * 12.0;
      lCross = 28.0 - k * 6.0;
      lElbow = 36.0 - k * 14.0 + rack * 24.0;
      lDown = 76.0;
      rTilt = 6.0 * (1.0 - k);
      chestPitch = 5.0 - k * 1.0 - rack * 2.0;
      chestYaw = 17.0 + k * 1.0;
    }
    blendEulerAdditive(b.jbipcspine, (chestPitch * 0.45) * DEG, (chestYaw * 0.45) * DEG, 0, uw);
    blendEulerAdditive(b.jbipcchest, (chestPitch * 0.55) * DEG, (chestYaw * 0.75) * DEG, 0, uw);
    blendEulerAdditive(b.jbipchead, -2.0 * DEG, -(chestYaw * 0.70) * DEG, 2.0 * DEG, uw);
    layerArm('r', 78.0, 52.0 - rTilt * 0.4, 14.0 + rTilt * 0.5, 46.0 + rTilt * 0.5, 1.0, 4.0, 1.15, -4.0 - rTilt * 0.5, 6.0, uw);
    layerArm('l', lDown, lSwing, lCross, lElbow, 1.5, 6.0, 1.12, 4.0, -6.0, uw);
  } else if (activeAct === 'throw_item') {
    // 0.42s athletic overhand grenade/item throw: windup -> explosive whip -> follow-through
    const dur = Math.max(0.20, state.upperBodyDuration || 0.42);
    const u = Math.min(1.0, t / dur);
    let rSwing, rCross, rElbow, rDown, rCurl, torsoYaw, torsoPitch;
    if (u < 0.34) {
      const k = u / 0.34;
      const ease = k * k * (3.0 - 2.0 * k);
      rSwing = 42.0 + ease * 96.0;
      rCross = -18.0 * ease;
      rElbow = 64.0 + ease * 22.0;
      rDown = 66.0 - ease * 32.0;
      rCurl = 1.15;
      torsoYaw = -26.0 * ease;
      torsoPitch = -8.0 * ease;
    } else if (u < 0.68) {
      const k = (u - 0.34) / 0.34;
      const ease = 1.0 - Math.pow(1.0 - k, 3.0);
      rSwing = 138.0 - ease * 106.0;
      rCross = -18.0 + ease * 42.0;
      rElbow = 86.0 - ease * 68.0;
      rDown = 34.0 + ease * 36.0;
      rCurl = 1.15 - ease * 0.90;
      torsoYaw = -26.0 + ease * 52.0;
      torsoPitch = -8.0 + ease * 22.0;
    } else {
      const k = (u - 0.68) / 0.32;
      rSwing = 32.0 + k * 10.0;
      rCross = 24.0 * (1.0 - k * 0.6);
      rElbow = 18.0 + k * 34.0;
      rDown = 70.0;
      rCurl = 0.25 + k * 0.55;
      torsoYaw = 26.0 * (1.0 - k);
      torsoPitch = 14.0 * (1.0 - k);
    }
    blendEulerAdditive(b.jbipcspine, (torsoPitch * 0.45) * DEG, (torsoYaw * 0.45) * DEG, 0, uw);
    blendEulerAdditive(b.jbipcchest, (torsoPitch * 0.55) * DEG, (torsoYaw * 0.55) * DEG, 0, uw);
    blendEulerAdditive(b.jbipchead, (-torsoPitch * 0.45) * DEG, (-torsoYaw * 0.65) * DEG, 0, uw);
    layerArm('r', rDown, rSwing, rCross, rElbow, 4.0, torsoYaw * 0.25, rCurl, -8.0, 4.0, uw);
    layerArm('l', 68.0, 62.0 - torsoYaw * 0.5, 10.0, 42.0, 2.0, 4.0, 0.55, 0.0, 4.0, uw * 0.85);
  } else if (activeAct === 'revive_ally') {
    // Focused hands-forward teammate revive (layers cleanly over 'crouch' or 'stand'!)
    const pulse = Math.sin(t * 5.2);
    blendEulerAdditive(b.jbipcspine, 8.0 * DEG, 0, 0, uw);
    blendEulerAdditive(b.jbipcchest, 10.0 * DEG, 0, 0, uw);
    blendEulerAdditive(b.jbipcneck, 6.0 * DEG, 0, 0, uw);
    blendEulerAdditive(b.jbipchead, 10.0 * DEG, 0, 0, uw);
    layerArm('l', 68.0, 56.0 + pulse * 3.5, 18.0, 34.0 - pulse * 5.0, 0.0, 7.0, 0.22, -20.0, 6.0, uw);
    layerArm('r', 68.0, 56.0 - pulse * 3.5, 18.0, 34.0 + pulse * 5.0, 0.0, 7.0, 0.22, -20.0, 6.0, uw);
  } else if (activeAct === 'shield_block') {
    // Defensive raised forearms guarding chest/face with tucked chin
    const brace = Math.sin(state.clock * 3.0) * 1.2;
    blendEulerAdditive(b.jbipcspine, 5.0 * DEG, 6.0 * DEG, 0, uw);
    blendEulerAdditive(b.jbipcchest, 7.0 * DEG, 10.0 * DEG, 0, uw);
    blendEulerAdditive(b.jbipchead, 5.0 * DEG, -10.0 * DEG, 0, uw);
    layerArm('l', 60.0, 70.0 + brace, 38.0, 96.0, 4.0, 8.0, 1.15, -6.0, 12.0, uw);
    layerArm('r', 62.0, 64.0 + brace, 34.0, 98.0, 3.0, 6.0, 1.15, -6.0, 12.0, uw);
  } else if (activeAct === 'celebrate') {
    // Double fist-pump victory bounce!
    const bounce = Math.sin(t * 8.4);
    const bounceAlt = Math.sin(t * 8.4 + 0.55);
    blendEulerAdditive(b.jbipcspine, (-3.5 + bounce * 2.5) * DEG, 0, (bounce * 3.0) * DEG, uw);
    blendEulerAdditive(b.jbipcchest, (-5.5 + bounce * 3.0) * DEG, 0, (bounce * 3.5) * DEG, uw);
    blendEulerAdditive(b.jbipchead, (-4.0 - bounce * 3.5) * DEG, 0, (-bounce * 3.5) * DEG, uw);
    layerArm('l', 28.0, 124.0 + bounce * 20.0, -8.0, 46.0 - bounce * 18.0, 10.0 + bounce * 4.0, 2.0, 1.20, 0.0, 6.0, uw);
    layerArm('r', 28.0, 124.0 + bounceAlt * 20.0, -8.0, 46.0 - bounceAlt * 18.0, 10.0 + bounceAlt * 4.0, 2.0, 1.20, 0.0, 6.0, uw);
  }
}

function applyActorBodyShape(THREE, state) {
  const b = state.bonesByName;
  if (!b || !b.jbipchips) return;
  const hips = b.jbipchips;
  const h = safeNum(state.config.bodyHeight, 1.0, 0.85, 1.15);
  const w = safeNum(state.config.bodyWidth, 1.0, 0.82, 1.32);
  const isDefault = Math.abs(h - 1.0) < 0.0005 && Math.abs(w - 1.0) < 0.0005;

  if (isDefault) {
    const names = [
      'jbipchips', 'jbipcspine', 'jbipcchest', 'jbipcneck', 'jbipchead',
      'jbiprupperleg', 'jbiplupperleg', 'jbiprfoot', 'jbiplfoot',
      'jbiprshoulder', 'jbiplshoulder', 'jbiprupperarm', 'jbiplupperarm',
      'jbiprlowerarm', 'jbipllowerarm', 'jbiprhand', 'jbiplhand'
    ];
    for (let i = 0; i < names.length; i++) {
      if (b[names[i]]) b[names[i]].scale.set(1, 1, 1);
    }
    return;
  }

  const isFem = state.config.gender === 'female';
  const dh = h - 1.0;
  const dw = w - 1.0;
  const tallFrac = Math.max(0.0, dh / 0.15);
  const shortFrac = Math.max(0.0, -dh / 0.15);
  const slimFrac = Math.max(0.0, -dw / 0.18);
  const wideFrac = Math.max(0.0, dw / 0.32);

  const dwEff = dw < 0.0
    ? dw * (1.0 - 0.16 * tallFrac)
    : dw * (1.0 - 0.18 * wideFrac) * (1.0 - 0.14 * shortFrac);

  const legH = 1.0 + (dh >= 0.0 ? dh * 0.86 : dh * 0.90);
  const spineH = 1.0 + (dh >= 0.0 ? dh * 0.78 : dh * 0.70);

  const hipW = 1.0 + dwEff * (isFem ? 0.70 : 0.66);
  const hipZ = 1.0 + dwEff * 0.66;
  const waistMulX = dwEff < 0.0 ? (1.0 + dwEff * (isFem ? 0.20 : 0.15)) : (1.0 + dwEff * (isFem ? 0.11 : 0.14));
  const waistMulZ = dwEff < 0.0 ? (1.0 + dwEff * 0.16) : (1.0 + dwEff * 0.18);
  const chestMulX = dwEff < 0.0
    ? (1.0 + (-dwEff) * (isFem ? 0.16 : 0.18))
    : (1.0 + dwEff * (isFem ? -0.05 : 0.01) - shortFrac * wideFrac * 0.03);
  const chestMulZ = dwEff < 0.0 ? (1.0 + (-dwEff) * 0.10) : (1.0 - dwEff * 0.24);

  const tX = hipW * waistMulX * chestMulX;
  const tY = spineH;
  const tZ = hipZ * waistMulZ * chestMulZ;

  const legW = 1.0 + dwEff * (dwEff < 0.0 ? 0.54 : 0.62) + tallFrac * slimFrac * 0.03;
  const footW = 1.0 + dwEff * 0.18;
  const armLen = 1.0 + (dh >= 0.0 ? dh * 0.62 : dh * 0.58);
  const armGirth = 1.0 + dwEff * (dwEff < 0.0 ? 0.48 : 0.54);
  const lowerTaper = 1.0 / (1.0 + Math.max(0.0, dwEff) * 0.14);
  const wristGirth = armGirth * lowerTaper;
  const neckW = 1.0 + dwEff * 0.24;
  const headS = 1.0 + dh * 0.06 + dwEff * (dwEff >= 0.0 ? 0.11 : 0.06);

  const legSpan = (state.legSpan && state.legSpan > 1.5) ? state.legSpan : (isFem ? 3.3009 : 3.6294);
  hips.position.y += (legH - 1.0) * legSpan;
  hips.scale.set(hipW, 1.0, hipZ);

  if (b.jbiprupperleg) b.jbiprupperleg.scale.set(legW / hipW, legH, legW / hipZ);
  if (b.jbiplupperleg) b.jbiplupperleg.scale.set(legW / hipW, legH, legW / hipZ);
  if (b.jbiprfoot) b.jbiprfoot.scale.set(footW / legW, 1.0 / legH, footW / legW);
  if (b.jbiplfoot) b.jbiplfoot.scale.set(footW / legW, 1.0 / legH, footW / legW);

  if (b.jbipcspine) b.jbipcspine.scale.set(waistMulX, spineH, waistMulZ);
  if (b.jbipcchest) b.jbipcchest.scale.set(chestMulX, 1.0, chestMulZ);

  const shX = Math.pow(1.0 / tX, 0.55);
  const shY = Math.pow(1.0 / tY, 0.55);
  const shZ = Math.pow(1.0 / tZ, 0.55);
  const uaRemX = (1.0 / tX) / shX;
  const uaRemY = (1.0 / tY) / shY;
  const uaRemZ = (1.0 / tZ) / shZ;
  if (b.jbiprshoulder) b.jbiprshoulder.scale.set(shX, shY, shZ);
  if (b.jbiplshoulder) b.jbiplshoulder.scale.set(shX, shY, shZ);
  if (b.jbiprupperarm) b.jbiprupperarm.scale.set(armLen * uaRemX, armGirth * uaRemY, armGirth * uaRemZ);
  if (b.jbiplupperarm) b.jbiplupperarm.scale.set(armLen * uaRemX, armGirth * uaRemY, armGirth * uaRemZ);
  if (b.jbiprlowerarm) b.jbiprlowerarm.scale.set(1.0, lowerTaper, lowerTaper);
  if (b.jbipllowerarm) b.jbipllowerarm.scale.set(1.0, lowerTaper, lowerTaper);
  if (b.jbiprhand) b.jbiprhand.scale.set(1.0 / (armLen * uaRemX), 1.0 / (wristGirth * uaRemY), 1.0 / (wristGirth * uaRemZ));
  if (b.jbiplhand) b.jbiplhand.scale.set(1.0 / (armLen * uaRemX), 1.0 / (wristGirth * uaRemY), 1.0 / (wristGirth * uaRemZ));

  if (w > 1.06) {
    const abdRad = Math.min(1.0, (w - 1.06) / 0.26) * (4.0 * Math.PI / 180.0);
    const qL = state._tmpQ.setFromAxisAngle(state._zAxis, abdRad);
    if (b.jbiplupperarm) b.jbiplupperarm.quaternion.premultiply(qL);
    if (b.jbiprupperarm && state.activeAction !== 'wave' && state.activeAction !== 'celebrate') {
      const qR = state._tmpQ2.setFromAxisAngle(state._zAxis, -abdRad);
      b.jbiprupperarm.quaternion.premultiply(qR);
    }
  }

  if (b.jbipcneck) b.jbipcneck.scale.set(neckW / tX, 1.0 / tY, neckW / tZ);
  if (b.jbipchead) b.jbipchead.scale.set(headS / neckW, headS, headS / neckW);
}

// ---------------------------------------------------------------------------
// 7. Public API #1 — `createSlopAvatarActor(THREE, avatarConfig, opts)`
// ---------------------------------------------------------------------------

/**
 * Loads, rigs, shades, and normalizes a live 1:1 V9.1 Slop 3D Avatar actor
 * ready to drop into ANY Three.js scene or custom game loop.
 */
export async function createSlopAvatarActor(THREE, avatarConfig, opts = {}) {
  if (!THREE || !THREE.Group) {
    throw new Error('SlopAvatarSDK: Peer `THREE` instance is required.');
  }

  const root = new THREE.Group();
  root.name = opts.name || 'slop_avatar_actor';
  const modelRoot = new THREE.Group();
  modelRoot.name = 'slop_avatar_model';
  root.add(modelRoot);

  const weights = Object.create(null);
  for (let i = 0; i < SLOP_AVATAR_EXPRESSIONS.length; i++) {
    weights[SLOP_AVATAR_EXPRESSIONS[i]] = SLOP_AVATAR_EXPRESSIONS[i] === 'chill' ? 1.0 : 0.0;
  }

  const state = {
    config: normalizeAvatarConfig(avatarConfig),
    opts,
    root,
    modelRoot,
    slots: Object.create(null),
    slotUrls: Object.create(null),
    bonesByName: Object.create(null),
    allBones: [],
    headBone: null,
    headAnchor: null,
    rightHandBone: null,
    rightHandAnchor: null,
    boneSockets: Object.create(null),
    attachedProps: Object.create(null),
    activePose: 'stand',
    lastNonStandPose: 'stand',
    poseWeight: 0.0,
    poseTime: 0.0,
    poseBlendRate: 14.0,
    poseParams: {
      steer: 0.0,
      boost: 0.0,
      drift: 0.0,
      climbSpeed: 1.0,
      swimSpeed: 1.0,
      pitch: 0.0,
      roll: 0.0,
      seatDrop: null,
      intensity: 1.0
    },
    poseParamsCur: {
      steer: 0.0,
      boost: 0.0,
      drift: 0.0,
      climbSpeed: 1.0,
      swimSpeed: 1.0,
      pitch: 0.0,
      roll: 0.0,
      intensity: 1.0
    },
    upperBodyAction: 'none',
    upperBodyWeight: 0.0,
    upperBodyTime: 0.0,
    upperBodyDuration: 0.0,
    upperBodyIntensity: 1.0,
    upperBodyBlendRate: 18.0,
    upperBodyReturnAction: 'none',
    morphMeshes: [],
    eyesOpenNodes: [],
    eyesBlinkNodes: [],
    faceLocalBox: null,
    mixer: null,
    actions: Object.create(null),
    currentClipAction: null,
    activeAction: 'idle',
    activeExpression: 'chill',
    exprCurWeights: weights,
    blinkWeight: 0,
    nextBlinkAt: 2.0 + Math.random() * 2.2,
    blinkStartAt: -1,
    blinkDuration: 0.14,
    blinkFollowUp: false,
    isBlinking: false,
    legSpan: 0,
    isFullBody: false,
    hasAnimations: false,
    baseHeight: opts.targetHeight || 2.02,
    headHeight: 0.38,
    worldFullBox: null,
    worldHeadBox: null,
    clock: 0,
    idleLifeBlend: 1.0,
    fitCheckTimer: 0.0,
    locomotionWeight: 0.0,
    locoPhase: 0.0,
    locoGaitBlend: 1.0,
    hasPrevLocoPose: false,
    airPhase: 0.0,
    landTimer: 0.0,
    moveSpeedNormalized: 0.72,
    turnRate: 0.0,
    accelSurge: 0.0,
    disposed: false,
    _syncSeq: 0,
    _tmpQ: new THREE.Quaternion(),
    _tmpQ2: new THREE.Quaternion(),
    _tmpQ3: new THREE.Quaternion(),
    _tmpQ4: new THREE.Quaternion(),
    _tmpE: new THREE.Euler(0, 0, 0, 'XYZ'),
    _xAxis: new THREE.Vector3(1, 0, 0),
    _yAxis: new THREE.Vector3(0, 1, 0),
    _zAxis: new THREE.Vector3(0, 0, 1)
  };

  function rebindSkinnedOutfitToBase(outfitRoot) {
    const metaList = outfitRoot.userData && outfitRoot.userData.skinnedMeshMeta;
    if (!Array.isArray(metaList) || metaList.length === 0) return;
    const baseBones = state.bonesByName;
    let fallbackBone = baseBones.jbipchips || baseBones.hips || baseBones.jbipcspine || state.headBone;
    if (!fallbackBone) {
      const bKeys = Object.keys(baseBones);
      if (bKeys.length > 0) fallbackBone = baseBones[bKeys[0]];
    }
    if (!fallbackBone) return;

    const reboundMap = new Map();
    for (let i = 0; i < metaList.length; i++) {
      const meta = metaList[i];
      const jNames = meta.jointNames || [];
      const newBones = jNames.map((n) => baseBones[n] || fallbackBone);
      const newSkel = new THREE.Skeleton(newBones, meta.boneInverses);
      meta.mesh.bind(newSkel, meta.mesh.bindMatrix);
      meta.mesh.frustumCulled = false;
      reboundMap.set(meta.mesh, newSkel);
    }
    outfitRoot.traverse((node) => {
      if (node.isSkinnedMesh && node.userData && node.userData.isOutline && node.userData.sourceMesh) {
        const sk = reboundMap.get(node.userData.sourceMesh);
        if (sk) {
          node.bind(sk, node.userData.sourceMesh.bindMatrix);
          node.frustumCulled = false;
        }
      }
    });
  }

  function shouldAttachToHead(slotName, group) {
    if (!state.headAnchor) return false;
    if (slotName !== 'hair' && slotName !== 'gear' && slotName !== 'crown') return false;
    if (group.userData && group.userData.attachBone) {
      const ab = normName(group.userData.attachBone);
      if (ab === 'jbipchead' || ab === 'head') return true;
    }
    if (slotName === 'crown') return true;
    const sb = new THREE.Box3().setFromObject(group);
    return !sb.isEmpty() && sb.max.y < 2.4 && sb.min.y > -2.4;
  }

  function applyCrownTransform() {
    const crownObj = state.slots.crown;
    if (!crownObj) return;
    crownObj.position.set(0, 0, 0);
    crownObj.rotation.set(0, 0, 0);
    crownObj.scale.set(1, 1, 1);

    const cfg = state.config;
    const gKey = `${cfg.hairId}_${cfg.gender}`;
    const xf = cfg.crownTransform
      || SLOP_AVATAR_CROWN_TRANSFORMS[gKey]
      || SLOP_AVATAR_CROWN_TRANSFORMS[cfg.hairId]
      || SLOP_AVATAR_CROWN_TRANSFORMS[`default_${cfg.gender}`]
      || SLOP_AVATAR_CROWN_TRANSFORMS.default;
    if (!xf) return;

    if (Array.isArray(xf.pos) && xf.pos.length === 3) {
      crownObj.position.set(
        safeNum(xf.pos[0], 0, -2.5, 2.5),
        safeNum(xf.pos[1], 0, -2.5, 8.5),
        safeNum(xf.pos[2], 0, -2.5, 2.5)
      );
    }
    if (Array.isArray(xf.rot_deg) && xf.rot_deg.length === 3) {
      const d2r = Math.PI / 180;
      crownObj.rotation.set(
        safeNum(xf.rot_deg[0] * d2r, 0, -3.15, 3.15),
        safeNum(xf.rot_deg[1] * d2r, 0, -3.15, 3.15),
        safeNum(xf.rot_deg[2] * d2r, 0, -3.15, 3.15)
      );
    } else if (Array.isArray(xf.rot) && xf.rot.length === 3) {
      crownObj.rotation.set(
        safeNum(xf.rot[0], 0, -3.15, 3.15),
        safeNum(xf.rot[1], 0, -3.15, 3.15),
        safeNum(xf.rot[2], 0, -3.15, 3.15)
      );
    }
    if (Array.isArray(xf.scale) && xf.scale.length === 3) {
      crownObj.scale.set(
        safeNum(xf.scale[0], 1, 0.4, 2.0),
        safeNum(xf.scale[1], 1, 0.4, 2.0),
        safeNum(xf.scale[2], 1, 0.4, 2.0)
      );
    } else if (typeof xf.scale === 'number') {
      crownObj.scale.setScalar(safeNum(xf.scale, 1, 0.4, 2.0));
    }
  }

  function applyMorphWeights() {
    if (state.morphMeshes.length > 0) {
      for (let i = 0; i < state.morphMeshes.length; i++) {
        const mesh = state.morphMeshes[i];
        const dict = mesh.morphTargetDictionary;
        const inf = mesh.morphTargetInfluences;
        for (let z = 0; z < inf.length; z++) inf[z] = 0;

        const fierceW = state.exprCurWeights.fierce || 0;
        const zenW = state.exprCurWeights.zen || 0;
        const hasDirectFierce = findMorphIdx(dict, ['expr_fierce', 'fierce']) >= 0;
        const hasDirectZen = findMorphIdx(dict, ['expr_zen', 'zen']) >= 0;

        for (let e = 0; e < SLOP_AVATAR_EXPRESSIONS.length; e++) {
          const ek = SLOP_AVATAR_EXPRESSIONS[e];
          let w = state.exprCurWeights[ek] || 0;
          // Composite 3D facial morph synthesis for V9.3 `fierce` & `zen` (100% 1:1 with avatar_3d_stage.html #1103!)
          if (!hasDirectFierce && fierceW > 0.001) {
            if (ek === 'cool') w = Math.min(1.0, w + fierceW * 0.85);
            else if (ek === 'smirk') w = Math.min(1.0, w + fierceW * 0.58);
            else if (ek === 'hype') w = Math.min(1.0, w + fierceW * 0.14);
          }
          if (!hasDirectZen && zenW > 0.001) {
            if (ek === 'happy') w = Math.min(1.0, Math.max(w, zenW * 0.36));
            else if (ek === 'chill') w = Math.min(1.0, Math.max(w, zenW * 0.64));
          }
          if (w < 0.001) continue;
          const idx = findMorphIdx(dict, [`expr_${ek}`, ek]);
          if (idx >= 0) {
            inf[idx] = (ek === 'happy' && state.blinkWeight > 0.1 && zenW < 0.5)
              ? w * (1.0 - state.blinkWeight * 0.45)
              : w;
          }
        }
        const blinkIdx = findMorphIdx(dict, ['blink', 'Fcl_EYE_Close', 'fcleyeclose']);
        if (blinkIdx >= 0) {
          const zenBlink = (!hasDirectZen && zenW > 0.001) ? (zenW * 0.88) : 0.0;
          inf[blinkIdx] = Math.max(state.blinkWeight, zenBlink);
        }
      }
      return;
    }
    const bOn = state.blinkWeight > 0.5;
    for (let o = 0; o < state.eyesOpenNodes.length; o++) state.eyesOpenNodes[o].visible = !bOn;
    for (let b = 0; b < state.eyesBlinkNodes.length; b++) state.eyesBlinkNodes[b].visible = bOn;
  }

  function applyAppearance() {
    const cfg = state.config;
    const sp = resolveSkinPal(cfg);
    const hp = resolveHairPal(cfg);
    const jp = resolveJacketPal(cfg);
    const ep = resolveEyePal(cfg);
    const eyeGlowOn = cfg.eyeGlow === true;
    const isFem = cfg.gender === 'female';
    state.activeExpression = cfg.expression;

    const bCenter = new THREE.Vector3(0.19, 0.325, 0.36);
    const bScale = new THREE.Vector3(0.125, 0.075, 0.16);
    const mBounds = new THREE.Vector4(0.24, 0.06, 0.28, 0.14);
    let faceHRef = 1.06;
    if (state.faceLocalBox && !state.faceLocalBox.isEmpty()) {
      const fs = new THREE.Vector3();
      state.faceLocalBox.getSize(fs);
      faceHRef = Math.max(fs.y, 0.15);
      bCenter.set(fs.x * 0.23, state.faceLocalBox.min.y + faceHRef * 0.34, state.faceLocalBox.max.z - fs.z * 0.15);
      bScale.set(fs.x * 0.15, faceHRef * 0.072, fs.z * 0.22);
      mBounds.set(
        fs.x * 0.24,
        state.faceLocalBox.min.y + faceHRef * 0.08,
        state.faceLocalBox.min.y + faceHRef * 0.29,
        state.faceLocalBox.max.z - fs.z * 0.32
      );
    }

    if (state.slots.base) {
      state.slots.base.traverse((node) => {
        if (!node.isMesh || !node.material) return;
        const ud = node.userData || {};
        const mat = node.material;
        if (ud.isOutline) {
          mat.color.copy(hexColor(THREE, sp.ink));
          return;
        }
        const u = mat.userData && mat.userData.celUniforms;
        if (u && (ud.role === 'face_skin' || ud.role === 'body_skin')) {
          u.uDeep.value.copy(hexColor(THREE, sp.ao));
          u.uShd.value.copy(hexColor(THREE, sp.shd));
          u.uTerm.value.copy(hexColor(THREE, sp.term));
          u.uLit.value.copy(hexColor(THREE, sp.lit));
          u.uHi.value.copy(hexColor(THREE, sp.hi));
          u.uFill.value.copy(hexColor(THREE, sp.fill));
          u.uRim.value.copy(hexColor(THREE, sp.rim));
          u.uBlush.value.copy(hexColor(THREE, sp.blush));
          u.uBlushCenter.value.copy(bCenter);
          u.uBlushScale.value.copy(bScale);
          u.uBlushAmt.value = sp.blushAmt !== undefined ? sp.blushAmt : (isFem ? 0.13 : 0.085);
          if (u.uRimStr) u.uRimStr.value = sp.rimStr !== undefined ? sp.rimStr : 0.42;
          if (u.uSkinMetal) u.uSkinMetal.value = sp.skinMetal || 0.0;
          if (u.uSkinRimOmni) u.uSkinRimOmni.value = sp.rimOmni || 0.0;
          if (u.uSkinRim2) u.uSkinRim2.value.copy(hexColor(THREE, sp.rim2 || sp.rim));
          if (u.uDetailGamma) u.uDetailGamma.value = sp.detailGamma || 1.06;
          if (u.uMouthBounds) u.uMouthBounds.value.copy(mBounds);
          return;
        }
        const mu = mat.userData && mat.userData.mouthUniforms;
        if (mu) {
          mu.uTeeth.value.copy(hexColor(THREE, sp.teeth || '#FDFBF9'));
          mu.uTongue.value.copy(hexColor(THREE, sp.tongue || '#D26678'));
          mu.uCavity.value.copy(hexColor(THREE, sp.cavity || '#682134'));
          return;
        }
        const iu = mat.userData && mat.userData.irisUniforms;
        if (iu) {
          const isVoidSkin = Boolean(sp.isVoid);
          const isFierce = state.activeExpression === 'fierce';
          iu.uPupil.value.copy(hexColor(THREE, ep.pupil));
          iu.uDark.value.copy(hexColor(THREE, ep.dark));
          iu.uMid.value.copy(hexColor(THREE, ep.mid));
          iu.uBright.value.copy(hexColor(THREE, (eyeGlowOn || isVoidSkin) ? ep.glow : ep.bright));
          iu.uBoost.value = eyeGlowOn ? 1.38 : (isVoidSkin ? 1.34 : (isFierce ? 1.20 : 1.08));
          return;
        }
        const eu = mat.userData && mat.userData.eyelineUniforms;
        if (eu) {
          eu.uLash.value.copy(hexColor(THREE, sp.isVoid ? '#64D8FF' : '#1C1E2E'));
          eu.uCrease.value.copy(hexColor(THREE, sp.crease));
          return;
        }
        const bu = mat.userData && mat.userData.browUniforms;
        if (bu) bu.uBrow.value.copy(hexColor(THREE, sp.isVoid ? '#7EC8FF' : hp.brow));
      });
    }

    if (state.slots.hair) {
      const hBox = new THREE.Box3();
      state.slots.hair.traverse((n) => {
        if (n.isMesh && !(n.userData && n.userData.isOutline) && n.geometry && n.geometry.boundingBox) {
          hBox.union(n.geometry.boundingBox);
        }
      });
      const haloY = !hBox.isEmpty()
        ? (hBox.max.y - faceHRef * (isFem ? 0.25 : 0.22))
        : (isFem ? 0.76 : 0.80);
      state.slots.hair.traverse((node) => {
        if (!node.isMesh || !node.material) return;
        const ud = node.userData || {};
        const mat = node.material;
        if (ud.isOutline) {
          if (ud.outlineRole === 'hair') mat.color.copy(hexColor(THREE, hp.ink));
          return;
        }
        const u = mat.userData && mat.userData.celUniforms;
        if (u && ud.role === 'hair') {
          u.uDeep.value.copy(hexColor(THREE, hp.deep));
          u.uShd.value.copy(hexColor(THREE, hp.shd));
          u.uLit.value.copy(hexColor(THREE, hp.lit));
          u.uHi.value.copy(hexColor(THREE, hp.hi));
          u.uHalo.value.copy(hexColor(THREE, hp.halo));
          u.uHalo2.value.copy(hexColor(THREE, hp.halo2));
          u.uFill.value.copy(hexColor(THREE, hp.halo2));
          u.uRim.value.copy(hexColor(THREE, hp.rim));
          u.uHaloY.value = haloY;
          u.uRimStr.value = hp.dark ? 0.72 : 0.54;
        }
      });
    }

    if (state.slots.jacket) {
      state.slots.jacket.traverse((node) => {
        if (!node.isMesh || !node.material) return;
        const ud = node.userData || {};
        const mat = node.material;
        if (ud.isOutline) {
          if (ud.outlineRole === 'jacket' || ud.outlineRole === 'jacket_detail') {
            mat.color.copy(hexColor(THREE, jp.ink));
          }
          return;
        }
        const u = mat.userData && mat.userData.celUniforms;
        if (u && ud.role === 'jacket_main') {
          u.uDeep.value.copy(hexColor(THREE, jp.deep));
          u.uShd.value.copy(hexColor(THREE, jp.shd));
          u.uLit.value.copy(hexColor(THREE, jp.lit));
          u.uHi.value.copy(hexColor(THREE, jp.hi));
          u.uFill.value.copy(hexColor(THREE, jp.fill));
          u.uRim.value.copy(hexColor(THREE, jp.rim));
        }
      });
    }

    applyMorphWeights();
  }

  function setupRig() {
    state.morphMeshes = [];
    state.eyesOpenNodes = [];
    state.eyesBlinkNodes = [];
    state.bonesByName = Object.create(null);
    state.allBones = [];
    state.headBone = null;
    state.rightHandBone = null;
    state.faceLocalBox = null;
    state.legSpan = 0;
    if (state.mixer) {
      state.mixer.stopAllAction();
      state.mixer = null;
    }
    state.actions = Object.create(null);
    state.currentClipAction = null;
    state.hasAnimations = false;

    const base = state.slots.base;
    if (!base) return;

    const faceBox = new THREE.Box3();
    base.traverse((node) => {
      if (node.isMesh && !(node.userData && node.userData.isOutline)) {
        if (node.morphTargetDictionary && node.morphTargetInfluences) state.morphMeshes.push(node);
        if (node.userData && node.userData.role === 'face_skin' && node.geometry && node.geometry.boundingBox) {
          faceBox.union(node.geometry.boundingBox);
        }
      }
      const n = normName(node.name);
      if (n.startsWith('eyesopen') || n.startsWith('eyeopen')) state.eyesOpenNodes.push(node);
      else if (n.startsWith('eyesblink') || n.startsWith('eyeblink')) state.eyesBlinkNodes.push(node);
    });
    if (!faceBox.isEmpty()) state.faceLocalBox = faceBox;

    if (base.userData && base.userData.bonesByName) {
      state.bonesByName = base.userData.bonesByName;
      state.headBone = base.userData.headBone || null;
      state.rightHandBone = base.userData.rightHandBone || null;

      // Snapshot exact bind-pose rest transforms for EVERY bone so additive
      // post-mixer sway & procedural locomotion never accumulate drift!
      const seen = new Set();
      Object.values(state.bonesByName).forEach((bone) => {
        if (!bone || seen.has(bone)) return;
        seen.add(bone);
        bone.userData = bone.userData || {};
        bone.userData.restPos = bone.position.clone();
        bone.userData.restQuat = bone.quaternion.clone();
        bone.userData.preAddPos = bone.position.clone();
        bone.userData.preAddQuat = bone.quaternion.clone();
        state.allBones.push(bone);
      });
      state.hasPreAdditiveSnapshot = false;

      const ul = state.bonesByName.jbiprupperleg || state.bonesByName.jbiplupperleg;
      const ft = state.bonesByName.jbiprfoot || state.bonesByName.jbiplfoot;
      if (ul && ft) {
        base.updateMatrixWorld(true);
        const ulPos = new THREE.Vector3();
        const ftPos = new THREE.Vector3();
        ul.getWorldPosition(ulPos);
        ft.getWorldPosition(ftPos);
        const baseScaleY = Math.abs(base.matrixWorld.elements[5]) || 1.0;
        const span = Math.abs(ulPos.y - ftPos.y) / baseScaleY;
        if (Number.isFinite(span) && span > 1.5 && span < 6.0) state.legSpan = span;
      }
    }

    if (state.headBone) {
      if (!state.headAnchor) {
        state.headAnchor = new THREE.Group();
        state.headAnchor.name = 'head_attachment_anchor';
      }
      if (state.headAnchor.parent !== state.headBone) state.headBone.add(state.headAnchor);
    } else {
      state.headAnchor = null;
    }

    if (state.rightHandBone) {
      if (!state.rightHandAnchor) {
        state.rightHandAnchor = new THREE.Group();
        state.rightHandAnchor.name = 'right_hand_crown_socket';
      }
      if (state.rightHandAnchor.parent !== state.rightHandBone) state.rightHandBone.add(state.rightHandAnchor);
    } else {
      state.rightHandAnchor = null;
    }

    // Sync Developer Toolkit v1 bone sockets ('rightHand' | 'leftHand' | 'head' | 'back' | 'chest')
    // Automatically re-parents any attached props when base GLB loads or hot-swaps!
    const b = state.bonesByName;
    const socketSpecs = {
      rightHand: { bone: state.rightHandBone || b.jbiprhand || null, pos: [0, 0, 0], existing: state.rightHandAnchor },
      leftHand:  { bone: b.jbiplhand || null, pos: [0, 0, 0] },
      head:      { bone: state.headBone || b.jbipchead || null, pos: [0, 0, 0], existing: state.headAnchor },
      back:      { bone: b.jbipcchest || b.jbipcspine || null, pos: [0, 0.25, -0.58] },
      chest:     { bone: b.jbipcchest || b.jbipcspine || null, pos: [0, 0.22, 0.52] }
    };
    for (let si = 0; si < SLOP_AVATAR_BONE_SOCKETS.length; si++) {
      const slotKey = SLOP_AVATAR_BONE_SOCKETS[si];
      const spec = socketSpecs[slotKey];
      let sock = state.boneSockets[slotKey];
      if (!sock) {
        sock = spec.existing || new THREE.Group();
        if (!spec.existing) sock.name = `slop_socket_${slotKey}`;
        state.boneSockets[slotKey] = sock;
      }
      if (spec.bone) {
        if (!spec.existing) sock.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
        if (sock.parent !== spec.bone) spec.bone.add(sock);
      } else if (sock.parent !== modelRoot) {
        modelRoot.add(sock);
      }
    }

    const clips = base.userData && base.userData.animations;
    if (Array.isArray(clips) && clips.length > 0 && THREE.AnimationMixer) {
      state.mixer = new THREE.AnimationMixer(base);
      for (let i = 0; i < clips.length; i++) {
        const cKey = resolveAnimClipKey(clips[i].name);
        if (!cKey || !ALLOWED_ANIM_SET.has(cKey)) continue;
        const act = state.mixer.clipAction(clips[i]);
        if (LOOPING_CLIP_SET.has(cKey)) {
          act.setLoop(THREE.LoopRepeat, Infinity);
          act.clampWhenFinished = false;
        } else {
          act.setLoop(THREE.LoopOnce, 1);
          act.clampWhenFinished = true;
        }
        state.actions[cKey] = act;
        state.hasAnimations = true;
      }
      state.mixer.addEventListener('finished', (ev) => {
        if (!ev || !ev.action) return;
        const returnAct = state.actions.idle;
        if (returnAct && ev.action !== returnAct && state.currentClipAction === ev.action && !PROCEDURAL_LOCOMOTION_SET.has(state.activeAction)) {
          Object.values(state.actions).forEach((other) => {
            if (other && other !== ev.action && other !== returnAct) other.stop();
          });
          ev.action.enabled = true;
          ev.action.paused = false;
          if (typeof ev.action.stopFading === 'function') ev.action.stopFading();
          ev.action.setEffectiveWeight(1.0);
          returnAct.enabled = true;
          returnAct.paused = false;
          if (typeof returnAct.stopFading === 'function') returnAct.stopFading();
          returnAct.reset().setEffectiveTimeScale(1.0).setEffectiveWeight(1.0).play();
          returnAct.crossFadeFrom(ev.action, 0.28, false);
          state.currentClipAction = returnAct;
          state.activeAction = 'idle';
        }
      });
      if (state.actions.idle) {
        state.actions.idle.enabled = true;
        state.actions.idle.reset().play();
        state.currentClipAction = state.actions.idle;
        state.activeAction = 'idle';
        state.mixer.update(0);
      }
    }
  }

  function normalizeScale() {
    if (!state.slots.base) return;
    modelRoot.position.set(0, 0, 0);
    modelRoot.rotation.set(0, 0, 0);
    modelRoot.scale.setScalar(1);
    modelRoot.updateMatrixWorld(true);

    const baseBox = new THREE.Box3().setFromObject(state.slots.base);
    if (baseBox.isEmpty()) return;

    const headBox = new THREE.Box3();
    state.slots.base.traverse((node) => {
      if (!node.isMesh || (node.userData && node.userData.isOutline)) return;
      const role = node.userData && node.userData.role;
      const n = normName(node.name);
      if (role === 'face_skin' || n.includes('face') || n.startsWith('head')) {
        headBox.expandByObject(node);
      }
    });
    if (headBox.isEmpty()) {
      headBox.copy(baseBox);
      headBox.min.y = baseBox.min.y + (baseBox.max.y - baseBox.min.y) * 0.78;
    }

    const baseSize = new THREE.Vector3();
    baseBox.getSize(baseSize);
    const headSize = new THREE.Vector3();
    headBox.getSize(headSize);
    const rawHeadH = Math.max(headSize.y, 0.25);
    state.isFullBody = Boolean(state.slots.base.userData && state.slots.base.userData.hasSkeleton && baseSize.y > rawHeadH * 2.6);

    const fullBox = baseBox.clone();
    const slotNames = ['hair', 'jacket', 'gear', 'crown'];
    for (let i = 0; i < slotNames.length; i++) {
      const sObj = state.slots[slotNames[i]];
      if (sObj) {
        const sb = new THREE.Box3().setFromObject(sObj);
        if (!sb.isEmpty()) fullBox.union(sb);
      }
    }

    const fullCenter = new THREE.Vector3();
    fullBox.getCenter(fullCenter);
    const desiredH = typeof opts.targetHeight === 'number' && opts.targetHeight > 0 ? opts.targetHeight : 2.02;
    let targetScale;
    if (state.isFullBody) {
      targetScale = desiredH / Math.max(baseSize.y, 0.001);
      modelRoot.scale.setScalar(targetScale);
      modelRoot.position.set(
        -fullCenter.x * targetScale,
        -fullBox.min.y * targetScale,
        -fullCenter.z * targetScale
      );
    } else {
      targetScale = 1.24 / Math.max(baseSize.y, 0.001);
      modelRoot.scale.setScalar(targetScale);
      modelRoot.position.set(
        -fullCenter.x * targetScale,
        -fullCenter.y * targetScale,
        -fullCenter.z * targetScale
      );
    }
    modelRoot.updateMatrixWorld(true);

    const worldFull = new THREE.Box3().setFromObject(modelRoot);
    const worldHead = headBox.clone();
    worldHead.min.multiplyScalar(targetScale).add(modelRoot.position);
    worldHead.max.multiplyScalar(targetScale).add(modelRoot.position);
    state.worldFullBox = worldFull;
    state.worldHeadBox = worldHead;
    state.baseHeight = Math.max(0.5, worldFull.max.y - worldFull.min.y);
    state.headHeight = Math.max(0.24, worldHead.max.y - worldHead.min.y);
  }

  function restorePreAdditiveBonePose() {
    if (!state.hasPreAdditiveSnapshot) return;
    for (let i = 0; i < state.allBones.length; i++) {
      const bone = state.allBones[i];
      if (bone.userData && bone.userData.preAddPos) bone.position.copy(bone.userData.preAddPos);
      if (bone.userData && bone.userData.preAddQuat) bone.quaternion.copy(bone.userData.preAddQuat);
    }
  }

  function snapshotPreAdditiveBonePose() {
    for (let i = 0; i < state.allBones.length; i++) {
      const bone = state.allBones[i];
      if (bone.userData && bone.userData.preAddPos) bone.userData.preAddPos.copy(bone.position);
      if (bone.userData && bone.userData.preAddQuat) bone.userData.preAddQuat.copy(bone.quaternion);
    }
    state.hasPreAdditiveSnapshot = true;
  }

  function setAction(animName, actionOpts = {}) {
    const clean = String(animName || 'idle').toLowerCase();
    if (!ALLOWED_ANIM_SET.has(clean)) return false;

    if (PROCEDURAL_LOCOMOTION_SET.has(clean)) {
      if (clean === 'jump' && state.activeAction !== 'jump') state.airPhase = 0;
      if (clean === 'fall' && state.activeAction !== 'fall') state.airPhase = 0;
      if (clean === 'land') state.landTimer = 0.18;
      state.activeAction = clean;
      // Park underlying mixer cleanly on `idle` so procedural layers blend seamlessly
      if (state.mixer && state.actions.idle && state.currentClipAction !== state.actions.idle) {
        const idleAct = state.actions.idle;
        Object.values(state.actions).forEach((other) => {
          if (other && other !== idleAct) other.stop();
        });
        idleAct.enabled = true;
        idleAct.paused = false;
        idleAct.reset().setEffectiveWeight(1.0).play();
        state.currentClipAction = idleAct;
      }
      return true;
    }

    if (!state.mixer || !state.actions[clean]) {
      state.activeAction = clean;
      return false;
    }
    const nextAct = state.actions[clean];
    const isLooping = LOOPING_CLIP_SET.has(clean);
    const passive = Boolean(actionOpts && actionOpts.passive);
    if (state.currentClipAction === nextAct && !PROCEDURAL_LOCOMOTION_SET.has(state.activeAction) && (passive || isLooping)) {
      state.activeAction = clean;
      return true;
    }

    const prevAct = state.currentClipAction;
    const fadeSec = typeof actionOpts.fadeSec === 'number' ? actionOpts.fadeSec : 0.24;
    Object.values(state.actions).forEach((other) => {
      if (other && other !== prevAct && other !== nextAct) other.stop();
    });
    if (typeof nextAct.stopFading === 'function') nextAct.stopFading();
    nextAct.enabled = true;
    nextAct.paused = false;
    nextAct.reset().setEffectiveTimeScale(1.0).setEffectiveWeight(1.0).play();
    if (prevAct && prevAct !== nextAct && fadeSec > 0.001) {
      if (typeof prevAct.stopFading === 'function') prevAct.stopFading();
      prevAct.enabled = true;
      prevAct.paused = false;
      prevAct.setEffectiveWeight(1.0);
      nextAct.crossFadeFrom(prevAct, fadeSec, false);
    } else if (prevAct && prevAct !== nextAct) {
      prevAct.stop();
    }
    state.currentClipAction = nextAct;
    state.activeAction = clean;
    return true;
  }

  async function syncSlotsAndAppearance(nextCfg, isInitial) {
    const seq = ++state._syncSeq;
    const normalized = normalizeAvatarConfig(nextCfg);
    const prevCfg = state.config;
    state.config = normalized;

    const slotUrls = resolveSlopAvatarGlbSlots(normalized, {
      glbBaseUrl: opts.glbBaseUrl || '',
      fullBody: opts.fullBody !== false
    });
    const baseChanged = state.slotUrls.base !== slotUrls.base;

    // Fetch only changed slots in parallel
    const slotsToLoad = ['base', 'hair', 'jacket', 'gear', 'crown'];
    const loadedBytes = Object.create(null);
    await Promise.all(
      slotsToLoad.map(async (slotName) => {
        const url = slotUrls[slotName];
        if (!url) return;
        if (!baseChanged && state.slotUrls[slotName] === url && state.slots[slotName]) return;
        loadedBytes[slotName] = await fetchAllowlistedGlbBytes(url, opts);
      })
    );
    if (state.disposed || seq !== state._syncSeq) return;

    const mountOne = (slotName) => {
      const url = slotUrls[slotName];
      if (!baseChanged && state.slotUrls[slotName] === url && state.slots[slotName]) return false;
      if (state.slots[slotName]) {
        if (state.slots[slotName].parent) state.slots[slotName].parent.remove(state.slots[slotName]);
        disposeObjectTree(state.slots[slotName]);
        state.slots[slotName] = null;
        state.slotUrls[slotName] = null;
      }
      if (!url || !loadedBytes[slotName]) return false;
      const group = parseSlopAvatarGlb(THREE, loadedBytes[slotName], slotName, {
        quality: opts.quality || 'high',
        outlines: opts.outlines,
        castShadow: opts.castShadow,
        receiveShadow: opts.receiveShadow,
        useSceneShadow: opts.useSceneShadow,
        onTextureReady: opts.onTextureReady
      });
      if (!group) return false;
      state.slots[slotName] = group;
      state.slotUrls[slotName] = url;
      if (slotName === 'base') {
        modelRoot.add(group);
        setupRig();
      } else if (slotName === 'jacket') {
        modelRoot.add(group);
        rebindSkinnedOutfitToBase(group);
      } else if (shouldAttachToHead(slotName, group)) {
        state.headAnchor.add(group);
      } else {
        modelRoot.add(group);
      }
      return true;
    };

    const anySlotSwapped =
      mountOne('base') |
      mountOne('jacket') |
      mountOne('hair') |
      mountOne('gear') |
      mountOne('crown');

    applyCrownTransform();
    applyAppearance();
    if (baseChanged || anySlotSwapped || isInitial) {
      normalizeScale();
    }
    if (!isInitial && (anySlotSwapped || prevCfg.jacketColor !== normalized.jacketColor || prevCfg.hairColor !== normalized.hairColor)) {
      state.fitCheckTimer = 0.85;
    }
    // Evaluate pose immediately on frame 0 so there is zero bind-pose flash!
    update(0);
  }

  function updateExpressionsAndBlink(dt) {
    let desiredExpr = state.activeExpression;
    if (state.fitCheckTimer > 0.15 && (desiredExpr === 'chill' || desiredExpr === 'cool')) {
      desiredExpr = 'happy';
    } else if (state.activeAction === 'wave' || state.activeAction === 'celebrate' || state.activeAction === 'pose_dance') {
      if (desiredExpr === 'chill' || desiredExpr === 'cool') desiredExpr = 'happy';
    } else if (state.activeAction === 'pose_shrug') {
      if (desiredExpr === 'chill' || desiredExpr === 'cool' || desiredExpr === 'happy') desiredExpr = 'smirk';
    }

    const alpha = dt > 0 ? (1 - Math.exp(-15.0 * dt)) : 1.0;
    for (let i = 0; i < SLOP_AVATAR_EXPRESSIONS.length; i++) {
      const ek = SLOP_AVATAR_EXPRESSIONS[i];
      const targetW = ek === desiredExpr ? 1.0 : 0.0;
      state.exprCurWeights[ek] += (targetW - state.exprCurWeights[ek]) * alpha;
      if (Math.abs(targetW - state.exprCurWeights[ek]) < 0.001) state.exprCurWeights[ek] = targetW;
    }

    const nowSec = state.clock;
    if (!state.isBlinking && nowSec >= state.nextBlinkAt) {
      state.isBlinking = true;
      state.blinkStartAt = nowSec;
    }
    if (state.isBlinking) {
      const u = (nowSec - state.blinkStartAt) / state.blinkDuration;
      if (u >= 1.0) {
        state.isBlinking = false;
        state.blinkWeight = 0.0;
        if (!state.blinkFollowUp && Math.random() < 0.22) {
          state.blinkFollowUp = true;
          state.nextBlinkAt = nowSec + 0.17 + Math.random() * 0.11;
        } else {
          state.blinkFollowUp = false;
          state.nextBlinkAt = nowSec + 2.6 + Math.random() * 2.3;
        }
      } else {
        state.blinkWeight = Math.pow(Math.sin(Math.max(0, Math.min(1, u)) * Math.PI), 1.35);
      }
    } else {
      state.blinkWeight = 0.0;
    }
    applyMorphWeights();
  }

  function update(rawDt) {
    if (state.disposed) return;
    const dt = typeof rawDt === 'number' && Number.isFinite(rawDt) ? Math.min(0.05, Math.max(0, rawDt)) : 0;
    state.clock += dt;

    restorePreAdditiveBonePose();
    if (state.mixer) {
      state.mixer.update(dt);
    }
    snapshotPreAdditiveBonePose();
    applyActorBodyShape(THREE, state);
    applyActorNaturalIdleAndLife(THREE, state, state.clock, dt);
    applyActorProceduralLocomotion(THREE, state, dt);
    applyActorFullBodyPoseLayer(THREE, state, dt);
    applyActorUpperBodyLayer(THREE, state, dt);
    // Hands last: absolute finger pose per state (see applyActorHandPoses).
    applyActorHandPoses(THREE, state, dt);
    updateExpressionsAndBlink(dt);
  }

  function dispose() {
    if (state.disposed) return;
    state.disposed = true;
    state._syncSeq++;
    if (state.mixer) {
      state.mixer.stopAllAction();
      state.mixer = null;
    }
    Object.keys(state.slots).forEach((k) => {
      const obj = state.slots[k];
      if (obj) {
        if (obj.parent) obj.parent.remove(obj);
        disposeObjectTree(obj);
      }
    });
    state.slots = Object.create(null);
    state.slotUrls = Object.create(null);
    if (root.parent) root.parent.remove(root);
  }

  await syncSlotsAndAppearance(state.config, true);

  return {
    root,
    group: root,
    get config() { return { ...state.config }; },
    /** No blink for the next `sec` seconds (from the actor's own clock), and none in progress. */
    holdBlink(sec = 0) {
      state.isBlinking = false;
      state.blinkWeight = 0.0;
      state.blinkFollowUp = false;
      state.nextBlinkAt = state.clock + Math.max(0, sec);
    },
    get slots() { return { ...state.slots }; },
    get bones() { return state.bonesByName; },
    get headAnchor() { return state.headAnchor; },
    get rightHandAnchor() { return state.rightHandAnchor; },
    get activePose() { return state.activePose; },
    get activeUpperBodyAction() { return state.upperBodyAction; },
    setPoseParams(params) {
      if (!params || typeof params !== 'object') return false;
      const p = state.poseParams;
      if (typeof params.steer === 'number' && Number.isFinite(params.steer)) p.steer = Math.max(-1, Math.min(1, params.steer));
      if (typeof params.boost === 'number' && Number.isFinite(params.boost)) p.boost = Math.max(0, Math.min(1, params.boost));
      if (typeof params.drift === 'number' && Number.isFinite(params.drift)) p.drift = Math.max(-1, Math.min(1, params.drift));
      if (typeof params.climbSpeed === 'number' && Number.isFinite(params.climbSpeed)) p.climbSpeed = Math.max(0, Math.min(3, params.climbSpeed));
      if (typeof params.swimSpeed === 'number' && Number.isFinite(params.swimSpeed)) p.swimSpeed = Math.max(0, Math.min(3, params.swimSpeed));
      if (typeof params.pitch === 'number' && Number.isFinite(params.pitch)) p.pitch = Math.max(-1, Math.min(1, params.pitch));
      if (typeof params.roll === 'number' && Number.isFinite(params.roll)) p.roll = Math.max(-1, Math.min(1, params.roll));
      if (typeof params.intensity === 'number' && Number.isFinite(params.intensity)) p.intensity = Math.max(0, Math.min(1, params.intensity));
      if (params.seatDrop === null) p.seatDrop = null;
      else if (typeof params.seatDrop === 'number' && Number.isFinite(params.seatDrop)) p.seatDrop = Math.max(0.15, Math.min(0.68, params.seatDrop));
      return true;
    },
    setPose(poseName, poseOpts = {}) {
      const clean = String(poseName || 'stand').toLowerCase();
      if (!ALLOWED_POSE_SET.has(clean)) return false;
      const changed = state.activePose !== clean;
      if (clean !== 'stand') {
        state.lastNonStandPose = clean;
      }
      state.activePose = clean;
      if (changed) {
        state.poseTime = 0;
      }
      const blendSec = safeNum(poseOpts && poseOpts.blendSec, 0.14, 0.01, 1.2);
      state.poseBlendRate = 1.8 / blendSec;
      if (poseOpts && typeof poseOpts === 'object') {
        const p = state.poseParams;
        if (typeof poseOpts.steer === 'number' && Number.isFinite(poseOpts.steer)) p.steer = Math.max(-1, Math.min(1, poseOpts.steer));
        if (typeof poseOpts.boost === 'number' && Number.isFinite(poseOpts.boost)) p.boost = Math.max(0, Math.min(1, poseOpts.boost));
        if (typeof poseOpts.drift === 'number' && Number.isFinite(poseOpts.drift)) p.drift = Math.max(-1, Math.min(1, poseOpts.drift));
        if (typeof poseOpts.climbSpeed === 'number' && Number.isFinite(poseOpts.climbSpeed)) p.climbSpeed = Math.max(0, Math.min(3, poseOpts.climbSpeed));
        if (typeof poseOpts.swimSpeed === 'number' && Number.isFinite(poseOpts.swimSpeed)) p.swimSpeed = Math.max(0, Math.min(3, poseOpts.swimSpeed));
        if (typeof poseOpts.pitch === 'number' && Number.isFinite(poseOpts.pitch)) p.pitch = Math.max(-1, Math.min(1, poseOpts.pitch));
        if (typeof poseOpts.roll === 'number' && Number.isFinite(poseOpts.roll)) p.roll = Math.max(-1, Math.min(1, poseOpts.roll));
        if (typeof poseOpts.intensity === 'number' && Number.isFinite(poseOpts.intensity)) p.intensity = Math.max(0, Math.min(1, poseOpts.intensity));
        if (poseOpts.seatDrop === null) p.seatDrop = null;
        else if (typeof poseOpts.seatDrop === 'number' && Number.isFinite(poseOpts.seatDrop)) p.seatDrop = Math.max(0.15, Math.min(0.68, poseOpts.seatDrop));
        if (poseOpts.immediate) {
          state.poseWeight = clean !== 'stand' ? p.intensity : 0.0;
          state.poseParamsCur.steer = p.steer;
          state.poseParamsCur.boost = p.boost;
          state.poseParamsCur.drift = p.drift;
          state.poseParamsCur.climbSpeed = p.climbSpeed;
          state.poseParamsCur.swimSpeed = p.swimSpeed;
          state.poseParamsCur.pitch = p.pitch;
          state.poseParamsCur.roll = p.roll;
          state.poseParamsCur.intensity = p.intensity;
        }
      }
      return true;
    },
    getBoneSocket(slot) {
      const key = typeof slot === 'string' ? slot : '';
      if (!ALLOWED_BONE_SOCKET_SET.has(key)) return null;
      return state.boneSockets[key] || null;
    },
    attachProp(slot, obj, offset) {
      const key = typeof slot === 'string' ? slot : '';
      if (!ALLOWED_BONE_SOCKET_SET.has(key) || !obj || typeof obj !== 'object') return false;
      const sock = state.boneSockets[key];
      if (!sock) return false;
      if (offset && typeof offset === 'object') {
        if (offset.position) {
          if (Array.isArray(offset.position)) obj.position.set(offset.position[0] || 0, offset.position[1] || 0, offset.position[2] || 0);
          else if (obj.position && typeof obj.position.set === 'function') obj.position.set(offset.position.x || 0, offset.position.y || 0, offset.position.z || 0);
        }
        if (offset.rotation) {
          if (Array.isArray(offset.rotation)) obj.rotation.set(offset.rotation[0] || 0, offset.rotation[1] || 0, offset.rotation[2] || 0);
          else if (obj.rotation && typeof obj.rotation.set === 'function') obj.rotation.set(offset.rotation.x || 0, offset.rotation.y || 0, offset.rotation.z || 0);
        }
        if (offset.scale !== undefined) {
          if (typeof offset.scale === 'number' && Number.isFinite(offset.scale)) obj.scale.setScalar(offset.scale);
          else if (Array.isArray(offset.scale)) obj.scale.set(offset.scale[0] || 1, offset.scale[1] || 1, offset.scale[2] || 1);
          else if (obj.scale && typeof obj.scale.set === 'function') obj.scale.set(offset.scale.x || 1, offset.scale.y || 1, offset.scale.z || 1);
        }
      }
      sock.add(obj);
      if (!state.attachedProps[key]) state.attachedProps[key] = [];
      if (!state.attachedProps[key].includes(obj)) state.attachedProps[key].push(obj);
      return true;
    },
    detachProp(slot, obj) {
      const key = typeof slot === 'string' ? slot : '';
      if (!ALLOWED_BONE_SOCKET_SET.has(key)) return 0;
      const sock = state.boneSockets[key];
      const list = state.attachedProps[key] || [];
      if (obj) {
        if (sock && obj.parent === sock) sock.remove(obj);
        const idx = list.indexOf(obj);
        if (idx >= 0) list.splice(idx, 1);
        return idx >= 0 ? 1 : 0;
      }
      let removed = 0;
      for (let i = list.length - 1; i >= 0; i--) {
        const item = list[i];
        if (sock && item && item.parent === sock) sock.remove(item);
        removed++;
      }
      state.attachedProps[key] = [];
      return removed;
    },
    setUpperBodyAction(action, actionOpts = {}) {
      const clean = String(action || 'none').toLowerCase();
      if (!ALLOWED_UPPER_BODY_ACTION_SET.has(clean)) return false;
      const prevAct = state.upperBodyAction;
      state.upperBodyAction = clean;
      state.upperBodyTime = 0;
      state.upperBodyIntensity = safeNum(actionOpts && actionOpts.intensity, 1.0, 0.0, 1.0);
      const blendSec = safeNum(actionOpts && actionOpts.blendSec, 0.09, 0.01, 0.6);
      state.upperBodyBlendRate = 1.6 / blendSec;
      if (clean === 'shoot_recoil') {
        state.upperBodyDuration = safeNum(actionOpts && actionOpts.durationSec, 0.22, 0.08, 1.2);
        state.upperBodyReturnAction = (actionOpts && actionOpts.returnTo && ALLOWED_UPPER_BODY_ACTION_SET.has(actionOpts.returnTo))
          ? actionOpts.returnTo
          : (prevAct === 'aim_rifle' ? 'aim_rifle' : (prevAct === 'aim_blaster' ? 'aim_blaster' : 'none'));
      } else if (clean === 'swing_melee') {
        state.upperBodyDuration = safeNum(actionOpts && actionOpts.durationSec, 0.38, 0.16, 1.5);
        state.upperBodyReturnAction = (actionOpts && actionOpts.returnTo && ALLOWED_UPPER_BODY_ACTION_SET.has(actionOpts.returnTo))
          ? actionOpts.returnTo
          : 'none';
      } else if (clean === 'reload_mag') {
        state.upperBodyDuration = safeNum(actionOpts && actionOpts.durationSec, 0.75, 0.24, 2.5);
        state.upperBodyReturnAction = (actionOpts && actionOpts.returnTo && ALLOWED_UPPER_BODY_ACTION_SET.has(actionOpts.returnTo))
          ? actionOpts.returnTo
          : (prevAct === 'aim_rifle' ? 'aim_rifle' : (prevAct === 'aim_blaster' ? 'aim_blaster' : 'aim_rifle'));
      } else if (clean === 'throw_item') {
        state.upperBodyDuration = safeNum(actionOpts && actionOpts.durationSec, 0.42, 0.20, 1.6);
        state.upperBodyReturnAction = (actionOpts && actionOpts.returnTo && ALLOWED_UPPER_BODY_ACTION_SET.has(actionOpts.returnTo))
          ? actionOpts.returnTo
          : 'none';
      } else {
        state.upperBodyDuration = safeNum(actionOpts && actionOpts.durationSec, 0, 0, 30);
        state.upperBodyReturnAction = (actionOpts && actionOpts.returnTo && ALLOWED_UPPER_BODY_ACTION_SET.has(actionOpts.returnTo))
          ? actionOpts.returnTo
          : 'none';
      }
      return true;
    },
    get mixer() { return state.mixer; },
    get activeAction() { return state.activeAction; },
    get isFullBody() { return state.isFullBody; },
    get height() { return state.baseHeight; },
    get headHeight() { return state.headHeight; },
    get bounds() {
      return {
        full: state.worldFullBox ? state.worldFullBox.clone() : null,
        head: state.worldHeadBox ? state.worldHeadBox.clone() : null
      };
    },
    setConfig: (nextCfg) => syncSlotsAndAppearance(nextCfg, false),
    setAction,
    setExpression(expr) {
      const clean = String(expr || 'chill').toLowerCase();
      if (!ALLOWED_EXPR_SET.has(clean)) return false;
      state.config.expression = clean;
      state.activeExpression = clean;
      applyAppearance();
      return true;
    },
    setBodyShape(height, width) {
      state.config.bodyHeight = safeNum(height, state.config.bodyHeight, 0.85, 1.15);
      state.config.bodyWidth = safeNum(width, state.config.bodyWidth, 0.82, 1.32);
      update(0);
    },
    setMoveSpeedNormalized(v) {
      state.moveSpeedNormalized = safeNum(v, 0.72, 0.20, 1.45);
    },
    setTurnRate(radPerSec) {
      state.turnRate = safeNum(radPerSec, 0.0, -6.5, 6.5);
    },
    setAccelSurge(norm) {
      state.accelSurge = safeNum(norm, 0.0, -1.0, 1.0);
    },
    setLocomotionPhase(rad, airSec, landSec) {
      if (typeof rad === 'number' && Number.isFinite(rad)) state.locoPhase = rad;
      if (typeof airSec === 'number' && Number.isFinite(airSec)) state.airPhase = airSec;
      if (typeof landSec === 'number' && Number.isFinite(landSec)) state.landTimer = landSec;
    },
    triggerFitCheck() {
      state.fitCheckTimer = 0.85;
    },
    update,
    dispose
  };
}

// ---------------------------------------------------------------------------
// 8. Public API #2 — `mountSlopAvatarStage(container, avatarConfig, opts)`
//    1:1 `slop.game` Web Embed (Profile, Crown Shop, Hero Showcase)
// ---------------------------------------------------------------------------

function evalCubicBezierEaseOut(x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const p1x = 0.22, p1y = 1.0, p2x = 0.36, p2y = 1.0;
  const cx = 3.0 * p1x, bx = 3.0 * (p2x - p1x) - cx, ax = 1.0 - cx - bx;
  const cy = 3.0 * p1y, by = 3.0 * (p2y - p1y) - cy, ay = 1.0 - cy - by;
  let t = x;
  for (let i = 0; i < 6; i++) {
    const xt = ((ax * t + bx) * t + cx) * t - x;
    const dx = (3.0 * ax * t + 2.0 * bx) * t + cx;
    if (Math.abs(xt) < 1e-5 || Math.abs(dx) < 1e-6) break;
    t = Math.max(0.0, Math.min(1.0, t - xt / dx));
  }
  return ((ay * t + by) * t + cy) * t;
}

function createGalleryPlinth(THREE) {
  const uniforms = { uOpacity: { value: 0.0 } };
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: [
      'uniform float uOpacity;',
      'varying vec2 vUv;',
      'void main() {',
      '  vec2 p = (vUv - 0.5) * 2.0;',
      '  float r = length(p);',
      '  if (r > 1.0) discard;',
      '  float footL = smoothstep(0.30, 0.04, length((p - vec2(-0.18, 0.02)) * vec2(1.15, 1.55)));',
      '  float footR = smoothstep(0.30, 0.04, length((p - vec2(0.18, -0.02)) * vec2(1.15, 1.55)));',
      '  float centerShd = smoothstep(0.56, 0.05, r) * 0.28;',
      '  float contact = clamp(max(max(footL, footR) * 0.42, centerShd), 0.0, 0.56);',
      '  float disc = smoothstep(0.98, 0.62, r) * 0.16;',
      '  float ring = exp(-pow((r - 0.78) / 0.032, 2.0)) * 0.34;',
      '  float innerRing = exp(-pow((r - 0.52) / 0.020, 2.0)) * 0.12;',
      '  vec3 discCol = vec3(0.38, 0.48, 0.78);',
      '  vec3 ringCol = vec3(0.60, 0.80, 1.0);',
      '  vec3 glowCol = mix(discCol, ringCol, clamp((ring + innerRing) * 2.2, 0.0, 1.0));',
      '  float glowA = clamp(disc + ring + innerRing, 0.0, 0.65);',
      '  vec3 outRgb = mix(glowCol, vec3(0.02, 0.03, 0.07), clamp(contact / max(contact + glowA, 0.001), 0.0, 0.92));',
      '  float outA = clamp(max(contact, glowA) * (1.0 - smoothstep(0.86, 1.0, r)) * uOpacity, 0.0, 0.85);',
      '  gl_FragColor = vec4(outRgb, outA);',
      '}'
    ].join('\n')
  });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(0.64, 48), mat);
  mesh.name = 'slop_gallery_plinth';
  mesh.rotation.x = -Math.PI * 0.5;
  mesh.position.set(0, 0.002, 0);
  mesh.renderOrder = -1;
  mesh.visible = false;
  return { mesh, uniforms };
}

/**
 * Mounts an interactive, alpha-transparent 1:1 3D V9.1 Avatar Stage inside any
 * DOM container (designed for `slop.game` Profile, Crown Shop, and Hero embeds).
 */
export async function mountSlopAvatarStage(container, avatarConfig, opts = {}) {
  const THREE = opts.THREE || (typeof globalThis !== 'undefined' ? globalThis.THREE : null);
  if (!THREE || !THREE.WebGLRenderer) {
    throw new Error('SlopAvatarSDK: Pass `{ THREE }` or load Three.js on `globalThis.THREE`.');
  }
  if (!container || typeof container.appendChild !== 'function') {
    throw new Error('SlopAvatarSDK: Valid DOM container element is required.');
  }

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    premultipliedAlpha: true,
    preserveDrawingBuffer: Boolean(opts.preserveDrawingBuffer),
    powerPreference: 'high-performance'
  });
  if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  } else if ('outputEncoding' in renderer && THREE.sRGBEncoding) {
    renderer.outputEncoding = THREE.sRGBEncoding;
  }
  if ('toneMapping' in renderer && THREE.NoToneMapping !== undefined) {
    renderer.toneMapping = THREE.NoToneMapping;
  }
  if (renderer.shadowMap) {
    renderer.shadowMap.enabled = opts.shadows !== false;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }
  renderer.setClearColor(opts.background !== null && opts.background !== undefined ? opts.background : 0x000000, opts.background !== null && opts.background !== undefined ? 1 : 0);
  renderer.setPixelRatio(Math.min(typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1, opts.pixelRatio || 2));

  const canvas = renderer.domElement;
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.touchAction = 'pan-y';
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.background = null;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.04, 100);
  const lighting = createSlopStudioLighting(THREE, scene, { castShadow: opts.shadows !== false });

  const turntable = new THREE.Group();
  turntable.name = 'slop_stage_turntable';
  scene.add(turntable);

  const plinth = createGalleryPlinth(THREE);
  turntable.add(plinth.mesh);

  let disposed = false;
  let active = opts.active !== false;
  let interactive = opts.interactive !== false;
  let showPlinth = opts.showPlinth !== false;
  let activePreset = SLOP_AVATAR_CAMERA_PRESETS.includes(opts.cameraPreset) ? opts.cameraPreset : 'full';
  let viewportW = 0;
  let viewportH = 0;
  let yaw = 0;
  let yawVelocity = 0;
  let settlingToFront = false;
  let dragging = false;
  let activePointer = null;
  let lastPointerX = 0;
  let lastPointerTime = 0;
  let lastTapTime = 0;
  let rafId = null;
  let lastFrameMs = null;

  const cameraTargets = Object.create(null);
  cameraTargets.full       = { height: 2.38, targetY: 1.08, camYOffset: 0.04,  fov: 26, yawBias: 0.24, widthRatio: 0.64 };
  cameraTargets.bust       = { height: 1.54, targetY: 1.52, camYOffset: 0.015, fov: 24, yawBias: 0.24, widthRatio: 1.06 };
  cameraTargets.front_bust = { height: 1.48, targetY: 1.52, camYOffset: 0.02,  fov: 25, yawBias: 0.0,  widthRatio: 1.32 };
  cameraTargets.closeup    = { height: 0.90, targetY: 1.66, camYOffset: 0.012, fov: 22, yawBias: 0.22, widthRatio: 0.94 };
  cameraTargets.crown      = { height: 0.98, targetY: 1.88, camYOffset: 0.05,  fov: 25, yawBias: 0.28, widthRatio: 0.86 };

  const camCur = { ...cameraTargets[activePreset] };
  let plinthOpacityCur = activePreset === 'full' && showPlinth ? 1.0 : 0.0;
  const camDolly = { active: false, elapsed: 0, duration: 0.48, from: null };
  let camInitialized = false;

  const actor = await createSlopAvatarActor(THREE, avatarConfig, {
    glbBaseUrl: opts.glbBaseUrl || '',
    fetchGlb: opts.fetchGlb,
    glbBytes: opts.glbBytes,
    quality: opts.quality || 'high',
    fullBody: opts.fullBody !== false,
    outlines: opts.outlines,
    castShadow: opts.shadows !== false,
    receiveShadow: opts.shadows !== false,
    onTextureReady: () => {
      if (!disposed && active) renderer.render(scene, camera);
    }
  });
  turntable.add(actor.root);

  function computeTargetsFromBounds(snap) {
    const bounds = actor.bounds;
    if (!bounds.full || !bounds.head) return;
    const wf = bounds.full;
    const wh = bounds.head;
    const fullH = Math.max(0.5, wf.max.y - wf.min.y);
    const fullMidY = (wf.min.y + wf.max.y) * 0.5;
    const headH = Math.max(0.24, wh.max.y - wh.min.y);
    const headEyeY = wh.min.y + headH * 0.45;
    const crownFocusY = wh.min.y + headH * (actor.slots.crown ? 0.82 : 0.65);

    if (actor.isFullBody) {
      const bustBottomY = wh.min.y - headH * 0.92;
      const bustH = Math.max(headH * 2.38, (wf.max.y - bustBottomY) * 1.12);
      const fbBottomY = wh.min.y - headH * 0.88;
      const fbTopY = wf.max.y + headH * 0.24;
      const fbH = Math.max(headH * 2.12, fbTopY - fbBottomY);
      const cuBottomY = wh.min.y - headH * 0.62;
      const cuH = Math.max(headH * 2.12, (wf.max.y - cuBottomY) * 1.10);

      cameraTargets.full       = { height: fullH * 1.24, targetY: fullMidY - fullH * 0.046, camYOffset: 0.04,  fov: 26, yawBias: 0.24, widthRatio: 0.64 };
      cameraTargets.bust       = { height: bustH,        targetY: wf.max.y - bustH * 0.44,  camYOffset: 0.015, fov: 24, yawBias: 0.24, widthRatio: 1.06 };
      cameraTargets.front_bust = { height: fbH,          targetY: (fbBottomY + fbTopY) * 0.5, camYOffset: 0.02, fov: 25, yawBias: 0.0, widthRatio: 1.32 };
      cameraTargets.closeup    = { height: cuH,          targetY: wf.max.y - cuH * 0.44,    camYOffset: 0.012, fov: 22, yawBias: 0.22, widthRatio: 0.94 };
      cameraTargets.crown      = { height: Math.max(headH * 1.58, (wf.max.y - headEyeY) * 1.72), targetY: crownFocusY, camYOffset: 0.05, fov: 25, yawBias: 0.28, widthRatio: 0.86 };

      const asp = viewportW > 2 && viewportH > 2 ? viewportW / viewportH : 1.0;
      const safeAsp = Math.max(0.45, asp);
      const effTopY = wf.max.y - (actor.slots.crown ? 0.008 : 0.018);
      const fullVisH = Math.max(cameraTargets.full.height, (cameraTargets.full.height * 0.64) / safeAsp);
      const fullTopFrac = Math.max(0.035, Math.min(0.14, ((cameraTargets.full.targetY + fullVisH * 0.5) - effTopY) / Math.max(0.1, fullVisH)));
      const bustVisH = Math.max(cameraTargets.bust.height, (cameraTargets.bust.height * 1.06) / safeAsp);
      cameraTargets.bust.targetY = effTopY - (0.5 - fullTopFrac) * bustVisH;
      const cuVisH = Math.max(cameraTargets.closeup.height, (cameraTargets.closeup.height * 0.94) / safeAsp);
      cameraTargets.closeup.targetY = effTopY - (0.5 - fullTopFrac) * cuVisH;
    } else {
      cameraTargets.bust = { height: fullH / 0.78, targetY: fullMidY + fullH * 0.03, camYOffset: 0.04, fov: 27, yawBias: 0.34, widthRatio: 0.90 };
      cameraTargets.full = cameraTargets.bust;
      cameraTargets.front_bust = { height: fullH / 0.76, targetY: fullMidY + fullH * 0.03, camYOffset: 0.03, fov: 26, yawBias: 0.0, widthRatio: 0.98 };
      cameraTargets.closeup = { height: headH * 1.56, targetY: headEyeY + headH * 0.05, camYOffset: 0.015, fov: 25, yawBias: 0.22, widthRatio: 0.86 };
      cameraTargets.crown = { height: Math.max(headH * 1.56, (wf.max.y - headEyeY) * 1.68), targetY: crownFocusY, camYOffset: 0.06, fov: 25, yawBias: 0.28, widthRatio: 0.86 };
    }

    lighting.focusOn(new THREE.Vector3(0, fullMidY, 0), Math.max(fullH * 0.68, 1.15));

    if (snap || !camInitialized) {
      const tgt = cameraTargets[activePreset] || cameraTargets.full;
      Object.assign(camCur, tgt);
      plinthOpacityCur = (actor.isFullBody && activePreset === 'full' && showPlinth) ? 1.0 : 0.0;
      plinth.uniforms.uOpacity.value = plinthOpacityCur;
      plinth.mesh.visible = plinthOpacityCur > 0.01;
      camDolly.active = false;
      camInitialized = true;
    }
  }

  function applyCamera() {
    if (viewportW <= 2 || viewportH <= 2) return;
    const aspect = viewportW / viewportH;
    camera.aspect = aspect;
    camera.fov = Math.max(18, Math.min(46, camCur.fov));
    const tanHalfV = Math.tan((camera.fov * Math.PI / 180) * 0.5);
    const distV = (camCur.height * 0.5) / tanHalfV;
    const desiredWidth = camCur.height * (camCur.widthRatio || 0.78);
    const tanHalfH = tanHalfV * Math.max(0.45, aspect);
    const distH = (desiredWidth * 0.5) / tanHalfH;
    const dist = Math.max(distV, distH);
    camera.up.set(0, 1, 0);
    camera.position.set(0, camCur.targetY + camCur.camYOffset, dist);
    camera.lookAt(0, camCur.targetY, 0);
    camera.near = Math.max(0.02, dist * 0.03);
    camera.far = dist * 14;
    camera.updateProjectionMatrix();
  }

  function resize(force = false) {
    if (disposed) return false;
    const rect = container.getBoundingClientRect ? container.getBoundingClientRect() : null;
    const w = Math.round(opts.width || (rect && rect.width) || container.clientWidth || 360);
    const h = Math.round(opts.height || (rect && rect.height) || container.clientHeight || 420);
    if (w <= 2 || h <= 2) return false;
    if (force || w !== viewportW || h !== viewportH) {
      viewportW = w;
      viewportH = h;
      renderer.setSize(w, h, false);
      computeTargetsFromBounds(!camInitialized);
      applyCamera();
    }
    return true;
  }

  function startCameraDolly(durationSec) {
    if (!camInitialized || !durationSec || durationSec <= 0) {
      camDolly.active = false;
      return;
    }
    camDolly.active = true;
    camDolly.elapsed = 0;
    camDolly.duration = durationSec;
    camDolly.from = { ...camCur, plinth: plinthOpacityCur };
  }

  function step(dt) {
    if (disposed || !resize(false)) return;
    actor.update(dt);

    const cfg = actor.config;
    const rawTarget = cameraTargets[activePreset] || cameraTargets.full;
    const hDelta = actor.isFullBody ? ((cfg.bodyHeight || 1.0) - 1.0) : 0.0;
    const wDelta = actor.isFullBody ? Math.max(0, (cfg.bodyWidth || 1.0) - 1.0) : 0.0;
    const targetHeight = rawTarget.height * (activePreset === 'full' ? Math.max(1.0, 1.0 + Math.max(0, hDelta) * 0.28 + wDelta * 0.14) : 1.0);
    const targetY = rawTarget.targetY + (activePreset === 'full' ? hDelta * 0.42 : hDelta * 1.40);
    const targetWR = (rawTarget.widthRatio || 0.78) + (activePreset === 'full' ? wDelta * 0.12 : 0.0);
    const plinthTarget = (actor.isFullBody && activePreset === 'full' && showPlinth) ? 1.0 : 0.0;

    if (camDolly.active && camDolly.from) {
      camDolly.elapsed = Math.min(camDolly.duration, camDolly.elapsed + dt);
      const u = camDolly.duration > 0 ? camDolly.elapsed / camDolly.duration : 1.0;
      const ease = evalCubicBezierEaseOut(u);
      const f0 = camDolly.from;
      camCur.height     = f0.height     + (targetHeight - f0.height) * ease;
      camCur.targetY    = f0.targetY    + (targetY - f0.targetY) * ease;
      camCur.camYOffset = f0.camYOffset + (rawTarget.camYOffset - f0.camYOffset) * ease;
      camCur.fov        = f0.fov        + (rawTarget.fov - f0.fov) * ease;
      camCur.yawBias    = f0.yawBias    + (rawTarget.yawBias - f0.yawBias) * ease;
      camCur.widthRatio = f0.widthRatio + (targetWR - f0.widthRatio) * ease;
      plinthOpacityCur  = f0.plinth     + (plinthTarget - f0.plinth) * ease;
      applyCamera();
      if (u >= 1.0) {
        camDolly.active = false;
        camDolly.from = null;
      }
    } else if (dt > 0) {
      const camAlpha = 1 - Math.exp(-9.0 * dt);
      camCur.height     += (targetHeight - camCur.height) * camAlpha;
      camCur.targetY    += (targetY - camCur.targetY) * camAlpha;
      camCur.camYOffset += (rawTarget.camYOffset - camCur.camYOffset) * camAlpha;
      camCur.fov        += (rawTarget.fov - camCur.fov) * camAlpha;
      camCur.yawBias    += (rawTarget.yawBias - camCur.yawBias) * camAlpha;
      camCur.widthRatio += (targetWR - camCur.widthRatio) * camAlpha;
      plinthOpacityCur  += (plinthTarget - plinthOpacityCur) * (1 - Math.exp(-10.0 * dt));
      applyCamera();
    }

    plinth.uniforms.uOpacity.value = plinthOpacityCur;
    plinth.mesh.visible = plinthOpacityCur > 0.01;

    if (!dragging) {
      if (settlingToFront) {
        const tau = Math.PI * 2;
        const target = Math.round(yaw / tau) * tau;
        const diff = target - yaw;
        yaw += diff * Math.min(1, dt * 8.5);
        if (Math.abs(diff) < 0.002) {
          yaw = target;
          settlingToFront = false;
        }
      } else if (Math.abs(yawVelocity) > 0.001) {
        const decay = Math.exp(-3.4 * dt);
        yaw += yawVelocity * (1 - decay) / 3.4;
        yawVelocity *= decay;
        if (Math.abs(yawVelocity) < 0.01) yawVelocity = 0;
      } else if (opts.autoRotate) {
        yaw += dt * (typeof opts.autoRotateSpeed === 'number' ? opts.autoRotateSpeed : 0.35);
      }
    }

    turntable.rotation.set(0, camCur.yawBias + yaw, 0);
    renderer.render(scene, camera);
  }

  function tick(nowMs) {
    rafId = null;
    if (disposed || !active || (typeof document !== 'undefined' && document.hidden)) return;
    const dt = lastFrameMs === null ? 0 : Math.min(0.05, Math.max(0, (nowMs - lastFrameMs) / 1000));
    lastFrameMs = nowMs;
    step(dt);
    scheduleTick();
  }

  function scheduleTick() {
    if (disposed || !active || rafId !== null || typeof requestAnimationFrame !== 'function') return;
    if (typeof document !== 'undefined' && document.hidden) return;
    rafId = requestAnimationFrame(tick);
  }

  function onPointerDown(e) {
    if (!interactive || activePointer !== null) return;
    activePointer = e.pointerId;
    dragging = true;
    settlingToFront = false;
    yawVelocity = 0;
    lastPointerX = e.clientX;
    lastPointerTime = performance.now();
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  }

  function onPointerMove(e) {
    if (!dragging || e.pointerId !== activePointer) return;
    const now = performance.now();
    const dx = e.clientX - lastPointerX;
    const dt = Math.max(0.004, (now - lastPointerTime) / 1000);
    const deltaYaw = (dx / Math.max(180, viewportW)) * Math.PI * 2.0;
    yaw += deltaYaw;
    const instVel = Math.max(-10, Math.min(10, deltaYaw / dt));
    yawVelocity = yawVelocity * 0.55 + instVel * 0.45;
    lastPointerX = e.clientX;
    lastPointerTime = now;
  }

  function onPointerUp(e) {
    if (e.pointerId !== activePointer) return;
    const now = performance.now();
    const elapsed = (now - lastPointerTime) / 1000;
    if (e.type !== 'pointerup' || elapsed > 0.08) yawVelocity = 0;
    if (e.type === 'pointerup' && Math.abs(yawVelocity) < 0.35) {
      if (now - lastTapTime < 300) {
        settlingToFront = true;
        yawVelocity = 0;
        lastTapTime = 0;
      } else {
        lastTapTime = now;
      }
    }
    dragging = false;
    activePointer = null;
    try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
  }

  function onVisibilityChange() {
    if (!disposed && active && !document.hidden) {
      lastFrameMs = null;
      scheduleTick();
    } else if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
      lastFrameMs = null;
    }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibilityChange);
  }

  let resizeObserver = null;
  if (typeof ResizeObserver === 'function') {
    resizeObserver = new ResizeObserver(() => {
      if (!disposed) {
        resize(false);
        if (active) renderer.render(scene, camera);
      }
    });
    resizeObserver.observe(container);
  }

  if (opts.animation && ALLOWED_ANIM_SET.has(opts.animation)) {
    actor.setAction(opts.animation, { fadeSec: 0 });
  }
  resize(true);
  step(0);
  if (active) scheduleTick();
  if (typeof opts.onReady === 'function') opts.onReady(actor);

  return {
    actor,
    scene,
    camera,
    renderer,
    canvas,
    async setConfig(nextCfg) {
      if (disposed) return;
      await actor.setConfig(nextCfg);
      computeTargetsFromBounds(false);
      step(0);
    },
    setCameraPreset(preset, dollySec = 0.48) {
      if (disposed || !SLOP_AVATAR_CAMERA_PRESETS.includes(preset)) return;
      if (activePreset !== preset) {
        activePreset = preset;
        startCameraDolly(dollySec);
      }
    },
    playAnimation(name, animOpts) {
      if (disposed) return false;
      return actor.setAction(name, animOpts);
    },
    setPose(poseName, poseOpts) {
      if (disposed) return false;
      return actor.setPose(poseName, poseOpts);
    },
    setPoseParams(params) {
      if (disposed) return false;
      return actor.setPoseParams(params);
    },
    get activePose() {
      return actor.activePose;
    },
    setUpperBodyAction(action, actionOpts) {
      if (disposed) return false;
      return actor.setUpperBodyAction(action, actionOpts);
    },
    get activeUpperBodyAction() {
      return actor.activeUpperBodyAction;
    },
    setExpression(expr) {
      if (disposed) return false;
      return actor.setExpression(expr);
    },
    setBodyShape(h, w) {
      if (disposed) return;
      actor.setBodyShape(h, w);
      step(0);
    },
    setInteractive(v) {
      interactive = Boolean(v);
    },
    setShowPlinth(v) {
      showPlinth = Boolean(v);
    },
    setActive(v) {
      active = Boolean(v);
      if (active) {
        lastFrameMs = null;
        scheduleTick();
      } else if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
        lastFrameMs = null;
      }
    },
    renderNow(dt = 0) {
      step(dt);
    },
    captureSnapshot(snapOpts = {}) {
      if (disposed) return null;
      const prevPreset = activePreset;
      const prevPr = renderer.getPixelRatio();
      const targetScale = safeNum(snapOpts.scale, 2.0, 1.0, 3.0);
      if (snapOpts.preset && SLOP_AVATAR_CAMERA_PRESETS.includes(snapOpts.preset)) {
        activePreset = snapOpts.preset;
        Object.assign(camCur, cameraTargets[activePreset]);
        applyCamera();
      }
      if (snapOpts.pose && ALLOWED_ANIM_SET.has(snapOpts.pose)) {
        actor.setAction(snapOpts.pose, { fadeSec: 0 });
        actor.update(0.32);
      }
      renderer.setPixelRatio(targetScale);
      renderer.setSize(viewportW, viewportH, false);
      renderer.render(scene, camera);
      const dataUrl = canvas.toDataURL('image/png');
      renderer.setPixelRatio(prevPr);
      renderer.setSize(viewportW, viewportH, false);
      if (prevPreset !== activePreset) {
        activePreset = prevPreset;
        Object.assign(camCur, cameraTargets[activePreset]);
        applyCamera();
      }
      renderer.render(scene, camera);
      return dataUrl;
    },
    resize: () => resize(true),
    dispose() {
      if (disposed) return;
      disposed = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = null;
      if (resizeObserver) resizeObserver.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
      actor.dispose();
      lighting.dispose();
      plinth.mesh.geometry.dispose();
      plinth.mesh.material.dispose();
      renderer.dispose();
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    }
  };
}

// ---------------------------------------------------------------------------
// 9. Public API #3 — `spawnPlayableSlopAvatar(THREE, scene, avatarConfig, opts)`
//    Drop-in Playable 3D Game Controller (Movement, Jumping, Emotes, Shadows!)
// ---------------------------------------------------------------------------

/**
 * Spawns a live, game-ready playable V9.1 Slop Avatar into any Three.js `scene`
 * with velocity-driven `idle <-> run <-> sprint <-> jump <-> fall <-> land`
 * locomotion, smooth yaw steering, grounded contact shadow, and live cosmetic
 * hot-swapping.
 */
export async function spawnPlayableSlopAvatar(THREE, scene, avatarConfig, opts = {}) {
  if (!THREE || !THREE.Group) {
    throw new Error('SlopAvatarSDK: Peer `THREE` instance is required.');
  }

  const group = new THREE.Group();
  group.name = opts.name || 'playable_slop_avatar';
  if (opts.position) {
    if (Array.isArray(opts.position)) {
      group.position.set(opts.position[0] || 0, opts.position[1] || 0, opts.position[2] || 0);
    } else if (typeof opts.position === 'object') {
      group.position.set(opts.position.x || 0, opts.position.y || 0, opts.position.z || 0);
    }
  }
  if (typeof opts.rotationY === 'number') {
    group.rotation.y = opts.rotationY;
  }

  const actor = await createSlopAvatarActor(THREE, avatarConfig, {
    glbBaseUrl: opts.glbBaseUrl || '',
    fetchGlb: opts.fetchGlb,
    glbBytes: opts.glbBytes,
    quality: opts.quality || 'high',
    targetHeight: typeof opts.height === 'number' && opts.height > 0 ? opts.height : 1.85,
    fullBody: true,
    outlines: opts.outlines,
    castShadow: opts.castShadow !== false,
    receiveShadow: opts.receiveShadow !== false,
    useSceneShadow: opts.useSceneShadow !== undefined ? opts.useSceneShadow : Boolean(opts.addDefaultLighting),
    onTextureReady: opts.onTextureReady
  });
  group.add(actor.root);

  // Subtle baked ground contact shadow disc (cheap, works even without shadow maps!)
  let contactShadow = null;
  if (opts.contactShadow !== false) {
    const shMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uOpacity: { value: 0.42 } },
      vertexShader: 'varying vec2 vUv;\nvoid main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uOpacity;\nvarying vec2 vUv;\nvoid main(){ float r = length((vUv - 0.5) * 2.0); float a = smoothstep(1.0, 0.12, r) * uOpacity; gl_FragColor = vec4(0.01, 0.02, 0.05, a); }'
    });
    contactShadow = new THREE.Mesh(new THREE.CircleGeometry(0.46, 24), shMat);
    contactShadow.name = 'playable_contact_shadow';
    contactShadow.rotation.x = -Math.PI * 0.5;
    contactShadow.position.y = 0.008;
    group.add(contactShadow);
  }

  let studioLight = null;
  if (opts.addDefaultLighting && scene) {
    studioLight = createSlopStudioLighting(THREE, scene, { castShadow: opts.castShadow !== false });
  }
  if (scene && opts.autoAddToScene !== false) {
    scene.add(group);
  }

  const maxRunSpeed = typeof opts.maxRunSpeed === 'number' && opts.maxRunSpeed > 0 ? opts.maxRunSpeed : 5.5;
  const sprintSpeed = typeof opts.sprintSpeed === 'number' && opts.sprintSpeed > 0 ? opts.sprintSpeed : 8.0;
  const turnSpeed = typeof opts.turnSpeed === 'number' && opts.turnSpeed > 0 ? opts.turnSpeed : 12.0;

  let vx = 0;
  let vy = 0;
  let vz = 0;
  let grounded = true;
  let manualAction = null;
  let landHoldTimer = 0;
  let facingYaw = group.rotation.y;
  let smoothYawVel = 0;
  let prevHorizSpeed = 0;
  let smoothAccel = 0;
  let disposed = false;

  function shortestAngleDelta(from, to) {
    let diff = (to - from + Math.PI) % (Math.PI * 2);
    if (diff < 0) diff += Math.PI * 2;
    return diff - Math.PI;
  }

  return {
    group,
    actor,
    get config() { return actor.config; },
    get activeAction() { return actor.activeAction; },
    get grounded() { return grounded; },
    setAction(name) {
      if (disposed) return false;
      if (name === null || name === undefined || name === 'auto') {
        manualAction = null;
        return true;
      }
      const clean = String(name).toLowerCase();
      if (!ALLOWED_ANIM_SET.has(clean)) return false;
      manualAction = clean;
      landHoldTimer = clean === 'land' ? 0.22 : 0;
      return actor.setAction(clean);
    },
    playEmote(name) {
      if (disposed) return false;
      const clean = String(name || 'wave').toLowerCase();
      if (!ALLOWED_ANIM_SET.has(clean)) return false;
      manualAction = null;
      landHoldTimer = 0;
      return actor.setAction(clean);
    },
    setMoveVelocity(nextVx, nextVz, nextVy) {
      vx = Number.isFinite(nextVx) ? nextVx : 0;
      vz = Number.isFinite(nextVz) ? nextVz : 0;
      if (typeof nextVy === 'number' && Number.isFinite(nextVy)) {
        vy = nextVy;
      }
      const horizSpeed = Math.hypot(vx, vz);
      if (horizSpeed > 0.15 && manualAction && !PROCEDURAL_LOCOMOTION_SET.has(manualAction)) {
        // Movement smoothly interrupts standing emotes!
        manualAction = null;
      }
    },
    setGrounded(isGrounded) {
      const next = Boolean(isGrounded);
      if (!grounded && next) {
        landHoldTimer = 0.18;
      }
      grounded = next;
    },
    setExpression(expr) {
      return actor.setExpression(expr);
    },
    getBoneSocket(slot) {
      return actor.getBoneSocket(slot);
    },
    attachProp(slot, obj, offset) {
      return actor.attachProp(slot, obj, offset);
    },
    detachProp(slot, obj) {
      return actor.detachProp(slot, obj);
    },
    setPose(poseName, poseOpts) {
      if (disposed) return false;
      return actor.setPose(poseName, poseOpts);
    },
    setPoseParams(params) {
      if (disposed) return false;
      return actor.setPoseParams(params);
    },
    get activePose() {
      return actor.activePose;
    },
    setUpperBodyAction(action, actionOpts) {
      return actor.setUpperBodyAction(action, actionOpts);
    },
    get activeUpperBodyAction() {
      return actor.activeUpperBodyAction;
    },
    async setConfig(nextCfg) {
      if (disposed) return;
      await actor.setConfig(nextCfg);
    },
    getState() {
      return {
        action: actor.activeAction,
        pose: actor.activePose,
        upperBodyAction: actor.activeUpperBodyAction,
        grounded,
        velocity: { x: vx, y: vy, z: vz },
        speed: Math.hypot(vx, vz),
        yaw: facingYaw
      };
    },
    update(rawDt) {
      if (disposed) return;
      const dt = typeof rawDt === 'number' && Number.isFinite(rawDt) ? Math.min(0.05, Math.max(0, rawDt)) : 0;
      const horizSpeed = Math.hypot(vx, vz);

      // Smoothly steer facing yaw toward movement direction (+Z forward) & track turn rate for banking!
      const prevYaw = facingYaw;
      if (horizSpeed > 0.12 && opts.autoRotateToVelocity !== false) {
        const targetYaw = Math.atan2(vx, vz);
        const delta = shortestAngleDelta(facingYaw, targetYaw);
        facingYaw += delta * (dt > 0 ? Math.min(1, 1 - Math.exp(-turnSpeed * dt)) : 1);
        group.rotation.y = facingYaw;
      } else {
        facingYaw = group.rotation.y;
      }
      if (dt > 0.0005) {
        const rawYawVel = Math.max(-6.5, Math.min(6.5, shortestAngleDelta(prevYaw, facingYaw) / dt));
        const rawAccel = Math.max(-1.0, Math.min(1.0, ((horizSpeed - prevHorizSpeed) / dt) / 14.0));
        const filt = 1.0 - Math.exp(-dt * 11.0);
        smoothYawVel += (rawYawVel - smoothYawVel) * filt;
        smoothAccel += (rawAccel - smoothAccel) * filt;
      } else {
        smoothYawVel = 0;
        smoothAccel = 0;
      }
      prevHorizSpeed = horizSpeed;
      if (typeof actor.setTurnRate === 'function') actor.setTurnRate(smoothYawVel);
      if (typeof actor.setAccelSurge === 'function') actor.setAccelSurge(smoothAccel);

      if (landHoldTimer > 0) {
        landHoldTimer = Math.max(0, landHoldTimer - dt);
      }

      // Automatic velocity-driven locomotion unless an explicit action override is held
      if (manualAction !== null) {
        if (actor.activeAction !== manualAction) {
          actor.setAction(manualAction);
        }
      } else if (!grounded) {
        const airAct = vy > 0.35 ? 'jump' : 'fall';
        if (actor.activeAction !== airAct) actor.setAction(airAct);
      } else if (horizSpeed > 0.18) {
        const locoAct = horizSpeed >= sprintSpeed * 0.86
          ? 'sprint'
          : (horizSpeed < maxRunSpeed * 0.52 ? 'walk' : 'run');
        actor.setMoveSpeedNormalized(horizSpeed / maxRunSpeed);
        if (actor.activeAction !== locoAct) actor.setAction(locoAct);
      } else if (landHoldTimer > 0) {
        if (actor.activeAction !== 'land') actor.setAction('land');
      } else if (PROCEDURAL_LOCOMOTION_SET.has(actor.activeAction)) {
        actor.setAction('idle');
      }

      if (contactShadow && contactShadow.material && contactShadow.material.uniforms) {
        const airFade = grounded ? 0.42 : Math.max(0.10, 0.34 - Math.max(0, group.position.y) * 0.08);
        contactShadow.material.uniforms.uOpacity.value = airFade;
        contactShadow.position.y = grounded ? 0.008 : Math.max(0.008 - group.position.y, -4.0);
      }

      actor.update(dt);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      actor.dispose();
      if (contactShadow) {
        contactShadow.geometry.dispose();
        contactShadow.material.dispose();
        if (contactShadow.parent) contactShadow.parent.remove(contactShadow);
      }
      if (studioLight) studioLight.dispose();
      if (group.parent) group.parent.remove(group);
    }
  };
}

export const SlopAvatarSDK = Object.freeze({
  version: SLOP_AVATAR_SDK_VERSION,
  DEFAULT_CONFIG: SLOP_AVATAR_DEFAULT_CONFIG,
  GLB_ALLOWLIST: SLOP_AVATAR_GLB_ALLOWLIST,
  PALETTES: SLOP_AVATAR_PALETTES,
  CROWN_TRANSFORMS: SLOP_AVATAR_CROWN_TRANSFORMS,
  ANIMATIONS: SLOP_AVATAR_ANIMATIONS,
  EXPRESSIONS: SLOP_AVATAR_EXPRESSIONS,
  CAMERA_PRESETS: SLOP_AVATAR_CAMERA_PRESETS,
  BONE_SOCKETS: SLOP_AVATAR_BONE_SOCKETS,
  POSES: SLOP_AVATAR_POSES,
  UPPER_BODY_ACTIONS: SLOP_AVATAR_UPPER_BODY_ACTIONS,
  normalizeAvatarConfig,
  resolveSlopAvatarGlbSlots,
  parseSlopAvatarGlb,
  decodeSlopAvatarGlb,
  clearSlopAvatarGlbCache,
  createSlopStudioLighting,
  createSlopAvatarActor,
  mountSlopAvatarStage,
  spawnPlayableSlopAvatar
});

export default SlopAvatarSDK;
