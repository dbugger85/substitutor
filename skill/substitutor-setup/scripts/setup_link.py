#!/usr/bin/env python3
"""Checks a Substitutor match setup (JSON, see format.md) and prints a link that opens it.

Usage: python3 setup_link.py setup.json [--open]

The link holds the whole team and setup after "#share=" (deflate-raw, base64url), the same
format as the app's own "Share team" links, plus "open": "setup" so the app opens Match setup.
Nothing is uploaded anywhere. Python 3, nothing to install.
"""
import base64, json, sys, time, webbrowser, zlib

BASE = 'https://substitutor.no/'
SPORTS = ['football', 'bandy', 'handball', 'icehockey', 'floorball', 'futsal']
COLORS = ['green', 'blue', 'ice', 'wood', 'red', 'purple', 'grey']
BOOLS = ['fieldView', 'rotate', 'score', 'cards', 'showNext', 'restartOnSwap', 'autoSwap', 'gloveMode']


def check(s):
    problems = []
    def bad(msg): problems.append(msg)
    if not isinstance(s, dict): return ['The file must hold one JSON object'], None
    names = s.get('players')
    if not isinstance(names, list) or len(names) < 2 or not all(isinstance(n, str) and n.strip() for n in names):
        return ['"players" must be a list of at least 2 names'], None
    names = [n.strip() for n in names]
    lower = [n.lower() for n in names]
    if len(set(lower)) != len(lower): bad('Two players have the same name: add a letter (Emil H, Emil S)')
    for n in names:
        if len(n) > 30: bad(f'"{n}" is too long (30 letters at most)')
    find = lambda n: names[lower.index(n.strip().lower())] if isinstance(n, str) and n.strip().lower() in lower else None

    gk = find(s.get('goalkeeper'))
    if not gk: bad('"goalkeeper" must be one of the players')
    starters_in = s.get('starters', [])
    starters = []
    for n in starters_in if isinstance(starters_in, list) else []:
        p = find(n)
        if not p: bad(f'Starter "{n}" is not in "players"')
        elif p == gk: bad(f'{p} is the goalkeeper: leave them out of "starters"')
        elif p in starters: bad(f'{p} is in "starters" twice')
        else: starters.append(p)
    on_field = s.get('onField', len(starters) + 1)
    if not isinstance(on_field, int) or not 2 <= on_field <= 11: bad('"onField" must be a whole number from 2 to 11 (goalkeeper included)')
    elif on_field > len(names): bad(f'"onField" is {on_field} but there are only {len(names)} players')
    elif len(starters) != on_field - 1: bad(f'"starters" must name {on_field - 1} outfield players for {on_field} on the field (the goalkeeper is extra); it names {len(starters)}')

    minutes = s.get('minutes', 5)
    if not isinstance(minutes, (int, float)) or not 1 <= minutes <= 60 or (minutes * 2) % 1: bad('"minutes" must be 1 to 60, whole or half minutes')
    per_sub = s.get('perSub', 1)
    if not isinstance(per_sub, int) or per_sub < 1: bad('"perSub" must be a whole number, 1 or more')
    elif isinstance(on_field, int) and per_sub > max(1, on_field - 1): bad('"perSub" can\'t be more than the outfield players')
    sport = s.get('sport', 'football')
    if sport not in SPORTS: bad(f'"sport" must be one of {", ".join(SPORTS)}')
    color = s.get('pitchColor')
    if color is not None and color not in COLORS: bad(f'"pitchColor" must be null or one of {", ".join(COLORS)}')
    for k in BOOLS:
        if k in s and not isinstance(s[k], bool): bad(f'"{k}" must be true or false')
    auto_sec = s.get('autoSwapSec', 10)
    if not isinstance(auto_sec, int) or not 3 <= auto_sec <= 60: bad('"autoSwapSec" must be 3 to 60')
    for k in ['teamName', 'opponent']:
        v = s.get(k, '')
        if not isinstance(v, str) or len(v) > 24: bad(f'"{k}" must be text, 24 letters at most')
    lang = s.get('lang', 'en')
    if lang not in ('en', 'no'): bad('"lang" must be "en" or "no"')

    positions = s.get('positions')
    pos_names, pos_ids = [], []
    if positions is not None:
        if not isinstance(positions, list) or not all(isinstance(p, dict) for p in positions):
            bad('"positions" must be null or a list of {"name": ..., "player": ...}')
        else:
            if len(positions) != len(starters): bad(f'"positions" must have one spot per starter ({len(starters)}); it has {len(positions)}')
            for p in positions:
                name = str(p.get('name', '')).strip()
                who = find(p.get('player'))
                if not name: bad('Every position needs a "name"')
                if len(name) > 24: bad(f'Position "{name}" is too long (24 letters at most)')
                if who not in starters: bad(f'Position "{name}": "{p.get("player")}" must be one of the starters')
                elif who in pos_ids: bad(f'{who} has two positions')
                pos_names.append(name); pos_ids.append(who)
    if s.get('fieldView') and positions is None: bad('"fieldView" needs "positions"')
    if s.get('rotate') and positions is None: bad('"rotate" needs "positions"')
    if s.get('cards') and not s.get('score'): bad('"cards" needs "score": true')
    known = {'players', 'goalkeeper', 'starters', 'onField', 'minutes', 'perSub', 'positions', 'sport', 'pitchColor', 'autoSwapSec', 'teamName', 'opponent', 'lang', *BOOLS}
    for k in s:
        if k not in known: bad(f'Unknown field "{k}"')
    if problems: return problems, None

    settings = {
        'fieldSize': on_field, 'intervalMin': minutes, 'perSub': per_sub, 'gkId': gk,
        'starterIds': starters, 'autoStarters': False,
        'usePositions': positions is not None, 'positions': pos_names, 'posIds': pos_ids or starters,
        'fieldView': bool(s.get('fieldView')) and positions is not None, 'rotatePositions': bool(s.get('rotate')),
        'layout': {}, 'sport': sport, 'pitchColor': color,
        'showNext': s.get('showNext', True), 'restartOnSwap': s.get('restartOnSwap', True),
        'autoSwap': s.get('autoSwap', False), 'autoSwapSec': auto_sec, 'gloveMode': s.get('gloveMode', False),
        'score': s.get('score', False), 'cards': s.get('cards', False),
        'teamName': s.get('teamName', '').strip(), 'opponent': s.get('opponent', '').strip(),
    }
    # Player ids are the names: they are unique, and the app only needs them to be stable strings
    team = {'v': 1, 'players': [{'id': n, 'name': n} for n in names], 'settings': settings}
    return [], (team, lang)


