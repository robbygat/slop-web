import React,{useRef,useState} from 'react';
import {Button,CopyButton} from './ui.jsx';
import {Icon} from './Icon.jsx';
import {createBuildPrompt,nextRandomIdea} from '../lib/create-brief.js';

function initialIdea(){
 try{const seed=sessionStorage.getItem('slop.remix-idea.v1');if(seed){sessionStorage.removeItem('slop.remix-idea.v1');return seed;}}catch{}
 return '';
}

export default function CreateLaunchpad({connected=false,onSetup}) {
 const [idea,setIdea]=useState(initialIdea),[target,setTarget]=useState('cross-platform');
 const input=useRef(null),prompt=createBuildPrompt({idea,target});
 function shuffleIdea(){
  setIdea(current=>nextRandomIdea(current));
  input.current?.focus();
 }
 return <section className="create-launchpad" id="create-launchpad" aria-labelledby="create-launchpad-title">
  <div className="create-launchpad-top">
   <h2 id="create-launchpad-title" tabIndex={-1}>Describe your game</h2>
   <div className="create-launchpad-tools">
    <button type="button" className="create-shuffle-btn" onClick={shuffleIdea}><Icon name="shuffle" size={15}/><span>Shuffle idea</span></button>
    {idea.trim()&&<button type="button" className="create-clear-btn" onClick={()=>{setIdea('');input.current?.focus();}}>Clear</button>}
   </div>
  </div>
  <div className="create-launchpad-grid">
   <div className="create-idea">
    <label htmlFor="create-game-idea">What should players do?
     <textarea ref={input} id="create-game-idea" value={idea} maxLength={1200} rows={4} onChange={e=>setIdea(e.target.value)} placeholder="Describe the core mechanic, vibe, and twist — or tap Shuffle idea for a fresh concept…"/>
    </label>
   </div>
   <aside className="create-handoff">
    <fieldset className="create-target">
     <legend>Playable on</legend>
     <div role="group" aria-label="Game platform">
      {[['mobile','Phone'],['desktop','Desktop'],['cross-platform','Both']].map(([id,label])=><button key={id} aria-pressed={target===id} onClick={()=>setTarget(id)}>{label}</button>)}
     </div>
    </fieldset>
    <details className="create-prompt-preview">
     <summary>Preview build prompt</summary>
     <pre>{prompt||'Write a game idea or tap Shuffle idea first.'}</pre>
    </details>
    <div className="create-handoff-actions">
     {prompt?<CopyButton value={prompt} label="Copy build prompt"/>:<Button disabled icon="copy">Describe your idea first</Button>}
     {!connected&&<button className="create-setup-link" onClick={onSetup}>Set up app connection <Icon name="arrow" size={15}/></button>}
    </div>
   </aside>
  </div>
 </section>;
}
