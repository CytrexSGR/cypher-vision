# Chapter "Minor Second": C phrygian, 152 BPM, hard techno with groove, 448 bars (11:47). Lead: low pluck.
# Idea: one motif, two notes a half step apart (c - db), dark and low like a hoover. Wherever it speaks, the loops
# cut a hole for it; later the holes wander and the motif has to find them, at the end loops fill and it stays.
# Break late (bars 289-320).
# `check` reports one open end on purpose (the filter of stream 10): act two takes it back in its first bar.
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
from toolkit import *

# the motif: (step, tones, length); M1 call, M2 longer answer, M3 doubled (both notes rub)
M1=[(1,'c3',3),(5,'db3',3),(9,'c3',2)]; M2=[(6,'db3',2),(9,'c3',3),(13,'db3',3)]; M3=[(1,('c3','db3'),3),(5,('c3','db3'),3),(10,('db3','d3'),2),(13,('c3','db3'),3)]
def mo(a,b=None,v=.74): return mel([[],a,[],b or a],v,.95)
def mo2(a,b,v=.74): return mel([a,b,a,[]],v,.95)
H1={1,2,3,4,5,6,7}; H2={6,7,8,9,10,11}; H3={9,10,11,12,13,14,15}
def loop(seed,wild,v,h=None,bars=(1,3)):
    return chop(seed,wild,v,4,loch={(t,i) for t in bars for i in (h or ())})
def bass(k,v=.95):
    F={0:([2,3,6,10,11],['c2','c2','c2','c2','db2']),1:([2,3,7,10,14,15],['c2','c2','db2','c2','bb1','c2']),
       2:([3,6,7,11,14,15],['c2','c2','c2','g1','ab1','bb1']),3:([2,5,6,10,13,14],['c2','db2','c2','c2','eb2','db2'])}
    f,t=F[k]; t=t+['c2']
    a=[(s,t[i],1) for i,s in enumerate(f)]; b=[(s,'c2' if i<2 else t[i],1) for i,s in enumerate(f[:-1])]
    c=[(s,{'c2':'ab1','db2':'bb1'}.get(t[i],t[i]),1) for i,s in enumerate(f)]
    return mel([a,b,a,c],v,.9)
def lg(k,v=.8):
    X=[(3,'c3',1),(6,'c3',1),(11,'db3',2)]; Y=[(7,'g3',1),(10,'f3',1),(14,'db3',2)]; Z=[(2,'c4',1),(3,'bb3',1),(7,'g3',1),(11,'db4',2),(14,'c4',2)]
    return mel({0:[X,[],X,[]],1:[X,[],Y,[]],2:[Y,[],Z,[]],3:[Z,X,Z,Y]}[k],v,.9)
Q=(0,4,8,12); P=[Q,Q,Q,(0,4,8,9,12)]; P2=[Q,(0,4,8,9,12),Q,(0,4,8,9,12)]
R1='s("~ ~ rim:0 ~ ~ ~ ~ ~ ~ ~ rim:0 ~ ~ ~ ~ ~").velocity(0.26)'; TOM='s("<~ [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ lt:1 lt:1 mt:1]>").velocity(0.42)'
K1=kit(P,.93,HATS(.2)); K2=kit(P,.93,HATS(.23),SHAKER(.09),R1); K3=kit(P,.93,HATS(.25),SHAKER(.1),CLAP(.3),TOM)
K4=kit(P2,.94,HATS(.26),SHAKER(.11),CLAP(.32),R1,TOM); K5=kit(P2,.94,HATS(.26),SHAKER(.11),CLAP(.33),RIDE(.18),TOM)
KD=kit(P2,.95,HATS(.29),SHAKER(.12),SNARE(.4),CLAP(.3),RIDE(.2),TOM,'s("<cr:1 ~ ~ ~ ~ ~ ~ ~>").velocity(0.4)')
HOLD=kit((),.9,SHAKER(.08),R1)
BUILD=kit((0,),.8,'s("<sd:2*4 sd:2*4 sd:2*4 sd:2*8 sd:2*8 sd:2*8 sd:2*16 [sd:2*12 ~ ~ ~ ~]>").velocity(saw.range(0.14,0.5).slow(8))')
PAD='note("<[c3,g3,db4] [c3,g3,c4]>/4").clip(1).velocity(0.34)'
PADB='note("<[c3,f3,ab3] [db3,f3,ab3]>/4").clip(1).velocity(0.42)'

