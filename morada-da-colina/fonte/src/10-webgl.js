// ---------------- WebGL ----------------
const cv = document.getElementById('c');
const gl = cv.getContext('webgl', { antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance', alpha: true, premultipliedAlpha: true });   // alpha: o telão do palco é um buraco transparente (o vídeo fica atrás do canvas)
if (!gl) { document.getElementById('load').textContent = 'Seu navegador não suporta WebGL.'; return; }
function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
function prog(vs, fs) { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; }
// personagens 3D com a pele calculada na placa de vídeo: cada vértice segue até 4 ossos (uB = 3 linhas de uma matriz 3x4 por osso, já levando ao mundo).
// Só liga se a placa aceita uniforms suficientes (52 ossos = 156 vec4); senão a pele continua no processador (l3dDraw).
const SKB = 52, GPU_SKIN = gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS) >= SKB * 3 + 40 && !/[?&]pele=cpu/.test(location.search);
const SKD = GPU_SKIN ? `attribute vec4 aJ;attribute vec4 aWt;uniform float uSk;uniform float uSkF;uniform vec4 uB[${SKB * 3}];
vec3 skP(vec4 q,vec3 n,out vec3 on){vec3 sp=vec3(0.0),sn=vec3(0.0);for(int i=0;i<4;i++){float w=i==0?aWt.x:i==1?aWt.y:i==2?aWt.z:aWt.w;if(w<=0.0)continue;
 int j=int((i==0?aJ.x:i==1?aJ.y:i==2?aJ.z:aJ.w)+0.5)*3;vec4 r0=uB[j],r1=uB[j+1],r2=uB[j+2];sp+=w*vec3(dot(r0,q),dot(r1,q),dot(r2,q));sn+=w*vec3(dot(r0.xyz,n),dot(r1.xyz,n),dot(r2.xyz,n));}
 on=normalize(sn);return sp;}` : '';
const VS = `attribute vec3 aP;attribute vec3 aN;attribute vec4 aC;attribute float aX;uniform mat4 uVP;uniform mat4 uSVP;uniform float uSNo;
varying vec3 vN;varying vec4 vC;varying vec3 vW;varying vec4 vS;varying vec2 vUV;varying vec3 vFc;uniform vec4 uFc;uniform vec3 uFz;uniform vec4 uFe;
uniform float uT;uniform vec3 uPl;uniform float uGR;${SKD}
void main(){vFc=vec3(0.0);vec3 p=aP;vec3 nn=aN;vec4 cc=aC;${GPU_SKIN ? 'if(uSk>0.5){p=skP(vec4(aP,1.0),aN,nn);if(uSkF>0.0)cc.a=uSkF/255.0;if(uFz.z>=0.0){vec2 fe=(aP.xy-uFe.xy)*uFe.zw;vFc=vec3((aP.x-uFc.x)/uFc.z,(uFc.y-aP.y)/uFc.w,smoothstep(-0.15,0.3,aN.z)*smoothstep(uFz.x-uFz.y,uFz.x-uFz.y*0.55,aP.z)*(1.0-smoothstep(0.78,1.0,dot(fe,fe))));}}else ' : ''}if(aC.a>0.965&&aC.a<0.99){float rf=uGR*(0.45+0.55*(1.0-clamp(aN.x*4.0,0.0,1.0)));float k=1.0-smoothstep(rf*0.6,rf,length(aP.xz-uPl.xz));p.y-=(1.0-k)*1.15;
 if(aC.a>0.976){p.x+=sin(uT*2.1+aP.x*0.7+aP.z*0.4)*0.05+sin(uT*3.7+aP.z*1.3)*0.02;p.z+=sin(uT*1.7+aP.z*0.6)*0.04;}}
vN=nn;vC=cc;vW=p;vUV=vec2(aC.r*65280.0+aX,aC.g*65280.0+aC.b*255.0)/65535.0;vS=uSVP*vec4(p+nn*uSNo,1.0);gl_Position=uVP*vec4(p,1.0);}`;
const FS = `precision highp float;varying vec3 vN;varying vec4 vC;varying vec3 vW;varying vec4 vS;varying vec2 vUV;varying vec3 vFc;uniform sampler2D uFA;uniform float uFS;uniform sampler2D uSkin;uniform sampler2D uSkin2;uniform sampler2D uSkin3;uniform sampler2D uSkin4;uniform sampler2D uSkin5;uniform vec4 uSkA;uniform float uSkB;
uniform sampler2D uSM;uniform float uGfx;uniform vec3 uL;uniform vec3 uEye;uniform vec3 uFog;uniform vec2 uFogR;uniform float uT;uniform float uLv;uniform float uShadowOn;
uniform vec3 uSunC;uniform vec3 uAmbC;uniform vec3 uTint;uniform float uNight;uniform vec4 uLamp[8];uniform float uFade;uniform float uWin;
uniform float uRef;uniform sampler2D uHM;uniform vec4 uHMO;uniform vec4 uFt[12];
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float unpack(vec4 c){return dot(c,vec4(1.0,1.0/255.0,1.0/65025.0,1.0/16581375.0));}
float shTap(vec2 uv,float z){return z-0.00035>unpack(texture2D(uSM,uv))?0.0:1.0;}   // desconto pequeno (o resto vem do empurrão pela normal, uSNo): a sombra encosta nos pés
float shLin(vec2 b,float z,vec3 w){float k=1.0/2048.0;return w.x*shTap(b-vec2(k,0.0),z)+w.y*shTap(b,z)+w.z*shTap(b+vec2(k,0.0),z);}
float shSua(vec2 p,float z){vec2 t=p*2048.0;vec2 c=floor(t)+0.5;vec2 f=t-c;vec2 b=c/2048.0;   // 9 pontos com peso em curva (B-spline): a borda anda junto com o sol, sem pular de ponto em ponto do mapa
 vec2 a0=0.5*(0.5-f)*(0.5-f),a1=0.75-f*f,a2=0.5*(0.5+f)*(0.5+f);vec3 wx=vec3(a0.x,a1.x,a2.x);float k=1.0/2048.0;
 return a0.y*shLin(b-vec2(0.0,k),z,wx)+a1.y*shLin(b,z,wx)+a2.y*shLin(b+vec2(0.0,k),z,wx);}
float b2(vec2 q){return mod(q.x*2.0+q.y*3.0,4.0);}
float bayer(vec2 p){p=floor(mod(p,4.0));return (4.0*b2(mod(p,2.0))+b2(floor(p/2.0)))/16.0;}
void main(){
 vec3 N=normalize(vN);vec3 base=vC.rgb;float fl=vC.a;float emit=0.0;vec3 ec=vec3(0.0);
 if(fl<0.012&&bayer(gl_FragCoord.xy)>=uFade)discard;
 float pid=floor(fl*255.0+0.5);
 bool skin=pid>241.5&&pid<246.5;if(skin)base=pid<242.5?texture2D(uSkin,vUV).rgb:pid<243.5?texture2D(uSkin2,vUV).rgb:pid<244.5?texture2D(uSkin3,vUV).rgb:pid<245.5?texture2D(uSkin4,vUV).rgb:texture2D(uSkin5,vUV).rgb;
 float fW=0.0;if(vFc.z>0.001){fW=vFc.z;if(fW>0.001)base=mix(base,texture2D(uFA,vec2((uFS+clamp(vFc.x,0.0,1.0))/8.0,clamp(vFc.y,0.0,1.0))).rgb,fW);}   // câmera ligada: o rosto ao vivo pintado na malha do 3D (18d)
 if(pid>230.5&&pid<241.5){
  vec2 t2=vec2(-N.z,N.x);float tl=length(t2);t2=tl>0.01?t2/tl:vec2(1.0,0.0);
  float pu=dot(vW.xz,t2),pv=vW.y;if(abs(N.y)>0.92){pu=vW.x;pv=vW.z;}
  float dd=length(vW-uEye),fade=1.0-smoothstep(30.0,75.0,dd);vec3 pb=base;
  if(pid<231.5){vec2 q=vec2(pu/0.24,pv/0.085);q.x+=0.5*mod(floor(q.y),2.0);vec2 f=fract(q);pb=base*(0.84+0.26*h21(floor(q)));if(f.x<0.08||f.y<0.15)pb=vec3(0.80,0.76,0.70);}
  else if(pid<232.5){float rw=floor(pv/0.11);float sc=0.22+0.3*h21(vec2(rw,3.0));float cu=pu/sc+h21(vec2(rw,7.0));pb=base*(0.74+0.46*h21(vec2(floor(cu),rw)));if(fract(pv/0.11)<0.16||fract(cu)<0.05)pb=base*0.55;}
  else if(pid<233.5){vec2 q=vec2(pu+pv,pu-pv)/0.34;vec2 f=fract(q);pb=base*(0.82+0.3*h21(floor(q)));if(f.x<0.08||f.y<0.08)pb=min(base*1.25,vec3(1.0));}
  else if(pid<234.5){float rw=floor(pv/0.12);float cu=pu/0.2;float s=0.5+0.5*sin(cu*6.2832);pb=base*(0.8+0.28*s)*(0.86+0.24*h21(vec2(floor(cu),rw)));if(fract(pv/0.12)<0.2)pb*=0.68;}
  else if(pid<235.5){float f=fract(pv/0.1);pb=base*(f<0.16?0.68:(f>0.84?1.1:1.0));}
  else if(pid<236.5){if(dd>55.0||fract(pu/0.12)>0.26)discard;fade=1.0;}
  else if(pid<237.5){vec2 f=fract(vec2(pu,pv)/0.13);if(dd>55.0||(f.x>0.24&&f.y>0.24))discard;fade=1.0;}
  else if(pid<238.5){float k=fract(pv*0.45+pu*0.17);pb=mix(vec3(0.12,0.17,0.24),vec3(0.38,0.48,0.58),smoothstep(0.4,0.95,k)*0.75);fade=1.0;
   if(vC.r<uWin){emit=smoothstep(0.05,0.45,uNight);ec=vC.g>0.99?vec3(0.36,0.52,0.98)*(0.55+0.45*abs(sin(uT*4.0+vC.b*30.0)))*(0.8+0.2*sin(uT*11.0)):mix(vec3(1.0,0.78,0.45),vec3(0.98,0.95,0.86),vC.b)*(0.8+0.2*vC.b);}}
  else if(pid<239.5){pb=base*(0.9+0.14*h21(floor(vec2(pu,pv)*8.0)))*(0.94+0.06*h21(floor(vec2(pu,pv)*1.3)));}
  else if(pid<240.5){vec2 q=vec2(pu,pv)/0.1;vec2 f=fract(q);pb=base*(0.88+0.18*h21(floor(q)));if(f.x<0.12||f.y<0.12)pb=vec3(0.86,0.86,0.84);}
  else{float cu=pu/0.15;pb=base*(0.84+0.22*h21(vec2(floor(cu),1.0)));if(fract(cu)<0.1)pb*=0.6;}
  base=mix(base,pb,fade);}
 if(fl>0.7&&fl<0.9){vec2 cell=floor(vW.xz*2.0+vec2(vW.y*1.7));base*=0.93+0.14*h21(cell);}
 else if(fl>0.33&&fl<0.47){vec2 q=vW.xz*vec2(4.0,2.0);q.x+=0.5*mod(floor(q.y),2.0);vec2 f=fract(q);base*=0.9+0.16*h21(floor(q));if(f.x<0.12||f.y<0.2)base*=0.72;}
 else if(fl>0.4&&fl<0.7){vec2 cell=floor(vW.xz*1.5);float w=sin(cell.x*0.9+uT*1.7)+sin(cell.y*1.3-uT*1.2)+sin((cell.x+cell.y)*0.5+uT*0.8);
  base=mix(base,vec3(0.5,0.78,0.95),smoothstep(1.0,2.4,w)*0.5);if(w>2.6)base=vec3(0.95,0.98,1.0);}
 float sh=1.0;
 if(uShadowOn>0.5){vec3 s=vS.xyz/vS.w*0.5+0.5;
  if(s.x>0.0&&s.x<1.0&&s.y>0.0&&s.y<1.0&&s.z<1.0)sh=shSua(s.xy,s.z);}
 float dif=max(dot(N,uL),0.0);float difR=dif*sh;
 vec3 amb,col;vec3 V=normalize(uEye-vW);
 if(uGfx>0.5){   // gráfico novo: luz do céu azulada na sombra, rebatida quente do chão, 4 faixas de luz e brilho de contorno no fim da tarde
  dif=floor(dif*4.0+0.55)/4.0*sh;   // as faixas são só da luz: a borda da sombra fica de fora, senão ela treme ao se mover
  amb=mix(vec3(0.46,0.40,0.34),vec3(0.52,0.62,0.82),N.y*0.5+0.5);
  amb=mix(amb,amb*vec3(0.8,0.93,1.25),(1.0-sh)*max(dot(N,uL)*1.5,0.4));
  col=base*(amb*0.9*uAmbC+uSunC*vec3(1.07,1.0,0.88)*dif*1.06);
  float rim=pow(1.0-max(dot(N,V),0.0),3.0)*max(dot(-V,uL)*0.6+0.4,0.0)*sh;col+=base*uSunC*rim*0.32;
  float lum=dot(col,vec3(0.299,0.587,0.114));col=max(mix(vec3(lum),col,1.2),0.0);
  if(skin){float lit=pid<242.5?uSkA.x:pid<243.5?uSkA.y:pid<244.5?uSkA.z:pid<245.5?uSkA.w:uSkB;lit=mix(lit,0.4,fW);vec3 Ls=uSunC*vec3(1.07,1.0,0.88)*1.06;col=base*mix(amb*0.9*uAmbC+Ls*0.56,amb*0.9*uAmbC+Ls*difR,lit)+base*uSunC*rim*0.18;}   // pele com textura: foto (já tem luz e sombra) leva só um toque da luz do jogo (lit 0,35); textura só de cor (L3D4) leva a luz inteira, sem faixas
 } else {
  dif=floor(dif*3.0+0.6)/3.0*sh;
  amb=mix(vec3(0.40,0.38,0.40),vec3(0.56,0.63,0.78),N.y*0.5+0.5);
  col=base*(amb*0.9*uAmbC+uSunC*dif);
 }
 if(uNight>0.01){vec3 lc=vec3(0.0);for(int k=0;k<8;k++){vec4 Lp=uLamp[k];float d=distance(vW,Lp.xyz);lc+=vec3(1.0,0.83,0.52)*Lp.w*(1.0-smoothstep(4.0,13.5,d));}
  col+=base*lc*uNight*(0.75+0.25*max(N.y,0.0));}
 if(uRef>0.5&&fl>0.1){   // estilo refinado: canto escurecido onde a parede encontra o chão + cores mais coesas (luz quente, sombra fria)
  bool wl=abs(N.y)<0.6;vec2 hu=(vW.xz+(wl?normalize(N.xz)*1.1:vec2(0.0))-uHMO.xy)*uHMO.zw;   // parede: chão do lado para onde ela olha (não o do outro lado do muro)
  if(hu.x>0.0&&hu.x<1.0&&hu.y>0.0&&hu.y<1.0){vec4 hc=texture2D(uHM,hu);float gh=(hc.r*65280.0+hc.g*255.0)/400.0-20.0;float a=vW.y-gh;
   if(wl){vec2 h2=(vW.xz+normalize(N.xz)*2.2-uHMO.xy)*uHMO.zw;vec4 c2=texture2D(uHM,h2);a=max(a,vW.y-((c2.r*65280.0+c2.g*255.0)/400.0-20.0));   // o chão mais baixo dos dois pontos (célula de 2 m pode cair dentro do lote vizinho)
    col*=mix(0.7,1.0,smoothstep(0.0,1.0,a));}
   else if(N.y>0.6&&a<0.25)col*=mix(1.0,0.9,hc.b);}   // chão junto de parede (b = perto de muro/casa)
  {float so=1.0-max(dot(N,uL),0.0)*sh;col=mix(col,col*vec3(1.06,1.02,0.86),so*0.7);float l2=dot(col,vec3(0.299,0.587,0.114));if(col.b>l2)col=mix(col,mix(vec3(l2)*vec3(1.03,1.0,0.94),col,0.5),so*0.8);}   // sombra menos azul (só tira o excesso de azul)
  float lm=dot(col,vec3(0.299,0.587,0.114));
  col=mix(col,col*vec3(1.06,1.0,0.9),smoothstep(0.45,0.95,lm)*0.7);
  col=mix(col,col*vec3(0.97,0.97,1.02),(1.0-smoothstep(0.08,0.42,lm))*0.5);
  col=max(mix(vec3(lm),col,1.08),0.0);}
 if(N.y>0.6){float ao=0.0;for(int k=0;k<12;k++){vec4 F=uFt[k];if(F.w<=0.0)continue;float dy=vW.y-F.y;   // sombra de contato: chão escurecido bem embaixo de cada pé (liga o personagem ao chão)
  ao=max(ao,F.w*(1.0-smoothstep(0.04,0.2,length(vW.xz-F.xz)))*(1.0-smoothstep(0.02,0.1,dy))*step(-0.35,dy));}
  col*=1.0-0.5*ao;}
 float dist=length(vW-uEye);
 float fog=smoothstep(uFogR.x,uFogR.y,dist);
 if(emit>0.0){col=mix(col,ec,emit);fog*=1.0-0.6*emit;}
 if(fl<0.03){col=base*uTint;fog=0.0;}
 else if(fl<0.06){col=base;fog=0.0;}
 else if(fl<0.1){col=base;fog*=0.5;}
 else if(fl<0.3){fog=0.45+0.1*N.y;}
 vec3 fogC=uFog;if(uGfx>0.5)fogC=mix(uFog,uFog*0.55+uSunC*0.5,pow(max(dot(-V,uL),0.0),6.0)*0.45);   // neblina mais clara e quente na direção do sol
 col=mix(col,fogC,fog);
 if(!skin)col=floor(col*uLv+bayer(gl_FragCoord.xy))/uLv;   // pele com textura sem redução de cores (mantém os detalhes da foto)
 gl_FragColor=vec4(col,1.0);}`;
const SVS = `attribute vec3 aP;attribute vec3 aN;uniform mat4 uSVP;varying float vD;${SKD}void main(){vec3 q=aP;${GPU_SKIN ? 'if(uSk>0.5){vec3 n;q=skP(vec4(aP,1.0),aN,n);}' : ''}vec4 p=uSVP*vec4(q,1.0);vD=p.z/p.w*0.5+0.5;gl_Position=p;}`;
const SFS = `precision highp float;varying float vD;vec4 pk(float d){vec4 e=fract(d*vec4(1.0,255.0,65025.0,16581375.0));e-=e.yzww*vec4(1.0/255.0,1.0/255.0,1.0/255.0,0.0);return e;}void main(){gl_FragColor=pk(vD);}`;
const PM = prog(VS, FS), PS = prog(SVS, SFS);
const LOC = { aP: gl.getAttribLocation(PM, 'aP'), aN: gl.getAttribLocation(PM, 'aN'), aC: gl.getAttribLocation(PM, 'aC'), aX: gl.getAttribLocation(PM, 'aX') };
const SLOC = { aP: gl.getAttribLocation(PS, 'aP') };
const SKL = GPU_SKIN ? { M: { aJ: gl.getAttribLocation(PM, 'aJ'), aWt: gl.getAttribLocation(PM, 'aWt'), uSk: gl.getUniformLocation(PM, 'uSk'), uSkF: gl.getUniformLocation(PM, 'uSkF'), uB: gl.getUniformLocation(PM, 'uB') },
  S: { aN: gl.getAttribLocation(PS, 'aN'), aJ: gl.getAttribLocation(PS, 'aJ'), aWt: gl.getAttribLocation(PS, 'aWt'), uSk: gl.getUniformLocation(PS, 'uSk'), uB: gl.getUniformLocation(PS, 'uB') } } : null;
// rosto da câmera pintado na malha dos 3D (18d): atlas numa unidade de textura só dele (a 9ª; com só 8, fica o oval)
const CARA_UNIT = gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) > 8 ? 8 : -1;
const UFC = { e: gl.getUniformLocation(PM, 'uFe'), c: gl.getUniformLocation(PM, 'uFc'), z: gl.getUniformLocation(PM, 'uFz'), s: gl.getUniformLocation(PM, 'uFS'), a: gl.getUniformLocation(PM, 'uFA') };
const SKINQ = [];   // personagens 3D deste quadro para desenhar com a pele na placa: { M, B (ossos), f (vaga da textura) }
// desenha os personagens da fila: main = passe principal (senão, sombra). Malha de repouso de cada modelo fica na placa (M.gpu), só os ossos mudam
function drawSkinQ(main) {
  if (!SKL || !SKINQ.length) return; const L = main ? SKL.M : SKL.S, aP = main ? LOC.aP : SLOC.aP;
  if (L.aJ >= 0) gl.enableVertexAttribArray(L.aJ); if (L.aWt >= 0) gl.enableVertexAttribArray(L.aWt); if (!main && L.aN >= 0) gl.enableVertexAttribArray(L.aN);
  gl.uniform1f(L.uSk, 1);
  for (const q of SKINQ) { const G = q.M.gpu;
    gl.bindBuffer(gl.ARRAY_BUFFER, G.vbo); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 20, 0);
    if (main) { if (q.fc && CARA_UNIT >= 0) { gl.uniform1i(UFC.a, CARA_UNIT); gl.uniform4fv(UFC.c, q.fc); gl.uniform4fv(UFC.e, q.fe); gl.uniform3f(UFC.z, q.fz[0], q.fz[1], q.fz[2]); gl.uniform1f(UFC.s, q.fz[2]); } else gl.uniform3f(UFC.z, 0, 1, -1);
      gl.vertexAttribPointer(LOC.aN, 3, gl.BYTE, true, 20, 12); gl.vertexAttribPointer(LOC.aC, 4, gl.UNSIGNED_BYTE, true, 20, 16); gl.vertexAttribPointer(LOC.aX, 1, gl.UNSIGNED_BYTE, false, 20, 15); gl.uniform1f(L.uSkF, q.f); }
    else if (L.aN >= 0) gl.vertexAttribPointer(L.aN, 3, gl.BYTE, true, 20, 12);
    gl.bindBuffer(gl.ARRAY_BUFFER, G.jvbo); if (L.aJ >= 0) gl.vertexAttribPointer(L.aJ, 4, gl.UNSIGNED_BYTE, false, 8, 0); if (L.aWt >= 0) gl.vertexAttribPointer(L.aWt, 4, gl.UNSIGNED_BYTE, true, 8, 4);
    gl.uniform4fv(L.uB, q.B); gl.drawArrays(gl.TRIANGLES, 0, G.n); if (main) { PERF.tri += G.n / 3; PERF.calls++; } }
  gl.uniform1f(L.uSk, 0); if (main) gl.uniform3f(UFC.z, 0, 1, -1);
  if (L.aJ >= 0) gl.disableVertexAttribArray(L.aJ); if (L.aWt >= 0) gl.disableVertexAttribArray(L.aWt); if (!main && L.aN >= 0) gl.disableVertexAttribArray(L.aN);
}
// malha de repouso do modelo na placa (uma vez): mesmos 20 bytes por vértice do resto do jogo + 8 bytes de ossos/pesos (outro buffer)
function skinUpload(M) {
  const { nT, IX, P, JI, JW, COL, UV, NV } = M, n = nT * 3, buf = new ArrayBuffer(n * 20), F = new Float32Array(buf), Bb = new Int8Array(buf), U8 = new Uint8Array(buf), J = new Uint8Array(n * 8);
  for (let t = 0; t < nT; t++) {
    const a = IX[t * 3] * 3, b = IX[t * 3 + 1] * 3, c = IX[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[c] - P[a], wy = P[c + 1] - P[a + 1], wz = P[c + 2] - P[a + 2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (let r = 0; r < 3; r++) { const vi = IX[t * 3 + r], q = vi * 3, k = t * 3 + r, oo = k * 5, bo = k * 20 + 12;
      F[oo] = P[q]; F[oo + 1] = P[q + 1]; F[oo + 2] = P[q + 2]; let mx = nx, my = ny, mz = nz; if (NV && NV[vi * 4 + 3] > 0) { const k_ = NV[vi * 4 + 3], g = vi * 4; mx += (NV[g] - mx) * k_; my += (NV[g + 1] - my) * k_; mz += (NV[g + 2] - mz) * k_; const s = Math.hypot(mx, my, mz) || 1; mx /= s; my /= s; mz /= s; }   // rosto liso (18e): normal suave
      Bb[bo] = Math.round(mx * 127); Bb[bo + 1] = Math.round(my * 127); Bb[bo + 2] = Math.round(mz * 127);
      if (UV) { const uu = UV[t * 6 + r * 2], vv = UV[t * 6 + r * 2 + 1]; U8[bo + 3] = uu & 255; U8[bo + 4] = uu >> 8; U8[bo + 5] = vv >> 8; U8[bo + 6] = vv & 255; U8[bo + 7] = F_SKIN; }
      else { U8[bo + 3] = 0; U8[bo + 4] = COL[t * 3]; U8[bo + 5] = COL[t * 3 + 1]; U8[bo + 6] = COL[t * 3 + 2]; U8[bo + 7] = F_PLAIN; }
      for (let i = 0; i < 4; i++) { J[k * 8 + i] = JI[vi * 4 + i]; J[k * 8 + 4 + i] = JW[vi * 4 + i]; } } }
  const vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, U8, gl.STATIC_DRAW);
  const jvbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, jvbo); gl.bufferData(gl.ARRAY_BUFFER, J, gl.STATIC_DRAW);
  return { vbo, jvbo, n };
}
const U = {}; ['uGfx', 'uVP', 'uSVP', 'uSM', 'uL', 'uEye', 'uFog', 'uFogR', 'uT', 'uPl', 'uGR', 'uLv', 'uShadowOn', 'uSunC', 'uAmbC', 'uTint', 'uNight', 'uLamp', 'uFade', 'uWin', 'uFt', 'uSNo', 'uRef', 'uHM', 'uHMO', 'uSkin', 'uSkin2', 'uSkin3', 'uSkin4', 'uSkin5', 'uSkA', 'uSkB'].forEach(k => U[k] = gl.getUniformLocation(PM, k));
const SU = { uSVP: gl.getUniformLocation(PS, 'uSVP') };

