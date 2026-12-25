"""Write shader maths as Python: E(...) + - * / and functions become Math nodes."""
class T:
    def __init__(s,tree): s.t=tree; s.l=tree.links; s.n=tree.nodes; s.x=0
    def new(s,kind,**k):
        n=s.n.new(kind); s.x+=1; n.location=(s.x*20,-(s.x%40)*30)
        for a,b in k.items(): setattr(n,a,b)
        return n
    def set(s,sock,v):
        if isinstance(v,(E,)): s.l.new(v.s,sock)
        elif hasattr(v,'is_output'): s.l.new(v,sock)
        elif hasattr(sock.default_value,'__len__') and not hasattr(v,'__len__'): sock.default_value=[v]*len(sock.default_value)
        else: sock.default_value=v
    def m(s,op,*a,clamp=False):
        n=s.new('ShaderNodeMath',operation=op,use_clamp=clamp)
        for i,v in enumerate(a): s.set(n.inputs[i],v)
        return E(s,n.outputs[0])
    def attr(s,name,out='Fac'): n=s.new('ShaderNodeAttribute',attribute_name=name); return E(s,n.outputs[out])
    def rand(s,x,y=0,z=0,out='Value'):
        c=s.new('ShaderNodeCombineXYZ'); [s.set(c.inputs[i],v) for i,v in enumerate((x,y,z))]
        n=s.new('ShaderNodeTexWhiteNoise',noise_dimensions='3D'); s.l.new(c.outputs[0],n.inputs[0]); return E(s,n.outputs[out])
    def noise(s,vec,scale,detail=3): n=s.new('ShaderNodeTexNoise'); s.set(n.inputs['Vector'],vec); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=detail; return E(s,n.outputs[0])
    def mix(s,f,a,b):
        n=s.new('ShaderNodeMix',data_type='RGBA'); s.set(n.inputs[0],f); s.set(n.inputs[6],c4(a)); s.set(n.inputs[7],c4(b)); return E(s,n.outputs[2])
    def mul(s,c,f):
        n=s.new('ShaderNodeVectorMath',operation='SCALE'); s.set(n.inputs[0],c if isinstance(c,E) else c[:3]); s.set(n.inputs[3],f); return E(s,n.outputs[0])
    def ramp(s,f,stops):
        n=s.new('ShaderNodeValToRGB'); s.set(n.inputs[0],f); e=n.color_ramp.elements
        while len(e)<len(stops): e.new(.5)
        for q,(p,c) in zip(e,stops, strict=False): q.position=p; q.color=c4(c)
        return E(s,n.outputs[0])
def c4(c): return c if isinstance(c,E) else (*c[:3],1)
class E:
    def __init__(s,t,sock): s.t=t; s.s=sock
    def _o(op,r=False):
        return (lambda s,o:s.t.m(op,o,s)) if r else (lambda s,o:s.t.m(op,s,o))
    __add__=_o('ADD'); __radd__=_o('ADD',1); __sub__=_o('SUBTRACT'); __rsub__=_o('SUBTRACT',1); __mul__=_o('MULTIPLY'); __rmul__=_o('MULTIPLY',1); __truediv__=_o('DIVIDE'); __rtruediv__=_o('DIVIDE',1); __lt__=_o('LESS_THAN'); __gt__=_o('GREATER_THAN')
    def floor(s): return s.t.m('FLOOR',s)
    def fract(s): return s.t.m('FRACT',s)
    def abs(s): return s.t.m('ABSOLUTE',s)
    def pow(s,p): return s.t.m('POWER',s,p)
    def clamp(s): return s.t.m('ADD',s,0,clamp=True)
def srgb(h):
    f=lambda c:(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4); return tuple(f(((h>>k)&255)/255) for k in(16,8,0))
