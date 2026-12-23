import * as S from './sim.js?v=3';
import * as AG from './agents.js?v=3';
import * as AU from './audio.js?v=3';
import {Renderer} from './render.js?v=3';
import {M,TABLE,KIND,BASIC,EXTRA} from './mats.js?v=3';
import {ENTRIES} from './entries.js?v=3';
const $=q=>document.querySelector(q),A=AG.A;
const tank=$('#tank'),cv=$('#gl'),ov=$('#ov'),ox=ov.getContext('2d');
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* ---- きろく ---- */
const KEY='jikken1';let save={f:{},mute:false};
try{const q=JSON.parse(localStorage.getItem(KEY));if(q&&q.f)save=q}catch(e){}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){try{const f={};for(const k in save.f)f[k]=1;localStorage.setItem(KEY,JSON.stringify({...save,f}))}catch(e2){}}};
const E=Object.fromEntries(ENTRIES.map(e=>[e[0],e])),total=ENTRIES.length;const nFound=()=>ENTRIES.filter(e=>save.f[e[0]]).length;
AU.setOn(!save.mute);
/* ---- 画面の大きさ ---- */
let R,scale=1,dpr=1,q=1,started=false,titleOn=false,mode='title',anim=0,book=false;
try{R=new Renderer(cv)}catch(e){console.error(e);$('#guide').textContent='この端末のブラウザでは うごきません。新しい Safari か Chrome で ひらいてください';$('#guide').style.animation='none'}
function size(){
  const w=tank.clientWidth,h=tank.clientHeight;if(!w||!h||!R)return;
  dpr=Math.min(window.devicePixelRatio||1,2)*q;const cw=Math.round(w*dpr),ch=Math.round(h*dpr);
  const s=Math.max(1.5,Math.sqrt(w*h/108000));const GW=Math.round((w/s+2)/4)*4,GH=Math.round((h/s+2)/4)*4;
  if(cv.width!==cw||cv.height!==ch){cv.width=cw;cv.height=ch;ov.width=cw;ov.height=ch}
  scale=w/(GW-2);if(GW!==S.W||GH!==S.H){if(mode==='flip'||mode==='drain')mode='play';S.init(GW,GH);AG.reset();R.grid(GW,GH);undoS=null;if(!started)title()}
  const pw=$('#jars').clientWidth-12;$('#jars').style.setProperty('--cw',Math.floor(pw>1100?pw/19:pw>=600?pw/10:pw>=270?pw/5.05:pw/4.4)+'px');
}
let undoS=null;
/* ---- タイトル ---- */
function title(){
  S.clear();const c=document.createElement('canvas');c.width=S.W;c.height=S.H;const x=c.getContext('2d',{willReadFrequently:true});x.textAlign='center';x.textBaseline='middle';
  const f=Math.min(S.W*.22,S.H*.15);x.font=`700 ${f}px "BIZ UDPGothic","Hiragino Maru Gothic ProN",sans-serif`;x.fillStyle='#fff';x.fillText('つぶつぶ',S.W/2,S.H*.31);x.font=`700 ${f*1.12}px "BIZ UDPGothic","Hiragino Maru Gothic ProN",sans-serif`;x.fillText('実験室',S.W/2,S.H*.31+f*1.25);
  const d=x.getImageData(0,0,S.W,S.H).data;for(let i=0;i<S.N;i++)if(d[i*4+3]>120)S.set(i,M.TITLE);
  for(let y=S.H-2;y>S.H-26;y--)for(let X=1;X<S.W-1;X++){const h=9+6*Math.sin(X*.034+1)+3*Math.sin(X*.09);if(S.H-1-y<h)S.set(y*S.W+X,M.SAND)}
  titleOn=true;
}
function begin(x,y){
  AU.start();if(started)return;started=true;mode='play';$('#guide').textContent='ゆびで なぞって だしてみよう';setTimeout(()=>$('#guide').classList.add('off'),5200);
  if(!titleOn)return;titleOn=false;for(let i=0;i<S.N;i++)if((S.G[i]&255)===M.TITLE){const X=i%S.W,Y=(i/S.W)|0,dx=X-x,dy=Y-y,d=Math.hypot(dx,dy)+1;S.set(i,M.SAND);if(S.rnd()<.5)S.launch(i,dx/d*(60/(d+20))+(S.rnd()-.5),dy/d*(60/(d+20))-S.rnd()*1.6);if(S.rnd()<.05)AG.light(X,Y,(S.rnd()-.5)*2.4,-S.rnd()*2.6,50+S.ri(50),1,.8,.4)}
  AU.play('unlock');R.waves.push({x,y,r:2,a:1});
}
/* ---- 材料ボタン ---- */
let sel='SAND';const jars=$('#jars'),jar={};const col={ERASE:'#8f9bd0',BOLT:'#a9b8ff'};for(const k in M){const r=TABLE.find(r=>r[0]===M[k]);if(r)col[k]='#'+r[3]}col.STAR='#ffc7f2';col.FW='#ff7fb0';
function swatch(k,s=18){
  const c=document.createElement('canvas');c.width=c.height=s;const x=c.getContext('2d');const id=M[k],r=TABLE.find(r=>r[0]===id);let z=7;const rn=()=>(z=(z*16807)%2147483647)/2147483647;
  const hx=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16));
  for(let y=0;y<s;y++)for(let X=0;X<s;X++){let v=[40,48,90],n=rn();const u=y/s;
    if(k==='BOLT'){v=[24,28,74];const px=[9,8,7,7,6,6,5,9,10,9,8,8,7,7,6,6,5,5][y]+2;const d=Math.abs(X-px-(y===7?-1:0));if(d<1.5||(y>6&&y<9&&X>5&&X<13))v=[255,250,190];else if(d<4)v=[90,100,210]}
    else if(k==='ERASE'){v=(X+y)%4<2?[74,84,134]:[54,63,108]}
    else if(k==='FIRE'){const d=Math.hypot((X-s/2+.5)/(s*.40),(y-s*.68)/(s*(y<s*.68?.62:.3)))+n*.18;v=d<.42?[255,244,180]:d<.72?[255,190,60]:d<1?[255,100,20]:[60,20,30]}
    else if(k==='STAR'||k==='FW'){const h=AG.hsv(n*7.3+X*.02,k==='FW'?.75:.4,1);v=k==='FW'?(rn()<.35?h.map(q=>q*255):[72,56,78]):h.map(q=>q*255*(.6+rn()*.4))}
    else if(k==='IRON'){const a=hx(r[3]),b=hx(r[4]),m=.5+.5*Math.sin(X*1.9+Math.sin(X*.7));v=a.map((q,i)=>(q+(b[i]-q)*m)*(1.1-u*.3))}
    else if(k==='SEED'){v=[96,66,38];if((X*3+y*5)%7<2&&n<.7)v=[214,170,96]}
    else if(k==='LAVA'){const m=Math.sin(X*.6+y*.3)+Math.sin(y*.7-X*.25)+n*.6;v=m>.9?[255,214,90]:m>-.1?[255,130,30]:[214,52,14]}
    else{const a=hx(r[3]),b=hx(r[4]);if(r[1]===3){const w=Math.sin(X*.5)*1.1+4;n=y<w?-1:y<w+1.4?-.7:.35+u*.5;if(y<w){v=[38,46,86]}else v=a.map((q,i)=>n<0?q+(255-q)*.6:q+(b[i]-q)*n)}else v=a.map((q,i)=>(q+(b[i]-q)*n)*(1.08-u*.22));if((k==='ICE'||k==='SALT'||k==='GUN')&&rn()<.10)v=v.map(q=>Math.min(255,q+70))}
    x.fillStyle=`rgb(${v.map(q=>Math.max(0,Math.min(255,q|0))).join()})`;x.fillRect(X,y,1,1)}
  return c;
}
function buildJars(){
  jars.textContent='';$('#erase').textContent='';const all=[];for(const b of BASIC)all.push([b[0],b[1],null]);for(const e of EXTRA)all.push(e);
  // 2段で、左から2ページ(5列ずつ)
  const er=all.splice(all.findIndex(a=>a[0]==='ERASE'),1)[0];
  const order=[];for(let p=0;p<2;p++)for(let c=0;c<5;c++)order.push(all[p*10+c],all[p*10+5+c]);
  const land=matchMedia('(orientation:landscape) and (max-height:520px)').matches;
  for(const [k,n,ek] of [...(land?all:order.filter(Boolean)),er]){const b=document.createElement('button');b.className='jar';b.dataset.k=k;const s=document.createElement('span');b.append(s);const t=document.createTextNode(n);b.append(t);jar[k]=b;b._ek=ek;b._t=t;b._n=n;b._s=s;b.style.setProperty('--c',col[k]);(k==='ERASE'?$('#erase'):jars).append(b);paintJar(b);
    b.onclick=()=>{AU.start();if(ek&&!save.f[ek]){toast(null,'ひみつの 材料',E[ek][4],'hint');AU.play('tap');return}select(k);AU.play('tap')}}
  select(sel);
}
function paintJar(b){const lock=b._ek&&!save.f[b._ek];b.classList.toggle('lock',!!lock);b._t.nodeValue=lock?'？？？':b._n;b._s.textContent='';if(lock)b._s.textContent='？';else b._s.append(swatch(b.dataset.k))}
function select(k){sel=k;for(const q in jar){jar[q].classList.toggle('on',q===k)}jar[k].classList.remove('new')}
/* ---- はっけん ---- */
const shots=[];let lastFind=0;
function found(k,x,y){
  if(!started||save.f[k]||mode!=='play')return;save.f[k]=1;const e=E[k];shots.push({k,x,y,t:S.tick+(e[6]||12)});
  $('#cnt').textContent=nFound();const b=$('#bBook');b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop');fresh.add(k);
  for(let i=0;i<26;i++){const a=i/26*6.283;AG.light(x,y,Math.cos(a)*1.5,Math.sin(a)*1.5,34,1,.9,.55,.95)}
  const ex=EXTRA.find(q=>q[2]===k);AU.play(ex?'unlock':'find');lastFind=performance.now();store();
  if(ex){const j=jar[ex[0]];paintJar(j);j.classList.add('new')}
  if(nFound()===total)setTimeout(()=>{toast(null,'ずかん コンプリート！','すべての 反応を 見つけました','hint');for(let i=0;i<10;i++)setTimeout(()=>AG.rocket(20+Math.random()*(S.W-40),S.H*.7,S.ri(256)),i*260)},3000);
}
const fresh=new Set();
function shoot(){ // その場の写真をとる
  for(let i=shots.length-1;i>=0;i--){const s=shots[i];if(S.tick<s.t)continue;shots.splice(i,1);
    const c=document.createElement('canvas');c.width=150;c.height=120;const x=c.getContext('2d');const r=cv.width/(S.W-2);const sw=Math.min(cv.width,(s.k==='bh'||s.k==='bang'||s.k==='niji'||s.k==='taikai'?170:92)*r),sh=sw*.8;const px=Math.max(0,Math.min(cv.width-sw,(s.x-1)*r-sw/2)),py=Math.max(0,Math.min(cv.height-sh,(s.y-1)*r-sh/2));
    try{x.drawImage(cv,px,py,sw,sh,0,0,150,120);x.drawImage(ov,px,py,sw,sh,0,0,150,120);save.f[s.k]=c.toDataURL('image/jpeg',.72);store()}catch(e){}
    const ex=EXTRA.find(q=>q[2]===s.k);toast(s.k,ex?`はっけん！ 材料「${ex[1]}」が ふえた`:'はっけん！',E[s.k][1]);}
}
function toast(k,a,b,cls=''){
  const t=document.createElement('button');t.className='toast '+cls;if(k){const p=document.createElement('span');p.className='ph';p.style.backgroundImage=`url(${save.f[k]})`;t.append(p)}
  const d=document.createElement('span'),s=document.createElement('small'),n=document.createElement('b');s.textContent=a;n.textContent=b;d.append(s,n);t.append(d);const box=$('#toasts');while(box.children.length>=3)box.firstChild.remove();box.append(t);
  const kill=()=>{t.classList.add('out');setTimeout(()=>t.remove(),420)};t.onclick=()=>{if(k){t.remove();openBook();detail(k)}else kill()};setTimeout(kill,cls?6500:6000);
}
/* ---- ずかん ---- */
const SND={1:'<svg viewBox="0 0 24 24"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.500 4.500 0 0 1 0 6M18.300 6.200a8.500 8.500 0 0 1 0 11.600"/></svg>おと',0:'<svg viewBox="0 0 24 24"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5m0-5-5 5"/></svg>おとなし'};
function setSnd(){$('#bSound').innerHTML=SND[save.mute?0:1];$('#bSound').setAttribute('aria-pressed',!save.mute)}
function openBook(){book=true;setSnd();ptr.clear();$('#bc').textContent=nFound();$('#bt').textContent=' / '+total;
  const nx=$('#next');nx.textContent='';const locked=EXTRA.filter(e=>!save.f[e[2]]).map(e=>e[1]);
  const c=ENTRIES.filter(e=>!save.f[e[0]]&&!locked.some(l=>e[2].includes(l)&&l.length>1||(l==='さん'&&/さん/.test(e[2])))).slice(0,3);nx.hidden=!c.length;
  if(c.length){const h=document.createElement('h2');h.textContent='つぎの てがかり';nx.append(h);for(const e of c){const p=document.createElement('p');p.textContent=e[4];nx.append(p)}}
  const g=$('#cards');g.textContent='';for(const e of ENTRIES){const f=save.f[e[0]],b=document.createElement('button');b.className='card'+(f?'':' no')+(fresh.has(e[0])?' fresh':'');const i=document.createElement('i');if(f){if(f!==1)i.style.backgroundImage=`url(${f})`}else i.textContent='？';b.append(i,f?e[1]:'？？？');b.onclick=()=>detail(e[0]);g.append(b)}
  fresh.clear();$('#book').hidden=false;$('#scroll').scrollTop=0}
