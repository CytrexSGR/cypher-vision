"""Tests of tools/config.py: python3 tools/test_config.py"""
import json
import os
import shlex
import stat
import subprocess
import sys
import tempfile
import unittest

TOOL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'config.py')
DUMMY = 'live_dummy_0000_abcdefghij'


class Config(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.dir = os.path.join(self.tmp.name, 'cfg')
        self.file = os.path.join(self.dir, 'config.json')

    def tearDown(self):
        self.tmp.cleanup()

    def run_tool(self, *args, stdin=None):
        env = dict(os.environ, CYPHER_VISION_CONFIG=self.file)
        return subprocess.run([sys.executable, '-B', TOOL, *args], input=stdin, env=env, capture_output=True, text=True, timeout=30)

    def ok(self, *args, **kw):
        r = self.run_tool(*args, **kw)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        return r.stdout

    def write(self, data):
        os.makedirs(self.dir, exist_ok=True)
        with open(self.file, 'w') as f:
            f.write(data if isinstance(data, str) else json.dumps(data))

    def env_vars(self):
        out = {}
        for word in shlex.split(self.ok('env')):
            if word != 'export':
                k, v = word.split('=', 1)
                out[k] = v
        return out

    def mode(self, path):
        return stat.S_IMODE(os.stat(path).st_mode)

    def test_defaults_without_a_file(self):
        self.assertEqual(self.ok('get', 'stage.port').strip(), '8737')
        self.assertEqual(self.ok('get', 'output.mode').strip(), 'off')
        self.assertEqual(self.ok('get', 'stage.show_code').strip(), 'true')
        self.assertFalse(os.path.exists(self.file), 'reading must not write')

    def test_get_of_a_section_and_of_nothing(self):
        self.assertEqual(json.loads(self.ok('get', 'obs'))['port'], 4455)
        self.assertNotEqual(self.run_tool('get', 'no.such').returncode, 0)

    def test_set_keeps_unknown_fields_and_types(self):
        self.write({'version': 1, 'extra': {'x': 1}, 'stage': {'mine': 'yes'}})
        self.ok('set', 'stage.port', '8999')
        self.ok('set', 'record.enabled', 'false')
        with open(self.file) as f:
            data = json.load(f)
        self.assertEqual(data['extra'], {'x': 1})
        self.assertEqual(data['stage'], {'mine': 'yes', 'port': 8999})
        self.assertIs(data['record']['enabled'], False)
        self.assertEqual(self.mode(self.file), 0o600)
        self.assertEqual(os.listdir(self.dir), ['config.json'], 'no temporary file left')

    def test_set_writes_a_new_file_and_renames_it(self):
        self.write({'version': 1})
        os.chmod(self.file, 0o644)
        before = os.stat(self.file).st_ino
        self.ok('set', 'stage.world', 'club')
        self.assertNotEqual(os.stat(self.file).st_ino, before)
        self.assertEqual(self.mode(self.file), 0o600)

    def test_set_refuses_wrong_values(self):
        for path, value in (('stage.port', 'abc'), ('output.mode', 'maybe'), ('record.enabled', 'perhaps'),
                            ('output.stream_key', 'x'), ('obs.password', 'x')):
            self.assertNotEqual(self.run_tool('set', path, value).returncode, 0, path)
        self.assertFalse(os.path.exists(self.file))

    def test_a_broken_file_is_never_overwritten(self):
        self.write('{ broken')
        self.assertNotEqual(self.run_tool('set', 'stage.port', '1').returncode, 0)
        with open(self.file) as f:
            self.assertEqual(f.read(), '{ broken')

    def test_env_is_shell_safe(self):
        self.ok('set', 'stage.world', "a'b $(touch /nonexistent) c")
        env = self.env_vars()
        self.assertEqual(env['CV_STAGE_WORLD'], "a'b $(touch /nonexistent) c")
        self.assertEqual(env['CV_STAGE_SHOW_CODE'], '1')
        self.assertTrue(env['CV_PATHS_DATA'].endswith('cypher-vision'))
        self.assertEqual(env['CV_RECORD_FOLDER'], env['CV_PATHS_DATA'] + '/recordings')

    def test_env_derives_server_and_key_file(self):
        env = self.env_vars()
        self.assertEqual(env['CV_OUTPUT_URL'], 'rtmps://live.twitch.tv:443/app')
        self.assertEqual(env['CV_KEY_FILE'], self.dir + '/secrets/stream_key_twitch')
        self.ok('set', 'output.platform', 'custom')
        self.ok('set', 'output.server', 'rtmp://127.0.0.1:1935/x')
        self.assertEqual(self.env_vars()['CV_OUTPUT_URL'], 'rtmp://127.0.0.1:1935/x')

    def test_secrets_are_0600_and_never_printed(self):
        out = self.ok('secret', 'set', 'stream_key_twitch', stdin=DUMMY + '\n')
        path = self.dir + '/secrets/stream_key_twitch'
        with open(path) as f:
            self.assertEqual(f.read(), DUMMY)
        self.assertEqual(self.mode(path), 0o600)
        self.assertEqual(self.mode(self.dir + '/secrets'), 0o700)
        out += self.ok('env') + self.run_tool('check').stdout + self.ok('secret', 'status')
        self.assertNotIn(DUMMY, out)
        self.assertIn('stream_key_twitch set', self.ok('secret', 'status'))
        self.ok('secret', 'delete', 'stream_key_twitch')
        self.assertFalse(os.path.exists(path))

    def test_secret_names_and_values_are_checked(self):
        for name, value in (('../x', 'a'), ('other', 'a'), ('stream_key_twitch', ''), ('stream_key_twitch', 'a b')):
            self.assertNotEqual(self.run_tool('secret', 'set', name, stdin=value).returncode, 0, name)

    def test_check_names_what_is_missing(self):
        self.assertEqual(self.run_tool('check').returncode, 0)
        self.ok('set', 'output.mode', 'direct')
        r = self.run_tool('check')
        self.assertEqual(r.returncode, 1)
        self.assertIn('stream_key_twitch', r.stdout)
        self.assertIn('output.channel', r.stdout)
        self.ok('set', 'output.channel', 'example')
        self.ok('secret', 'set', 'stream_key_twitch', stdin=DUMMY)
        self.assertEqual(self.run_tool('check').returncode, 0)
        os.chmod(self.dir + '/secrets/stream_key_twitch', 0o644)
        self.assertIn('0600', self.run_tool('check').stdout)

    def test_check_json(self):
        self.ok('set', 'output.mode', 'direct')
        self.ok('set', 'output.platform', 'custom')
        data = json.loads(self.run_tool('check', '--json').stdout)
        self.assertFalse(data['ok'])
        self.assertTrue(any('output.server' in p for p in data['problems']))

    def test_a_wrong_type_in_the_file_is_reported_and_replaced_by_the_default(self):
        self.write({'stage': {'port': 'eight'}, 'record': 'no'})
        self.assertEqual(self.env_vars()['CV_STAGE_PORT'], '8737')
        self.assertIn('stage.port', self.run_tool('check').stdout)


if __name__ == '__main__':
    unittest.main()
