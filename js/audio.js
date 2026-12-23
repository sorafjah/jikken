// 音はぜんぶその場で合成
let tap,C=null,out,wet,noise,loops={},musicG,fxG,on=true,timer=null;
const P=[0,2,4,7,9]; // ペンタトニック
const CH=[[0,4,7,11],[9,12,16,19],[5,9,12,16],[7,11,14,17]];let bar=0,next=0;const ROOT=196;
const hz=n=>ROOT*Math.pow(2,n/12);
export const ready=()=>!!C;export const _tap=()=>[C,tap];
export function start(){
  if(C){if(C.state!=='running')C.resume();return}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;try{C=new AC()}catch(e){return}
  if(navigator.audioSession)try{navigator.audioSession.type='playback'}catch(e){}
  const cp=C.createDynamicsCompressor();cp.threshold.value=-16;cp.ratio.value=9;cp.attack.value=.002;cp.release.value=.2;out=C.createGain();out.gain.value=on?.78:0;out.connect(cp);cp.connect(C.destination);tap=cp;
  fxG=C.createGain();fxG.connect(out);musicG=C.createGain();musicG.gain.value=.85;musicG.connect(out);
  const n=C.sampleRate*2;noise=C.createBuffer(1,n,C.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  const ir=C.createBuffer(2,C.sampleRate*2.4,C.sampleRate);for(let c=0;c<2;c++){const q=ir.getChannelData(c);for(let i=0;i<q.length;i++)q[i]=(Math.random()*2-1)*Math.pow(1-i/q.length,3.2)}
  const cv=C.createConvolver();cv.buffer=ir;wet=C.createGain();wet.gain.value=.5;wet.connect(cv);cv.connect(out);
  loop('sand','bandpass',3400,.7);loop('water','lowpass',900,1.5);loop('stream','bandpass',1500,.9);loop('fire','lowpass',420,.6);loop('sizz','highpass',4200,.6);loop('lava','lowpass',130,3);loop('wind','bandpass',320,2.5);
  C.resume();next=C.currentTime+.3;timer=setInterval(music,200);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)C.suspend();else C.resume()});
}
export function setOn(v){on=v;if(C)out.gain.setTargetAtTime(v?.78:0,C.currentTime,.05)}
export const isOn=()=>on;
function loop(k,t,f,q){const s=C.createBufferSource();s.buffer=noise;s.loop=true;const b=C.createBiquadFilter();b.type=t;b.frequency.value=f;b.Q.value=q;const g=C.createGain();g.gain.value=0;s.connect(b);b.connect(g);g.connect(fxG);s.start(0,Math.random()*2);loops[k]={g,b}}
const lv={};export function level(k,v,f){if(!C)return;lv[k]=(lv[k]||0)+(v-(lv[k]||0))*.2;loops[k].g.gain.setTargetAtTime(lv[k],C.currentTime,.05);if(f)loops[k].b.frequency.setTargetAtTime(f,C.currentTime,.05)}
function env(g,t,a,v,d){g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
function pan(x){if(!C.createStereoPanner)return C.createGain();const p=C.createStereoPanner();p.pan.value=Math.max(-.8,Math.min(.8,((x??.5)-.5)*1.5));return p}
function tone(f,t,v,d,o={}){const s=C.createOscillator(),g=C.createGain(),p=pan(o.x);s.type=o.type||'sine';f=Math.min(f,15000);s.frequency.setValueAtTime(f,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+(o.gl||d));env(g,t,o.a||.004,v,d);s.connect(g);g.connect(p);p.connect(o.dst||fxG);if(o.wet){const w=C.createGain();w.gain.value=o.wet;p.connect(w);w.connect(wet)}s.start(t);s.stop(t+d+.1);return s}
function nz(t,v,d,type,f,to,o={}){const s=C.createBufferSource();s.buffer=noise;const b=C.createBiquadFilter();b.type=type;b.frequency.setValueAtTime(f,t);if(to)b.frequency.exponentialRampToValueAtTime(to,t+d);b.Q.value=o.q||.8;const g=C.createGain(),p=pan(o.x);env(g,t,o.a||.003,v,d);s.connect(b);b.connect(g);g.connect(p);p.connect(fxG);if(o.wet){const w=C.createGain();w.gain.value=o.wet;p.connect(w);w.connect(wet)}s.start(t,Math.random()*1.5);s.stop(t+d+.1)}
export function bell(n,t,v,x,mat){const f=hz(n);tone(f,t,v,mat==='glass'?1.2:1.7,{x,wet:.7});tone(f*(mat==='glass'?2.76:4),t,v*.28,mat==='glass'?.5:.28,{x,wet:.5});tone(f*(mat==='glass'?5.4:9.2),t,v*.08,.12,{x})}
export function chime(x,mat,v){if(!C)return;const k=Math.floor(x*14.99),n=P[k%5]+12*Math.floor(k/5)+(mat===14||mat===33?12:mat===34?24:0);bell(n,C.currentTime+Math.random()*.03,Math.min(.16,.05+v*.018),x,mat===11||mat===35?'':'glass')}
let last={};
export function play(n,a=1,x=.5){if(!C||!on)return;const t=C.currentTime;const gap={boom:.05,sizz:.08,blip:.05,pip:.03,fizz:.05,burst:.06,whistle:.08,nom:.1,ping:.04,sprout:.06,peck:.05}[n]||.12;if(t-(last[n]||0)<gap)return;last[n]=t;
  switch(n){
    case'boom':nz(t,.75*(.4+a*.7),.5+a*1.3,'lowpass',2600,60,{x,wet:.5});tone(120+30*(1-a),t,.8*(.35+a*.7),.35+a*.7,{to:28,x});nz(t,.3,.08,'highpass',1800,0,{x});break;
    case'thunder':nz(t,.8,.12,'highpass',1500,0,{x,wet:.9});nz(t+.03,.7,2.2,'lowpass',1400,70,{x,wet:.8});tone(70,t+.02,.45,1.2,{to:30,x});break;
    case'shatter':for(let i=0;i<9;i++)tone(1800+Math.random()*4200,t+Math.random()*.28,.05,.25+Math.random()*.3,{x,wet:.8});nz(t,.2,.2,'highpass',4500,0,{x});break;
    case'pop':tone(180,t,.5*(.5+a*.5),.16,{to:620,x,gl:.08});nz(t,.35*(.4+a),.2,'bandpass',900,300,{x,wet:.4});break;
    case'whoof':nz(t,.6,.8,'lowpass',300,1500,{x,wet:.3,a:.1});break;
    case'fizz':nz(t,.10,.14,'bandpass',4000+Math.random()*3000,0,{x});break;
    case'sizz':nz(t,.2*a,.5,'highpass',3800,7000,{x});break;
    case'blip':tone(420+a*420,t,.09,.10,{to:900+a*700,x,wet:.2});break;
    case'pip':tone(1300*a+400,t,.09,.06,{to:2600,x,wet:.4});break;
    case'ping':bell(P[(Math.random()*5)|0]+12+12*Math.round(a),t,.10,x,'glass');break;
    case'whistle':tone(700*a+300,t,.05,.65,{to:2300*a+400,x,a:.05,wet:.4});break;
    case'burst':nz(t,.5,.5,'lowpass',3200,120,{x,wet:.7});tone(95,t,.45,.35,{to:38,x});for(let i=0;i<12;i++)nz(t+.35+Math.random()*.8,.05,.04,'highpass',5000,0,{x});break;
    case'nom':tone(260,t,.10,.09,{to:130,type:'triangle',x});break;
    case'boing':tone(150*a,t,.3,.35,{to:420*a,x,gl:.12,wet:.2});tone(300*a,t+.10,.10,.3,{to:180*a,x});break;
    case'piyo':for(let i=0;i<2;i++)tone(2100*a,t+i*.13,.12,.10,{to:3300*a,gl:.05,x,wet:.35});break;
    case'clank':{nz(t,.25*a,.07,'bandpass',2600,0,{x,q:3});tone(150-60*a,t,.45*a,.16,{to:60,x});for(const [f,v] of [[523,.16],[1244,.09],[2093,.05]])tone(f*(1.25-a*.4),t,v*(.4+a*.6),.5+a*.5,{x,wet:.6});break;}
    case'peck':tone(900,t,.06,.04,{to:500,x,type:'triangle'});break;
    case'sprout':tone(420*a,t,.07,.18,{to:900*a,x,wet:.4});break;
    case'bh':tone(46,t,.5,6,{to:90,a:1.5});tone(69,t,.25,6,{to:138,a:2,type:'triangle',wet:.6});break;
    case'bang':nz(t,1,3.2,'lowpass',5000,50,{wet:1});tone(80,t,1,2.2,{to:22});[0,4,7,12,16,19,24].forEach((k,i)=>bell(k+12,t+.5+i*.12,.13,.2+i*.1,'glass'));break;
    case'flip':nz(t,.28,.7,'bandpass',300,1700,{a:.25,q:1.4});break;
    case'drain':nz(t,.5,1.3,'lowpass',2400,120,{a:.1});tone(300,t,.12,1.1,{to:60});break;
    case'find':[0,7,12,16].forEach((k,i)=>bell(k+12,t+i*.085,.13,.35+i*.1,'glass'));break;
    case'unlock':[0,4,7,12,16,19,24].forEach((k,i)=>bell(k+12,t+i*.075,.13,.2+i*.1,'glass'));break;
    case'tap':tone(620,t,.07,.05,{to:880});break;
  }}
let calm=0;export const setCalm=v=>calm=v;
function music(){ // ゆっくりした伴奏
  if(!C||C.state!=='running')return;const beat=.62;while(next<C.currentTime+.6){const c=CH[(bar>>4)%4],s=bar%16,t=next;
    if(s===0)for(const n of [c[0]-12,c[1],c[2],c[3]]){const f=hz(n);tone(f,t,.045,beat*17,{a:2.2,dst:musicG,wet:.5});tone(f*1.004,t,.03,beat*17,{a:3,type:'triangle',dst:musicG,wet:.4})}
    if(Math.random()<(s%4===0?.62:s%2===0?.34:.12)){const n=c[(Math.random()*4)|0]+12+(Math.random()<.35?12:0);tone(hz(n),t+Math.random()*.02,.055,1.8,{dst:musicG,wet:.9,x:.2+Math.random()*.6});tone(hz(n)*2,t,.014,.7,{dst:musicG,wet:.6})}
    bar++;next+=beat/1}
  if(next<C.currentTime-1)next=C.currentTime+.1}
export function crackle(x){if(C&&on)nz(C.currentTime,.05+Math.random()*.12,.015+Math.random()*.03,'bandpass',1200+Math.random()*3500,0,{x,q:2})}
