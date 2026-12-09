// The nine Slop Worlds, in the order the homepage shows them. Descriptions are the ones live in
// the app's catalog.
//
// This list is also the picture manifest. For each World:
//   still  the 720x1280 JPEG shown on the homepage and on the World's own page
//   clip   optional: a silent loop that plays over the still
// To change a World's picture, change its `still` line. A World whose clip still shows its old
// look has no `clip`: a new still beats an old video. When a new clip is ready, add the line back.
export const WORLDS = [
  {id: 'sky_parkour_3d', name: 'Sky Parkour', desc: "Run the sky blocks. Don't fall in the lava.",
    still: '/media/worlds/sky_parkour_3d.jpg'},
  {id: 'slop_kart_3d', name: 'Slop Kart', desc: 'Hop in your kart. Drift, boost, and steal first place.',
    still: '/media/worlds/slop_kart_3d.jpg'},
  {id: 'brawl_plaza_3d', name: 'Brawl Plaza', desc: 'Grab a pulse blaster. Outplay the courtyard.',
    still: '/media/brawl_plaza_3d.jpg', clip: '/media/brawl_plaza_3d.mp4'},
  {id: 'crown_tag_3d', name: 'Crown Tag', desc: 'Dash, slash, and hold the golden crown to win.',
    still: '/media/crown_tag_3d.jpg', clip: '/media/crown_tag_3d.mp4'},
  {id: 'hex_drop_3d', name: 'Hex Drop', desc: 'Three stacked decks. Every tile drops beneath your feet.',
    still: '/media/hex_drop_3d.jpg', clip: '/media/hex_drop_3d.mp4'},
  {id: 'skyline_skate_3d', name: 'Skyline Skate', desc: 'Boost across Tokyo rooftops and chase golden sky rings.',
    still: '/media/skyline_skate_3d.jpg', clip: '/media/skyline_skate_3d.mp4'},
  {id: 'zombie_outbreak_3d', name: 'Zombie Outbreak', desc: 'Hold the courtyard. Survive endless waves with your squad.',
    still: '/media/zombie_outbreak_3d.jpg', clip: '/media/zombie_outbreak_3d.mp4'},
  {id: 'disaster_island_3d', name: 'Disaster Island', desc: 'Survive floods, meteors, tornadoes, and lightning.',
    still: '/media/disaster_island_3d.jpg', clip: '/media/disaster_island_3d.mp4'},
  {id: 'glass_bridge_3d', name: 'Glass Bridge', desc: "Pick the safe glass. Don't drop into the canyon.",
    still: '/media/glass_bridge_3d.jpg', clip: '/media/glass_bridge_3d.mp4'},
];
