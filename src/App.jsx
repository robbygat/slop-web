import React,{Component,Suspense,lazy,useEffect,useState} from 'react';
import {useAuth} from './auth.jsx';
import NavIcon from './components/NavIcon.jsx';
import {BrandHeader,BrandFooter} from './components/BrandChrome.jsx';
import {Button,Loading,Slop,Notice} from './components/ui.jsx';
import {flushPersistentPlayers} from './lib/persist-runtime.js';
import Play from './pages/Play.jsx';
import {DESKTOP_TABS,PLAYER_TABS} from './lib/player-navigation.js';
import {isSpaHref,navigate,parseRoute,routeHref} from './lib/router.js';
import {useOnlineStatus} from './lib/pwa.js';
import {useOfflineVault} from './lib/offline-vault.js';

class RouteErrorBoundary extends Component {
 constructor(props){super(props);this.state={error:null};}
 static getDerivedStateFromError(error){return {error};}
 componentDidUpdate(prev){if(prev.resetKey!==this.props.resetKey&&this.state.error)this.setState({error:null});}
 render(){
  if(this.state.error){
   return <div className="empty"><Slop/><h1>Something hit a snag.</h1><p>That screen ran into an unexpected hiccup. Reload it or jump back to the games.</p><div style={{display:'flex',gap:'10px',justifyContent:'center',flexWrap:'wrap'}}><Button onClick={()=>{this.setState({error:null});window.location.reload();}}>Reload</Button><a className="button secondary" href="/" onClick={()=>this.setState({error:null})}>Back to Home</a></div></div>;
  }
  return this.props.children;
 }
}

const Feed=lazy(()=>import('./pages/Feed.jsx'));
const Embed=lazy(()=>import('./pages/Embed.jsx'));
const Multiplayer=lazy(()=>import('./pages/Multiplayer.jsx'));
const Invite=lazy(()=>import('./pages/Invite.jsx'));
const Quests=lazy(()=>import('./pages/Quests.jsx')),Connect=lazy(()=>import('./pages/Connect.jsx')),Social=lazy(()=>import('./pages/Social.jsx')),Shop=lazy(()=>import('./pages/Shop.jsx')),You=lazy(()=>import('./pages/You.jsx')),Download=lazy(()=>import('./pages/Download.jsx')),Settings=lazy(()=>import('./pages/You.jsx').then(m=>({default:m.Settings})));

function resolveCurrentRoute(){
 const parsed=parseRoute(window.location);
 if(parsed.canonical){
  window.history.replaceState(null,'',parsed.canonical);
  return parseRoute(window.location);
 }
 return parsed;
}

