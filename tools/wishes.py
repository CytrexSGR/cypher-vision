#!/usr/bin/env python3
"""Viewers' wishes for the broadcast stage: wishes.py [--out file] [--test]
Reads the Twitch chat anonymously (justinfan, no token), read only: it never sends a chat message and never stores or logs
names or message texts. A message that is exactly one of the known commands becomes a wish in <data>/wishes.json (the channel is output.channel):
  {"nr": counter, "letzte": [{"nr", "was", "zeit"}, at most 12], "verbunden": bool}
--test reads lines from stdin instead of the network: raw IRC lines, or a bare "!command"."""
import argparse, json, os, random, signal, socket, ssl, sys, time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import config  # noqa: E402

CONF = config.resolved(config.load())
HOST, PORT, CHANNEL = 'irc.chat.twitch.tv', 6697, CONF['output']['channel'].lower()
COMMANDS = frozenset('stars rain snow fog lanterns birds waves gold blue red green calm'.split())
COOL_ONE, COOL_ALL = 12.0, 4.0
KEEP = 12
SILENCE = 390          # Twitch pings about every 5 minutes; longer silence means a dead line
MAX_LINE = 16384


class Stop(BaseException):
    """SIGTERM or SIGINT: unwind from wherever we block."""


def log(*a):
    print('wishes:', *a, file=sys.stderr, flush=True)


class Wishes:
    def __init__(self, path):
        self.path, self.nr, self.last, self.connected = path, 0, [], False
        self.at, self.any_at = {}, -1e9
        try:                                    # keep counting after a restart, so the stage does not miss wishes
            with open(path) as f:
                old = json.load(f)
            self.nr = int(old['nr'])
            self.last = [{'nr': int(x['nr']), 'was': x['was'], 'zeit': float(x['zeit'])}
                         for x in old['letzte'] if x['was'] in COMMANDS][-KEEP:]
        except (OSError, ValueError, KeyError, TypeError):
            pass

    def write(self):
        tmp = '%s.%d.tmp' % (self.path, os.getpid())
        try:
            os.makedirs(os.path.dirname(self.path) or '.', exist_ok=True)
            with open(tmp, 'w') as f:
                json.dump({'nr': self.nr, 'letzte': self.last, 'verbunden': self.connected}, f)
            os.replace(tmp, self.path)
        except OSError as e:
            log('cannot write the wish file:', e.strerror)

    def status(self, connected):
        if connected != self.connected:
            self.connected = connected
            self.write()

    def message(self, text):
        # some chat clients append an invisible tag character to get past Twitch's duplicate filter
        text = text.rstrip(' \r\n\U000e0000')
        if not text.startswith('!') or text[1:] not in COMMANDS:
            return
        was, now = text[1:], time.monotonic()
        if now - self.any_at < COOL_ALL or now - self.at.get(was, -1e9) < COOL_ONE:
            return
        self.at[was] = self.any_at = now
        self.nr += 1
        self.last = (self.last + [{'nr': self.nr, 'was': was, 'zeit': round(time.time(), 2)}])[-KEEP:]
        self.write()
        log('wish %d: %s' % (self.nr, was))


def parse(line):
    """(command, params) of one IRC line; the sender prefix and the tags are thrown away unread."""
    if line.startswith('@'):
        line = line.partition(' ')[2]
    if line.startswith(':'):
        line = line.partition(' ')[2]
    command, _, params = line.partition(' ')
    return command, params


def handle(line, wishes):
    command, params = parse(line)
    if command == 'PRIVMSG':
        target, _, text = params.partition(' :')
        if target == '#' + CHANNEL:
            wishes.message(text)
    return command, params


def session(wishes):
    """One connection, until it breaks or the server asks us to come back."""
    with socket.create_connection((HOST, PORT), timeout=20) as raw, \
         ssl.create_default_context().wrap_socket(raw, server_hostname=HOST) as sock:
        def send(s):                            # protocol lines only: NICK, JOIN, PONG
            sock.sendall((s + '\r\n').encode())
        send('NICK justinfan%d' % random.randint(10000, 99999))
        send('JOIN #' + CHANNEL)
        sock.settimeout(SILENCE)
        buf = b''
        while True:
            data = sock.recv(4096)
            if not data:
                return
            buf += data
            *lines, buf = buf.split(b'\r\n')
            if len(buf) > MAX_LINE:
                buf = b''
            for b in lines:
                command, params = handle(b.decode('utf-8', 'replace'), wishes)
                if command == 'PING':
                    send('PONG ' + params)
                elif command == '366':                   # end of the name list: we are in
                    if not wishes.connected:
                        log('joined #' + CHANNEL)
                    wishes.status(True)
                elif command == 'RECONNECT':
                    return


def network(wishes):
    pause = 1.0
    while True:
        start = time.monotonic()
        try:
            session(wishes)
            log('connection closed')
        except OSError as e:                    # includes timeouts and TLS errors
            log('connection lost:', type(e).__name__)
        except Exception as e:                  # never die over a strange line; the type only, no content
            log('error:', type(e).__name__)
        wishes.status(False)
        if time.monotonic() - start > 60:
            pause = 1.0
        time.sleep(pause * random.uniform(1.0, 1.3))
        pause = min(pause * 2, 60.0)


def test(wishes):
    for line in sys.stdin:
        line = line.rstrip('\r\n')
        if line.startswith('!'):
            wishes.message(line)
        else:
            handle(line, wishes)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--out', default=os.path.join(CONF['paths']['data'], 'wishes.json'))
    ap.add_argument('--test', action='store_true', help='lines from stdin instead of the network')
    args = ap.parse_args()

    def stop(*_):
        signal.signal(signal.SIGTERM, signal.SIG_IGN)
        signal.signal(signal.SIGINT, signal.SIG_IGN)
        raise Stop

    signal.signal(signal.SIGTERM, stop)
    signal.signal(signal.SIGINT, stop)
    if not args.test and not CHANNEL:
        sys.exit('wishes: set output.channel to the name of the Twitch channel')
    wishes = Wishes(args.out)
    wishes.write()
    try:
        (test if args.test else network)(wishes)
    except Stop:
        pass
    finally:
        wishes.connected = False
        wishes.write()


if __name__ == '__main__':
    main()
