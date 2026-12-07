import {SLUG,UUID} from './contracts.js';
import {gameNameFromPath,isReservedGameName,validGameName} from './game-links.js';
import {normalizeInviteCode} from './invite-links.js';
import {isLegacyCreationRoute,playerRoutePath} from './player-navigation.js';

export const SAFE_HANDLE=/^[A-Za-z0-9][A-Za-z0-9._-]{0,39}$/;
const STATIC_PREFIXES=['/assets/','/downloads/','/game-frame/','/mcp/','/games/','/delete-account','/support/','/privacy/','/tos/','/terms/','/about/'];
const STATIC_FILES=/\.(?:html|txt|xml|json|png|jpg|jpeg|webp|svg|ico|mp4|webm|mov|apk|js|css|woff2?|ttf|glb|wasm)$/i;
const ROUTE_TO_PATH={
 home:'/',
 feed:'/play',
 social:'/social',
 connect:'/create',
 multiplayer:'/multiplayer',
 quests:'/quests',
 shop:'/shop',
 you:'/you',
 settings:'/settings',
 download:'/download',
 invite:'/invite',
};

export function gamePath(gameOrSlug){
 const name=typeof gameOrSlug==='string'?gameOrSlug:(validGameName(gameOrSlug?.public_name)?gameOrSlug.public_name:gameOrSlug?.slug);
 if(!name||!SLUG.test(name))return '/';
 return `/${isReservedGameName(name)?'g/':''}${encodeURIComponent(name)}`;
}

export function profilePath(profile){
 if(profile?.username&&SAFE_HANDLE.test(profile.username))return `/@${profile.username}`;
 if(profile?.id&&UUID.test(profile.id))return `/social?player=${encodeURIComponent(profile.id)}`;
 return '/social';
}

export function routeHref(id,params){
 const base=ROUTE_TO_PATH[id]||'/';
 if(id==='home'&&params?.game)return gamePath(params.game);
 if(id==='social'&&params?.handle&&SAFE_HANDLE.test(params.handle))return `/@${params.handle}`;
 if(!params)return base;
 const search=params instanceof URLSearchParams?params.toString():new URLSearchParams(Object.entries(params).filter(([,v])=>v!=null&&v!=='')).toString();
 return search?`${base}?${search}`:base;
}

