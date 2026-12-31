# Chapter "Minor Second, Act Two": the running piece developed further. C phrygian, 152 BPM, 256 bars (6:44). Follows minor_second without a transition.
# Idea: the kick breaks loose and comes home twice (a feint), then the bass walks through four roots, last the motif as stabs over everything.
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
from toolkit import *
from minor_second import *
BB=[(2,'c2',1),(5,'c2',1,.6),(6,'g2',1),(9,'bb1',1),(12,'c2',1),(13,'eb2',1),(15,'db2',1)]; BC=[(2,'c2',1),(5,'g2',1),(6,'f2',1,.7),(9,'eb2',1),(12,'db2',2),(15,'c2',1,.6)]
KB=kit([(0,7,10),(0,3,10)],.95,HATS(.27),SHAKER(.13),SNARE(.42),CLAP(.34),CONGA,GHOSTS)
free=mel([BB,BC],.95,.85)
def walk(v=.95): return mel([B1,tr([B2],-4,3)[0],tr([B1],-2,3)[0],B4],v,.85)      # C, Ab, Bb, C: the bass walks
AK=('c3','eb3','g3'); AF=('db3','f3','ab3')
STAB=mel([[(3,AK,1),(6,AK,1),(11,AF,2)],[(3,AK,1),(6,AK,1),(9,AF,1),(14,AK,2)],[(3,AK,1),(6,AK,1),(11,AF,2)],[(1,AF,1),(3,AK,1),(7,AF,1),(10,AK,1),(13,AF,2)]],.68,.9)
def part1():
    return [S(1,1,KB,'Kick breaks loose'),F(10,1,0),S(3,1,free,'Bass runs along'),S(5,1,answer(0)),S(6,1,calls(1)),S(10,1,loop(1241,3,.8)),*W(6,8),
        S(1,17,KR,'Straight again'),S(3,17,strut(1)),S(5,17,'silence'),F(2,17,-.4),S(2,17,loop(1242,2,.75,H1)),F(2,18,0,6),*W(6,24),S(10,25,loop(1243,3,.8,H2)),
        S(1,33,KB,'And loose once more'),S(3,33,free),S(6,33,'silence'),S(5,33,answer(2),'Motif, both notes'),*W(5,40),
        S(1,41,KF,'Home on the one'),S(3,41,strut(0)),S(2,41,'silence'),S(6,41,calls(2)),S(10,49,loop(1244,2,.79,H1)),S(1,49,KG),*W(6,56),S(3,57,strut(2))]
def part2():
    return [S(1,1,KC,'Bass goes for a walk'),S(3,1,walk()),S(5,1,'silence'),S(6,1,calls(0)),F(2,1,-.4),S(2,1,loop(1245,1,.74,H2)),F(2,2,0,6),S(10,1,loop(1246,2,.79)),*W(6,8),
        F(5,17,-.6),S(5,17,STAB,'Stabs push off the beat'),F(5,18,0,14),S(2,17,'silence'),*W(6,24),S(10,25,loop(1247,3,.8,H1)),
        S(6,33,'silence'),S(1,33,KR,'Ride opens up'),S(2,33,loop(1248,2,.75,H3)),*W(5,40),S(10,41,loop(1249,3,.8)),
        S(2,49,'silence'),S(6,49,calls(1),'Log drum calls'),S(3,49,walk()),*W(5,56),S(5,57,answer(1),'Motif cuts in')]
def part3():
    return [S(1,1,kit((),.9,SHAKER(.12),CONGA,CLAP(.26)),'Only hips'),S(3,1,'silence'),S(10,1,'silence'),S(5,1,answer(0,0,.7)),S(6,1,calls(0,0,.74)),*W(6,4),
        S(1,9,kit((0,),.85,CONGA,'s("<sd:2*4 sd:2*4 sd:2*8 sd:2*8 sd:2*8 sd:2*16 sd:2*16 [sd:2*12 ~ ~ ~ ~]>").velocity(saw.range(0.14,0.5).slow(8))'),'Snare builds'),F(5,9,.3,7),F(6,9,.3,7),
        S(1,17,KR,'Drop: everybody'),F(5,17,0),F(6,17,0),S(3,17,strut(0),'Bass struts'),S(5,17,STAB),S(6,17,calls(2)),S(10,17,loop(1250,3,.81,H1)),*W(5,24),S(3,25,strut(1))]
def part4():
    return [S(1,1,KG,'Everyone talks'),S(3,1,strut(2)),S(5,1,answer(1)),S(6,1,calls(1)),S(10,1,loop(1251,2,.79,H2)),*W(5,8),
        S(3,17,walk(),'Last walk'),S(6,17,'silence'),F(2,17,-.4),S(2,17,loop(1252,1,.73,H1)),F(2,18,0,6),S(5,17,STAB),*W(5,24),
        S(1,33,KF,'Motif alone again'),S(3,33,strut(0)),S(5,33,mo(M1,M2)),S(2,33,'silence'),S(10,33,loop(1253,1,.76,H1)),*W(5,40),
        S(6,49,calls(0)),S(1,49,KC,'Running on'),S(3,49,strut(1)),*W(6,56)]
def part5():
    return [S(1,1,K4),S(3,1,strut(0)),S(5,1,mo(M1)),S(10,1,loop(1254,1,.75,H1)),*W(6,8),S(6,17,'silence'),S(1,17,K2),*W(5,24)]
PARTS=[(part1,64),(part2,64),(part3,32),(part4,64),(part5,32)]
if __name__=='__main__': run(PARTS)
