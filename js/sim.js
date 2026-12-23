// 粒のシミュレーション（画面には触らない）
import {M,KIND,DENS,FLAM,COND} from './mats.js?v=3';
const {EMPTY,SAND,WET,WATER,FIRE,SEED,GUN,WETGUN,ICE,OIL,LAVA,IRON,STONE,OBSID,GLASS,MGLASS,GDUST,STEAM,CLOUD,SMOKE,PLANT,WOOD,FLOWER,CHAR,ASH,RUST,MIRON,SALT,SALTW,SOAP,ACID,SLIME,SNOW,DIAMOND,STAR,GOLD,HYDRO,FW,CONC,TITLE,WALL}=M;
export let W=0,H=0,N=0,G=null,T=null,CW=0,CH=0,CX=0,CY=0,act=null,nxt=null,chg=null;
export let tick=0;
let par=0,T2=null,D4=null,D8=null;
let s=(Date.now()|1)>>>0;
export function seed(n){s=n>>>0||1}
export function rnd(){s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)*2.3283064e-10}
export const ri=n=>(rnd()*n)|0;
export const AMB=20;
export const counts=new Int32Array(64);
// 音や演出のための集計（毎フレーム main が読んで消す）
export const stat={hitSand:0,hitWater:0,boil:0,sizzle:0,chimes:[],sfx:[]};
export const cb={disc(){},bubble(){},egg(){},bh(){},rocket(){},blast(){},bolt(){},spark(){},wave(){},shake(){},flash(){},agentCharge(){}};
const disc=(k,i)=>cb.disc(k,i%W,(i/W)|0);
export const sfx=(n,a,x)=>{if(stat.sfx.length<24)stat.sfx.push([n,a,x])};

export function init(w,h){
  const og=G,ow=W,oh=H;
  W=w;H=h;N=W*H;G=new Uint32Array(N);chg=new Uint8Array(N);
  CW=Math.ceil(W/4);CH=Math.ceil(H/4);T=new Float32Array(CW*CH).fill(AMB);T2=new Float32Array(CW*CH);
  CX=Math.ceil(W/16);CY=Math.ceil(H/16);act=new Uint8Array(CX*CY).fill(1);nxt=new Uint8Array(CX*CY).fill(1);
  D4=[-W,1,W,-1];D8=[-W,-W+1,1,W+1,W,W-1,-1,-W-1];
  if(og){ // 画面の大きさが変わったとき: 下をそろえて引っこす
    const ox=((W-ow)/2)|0,oy=H-oh;
    for(let y=1;y<oh-1;y++){const ny=y+oy;if(ny<1||ny>=H-1)continue;
      for(let x=1;x<ow-1;x++){const nx=x+ox;if(nx<1||nx>=W-1)continue;G[ny*W+nx]=og[y*ow+x]}}
  }
  border();P.n=0;growers.length=0;live.length=0;
}
function border(){for(let x=0;x<W;x++){G[x]=WALL;G[(H-1)*W+x]=WALL}for(let y=0;y<H;y++){G[y*W]=WALL;G[y*W+W-1]=WALL}}
export const mk=(id,aux=0,sh=ri(256))=>(id|sh<<8|aux<<16|(par?0x80000000:0))>>>0;
export function wake(i){
  const x=i%W,y=(i/W)|0,cx=x>>4,cy=y>>4,c=cy*CX+cx;nxt[c]=1;
  const lx=x&15,ly=y&15;
  if(lx===0&&cx>0)nxt[c-1]=1;else if(lx===15&&cx<CX-1)nxt[c+1]=1;
  if(ly===0&&cy>0){nxt[c-CX]=1;if(lx===0&&cx>0)nxt[c-CX-1]=1;else if(lx===15&&cx<CX-1)nxt[c-CX+1]=1}
  else if(ly===15&&cy<CY-1){nxt[c+CX]=1;if(lx===0&&cx>0)nxt[c+CX-1]=1;else if(lx===15&&cx<CX-1)nxt[c+CX+1]=1}
}
let cc=0;const keep=()=>{nxt[cc]=1};
export function wakeAll(){nxt.fill(1);act.fill(1)}
export function set(i,id,aux=0,sh){ if((G[i]&255)===WALL)return; G[i]=id?mk(id,aux,sh):0;wake(i)}
const LIQA=40; // 液体が横に広がる元気
export function put(i,id){ // 材料に合った初期値で置く
  let a=0;
  switch(id){
    case WATER:case OIL:case SALTW:case SOAP:case ACID:case SLIME:a=LIQA|(rnd()<.5?128:0);break;
    case LAVA:case MGLASS:case MIRON:a=255;break;
    case FIRE:a=40+ri(50);break;
    case STEAM:a=200;break;case SMOKE:a=60+ri(80);break;
    case FW:a=ri(256);break;case FLOWER:a=ri(256);break;
  }
  set(i,id,a,id===FIRE?ri(40):undefined);
}
const tOf=i=>((((i/W)|0)>>2)*CW)+((i%W)>>2);
export const tempAt=(x,y)=>T[(y>>2)*CW+(x>>2)];

/* ---- 飛び散る粒 ---- */
const PM=5000;
export const P={n:0,x:new Float32Array(PM),y:new Float32Array(PM),vx:new Float32Array(PM),vy:new Float32Array(PM),c:new Uint32Array(PM)};
export const attract={on:0,x:0,y:0,r:0,eat:0,mass:0};
export function launch(i,vx,vy){
  if(P.n>=PM)return false;const c=G[i],id=c&255;if(id===WALL||id===0)return false;
  const n=P.n++;P.x[n]=i%W+.5;P.y[n]=((i/W)|0)+.5;P.vx[n]=vx;P.vy[n]=vy;P.c[n]=c&0xffffff;
  G[i]=0;wake(i);return true;
}
export function spawnP(id,x,y,vx,vy,aux=0){if(P.n>=PM)return;const n=P.n++;P.x[n]=x;P.y[n]=y;P.vx[n]=vx;P.vy[n]=vy;P.c[n]=mk(id,aux)&0xffffff}
function killP(n){const m=--P.n;P.x[n]=P.x[m];P.y[n]=P.y[m];P.vx[n]=P.vx[m];P.vy[n]=P.vy[m];P.c[n]=P.c[m]}
function stepP(){
  for(let n=P.n-1;n>=0;n--){
    const id=P.c[n]&255;
    let g=.16;if(id===SNOW||id===STAR||id===ASH){g=.05;P.vx[n]*=.97;P.vy[n]*=.97}
    if(KIND[id]===4)g=id===FIRE?.07:-.02;
    if(attract.on){const dx=attract.x-P.x[n],dy=attract.y-P.y[n],d=Math.sqrt(dx*dx+dy*dy)+.1;
      if(d<attract.eat){attract.mass++;killP(n);continue}
      if(d<attract.r){const f=1.4/(d*.12+1);P.vx[n]=P.vx[n]*.97+(dx/d-dy/d*.55)*f;P.vy[n]=P.vy[n]*.97+(dy/d+dx/d*.55)*f;g=0}}
    P.vy[n]+=g;
    let vx=P.vx[n],vy=P.vy[n];const sp=Math.max(Math.abs(vx),Math.abs(vy)),k=Math.ceil(sp)||1;
    if(sp>9){vx*=9/sp;vy*=9/sp;P.vx[n]=vx;P.vy[n]=vy}
    let x=P.x[n],y=P.y[n],dead=0;
    for(let q=0;q<k;q++){
      const nx=x+vx/k,ny=y+vy/k,xi=nx|0,yi=ny|0;
      const ti=yi*W+xi,t=(xi<1||yi<1||xi>=W-1||yi>=H-1)?WALL:G[ti]&255,kt=KIND[t];
      if(t===0||kt===4){x=nx;y=ny;continue}
      if(t===WALL&&yi<1&&vy<0){P.vy[n]=.1;break} // 天井ではねかえる
      dropP(n,x|0,y|0,id,t,ti,Math.sqrt(vx*vx+vy*vy));dead=1;break;
    }
    if(dead){killP(n);continue}
    P.x[n]=x;P.y[n]=y;
  }
}
function dropP(n,x,y,id,t,ti,v){
  let i=y*W+x;
  for(let q=0;q<14;q++,i-=W){ if(i<W)return;const o=G[i]&255; if(o===0||KIND[o]===4){
      let a=P.c[n]>>>16&255; if(KIND[id]===3&&a<128&&id!==LAVA&&id!==MGLASS&&id!==MIRON)a=LIQA|(rnd()<.5?128:0);
      G[i]=mk(id,a,P.c[n]>>>8&255);wake(i);break} if(o===WALL)return}
  hit(id,t,v,x);
}
function hit(id,t,v,x){ // ぶつかった音
  if(v<1.6)return;
  if(KIND[id]===3)stat.hitWater++;else if(KIND[id]===2||KIND[id]===5)stat.hitSand++;
  if((t===IRON||t===GOLD||t===GLASS||t===DIAMOND||t===OBSID)&&KIND[id]!==3&&v>2.2&&stat.chimes.length<4&&rnd()<.6)stat.chimes.push([x/W,t,v]);
}

