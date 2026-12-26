#!/usr/bin/env python3
"""Connects the HeyMariner website to the video system (owner, 27 Dec 2026).

Runs the site's own video kit (kit/heymariner-video-maker/scripts/pull.py) on the GitHub runner, which can
reach heymariner.com: saves the live feed and brief into data/heymariner-live/, gets the screenshots of every
guide into public/kit/screens/, and writes data/heymariner-live/screens.json, an index the ad desk picks from.
Only reads from heymariner.com. Exit 0 even when the site is down: the kit copies stay in use (offline mode).
"""
import json, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KIT = ROOT / 'kit/heymariner-video-maker'
LIVE = ROOT / 'data/heymariner-live'
SCREENS = ROOT / 'public/kit/screens'


def pull(*extra):
    return subprocess.run([sys.executable, '-I', str(KIT / 'scripts/pull.py'), '--to', str(LIVE), *extra], text=True, capture_output=True)


def main():
    LIVE.mkdir(parents=True, exist_ok=True)
    SCREENS.mkdir(parents=True, exist_ok=True)
    first = pull()
    print(first.stdout, first.stderr)
    if first.returncode == 2:
        print('site not reached: the ad desk works offline from kit/ this time')
        return 0
    feed = json.loads((LIVE / 'video-kit.json').read_text('utf-8'))
    guides = {g['slug']: g for g in [*feed.get('services', []), *feed.get('moreGuides', [])] if g.get('slug')}
    second = pull('--pictures', *sorted(guides))
    print(second.stdout[-4000:], second.stderr[-2000:])
    new = 0
    for pic in sorted((LIVE / 'pictures').glob('*.webp')):
        dest = SCREENS / pic.name
        if not dest.exists() or dest.read_bytes() != pic.read_bytes():
            shutil.copyfile(pic, dest)
            new += 1
    shutil.rmtree(LIVE / 'pictures', ignore_errors=True)
    index = []
    for slug, g in sorted(guides.items()):
        for st in g.get('steps', []):
            pic = (st.get('picture') or '').split('/')[-1].split('?')[0]
            index.append({
                'src': f'kit/screens/{pic}' if pic and (SCREENS / pic).exists() else None,
                'guide': slug, 'service': g.get('name'), 'page': g.get('page'), 'step': st.get('number'),
                'title': st.get('title'), 'text': st.get('text'),
            })
    (LIVE / 'screens.json').write_text(json.dumps({'version': feed.get('version'), 'readAt': feed.get('live', {}).get('readAt'), 'screens': index}, indent=1, ensure_ascii=False) + '\n', 'utf-8')
    print(f'{new} new or changed screenshots, {sum(1 for x in index if x["src"])} screens indexed in {len(guides)} guides')
    return 0


if __name__ == '__main__':
    sys.exit(main())
