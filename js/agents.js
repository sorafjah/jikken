// 生きもの・シャボンだま・花火・ブラックホールなど
import * as S from './sim.js?v=2';
import {M,KIND} from './mats.js?v=2';
const {rnd,ri}=S;
export const A={bub:[],fish:[],fly:[],egg:[],piyo:[],roc:[],man:null,bh:null,bolts:[],slime:null,rings:[]};
let disc=()=>{};export const setDisc=f=>disc=f;
const id=(x,y)=>(x<1||y<1||x>=S.W-1||y>=S.H-1)?M.WALL:S.G[(y|0)*S.W+(x|0)]&255;
const T=(x,y)=>S.tempAt(Math.max(0,Math.min(S.W-1,x|0)),Math.max(0,Math.min(S.H-1,y|0)));
const solid=t=>t!==0&&KIND[t]!==4&&KIND[t]!==3;
const liq=t=>KIND[t]===3;
// 光の粒
const SM=1800;export const L={n:0,x:new Float32Array(SM),y:new Float32Array(SM),vx:new Float32Array(SM),vy:new Float32Array(SM),l:new Float32Array(SM),d:new Float32Array(SM),r:new Float32Array(SM),g:new Float32Array(SM),b:new Float32Array(SM),f:new Float32Array(SM)};
export function light(x,y,vx,vy,life,r,g,b,fr=.97){if(L.n>=SM)return;const n=L.n++;L.x[n]=x;L.y[n]=y;L.vx[n]=vx;L.vy[n]=vy;L.l[n]=1;L.d[n]=1/life;L.r[n]=r;L.g[n]=g;L.b[n]=b;L.f[n]=fr}
export function hsv(h,s=1,v=1){h=((h%1)+1)%1*6;const c=v*s,x=c*(1-Math.abs(h%2-1)),m=v-c;const t=h<1?[c,x,0]:h<2?[x,c,0]:h<3?[0,c,x]:h<4?[0,x,c]:h<5?[x,0,c]:[c,0,x];return t.map(v=>v+m)}
export function spark(x,y,n,big=0){for(let k=0;k<n;k++){const a=rnd()*6.283,v=big?1+rnd()*3.4:.4+rnd()*1.2;light(x,y,Math.cos(a)*v,Math.sin(a)*v-.4,big?20+ri(40):14+ri(30),1,.55+rnd()*.4,.15+rnd()*.3,.95)}}
export function bubble(x,y,r){if(A.bub.length>=46||rnd()<.45)return false;A.bub.push({x,y,r:r||2.5+rnd()*rnd()*8,g:0,vx:0,h:rnd(),w:rnd()*6,t:0,ice:0,l:700+ri(1200)});S.sfx('blip',.5+rnd()*.5,x/S.W);return true}
export function egg(x,y){if(A.egg.length+A.piyo.length>=6)return false;for(const e of A.egg)if(Math.abs(e.x-x)<26)return false;A.egg.push({x,y,vy:0,t:0,w:0});S.sfx('ping',.8,x/S.W);return true}
export function rocket(x,y,h){if(A.roc.length>=12)return false;A.roc.push({x,y,vx:(rnd()-.5)*.7,vy:-3.2-rnd()*1.2,h:h/255,f:34+ri(34),k:ri(5)});S.sfx('whistle',.6+rnd()*.4,x/S.W);return true}
export function blackhole(x,y){if(A.bh)return;A.bh={x,y,t:0,r:3};disc('bh',x,y);S.sfx('bh',1,x/S.W)}
export function blast(x,y,r){for(const p of A.piyo){const dx=p.x-x,dy=p.y-6-y,d=Math.hypot(dx,dy)+1;if(d<r*2){p.vx=dx/d*3;p.vy=-3.5;p.air=1;p.soot=1;disc('makkuro',p.x,p.y-6);S.sfx('piyo',1.5,p.x/S.W)}}
  for(const b of A.bub)if(Math.hypot(b.x-x,b.y-y)<r*1.6)b.l=0;
  for(const f of A.fly){f.vx+=(f.x-x)/r;f.vy+=(f.y-y)/r}
  if(A.man&&Math.hypot(A.man.x-x,A.man.y-10-y)<r*1.3)burstMan()}