def part1():
    return [*[F(n,1,-.8,8) for n in (2,3,5,6,9,10)],F(1,1,-.35,8),
        *[S(n,9,'silence') for n in (1,2,3,6,10)],*[F(n,9,0) for n in (1,2,3,6,9,10)],
        S(9,9,PAD,'Pad: half step'),S(5,9,mo(M1,M2),'Low pluck: the motif'),F(5,9,0),
        S(1,17,K1,'New kick'),S(3,17,bass(0),'Springing bass'),F(3,17,-.45),F(3,18,0,14),
        F(10,25,-.7),S(10,25,loop(1201,0,.68,H1),'Loop leaves a hole'),F(10,26,-.1,7)]
def part2():
    return [S(1,1,K2,'Rim joins'),S(9,1,'silence'),S(5,1,mo(M1)),S(10,1,loop(1201,1,.72,H1)),*W(5,8),
        S(3,17,bass(1),'Bass grows'),S(10,17,loop(1202,1,.72,H1)),*W(5,24),
        F(6,25,-.75),S(6,25,lg(0),'Log drum: second voice'),F(6,26,-.1,7),
        S(1,33,K3,'Clap and toms'),S(5,33,mo(M1,M2)),S(10,33,loop(1203,1,.74,H2,(3,)) ),*W(6,40),
        F(2,41,-.75),S(2,41,loop(1204,0,.66,H1),'Second loop'),F(2,42,-.1,14),S(6,41,'silence'),S(6,49,lg(1)),S(2,49,'silence'),S(10,49,loop(1205,2,.74,H1)),*W(5,56)]
def part3():
    return [S(2,1,'silence'),S(1,1,K4,'Kick starts to skip'),S(5,1,mo(M2,M1)),S(3,1,bass(2),'Bass turns'),S(6,1,lg(1)),S(10,1,loop(1206,1,.75,H2)),*W(6,8),
        S(10,9,loop(1207,2,.75,H2)),S(3,17,bass(1)),S(5,17,mo(M2,M3),'Motif doubles'),S(2,17,loop(1208,1,.68,H3)),S(6,17,'silence'),*W(5,24),
        S(6,25,lg(2)),S(2,25,'silence'),S(10,33,loop(1209,2,.76,H3)),S(2,33,loop(1210,1,.68,H3)),S(5,33,mo(M2)),S(3,33,bass(2)),S(6,33,'silence'),*W(1,40),
        S(5,41,mo2(M1,M2),'Motif keeps talking'),S(10,49,loop(1211,2,.77,H1)),S(2,49,loop(1212,1,.7,H1)),S(3,49,bass(3)),*W(5,56)]
def part4():
    return [S(1,1,K5,'Ride opens up'),S(2,1,'silence'),S(5,1,mo(M1)),S(3,1,bass(0)),S(10,1,loop(1213,1,.76,H1)),F(6,1,-.4),S(6,1,lg(2),'Log drum answers'),F(6,2,0,7),*W(5,8),
        S(6,17,lg(3)),S(10,17,loop(1214,2,.77)),S(3,17,bass(1)),S(5,17,mo(M2,M3)),*W(6,24),
        S(10,25,loop(1215,2,.77,H2)),S(5,33,'silence'),F(2,33,-.5),S(2,33,loop(1216,1,.72),'Loops take over'),F(2,34,0,6),S(3,33,bass(2)),*W(6,40),
        S(10,41,loop(1217,3,.78)),S(2,49,'silence'),S(5,49,mo(M3,M1),'Motif returns'),S(6,49,lg(1)),S(3,49,bass(3)),*W(5,56),S(10,57,loop(1218,2,.77,H1))]
