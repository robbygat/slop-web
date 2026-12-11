import React,{useCallback,useEffect,useRef,useState} from 'react';
import {useAuth} from '../auth.jsx';
import {getSession,mcpRequest} from '../lib/supabase.js';
import {parsePairing,trustedEntry,UUID,SlopError} from '../lib/contracts.js';
import {Button,Loading,Modal,Notice} from '../components/ui.jsx';
import {Icon} from '../components/Icon.jsx';
import DitherHorizon from '../components/DitherHorizon.jsx';
import RobotPortrait from '../components/RobotPortrait.jsx';
import McpSetup from '../components/McpSetup.jsx';
import WebAiForge from '../components/WebAiForge.jsx';
import {McpDraftReview} from '../components/McpDraftReview.jsx';
import ManualPreviewRecorder from '../components/ManualPreviewRecorder.jsx';
import {mcpRecoveryError} from '../lib/mcp-publication-recovery.js';
import {mcpGameStates} from '../lib/mcp-publication.js';
import {mcpTargetLabel} from '../lib/mcp-platform.js';
import {mcpConnectionNotice} from '../lib/mcp-connection-notice.js';
import {createDraftPreparer} from '../lib/mcp-draft-preparation.js';
import {activeConnections,createPortalScope,latestDrafts,pendingPair,portalDraftView,savePendingPair,validConnection,validDraft,validatePortalPayload} from '../lib/mcp-portal.js';
import {gamePath} from '../lib/router.js';
import './connect.css';
import './creator-portal.css';

const future=value=>typeof value==='string'&&Number.isFinite(Date.parse(value))&&Date.parse(value)>Date.now();
const storage=()=>{try{return sessionStorage;}catch{return null;}};

function usePortalAccount(owner,scope,paused){
 const[data,setData]=useState(null),[loading,setLoading]=useState(!!owner),[error,setError]=useState(null);const mounted=useRef(true),inflight=useRef(0);
 const refresh=useCallback(async({quiet=false}={})=>{
  if(!owner)return;if(quiet&&(inflight.current||scope.busy))return;
  const current=scope.read();inflight.current++;if(!quiet)setLoading(true);setError(null);
  try{
   const expected=getSession();if(expected?.user?.id!==owner)throw new SlopError('account_changed');
   const[c,d]=await Promise.all([mcpRequest('slop-mcp','/connections'),mcpRequest('slop-mcp','/drafts')]);validatePortalPayload(c.connections,d.submissions);
   const gameStates=await mcpGameStates(d.submissions),liveGames={};
   for(const s of d.submissions){if(!['published','updating','pending_review'].includes(gameStates[s.game_id]))continue;const known=liveGames[s.project_id];if(!known||s.revision>known.revision)liveGames[s.project_id]={slug:s.slug,game_id:s.game_id,revision:s.revision,name:s.name,state:gameStates[s.game_id],digest:gameStates.digests?.[s.game_id]??null};}
   if(getSession()?.epoch!==expected.epoch||getSession()?.user?.id!==owner)throw new SlopError('account_changed');
   if(mounted.current&&current())setData({ownerId:owner,connections:c.connections,submissions:latestDrafts(d.submissions),gameStates,liveGames});
  }catch(e){if(mounted.current&&current())setError(mcpRecoveryError(e));}
  finally{inflight.current--;if(mounted.current&&current())setLoading(false);}
 },[owner,scope]);
 useEffect(()=>{mounted.current=true;void refresh();return()=>{mounted.current=false;scope.invalidate();};},[refresh,scope]);
 useEffect(()=>{if(!owner)return;const tick=()=>{if(!document.hidden&&!paused)void refresh({quiet:true});};const timer=setInterval(tick,10000);window.addEventListener('online',tick);document.addEventListener('visibilitychange',tick);return()=>{clearInterval(timer);window.removeEventListener('online',tick);document.removeEventListener('visibilitychange',tick);};},[owner,paused,refresh]);
 return {data:data?.ownerId===owner?data:null,loading,error,refresh};
}

