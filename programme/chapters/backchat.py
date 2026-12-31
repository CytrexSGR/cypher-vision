# "Backchat": hard tech house, 136 BPM, E dorian, 384 bars (11:18).
# Idea: a two-bar conversation. The sub bass says a jumpy sentence, the dry clavinet-like pluck talks back.
# The talk travels: polite question and answer, interruptions, the move to A, finishing each other's words,
# one common run. Break late (bar 225) with the pluck talking to nobody; at the drop a log drum joins as third mouth.
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
from toolkit import *

def sw(m,x=.14):
    """swing: every second sixteenth a little late"""
    n=f'{m}.swingBy({x},8)'; BARS[n]=BARS.get(m); return n
def lay(sound,bars,a=.4,o=.24,g=.1,s=.14):
    V={'x':a,'o':o,'.':g}
    n=' '.join('['+' '.join(sound if c in V else '~' for c in b)+']' for b in bars)
    v=' '.join('['+' '.join(f'{V.get(c,0):g}' for c in b)+']' for b in bars)
    return f's("<{n}>").velocity("<{v}>").swingBy({s},8)'

CLAP_=lay('cp:2',['----x-------x---','----x-------x---'],a=.34,s=0)
HAT=lay('oh:1',['--x---x---x---x-','--x---x---x-----'],a=.23,s=0)
SHK=lay('sh:1',['o.x.o.x.o.x.o.x.','o.x.o.x.o.x.--x.'],a=.13,o=.08,g=.04)
GHOST=lay('rim:0',['-------.-x------','-.-----.-x----o.'],a=.36,o=.22,g=.13)
CONGA=lay('mt:1',['-----------.--x-','---.------o-----'],a=.36,o=.26,g=.15)
TOM=lay('lt:1',['------------.---','--------------xo'],a=.4,o=.3,g=.14)
RD=RIDE(.17); SN=lay('sd:2',['----x-------x---','----x-------x--.'],a=.3,g=.12)
CRASH='s("<cr:1 ~ ~ ~ ~ ~ ~ ~>").velocity(0.4)'
def drums(*l): return kit((0,4,8,12),.95,*l)
D1=drums(HAT,GHOST); D2=drums(HAT,GHOST,SHK); D3=drums(HAT,GHOST,SHK,CLAP_); D4=drums(HAT,GHOST,SHK,CLAP_,CONGA)
D5=drums(HAT,GHOST,SHK,CLAP_,CONGA,TOM); D6=drums(HAT,GHOST,SHK,CLAP_,CONGA,TOM,RD); D7=drums(HAT,GHOST,SHK,CLAP_,CONGA,TOM,RD,SN)

Em=('g3','b3','d4'); A7=('g3','c#4','e4'); Hi=('b3','d4','g4')
def bass(*b): return sw(mel(list(b),.96,.75))
def cl(*b): return sw(mel(list(b),.8,.45))
# bass sentences
Q=[(2,'e1',1),(3,'e2',1,.36),(6,'e2',1),(7,'d2',1,.34),(10,'g1',1),(11,'a1',1),(14,'e2',1,.6)]
R_=[(2,'e1',1),(6,'e2',1),(9,'d2',1,.34),(10,'e2',1,.4),(11,'b1',1),(13,'a1',1),(14,'g1',1),(15,'a1',1,.55)]
QA=[(2,'a1',1),(3,'a2',1,.36),(6,'a2',1),(7,'g2',1,.34),(10,'c#2',1),(11,'d2',1),(14,'a1',1,.6)]
RA=[(2,'a1',1),(6,'a2',1),(9,'g2',1,.34),(11,'e2',1),(13,'d2',1),(14,'c#2',1),(15,'b1',1,.55)]
RT=[(1,'e1',1),(3,'e2',1),(5,'e1',1,.4),(6,'g1',1),(9,'g2',1),(11,'e2',1,.4),(13,'d2',1),(14,'b1',1),(15,'d2',1)]
# pluck sentences
a1=[(9,Em,1,.35),(14,Em,1,.6)]
a2=[(3,Em,1),(5,Em,1,.32),(7,A7,2),(11,A7,1,.35),(13,Em,1)]
i1=[(5,Em,1),(9,Em,1,.35),(13,A7,1),(15,A7,1,.5)]
i2=[(1,A7,1,.4),(3,Em,2),(6,Em,1),(10,Hi,1),(13,A7,1),(14,Em,1,.4)]
h1=[(1,Em,1),(5,A7,1),(9,Em,1,.35),(13,Hi,1)]
h2=[(1,Em,1,.35),(3,A7,1),(5,Em,1),(7,Em,1,.35),(9,A7,2),(12,Hi,1)]
u1=[(2,'e3',1),(3,'e4',1,.4),(6,'e4',1),(10,'g3',1),(11,'a3',1),(14,'e4',1)]
u2=[(2,'e3',1),(6,'e4',1),(9,'d4',1,.4),(11,'b3',1),(13,'a3',1),(14,'g3',1),(15,'a3',1,.5)]

