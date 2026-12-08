// One-off renderer for the site's share image and app icons. Not part of the scheduled run:
// re-run only when the hero or the brand mark changes.
//
//   node next/serve.mjs &                      # the site on http://127.0.0.1:5180
//   node next/seo/render-images.mjs            # writes next/og/slop.jpg and next/icons/*.png
//
// Uses the zero-dependency Chrome DevTools driver from the games harness (override with CDP_DRIVER).
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const NEXT = fileURLToPath(new URL('..', import.meta.url));
const ORIGIN = process.env.SITE_ORIGIN || 'http://127.0.0.1:5180';
const DRIVER = process.env.CDP_DRIVER; // path to a module exporting launchChrome()
if (!DRIVER) throw new Error('Set CDP_DRIVER to a headless Chrome driver module.');
const {launchChrome} = await import(DRIVER);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = await launchChrome({gpu: true});
const s = chrome.session;
await s.send('Page.enable');

async function shoot({url, width, height, format = 'png', quality, before = '', waitFor = 'true', settle = 400, file}) {
  await s.send('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 1, mobile: false});
  const {identifier} = await s.send('Page.addScriptToEvaluateOnNewDocument', {source: before});
  await s.send('Page.navigate', {url});
  const t0 = Date.now();
  for (;;) {
    const {result} = await s.send('Runtime.evaluate', {expression: `!!(${waitFor})`, returnByValue: true}).catch(() => ({result: {}}));
    if (result.value) break;
    if (Date.now() - t0 > 30000) throw new Error(`timed out waiting for ${waitFor} on ${url}`);
    await sleep(150);
  }
  await sleep(settle);
  const {data} = await s.send('Page.captureScreenshot', {format, ...(quality ? {quality} : {}), clip: {x: 0, y: 0, width, height, scale: 1}});
  await s.send('Page.removeScriptToEvaluateOnNewDocument', {identifier});
  writeFileSync(file, Buffer.from(data, 'base64'));
  console.log(`wrote ${file.replace(NEXT, 'next/')} (${width}x${height})`);
}

try {
  // Share image: the hero itself at 1200x630, after the cast has loaded, without the cold-start intro.
  mkdirSync(`${NEXT}og`, {recursive: true});
  await shoot({
    url: `${ORIGIN}/`, width: 1200, height: 630, format: 'jpeg', quality: 86,
    before: `try{sessionStorage.setItem('slop.intro','1')}catch(e){}`,
    waitFor: `document.querySelector('#hero-stage.is-ready canvas')`, settle: 2500,
    file: `${NEXT}og/slop.jpg`,
  });

  // Icons from the brand mark: square (the OS rounds it) and maskable (S inside the 80% safe zone).
  mkdirSync(`${NEXT}icons`, {recursive: true});
  const svg = readFileSync(`${NEXT}assets/brand/favicon.svg`, 'utf8');
  const path = svg.match(/<path[\s\S]*?\/>/)[0];
  const icon = (size, inset) => `data:text/html,${encodeURIComponent(`<!doctype html><html><body style="margin:0;background:#0a101b">` +
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1254 1254" style="display:block">` +
    `<rect width="1254" height="1254" fill="#0a101b"/><g transform="translate(627 627) scale(${inset}) translate(-627 -627)">${path}</g></svg></body></html>`)}`;
  for (const [name, size, inset] of [['apple-touch-icon', 180, 1], ['icon-192', 192, 1], ['icon-512', 512, 1], ['icon-maskable-512', 512, 0.78]]) {
    await shoot({url: icon(size, inset), width: size, height: size, file: `${NEXT}icons/${name}.png`, settle: 100});
  }
} finally {
  await chrome.close();
}
