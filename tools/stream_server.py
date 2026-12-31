#!/usr/bin/env python3
"""Server of the broadcast stage: stream_server.py [port]. Serves this checkout, read only.
/takt studio clock · /stand the programme's position (<data>/state.json) · /pegel channel levels of the studio ·
/graph?welt=<set> the wiring of a set (<data>/graphs/<set>.json, else graphen/ of this checkout) · /muster the pattern texts ·
/maschinen what the groove boxes play ·
/schritte the step map · /notiz a caption · /wuensche viewers' wishes ·
/griffe the DJ's knob work (griffe.json next to paths.media) · media.json and media/<file> from paths.media (only what
was cleared for the broadcast; list in freigabe.json) · media/<dir>/ of the worlds' own textures and models from
paths.world_media. Film and dance excerpts are never served. Port, studio address and folders: see docs/CONFIG.md."""
import os,sys,re,glob,json,time,urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0,os.path.join(ROOT,'tools')); import config, maschinen
CONF=config.resolved(config.load()); STUDIO=CONF['sound']['studio_url'].rstrip('/'); DATA=CONF['paths']['data']
FREI=CONF['paths']['media']; WORLD=CONF['paths']['world_media']
WELT_DIRS=('unterwasser-modelle','unterwasser-tex','hoehle-welt','hoehle')
def freigabe():
    """all cleared loops: freigabe.json and freigabe_*.json together"""
    r=[]
    for f in sorted(glob.glob(FREI+'/freigabe*.json')):
        try: r+=[x for x in json.load(open(f)) if os.path.exists(FREI+'/'+x['datei'])]
        except (OSError,ValueError): pass
    return r
PEGEL_URL=STUDIO+'/pegel?sek=1'; _pegel=[0.0,{'kanaele':{}}]
def pegel():
    """the studio's meters, read only: channel names and levels, cached 200 ms, silent studio or error -> no channels"""
    if time.monotonic()-_pegel[0]>=.2:
        try:
            k=json.loads(urllib.request.urlopen(PEGEL_URL,timeout=.4).read())['kanaele']
            r={n:{'max_db':v.get('max_db'),'median_db':v.get('median_db')} for n,v in k.items() if n=='master' or n.startswith('strom/')}
        except Exception: r={}
        _pegel[:]=[time.monotonic(),{'kanaele':r}]
    return _pegel[1]
_muster={}
def studio(pfad,alt):
    """a read of the studio, kept for <alt> seconds; an outage keeps the last answer"""
    z,d=_muster.get(pfad,(-1e9,None))
    if time.monotonic()-z>=alt:
        _muster[pfad]=(time.monotonic(),d)
        try: d=json.loads(urllib.request.urlopen(STUDIO+'/'+pfad,timeout=1.5).read())
        except Exception: pass
        _muster[pfad]=(time.monotonic(),d)
    return d
def muster():
    """the text of every pattern stream as it plays now"""
    r=[]
    for n in (1,2,3,5,6,7,9,10):
        d=studio(f'strudel?strom={n}',1.8)
        if d and d.get('text'): r.append({'strom':n,'text':d['text'],'zeit':d.get('zeit'),'ab_beat':(d.get('status') or {}).get('ab_beat')})
    return r
def _lies(pfad): return json.loads(urllib.request.urlopen(STUDIO+'/'+pfad,timeout=1.5).read())
QUELLE=maschinen.Quelle(_lies,os.environ.get('CYPHERDJ_ARR') or os.path.expanduser('~/.cache/cypherdj/arr'))
class H(SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=ROOT,**k)
    def antw(s,b,c=200):
        b=b if isinstance(b,bytes) else json.dumps(b).encode(); s.send_response(c); s.send_header('Content-Type','application/json'); s.send_header('Content-Length',str(len(b))); s.end_headers(); s.wfile.write(b)
    def translate_path(s,p):
        q=os.path.relpath(super().translate_path(p),ROOT); t=q.split('/')
        if t[0]=='media' and len(t)>2 and t[1] in WELT_DIRS: return os.path.join(WORLD,*t[1:])
        if t[0]=='media' and len(t)>1: return os.path.join(FREI,*t[1:])
        return os.path.join(ROOT,q)
    def do_GET(s):
        p=s.path.split('?')[0].strip('/')
        def datei(f,sonst):
            try: return open(f,'rb').read()
            except OSError: return sonst
        if p=='takt':
            try: u=json.loads(urllib.request.urlopen(STUDIO+'/lage',timeout=2).read())['uhr']; return s.antw({'beat':u['beat'],'bpm':u['bpm']})
            except Exception: return s.antw({},503)
        if p=='stand': return s.antw(datei(DATA+'/state.json',b'null'))
        if p=='pegel': return s.antw(pegel())
        if p=='graph':   # the wiring of a set; the file in the data folder wins over the one shipped with the checkout
            w=(re.search(r'[?&]welt=([a-z0-9_-]{1,40})(&|$)',s.path) or [None,None])[1]
            return s.antw(datei(f'{DATA}/graphs/{w}.json',datei(f'{ROOT}/graphen/{w}.json',b'null')) if w else b'null')
        if p=='muster': return s.antw(muster())
        if p=='maschinen': return s.antw(QUELLE.antwort())   # what the groove boxes play (tools/maschinen.py)
        if p=='schritte': return s.antw(studio('schritte',1.2) or {})
        if p=='notiz': return s.antw(datei(DATA+'/note.json',b'{}'))
        if p=='wuensche': return s.antw(datei(DATA+'/wishes.json',b'{}'))
        if p=='griffe': return s.antw(datei(os.path.dirname(FREI)+'/griffe.json',b'[]'))   # the DJ's knob work (16g-griffe)
        if p=='media.json':
            return s.antw([x['datei'] for x in freigabe() if x['datei'].startswith(('film_','wall_'))])   # the wall's clips; dancers and full-screen pieces are loaded by their own parts
        if p=='media/freigabe.json': return s.antw(freigabe())
        if p=='media/figures.json': return s.antw(datei(FREI+'/figures.json',b'{}'))   # own figures, optional
        if p in('tracks.json','marken.json'): return s.antw(b'null' if p[0]=='m' else b'[]')
        t=os.path.normpath(p).split('/')
        if not(p in('','index.html') or t[0] in('src','assets','vendor') or (t[0]=='media' and '..' not in t and (len(t)==2 or t[1] in WELT_DIRS))): return s.send_error(404)
        super().do_GET()
    def list_directory(s,p): s.send_error(404)
    def end_headers(s): s.send_header('Cache-Control','no-store'); super().end_headers()
    def log_message(s,*a): pass
if __name__=='__main__': import setup_routes; setup_routes.install(H); ThreadingHTTPServer(('127.0.0.1',int(sys.argv[1]) if len(sys.argv)>1 else CONF['stage']['port']),H).serve_forever()