function upload(B, dyn) {
  const vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(B.buf, 0, B.n * 20), dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
  return { vbo, n: B.n };
}
// malhas fixas com índice: vértices iguais (posição+normal+cor) viram um só; depois de abrir, o meshoptimizer junta triângulos
// do mesmo plano e mesma cor (sem mudar a aparência). Menos vértices para a placa de vídeo processar e menos memória.
const EXT_U32 = gl.getExtension('OES_element_index_uint');
function weldUpload(B) {
  const n = B.n; if (!n) return upload(B);
  const U = new Uint32Array(B.buf, 0, n * 5); let cap = 1; while (cap < n * 2) cap <<= 1;
  const tab = new Int32Array(cap).fill(-1), out = new Uint32Array(n * 5), idx = new Uint32Array(n); let nv = 0;
  for (let i = 0; i < n; i++) { const o = i * 5, a = U[o], b = U[o + 1], c = U[o + 2], d = U[o + 3], e = U[o + 4];
    let h = (Math.imul(a, 0x9E3779B1) ^ Math.imul(b, 0x85EBCA77) ^ Math.imul(c, 0xC2B2AE3D) ^ Math.imul(d, 0x27D4EB2F) ^ Math.imul(e, 0x165667B1)) >>> 0; h = (h ^ (h >>> 15)) & (cap - 1);
    for (;;) { const j = tab[h]; if (j < 0) { tab[h] = nv; const q = nv * 5; out[q] = a; out[q + 1] = b; out[q + 2] = c; out[q + 3] = d; out[q + 4] = e; idx[i] = nv++; break; }
      const q = j * 5; if (out[q] === a && out[q + 1] === b && out[q + 2] === c && out[q + 3] === d && out[q + 4] === e) { idx[i] = j; break; } h = (h + 1) & (cap - 1); } }
  { const F = new Float32Array(out.buffer, 0, nv * 5); let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;   // caixa da malha (vértices únicos, sem laço extra)
    for (let i = 0; i < nv; i++) { const o = i * 5, x = F[o], y = F[o + 1], z = F[o + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    B.bb = [x0, y0, z0, x1, y1, z1]; }
  if (nv > 65535 && !EXT_U32) return upload(B);
  const vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(out.buffer, 0, nv * 20), gl.STATIC_DRAW);
  const big = nv > 65535, ibo = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, big ? idx : Uint16Array.from(idx), gl.STATIC_DRAW);
  return { vbo, ibo, n, it: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, nv, n0: n, simp: { idx, pos: new Float32Array(out.buffer, 0, nv * 5) } };
}
function bbOf(B) { const f = B.f, bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < B.n; i++) { const o = i * 5; for (let k = 0; k < 3; k++) { const v = f[o + k]; if (v < bb[k]) bb[k] = v; if (v > bb[3 + k]) bb[3 + k] = v; } } return bb; }
function drawM(m) { if (m.ibo) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ibo); gl.drawElements(gl.TRIANGLES, m.n, m.it, 0); } else gl.drawArrays(gl.TRIANGLES, 0, m.n); }
const SIMP = window.__simp = { done: 0, tri0: 0, tri1: 0 };
function simplifyLater() {   // depois de abrir, o meshoptimizer roda num Web Worker (outra linha de execução): a tela não trava nem um pouco
  const srcEl = document.getElementById('mdc-meshopt');
  if (!srcEl || !EXT_U32 || typeof Worker === 'undefined') return;
  const todo = meshes.filter(c => c.m.simp).map(c => c.m); if (!todo.length) { SIMP.all = true; return; }
  let wk = null;
  try {   // o worker é o próprio meshoptimizer (texto guardado na página) + este pedacinho que recebe e devolve as malhas
    const main = "onmessage = e => { const d = e.data; MeshoptSimplifier.ready.then(() => { let ix = null; try { ix = MeshoptSimplifier.simplify(d.idx, d.pos, 5, 0, 0.002, ['LockBorder', 'ErrorAbsolute'])[0]; } catch (er) {} postMessage({ id: d.id, ix }, ix ? [ix.buffer] : []); }); };";
    const url = URL.createObjectURL(new Blob([srcEl.textContent, '\n', main], { type: 'text/javascript' }));
    wk = new Worker(url); URL.revokeObjectURL(url);
  } catch (e) { console.warn('simplify worker', e); return; }
  let next = 0, pend = 0;
  const send = () => { while (next < todo.length && pend < 2) { const m = todo[next], S_ = m.simp; m.simp = null;   // 2 por vez: o worker nunca fica parado e a memória não dobra
      wk.postMessage({ id: next, idx: S_.idx, pos: S_.pos }, [S_.idx.buffer, S_.pos.buffer]); next++; pend++; } };
  wk.onmessage = e => { const m = todo[e.data.id], ix = e.data.ix; pend--;
    SIMP.tri0 += m.n / 3; if (ix && ix.length && ix.length < m.n) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.it === gl.UNSIGNED_INT ? ix : Uint16Array.from(ix), gl.STATIC_DRAW); m.n = ix.length; }
    SIMP.tri1 += m.n / 3; SIMP.done++;
    if (SIMP.done >= todo.length) { SIMP.all = true; wk.terminate(); } else send(); };
  wk.onerror = e => { console.warn('simplify worker', e.message); SIMP.all = true; wk.terminate(); };
  setTimeout(send, 1500);
}
const meshes = [];
let totalV = 0;
const LOD_R = () => LITE ? 120 : 180;   // até essa distância o chão usa a malha fina
await LOADY(84, 'Acendendo os postes');   // tela de carregamento: atualiza e deixa a tela respirar
for (const c of chunks.values()) {
  const m = weldUpload(c.B); meshes.push({ m, cx: c.cx, cz: c.cz, bb: c.B.bb || bbOf(c.B) }); totalV += c.B.n; c.B = null;
}
for (const c of TERRAIN_CH) { if (!c.B.n) continue;   // chão do bairro: fino (lod 1) ou grosso (lod 2)
  const m = weldUpload(c.B); meshes.push({ m, cx: c.cx, cz: c.cz, bb: c.B.bb || bbOf(c.B), lod: c.lod }); if (c.lod === 1) totalV += c.B.n; c.B = null; }
