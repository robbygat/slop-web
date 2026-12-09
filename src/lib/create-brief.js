export const CREATE_SPARKS = [
 {id:'rooftop-hop',title:'Rooftop edge hopper',idea:'An arcade runner where a tiny runner leaps between neon billboards in the rain. Land near the edge for a x3 multiplier, dive through glass shortcuts, and make restarts instant.'},
 {id:'junk-stacker',title:'Wobbly cargo stacker',idea:'A physics game where a crane drops wild objects onto a rolling cart. Balance the towering stack over bumps, catch golden crates for bonus points, and survive sudden gusts of wind.'},
 {id:'mirror-relay',title:'Prism mirror puzzle',idea:'A crisp puzzle game where you rotate glass prisms to split and redirect a glowing laser into crystal targets in as few moves as possible.'},
 {id:'drift-canyon',title:'Sunset canyon drift',idea:'A one-thumb arcade drifter down a tight coastal switchback. Hold to slide around hairpins, skim guardrails to charge nitro, and overtake rival AI racers.'},
 {id:'grapple-tower',title:'Magnet grapple climb',idea:'A vertical slingshot climber where you fire a magnetic tether onto swinging girders and launch yourself above rising lava. Chain mid-air catches without touching a wall.'},
 {id:'orbit-slingshot',title:'Gravity orbit slingshot',idea:'Tap to launch a capsule from planet to planet using real orbital gravity. Skim close to atmospheres for speed boosts while dodging shattered asteroid rings.'},
 {id:'pinball-dungeon',title:'Pinball boss breaker',idea:'A kinetic vertical pinball battler where twin bumpers launch glowing orbs into shifting fortress shields and angry CPU turrets before the floor drops.'},
 {id:'submarine-cave',title:'Abyss sonar dive',idea:'Pilot a tiny yellow sub through glowing coral tunnels. Tap to pulse sonar that briefly reveals hidden pearl currents and wakes sleeping giant squid.'},
 {id:'sushi-slice',title:'Zero-gravity blade dojo',idea:'Swipe to carve flying ceramic targets along exact cut angles while dodging decoy bombs. Land dead-center splits to slow time and stack huge combos.'},
 {id:'domino-bowl',title:'Clifftop giant bowling',idea:'Hurl a heavy marble down a floating island lane packed with domino bridges, wind fans, and exploding barrels to topple 200 pins in one chaotic roll.'},
 {id:'brawl-ice',title:'Ice rink bumper sumo',idea:'A snappy top-down arena showdown on a shrinking glacier. Dash and curve your hits to knock 7 rival AI bots into the freezing sea before the ice cracks.'},
 {id:'paper-glider',title:'Thermal paper plane',idea:'Glide a folded paper plane out a sunlit bedroom window, catch warm updrafts over rooftops and clotheslines, and thread tiny ring gates for speed streaks.'},
 {id:'magnet-puzzle',title:'Polarity cube shifter',idea:'Swipe to slide magnetized blocks across a floating mosaic board. Matching poles snap together and clear; opposite poles push neighbors across gaps.'},
 {id:'meteor-volley',title:'Neon paddle curve volley',idea:'A fast 3D tunnel ping-pong duel against an escalating AI rival. Flick your paddle at impact to whip wild curveballs and smash glowing multiplier panels.'},
 {id:'tornado-chase',title:'Supercell storm chaser',idea:'Tear across dusk plains in a rugged rover chasing a giant tornado. Stay close to the funnel for maximum data points while dodging airborne barns and fences.'},
 {id:'sand-carve',title:'Sand tunnel cascade',idea:'Drag to carve smooth channels through layered pastel sand so cascading glowing marbles bypass hazards, pick up multiplier gems, and pour into the vault.'},
 {id:'jetpack-heist',title:'Laser vault jetpack',idea:'Hold to thrust through a rotating zero-gravity security vault. Flip switches mid-flight, dodge sweeping beams, and grab the diamond core before lockdown.'},
 {id:'tower-topple',title:'Slingshot island collapse',idea:'Pull back and fire weighted spheres at playful wooden forts perched on sky islands. Trigger chain-reaction collapses into the clouds using as few shots as possible.'},
];

export function nextRandomIdea(current = '') {
 const pool = CREATE_SPARKS.filter(item => item.idea && item.idea !== current.trim());
 const pick = pool[Math.floor(Math.random() * pool.length)] || CREATE_SPARKS[0];
 return pick.idea;
}

const TARGETS = {mobile:'phone',desktop:'desktop','cross-platform':'phone and desktop'};
export function createBuildPrompt({idea,target='cross-platform'}={}) {
 const brief=typeof idea==='string'?idea.trim():'';
 if(!brief||brief.length>1200||!Object.hasOwn(TARGETS,target))return '';
 return `Build a polished Slop game for ${TARGETS[target]}. Send me a private playtest first.

GAME IDEA
${brief}

BUILD AND TEST
1. Call slop_game_template with target_platform "${target}". Follow its instructions and keep the canonical slop.js unchanged. Single-player games may freely include CPU/AI rivals or bots.
2. Make the core action satisfying in the first few seconds. Use clear ${target==='mobile'?'touch':target==='desktop'?'keyboard and pointer':'touch, keyboard, and pointer'} controls, a compact centered score HUD, real game-over scoring, and instant restart. Keep the full playfield readable across the chosen screens. Render actual moving gameplay for Slop’s video recorder.
3. Let Slop own all shell chrome: never build in-game Pause, Mute, Settings, Menu, Start, Restart, or How-to-Play DOM buttons or multi-word instruction walls. At most one 2–4 word control hint that vanishes on first input.
4. Test controls, scoring, game over, and restart. Run slop_check_bundle with target_platform "${target}" and fix its problems before sending.

PRIVATE HANDOFF
5. Check slop_connection_status. If approval is needed, call slop_pair, show me the returned link, and wait for me to approve the connection myself.
6. Send the complete bundle with slop_send_draft, target_platform "${target}", and publish: false. Keep project_id stable for later revisions and increase revision for each update.
7. Show me the submission result and ask me to open my Create inbox at https://slop.game/create to playtest. Wait for my feedback. Do not call slop_publish or request public publication.`;
}
