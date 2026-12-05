import {publicRead} from './public-read.js';
import {asOwner,supabase,result} from './supabase.js';
import {SLUG,SlopError} from './contracts.js';
import {validGameName} from './game-links.js';
function receipt(value,owner,slug){if(value===null)return null;if(value?.owner_id!==owner||value.game_slug!==slug||!validGameName(value.name)||value.url!==`https://slop.game/${value.name}`)throw new SlopError('invalid_response');return value;}
export const claimGameName=(slug,name)=>asOwner(async(owner,client)=>{if(!SLUG.test(slug)||!validGameName(name))throw new Error('Use 3–50 lowercase letters, numbers and single hyphens.');return receipt(await result(client.rpc('claim_game_url',{p_owner:owner,p_game_slug:slug,p_name:name})),owner,slug);});
export const myGameName=slug=>asOwner(async(owner,client)=>receipt(await result(client.rpc('my_game_url',{p_owner:owner,p_game_slug:slug})),owner,slug));
export const previewGameName=(slug,title)=>asOwner(async(owner,client)=>{if(!SLUG.test(slug)||typeof title!=='string'||title.length>80)throw new Error('Choose a game title first.');const value=receipt(await result(client.rpc('preview_game_url',{p_owner:owner,p_game_slug:slug,p_title:title})),owner,slug);if(typeof value?.claimed!=='boolean')throw new SlopError('invalid_response');return value;});
const PUBLIC_NAME_BATCH = 40;
export async function publicGameNames(games){
 if(!games?.length)return games;
 const slugs=[...new Set(games.map(g=>g.slug).filter(Boolean))];
 if(!slugs.length)return games;
 const chunks=[];
 for(let i=0;i<slugs.length;i+=PUBLIC_NAME_BATCH)chunks.push(slugs.slice(i,i+PUBLIC_NAME_BATCH));
 try{
  const batches=await Promise.all(chunks.map(chunk=>publicRead(()=>supabase.rpc('game_public_names',{p_game_slugs:chunk}),{timeoutMs:3000}).catch(()=>[])));
  const names=new Map(batches.flat().filter(r=>r&&SLUG.test(r.game_slug)&&validGameName(r.name)).map(r=>[r.game_slug,r.name]));
  return games.map(g=>({...g,public_name:names.get(g.slug)||null}));
 }
 catch{return games;} // The immutable original slug remains a valid share URL.
}
