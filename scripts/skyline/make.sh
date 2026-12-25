#!/bin/bash
# make.sh : from what fetch.sh brought to city.blend and the sky (about 20 minutes, 6 GB of memory)
set -e; node places.mjs .
[ -f far.pkl ] || { python prep.py -1300 1500 -900 3300 0.7 'tiles/n_*.npz' near; python prep.py -2700 2900 3300 10300 1.4 'tiles/m_*.npz' far; }          # scan and outlines -> solids, trees, cars, bare earth
[ -f far_g.png ] || python ground.py          # the ground's colour: satellite, sharpened with the scan
python mkskins.py; python pictures.py; python glow.py          # hotel fronts; screens; every street lamp and the light it throws
[ -f sky.npz ] || python skybake.py          # the sky for every height of the sun
python build.py          # -> city.blend