function burstMan(){const m=A.man;for(let k=0;k<160;k++)S.spawnP(M.SNOW,m.x+(rnd()-.5)*12,m.y-rnd()*24,(rnd()-.5)*3,-rnd()*3);A.man=null;manT=S.tick}
let manT=-9999,fishT=0,flyT=0,calm=0;export let burstT=[];
export const setCalm=v=>calm=v;
function burst(r){ // 花火がひらく
  const n=r.k===0?90:110,h=r.h;A.rings.push({x:r.x,y:r.y,t:0});
  for(let i=0;i<n;i++){let a=i/n*6.283,v=2.1,c=hsv(h,.75,1);
    if(r.k===0){v=1+rnd()*1.6}else if(r.k===1){v=i%2?2.3:1.2;c=hsv(h+(i%2?0:.45),.7,1)}
    else if(r.k===2){const t=a;const hx=16*Math.sin(t)**3,hy=-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t));light(r.x,r.y,hx*.13,hy*.13,80,...hsv(.95,.65,1),.965);continue}
    else if(r.k===3){v=2.2*(.55+.45*Math.abs(Math.cos(a*2.5)));}
    else{v=.8+rnd()*1.9;c=hsv(.11+rnd()*.03,.55,1);light(r.x,r.y,Math.cos(a)*v,Math.sin(a)*v-.5,110+ri(40),...c,.965);continue}
    light(r.x,r.y,Math.cos(a)*v+(rnd()-.5)*.2,Math.sin(a)*v-.2+(rnd()-.5)*.2,60+ri(40),...c,.966)}
  S.cb.flash(.3,r.x,r.y);S.sfx('burst',1,r.x/S.W);burstT.push(S.tick);burstT=burstT.filter(t=>S.tick-t<300);if(burstT.length>=9)disc('taikai',r.x,r.y);
}
export function reset(){A.bub.length=A.fish.length=A.fly.length=A.egg.length=A.piyo.length=A.roc.length=A.bolts.length=0;A.man=null;A.bh=null;A.slime=null;L.n=0;S.attract.on=0}
export function flip(){for(const k of ['bub','fish','fly','egg','piyo'])for(const a of A[k]){a.x=S.W-1-a.x;a.y=S.H-1-a.y;a.vy=0;a.air=1}
  if(A.man)burstMan();if(A.bh){A.bh.x=S.W-A.bh.x;A.bh.y=S.H-A.bh.y}}
