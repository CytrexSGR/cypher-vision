"""Import path for the body tools: the shared modules in figures/ and figures/dance/."""
import pathlib, sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent), str(HERE.parent / "dance")]