for (const c of chunksD.values()) {   // detalhes das casas: só perto (DET_R) e fora da sombra
  if (!c.B.n) continue;
  const m = weldUpload(c.B); meshes.push({ m, cx: c.cx, cz: c.cz, bb: c.B.bb || bbOf(c.B), det: true }); totalV += c.B.n; c.B = null;
}
// estilo refinado: mapa de alturas do chão (a cada 1 m) para escurecer o pé das paredes; azul = perto de muro/parede
let HM_TEX = null, HM_O = [0, 0, 0, 0];
const REF_ON = () => ESTILO_REF && pixel === 1 && !LITE;   // estilo refinado só no gráfico HD (nos outros, com pixel grande, os contornos ficam grossos e estranhos)
function buildHM() { const st = 2, x0 = EX0, z0 = EZ0, w = Math.ceil((EX1 - EX0) / st), hgt = Math.ceil((EZ1 - EZ0) / st), px = new Uint8Array(w * hgt * 4);
  const wallG = new Uint8Array(w * hgt); for (const d of DIVISA) { const L = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]); for (let t = 0; t <= L; t += 0.5) { const x = d.a[0] + (d.b[0] - d.a[0]) * t / (L || 1), z = d.a[1] + (d.b[1] - d.a[1]) * t / (L || 1), i = Math.floor((x - x0) / st), j = Math.floor((z - z0) / st); if (i >= 0 && j >= 0 && i < w && j < hgt) wallG[j * w + i] = 1; } }
  for (const h of W.houses) { const c = Math.cos(h[4]), s_ = Math.sin(h[4]); for (let u = -h[2] / 2; u <= h[2] / 2; u += 0.5) for (const v of [-h[3] / 2, h[3] / 2]) for (const [uu, vv] of [[u, v], [v * h[2] / h[3], u * h[3] / h[2]]]) { const x = h[0] + c * uu - s_ * vv, z = h[1] + s_ * uu + c * vv, i = Math.floor((x - x0) / st), j = Math.floor((z - z0) / st); if (i >= 0 && j >= 0 && i < w && j < hgt) wallG[j * w + i] = 1; } }
  for (let j = 0; j < hgt; j++) for (let i = 0; i < w; i++) { const gh = groundAt(x0 + (i + 0.5) * st, z0 + (j + 0.5) * st), v = Math.max(0, Math.min(65535, Math.round((gh + 20) * 400))), o = (j * w + i) * 4;
    px[o] = v >> 8; px[o + 1] = v & 255; let near = 0; for (let dj = -1; dj <= 1 && !near; dj++) for (let di = -1; di <= 1; di++) { const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < w && b < hgt && wallG[b * w + a]) { near = 1; break; } } px[o + 2] = near ? 255 : 0; px[o + 3] = 255; }
  gl.activeTexture(gl.TEXTURE2); HM_TEX = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, HM_TEX); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, hgt, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  HM_O = [x0, z0, 1 / (w * st), 1 / (hgt * st)]; }
