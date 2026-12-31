#!/usr/bin/env python3
"""One configuration file for every tool of cypher-vision.

The file is $CYPHER_VISION_CONFIG, default ~/.config/cypher-vision/config.json (mode 0600).
Unknown fields are kept, missing fields take the default, a change is written to a new file and renamed.
Secrets never stand in it: they lie in secrets/ next to it, one file each, mode 0600, and are never printed.

  config.py get <path>                    print one value (sections as JSON)
  config.py env                           shell assignments: eval "$(python3 tools/config.py env)"
  config.py set <path> <value>            change one value
  config.py check [--json]                name what is missing
  config.py secret set|delete <name>      set reads the value from standard input
  config.py secret status                 which secrets are set
"""
import copy
import json
import os
import shlex
import stat
import sys
import tempfile

# "paths", "sound.ports", "live" and "probe" are read by the tools in live/ and tools/; a setup page may ignore them.
DEFAULTS = {
    'version': 1,
    'stage': {'port': 8737, 'world': 'insel', 'language': 'en', 'effects': 'calm', 'show_code': True, 'show_titles': True, 'crowd': 'few',
              'captions': {'title': 'Cypher Vision', 'place': '', 'lines': []}},   # the words on the broadcast picture
    'sound': {'source': 'studio', 'studio_url': 'http://127.0.0.1:47300', 'input': '',
              'ports': 'cypherdj-kern:master_L,cypherdj-kern:master_R'},
    'output': {'mode': 'off', 'platform': 'twitch', 'server': '', 'channel': '', 'width': 1920, 'height': 1080, 'fps': 30,
               'video_kbit': 6000, 'audio_kbit': 160, 'encoder': 'auto'},
    'obs': {'enabled': False, 'host': '127.0.0.1', 'port': 4455, 'scene': ''},
    'record': {'enabled': True, 'folder': '', 'segment_min': 60},
    'paths': {'data': '', 'media': '', 'world_media': '', 'dj': '', 'reference': ''},
    'live': {'display': ':99', 'browser': ''},
    'probe': {'host': ''},
}
CHOICES = {
    'stage.effects': ('calm', 'normal', 'off'),
    'stage.crowd': ('none', 'few', 'normal', 'full'),
    'sound.source': ('studio', 'input', 'file'),
    'output.mode': ('off', 'obs', 'direct'),
    'output.platform': ('twitch', 'youtube', 'custom'),
    'output.encoder': ('auto', 'nvenc', 'vaapi', 'x264'),
}
SERVERS = {'twitch': 'rtmps://live.twitch.tv:443/app', 'youtube': 'rtmps://a.rtmps.youtube.com:443/live2'}
SECRETS = tuple('stream_key_' + p for p in ('twitch', 'youtube', 'custom')) + ('obs_password',)
SECRET_WORDS = ('key', 'password', 'secret', 'token')


class ConfigError(Exception):
    pass


def config_file():
    return os.path.abspath(os.path.expanduser(os.environ.get('CYPHER_VISION_CONFIG') or '~/.config/cypher-vision/config.json'))


def secret_file(name):
    if name not in SECRETS:
        raise ConfigError('unknown secret; known: ' + ', '.join(SECRETS))
    return os.path.join(os.path.dirname(config_file()), 'secrets', name)


def read_file():
    """The content of the file as written ({} if there is none)."""
    try:
        with open(config_file(), encoding='utf-8') as f:
            data = json.load(f)
    except FileNotFoundError:
        return {}
    except (OSError, ValueError) as e:
        raise ConfigError('cannot read %s: %s' % (config_file(), e))
    if not isinstance(data, dict):
        raise ConfigError('%s is not a JSON object' % config_file())
    return data


