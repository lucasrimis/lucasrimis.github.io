# Mede o rosto de cada personagem 3D (para o "Minha cara" no 18d): triângulos presos na cabeça, virados para a frente e com cor de pele
# na textura (tom medido no meio do rosto, em Lab); queixo com barba entra; careca: altura no máximo 1,3x a largura.
# uso (de fonte/modelos): python3 rosto_3d.py  -> imprime o CARA_ROSTO para colar em src/18d-cara.js
import sys, numpy as np, cv2, json
sys.path.insert(0,'.')
import importlib.util
src=open('transplante_maos_3d.py').read(); src=src[:src.index("rb, rt, db, dt")]
ns={'__file__':'transplante_maos_3d.py'}; exec(src, ns); load=ns['load']
R={}
for k in ['lucas3d','kiko3d','camila3d','carlos3d','miguel3d','manoel3d','biblia3d']:
    M=load(f'../../personagens/{k}.bin'); tex=cv2.imread(f'../../personagens/{k}.jpg'); H,W=tex.shape[:2]
    names=M['names']; hset=[i for i,n in enumerate(names) if 'Head' in n or 'Eye' in n]
    P,IX=M['P'],M['IX']
    dom=M['JI'][np.arange(len(P)),M['JW'].argmax(1)]; hv=np.isin(dom,hset)&(M['JW'].max(1)>=128)
    tri=hv[IX].all(1); T=IX[tri]; A,B,C=P[T[:,0]],P[T[:,1]],P[T[:,2]]; c=(A+B+C)/3; n=np.cross(B-A,C-A); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    uv=M['UV'][tri].mean(1)
    def col(flip):
        xs=(uv[:,0]*(W-1)).astype(int).clip(0,W-1); ys=(((1-uv[:,1]) if flip else uv[:,1])*(H-1)).astype(int).clip(0,H-1)
        return tex[ys,xs]
    x0,x1=c[:,0].min(),c[:,0].max(); y0,y1=c[:,1].min(),c[:,1].max(); hh=y1-y0; cx=(x0+x1)/2
    front=n[:,2]>0.35
    best=None
    for flip in (False,True):
        cl=col(flip); lab=cv2.cvtColor(cl.reshape(-1,1,3).astype(np.uint8),cv2.COLOR_BGR2Lab).reshape(-1,3).astype(float)
        core=front&(np.abs(c[:,0]-cx)<(x1-x0)*0.12)&(c[:,1]>y0+hh*0.25)&(c[:,1]<y0+hh*0.5)   # bochecha/nariz
        med=np.median(lab[core],0); d=np.hypot(lab[:,1]-med[1],lab[:,2]-med[2]); dL=np.abs(lab[:,0]-med[0])
        skin=front&(d<14)&(dL<45)
        sc=(med[1]>132)+(med[2]>135)  # pele tem a,b positivos
        if best is None or sc>best[0] or (sc==best[0] and skin.sum()>best[1].sum()): best=(sc,skin,flip,med)
    sc,skin,flip,med=best
    s=c[skin]
    if len(s)<30: print(k,'poucos',len(s)); continue
    fx0,fx1=np.percentile(s[:,0],[1.5,98.5]); fy0,fy1=np.percentile(s[:,1],[1.5,98.5])
    fw=fx1-fx0; fc=(fx0+fx1)/2
    chin=c[front&(np.abs(c[:,0]-fc)<fw*0.18)&(c[:,1]<fy0+fw*0.6)][:,1]   # queixo (com barba): o mais baixo de frente perto do meio
    if len(chin): fy0=min(fy0,np.percentile(chin,1))
    fy1=min(fy1,fy0+fw*1.3)   # careca: a testa não sobe pelo topo da cabeça
    zt=c[front&(np.abs(c[:,0]-cx)<(x1-x0)*0.3)][:,2].max()
    R[k]=dict(cx=round(float((fx0+fx1)/2),4),cy=round(float((fy0+fy1)/2),4),w=round(float(fx1-fx0),4),h=round(float(fy1-fy0),4),z=round(float(zt),4),flip=flip,n=int(len(s)),headW=round(float(x1-x0),4),headH=round(float(hh),4))
    print(k,R[k])
json.dump(R,open('/tmp/rostos.json','w'),indent=1)
print('const CARA_ROSTO = { ' + ', '.join(f"{k}: [{v['cx']}, {v['cy']}, {v['w']}, {v['h']}]" for k, v in R.items()) + ' };')
