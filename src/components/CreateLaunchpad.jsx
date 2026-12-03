import React,{useRef,useState} from 'react';
import {Button,CopyButton} from './ui.jsx';
import {Icon} from './Icon.jsx';
import {CREATE_SPARKS,createBuildPrompt} from '../lib/create-brief.js';

function initialIdea(){
 try{const seed=sessionStorage.getItem('slop.remix-idea.v1');if(seed){sessionStorage.removeItem('slop.remix-idea.v1');return {spark:'custom',idea:seed};}}catch{}
 return {spark:'score',idea:CREATE_SPARKS[0].idea};
}

export default function CreateLaunchpad({connected=false,onSetup}) {
 const [seed]=useState(initialIdea);
 const [spark,setSpark]=useState(seed.spark),[idea,setIdea]=useState(seed.idea),[target,setTarget]=useState('cross-platform');
 const input=useRef(null),prompt=createBuildPrompt({idea,target});
 function choose(s){setSpark(s.id);setIdea(s.idea);if(s.id==='custom')input.current?.focus();}
 return <section className="create-launchpad" id="create-launchpad" aria-labelledby="create-launchpad-title">
  <h2 id="create-launchpad-title" tabIndex={-1}>Prompt builder</h2>
  <div className="create-launchpad-grid">
   <div className="create-idea">
    <div className="create-spark-picker" role="group" aria-label="Starter ideas">
     {CREATE_SPARKS.map(s=><button key={s.id} className={`create-spark tone-${s.tone}`} aria-pressed={spark===s.id} onClick={()=>choose(s)}>
      <span className="create-spark-icon"><Icon name={s.icon} size={20}/></span>
      <strong>{s.title}</strong>
      {spark===s.id&&<Icon name="check" size={14}/>}
     </button>)}
    </div>
    <label htmlFor="create-game-idea">Your idea
     <textarea ref={input} id="create-game-idea" value={idea} maxLength={1200} rows={3} onChange={e=>setIdea(e.target.value)} placeholder="Describe the game you want to make…"/>
    </label>
   </div>
   <aside className="create-handoff">
    <fieldset className="create-target">
     <legend>Platform</legend>
     <div role="group" aria-label="Game platform">
      {[['mobile','Phone'],['desktop','Desktop'],['cross-platform','Both']].map(([id,label])=><button key={id} aria-pressed={target===id} onClick={()=>setTarget(id)}>{label}</button>)}
     </div>
    </fieldset>
    <details className="create-prompt-preview">
     <summary>View prompt</summary>
     <pre>{prompt||'Add a game idea first.'}</pre>
    </details>
    <div className="create-handoff-actions">
     {prompt?<CopyButton value={prompt} label="Copy prompt for your AI"/>:<Button disabled icon="copy">Add an idea first</Button>}
     {!connected&&<button className="create-setup-link" onClick={onSetup}>Connect your coding app <Icon name="arrow" size={15}/></button>}
    </div>
   </aside>
  </div>
 </section>;
}
