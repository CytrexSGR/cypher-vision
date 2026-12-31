"""renderer.py <cdp port> <bericht.json>: adds the WebGL renderer name of the probe browser to the report."""
import sys,json,asyncio,urllib.request,websockets
port,report=sys.argv[1:3]
async def main():
    t=[x for x in json.load(urllib.request.urlopen(f'http://127.0.0.1:{port}/json')) if x['type']=='page'][0]
    async with websockets.connect(t['webSocketDebuggerUrl'],max_size=None) as w:
        x="(()=>{const g=document.createElement('canvas').getContext('webgl2');if(!g)return null;const e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER)})()"
        await w.send(json.dumps({'id':1,'method':'Runtime.evaluate','params':{'expression':x,'returnByValue':True}}))
        while True:
            m=json.loads(await asyncio.wait_for(w.recv(),20))
            if m.get('id')==1: return m['result']['result'].get('value')
try: name=asyncio.run(main())
except Exception as e: name=f'unknown ({type(e).__name__})'
r=json.load(open(report)); r['renderer']=name
if 'NVIDIA' not in str(name): r['errors'].append(f'probe_remote: the browser did not render on the NVIDIA card ({name})')
json.dump(r,open(report,'w'),indent=1,ensure_ascii=False)