function ground(o){ // 歩くものを地面にのせる
  let y=o.y|0,x=o.x|0;
  if(solid(id(x,y))){let k=0;while(k<9&&solid(id(x,y-k)))k++;if(k<9){o.y=y-k;o.vy=0;o.air=0;return 1}return 2}
  if(solid(id(x,y+1))){o.air=0;if(o.vy>0)o.vy=0;return 1}return 0;
}
export function step(){
  const {W,H,G}=S,C=S.counts,I=S.info;
  for(let n=L.n-1;n>=0;n--){L.l[n]-=L.d[n];if(L.l[n]<=0){const m=--L.n;for(const k of ['x','y','vx','vy','l','d','r','g','b','f'])L[k][n]=L[k][m];continue}
    L.vx[n]*=L.f[n];L.vy[n]=L.vy[n]*L.f[n]+.028;L.x[n]+=L.vx[n];L.y[n]+=L.vy[n];if(L.y[n]>H-2){L.y[n]=H-2;L.vy[n]*=-.4}}
  // シャボンだま
  for(let k=A.bub.length-1;k>=0;k--){const b=A.bub[k];b.t++;if(b.g<1)b.g=Math.min(1,b.g+.03);b.w+=.03;const t=T(b.x,b.y);
    if(!b.ice&&t<2&&b.t>30){b.ice=1;disc('kooribon',b.x,b.y);S.sfx('ping',1.2,b.x/W)}
    if(b.ice){b.vy=Math.min((b.vy||0)+.012,.5);b.y+=b.vy;b.x+=Math.sin(b.w)*.05;if(t>24)b.ice-=.004;if(b.ice<.2)b.l=0}
    else{b.vx+=(rnd()-.5)*.02;b.vx*=.98;b.x+=b.vx+Math.sin(b.w)*.12;b.y-=(b.y>H*.12+b.r?.16+b.r*.012:-.02)}
    b.x=Math.max(b.r+1,Math.min(W-b.r-1,b.x));if(b.y<b.r+1)b.y=b.r+1;
    const u=id(b.x,b.y+(b.ice?b.r:-b.r*.7)),v=id(b.x,b.y);let pop=b.t>b.l||v===M.FIRE||v===M.LAVA||t>160;if(b.t>24&&solid(u))pop=1;if(b.ice&&liq(u))pop=1;
    if(pop){A.bub.splice(k,1);if(b.ice){S.sfx('ping',1.6,b.x/W);for(let q=0;q<b.r*4;q++)S.spawnP(M.SNOW,b.x,b.y,(rnd()-.5)*1.5,-rnd()*.8)}else{S.sfx('pip',.6+4/b.r,b.x/W);const c=hsv(b.h,.4,1);for(let q=0;q<8;q++){const a=q*.785;light(b.x+Math.cos(a)*b.r,b.y+Math.sin(a)*b.r,Math.cos(a)*.5,Math.sin(a)*.5,16,...c)}}}
  }
  // さかな
  if(S.tick%30===0&&C[M.WATER]>3800&&I.weed>16&&A.fish.length<Math.min(5,1+C[M.WATER]/6000)&&rnd()<.14){for(let q=0;q<30;q++){const x=8+rnd()*(W-16),y=H*.2+rnd()*H*.78;if([0,-5,5].every(d=>id(x+d,y)===M.WATER&&id(x,y+d)===M.WATER)){A.fish.push({x,y,vx:rnd()<.5?.3:-.3,vy:0,h:[.04,.09,.58,.95,.14][ri(5)],s:.8+rnd()*.7,w:0,t:0,out:0,cook:0});disc('sakana',x,y);break}}}
  for(let k=A.fish.length-1;k>=0;k--){const f=A.fish[k];f.t++;const t=id(f.x,f.y),tp=T(f.x,f.y);f.w+=.12+Math.abs(f.vx)*.5;
    if(tp>72&&!f.cook&&f.t>60){f.cook=1;disc('yakizakana',f.x,f.y);S.sfx('sizz',1,f.x/W)}
    if(liq(t)){f.out=0;if(f.cook){f.vy=-.12;f.vx*=.95;f.cook+=.002}else{const d=Math.sign(f.vx)||1;const ah=id(f.x+d*8*f.s,f.y);if(!liq(ah)||rnd()<.004)f.vx=-f.vx;f.vx+=(d*.32*f.s-f.vx)*.04;f.vy+=(rnd()-.5)*.05;f.vy*=.95;if(!liq(id(f.x,f.y-5)))f.vy+=.04;if(!liq(id(f.x,f.y+5)))f.vy-=.04}}
    else{f.vy+=.12;f.out++;if(solid(id(f.x,f.y+2))){f.vy=f.cook?0:-1.3-rnd()*.8;f.vx=f.cook?0:(rnd()-.5)*1.2;if(rnd()<.3&&!f.cook)S.sfx('blip',.5,f.x/W)}if(f.out>(f.cook?1200:420)){A.fish.splice(k,1);for(let q=0;q<10;q++)light(f.x,f.y,(rnd()-.5),-rnd(),30,.6,.8,1);continue}}
    const nx=f.x+f.vx,ny=f.y+f.vy;if(!solid(id(nx,ny))){f.x=nx;f.y=ny}else{f.vx*=-1;f.vy*=-.3;if(solid(id(f.x,f.y)))f.y-=1}
    f.x=Math.max(4,Math.min(W-5,f.x));f.y=Math.max(4,Math.min(H-4,f.y))}
  // ちょうちょ
  if(S.tick%30===0&&I.fl>90&&A.fly.length<Math.min(7,I.fl/60)&&rnd()<.3){A.fly.push({x:rnd()<.5?4:W-4,y:H*.3+rnd()*H*.2,vx:0,vy:0,h:rnd(),w:rnd()*6,tx:0,ty:0,t:0,rest:0})}
  for(let k=A.fly.length-1;k>=0;k--){const f=A.fly[k];f.t++;f.w+=f.rest>0?.08:.55;
    if(f.t%110===1||f.tx===0){const i=I.fli;if(i&&(G[i]&255)===M.FLOWER){f.tx=i%W;f.ty=((i/W)|0)-3}else{f.tx=rnd()*W;f.ty=H*.2+rnd()*H*.5}}
    if(f.rest>0){f.rest--;if(id(f.x,f.y+3)!==M.FLOWER)f.rest=0;continue}
    const dx=f.tx-f.x,dy=f.ty-f.y,d=Math.hypot(dx,dy)+.1;f.vx+=dx/d*.03+(rnd()-.5)*.22;f.vy+=dy/d*.03+(rnd()-.5)*.26;f.vx*=.95;f.vy*=.95;f.x+=f.vx;f.y+=f.vy;f.x=Math.max(3,Math.min(W-3,f.x));f.y=Math.max(3,Math.min(H-3,f.y));
    if(d<2.5&&id(f.tx,f.ty+3)===M.FLOWER){f.rest=120+ri(160);disc('chou',f.x,f.y)}
    if(T(f.x,f.y)>120||liq(id(f.x,f.y)))f.vy-=.3;if(I.fl<20&&rnd()<.002)A.fly.splice(k,1)}
  // たまごと ぴよ
  for(let k=A.egg.length-1;k>=0;k--){const e=A.egg[k];const g=ground(e);if(!g){e.vy=Math.min(e.vy+.12,3);if(liq(id(e.x,e.y)))e.vy=-.25;e.y=Math.min(H-2,e.y+e.vy)}else if(g===2)e.y-=1;
    const t=T(e.x,e.y-4);if(t>26)e.t+=t<220?1:.3;e.w=e.t>90?Math.sin(S.tick*.5)*.25*(e.t%50<22?1:0):0;
    if(e.t>240){A.egg.splice(k,1);A.piyo.push({x:e.x,y:e.y,vx:0,vy:-1.6,air:1,d:1,w:0,t:0,soot:0,eat:0,s:1,b:0,say:0});S.sfx('piyo',1,e.x/W);disc('piyo',e.x,e.y-6);for(let q=0;q<16;q++)light(e.x,e.y-5,(rnd()-.5)*2,-rnd()*2,30,1,.95,.8)}}
  for(const p of A.piyo){p.t++;p.b=p.b>0?p.b-1:(rnd()<.006?8:0);const t=id(p.x,p.y-3),tp=T(p.x,p.y-4);
    const wet=liq(t)&&t!==M.LAVA;
    if(wet){p.soot=Math.max(0,p.soot-.01);p.vy+=liq(id(p.x,p.y-6*p.s))?-.10:.03;p.vy*=.86;p.vx*=.95;p.air=1;if(tp>33&&tp<80){p.yu=(p.yu||0)+1;if(p.yu>90)disc('piyoyu',p.x,p.y-6)}else p.yu=0;if(rnd()<.01)p.d*=-1;p.vx+=p.d*.01}
    else{p.vy=Math.min(p.vy+.13,4);p.yu=0;const g=ground(p);
      if(g===1&&p.vy>=0){p.vx*=.6;let hot=tp>90||[M.LAVA,M.FIRE].includes(id(p.x,p.y-1));
        if(hot){p.vy=-2.6;p.d=rnd()<.5?1:-1;p.vx=p.d*1.6;S.sfx('piyo',1.6,p.x/W)}
        else if(p.t%4===0){const ah=p.x+p.d*7*p.s;let st=0;while(st<14&&solid(id(ah,p.y-st)))st++;if(st>=14||ah<6||ah>W-6||id(ah,p.y-2)===M.LAVA)p.d*=-1;else if(st>4){p.vy=-1.5-st*.09;p.vx=p.d*.8}else if(rnd()<.10||p.walk>0){p.walk=(p.walk>0?p.walk:14+ri(20))-1;p.vx=p.d*.55;p.w+=1}if(rnd()<.006)p.d*=-1}
        for(let q=0;q<3;q++){const xx=(p.x+p.d*(2+ri(7)))|0,yy=(p.y+2-ri(5))|0;if(id(xx,yy)===M.SEED){S.set(yy*W+xx,0);p.eat++;p.peck=8;S.sfx('peck',1,p.x/W);if(p.eat%10===0&&p.s<2.1){p.s+=.14;S.sfx('piyo',1/p.s,p.x/W);for(let z=0;z<8;z++)light(p.x,p.y-8,(rnd()-.5)*1.5,-rnd()*1.5,30,1,.9,.5)}}}
        if(rnd()<.0022)S.sfx('piyo',1.15/p.s,p.x/W)}}
    if(p.peck>0)p.peck--;p.x+=p.vx;p.y+=p.vy;p.x=Math.max(5,Math.min(W-6,p.x));p.y=Math.max(10,Math.min(H-2,p.y));if(solid(id(p.x,p.y-9*p.s))&&solid(id(p.x,p.y-2))){p.y-=.6}}
  // 花火
  for(let k=A.roc.length-1;k>=0;k--){const r=A.roc[k];r.f--;r.vy+=.03;r.x+=r.vx+Math.sin(r.f*.5)*.2;r.y+=r.vy;light(r.x,r.y,(rnd()-.5)*.3,.5+rnd()*.4,16,1,.8,.4);const t=id(r.x,r.y);if(r.f<=0||r.y<H*.10||(solid(t)&&r.f<50)||t===M.WALL){r.y=Math.max(6,r.y);r.x=Math.max(4,Math.min(W-4,r.x));burst(r);A.roc.splice(k,1)}}
  for(let k=A.rings.length-1;k>=0;k--)if(++A.rings[k].t>14)A.rings.splice(k,1);
  // ゆきだるま
  if(!A.man&&S.tick%60===0&&C[M.SNOW]>2300&&S.tick-manT>2400&&rnd()<.5){for(let q=0;q<60;q++){const x=(16+rnd()*(W-32))|0;let y=(H*.10)|0;while(y<H-12&&!([0,1,2,4].every(k=>id(x,y+k)===M.SNOW)))y++;if([1,3,6,9].every(q=>id(x,y+q)===M.SNOW)&&Math.abs(top(x-6)-y)<9&&Math.abs(top(x+6)-y)<9){A.man={x,y:y+2,g:0,m:1};disc('daruma',x,y-10);S.sfx('sprout',.6,x/W);break}}}
  if(A.man){const m=A.man;if(m.g<1)m.g+=.02;const t=T(m.x,m.y-8);const g=ground(m);if(!g)m.y+=1;else if(g===2)m.y-=1;if(t>24){m.m-=(t-22)*.00006;if(rnd()<.05)S.spawnP(M.WATER,m.x+(rnd()-.5)*10,m.y-8,0,0,40)}if(m.m<.35){A.man=null;manT=S.tick}}
  // ブラックホール
  const b=A.bh;if(b){b.t++;const at=S.attract;at.on=1;at.x=b.x;at.y=b.y;b.r=Math.min(6+Math.sqrt(at.mass)*.16,18)*Math.min(1,b.t/30);at.eat=b.r;at.r=70+b.r*11;
    b.x+=(W/2-b.x)*.002;b.y+=(H*.45-b.y)*.003;
    if(b.t>20)for(let q=0;q<1000;q++){const a=rnd()*6.283,d=Math.sqrt(rnd())*at.r,x=(b.x+Math.cos(a)*d)|0,y=(b.y+Math.sin(a)*d)|0;if(x<1||y<1||x>=W-1||y>=H-1)continue;const i=y*W+x;if(!(G[i]&255))continue;const s=KIND[G[i]&255]===1;if(s&&d>at.r*.6)continue;S.launch(i,-Math.cos(a)*.6-Math.sin(a)*.8,-Math.sin(a)*.6+Math.cos(a)*.8)}
    for(const k of ['bub','fish','fly','egg','piyo'])for(let q=A[k].length-1;q>=0;q--){const o=A[k][q],dx=b.x-o.x,dy=b.y-o.y,d=Math.hypot(dx,dy)+1;if(d<at.r){o.x+=dx/d*(1.5);o.y+=dy/d*1.5;if(d<b.r+2){if(k==='piyo'||k==='egg'){b.kept=(b.kept||[]);b.kept.push([k,o])}A[k].splice(q,1)}}}
    if(rnd()<.5){const a=rnd()*6.283,d=b.r*(2+rnd()*2);light(b.x+Math.cos(a)*d,b.y+Math.sin(a)*d,-Math.sin(a)*1.6-Math.cos(a)*.7,Math.cos(a)*1.6-Math.sin(a)*.7,20,.8,.6,1)}
    if(b.t>560){bang(b)}}
  else S.attract.on=0;
  for(let k=A.bolts.length-1;k>=0;k--)if(++A.bolts[k].t>16)A.bolts.splice(k,1);
  // スライムの目
  const sc=C[M.SLIME];if(sc>70){let e=A.slime;if(!e)e=A.slime={x:I.slx,y:I.sly,j:200,b:0,s:1};
    let tx=I.slx,ty=I.sly;e.x+=(tx-e.x)*.06;e.y+=(ty-e.y)*.06;
    e.on=id(e.x,e.y)===M.SLIME;if(!e.on){for(let q=0;q<40;q++){const x=e.x+(rnd()-.5)*q*2,y=e.y+(rnd()-.5)*q*2;if(id(x,y)===M.SLIME){e.x=x;e.y=y;break}}}
    e.s=Math.min(2.6,Math.sqrt(sc)/16+.35);e.b=e.b>0?e.b-1:(rnd()<.008?9:0);
    if(--e.j<=0){e.j=240+ri(360);if(sc<1500){let n=0;const vx=(rnd()-.5)*1.8,vy=-1.7-rnd()*.9;for(let y=1;y<H-1&&n<1500;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if((G[i]&255)===M.SLIME&&Math.abs(x-e.x)<60&&Math.abs(y-e.y)<50){S.launch(i,vx+(rnd()-.5)*.05,vy+(rnd()-.5)*.05);n++}}S.sfx('boing',1.3-e.s*.2,e.x/W)}}}
  else A.slime=null;
  // たきび
  if(I.burn>25&&calm>420){disc('takibi',...findBurn())}
}
function findBurn(){for(let q=0;q<9000;q++){const i=ri(S.N);if((S.G[i]&255)===M.WOOD&&(S.G[i]>>>16&128))return[i%S.W,(i/S.W)|0]}return[S.W/2,S.H/2]}
function top(x){let y=2;while(y<S.H-1){if(solid(id(x,y))&&solid(id(x,y+1))&&solid(id(x,y+3)))break;y++}return y}
function bang(b){A.bh=null;const at=S.attract;at.on=0;const m=Math.min(2600,500+at.mass);at.mass=0;
  S.cb.flash(1.6,b.x,b.y);S.cb.shake(20);S.cb.wave(b.x,b.y,70);S.sfx('bang',1,b.x/S.W);
  const mats=[M.STAR,M.SAND,M.WATER,M.SEED,M.SNOW,M.GOLD,M.DIAMOND,M.SALT,M.WATER,M.WET,M.STAR,M.GDUST];
  for(let k=0;k<m;k++){const a=rnd()*6.283,v=1+rnd()*6,id=mats[((a/6.283*24|0)+ri(2))%mats.length];S.spawnP(id===M.GOLD?M.GDUST:id,b.x,b.y,Math.cos(a)*v,Math.sin(a)*v,id===M.WATER?40:0)}
  for(let k=0;k<500;k++){const a=rnd()*6.283,v=1+rnd()*5;light(b.x,b.y,Math.cos(a)*v,Math.sin(a)*v,70+ri(80),...hsv(a/6.283,.5,1),.97)}
  for(const [k,o] of b.kept||[]){o.x=b.x;o.y=b.y;o.vy=-3;o.vx=(rnd()-.5)*4;o.air=1;A[k].push(o)}
  disc('bang',b.x,b.y);
}
/* ---- 絵 ---- */
export const any=()=>A.bub.length||A.fish.length||A.fly.length||A.egg.length||A.piyo.length||A.man||A.bolts.length||A.slime;
const hs=(h,s,l,a=1)=>`hsla(${h*360|0},${s}%,${l}%,${a})`;
const ell=(c,x,y,a,b,r=0)=>{c.beginPath();c.ellipse(x,y,a,b,r,0,6.284);c.fill()};
export function draw(c,time){ // c は 1マス=1 の座標にしてある
  for(const f of A.fish){c.save();c.translate(f.x,f.y);const d=f.vx<0?-1:1;c.scale(d*f.s,f.s);if(f.cook)c.scale(1,-1);const k=f.cook?1:0,b=Math.sin(f.w)*1.6;const col=k?'#8a5526':hs(f.h,88,60),dk=k?'#5b3414':hs(f.h,80,44);
    c.fillStyle=dk;c.beginPath();c.moveTo(-4.5,0);c.quadraticCurveTo(-8,-1,-10,-4+b);c.quadraticCurveTo(-8.4,b*.6,-10,4+b);c.quadraticCurveTo(-8,1,-4.5,0);c.fill();
    c.beginPath();c.moveTo(-2,-2.6);c.quadraticCurveTo(0,-6,3,-3);c.fill();c.fillStyle=col;ell(c,0,0,6.4,3.7);c.fillStyle='rgba(255,255,255,.35)';ell(c,.5,1.5,4.6,1.7);
    if(k){c.strokeStyle='#3b1f0a';c.lineWidth=.7;for(let q=-2;q<3;q+=2){c.beginPath();c.moveTo(q-1,-2.6);c.lineTo(q+1,2.6);c.stroke()}}
    c.fillStyle='#fff';ell(c,3.7,-.8,1.25,1.25);c.fillStyle='#10131f';if(k)c.fillRect(3,-1,1.6,.5);else ell(c,4,-.8,.7,.7);c.restore()}
  for(const f of A.fly){const w=Math.abs(Math.sin(f.w))*.85+.15;c.save();c.translate(f.x,f.y);c.rotate(f.vx*.3);for(const s of [-1,1]){c.save();c.scale(s*w,1);c.fillStyle=hs(f.h,90,70);ell(c,2.8,-1.7,2.9,2.4,-.5);c.fillStyle=hs(f.h+.07,85,60);ell(c,2.1,1.5,1.9,1.7,.4);c.fillStyle='rgba(255,255,255,.7)';ell(c,3.5,-2,.8,.7);c.restore()}c.fillStyle='#2a2230';ell(c,0,0,.55,2.5);c.restore()}
  if(A.man){const m=A.man,k=m.g*m.m;c.save();c.translate(m.x,m.y);c.scale(k,k);c.fillStyle='#f4f9ff';ell(c,0,-7,9,8.4);ell(c,0,-19,6.6,6.2);c.fillStyle='rgba(120,160,215,.32)';ell(c,2.6,-5.5,6,6.3);ell(c,2.2,-18,4,4.2);
    c.fillStyle='#d8433b';c.fillRect(-6,-15.4,12,2.6);c.fillRect(2.4,-14,2.8,6.5);c.fillStyle='#2b2d3a';ell(c,-2.3,-20,.9,1.1);ell(c,2.3,-20,.9,1.1);ell(c,0,-9.5,.8,.8);ell(c,0,-6,.8,.8);c.fillStyle='#ff9330';c.beginPath();c.moveTo(-.6,-18.6);c.lineTo(5,-17.6);c.lineTo(-.4,-17);c.fill();
    c.fillStyle='#3f7fd0';c.beginPath();c.moveTo(-4.6,-23.4);c.lineTo(-3.4,-29);c.lineTo(3.6,-29);c.lineTo(4.8,-23.4);c.fill();c.strokeStyle='#7a5234';c.lineWidth=.9;c.beginPath();c.moveTo(-8,-9);c.lineTo(-14,-14);c.moveTo(8,-9);c.lineTo(14,-13);c.stroke();c.restore()}
  for(const e of A.egg){c.save();c.translate(e.x,e.y+1);c.rotate(e.w);c.fillStyle='#fff3d2';c.beginPath();c.moveTo(0,-11);c.bezierCurveTo(5,-11,6.2,0,0,0);c.bezierCurveTo(-6.2,0,-5,-11,0,-11);c.fill();for(let q=0;q<5;q++){c.fillStyle=hs(q*.2+time*.1,80,68);ell(c,[-1.6,1.5,0,-2.2,2.4][q],[-7.5,-6,-3.6,-3,-2.6][q],.9,.9)}
    if(e.t>120){c.strokeStyle='#6b5a3a';c.lineWidth=.6;c.beginPath();c.moveTo(-4,-6);c.lineTo(-2,-5);c.lineTo(-.4,-7);c.lineTo(1.2,-5);if(e.t>180)c.lineTo(3,-6.6);c.stroke()}c.restore()}
  for(const p of A.piyo){c.save();c.translate(p.x,p.y+1);c.scale(p.d*p.s,p.s);const hop=p.walk>0&&!p.air?Math.abs(Math.sin(p.w*.9))*1.2:0;const lerp=(a,b)=>a+(b-a)*Math.min(1,p.soot);
    const body=`rgb(${lerp(255,62)|0},${lerp(216,58)|0},${lerp(72,62)|0})`;c.strokeStyle='#f08a24';c.lineWidth=.9;c.beginPath();c.moveTo(-1.5,-1.6);c.lineTo(-1.5-Math.sin(p.w*.9)*hop,0);c.moveTo(1.5,-1.6);c.lineTo(1.5+Math.sin(p.w*.9)*hop,0);c.stroke();c.translate(0,-hop);
    c.fillStyle=body;ell(c,0,-5.8,5.6,4.9);if(p.peck>0)c.translate(1.6,3);ell(c,1.4,-10.4,4.2,3.9);c.strokeStyle=body;c.lineWidth=.8;c.beginPath();c.moveTo(1,-14);c.quadraticCurveTo(.2,-16,-1.4,-15.6);c.stroke();if(p.s>1.6){c.fillStyle='#e5483d';ell(c,1.4,-14.6,1.6,1.3);ell(c,3,-14,1.2,1)}
    c.fillStyle='#fff';ell(c,3,-10.9,1.3,p.b||p.yu>90?.25:1.4);c.fillStyle='#1a1c28';if(p.b||p.yu>90)c.fillRect(2,-11,2,.5);else ell(c,3.3,-10.9,.8,.95);c.fillStyle='#f08a24';c.beginPath();c.moveTo(5,-10.6);c.lineTo(8,-9.6);c.lineTo(5,-8.6);c.fill();if(!(p.soot>.5)){c.fillStyle='rgba(255,120,110,.5)';ell(c,1.4,-8.9,1,.7)}
    if(p.peck>0)c.translate(-1.6,-3);c.fillStyle=p.soot>.5?'#55515a':'#f2b92e';ell(c,-1.4,-5.8,2.8,2,p.air?.7:.15);if(p.yu>90){c.fillStyle='#fff';c.fillRect(-1.8,-15.6,6,1.8);c.fillStyle='#7ab6ff';c.fillRect(-.6,-15.6,1,1.8)}c.restore()}
  const e=A.slime;if(e){c.save();c.translate(e.x,e.y);c.scale(e.s,e.s);for(const s of [-1,1]){c.fillStyle='#fff';ell(c,s*3.4,0,2.3,e.b?.35:2.7);if(!e.b){c.fillStyle='#143524';ell(c,s*3.4+Math.sin(time*.7)*.8,.3,1.15,1.5);c.fillStyle='#fff';ell(c,s*3.4+.5,-.6,.42,.42)}}c.strokeStyle='#143524';c.lineWidth=.6;c.lineCap='round';c.beginPath();c.arc(0,2.6,1.3,.3,2.84);c.stroke();c.restore()}
  for(const b of A.bub){const r=b.r*b.g;c.save();c.translate(b.x,b.y);const w=Math.sin(b.w*2.2)*.05;c.scale(1+w,1-w);const g=c.createRadialGradient(-r*.2,-r*.2,r*.2,0,0,r);if(b.ice){g.addColorStop(0,'rgba(200,235,255,.15)');g.addColorStop(.8,'rgba(190,230,255,.4)');g.addColorStop(1,'rgba(240,250,255,.95)')}else{const h=b.h+time*.06;g.addColorStop(0,'rgba(255,255,255,.02)');g.addColorStop(.72,hs(h,90,75,.10));g.addColorStop(.86,hs(h+.25,95,72,.38));g.addColorStop(.95,hs(h+.5,95,74,.6));g.addColorStop(1,hs(h+.7,90,85,.75))}
    c.fillStyle=g;ell(c,0,0,r,r);if(b.ice){c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=.35;for(let q=0;q<6;q++){const a=q*1.047+b.h*6;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*r*.8,Math.sin(a)*r*.8);c.moveTo(Math.cos(a)*r*.5,Math.sin(a)*r*.5);c.lineTo(Math.cos(a+.35)*r*.75,Math.sin(a+.35)*r*.75);c.moveTo(Math.cos(a)*r*.5,Math.sin(a)*r*.5);c.lineTo(Math.cos(a-.35)*r*.75,Math.sin(a-.35)*r*.75);c.stroke()}}
    c.fillStyle='rgba(255,255,255,.85)';ell(c,-r*.42,-r*.48,r*.2,r*.11,-.7);c.fillStyle='rgba(255,255,255,.4)';ell(c,r*.45,r*.5,r*.1,r*.06,-.7);c.restore()}
  if(A.bolts.length){c.save();c.globalCompositeOperation='lighter';c.lineJoin='round';for(const b of A.bolts){const a=b.t<3?1:Math.max(0,1-(b.t-3)/13)*(b.t%4<2?1:.55);for(const [w,col] of [[7,`rgba(90,110,255,${a*.22})`],[3,`rgba(150,170,255,${a*.5})`],[1.1,`rgba(255,255,255,${a})`]]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();b.p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke();c.lineWidth=w*.5;for(const s of b.s){c.beginPath();s.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke()}}}c.restore()}
}
export function addBolt(p){const s=[];for(let i=2;i<p.length-2;i++)if(rnd()<.14){let [x,y]=p[i];const d=rnd()<.5?1:-1,q=[[x,y]];for(let k=0;k<4+ri(6);k++){x+=d*(1+rnd()*4);y+=2+rnd()*4;q.push([x,y])}s.push(q)}A.bolts.push({p,s,t:0})}
