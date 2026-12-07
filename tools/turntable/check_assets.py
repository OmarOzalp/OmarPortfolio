"""Checks the turntable project assets before they ship.

Usage: TT_FORBID=a,b TT_SRC=/path python3 tools/turntable/check_assets.py [--renders]

TT_FORBID holds strings that must never appear in this public repo (comma-separated).
They are passed in from outside so they are never written into the repo themselves.
"""
import os
import subprocess
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ASSETS = os.path.join(ROOT, 'projects', 'turntable')
SIZES = {'label.jpg': (512, 512), 'cover.jpg': (800, 480), 'playing.jpg': (800, 480)}
RENDERS = ('hero.jpg', 'exploded.jpg')
EXTRA = ('projects', 'tools', 'docs', 'turntable.js', 'windows.js', 'os.css', 'index.html')
MAX_BYTES = 3_000_000


def repo_files():
    tracked = subprocess.run(['git', 'ls-files'], cwd=ROOT, capture_output=True, text=True, check=True).stdout.split()
    files = set(tracked)
    for name in EXTRA:
        p = os.path.join(ROOT, name)
        if os.path.isfile(p):
            files.add(name)
        elif os.path.isdir(p):
            for d, _, fs in os.walk(p):
                files.update(os.path.relpath(os.path.join(d, f), ROOT) for f in fs)
    return sorted(f for f in files if os.path.isfile(os.path.join(ROOT, f)))


def check(renders):
    fails = []
    forbid = [s.strip().lower() for s in os.environ.get('TT_FORBID', '').split(',') if s.strip()]
    if not forbid:
        return ['TT_FORBID is not set']
    src = os.environ.get('TT_SRC', '').strip().lower()
    if src:
        forbid.append(src)

    want = dict(SIZES)
    if renders:
        want.update({r: None for r in RENDERS})
    for name, size in want.items():
        p = os.path.join(ASSETS, name)
        if not os.path.exists(p):
            fails.append(f'missing {name}')
            continue
        im = Image.open(p)
        if size and im.size != size:
            fails.append(f'{name} is {im.size}, want {size}')
        if size is None and im.size[0] != 1600:
            fails.append(f'{name} is {im.size[0]} px wide, want 1600')

    total = 0
    if os.path.isdir(ASSETS):
        for f in os.listdir(ASSETS):
            p = os.path.join(ASSETS, f)
            total += os.path.getsize(p)
            if f.lower().endswith('.jpg') and len(Image.open(p).getexif()):
                fails.append(f'{f} has EXIF data')
    if total >= MAX_BYTES:
        fails.append(f'projects/turntable is {total} bytes, limit {MAX_BYTES}')

    for rel in repo_files():
        try:
            text = open(os.path.join(ROOT, rel), encoding='utf-8').read().lower()
        except (UnicodeDecodeError, OSError):
            continue
        for i, s in enumerate(forbid):
            if s in text:
                fails.append(f'{rel} contains forbidden string #{i + 1}')
    return fails


if __name__ == '__main__':
    problems = check('--renders' in sys.argv)
    for p in problems:
        print('FAIL', p)
    print('PASS' if not problems else f'{len(problems)} problem(s)')
    sys.exit(1 if problems else 0)
