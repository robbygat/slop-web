import {createClient} from '@supabase/supabase-js';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {escapeHtml, gameRoutes, readPublishedSoftware, renderPlatformGame, renderSoftwareIndex, softwareCatalog} from './software-index.mjs';

const out=resolve(process.argv[2]||'dist');
const api='https://api.slop.game';
const publicKey='sb_publishable_hR6MXJRNM9VuADkU8z-2mg_K9t7FBQL';
const fallbackImage='https://slop.game/assets/brand/slop-badge-512.png';
function replaceMeta(html,game,canonical){
 const title=escapeHtml(`${game.name||'Play a game'} · Slop`);
 const description=escapeHtml((game.description||'Play this community-made game on Slop.').trim().slice(0,240));
 const image=typeof game.thumb==='string'&&/^https:\/\/(?:api\.slop\.game|yqlolbebqfsodqgjlbeh\.supabase\.co)\//.test(game.thumb)?escapeHtml(game.thumb):fallbackImage;
 const url=escapeHtml(canonical);
 return html
  .replace(/<title>[^<]*<\/title>/,`<title>${title}</title>`)
  .replace(/<meta name="description" content="[^"]*">/,`<meta name="description" content="${description}">`)
  .replace(/<meta property="og:title" content="[^"]*">/,`<meta property="og:title" content="${title}">`)
  .replace(/<meta property="og:description" content="[^"]*">/,`<meta property="og:description" content="${description}">`)
  .replace(/<meta property="og:image" content="[^"]*">/,`<meta property="og:image" content="${image}">`)
  .replace(/<meta property="og:url" content="[^"]*">/,`<meta property="og:url" content="${url}">`)
  .replace(/<link rel="canonical" href="[^"]*">/,`<link rel="canonical" href="${url}">`);
}

// GitHub Pages serves this same SPA document at /claimed-game-name while
// retaining the incoming address. Asset URLs in Vite's built index are absolute.
const app=await readFile(resolve(out,'index.html'),'utf8');
await writeFile(resolve(out,'404.html'),app);
const appRoutes=[
 ['play','Play · Slop','Swipe and play AI-made games right in your browser on Slop.'],
 ['social','Social · Slop','Challenge crown holders, follow creators, and message players on Slop.'],
 ['create','Create · Slop','Build and publish AI games directly to Slop with Claude, Codex, or Cursor.'],
 ['multiplayer','Multiplayer · Slop','Play multiplayer games and challenge friends on Slop.'],
 ['quests','Quests · Slop','Complete daily and weekly missions to earn XP, Slop Coins, and looks.'],
 ['shop','Shop · Slop','Customize your Slop character with shells, finishes, and outfits.'],
 ['you','Your profile · Slop','Manage your Slop character, published games, and favorites.'],
 ['settings','Settings · Slop','Manage your Slop account settings.'],
 ['download','Get Slop · Slop','Play, share, and make AI games on web, iPhone, and Android.'],
 ['offline','Play Offline · Slop','Download Slop games to your device and play anywhere without Wi-Fi or cell service.'],
 ['embed','Play on Slop · Slop','Play community-made AI games embedded from Slop.'],
];
for(const [segment,title,description] of appRoutes){
 const dir=resolve(out,segment);
 await mkdir(dir,{recursive:true});
 await writeFile(resolve(dir,'index.html'),replaceMeta(app,{name:title.replace(/ · Slop$/,''),description},`https://slop.game/${segment}`));
}
const client=createClient(api,publicKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
const games=await readPublishedSoftware(client);
const catalog=softwareCatalog(games);
const routes=gameRoutes(games);
for(const [route,{game,canonical}] of routes){
 const directory=resolve(out,route);
 await mkdir(directory,{recursive:true});
 await writeFile(resolve(directory,'index.html'),game.source==='app-platform'?renderPlatformGame(game):replaceMeta(app,game,canonical));
}
await mkdir(resolve(out,'games'),{recursive:true});
await writeFile(resolve(out,'games/index.html'),renderSoftwareIndex(catalog));
await writeFile(resolve(out,'games/catalog.json'),`${JSON.stringify(catalog,null,2)}\n`);
console.log(`Generated ${routes.size} HTTP-200 game routes and a complete ${catalog.count}-entry software index.`);
