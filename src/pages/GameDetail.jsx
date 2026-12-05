import React,{lazy,useEffect,useRef,useState} from 'react';
import {comments,postComment,likeGame,likedGames,socialCounts} from '../lib/catalog.js';
import {gameEntry,previewVideo} from '../lib/contracts.js';
import {useAuth} from '../auth.jsx';
import {Button,IconButton,Modal,Notice,Slop,useAsync} from '../components/ui.jsx';
import {Icon} from '../components/Icon.jsx';
import PhoneCode from '../components/PhoneCode.jsx';
import {GamePlayer} from '../components/GamePlayer.jsx';
import {canonicalGameUrl} from '../lib/game-links.js';
import {gamePath,navigate,profilePath,SAFE_HANDLE} from '../lib/router.js';
import {gameFormat} from '../lib/game-format.js';
import {gamePlatform} from '../lib/game-platforms.js';
import {findGifs} from '../lib/giphy.js';
import {safeGifUrl} from '../lib/giphy-contracts.js';
import {loadFeedCrown} from '../lib/leaderboard.js';
import {isCurrentScoreSavedEvent} from '../lib/score-saved-event.js';
import {getSession} from '../lib/supabase.js';
import GameCrown from '../components/GameCrown.jsx';
import OfflineGameButton from '../components/OfflineGameButton.jsx';
import RemixTreeModal from '../components/RemixTreeModal.jsx';
import {REMIX_MUTATORS,buildMutatorPrompt,savePendingRemix} from '../lib/remix-mutators.js';
import './game-detail.css';
const ManualPreviewRecorder=lazy(()=>import('../components/ManualPreviewRecorder.jsx'));

