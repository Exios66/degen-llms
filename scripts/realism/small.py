"""python small.py : the pictures of the materials once more in small, for low graphics and phones: docs/assets/world/tex/NAME.webp -> tex/low/NAME.webp. Run it whenever tex/ has changed."""
import os
from PIL import Image
T = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../docs/assets/world/tex"); os.makedirs(T + "/low", exist_ok=True); names = [f for f in os.listdir(T) if f.endswith(".webp")]
for f in os.listdir(T + "/low"):
    if f not in names: os.remove(f"{T}/low/{f}")
for f in names:
    a, b = f"{T}/{f}", f"{T}/low/{f}"
    if os.path.exists(b) and os.path.getmtime(b) > os.path.getmtime(a): continue
    im = Image.open(a); colour = f.endswith("_c.webp"); art = f.startswith("p_art") or f.startswith("art"); k = min(1, (768 if art else 384 if colour else 256) / max(im.size)); im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).save(b, quality=72 if colour else 78, method=6)
print(len(names), "pictures,", sum(os.path.getsize(f"{T}/low/{f}") for f in names) // 1024, "KB small,", sum(os.path.getsize(f"{T}/{f}") for f in names) // 1024, "KB large")
