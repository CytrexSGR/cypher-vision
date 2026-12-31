# "Talk Box" with voices: talk_box.py as it is, plus two moments on stream 7 (see voices.example.json for the phrases).
# Moment 1, break bars 8 to 15: two voices talk ("Talk to me", "Who's talking?", "I heard you", "Say it again") and the
# bass answers in the bars between. Moment 2, "arguing" bar 24: both mouths stop for one bar and a voice cuts in, chopped.
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
from toolkit import *
import talk_box as base

ANSWERS=[base.bs([(3,'a1',1),(6,'c2',1),(9,'a1',2)]),base.bs([(2,'e2',1),(4,'d2',1),(10,'a1',2)]),base.bs([(1,'g1',1),(3,'a1',1),(7,'c2',2)]),base.bs([(3,'d2',1),(5,'c2',1),(7,'a1',1),(11,'g1',1),(13,'a1',2)])]
DIALOGUE=['talk_to_me','who_is_talking','i_heard_you','say_it_again']
def part4():   # break: the log drum asks, then the two voices talk (bars 8, 10, 12, 14) and the bass answers in the bars between
    X=[*base.pause(base.PULSE,'Break: who is talking'),S(3,1,'silence'),F(3,2,0),F(6,1,0),S(6,1,base.L1,'Question'),F(9,1,-.5),S(9,1,base.PAD,'Pad, wide'),F(9,2,0,12),
        S(6,7,'silence'),*V(8,DIALOGUE)]
    for i,m in enumerate(ANSWERS): X+=[S(3,9+2*i,m,'Bass answers'),S(3,10+2*i,'silence')]
    return X+[S(6,17,base.L3,'Mouth again'),S(5,17,base.P2,'Wrong answer, far'),F(5,17,-.6),F(5,18,0,6),*W(5,20),S(5,21,'silence'),
        S(3,19,base.bs([(2,'a1',3)],[(9,'g1',2),(14,'c2',2)]),'Bass mumbles'),F(3,19,-.5),F(3,20,-.1,5),
        S(1,25,base.ROLL,'Roll'),S(2,25,base.br(721,0,.6),'Loop rushes in'),F(2,25,-.7),F(2,26,-.1,6),S(3,25,base.B2),F(9,25,-.85,8)]
def part4a(): return [x for x in part4() if x['ab_takt']<=16]                      # the break is laid as two parts of 16 bars
def part4b(): return [{**x,'ab_takt':x['ab_takt']-16} for x in part4() if x['ab_takt']>16]
def part6():   # arguing: both mouths stop for bar 24 and a voice cuts in, chopped
    X=[x for x in base.part6() if not(x['ziel']=='strom:5' and x['ab_takt']==1)]
    return X+[S(5,1,'silence'),S(6,24,'silence'),S(5,24,'silence'),*V(24,'say_it_again','chopped')]
PARTS=[(base.part1,32),(base.part2,64),(base.part3,64),(part4a,16),(part4b,16),(base.part5,64),(part6,64),(base.part7,32),(base.part8,32)]
if __name__=='__main__': run(PARTS)
