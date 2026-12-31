"""/maschinen: what the groove boxes of the studio play, for the note highway. Read only.
State of the boxes (running pattern, pending launches, swing, mutes, channel faders): GET maschine/stand. Strip faders: GET lage.
Notes: the playback file the studio wrote for its core (swing, conditions and probability already applied), read from disk, so note
content costs the studio nothing; a file is parsed once and again only when a newer one appears.
Per box and track: {platz, spur, rolle, swing, fill, laeufe:[{muster, ab, bis, laenge, by_beat, einlauf, schleife, passe}]}.
A lauf runs from beat ab (up to bis, if a change is pending). passe are its different passes {n:[[beat, length, velocity, pitch or drum
code]], f?, l?}; einlauf and schleife point into them: pass n after the launch plays einlauf for n==0, else schleife[(n-1) % len]
(by_beat: always schleife[floor(start/laenge) % len]); f is the fill variant, l the last pass before a change."""
import os,re,glob,json,time,threading

STREIFEN={1:'deck/1',2:'deck/2',3:'pad/1',4:'pad/2',5:'place/5',6:'place/6',7:'place/7',8:'place/8'}
# words that may appear on screen; everything else (sound and device names) stays in the studio
TONROLLEN=('bass','lead','pad','keys','stab','chord','bells','fx','pluck','organ','strings','noise','siren','riser','fall','choir','sample')
SCHLAG={'kick':'bd','snare':'sd','clap':'cp','hat':'hh','hats':'hh','tops':'hh','open':'oh','tom':'tom','toms':'tom','rim':'rim',
        'ride':'rd','crash':'cr','conga':'perc','shaker':'sh','metal':'perc','perc':'perc','drums':'perc'}
SPUR_WORT={'kick':'bd','rim':'rim','boom kick':'bd','snare':'sd','clap':'cp','closed hat':'hh','pedal hat':'hh','open hat':'oh',
           'low tom':'lt','mid tom':'mt','high tom':'ht','crash':'cr','cymbal':'cr','ride':'rd','ride bell':'rd','cowbell':'cb','clave':'perc'}

def rolle(spur):
    klang=(spur.get('klang') or '').lower(); label=(spur.get('label') or '').lower()
    if klang.startswith('tk-'): return 'sample'
    if label=='acid' or re.search(r'bass|lowline|rawline|rb338',klang): return 'bass'
    if label in TONROLLEN or label in SCHLAG or label=='break': return label
    return 'synth'

def _trommel(name):
    n=(name or '').lower()
    return SPUR_WORT.get(n) or ('tom' if 'tom' in n else 'hh' if 'hat' in n else 'perc')

def _noten(ev,P,ton_name):
    """[beat, ton, velocity, art] with art 1 on, 0 off, 2 off of the note that crosses the end of the pass -> [beat, length, velocity, voice]"""
    r=[]
    for e in ev:
        if e[3]!=1: continue
        an,ton,vel=e[0],e[1],e[2]
        aus=min((x[0] for x in ev if x[3]==0 and x[1]==ton and x[0]>an),default=None)
        if aus is None:
            spaet=next((x[0] for x in ev if x[3]==2 and x[1]==ton),None)
            aus=P+spaet if spaet is not None else P
        r.append([round(an,4),round(max(aus-an,.05),4),round(vel/127,3),ton_name(ton)])
    r.sort(key=lambda x:x[0])
    return r

def _stimme(spur,r):
    """tone number -> what the client gets: a drum code, or the pitch"""
    face=spur.get('face') or {}
    if face.get('kind')=='drum':
        lanes={l['ton']:l['name'] for l in face.get('lanes',[])}
        return lambda t:_trommel(lanes.get(t))
    if face.get('kind')=='slice' or r=='break': return lambda t:'break'
    if r in SCHLAG: return lambda t:SCHLAG[r]
    return int

def _zelle(zelle,ton_name):
    P=zelle['pass_beats']; passe=[]; schon={}
    def lege(p):
        d={'n':_noten(p.get('n') or [],P,ton_name)}
        for k in ('f','l'):
            if k in p: d[k]=_noten(p[k],P,ton_name)
        s=json.dumps(d)
        if s not in schon: schon[s]=len(passe); passe.append(d)
        return schon[s]
    ein=lege(zelle.get('einlauf') or {}); schleife=[lege(p) for p in zelle.get('schleife') or []]
    return {'laenge':P,'by_beat':1 if zelle.get('by_beat') else 0,'einlauf':ein,'schleife':schleife,'passe':passe}

