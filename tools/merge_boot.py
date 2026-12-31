#!/usr/bin/env python3
"""merge_boot.py [file]: resolves the usual conflicts in src/boot.js, where two branches added part names to the same list.
Per conflict block and line it keeps our line and inserts the names only the other side has, after their left neighbour.
Anything else is refused: merge by hand."""
import re
import sys


def names(line):
    return re.findall(r"'(\d[\w-]+)'", line)


def resolve(match):
    ours, theirs = match.group(1).splitlines(), match.group(2).splitlines()
    if len(ours) != len(theirs):
        sys.exit('merge_boot: the two sides have different line counts, merge by hand')
    for i, (a, b) in enumerate(zip(ours, theirs)):
        other = names(b)
        for k, x in enumerate(other):
            if x in names(a):
                continue
            left = next((y for y in reversed(other[:k]) if y in names(a)), None)
            if not left:
                sys.exit(f'merge_boot: no neighbour for {x}, merge by hand')
            a = a.replace(f"'{left}'", f"'{left}', '{x}'", 1)
            print('inserted', x, 'after', left)
        ours[i] = a
    return '\n'.join(ours) + '\n'


if __name__ == '__main__':
    path = sys.argv[1] if len(sys.argv) > 1 else 'src/boot.js'
    with open(path) as f:
        text = f.read()
    text = re.sub(r'<<<<<<< [^\n]*\n(.*?)(?:\|\|\|\|\|\|\| [^\n]*\n.*?)?=======\n(.*?)>>>>>>> [^\n]*\n', resolve, text, flags=re.S)
    if '<<<<<<<' in text or '>>>>>>>' in text:
        sys.exit('merge_boot: a conflict is left, merge by hand')
    with open(path, 'w') as f:
        f.write(text)
