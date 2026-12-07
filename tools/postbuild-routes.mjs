import {createClient} from '@supabase/supabase-js';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {primaryGenre} from '../src/lib/game-genres.js';
import {readPublicRoutePage} from './public-route-read.mjs';
import {gameRoutes, PLATFORM_SOFTWARE, readPublishedSoftware, renderPlatformGame, renderSoftwareIndex, softwareCatalog} from './software-index.mjs';
import {APP_ROUTES, renderAppRoutePage, renderGamePage, renderGenreHubPage, renderHomePage, renderNotFoundPage, renderProfilePage, renderSitemapXml, SAFE_HANDLE, SEO_GENRE_HUBS, sortFeaturedGames} from './seo-pages.mjs';

const out=resolve(process.argv[2]||'dist');
const api='https://api.slop.game';
const publicKey='sb_publishable_hR6MXJRNM9VuADkU8z-2mg_K9t7FBQL';

async function readPublicProfiles(client){
 const profiles=[],seen=new Set();
 const pageSize=500;
 let expected;
 for(let from=0;;from+=pageSize){
  const {rows,total}=await readPublicRoutePage(
   client.from('profiles')
    .select('id,username,display_name,bio,avatar_url',{count:'exact'})
    .not('username','is',null)
    .order('id')
    .range(from,from+pageSize-1),
   `public profiles ${from+1}–${from+pageSize}`,
  );
  if(expected===undefined)expected=total;
  for(const row of rows){
   const handle=typeof row?.username==='string'?row.username.trim():'';
   if(!handle||!SAFE_HANDLE.test(handle))continue;
   const key=handle.toLowerCase();
   if(seen.has(key))continue;
   seen.add(key);
   profiles.push({...row,username:handle});
  }
  if(rows.length<pageSize||from+rows.length>=expected)break;
 }
 return profiles;
}

const app=await readFile(resolve(out,'index.html'),'utf8');
const client=createClient(api,publicKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
const [games,profiles]=await Promise.all([
 readPublishedSoftware(client),
 readPublicProfiles(client).catch(error=>{
  console.warn(`Warning: skipped static profile pre-rendering: ${error.message}`);
  return [];
 }),
]);

const generatedAt=new Date().toISOString();
const featuredGames=sortFeaturedGames(games);
const catalog=softwareCatalog(games,generatedAt);
const routes=gameRoutes(games);

const populatedHubs=[];
for(const hub of SEO_GENRE_HUBS){
 const matching=games.filter(hub.filter);
 if(!matching.length)continue;
 populatedHubs.push(hub);
}

// Enrich homepage dist/index.html and harden dist/404.html (noindex, no homepage canonical).
await writeFile(resolve(out,'index.html'),renderHomePage(app,games,populatedHubs));
await writeFile(resolve(out,'404.html'),renderNotFoundPage(app));

// Core app routes with trailing-slash canonicals and pre-rendered semantic HTML.
for(const route of APP_ROUTES){
 const dir=resolve(out,route.segment);
 await mkdir(dir,{recursive:true});
 await writeFile(resolve(dir,'index.html'),renderAppRoutePage(app,route,featuredGames));
}

// Group published games by primary genre so every game page links to same-genre peers.
const byGenre=new Map();
for(const game of featuredGames){
 const g=primaryGenre(game);
 if(!byGenre.has(g))byGenre.set(g,[]);
 byGenre.get(g).push(game);
}

for(const [route,{game,canonical}] of routes){
 const directory=resolve(out,route);
 await mkdir(directory,{recursive:true});
 if(game.source==='app-platform'){
  await writeFile(resolve(directory,'index.html'),renderPlatformGame(game));
 }else{
  const peers=(byGenre.get(primaryGenre(game))||featuredGames).filter(other=>other.slug!==game.slug);
  await writeFile(resolve(directory,'index.html'),renderGamePage(app,game,canonical,peers));
 }
}

// Software index & machine-readable catalog.
await mkdir(resolve(out,'games'),{recursive:true});
await writeFile(resolve(out,'games/index.html'),renderSoftwareIndex(catalog,populatedHubs.map(hub=>hub.id)));
await writeFile(resolve(out,'games/catalog.json'),`${JSON.stringify(catalog,null,2)}\n`);

// Programmatic genre hub pages under /games/<genre>/.
for(const hub of populatedHubs){
 const matching=games.filter(hub.filter);
 const dir=resolve(out,'games',hub.id);
 await mkdir(dir,{recursive:true});
 await writeFile(resolve(dir,'index.html'),renderGenreHubPage(hub,matching,populatedHubs,generatedAt));
}

// Static HTTP-200 public creator & player profiles under /@<username>/.
const gamesByOwner=new Map();
for(const game of featuredGames){
 if(!game.owner_id)continue;
 if(!gamesByOwner.has(game.owner_id))gamesByOwner.set(game.owner_id,[]);
 gamesByOwner.get(game.owner_id).push(game);
}
const sitemapProfiles=[];
for(const profile of profiles){
 const authored=gamesByOwner.get(profile.id)||[];
 const html=renderProfilePage(app,profile,authored,featuredGames);
 const dir=resolve(out,`@${profile.username}`);
 await mkdir(dir,{recursive:true});
 await writeFile(resolve(dir,'index.html'),html);
 const lower=profile.username.toLowerCase();
 if(lower!==profile.username){
  const lowerDir=resolve(out,`@${lower}`);
  await mkdir(lowerDir,{recursive:true});
  await writeFile(resolve(lowerDir,'index.html'),html);
 }
 if(authored.length>0||(profile.bio&&profile.bio.trim().length>0)){
  sitemapProfiles.push(profile);
 }
}

// Complete dynamic sitemap covering only canonical, HTTP-200, indexable URLs.
await writeFile(resolve(out,'sitemap.xml'),renderSitemapXml({
 appRoutes:APP_ROUTES,
 genreHubs:populatedHubs,
 games,
 platformGames:PLATFORM_SOFTWARE,
 profiles:sitemapProfiles,
 generatedAt,
}));

console.log(`Generated ${routes.size} HTTP-200 game routes, ${populatedHubs.length} genre hubs, ${profiles.length} HTTP-200 profile pages, a complete ${catalog.count}-entry software index, and sitemap.xml.`);