def _zu(k): return bool(k) and (k.get('mute') or (k.get('fader_db') is not None and k['fader_db']<=-60))

def bahnen(stand,lage,wiedergabe,merk=None):
    """the tracks of the groove boxes that are running and can be heard. merk: a dict that keeps unrolled cells of this playback file"""
    regler=(lage or {}).get('regler') or {}
    spuren={s.get('id'):s for s in (wiedergabe or {}).get('spuren',[]) if s.get('mzellen')}
    merk={} if merk is None else merk
    out=[]
    for platz,box in sorted((stand or {}).items()):
        if not box or not str(platz).isdigit(): continue
        platz=int(platz)
        if regler.get(STREIFEN.get(platz,'')+'/fader',0)<=-50: continue
        kanal=box.get('kanal') or {}
        if _zu(kanal.get('master')): continue
        for i,spur in enumerate(box.get('spuren') or []):
            lauf=spur.get('lauf') or {}; w=lauf.get('wartend')
            if _zu(kanal.get(str(i+1))): continue
            teile=[]
            if lauf.get('muster') is not None: teile.append((lauf['muster'],lauf.get('ab_beat') or 0,w['ab_beat'] if w else None))
            if w and w.get('muster') is not None: teile.append((w['muster'],w['ab_beat'],None))
            if not teile: continue
            zellen=(spuren.get(spur.get('spur_id')) or {}).get('mzellen') or []
            r=rolle(spur); laeufe=[]
            for muster,ab,bis in teile:
                if not (0<muster<=len(zellen)) or not zellen[muster-1]: continue
                k=(spur.get('spur_id'),muster,r)
                if k not in merk: merk[k]=_zelle(zellen[muster-1],_stimme(spur,r))
                laeufe.append({'muster':muster,'ab':ab,'bis':bis,**merk[k]})
            if laeufe: out.append({'platz':platz,'spur':i+1,'rolle':r,'swing':box.get('swing'),'fill':box.get('fill') or 0,'laeufe':laeufe})
    return out

class Quelle:
    """the live reader. lies(path) is a GET on the studio. One read every 1.5 s for the boxes and one every 3 s for the faders,
    however many clients ask: at most one read a second. A short outage keeps the last answer, after 30 s it is empty"""
    def __init__(s,lies,ordner,uhr=time.monotonic):
        s.lies,s.ordner,s.uhr=lies,ordner,uhr
        s.gelesen={}                                 # path -> (tried at, got at, data)
        s.datei=(None,None,{})                       # (path, mtime) -> parsed playback, unrolled cells
        s.schloss=threading.Lock()
    def _studio(s,pfad,alt):
        versucht,gut,d=s.gelesen.get(pfad,(-1e9,-1e9,None))
        jetzt=s.uhr()
        if jetzt-versucht>=alt-1e-6:
            try: d,gut=s.lies(pfad),jetzt
            except Exception: pass
            s.gelesen[pfad]=(jetzt,gut,d)
        return d if jetzt-gut<=30 else None
    def _wiedergabe(s):
        """the newest playback of the live studio (audition and export runs write others)"""
        dateien=[]
        for f in glob.glob(s.ordner+'/wiedergabe-*.json'):
            m=re.fullmatch(r'wiedergabe-(\d+)\.json',os.path.basename(f))
            if m: dateien.append((int(m[1]),f))
        for _,f in sorted(dateien,reverse=True)[:8]:
            try:
                k=(f,os.stat(f).st_mtime_ns)
                if k==s.datei[0]: return s.datei[1],s.datei[2]
                d=json.load(open(f))
            except (OSError,ValueError): continue    # being written or gone: the next older one
            if d.get('live') and any(x.get('mzellen') for x in d.get('spuren',[])):
                d={'spuren':[x for x in d['spuren'] if x.get('mzellen')]}
                s.datei=(k,d,{}); return d,s.datei[2]
        return None,None
    def antwort(s):
        with s.schloss:
            try:
                stand=s._studio('maschine/stand',1.5)
                if not stand: return []
                lage=s._studio('lage',3)
                wie,merk=s._wiedergabe()
                if not wie: return []
                return bahnen(stand,lage,wie,merk)
            except Exception: return []
