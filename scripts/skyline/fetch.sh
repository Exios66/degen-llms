cd /tmp/claude-0/s/318315499489/scratchpad/render; . bv/bin/activate; mkdir -p tiles
A=NV_ClarkCo_2_B22
# near: 0.7 m tiles, mid 1.4 m, far 4 m
{ for x in -1300 -600 100 800; do for y in -900 -200 500 1200 1900 2600; do echo "$x $((x+700)) $y $((y+700)) 0.7 11 tiles/n_${x}_$y.npz"; done; done
  for x in -2700 -1300 100 1500; do for y in 3300 4700 6100 7500 8900; do echo "$x $((x+1400)) $y $((y+1400)) 1.4 10 tiles/m_${x}_$y.npz"; done; done; } | xargs -P3 -I{} bash -c 'set -- {}; [ -f $7 ] || python lidar.py '$A' $1 $2 $3 $4 $5 $6 $7 > ${7%.npz}.log 2>&1'
ls tiles/*.npz | wc -l
