# "Talk Box": funky tech house, 130 BPM, A dorian, 384 bars (11:49).
# Idea: the log drum is a mouth. It asks in three syllables, a squelchy pluck repeats the question wrong, the log drum
# corrects it; the sentences get longer until both talk at once. Bass: short rubber notes with a hole after every beat two.
# Drum figure: rim clave across the bar, clap, swung shaker. Break early (bar 161): only the two mouths and a pulse.
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
from toolkit import *

def br(seed,wild,v,*mute):
    mute=mute or ((),)
    return chop(seed,wild,v,loch=tuple((t,i) for t in range(4) for i in mute[t%len(mute)]))
GAP=range(6,10); TAIL=range(12,16); HEAD=range(0,4); HALF=range(0,8)
def lay(bars,v):   # one "step:sound step:sound" string per bar
    b=[]
    for t in bars:
        d={int(x.split(':',1)[0]):x.split(':',1)[1] for x in t.split()}
        b.append('['+' '.join(d.get(i,'~') for i in range(16))+']')
    return f's("<{" ".join(b)}>").velocity({v})'
def SW(v=.11): return f's("[sh:1@7 sh:1@5]*8").velocity("[{v} {v*.45:.3f}]*8")'          # swung sixteenths
def enter(lead,pad,padname,pat,name):   # chapter change: close the old one, then only pad and the new voice
    rest=[n for n in (1,2,3,5,6,10) if n!=lead]
    return [*[F(n,1,-.8,8) for n in (2,3,5,6,9,10)],F(1,1,-.35,8),*[S(n,9,'silence') for n in rest],*[F(n,9,0) for n in rest],
        S(9,9,pad,padname),F(9,9,-.55),F(9,10,0,6),S(lead,9,pat,name),F(lead,9,0),*W(lead,16)]
def doors(lead,t=57):     # eight bars before the break
    return [F(10,t,-.8,8),F(2,t,-.8,8),F(3,t,-.75,8),F(lead,t,-.45,8),F(1,t+2,-.3,6)]
def pause(pulse,name):    # first bar of the break
    return [S(1,1,pulse,name),F(1,1,0),S(2,1,'silence'),S(10,1,'silence'),F(2,2,0),F(10,2,0)]
KK=(0,4,8,12)
CLAVE=lay(['3:rim:0 6:rim:0 10:rim:0','4:rim:0 6:rim:0 13:rim:0'],.34)
BONGO=lay(['7:ht:1 14:mt:1 15:ht:1','1:mt:1 7:ht:1 9:lt:1 14:mt:1 15:ht:1'],.36)
H1=kit(KK,.93,HATS(.19),SW(.09),CLAVE); H2=kit(KK,.94,HATS(.22),SW(.1),CLAVE,CLAP(.3)); H3=kit(KK,.95,HATS(.23),SW(.11),CLAVE,CLAP(.32),BONGO)
DROP=kit(KK,.97,HATS(.27),SW(.12),CLAVE,CLAP(.36),BONGO,SNARE(.18),RIDE(.16))
PULSE=kit((0,),.72,SW(.08),CLAVE)
ROLL=kit((0,),.82,'s("<sd:2*4 [sd:2*4 ht:1*4] sd:2*8 [ht:1*4 mt:1*4 sd:2*8]>").velocity("<.18 .26 .34 .45>")',SW(.08))
def bs(*b): return mel(list(b),.96,.7)
a=[(1,'a1',1),(3,'a1',1),(9,'g1',1),(11,'a1',1),(14,'c2',2)]
b=[(2,'a1',2),(5,'e2',1),(9,'d2',1),(10,'c2',1),(13,'a1',1),(15,'g1',1)]
c=[(1,'d2',1),(3,'d2',1),(5,'c2',1),(7,'b1',1),(9,'a1',1),(11,'f#1',1),(13,'g1',1),(15,'a1',1)]
B1=bs(a,a); B2=bs(a,b); B3=bs(a,b,a,c); B4=bs(b,c,b,a)
# the mouth (log) and the parrot (pluck)
q=[(2,'a3',1),(3,'c4',1),(6,'e3',2)]; qw=[(2,'a4',1),(3,'b4',1),(6,'g4',2)]; fix=[(10,'a3',1),(11,'c4',1),(14,'e3',2)]
long=[(1,'e3',1),(3,'g3',1),(5,'a3',1),(6,'c4',1),(9,'d4',1),(10,'c4',1),(13,'a3',2)]
longw=[(2,'e4',1),(5,'g4',1),(7,'a4',1),(10,'d5'.replace('d5','c5'),1),(13,'b4',1),(14,'a4',2)]
L1=mel([q,[],fix,[]],.9,.8); P1=mel([[],qw,[],[]],.7,.45)
L2=mel([q,[],fix,long],.9,.8); P2=mel([[],qw,[],longw],.72,.45)
L3=mel([long,q,long,fix],.92,.8); P3=mel([qw,longw,qw,longw],.74,.45)
PAD='note("<[a3,c4,e4,f#4] [d3,f#3,a3,c4]>/2").clip(1).velocity(0.4)'