def part5():
    return [S(1,1,K4),S(5,1,mo2(M1,M2)),S(3,1,bass(1),'Bass'),S(6,1,lg(0)),S(10,1,loop(1219,1,.75,H1)),*W(5,8),
        S(10,9,loop(1220,2,.76,H1)),S(6,17,lg(1)),S(3,17,bass(3)),*W(5,24),S(5,25,mo(M2,M3)),S(1,33,K5),F(2,33,-.6),S(6,33,'silence'),
        S(2,33,loop(1221,1,.72,H2),'Both loops, one hole'),F(2,34,0,7),S(10,33,loop(1222,2,.76,H2)),*W(5,40),
        S(3,41,bass(2)),S(5,49,mo(M1,M2)),S(2,49,loop(1223,2,.72,H3)),*W(1,54),
        F(1,57,-.3,8),F(2,57,-.8,8),F(3,57,-.85,8),F(5,57,-.55,8),F(10,57,-.85,8)]
def part6():
    return [S(2,1,'silence'),F(2,1,0),S(10,1,'silence'),F(10,1,0),S(3,1,'silence'),F(3,1,0),F(1,1,0),S(1,1,HOLD,'Break: only the motif'),
        S(6,1,'silence'),S(9,1,PADB,'Pad: shadow'),F(9,1,-.6),F(9,2,0,14),F(5,1,-.4),S(5,1,mo2(M1,M2,.7)),F(5,2,0,14),*W(5,8,-6),
        S(6,9,lg(0,.72),'Log drum asks'),S(5,17,mo2(M3,M2,.7),'Motif, both notes'),*W(6,20),S(6,17,lg(1)),
        S(1,25,BUILD,'Snare builds'),S(9,25,'silence'),F(5,25,.3,7),F(6,25,.35,7)]
# --- second half: the bass struts, log drum and motif talk, toms, a lift, a broken kick
UM={3:('d1','a2'),5:('c2','c5'),6:('e2','e4')}
def tr(bars,k,q):   # transpose, folded into the range of stream q
    lo,hi=map(midi,UM[q]); f=lambda t:ton(next(m for m in (midi(t)+k,midi(t)+k-12,midi(t)+k+12) if lo<=m<=hi))
    return [[(e[0],tuple(map(f,e[1])) if isinstance(e[1],tuple) else f(e[1]),*e[2:]) for e in b] for b in bars]