TALK=(bass(Q,R_),cl(a1,a2))
CUT=(bass(Q,R_),cl(i1,i2))
MOVE=(bass(Q,R_,QA,RA),cl(a1,a2,[(9,A7,1,.35),(14,A7,1,.6)],[(3,A7,1),(5,A7,1,.32),(7,Em,2),(11,Em,1,.35),(13,Hi,1)]))
HOCK=(bass(Q,RT),cl(h1,h2))
RUN=(bass(Q,R_),cl(u1,u2))
RUN2=(bass(Q,R_,QA,RT),cl(i1,i2,h1,h2))
def talk(t,v,bb=None,cc=None): return [S(3,t,v[0],bb),S(5,t,v[1],cc)]
LOG=sw(mel([[(13,'e3',1),(15,'g3',1,.5)],[(1,'b3',1),(9,'e3',1),(10,'e3',1,.4),(15,'d3',1)],[(13,'a3',1),(15,'g3',1,.5)],[(1,'e4',1),(5,'d4',1),(7,'b3',1,.4),(9,'a3',1),(15,'g3',1)]],.86,.9))
PAD='note("<[e3,b3,f#4] [e3,b3,g4] [a3,c#4,g4] [a3,e4,f#4]>/2").clip(1).velocity(0.4)'
def lp(s,v=.8,w=1): return chop(s,w,v)

def part1():
    return [*[F(n,1,-.8,8) for n in (2,3,5,6,9,10)],F(1,1,-.35,8),
        *[S(n,9,'silence') for n in (1,2,3,5,6,10)],S(9,9,PAD,'E dorian pad'),F(9,9,0,6),
        *[F(n,10,0) for n in (1,2,3,6,10)],
        F(5,10,-.5),S(5,11,TALK[1],'Pluck starts talking'),F(5,11,0,6),
        S(1,17,D1,'Kick and ghost rim'),S(3,17,TALK[0],'Bass talks back'),F(3,17,-.65),F(3,18,0,8),F(9,17,-.6,8),
        S(9,25,'silence'),F(9,26,0),S(1,25,D2,'Shaker swings'),F(2,24,-.75),S(2,25,lp(4101,.74),'Funk loop'),F(2,25,-.25,8)]

def part2():   # 64: the sentence is learned
    return [F(2,1,0,8),S(2,1,lp(4101,.8)),S(1,1,D2,'Question and answer'),*talk(1,TALK),*W(5,8),
        S(1,17,D3,'Clap on two and four'),S(2,17,lp(4102,.8)),*W(5,24),
        S(1,33,D4,'Congas join'),*talk(33,CUT,'Bass keeps going','Pluck interrupts'),F(10,32,-.75),S(10,33,lp(4103,.62),'Electro loop'),F(10,33,-.2,8),*W(5,40),
        *talk(49,TALK),S(2,49,lp(4104,.82)),*W(1,56,-9),S(10,57,'silence')]