export default function GameDetail({game,onClose,discussionOnly=false,onPrevious,onNext,onScore,backLabel='Back to games'}){
 const{user,requireAuth}=useAuth();
 const player=useRef(null),leaving=useRef(false);
 const[liked,setLiked]=useState(false),[likeBusy,setLikeBusy]=useState(false),[text,setText]=useState(''),[posting,setPosting]=useState(false),[error,setError]=useState(null),[shared,setShared]=useState(false),[embedCopied,setEmbedCopied]=useState(false),[phone,setPhone]=useState(false),[treeOpen,setTreeOpen]=useState(false),[liveScore,setLiveScore]=useState(0);
 const[gifOpen,setGifOpen]=useState(false),[gifQuery,setGifQuery]=useState(''),[gifs,setGifs]=useState([]),[gifLoading,setGifLoading]=useState(false),[selectedGif,setSelectedGif]=useState(null);
 const [recordPreview,setRecordPreview]=useState(false);
 const [details,setDetails]=useState(discussionOnly);
 const challenge=(()=>{try{const p=new URLSearchParams(window.location.search);const rawBeat=Number(p.get('beat'));const rawBy=(p.get('by')||'').replace(/^@/,'');return Number.isSafeInteger(rawBeat)&&rawBeat>0?{beat:rawBeat,by:SAFE_HANDLE.test(rawBy)?rawBy:null}:null;}catch{return null;}})();
 const mayRecord=!!user&&!user.is_anonymous&&game.owner_id===user.id&&game.status==='published';
 const socialId=game.slug;
 const crown=useAsync(()=>loadFeedCrown(game.slug),[game.id,game.slug,user?.id]);
 const holder=crown.data??(crown.loading||crown.error?undefined:null);
 const handlePlayerEvent=event=>{
  if(event.type==='score'){const s=Number(event.value??event.score);if(Number.isSafeInteger(s)&&s>=0)setLiveScore(s);}
  if(['finished','gameOver','over'].includes(event.type)){const s=Number(event.score??event.value);if(Number.isSafeInteger(s)&&s>=0)setLiveScore(s);onScore?.();}
  if(isCurrentScoreSavedEvent(event,{game,session:getSession()})){crown.refresh();onScore?.();}
 };
 const thread=useAsync(()=>details?comments(socialId):Promise.resolve(null),[game.id,user?.id,details]);const counts=useAsync(()=>details?socialCounts([socialId]):Promise.resolve(null),[game.id,liked,details]);
 useEffect(()=>{let alive=true;setLiked(false);setLiveScore(0);if(user&&details)likedGames().then(rows=>{if(alive)setLiked(rows.some(r=>r.game_id===socialId||r.game_id===game.id));}).catch(()=>{});return()=>{alive=false;};},[user?.id,game.id,details]);
 async function toggle(){if(!requireAuth())return;setLikeBusy(true);setError(null);try{await likeGame(socialId,!liked,game.id);setLiked(v=>!v);}catch(e){setError(e);}finally{setLikeBusy(false);}}
 async function loadGifs(query=''){if(!requireAuth())return;setGifLoading(true);setError(null);try{setGifs(await findGifs(query));}catch(e){setError(e);}finally{setGifLoading(false);}}
 async function comment(e){e.preventDefault();if(!requireAuth()||(!text.trim()&&!selectedGif))return;setPosting(true);setError(null);try{await postComment(socialId,text,selectedGif?.url||null);setText('');setSelectedGif(null);setGifOpen(false);thread.refresh();}catch(e){setError(e);}finally{setPosting(false);}}
 async function share(){const url=canonicalGameUrl(game);try{if(navigator.share)await navigator.share({title:game.name,url});else await navigator.clipboard.writeText(url);setShared(true);}catch(e){if(e.name!=='AbortError')setError(new Error('Could not share this game. Copy its page address instead.'));}}
 async function copyEmbed(){const code=`<iframe src="https://slop.game/embed/${encodeURIComponent(game.slug)}" width="420" height="720" style="border:0;border-radius:16px" allowfullscreen></iframe>`;try{await navigator.clipboard.writeText(code);setEmbedCopied(true);setTimeout(()=>setEmbedCopied(false),2800);}catch{setError(new Error('Could not copy embed code.'));}}
 async function leave(action){if(leaving.current)return;leaving.current=true;try{await player.current?.flush();action?.();}catch(cause){setError(cause);}finally{leaving.current=false;}}
 async function remix(mutator=null){await leave(()=>{const prompt=mutator?buildMutatorPrompt(game,mutator):`A game inspired by "${game.name}"${game.description?` (${game.description.slice(0,180)})`:''}, with a fresh twist: `;savePendingRemix({slug:game.slug,name:game.name,description:game.description||'',prompt,mutatorId:mutator?.id||null});onClose?.();navigate('/create');});}
 if(recordPreview&&mayRecord)return <ManualPreviewRecorder key={`${game.id}:${user.id}`} game={game} onClose={()=>setRecordPreview(false)}/>;
 const beatTarget=challenge&&liveScore>challenge.beat;
 return <Modal title={game.name} onClose={()=>leave(onClose)} backLabel={backLabel} className={`game-detail theater-modal ${discussionOnly?'discussion-only':''} ${details?'show-details':''} ${!discussionOnly&&gameFormat(game).orientation!=='portrait'?'game-detail-wide':'theater-phone'}`}>
  {!discussionOnly&&error&&<Notice error={error}/>}
  {!discussionOnly&&challenge&&<div className={`theater-challenge ${beatTarget?'is-beaten':''}`} role="status"><Icon name={beatTarget?'check':'crown'} size={15}/><span>{beatTarget?(challenge.by?`You beat @${challenge.by}’s target!`:'Challenge beaten!'):(challenge.by?`Beat @${challenge.by}’s score`:'Challenge target')}</span><strong>{beatTarget?liveScore.toLocaleString():liveScore>0?`${liveScore.toLocaleString()} / ${challenge.beat.toLocaleString()}`:challenge.beat.toLocaleString()}</strong></div>}
  {!discussionOnly&&<div className="theater-toolbar"><div className="theater-first-place"><GameCrown holder={holder} compact error={crown.error} onRetry={crown.refresh}/></div><div className="theater-browse"><button disabled={!onPrevious} onClick={()=>leave(onPrevious)} aria-label="Previous game">←</button><button disabled={!onNext} onClick={()=>leave(onNext)} aria-label="Next game">→</button></div><div><OfflineGameButton game={game} compact/><button onClick={()=>remix()} aria-label="Make a game like this"><Icon name="remix" size={16}/><span>Remix</span></button><button onClick={share} aria-label="Share game"><Icon name="share" size={16}/><span>{shared?'Link copied':'Share'}</span></button><button aria-expanded={details} aria-label={details?'Hide comments':'Show comments'} onClick={()=>setDetails(v=>!v)}><Icon name="social" size={17}/><span>{details?'Hide':'Comments'}</span></button></div></div>}
  <div className="theater-layout">
   {!discussionOnly&&<GamePlayer ref={player} game={game} url={gameEntry(game)} title={game.name} previewVideo={previewVideo(game)} onEvent={handlePlayerEvent} requireInteraction theater/>}
   <div className="game-discussion">
    <div className="game-summary"><h3>{game.name}</h3><div className="game-summary-meta">{game.profiles?.username&&<a className="inline-link" href={profilePath({id:game.owner_id,username:game.profiles.username})} onClick={()=>onClose?.()}>by @{game.profiles.username}</a>}<button type="button" className="remix-origin-pill" onClick={()=>setTreeOpen(true)}><Icon name="remix" size={12}/>{game.remix_of?'Remixed · View tree':'Remix tree'}</button></div><GameCrown holder={holder} error={crown.error} onRetry={crown.refresh}/></div>
    {game.description&&<p className="game-description">{game.description}</p>}
    <div className="game-actions"><Button variant={`small ${liked?'pink':'secondary'}`} icon="heart" aria-label={liked?'Unlike this game':'Like this game'} disabled={likeBusy} onClick={toggle}>{counts.data?.[0]?.likes||0}</Button><Button variant="small secondary" icon="share" onClick={share}>{shared?'Shared':'Share'}</Button><Button variant="small secondary" icon="code" onClick={copyEmbed}>{embedCopied?'Embed copied':'Embed'}</Button>{gamePlatform(game)!=='desktop'&&<Button variant="small secondary" icon="connect" onClick={()=>setPhone(true)}>Phone</Button>}</div>
    <div className="game-mutators-bar" aria-label="Instant remix mutators">{REMIX_MUTATORS.map(m=><button key={m.id} type="button" className="mutator-chip" onClick={()=>remix(m)}><Icon name="remix" size={12}/><span>{m.short}</span></button>)}</div>
    {mayRecord&&<Button variant="small secondary" onClick={()=>leave(()=>setRecordPreview(true))}>Record preview</Button>}
    <Notice error={error}/>
    <h3 className="discussion-title">Comments <span>{thread.data?.total_count||0}</span></h3>
    <div className="comment-list">{thread.loading?<p className="muted">Loading comments…</p>:thread.error?<Notice error={thread.error} onRetry={thread.refresh}/>:thread.data?.comments.length?thread.data.comments.map(c=><article className="comment" key={c.id}><Slop look={c.slop_look} avatar={c.avatar_url} alt=""/><div><strong>@{c.username||'player'}</strong>{c.body&&<p>{c.body}</p>}{safeGifUrl(c.gif_url)&&<img className="comment-gif" src={safeGifUrl(c.gif_url)} alt="GIF reaction" loading="lazy"/>}</div></article>):<p className="muted">Start the conversation.</p>}{thread.data?.has_more&&<Button variant="small secondary" onClick={async()=>{try{const next=await comments(socialId,thread.data.next_cursor);thread.setData(old=>({...next,comments:[...old.comments,...next.comments]}));}catch(e){setError(e);}}}>More comments</Button>}</div>
    {selectedGif&&<div className="selected-comment-gif"><img src={selectedGif.preview} alt="Selected GIF"/><button type="button" onClick={()=>setSelectedGif(null)} aria-label="Remove selected GIF"><Icon name="close" size={14}/></button></div>}
    {gifOpen&&<div className="gif-picker"><form onSubmit={e=>{e.preventDefault();loadGifs(gifQuery);}}><input aria-label="Search GIFs" maxLength="80" value={gifQuery} onChange={e=>setGifQuery(e.target.value)} placeholder="Search GIFs"/><Button type="submit" variant="small secondary" disabled={gifLoading}>{gifLoading?'Finding…':'Search'}</Button></form><div>{gifs.map(gif=><button type="button" key={gif.id+gif.url} onClick={()=>{setSelectedGif(gif);setGifOpen(false);}}><img src={gif.preview} alt="" loading="lazy"/></button>)}</div></div>}
    <form className="comment-form" onSubmit={comment}><button className="gif-button" type="button" onClick={()=>{const open=!gifOpen;setGifOpen(open);if(open&&!gifs.length)loadGifs('');}}>GIF</button><label className="sr-only" htmlFor="comment-body">Add a comment</label><input id="comment-body" maxLength={500} value={text} onChange={e=>setText(e.target.value)} placeholder={user?'Add a comment…':'Sign in to join in…'}/><IconButton name="arrow" label="Post comment" disabled={posting||(!text.trim()&&!selectedGif)}/></form>
   </div>
  </div>
  {phone&&<PhoneCode game={game} onClose={()=>setPhone(false)}/>}
  {treeOpen&&<RemixTreeModal game={game} onClose={()=>setTreeOpen(false)}/>}
 </Modal>;
}
