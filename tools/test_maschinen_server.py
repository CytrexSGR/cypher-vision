#!/usr/bin/env python3
# python3 tools/test_maschinen_server.py : /maschinen (tools/maschinen.py) against a small studio: roles, swing from the playback, mutes, faders, pending launches, outage
import os,sys,json,tempfile
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import maschinen as M

lanes=[{'ton':36,'name':'Kick'},{'ton':42,'name':'Closed Hat'},{'ton':41,'name':'Low Tom'}]
def lauf(m,ab,w=None): return {'muster':m,'ab_beat':ab,'wartend':w,'durchlauf':0}
def spur(i,klang,label,l,face=None): return {'spur_id':i,'klang':klang,'label':label,'lauf':l,'face':face}
kan={'fader_db':0,'mute':False}
def box(*spuren,swing=58,**kanal): return {'gruppe_id':'g1','swing':swing,'fill':0,'spuren':list(spuren),'kanal':{**{str(i+1):dict(kan) for i in range(len(spuren))},'master':dict(kan),**kanal}}
STAND={'1':box(spur('s1','drums-909','drums',lauf(3,64,{'muster':4,'ab_beat':80}),{'kind':'drum','lanes':lanes}),
               spur('s2','lowline-stimme','bass',lauf(3,64))),
       '8':box(spur('s3','percussion-tom','tom',lauf(1,64)), spur('s4','tk-holla-a-3d','Holla',lauf(1,64))),
       '2':box(spur('s5','rawline-stimme','acid',lauf(None,0))), '3':None}
LAGE={'uhr':{'beat':70},'regler':{'deck/1/fader':-1.5,'place/8/fader':-6}}
def pas(*n): return {'n':[list(x) for x in n]}
def strom(P,*n,by=0): d={'pass_beats':P,'einlauf':pas(*n),'schleife':[pas(*n),pas(*n)]}; return {**d,'by_beat':1} if by else d
def mz(**z): return [z.get(f'm{i}') for i in range(1,17)]
# 0.54 is a swung sixteenth as the studio wrote it
WIE={'live':True,'spuren':[
 {'id':'s1','maschine':1,'mzellen':mz(m3=strom(4,[0,36,127,1],[.125,36,0,0],[.54,42,64,1],[.6,42,0,0],[3.9,41,100,1],[4,41,0,0]),m4=strom(8,[0,36,127,1],[.25,36,0,0]))},
 {'id':'s2','maschine':1,'mzellen':mz(m3=strom(4,[.25,41,0,2],[.5,33,100,1],[1.5,33,0,0],[3.75,41,90,1]))},
 {'id':'s3','maschine':1,'mzellen':mz(m1=strom(2,[1,48,127,1],[1.5,48,0,0]))},
 {'id':'s4','maschine':1,'mzellen':mz(m1=strom(4,[0,60,127,1],[1,60,0,0]))}]}
E=M.bahnen(STAND,LAGE,WIE); by={(e['platz'],e['spur']):e for e in E}
assert sorted(by)==[(1,1),(1,2),(8,1),(8,2)], sorted(by)
d=by[1,1]; assert d['swing']==58 and d['rolle']=='drums'
a,b=d['laeufe']; assert (a['muster'],a['ab'],a['bis'],a['laenge'])==(3,64,80,4) and (b['muster'],b['ab'],b['bis'],b['laenge'])==(4,80,None,8), d['laeufe']
n=a['passe'][a['einlauf']]['n']
assert [x[3] for x in n]==['bd','hh','lt'] and n[1][0]==.54 and abs(n[1][1]-.06)<1e-9 and n[1][2]==round(64/127,3), n
assert len(a['passe'])==1 and a['schleife']==[0,0], 'equal passes are sent once'
bass=by[1,2]; n=bass['laeufe'][0]['passe'][0]['n']; assert bass['rolle']=='bass' and n[0]==[.5,1.0,round(100/127,3),33], n
assert abs(n[1][1]-.5)<1e-9, ('a note over the seam ends at its late off',n[1])
assert by[8,1]['laeufe'][0]['passe'][0]['n'][0][3]=='tom', 'a tom instrument is a drum row'
assert by[8,2]['rolle']=='sample', 'no inner names on screen'
assert 'holla' not in json.dumps(E).lower()
# muted track, muted box, closed channel fader
import copy
s=copy.deepcopy(STAND); s['1']['kanal']['1']['mute']=True; assert (1,1) not in {(e['platz'],e['spur']) for e in M.bahnen(s,LAGE,WIE)}
s=copy.deepcopy(STAND); s['1']['kanal']['2']['fader_db']=-200; assert (1,2) not in {(e['platz'],e['spur']) for e in M.bahnen(s,LAGE,WIE)}
s=copy.deepcopy(STAND); s['1']['kanal']['master']['mute']=True; assert {e['platz'] for e in M.bahnen(s,LAGE,WIE)}=={8}
assert {e['platz'] for e in M.bahnen(STAND,{'regler':{'place/8/fader':-200}},WIE)}=={1}
# a pending stop keeps the running pattern up to the bar line
s=copy.deepcopy(STAND); s['8']['spuren'][0]['lauf']=lauf(1,64,{'muster':None,'ab_beat':72})
l=[e for e in M.bahnen(s,LAGE,WIE) if e['platz']==8 and e['spur']==1][0]['laeufe']; assert len(l)==1 and l[0]['bis']==72, l

# the live reader: playback from disk, studio read at most once a second, outage
o=tempfile.mkdtemp()
json.dump(WIE,open(o+'/wiedergabe-7.json','w'))
json.dump({'live':False,'spuren':[]},open(o+'/wiedergabe-9.json','w'))                              # an export of something else
open(o+'/wiedergabe-10.warnungen.json','w').write('[]')
uhr=[0.0]; rufe=[]; aus=[False]
def lies(p):
    rufe.append((uhr[0],p))
    if aus[0]: raise OSError('down')
    return STAND if p=='maschine/stand' else LAGE
Q=M.Quelle(lies,o,uhr=lambda:uhr[0])
for i in range(600): uhr[0]=i*.1; r=Q.antwort()
assert len(r)==4, r
assert len(rufe)<=62, ('about one read a second',len(rufe))
aus[0]=True; uhr[0]=61; assert Q.antwort()==r, 'a short outage keeps the last answer'
uhr[0]=200; assert Q.antwort()==[], 'a long one clears'
def nie(p): raise OSError('down')
assert M.Quelle(nie,o).antwort()==[]
assert M.Quelle(lies,o+'/nix',uhr=lambda:0).antwort()==[]
print('maschinen server: ok')