B1=[(2,'c2',1),(3,'c2',1,.5),(6,'g2',1),(7,'c2',1,.6),(10,'bb1',1),(11,'c2',1),(14,'eb2',1),(15,'db2',1)]
B2=[(2,'c2',1),(3,'c2',1,.5),(6,'g2',1),(10,'f2',1),(11,'eb2',1,.7),(14,'db2',2)]
B3=[(2,'ab1',1),(3,'ab1',1,.5),(6,'eb2',1),(7,'ab1',1,.6),(10,'bb1',1),(11,'bb1',1,.6),(13,'db2',1),(14,'eb2',1),(15,'g2',1)]
B4=[(1,'c2',1,.6),(2,'c2',1),(5,'g2',1),(6,'g2',1,.6),(10,'c2',1),(11,'db2',1),(13,'eb2',1),(15,'bb1',1)]
def strut(k=0,t=0,v=.95): return mel(tr({0:[B1,B2,B1,B3],1:[B1,B4,B1,B2],2:[B4,B3,B1,B2]}[k],t,3),v,.85)
L1=[(0,'c4',1),(3,'bb3',1),(6,'g3',2),(10,'c4',1),(11,'c4',1)]; L2=[(6,'f3',1),(7,'g3',1),(10,'bb3',1),(13,'g3',2)]
L3=[(0,'c4',1),(2,'eb4',1),(3,'c4',1),(6,'bb3',1),(7,'g3',1),(10,'f3',1),(11,'g3',1),(14,'bb3',1)]
def calls(k=0,t=0,v=.8): return mel(tr({0:[L1,[],L2,[]],1:[L1,L2,L3,[]],2:[L3,L2,L1,L2]}[k],t,6),v,.9)
A1=[(1,('c3','db3'),2),(5,'c3',2),(9,'g3',1),(11,'f3',1),(13,'db3',3)]; A2=[(6,'db3',2),(9,'c3',2),(12,'eb3',1),(13,'db3',3)]
def answer(k=0,t=0,v=.78): return mel(tr({0:[[],A1,[],A2],1:[A2,[],A2,A1],2:[M3,A1,M3,A2]}[k],t,5),v,.92)
P8=[Q,(0,4,8,9,12),Q,(0,4,8,9,12),Q,(0,4,8,9,12),Q,(0,4)]
FILL='s("<~ ~ ~ ~ ~ ~ ~ [~ ~ ~ ~ ~ ~ ~ ~ lt:1 lt:1 mt:1 ~ mt:1 ht:1 ht:1 sd:2]>").velocity(0.44)'
CONGA='s("~ ~ mt:1 ~ ~ ht:1 ~ ~ ~ ~ mt:1 ht:1 ~ ~ lt:1 ~").velocity(0.3)'; GHOSTS='s("~ ~ ~ sd:2 ~ ~ ~ sd:2 ~ sd:2 ~ ~ ~ ~ ~ sd:2").velocity(0.11)'
KF=kit(P8,.95,HATS(.29),SHAKER(.12),SNARE(.36),CLAP(.34),R1,FILL,'s("<cr:1 ~ ~ ~ ~ ~ ~ ~>").velocity(0.36)')
KC=kit(P8,.95,HATS(.28),SHAKER(.12),CLAP(.38),CONGA,FILL); KG=kit(P8,.95,HATS(.28),SHAKER(.12),SNARE(.36),CLAP(.32),CONGA,GHOSTS,FILL)
KR=kit(P8,.95,HATS(.29),SHAKER(.12),SNARE(.38),CLAP(.32),RIDE(.2),CONGA,FILL)
def part7():
    return [S(1,1,KF,'Drop: hips first'),F(5,1,0),F(6,1,0),S(3,1,strut(0),'Bass starts to strut'),S(6,1,calls(0),'Log drum calls'),S(5,1,answer(0),'Motif answers'),
        S(2,1,'silence'),S(10,1,loop(1224,2,.78,H1,(1,))),*W(6,8),S(10,9,loop(1226,3,.8)),
        S(1,17,KC,'Toms join in'),S(3,17,strut(1)),S(6,17,calls(1)),*W(5,24),S(10,25,loop(1227,2,.8,H2)),
        S(5,33,'silence'),F(2,33,-.5),S(2,33,loop(1225,2,.74),'Loops trade licks'),F(2,34,0,6),S(3,33,strut(2)),S(6,33,calls(0)),*W(6,40),S(10,41,loop(1229,3,.8,H2)),
        S(2,49,'silence'),S(1,49,KG,'Ghost snares'),S(5,49,answer(1),'Both talk at once'),S(6,49,calls(2)),S(3,49,strut(0)),*W(5,56),S(10,57,loop(1230,3,.8))]
def part8():
    return [S(1,1,KR,'Up a fourth'),S(3,1,strut(0,5),'Bass climbs'),S(5,1,answer(0,5)),S(6,1,calls(0,-7)),S(10,1,loop(1231,2,.79,H1)),*W(5,8),
        S(3,9,strut(1,5)),S(6,17,calls(1,-7)),S(10,17,loop(1232,3,.79)),*W(6,24),S(5,25,answer(1,5)),
        S(1,33,KG,'Home again, harder'),S(3,33,strut(2)),S(5,33,answer(2),'Motif, full voice'),S(6,33,'silence'),F(2,33,-.4),S(2,33,loop(1233,2,.74,H3)),F(2,34,0,6),*W(5,40),
        S(10,41,loop(1234,3,.8,H1)),S(2,49,'silence'),S(6,49,calls(2),'Log drum interrupts'),S(3,49,strut(0)),S(5,49,answer(0)),*W(6,56),
        S(1,61,kit((0,),.9,'s("<sd:2*4 sd:2*8 sd:2*8 [sd:2*12 ~ ~ ~ ~]>").velocity(saw.range(0.16,0.5).slow(4))'),'Hold on'),S(3,61,'silence'),F(10,61,.3,3)]

PARTS=[(part1,32),(part2,64),(part3,64),(part4,64),(part5,64),(part6,32),(part7,64),(part8,64)]
if __name__=='__main__': run(PARTS)
