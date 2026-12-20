"""Generate the offline layers. Run with Python 3.9+, pyshp 2.3.1 and Shapely 2.
Pass the directory containing the extracted Natural Earth land files:
https://naturalearth.s3.amazonaws.com/{scale}m_physical/ne_{scale}m_land.zip
Run from the repository root. No Python packages are needed at runtime.
"""
import base64, json, sys
from pathlib import Path
import shapefile
import shapely as geo
from shapely.geometry import shape

def polygons(g):
    if g.is_empty:
        return
    if g.geom_type == 'Polygon':
        yield g
    elif hasattr(g,'geoms'):
        for child in g.geoms:
            yield from polygons(child)

def number(out,n):
    while n>=128:
        out.append((n&127)|128)
        n >>= 7
    out.append(n)

def encode(out,p,x,y,precision):
    rings=[]
    for ring in [p.exterior,*p.interiors]:
        pts=[]
        for a,b in ring.coords:
            point=(round((a-x)*precision),round((b-y)*precision))
            if not pts or pts[-1]!=point:
                pts.append(point)
        if len(pts)<4:
            if not rings:return
            continue
        rings.append(pts[:-1])
    number(out,len(rings))
    for pts in rings:
        number(out,len(pts))
        last=(0,0)
        for pt in pts:
            for d in (pt[0]-last[0],pt[1]-last[1]):
                number(out,d*2 if d>=0 else -d*2-1)
            last=pt

def layer(scale,size,precision):
    src=shapefile.Reader(str(Path(sys.argv[1])/f'ne_{scale}m_land.shp'))
    parts=[]
    for record in src.iterShapes():
        for p in polygons(shape(record.__geo_interface__)):
            parts.extend(polygons(p if p.is_valid else geo.make_valid(p)))
    tree=geo.STRtree(parts)
    tiles={}
    for y in range(-90,90,size):
        for x in range(-180,180,size):
            data=bytearray()
            box=geo.box(x,y,x+size,y+size)
            for idx in sorted(tree.query(box)):
                for p in polygons(geo.clip_by_rect(parts[idx],*box.bounds)):
                    encode(data,p,x,y,precision)
            if data:
                tiles[(y+90)//size*(360//size)+(x+180)//size]=base64.b64encode(data).decode()
    print(scale,len(tiles),sum(map(len,tiles.values())),file=sys.stderr)
    return dict(size=size,precision=precision,tiles=tiles)

layers=[layer(10,3,100000),layer(50,6,10000),layer(110,10,1000)]
page=Path('index.html')
s=page.read_text()
start=s.index('// BEGIN NATURAL EARTH')
end=s.index('// END NATURAL EARTH',start)
page.write_text(s[:start]+'// BEGIN NATURAL EARTH\nconst coastLayers='+json.dumps(layers,indent=1)+'\n'+s[end:])
