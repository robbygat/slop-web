import React,{useId} from 'react';

// Exact 28px sword geometry from the mobile QuestNavIcon painter. The rear
// blade is masked only along the front edge, leaving a clear seam over any UI.
export function QuestGlyph({transform}){
 const seamId=useId(),blade='M5 3L10 4L21 15L17 19L6 8Z';
 const sword=<g fill="currentColor" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={blade}/><path d="M16 20L22 14M20 19L24 23M22.5 24.5L25 22" fill="none"/></g>;
 return <g transform={transform}>
  <defs><mask id={seamId} maskUnits="userSpaceOnUse" x="-2" y="-2" width="32" height="32" style={{maskType:'luminance'}}><rect x="-2" y="-2" width="32" height="32" fill="white" stroke="none"/><path d={blade} fill="none" stroke="black" strokeWidth="4.5" strokeLinejoin="round"/></mask></defs>
  <g mask={`url(#${seamId})`}><g transform="translate(28 0) scale(-1 1)">{sword}</g></g>
  {sword}
 </g>;
}
const paths={
 bell:<><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4"/></>,
 coins:<><ellipse cx="12" cy="7" rx="8" ry="4"/><path d="M4 7v5c0 5 16 5 16 0V7M4 12v5c0 5 16 5 16 0v-5"/></>,
 cursor:<path d="m5 3 14 10-7 1-4 7Z"/>,
 quest:<QuestGlyph transform="scale(.8571428571428571)"/>,
 pause:<><path d="M8 5v14M16 5v14" strokeWidth="3"/></>,
 moon:<path d="M21 13a9 9 0 1 1-10-10 7 7 0 0 0 10 10Z"/>,
 sun:<><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></>,
 appearance:<><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor" stroke="none"/></>,
 home:<><path d="m3 10 9-7 9 7v11h-6v-7H9v7H3Z"/></>,
 play:<><path d="m9 5 10 7-10 7Z"/></>,
 build:<><path d="m14 3 7 7-3 3-3-3-9 11-3-3 11-9-3-3Z"/></>,
 social:<><path d="M21 11a8 8 0 0 1-8 8H8l-5 3 1-6a8 8 0 1 1 17-5Z"/><path d="M8 10h8m-8 4h5"/></>,
 shop:<><path d="m5 8-2 12h18L19 8ZM8 8V6a4 4 0 0 1 8 0v2"/></>,
 user:<><circle cx="12" cy="8" r="4"/><path d="M4 22v-3a8 8 0 0 1 16 0v3"/></>,
 search:<><circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/></>,
 arrow:<><path d="M4 12h15m-6-6 6 6-6 6"/></>,
 back:<><path d="M20 12H5m6-6-6 6 6 6"/></>,
 close:<><path d="m6 6 12 12M6 18 18 6"/></>,
 plus:<><path d="M12 4v16M4 12h16"/></>,
 heart:<><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></>,
 connect:<><rect x="2" y="3" width="14" height="11" rx="2"/><path d="M5 19h7m-4-5v5"/><rect x="16" y="10" width="6" height="11" rx="1.5"/></>,
 download:<><path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/></>,
 settings:<><path d="m9 3-1 3-3 1-2 4 2 2v4l4 2 3-1 3 1 4-2v-4l2-2-2-4-3-1-1-3Z"/><circle cx="12" cy="11" r="3"/></>,
 check:<path d="m4 12 5 5L20 6"/>,
 chevron:<path d="m9 5 7 7-7 7"/>,
 refresh:<><path d="M20 8a8 8 0 1 0 0 8M20 3v6h-6"/></>,
 share:<><path d="M12 16V3m-4 4 4-4 4 4M5 11H3v10h18V11h-2"/></>,
 volume:<><path d="m11 4-6 5H2v6h3l6 5ZM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/></>,
 mute:<><path d="m11 4-6 5H2v6h3l6 5ZM16 9l6 6m0-6-6 6"/></>,
 crown:<><path d="m3 6 5 5 4-8 4 8 5-5-2 13H5ZM5 22h14"/></>,
 code:<><path d="m8 6-6 6 6 6m8-12 6 6-6 6M14 3l-4 18"/></>,
 copy:<><rect x="8" y="8" width="13" height="13" rx="3"/><path d="M16 8V3H3v13h5"/></>,
 lock:<><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V6a4 4 0 0 1 8 0v4m-4 5v2"/></>,
 book:<><path d="M12 5v16M3 3h5a4 4 0 0 1 4 3 4 4 0 0 1 4-3h5v16h-5a4 4 0 0 0-4 2 4 4 0 0 0-4-2H3Z"/></>,
 logout:<><path d="M9 3H3v18h6m5-14 5 5-5 5M8 12h13"/></>,
 shuffle:<><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></>,
 remix:<><path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></>,
 bolt:<><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/></>,
 sliders:<><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.5" fill="currentColor"/><circle cx="15" cy="17" r="2.5" fill="currentColor"/></>,
 spark:<><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/></>,
};
export function Icon({name,size=22,...props}){return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]||paths.play}</svg>;}
