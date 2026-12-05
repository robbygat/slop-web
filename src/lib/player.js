import bootstrap from './player-bootstrap.js?raw';
import {trustedEntry} from './contracts.js';
import {gamePolicy} from './player-contracts.js';
import {installGameStorage} from './player-storage.js';
import {installLegacyKeyboard,legacyControlSpec,auditedCursorStyle} from './player-input.js';
import {persistentAssetCache} from './persist-assets.js';
import {preparePersistentDocument} from './persist-document.js';
import {getOfflineGameByUrl} from './offline-vault.js';
export {gamePolicy,acceptPlayerEvent} from './player-contracts.js';
const prefetched=new Map();
const PREFETCH_LIMIT=6,PREFETCH_TTL=180000;
let threeEnginePromise=null;
function loadThreeEngine(signal){
 if(!threeEnginePromise){
  threeEnginePromise=fetch('/game-frame/three-r128.min.js',{credentials:'same-origin',cache:'force-cache',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(25000)]):AbortSignal.timeout(25000)})
   .then(r=>{if(!r.ok)throw new Error('Could not load the 3D World engine. Please retry.');return r.text();})
   .catch(err=>{threeEnginePromise=null;throw err;});
 }
 return threeEnginePromise;
}
async function readBoundedBytes(response){
 const reader=response.body.getReader();const chunks=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>8*1024*1024)throw new Error('This game document exceeds the player limit.');chunks.push(value);}}catch(e){await reader.cancel().catch(()=>{});throw e;}
 const bytes=new Uint8Array(size);let offset=0;chunks.forEach(c=>{bytes.set(c,offset);offset+=c.length;});
 return bytes;
}
export function prefetchDocument(url){
 if(!url||typeof fetch!=='function'||navigator?.connection?.saveData||!trustedEntry(url,{preview:false}))return;
 const existing=prefetched.get(url);
 if(existing&&Date.now()-existing.at<PREFETCH_TTL)return;
 if(prefetched.size>=PREFETCH_LIMIT){const oldest=prefetched.keys().next().value;if(oldest)prefetched.delete(oldest);}
 const promise=fetch(url,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'default',signal:AbortSignal.timeout(15000)})
  .then(r=>r.ok?readBoundedBytes(r):null).catch(()=>null);
 prefetched.set(url,{at:Date.now(),promise});
 promise.then(bytes=>{if(!bytes&&prefetched.get(url)?.promise===promise)prefetched.delete(url);});
}
export async function loadDocument(url,{signal,preview=false,persistent=false,manifest,matchExpected=false}={}){
 if(!trustedEntry(url,{preview}))throw new Error('This game URL is not trusted.');
 const useCache=persistent&&!preview;
 let bytes=null,offlineHit=null;
 if(!preview&&!useCache){
  offlineHit=await getOfflineGameByUrl(url).catch(()=>null);
 }
 if(offlineHit?.html){
  bytes=new TextEncoder().encode(offlineHit.html);
 }else if(useCache){
  const cached=await persistentAssetCache.get({entry:url,path:'index.html',manifest,signal});
  if(cached)bytes=new Uint8Array(cached instanceof ArrayBuffer?cached:await new Response(cached).arrayBuffer());
 }else if(!preview){
  const hit=prefetched.get(url);
  if(hit&&Date.now()-hit.at<PREFETCH_TTL){bytes=await hit.promise;}
 }
 if(!bytes){
  const response=await fetch(url,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:preview?'no-store':'default',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(25000)]):AbortSignal.timeout(25000)});
  if(!response.ok)throw new Error(preview?'This preview expired or is not available. Reopen it to get a fresh link.':'This game could not be loaded. Please retry.');
  bytes=await readBoundedBytes(response);
 }
 const source=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
 const doc=new DOMParser().parseFromString(source,'text/html');
 doc.querySelectorAll('base,meta[http-equiv],iframe,object,embed').forEach(node=>node.remove());
 // Persistent boot code is verified and cached by content hash. Lazy assets
 // still use the source-bound host bridge; Arcade retains its existing path.
 if(useCache){
  await preparePersistentDocument(doc,{sourceBytes:bytes.length,read:path=>persistentAssetCache.get({entry:url,path,manifest,signal})});
 }
 const base=url.slice(0,url.lastIndexOf('/')+1);const csp=gamePolicy(base);
 const policy=doc.createElement('meta');policy.httpEquiv='Content-Security-Policy';policy.content=csp;
 const referrer=doc.createElement('meta');referrer.name='referrer';referrer.content='no-referrer';
 const boot=doc.createElement('script');boot.textContent=`${preview?'window.__slopPreviewCapture=true;\n':''}${matchExpected?"Object.defineProperty(window,'__slopMatchExpected',{value:true,writable:false,configurable:false});\n":''}Object.defineProperty(window,'__slopPersistAssets',{value:Object.freeze({base:${JSON.stringify(base)}}),writable:false,configurable:false});\n(${installGameStorage.toString()})();\n(${installLegacyKeyboard.toString()})(${JSON.stringify(legacyControlSpec(url))});\n${bootstrap}`;
 const platform=[];
 if(persistent||offlineHit?.usesThree){const engine=doc.createElement('script');engine.textContent=(await loadThreeEngine(signal)).replace(/<\/script/gi,'<\\/script');platform.push(engine);}
 const view=doc.createElement('meta');view.name='viewport';view.content='width=device-width,initial-scale=1,viewport-fit=cover';
 const cursorCss=auditedCursorStyle(url);if(cursorCss){const style=doc.createElement('style');style.textContent=cursorCss;doc.head.append(style);}
 doc.head.prepend(policy,referrer,view,boot,...platform);
 // Inject <base> in serialized HTML instead of live DOM to avoid triggering the parent page's CSP base-uri 'self' violation.
 const escapedBase=base.replace(/&/g,'&amp;').replace(/"/g,'&quot;');
 const serialized=doc.documentElement.outerHTML.replace(/<head([^>]*)>/i,`<head$1><base href="${escapedBase}">`);
 return {html:'<!doctype html>'+serialized,csp};
}
