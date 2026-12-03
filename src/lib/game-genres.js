// Official Slop.game category taxonomy aligned with slop-mobile Discover categories.
export const GAME_GENRES=[
 ['all','All'],
 ['action','Action'],
 ['runner','Runner'],
 ['racing','Racing'],
 ['puzzle','Puzzle'],
 ['sports','Sports'],
 ['arcade','Arcade'],
 ['multiplayer','Multiplayer'],
];

const SPORTS_TITLE=/\b(mega bowl|bowling|rack rush|cue clash|pocket putt|goal keeper|ping pong|flappy dunk|golf|void pong)\b/i;
const SPORTS_TEXT=/\b(bowling ball|clifftop lane|cue ball|speed pool|neon pool|ping pong|tunnel pong|paddle and swipe|goalkeeper|goal keeper|curlers|knuckleballs|mini-golf|putt|five tiny greens|basketball|hoops|swishes|soccer|tennis|baseball|hockey|volleyball|billiards|8-ball|snooker)\b/i;

const RACING_TITLE=/\b(drift|redline|rally storm|kart|mega ramp|toy track|edge stop|dead lanes|interstate getaway|getaway|pile-up|coast racer|neon velocity|riptide|traffic run|ridge rumble|moto flip|neon rider|twister)\b/i;
const RACING_TEXT=/\b(drift|drifting|rally car|superbike|lane-split|wheelie|kart|racing|racer|stunt car|die-cast car|toy car|coastal highway|night highway|thread traffic|outrun cops|race track|grand prix|burn boost|one car cause|wobbly jeep|motocross|floor it, release to stop|thread your car|powerboat racing|hold to brake, swipe up to boost)\b/i;

const PUZZLE_TITLE=/\b(sort|merge|2048|puzzle|triple tile|roller splat|pull the pin|tap away|block burst|gem cascade|sand drop|sand balls|hole people|marble spiral|hex harvest|bus jam|parking panic|bubble blast|ricochet relay|save the doge|rope snip)\b/i;
const PUZZLE_TEXT=/\b(match[- ]?3|match 3|2048|merge|water sort|coin sort|hexa sort|nut sort|screw colored nuts|pull the pin|tap away|paint the whole maze|triple tile|fill rows or columns|swap jewels|pop 3\+|numbered balls|colored hole|coloured sand|dig tunnels through colorful sand|bus to drive it out|jammed lot|drive them out of a jammed|sudoku|chess|checkmate|solitaire|crossword|nonogram|minesweeper|marble spiral|mahjong|hex orchard|link matching|parking jam|unblock|tetris|turn the mirrors|trace the beam|draw one line to shield|cut the ropes)\b/i;

const ARCADE_TITLE=/\b(color bump|peg royale|peg bloom|neon pinball|slop flip|bottle flip|helix plunge|stack smash|tiles hop|wobble tower|spiral roll|ballz|stax|sky stack|stack port|snake|zigzag|bot tumble|slopcraft)\b/i;

const ACTION_TITLE=/\b(brawl|gunner|clash|swarm|tank|archer|arrow hero|knife|slash|slice|paper duel|ball blast|bastion|bullseye|slow-mo shot|whirl riot|hole rush|evolve\.io|sumo|still frame|sky ace|mr bullet|johnny trigger|mob cannon|mega worm|deadline|dungeon panic|sloppy zombies|fish eat fish|rift runner|umbral red|neon drone arena)\b/i;
const ACTION_TEXT=/\b(shoot|shooter|auto-shoot|auto-fire|auto-blast|blaster|bullet|laser|gun|turret|tank|tanks|brawler|zombie survival|zombie horde|zombies|boss|squadron|slice juicy fruit|slice glowing|slice apples|slash|katana|knife|knives|spears|axes|cut-paper pop-up duel|combat|battle|fortress|defend|slimes|archer|thunk the arrow|grumpy numbered boulders|cannon|shred|swallow cones|suck up people|black hole|eat berries|gulp smaller|knock \d+ rivals|sumo|blue mob|grow your mob|grow your crowd|crush red|stickmen|shatter terracotta|time moves only when you move|lead the moving targets|lob shells|sand worm|roguelike|sniper|on-rails space shooter|clone close, leap far|creature-taming rpg)\b/i;

const RUNNER_TITLE=/\b(flappy|bird|jump|surfy|run infinite|stumble run|plank run|relic run|roof rails|runner|kickflip|skatopia|flight|horizon|proximity|whiteout|avalanche|skyline|rail|dash|gravity|gecko|swell|split skies|cube surfer|road cross|courier|diamond hop|rocket rascal|aqua slide|sunrise wings|stickman hook|sprigbound|iceline|bridge race|afterburner|lagoon|grind|paperwing|low pull|dune glide|hop street)\b/i;
const RUNNER_TEXT=/\b(flap|flapping|wall-jumps?|remix of zombie jump|remix of alien jump|subway surfers|floating ledges|sky creature|wingsuit|snowboard|skate|skating|kickflip|voxel road|endless run|auto-runs|rooftop runner|switch tracks|jungle temple|space tube|flip gravity|jetpack|drone through|fighter jet|chill voxel flight|giant wave|surf a tower|planks as you run|sky rails|straddle forks|jump spikes|smacks a wall|gecko|collapsing data vault|green pipes|sky reefs|water slide|candy obstacle|dive down watercolor hills|double jump|bouncy critter|grapple the nearest hook|ice climbing|swing that axe|floating garden|reach the sunlit crown|glide a paper plane|base jump|sandboard|across roaring traffic)\b/i;

const EXPLICIT_CATEGORY={
 racing:'racing',racer:'racing',
 runner:'runner',subway:'runner',platformer:'runner',flappy:'runner',jetpack:'runner',crossy:'runner',
 puzzle:'puzzle',merge:'puzzle',tiles:'puzzle',memory:'puzzle',bubble:'puzzle',
 shooter:'action',arena:'action',slice:'action',action:'action',
 pong:'sports',sports:'sports',
};

export function primaryGenre(game){
 if(!game)return 'arcade';
 const name=String(game.name||'').trim();
 const desc=String(game.description||'').trim();
 const cat=String(game.category||'').trim().toLowerCase();
 const text=`${name} ${desc}`;

 // Specific title matches run first so stray description words (e.g. "arrow keys", "bowling pins", "saws that slice") never misclassify.
 if(SPORTS_TITLE.test(name))return 'sports';
 if(RACING_TITLE.test(name))return 'racing';
 if(PUZZLE_TITLE.test(name))return 'puzzle';
 if(ARCADE_TITLE.test(name))return 'arcade';
 if(ACTION_TITLE.test(name))return 'action';
 if(RUNNER_TITLE.test(name))return 'runner';

 if(SPORTS_TEXT.test(text))return 'sports';
 if(RACING_TEXT.test(text))return 'racing';
 if(PUZZLE_TEXT.test(text))return 'puzzle';
 if(ACTION_TEXT.test(text))return 'action';
 if(RUNNER_TEXT.test(text))return 'runner';
 if(Object.hasOwn(EXPLICIT_CATEGORY,cat))return EXPLICIT_CATEGORY[cat];
 return 'arcade';
}

export function gameGenres(game){
 if(!game)return [];
 const tags=[primaryGenre(game)];
 if(game.multiplayer_mode)tags.push('multiplayer');
 return tags;
}

export function matchesGenre(game,genre){
 if(!genre||genre==='all')return true;
 if(genre==='multiplayer')return Boolean(game?.multiplayer_mode);
 return primaryGenre(game)===genre;
}
