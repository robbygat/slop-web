import React from 'react';
import {Icon} from '../components/Icon.jsx';
import {appStoreUrl,playStoreUrl} from '../components/DownloadLinks.jsx';
import {useAndroidRelease} from '../components/useAndroidRelease.js';
import './download.css';
export const appStore=appStoreUrl;
export const playStore=playStoreUrl;

export default function Download(){
 const release=useAndroidRelease();
 return <div className="download-page">
  <header className="download-heading">
   <img className="download-badge" src="/assets/brand/slop-badge-512.png" width="112" height="112" alt="Slop"/>
   <div>
    <h1>Get Slop.</h1>
    <p>One account across web, iPhone, and Android.</p>
   </div>
  </header>
  <div className="download-options">
   <section className="download-platform">
    <h2>iPhone</h2>
    <p>Download on the Apple App Store.</p>
    <a className="store-link" href={appStore} target="_blank" rel="noopener noreferrer"><Icon name="download"/><span>App Store</span><Icon name="arrow" size={18}/></a>
   </section>
   <section className="download-platform">
    <h2>Android</h2>
    <p>Get it on Google Play.</p>
    <a className="store-link" href={playStore} target="_blank" rel="noopener noreferrer"><Icon name="download"/><span>Google Play</span><Icon name="arrow" size={18}/></a>
    <details className="apk-details">
     <summary>Direct APK (v{release.version} · Build {release.build})</summary>
     <p><a className="inline-link" href={release.url} download={release.file}>Download {release.file} <Icon name="arrow" size={15}/></a></p>
     <p>{release.size} · {release.date} · {release.architectures||'Android ARM64'}</p>
     <details><summary>SHA-256</summary><code className="checksum">{release.sha256}</code></details>
    </details>
   </section>
  </div>
 </div>;
}
