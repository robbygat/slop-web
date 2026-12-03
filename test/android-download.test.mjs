import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {latestAndroidRelease} from '../src/lib/android-release.js';

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const release = JSON.parse(await read('public/downloads/android-release.json'));
const manifest = JSON.parse(await read('public/downloads/android-build-manifest.json'));

test('shared Android release metadata names the verified 2081 APK', () => {
  assert.equal(release.build, 2081);
  assert.equal(release.package, 'game.slop.api');
  assert.equal(release.version, '3.7.8');
  assert.equal(release.file, 'Slop-3.7.8-build-2081-universal.apk');
  assert.equal(release.url, `https://slop.game/downloads/${release.file}`);
  assert.equal(manifest.sourceUrl, `https://github.com/robbygat/slop-web/releases/download/android-3.7.8-build-2081/${release.file}`);
  assert.equal(release.sha256, '4e7f223e0c1462db06e42e4457792002e45ed31ad549277f5d53da7521014ad2');
  assert.deepEqual(release.source, manifest.source);
  assert.equal(release.source.commit, 'abf534c0454b921654716ef2f81d5aef12132109');
  assert.equal(release.source.includesWorkingTreeChanges, false);
  assert.equal(release.source.baseCommit, '8a98988faac9f7f17e327c298d297e55159a134a');
  assert.equal(release.source.patchSha256, 'a6d38c127b4c1d493202de0204bcf140ce8532a33bb3705fd3988d28f5d930cb');
});

test('download page and artifact manifest agree without changing ad gates', () => {
  for (const field of ['url', 'file', 'version', 'package', 'sha256']) {
    assert.equal(manifest[field], release[field]);
  }
  assert.equal(manifest.versionCode, release.build);
  assert.equal(manifest.bytes, 162211537);
  assert.equal(manifest.adsEnabled, false);
  assert.equal(manifest.housePromotionsPresent, true);
  assert.equal(manifest.AD_ID_permission, false);
  assert.equal(manifest.signingCertificateSha256, '4866dc903fe041f8e0bee3c240ae1340ec4ebcfdd5a4e34019f4fc8eb597b8ab');
});

test('hero and download page point Android users to Google Play and keep verified APK fallback metadata', async () => {
  const [hero, links, download] = await Promise.all([
    read('src/components/Hero.jsx'), read('src/components/DownloadLinks.jsx'), read('src/pages/Download.jsx'),
  ]);
  assert.match(hero, /<DownloadLinks compact\s*\/?>/);
  assert.match(links, /https:\/\/play\.google\.com\/store\/apps\/details\?id=game\.slop\.api/);
  assert.match(links, /href=\{playStoreUrl\}/);
  assert.match(download, /playStoreUrl/);
  assert.match(download, /href=\{playStore\}/);
  assert.match(download, /useAndroidRelease/);
  assert.match(download, /href=\{release\.url\}/);
  assert.match(download, /Build \{release\.build\}/);
  assert.doesNotMatch(links, /href=.*github\.com/);
});

test('freshness check bypasses browser cache and accepts a newer first-party release', async () => {
  const newer={...release,build:2082,file:'Slop-3.7.8-build-2082-universal.apk',url:'https://slop.game/downloads/Slop-3.7.8-build-2082-universal.apk'};
  const result=await latestAndroidRelease(release,async(url,options)=>{
    assert.equal(url,'/downloads/android-release.json');
    assert.equal(options.cache,'no-store');
    return {ok:true,json:async()=>newer};
  });
  assert.equal(result,newer);
});

test('failed, stale or foreign release metadata never replaces the bundled verified download', async () => {
  const bad=[null,{}, {...release,build:2074}, {...release,url:'https://github.com/other/file.apk'}, {...release,package:'other'}, {...release,sha256:'wrong'}, {...release,file:'../old.apk'}];
  for(const value of bad)assert.equal(await latestAndroidRelease(release,async()=>({ok:true,json:async()=>value})),release);
  assert.equal(await latestAndroidRelease(release,async()=>{throw Error('offline');}),release);
  assert.equal(await latestAndroidRelease(release,async()=>({ok:false})),release);
  assert.equal(await latestAndroidRelease(release,async()=>({ok:true,json:async()=>{throw Error('bad json');}})),release);
});

test('Pages verifies and stages the APK only after the site build and before upload', async () => {
  const flow=await read('.github/workflows/pages.yml');
  assert.ok(flow.indexOf('run: npm run build')<flow.indexOf('node scripts/stage-android-download.mjs'));
  assert.ok(flow.indexOf('node scripts/stage-android-download.mjs')<flow.indexOf('actions/upload-pages-artifact@'));
  assert.match(flow,/actions\/cache@[a-f0-9]{40}/);
  assert.match(flow,/hashFiles\('public\/downloads\/android-build-manifest\.json'\)/);
  assert.match(flow,/--metadata-dir public\/downloads\/archive\/2076/);
  assert.match(flow,/--metadata-dir public\/downloads\/archive\/2077/);
  assert.match(flow,/--metadata-dir public\/downloads\/archive\/2078/);
  assert.match(flow,/--metadata-dir public\/downloads\/archive\/2080/);
});

test('all four previous first-party APKs remain pinned for staging after upgrade', async () => {
  const archived = JSON.parse(await read('public/downloads/archive/2076/android-release.json'));
  const archiveManifest = JSON.parse(await read('public/downloads/archive/2076/android-build-manifest.json'));
  const {validateAndroidMetadata} = await import('../scripts/stage-android-download.mjs');
  const validated = validateAndroidMetadata(archived, archiveManifest);
  assert.equal(validated.file, 'Slop-3.7.7-build-2076-universal.apk');
  assert.equal(validated.sha256, '609161105b0c063e66dfce936c75a5c74058a967d32c77f4ab0815cd7b07bbab');
  assert.equal(validated.bytes, 184841937);
  const previousRelease = JSON.parse(await read('public/downloads/archive/2077/android-release.json'));
  const previousManifest = JSON.parse(await read('public/downloads/archive/2077/android-build-manifest.json'));
  const previous = validateAndroidMetadata(previousRelease, previousManifest);
  assert.equal(previous.file, 'Slop-3.7.7-build-2077-universal.apk');
  assert.equal(previous.sha256, 'a041ed8f6e73b95eda0ea70f71edd2177fd6cf96452161f961fa749fd3a19e7b');
  assert.equal(previous.bytes, 184841937);
  const latestPreviousRelease = JSON.parse(await read('public/downloads/archive/2078/android-release.json'));
  const latestPreviousManifest = JSON.parse(await read('public/downloads/archive/2078/android-build-manifest.json'));
  const latestPrevious = validateAndroidMetadata(latestPreviousRelease, latestPreviousManifest);
  assert.equal(latestPrevious.file, 'Slop-3.7.7-build-2078-universal.apk');
  assert.equal(latestPrevious.sha256, 'fafc01c0a668a129c5905e1cf11ce86f75687bbafdf93401103939b2d93be57d');
  assert.equal(latestPrevious.bytes, 160250775);
  const release2080 = JSON.parse(await read('public/downloads/archive/2080/android-release.json'));
  const manifest2080 = JSON.parse(await read('public/downloads/archive/2080/android-build-manifest.json'));
  const build2080 = validateAndroidMetadata(release2080, manifest2080);
  assert.equal(build2080.file, 'Slop-3.7.8-build-2080-universal.apk');
  assert.equal(build2080.sha256, '9baa5f8621609ec1aecb8bef67caee40bffda88e81345fd116c469ae2e76b6ce');
  assert.equal(build2080.bytes, 160250775);
});
