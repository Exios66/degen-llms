"""python fonts.py OUT : the lettering for signs in rooms, as plain .ttf for Blender, from the game's own docs/assets/fonts (needs fonttools and brotli). OUT is what FONTS names."""
import os, sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'docs', 'assets', 'fonts')


def main(out):
    os.makedirs(out, exist_ok=True)
    for name, file, weight in (('marc', 'marcellus-latin-400-normal', 0), ('yell', 'yellowtail-latin-400-normal', 0), ('fig', 'figtree-latin-wght-normal', 400), ('figb', 'figtree-latin-wght-normal', 700), ('figx', 'figtree-latin-wght-normal', 900)):
        f = TTFont(f'{SRC}/{file}.woff2'); f = instantiateVariableFont(f, {'wght': weight}) if weight else f; f.flavor = None; f.save(f'{out}/{name}.ttf'); print(name)


if __name__ == '__main__': main(sys.argv[1])