function detail(k){const e=E[k],f=save.f[k],d=$('#detail');d.textContent='';const b=document.createElement('div');const add=(t,c,s)=>{const q=document.createElement(t);if(c)q.className=c;q.textContent=s;b.append(q);return q};
  if(f){const i=add('i','','');if(f!==1)i.style.backgroundImage=`url(${f})`;add('h2','',e[1]);add('p','r',e[2]);add('p','d',e[3]);add('p','k',e[5]?'本当の世界でも 起こること':'この実験室だけの ふしぎ')}else{add('h2','','？？？');add('p','r','てがかり');add('p','d',e[4])}
  add('button','','とじる').onclick=()=>d.hidden=true;d.append(b);d.hidden=false}
$('#detail').onclick=e=>{if(e.target.id==='detail')$('#detail').hidden=true};
$('#bBook').onclick=()=>{AU.start();AU.play('tap');openBook()};
$('#bClose').onclick=()=>{$('#book').hidden=true;$('#detail').hidden=true;book=false;AU.play('tap')};
$('#bSound').onclick=()=>{save.mute=!save.mute;AU.start();AU.setOn(!save.mute);setSnd();store()};
let rs=0;$('#bReset').onclick=e=>{const b=e.currentTarget;if(rs){rs=0;save.f={};fresh.clear();store();$('#cnt').textContent=0;b.textContent='ずかんを 最初から やりなおす';sel='SAND';buildJars();openBook()}else{rs=1;b.textContent='本当に 消しますか？ もう一度 おすと 消えます';setTimeout(()=>{rs=0;b.textContent='ずかんを 最初から やりなおす'},4000)}};
/* ---- さかさま・ながす ---- */
$('#bFlip').onclick=()=>{if(!started){begin(S.W/2,S.H*.35);return}if(mode!=='play')return;AU.start();mode='flip';anim=0;AU.play('flip')};
$('#bClear').onclick=()=>{if(!started){begin(S.W/2,S.H*.35);return}if(mode!=='play')return;AU.start();undoS=S.snapshot();mode='drain';anim=0;AU.play('drain');AG.reset()};
$('#undo').onclick=()=>{if(undoS){S.restore(undoS);undoS=null}$('#undo').hidden=true;AU.play('flip')};
/* ---- ゆび ---- */
const ptr=new Map();let calm=0;
const pos=e=>{const r=tank.getBoundingClientRect();return[(e.clientX-r.left)/scale+1,(e.clientY-r.top)/r.height*(S.H-2)+1]};
cv.addEventListener('pointerdown',e=>{e.preventDefault();if(!R)return;const [x,y]=pos(e);if(!started){begin(x,y);ptr.set(e.pointerId,{x,y,lx:x,ly:y,t:0,mute:20});return}AU.start();if(rs)rs=0;ptr.set(e.pointerId,{x,y,lx:x,ly:y,t:0});$('#undo').hidden=true;undoS=null;try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(p)[p.x,p.y]=pos(e)});
for(const n of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(n,e=>{ptr.delete(e.pointerId);if(n==='pointerup')AU.start()});
for(const n of ['touchstart','touchmove','gesturestart'])tank.addEventListener(n,e=>{if(e.target===cv)e.preventDefault()},{passive:false});
document.addEventListener('contextmenu',e=>e.preventDefault());
function pour(){
  calm=ptr.size?0:calm+1;AG.setCalm(calm);S.holds.length=0;
  for(const p of ptr.values()){p.t++;if(p.mute>0){p.mute--;continue}
    if(sel==='BOLT'){if(p.t%75===1)S.bolt(p.x,1);p.lx=p.x;p.ly=p.y;continue}
    const base=Math.max(4,S.W/52),r=base*(1+Math.min(p.t,110)/110*.75)*(sel==='SEED'?1.3:1);if(sel==='IRON')S.holds.push({x:p.x,y:p.y,r:Math.max(2,r*.42)+2});const dx=p.x-p.lx,dy=p.y-p.ly,d=Math.hypot(dx,dy),n=Math.min(40,Math.ceil(d/(r*.6))||1);
    if(KIND[M[sel]]===3)S.pourLiquid(sel,p.lx,p.ly,p.x,p.y,r);else for(let i=1;i<=n;i++)S.paint(sel,p.lx+dx*i/n,p.ly+dy*i/n,r);p.lx=p.x;p.ly=p.y}
}
/* ---- つなぎ ---- */
let fx=0,fy=0,shake=0,flash=0,rainA=0;
S.cb.disc=(k,x,y)=>found(k,x,y);AG.setDisc((k,x,y)=>found(k,x,y));
S.cb.bubble=AG.bubble;S.cb.egg=AG.egg;S.cb.rocket=AG.rocket;S.cb.bh=AG.blackhole;S.cb.blast=AG.blast;S.cb.spark=AG.spark;S.cb.bolt=AG.addBolt;
S.cb.wave=(x,y,r)=>R.waves.push({x,y,r:2,a:Math.min(1.4,r/22)});S.cb.shake=v=>{if(!reduce)shake=Math.min(14,shake+v)};S.cb.flash=(v,x,y)=>{v*=reduce?.3:1;if(v>flash){flash=v;fx=x;fy=y}};
function tickOnce(){
  if(mode==='flip'){anim+=1/36;if(anim>=1){mode='play';S.flip();AG.flip()}return}
  if(mode==='drain'){anim++;const left=S.drain(anim);AG.step();if(anim%40===20&&left>600)AU.play('drain');AU.level('stream',Math.min(.16,left*.00002));if(anim>=300||(anim>60&&left<30)){S.clear();AG.reset();mode='play';$('#undo').hidden=false;setTimeout(()=>{$('#undo').hidden=true;undoS=null},7000)}return}
  if(mode==='play'){pour();S.step();AG.step()}else if(mode==='title'&&S.tick>=0){S.step();AG.step();if(S.rnd()<.12)AG.light(S.rnd()*S.W,S.H*(.2+S.rnd()*.4),(S.rnd()-.5)*.3,-.2-S.rnd()*.3,80,1,.8,.45,.99)}
  shake*=.86;flash*=.90;for(const w of R.waves){w.r+=2.6;w.a*=.90}
  rainA+=((S.rainbow>0?1:0)-rainA)*.02;
}
let sm={sand:0,water:0,boil:0};
function sound(){
  const s=S.stat,C=S.counts;for(const c of s.chimes){AU.chime(c[0],c[1],c[2]);if(c[1]===M.IRON&&++chN>6)found('tekkin',c[0]*S.W,S.H*.6)}s.chimes.length=0;for(const [n,a,x] of s.sfx)AU.play(n,a,x);s.sfx.length=0;
  let po=0;for(const p of ptr.values())if(!p.mute)po=1;const k=po&&mode==='play'?(M[sel]!==undefined?KIND[M[sel]]:0):0;
  AU.level('sand',Math.min(.16,s.hitSand*.010)+(k===2&&sel!=='SEED'?.035:0));AU.level('water',Math.min(.42,s.hitWater*.03)+(k===3?.10:0),600+Math.min(1400,s.hitWater*60));AU.level('stream',(k===3&&sel!=='LAVA'?.05:0)+Math.min(.06,s.hitWater*.004));
  AU.level('sizz',Math.min(.18,s.sizzle*.03+s.boil*.012)+(k===4?.012:0));const f=C[M.FIRE],b=S.info.burn;AU.level('fire',Math.min(.5,f*.0009+b*.0005));if((f>10||b>10)&&Math.random()<Math.min(.4,(f*.2+b)*.0012+.02))AU.crackle(.2+Math.random()*.6);
  AU.level('lava',Math.min(.5,C[M.LAVA]*.0001));AU.level('wind',A.bh?.5:S.rain>0?.10:0,A.bh?200+A.bh.t:500);s.hitSand=s.hitWater=s.boil=s.sizzle=0;
}
let simT=0,chN=0,last=0,acc=0,slow=0,fr=0;setInterval(()=>chN=Math.max(0,chN-6),1000);
function render(now){
  const f=mode==='flip'?(anim<.5?2*anim*anim:1-2*(1-anim)*(1-anim)):0,rot=f*Math.PI,zoom=1-Math.sin(f*Math.PI)*.42;
  const b=A.bh;R.draw(S,AG.L,{t:now/1000%1000,rot,zoom,flash:[fx,fy,flash,0],rain:rainA,shake:[(S.rnd()-.5)*shake*.5,(S.rnd()-.5)*shake*.5],bh:b?[b.x,b.y,b.r,Math.min(1,b.t/40)]:[0,0,0,0],charged:1});
  if(AG.any()||ovDirty){ox.setTransform(1,0,0,1,0,0);ox.clearRect(0,0,ov.width,ov.height);ovDirty=0;if(AG.any()){const kx=ov.width/(S.W-2),ky=ov.height/(S.H-2);if(rot){ox.translate(ov.width/2,ov.height/2);ox.scale(zoom,zoom);ox.rotate(rot);ox.translate(-ov.width/2,-ov.height/2)}ox.scale(kx,ky);ox.translate(-1,-1);AG.draw(ox,now/1000);ovDirty=1}}
  if(shots.length)shoot();
}
let ovDirty=0;
function loop(now){
  requestAnimationFrame(loop);if(!R||window.__manual)return;let dt=now-last;last=now;if(book){return}if(dt>120)dt=16;acc+=dt;let n=0;const t0=performance.now();
  const mx=simT>9?1:2;while(acc>=16.4&&n<mx){tickOnce();acc-=16.667;n++}if(acc>34)acc=0;if(n)simT=simT*.9+(performance.now()-t0)/n*.1;if(n)sound();render(now);
  // おそい端末では 画質を下げる
  if(started){slow=slow*.97+dt*.03;if(++fr>150&&slow>23&&q>.5){q=q>.8?.72:.5;fr=0;size()}}
}
buildJars();size();$('#cnt').textContent=nFound();
new ResizeObserver(()=>{clearTimeout(size.t);size.t=setTimeout(size,120)}).observe(tank);
matchMedia('(orientation:landscape) and (max-height:520px)').addEventListener('change',buildJars);
cv.addEventListener('webglcontextlost',e=>e.preventDefault());cv.addEventListener('webglcontextrestored',()=>{try{R.all=null;R.g=R.ht=null;R.hf=R.gl.getExtension('EXT_color_buffer_float')||R.gl.getExtension('EXT_color_buffer_half_float');R.setup()}catch(e){location.reload()}});
if(document.fonts)document.fonts.load('700 40px "BIZ UDPGothic"','つぶ実験室').then(()=>{if(!started&&R)title()}).catch(()=>{});
window.__G={S,AG,AU,M,R,tickOnce,sound,render,select,found,begin,ptr,save:()=>save,mode:()=>mode,openBook,detail,size};
requestAnimationFrame(loop);
