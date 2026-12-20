"""Upgrade every defender through real taps and verify its Rank 2 model is live in combat.

For each campaign: a labelled fixture opens chapter 8 (all 8 cards) with a full purse so
every card can be placed and promoted in one fight. Placement and promotion use real
taps (or clicks). Then the wave runs at 2x while Theatre.report() is sampled: each
promoted tower must be drawn with its Rank 2 catalog entry (id 100+base), keep its
original clip names, and move (clip time changes). Shots go to QA/Live/rank2-<rev>/.
Usage: rank2_play.py [--size 667x375] [--mouse] [--sides 0,1,2]
"""
import argparse, hashlib, json
from pathlib import Path
from playwright.sync_api import sync_playwright
from web_target import navigate

root = Path(__file__).resolve().parent
ap = argparse.ArgumentParser()
ap.add_argument('--size', default='667x375')
ap.add_argument('--mouse', action='store_true')
ap.add_argument('--sides', default='0,1,2')
ap.add_argument('--url', help='Run against a deployed https build instead of the local Defend.html')
args = ap.parse_args()
w, h = map(int, args.size.split('x'))
touch = not args.mouse
html = root / 'Defend.html'
rev = hashlib.sha256(html.read_bytes()).hexdigest()
assert not args.url or args.url.startswith('https://')
target = args.url or html.as_uri()
out = root / 'QA/Live' / f'rank2-{rev[:10]}' / ('live-' + args.size if args.url else args.size)
out.mkdir(parents=True, exist_ok=True)
errors, report = [], {'build': rev, 'size': args.size, 'touch': touch, 'sides': {}}

