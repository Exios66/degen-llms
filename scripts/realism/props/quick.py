"""A picture in seconds without Cycles: points splatted into a depth buffer, sun with shadow, sky, a made-up reflection.
python quick.py out.png [-l] [-a turn] [-p pitch] [-c cols] [-z zoom] NAME..."""
import sys,os,math,glob,importlib,time
W_=os.environ.get('WORK','/tmp/things'); H=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H,H+'/models']
import numpy as np, bpy, kit, reg
from PIL import Image
T={}
def tex(n):
    if n not in T:
        f=f'{W_}/lib/tex/{n}.webp'; T[n]=np.asarray(Image.open(f).convert('RGBA')).astype(np.float32)/255 if os.path.exists(f) else None
        if T[n] is not None and n.endswith('_c'): T[n]=T[n].copy(); T[n][...,:3]=np.where(T[n][...,:3]<=.04045,T[n][...,:3]/12.92,((T[n][...,:3]+.055)/1.055)**2.4)
    return T[n]
def arrays(g):
    V,F,M,A,C,U=kit.gather(g); N=kit.corner_normals(g,V,F,M,A)
    t=[];tm=[];i=0
    for f,m in zip(F,M):
        for j in range(1,len(f)-1): t.append((i,i+j,i+j+1)); tm.append(m)
        i+=len(f)
    lv=np.concatenate([np.array(f) for f in F]); return V[lv],N,C,U,np.array(t),np.array(tm)
def splat(P,t,W,Hh,dens,rng):
    a,b,c=P[t[:,0]],P[t[:,1]],P[t[:,2]]; ar=np.abs((b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0]))/2; k=np.ceil(ar*dens+1.5).astype(int); T_=np.repeat(np.arange(len(t)),k); u,v=rng.random(len(T_)),rng.random(len(T_)); s=u+v>1; u[s],v[s]=1-u[s],1-v[s]; return T_,1-u-v,u,v
