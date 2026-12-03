export const GAME_GENRES=[
 ['all','All'],
 ['arcade','Arcade'],
 ['3d','3D'],
 ['racing','Racing'],
 ['puzzle','Puzzle'],
 ['action','Action'],
 ['multiplayer','Multiplayer'],
];

const RULES={
 '3d':/\b3d\b|voxel|marble|sphere|orbit|tower|world|planet|flight|sky\s?ace|island|coaster|stadium|bowl|odyssey|cube|cube\s?run|helix|spiral\s?roll|going\s?balls|skatopia/i,
 racing:/race|racing|drift|kart|car|drive|driving|redline|coast|speed|turbo|moto|bike|rally|track|highway|rider|skate|skatopia|kickflip|roll|balls|run\s?infinite|nitro/i,
 puzzle:/puzzle|merge|match|tap\s?away|stack|tile|block|sort|color|slide|chess|word|sudoku|maze|hex|logic|drop|ballz|wobble|connect|link|brain|pop|bubble|brick|tetris|2048|craft/i,
 action:/brawl|clash|arena|zombie|dungeon|swarm|cannon|shoot|shooter|blast|battle|fight|combat|boss|ninja|sword|slash|slice|survival|defense|raid|mob|strike|war|gun|laser|space|alien|tank|mech|hero/i,
 arcade:/arcade|hop|jump|bounce|dash|flip|tap|rush|dodge|fall|spiral|flappy|snake|pong|break|smash|slice|score|endless|retro|hyper|slop|swing|climb|catch|pinball|bowling|bowl|golf|hoop|dunk/i,
};

export function gameGenres(game){
 if(!game)return [];
 const tags=new Set();
 const category=String(game.category||'').toLowerCase().trim();
 const text=`${game.name||''} ${game.description||''} ${game.slug||''}`.toLowerCase();
 if(game.multiplayer_mode)tags.add('multiplayer');
 if(game.persistent)tags.add('3d');
 if(category&&Object.hasOwn(RULES,category))tags.add(category);
 if(category==='survival')tags.add('action');
 if(category==='simulation'||category==='idle')tags.add('arcade');
 for(const[genre,pattern]of Object.entries(RULES)){
  if(pattern.test(text))tags.add(genre);
 }
 if(!tags.size||(!tags.has('multiplayer')&&tags.size===0))tags.add('arcade');
 return [...tags];
}

export function matchesGenre(game,genre){
 if(!genre||genre==='all')return true;
 if(genre==='multiplayer')return Boolean(game?.multiplayer_mode);
 return gameGenres(game).includes(genre);
}
