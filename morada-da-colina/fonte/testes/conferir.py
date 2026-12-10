# Conferência geral depois de mexer em ruas, calçadas, terrenos ou muros. Imprime um resumo:
#   erros        — erros de JavaScript na abertura
#   muroCalcada  — pontos de muro em cima da calçada (tem que ser 0)
#   chaoNaRua    — pontos de asfalto com chão aparecendo por cima (tem que ser 0 ou quase)
#   cruzamentos  — muros de casas diferentes se atravessando (tem que ser 0)
#   frestas      — trechos de borda de lote sem muro (exceto portão, parede de casa, calçada e lugares feitos à mão)
#   casasSobrepostas, casasNaCalcada
import asyncio, json, math
from playwright.async_api import async_playwright
from comum import abrir
async def main():
    errs = []
    async with async_playwright() as p:
        b, pg = await abrir(p, erros=errs)
        r = await pg.evaluate("""(()=>{const D=__divisa, out={};
          let bad=0; for(const w of D){const L=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]); for(let t=0.1;t<L-0.1;t+=0.25){const x=w.a[0]+(w.b[0]-w.a[0])*t/L, z=w.a[1]+(w.b[1]-w.a[1])*t/L; const f=__fieldEC(x,z); if(f&&f[0]<-0.05&&f[1]>0) bad++;}} out.muroCalcada=bad;
          let ch=0; for(let x=-400;x<420;x+=1) for(let z=-560;z<460;z+=1){ const f=__fieldEC(x,z); if(!f||f[1]>-0.2||f[0]>0) continue; if(__groundAt(x,z)>__roadY(x,z)+0.15) ch++; } out.chaoNaRua=ch;
          const I=(a,b,c_,d)=>{const r=[b[0]-a[0],b[1]-a[1]], s=[d[0]-c_[0],d[1]-c_[1]], den=r[0]*s[1]-r[1]*s[0]; if(Math.abs(den)<1e-9) return false; const t=((c_[0]-a[0])*s[1]-(c_[1]-a[1])*s[0])/den, u=((c_[0]-a[0])*r[1]-(c_[1]-a[1])*r[0])/den, la=Math.hypot(...r), lb=Math.hypot(...s); return t*la>0.1&&(1-t)*la>0.1&&u*lb>0.1&&(1-u)*lb>0.1;};
          let cr=0; for(let i=0;i<D.length;i++)for(let j=i+1;j<D.length;j++){const A=D[i],B=D[j]; if(A.h===B.h||Math.abs(A.a[0]-B.a[0])>12||Math.abs(A.a[1]-B.a[1])>12)continue; if(I(A.a,A.b,B.a,B.b)) cr++;} out.cruzamentos=cr;
          const G=__gates2, LM=__lmlots, grid=new Map(); for(const w of D){const k=Math.floor((w.a[0]+w.b[0])/20)*1000+Math.floor((w.a[1]+w.b[1])/20); (grid.get(k)||grid.set(k,[]).get(k)).push(w);}
          const dist=(x,z,w)=>{const dx=w.b[0]-w.a[0],dz=w.b[1]-w.a[1],L=dx*dx+dz*dz||1;let t=((x-w.a[0])*dx+(z-w.a[1])*dz)/L;t=Math.max(0,Math.min(1,t));return Math.hypot(w.a[0]+dx*t-x,w.a[1]+dz*t-z);};
          const cov=(x,z)=>{const gx=Math.floor(x/10), gz=Math.floor(z/10); for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const L=grid.get((gx+i)*1000+gz+j); if(L) for(const w of L) if(dist(x,z,w)<0.32) return true;} return false;};
          const inLM=(x,z)=>LM.some(Q=>{let pos=0,neg=0; for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i+1)%Q.length],c=(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]); if(c>-0.6)pos++; if(c<0.6)neg++;} return pos===Q.length||neg===Q.length;});
          const inH=(x,z)=>__houses.some(h=>{const dx=x-h[0],dz=z-h[1]; if(Math.abs(dx)>12||Math.abs(dz)>12) return false; const c=Math.cos(h[4]),s=Math.sin(h[4]); return Math.abs(dx*c+dz*s)<h[2]/2+0.4&&Math.abs(-dx*s+dz*c)<h[3]/2+0.4;});
          const gaps=[]; for(const l of __lots){ if(!l.L||l.L.length<3) continue; const P=l.L; let ar=0; for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length]; ar+=a[0]*b[1]-b[0]*a[1];}
            for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]); if(len<0.3) continue; let nx=(b[1]-a[1])/len, nz=-(b[0]-a[0])/len; if(ar<0){nx=-nx;nz=-nz;}
              let run=0, rs=null; const close=()=>{ if(run>=0.75) gaps.push([+rs[0].toFixed(1),+rs[1].toFixed(1),+run.toFixed(2)]); run=0; rs=null; };
              for(let s=0.3;s<len-0.3;s+=0.25){ let x=a[0]+(b[0]-a[0])*s/len, z=a[1]+(b[1]-a[1])*s/len; const f=__fieldEC(x,z); if(f&&f[0]<0.6){x-=nx*0.14;z-=nz*0.14;}
                const fe=__fieldEC(x,z); if((fe&&fe[0]<=0.02)||G.some(g=>Math.hypot(g.x-x,g.z-z)<1.95)||inLM(x,z)||inH(x,z)||cov(x,z)){close();continue;} if(!rs) rs=[x,z]; run+=0.25; } close(); } }
          gaps.sort((p,q)=>q[2]-p[2]); out.frestas={n:gaps.length, maiores:gaps.slice(0,8)};
          let onW=0; for(const h of __houses){ const c=Math.cos(h[4]), s=Math.sin(h[4]); for(const [u,v] of [[-0.45,-0.45],[0.45,-0.45],[0.45,0.45],[-0.45,0.45]]){ const f=__fieldEC(h[0]+c*u*h[2]-s*v*h[3], h[1]+s*u*h[2]+c*v*h[3]); if(f&&f[0]<0){onW++;break;} } } out.casasNaCalcada=onW;
          out.casas=__houses.length; out.lotes=__lots.length; return JSON.stringify(out);})()""")
        H = await pg.evaluate("__houses.map(h=>[h[0],h[1],h[2],h[3],h[4]])")
        await b.close()
    def corners(h):
        cx, cz, W, D, a = h; c, s = math.cos(a), math.sin(a); return [(cx + c*u - s*v, cz + s*u + c*v) for u, v in [(-W/2, -D/2), (W/2, -D/2), (W/2, D/2), (-W/2, D/2)]]
    def sat(A, B):
        for P in (A, B):
            for i in range(4):
                x1, z1 = P[i]; x2, z2 = P[(i + 1) % 4]; nx, nz = z2 - z1, x1 - x2
                pa = [nx*x + nz*z for x, z in A]; pb = [nx*x + nz*z for x, z in B]
                if max(pa) <= min(pb) + 1e-6 or max(pb) <= min(pa) + 1e-6: return False
        return True
    out = json.loads(r); out['casasSobrepostas'] = sum(1 for i in range(len(H)) for j in range(i + 1, len(H)) if abs(H[i][0]-H[j][0]) < 30 and abs(H[i][1]-H[j][1]) < 30 and sat(corners(H[i]), corners(H[j])))
    out['erros'] = errs[:5]
    for k, v in out.items(): print(f"{k}: {json.dumps(v, ensure_ascii=False)}")
asyncio.run(main())
