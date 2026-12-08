/* Slop Creator Runtime 1 */
(function(g){
'use strict';
const cb={pause:[],resume:[],restart:[],resize:[],start:[]},pts=new Map(),keys=new Set(),d=document,M=Math,R=M.round,mx=M.max,mn=M.min,rn=M.random,N=Number,fin=N.isFinite,oa=Object.assign,oc=Object.create,fz=Object.freeze,rAF=f=>g.requestAnimationFrame(f),cAF=i=>g.cancelAnimationFrame(i),inP={pointers:pts,keys,x:0,y:0,down:!1,pressed:!1,released:!1},FIX='position:fixed;inset:0;pointer-events:none;',SF=['top','right','bottom','left'];
const ev=(t,f,o,x=g)=>x.addEventListener(t,f,o),cl=(v,a,b)=>mx(a,mn(b,v)),el=t=>d.createElement(t),sn=n=>fin(n)?cl(R(n),0,9007199254740991):0,js=g.JSON.stringify.bind(g.JSON),nO=o=>oa(oc(null),o),isA=Array.isArray,isF=x=>typeof x==='function',isS=x=>typeof x==='string',isO=x=>!!(x&&typeof x==='object'),aF=(n,f)=>Array.from({length:n},f),S=String;
const mk=(t,u,c,p)=>{const e=el(t);e.setAttribute('data-slop-owned-ui',u);if(c)e.style.cssText=c;(p||d.body||d.documentElement).appendChild(e);return e;};
let sf,fr=0,lt=0,tm=0,draw,rk='2d',au,thP,pa=!1,mu=g.__slopMuted===!0,rd=!1,ov=!1,rQ=null,st=!1,hs=0,oT=0,lS=0,lH='',rm=!!(g.matchMedia&&g.matchMedia('(prefers-reduced-motion:reduce)').matches);
const ii=g.__slopSafeInsets||{},sa={top:fin(ii.top)?mx(0,ii.top):72,right:fin(ii.right)?mx(0,ii.right):16,bottom:fin(ii.bottom)?mx(0,ii.bottom):40,left:fin(ii.left)?mx(0,ii.left):16};
const nt=g.__slopNativeTimers||{},nST=nt.setTimeout||g.setTimeout.bind(g),nCT=nt.clearTimeout||g.clearTimeout.bind(g),pP=isF(g.__slopClaimBridge)?g.__slopClaimBridge():null,pN=g.performance&&g.performance.now?g.performance.now.bind(g.performance):Date.now;
const rs={id:null,nc:null,at:0,ins:0,max:0};
['pointerdown','touchstart','keydown'].forEach(t=>{try{ev(t,e=>{if(e&&e.isTrusted)rs.ins++;},{capture:!0,passive:!0},d);}catch(_){}});
function post(m){const j=js(isO(m)?nO(m):m);if(pP){try{pP(j);return;}catch(_){}}const b=(g.webkit&&g.webkit.messageHandlers&&g.webkit.messageHandlers.SlopBridge)||g.SlopBridge;if(b&&b.postMessage)b.postMessage(j);else if(g.parent!==g)g.parent.postMessage(j,'*');}
const fail=e=>post({type:'loadError',message:S(e&&e.message||e||'Error').slice(0,1800),code:'runtime_failure'});
const syncS=()=>{try{const r=d.documentElement.style;SF.forEach(k=>r.setProperty('--slop-safe-'+k,sa[k]+'px'));r.setProperty('--slop-hud-clearance',mx(sa.top,68)+'px');}catch(_){}};
syncS();
const clrI=()=>{pts.clear();keys.clear();inP.down=inP.pressed=inP.released=!1;},auOff=()=>mu||g.__slopMuted===!0||pa||d.hidden,auS=()=>{if(!au||au.state==='closed')return;const o=auOff()?au.suspend():au.resume();if(o&&o.catch)o.catch(()=>{});};
const W=()=>sf&&sf.width>1?sf.width:g.innerWidth||390,H=()=>sf&&sf.height>1?sf.height:g.innerHeight||844,cAll=(a,x)=>a.forEach(f=>{try{f(x);}catch(e){fail(e);}});
function rsz(){
if(!sf)return;const p=g.__SLOP_PERF,raw=mx(1,N(g.devicePixelRatio)||1);
sf.width=mx(1,g.innerWidth);sf.height=mx(1,g.innerHeight);sf.dpr=mn(rk==='3d'?(p&&p.webglDpr||1.5):(p&&p.dpr||2),raw);
sf.canvas.width=R(sf.width*sf.dpr);sf.canvas.height=R(sf.height*sf.dpr);
if(sf.ctx)sf.ctx.setTransform(sf.dpr,0,0,sf.dpr,0,0);if(gC)szG();if(fC)szF();cAll(cb.resize,sf);
}
function rng(s){
let a=isS(s)?[...s].reduce((h,c)=>M.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261):(fin(s)?s>>>0:(Date.now()^0x9e3779b9)>>>0);
a=a||0x6d2b79f5;return()=>{a=(a+0x6d2b79f5)|0;let t=M.imul(a^(a>>>15),1|a);t=(t+M.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};
}
const pP0=[],fP=aF(96,()=>({l:!1,x:0,y:0,vx:0,vy:0,t:0,d:.5,c:'#fff',r:3,g:260,sh:0})),fR=aF(16,()=>({l:!1,x:0,y:0,r0:6,r1:56,t:0,d:.32,c:'#FFD166',w:3})),fTr=oc(null),fTk=[];
let pL=null,fC=null,fX=null,fAf=0,fLt=0,fPc=0,fRc=0;
const gPL=()=>pL&&pL.parentNode?pL:(pL=mk('div','fx-pop',FIX+'z-index:2147482998;overflow:hidden'));
const szC=(cv,cx)=>{if(!cv)return;const dp=mn(2,sf&&sf.dpr||1);cv.width=R(W()*dp);cv.height=R(H()*dp);if(cx)cx.setTransform(dp,0,0,dp,0,0);};
const szF=()=>szC(fC,fX),gFC=()=>{if(fC&&fC.parentNode)return fX;fC=mk('canvas','fx-canvas',FIX+'width:100vw;height:100dvh;z-index:2147482999');fX=fC.getContext('2d');szF();return fX;};
const fxSch=()=>{if(!fAf&&!pa&&!d.hidden){fLt=0;fAf=rAF(fxT);}};
function fxT(nw){
fAf=0;if(pa||d.hidden){fLt=0;return;}
const dt=fLt?cl((nw-fLt)/1e3,.001,.05):1/60;fLt=nw;const c=gFC();if(!c)return;let any=!1;c.clearRect(0,0,W(),H());
for(let i=0;i<fTk.length;i++){const tr=fTr[fTk[i]];if(!tr||!tr.n)continue;let al=0,pv=null;c.save();c.lineCap='round';c.strokeStyle=tr.c;for(let k=0;k<tr.n;k++){const pt=tr.p[(tr.h-tr.n+k+24)%24];pt.a+=dt;if(pt.a>=pt.l){pv=null;continue;}al++;const fc=1-pt.a/pt.l;if(pv){c.globalAlpha=fc*.68;c.lineWidth=mx(.8,tr.s*fc);c.beginPath();c.moveTo(pv.x,pv.y);c.lineTo(pt.x,pt.y);c.stroke();}pv=pt;}c.restore();if(al)any=!0;else tr.n=0;}
for(let i=0;i<16;i++){const r=fR[i];if(!r.l)continue;r.t+=dt;if(r.t>=r.d){r.l=!1;continue;}any=!0;const k=r.t/r.d;c.save();c.globalAlpha=(1-k)*.85;c.strokeStyle=r.c;c.lineWidth=mx(.6,r.w*(1-k*.72));c.beginPath();c.arc(r.x,r.y,r.r0+(r.r1-r.r0)*(1-M.pow(1-k,3)),0,6.2832);c.stroke();c.restore();}
for(let i=0;i<96;i++){const p=fP[i];if(!p.l)continue;p.t+=dt;if(p.t>=p.d){p.l=!1;continue;}any=!0;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;const a=1-p.t/p.d;c.globalAlpha=a;c.beginPath();if(p.sh===1){c.strokeStyle=p.c;c.lineWidth=mx(1,p.r*.75*a);c.lineCap='round';c.moveTo(p.x,p.y);c.lineTo(p.x-p.vx*.032,p.y-p.vy*.032);c.stroke();}else if(p.sh===2){c.strokeStyle=p.c;c.lineWidth=mx(1,p.r*.45);c.arc(p.x,p.y,p.r*(1.2-.5*a),0,6.2832);c.stroke();}else{c.fillStyle=p.c;c.arc(p.x,p.y,p.r*(.4+.6*a),0,6.2832);c.fill();}}
c.globalAlpha=1;if(any)fAf=rAF(fxT);else{fLt=0;c.clearRect(0,0,W(),H());}
}
function fxB(x,y,o={}){
if(rm||!fin(x)||!fin(y))return;const n=cl(R(N(o.n)||14),1,24),sp=cl(N(o.speed)||180,10,900),lf=cl(N(o.life)||.55,.08,1.6),sz=fin(N(o.size))?cl(N(o.size),1,16):3,sh=o.shape==='spark'?1:o.shape==='ring'?2:0,gr=o.gravity==null||!fin(N(o.gravity))?260:cl(N(o.gravity),-800,1400),col=isS(o.color)&&o.color||'#FFD166';
for(let i=0;i<n;i++){const p=fP[fPc];fPc=(fPc+1)%96;const ag=rn()*6.2832,v=sp*(.35+rn()*.75);oa(p,{l:!0,x,y,vx:M.cos(ag)*v,vy:M.sin(ag)*v,d:lf*(.65+rn()*.55),t:0,c:col,r:sz*(.65+rn()*.7),g:gr,sh});}
gFC();fxSch();
}
function fxRg(x,y,o={}){if(rm||!fin(x)||!fin(y))return;const r=fR[fRc];fRc=(fRc+1)%16;oa(r,{l:!0,x,y,r0:6,r1:cl(N(o.radius)||56,12,260),d:cl(N(o.duration)||320,80,1e3)/1e3,t:0,c:isS(o.color)&&o.color||'#FFD166',w:cl(N(o.lineWidth)||3,1,10)});gFC();fxSch();}
function fxTr(id,x,y,o={}){
if(rm||!fin(x)||!fin(y))return;let k=isS(id)?id.trim().slice(0,32):'default';if(!k||k==='__proto__'||k==='constructor'||k==='prototype')k='default';
let tr=fTr[k];if(!tr){if(fTk.length>=16){const ev=fTk.shift();if(ev)delete fTr[ev];}tr={p:aF(24,()=>({x:0,y:0,a:0,l:.24})),h:0,n:0,c:'#FFD166',s:6};fTr[k]=tr;fTk.push(k);}
if(isS(o.color)&&o.color)tr.c=o.color;if(fin(N(o.size)))tr.s=cl(N(o.size),1,24);oa(tr.p[tr.h],{x,y,a:0,l:cl(N(o.life)||.24,.05,1)});tr.h=(tr.h+1)%24;if(tr.n<24)tr.n++;gFC();fxSch();
}
const fx=fz({
hitstop(ms=60){if(!rm)hs=mx(hs,cl(N(ms)||60,16,180)/1e3);},
popText(x,y,txt,o={}){
const s=txt==null?'':S(txt).slice(0,28);if(!s)return;let it=pP0.find(p=>!p.a);
if(!it&&pP0.length<18){it={e:mk('div','fx-pop-item','position:absolute;left:0;top:0;font:800 18px/1 sans-serif;white-space:nowrap;text-shadow:0 2px 8px #000a;pointer-events:none',gPL()),a:!1,t:0};pP0.push(it);}
if(!it)return;it.a=!0;if(it.t)nCT(it.t);
const px=R(fin(x)?x:W()*.5),py=R(fin(y)?y:H()*.42),du=cl(N(o.duration)||650,240,1400),cs=it.e.style,tr=`translate3d(${px}px,`;
it.e.textContent=s;oa(cs,{color:o.color||'#fff',fontSize:cl(N(o.size)||18,12,36)+'px',transition:'none',opacity:'1',transform:tr+py+'px,0) translate(-50%,-50%) scale(.86)'});
if(!rm){void it.e.offsetWidth;oa(cs,{transition:`transform ${du}ms ease-out,opacity ${du}ms ease-out`,opacity:'0',transform:tr+(py-42)+'px,0) translate(-50%,-50%) scale(1.06)'});}
it.t=nST(()=>{it.a=!1;cs.opacity='0';},rm?mn(360,du):du+40);
},
shake(px=6,ms=180){if(rm||!sf||!sf.canvas)return;const a=cl(N(px)||6,1,20),du=cl(N(ms)||180,40,450),t0=pN();(function k(n){const t=n-t0;if(t>=du||pa||ov){sf.canvas.style.transform='';return;}const f=1-t/du;sf.canvas.style.transform=`translate3d(${((rn()*2-1)*a*f).toFixed(1)}px,${((rn()*2-1)*a*f).toFixed(1)}px,0)`;rAF(k);})(t0);},
flash(c='rgba(255,80,80,.35)',ms=140){if(rm)return;const du=cl(N(ms)||140,60,400),n=mk('div','fx-flash',`position:absolute;inset:0;background:${c};opacity:.42;transition:opacity ${du}ms;pointer-events:none`,gPL());rAF(()=>{n.style.opacity='0';});nST(()=>n.remove(),du+50);},
burst:fxB,particles:fxB,ring:fxRg,trail:fxTr
});
const gTm=(d0,m)=>{const w=fin(N(d0))?cl(N(d0),.01,.5):.11;let r=0;return{[m](){r=w;},update(dt){const x=fin(N(dt))?cl(N(dt),0,1):0;if(r>0)r=mx(0,r-x);},consume(){if(r>0){r=0;return!0;}return!1;},reset(){r=0;},get active(){return r>0;}};};
const feel=fz({coyote:(s=.11)=>gTm(s,'touch'),buffer:(s=.12)=>gTm(s,'press'),damp:(a,b,l,dt)=>!fin(a)||!fin(b)?(fin(b)?b:0):b+(a-b)*M.exp(-mx(0,fin(l)?l:0)*cl(fin(dt)?dt:0,0,1))});
let auB=null,auN=null,aV=0;const lCu=oc(null),PENT=[0,2,4,7,9,12,14,16,19,21,24,26,28,31,33,36];
const sV=(p,v,t)=>p.setValueAtTime(v,t),eR=(p,v,t)=>p.exponentialRampToValueAtTime(v,t);
function aCtx(){if(au&&au.state!=='closed')return au;au=auB=auN=null;const AC=g.AudioContext||g.webkitAudioContext;return AC?(au=new AC()):null;}
function gBs(c){if(auB)return auB;try{const m=c.createGain();m.gain.value=.32;if(isF(c.createDynamicsCompressor)){const k=c.createDynamicsCompressor();k.threshold.value=-16;k.knee.value=12;k.ratio.value=8;m.connect(k);k.connect(c.destination);}else m.connect(c.destination);auB=m;}catch(_){auB=c.destination;}return auB;}
function gNs(c){if(auN)return auN;const sr=mx(8e3,N(c.sampleRate)||44100),ln=cl(M.floor(sr*.5),1,sr),bf=c.createBuffer(1,ln,sr),ch=bf.getChannelData(0);for(let i=0;i<ln;i++)ch[i]=rn()*2-1;return auN=bf;}
const okCu=k=>{if(auOff())return!1;const nw=pN();if(lCu[k]!=null&&nw-lCu[k]<40)return!1;lCu[k]=nw;return!0;};
function trV(nd,cln,ds,dl){if(aV>=16)return!1;aV++;let dn=!1;const rl=()=>{if(dn)return;dn=!0;if(aV>0)aV--;cln.forEach(x=>{try{x&&x.disconnect&&x.disconnect();}catch(_){}});};try{nd.onended=rl;}catch(_){}nST(rl,cl(M.ceil(((dl||0)+ds)*1e3)+120,80,1500));return!0;}
function sT(fr,du=.1,tp='triangle',o={}){
if(auOff()||aV>=16)return!1;const c=aCtx();if(!c)return!1;auS();
try{const ds=cl(N(du)||.1,.01,1.5),dl=cl(N(o.dl)||0,0,.6),t0=(N(c.currentTime)||0)+dl,f0=cl((N(fr)||440)*(N(o.pitch)||1),40,8e3),os=c.createOscillator(),gn=c.createGain();os.type=tp;sV(os.frequency,f0,t0);if(fin(N(o.ef)))eR(os.frequency,cl(N(o.ef),40,8e3),t0+ds);const vl=cl(.18*cl(o.volume==null?1:N(o.volume)||0,0,1.5),1e-4,.35);sV(gn.gain,1e-4,t0);gn.gain.linearRampToValueAtTime(vl,t0+mn(.008,ds*.2));eR(gn.gain,1e-4,t0+ds);os.connect(gn);gn.connect(gBs(c));if(!trV(os,[os,gn],ds,dl))return!1;os.start(t0);os.stop(t0+ds+.015);return!0;}catch(_){return!1;}
}
function sN(du=.1,o={}){
if(auOff()||aV>=16)return!1;const c=aCtx();if(!c)return!1;auS();
try{const ds=cl(N(du)||.1,.01,.5),dl=cl(N(o.dl)||0,0,.6),t0=(N(c.currentTime)||0)+dl,sr=c.createBufferSource(),gn=c.createGain();sr.buffer=gNs(c);const nds=[sr,gn];let ls=sr;if(o.flt&&isF(c.createBiquadFilter)){const fl=c.createBiquadFilter();fl.type=o.flt;sV(fl.frequency,cl(N(o.fr)||1200,40,8e3),t0);if(fin(N(o.ef)))eR(fl.frequency,cl(N(o.ef),40,8e3),t0+ds);if(fin(N(o.q)))fl.Q.value=cl(N(o.q),.5,12);ls.connect(fl);ls=fl;nds.push(fl);}sV(gn.gain,cl(.2*cl(o.volume==null?1:N(o.volume)||0,0,1.5),1e-4,.35),t0);eR(gn.gain,1e-4,t0+ds);ls.connect(gn);gn.connect(gBs(c));if(!trV(sr,nds,ds,dl))return!1;sr.start(t0,0,ds);return!0;}catch(_){return!1;}
}
function hImp(k,p,o,f0,f1,nf){if(!okCu(k))return!1;const x=isO(p)?p:(o||{}),pw=cl(typeof p==='number'&&fin(p)?p:(fin(N(x.power))?N(x.power):.7),.1,1),v=N(x.volume)||1;sT(f0+f1*pw,.08+.065*pw,'sine',oa({},x,{ef:40,volume:v*(.65+.55*pw)}));sN(.05+.06*pw,oa({},x,{flt:'lowpass',fr:nf+1700*pw,ef:190,volume:v*(.55+.45*pw)}));return!0;}
const arp=(k,ns,st,d0,d1,o,fn)=>{if(!okCu(k))return!1;ns.forEach((f,i)=>sT(f,i===ns.length-1?d1:d0,fn?fn(i):'triangle',oa({},o,{dl:i*st},fn?{}:{ef:k==='lose'?f*.93:void 0})));return!0;};
const sfx=fz({
blip:o=>okCu('blip')&&sT(880,.055,'triangle',o),
coin(o){if(!okCu('coin'))return!1;sT(987.8,.07,'triangle',o);sT(1318.5,.14,'sine',oa({},o,{dl:.055}));return!0;},
combo(st=1,o){if(!okCu('combo'))return!1;const k=cl(R(N(st)||1),1,32),f=mn(4800,523.25*M.pow(2,PENT[mn(PENT.length-1,k-1)]/12));sT(f,.11,'triangle',oa({},o,{ef:f*1.03}));if(k>=5)sT(mn(7200,f*1.5),.16,'sine',oa({},o,{dl:.025,volume:.65}));return!0;},
jump(o){if(!okCu('jump'))return!1;sT(210,.13,'triangle',oa({},o,{ef:520}));sT(640,.028,'sine',oa({},o,{volume:.45}));return!0;},
hit:(p=.7,o)=>hImp('hit',p,o,110,50,900),impact:(p=.7,o)=>hImp('impact',p,o,120,45,1100),
boom(o){if(!okCu('boom'))return!1;const v=o&&N(o.volume)||1.2;sN(.36,oa({},o,{flt:'lowpass',fr:720,ef:110,volume:v}));sT(84,.34,'sine',oa({},o,{ef:40,volume:v}));return!0;},
whoosh(dr=1,o){if(!okCu('whoosh'))return!1;const x=isO(dr)?dr:(o||{}),d0=typeof dr==='number'?dr:(x.dir!=null?N(x.dir):1),up=!fin(d0)||d0>=0;sN(.16,oa({},x,{flt:'bandpass',fr:up?520:2200,ef:up?2400:480,q:2.2,volume:N(x.volume)||.85}));return!0;},
powerup:o=>arp('powerup',[523.25,659.25,783.99,1046.5],.055,.08,.18,o),
crown:o=>arp('crown',[523.25,659.25,783.99,987.77,1174.66],.042,.24,.42,o,i=>i>=3?'sine':'triangle'),
lose:o=>arp('lose',[392,329.63,246.94],.12,.14,.28,o),
tick(o){if(!okCu('tick'))return!1;const v=o&&N(o.volume)||.65;sT(1600,.018,'triangle',oa({},o,{ef:620,volume:v}));sN(.014,oa({},o,{flt:'highpass',fr:2400,volume:v*.45}));return!0;},
clear:o=>arp('clear',[587.33,880,1174.66,1479.98],.055,.16,.36,o)
});
let gF=[],gM=-100,gFl=!1,gL=[],gAu=!0,gRn=null,gC=null,gX=null;
const szG=()=>szC(gC,gX);
const gGC=()=>{if(!gAu||gRn||!gL.length||!sf)return null;if(gC&&gC.parentNode)return gX;gC=mk('canvas','ghost-overlay',FIX+'width:100vw;height:100dvh;z-index:2147482997');gX=gC.getContext('2d');szG();return gX;};
const cG=()=>{if(gX&&gC&&sf)gX.clearRect(0,0,sf.width,sf.height);};
function pFor(e,tM){
const f=e&&isA(e.frames)?e.frames:null;if(!f||!f.length)return null;
const w=W(),h=H(),t=mx(0,fin(tM)?tM:R(tm*1e3));
let lo=0,hi=f.length-1;if(t<=f[0][0])hi=0;else if(t>=f[hi][0])lo=hi;else while(lo+1<hi){const m=(lo+hi)>>1;if(f[m][0]<=t)lo=m;else hi=m;}
const a=f[lo],b=f[hi],k=b[0]>a[0]?cl((t-a[0])/(b[0]-a[0]),0,1):0,nx=(a[1]+(b[1]-a[1])*k)/1e3,ny=(a[2]+(b[2]-a[2])*k)/1e3;
return{id:e.id||'crown',handle:e.handle||'crown',isCrown:e.isCrown!==!1,color:e.color||'#FFD166',targetScore:N(e.targetScore||e.finalScore||0),normX:nx,normY:ny,x:nx*w,y:ny*h,score:R(a[3]+(b[3]-a[3])*k),active:t<=f[f.length-1][0]+400,finished:t>=f[f.length-1][0]};
}
function dG(c,w,h,tM){
if(!c||!gL.length)return;
for(const p of ghost.all(tM)){
if(!p||!p.active)continue;const x=p.normX*w,y=p.normY*h,col=p.color||'#FFD166';
c.save();c.globalAlpha=.45;c.fillStyle=col;c.beginPath();c.arc(x,y,20,0,6.2832);c.fill();
c.globalAlpha=.85;c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.arc(x,y,11,0,6.2832);c.stroke();c.fillStyle='#ffffff38';c.fill();
if(p.isCrown){c.fillStyle='#FFD166';c.beginPath();c.moveTo(x-6,y-14);for(const[dx,dy]of[[-7,-20],[-2,-16],[0,-22],[2,-16],[7,-20],[6,-14]])c.lineTo(x+dx,y+dy);c.closePath();c.fill();}
c.font='700 10px sans-serif';c.textAlign='center';c.fillStyle='#fff';c.fillText('@'+S(p.handle).replace(/^@/,'').slice(0,14),x,y+24);c.restore();
}
}
const ghost=fz({
sample(x,y,mt){if(ov||pa||!fin(x)||!fin(y))return;const t=R(tm*1e3);if(t-gM<66||gF.length>=900)return;gM=t;gF.push([t,cl(R((x>1.5||x<-.5?x/W():x)*1e3),0,1e3),cl(R((y>1.5||y<-.5?y/H():y)*1e3),0,1e3),mt&&fin(mt.score)?sn(mt.score):lS]);},
reset(){gF=[];gM=-100;gFl=!1;cG();},at:t=>gL.length?pFor(gL[0],t):null,all:t=>gL.map(e=>pFor(e,t)).filter(Boolean),
pace(sc){const p=ghost.at();if(!p)return null;const m=fin(sc)?sn(sc):lS;return{targetScore:p.targetScore,ghostScoreNow:p.score,delta:m-p.score,handle:p.handle,progress:p.targetScore>0?cl(m/p.targetScore,0,1):0};},
export:()=>({v:1,hz:15,durationMs:R(tm*1e3),finalScore:lS,frames:gF.slice()}),
flush(fs){if(gFl||!gF.length)return;gFl=!0;post({type:'ghost-recording',v:1,hz:15,durationMs:R(tm*1e3),finalScore:fin(fs)?sn(fs):lS,frames:gF.slice(0,900)});},
draw:(c,w,h,t)=>dG(c,w||W(),h||H(),t),setAutoOverlay(o){gAu=o!==!1;if(!gAu)cG();},setRenderer(f){gRn=isF(f)?f:null;if(gRn)cG();}
});
const mpL=new Set(),mpS={a:!!(g.__slopMpMode&&g.__slopMpMode!=='solo'),m:isS(g.__slopMpMode)&&g.__slopMpMode||'solo',s:fin(g.__slopMpSeed)?g.__slopMpSeed>>>0:0,o:[],e:[]};
const mp=fz({
get isMultiplayer(){return mpS.a;},get seed(){return mpS.s;},get mode(){return mpS.m;},opponents:()=>mpS.o.map(o=>oa({},o)),
onEvent(f){if(!isF(f))throw new TypeError('cb');mpL.add(f);return()=>mpL.delete(f);},
emit(tp,pl){const t=S(tp||'').trim();if(!/^[A-Za-z0-9_.-]{1,32}$/.test(t))return!1;const n=Date.now();mpS.e=mpS.e.filter(x=>n-x<1e3);if(mpS.e.length>=20)return!1;let c={};if(isO(pl)&&!isA(pl)){try{const e=js(pl);if(e.length>1024)return!1;c=JSON.parse(e);}catch(_){return!1;}}mpS.e.push(n);post({type:'mp-emit',eventType:t,payload:c});return!0;}
});
function eHud(s){
if(!isO(s))return;const m={type:'hud'},num=(k,lo,hi,sc=1)=>{if(s[k]!=null&&fin(N(s[k])))m[k]=cl(R(N(s[k])*sc)/sc,lo,hi);};
let hS=!1;
if(s.score!=null&&fin(N(s.score))){const v=sn(N(s.score));lS=v;if(v>rs.max)rs.max=v;m.score=v;hS=!0;if(rQ!=null)m.request=rQ;}
num('combo',0,9999);num('lives',0,99);num('maxLives',1,12);
if('timer'in s)m.timer=s.timer==null?null:cl(R(N(s.timer)*10)/10,0,86400);
if('meter'in s)m.meter=s.meter==null?null:cl(R(N(s.meter)*1e3)/1e3,0,1);
if('phase'in s)m.phase=s.phase==null?'':S(s.phase).trim().slice(0,24);
if('scoreUnit'in s)m.scoreUnit=s.scoreUnit==null?'':S(s.scoreUnit).trim().slice(0,8);
const sig=js(m);if(sig===lH&&rQ==null)return;lH=sig;if(hS&&rQ!=null)post({type:'score',value:m.score,request:rQ});post(m);
}
const noop={hide(){}},pSc=(v,h)=>{const s=sn(v);lS=s;if(s>rs.max)rs.max=s;const m={type:'score',value:s};if(h)m.hud=!0;if(rQ!=null)m.request=rQ;post(m);};
oa(eHud,{score:v=>(pSc(v,!0),noop),combo:n=>(eHud({combo:N(n)||0}),noop),meter:(_,f)=>(eHud({meter:N(f)||0}),noop),status:()=>noop,hide:()=>{}});fz(eHud);
const fSt=()=>{if(st||!rd||pa||ov)return;st=!0;if(!rs.at)rs.at=pN();cAll(cb.start);};
function tick(now){
fr=0;if(!draw||pa||d.hidden){lt=0;return;}
const rw=lt?cl((now-lt)/1e3,0,.05):0;lt=now;let dt=rw;if(hs>0){hs=mx(0,hs-rw);dt=0;}else tm+=dt;
try{draw({dt,time:tm,width:sf.width,height:sf.height});}catch(e){draw=null;fail(e);return;}
if(gL.length){if(gRn){try{gRn(ghost.all());}catch(_){}}else if(gAu){const gc=gGC();if(gc){gc.clearRect(0,0,sf.width,sf.height);dG(gc,sf.width,sf.height);}}}
inP.pressed=inP.released=!1;if(!fr&&!pa&&!d.hidden)fr=rAF(tick);
}
const wk=()=>{lt=0;if(draw&&!fr&&!pa&&!d.hidden)fr=rAF(tick);if(fC&&(fTk.length||fP.some(p=>p.l)||fR.some(r=>r.l)))fxSch();},sp=()=>{if(fr)cAF(fr);if(fAf)cAF(fAf);fr=fAf=lt=fLt=0;clrI();auS();};
function rec(v){
let m;try{m=isS(v)?JSON.parse(v):v;}catch(_){return;}if(!isO(m))return;
const tp=m.type;
if(tp==='restart'){if(oT){nCT(oT);oT=0;}ov=!1;tm=0;lS=0;lH='';hs=0;st=!1;clrI();ghost.reset();rQ=m.request;let ok=!1;try{cb.restart.forEach(f=>{f();ok=!0;});}catch(e){fail(e);ok=!1;}finally{rQ=null;}post({type:'restart-ack',request:m.request,handled:ok});return;}
if(tp==='pause'){pa=!0;sp();}
else if(tp==='resume'){pa=!1;auS();wk();fSt();}
else if(tp==='mute'){mu=m.on===!0||m.muted===!0;g.__slopMuted=mu;auS();}
else if(tp==='preferences'&&m.preferences){mu=m.preferences.muted===!0||m.preferences.sound===!1;g.__slopMuted=mu;if(typeof m.preferences.reducedMotion==='boolean')rm=m.preferences.reducedMotion;auS();}
else if(tp==='host-regions'&&m.safeInsets){SF.forEach(k=>{const n=m.safeInsets[k];if(fin(n)&&n>=0)sa[k]=mn(1e3,n);});syncS();rsz();}
else if(tp==='ghost-load'&&isA(m.ghosts)){gL=m.ghosts.filter(x=>x&&isA(x.frames)&&x.frames.length).slice(0,6);if(!gL.length)cG();return;}
else if(tp==='mp-init'){if(isS(m.mode)&&m.mode){mpS.m=m.mode;mpS.a=m.mode!=='solo';}if(fin(m.seed))mpS.s=m.seed>>>0;return;}
else if(tp==='mp-opponents'&&isA(m.opponents)){mpS.o=m.opponents.slice(0,32);return;}
else if(tp==='mp-event'&&isS(m.eventType)){mpL.forEach(f=>{try{f(m.eventType,m.payload||{},m.from||null);}catch(_){}});return;}
else if(tp==='run-init'){rs.id=isS(m.runId)?m.runId:null;rs.nc=isS(m.runNonce)?m.runNonce:null;rs.at=pN();rs.ins=0;rs.max=0;if(fin(N(m.seed)))mpS.s=N(m.seed)>>>0;return;}
if(cb[tp])cAll(cb[tp],m);
}
g.__slopReceive=rec;ev('message',e=>{if(g.parent!==g&&e.source===g.parent)rec(e.data);});ev('resize',rsz);ev('blur',clrI);
ev('visibilitychange',()=>{if(d.hidden)sp();else{auS();wk();}},!1,d);ev('error',e=>fail(e.error||e.message));ev('unhandledrejection',e=>fail(e.reason));
const on=(t,f)=>{if(!isF(f))throw new TypeError('cb');cb[t].push(f);if(t==='start'&&st){try{f();}catch(e){fail(e);}}return()=>{const i=cb[t].indexOf(f);if(i>=0)cb[t].splice(i,1);};};
function finR(v){
if(!rd||ov)return;ov=!0;const fs=fin(N(v))?sn(N(v)):lS;lS=fs;if(fs>rs.max)rs.max=fs;ghost.flush(fs);
const p=nO({type:'finished',score:fs});if(rs.id&&rs.nc){p.runId=rs.id;p.runNonce=rs.nc;p.elapsedMs=rs.at>0?mx(0,R(pN()-rs.at)):0;p.inputEvents=rs.ins;p.maxObservedScore=mx(rs.max,fs);}
post(p);if(oT)nCT(oT);oT=nST(()=>{oT=0;if(ov){pa=!0;sp();}},250);
}
const rPl=isO(g.__slopPlayer)?g.__slopPlayer:{},rAv=isO(rPl.avatar)?rPl.avatar:{},rAc=isO(rAv.colors)?rAv.colors:{};
const plInfo=fz({handle:S(rPl.handle||'player'),name:S(rPl.name||rPl.handle||'Player'),avatar:fz({version:N(rAv.version)||1,gender:rAv.gender==='female'?'female':'male',skinTone:S(rAv.skinTone||'peach'),expression:S(rAv.expression||'chill'),hairId:S(rAv.hairId||'m_spiky_amber'),hairColor:S(rAv.hairColor||'amber'),eyeColor:S(rAv.eyeColor||'blue'),eyeGlow:!!rAv.eyeGlow,jacketId:S(rAv.jacketId||'jacket_tech_zip'),jacketColor:S(rAv.jacketColor||'obsidian'),gearId:S(rAv.gearId||'none'),crownTier:rAv.crownTier==='diamond'?'diamond':(rAv.crownTier==='gold'?'gold':'none'),colors:fz({skin:S(rAc.skin||'#f0c2a4'),hair:S(rAc.hair||'#e08c3e'),eye:S(rAc.eye||'#2e90ff'),jacket:S(rAc.jacket||'#1b1e28')})})});
g.Slop=fz({
version: 'creator-v1',player:plInfo,input:inP,hud:eHud,fx,sfx,feel,ghost,mp,rng,get safeArea(){return oa({},sa);},
create(o={}){
if(sf)return sf;rk=o.renderer==='3d'?'3d':'2d';const c=el('canvas');c.setAttribute('aria-label','Game');c.tabIndex=0;
const fs={width:'100%',height:'100%',overflow:'hidden'};oa(d.documentElement.style,fs,{overscrollBehavior:'none'});oa(d.body.style,fs,{margin:'0',background:o.background||'#171b2b'});
oa(c.style,{display:'block',width:'100vw',height:'100dvh',touchAction:'none'});d.body.appendChild(c);
sf={canvas:c,ctx:rk==='3d'?null:c.getContext('2d'),width:1,height:1,dpr:1};rsz();
const pt=e=>{const r=c.getBoundingClientRect();return{x:inP.x=(e.clientX-r.left)*sf.width/r.width,y:inP.y=(e.clientY-r.top)*sf.height/r.height};};
ev('pointerdown',e=>{e.preventDefault();c.focus({preventScroll:!0});pts.set(e.pointerId,pt(e));inP.down=inP.pressed=!0;c.setPointerCapture(e.pointerId);auS();},!1,c);
ev('pointermove',e=>{const p=pt(e);if(pts.has(e.pointerId))pts.set(e.pointerId,p);},!1,c);
const rl=e=>{pts.delete(e.pointerId);inP.down=pts.size>0;inP.released=!0;};ev('pointerup',rl,!1,c);ev('pointercancel',rl,!1,c);
ev('keydown',e=>{if(e.target&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;keys.add(e.code);if(/^(Arrow|Space)/.test(e.code))e.preventDefault();});ev('keyup',e=>keys.delete(e.code));return sf;
},
loop(f){if(!sf)throw new Error('Slop.create first');draw=f;wk();return()=>{draw=null;sp();};},
onRestart:f=>on('restart',f),onReset:f=>on('restart',f),onStart:f=>on('start',f),onPause:f=>on('pause',f),onResume:f=>on('resume',f),onResize:f=>on('resize',f),
ready(){if(rd)return;rd=!0;g.__slopOperationalReady=!0;if(g.__slopStartupGate&&g.__slopStartupGate.pause){pa=!0;g.__slopStartupGate.pause();}post({type:'ready'});if(!pa)fSt();},
score:v=>pSc(v,!1),finished:finR,gameOver:finR,haptic(style='light'){post({type:'haptic',style});},
tone(f=440,du=.1,v=.08){sT(f,du,'sine',{volume:cl(N(v)||.08,0,.35)/.18});},
three(){if(g.THREE)return Promise.resolve(g.THREE);if(thP)return thP;thP=new Promise((res,rej)=>{const s=el('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';s.integrity='sha384-CI3ELBVUz9XQO+97x6nwMDPosPR5XvsxW2ua7N1Xeygeh1IxtgqtCkGfQY9WWdHu';s.crossOrigin='anonymous';s.referrerPolicy='no-referrer';const t=setTimeout(()=>{s.remove();rej(new Error('3D timeout'));},18e3);s.onload=()=>{clearTimeout(t);g.THREE?res(g.THREE):rej(new Error('3D missing'));};s.onerror=()=>{clearTimeout(t);rej(new Error('3D failed'));};d.head.appendChild(s);}).catch(e=>{thP=null;throw e;});return thP;}
});
})(window);