/* ---- 反応の表 ---- */
const RT=new Uint8Array(4096),RP=[0],RF=[null],HAS=new Uint8Array(64);
function rule(a,bs,p,f){if(!Array.isArray(bs))bs=[bs];const k=RP.length;RP.push(p);RF.push(f);HAS[a]=1;for(const b of bs)RT[a<<6|b]=k}
const cool=(i,d)=>{T[tOf(i)]-=d};
rule(SAND,WATER,.10,(i,j)=>{set(i,WET);if(rnd()<.3)set(j,EMPTY);disc('nureta',i)});
rule(SAND,SALTW,.10,(i,j)=>{set(i,WET);if(rnd()<.3)set(j,EMPTY)});
rule(SAND,WET,.0012,(i,j)=>{set(i,WET)});
rule(LAVA,[WATER,SALTW,SOAP],.6,(i,j)=>{const w=G[j]&255;put(j,STEAM);if(w===SALTW&&rnd()<.4)put(j,SALT);const a=(G[i]>>>16&255)-55;stat.sizzle++;lw++;lwx=i;
  if(a<60){set(i,STONE);disc('ishi',i)}else G[i]=G[i]&0xff00ffff|a<<16});
rule(LAVA,[ICE,SNOW],.5,(i,j)=>{const ic=(G[j]&255)===ICE;put(j,rnd()<.5?STEAM:WATER);stat.sizzle++;if(rnd()<.5){set(i,ic?OBSID:STONE);if(ic)disc('kokuyou',i)}});
rule(ICE,CLOUD,.2,(i,j)=>{set(j,SNOW);snw++;if(snw>30)disc('yuki',j)});
rule(MIRON,[WATER,SALTW,ICE,SNOW],.5,(i,j)=>{put(j,STEAM);set(i,IRON);cool(i,60);stat.sizzle+=2;disc('yakiire',i)});
rule(MGLASS,[WATER,SALTW,ICE,SNOW],.4,(i,j)=>{put(j,STEAM);set(i,rnd()<.3?GDUST:GLASS);stat.sizzle++});
rule(GUN,[WATER,SALTW],.06,(i,j)=>{if((G[i]>>>16&255)>0)return;set(i,WETGUN);if(rnd()<.25)set(j,EMPTY);disc('shimeru',i)});
rule(IRON,WATER,.00005,(i,j)=>{set(i,RUST);disc('sabi',i)});
rule(IRON,SALTW,.001,(i,j)=>{set(i,RUST);disc('sabi',i)});
rule(IRON,STAR,.05,(i,j)=>{set(i,GOLD);if(rnd()<.12)set(j,EMPTY);disc('kin',i);if(rnd()<.2)sfx('ping',.5+rnd()*.5,(i%W)/W)});
rule(RUST,[GUN,WETGUN],.05,(i,j)=>{const h=ri(256);set(i,FW,h);set(j,FW,h+20&255);disc('hanabi',i)});
rule(ASH,OIL,.05,(i,j)=>{put(i,SOAP);if(rnd()<.8)put(j,SOAP);disc('sekken',i)});
rule(ASH,WET,.03,(i,j)=>{set(i,CONC);set(j,CONC);concN++;if(concN>25)disc('concrete',i)});
rule(ASH,[WATER,SALTW],.0015,(i,j)=>{put(i,WATER)});
rule(ACID,SOAP,.12,(i,j)=>{if(rnd()<.55)set(i,SALT);else put(i,WATER);put(j,WATER);disc('shio',i);if(rnd()<.1)cb.bubble(i%W,(i/W)|0)});
rule(ACID,IRON,.035,(i,j)=>{put(j,HYDRO);if(rnd()<.4)set(i,EMPTY);stat.sizzle++;disc('tokasu',j)});
rule(ACID,[STONE,CONC,WOOD,PLANT,FLOWER,SEED,SAND,WET,CHAR,RUST,ASH,SNOW,SLIME,MIRON],.03,(i,j)=>{if(rnd()<.3)put(j,SMOKE);else set(j,EMPTY);if(rnd()<.4)set(i,EMPTY);stat.sizzle+=.5});
rule(SALT,WATER,.05,(i,j)=>{put(i,SALTW);put(j,SALTW);disc('shiomizu',i)});
rule(SALT,[ICE,SNOW],.04,(i,j)=>{put(i,SALTW);put(j,SALTW);cool(i,14);disc('shiokori',i)});
rule(SALT,SLIME,.10,(i,j)=>{put(j,rnd()<.4?WATER:EMPTY);if(rnd()<.3)put(i,SALTW);disc('nameku',i);if(rnd()<.05)sfx('sizz',.4,.5)});
rule(SOAP,[WATER,SALTW],.004,(i,j)=>{ // 水面でだけ泡になる
  let k=i;for(let q=0;q<60&&KIND[G[k]&255]===3;q++)k-=W;if(k>W&&(G[k]&255)===EMPTY){if(cb.bubble(k%W,(k/W)|0)){if(rnd()<.6)put(i,WATER);disc('shabon',k)}}});
rule(STAR,SEED,.15,(i,j)=>{if(cb.egg(j%W,(j/W)|0)){set(i,EMPTY);set(j,EMPTY);disc('tamago',j)}});
rule(SLIME,[PLANT,FLOWER,SEED],.02,(i,j)=>{if(counts[SLIME]<2200)put(j,SLIME);else set(j,EMPTY);disc('mogu',i);if(rnd()<.12)sfx('nom',1,(i%W)/W)});
rule(PLANT,WATER,.006,(i,j)=>{ // 水やり
  if(G[i]>>>16&1)return;const u=G[i-W]&255;if(u===WATER)return;set(j,EMPTY);
  if(rnd()<.10&&growers.length<30&&u===EMPTY)sprout(i-W,rnd()<.6?'grass':'flower',.5)});
let lw=0,lwx=0,concN=0,boomN=0,fuseN=0,fuseT=0,fwN=0;

/* ---- うごき ---- */
function mv(i,j){const c=G[i],d=G[j];const P7=par?0x80000000:0;G[j]=((c&0x7fffffff)|P7)>>>0;G[i]=d?((d&0x7fffffff)|P7)>>>0:0;wake(i);wake(j);const q=chg[i];if(q|chg[j]){chg[i]=chg[j];chg[j]=q}}
function fall(i,c,id,maxv){ // 下へ。動いたら新しい場所、動かなければ -1
  let v=(c>>>24&31)+1;if(v>maxv)v=maxv;
  const n=1+(v>>2);let j=i;const de=DENS[id];
  for(let k=0;k<n;k++){const b=j+W,t=G[b]&255,kt=KIND[t];
    if(t===0||(kt===4&&KIND[id]!==4)){j=b;continue}
    if(kt===3&&DENS[t]<de&&t!==id&&j===i){ // 液体の中をしずむ
      if(rnd()<(t===SLIME||t===LAVA||t===MGLASS?.08:.55)){if(v>9){splash(b,v);stat.hitWater+=2}mv(i,b);G[b]=G[b]&0xe0ffffff|1<<24;return b}
      wake(i);return -2}
    break}
  if(j===i)return -1;
  mv(i,j);G[j]=(G[j]&0xe0ffffff|v<<24)>>>0;return j;
}
function splash(b,v){ // 水しぶき
  const x=b%W;const n=v>16?2:1;
  for(let q=0;q<n;q++){let k=b+ri(5)-2;if(KIND[G[k]&255]===3&&(G[k-W]&255)===EMPTY)launch(k,(rnd()-.5)*1.6,-.6-rnd()*v*.07)}
}
function skid(j,e,id,n){ // 斜面をすべりおりる
  for(let k=0;k<n;k++){const a=G[j+e]&255,b=G[j+W+e]&255;if(a!==0||(G[j+W]&255)===0)break;
    if(b===0){mv(j,j+W+e);j+=W+e}else break}
  return j}
