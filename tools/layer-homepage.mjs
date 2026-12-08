// Puts the company homepage (next/) at "/" on top of the web app build in dist/.
//
// Additive by design: every route the app build wrote keeps working. Only "/"
// changes. The app's own root shell is kept at /home/ so the app, the service
// worker and installed copies still have a start page. See docs/HOMEPAGE-LAYER.md.
//
// Run after `vite build` and tools/postbuild-routes.mjs (npm run build does this).
import {copyFile, mkdir, readFile, readdir, writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {dirname, join, relative, resolve} from 'node:path';

const out = resolve(process.argv[2] || 'dist');
const src = resolve('next');
// Folders the homepage loads from. Nothing else in next/ is published.
const DIRS = ['css', 'js', 'vendor', 'worlds', 'assets', 'media', 'icons', 'og'];
const MARK = '<!-- slop:homepage-layer -->';

function fail(message) {
  console.error(`layer-homepage: ${message}`);
  process.exit(1);
}

async function* walk(dir) {
  for (const entry of await readdir(dir, {withFileTypes: true})) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (entry.isFile() && entry.name !== '.DS_Store') yield path;
  }
}

const rootPath = join(out, 'index.html');
if (!existsSync(rootPath)) fail(`${rootPath} is missing: build the app first`);
const appShell = await readFile(rootPath, 'utf8');
if (appShell.includes(MARK)) {
  console.log('layer-homepage: already layered, nothing to do');
  process.exit(0);
}
if (!/<script type="module"[^>]+src="\/assets\//.test(appShell)) fail('dist/index.html does not look like the app shell');

// Visits to "/" that belong to the app are sent on before anything is drawn:
// old share links and the 404 relay (/#/route), sign-in returns, /?game=, and
// an installed copy of the app (its start page is "/").
const FORWARD = `<script>(function(){var h=location.hash||'',s=location.search||'',to=null,g;` +
  `if(h.indexOf('#/')===0)to='/play/'+h;` +
  `else if(/(^#|&)(access_token|refresh_token|error|error_code|error_description|type)=/.test(h)||/[?&](code|error|error_description)=/.test(s))to='/play/'+s+h;` +
  `else if((g=/[?&]game=([A-Za-z0-9][A-Za-z0-9_-]{0,159})(&|$)/.exec(s)))to='/play/#/home?game='+g[1];` +
  `else if((window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true)to='/home/';` +
  `if(to)location.replace(to);})();</script>`;

let home = await readFile(join(src, 'index.html'), 'utf8');
const charset = '<meta charset="utf-8">';
const manifest = '<link rel="manifest" href="/site.webmanifest">';
if (!home.includes(charset)) fail('next/index.html has no charset tag to anchor the forwarder');
if (!home.includes(manifest)) fail('next/index.html no longer links /site.webmanifest');
home = home
  .replace(charset, `${charset}\n  ${MARK}\n  ${FORWARD}`)
  // One installable app, not two: the homepage points at the app's manifest.
  .replace(manifest, '<link rel="manifest" href="/manifest.webmanifest">');

// Copy the homepage's folders. A file the app build already wrote is never replaced.
const conflicts = [];
let copied = 0;
for (const dir of DIRS) {
  const from = join(src, dir);
  if (!existsSync(from)) fail(`next/${dir} is missing`);
  for await (const file of walk(from)) {
    const rel = relative(src, file);
    if (rel.startsWith(join('media', 'review'))) continue;
    const to = join(out, rel);
    if (existsSync(to)) {
      const [a, b] = await Promise.all([readFile(file), readFile(to)]);
      if (!a.equals(b)) conflicts.push(rel);
      continue;
    }
    await mkdir(dirname(to), {recursive: true});
    await copyFile(file, to);
    copied += 1;
  }
}
if (conflicts.length) fail(`these files exist in the app build with different contents:\n  ${conflicts.join('\n  ')}`);

// Every file the homepage names must exist in the output.
const missing = [];
for (const match of home.matchAll(/(?:src|href|poster|data-src(?:-hd|-sd)?|data-poster)="(\/[^"#?]+)"/g)) {
  const path = match[1];
  if (path.endsWith('/')) continue; // a page, not a file
  if (!existsSync(join(out, path))) missing.push(path);
}
if (missing.length) fail(`the homepage names files that are not in the build:\n  ${[...new Set(missing)].join('\n  ')}`);

// Keep the app's root shell reachable.
const homeDir = join(out, 'home');
if (existsSync(join(homeDir, 'index.html'))) fail('dist/home/index.html already exists; choose another place for the app shell');
await mkdir(homeDir, {recursive: true});
await writeFile(join(homeDir, 'index.html'), appShell.replace('<head>', '<head>\n<meta name="robots" content="noindex">'));
await writeFile(rootPath, home);
console.log(`layer-homepage: homepage at /, app shell at /home/, ${copied} files copied`);
