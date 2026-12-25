#!/bin/bash
# queue.sh [views.txt] : renders the views of the list one after the other, packs them and puts them into the game. What is done is skipped (delete web/NAME.done to do it again),
# what was stopped goes on where it was. A ring or a pane takes 7 GB of memory, a small picture of a stop 4 to 5: it waits until so much is free
HERE=$(cd "$(dirname "$0")"; pwd); LIST=${1:-$HERE/views.txt}; export MALLOC_ARENA_MAX=2; mkdir -p out web claim
say(){ echo "$(date +%T) $*" | tee -a queue.log; }
while :; do job=
  while IFS= read -r l; do [ -n "$l" ] && [ "${l:0:1}" != "#" ] || continue; n=${l%%|*}; [ -f "web/$n.done" ] && continue
    if mkdir "claim/$n" 2>/dev/null || ! kill -0 "$(cat "claim/$n/pid" 2>/dev/null || echo 999999)" 2>/dev/null; then echo $BASHPID > "claim/$n/pid"; job=$l; break; fi
  done < "$LIST"
  [ -n "$job" ] || break; IFS='|' read -r n at v <<< "$job"; IFS=, read -r x y g e <<< "$at"
  for try in 1 2 3 4 5; do [ -s "out/$n.layers.npz" ] && break
    while [ "$(awk '/MemAvailable/{print int($2/1e5)}' /proc/meminfo)" -lt "${NEED:-72}" ]; do sleep 5; done; say "$n, try $try"
    python "$HERE/shot.py" "{\"threads\":${THREADS:-4},\"keep\":1,\"gb\":${GB:-7},\"layers\":1,\"out\":\"out/$n.png\",\"at\":{\"x\":$x,\"y\":$y,\"ground\":$g,\"eye\":$e},$v}" > "out/$n.log" 2>&1 && break; sleep 5; done
  if python "$HERE/pack.py" "out/$n.layers.npz" "web/$n" 76 >> "out/$n.log" 2>&1 && python "$HERE/install.py" "web/$n" "$n" "$at" | tee -a queue.log; then rm "out/$n.layers.npz"; else say "$n FAILED, see out/$n.log"; fi
  touch "web/$n.done"
done; say "all done"
