"""The open map and the terrain -> map/*.parquet, map/dem.npz (about 110 MB, once). python map.py [name ...]
Overture Maps, release 2026-12-16.0 (buildings, roads, land use, water; ODbL), read row group by row group from its public bucket; AWS Terrain Tiles (USGS 3DEP and SRTM)"""
import io, os, re, sys
from concurrent.futures import ThreadPoolExecutor as Pool
import numpy as np, requests, pyarrow as pa, pyarrow.compute as pc, pyarrow.parquet as pq
from PIL import Image
BUCKET = 'https://overturemaps-us-west-2.s3.amazonaws.com/'; RELEASE = 'release/2026-12-16.0/'
CITY = (-115.235, 36.035, -115.095, 36.215); VALLEY = (-115.36, 35.955, -115.0, 36.28)
WANT = {
    'b': ('theme=buildings/type=building/', 'id,geometry,names,height,num_floors,class,has_parts,sources', CITY),
    'p': ('theme=buildings/type=building_part/', 'id,geometry,names,height,min_height,num_floors', CITY),
    'w': ('theme=buildings/type=building/', 'geometry,names,height,num_floors', VALLEY),
    'seg': ('theme=transportation/type=segment/', 'id,subtype,class,geometry,names,routes', CITY),
    'infra': ('theme=base/type=infrastructure/', 'subtype,class,geometry,names,height,source_tags', CITY),
    'landuse': ('theme=base/type=land_use/', 'subtype,class,geometry,names,source_tags', CITY),
    'water': ('theme=base/type=water/', 'subtype,class,geometry,names', CITY),
}
class Far(io.RawIOBase):
    """a file in the bucket, read in pieces"""
    def __init__(self, url): self.url = url; self.at = 0; self.s = requests.Session(); self.n = int(self.s.head(url, timeout=30).headers['content-length'])
    def seekable(self): return True
    def readable(self): return True
    def tell(self): return self.at
    def seek(self, o, whence=0): self.at = (0, self.at, self.n)[whence] + o; return self.at
    def read(self, k=-1):
        if k < 0: k = self.n - self.at
        if k == 0: return b''
        for _ in range(4):
            r = self.s.get(self.url, headers={'Range': f'bytes={self.at}-{self.at + k - 1}'}, timeout=90)
            if r.status_code == 206: self.at += len(r.content); return r.content
        raise OSError(f'{self.url}: {r.status_code}')
    def readinto(self, b): d = self.read(len(b)); b[:len(d)] = d; return len(d)
def keys(prefix):
    out = []; tok = ''
    while True:
        t = requests.get(BUCKET, params={'list-type': '2', 'prefix': RELEASE + prefix, **({'continuation-token': tok} if tok else {})}, timeout=60).text
        out += re.findall(r'<Key>(.*?)</Key>', t); m = re.search(r'<NextContinuationToken>(.*?)<', t)
        if not m: return out
        tok = m[1]
def table(prefix, cols, box):
    def groups(k):
        md = pq.ParquetFile(Far(BUCKET + k), pre_buffer=False).metadata; nm = [md.row_group(0).column(i).path_in_schema for i in range(md.num_columns)]; at = {n: nm.index('bbox.' + n) for n in ('xmin', 'xmax', 'ymin', 'ymax')}; hit = []
        for i in range(md.num_row_groups):
            s = {n: md.row_group(i).column(j).statistics for n, j in at.items()}
            if s['xmin'].min < box[2] and s['xmax'].max > box[0] and s['ymin'].min < box[3] and s['ymax'].max > box[1]: hit.append((k, i))
        return hit
    def part(a):
        t = pq.ParquetFile(Far(BUCKET + a[0]), pre_buffer=False).read_row_group(a[1], columns=[*cols.split(','), 'bbox']); b = t['bbox'].combine_chunks(); x, y = b.field('xmin'), b.field('ymin')
        return t.filter(pc.and_(pc.and_(pc.greater(x, box[0]), pc.less(x, box[2])), pc.and_(pc.greater(y, box[1]), pc.less(y, box[3]))))
    with Pool(24) as ex: hits = [h for g in ex.map(groups, keys(prefix)) for h in g]
    with Pool(6) as ex: return pa.concat_tables(list(ex.map(part, hits)), promote_options='permissive')
def terrain():
    """zoom 10, tiles 182-186 by 399-403, metres above the sea; x0, y0: the global pixel of D[0,0]"""
    def tile(xy): a = np.asarray(Image.open(io.BytesIO(requests.get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/10/{xy[0]}/{xy[1]}.png', timeout=60).content)).convert('RGB')).astype(np.float64); return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    np.savez_compressed('map/dem.npz', D=np.block([[tile((x, y)) for x in range(182, 187)] for y in range(399, 404)]), x0=182 * 256, y0=399 * 256)
os.makedirs('map', exist_ok=True)
for name in sys.argv[1:] or [*WANT, 'dem']:
    if os.path.exists(f'map/{name}.' + ('npz' if name == 'dem' else 'parquet')): continue
    if name == 'dem': terrain(); print('dem'); continue
    t = table(*WANT[name]); pq.write_table(t, f'map/{name}.tmp'); os.replace(f'map/{name}.tmp', f'map/{name}.parquet'); print(name, t.num_rows, 'rows', flush=True)
