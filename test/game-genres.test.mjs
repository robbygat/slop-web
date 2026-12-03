import test from 'node:test';
import assert from 'node:assert/strict';
import {GAME_GENRES,gameGenres,matchesGenre,primaryGenre} from '../src/lib/game-genres.js';

test('genre catalog matches the official mobile Discover taxonomy',()=>{
 assert.deepEqual(GAME_GENRES.map(([id])=>id),['all','action','runner','racing','puzzle','sports','arcade','multiplayer']);
});

test('real Slop games classify into accurate, non-overlapping primary genres',()=>{
 assert.equal(primaryGenre({name:'Night Drift',description:'swipe to drift left and right and dodge traffic on a foggy night'}),'racing');
 assert.equal(primaryGenre({name:'Ping Pong Rally',description:'DRAG your paddle and SWIPE through the ball to return it.'}),'sports');
 assert.equal(primaryGenre({name:'Mega Bowl',description:'One giant bowling ball vs 1,000 pins!'}),'sports');
 assert.equal(primaryGenre({name:'Roller Splat',description:'Swipe to roll the paint ball. Paint the whole maze!'}),'puzzle');
 assert.equal(primaryGenre({name:'Tap Away 3D',description:'TAP a glossy block to launch it along its arrow'}),'puzzle');
 assert.equal(primaryGenre({name:'Zombie Jump',description:'One-tap zombie wall-jumps up a deadly rising tower.'}),'runner');
 assert.equal(primaryGenre({name:'Flappy Duck',description:'Tap to flap a duck through tricky gaps in a glossy arcade run.'}),'runner');
 assert.equal(primaryGenre({name:'Brawl Arena',description:'Desert showdown! Auto-blast the nearest brawler.'}),'action');
 assert.equal(primaryGenre({name:'Rift Runner',description:'Cinematic on-rails space shooter. Click/hold fires lasers.'}),'action');
 assert.equal(primaryGenre({name:'Roof Rails',description:'Drag left/right to steer a rooftop runner. Dodge saws that slice it.'}),'runner');
 assert.equal(primaryGenre({name:'Run Infinite',description:'The original June desktop gravity runner. A/D or arrow keys steer around the tunnel; Space jumps.'}),'runner');
 assert.equal(primaryGenre({name:'Sticky Gecko',description:'SWIPE and your gecko rockets until it SMACKS a wall. Dodge darts and bats.'}),'runner');
 assert.equal(primaryGenre({name:'Color Bump',description:'Drag to roll your ball 1:1. Topple towers, dominoes and bowling pins with real physics.'}),'arcade');
 assert.equal(primaryGenre({name:'Peg Royale',description:'Neon pachinko duel for 2 online players. Every peg you light pays, bombs chain.',multiplayer_mode:'match'}),'arcade');
 assert.equal(primaryGenre({name:'Twister',description:'Chase a monstrous tornado. Drag to steer, hold to brake, swipe up to boost.'}),'racing');
 assert.equal(primaryGenre({name:'Stax',description:'Tap to place luminous glass panes and build a precarious dawn tower.'}),'arcade');
 assert.equal(primaryGenre({name:'Bot Tumble',description:'A giant boot kicks BOLT off the summit!'}),'arcade');
 assert.equal(matchesGenre({name:'Cue Clash',description:'2-player neon pool duel',multiplayer_mode:'match'},'multiplayer'),true);
 assert.equal(matchesGenre({name:'Cue Clash',description:'2-player neon pool duel',multiplayer_mode:'match'},'sports'),true);
 assert.deepEqual(gameGenres({name:'Mystery Oddity',description:'Something totally unique'}),['arcade']);
});
