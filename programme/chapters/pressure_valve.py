# "Pressure Valve": hard tech house, 137 BPM, F minor with the phrygian G flat, 384 bars.
# The groove machine on place 1 (strip deck/1) carries kick, drums and bass; the streams only answer: pluck hisses, log
# drum, pad, loops. Their own kick and sub are off while the machine runs. Voice: break bars 9, 11 and 13 ("Check the
# pressure", "More pressure", "Turn the valve"), and the last bar before the drop ("Let it out").
# Last part: at bar 49 the streams' kick and sub take over on the one and the machine stops, so that the next chapter has
# a kick to take over from. Patterns: machines.example.json.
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
def enter(lead,pad,pad_name,pat,name):   # chapter change: close the old one, then only pad and the new voice
    rest=[n for n in (1,2,3,5,6,10) if n!=lead]
    return [*[F(n,1,-.8,8) for n in (2,3,5,6,9,10)],F(1,1,-.35,8),*[S(n,9,'silence') for n in rest],*[F(n,9,0) for n in rest],
        S(9,9,pad,pad_name),F(9,9,-.55),F(9,10,0,6),S(lead,9,pat,name),F(lead,9,0),*W(lead,16)]
def doors(lead,t=57):     # eight bars before the break
    return [F(10,t,-.8,8),F(2,t,-.8,8),F(3,t,-.75,8),F(lead,t,-.45,8),F(1,t+2,-.3,6)]
KK=(0,4,8,12)
GH=lay(['7:sd:2 15:sd:2','7:sd:2 9:sd:2 14:sd:2 15:sd:2'],.14)
H1=kit(KK,.93,HATS(.2),SW(.09),GH); H2=kit(KK,.95,HATS(.23),SW(.11),CLAP(.32),GH)

SCALE={5,6,7,8,10,0,1,3}; A=1; DB=-5
def low(bar,n=-3): return [(s,ton(midi(x)+n),length) for s,x,length in bar]
hs=low([(12,'d#4',1),(13,'d#4',1),(15,'b3',1)]); hs2=low([(3,'g#4',1),(5,'f#4',1),(11,'d#4',1),(12,'d#4',1)])
burst=low([(2,'g#3',1),(3,'g#3',1),(5,'b3',1),(6,'c#4',1),(7,'d#4',1),(9,'d#4',1),(10,'c#4',1),(14,'g#3',2)])
high=low([(1,'g#3',1),(3,'f#3',1),(6,'d#3',2),(9,'g#3',1),(11,'f#3',1),(13,'d#3',1),(15,'b3',1)])
P1=mel([[],hs,[],hs2],.74,.35); P2=mel([hs,hs2,hs,hs2],.76,.35)
L1=mel([[],burst,[],high],.9,.75); L2=mel([burst,[],high,[]],.9,.75)
PAD='note("<[f2,c3,ab3] [db3,f3,ab3]>/2").clip(1).velocity(0.4)'
def part1():
    return [*enter(5,PAD,'F minor pad',P1,'Steam hisses'),ST(A,16,DB),M(A,17,3),S(10,25,br(901,0,.7,HEAD),'Percussion loop'),F(10,25,-.6),F(10,26,-.1,7)]
def part2():
    return [M(A,1,1),S(10,1,br(902,0,.78)),F(10,1,0),*W(5,8),S(9,9,'silence'),F(9,9,0),S(6,9,L1,'Log drum answers'),F(6,9,0),M(A,17,2),S(10,17,br(903,1,.8,GAP)),*W(6,24),
        M(A,33,5),S(5,33,P2,'Hiss answers every time'),S(6,33,L2,'Log drum takes turns'),*W(5,40),M(A,49,9),S(10,49,br(905,1,.84)),*doors(5,57)]
def part3():   # break: the machine drops kick and bass, the voice speaks, then the built-in roll of pattern 4
    return [M(A,1,6),S(10,1,'silence'),F(10,2,0),F(2,2,0),F(3,2,0),S(5,1,'silence'),F(5,2,0),S(6,1,'silence'),F(1,1,0),S(9,1,PAD,'Pad, hot'),F(9,1,0),
        S(3,1,mel([[(2,'f1',6)],[(2,'f1',5),(10,'gb1',4)]],.95,.85),'Pressure holds'),
        *V(9,['check_the_pressure','more_pressure','turn_the_valve']),S(6,15,L1,'Log drum ticks'),*W(6,16),M(A,17,14),S(3,17,'silence'),S(5,17,P1),*W(5,22),
        S(5,25,'silence'),S(6,25,'silence'),M(A,25,4),F(9,25,-.85,8),*V(32,'let_it_out',close=False)]
def part4():
    return [M(A,1,1),S(7,1,'silence'),R('erz/7/fader',2,CLOSED,1),S(9,1,'silence'),F(9,1,0),S(5,1,P2,'Full steam'),S(6,1,L2),S(10,1,br(922,2,.88)),F(10,1,0),*W(5,8),
        M(A,17,10),S(10,17,br(923,2,.88,GAP)),*W(6,24),M(A,33,2),S(10,33,br(924,2,.88)),*W(5,40),M(A,49,15),S(10,49,br(926,3,.88,TAIL)),*W(6,56)]
def part5():   # the walking bass pattern; the two swap, the voice calls the groove back
    return [M(A,1,8),S(5,1,'silence'),S(6,1,L1,'Log drum alone'),S(10,1,br(931,1,.86)),*W(6,8),M(A,17,5),S(5,17,P1),S(10,17,br(933,2,.86,GAP)),*W(5,24),
        M(A,33,1),S(6,33,L2,'Back it comes'),S(5,33,P2),S(10,33,br(934,2,.88)),
        *W(5,40),M(A,49,13),S(10,49,br(935,3,.88)),*W(6,56)]
def part6():
    return [M(A,1,5),S(5,1,P2,'Maximum pressure'),S(6,1,L1),S(10,1,br(942,3,.9)),*W(5,8),M(A,17,15),S(10,17,br(943,3,.9,GAP)),*W(6,24),
        M(A,33,2),S(5,33,'silence'),S(9,33,PAD,'Pad over the top'),S(10,33,br(944,2,.9,HEAD)),*W(6,40),M(A,49,1),S(10,49,br(946,3,.9,TAIL)),*W(6,56)]
def part7():
    return [M(A,1,9),S(9,1,'silence'),S(5,1,P1,'Letting off'),S(10,1,br(951,0,.8)),*W(5,8),M(A,17,3),S(6,17,'silence'),F(10,17,-.4,8),*W(5,24),
        M(A,33,9),S(10,33,br(952,0,.7,HEAD)),F(10,33,0),
        M(A,49,0),S(1,49,H2,'Kick back to Strudel'),S(3,49,mel([[(2,'f1',2),(6,'f1',1),(10,'f1',2),(14,'f1',2)]],.96,.85),'Sub takes over'),ST(A,50,CLOSED),S(1,57,H1)]
PARTS=[(part1,32),(part2,64),(part3,32),(part4,64),(part5,64),(part6,64),(part7,64)]
if __name__=='__main__': run(PARTS, scale=SCALE)
