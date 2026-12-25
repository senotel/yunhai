"""The six course photographs (Pexels, free licence): img/courses/<course>.webp. python3 tools/course_art.py
Horizon 29442888, Summit 7846485, Summit Intensive 17763689, Wayfinder 41327260, Trade Winds 12660613, Trade Winds Intensive 4118772."""
import io, os, urllib.request
from PIL import Image, ImageOps
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'img/courses'); os.makedirs(OUT, exist_ok=True)
for name, i, at in (('horizon', 29442888, (.5, .5)), ('summit', 7846485, (.2, .6)), ('rush', 17763689, (.5, .5)), ('way', 41327260, (.5, .6)), ('winds', 12660613, (.6, .6)), ('gale', 4118772, (.5, .6))):
    u = f'https://images.pexels.com/photos/{i}/pexels-photo-{i}.jpeg?auto=compress&cs=tinysrgb&w=3000'
    im = Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read())).convert('RGB')
    if name == 'rush': w, h = im.size; k = .6 * h; im = im.crop((int(w * .465 - k * .43), int(h - k), int(w * .465 + k * .43), h))   # the climbers above the words
    ImageOps.fit(im, (960, 1120), Image.LANCZOS, centering=at).save(f'{OUT}/{name}.webp', quality=66, method=6); print(name, im.size, os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'KB')