def link(team, lang):
    data = json.dumps({'v': 1, 'at': int(time.time() * 1000), 'team': team, 'match': None, 'open': 'setup'}, ensure_ascii=False, separators=(',', ':')).encode()
    c = zlib.compressobj(9, zlib.DEFLATED, -15)
    packed = c.compress(data) + c.flush()
    b64 = base64.urlsafe_b64encode(packed).decode().rstrip('=')
    return f'{BASE}?lang={lang}#share=z{b64}'


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(args) != 1: sys.exit(__doc__)
    try:
        with open(args[0], encoding='utf-8') as f: setup = json.load(f)
    except (OSError, json.JSONDecodeError) as e:
        sys.exit(f'Could not read {args[0]}: {e}')
    problems, result = check(setup)
    if problems:
        print('Problems to fix:')
        for p in problems: print(f'- {p}')
        sys.exit(1)
    team, lang = result
    s = team['settings']
    bench = [p['name'] for p in team['players'] if p['name'] != s['gkId'] and p['name'] not in s['starterIds']]
    print('Setup:')
    print(f'- {s["fieldSize"]} on the field, goalkeeper {s["gkId"]}')
    if s['usePositions']:
        print('- Starters: ' + ', '.join(f'{n} ({p})' for n, p in zip(s['posIds'], s['positions'])))
    else:
        print('- Starters: ' + ', '.join(s['starterIds']))
    print('- Bench: ' + (', '.join(bench) or 'nobody'))
    print(f'- A substitution every {s["intervalMin"]} min, {s["perSub"]} at a time')
    if s['opponent']: print(f'- Opponent: {s["opponent"]}')
    if not bench: print('Worth a look: nobody is on the bench, so there will be no substitutions')
    url = link(team, lang)
    print('Link:')
    print(url)
    if '--open' in sys.argv: webbrowser.open(url)


if __name__ == '__main__':
    main()
