// WebGL2 で粒を光らせて描く
import {TABLE} from './mats.js?v=3';
const VS=`#version 300 es
in vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0,1);}`;
const H=`#version 300 es
precision highp float;precision highp int;precision highp usampler2D;in vec2 v;`;
// 1) 粒 → 液体・気体・光・固体に分ける
const SPLIT=H+`
layout(location=0) out vec4 oL;layout(location=1) out vec4 oG;layout(location=2) out vec4 oE;layout(location=3) out vec4 oS;
uniform usampler2D G;uniform sampler2D PAL,HEAT;uniform vec2 sz;uniform float t;
vec3 hsv(float h,float s,float v){vec3 k=abs(fract(h+vec3(0.,2./3.,1./3.))*6.-3.);return v*mix(vec3(1.),clamp(k-1.,0.,1.),s);}
void main(){ivec2 q=ivec2(v*sz);uvec4 c=texelFetch(G,q,0);int id=int(c.r);float sh=float(c.g)/255.,ax=float(c.b);bool el=(c.a&64u)!=0u;
 vec4 A=texelFetch(PAL,ivec2(id,0),0),B=texelFetch(PAL,ivec2(id,1),0),K=texelFetch(PAL,ivec2(id,2),0);int k=int(K.r*255.+.5);float em=K.g;
 oL=vec4(0);oG=vec4(0);oE=vec4(0);oS=vec4(0);vec3 col=mix(A.rgb,B.rgb,sh);
 float ht=texture(HEAT,v).r;
 if(k==3){ if(id==10){float a=ax/255.;col=mix(vec3(.42,.05,.03),mix(vec3(1.,.30,.03),vec3(1.,.78,.25),smoothstep(.6,1.,a+sh*.12-.06)),smoothstep(.18,.62,a));oE.rgb=col*col*(.25+a*1.1);}
   else if(em>0.)oE.rgb=col*em*.8;
   if(el){col=mix(col,vec3(.75,.9,1.),.6);oE.rgb+=vec3(.3,.5,1.)*.8;}
   oL=vec4(col,1.);oE.a=1.;oS.g=(id==10||id==15||id==26)?1.:0.;}
 else if(k==4){
   if(id==4){float a=clamp(ax/75.,0.,1.);float s=float(c.g);vec3 f;
     if(s<50.)f=mix(vec3(.85,.10,.02),mix(vec3(1.,.42,.06),vec3(1.,.86,.45),smoothstep(.45,.95,a)),smoothstep(.0,.5,a));
     else if(s<95.)f=mix(vec3(1.,.55,.0),vec3(1.,.95,.35),a);
     else if(s<135.)f=mix(vec3(.05,.6,.2),vec3(.6,1.,.6),a);
     else if(s<180.)f=mix(vec3(1.,.1,.4),vec3(1.,.7,.9),a);
     else if(s<200.)f=vec3(.7,.3,1.);
     else if(s<235.)f=mix(vec3(.2,.3,1.),vec3(.75,.9,1.),a);
     else f=hsv(s*.05+t*.4,.7,1.);
     if(s>=140.&&s<200.)f=hsv(s*.02+v.y*3.+t*.5,.75,1.);
     float I=.45+a*.75;oG=vec4(f*I,.0);oE.rgb=f*f*I*1.5;}
   else if(id==36){oG=vec4(col*.10,.10);}
   else{float d=id==18?.62:id==17?.34:.40*clamp(ax/70.,0.,1.);if(id==19)d*=.9;oG=vec4(col*d,d);}
 }
 else if(k==1||k==2||k==5){oS=vec4(1.,0,0,1.);oE.a=1.;
   if(id==22){oE.rgb=hsv(ax/255.,.7,1.)*.07;}
   else if(id==34){oE.rgb=hsv(sh+t*.12,.65,1.)*(.35+.65*pow(.5+.5*sin(t*3.+sh*60.),4.));}
   else if(id==37){oE.rgb=hsv(ax/255.,.8,1.)*.14*step(.6,sh);}
   else if(id==33){oE.rgb=vec3(.5,.85,1.)*.25*step(.9,fract(sh*7.+t*.3));}
   else if(id==39){oE.rgb=col*em*.75;}
   if((id==21||id==23)&&ax>=128.){float f=.55+.45*sin(t*5.+sh*40.);oE.rgb+=vec3(1.,.30,.05)*(.35+f*.6);}
   if(id==6&&ax>0.)oE.rgb+=vec3(1.,.8,.4)*1.6;
   if(el)oE.rgb+=vec3(.35,.55,1.)*1.2;
   float g=clamp((ht-430.)/650.,0.,1.);if(id==11||id==12||id==13||id==14||id==35||id==38||id==1)oE.rgb+=mix(vec3(.7,.06,.0),vec3(1.,.55,.15),g)*g*.75;
 }
}`;
const BLUR=H+`out vec4 o;uniform sampler2D A;uniform vec2 d;uniform float w1,w2,o1,o2,w0;void main(){o=texture(A,v)*w0+(texture(A,v+d*o1)+texture(A,v-d*o1))*w1+(texture(A,v+d*o2)+texture(A,v-d*o2))*w2;}`;
const DOWN=H+`out vec4 o;uniform sampler2D A;uniform vec2 d;void main(){o=(texture(A,v)*4.+texture(A,v+d)+texture(A,v-d)+texture(A,v+vec2(d.x,-d.y))+texture(A,v-vec2(d.x,-d.y)))/8.;}`;
const UP=H+`out vec4 o;uniform sampler2D A,B;uniform vec2 d;uniform float k;void main(){vec4 s=texture(A,v+vec2(-d.x*2.,0))+texture(A,v+vec2(d.x*2.,0))+texture(A,v+vec2(0,d.y*2.))+texture(A,v+vec2(0,-d.y*2.))+2.*(texture(A,v+d)+texture(A,v-d)+texture(A,v+vec2(d.x,-d.y))+texture(A,v-vec2(d.x,-d.y)));o=texture(B,v)*(1.-k*.45)+s/12.*k;}`;
const PV=`#version 300 es
in vec2 a;in vec4 c;uniform vec2 sz;uniform float ps,fy;out vec4 k;void main(){k=c;gl_Position=vec4((a/sz*2.-1.)*vec2(1.,fy),0,1);gl_PointSize=ps*(.5+c.a*.5);}`;
const PF=`#version 300 es
precision mediump float;uniform float I;in vec4 k;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float d=max(0.,1.-dot(q,q));o=vec4(k.rgb*k.a*d*I,0.);}`;
const FINAL=H+`out vec4 o;
uniform usampler2D G;uniform sampler2D PAL,HEAT,LQ,GS,LT,SL,BL;uniform vec2 sz,res;uniform float t,px,rot,zoom,rain;uniform vec4 flash;uniform vec2 shake;uniform vec4 W4[4];uniform vec4 bh;
vec3 hsv(float h,float s,float v){vec3 k=abs(fract(h+vec3(0.,2./3.,1./3.))*6.-3.);return v*mix(vec3(1.),clamp(k-1.,0.,1.),s);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
bool sol(int id){int k=int(texelFetch(PAL,ivec2(id,2),0).r*255.+.5);return k==1||k==2||k==5;}
void main(){
 vec2 p=vec2(v.x,1.-v.y)*(sz-2.)+1.+shake; // マスの座標
 vec2 c0=sz*.5;if(rot!=0.||zoom!=1.){vec2 q=(p-c0)/zoom;float cs=cos(rot),sn=sin(rot);p=vec2(cs*q.x+sn*q.y,-sn*q.x+cs*q.y)+c0;}
 for(int i=0;i<4;i++){vec4 w=W4[i];if(w.w<=0.)continue;vec2 d=p-w.xy;float l=length(d)+.001,e=l-w.z;p-=d/l*exp(-e*e*.012)*w.w*6.;}
 float hole=0.,disk=0.;if(bh.w>0.){vec2 d=p-bh.xy;float l=length(d);float r=bh.z;float f=r*r*2.6/(l*l+.1);p-=d*min(f,1.6);hole=1.-smoothstep(r*.92,r*1.02,l);float a=atan(d.y,d.x);disk=exp(-abs(l-r*1.22)*2.2/(r*.35))*(.7+.5*sin(a*2.-t*7.))+exp(-abs(l-r*1.9)*2./(r*.8))*.28*(.6+.4*sin(a*3.-t*4.+l*.4));}
 vec2 uv=p/sz;float ht=texture(HEAT,uv).r;
 // かげろう
 float hz=clamp((ht-90.)/500.,0.,1.);vec2 pw=p+vec2(ns(p*.16+vec2(0,t*5.))-.5,ns(p*.16+vec2(7,t*5.))-.5)*hz*1.6;
 if(p.x<1.||p.y<1.||p.x>sz.x-1.||p.y>sz.y-1.){o=vec4(.018,.022,.05,1.);return;}
 uv=p/sz;vec3 L=texture(LT,uv).rgb;float occ=texture(LT,uv).a;vec3 L2=texture(BL,uv).rgb;
 // 背景: 夜の実験室のかべ
 float gy=uv.y;vec3 bg=mix(vec3(.072,.092,.190),vec3(.040,.040,.095),gy);float tex=ns(p*.35)*.5+ns(p*.11+9.)*.5;bg*=.86+tex*.28;bg+=vec3(.07,.08,.14)*exp(-length((uv-vec2(.5,.12))*vec2(1.6,2.4))*2.6);
 bg+=L*(.40+tex*.26)+L2*.12;bg*=1.-occ*.30;
 if(rain>0.){vec2 q=(p-vec2(sz.x*.5,sz.y*.86))/sz.x;float r=length(q);float b=(r-.60)/.13;if(b>0.&&b<1.)bg+=hsv(.80-b*.80,.75,1.)*sin(b*3.14159)*rain*.34*smoothstep(.98,.55,uv.y);}
 vec3 col=bg;
 vec3 amb=vec3(.92,.93,1.02);
 ivec2 ip=ivec2(floor(pw));uvec4 c=texelFetch(G,ip,0);int id=int(c.r);
 vec4 lq=texture(LQ,pw/sz);float sm=texture(SL,pw/sz).r;
 float cov=lq.a/max(1.-sm*.92,.10);
 bool S=sol(id);float hotA=0.;
 // 液体
 if(lq.a>.02){float a=smoothstep(.17,.34,cov)*(S?0.:1.);
  if(a>0.){vec3 lc=lq.rgb/lq.a;vec2 e=1./sz;
   float up=texture(LQ,(pw+vec2(0,-1.6))/sz).a+texture(SL,(pw+vec2(0,-1.6))/sz).r,dn=texture(LQ,(pw+vec2(0,1.6))/sz).a+texture(SL,(pw+vec2(0,1.6))/sz).r;
   float lx=texture(LQ,(pw+vec2(-1.6,0))/sz).a+texture(SL,(pw+vec2(-1.6,0))/sz).r,rx=texture(LQ,(pw+vec2(1.6,0))/sz).a+texture(SL,(pw+vec2(1.6,0))/sz).r;
   float rim=clamp(dn-up,0.,1.);float hot=smoothstep(.35,.65,texture(SL,pw/sz).g/lq.a);
   float deep=smoothstep(.35,1.,occ);
   vec3 body=lc*(amb*mix(1.05,.68,deep)+L*.9);
   // 水の中のゆらめき
   float w=ns(p*vec2(.045,.085)+vec2(t*.30,-t*.22))+ns(p*vec2(.07,.05)-vec2(t*.24,t*.12));body*=.84+.18*w;float ca=pow(1.-abs(w-1.),5.);float dep=smoothstep(1.,.45,occ);body+=lc*ca*(.10+.24*dep)*(1.-hot);
   vec2 lw=p+vec2(ns(p*.07+t*.12),ns(p*.07+31.-t*.10))*14.;float cr=ns(lw*.085)*.6+ns(lw*.19-vec2(t*.12,0))*.28+ns(lw*.43)*.12;vec3 lav=mix(vec3(.62,.07,.02),mix(vec3(1.,.34,.03),vec3(1.05,.74,.22),smoothstep(.52,.74,cr)),smoothstep(.30,.50,cr));
   body=mix(body,mix(lav*(.35+.75*max(lc.r-lc.b*.2,0.)),lc,step(.62,lc.b)*.8+.15),hot);
   body+=vec3(.75,.92,1.)*rim*rim*(.62-hot*.45)+vec3(.5,.7,.9)*clamp(rx-lx,0.,1.)*.12*(1.-hot);
   float al=a*mix(.88,1.,hot);col=mix(col+L*.05,body,al);hotA=hot*al;}
 }
 if(S){vec4 A=texelFetch(PAL,ivec2(id,0),0),B=texelFetch(PAL,ivec2(id,1),0),K=texelFetch(PAL,ivec2(id,2),0);float sh=float(c.g)/255.,ax=float(c.b);
  vec3 sc=mix(A.rgb,B.rgb,sh);
  if(id==22)sc=hsv(ax/255.,.18+.55*(1.-sh*.8),1.);
  if(id==34)sc=hsv(sh+t*.12,.45,1.);if(id==37)sc=hsv(ax/255.,sh>.6?.65:.12,sh>.6?1.:.42);
  if(id==11||id==35){float br=ns(vec2(p.x*.9,p.y*.08));sc=mix(sc,mix(A.rgb,B.rgb,br),.75);}
  if(id==21&&ax<128.)sc*=.82+.3*ns(vec2(p.x*.8,p.y*.15));
  vec2 f=fract(pw)-.5;
  bool u=sol(int(texelFetch(G,ip+ivec2(0,-1),0).r)),d=sol(int(texelFetch(G,ip+ivec2(0,1),0).r)),l=sol(int(texelFetch(G,ip+ivec2(-1,0),0).r)),r=sol(int(texelFetch(G,ip+ivec2(1,0),0).r));
  float lit=1.;lit+=(u?0.:.26*smoothstep(.5,-.5,f.y))+(l?0.:.07)-(d?0.:.18)-(r?0.:.08);
  int kd=int(K.r*255.+.5);
  if(kd==2&&px>2.2)lit*=1.06-.34*dot(f,f)*1.4;
  // 角をまるく
  float al=1.;float rr=length(f);if(rr>.52){float cx=f.x>0.?(r?1.:0.):(l?1.:0.),cy=f.y>0.?(d?1.:0.):(u?1.:0.);if(cx+cy<.5)al=0.;}
  float deep=smoothstep(.5,1.,occ);
  if(id==32)lit=mix(1.,lit,.4)*1.16;vec3 s=sc*(amb*lit*mix(1.08,id==32?1.:.80,deep)+L*1.05);
  float gl=K.b;if(gl>.02){float g=pow(.5+.5*sin(t*1.7+sh*80.+p.x*.3),26.);s+=mix(sc,vec3(1.),.6)*g*gl*1.3;}
  if(id==14||id==8||id==33){s=mix(col*1.05+sc*.12,s,id==14?.50:.82);if(!u)s+=.25;}
  if((id==21||id==23)&&ax>=128.){float g=.5+.5*sin(t*5.+sh*40.);s=mix(s,vec3(1.,.38,.08)*(.7+g*.7),.45+.4*g);}
  if(id==39)s=sc*(1.05+.25*sin(t*2.+p.x*.06));
  if((c.a&64u)!=0u)s=mix(s,vec3(.8,.92,1.),.6);
  if(id==6&&ax>0.)s=vec3(1.5,1.2,.7);
  float g=clamp((ht-430.)/650.,0.,1.);if(id==11||id==12||id==13||id==14||id==35||id==38||id==1)s=mix(s,mix(vec3(.75,.10,.03),vec3(1.,.72,.35),g),g*.8);
  col=mix(col,s,al);
 }
 // 気体と炎
 vec2 fl=vec2(ns(p*.22+vec2(0,t*4.))-.5,ns(p*.22+vec2(5,t*4.))-.5)*2.2;
 vec4 g=texture(GS,(p+fl)/sz);vec3 lm=.62+L*1.1;col=col*(1.-min(g.a*1.15,.94))+g.rgb*mix(vec3(1.35),lm,clamp(g.a*3.,0.,1.));
 col+=(L2*.40+L*.10)*(1.-hotA*.86);
 col=mix(col,vec3(0.),hole);col+=vec3(1.,.72,.42)*disk*bh.w+vec3(.5,.35,1.)*disk*.4*bh.w;
 if(flash.z>.01){float fd=length(p-flash.xy);col+=vec3(1.,.90,.72)*flash.z*(.62*exp(-fd*fd/2600.)+.13*exp(-fd/150.));}
 vec2 q=v*2.-1.;col*=1.-dot(q*q,q*q)*.13;
 col=max(col,0.);{float m=max(col.r,max(col.g,col.b));if(m>.92){float n=.92+.08*(1.-exp(-(m-.92)*2.));col=mix(col/m*n,vec3(n,n*.97,n*.80),clamp((m-1.15)*.36,0.,.9));}}
 col+=(h2(gl_FragCoord.xy+fract(t))-.5)/255.*1.6;o=vec4(col,1.);
}`;
export class Renderer{
  constructor(cv){const gl=this.gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:false});if(!gl)throw new Error('webgl2');this.cv=cv;
    this.hf=gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float');
    this.waves=[];this.setup()}
  setup(){const gl=this.gl;const mk=(vs,fs,at)=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}at.forEach((n,i)=>gl.bindAttribLocation(p,i,n));gl.linkProgram(p);const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0;for(let i=0;i<n;i++){const nm=gl.getActiveUniform(p,i).name;u[nm.replace('[0]','')]=gl.getUniformLocation(p,nm)}return{p,u}};
    this.S=mk(VS,SPLIT,['p']);this.B=mk(VS,BLUR,['p']);this.D=mk(VS,DOWN,['p']);this.U=mk(VS,UP,['p']);this.F=mk(VS,FINAL,['p']);this.Q=mk(PV,PF,['a','c']);
    this.vq=gl.createVertexArray();gl.bindVertexArray(this.vq);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    this.vp=gl.createVertexArray();gl.bindVertexArray(this.vp);this.pb=gl.createBuffer();this.pd=new Float32Array(1800*6);gl.bindBuffer(gl.ARRAY_BUFFER,this.pb);gl.bufferData(gl.ARRAY_BUFFER,this.pd.byteLength,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,24,8);gl.bindVertexArray(null);
    const pal=new Uint8Array(64*3*4),hx=h=>[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16),255];for(const r of TABLE){pal.set(hx(r[3]),r[0]*4);pal.set(hx(r[4]),(64+r[0])*4);pal.set([r[1],r[5],r[6],255],(128+r[0])*4)}
    this.pal=this.tex(64,3,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,gl.NEAREST,pal);if(this.w)this.grid(this.w,this.h)}
  tex(w,h,i,f,t,fl,d=null){const gl=this.gl,x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,i,w,h,0,f,t,d);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,fl);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,fl);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return x}
  fb(w,h,n=1){const gl=this.gl,f=gl.createFramebuffer(),t=[];gl.bindFramebuffer(gl.FRAMEBUFFER,f);for(let i=0;i<n;i++){const x=this.hf?this.tex(w,h,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,gl.LINEAR):this.tex(w,h,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,gl.LINEAR);t.push(x);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,x,0)}gl.drawBuffers(t.map((_,i)=>gl.COLOR_ATTACHMENT0+i));
    if(this.hf&&gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){t.forEach(x=>gl.deleteTexture(x));gl.deleteFramebuffer(f);this.hf=null;return this.fb(w,h,n)}return{f,t,w,h}}
  grid(w,h){const gl=this.gl;for(const q of this.all||[]){q.t.forEach(x=>gl.deleteTexture(x));gl.deleteFramebuffer(q.f)}this.w=w;this.h=h;if(this.g)gl.deleteTexture(this.g);if(this.ht)gl.deleteTexture(this.ht);
    this.g=this.tex(w,h,gl.RGBA8UI,gl.RGBA_INTEGER,gl.UNSIGNED_BYTE,gl.NEAREST);this.ht=this.tex(Math.ceil(w/4),Math.ceil(h/4),gl.R16F,gl.RED,gl.FLOAT,gl.LINEAR);
    this.sp=this.fb(w,h,4);this.t1=this.fb(w,h);this.lq=this.fb(w,h);this.gs=this.fb(w,h);this.sl=this.fb(w,h);this.dn=[];let a=w,b=h;for(let i=0;i<6;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);this.dn.push(this.fb(a,b))}this.up=this.dn.map(q=>this.fb(q.w,q.h));this.all=[this.sp,this.t1,this.lq,this.gs,this.sl,...this.dn,...this.up];this.buf=new Uint32Array(w*h);this.u8=new Uint8Array(this.buf.buffer)}
  go(P,dst,tx,un){const gl=this.gl;gl.useProgram(P.p);if(dst){gl.bindFramebuffer(gl.FRAMEBUFFER,dst.f);gl.viewport(0,0,dst.w,dst.h)}else{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,this.cv.width,this.cv.height)}let i=0;for(const k in tx){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tx[k]);gl.uniform1i(P.u[k],i++)}for(const k in un){const x=un[k],l=P.u[k];if(!l)continue;if(typeof x==='number')gl.uniform1f(l,x);else if(x.length===2)gl.uniform2f(l,x[0],x[1]);else gl.uniform4fv(l,x)}gl.bindVertexArray(this.vq);gl.drawArrays(gl.TRIANGLES,0,3)}
  points(L,dst,ps,o){const gl=this.gl;if(!L.n)return;const d=this.pd;for(let i=0;i<L.n;i++){const j=i*6;d[j]=L.x[i];d[j+1]=L.y[i];d[j+2]=L.r[i];d[j+3]=L.g[i];d[j+4]=L.b[i];d[j+5]=Math.min(1,L.l[i]*1.6)}
    gl.useProgram(this.Q.p);if(dst){gl.bindFramebuffer(gl.FRAMEBUFFER,dst.f);gl.viewport(0,0,dst.w,dst.h)}gl.bindVertexArray(this.vp);gl.bindBuffer(gl.ARRAY_BUFFER,this.pb);gl.bufferSubData(gl.ARRAY_BUFFER,0,d.subarray(0,L.n*6));gl.uniform1f(this.Q.u.fy,o?-1:1);gl.uniform2f(this.Q.u.sz,this.w,this.h);gl.uniform1f(this.Q.u.ps,ps);gl.uniform1f(this.Q.u.I,o?1.3:.55);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.POINTS,0,L.n);gl.disable(gl.BLEND)}
  draw(S,L,o){const gl=this.gl;if(gl.isContextLost())return;const {w,h}=this,B=this.buf;B.set(S.G);
    const P=S.P;for(let n=0;n<P.n;n++){const x=P.x[n]|0,y=P.y[n]|0;if(x>0&&y>0&&x<w-1&&y<h-1)B[y*w+x]=P.c[n]}
    const c=S.chg;if(o.charged)for(let i=0;i<c.length;i++)if(c[i]>3)B[i]|=0x40000000;
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.g);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,gl.RGBA_INTEGER,gl.UNSIGNED_BYTE,this.u8);
    gl.bindTexture(gl.TEXTURE_2D,this.ht);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,S.CW,S.CH,gl.RED,gl.FLOAT,S.T);
    this.go(this.S,this.sp,{G:this.g,PAL:this.pal,HEAT:this.ht},{sz:[w,h],t:o.t});const [tl,tg,te,ts]=this.sp.t;
    const bl=(src,dst,k,s)=>{const a={w0:s?.34:.52,w1:s?.23:.24,w2:s?.10:0,o1:s?1.2:1,o2:s?2.9:0};this.go(this.B,this.t1,{A:src},{...a,d:[1/w,0]});this.go(this.B,dst,{A:this.t1.t[0]},{...a,d:[0,1/h]})};
    bl(tl,this.lq,1,0);bl(ts,this.sl,1,0);bl(tg,this.gs,1,1);
    let s=te;for(let i=0;i<6;i++){const d=this.dn[i],pw=i?this.dn[i-1]:{w,h};this.go(this.D,d,{A:s},{d:[.75/pw.w,.75/pw.h]});if(i===0)this.points(L,d,2.4);s=d.t[0]}
    let u=this.dn[5];for(let i=4;i>=0;i--){const d=this.up[i];this.go(this.U,d,{A:u.t[0],B:this.dn[i].t[0]},{d:[.5/u.w,.5/u.h],k:.86});u=d;}
    const wv=new Float32Array(16);this.waves=this.waves.filter(q=>q.a>.01);this.waves.slice(-4).forEach((q,i)=>wv.set([q.x,q.y,q.r,q.a],i*4));
    this.go(this.F,null,{G:this.g,PAL:this.pal,HEAT:this.ht,LQ:this.lq.t[0],GS:this.gs.t[0],LT:this.up[1].t[0],SL:this.sl.t[0],BL:this.up[0].t[0]},{sz:[w,h],res:[this.cv.width,this.cv.height],t:o.t,px:this.cv.width/w,rot:o.rot||0,zoom:o.zoom||1,flash:o.flash,rain:o.rain,shake:o.shake,W4:wv,bh:new Float32Array(o.bh)});
    if(!o.rot)this.points(L,null,Math.max(2.5,this.cv.width/w*1.5),1)}
}