function spill(i){ // 水の壁は横へふき出す
  const d=rnd()<.5?1:-1,n=1+ri(6);for(let q=0;q<2;q++){const e=q?-d:d;let j=i;for(let k=0;k<n;k++){const t=G[j+e]&255;if(t===0||KIND[t]===4)j+=e;else break}if(j!==i){mv(i,j);return j}}return -1}
function crumble(i,id){ // むき出しの面は、いっせいにくずれる
  const d=rnd()<.5?1:-1;for(let q=0;q<2;q++){const e=q?-d:d,a=G[i+e]&255,b=G[i+W+e]&255;
    if((a===0||KIND[a]===4)&&(b===0||KIND[b]===4)){let j=i+W+e;mv(i,j);j=skid(j,e,id,5);G[j]=(G[j]&0xe0ffffff|6<<24)>>>0;return j}}
  return -1}
function powder(i,c,id,maxv,slide){
  if(slide>.4&&!(c>>>24&31)&&(G[i-W]&255)!==0&&rnd()<.6){const q=crumble(i,id);if(q!==-1)return q}
  const r=fall(i,c,id,maxv);if(r!==-1)return r;
  const v=c>>>24&31;
  if(v>6)hit(id,G[i+W]&255,v*.25,i%W);
  if(slide>0&&(v>3||rnd()<slide)){
    const d=rnd()<.5?1:-1;
    for(let q=0;q<2;q++){const e=q?-d:d,a=G[i+e]&255,b=G[i+W+e]&255,ka=KIND[a],kb=KIND[b];
      if((a===0||ka===4||ka===3)&&(b===0||kb===4||(kb===3&&DENS[b]<DENS[id]&&rnd()<.5))){mv(i,i+W+e);let j=i+W+e;if(slide>.4&&b===0)j=skid(j,e,id,5);G[j]=(G[j]&0xe0ffffff|(v>4?v>>1:4)<<24)>>>0;return j}}
  }
  if(slide>0&&slide<1){ // まだすべれるなら起きておく
    for(let e=-1;e<2;e+=2)if((G[i+e]&255)===0&&(G[i+W+e]&255)===0){wake(i);break}}
  if(v){G[i]=(G[i]&0xe0ffffff)>>>0;wake(i)}
  return -1;
}
function liquid(i,c,id,maxv,disp,hot){
  const de=DENS[id];
  if(!hot&&id!==SLIME){const u=G[i-W]&255;
    if((c>>>24&31)<8&&KIND[u]===3&&KIND[G[i+W]&255]!==0&&rnd()<.8){const q=spill(i);if(q!==-1){G[q]=(G[q]&0xff80ffff|LIQA<<16)>>>0;return q}}
    if(u!==id&&(u===0||KIND[u]>2)&&(G[i+W]&255)===id){ // 水面を平らにする: 低いところへ一気に流れる
      const e=rnd()<.5?1:-1;let j=i+W;for(let k=0;k<34;k++){j+=e;const t=G[j]&255;if(t===0||KIND[t]===4||(KIND[t]===3&&DENS[t]<de)){if(k>0){mv(i,j);G[j]=(G[j]&0xff80ffff|LIQA<<16)>>>0;return j}break}if(t!==id)break}}}
  const r=fall(i,c,id,maxv);if(r>=0){if(!hot)G[r]=(G[r]&0xff80ffff|LIQA<<16)>>>0;return r}if(r===-2)return -1;
  const v=c>>>24&31;const t=G[i+W]&255;
  if(v>9){if(rnd()<.10&&(G[i-W]&255)===0&&!hot){hit(id,t,v*.25,i%W);if(launch(i,(rnd()-.5)*1.8,-.5-rnd()*v*.05))return -1}else hit(id,t,v*.25,i%W)}
  let a=G[i]>>>16&255,dir=hot?(rnd()<.5?1:-1):(a&128?1:-1),e=hot?1:a&63;
  for(let q=0;q<2;q++){const d=q?-dir:dir,sd=G[i+d]&255,b=G[i+W+d]&255,ks=KIND[sd],kb=KIND[b];
    if((sd===0||ks===4)&&(b===0||kb===4||(kb===3&&DENS[b]<de&&b!==id&&rnd()<.3))){mv(i,i+W+d);if(!hot){G[i+W+d]=(G[i+W+d]&0xff00ffff|(LIQA|(d>0?128:0))<<16)>>>0}return i+W+d}}
  if(e===0){const u=G[i-W]&255; if(KIND[u]===3&&((G[i+1]&255)===0||(G[i-1]&255)===0)){e=16;a=e|((G[i+1]&255)===0?128:0);dir=a&128?1:-1}
    else{if(v){G[i]=(G[i]&0xe0ffffff)>>>0;wake(i)}
      // 軽い液体は上へ
      const ku=KIND[u];if(ku===3&&DENS[u]>de&&rnd()<.4){mv(i,i-W);return i-W}
      return -1}}
  {const u=G[i-W]&255;if(KIND[u]===3&&DENS[u]>de&&u!==id&&rnd()<.5){mv(i,i-W);return i-W}}
  let j=i;
  for(let k=0;k<disp;k++){const n=j+dir,t2=G[n]&255;
    if(t2===0||KIND[t2]===4||(KIND[t2]===3&&t2!==id&&rnd()<.15)){j=n;const u=G[j+W]&255;if(u===0||KIND[u]===4)break;if(KIND[t2]===3)break}else break}
  if(j!==i){mv(i,j);if(!hot)G[j]=(G[j]&0xe000ffff|(dir>0?128:0)<<16|(e-1)<<16)>>>0;return j}
  if(!hot){const ne=e>2?e-3:0;G[i]=(G[i]&0xe000ffff|(dir>0?0:128)<<16|ne<<16)>>>0;wake(i)}
  return -1;
}
function gas(i,id,up,side){
  if(rnd()<up){const b=i-W,t=G[b]&255,kt=KIND[t];
    if(t===0||(kt===3&&t!==LAVA)||(kt===4&&DENS[t]>DENS[id]&&t!==FIRE)){mv(i,b);return b}
    const d=rnd()<.5?1:-1;const t2=G[b+d]&255;if(t2===0||KIND[t2]===3){mv(i,b+d);return b+d}
  }
  if(rnd()<side){const d=rnd()<.5?1:-1;let j=i;for(let k=0;k<2;k++){if((G[j+d]&255)===0)j+=d;else break}if(j!==i){mv(i,j);return j}}
  keep();return i;
}
/* ---- 火 ---- */
export function ignite(j,force,cls=0){
  const id=G[j]&255,f=FLAM[id];if(!f)return false;if(!force&&rnd()>f)return false;
  switch(id){
    case WOOD:case CHAR:if(!(G[j]>>>16&128)){G[j]=(G[j]|128<<16)>>>0;wake(j)}break;
    case GUN:if(!(G[j]>>>16&255)){G[j]=(G[j]&0xff00ffff|1<<16)>>>0;wake(j)}break;
    case HYDRO:set(j,FIRE,14+ri(10),200+ri(30));hyN++;hyI=j;break;
    case OIL:{const u=G[j-W]&255;if(rnd()<.78&&(u===0||u===FIRE)){set(j-W,FIRE,50+ri(50),ri(40));wake(j)}else set(j,FIRE,60+ri(60),ri(40));T[tOf(j)]+=3;oilT=tick;break}
    case FW:fwN++;{const h=G[j]>>>16&255;if(rnd()<.16&&cb.rocket(j%W,(j/W)|0,h)){set(j,EMPTY)}else set(j,FIRE,20+ri(20),[60,100,140,200][h&3])}break;
    case SLIME:set(j,rnd()<.5?STEAM:ASH,150);break;
    default:if(id===PLANT||id===FLOWER)burnP++;set(j,rnd()<.10&&id!==SEED?ASH:FIRE,45+ri(60),ri(40));if((G[j]&255)===ASH)disc('hai',j);if(burnP>40)disc('moe',j)}
  return true;
}
let hyA=0,hyN=0,hyI=0,oilT=-999,burnP=0;
export let lastOil=0;
function fire(i,c){
  let a=c>>>16&255;const sh=c>>>8&255;const ti=tOf(i);if(T[ti]<760)T[ti]+=(760-T[ti])*.02;
  for(let q=0;q<4;q++){const j=i+D4[q],t=G[j]&255;if(t===0||t===FIRE)continue;
    if(FLAM[t]>0){ignite(j,false);keep()}
    else if(t===WATER||t===SALTW||t===SNOW||t===ICE){
      if(t===WATER&&tick-oilT<4&&counts[OIL]>20&&rnd()<.3){ // 油火災に水
        for(let k=0;k<5;k++){const jj=i-W*(k+1)+ri(5)-2;if(jj>W&&(G[jj]&255)===0)set(jj,FIRE,40+ri(30),ri(40))}set(j,STEAM,200);tenN+=1;stat.sizzle+=2;if(rnd()<.2)spark(i,3);
        if(tenN>25){disc('tenpura',i);sfx('whoof',1,(i%W)/W);tenN=0}}
      else if(rnd()<.25){put(i,rnd()<.4?STEAM:SMOKE);if(rnd()<.10)set(j,STEAM,200);stat.sizzle+=.5;return}}
    else if(t===SALT&&rnd()<.25){for(let k=0;k<4;k++){const jj=i+D4[k];if((G[jj]&255)===0||(G[jj]&255)===FIRE)set(jj,FIRE,40+ri(30),60+ri(30))}if(rnd()<.03)set(j,EMPTY);disc('kiiro',i);return}
    else if(t===GOLD&&rnd()<.3){G[i]=(G[i]&0xffff00ff|(100+ri(30))<<8)>>>0;disc('midori',i)}
    else if(t===STAR&&rnd()<.3){G[i]=(G[i]&0xffff00ff|(140+ri(110))<<8)>>>0}
    else if(t===SOAP&&rnd()<.1){G[i]=(G[i]&0xffff00ff|(200+ri(30))<<8)>>>0}
  }
  a-=1+(rnd()<.5?1:0)+(sh>=180&&sh<200?1:0);
  if(a<=0){if(rnd()<.10)put(i,SMOKE);else set(i,EMPTY);return}
  G[i]=(G[i]&0xff00ffff|a<<16)>>>0;
  // 炎は上へ、ゆれながら
  const bl=G[i+W]&255;
  if(bl===OIL){const z=rnd();if(z<.16){const u=i-W;if((G[u]&255)===0)set(u,FIRE,22+ri(34),ri(40))}else if(z<.24){const u=i+(rnd()<.5?1:-1);if((G[u]&255)===0&&(G[u+W]&255)===OIL)set(u,FIRE,50+ri(40),ri(40))}else if(z<.27&&(G[i-W]&255)===0)mv(i,i-W);keep();return}
  if(rnd()<(FLAM[bl]>0?.3:.62)){const d=ri(3)-1,b=i-W+d,t=G[b]&255;if(t===0||t===SMOKE){mv(i,b);return}}
  keep();
}
function burning(i,id,c){ // 木や炭がじっくり燃える
  const ti=tOf(i);const tg=id===CHAR?820:680;if(T[ti]<tg)T[ti]+=(tg-T[ti])*.012;wake(i);
  const q=ri(4),j=i+D4[q],t=G[j]&255;
  if(t===0){if(rnd()<(id===CHAR?.03:.12))set(j,FIRE,25+ri(40),ri(40))}
  else if(t===WATER||t===SALTW||t===SNOW){if(rnd()<.2){G[i]=mk(id===WOOD&&rnd()<.6?CHAR:id);put(j,STEAM);stat.sizzle++;wake(i);if((G[i]&255)===CHAR)disc('sumi',i)}return}
  else if(FLAM[t]>0)ignite(j,false);
  if(rnd()<.004)spark(i,1);
  if(rnd()<(id===CHAR?.0016:.0042)){
    if(id===WOOD&&rnd()<.5){set(i,CHAR);disc('sumi',i)}else{const as=rnd()<.5;set(i,as?ASH:EMPTY);if(as)disc('hai',i)}}
}
const spark=(i,n)=>cb.spark(i%W,(i/W)|0,n);
let tenN=0;