def part3():   # 64: they move to A
    return [F(10,1,0),S(1,1,D4),*talk(1,MOVE,'Both move to A','Pluck follows'),S(2,1,lp(4105,.82)),*W(5,8),
        S(1,17,D5,'Low tom answers'),F(10,16,-.6),S(10,17,lp(4106,.64)),F(10,17,0,8),*W(5,24),
        *talk(33,CUT,cc='Pluck interrupts'),S(2,33,'silence'),S(10,33,lp(4107,.72)),*W(1,40,-9),
        S(2,49,lp(4108,.82)),S(10,49,'silence'),*talk(49,MOVE),*W(5,56)]

def part4():   # 64: finishing each other's words, common run, doors close
    return [F(10,1,0),S(1,1,D5),*talk(1,HOCK,'Finishing each other','Finishing each other'),S(2,1,lp(4109,.84)),*W(5,8),
        S(10,9,lp(4110,.64)),S(1,17,D6,'Ride on top'),*W(5,24),
        S(10,25,'silence'),*talk(33,RUN,'Common run','Common run'),S(2,33,lp(4111,.84,2)),*W(5,40),
        *talk(49,RUN2),S(1,49,D6),
        F(2,57,-.8,8),F(3,57,-.75,8),F(5,57,-.45,8),F(1,61,-.3,4)]

def part5():   # 32: break, the pluck talks to nobody, then the answer creeps back
    roll='stack(s("<sd:2*4 sd:2*4 sd:2*8 [sd:2*8 ~]>").velocity("<.2 .28 .36 .46>"), s("sh:1*16").velocity(.08))'
    return [S(1,1,'silence'),S(2,1,'silence'),S(3,1,'silence'),F(1,1,0),F(2,2,0),F(3,2,0),
        F(9,1,-.6),S(9,1,PAD,'Pad, wide'),F(9,2,0,12),S(5,1,TALK[1],'Nobody answers'),F(5,1,0,6),*W(5,8),
        S(1,9,kit((),.9,GHOST,CONGA),'Congas alone'),S(5,9,CUT[1]),*W(5,16),
        S(3,17,TALK[0],'Bass creeps back'),F(3,17,-.7),F(3,18,0,7),S(1,17,kit((),.9,GHOST,CONGA,SHK)),*W(5,23),
        F(9,25,-.85,8),S(1,25,roll,'Roll'),S(2,25,lp(4112,.7,0)),F(2,25,-.7),F(2,26,-.1,6),F(5,27,-.5,4),F(3,29,-.6,4)]

def part6():   # 64: drop, the log drum is the new third mouth
    return [S(9,1,'silence'),F(9,1,0),F(2,1,0),F(3,1,0),F(5,1,0),
        S(1,1,drums(HAT,GHOST,SHK,CLAP_,CONGA,TOM,RD,SN,CRASH),'Drop: snare and ride'),*talk(1,RUN,'Common run','Common run'),S(2,1,lp(4113,.88)),
        F(6,1,0),S(6,1,LOG,'Log drum butts in'),*W(6,8),
        S(1,9,D7),*talk(17,HOCK),*W(5,24),S(2,25,lp(4114,.88,2)),
        *talk(33,MOVE,'Three of them on A'),S(6,33,'silence'),S(10,33,lp(4115,.74,2),'Electro pushes'),*W(1,40,-9),
        *talk(49,CUT,cc='Pluck shouts'),S(10,49,'silence'),S(6,49,LOG,'Log drum again'),*W(6,56)]

def part7():   # 32: everyone at once
    return [S(1,1,D7,'Harder'),*talk(1,RUN2),S(2,1,lp(4116,.88,2)),S(6,1,LOG),*W(6,8),
        *talk(17,HOCK),S(2,17,lp(4117,.86)),*W(5,24),F(6,25,-.6,8)]

def part8():   # 32: rolling out, the first sentence again
    return [S(6,1,'silence'),F(6,1,0),S(1,1,D4,'Rolling out'),*talk(1,TALK,'First sentence','First sentence'),S(2,1,lp(4118,.8,0)),*W(5,8),
        S(1,17,D3),*W(5,24)]

PARTS=[(part1,32),(part2,64),(part3,64),(part4,64),(part5,32),(part6,64),(part7,32),(part8,32)]
if __name__=='__main__': run(PARTS)
