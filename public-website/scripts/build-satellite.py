"""
Downloads and stitches the satellite zoom stack for the aerial descent (run once; output is committed as static files).

  python3 scripts/build-satellite.py

Reads src/intro/config/geo-route.json, works out which web-map tiles each zoom level needs for the camera path
(for screens up to 2200x1400; larger screens see the level below at the edges), downloads them from EOX's Sentinel-2 cloudless WMTS, stitches one image per level into
public/assets/geo/ and writes public/assets/geo/levels.json with each image's position in web-map pixel space.
"""
import json, math, os, sys, time, io, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
route = json.load(open(os.path.join(ROOT, 'src/intro/config/geo-route.json')))
OUT = os.path.join(ROOT, 'public/assets/geo')
os.makedirs(OUT, exist_ok=True)
LAYER = route['imagery']['layer']
UA = {'User-Agent': 'rathinam-public-website-build/0.1'}
VIEW_W, VIEW_H = 2200, 1400
FADE = 0.6  # must match FADE_IN in src/intro/geo/route.ts

def merc(lat, lon):  # normalised Mercator 0..1
    x = (lon + 180) / 360
    s = math.sin(math.radians(lat))
    y = 0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)
    return x, y

def smooth(t):
    t = max(0.0, min(1.0, t))
    return t * t * t * (t * (t * 6 - 15) + 10)

def centre(Z):  # mirrors src/intro/geo/route.ts
    stops = route['stops']
    if Z <= stops[0]['z']: return merc(stops[0]['lat'], stops[0]['lon'])
    for a, b in zip(stops, stops[1:]):
        if Z <= b['z']:
            t = smooth((Z - a['z']) / (b['z'] - a['z']))
            ax, ay = merc(a['lat'], a['lon']); bx, by = merc(b['lat'], b['lon'])
            return ax + (bx - ax) * t, ay + (by - ay) * t
    return merc(stops[-1]['lat'], stops[-1]['lon'])

def fetch(z, x, y):
    url = f'https://tiles.maps.eox.at/wmts/1.0.0/{LAYER}/default/g/{z}/{y}/{x}.jpg'
    for attempt in range(4):
        try:
            return Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read())).convert('RGB')
        except Exception as e:
            time.sleep(1 + attempt)
    raise RuntimeError(url)

levels = []
for z in route['levels']:
    world = 256 * 2 ** z
    xs, ys = [], []
    # Every view the camera takes while this level is on screen (from z-FADE, where it fades in, to z+2, where it hands over).
    steps = 40
    for i in range(steps + 1):
        Z = z - FADE + (2 + FADE) * i / steps
        cx, cy = centre(Z)
        scale = 2 ** (Z - z)  # level pixels per screen pixel inverse
        half_w, half_h = VIEW_W / 2 / scale, VIEW_H / 2 / scale
        xs += [cx * world - half_w, cx * world + half_w]
        ys += [cy * world - half_h, cy * world + half_h]
    tx0, tx1 = int(max(min(xs), 0) // 256), int(min(max(xs), world - 1) // 256)
    ty0, ty1 = int(max(min(ys), 0) // 256), int(min(max(ys), world - 1) // 256)
    while (tx1 - tx0 + 1) * (ty1 - ty0 + 1) > 300:
        tx0 += 1; tx1 -= 1; ty0 += 1; ty1 -= 1
    tiles = [(x, y) for y in range(ty0, ty1 + 1) for x in range(tx0, tx1 + 1)]
    print(f'z{z}: {tx1 - tx0 + 1}x{ty1 - ty0 + 1} tiles', flush=True)
    img = Image.new('RGB', ((tx1 - tx0 + 1) * 256, (ty1 - ty0 + 1) * 256))
    with ThreadPoolExecutor(4) as pool:
        for (x, y), tile in zip(tiles, pool.map(lambda t: fetch(z, *t), tiles)):
            img.paste(tile, ((x - tx0) * 256, (y - ty0) * 256))
    name = f'level-{z}.webp'
    # Never more than 4096 px on a side (GPU texture limit on many phones); record the scale if reduced.
    k = min(1.0, 4096 / max(img.size))
    if k < 1: img = img.resize((round(img.width * k), round(img.height * k)), Image.LANCZOS)
    img.save(os.path.join(OUT, name), quality=62, method=6)
    levels.append({'z': z, 'src': f'/assets/geo/{name}', 'x': tx0 * 256, 'y': ty0 * 256,
                   'w': (tx1 - tx0 + 1) * 256, 'h': (ty1 - ty0 + 1) * 256})

json.dump({'imagery': route['imagery'], 'levels': levels}, open(os.path.join(OUT, 'levels.json'), 'w'), indent=2)
print('done')
