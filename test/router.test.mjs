import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanUrlFromLegacy,gamePath,isSpaHref,parseRoute,profilePath,routeHref} from '../src/lib/router.js';

test('clean shareable paths resolve to the right screens without hashes',()=>{
 assert.equal(parseRoute({pathname:'/',search:'',hash:''}).path,'home');
 assert.equal(parseRoute({pathname:'/play',search:'',hash:''}).path,'feed');
 assert.equal(parseRoute({pathname:'/social',search:'',hash:''}).path,'social');
 assert.equal(parseRoute({pathname:'/create',search:'',hash:''}).path,'connect');
 assert.equal(parseRoute({pathname:'/multiplayer',search:'',hash:''}).path,'multiplayer');
 assert.equal(parseRoute({pathname:'/quests',search:'',hash:''}).path,'quests');
 assert.equal(parseRoute({pathname:'/shop',search:'',hash:''}).path,'shop');
 assert.equal(parseRoute({pathname:'/you',search:'',hash:''}).path,'you');
 assert.equal(parseRoute({pathname:'/download',search:'',hash:''}).path,'download');
});

test('/@username routes open that handle on Social and claimed game paths open on Home',()=>{
 const user=parseRoute({pathname:'/@rob_99',search:'',hash:''});
 assert.equal(user.path,'social');
 assert.equal(user.params.get('handle'),'rob_99');
 const game=parseRoute({pathname:'/night-drift',search:'',hash:''});
 assert.equal(game.path,'home');
 assert.equal(game.params.get('game'),'night-drift');
 const reservedGame=parseRoute({pathname:'/g/home',search:'',hash:''});
 assert.equal(reservedGame.path,'home');
 assert.equal(reservedGame.params.get('game'),'home');
 const challenge=parseRoute({pathname:'/play/flappy-duck',search:'?beat=163&by=rob',hash:''});
 assert.equal(challenge.path,'home');
 assert.equal(challenge.params.get('game'),'flappy-duck');
 assert.equal(challenge.params.get('beat'),'163');
 assert.equal(challenge.params.get('by'),'rob');
 const activity=parseRoute({pathname:'/activity',search:'',hash:''});
 assert.equal(activity.path,'social');
 assert.equal(activity.params.get('tab'),'activity');
 assert.equal(activity.canonical,'/social?tab=activity');
});

test('legacy hash routes and old creator routes canonicalize cleanly',()=>{
 assert.deepEqual(parseRoute({pathname:'/',search:'',hash:'#/feed'}).canonical,'/play');
 assert.deepEqual(parseRoute({pathname:'/',search:'',hash:'#/home?game=neon-rush'}).canonical,'/neon-rush');
 assert.deepEqual(parseRoute({pathname:'/',search:'',hash:'#/connect?id=abc&code=123'}).canonical,'/create?id=abc&code=123');
 assert.deepEqual(parseRoute({pathname:'/build',search:'',hash:''}).canonical,'/create');
 assert.deepEqual(cleanUrlFromLegacy('#/home?game=home'),'/g/home');
});

test('route helpers emit clean paths and keep static/external URLs out of SPA interception',()=>{
 assert.equal(routeHref('home'),'/');
 assert.equal(routeHref('feed'),'/play');
 assert.equal(routeHref('connect'),'/create');
 assert.equal(gamePath({slug:'voxel-drift',public_name:'night-drift'}),'/night-drift');
 assert.equal(profilePath({id:'11111111-2222-4333-8444-555555555555',username:'rob'}),'/@rob');
 assert.equal(profilePath({id:'11111111-2222-4333-8444-555555555555',username:'bad/name'}),'/social?player=11111111-2222-4333-8444-555555555555');
 assert.equal(isSpaHref('/play','https://slop.game'),true);
 assert.equal(isSpaHref('/@rob','https://slop.game'),true);
 assert.equal(isSpaHref('/privacy.html','https://slop.game'),false);
 assert.equal(isSpaHref('/privacy/','https://slop.game'),false);
 assert.equal(isSpaHref('/tos/','https://slop.game'),false);
 assert.equal(isSpaHref('/support/','https://slop.game'),false);
 assert.equal(isSpaHref('/about/','https://slop.game'),false);
 assert.equal(isSpaHref('/games/','https://slop.game'),false);
 assert.equal(isSpaHref('/games/racing/','https://slop.game'),false);
 assert.equal(parseRoute({pathname:'/play.html',search:'?slug=night-drift',hash:''}).canonical,'/night-drift');
 assert.equal(parseRoute({pathname:'/play.html',search:'',hash:''}).canonical,'/play');
 assert.equal(isSpaHref('https://play.google.com/store/apps/details?id=game.slop.api','https://slop.game'),false);
});