def view(g,W,Hh,turn,pitch,zoom=1.,ss=2,seed=0,look=None,close=0):
    rng=np.random.default_rng(seed); P,N,C,U,t,tm=arrays(g); W*=ss;Hh*=ss; a,p=math.radians(turn),math.radians(pitch); R=np.array([[math.cos(a),-math.sin(a),0],[math.sin(a),math.cos(a),0],[0,0,1]]); P=P@R.T; N=N@R.T
    ground=P[:,2].min(); r=max(np.ptp(P[:,0]),np.ptp(P[:,1]))*1.6; n0=len(P)
    G=np.array([[-r,-r,ground],[r,-r,ground],[r,r,ground],[-r,r,ground]]); P=np.vstack([P,G]); N=np.vstack([N,np.tile([0,0,1.],(4,1))]); C=np.vstack([C,np.tile([.33,.32,.3,1],(4,1))]); U=np.vstack([U,np.zeros((4,2))]); t=np.vstack([t,[[n0,n0+1,n0+2],[n0,n0+2,n0+3]]]); tm=np.r_[tm,-1,-1]
    right=np.array([1,0,0.]); up=np.array([0,math.sin(p),math.cos(p)]); fw=np.array([0,math.cos(p),-math.sin(p)]); Q=np.stack([P@right,P@up,P@fw],-1); lo,hi=Q[:n0].min(0),Q[:n0].max(0); s=min(W/(hi[0]-lo[0]),Hh/(hi[1]-lo[1]))*.9*zoom; cx,cy=(lo+hi)[:2]/2 if look is None else (look@R.T@right,look@R.T@up)
    S=np.stack([(Q[:,0]-cx)*s+W/2,Hh/2-(Q[:,1]-cy)*s,Q[:,2]],-1); on=[(S[t][:,:,0].max(1)>0)&(S[t][:,:,0].min(1)<W)&(S[t][:,:,1].max(1)>0)&(S[t][:,:,1].min(1)<Hh)][0]
    names=kit.NAMES; sun=np.array([-.45,-.62,.72]); sun/=np.linalg.norm(sun); sx=np.cross(sun,[0,0,1]);sx/=np.linalg.norm(sx); sy=np.cross(sx,sun); L=np.stack([P@sx,P@sy,-(P@sun)],-1); l0,l1=L[:n0].min(0),L[:n0].max(0); sm=1500; ls=sm/max(l1[0]-l0[0],l1[1]-l0[1])
    def alpha(T_,w0,w1,w2):
        k=np.ones(len(T_),bool)
        for mm,fn in(('p_leaf','leaf_c'),('p_flame','flame_c')):
          lf=tm[T_]==names.index(mm)
          if lf.any(): q=t[T_[lf]]; uv=U[q[:,0]]*w0[lf,None]+U[q[:,1]]*w1[lf,None]+U[q[:,2]]*w2[lf,None]; X=tex(fn); h=X.shape[0]; k[lf]=X[np.clip(((1-uv[:,1])*h).astype(int),0,h-1),np.clip((uv[:,0]*h).astype(int),0,h-1),3]>.45
        return k
    t2=t[:-2]; LL=np.stack([(L[:,0]-l0[0])*ls,(L[:,1]-l0[1])*ls,L[:,2]],-1); T_,w0,w1,w2=splat(LL,t2,sm,sm,1.5,rng); k=alpha(T_,w0,w1,w2)&~np.isin(tm[T_],[names.index('p_glass')]); T_,w0,w1,w2=T_[k],w0[k],w1[k],w2[k]; q=t2[T_]; X=LL[q[:,0]]*w0[:,None]+LL[q[:,1]]*w1[:,None]+LL[q[:,2]]*w2[:,None]; D=np.full(sm*sm,1e9); ix=np.clip(X[:,1].astype(int),0,sm-1)*sm+np.clip(X[:,0].astype(int),0,sm-1); np.minimum.at(D,ix,X[:,2])
    ids=np.where(on)[0]; T_,w0,w1,w2=splat(S,t[ids],W,Hh,2.6,rng); T_=ids[T_]; k=alpha(T_,w0,w1,w2); T_,w0,w1,w2=T_[k],w0[k],w1[k],w2[k]; q=t[T_]; W_=(w0[:,None],w1[:,None],w2[:,None]); I=lambda A:A[q[:,0]]*W_[0]+A[q[:,1]]*W_[1]+A[q[:,2]]*W_[2]
    X=I(S); px=X[:,0].astype(int);py=X[:,1].astype(int); k=(px>=0)&(px<W)&(py>=0)&(py<Hh); glass=tm[T_]==names.index('p_glass'); k2=k&~glass
    def visible(k):
        idx=py[k]*W+px[k]; dz=X[k,2]; o=np.argsort(-dz,kind='stable'); B=np.full(W*Hh,-1); B[idx[o]]=np.where(k)[0][o]; return B
    gn=np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]])@fw; back=(gn>1e-10)&~np.isin(tm,[names.index('p_leaf'),names.index('p_flame')]); B=visible(k2&~back[T_]); B2=visible(k2); B=np.where(B<0,B2,B); ok=B>=0; b=B[ok]
    def shade(b):
        q=t[T_[b]]; w=(w0[b,None],w1[b,None],w2[b,None]); J=lambda A:A[q[:,0]]*w[0]+A[q[:,1]]*w[1]+A[q[:,2]]*w[2]; n=J(N); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9; gn=np.cross(P[q[:,1]]-P[q[:,0]],P[q[:,2]]-P[q[:,0]]); BK=((gn@fw)>1e-9)&~np.isin(tm[T_[b]],[-1,names.index('p_leaf'),names.index('p_flame')]); m=tm[T_[b]]; c=J(C)[:,:3].copy(); uv=J(U); rough=np.full(len(b),.6); metal=np.zeros(len(b)); glow=np.zeros(len(b)); clear=np.zeros(len(b))
        flipn=(n@fw)>0; n[flipn&(m==names.index('p_leaf'))]*=-1
        for i in np.unique(m):
            if i<0: continue
            d=kit.MATS[names[i]]; z=m==i; rough[z]=d['rough']; metal[z]=d['metal']; glow[z]=d.get('glow',0); clear[z]=d.get('clear',0)
            if d['tex']:
                X_=tex(d['tex'].lstrip('=')+'_c')
                if X_ is not None: h,wd=X_.shape[:2]; at=d['tex'][0]=='='; y=uv[z] if at else uv[z]/d['size']; c[z]*=X_[((1-y[:,1])*h).astype(int)%h,(y[:,0]*wd).astype(int)%wd,:3]
        lp=J(LL); ix=np.clip(lp[:,1].astype(int),0,sm-1)*sm+np.clip(lp[:,0].astype(int),0,sm-1); lit=(lp[:,2]<=D[ix]+.012+.004*r)|(lp[:,0]<0)|(lp[:,1]<0)|(lp[:,0]>=sm)|(lp[:,1]>=sm)
        dif=np.clip(n@sun,0,1)*lit; dif=np.where(m==names.index('p_leaf'),.45*dif+.3*lit,dif); sky=.32+.30*n[:,2]; rf=fw-2*(n@fw)[:,None]*n; hz=rf[:,2]; env=np.where(hz>0,.35+.9*np.clip(1-hz,0,1)**3+.9*(np.abs(hz-.55)<.09),.10+.12*np.clip(1+hz*3,0,1)); envr=np.clip(.45+.3*hz,.1,1); rr=np.clip(rough*1.8,0,1); env=env*(1-rr)+envr*rr; spec=np.clip(rf@sun,0,1)**(2/np.clip(rough,.05,1)**2.5)*lit*(1.4/np.clip(rough,.12,1))
        fr=.04+.96*np.clip(1-np.abs(n@fw),0,1)**5; col=c*(1-metal)[:,None]*(2.6*dif*np.array([[1,.95,.86]]).T+sky*np.array([[.85,.95,1.1]]).T).T
        F=np.where(metal[:,None]>.5,c,(fr*np.maximum(1-rough,clear))[:,None]); col=col+F*(env+spec)[:,None]+c*glow[:,None]*.8; col=np.where(glow[:,None]>0,c*np.minimum(glow,2.)[:,None],col); col[BK]=(1.5,0,1.5); return col
    im=np.tile(np.array([.42,.5,.6]),(W*Hh,1)); im[ok]=shade(b)
    g_=k&glass
    if g_.any():
        BG=visible(g_); z=BG>=0; f=BG[z]; depth=np.where(ok,X[np.maximum(B,0),2],1e9)[z]; fr=X[f,2]<depth; w_=np.where(z)[0][fr]; f=f[fr]; n=I(N)[f] if False else N[t[T_[f],0]]; fre=.05+.95*np.clip(1-np.abs(n@fw),0,1)**4; ca=C[t[T_[f],0]]; im[w_]=im[w_]*ca[:,:3]*(1-ca[:,3:])+ca[:,:3]*ca[:,3:]*.6; im[w_]=im[w_]*(1-fre[:,None])+.75*fre[:,None]
    im=im.reshape(Hh,W,3).reshape(Hh//ss,ss,W//ss,ss,3).mean((1,3)); im=im*.85; im=im*(2.51*im+.03)/(im*(2.43*im+.59)+.14); return (np.clip(im,0,1)**(1/2.2)*255).astype(np.uint8)
if __name__=='__main__':
    a=sys.argv[1:]; out=a.pop(0); K=dict(turn=28,pitch=14,zoom=1.); cols=0; low=False; names=[]; w=0; look=None
    while a:
        x=a.pop(0)
        if x=='-l': low=True
        elif x=='-c': cols=int(a.pop(0))
        elif x=='-w': w=int(a.pop(0))
        elif x=='-x': look=np.array([float(v) for v in a.pop(0).split(',')])
        elif x in('-a','-p','-z'): K[{'-a':'turn','-p':'pitch','-z':'zoom'}[x]]=float(a.pop(0))
        else: names.append(x)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for f in sorted(glob.glob(H+'/models/*.py')): importlib.import_module(os.path.basename(f)[:-3])
    L=[]
    for n in names: L+=[k for k,v in reg.REG.items() if v['fn'].__module__==n[:-1]] if n.endswith('.') else [n]
    J=[(n,lo) for n in L for lo in((False,True) if low else (False,))]; cols=cols or max(1,math.ceil(math.sqrt(len(J)*1.4))); w=w or min(1900//cols,1500); h=int(w*(.8 if len(J)>1 else .75)); im=Image.new('RGB',(w*cols,h*-(-len(J)//cols)))
    from PIL import ImageDraw,ImageFont
    d=ImageDraw.Draw(im); ft=ImageFont.truetype(os.environ.get('FONTS','fonts')+'/fig.ttf',15)
    done={}
    for i,(n,lo) in enumerate(J):
        t0=time.time(); n,_,tn=n.partition('@'); K['turn']=float(tn) if tn else 28.
        if (n,lo) in done: g=done[n,lo]
        else: g=done[n,lo]=kit.G(lo=lo,seed=reg.REG[n]['seed']); reg.REG[n]['fn'](g)
        tr=sum(len(f)-2 for p in g.parts for f in p.f); x,y=i%cols*w,i//cols*h
        im.paste(Image.fromarray(view(g,w,h,look=look,**K)),(x,y)); V=np.vstack([p.v for p in g.parts if p.f]); s=np.ptp(V,axis=0); d.text((x+6,y+4),f"{n}{' lo' if lo else ''}  {s[0]:.2f} x {s[1]:.2f} x {s[2]:.2f} m  {tr} tris",fill='white',font=ft); print(n,tr,f'{time.time()-t0:.1f}s',flush=True); im.save(out)
    im.save(out)
