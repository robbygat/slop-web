import test from 'node:test';
import assert from 'node:assert/strict';
import {GAME_GENRES,gameGenres,matchesGenre} from '../src/lib/game-genres.js';

test('genre catalog covers core player genres and classifies community games accurately',()=>{
 assert.deepEqual(GAME_GENRES.map(([id])=>id),['all','arcade','3d','racing','puzzle','action','multiplayer']);
 assert.equal(matchesGenre({name:'Tap Away 3D',description:'Clear the 3D blocks'},'3d'),true);
 assert.equal(matchesGenre({name:'Tap Away 3D',description:'Clear the 3D blocks'},'puzzle'),true);
 assert.equal(matchesGenre({name:'Redline Drift',description:'Fast car racing'},'racing'),true);
 assert.equal(matchesGenre({name:'Brawl Arena',description:'Wave combat shooter'},'action'),true);
 assert.equal(matchesGenre({name:'Slop Jump',description:'Endless hop'},'arcade'),true);
 assert.equal(matchesGenre({name:'Checkers Live',multiplayer_mode:'turn_based'},'multiplayer'),true);
 assert.equal(matchesGenre({name:'Solo Hopper',multiplayer_mode:null},'multiplayer'),false);
 assert.ok(gameGenres({name:'Mystery Oddity',description:'Something totally unique'}).includes('arcade'));
});
