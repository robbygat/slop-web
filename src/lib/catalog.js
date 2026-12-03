import {publicRead} from './public-read.js';
import {supabase,result,asOwner} from './supabase.js';
import {discoveryBoundary} from './catalog-cursor.js';
import {publicGameNames} from './game-name-claims.js';
import {filterPlatform} from './game-platforms.js';
import {PUBLIC_PROFILE_COLUMNS} from './profile-banners.js';
import {prioritizePeople} from './people-order.js';
import {createPublicPageCache} from './public-page-cache.js';
import {readMultiplayerPage} from './multiplayer-catalog.js';
import {filterSinglePlayer,singlePlayerGame} from './single-player-catalog.js';
const discoveryPages=createPublicPageCache();
const previewColumns=',preview_video:game_preview_videos(video_path,poster_path,width,height,duration_ms)';
const columns='id,slug,name,description,thumb,play_count,created_at,owner_id,category,status,published_bundle_path,bundle_version,multiplayer_mode,preview_width,preview_height,supported_platforms,profiles(username,avatar_url,slop_look)';
export const loadMultiplayerPage=options=>readMultiplayerPage({...options,client:supabase,read:publicRead,names:publicGameNames});

// Enrich games in parallel instead of three sequential network hops.
// No missing-column fallback is allowed to grant a persistent capability.
async function enrichCatalogGames(input){
 if(!input.length)return input;
 const ids=input.map(game=>game.id);
 const [named,multiplayerRows,persistRows]=await Promise.all([
  publicGameNames(input),
  publicRead(supabase.from('games').select('id,multiplayer_protocol,multiplayer_contract').in('id',ids)).catch(()=>null),
  publicRead(supabase.from('games').select('id,persistent,root_game_slug,bundle_manifest').in('id',ids)).catch(()=>null),
 ]);
 const mpById=multiplayerRows?new Map(multiplayerRows.map(row=>[row.id,row])):null;
 const persistById=persistRows?new Map(persistRows.map(row=>[row.id,row])):null;
 return named.map(game=>{
  const mp=mpById?.get(game.id),pers=persistById?.get(game.id);
  return {
   ...game,
   ...(mpById?{multiplayer_protocol:mp?.multiplayer_protocol||null,multiplayer_contract:mp?.multiplayer_contract||null}:{}),
   ...(persistById?{persistent:pers?.persistent===true,root_game_slug:pers?.root_game_slug||null,bundle_manifest:pers?.persistent===true?pers?.bundle_manifest:undefined}:{}),
  };
 });
}

export async function loadGames({category='all',platform='all',search='',offset=0,owner}={}){
 let query=supabase.from('games').select(columns+previewColumns).eq('status','published').eq('media_delete_authorized',false).ilike('html','%slop.js%');
 if(category!=='all')query=query.eq('category',category);
 if(search.trim())query=query.ilike('name',`%${search.trim().replace(/[%_\\]/g,'').slice(0,80)}%`);
 if(owner)query=query.eq('owner_id',owner);
 query=filterPlatform(query,platform);
 return enrichCatalogGames(await publicRead(query.order('created_at',{ascending:false}).order('slug',{ascending:false}).range(offset,offset+23)));
}
export async function loadGame(name){
 const resolved=await publicRead(supabase.rpc('resolve_public_game_name',{p_name:name}));
 if(!resolved?.slug)throw new Error('This game is not available.');
 const game=await publicRead(supabase.from('games').select(columns+previewColumns).eq('slug',resolved.slug).eq('status','published').eq('media_delete_authorized',false).single());
 const [enriched]=await enrichCatalogGames([game]);
 return {...enriched,public_name:resolved.name||null};
}
export const socialCounts=(ids)=>result(supabase.rpc('game_social_counts',{p_ids:ids}));
export const comments=(id,cursor)=>result(supabase.rpc('game_comment_page',{p_game_id:id,p_root_id:null,p_before_time:cursor?.created_at||null,p_before_id:cursor?.id||null,p_limit:20}));
export const postComment=(id,body,gifUrl=null)=>asOwner((owner,client)=>result(client.rpc('post_game_comment',{p_owner:owner,p_game_id:id,p_body:body.trim(),p_gif_url:gifUrl,p_parent_id:null})));
export const likeGame=(id,liked,legacyId)=>asOwner((owner,client)=>result(liked?client.from('game_likes').upsert({user_id:owner,game_id:id},{onConflict:'user_id,game_id'}):client.from('game_likes').delete().eq('user_id',owner).in('game_id',[...new Set([id,legacyId].filter(Boolean))])));
export const likedGames=()=>asOwner((owner,client)=>result(client.from('game_likes').select('game_id').eq('user_id',owner).limit(1000)));
export async function searchPeople(term=''){
 const clean=term.replace(/[%_\\]/g,'').slice(0,40);
 let query=supabase.from('profiles').select(PUBLIC_PROFILE_COLUMNS).order('id').limit(120);
 if(clean)query=query.ilike('username',`%${clean}%`);
 const rows=await result(query);
 return prioritizePeople(rows||[]);
}
export const followPerson=(id,follow)=>asOwner((owner,client)=>result(follow?client.from('follows').upsert({follower_id:owner,following_id:id},{onConflict:'follower_id,following_id'}):client.from('follows').delete().eq('follower_id',owner).eq('following_id',id)));

// Stable continuation through the real, public catalog. Never turn a
// failed ranked cursor into an unrelated chronological cursor.
export async function loadDiscoveryPage({cursor=null,order='popular',platform='all',search='',limit=12}={}){
 const key=JSON.stringify({cursor,order,platform,search,limit});
 return discoveryPages.read(key,()=>readDiscoveryPage({cursor,order,platform,search,limit}));
}
async function readDiscoveryPage({cursor,order,platform,search,limit}){
 const metric=order==='popular'?'qualified_play_count':'created_at';
 let query=filterSinglePlayer(supabase.from('games').select(columns+',multiplayer_protocol,qualified_play_count,preview_url,preview_status,preview_video:game_preview_videos(video_path,poster_path,width,height,duration_ms)')
  .eq('status','published').eq('media_delete_authorized',false).ilike('html','%slop.js%'));
 query=filterPlatform(query,platform);
 if(cursor){
  query=query.or(discoveryBoundary(cursor,order));
 }
 if(search.trim())query=query.ilike('name',`%${search.trim().replace(/[%_\\]/g,'').slice(0,80)}%`);
 if(order==='popular')query=query.order(metric,{ascending:false});
 const rows=await publicRead(query.order('created_at',{ascending:false}).order('slug',{ascending:false}).limit(limit+1));
 const games=rows.slice(0,limit),last=games.at(-1);
 return {games:await enrichCatalogGames(games.filter(singlePlayerGame)),next:rows.length>limit&&last?{slug:last.slug,created_at:last.created_at,plays:Number(last.qualified_play_count)||0}:null};
}
export const popularGames=async(platform='all')=>{
 let query=filterSinglePlayer(supabase.from('games').select(columns+',multiplayer_protocol,qualified_play_count').eq('status','published').eq('media_delete_authorized',false).ilike('html','%slop.js%').gt('qualified_play_count',0));
 query=filterPlatform(query,platform);
 return enrichCatalogGames((await publicRead(query.order('qualified_play_count',{ascending:false}).order('slug').limit(8))).filter(singlePlayerGame));
};