export default function Connect({params}) {
 const{user,signIn,requireAuth}=useAuth();const scope=useRef(createPortalScope()).current;
 const preparer=useRef(null);if(!preparer.current)preparer.current=createDraftPreparer({request:mcpRequest});
 const[view,setView]=useState('inbox'),[filter,setFilter]=useState('all'),[setup,setSetup]=useState(false),[linkOpen,setLinkOpen]=useState(false),[link,setLink]=useState('');
 const[pairing,setPairing]=useState(null),[review,setReview]=useState(null),[error,setError]=useState(null),[busy,setBusy]=useState(null),[message,setMessage]=useState(''),[disconnect,setDisconnect]=useState(null);
 const[preview,setPreview]=useState(null),[recording,setRecording]=useState(null),[briefOpen,setBriefOpen]=useState(false);
 const account=usePortalAccount(user?.id,scope,!!preview||!!recording),data=account.data;
 const active=activeConnections(data?.connections),drafts=data?.submissions||[];
 const cards=drafts.map(d=>({draft:d,view:portalDraftView(d,data)}));
 const toPlaytest=cards.find(c=>c.view.group==='ready'&&!c.view.locked),toRecord=cards.find(c=>c.view.state==='published'&&c.view.published?.hasVideo===false),processing=cards.find(c=>c.view.automatic&&!['published','pending_review','private','rejected'].includes(c.view.state)),inReview=cards.find(c=>c.view.group==='review');
 function focusSection(id){requestAnimationFrame(()=>{const el=document.getElementById(id);el?.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});el?.querySelector('h2')?.focus({preventScroll:true});});}
 function startBrief(){setView('inbox');setBriefOpen(true);focusSection('create-launchpad');}
 function showInbox(){setView('inbox');focusSection('portal-inbox');}
 const nextMove=account.error?{icon:'refresh',title:'Let’s reconnect to your studio.',body:'Your latest games and connections could not be checked. Refresh to get the current status.',action:'Refresh studio',run:()=>account.refresh()}:
 !data?{icon:'refresh',title:'Opening your studio…',body:'Checking your connected apps and latest games.',action:'Checking…',disabled:true}:
 toPlaytest?{icon:'play',title:`${toPlaytest.draft.name} is ready for you.`,body:`Version ${toPlaytest.draft.revision} opens as a private playtest. Try it, send your agent feedback, and publish when it feels right.`,action:busy===toPlaytest.draft.submission_id?'Preparing…':'Playtest now',run:()=>openDraft(toPlaytest.draft)}:
 toRecord?{icon:'play',title:`Give ${toRecord.draft.name} its moving preview.`,body:'The game is published. Record its real gameplay to finish the video preview.',action:'Finish video preview',run:()=>setRecording(toRecord.view.published)}:
 processing?{icon:'refresh',title:'Your release is moving through Slop.',body:processing.view.label||'Slop is checking the publication status. Your inbox updates automatically.',action:'Check status',run:()=>account.refresh()}:
 inReview?{icon:'check',title:'Your game is in review.',body:'Your submission is confirmed. Its status updates here when review finishes.',action:'Open game inbox',run:showInbox}:
 active.length?{icon:'plus',title:'Your studio is connected. Make something great.',body:'Start with an idea below. Your app builds the game and drops a private playtest into your inbox.',action:'Start a game',run:startBrief}:
 {icon:'connect',title:'Connect your builder app once.',body:'Link your AI builder once, then send playable games straight into this studio.',action:'Connect an app',run:()=>setSetup(true)};
 const status=typeof message==='string'?message:mcpConnectionNotice(message,data?.connections,user?.id);
 useEffect(()=>{
   const incoming=parsePairing(`https://slop.game/mcp/pair#id=${params.get('id')||''}&code=${params.get('code')||''}`),pair=incoming||pendingPair(storage());
   if(pair){setPairing(pair);setLinkOpen(true);if(incoming){savePendingPair(storage(),pair);history.replaceState(null,'','/create');}}
 },[params.get('id'),params.get('code')]);
 async function perform(key,work){const operation=scope.begin(key);if(!operation)return;setBusy(key);setError(null);try{await work(operation.current);}catch(e){if(operation.current())setError(mcpRecoveryError(e));}finally{if(operation.current()){operation.finish();setBusy(null);void account.refresh();}}}
 function showPair(){setSetup(false);setLinkOpen(true);}
 async function inspect(pair=pairing){if(!pair||!requireAuth())return;await perform('inspect',async current=>{const c=await mcpRequest('slop-mcp',`/pair/review?pairing_id=${pair.id}&code=${pair.code}`);if(!validConnection(c)||c.pairing_id!==pair.id)throw new SlopError('invalid_response');if(current()){setReview(c);setLinkOpen(false);}});}
 async function approve(){if(!pairing||!review)return;await perform('approve',async current=>{const c=await mcpRequest('slop-mcp','/pair/confirm',{body:{pairing_id:pairing.id,code:pairing.code}});if(!validConnection(c)||c.pairing_id!==pairing.id||c.status!=='active'||!future(c.expires_at)||c.requires_confirmation!==false)throw new SlopError('invalid_response');if(current()){setPairing(null);setReview(null);savePendingPair(storage(),null);setMessage({connection_id:c.connection_id,owner_id:user.id});}});}
 async function openDraft(d){if(!requireAuth())return;await perform(d.submission_id,async current=>{if(!validDraft(d))throw new SlopError('invalid_response');const p=await preparer.current(d);if(!validDraft(p)||p.status!=='ready'||p.submission_id!==d.submission_id||p.digest!==d.digest||p.slug!==d.slug||!UUID.test(p.game_id)||!trustedEntry(p.preview_url,{preview:true,slug:d.slug})||!future(p.preview_expires_at))throw new SlopError('invalid_response');if(current()){const live=data.liveGames?.[d.project_id];setPreview(live&&live.game_id!==p.game_id?{...p,update_target:live}:p);}});}
 async function autoPublish(connection,enabled){await perform(connection.connection_id,async()=>{const result=await mcpRequest('slop-mcp','/connections/auto-publish',{body:{connection_id:connection.connection_id,enabled}});if(result.connection_id!==connection.connection_id||result.auto_publish!==enabled)throw new SlopError('invalid_response');});}
 async function revoke(){const connection=disconnect;if(!connection)return;await perform('disconnect',async current=>{const result=await mcpRequest('slop-mcp','/connections/revoke',{body:{connection_id:connection.connection_id}});if(result.connection_id!==connection.connection_id||result.status!=='revoked')throw new SlopError('invalid_response');if(current()){setDisconnect(null);setMessage(`${connection.client_name} is disconnected.`);}});}
 return <div className="creator-portal">
  <DitherHorizon palette="atelier" cellSize={6} intensity={0.36} className="studio-dither-bg"/>
  <header className="studio-bar">
   <div className="studio-bar-left">
    <h1>{user?'Studio':'Create'}</h1>
    {user&&<div className="studio-tabs" role="group" aria-label="Creator workspace"><button aria-pressed={view==='inbox'} onClick={()=>setView('inbox')}>Studio</button><button aria-pressed={view==='connections'} onClick={()=>setView('connections')}>Apps{active.length?` (${active.length})`:''}</button></div>}
   </div>
   <div className="studio-bar-actions">
    <button type="button" className="studio-ghost-btn" onClick={()=>setSetup(true)}><Icon name="connect" size={15}/><span>Connect app</span></button>
    <button type="button" className="studio-ghost-btn" onClick={showPair}><span>Paste link</span><Icon name="arrow" size={14}/></button>
   </div>
  </header>
  <Notice error={error||account.error} onRetry={()=>account.refresh()}/>{status&&<p className="success" role="status">{status}</p>}
  {pairing&&!review&&!linkOpen&&<div className="portal-pair-reminder"><Icon name="connect"/><span>Your connection is ready to review.</span><Button onClick={()=>user?inspect():signIn()} disabled={!!busy}>{user?'Review access':'Sign in to connect'}</Button></div>}
  <section className="mcp-hero-strip" aria-label="Build 3D Slop Avatar Worlds with MCP">
   <div className="mcp-hero-strip-body">
    <div className="mcp-hero-strip-kicker">Slop MCP 0.8.0 · 3D Avatar &amp; World Toolkit</div>
    <h2>Build 3D Slop Avatar Worlds from Claude Code, Cursor, Codex, or Antigravity.</h2>
    <p>Describe any 3D game in plain English — your agent builds with real customized 83-GLB Slop Avatars and drops a private playtest straight onto your phone.</p>
    <div className="mcp-hero-pills"><span>96 Mocap Clips</span><span>36 Blended Actions</span><span>2-Bone onPose IK</span><span>GPU Hair &amp; Cloth</span><span>8-Player World SDK</span></div>
   </div>
   <div className="mcp-hero-strip-actions">
    <Button onClick={()=>setSetup(true)}><Icon name="connect" size={16}/>Connect MCP &amp; Prompts</Button>
   </div>
  </section>
  {user&&toPlaytest&&<section className="creator-next-move" aria-label="Ready playtest"><span className="creator-next-icon"><Icon name={nextMove.icon} size={22}/></span><div><h2>{nextMove.title}</h2><p>{nextMove.body}</p></div><Button disabled={!!busy||nextMove.disabled} onClick={nextMove.run}>{nextMove.action}<Icon name="arrow" size={16}/></Button></section>}
  {(!user||view==='inbox')&&<WebAiForge key={user?.id||'guest'} connected={active.length>0&&!account.error} onOpenCodingApps={()=>setSetup(true)}/>}
  {!user?null:
  view==='inbox'?<section className="portal-inbox" id="portal-inbox"><div className="portal-inbox-heading"><div><h2 tabIndex={-1}>Your games.</h2><p>Your drafts, playtests, and published games, together.</p></div><Button variant="secondary small" icon="refresh" disabled={!!busy||account.loading} onClick={()=>account.refresh()}>Refresh</Button></div><div className="inbox-filters" role="group" aria-label="Filter games">{[['all','All games'],['ready','To playtest'],['review','In review'],['published','Published']].map(([id,label])=><button key={id} aria-pressed={filter===id} onClick={()=>setFilter(id)}>{label}</button>)}</div>
   {account.loading&&!data?<Loading label="Opening your game inbox…"/>:cards.filter(c=>filter==='all'||c.view.group===filter).length?<div className="portal-draft-grid">{cards.filter(c=>filter==='all'||c.view.group===filter).map(({draft:d,view:v},i)=><article className="portal-draft" key={d.submission_id}><div className={`portal-draft-art tone-${i%3}`}><span>{mcpTargetLabel(d.target_platform)}</span><RobotPortrait shell={['coin-op','liftoff','blocky'][i%3]} alt=""/><span className={`draft-state state-${v.group}`}>{v.badge}</span></div><div className="portal-draft-body"><h3>{d.name}</h3><span className="draft-version">Version {d.revision}</span><p>{v.label||(v.update?'A new version of your existing game.':v.state==='private'?'This game is private.':v.state==='rejected'?'This version needs changes. Send an update from your agent.':'Give it a spin. Your real gameplay becomes the preview.')}</p>{v.state==='published'?<a className="button secondary full" href={gamePath(v.applied?data.liveGames[d.project_id].slug:d.slug)}>Open published game <Icon name="arrow" size={17}/></a>:<Button className="full" disabled={!!busy||v.locked} onClick={()=>openDraft(d)}>{busy===d.submission_id?'Preparing your game…':v.locked?v.badge:v.action}<Icon name="play" size={17}/></Button>}{busy===d.submission_id&&<p className="draft-progress" role="status">Checking files and opening your private preview. Larger games may take a moment.</p>}{v.published?.hasVideo===false&&<Button variant="secondary full" disabled={!!busy} onClick={()=>setRecording(v.published)}>Finish video preview</Button>}</div></article>)}</div>:<div className="portal-empty"><RobotPortrait shell="core" alt=""/><h3>{filter==='all'?'Your first game starts with an idea.':'No games in this view yet.'}</h3><p>{filter==='all'?'Ask your coding app to make a game and send it to Slop. It arrives here, ready for you.':'Your game status updates automatically.'}</p><Button onClick={active.length?startBrief:()=>setSetup(true)}>{active.length?'Start a game brief':'Connect your coding app'}</Button></div>}
  </section>:<section className="portal-connections"><div className="portal-inbox-heading"><div><h2>Your creative toolkit.</h2><p>Choose which coding apps can send games to your Slop.</p></div><Button onClick={()=>setSetup(true)} icon="plus">Add app</Button></div>{active.length?<div className="portal-connection-list">{active.map(c=><article key={c.connection_id}><div className="connection-app-icon"><Icon name="code"/></div><div className="connection-main"><h3>{c.client_name}<span>Connected</span></h3><p>Access ends {new Date(c.expires_at).toLocaleDateString()}</p><label className="portal-auto-publish"><input type="checkbox" checked={c.auto_publish===true} disabled={!!busy} onChange={e=>autoPublish(c,e.target.checked)}/><span><strong>Publish automatically</strong><small>{c.auto_publish?'This app can publish its games. Slop captures their previews.':'You review and publish every game yourself.'}</small></span></label></div><button className="text-button" disabled={!!busy} onClick={()=>setDisconnect(c)}>Disconnect</button></article>)}</div>:<div className="portal-empty"><RobotPortrait shell="clicky" alt=""/><h3>Make room for your favorite coding app.</h3><p>Connect once. Your agent sends its games straight to your inbox.</p><Button onClick={()=>setSetup(true)}>Connect an app</Button></div>}<p className="portal-permissions"><Icon name="lock" size={16}/>Connected apps can send drafts. They can’t spend coins or change your account.</p></section>}
  {setup&&<Modal title="Connect your coding app" onClose={()=>setSetup(false)} className="portal-setup-modal"><McpSetup connected={active.length>0} onPair={showPair}/></Modal>}
  {linkOpen&&<Modal title="Connect your coding app" onClose={()=>setLinkOpen(false)} className="portal-pair-modal"><RobotPortrait shell="clicky" alt=""/><h3>Let’s make the connection.</h3><p>Paste the connection link your agent gave you. You’ll review its access before allowing it.</p><form onSubmit={e=>{e.preventDefault();const pair=parsePairing(link);if(!pair){setError(new SlopError('invalid_pairing'));return;}setPairing(pair);savePendingPair(storage(),pair);if(user)inspect(pair);else signIn();}}><label>Connection link<input type="url" value={link} onChange={e=>setLink(e.target.value)} placeholder="https://api.slop.game/…" required maxLength={2000} autoComplete="off"/></label><Button className="full" disabled={!!busy}>{busy==='inspect'?'Checking link…':user?'Review connection':'Sign in to connect'}</Button></form>{pairing&&<Button variant="secondary full" disabled={!!busy} onClick={()=>user?inspect():signIn()}>{user?'Review your saved connection':'Sign in for your saved connection'}</Button>}<Notice error={error}/></Modal>}
  {review&&<Modal title="Allow this app to connect?" onClose={()=>{if(!busy)setReview(null);}} className="portal-permission-modal"><div className="review-identity"><Icon name="connect" size={30}/><div><h3>{review.client_name}</h3><p>{user?.email}</p></div></div><p>Make sure this is the coding app you just set up.</p><ul className="permission-list"><li><Icon name="check"/>Send private games to your inbox</li><li><Icon name="check"/>Check the status of its own games</li><li><Icon name="lock"/>You control publishing</li></ul><p className="fine">Access lasts 30 days. Disconnect at any time.</p><Notice error={error}/><Button className="full" disabled={!!busy} onClick={approve}>{busy==='approve'?'Connecting…':'Allow connection'}</Button></Modal>}
  {disconnect&&<Modal title={`Disconnect ${disconnect.client_name}?`} onClose={()=>{if(!busy)setDisconnect(null);}}><p>Your games stay in Slop. This app will need a new connection to send more games.</p><Notice error={error}/><Button variant="secondary full" disabled={!!busy} onClick={revoke}>{busy?'Disconnecting…':'Disconnect app'}</Button></Modal>}
  {recording&&<ManualPreviewRecorder key={`${user?.id}:${recording.id}:${recording.releaseKey}`} game={recording} onClose={()=>{setRecording(null);void account.refresh();}}/>}
  {preview&&<McpDraftReview preview={preview} onClose={()=>setPreview(null)} onPublished={receipt=>{setPreview(null);setMessage(receipt.status==='published'?(receipt.videoPending?'Your game is published. Finish its video preview from the inbox.':'Your game and video preview are published.'):'Your game is in review. It joins the public feed after approval.');void account.refresh();}}/>}
 </div>;
}