// estilo refinado: contorno escuro nas bordas dos objetos (passa a imagem pronta por um filtro que olha a profundidade de cada pixel)
const POST = (() => { if (!ESTILO_REF) return null; const DT = gl.getExtension('WEBGL_depth_texture'); if (!DT) return null;
  const vs = 'attribute vec2 aP;varying vec2 vU;void main(){vU=aP*0.5+0.5;gl_Position=vec4(aP,0.0,1.0);}';
  const fs = `precision highp float;varying vec2 vU;uniform sampler2D uC;uniform sampler2D uD;uniform vec2 uPx;uniform vec2 uNF;
   float lz(float d){float z=d*2.0-1.0;return 2.0*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x));}
   void main(){vec4 cA=texture2D(uC,vU);vec3 c=cA.rgb;float d0=texture2D(uD,vU).r;if(d0>0.99999){gl_FragColor=vec4(c,cA.a);return;}
    float z0=lz(d0),zl=lz(texture2D(uD,vU-vec2(uPx.x,0.0)).r),zr=lz(texture2D(uD,vU+vec2(uPx.x,0.0)).r),zd=lz(texture2D(uD,vU-vec2(0.0,uPx.y)).r),zu=lz(texture2D(uD,vU+vec2(0.0,uPx.y)).r);
    float e=max(abs(zl+zr-2.0*z0),abs(zu+zd-2.0*z0))/z0;float q=z0*z0*0.00004;float k=smoothstep(0.016+q,0.05+q*2.0,e)*(1.0-smoothstep(45.0,110.0,z0));
    gl_FragColor=vec4(mix(c,c*0.42,k*0.85)*cA.a,cA.a);}`;
  const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const o = { p, vb, aP: gl.getAttribLocation(p, 'aP'), uC: gl.getUniformLocation(p, 'uC'), uD: gl.getUniformLocation(p, 'uD'), uPx: gl.getUniformLocation(p, 'uPx'), uNF: gl.getUniformLocation(p, 'uNF'), w: 0, h: 0, fb: gl.createFramebuffer(), ct: gl.createTexture(), dt: gl.createTexture() };
  o.ensure = () => { if (o.w === cv.width && o.h === cv.height) return; o.w = cv.width; o.h = cv.height;
    gl.bindTexture(gl.TEXTURE_2D, o.ct); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, o.w, o.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const t of [o.ct]) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
    gl.bindTexture(gl.TEXTURE_2D, o.dt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT, o.w, o.h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, o.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.ct, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, o.dt, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
  o.draw = (near, far) => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.DEPTH_TEST); gl.colorMask(true, true, true, true); gl.useProgram(o.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.ct); gl.uniform1i(o.uC, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, o.dt); gl.uniform1i(o.uD, 1);
    gl.uniform2f(o.uPx, 1 / o.w, 1 / o.h); gl.uniform2f(o.uNF, near, far);
    gl.bindBuffer(gl.ARRAY_BUFFER, o.vb); gl.enableVertexAttribArray(o.aP); gl.vertexAttribPointer(o.aP, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disableVertexAttribArray(o.aP);
    gl.enable(gl.DEPTH_TEST); gl.activeTexture(gl.TEXTURE0); };
  return o; })();