/* ---- ばくはつ ---- */
let expl=0;
export function explode(cx,cy,r){
  r=Math.min(r,48);expl++;const r2=r*r,iron=counts[IRON]+counts[GOLD]>0;let dia=0,star=0,gl=0;
  const x0=Math.max(1,cx-r|0),x1=Math.min(W-2,cx+r|0),y0=Math.max(1,cy-r|0),y1=Math.min(H-2,cy+r|0);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const dx=x-cx,dy=y-cy,d2=dx*dx+dy*dy;if(d2>r2)continue;const i=y*W+x,id=G[i]&255;if(id===0||id===WALL)continue;
    const dd=Math.sqrt(d2)+.01,d=dd/r;
    if(id===GOLD||id===DIAMOND||id===OBSID||id===TITLE)continue;
    if(iron&&d>.12){let bl=0;for(let q=1;q<6;q++){const t=G[((cy+dy*q/6)|0)*W+((cx+dx*q/6)|0)]&255;if(t===IRON||t===GOLD){bl=1;break}}if(bl&&!(r>30&&rnd()<.15))continue}
    if(id===IRON&&!(d<.5&&r>16&&rnd()<.6))continue;
    if(id===WOOD&&d>.7){if(rnd()<.3)ignite(i,true);continue}
    if(KIND[id]===4){if(id===HYDRO)ignite(i,true);else if(d<.8)set(i,EMPTY);continue}
    if(id===GUN){if(d<.8)set(i,rnd()<.4?FIRE:EMPTY,30+ri(40),ri(40));else ignite(i,true);continue}
    if(id===FW){ignite(i,true);continue}
    if(id===STAR&&r>12){star++;if(d<.6){set(i,EMPTY);continue}}
    if(id===CHAR&&r>13&&d<.75&&rnd()<.4){G[i]=mk(DIAMOND);dia=i}
    if(id===GLASS){G[i]=mk(GDUST);gl=i}
    if(FLAM[id]>0&&rnd()<.35){ignite(i,true);if((G[i]&255)===FIRE)continue}
    const f=(1-d)*Math.sqrt(r)*.85+.5+rnd()*.8;
    launch(i,dx/dd*f+(rnd()-.5)*.6,dy/dd*f-.7-rnd()*.9);
  }
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const dx=x-cx,dy=y-cy,d2=dx*dx+dy*dy;if(d2>r2*.36)continue;const i=y*W+x;if((G[i]&255)===0&&rnd()<.5)set(i,FIRE,16+ri(34),ri(40))}
  const cr=(r*.6/4)|0,tx=cx>>2,ty=cy>>2;for(let y=-cr;y<=cr;y++)for(let x=-cr;x<=cr;x++){const a=tx+x,b=ty+y;if(a>=0&&b>=0&&a<CW&&b<CH)T[b*CW+a]=Math.max(T[b*CW+a],600)}
  cb.wave(cx,cy,r);cb.shake(r*.35);cb.flash(Math.min(1,r*.026),cx,cy);cb.spark(cx,cy,(r*1.6)|0,1);cb.blast(cx,cy,r);sfx('boom',r/48,cx/W);
  const ci=(cy|0)*W+(cx|0);if(r>9)disc('bakuhatsu',ci);if(dia)disc('daiya',dia);if(gl)disc('parin',gl),sfx('shatter',1,cx/W);
  if(star>14){cb.bh(cx,cy)}
}
function gunBlow(i){
  const x=i%W,y=(i/W)|0;let n=0,sx=0,sy=0;
  for(let b=-8;b<=8;b++){const yy=y+b;if(yy<1||yy>=H-1)continue;for(let a=-8;a<=8;a++){const xx=x+a;if(xx<1||xx>=W-1)continue;if((G[yy*W+xx]&255)===GUN){n++;sx+=xx;sy+=yy}}}
  if(n>=112){if(expl<2){explode((sx/n)|0,(sy/n)|0,7+Math.sqrt(n)*1.75)}else{G[i]=(G[i]&0xff00ffff|4<<16)>>>0;wake(i)}}
  else{set(i,FIRE,16+ri(18),ri(40));spark(i,rnd()<.4?2:1);if(rnd()<.3)sfx('fizz',.5,x/W);fuseN++;if(fuseN>45)disc('douka',i)}
}
/* ---- 電気 ---- */
const live=[];
export function charge(i,e){if(!COND[G[i]&255]||chg[i])return;chg[i]=12;live.push(i,e)}
function stepCharge(){
  const L=live.length;if(!L)return;const keep=[];
  for(let k=0;k<L;k+=2){const i=live[k],e=live[k+1];const q=chg[i];
    if(q===12&&e>0){const id0=G[i]&255;
      for(let d=0;d<4;d++){const j=i+D4[d],t=G[j]&255;if(COND[t]){if(!chg[j]&&keep.length<9000){chg[j]=13;keep.push(j,e-(t===IRON||t===GOLD?.25:1.1))}}
        else if(t===DIAMOND&&rnd()<.2){set(j,STAR);disc('hoshi',j)}else if(t===WET&&rnd()<.02){put(j,SLIME);disc('slime',j);if(rnd()<.05)sfx('boing',1,(j%W)/W)}else if(FLAM[t]>0&&t!==SLIME&&rnd()<.4)ignite(j,true)}
      if((id0===WATER||id0===SALTW)&&rnd()<.035){put(i,HYDRO);sui++;if(sui>12)disc('suiso',i)}}
    if(q>1){chg[i]=q-1;keep.push(i,q===13?e:q===12?0:0)}else chg[i]=0;
    wake(i)}
  live.length=0;for(const v of keep)live.push(v);
}
let sui=0;
export function bolt(x,y0){ // かみなり
  x=Math.max(3,Math.min(W-4,x|0));y0=Math.max(1,y0|0);let px=x,py=y0;const pts=[[px,py]];let i=py*W+px,g=0;
  while(py<H-2&&g++<900){py++;if(rnd()<.55)px+=ri(3)-1;if(rnd()<.05)px+=ri(7)-3;px=Math.max(2,Math.min(W-3,px));i=py*W+px;const t=G[i]&255;if(g%5===0)pts.push([px,py]);
    if(t!==0&&KIND[t]!==4)break;if(t===HYDRO)ignite(i,true)}
  pts.push([px,py]);cb.bolt(pts);cb.flash(.7,px,py);cb.shake(5);sfx('thunder',1,px/W);
  T[tOf(i)]+=160;const t0=G[i]&255;let sl=0;
  if(t0===SAND||t0===WET){ // 砂の中をかけぬける
    for(let b=0;b<4;b++){let x2=px,y2=py;const len=10+ri(16);for(let q=0;q<len;q++){y2++;x2+=ri(3)-1+(b-1.5>0?.3:-.3)*(rnd()<.5?1:0)|0;for(let k=0;k<(q<len*.6?3:2);k++){const j=y2*W+x2+k;if(j>=N||j<0)break;const t=G[j]&255;
      if(t===SAND){set(j,GLASS);disc('fulgu',i)}else if(t===WET&&rnd()<.85){put(j,SLIME);sl++}else if(t===WATER||t===IRON)charge(j,60)}}}
    if(sl){for(let yy=-4;yy<=4;yy++)for(let xx=-5;xx<=5;xx++){const j=i+yy*W+xx;if(j>0&&j<N&&(G[j]&255)===WET&&xx*xx+yy*yy<26)put(j,SLIME)}disc('slime',i);sfx('boing',1,px/W)}}
  for(let yy=-5;yy<=5;yy++)for(let xx=-5;xx<=5;xx++){if(xx*xx+yy*yy>26)continue;const X=px+xx,Y=py+yy;if(X<1||Y<1||X>=W-1||Y>=H-1)continue;const j=Y*W+X,t=G[j]&255;
    if(t===DIAMOND){set(j,STAR);disc('hoshi',j);if(rnd()<.3)spark(j,2)}else if(t===GUN||t===OIL||t===HYDRO||t===FW||t===WOOD||t===PLANT||t===FLOWER||t===CHAR){if(rnd()<.6)ignite(j,true)}
    else if(COND[t]&&xx*xx+yy*yy<8)charge(j,t===IRON||t===GOLD?140:46)}
  cb.spark(px,py,14,1);cb.agentCharge(px,py);
}
/* ---- 植物 ---- */
export const growers=[];
/* ---- 鉄と金は、形を保ったまま落ちる ---- */
export const holds=[]; // 描いている指。ふれている鉄は落ちない
let seen=null,stamp=0;
const metal=t=>t===IRON||t===GOLD;
function metalFall(){
  if(!seen||seen.length!==N){seen=new Int32Array(N);stamp=0}
  const base=stamp;
  for(let s=N-W-1;s>W;s--){
    if(!metal(G[s]&255)||seen[s]>base)continue;
    const id=++stamp,cells=[s];seen[s]=id;let v=0,held=false;
    for(let h=0;h<cells.length;h++){const i=cells[h],x=i%W,y=(i/W)|0;v=Math.max(v,G[i]>>>24&31);
      for(const q of holds)if((x-q.x)**2+(y-q.y)**2<q.r*q.r)held=true;
      for(const d of [-1,1,-W,W,-W-1,-W+1,W-1,W+1]){const j=i+d;if(metal(G[j]&255)&&!(seen[j]>base)){seen[j]=id;cells.push(j)}}}
    if(held){for(const i of cells)G[i]=(G[i]&0xe0ffffff)>>>0;continue}
    cells.sort((a,b)=>b-a);
    const nv=Math.min(10,v+1);let moved=0,wet=false;
    for(let step=0,n=1+(nv>>2);step<n;step++){
      let ok=true;
      for(const i of cells){const b=i+W,t=G[b]&255;if(t===0||KIND[t]===4||seen[b]===id)continue;
        if(KIND[t]===3){wet=true;continue}ok=false;break}
      if(!ok||(wet&&(step>0||tick&1)))break;
      for(let k=0;k<cells.length;k++){const i=cells[k],b=i+W,c=G[b];G[b]=G[i];G[i]=c;const q=chg[b];chg[b]=chg[i];chg[i]=q;seen[b]=id;seen[i]=0;cells[k]=b;wake(i);wake(b)}
      moved++;
    }
    let free=true;for(const i of cells){const t=G[i+W]&255;if(!(t===0||KIND[t]===4||KIND[t]===3||seen[i+W]===id)){free=false;break}}
    if(!free&&v>3){const a=Math.min(1,cells.length/160+v/20);sfx('clank',a,(cells[0]%W)/W);if(cells.length>60&&v>6)cb.shake(Math.min(5,cells.length/80))}
    const keepV=free?(wet?Math.min(nv,3):nv):0;
    for(const i of cells){G[i]=(G[i]&0xe0ffffff|keepV<<24)>>>0;if(free)wake(i)}
  }
  if(stamp>2e9){seen.fill(0);stamp=0}
}
function sprout(i,sp,sc=1,uw=0){
  const x=i%W,y=(i/W)|0;const g={x:x+.5,y:y+.5,sp,a:-Math.PI/2+(rnd()-.5)*.3,e:0,th:1,h:ri(256),n:0,uw,wob:rnd()*6};
  if(sp==='grass'){g.e=5+ri(8);g.a+=(rnd()-.5)*.9}
  else if(sp==='flower')g.e=((20+ri(40))*sc)|0;
  else if(sp==='tree'||sp==='sakura'){g.e=42+ri(30);g.th=5;g.dep=0}
  else if(sp==='weed')g.e=16+ri(34);
  growers.push(g);
}
const soft=t=>t===0||KIND[t]===4||t===WATER||t===SALTW||t===SNOW;
function stepGrow(){
  for(let k=growers.length-1;k>=0;k--){const g=growers[k];g.n++;
    if(g.sp==='bloom'){ // 花びらが開く
      if(g.n%5)continue;const r=g.n/5;for(let y=-r|0;y<=r;y++)for(let x=-r|0;x<=r;x++){const d=Math.sqrt(x*x+y*y);const pr=g.e*(.62+.38*Math.cos(g.pt*Math.atan2(y,x)+g.wob));if(d>r||d>pr)continue;const i=((g.y+y)|0)*W+((g.x+x)|0);if(i<W||i>=N-W)continue;const t=G[i]&255;if(soft(t)||t===PLANT)set(i,FLOWER,d<g.e*.33?g.h2:(g.h+(d*3|0))&255,d<g.e*.33?230:ri(120))}
      if(r>=g.e){growers.splice(k,1);disc('hana',((g.y|0)*W+(g.x|0)))}continue}
    if(g.sp==='leaf'){if(g.n%2)continue;const r=g.n/2;for(let q=0;q<r*7;q++){const a=rnd()*6.283,d=Math.sqrt(rnd())*r;const i=((g.y+Math.sin(a)*d*.8)|0)*W+((g.x+Math.cos(a)*d)|0);if(i<W||i>=N-W)continue;if((G[i]&255)===0){if(g.sak)set(i,FLOWER,(232+ri(8)),150+ri(100));else if(g.fr&&rnd()<.025){for(const o of [0,1,W,W+1])if((G[i+o]&255)===0||(G[i+o]&255)===PLANT)set(i+o,FLOWER,250,20)}else set(i,PLANT)}}
      if(r>=g.e)growers.splice(k,1);continue}
    if(g.n%(g.uw?3:2))continue;
    const wig=g.sp==='weed'?Math.sin(g.n*.09+g.wob)*.16:(rnd()-.5)*.34;g.a+=wig;
    const upw=-Math.PI/2;g.a+=(upw-g.a)*(g.dep?.02:.10);
    let nx=g.x+Math.cos(g.a),ny=g.y+Math.sin(g.a);const i=(ny|0)*W+(nx|0),t=G[i]&255;
    if(ny<3||nx<2||nx>W-3||!(soft(t)||t===PLANT||t===FLOWER||(g.th>1&&t===WOOD))){g.a+=(rnd()-.5)*2;g.e-=1.5;if(g.e<=0){if(g.sp==='flower')bloom(g);growers.splice(k,1)}continue}
    if(g.uw&&t!==WATER&&t!==SALTW&&t!==PLANT){growers.splice(k,1);continue}
    g.x=nx;g.y=ny;g.e--;
    if(g.sp==='tree'||g.sp==='sakura'){const w=g.th;for(let q=0;q<w;q++){const j=i+((q+1)>>1)*(q&1?1:-1);const u=G[j]&255;if(soft(u)||u===PLANT)set(j,WOOD)}
      if(g.dep===0&&g.e<10&&g.th>2)g.th=3;
      if(g.n>18&&rnd()<(g.dep?.06:.12)&&g.dep<3&&growers.length<60){const s=rnd()<.5?1:-1;growers.push({...g,a:g.a+s*(.55+rnd()*.5),e:11+ri(15)-g.dep*3,th:Math.max(1,g.th-1),dep:g.dep+1,n:0,wob:rnd()*6})}
      if(g.dep>0&&rnd()<.1)leaf(g,3);
      if(g.e<=0){leaf(g,7+ri(6));growers.splice(k,1);if(g.dep===0){disc(g.sp==='sakura'?'sakura':'ki',i);if(g.sp==='sakura')disc('ki',i)}}
    }else{set(i,PLANT,g.uw?1:0);
      if(g.sp==='flower'&&g.n>10&&g.n%14===0){const s=rnd()<.5?1:-1;for(let q=1;q<4+ri(3);q++){for(let v=0;v<(q<4?2:1);v++){const j=i+s*q-W*((q>>1)+v);if(j>W&&soft(G[j]&255))set(j,PLANT)}}}
      if(g.sp==='weed'&&g.n%12===0){const s=g.n%24?1:-1;for(let q=1;q<3+ri(3);q++){const j=i+s*q-W*(q>>1);const u=G[j]&255;if(u===WATER||u===SALTW)set(j,PLANT,1)}}
      if(g.e<=0){if(g.sp==='flower')bloom(g);growers.splice(k,1)}}
  }
}
function leaf(g,r){growers.push({sp:'leaf',x:g.x,y:g.y,e:r,n:0,sak:g.sp==='sakura',fr:g.fr})}
function bloom(g){growers.push({sp:'bloom',x:g.x,y:g.y,e:5+ri(5),n:0,h:g.h,h2:rnd()<.7?38:ri(256),pt:4+ri(5),wob:rnd()*6})}
let pity=0;
function seedy(i,c){
  const r=powder(i,c,SEED,24,.6);if(r!==-1)return;
  const b=G[i+W]&255;if(!(b===SAND||b===WET||b===ASH||b===RUST))return;
  let wet=b===WET?1:0,uw=0;for(let q=0;q<8;q++){const t=G[i+D8[q]]&255;if(t===WATER||t===SALTW){wet=1;if(q===0)uw=1}else if(t===WET)wet=1}
  if(!wet)return;const uid=G[i-W]&255;if(uid!==0&&uid!==WATER&&uid!==SALTW&&KIND[uid]!==4){return}
  wake(i);if(rnd()>.012||growers.length>34)return;
  // 近くに大きな植物があれば、たまに草
  const tr=tempAt(i%W,(i/W)|0);if(tr>70||tr<-1)return;
  let sp;if(uw)sp='weed';else{const z=rnd();pity++;sp=z<.08||pity>16?'sakura':z<.32?'tree':z<.80?'flower':'grass';if(sp==='sakura')pity=0}
  if(sp==='tree'||sp==='sakura'){let near=0;for(const g of growers)if(g.dep===0&&Math.abs(g.x-i%W)<14)near=1;const x=i%W;for(let q=-9;q<10;q++){const X=x+q;if(X>0&&X<W&&(G[i-W*4+q]&255)===WOOD)near=1}if(near||((i/W)|0)<50)sp='flower'}
  if(uw)for(let q=-4;q<5;q++)if((G[i-W+q]&255)===PLANT)return;
  set(i,sp==='tree'||sp==='sakura'?WOOD:PLANT,uw);sprout(i-W,sp,1,uw);growers[growers.length-1].fr=rnd()<.4;disc(uw?'mizukusa':'me',i);sfx('sprout',1,(i%W)/W);
}
/* ---- 1マスぶん ---- */
function cell(i,c,ti){
  const id=c&255;
  if(HAS[id]){const b=id<<6;for(let q=0;q<4;q++){const j=i+D4[q],k=RT[b|(G[j]&63)];if(k){if(rnd()<RP[k]){RF[k](i,j);if((G[i]&255)!==id)return;c=G[i]}else keep()}}}
  const t=T[ti];
  switch(id){
    case SAND:if(t>760&&rnd()<.02){set(i,MGLASS,255);disc('glass',i);return}powder(i,c,id,31,1);return;
    case WET:if(t>95&&rnd()<.02){set(i,SAND);if((G[i-W]&255)===0&&rnd()<.4)set(i-W,STEAM,200);return}powder(i,c,id,31,.035);return;
    case WATER:case SALTW:
      if(t>98&&rnd()<Math.min(.028,(t-95)*.0009)){T[ti]-=26;stat.boil++;if(t>330)for(let q=0;q<4;q++)if((G[i+D4[q]]&255)===IRON){disc('yakiire',i);stat.sizzle+=2;break}if(id===SALTW&&rnd()<.35){set(i,SALT);disc('kessho',i)}else{set(i,STEAM,200);disc('yuge',i)}return}
      if(t<-2&&id===WATER){keep();let n=0;for(let q=0;q<4;q++)if((G[i+D4[q]]&255)===ICE)n++;if(n&&rnd()<.018*n){set(i,ICE);T[ti]+=1.2;frz++;if(frz>30)disc('kooru',i);return}}
      liquid(i,c,id,28,7,0);return;
    case OIL:if(t>420&&rnd()<.02){ignite(i,true);return}liquid(i,c,id,24,4,0);return;
    case SOAP:liquid(i,c,id,26,5,0);return;
    case ACID:liquid(i,c,id,28,6,0);return;
    case SLIME:if(t>140&&rnd()<.02){set(i,STEAM,200);return}if(rnd()<.35)liquid(i,c,id,20,1,0);else keep();return;
    case LAVA:{
      let a=c>>>16&255;if(a>120&&(G[i+1]&255)===LAVA&&(G[i-1]&255)===LAVA&&(G[i+W]&255)===LAVA&&(G[i-W]&255)===LAVA){keep();if(t<1120&&rnd()<.25)T[ti]+=(1120-t)*.10;return}if(t<1120)T[ti]+=(1120-t)*.03*(a/255);
      const j=i+D4[ri(4)],u=G[j]&255;
      if(FLAM[u]>0)ignite(j,rnd()<.4);else if(u===0){if(rnd()<.10)a--;if(rnd()<.0015&&j<i)spark(i,1)}else if(KIND[u]!==3&&rnd()<.035)a--;else if(u===LAVA){const oa=G[j]>>>16&255;if(oa>a+2&&rnd()<.3){a++;G[j]=(G[j]&0xff00ffff|(oa-1)<<16)>>>0}}
      if(a<50){set(i,STONE);return}
      G[i]=(G[i]&0xff00ffff|a<<16)>>>0;keep();if(rnd()<.2+a*.0016)liquid(i,G[i],id,14,2,1);return}
    case MIRON:if(t<700&&rnd()<.03){set(i,IRON);return}T[ti]+=(900-t)*.004;keep();if(rnd()<.6)liquid(i,c,id,16,2,1);return;
    case MGLASS:if(t<520&&rnd()<.03){set(i,GLASS);return}T[ti]+=(560-t)*.004;keep();if(rnd()<.3)liquid(i,c,id,12,1,1);return;
    case FIRE:fire(i,c);return;
    case SEED:if(t>260&&rnd()<.02){ignite(i,true);return}seedy(i,c);return;
    case GUN:{const a=c>>>16&255;if(a){keep();G[i]=(G[i]&0xff00ffff|(a+1)<<16)>>>0;
        if(a===2)for(let q=0;q<8;q++){const j=i+D8[q];if((G[j]&255)===GUN&&!(G[j]>>>16&255)&&rnd()<.75){G[j]=(G[j]&0xff00ffff|1<<16)>>>0;wake(j)}}
        if(a>=5)gunBlow(i);return}
      if(t>300&&rnd()<.03)ignite(i,true);powder(i,c,id,31,1);return}
    case WETGUN:if(t>62&&rnd()<.006){if(rnd()<.6){put(i,ACID);disc('san',i)}else set(i,SMOKE,90);return}powder(i,c,id,31,.15);return;
    case ICE:{if(t>-14)T[ti]+=(-16-t)*.0028;if(t>1&&rnd()<.0006*t){put(i,WATER);T[ti]-=2.2;mlt++;if(mlt>40)disc('toke',i);return}
      const b=G[i-W]&255;if((b===WATER||b===SALTW)&&rnd()<.35){mv(i,i-W);return}
      powder(i,c,id,31,.22);return}
    case SNOW:{if(t>-4)T[ti]+=(-6-t)*.0022;if((t>23&&rnd()<.0016*(t-22))||rnd()<.000012){if(rnd()<.5)put(i,WATER);else set(i,EMPTY);T[ti]-=1.5;return}
      const b=G[i+W]&255;if((b===WATER||b===SALTW)&&t>0&&rnd()<.02){put(i,WATER);cool(i,2);return}
      if(b===0){keep();if(rnd()<.8){const d=rnd()<.3?ri(3)-1:0;let j=i+W+d;if((G[j]&255)===0){if((G[j+W]&255)===0&&(c>>>8&1))j+=W;mv(i,j)}}return}
      const u=G[i-W]&255;if(u===WATER&&rnd()<.3){mv(i,i-W);return}
      powder(i,c,id,5,.25);return}
    case STONE:case CONC:case OBSID:powder(i,c,id,31,.02);return;
    case GLASS:if(t>900&&rnd()<.01){set(i,MGLASS,255);return}if((c>>>24&31)>22){const r=powder(i,c,id,31,0);if(r===-1&&rnd()<.4)set(i,GDUST);return}powder(i,c,id,31,0);return;
    case DIAMOND:powder(i,c,id,31,.7);return;
    case GDUST:if(t>800&&rnd()<.01){set(i,MGLASS,255);return}powder(i,c,id,31,1);return;
    case RUST:if(t>950&&rnd()<.01){set(i,MIRON,255);return}powder(i,c,id,31,1);return;
    case SALT:powder(i,c,id,31,1);return;
    case FW:if(t>330&&rnd()<.03){ignite(i,true);return}powder(i,c,id,31,1);return;
    case CHAR:if(c>>>16&128)burning(i,id,c);else if(t>520&&rnd()<.002)ignite(i,true);if((G[i]&255)===CHAR)powder(i,G[i],id,28,.5);return;
    case ASH:powder(i,c,id,10,.8);return;
    case WOOD:if(c>>>16&128){burning(i,id,c);return}if(t>430&&rnd()<.004)ignite(i,true);return;
    case PLANT:case FLOWER:if(t>210&&rnd()<.015){ignite(i,true);return}
      if(id===PLANT&&(c>>>16&1)&&t<200){const u=G[i-W]&255}return;
    case IRON:if(t>1000&&rnd()<.0015){set(i,MIRON,255);disc('tetsu',i);return}return;
    case STEAM:{let a=c>>>16&255;const y=(i/W)|0;
      if(t<96&&rnd()<.5)a--;if(a<=0||(t<4&&rnd()<.03)){put(i,rnd()<.8?WATER:EMPTY);return}
      G[i]=(G[i]&0xff00ffff|a<<16)>>>0;
      if(y<H*.17&&t<92&&rnd()<.03){set(i,CLOUD);if(counts[CLOUD]>60)disc('kumo',i);return}
      gas(i,id,.85,.5);return}
    case CLOUD:{const y=(i/W)|0;
      if(t>140&&rnd()<.02){set(i,STEAM,200);return}
      const n=counts[CLOUD];
      if(n<30&&rnd()<.002){set(i,EMPTY);return}
      if((rain>0&&rnd()<.0022)||rnd()<.00008){const b=G[i+W]&255;if(b===0||b===CLOUD){if(cold){set(i,SNOW);snw++;if(snw>30)disc('yuki',i)}else{put(i,WATER);rn++;if(rn>40)disc('ame',i)}return}}
      if(rnd()<.10){const lim=2+((Math.sin((i%W)*.09+tick*.0007)+Math.sin((i%W)*.041-tick*.0004)*1.4+2.4)*H*.022);const up=y>lim;if(rnd()<.7){const j=up?i-W:i+W;if((G[j]&255)===0&&(up||y<lim-1)){mv(i,j);return}}
        const d=rnd()<.5+wind*.35?1:-1;if((G[i+d]&255)===0){mv(i,i+d);return}}
      keep();return}
    case SMOKE:{let a=c>>>16&255;if(rnd()<.6)a--;if(a<=0){set(i,EMPTY);return}G[i]=(G[i]&0xff00ffff|a<<16)>>>0;gas(i,id,.7,.5);return}
    case HYDRO:if(t>420){ignite(i,true);return}gas(i,id,.95,.5);return;
    case STAR:{keep();const b=G[i+W]&255;
      if(rnd()<.0012){spark(i,1);if(rnd()<.05)stat.chimes.push([(i%W)/W,STAR,3])}
      if(b===0||KIND[b]===4){if(rnd()<.35){const j=i+W+ri(3)-1;const u=G[j]&255;if(u===0)mv(i,j)}return}
      if(rnd()<.004&&(G[i-W]&255)===0){launch(i,(rnd()-.5)*.5,-.5-rnd()*1.1);return}
      powder(i,c,id,4,.7);return}
  }
}
let frz=0,mlt=0,snw=0,rn=0;
export let rain=0,cold=false,rainbow=0,wind=0;let rainTot=0,stormT=0;

