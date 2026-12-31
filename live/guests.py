#!/usr/bin/env python3
"""guests.py: who is in the chat of the Twitch channel (output.channel). Reads the chat anonymously (no account, nothing is
ever written there) and keeps <data>/guests.json: {connected, here: [names now], arrived: [[time, name]], messages, last}.
<data>/guests.log gets a line per arrival and message. Names of guests stay on this computer.
Limits: only signed-in viewers with an open chat are listed, joins arrive in batches some minutes late, and the total
number of viewers is not in the chat."""
import json
import os
import random
import re
import socket
import ssl
import sys
import time

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'tools'))
import config  # noqa: E402

HOST = 'irc.chat.twitch.tv'
BOTS = {'nightbot', 'streamelements', 'streamlabs', 'moobot', 'fossabot', 'wizebot', 'sery_bot', 'commanderroot',
        'soundalerts', 'kofistreambot', 'own3d', 'pokemoncommunitygame', 'blerp', 'frostytoolsdotcom', 'tangiabot'}


class Guests:
    def __init__(self, folder, channel):
        self.folder, self.channel = folder, channel
        self.state = {'connected': False, 'here': [], 'arrived': [], 'messages': 0, 'last': None}

    def save(self):
        f = os.path.join(self.folder, 'guests.json')
        with open(f + '.new', 'w') as o:
            json.dump(self.state, o, ensure_ascii=False)
        os.replace(f + '.new', f)

    def log(self, text):
        with open(os.path.join(self.folder, 'guests.log'), 'a') as o:
            o.write(time.strftime('%Y-%m-%d %H:%M:%S ') + text + '\n')

    def stranger(self, n):
        return n != self.channel and n not in BOTS and not n.startswith('justinfan')

    def arrives(self, n):
        if self.stranger(n) and n not in self.state['here']:
            self.state['here'].append(n)
            self.state['arrived'] = (self.state['arrived'] + [[int(time.time()), n]])[-200:]
            self.log('arrives ' + n)

    def line(self, text):
        """one IRC line; returns the answer to send, if any"""
        if text.startswith('PING'):
            return 'PONG' + text[4:]
        if m := re.match(r':\S+ 353 \S+ = #\S+ :(.*)', text):
            for n in m[1].split():
                self.arrives(n)
        elif m := re.match(r':(\w+)!\S+ (JOIN|PART|PRIVMSG) #\w+(?: :(.*))?', text):
            n, what, said = m.groups()
            if what == 'PART':
                self.state['here'] = [q for q in self.state['here'] if q != n]
                if self.stranger(n):
                    self.log('leaves ' + n)
            else:
                self.arrives(n)
                if what == 'PRIVMSG' and self.stranger(n):
                    self.state['messages'] += 1
                    self.state['last'] = int(time.time())
                    self.log('%s writes: %s' % (n, (said or '')[:200]))
        return None

    def session(self):
        with socket.create_connection((HOST, 6697), timeout=15) as raw, \
             ssl.create_default_context().wrap_socket(raw, server_hostname=HOST) as s:
            s.sendall(('CAP REQ :twitch.tv/membership\r\nNICK justinfan%d\r\nJOIN #%s\r\n'
                       % (random.randint(10000, 99999), self.channel)).encode())
            s.settimeout(420)
            buf = b''
            self.state.update(here=[], connected=True)
            self.save()
            while data := s.recv(4096):
                *lines, buf = (buf + data).split(b'\r\n')
                for b in lines:
                    answer = self.line(b.decode(errors='replace'))
                    if answer:
                        s.sendall((answer + '\r\n').encode())
                self.save()


def main():
    c = config.resolved(config.load())
    channel = c['output']['channel'].lower()
    if not re.fullmatch(r'\w+', channel):
        sys.exit('guests: set output.channel to the name of the Twitch channel')
    os.makedirs(c['paths']['data'], exist_ok=True)
    guests = Guests(c['paths']['data'], channel)
    while True:
        try:
            guests.session()
        except OSError as e:
            guests.log('connection lost: ' + type(e).__name__)
        guests.state['connected'] = False
        guests.save()
        time.sleep(15)


if __name__ == '__main__':
    main()