def merge(default, value, path, problems):
    if isinstance(default, dict):
        if not isinstance(value, dict):
            problems.append('%s is not a section, using the defaults' % path)
            return copy.deepcopy(default)
        out = copy.deepcopy(value)
        for k, d in default.items():
            out[k] = merge(d, value[k], (path + '.' if path else '') + k, problems) if k in value else copy.deepcopy(d)
        return out
    if type(value) is not type(default) or (path in CHOICES and value not in CHOICES[path]):
        problems.append('%s has an unusable value, using %s' % (path, json.dumps(default)))
        return default
    return value


def load(problems=None):
    """The configuration with every default filled in."""
    return merge(DEFAULTS, read_file(), '', [] if problems is None else problems)


def get(path, data=None):
    node = load() if data is None else data
    for part in path.split('.'):
        if not isinstance(node, dict) or part not in node:
            raise ConfigError('no such setting: ' + path)
        node = node[part]
    return node


def default_of(path):
    node = DEFAULTS
    for part in path.split('.'):
        node = node.get(part) if isinstance(node, dict) else None
    return node


def parse(path, text):
    default = default_of(path)
    if isinstance(default, bool):
        words = {'true': True, '1': True, 'yes': True, 'false': False, '0': False, 'no': False}
        if text.lower() not in words:
            raise ConfigError('%s wants true or false' % path)
        return words[text.lower()]
    if isinstance(default, int):
        try:
            return int(text)
        except ValueError:
            raise ConfigError('%s wants a whole number' % path)
    if isinstance(default, str):
        if path in CHOICES and text not in CHOICES[path]:
            raise ConfigError('%s wants one of: %s' % (path, ', '.join(CHOICES[path])))
        return text
    if isinstance(default, dict):
        raise ConfigError('%s is a section' % path)
    try:
        return json.loads(text)
    except ValueError:
        return text


def write_private(path, text):
    """Write a new file (0600) next to the target and rename it over the target."""
    folder = os.path.dirname(path)
    os.makedirs(folder, mode=0o700, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=folder, prefix='.new-')
    try:
        with os.fdopen(fd, 'w', encoding='utf-8') as f:
            f.write(text)
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)


def set_value(path, value):
    """Change one value. Only the file's own content is written back, never the defaults."""
    parts = path.split('.')
    if any(w in parts[-1].lower().split('_') for w in SECRET_WORDS):
        raise ConfigError('secrets do not belong in the configuration: use "secret set"')
    data = read_file()
    node = data
    for part in parts[:-1]:
        if not isinstance(node.get(part), dict):
            node[part] = {}
        node = node[part]
    node[parts[-1]] = value
    data.setdefault('version', DEFAULTS['version'])
    write_private(config_file(), json.dumps(data, indent=2, ensure_ascii=False) + '\n')


def set_secret(name, value):
    path = secret_file(name)
    value = value.strip()
    if not value or any(c.isspace() for c in value):
        raise ConfigError('a secret is one word without spaces')
    os.makedirs(os.path.dirname(path), mode=0o700, exist_ok=True)
    os.chmod(os.path.dirname(path), 0o700)
    write_private(path, value)


def delete_secret(name):
    try:
        os.unlink(secret_file(name))
    except FileNotFoundError:
        pass


def has_secret(name):
    try:
        return os.path.getsize(secret_file(name)) > 0
    except OSError:
        return False


def resolved(data):
    """Values the file may leave empty, filled for this computer."""
    d = copy.deepcopy(data)
    paths, root = d['paths'], os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    home_data = os.environ.get('XDG_DATA_HOME') or os.path.expanduser('~/.local/share')
    for key, fallback in (('data', os.path.join(home_data, 'cypher-vision')),
                          ('media', os.path.join(root, 'media')),
                          ('world_media', os.path.join(root, 'media')),
                          ('dj', os.path.join(os.path.dirname(root), 'cypher-dj')),
                          ('reference', '')):
        paths[key] = os.path.abspath(os.path.expanduser(paths[key])) if paths[key] else fallback
    folder = d['record']['folder']
    d['record']['folder'] = os.path.abspath(os.path.expanduser(folder)) if folder else os.path.join(paths['data'], 'recordings')
    return d


