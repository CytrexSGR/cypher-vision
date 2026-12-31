# A bar stool, built with kit.py.  blender -b -P example_prop.py -- <out folder>
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

out = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "."
bpy.ops.wm.read_factory_settings(use_empty=True)
lathe([(0, 0), (.25, 0), (.25, .012), (.22, .035), (.09, .055), (.05, .08)], (0, 0, 0), M("chrome"), 28)
cyl(.035, .68, (0, 0, .42), M("chrome"), 14)
cyl(.05, .2, (0, 0, .17), M("aluminium"), 14)
ring(.17, .016, (0, 0, .28), M("chrome"), 28, 8)
for a in range(3):
    tube([(0, 0, .28), (.17 * math.cos(a * 2.094 + .5), .17 * math.sin(a * 2.094 + .5), .28)], .012, M("chrome"))
cyl(.15, .03, (0, 0, .755), M("black"), 28)
lathe([(0, .76), (.19, .76), (.215, .785), (.218, .825), (.2, .855), (.12, .875), (0, .88)], (0, 0, 0), M("leather"), 32)
ring(.214, .008, (0, 0, .79), M("brass"), 32, 6)
ring(.214, .006, (0, 0, .835), M("leather"), 32, 6)
tube([(.03, 0, .72), (.2, 0, .71), (.22, 0, .69)], .008, M("chrome"))
bake("barstool", out)
