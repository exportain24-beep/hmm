#!/usr/bin/env python3
"""Gets the newest facts of HeyMariner for a video. It only reads, and only from https://heymariner.com.

  python3 scripts/pull.py                       feed and brief into ./heymariner-live, and what changed
  python3 scripts/pull.py --to FOLDER           the same into another folder
  python3 scripts/pull.py --pictures SLUG ...   also the screenshots of these guides

Exit code: 0 all is saved; 1 a guide or a picture was not found; 2 the site was not reached.
"""
import argparse, json, os, re, sys, urllib.error, urllib.parse, urllib.request
from pathlib import Path

SITE = 'https://heymariner.com'
# Only for a test of the kit against a local copy of the site.
TEST = os.environ.get('HEYMARINER_TEST_SITE', '')
if re.fullmatch(r'http://(localhost|127\.0\.0\.1):\d{2,5}', TEST):
    SITE = TEST
AGENT = 'Mozilla/5.0 (compatible; heymariner-video-kit)'
LARGEST = 20_000_000
KIT = Path(__file__).resolve().parent.parent
HELP = """HeyMariner was not reached: {why}

What to do:
- Allow the domain heymariner.com in the network settings of this account (Claude app: Settings, code
  execution and network access; Claude Code: network access of the environment). Then run this again.
- Or open https://heymariner.com/video-kit.json with the web fetch tool.
- Or work offline: use references/ and assets/ of this kit, leave all live figures out, and say so."""
LATER = """HeyMariner was reached, but it has no feed at this moment: {why}

Try again later. For the video of today work offline: use references/ and assets/ of this kit, leave all
live figures out, and say so."""


class SameSite(urllib.request.HTTPRedirectHandler):
    """Follows an address to the same site only."""
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not newurl.startswith(SITE + '/'):
            raise urllib.error.URLError('the address leads to another site')
        return super().redirect_request(req, fp, code, msg, headers, newurl)


OPENER = urllib.request.build_opener(SameSite)


def get(path):
    if not re.fullmatch(r'/[A-Za-z0-9/._-]+(\?v=[0-9a-f]+)?', path) or '..' in path:
        raise ValueError(f'not an address of the kit: {path[:80]}')
    with OPENER.open(urllib.request.Request(SITE + path, headers={'User-Agent': AGENT}), timeout=40) as answer:
        body = answer.read(LARGEST + 1)
    if len(body) > LARGEST:
        raise ValueError('the file is too large')
    return body


def read(file):
    try:
        return json.loads(file.read_text('utf-8'))
    except (OSError, ValueError):
        return None


def guides(feed):
    """All guides of a feed by their short name."""
    return {item['slug']: item for item in [*feed.get('services', []), *feed.get('moreGuides', [])] if item.get('slug')}


def changes(old, new):
    """What is different between two feeds, in plain words."""
    known = {(item['date'], item['title']) for item in old.get('news', [])}
    for item in new.get('news', []):
        if (item['date'], item['title']) not in known:
            yield f"new on the site: {item['title']} ({item['page']})"
    if 'services' not in old:
        return
    before, after = ({item['page']: item for item in feed['services']} for feed in (old, new))
    yield from (f"new service: {after[page]['name']} ({page})" for page in after if page not in before)
    yield from (f"service gone, do not show it: {before[page]['name']}" for page in before if page not in after)
    yield from (f"other words for: {after[page]['name']}" for page in after
                if page in before and before[page].get('about') != after[page].get('about'))
    before, after = guides(old), guides(new)
    for slug, guide in after.items():
        if slug not in before:
            yield f'new guide: {slug}'
            continue
        was, now = before[slug]['steps'], guide['steps']
        if [(s['title'], s['text']) for s in was] != [(s['title'], s['text']) for s in now]:
            yield f'steps changed in the guide: {slug}'
        elif [s.get('picture') for s in was] != [s.get('picture') for s in now]:
            yield f'new pictures in the guide: {slug} (get them with --pictures {slug})'
    yield from (f'guide gone: {slug}' for slug in before if slug not in after)


def main():
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument('--to', default='heymariner-live', help='folder for the files')
    ask.add_argument('--pictures', nargs='+', default=[], metavar='SLUG', help='guides whose screenshots you need')
    want = ask.parse_args()
    folder = Path(want.to)
    try:
        body = get('/video-kit.json')
        feed = json.loads(body)
        brief = get('/video-brief.md')
        if not isinstance(feed, dict) or 'version' not in feed:
            raise ValueError('the answer is not the feed')
    except (OSError, ValueError) as error:
        # A network that blocks the site answers 403 or 407 itself.
        code = getattr(error, 'code', 0)
        blocked = code in (403, 407) or not code and not isinstance(error, ValueError)
        why = f'the answer was {code}' if code else getattr(error, 'reason', error)
        print((HELP if blocked else LATER).format(why=why), file=sys.stderr)
        return 2
    folder.mkdir(parents=True, exist_ok=True)
    kit = read(KIT / 'references/version.json') or {}
    last = read(folder / 'video-kit.json')
    (folder / 'video-kit.json').write_bytes(body)
    (folder / 'video-brief.md').write_bytes(brief)

    live, day = feed['live'], feed.get('serviceOfTheDay') or {}
    print(f"Saved in {folder}/: video-kit.json and video-brief.md, read {live['readAt']}")
    if live.get('warnings'):
        print(f"Warnings in force: {live['warnings']['inForce']}, new in 24 hours: {live['warnings']['newInDay']}")
    print('Tropical storms now:', ', '.join(live['storms']) or 'none')
    if live.get('highestSea'):
        print(f"Highest sea in 14 seas (model): {live['highestSea']['metres']} m, {live['highestSea']['name']}")
    print(f"Service of the day: {day.get('name')} ({day.get('page')}), guide: {day.get('guide')}")

    print(f"\nChanged since {'the last time' if last else 'this kit was made'}:")
    found = list(changes(last or kit, feed))
    print('\n'.join(f'- {line}' for line in found) or '- nothing')
    if feed['version'] == kit.get('version'):
        print(f"Kit {feed['version']}: the bundled copies are up to date.")
    elif feed['skill'] == kit.get('skill'):
        print(f"Kit {kit.get('version')}, site {feed['version']}: use the files just saved, they are newer than references/.")
    else:
        print(f"Kit {kit.get('version')}, site {feed['version']}: the way of working changed too. Tell the owner: a new package is at {feed['package']}")

    failed = 0
    known = guides(feed)
    for slug in want.pictures:
        if slug not in known:
            print(f"\nNo guide is called {slug}. The guides are: {', '.join(sorted(known))}", file=sys.stderr)
            failed = 1
            continue
        print(f"\nPictures of {slug}:")
        for step in known[slug]['steps']:
            if not step.get('picture'):
                continue
            address = urllib.parse.urlsplit(step['picture'])
            name = re.fullmatch(r'/guide/([a-z0-9-]+\.webp)', address.path)
            try:
                if not name:
                    raise ValueError('not a picture of a guide')
                picture = get(address.path + (f'?{address.query}' if address.query else ''))
                if picture[:4] != b'RIFF':
                    raise ValueError('the answer is not a picture')
            except (OSError, ValueError) as error:
                print(f"- step {step['number']}: not saved ({error})", file=sys.stderr)
                failed = 1
                continue
            (folder / 'pictures').mkdir(exist_ok=True)
            (folder / 'pictures' / name[1]).write_bytes(picture)
            print(f"- {folder / 'pictures' / name[1]}: step {step['number']}, {step['title']}")
    return failed


if __name__ == '__main__':
    sys.exit(main())
