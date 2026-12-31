#!/usr/bin/env python3
"""Read-only gate on this computer for a probe on another one: gate.py. Prints its port (localhost only), then serves GET
/lage /pegel /strudel /schritte of the studio and /data/<file> of the data folder. Nothing else passes, no other method is answered."""
import os
import re
import sys
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import config  # noqa: E402

CONF = config.resolved(config.load())
STUDIO, DATA = CONF['sound']['studio_url'].rstrip('/'), CONF['paths']['data']


class H(BaseHTTPRequestHandler):
    def do_GET(s):
        p = s.path.split('?')[0]
        try:
            if p in ('/lage', '/pegel', '/strudel', '/schritte'):
                b = urllib.request.urlopen(STUDIO + s.path, timeout=2).read()
            elif re.fullmatch(r'/data/((state|note|wishes)\.json|graphs/[a-z0-9_-]{1,40}\.json)', p):
                with open(DATA + p[5:], 'rb') as f:
                    b = f.read()
            elif p == '/data/graphs':
                b = '\n'.join(f for f in os.listdir(DATA + '/graphs') if f.endswith('.json')).encode()
            else:
                return s.send_error(404)
        except FileNotFoundError:
            return s.send_error(404)
        except Exception:
            return s.send_error(502)
        s.send_response(200)
        s.send_header('Content-Length', str(len(b)))
        s.end_headers()
        s.wfile.write(b)

    def log_message(s, *a):
        pass


h = ThreadingHTTPServer(('127.0.0.1', 0), H)
print(h.server_address[1], flush=True)
h.serve_forever()
