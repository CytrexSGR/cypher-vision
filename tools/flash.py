import subprocess,sys,numpy as np
disp,sec=sys.argv[1],sys.argv[2]
d=subprocess.run(['ffmpeg','-v','error','-f','x11grab','-framerate','30','-video_size','1920x1080','-i',disp,'-t',sec,'-vf','scale=48:27,format=gray','-f','rawvideo','-'],capture_output=True).stdout
F=np.frombuffer(d,np.uint8).reshape(-1,27,48)/255.; lin=np.where(F<=.04045,F/12.92,((F+.055)/1.055)**2.4)
def rev(x):
    out=[];lo=hi=x[0];d=0
    for i,v in enumerate(x):
        if d>=0: 
            hi=max(hi,v)
            if hi-v>=.1 and hi-0>=0: 
                if d==1 or hi-v>=.1: out.append(i)
                d=-1; lo=v; continue
        if d<=0:
            lo=min(lo,v)
            if v-lo>=.1: out.append(i); d=1; hi=v
    return out
C=[rev(lin[:,y,x]) for y in range(27) for x in range(48)]
n=len(F); per=np.zeros((len(C),n))
for i,k in enumerate(C): per[i,k]=1
c=np.cumsum(np.pad(per,((0,0),(1,0))),1); w=(c[:,30:]-c[:,:-30])/2; q=(w>3).mean(0)
print('area over 3 flashes/s: max',round(q.max(),3),'share of time over 25 %:',round((q>=.25).mean(),3)); m=lin.mean((1,2)); print('mean luminance range',m.min().round(3),m.max().round(3),'whole-picture reversals/s',len(rev(m))/(n/30))
