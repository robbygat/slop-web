import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {gameTemplate,AVATAR_SDK_GUIDE,AVATAR_ANIMATION_CONTRACT} from '../game-template.mjs';import {validateDraft} from '../../supabase/functions/slop-mcp/contract.mjs';
import {checkBundle} from '../bundle-check.mjs';
test('World template is fully admitted with composed runtime and waits for both save scopes before rendering',async()=>{
 const template=await gameTemplate({game_type:"single-player",persistent:true,target_platform:'mobile'});
 const checked=await checkBundle(template.files,{target_platform:'mobile'});assert.deepEqual(checked.problems,[]);
 const draft=await validateDraft({project_id:'11111111-1111-4111-8111-111111111111',request_id:'22222222-2222-4222-8222-222222222222',revision:1,name:'World',files:template.files});assert.equal(draft.persistent,true);
 let deliver,tick,created=0,ready=0,checkpoints=0,commits=0;
 const save={run:{floor:1,steps:0},profile:{bestFloor:1,totalSteps:0},commit(){commits++;},checkpoint(){checkpoints++;}};
 const input={pressed:false,keys:new Set()},ctx=new Proxy({},{get:()=>()=>{},set:()=>true});
 vm.runInNewContext(template.files['game.js'],{Math,console,Slop:{persist:()=>new Promise(resolve=>deliver=resolve),create:()=>{created++;return{ctx};},input,onRestart(){},loop:callback=>tick=callback,score(){},finished(){},ready:()=>ready++}});
 assert.equal(created,0);assert.equal(ready,0);deliver(save);await new Promise(resolve=>setImmediate(resolve));
 assert.equal(created,1);tick({time:0,width:320,height:568});assert.equal(ready,1);
 input.pressed=true;for(let n=0;n<5;n++)tick({time:n,width:320,height:568});assert.equal(commits,5);assert.equal(checkpoints,1);assert.equal(save.run.floor,2);assert.equal(save.profile.bestFloor,2);
});
test('bundled template is a valid cross-platform draft with real ready/score/finish/restart lifecycle',async()=>{
 const template=await gameTemplate({game_type:'single-player'});assert.equal(template.runtime,'creator-v1');assert.equal(template.target_platform,'cross-platform');assert.equal(JSON.parse(template.files['slop-platform.json']).target_platform,'cross-platform');assert.match(template.files['index.html'],/name="slop-runtime" content="creator-v1"/);assert.match(template.files['index.html'],/name="slop-target" content="cross-platform"/);assert.match(template.files['slop.js'],/g\.Slop = Object\.freeze/);
 await validateDraft({project_id:'11111111-1111-4111-8111-111111111111',request_id:'22222222-2222-4222-8222-222222222222',revision:1,name:'Template',files:template.files});
 let tick,restart,painted=false,ready=0,finished=[];const scores=[];const input={pressed:false,keys:new Set()};const ctx=new Proxy({fillRect(){painted=true;}},{get:(obj,key)=>obj[key]||(()=>{})});
 vm.runInNewContext(template.files['game.js'],{Math,Slop:{create:()=>({ctx}),input,onRestart:fn=>restart=fn,loop:fn=>tick=fn,ready:()=>{assert.ok(painted);ready++;},score:s=>scores.push(s),finished:s=>finished.push(s),haptic:()=>{}}});
 tick({time:0,width:360,height:640});assert.equal(ready,1);assert.deepEqual(finished,[]);
 input.pressed=true;for(let i=0;i<12;i++)tick({time:i,width:360,height:640});assert.equal(ready,1);assert.deepEqual(finished,[10]);assert.equal(scores.at(-1),10);
 restart();input.pressed=false;tick({time:0,width:360,height:640});assert.equal(scores.at(-1),0);
});
test('template seals each supported target into its HTML and metadata',async()=>{for(const target of ['mobile','desktop','cross-platform']){const template=await gameTemplate({game_type:"single-player",target_platform:target});assert.equal(template.target_platform,target);assert.equal(JSON.parse(template.files['slop-platform.json']).target_platform,target);assert.match(template.files['index.html'],new RegExp(`name="slop-target" content="${target}"`));assert.match(template.instructions,target==='desktop'?/keyboard and mouse/:target==='mobile'?/touch-first/:/equivalent touch controls/);}await assert.rejects(()=>gameTemplate({game_type:"single-player",target_platform:'console'}),/Choose mobile/);});
test('template tells agents to keep the HUD terse and the playfield inside the feed safe zone',async()=>{const {instructions,files}=await gameTemplate({game_type:"single-player",target_platform:'mobile'});for(const rule of [/one big score or number near top-center/,/at most 4 words and disappears on the first input/,/1-2 words/,/centered ~80% of the width/,/slightly wide/,/no "SCORE:"/])assert.match(instructions,rule);assert.doesNotMatch(files['game.js'],/bounces'|Tap 10 times/);});

test('avatar_world template passes checkBundle and validateDraft with 4-Layer Animation Engine, iOS GLB resolver, 8-player World SDK, and landscape portrait gate',async()=>{
 const template=await gameTemplate({game_type:'single-player',avatar_world:true,target_platform:'cross-platform'});
 assert.equal(template.avatar_world,true);
 assert.equal(template.persistent,true);
 assert.equal(template.runtime,'persistent-v1');
 assert.equal(AVATAR_ANIMATION_CONTRACT.layers.length,4);
 assert.equal(AVATAR_ANIMATION_CONTRACT.action_states.length+AVATAR_ANIMATION_CONTRACT.action_one_shots.length+AVATAR_ANIMATION_CONTRACT.action_reactions.length,36);

 // Must pass both local pre-flight checkBundle (0 problems, 0 warnings) and server validateDraft!
 const checked=await checkBundle(template.files,{target_platform:'cross-platform',game_type:'single-player'});
 assert.deepEqual(checked.problems,[]);
 assert.deepEqual(checked.warnings,[]);
 const draft=await validateDraft({project_id:'11111111-1111-4111-8111-111111111111',request_id:'22222222-2222-4222-8222-222222222222',revision:1,name:'Avatar World',game_type:'single-player',files:template.files});
 assert.equal(draft.persistent,true);

 // Check HTML & JS contract details
 const html=template.files['index.html'];
 const js=template.files['game.js'];
 assert.match(html,/name="slop-runtime" content="persistent-v1"/);
 assert.match(html,/class="swh-rotate"/);
 assert.match(js,/function resolveGlbBaseUrl\(/);
 assert.match(js,/slop-bridge:\/\/avatars\/glb/);
 assert.doesNotMatch(js,/\bSlopBridge\b/);
 assert.match(js,/maxPlayers:\s*8/);
 assert.match(js,/onPeerJoin/);
 assert.match(js,/onPeerLeave/);
 assert.match(js,/setTurnRate\(/);
 assert.match(js,/setState\(/);
 assert.match(js,/\.act\(/);
 assert.match(js,/onPose\('face'/);
 assert.match(js,/\.react\(/);
 assert.match(js,/pulseLight\.visible\s*=\s*true/);
 assert.match(js,/preserveDrawingBuffer:\s*true/);

 // Execute resolveGlbBaseUrl() in a mocked iOS WKWebView context to prove slop-bridge:// resolution!
 const fnSrc=js.slice(js.indexOf('function resolveGlbBaseUrl()'),js.indexOf('function shortestAngle'));
 const mockWin={
  location:{search:'',hostname:'slop.game',protocol:'https:'},
  SlopAvatarSDK:{},
  Slop:{mp:{emit(){}}},
  __slopPlayer:{id:'ios-user'},
 };
 const resolved=vm.runInNewContext(`const g=window;const params=new URLSearchParams('');${fnSrc};resolveGlbBaseUrl();`,{window:mockWin,URLSearchParams});
 assert.equal(resolved,'slop-bridge://avatars/glb');

 // Guide covers all 4 animation layers, creator-v1 hyphen rule, PointLight.visible rule, landscape + .swh-rotate, and natural-language workflow
 for(const pat of [
  /Layer 1/,/Layer 2/,/Layer 3/,/Layer 4/,
  /setTurnRate/,/onPose\('face'/,/actor\.react/,
  /resolveGlbBaseUrl/,/slop-bridge:\/\/avatars\/glb/,
  /content="creator-v1"/,/PointLight\.visible/,/\.swh-rotate/,
  /slop_send_draft/,/slop_publish/,/< 4 MB/
 ])assert.match(AVATAR_SDK_GUIDE,pat);
});
