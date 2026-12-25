REG={}
def model(name,replaces='',tint=None,hang=False,seed=1,out=False,note='',**meta):
    """tint: material whose vertex colour may be exchanged; hang: does not stand on a floor; out: outdoors (studio light only)"""
    def d(f): REG[name]=dict(fn=f,replaces=replaces,tint=tint,hang=hang,seed=seed,out=out,note=note,**meta); return f
    return d