export function cleanUrlFromLegacy(raw){
 if(!raw||typeof raw!=='string')return '/';
 const trimmed=raw.replace(/^#/, '');
 const[rawPath='',rawQuery='']=trimmed.split('?');
 const clean=rawPath.replace(/^\/+|\/+$/g,'');
 const params=new URLSearchParams(rawQuery);
 const mapped=playerRoutePath(clean);
 if(mapped==='home'){
  const slug=params.get('game');
  if(slug&&SLUG.test(slug))return gamePath(slug);
  params.delete('game');
  const q=params.toString();
  return q?`/?${q}`:'/';
 }
 if(mapped==='feed')return rawQuery?`/play?${rawQuery}`:'/play';
 if(mapped==='connect')return rawQuery?`/create?${rawQuery}`:'/create';
 if(ROUTE_TO_PATH[mapped])return rawQuery?`${ROUTE_TO_PATH[mapped]}?${rawQuery}`:ROUTE_TO_PATH[mapped];
 return rawPath.startsWith('/')?raw:`/${raw}`;
}

export function parseRoute(loc=typeof window!=='undefined'?window.location:{pathname:'/',search:'',hash:''}){
 const hash=loc.hash||'';
 if(hash.startsWith('#/')){
  const[rawPath='',rawQuery='']=hash.slice(2).split('?');
  const clean=rawPath.replace(/^\/+|\/+$/g,'');
  const params=new URLSearchParams(rawQuery);
  const path=playerRoutePath(clean);
  return {path,params,canonical:cleanUrlFromLegacy(hash)};
 }
 const pathname=loc.pathname||'/';
 const params=new URLSearchParams(loc.search||'');
 if(pathname==='/'||pathname==='/index.html'){
  const slug=params.get('game');
  return {path:'home',params,canonical:slug&&SLUG.test(slug)&&!isReservedGameName(slug)?gamePath(slug):null};
 }
 if(pathname==='/home'||pathname==='/home/'){
  const slug=params.get('game');
  return {path:'home',params,canonical:slug&&SLUG.test(slug)?gamePath(slug):'/'};
 }
 if(pathname==='/play.html'){
  const slug=params.get('slug')||params.get('game');
  return slug&&SLUG.test(slug)
   ? {path:'home',params:new URLSearchParams({game:slug}),canonical:gamePath(slug)}
   : {path:'feed',params,canonical:'/play'};
 }
 if(pathname==='/play'||pathname==='/play/'){
  return {path:'feed',params,canonical:null};
 }
 if(pathname==='/feed'||pathname==='/feed/'){
  return {path:'feed',params,canonical:loc.search?`/play${loc.search}`:'/play'};
 }
 const handleMatch=/^\/@([A-Za-z0-9][A-Za-z0-9._-]{0,39})\/?$/.exec(pathname);
 if(handleMatch){
  params.set('handle',handleMatch[1]);
  return {path:'social',params,canonical:null};
 }
 const embedMatch=/^\/embed\/([A-Za-z0-9][A-Za-z0-9_-]{0,159})\/?$/.exec(pathname);
 if(embedMatch){
  params.set('game',embedMatch[1]);
  return {path:'embed',params,canonical:null};
 }
 const gamePrefixMatch=/^\/(?:g|r|play|games)\/([A-Za-z0-9][A-Za-z0-9_-]{0,159})\/?$/.exec(pathname);
 if(gamePrefixMatch){
  params.set('game',gamePrefixMatch[1]);
  return {path:'home',params,canonical:null};
 }
 if(pathname==='/offline'||pathname==='/offline/'){
  return {path:'download',params,canonical:null};
 }
 if(pathname==='/invite'||pathname.startsWith('/invite/')){
  const seg=/^\/invite\/([^/]+)\/?$/.exec(pathname)?.[1];
  const code=normalizeInviteCode(seg||params.get('code')||'');
  const next=new URLSearchParams(code?{code}:{});
  return {path:'invite',params:next,canonical:null};
 }
 const trimmed=pathname.replace(/^\/+|\/+$/g,'');
 if(trimmed==='activity'){
  params.set('tab','activity');
  return {path:'social',params,canonical:'/social?tab=activity'};
 }
 if(trimmed==='create'||trimmed==='connect'||isLegacyCreationRoute(trimmed)){
  return {path:'connect',params,canonical:trimmed==='create'?null:`/create${loc.search||''}`};
 }
 if(['social','multiplayer','quests','shop','you','settings','download'].includes(trimmed)){
  return {path:trimmed,params,canonical:null};
 }
 const claimed=gameNameFromPath(pathname);
 if(claimed){
  params.set('game',claimed);
  return {path:'home',params,canonical:null};
 }
 return {path:trimmed||'home',params,canonical:null};
}

export function isSpaHref(href,origin=typeof window!=='undefined'?window.location.origin:'https://slop.game'){
 if(!href||href.startsWith('mailto:')||href.startsWith('tel:')||href.startsWith('javascript:'))return false;
 if(href.startsWith('#/'))return true;
 if(href.startsWith('#'))return false;
 let url;
 try{url=new URL(href,origin);}catch{return false;}
 if(url.origin!==origin)return false;
 if(STATIC_PREFIXES.some(prefix=>url.pathname===prefix.replace(/\/$/,'')||url.pathname.startsWith(prefix)))return false;
 if(STATIC_FILES.test(url.pathname))return false;
 return true;
}

export function navigate(to,{replace=false}={}){
 if(typeof window==='undefined')return;
 const target=typeof to==='string'&&to.startsWith('#/')?cleanUrlFromLegacy(to):to;
 const current=`${window.location.pathname}${window.location.search}${window.location.hash}`;
 if(target===current)return;
 window.history[replace?'replaceState':'pushState'](null,'',target);
 window.dispatchEvent(new PopStateEvent('popstate'));
}