def part1():
    return [*enter(6,PAD,'A dorian pad',L1,'Log drum talks'),S(1,17,H1,'Kick and clave'),S(3,17,B1,'Rubber bass'),F(3,17,-.55),F(3,18,0,8),
        S(9,25,'silence'),S(10,25,br(701,0,.76,HEAD),'Percussion loop'),F(10,25,-.6),F(10,26,-.1,7)]
def part2():   # call: log and pluck take turns, eight bars each
    return [S(1,1,H2),S(3,1,B2),S(10,1,br(702,0,.8)),F(10,1,0),*W(6,8),
        S(6,9,'silence'),F(5,9,-.5),S(5,9,P1,'Pluck repeats it wrong'),F(5,10,0,6),*W(5,16),
        S(5,17,'silence'),S(6,17,L1,'Log drum corrects'),S(10,17,br(703,1,.82,GAP)),*W(6,24),
        S(6,25,'silence'),S(5,25,P2),S(3,33,B3,'Bass joins the talk'),S(5,33,'silence'),S(6,33,L2,'Longer sentences'),F(2,33,-.55),S(2,33,br(704,0,.64,HEAD),'Second loop'),F(2,34,0,7),*W(6,40),
        S(6,49,'silence'),S(5,49,P2),S(1,49,H3,'Bongos'),*W(5,56),S(10,57,br(705,2,.82,TAIL))]
def part3():
    return [S(2,1,'silence'),S(1,1,H3),S(5,1,'silence'),S(6,1,L2),S(3,1,B3),S(10,1,br(711,1,.84)),*W(6,8),
        S(6,17,'silence'),S(5,17,P3,'The parrot gets chatty'),F(5,17,-.45,4),F(5,21,.15,4),F(5,25,-.45,4),F(5,29,0,4),S(3,17,B4),*W(5,32),
        S(5,33,'silence'),S(6,33,L3,'Mouth talks back'),S(2,33,br(712,1,.66)),S(10,33,br(713,2,.86,GAP)),*W(6,40),
        S(3,49,B3),*doors(6)]
def part4():
    return [*pause(PULSE,'Break: two mouths and a pulse'),S(3,1,'silence'),F(3,2,0),F(6,1,0),S(6,1,L1,'Question'),F(9,1,-.5),S(9,1,PAD,'Pad, wide'),F(9,2,0,12),
        *W(6,8),S(6,9,'silence'),F(5,9,-.6),S(5,9,P2,'Wrong answer, far'),F(5,10,0,10),*W(5,16),S(5,17,'silence'),S(6,17,L3),
        S(3,19,bs([(2,'a1',3)],[(9,'g1',2),(14,'c2',2)]),'Bass mumbles'),F(3,19,-.5),F(3,20,-.1,5),
        S(1,25,ROLL,'Roll'),S(2,25,br(721,0,.6),'Loop rushes in'),F(2,25,-.7),F(2,26,-.1,6),S(3,25,B2),F(9,25,-.85,8)]
def part5():
    return [S(9,1,'silence'),F(9,1,0),F(2,1,0),F(3,1,0),S(1,1,DROP,'Drop: ride and snare'),S(3,1,B4),S(6,1,L3),S(2,1,br(731,1,.72)),S(10,1,br(732,2,.92)),F(6,1,0),*W(6,8),
        S(10,17,br(733,2,.92,GAP)),S(3,17,B3),*W(6,24),
        S(6,33,'silence'),F(5,33,0),S(5,33,P3,'Parrot, loud'),S(10,33,br(734,3,.92)),*W(5,40),
        S(5,49,'silence'),S(6,49,L2),S(3,49,B4),S(2,49,br(735,2,.72,HEAD)),*W(6,56)]
def part6():   # both mouths: two bars each, fast
    ping=[S(5,1,'silence'),S(1,1,DROP,'Arguing'),S(3,1,B3),S(6,1,L3),S(10,1,br(741,2,.92))]
    for t in (9,25,41): ping+=[S(6,t,'silence'),S(5,t,P3),S(5,t+8,'silence'),S(6,t+8,L3)]
    return ping+[S(2,1,br(742,1,.7)),S(10,17,br(743,3,.92,TAIL)),S(3,33,B4),S(10,49,br(744,2,.92)),*W(6,56)]
def part7():
    return [S(1,1,H3,'Rolling on'),S(3,1,B2),S(6,1,L2),S(10,1,br(751,0,.82)),S(2,1,br(752,0,.66,HEAD)),*W(6,8),F(2,9,-.6,8),S(2,17,'silence'),F(2,17,0),S(3,17,B1),*W(6,24)]
def part8():
    return [S(1,1,H2),S(3,1,B1),S(6,1,L1,'Last words from the mouth'),S(10,1,br(761,0,.78,HEAD)),*W(6,8),S(1,17,H1),*W(6,24)]
PARTS=[(part1,32),(part2,64),(part3,64),(part4,32),(part5,64),(part6,64),(part7,32),(part8,32)]
if __name__=='__main__': run(PARTS)
