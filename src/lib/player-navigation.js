// 5 core tabs for the mobile app dock: Home, Social, centered Slop Play, Create, You.
export const PLAYER_TABS = [
  ['home', 'Home', 'home'],
  ['social', 'Social', 'social'],
  ['feed', 'Play', 'play'],
  ['connect', 'Create', 'code'],
  ['you', 'You', 'user'],
];

// Full desktop navigation bar includes Multiplayer & Quests alongside the core destinations.
export const DESKTOP_TABS = [
  ['home', 'Home', 'home'],
  ['feed', 'Play', 'play'],
  ['social', 'Social', 'social'],
  ['multiplayer', 'Multiplayer', 'multiplayer'],
  ['quests', 'Quests', 'quest'],
  ['connect', 'Create', 'code'],
];

export function isLegacyCreationRoute(path) {
  return /^(?:build|create|studio|agent)(?:\/|$)/.test(path);
}

export function playerRoutePath(path) {
  if (isLegacyCreationRoute(path)) return 'connect';
  return !path || path === 'play' ? 'home' : path;
}
