import React,{Suspense,lazy,useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {loadDiscoveryPage,loadGame,loadMultiplayerPage} from '../lib/catalog.js';
import {gameEntry,previewVideo,trustedMedia} from '../lib/contracts.js';
import {prefetchDocument} from '../lib/player.js';
import {GAME_GENRES,matchesGenre} from '../lib/game-genres.js';
import {gamePath,profilePath} from '../lib/router.js';
import {Button,Empty,Notice,Modal} from '../components/ui.jsx';
import {Icon} from '../components/Icon.jsx';
import SlopMark from '../components/SlopMark.jsx';
import Hero from '../components/Hero.jsx';
import DailyGauntlet from '../components/DailyGauntlet.jsx';
import GamePreview from '../components/GamePreview.jsx';
import PersistentContinueBadge from '../components/PersistentContinueBadge.jsx';
import {landscapeGame} from '../lib/game-mosaic.js';
import {appendCatalogPage} from '../lib/catalog-window.js';
import {GAME_PLATFORMS} from '../lib/game-platforms.js';
import {useBrowsePreferences} from '../components/useBrowsePreferences.js';
import {useOfflineVault} from '../lib/offline-vault.js';
import {useOnlineStatus} from '../lib/pwa.js';
let detailImport;
const loadDetail=()=>detailImport??=import('./GameDetail.jsx').catch(error=>{detailImport=null;throw error;});
const LazyGameDetail=lazy(loadDetail);
const RECENT_KEY='slop.recent-games.v1';
function readRecent(){try{const raw=JSON.parse(localStorage.getItem(RECENT_KEY)||'[]');return Array.isArray(raw)?raw.filter(g=>g?.id&&g?.slug&&g?.name).slice(0,6):[];}catch{return[];}}
function rememberRecent(game){if(!game?.id||!game?.slug||!game?.name)return readRecent();const compact={id:game.id,slug:game.slug,public_name:game.public_name||null,name:game.name,thumb:game.thumb||null,preview_video:game.preview_video||null,supported_platforms:game.supported_platforms||null,preview_width:game.preview_width||null,preview_height:game.preview_height||null,profiles:game.profiles||null,published_bundle_path:game.published_bundle_path||null,bundle_version:game.bundle_version||null,persistent:game.persistent===true,multiplayer_mode:game.multiplayer_mode||null};const next=[compact,...readRecent().filter(g=>g.id!==game.id)].slice(0,6);try{localStorage.setItem(RECENT_KEY,JSON.stringify(next));}catch{}return next;}
function warmGame(game){
 void loadDetail().catch(()=>{});
 if(game&&!game.persistent&&!game.multiplayer_mode){
  try{const entry=gameEntry(game);if(entry)prefetchDocument(entry);}catch{}
 }
}
// Loading a game must never replace the entire Home or feed beneath it.
export function GameDetail(props){return <Suspense fallback={<Modal title={props.game.name} onClose={props.onClose} backLabel={props.backLabel||'Back to games'} className="launch-loading"><div className={`launch-loading-preview ${landscapeGame(props.game)?'is-wide':''}`}><GamePreview game={props.game} paused/></div><p role="status">Opening your game…</p></Modal>}><LazyGameDetail key={props.game.id} {...props}/></Suspense>;}
export function GameCard({game,onOpen,paused=false,savedOffline=false}){const creator=game.profiles?.username;return <article className={`game-card mosaic-tile ${landscapeGame(game)?'is-landscape':'is-portrait'}`} onPointerEnter={()=>warmGame(game)}><button type="button" className="game-card-trigger" onFocus={()=>warmGame(game)} onClick={()=>onOpen(game)} aria-label={`Play ${game.name}`}><div className="game-cover"><GamePreview game={game} paused={paused}/><PersistentContinueBadge game={game}/>{savedOffline&&<span className="tile-offline-dot"><Icon name="check" size={11}/>Offline</span>}</div></button><div className="game-card-info"><div><h3>{game.name}</h3>{creator&&<a className="tile-creator" href={profilePath({id:game.owner_id,username:creator})}>@{creator}</a>}</div><span className="mosaic-play" aria-hidden="true"><Icon name="play" fill="currentColor" size={16}/></span></div></article>;}
export default function Play({params,search,term,setSearch}){
 const{platform,setPlatform,order,setOrder}=useBrowsePreferences();
 const offlineVault=useOfflineVault();
 const online=useOnlineStatus();
 const[genre,setGenre]=useState('all');
 const[selected,setSelected]=useState(null),[games,setGames]=useState([]),[next,setNext]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState(null),[retry,setRetry]=useState(0),[dailyVersion,setDailyVersion]=useState(0);
 const requestedGame=params.get('game');
 const[heroMounted,setHeroMounted]=useState(()=>!params.get('game'));
 const[recent,setRecent]=useState(readRecent);
 const epoch=useRef(0),pending=useRef(false),continuation=useRef(null);
 const openGame=useCallback(game=>{
  if(!game)return;
  setSelected(game);
  setRecent(rememberRecent(game));
  const target=gamePath(game);
  if(target&&target!=='/'&&location.pathname!==target)history.replaceState(null,'',target);
 },[]);
 const closeGame=useCallback(()=>{
  setSelected(null);
  if(location.pathname!=='/'||location.search)history.replaceState(null,'','/');
 },[]);
 const isMultiplayer=genre==='multiplayer';
 const isOfflineView=genre==='offline'||(!online&&!games.length&&offlineVault.count>0);
 const visibleGames=useMemo(()=>{
  if(isOfflineView){
   const q=search.trim().toLowerCase();
   return q?offlineVault.items.filter(g=>g.name.toLowerCase().includes(q)):offlineVault.items;
  }
  return genre==='all'||isMultiplayer?games:games.filter(g=>matchesGenre(g,genre));
 },[games,genre,isMultiplayer,isOfflineView,offlineVault.items,search]);
 const playRandom=()=>{
  const source=visibleGames.length?visibleGames:games;
  if(!source.length)return;
  const pool=source.filter(g=>g.id!==selected?.id);
  const pick=pool[Math.floor(Math.random()*pool.length)]||source[0];
  openGame(pick);
 };
 const readCatalog=useCallback(async(cursor,current,pageSize)=>{
  try{
   const limit=pageSize||(matchMedia('(max-width:900px)').matches?24:48);
   const page=isMultiplayer
    ? await loadMultiplayerPage({cursor})
    : await loadDiscoveryPage({platform,order,search,cursor,limit});
   if(current!==epoch.current)return;
   if(page.next&&JSON.stringify(page.next)===JSON.stringify(cursor))throw new Error('The catalog stopped advancing. Try loading it again.');
   setGames(old=>isMultiplayer
    ? (cursor?[...old,...page.games.filter(g=>!old.some(o=>o.id===g.id))]:page.games)
    : appendCatalogPage(old,page.games,{mixed:platform==='all'&&!search}));
   setNext(page.next);
  }catch(e){if(current===epoch.current)setError(e);}finally{if(current===epoch.current){pending.current=false;setLoading(false);}}
 },[platform,order,search,isMultiplayer]);
 useEffect(()=>{const current=++epoch.current;pending.current=true;setLoading(true);setError(null);setGames([]);setNext(null);void readCatalog(null,current);return()=>{epoch.current++;};},[readCatalog,retry]);
 useEffect(()=>{let alive=true;const slug=params.get('game');if(slug)loadGame(slug).then(game=>{if(alive){setSelected(game);setRecent(rememberRecent(game));}}).catch(e=>{if(alive)setError(e);});return()=>{alive=false;};},[params.get('game')]);
 async function loadMore(pageSize){if(pending.current||!next)return;pending.current=true;setLoading(true);setError(null);await readCatalog(next,epoch.current,pageSize);}
 // When filtering by a specific genre, pull remaining games in one larger batch so smaller categories (Racing, Sports) fill immediately.
 useEffect(()=>{if(genre!=='all'&&!isMultiplayer&&genre!=='offline'&&visibleGames.length<20&&next&&!loading&&!error&&games.length<240)void loadMore(180);},[genre,isMultiplayer,visibleGames.length,next,loading,error,games.length]);
 useEffect(()=>{if(!next||loading||error||selected||isOfflineView||!continuation.current)return;const observer=new IntersectionObserver(([entry])=>{if(entry.isIntersecting)void loadMore();},{rootMargin:'650px'});observer.observe(continuation.current);return()=>observer.disconnect();},[next,loading,error,selected,isOfflineView]);
 useEffect(()=>{if(!requestedGame&&!selected)setHeroMounted(true);},[requestedGame,selected]);
 useEffect(()=>{
  if(selected?.name){
   document.title=`Play ${selected.name} Free Online — Slop Games`;
   const meta=document.querySelector('meta[name="description"]');
   if(meta&&selected.description)meta.setAttribute('content',`Play ${selected.name} free in your browser on Slop. ${selected.description.trim().slice(0,180)}`);
  }else if(!requestedGame){
   document.title='Slop Games — Play & Make Free Instant AI Games';
  }
 },[selected,requestedGame]);
 const selectedIndex=visibleGames.findIndex(g=>g.id===selected?.id);
 const genreLabel=genre==='offline'?'Saved offline':(GAME_GENRES.find(([id])=>id===genre)?.[1]||'All');
 const headingTitle=search.trim()?`Results for “${search.trim()}”`:isOfflineView?'Saved offline games':genre!=='all'?`${genreLabel} games`:order==='popular'?'Popular games':'Newest games';
 return <div className="brand-home">
  {heroMounted&&<Hero suspended={!!selected}/>}
  <section className="game-universe" id="discover" aria-labelledby="catalog-title">
   <h2 id="catalog-title" className="sr-only">{headingTitle}</h2>
   <div className="discover-bar">
    <div className="discover-rail">
     <div className="discover-sort" role="group" aria-label="Sort games">
      {[['popular','Popular'],['newest','New']].map(([id,label])=><button key={id} aria-pressed={order===id&&genre!=='offline'} onClick={()=>{setOrder(id);if(genre==='multiplayer'||genre==='offline')setGenre('all');}}>{label}</button>)}
     </div>
     <span className="discover-sep" aria-hidden="true"/>
     <div className="universe-genres" role="group" aria-label="Game genres">
      {GAME_GENRES.map(([id,label])=><button key={id} aria-pressed={genre===id} onClick={()=>setGenre(id)}>{label}</button>)}
      <button aria-pressed={genre==='offline'} onClick={()=>setGenre('offline')}>Offline{offlineVault.count>0?` (${offlineVault.count})`:''}</button>
     </div>
    </div>
    <div className="discover-right">
     <label className="universe-search"><Icon name="search" size={16}/><input type="search" aria-label="Search games" value={term} onChange={e=>setSearch(e.target.value)} placeholder="Search"/></label>
     {!isMultiplayer&&genre!=='offline'&&<div className="universe-platforms" role="group" aria-label="Game platforms">{GAME_PLATFORMS.map(([id,label])=><button key={id} aria-pressed={platform===id} onClick={()=>setPlatform(id)}>{id==='all'?'All':label}</button>)}</div>}
     {visibleGames.length>0&&<button type="button" className="random-play-btn" onClick={playRandom} aria-label="Play a random game"><Icon name="shuffle" size={15}/><span>Random</span></button>}
    </div>
   </div>
   {!search&&games.length>=3&&<DailyGauntlet games={games} progressVersion={dailyVersion} onPlay={openGame}/>}
   {recent.length>0&&!search&&<div className="recent-shelf" aria-label="Recent games">
    <span className="recent-label">Recent</span>
    <div className="recent-rail">{recent.map(item=>{const cover=previewVideo(item)?.poster||trustedMedia(item.thumb);return <button key={item.id} className="recent-chip" onPointerEnter={()=>warmGame(item)} onClick={()=>{const full=games.find(g=>g.id===item.id)||offlineVault.items.find(g=>g.id===item.id);if(full)openGame(full);else loadGame(item.public_name||item.slug).then(openGame).catch(()=>openGame(item));}}>{cover&&<img src={cover} alt="" loading="lazy" onError={e=>{e.currentTarget.style.display='none';}}/>}<span>{item.name}</span></button>;})}</div>
   </div>}
   {visibleGames.length>0&&<div className="game-wall-scroll" role="region" aria-label={headingTitle}><div className="game-wall">{visibleGames.map(game=><GameCard key={game.id} game={game} onOpen={openGame} paused={!!selected} savedOffline={offlineVault.slugs.has(game.slug)}/>)}</div></div>}
   {loading&&!visibleGames.length&&!isOfflineView&&<div className="game-wall wall-skeleton" role="status" aria-label="Loading games">{Array.from({length:18},(_,i)=><div key={i} className="skeleton-card"/>)}</div>}
   {!isOfflineView&&<Notice error={error} onRetry={()=>games.length?loadMore():setRetry(v=>v+1)}/>}
   {!loading&&(!error||isOfflineView)&&!visibleGames.length&&<Empty title={genre==='offline'?'No games saved offline yet.':'Nothing here yet.'} action={genre==='offline'?<a className="button" href="/download">Download Top 10 for Offline</a>:<Button onClick={()=>{setSearch('');setPlatform('all');setGenre('all');}}>Show all games</Button>}>{genre==='offline'?'Save any game while playing, or grab the Top 10 pack on Downloads.':'Try another genre or search.'}</Empty>}
   {!isOfflineView&&!!visibleGames.length&&next&&<div className="load-more" ref={continuation}><Button variant="secondary" disabled={loading} onClick={()=>loadMore()}>{loading?'Loading more…':'More games'}<Icon name="plus" size={18}/></Button></div>}
  </section>
  {selected&&<GameDetail game={selected} backLabel="Back to Home" onScore={() => setDailyVersion(v=>v+1)} onPrevious={selectedIndex>0?()=>openGame(visibleGames[selectedIndex-1]):undefined} onNext={selectedIndex>=0&&selectedIndex<visibleGames.length-1?()=>openGame(visibleGames[selectedIndex+1]):undefined} onClose={closeGame}/>}
 </div>;
}