with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', args=['--enable-gpu'])
    vp = dict(width=w, height=h)
    p = b.new_page(viewport=vp, screen=vp, has_touch=touch, is_mobile=touch, device_scale_factor=1)
    p.set_default_timeout(20000)
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(m.text[:160]) if m.type == 'error' else None)
    navigate(p, html, args.url)
    p.wait_for_selector('#book[data-loaded=yes]')

    def tap(s):
        el = p.locator(f'[data-do="{s}"]').first
        el.tap() if touch else el.click()
        p.wait_for_function('!busy')

    for side in map(int, args.sides.split(',')):
        # A fresh page per campaign: the previous fight's victory beat cannot leak in.
        navigate(p, html, args.url); p.wait_for_selector('#book[data-loaded=yes]')
        # Labelled fixture: chapter 8 hand, Normal, a full purse. Real input does the rest.
        p.evaluate(f'async()=>{{side={side};level=7;difficulty="normal";await ready()}}')
        p.wait_for_function('!busy&&phase==="ready"')
        deck = p.evaluate('game.deck.map(d=>d[0])')
        p.evaluate('game.gold=99999')
        cells = []
        for i in range(len(deck)):
            row, col = i % 5, i // 5
            cell = row * 7 + col
            tap(f'select:{i}'); tap(f'cell:{cell}')
            assert p.evaluate(f'game.towers.some(t=>t.row==={row}&&Math.floor(t.col??t.x)==={col})') or p.evaluate(f'game.has({row},{col})'), ('place', side, i)
            cells.append(cell)
        p.wait_for_timeout(300)
        p.screenshot(path=str(out / f'side{side}-rank1.png'), scale='css')
        # Promotion: first tap quotes the price, the second upgrades (same rule as the game).
        for cell in cells:
            tap(f'cell:{cell}'); tap(f'cell:{cell}')
        ranks = p.evaluate('game.towers.map(t=>[t.id,t.rank||1])')
        assert all(r == 2 for _, r in ranks), ('promotion', side, ranks)
        expected = p.evaluate('Object.fromEntries(game.towers.map(t=>[t.id,rankTwo[t.id]??null]))')
        # Let Theatre.enter finish loading any Rank 2 editions that were not prefetched.
        p.wait_for_timeout(600)
        p.screenshot(path=str(out / f'side{side}-rank2-ready.png'), scale='css')
        tap('start'); tap('speed')
        seen = {}
        # Blockers only strike when a foe reaches them. Labelled fixture: walk one invader
        # into each promoted tower that has not attacked yet, then sample its contact.
        quiet = [str(x) for x in p.evaluate("game.towers.filter(t=>t.role==='wall').map(t=>rankTwo[t.id]??t.id)")]
        for k in quiet:
            if p.evaluate('!!game.result'):
                break
            p.evaluate('''k=>{const t=game.towers.find(t=>String(rankTwo[t.id]??t.id)===k);if(!t)return;
              game.enemies.forEach(e=>{if(e.row===t.row)e.hp=0});
              const e={...game.plan[0],row:t.row,t:game.time};game.spawn(e);const n=game.enemies[game.enemies.length-1];n.x=t.x+.9;n.hp=n.max=n.max*40}''', k)
            hp0 = p.evaluate('game.enemies.reduce((s,e)=>s+e.hp,0)')
            for _ in range(20):
                p.wait_for_timeout(300)
                for a in p.evaluate('Theatre.report()')['actors']:
                    if a['kind'] == 'defender' and str(a['id']) == k:
                        sk = seen.setdefault(k, dict(base=a.get('base'), rank=a.get('rank'), name=a['name'], sha=a['sha256'], clips=set(), times=set(), draws=0)); sk['clips'].add(a['clip']); sk['times'].add(round(a['seconds'] or 0, 3)); sk['draws'] += a['draws']
                if 'Attack' in seen.get(k, {}).get('clips', ()) or p.evaluate('game.result'):
                    p.screenshot(path=str(out / f'side{side}-contact-{k}.png'), scale='css')
                    break
            print('  contact', k, 'clips', sorted(seen.get(k, {}).get('clips', [])), 'foe hp', round(hp0), '->', round(p.evaluate('game.enemies.reduce((s,e)=>s+e.hp,0)')))
        for k in range(40):
            p.wait_for_timeout(450)
            r = p.evaluate('Theatre.report()')
            for a in r['actors']:
                if a['kind'] != 'defender':
                    continue
                s = seen.setdefault(str(a['id']), dict(base=a.get('base'), rank=a.get('rank'), name=a['name'], sha=a['sha256'], clips=set(), times=set(), draws=0))
                s['clips'].add(a['clip']); s['times'].add(round(a['seconds'] or 0, 3)); s['draws'] += a['draws']
            if k == 14:
                p.screenshot(path=str(out / f'side{side}-rank2-combat.png'), scale='css')
            if p.evaluate('!!game.result'):
                break
        p.screenshot(path=str(out / f'side{side}-rank2-late.png'), scale='css')
        catalog = p.evaluate('catalog')
        rows = []
        for base, r2 in expected.items():
            key = str(r2 if r2 is not None else base)
            s = seen.get(key)
            ok = bool(s and s['draws'] and len(s['times']) > 1)
            if r2 is not None:
                ok = ok and s['sha'] == catalog[key]['sha256'] and set(s['clips']) <= set(catalog[key]['clips'])
            rows.append(dict(base=int(base), rank2=r2, name=catalog[key]['name'], ok=ok,
                             clips=sorted(s['clips']) if s else [], moving=len(s['times']) if s else 0))
        report['sides'][side] = rows
        for r in rows:
            print(side, 'R2' if r['rank2'] is not None else 'R1', r['name'], 'clips', r['clips'], 'samples', r['moving'], 'OK' if r['ok'] else 'FAIL')
        assert all(r['ok'] for r in rows), ('rank 2 live check', side)
        assert len(rows) == 8 and all(r['rank2'] == 100 + r['base'] for r in rows), ('missing Rank 2 edition', side)
    b.close()

report['errors'] = errors
(out / 'report.json').write_text(json.dumps(report, indent=2))
print(rev[:10], args.size, 'touch' if touch else 'mouse', 'rank 2 live:', sum(r['rank2'] is not None for s in report['sides'].values() for r in s),
      'of', sum(len(s) for s in report['sides'].values()), 'errors', errors, 'shots', out)
assert not errors