// telão do palco: depois de tudo desenhado, zera o alfa só onde o telão aparece (teste de profundidade: quem está na frente
// continua opaco). O canvas tem alfa e o iframe do vídeo fica atrás dele (18c), então o vídeo aparece por esse buraco.
const TEL_HOLE = (() => {
  const vs = 'attribute vec3 aP;uniform mat4 uVP;void main(){gl_Position=uVP*vec4(aP,1.0);}', fs = 'precision mediump float;void main(){gl_FragColor=vec4(0.0);}';
  const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); return o; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  const vb = gl.createBuffer(), aP = gl.getAttribLocation(p, 'aP'), uVP = gl.getUniformLocation(p, 'uVP');
  return { draw(VP, C) { const [a, b, c, d] = C; gl.useProgram(p); gl.uniformMatrix4fv(uVP, false, VP);
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...a, ...b, ...c, ...a, ...c, ...d]), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 0, 0);
    gl.colorMask(true, true, true, true); gl.depthMask(false); gl.depthFunc(gl.LEQUAL);   // cor 0 e alfa 0 (alfa pré-multiplicado) gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -4);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true); gl.depthFunc(gl.LESS); } };
})();
// frustum test: a box is hidden only if all 8 corners are outside the same clip plane
function boxVisible(M, bb) {
  let out = [0, 0, 0, 0, 0];
  for (let i = 0; i < 8; i++) {
    const x = bb[i & 1 ? 3 : 0], y = bb[i & 2 ? 4 : 1], z = bb[i & 4 ? 5 : 2];
    const cx = M[0] * x + M[4] * y + M[8] * z + M[12], cy = M[1] * x + M[5] * y + M[9] * z + M[13], cw = M[3] * x + M[7] * y + M[11] * z + M[15];
    if (cx < -cw) out[0]++; if (cx > cw) out[1]++; if (cy < -cw) out[2]++; if (cy > cw) out[3]++; if (cw < 0.1) out[4]++;
  }
  return !out.some(n => n === 8);
}
const groundM = upload(ground), farM = upload(farB);
totalV += ground.n + farB.n;
const dynB = new Builder(1 << 14); const dynVBO = gl.createBuffer();
const skyMB = new Builder(1 << 12); const skyMVBO = gl.createBuffer();   // mensagem do criador (sem sombra)

