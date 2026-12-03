import React from 'react';
export const appStoreUrl='https://apps.apple.com/us/app/slop-game/id6783292057';
export const playStoreUrl='https://play.google.com/store/apps/details?id=game.slop.api';

export default function DownloadLinks({compact=false}){
 return <div className="download-pair" aria-label="Download Slop">
  <a href={appStoreUrl} target="_blank" rel="noopener noreferrer" aria-label="Download Slop on the App Store">
   <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.2 12.8c0-2.7 2.2-4 2.3-4.1a5 5 0 0 0-4-2.2c-1.7-.2-3.3 1-4.1 1-.9 0-2.2-1-3.6-1-1.9 0-3.6 1.1-4.6 2.8-2 3.4-.5 8.5 1.4 11.2.9 1.3 2 2.8 3.5 2.7 1.4-.1 1.9-.9 3.6-.9s2.2.9 3.7.9 2.5-1.3 3.4-2.7a12 12 0 0 0 1.6-3.3 4.7 4.7 0 0 1-3.2-4.4ZM14.4 4.7A4.7 4.7 0 0 0 15.5 1a4.9 4.9 0 0 0-3.3 1.7 4.4 4.4 0 0 0-1.1 3.5 4 4 0 0 0 3.3-1.5Z"/></svg>
   <span>{compact?'iOS':'App Store'}</span>
  </a>
  <a href={playStoreUrl} target="_blank" rel="noopener noreferrer" aria-label="Get Slop on Google Play">
   <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 3.6a1.4 1.4 0 0 0-.5 1.1v14.6a1.4 1.4 0 0 0 .5 1.1l8.2-8.4L4.5 3.6Zm9.2 9.4-1.8 1.8 5.2 3a1.4 1.4 0 0 0 0-2.4l-3.4-2.4Zm3.4-3.4-5.2 3 1.8 1.8 3.4-2.4a1.4 1.4 0 0 0 0-2.4ZM6 2.9l6.7 6.8 2-2L6.6 3a1.4 1.4 0 0 0-.6-.1Zm6.7 11.4L6 21.1c.2 0 .4 0 .6-.1l8.1-4.7-2-2Z"/></svg>
   <span>{compact?'Android':'Google Play'}</span>
  </a>
 </div>;
}
