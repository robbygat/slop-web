import React,{useEffect,useState} from 'react';
import {Modal,Notice} from './ui.jsx';
export default function PhoneCode({game,onClose}){
 const[image,setImage]=useState(null),[error,setError]=useState(null);
 const url=`https://slop.game/play/${encodeURIComponent(game.slug)}`;
 const appUrl=`io.slop.game://play?game=${encodeURIComponent(game.slug)}`;
 useEffect(()=>{let current=true;import('qrcode').then(m=>m.default.toDataURL(url,{width:640,margin:4,errorCorrectionLevel:'M',color:{dark:'#001E4C',light:'#FFFFFF'}})).then(value=>{if(current)setImage(value);}).catch(e=>{if(current)setError(e);});return()=>{current=false;};},[url]);
 return <Modal title="Play on your phone" onClose={onClose} className="phone-code-modal"><p>Scan with your camera to jump straight into <strong>{game.name}</strong> in Slop.</p>{image?<img className="phone-code" src={image} alt={`QR code to play ${game.name} on your phone`}/>:<p role="status">Making your code…</p>}<Notice error={error}/><p className="fine">Opens right in the Slop app if installed, or plays immediately in your mobile browser.</p><a className="button full" href={appUrl}>Open in Slop app</a><a className="text-button" href="/download" onClick={onClose}>Get the Slop app</a></Modal>;
}