export default function App(){
 const[route,setRoute]=useState(resolveCurrentRoute),[search,setSearch]=useState(''),[term,setTerm]=useState(''),[routeError,setRouteError]=useState(null);
 const[feedPlaying,setFeedPlaying]=useState(false);
 const{user,profile,signIn}=useAuth();
 const online=useOnlineStatus();
 const offlineVault=useOfflineVault();

 useEffect(()=>{
  let revision=0,alive=true;
  const update=async()=>{
   const current=++revision;
   try{
    await flushPersistentPlayers();
    if(!alive||current!==revision)return;
    setRouteError(null);
    setFeedPlaying(false);
    setRoute(resolveCurrentRoute());
    window.scrollTo({top:0});
   }catch(error){
    if(alive&&current===revision)setRouteError(error);
   }
  };
  const onClick=event=>{
   if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   const anchor=event.target?.closest?.('a[href]');
   if(!anchor||anchor.target==='_blank'||anchor.hasAttribute('download'))return;
   const href=anchor.getAttribute('href');
   if(!isSpaHref(href))return;
   event.preventDefault();
   navigate(href);
  };
  window.addEventListener('hashchange',update);
  window.addEventListener('popstate',update);
  document.addEventListener('click',onClick);
  return()=>{
   alive=false;revision++;
   window.removeEventListener('hashchange',update);
   window.removeEventListener('popstate',update);
   document.removeEventListener('click',onClick);
  };
 },[]);

 useEffect(()=>{const t=setTimeout(()=>setSearch(term),250);return()=>clearTimeout(t);},[term]);
 useEffect(()=>{
  if(route.path==='home'&&route.params.get('game'))return;
  const titles={
   home:'Slop Games — Play & Make Free Instant AI Games',
   feed:'Play Free Instant AI Games — Slop',
   multiplayer:'Multiplayer Browser & Mobile Games — Slop',
   quests:'Daily Quests & Challenges — Slop',
   social:'Community, Creators & Crown Rivals — Slop',
   shop:'Character Shop — Slop',
   you:'Your Profile — Slop',
   connect:'Create & Publish AI Games — Slop',
   download:'Download Slop App & Offline Games — Slop',
   settings:'Account Settings — Slop',
   invite:'You’re Invited to Slop',
  };
  const handle=route.path==='social'?route.params.get('handle'):null;
  document.title=handle?`@${handle} — Creator Profile | Slop Games`:(titles[route.path]||'Slop Games — Play & Make Free Instant AI Games');
 },[route.path,route.params]);

 const desktopNav=<nav aria-label="Main navigation">{DESKTOP_TABS.map(([id,label,icon])=><a href={routeHref(id)} key={id} className={`nav-item ${route.path===id?'active':''} nav-${id}`} aria-label={label} title={label} aria-current={route.path===id?'page':undefined}><span className="nav-icon"><NavIcon name={icon}/></span><span className="nav-label">{label}</span></a>)}</nav>;

 const mobileDock=<nav className={`mobile-dock ${route.path==='feed'?'is-feed':''} ${feedPlaying?'is-hidden':''}`} aria-label="Mobile navigation">{PLAYER_TABS.map(([id,label,icon])=><a href={routeHref(id)} key={id} className={`nav-item ${route.path===id?'active':''} nav-${id}`} aria-label={label} title={label} aria-current={route.path===id?'page':undefined}><span className="nav-icon"><NavIcon name={icon}/></span><span className="nav-label">{label}</span></a>)}</nav>;

 if(route.path==='embed'){
  return <RouteErrorBoundary resetKey={route.params.toString()}><Suspense fallback={<Loading/>}><Embed params={route.params}/></Suspense></RouteErrorBoundary>;
 }
 const ownerKey=user?.id||'guest';
 return <>
  <a className="skip-link" href="#main" onClick={e=>{e.preventDefault();document.getElementById('main')?.focus();}}>Skip to content</a>
  {!online&&<div className="offline-mode-banner" role="status"><span>Offline mode · {offlineVault.count} saved {offlineVault.count===1?'game':'games'} ready to play</span><a href="/download">Manage offline</a></div>}
  {routeError&&<Notice error={routeError}/>}
  <div className={`app-shell slop-app ${route.path==='feed'?'is-playing':''}`}>
   {route.path!=='feed'&&<BrandHeader user={user} profile={profile} signIn={signIn} navigation={desktopNav}/>}
   <main id="main" className={`main page-${route.path}`} tabIndex={-1}>
    <RouteErrorBoundary resetKey={`${route.path}:${route.params.toString()}`}>
     <Suspense fallback={<Loading/>}>
      {route.path==='home'?<Play params={route.params} search={search} term={term} setSearch={setTerm}/>
       :route.path==='feed'?<Feed onPlayingChange={setFeedPlaying}/>
       :route.path==='multiplayer'?<Multiplayer/>
       :route.path==='quests'?<Quests key={ownerKey}/>
       :route.path==='connect'?<Connect key={ownerKey} params={route.params}/>
       :route.path==='social'?<Social key={ownerKey} params={route.params}/>
       :route.path==='shop'?<Shop key={ownerKey}/>
       :route.path==='you'?<You key={ownerKey}/>
       :route.path==='invite'?<Invite key={ownerKey} params={route.params}/>
       :route.path==='download'?<Download/>
       :route.path==='settings'?<Settings key={ownerKey} params={route.params}/>
       :<div className="empty"><Slop/><h1>Page not found.</h1><a className="button" href="/">Back to Home</a></div>}
     </Suspense>
    </RouteErrorBoundary>
   </main>
   {mobileDock}
   {route.path!=='feed'&&<BrandFooter/>}
  </div>
 </>;
}