export function step(){
  tick++;par^=1;const t=act;act=nxt;nxt=t;nxt.fill(0);expl=0;
  if(fuseT++>90){fuseT=0;fuseN=0;concN=0;sui=0;tenN=0;burnP=0}
  const lr=tick&1;
  for(let y=H-2;y>0;y--){const cy=(y>>4)*CX,row=y*W,tr=(y>>2)*CW;
    for(let k=0;k<CX;k++){const cx=lr?k:CX-1-k;if(!act[cy+cx])continue;
      cc=cy+cx;let a=cx<<4,b=a+15;if(a<1)a=1;if(b>W-2)b=W-2;
      if(lr)for(let i=row+a;i<=row+b;i++){const c=G[i];if(c===0)continue;const id=c&255;if(id===0)continue;if((c>>>31)===par){nxt[cy+cx]=1;continue}G[i]=(c^0x80000000)>>>0;cell(i,G[i],tr+(i-row>>2))}
      else for(let i=row+b;i>=row+a;i--){const c=G[i];if(c===0)continue;const id=c&255;if(id===0)continue;if((c>>>31)===par){nxt[cy+cx]=1;continue}G[i]=(c^0x80000000)>>>0;cell(i,G[i],tr+(i-row>>2))}
    }}
  // ようがんと水がいちどに大量にふれた
  if(lw>16&&rnd()<.25){explode(lwx%W,(lwx/W)|0,13+Math.min(16,lw*.45));disc('suijouki',lwx)}lw=0;
  hyA=hyA*.85+hyN;if(hyA>9){hyN=hyA;hyA=0;sfx('pop',Math.min(1,hyN/30),(hyI%W)/W);cb.wave(hyI%W,(hyI/W)|0,8+Math.min(16,hyN*.4));disc('pon',hyI);for(let k=0;k<hyN*.15;k++)spawnP(WATER,hyI%W,(hyI/W)|0,(rnd()-.5)*2,-rnd()*1.5,LIQA)}hyN=0;
  stepP();stepCharge();stepGrow();metalFall();heat();
  if(tick%15===0)census();
}
function heat(){
  const w=CW,h=CH;
  for(let y=0;y<h;y++){const r=y*w,u=y>0?r-w:r,d=y<h-1?r+w:r;
    for(let x=0;x<w;x++){const i=r+x,l=x>0?i-1:i,ri2=x<w-1?i+1:i,t=T[i];
      const b=T[d+x];const up=b>t?.30:.12; // 熱は上へ
      let n=t+(b-t)*up*.5+(T[u+x]-t)*.06+(T[l]-t)*.10+(T[ri2]-t)*.10;
      n+=(AMB-n)*.0045;T2[i]=n;
      if(n>38||n<9){nxt[(y>>2)*CX+(x>>2)]=1}
    }}
  const q=T;T=T2;T2=q;
}
export const info={slx:0,sly:0,hot:0,hotx:0,hoty:0,boilW:0,weedInWater:0,burn:0,fl:0,flx:0,fly:0};
function census(){
  counts.fill(0);let sx=0,sy=0,hx=0,hy=0,hot=0,wd=0,wx=0,bn=0,fl=0,fi=0,cT=0,cN=0;
  for(let y=1;y<H-1;y++){const r=y*W,tr=(y>>2)*CW;for(let x=1;x<W-1;x++){const c=G[r+x];if(!c)continue;const id=c&255;counts[id]++;
    if(id===SLIME){sx+=x;sy+=y}else if(id===WATER){const t=T[tr+(x>>2)];if(t>34&&t<75){hot++;hx+=x;hy+=y}}
    else if(id===PLANT){if(c>>>16&1){wd++;wx=r+x}}else if((id===WOOD)&&(c>>>16&128))bn++;
    else if(id===FLOWER){fl++;if(rnd()<1/fl)fi=r+x}
    else if(id===CLOUD){cT+=T[tr+(x>>2)];cN++}}}
  const n=counts[SLIME];info.slx=n?sx/n:0;info.sly=n?sy/n:0;info.hot=hot;if(hot){info.hotx=hx/hot;info.hoty=hy/hot}info.weed=wd;info.weedI=wx;info.burn=bn;info.fl=fl;info.fli=fi;
  if(hot>700)disc('onsen',((info.hoty|0)*W+(info.hotx|0)));
  if(counts[OIL]>60&&counts[WATER]>200&&counts[FIRE]>50&&tick-oilT<30){aS++;if(aS>5)disc('aburaumi',oilPos())}else aS=0;
  // 天気
  const cl=counts[CLOUD],k=W*H/104000;cold=cN>0&&cT/cN<11;wind=Math.sin(tick*.0009);
  if(rain>0){rain--;rainTot++;if(cl<120*k){rain=0}if(cl===0||rain===0){if(rainTot>14&&!cold){rainbow=1}rainTot=0}}
  else if(cl>430*k&&rnd()<.12)rain=60;
  if(cl>850*k&&!cold){stormT++;if(stormT>10&&rnd()<.10){stormT=0;const x=8+ri(W-16);let y=2;for(let q=0;q<H*.3;q++)if((G[q*W+x]&255)===CLOUD)y=q;bolt(x,y);disc('kaminari',(y+20)*W+x);rain=Math.max(rain,50)}}
  if(rainbow>0){rainbow+=1;if(rainbow===6)disc('niji',((H*.3)|0)*W+(W>>1));if(rainbow>70)rainbow=0}
}
let aS=0;function oilPos(){for(let q=0;q<4000;q++){const i=ri(N);if((G[i]&255)===FIRE)return i}return N>>1}

