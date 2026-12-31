#!/usr/bin/env python3
"""Tests of the chapter kit (machines, voice) and of what the player tells the stage. python3 programme/test_toolkit.py"""
import contextlib
import io
import os
import sys
import tempfile
import unittest

TMP = tempfile.mkdtemp()                                        # an empty configuration: the example data files apply
os.environ['CYPHER_VISION_CONFIG'] = os.path.join(TMP, 'config.json')
with open(os.environ['CYPHER_VISION_CONFIG'], 'w') as f:
    f.write('{"paths": {"data": "%s"}}' % TMP)
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
import toolkit as K                                             # noqa: E402
import player                                                   # noqa: E402

DRUMS = 'machine kick pattern 1/1'


def check(moves, bars=32, **kw):
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        ok = K.check([(lambda: moves, bars)], **kw)
    return ok, out.getvalue()


def run(strip_open=True, pattern=1):
    """a machine that starts at bar 1 and is stopped and closed at bar 17"""
    return ([K.ST(1, 1, -5)] if strip_open else []) + [K.M(1, 1, pattern), K.M(1, 17, 0), K.ST(1, 18, K.CLOSED)]


class Machines(unittest.TestCase):
    def test_clean_machine_part_passes(self):
        ok, out = check(run(), scale={5, 6})
        self.assertTrue(ok, out)

    def test_machine_counts_as_kick(self):
        self.assertIn('two kicks at once', check(run() + [K.S(1, 1, K.kit()), K.S(1, 17, 'silence')], scale={5, 6})[1])

    def test_closed_strip(self):
        self.assertIn('closed strip', check(run(strip_open=False), scale={5, 6})[1])

    def test_bass_outside_the_key(self):
        self.assertIn('bass outside the key', check(run(), scale={0})[1])

    def test_must_be_stopped_at_the_end(self):
        self.assertIn('machine still running', check([K.ST(1, 1, -5), K.M(1, 1, 1)], scale={5, 6})[1])

    def test_knob_needs_a_start_and_goes_back(self):
        self.assertIn('needs von', check([K.MK(1, 'kick', 'decay', 1, .8)])[1])
        self.assertIn('knob not back', check([K.MK(1, 'kick', 'decay', 1, .8, von=.5)])[1])
        ok, out = check([K.MK(1, 'kick', 'decay', 1, .8, von=.5), K.MK(1, 'kick', 'decay', 9, .5)])
        self.assertTrue(ok, out)

    def test_unknown_pattern(self):
        with self.assertRaises(AssertionError):
            K.M(1, 1, 999)


class Voice(unittest.TestCase):
    def test_a_phrase_passes(self):
        ok, out = check(K.V(3, 'talk_to_me'))
        self.assertTrue(ok, out)

    def test_dialogue_every_second_bar(self):
        m = K.V(9, ['check_the_pressure', 'more_pressure'])
        self.assertEqual([x['ab_takt'] for x in m if x['ziel'] == 'strom:7' and x['muster'] != 'silence'], [9, 11])

    def test_only_V_may_use_stream_7(self):
        self.assertIn('takes only V', check([K.S(7, 1, 's("bd")'), K.S(7, 2, 'silence')])[1])

    def test_not_over_a_leading_melody(self):
        lead = [K.S(5, 1, K.mel([[(2, 'a3', 1)]])), K.S(5, 9, 'silence')]
        self.assertIn('voice over a leading melody', check(lead + K.V(3, 'talk_to_me'))[1])

    def test_a_loop_holds_at_most_32_beats(self):
        for s in K.voices().values():
            self.assertLessEqual(len(s['phrases']), 8)


class Halves(unittest.TestCase):
    def test_a_long_part_is_laid_as_two(self):
        def part4():
            return [K.F(1, 1, -.5), K.F(1, 16, 0), K.F(1, 17, -.5), K.F(1, 30, 0, 2)]
        a, b = K.halves(part4)
        self.assertEqual((a.__name__, b.__name__), ('part4a', 'part4b'))
        self.assertEqual([x['ab_takt'] for x in a()], [1, 16])
        self.assertEqual([x['ab_takt'] for x in b()], [1, 14])


class StageEvents(unittest.TestCase):
    def moves(self, *m):
        return player.events(list(m), 1, {})

    def test_break_pulse_is_not_a_groove(self):
        pulse, groove = K.kit((0,), .7), K.kit()
        self.assertFalse(self.moves(K.S(1, 1, pulse), K.S(3, 1, 'note("a1")'))[0]['kick'])
        self.assertTrue(self.moves(K.S(1, 1, groove), K.S(3, 1, 'note("a1")'))[0]['kick'])

    def test_machine_is_kick_drums_and_bass(self):
        ev = self.moves(K.M(1, 1, 1), K.M(1, 9, 0))
        self.assertEqual((ev[0]['takt'], ev[0]['kick'], ev[0]['an']), (1, True, [1, 3]))
        self.assertEqual((ev[1]['takt'], ev[1]['kick'], ev[1]['an']), (9, False, []))


if __name__ == '__main__':
    unittest.main()
