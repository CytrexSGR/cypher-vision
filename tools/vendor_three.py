#!/usr/bin/env python3
"""Rebuild vendor/three from the npm release: vendor_three.py
Takes exactly the version below (checked against its published hash) and of it only what the stage imports."""
import base64, hashlib, re, shutil, subprocess, sys, tarfile, tempfile
from pathlib import Path

VERSION = '0.180.0'
INTEGRITY = 'sha512-o+qycAMZrh+TsE01GqWUxUIKR1AL0S8pq7zDkYOQw8GqfX8b8VoCKYUoHbhiX5j+7hr8XsuHDVU6+gkQJQKg9w=='
ROOT = Path(__file__).resolve().parents[1]
IMPORT = re.compile(r"""^\s*(?:import|export)\b[^'"\n]*?from\s*['"]([^'"]+)['"]|^\s*import\s*['"]([^'"]+)['"]|^\}\s*from\s*['"]([^'"]+)['"]""", re.M)


def wanted():
    """the addons src/boot.js imports"""
    return re.findall(r"from 'three/addons/([^']+)'", (ROOT / 'src/boot.js').read_text(encoding='utf-8'))


def main():
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(['npm', 'pack', f'three@{VERSION}', '--silent'], cwd=tmp, check=True, stdout=subprocess.DEVNULL)
        archive = Path(tmp) / f'three-{VERSION}.tgz'
        if 'sha512-' + base64.b64encode(hashlib.sha512(archive.read_bytes()).digest()).decode() != INTEGRITY:
            sys.exit('vendor_three: the download does not have the expected hash')
        with tarfile.open(archive) as tar:
            tar.extractall(tmp, filter='data')
        package = Path(tmp) / 'package'
        todo = [package / 'build/three.module.js'] + [package / 'examples/jsm' / name for name in wanted()]
        files = {package / 'LICENSE'}
        while todo:
            file = todo.pop().resolve()
            if file in files:
                continue
            files.add(file)
            for groups in IMPORT.findall(file.read_text(encoding='utf-8')):
                name = next(filter(None, groups))
                if name.startswith('.'):
                    todo.append(file.parent / name)
                elif name != 'three':
                    sys.exit(f'vendor_three: {file.name} imports {name}')
        target = ROOT / 'vendor/three'
        shutil.rmtree(target, ignore_errors=True)
        for file in sorted(files):
            out = target / file.relative_to(package.resolve())
            out.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(file, out)
        print(f'vendor/three {VERSION}: {len(files)} files')


if __name__ == '__main__':
    main()
