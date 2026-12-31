import sys,json,time,asyncio,urllib.request,subprocess,websockets,numpy as np
port,url,disp,out,bars=sys.argv[1:6]; js=open(sys.argv[6]).read() if len(sys.argv)>6 else None; bars=[float(x) for x in bars.split()]
for i in range(60):
    try: t=[x for x in json.load(urllib.request.urlopen(f'http://127.0.0.1:{port}/json')) if x['type']=='page'][0]; break
    except Exception: time.sleep(.5)
async def main():
    rep={'url':url,'errors':[],'bilder':[]}
    async with websockets.connect(t['webSocketDebuggerUrl'],max_size=None) as w:
        n=0; pend={}
        async def read():
            async for m in w:
                m=json.loads(m)
                if 'id' in m:
                    f=pend.pop(m['id'],None)
                    if f and not f.done(): f.set_result(m)
                elif m.get('method')=='Runtime.exceptionThrown': d=m['params']['exceptionDetails']; rep['errors'].append((d.get('exception',{}).get('description') or d.get('text',''))[:400]+' @'+str(d.get('url',''))[-40:]+':'+str(d.get('lineNumber')))
                elif m.get('method')=='Runtime.consoleAPICalled' and m['params']['type'] in('error','warning'): rep['errors'].append(m['params']['type']+': '+' '.join(str(a.get('value',a.get('description','')))[:600] for a in m['params']['args']))
        asyncio.create_task(read())
        async def cmd(k,**p):
            nonlocal n; n+=1; f=asyncio.get_running_loop().create_future(); pend[n]=f; await w.send(json.dumps({'id':n,'method':k,'params':p})); return await asyncio.wait_for(f,40)
        async def ev(x): r=(await cmd('Runtime.evaluate',expression=x,returnByValue=True,awaitPromise=True))['result']; return r['result'].get('value') if 'exceptionDetails' not in r else 'JS: '+str(r['exceptionDetails'].get('exception',{}).get('description'))[:400]
        await cmd('Runtime.enable'); await cmd('Page.enable'); a=time.time(); await cmd('Page.navigate',url=url)
        for i in range(160):
            await asyncio.sleep(.5)
            try:
                if await asyncio.wait_for(ev('!!window.PARTS_DONE'),5) is True: break
            except asyncio.TimeoutError: pass   # an answer can get lost while the page changes its process
        rep['geladen_s']=round(time.time()-a,1); await asyncio.sleep(2)
        for i in range(26):                                                                       # the page comes up from black: no picture before that
            if await ev('!window.__blende?.isConnected') is True: break
            await asyncio.sleep(.5)
        if await ev('!!window.STREAM&&STREAM.sim') is True: await ev('1')
        b0=await ev('window.STREAM?(STREAM.setze?.(65),STREAM.sim?65:0):null'); sim=isinstance(b0,(int,float))   # no STREAM: a broken page or no stream=1
        if not sim: rep['errors'].append('probe: no window.STREAM on this page (broken before 16-stream, or probed without stream=1), pictures without waiting for bars')
        async def flash():
            p=await asyncio.create_subprocess_exec('ffmpeg','-v','error','-f','x11grab','-framerate','30','-video_size','1920x1080','-i',disp,'-t','14','-vf','scale=48:27,format=gray','-f','rawvideo','-',stdout=subprocess.PIPE); d,_=await p.communicate(); return np.frombuffer(d,np.uint8).reshape(-1,27,48).astype(float)/255
        fl=None
        for b in bars:
            while sim:
                jetzt=await ev('STREAM.bar()')
                if not isinstance(jetzt,(int,float)): rep['errors'].append('probe: STREAM.bar() gave '+str(jetzt)[:300]); sim=False
                elif jetzt>=b0+b-1: break
                else: await asyncio.sleep(.1)
            f=f'{out}/takt{b:g}.jpg'; subprocess.run(['ffmpeg','-v','error','-y','-f','x11grab','-video_size','1920x1080','-i',disp,'-frames:v','1','-vf','scale=1280:-1','-q:v','4',f]); rep['bilder'].append(f)
            if fl is None and b>=13: fl=asyncio.create_task(flash())
        rep['fps']=await ev('new Promise(r=>{let n=0,a=performance.now();const f=()=>{n++;performance.now()-a>4000?r(Math.round(n/4)):requestAnimationFrame(f)};f()})')
        F=await (fl or flash())
        lin=np.where(F<=.04045,F/12.92,((F+.055)/1.055)**2.4)                                    # flash check (WCAG): opposing changes of 10 % relative luminance on more than a quarter of the picture
        def flashes(x):
            ext=[x[0]]; k=[0]; d=0
            for i,v in enumerate(x):
                if d>=0 and v>ext[-1] or d<=0 and v<ext[-1]:
                    if d==0 and len(ext)==1 and abs(v-ext[0])<.1: continue
                    d=1 if v>ext[-1] else -1; ext[-1]=v; k[-1]=i
                    if len(ext)==1: ext=[x[0],v]; k=[0,i]
                elif abs(v-ext[-1])>=.1: d=-d; ext.append(v); k.append(i)
            return k[1:]
        cells=[flashes(lin[:,y,x]) for y in range(0,27,3) for x in range(0,48,4)]; per=np.zeros((len(cells),len(F)))
        for i,k in enumerate(cells): per[i,[j for j in k]]=1
        cum=np.cumsum(per,1); win=np.array([(cum[:,min(i+30,len(F)-1)]-cum[:,i])/2 for i in range(max(1,len(F)-30))]); q=(win>3).mean(1).max()
        rep['blitz']={'flaeche_ueber_3hz':round(float(q),3),'ok':bool(q<.25),'helligkeit_mittel':round(float(F.mean()),3)}
        rep['speicher']=await ev('typeof renderer!=="undefined"?({geometrien:renderer.info.memory.geometries,texturen:renderer.info.memory.textures,heapMB:Math.round(performance.memory.usedJSHeapSize/1e6)}):null')
        if js: rep['js']=await ev(js)
    rep['errors']=sorted(set(rep['errors']))[:25]; json.dump(rep,open(out+'/bericht.json','w'),indent=1,ensure_ascii=False); print(json.dumps(rep,indent=1,ensure_ascii=False))
asyncio.run(main())