/* ---- 指 ---- */
const DEN={SAND:.32,WATER:.5,FIRE:.3,SEED:.012,ICE:.3,OIL:.45,GUN:.32,LAVA:.4,CHAR:.3,ASH:.28,SNOW:.12,SOAP:.4,ACID:.4,SALT:.26,FW:.10,SLIME:.4,STAR:.05};
export function paint(key,x,y,r){
  x|=0;y|=0;const er=key==='ERASE',id=M[key],p=er?1:key==='IRON'?1:DEN[key]||.3;if(er)r*=1.5;if(key==='IRON')r=Math.max(2,r*.42);
  const r2=r*r,R=Math.ceil(r);let n=0;
  for(let b=-R;b<=R;b++)for(let a=-R;a<=R;a++){if(a*a+b*b>r2)continue;const X=x+a,Y=y+b;if(X<1||Y<1||X>=W-1||Y>=H-1)continue;const i=Y*W+X,t=G[i]&255;
    if(er){if(t){set(i,EMPTY);n++}T[tOf(i)]+=(AMB-T[tOf(i)])*.05;continue}
    if(key==='FIRE'){if(FLAM[t]>0&&rnd()<.12)ignite(i,true);if(t===WATER||t===SALTW||t===ICE||t===SNOW)T[tOf(i)]+=.35}
    if(key==='FIRE'&&t===0&&rnd()<.012){spawnP(FIRE,X,Y,(rnd()-.5)*.5,.4,60+ri(30));P.c[P.n-1]&=0xffff1fff;continue}
    if(rnd()>p)continue;
    if(key==='IRON'){if(t!==IRON&&t!==GOLD){set(i,IRON);n++}continue}
    if(t===0||(KIND[t]===4&&t!==id)){put(i,id);if(KIND[id]!==4)G[i]=(G[i]|6<<24)>>>0;n++}
    else if(KIND[id]===3&&KIND[t]===3&&t!==id&&rnd()<.15){put(i,id);n++}
  }
  return n;
}
export function pourLiquid(key,x0,y0,x1,y1,r){ // 液体は指先から粒がこぼれる(線の形のまま現れない)
  const id=M[key],n=Math.round(r*r*1.1);
  for(let k=0;k<n;k++){const u=rnd(),a=rnd()*6.283,d=Math.sqrt(rnd())*r*.8;
    const X=(x0+(x1-x0)*u+Math.cos(a)*d)|0,Y=(y0+(y1-y0)*u+Math.sin(a)*d*1.3)|0;if(X<1||Y<1||X>=W-1||Y>=H-1)continue;const i=Y*W+X,t=G[i]&255;
    if(t===0||(KIND[t]===4&&t!==id)){put(i,id);G[i]=(G[i]|(2+ri(11))<<24)>>>0}
    else if(KIND[t]===3&&t!==id&&rnd()<.15)put(i,id);
  }
}
export function drain(t){ // 底の栓がぬけて、まんなかへ流れ落ちる
  const mid=(W-1)/2,open=Math.min(1,.12+t/70),v=1+Math.min(4,t/45|0);let left=0;
  for(let s=0;s<v;s++){const lr=(s+t)&1;
    for(let y=H-2;y>0;y--){const row=y*W;
      for(let k=1;k<W-1;k++){const x=lr?k:W-1-k,i=row+x,c=G[i];if(!c||(c&255)===WALL)continue;
        if(y===H-2){if(Math.abs(x-mid)<=mid*open+1){G[i]=0;continue}}
        else{if(!G[i+W]){G[i+W]=c;G[i]=0;continue}
          const d=x<mid?1:-1;if(rnd()<.7&&!G[i+W+d]&&!G[i+d]){G[i+W+d]=c;G[i]=0;continue}
          if((c&255)!==SAND&&rnd()<.5&&!G[i+d]){G[i+d]=c;G[i]=0}}
      }}}
  for(let i=W;i<N-W;i++){const id=G[i]&255;if(id&&id!==WALL)left++}
  return left;
}
export function flip(){ // 上下さかさま
  let sand=0;for(let i=0;i<N;i++)if((G[i]&255)===SAND)sand++;
  G.reverse();T.reverse();chg.fill(0);live.length=0;growers.length=0;P.n=0;
  for(let i=0;i<N;i++){const id=G[i]&255;if(id)G[i]=(G[i]&0x00ffffff)>>>0;if(KIND[id]===3&&id!==LAVA&&id!==MGLASS&&id!==MIRON)G[i]=(G[i]&0xff80ffff|LIQA<<16)>>>0}
  wakeAll();if(sand>1500)disc('tokei',((H*.5)|0)*W+(W>>1));
}
export function clear(){G.fill(0);border();T.fill(AMB);chg.fill(0);live.length=0;growers.length=0;P.n=0;rain=0;rainbow=0;stormT=0;frz=mlt=snw=rn=0;wakeAll();counts.fill(0)}
export const snapshot=()=>({W,H,G:G.slice(),T:T.slice()});
export function restore(q){if(q.W!==W||q.H!==H)return;G.set(q.G);T.set(q.T);P.n=0;wakeAll()}