const PERF = window.__perf = { tri: 0, calls: 0, stri: 0, js: 0 };
function bindMain(m) {
  gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo);
  gl.vertexAttribPointer(LOC.aP, 3, gl.FLOAT, false, 20, 0);
  gl.vertexAttribPointer(LOC.aN, 3, gl.BYTE, true, 20, 12);
  gl.vertexAttribPointer(LOC.aC, 4, gl.UNSIGNED_BYTE, true, 20, 16);
  gl.vertexAttribPointer(LOC.aX, 1, gl.UNSIGNED_BYTE, false, 20, 15);   // byte livre depois da normal: parte baixa do u da pele com textura
}
function bindShadow(m) { gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo); gl.vertexAttribPointer(SLOC.aP, 3, gl.FLOAT, false, 20, 0); }

// shadow map
const SMS = 2048;
const GFX_NOVO = !/[?&]grafico=antigo/.test(location.search);   // gráfico novo (sombra azulada, sol quente, luz rebatida); ?grafico=antigo mostra o de antes
const smTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, smTex);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SMS, SMS, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
const smFB = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, smFB);
gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, smTex, 0);
const smRB = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, smRB); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, SMS, SMS);
gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, smRB);
const shadowOK = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
gl.bindFramebuffer(gl.FRAMEBUFFER, null);

