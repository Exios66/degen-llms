#!/bin/bash
# fetch.sh : everything heavy, once, into the work folder: map/ and tiles/ (about 700 MB) and the satellite pictures. Run it again and it fetches only what is missing
set -e; mkdir -p tiles
python map.py
[ -f sat_wide.npy ] || python sat.py
SCAN=NV_ClarkCo_2_B22          # USGS 3DEP, flown in 2022
one(){ [ -s "$8" ] || python lidar.py "$1" "$2" "$3" "$4" "$5" "$6" "$7" "$8"; }; export -f one
{ for x in -1300 -600 100 800; do for y in -900 -200 500 1200 1900 2600; do echo "$x $((x+700)) $y $((y+700)) 0.7 11 tiles/n_${x}_$y.npz"; done; done          # the south Strip, 0.7 m
  for x in -2700 -1300 100 1500; do for y in 3300 4700 6100 7500 8900; do echo "$x $((x+1400)) $y $((y+1400)) 1.4 10 tiles/m_${x}_$y.npz"; done; done          # on to downtown, 1.4 m
  echo "-20 110 180 960 0 13 tiles/tram.npy"; } | xargs -P3 -L1 bash -c 'one '$SCAN' "$@"' _          # the tram, coaster and bridges as bare points
