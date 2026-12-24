"""python hold.py <pid> <GB> : keeps the memory a render will still grow into, so that other programs which wait for free memory see it as taken. It gives back what the render takes, and ends with it"""
import sys,time,mmap
pid,need=sys.argv[1],float(sys.argv[2])*1e9; M=64<<20; held=[]
def rss():
    try: r=int(open(f'/proc/{pid}/statm').read().split()[1])*4096
    except (OSError,IndexError): sys.exit()
    return r or sys.exit()
open(f'/proc/self/oom_score_adj','w').write('1000')          # if anything has to go, this goes first
while True:
    n=max(0,int((need-rss())/M))
    while len(held)>n: held.pop().close()
    while len(held)<n and len(held)<200: b=mmap.mmap(-1,M); b[::4096]=b'x'*(M//4096); held.append(b)
    if rss()>need*.97: need=0
    time.sleep(.4)
