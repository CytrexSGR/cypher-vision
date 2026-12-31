"""mirror.py <port> <data dir> [once]: keeps a copy of the data folder's files (via the gate) current on the probe computer."""
import os
import sys
import time
import urllib.error
import urllib.request

base = 'http://127.0.0.1:%s/data/' % sys.argv[1]
data = sys.argv[2]
os.makedirs(data + '/graphs', exist_ok=True)


def fetch(name):
    target = '%s/%s' % (data, name)
    try:
        b = urllib.request.urlopen(base + name, timeout=2).read()
    except urllib.error.HTTPError as e:
        if e.code == 404 and os.path.exists(target):
            os.remove(target)
        return
    except Exception:
        return                       # an outage keeps the last copy
    with open(target + '.new', 'wb') as f:
        f.write(b)
    os.replace(target + '.new', target)


def turn():
    for name in ('state.json', 'note.json', 'wishes.json'):
        fetch(name)
    try:
        for name in urllib.request.urlopen(base + 'graphs', timeout=2).read().decode().split():
            fetch('graphs/' + name)
    except Exception:
        pass


turn()
while len(sys.argv) < 4:
    time.sleep(1)
    turn()