def captions(data=None):
    """The words the stage puts on the picture: a title, a place beside the clock, explaining lines."""
    try:
        c = (load() if data is None else data)['stage']['captions']
    except ConfigError:
        c = DEFAULTS['stage']['captions']
    return {'title': c['title'], 'place': c['place'], 'lines': [s for s in c['lines'] if isinstance(s, str) and s.strip()][:4]}


def output_url(data, platform=None):
    platform = platform or data['output']['platform']
    return SERVERS.get(platform) or data['output']['server']


def env(data=None):
    """Variables for the shell scripts: CV_<SECTION>_<NAME>, booleans as 1 or 0."""
    d = resolved(load() if data is None else data)
    out = {'CV_CONFIG_FILE': config_file(), 'CV_SECRETS_DIR': os.path.join(os.path.dirname(config_file()), 'secrets')}
    for section, values in d.items():
        if section in DEFAULTS and isinstance(values, dict):
            for name in DEFAULTS[section]:
                v = values[name]
                if isinstance(v, dict):
                    continue   # a group of texts is nothing for a shell script
                out['CV_%s_%s' % (section.upper(), name.upper())] = ('1' if v else '0') if isinstance(v, bool) else str(v)
    out['CV_OUTPUT_URL'] = output_url(d)
    out['CV_KEY_FILE'] = secret_file('stream_key_' + d['output']['platform'])
    return out


def check(data=None):
    """What is missing or wrong, as a list of sentences. Empty: nothing."""
    problems = []
    d = resolved(load(problems) if data is None else data)
    output, sound = d['output'], d['sound']
    if output['mode'] == 'direct':
        platform = output['platform']
        if platform == 'custom':
            if not output['server'].startswith(('rtmp://', 'rtmps://')):
                problems.append('output.server is missing (an rtmp or rtmps address)')
        else:
            if not has_secret('stream_key_' + platform):
                problems.append('secret stream_key_%s is not set' % platform)
            if not output['channel']:
                problems.append('output.channel is missing (needed to check what viewers get)')
    if output['mode'] == 'obs' and d['obs']['enabled'] and not has_secret('obs_password'):
        problems.append('secret obs_password is not set')
    if sound['source'] == 'file' and not os.path.isfile(os.path.expanduser(sound['input'])):
        problems.append('sound.input is not a file')
    for name in SECRETS:
        try:
            mode = stat.S_IMODE(os.stat(secret_file(name)).st_mode)
        except OSError:
            continue
        if mode & 0o077:
            problems.append('%s must have mode 0600, has %04o' % (secret_file(name), mode))
    return problems


def main(args):
    cmd = args[0] if args else ''
    if cmd == 'get' and len(args) == 2:
        v = get(args[1])
        print(json.dumps(v) if isinstance(v, (dict, list, bool)) else v)
    elif cmd == 'env' and len(args) == 1:
        for k, v in env().items():
            print('export %s=%s' % (k, shlex.quote(v)))
    elif cmd == 'set' and len(args) == 3:
        set_value(args[1], parse(args[1], args[2]))
    elif cmd == 'check' and args[1:] in ([], ['--json']):
        problems = check()
        if args[1:]:
            print(json.dumps({'ok': not problems, 'problems': problems}))
        else:
            print('\n'.join(problems) or 'ok')
        return 1 if problems else 0
    elif cmd == 'secret' and args[1:2] == ['status'] and len(args) == 2:
        for name in SECRETS:
            print(name, 'set' if has_secret(name) else 'not set')
    elif cmd == 'secret' and len(args) == 3 and args[1] == 'set':
        secret_file(args[2])
        set_secret(args[2], sys.stdin.read())
    elif cmd == 'secret' and len(args) == 3 and args[1] == 'delete':
        delete_secret(args[2])
    else:
        print(__doc__, file=sys.stderr)
        return 2
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main(sys.argv[1:]))
    except ConfigError as e:
        print('config: %s' % e, file=sys.stderr)
        sys.exit(2)
