/* Escultura de fios de ouro. WebGL2 puro. Contrato em CONTRATO.md */
(()=>{'use strict';
const FORMAS=['rosto','corpo','cabelo','borboleta'],TAU=Math.PI*2,AQUI=(document.currentScript||{}).src||'';
// por forma: centro e altura no modelo (altura 1 = altura do canvas com escala 1), giro e inclinação de repouso
const CFG={rosto:{c:[0,6.88,.3],h:3.1,g:-.62,i:.05},corpo:{c:[.16,-.02,0],h:2.15,g:-.35,i:0},cabelo:{c:[0,6.62,-.30],h:3.45,g:-.92,i:.04},borboleta:{c:[0,.09,0],h:2.1,g:.5,i:-.06}};
// região: segmento a-b e alcance (no modelo); ponto de toque p e normal n
const REG={expressao:{f:[0,2],a:[-.3,7.62,1.2],b:[.3,7.62,1.2],r:.27,p:[.08,7.62,1.27],n:[.1,.2,1]},pele:{f:[0,2],a:[.44,6.9,1.05],b:[.44,6.8,1],r:.27,p:[.44,6.88,1.08],n:[.5,.1,.85]},boca:{f:[0,2],a:[-.13,6.55,1.36],b:[.13,6.55,1.36],r:.15,p:[0,6.55,1.42],n:[0,0,1]},contorno:{f:[0,2],a:[.66,6.55,.5],b:[.18,6.2,1.15],r:.2,p:[.52,6.38,.86],n:[.75,-.1,.65]},
colo:{f:[1],a:[-.2,.62,.1],b:[.2,.62,.1],r:.2,p:[0,.62,.16],n:[0,.2,1]},abdomen:{f:[1],a:[0,.2,.1],b:[0,.12,.1],r:.2,p:[.02,.17,.16],n:[0,0,1]},pernas:{f:[1],a:[.06,-.3,.05],b:[.28,-.75,0],r:.26,p:[.13,-.45,.1],n:[0,0,1]},
couro:{f:[2],a:[.30,7.95,.75],b:[.28,8.0,.2],r:.36,p:[.34,7.95,.62],n:[.6,.7,.4]}};
// luz: [direção xyz, noite], sombra, corpo, brilho, contraluz
const cor=h=>[1,3,5].map(i=>(parseInt(h.substr(i,2),16)/255)**2.2);
const LUZ={manha:[[-.40,.60,.72,0],'#6b4710','#c08f38','#e9c987','#e6a7b8'],tarde:[[.62,.4,.6,0],'#7a4316','#c78640','#f0bf8a','#e6909f'],noite:[[-.6,.5,.45,1],'#7d5a2a','#e3b765','#fff0cc','#e6a7b8']};
for(const k in LUZ)LUZ[k]=LUZ[k].flatMap((x,i)=>i?cor(x):x);

const COMUM=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform mat3 G[4];uniform vec3 O[4],C[4];uniform vec4 V;uniform float tempo,resp,bate;uniform int voam;
const float D=9.;
vec3 poe(vec3 p,int f){vec4 q=vec4(0);
 if(f==3&&gl_InstanceID<voam){float s=sign(p.x),k=smoothstep(0.,.05,abs(p.x)),a=bate*k*(1.+.25*p.y);p.xz=vec2(p.x*cos(a),p.z+abs(p.x)*sin(a));}
 p=G[f]*(p-C[f]);p.xy*=D/(D-p.z);return p*vec3(1,-1,1)*O[f].z+vec3(O[f].xy,0);}
vec4 tela(vec3 p){return vec4(p.x/V.x*2.-1.,1.-p.y/V.y*2.,-p.z/V.z,1);}`;
const VS=COMUM+`
layout(location=0)in vec4 w0;layout(location=1)in vec4 w1;
uniform sampler2D T;uniform int N,M;uniform ivec2 det;uniform vec4 onda[4];uniform vec4 RA,RB;uniform float aceso,fino;uniform vec4 L;uniform vec3 K[4];
uniform vec4 BA,BB;uniform int camada;uniform float grande;
out vec4 cor;out float lado;flat out float meia;
float h(float n){return fract(sin(n*127.1+3.7)*43758.5453);}
vec3 nor,mod_;float tin,qual,ar,folga,naFita;
// fiapos da raiz: curtos, nascem na pele à frente da linha do cabelo e seguem o fio vizinho
vec4 raiz(int l,int k){return texelFetch(T,ivec2(k,l+2*N),0);}
void fiapo(float x,float id,inout vec4 t,inout vec4 e){float c=float(camada),r=h(id+c*17.);int l=gl_InstanceID,m=min(l+1,N-1);if(distance(raiz(l,0).xyz,raiz(m,0).xyz)>.16)m=l;
 vec4 A=mix(raiz(l,0),raiz(m,0),r),B=mix(raiz(l,5),raiz(m,5),r);e=raiz(l,M);vec3 n=normalize(e.xyz),d=B.xyz-A.xyz;d=normalize(d-n*dot(d,n));
 float y=mix(-(.03+.15*pow(h(id+c*31.),1.6)*(.6+.4*sin(id*.13+c))),.14+.22*h(id+c*43.),x);
 if(y<0.)t.xyz=A.xyz+d*y+cross(n,d)*y*(h(id+c*57.)-.5)*1.1+n*.010;else{float i=y/.045;int k=int(i);t=mix(mix(raiz(l,k),raiz(m,k),r),mix(raiz(l,k+1),raiz(m,k+1),r),i-float(k));t.xyz+=n*(.010+.03*(h(id+c*71.)-.4)*min(1.,y*6.));}t.w=A.w*.6;}
vec3 onde(int j,float u,float id){vec4 w=mix(w0,w1,u);float fora=max(0.,1.-dot(w,vec4(1)));vec3 p=vec3(0),n=vec3(0),m=vec3(0);tin=0.;folga=0.;float S=0.,mx=0.;
 for(int f=0;f<4;f++){float a=w[f];if(a>.0005||a<-.0005){vec4 t=texelFetch(T,ivec2(j,gl_InstanceID+f*N),0),e=texelFetch(T,ivec2(j+M,gl_InstanceID+f*N),0);if(camada==2){vec4 v=texelFetch(T,ivec2(j,gl_InstanceID+1+f*N),0);if(distance(v.xyz,t.xyz)<.16)t=mix(t,v,.5);}if(camada>2&&f==2)fiapo(float(j)/24.,id,t,e);else if(camada>0&&f==2){float r=min(1.,u*6.);t.xyz+=(e.xyz*(camada==1?-.022:.035*(h(id+21.)-.3))+.035*(vec3(h(id+31.),h(id+32.),h(id+33.))-.5)*sin(u*(3.+4.*h(id+34.))+id))*r;}p+=a*poe(t.xyz,f);n+=a*(G[f]*e.xyz);tin+=a*t.w;folga+=a*e.w;m+=a*t.xyz;}S+=a*O[f].z;mx=max(mx,a);}
 mx=max(mx,w[0]+w[2]);
 float a=h(id),b=h(id+71.),s=b>.5?1.:-1.;S+=fora*O[0].z;
 vec3 lon=vec3(V.x*.5+s*(u-.5)*V.x*1.9,V.y*(.5+(a-.5)*1.3)+sin(u*5.+a*30.+tempo*.6)*V.y*.09,(b-.5)*S);p+=fora*lon;n+=fora*vec3(0,0,1);
 ar=clamp(1.-mx,0.,1.);float q=ar*(1.-ar)*3.4;
 // transformação: ar entre os fios e espiral
 // no meio do caminho todo fio passa por uma fita de seda: vizinhos sempre paralelos
 float g=id/float(N),x=u-.5,k=smoothstep(0.,.72,q)*.92;naFita=k;vec2 cm=vec2(0);float ws=fora;cm+=fora*O[0].xy;for(int f=0;f<4;f++){float a=max(0.,w[f]);cm+=a*O[f].xy;ws+=a;}cm/=max(ws,.001);
 float an=g*3.1+x*2.4+tempo*.5;vec3 fita=vec3(cm,0)+S*vec3(x*1.25+.10*sin(g*5.+x*3.),.30*sin(x*4.6+g*2.2+tempo*.35)+(g-.5)*.62*cos(an),.34*(g-.5)*sin(an)+.12*cos(x*4.));p=mix(p,fita,k);n=mix(n,vec3(.15*sin(an),.45*sin(an),.55+.45*abs(cos(an))),k);
 // vida: respiração e brisa
 p.y-=resp*S*.004*(1.+u);p+=S*.0016*vec3(sin(tempo*.7+p.y/S*5.+u*4.),cos(tempo*.55+p.x/S*4.+a),0)*(1.+tin*0.);
 nor=normalize(n+vec3(0,0,1e-4));mod_=m;
 for(int i=0;i<4;i++){float dt=tempo-onda[i].w;if(dt<2.6){float d=length(p-onda[i].xyz)/S,x=d-dt*.42,e=exp(-x*x*180.)*exp(-dt*1.5)*smoothstep(0.,.12,dt);p+=nor*vec3(1,-1,1)*S*.045*e*cos(x*34.);qual+=e;}}
 return p;}
float reg(vec3 p,vec4 a,vec4 b){vec3 d=b.xyz-a.xyz;float t=clamp(dot(p-a.xyz,d)/dot(d,d),0.,1.);return exp(-pow(length(p-a.xyz-d*t)/a.w,2.)*1.6);}
void main(){if(camada>0&&(gl_InstanceID>=det.y?w0[2]+w1[2]:0.)<.01&&(camada!=2||(w0[3]+w1[3])*grande<.01)){gl_Position=vec4(2,2,2,1);return;}int j=gl_VertexID/2;float sd=(gl_VertexID&1)==0?-1.:1.,id=float(gl_InstanceID),u=float(j)/float(M-1);
 bool dt=gl_InstanceID>=det.x&&gl_InstanceID<det.y;int k=dt?6:1;float s=1.;if(j+k>M-1){k=-k;s=-1.;}vec3 q=onde(j+k,u+float(k)/float(M-1),id);
 qual=0.;vec3 p=onde(j,u,id);float S=O[0].z;vec4 w=mix(w0,w1,u);S=dot(w,vec4(O[0].z,O[1].z,O[2].z,O[3].z))+max(0.,1.-dot(w,vec4(1)))*O[0].z;
 float fa=max(w[RB.w>1.5?2:(RB.w>.5?1:0)],RB.w<.5?w[2]:0.),bri=reg(mod_,RA,RB)*aceso*fa;p+=nor*vec3(1,-1,1)*S*.012*bri;
 vec3 t3=normalize((q-p)*s+vec3(1e-5,0,0));vec2 t=normalize((q.xy-p.xy)*s+vec2(1e-5,0)),nn=vec2(-t.y,t.x);t3.y=-t3.y;
 float noite=L.w,asa=clamp(w[3],0.,1.),nz=nor.z,frente=mix(smoothstep(-.12,.22,nz),1.,max(asa,ar));if(gl_InstanceID>=det.y)frente=max(frente,clamp(w[2],0.,1.)*smoothstep(.40,.50,u)*smoothstep(.13,.21,(id-float(det.y))/float(N-det.y)));
 float dif=clamp(dot(nor,normalize(L.xyz))*.62+.38,0.,1.);dif=mix(dif*dif*(3.-2.*dif),.62,max(asa*.6,ar));
 vec3 H=normalize(L.xyz+vec3(0,0,1.1));float ks=dot(t3,H),esp=pow(max(0.,1.-ks*ks),34.)*(1.+.9*clamp(w1[2],0.,1.)*float(gl_InstanceID>=det.y))*smoothstep(-.1,.5,dot(nor,H));if(gl_InstanceID>=det.y)esp*=mix(1.,camada>2?.15:smoothstep(.03,.20,u),clamp(w[2],0.,1.));
 float corre=exp(-pow((fract(u*.6-tempo*.05+(gl_InstanceID<det.x?id*.0022+h(id+9.)*.05:h(id+9.)))-.5)*11.,2.));
 float rim=(gl_InstanceID<det.x?1.:.4)*pow(1.-abs(nz),2.6)*(1.-asa)*smoothstep(-.2,.6,-dot(nor.xy,normalize(L.xy)));
 float labio=reg(mod_,BA,BB)*max(w[0],w[2]);
 // de dia a sombra é traço cheio; à noite a luz é traço cheio
 float dia=.20+.70*pow(1.-dif,1.2)+tin*.75,noi=.06+1.05*pow(dif,2.8)*(1.-tin*.7)+tin*.10,tom=mix(dia,(gl_InstanceID<det.x?noi:noi*mix(.75,1.,clamp(w[2],0.,1.)))*(1.-.45*clamp(w[1],0.,1.)),noite);tom+=bri*.5+qual*.35;
 float cab=w[0]+w[2],fino2=1.;if(dt)fino2=mix(1.,.62,cab);else if(gl_InstanceID<det.x)fino2=mix(1.,clamp(folga,.3,1.15),cab);
 fino2=mix(fino2,clamp(folga,.22,1.1),clamp(w[1]+w[3],0.,1.));
 float traco=smoothstep(.40,.56,tin),ouro=smoothstep(.76,.9,tin);fino2=mix(fino2,mix(clamp(folga,.3,1.)*.8,mix(mix(.50,.22,grande),mix(.62,.40,grande),ouro),traco),asa);tom=mix(tom,mix(.16+grande*(.10+.34*pow(.5+.5*sin(u*6.+id*.045-tempo*.5),3.)),mix(.55,.72,ouro),traco),asa);
 float some=gl_InstanceID<det.x?mix(1.,smoothstep(4.95+.4*h(id+3.),5.85,mod_.y)*(1.-mix(.92,.35,clamp(w[2],0.,1.))*smoothstep(float(det.x)-34.,float(det.x),id+9.*h(id))),cab):1.;
 float ponta=smoothstep(0.,mix(.05,.02,cab),u)*smoothstep(1.,mix(mix(.93,.98,cab),.997,clamp(w[3],0.,1.)),u);if(gl_InstanceID>=det.y){float s0=(.03*w[0]+.05*w[2])*h(id+5.),s1=1.-(w[2]>.5?.14:id<float(N-34)?.2:.42)*h(id+6.)*cab;ponta=smoothstep(s0,s0+.03,u)*smoothstep(s1,s1-mix(.07,w[2]>.5?.20:.3,cab),u);if(camada==1)ponta*=smoothstep(0.,.07,u);if(camada>2){float x=float(j)/24.;ponta=smoothstep(0.,.45,x)*smoothstep(1.,.6,x);}}
 float larg=fino*fino2*S*(.42+1.*clamp(tom,0.,1.2)+corre*.25)*mix(.35,1.,ponta);
 float al=clamp(.30+.75*tom,0.,1.)*some*frente*ponta*mix(1.,.35,ar)*mix(1.,mix(.62,1.-.3*grande*(1.-ouro),traco),asa)*(dt?1.-min(1.,naFita*1.6)*cab:1.);
 if(camada==1)larg*=9.*(.35+.65*smoothstep(1.,.55,u));else if(camada==2)larg*=.8;else if(camada>2)larg*=camada==3?6.:.6;float px=max(larg,V.w);al*=min(1.,larg/V.w);
 vec3 c=mix(K[1],K[0],clamp(mix((1.-dif)*.75+tin*.9,.34+.14*dif,asa*ouro+asa*(1.-ouro)*.3),0.,1.)*(1.-noite*.55));
 c=mix(c,K[2],clamp(esp*.55*(1.-tin)+corre*.4+bri*.6+qual*.5+noite*dif*dif*.45,0.,1.));
 vec3 rosa=mix(K[3],K[0],traco*.16*(1.-noite));c=mix(c,rosa,clamp((rim*.6+labio*.38)*(1.-asa)+asa*.95*(1.-ouro),0.,.95));al=mix(al,max(al,.4*frente*some),rim*.4);
 if(dt)al*=max(smoothstep(.80,.97,cab),1.-smoothstep(0.,.25,cab));
 if(camada>0){if(gl_InstanceID>=det.y&&w[2]>.001){al*=clamp(w[2],0.,1.)*(camada==1?.62:camada==3?.34:.85);if(camada>2)c=mix(K[1],c,smoothstep(.05,.75,float(j)/24.));if(camada==1)c=mix(c,K[0],.45*(1.-noite*.4))*mix(1.,.5,noite);}else al*=asa*grande*(1.-traco);}
 cor=vec4(pow(c,vec3(1./2.2)),al);meia=px*.5+.6;lado=sd*meia;p.xy+=nn*sd*meia;
 gl_Position=tela(p);}`;
const FS=`#version 300 es
precision mediump float;in vec4 cor;in float lado;flat in float meia;uniform float soma;out vec4 o;
void main(){float a=cor.a*clamp(meia-abs(lado)+.1,0.,1.);o=vec4(cor.rgb*a,a*soma);}`;
const VC=COMUM+`layout(location=0)in vec3 a;uniform float misto,enc;void main(){vec3 p=a;p.xz=(p.xz-vec2(0,.42))*enc+vec2(0,.42);gl_Position=tela(mix(poe(p,0),poe(p,2),misto));}`;
const FC=`#version 300 es
precision mediump float;out vec4 o;void main(){o=vec4(0);}`;

const carrega=(u)=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.charset='utf-8';s.async=true;s.onload=ok;s.onerror=()=>no(new Error('sem '+u));document.head.append(s)});
const numeros=(t,k=0)=>{const o=[];for(;k<t.length;k++){let c=t.charCodeAt(k),v=c>435?(c-436)*512+t.charCodeAt(++k)-1024:c-35-(c>92);o.push(v&1?-(v+1)/2:v/2)}return o};
const desfaz=(r,m,modo)=>{const n=r.length/m;for(let i=0;i<n;i++)for(let j=0;j<m;j++){const k=i*m+j;if(!j){if(i)r[k]+=r[k-m]}else if(modo)r[k]+=r[k-1]+(i?r[k-m]-r[k-m-1]:0);else r[k]+=j>1?2*r[k-1]-r[k-2]:r[k-1]}return r};

let fatia=0;const folga=async()=>{await new Promise(r=>self.requestIdleCallback?requestIdleCallback(r,{timeout:300}):setTimeout(r,4));fatia=performance.now()},cheia=()=>performance.now()-fatia>6;
const inicia=async(cv,{base=AQUI.replace(/[^/]*$/,''),calmo=false,forma:primeira='rosto'}={})=>{
const gl=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:true,powerPreference:'high-performance'});if(!gl)throw new Error('sem WebGL2');
await carrega(base+'rosto.js');const EF=self.EscFios;
const conta=l=>l.reduce((a,[n,v])=>a+n*v-v+1,0),N=conta(EF.rosto.e),NF=conta(EF.rosto.e.slice(0,2)),NL=conta(EF.rosto.e.slice(0,1)),M=EF.rosto.m;let vivo=true,pausa=false,fora=false,perdeu=false,quadro=0,pr,pc,tex,bufW,vaoF,vaoC,nCasca=0,U,Uc;
const dados={},W=new Float32Array(N*8),Vel=new Float32Array(N*8),alvo=new Int8Array(N).fill(-1),prox=new Int8Array(N).fill(-1),quando=new Float32Array(N);
let mexe=false,omega=7.5,atual='rosto',pedida=0,t0=performance.now(),ant=t0,agora=0,dens=1,lento=0,quadros=0,medio=16;
const mola=(v,k=5)=>({v,a:v,d:0,k}),anda=(m,dt)=>{const e=Math.exp(-m.k*dt),x=m.v-m.a,b=(m.d+m.k*x)*dt;m.d=(m.d-m.k*b)*e;m.v=m.a+(x+b)*e;if(calmo){m.v=m.a;m.d=0}};
const E={x:mola(.5,4),y:mola(.5,4),s:mola(.9,4)},ol={x:mola(0,4),y:mola(0,4)},ac=mola(0,7),B={x:mola(0,6),y:mola(0,6),s:mola(.3,6),g:mola(0,6)},lz=LUZ.manha.map(v=>mola(v,3));
let voo=null,ondas=[...Array(4)].map(()=>[0,0,0,-9]),no=0,regiao='boca',ouvintes=[],ult='',pousada=false;
const acaso=i=>{const x=Math.sin(i*127.1+3.7)*43758.5453;return x-Math.floor(x)};
// lê os fios guia e cria os intermediários (grupos e: [quantos guias, quantas vezes, variação])
const decodifica=async nome=>{await folga();const f=EF[nome],m=f.m,mn=(m+2)/3,c=[];for(let e=0;e<f.d.length;e++){const t=f.d[e],n=numeros(t,1);if(cheia())await folga();c.push(desfaz(n,e===3||e===4?mn:m,+t[0]));if(cheia())await folga()}const a=new Float32Array(N*m*8),O=f.c?[0,7,.42]:[0,0,0],I=f.c&&nome!=='rosto'?NF:0;if(I)a.set(dados.rosto.subarray(0,I*m*8));
 const guia=(i,j,s)=>{const k=i*m+j,l=j?k-1:k,r=j<m-1?k+1:k,h=i*mn+(j/3|0),u=j%3/3;for(let e=0;e<3;e++)s[e]=(c[e][l]+2*c[e][k]+c[e][r])/4*f.q+O[e];s[3]=c[5][k]/31;s[4]=s[5]=s[6]=0;
  for(const[g,w]of u?[[h,1-u],[h+1,u]]:[[h,1]]){let x=c[3][g]/31,y=c[4][g]/31,z=1-Math.abs(x)-Math.abs(y);if(z<0){const X=x;x=(1-Math.abs(y))*(x<0?-1:1);y=(1-Math.abs(X))*(y<0?-1:1)}const L=Math.hypot(x,y,z)||1;s[4]+=x/L*w;s[5]+=y/L*w;s[6]+=z/L*w}return s};
 const I0=nome==='rosto',A=[],B=[];let g=0,o=I;for(const[n,v,am]of f.e){const T=n*v-v+1;for(let t=0;t<T;t++,o++){if(cheia())await folga();const i=g+(t/v|0),u=t%v/v,z=am*(acaso(o)-.35),z2=am*(acaso(o+50)-.5);for(let j=0;j<m;j++){guia(i,j,A);if(u){guia(i+1,j,B);for(let e=0;e<7;e++)A[e]+=(B[e]-A[e])*u}
   const p=(o*2*m+j)*4,q=p+m*4,w=j/(m-1),b=z*Math.min(1,w*5)*Math.min(1,(1-w)*9)+z2*.7*Math.sin(w*(5+acaso(o+9)*5)+acaso(o+4)*6)*w;for(let e=0;e<3;e++){a[p+e]=A[e]+A[4+e]*b;a[q+e]=A[4+e]}a[p+3]=A[3];a[q+3]=1}}g+=n}
 // folga entre fios vizinhos do rosto: compensa o tom onde eles se juntam
 if(nome!=='cabelo')for(let i=1;i<(I0?NF:N)-1;i++){if(cheia())await folga();for(let j=0;j<m;j++){const k=(i*2*m+j)*4,d=e=>{let r=9;for(let x=Math.max(0,j-3);x<=Math.min(m-1,j+3);x++){const y=((i+e)*2*m+x)*4;r=Math.min(r,Math.hypot(a[k]-a[y],a[k+1]-a[y+1],a[k+2]-a[y+2]))}return r};a[k+m*4+3]=Math.min(d(-1),d(1))*(I0?1:3.1/CFG[nome].h)/EF.rosto.f}}
 if(nome==='rosto')for(let j=0;j<m;j++){const v=[];for(let i=0;i<NL;i++)v.push(a[((i*2+1)*m+j)*4+3]);for(let i=0;i<NL;i++){let t=0,c=0;for(let e=Math.max(0,i-4);e<=Math.min(NL-1,i+4);e++){t+=v[e];c++}a[((i*2+1)*m+j)*4+3]=t/c}}
 return dados[nome]=a};
const programa=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error(gl.getShaderInfoLog(h))}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw new Error(gl.getProgramInfoLog(p));return p};
const aquece=async()=>{const x=gl.getExtension('KHR_parallel_shader_compile'),l=[[VS,FS],[VC,FC]].map(([v,f])=>{const q=gl.createProgram();for(const[t,c]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,c);gl.compileShader(h);gl.attachShader(q,h)}gl.linkProgram(q);return q});gl.flush();if(x)for(let n=0;n<200&&!l.every(q=>gl.getProgramParameter(q,x.COMPLETION_STATUS_KHR));n++)await new Promise(r=>setTimeout(r,25));prontos=l;await folga()};let prontos=null;
const locais=p=>new Proxy({},{get:(o,k)=>k in o?o[k]:o[k]=gl.getUniformLocation(p,k)});
const sobe=nome=>{gl.bindTexture(gl.TEXTURE_2D,tex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,FORMAS.indexOf(nome)*N,2*M,N,gl.RGBA,gl.FLOAT,dados[nome])};
const monta=()=>{if(prontos){[pr,pc]=prontos;prontos=null;if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error('programa')}else{pr=programa(VS,FS);pc=programa(VC,FC)}U=locais(pr);Uc=locais(pc);tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,2*M,N*4);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);for(const k in dados)sobe(k);
 vaoF=gl.createVertexArray();gl.bindVertexArray(vaoF);bufW=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bufW);gl.bufferData(gl.ARRAY_BUFFER,W,gl.DYNAMIC_DRAW);for(const i of[0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);gl.vertexAttribDivisor(i,1)}
 // casca que esconde os fios de trás
 const r=desfaz(numeros(EF.rosto.g),64,1),v=[],ix=[],A=r.length/64;for(let i=0;i<A;i++)for(let j=0;j<64;j++){const t=(j/32-1)*Math.PI,R=r[i*64+j]/60,y=5+3.12*i/(A-1);v.push(y<5.8?Math.max(-.36,Math.min(.36,R*Math.sin(t))):R*Math.sin(t),y,R*Math.cos(t)+.42);if(i){const a=i*64+j,b=i*64+(j+1)%64;ix.push(a,b,a-64,b,b-64,a-64)}}
 vaoC=gl.createVertexArray();gl.bindVertexArray(vaoC);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW);nCasca=ix.length;gl.bindVertexArray(null);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)};
await decodifica('rosto');await aquece();monta();await folga();
const matriz=(gy,gx,gz)=>{const a=Math.cos(gy),b=Math.sin(gy),c=Math.cos(gx),d=Math.sin(gx),e=Math.cos(gz),f=Math.sin(gz),m=[a,0,b, d*b,c,-d*a, -c*b,d,c*a],o=[];// linhas de X*Y, depois Z
 const r=[0,1,2].map(i=>e*m[i]-f*m[3+i]),s=[0,1,2].map(i=>f*m[i]+e*m[3+i]);for(let i=0;i<3;i++)o.push(r[i],s[i],m[6+i]);return o};
let tam=null,lar=1,alt=1,Gs=[],Os=[];
const mede=()=>{if(!tam)tam=[cv.clientWidth||1,cv.clientHeight||1];[lar,alt]=tam;let d=Math.min(devicePixelRatio||1,2.5)*dens;d=Math.max(Math.min(d,Math.sqrt(5.2e6/(lar*alt))),.6);const w=Math.round(lar*d),h=Math.round(alt*d);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}return w/lar};
const angulos=i=>{const c=CFG[FORMAS[i]];return i===3?matriz(c.g+Math.sin(agora*.9)*.07,c.i,B.g.v):matriz(c.g+ol.x.v*(i===2?.28:.5)+Math.sin(agora*.23)*.05,c.i+ol.y.v*.26+Math.sin(agora*.31)*.012,Math.sin(agora*.19)*.012-(i===1?0:.05))};
const poeCena=()=>{Gs=[];Os=[];FORMAS.forEach((f,i)=>{Gs.push(...angulos(i));const a=i===3;Os.push(a?B.x.v:E.x.v*lar,a?B.y.v:E.y.v*alt,(a?B.s.v:E.s.v)*alt/CFG[f].h)})};
const projeta=(i,p)=>{const g=Gs.slice(i*9,i*9+9),c=CFG[FORMAS[i]].c,d=p.map((v,k)=>v-c[k]),q=[0,1,2].map(k=>g[k]*d[0]+g[3+k]*d[1]+g[6+k]*d[2]),f=9/(9-q[2]),s=Os[i*3+2];return[q[0]*f*s+Os[i*3],Os[i*3+1]-q[1]*f*s,q[2]*s]};
const peso=i=>{let s=0;for(let k=0;k<N;k+=8)s+=W[k*8+i];return s/(N/8)};
const avisa=()=>{const i=FORMAS.indexOf(atual),p=peso(i),l=[];for(const id in REG){const r=REG[id];if(!r.f.includes(i)||(atual==='cabelo')!==(id==='couro'))continue;const q=projeta(i,r.p),g=Gs.slice(i*9),nz=g[2]*r.n[0]+g[5]*r.n[1]+g[8]*r.n[2];l.push({id,x:+q[0].toFixed(1),y:+q[1].toFixed(1),visivel:p>.9&&nz>.05&&q[0]>0&&q[0]<lar&&q[1]>0&&q[1]<alt})}
 const s=JSON.stringify(l);if(s!==ult){ult=s;api.pontos=l;for(const f of ouvintes)f(l)}};
const vet=(p,o)=>{for(const k in p)if(p[k]!=null&&o[k])o[k].a=p[k]};
const passo=dt=>{
 for(const m of[E.x,E.y,E.s,ol.x,ol.y,ac,...lz])anda(m,dt);
 if(voo){const u=Math.min(1,(agora-voo.t)/voo.d),n=voo.p.length-1,e=u*u*(3-2*u)*n,i=Math.min(n-1,Math.floor(e)),f=e-i,P=k=>voo.p[Math.max(0,Math.min(n,k))],cr=q=>{const a=P(i-1)[q],b=P(i)[q],c=P(i+1)[q],d=P(i+2)[q];return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f*f*f)};for(const q of['x','y','s','g']){B[q].v=B[q].a=cr(q);B[q].d=0}if(u>=1){const r=voo.r;voo=null;r()}}
 else for(const q in B)anda(B[q],dt);
 if(mexe){let resta=false;for(let i=0;i<N;i++){if(prox[i]!==alvo[i]){if(agora>=quando[i])alvo[i]=prox[i];else resta=true}
  for(let e=0;e<8;e++){const k=i*8+e,a=(e&3)===alvo[i]?1:0,o=e<4?omega*1.15:omega*.92,x=W[k]-a;if(x===0&&Vel[k]===0)continue;const g=Math.exp(-o*dt),b=(Vel[k]+o*x)*dt;Vel[k]=(Vel[k]-o*b)*g;W[k]=a+(x+b)*g;if(Math.abs(W[k]-a)<.0006&&Math.abs(Vel[k])<.004){W[k]=a;Vel[k]=0}else resta=true}}mexe=resta;envia=true}};
let envia=true,bat=0,batV=.8,fase=0;
const desenha=dt=>{const d=mede();poeCena();if(perdeu)return;
 gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const V=[lar,alt,Math.max(lar,alt)*4,1.05/d];
 fase+=dt*(voo?9.5:2.6);bat=calmo?.36:voo?.40+.62*Math.sin(fase):.36+.20*Math.sin(fase);
 const cena=u=>{gl.uniformMatrix3fv(u.G,false,Gs);gl.uniform3fv(u.O,Os);gl.uniform3fv(u.C,FORMAS.flatMap(f=>CFG[f].c));gl.uniform4fv(u.V,V);gl.uniform1f(u.bate,bat);gl.uniform1i(u.voam,(EF.borboleta||{}).b||0);gl.uniform1f(u.tempo,agora);gl.uniform1f(u.resp,calmo?0:Math.sin(agora*1.35))};
 const p0=peso(0),p2=peso(2),pc_=p0+p2,enc=pc_<.86?0:(1-.4*Math.max(0,1-pc_)/.14)*(1-.4*p0*p2),f0=W[800]+W[804],f2=W[802]+W[806];
 if(enc>0){gl.useProgram(pc);cena(Uc);gl.uniform1f(Uc.misto,Math.min(1,Math.max(0,f2/Math.max(.01,f0+f2))));gl.uniform1f(Uc.enc,enc);gl.colorMask(false,false,false,false);gl.depthMask(true);gl.bindVertexArray(vaoC);gl.drawElements(gl.TRIANGLES,nCasca,gl.UNSIGNED_SHORT,0);gl.colorMask(true,true,true,true)}
 gl.useProgram(pr);cena(U);gl.depthMask(false);gl.uniform1i(U.T,0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(U.N,N);gl.uniform1i(U.M,M);gl.uniform2i(U.det,NL,NF);gl.uniform4fv(U.onda,ondas.flat());
 const r=REG[regiao],b=REG.boca;gl.uniform4f(U.RA,...r.a,r.r);gl.uniform4f(U.RB,...r.b,r.f[0]);gl.uniform4f(U.BA,...b.a,.12);gl.uniform4f(U.BB,...b.b,0);gl.uniform1f(U.aceso,ac.v*(calmo?1:.85+.15*Math.sin(agora*3.2)));gl.uniform1f(U.fino,.0033);
 const l=lz.map(m=>m.v);gl.uniform4f(U.L,l[0],l[1],l[2],l[3]);gl.uniform3fv(U.K,l.slice(4));gl.uniform1f(U.soma,1-.14*l[3]);
 gl.bindVertexArray(vaoF);if(envia){gl.bindBuffer(gl.ARRAY_BUFFER,bufW);gl.bufferSubData(gl.ARRAY_BUFFER,0,W);envia=false}
 const gr=peso(3)>.01?Math.min(1,Math.max(0,(Os[11]*2.1-180)/140)):0;gl.uniform1f(U.grande,gr);
 for(const c of p2>.01?[3,4,5,6,1,0,2]:gr?[0,2]:[0]){gl.uniform1i(U.camada,c);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,c>2?50:2*M,N)}avisa()};
const laco=t=>{quadro=0;if(!vivo||pausa||fora||document.hidden||perdeu)return;const b=(t-ant)/1000;ant=t;const dt=Math.min(.05,Math.max(0,b));agora+=dt;passo(dt);desenha(dt);
 // densidade adaptativa: baixa a resolução antes de perder quadros
 if(b<.2){medio+=(b*1000-medio)*.06;if(++quadros>45){if(medio>19.5&&dens*Math.min(devicePixelRatio||1,2.5)>1){dens*=.82;quadros=0}}}
 quadro=requestAnimationFrame(laco)};
const acorda=()=>{if(calmo){if(vivo&&!quadro)quadro=requestAnimationFrame(()=>{quadro=0;passo(.016);if(!perdeu)desenha(0)});return}if(vivo&&!quadro){ant=performance.now();quadros=0;quadro=requestAnimationFrame(laco)}};
const ritmo=(k,i)=>{const de=alvo[k],cab=de===0||de===2;if(cab&&(i===0||i===2))return k<NF||i===0&&k>N-40?.04:.04+.16*(k-NF)/(N-NF);if(cab)return k<NL?.08+.03*k/NL:k<NF?0:.08+.12*(k-NF)/(N-NF);return k>=NL&&k<NF?.25:.46*k/N};
const muda=(i,ms)=>{for(let k=0;k<N;k++){prox[k]=i;quando[k]=agora+(calmo?0:ms/1000*ritmo(k,i))}omega=calmo?1e4:6.4/(ms/1000*.55);mexe=true;if(calmo){for(let k=0;k<N;k++){alvo[k]=i;for(let e=0;e<8;e++){W[k*8+e]=(e&3)===i?1:0;Vel[k*8+e]=0}}mexe=false;envia=true}acorda()};
const espera=(ms,n)=>new Promise(r=>{if(calmo)return r();const t=()=>{if(!vivo||n!==pedida)return r();if(!mexe)return r();setTimeout(t,60)};setTimeout(t,ms*.6)});
const cargas={rosto:Promise.resolve()},traz=nome=>cargas[nome]||(cargas[nome]=carrega(base+nome+'.js').then(async()=>{if(!vivo)return;await decodifica(nome);if(!perdeu)sobe(nome)}).catch(e=>{delete cargas[nome];throw e}));
const aoMudar=()=>{if(!document.hidden)acorda()},some=e=>{e.preventDefault();perdeu=true},torna=()=>{perdeu=false;envia=true;monta();acorda()};
document.addEventListener('visibilitychange',aoMudar);cv.addEventListener('webglcontextlost',some);cv.addEventListener('webglcontextrestored',torna);
const io=new IntersectionObserver(l=>{fora=!l[l.length-1].isIntersecting;if(!fora)acorda()});io.observe(cv);const ro=new ResizeObserver(()=>{tam=null;acorda()});ro.observe(cv);
const lugar=p=>({x:p.x,y:p.y,s:p.altura?p.altura/alt:p.escala,g:p.giro||0});
const api={pontos:[],prepara:n=>traz(n),pronta:()=>FORMAS.filter(f=>dados[f]),
 async forma(nome,{ms=1600}={}){if(!FORMAS.includes(nome))throw new Error('forma '+nome);const n=++pedida;await traz(nome);if(n!==pedida||!vivo)return false;if(nome!==atual&&nome==='borboleta'&&!pousada){mede();vet({x:E.x.v*lar,y:E.y.v*alt,s:E.s.v*.8,g:0},B);for(const q in B){B[q].v=B[q].a;B[q].d=0}}atual=nome;muda(FORMAS.indexOf(nome),ms);await espera(ms,n);return n===pedida},
 aoMover(f){ouvintes.push(f);if(api.pontos.length)f(api.pontos);return()=>{ouvintes=ouvintes.filter(x=>x!==f)}},
 acende(id){if(id&&REG[id]){regiao=id;ac.a=1}else ac.a=0;acorda()},
 toque(x,y){if(calmo)return;ondas[no++%4]=[x,y,E.s.v*alt*.12,agora];acorda()},
 olha(x,y){ol.x.a=Math.max(-1,Math.min(1,x));ol.y.a=Math.max(-1,Math.min(1,y));acorda()},
 luz(n){if(LUZ[n]){LUZ[n].forEach((v,i)=>lz[i].a=v);acorda()}},
 enquadra({x,y,escala,ja}={}){vet({x,y,s:escala},E);if(ja)for(const k in E){E[k].v=E[k].a;E[k].d=0}acorda()},
 borboleta:{voa(l,{ms=2400}={}){mede();pousada=true;const p=[{x:B.x.v,y:B.y.v,s:B.s.v,g:B.g.v},...l.map(lugar)];p.forEach((q,i)=>{if(q.s==null||isNaN(q.s))q.s=p[i-1].s});if(calmo){const f=p[p.length-1];for(const q in B)B[q].v=B[q].a=f[q];acorda();return Promise.resolve()}if(voo)voo.r();return new Promise(r=>{voo={p,t:agora,d:ms/1000,r};acorda()})},
  pousa(l){mede();pousada=true;if(voo){voo.r();voo=null}vet(lugar(l),B);acorda()},solta(){pousada=false}},
 para(){pausa=true},volta(){pausa=false;acorda()},
 medida:()=>({ms:+medio.toFixed(2),densidade:+dens.toFixed(2),largura:cv.width,altura:cv.height,fios:N}),
 destroi(){vivo=false;pedida++;cancelAnimationFrame(quadro);io.disconnect();ro.disconnect();document.removeEventListener('visibilitychange',aoMudar);cv.removeEventListener('webglcontextlost',some);cv.removeEventListener('webglcontextrestored',torna);const x=gl.getExtension('WEBGL_lose_context');x&&x.loseContext()}};
// chegada: os fios vêm de fora e tecem a primeira forma
if(primeira!=='rosto')await traz(primeira).catch(()=>{primeira='rosto'});atual=primeira;mede();muda(FORMAS.indexOf(primeira),1700);
return api};
self.Escultura={inicia};})();
