# ruff: noqa: F821 (a part of shot.py: runs there with exec and shares its names)
# ---- leave out what this view can neither see nor mirror: a whole city is ten million triangles and more memory than there is
def thin(o,back):
    """drops the faces outside the view (farther than CLOSE), and on the plain far town those that look away from it"""
    me=o.data; nf,nl,nv=len(me.polygons),len(me.loops),len(me.vertices); g=lambda s,a,k,d,n:(lambda q:(s.foreach_get(a,q),q)[1])(np.empty(n*k,d)).reshape((n,k) if k>1 else (n,))
    V=g(me.vertices,'co',3,np.float32,nv); LV=g(me.loops,'vertex_index',1,np.int32,nl); S=g(me.polygons,'loop_start',1,np.int32,nf); L=g(me.polygons,'loop_total',1,np.int32,nf)
    M=np.array(o.matrix_world); C=(np.add.reduceat(V[LV],S,axis=0)/L[:,None])@M[:3,:3].T+M[:3,3]; dx,dy=C[:,0]-P['x'],C[:,1]-P['y']; d=np.hypot(dx,dy); ang=np.abs((np.arctan2(dx,dy)-be_+np.pi)%(2*np.pi)-np.pi)
    keep=(d<CLOSE)|(ang<hf+.06+np.minimum(400/np.maximum(d,1),.5))
    if back: N=g(me.polygons,'normal',3,np.float32,nf)@M[:3,:3].T; away=(N*(np.array([P['x'],P['y'],EYE])-C)).sum(1)<0; keep&=~(away&(d>back)&(C[:,2]>-800)); keep&=C[:,2]>-500
    cut=A.get('without',[]) if o.name.startswith('b_') else []          # low buildings beside the viewer that would only be a wall in the picture: [[west, east, south, north], ...]
    for w_,e_,s_,n_ in cut: keep&=~((C[:,0]>w_)&(C[:,0]<e_)&(C[:,1]>s_)&(C[:,1]<n_))
    if keep.mean()>.9 and not cut: return 0
    F=np.where(keep)[0]
    if not len(F): bpy.data.objects.remove(o); return nf
    l2=L[F]; s2=np.r_[0,np.cumsum(l2)[:-1]].astype(np.int32); li=np.repeat(S[F]-s2,l2)+np.arange(l2.sum()); lv=LV[li]; used,inv=np.unique(lv,return_inverse=True)
    n=bpy.data.meshes.new(me.name+'_v'); n.vertices.add(len(used)); n.vertices.foreach_set('co',V[used].ravel()); n.loops.add(len(lv)); n.loops.foreach_set('vertex_index',inv.astype(np.int32)); n.polygons.add(len(F)); n.polygons.foreach_set('loop_start',s2); n.polygons.foreach_set('loop_total',l2)
    n.polygons.foreach_set('material_index',g(me.polygons,'material_index',1,np.int32,nf)[F]); n.polygons.foreach_set('use_smooth',g(me.polygons,'use_smooth',1,bool,nf)[F]); [n.materials.append(m_) for m_ in me.materials]
    for u in me.uv_layers: n.uv_layers.new(name=u.name).data.foreach_set('uv',g(u.data,'uv',2,np.float32,nl)[li].ravel())
    for a in me.attributes:
        if a.name.startswith('.') or a.domain!='FACE' or a.data_type not in('FLOAT','FLOAT_COLOR'): continue
        c='color' if a.data_type=='FLOAT_COLOR' else 'value'; k=4 if c=='color' else 1; n.attributes.new(a.name,a.data_type,'FACE').data.foreach_set(c,g(a.data,c,k,np.float32,nf)[F].ravel())
    n.update(); o.data=n; bpy.data.meshes.remove(me); return nf-len(F)
CLOSE=float(A.get('close',900)); out_=0; tot_=0
for o in list(sc.objects):
    if o.hide_render and not o.name.startswith('src_'): bpy.data.objects.remove(o); continue
    if o.type=='MESH' and o.data.users==1 and len(o.data.polygons)>15000: n0=len(o.data.polygons); nm_=o.name; k_=thin(o,{'b_valley':700,'homes':700,'b_low':900,'b_far':900,'grove':700}.get(o.name.split('.')[0],0)); tot_+=n0; out_+=k_; A.get('mem') and print('  ',nm_,n0,'-',k_)
bpy.data.orphans_purge(do_recursive=True) if A.get('purge') else None
print('left out',out_,'of',tot_,'faces %.0fs'%(time.time()-t0))
