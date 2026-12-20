"""Keyboard-only play from the title through a won chapter, then a chapter 2 upgrade.

STAGED FIXTURES (not real play), marked in the script:
- charge is set to 100 so Q can cast without waiting out the meter
- after the keyboard casts, the remaining wave is cut to one 1-HP invader in front of the shooter
The ordinary frame loop, Battle.tick and page.keyboard still decide the fight.
"""
from hashlib import sha256
from pathlib import Path
import json
from playwright.sync_api import sync_playwright
from web_target import navigate

root = Path(__file__).resolve().parent
page_file = root / 'Defend.html'
digest = sha256(page_file.read_bytes()).hexdigest()
out = root / 'QA' / 'Live' / ('keys-' + digest[:10])
out.mkdir(parents=True, exist_ok=True)
errors = []

def run(pw, browser, name, w, h, touch):
    if touch:
        opt = pw.devices['iPhone 13'].copy()
        opt.pop('default_browser_type', None)
        opt.update(viewport={'width': w, 'height': h}, screen={'width': w, 'height': h},
                   device_scale_factor=1, reduced_motion='reduce', has_touch=True, is_mobile=True)
    else:
        opt = dict(viewport={'width': w, 'height': h}, device_scale_factor=1,
                   reduced_motion='reduce', has_touch=False, is_mobile=False)
    ctx = browser.new_context(**opt)
    p = ctx.new_page()
    p.set_default_timeout(20000)
    p.on('pageerror', lambda e: errors.append(f'{name} {e}'))
    p.on('console', lambda m: errors.append(f'{name} {m.text[:240]}') if m.type == 'error' else None)
    if touch:
        cdp = ctx.new_cdp_session(p)
        cdp.send('Emulation.setEmulatedMedia', {'features': [
            {'name': 'hover', 'value': 'none'}, {'name': 'pointer', 'value': 'coarse'}]})
    shots = []
    def shot(tag):
        path = out / f'{w}-{tag}.png'
        p.screenshot(path=str(path), scale='css')
        shots.append(str(path))
        return path
    def key(combo):
        p.keyboard.press(combo)
        p.wait_for_function('!busy')
    def state():
        return p.evaluate('''() => ({
          phase, level, slot, speed, closeView, cursor: Keys.cursor,
          towers: game ? game.towers.length : null,
          gold: game ? game.gold : null,
          rank: game && game.towers[0] ? game.towers[0].rank || 1 : null,
          order: game && game.activeOrder ? game.activeOrder.kind + game.activeOrder.row : null,
          charge: game ? Math.round(game.charge) : null,
          wave: game ? game.wave : null,
          mute: progress.mute,
          difficulty,
          focus: document.activeElement === document.body ? 'body' : (document.activeElement.dataset && document.activeElement.dataset.do) || document.activeElement.id || document.activeElement.tagName,
          dialog: !modal.hidden,
          bodyFocus: window.__bodyFocus || []
        })''')
    navigate(p, page_file)
    p.wait_for_selector('#book[data-loaded=yes]')
    p.evaluate('''() => { window.__bodyFocus = []; setInterval(() => {
      if (!modal.hidden && document.activeElement === document.body) __bodyFocus.push(phase);
    }, 40); }''')
    fine = p.evaluate('''() => matchMedia('(hover:hover) and (pointer:fine)').matches''')
    cap = p.evaluate('''() => getComputedStyle(document.querySelector('[data-do=help]'), '::after').content''')
    title = p.evaluate('''() => document.querySelector('[data-do=help]').title''')
    assert fine == (not touch), (name, fine, touch)
    if touch:
        assert cap in ('none', 'normal'), (name, cap)
    else:
        assert 'H' in cap and 'How to play' in title, (name, cap, title)
        shot('keycaps-title')
    # Fresh title focus is on the document, so Enter is the gold action. Esc returns.
    key('Enter')
    assert p.evaluate("phase==='factions'")
    key('Escape')
    assert p.evaluate("phase==='title'")
    # Title: announcements, volume, mute, guide, controls.
    key('n')
    assert p.evaluate('phase') == 'news' and p.evaluate('document.activeElement!==document.body')
    key('ArrowRight')
    assert 'Pause when away' in p.get_by_role('tabpanel').inner_text()
    key('Escape')
    assert p.evaluate("phase==='title' && document.activeElement.dataset.do==='news'")
    key('v')
    assert p.evaluate("phase==='levels' && document.activeElement.tagName==='INPUT'")
    before = p.locator('#level-master').input_value()
    key('ArrowLeft')
    after = p.locator('#level-master').input_value()
    assert int(after) == int(before) - 1, (before, after)
    key('ArrowRight')
    key('Escape')
    assert p.evaluate("phase==='title' && document.activeElement.dataset.do==='levels'")
    key('m')
    assert p.evaluate("progress.mute===true")
    key('m')
    assert p.evaluate("progress.mute===false")
    key('g')
    assert p.evaluate("phase==='guide'")
    key('ArrowRight')
    assert p.evaluate('leaf===1')
    key('2')
    assert p.evaluate("guideSide===1")
    key('Escape')
    assert p.evaluate("phase==='title' && document.activeElement.dataset.do==='guide'")
    key('h')
    assert p.evaluate("phase==='help'")
    manual = p.locator('.keymap').inner_text()
    for phrase in ('starts the wave', 'Rally', 'Close view', 'Sell', 'Volume'):
        assert phrase in manual, phrase
    assert p.evaluate('document.activeElement!==document.body')
    if not touch:
        shot('controls')
    key('Escape')
    assert p.evaluate("phase==='title'")
    key('c')
    assert p.evaluate("phase==='factions'")
    key('3')
    assert p.evaluate("phase==='factions'"), 'locked Free Cities must ignore 3'
    key(']')
    assert p.evaluate("difficulty==='hard'")
    key('[')
    key('[')
    assert p.evaluate("difficulty==='easy'")
    key(']')
    assert p.evaluate("difficulty==='normal'")
    key('1')
    assert p.evaluate("phase==='map' && side===0 && level===0")
    key('ArrowRight')
    assert p.evaluate('level===0'), 'locked chapter ignored'
    key('ArrowLeft')
    assert p.evaluate('level===0')
    key('Enter')
    assert p.evaluate("phase==='ready' && game.level===0")
    # A keycap must not also paint a shortcut box over the full-size hit area.
    chips = p.locator('.rail :is(.icon,.speed) > kbd.keycap').evaluate_all('''els=>els.map(k=>[
        k.textContent, k.offsetWidth, getComputedStyle(k.parentElement,'::after').backgroundColor
    ])''')
    assert {'Z','F','P'} <= {k for k,_,_ in chips}, chips
    assert all((0 < width < 30 if fine else width == 0) and bg == 'rgba(0, 0, 0, 0)' for _,width,bg in chips), chips
    if fine:
        # The prices and the wallet must remain legible in short desktop windows.
        for width, height in [(756, 413), (1152, 672), (w, h)]:
            p.set_viewport_size({'width': width, 'height': height})
            p.wait_for_timeout(180)
            gaps = p.locator('.rail .card b').evaluate_all('''els=>els.map(el=>{
                const r=document.createRange();r.selectNodeContents(el);
                const chip=el.parentElement.querySelector('kbd').getBoundingClientRect();
                return chip.width ? chip.left-r.getBoundingClientRect().right : null;
            })''')
            assert gaps and all(g is None or g >= 1 for g in gaps), (width, gaps)
            if width == 756:
                assert p.locator('#orders').evaluate("el=>getComputedStyle(el,'::after').content") == 'none'
                shot('compact-prices')
    # Board cursor, place, sell, speed, lens, details, volume, pause restart.
    assert p.evaluate('Keys.cursor===14')
    key('ArrowRight')
    key('d')
    assert p.evaluate("Keys.cursor===16 && document.activeElement.dataset.do==='cell:16'")
    label = p.evaluate("document.activeElement.getAttribute('aria-label')")
    assert label == p.evaluate('tileLabel(16)'), label
    key('ArrowLeft')
    key('a')
    key('w')
    key('ArrowDown')
    assert p.evaluate("Keys.cursor===14 && document.activeElement.classList.contains('keyCursor')")
    if touch:
        shot('cursor')
    key('1')
    key('Enter')
    assert p.evaluate('game.towers.length===1 && game.gold===95'), state()
    key('x')
    assert p.evaluate('slot===-1')
    key('Enter')
    assert p.evaluate('game.towers.length===0 && slot===0'), state()
    key('1')
    key('Enter')
    key('Backspace')
    assert p.evaluate('slot===-1 && game.towers.length===1')
    key('Backspace')
    assert p.evaluate('slot===0')
    key('f')
    assert p.evaluate("speed===2 && document.querySelector('.speed').textContent.startsWith('2')")
    key('f')
    assert p.evaluate('speed===1')
    key('z')
    assert p.evaluate("closeView===true && document.querySelector('.grid').inert")
    key('z')
    assert p.evaluate('closeView===false')
    key('i')
    assert p.evaluate("phase==='insight' && document.activeElement!==document.body")
    key('Escape')
    assert p.evaluate("phase==='ready' && document.activeElement.dataset.do==='insight'")
    key('v')
    assert p.evaluate("phase==='levels'")
    key('ArrowLeft')
    key('ArrowRight')
    key('Escape')
    assert p.evaluate("phase==='pause'")
    # Volume returns focus to its button, so Enter would reopen it. Esc resumes.
    key('Escape')
    assert p.evaluate("phase==='ready'")
    key('p')
    assert p.evaluate("phase==='pause' && document.activeElement.dataset.do==='resume:ready'")
    key('Enter')
    assert p.evaluate("phase==='ready'")
    key('p')
    assert p.evaluate("phase==='pause'")
    key('r')
    assert p.evaluate("phase==='ready' && game.towers.length===0 && game.level===0"), state()
    key('1')
    key('Enter')
    assert p.evaluate('game.towers.length===1')
    if not touch:
        shot('keycaps-battle')
    key('s')
    assert p.evaluate("phase==='play'")
    p.wait_for_function('game.wave>=1', timeout=15000)
    key('o')
    assert p.evaluate("phase==='orders' && document.activeElement!==document.body")
    key('3')
    key('r')
    assert p.evaluate("phase==='play' && game.activeOrder && game.activeOrder.kind==='rally' && game.activeOrder.row===2"), state()
    # STAGED: fill the meter so the Q key can cast against a live invader.
    p.evaluate('''() => {
      if (!game.enemies.length) {
        const row = game.towers[0].row;
        game.spawn(Object.assign({}, game.plan[Math.min(game.next, game.plan.length-1)], {row, w: game.wave, boss:false}));
      }
      game.charge = 100;
    }''')
    key('q')
    assert p.evaluate('game.charge===0'), state()
    key('p')
    key('Enter')
    assert p.evaluate("phase==='play'")
    key('m')
    assert p.evaluate('progress.mute===true')
    key('m')
    # STAGED: one 1-HP invader in front of the shooter, no further spawns.
    p.evaluate('''() => {
      const t = game.towers.find(t => t.role==='bolt');
      if (!t) throw Error('no shooter');
      const sample = game.plan[0];
      game.enemies = [];
      game.plan = [{...sample, t:0, row:t.row, boss:false, w:game.wave}];
      game.next = game.plan.length;
      game.spawn(game.plan[0]);
      const e = game.enemies.at(-1);
      e.hp = 1; e.max = 1; e.x = t.x + 1.2;
    }''')
    p.wait_for_function('Victory.active', timeout=12000)
    p.wait_for_function('Victory.report().t>0.4')
    key('Enter')
    p.wait_for_function("phase==='win' && !busy")
    key('r')
    assert p.evaluate("phase==='ready' && level===0 && game.towers.length===0"), state()
    key('p')
    key('l')
    assert p.evaluate("phase==='map' && level===0")
    key('ArrowRight')
    assert p.evaluate('level===1'), state()
    key('Enter')
    assert p.evaluate("phase==='ready' && game.level===1")
    key('1')
    key('Enter')
    assert p.evaluate('game.towers.length===1 && !game.towers[0].rank'), state()
    key('u')
    assert 'tap again' in p.locator('#notification').inner_text().lower()
    assert p.evaluate('!game.towers[0].rank')
    key('u')
    assert p.evaluate('game.towers[0].rank===2 && game.gold===50'), state()
    # Mixed: hover chooses the cell, Enter places there.
    if not touch:
        box = p.locator('[data-do="cell:21"]').bounding_box()
        p.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
        p.wait_for_timeout(50)
        assert p.evaluate('Keys.cursor===21'), state()
        key('Enter')
        assert p.evaluate('!!game.has(3,0) && game.towers.length===2'), state()
    else:
        # A keyboard is still attached: move with arrows and place on the new cell.
        key('ArrowDown')
        assert p.evaluate('Keys.cursor===21')
        key('1')
        key('Enter')
        assert p.evaluate('!!game.has(3,0)'), state()
    faults = p.evaluate('window.__bodyFocus')
    assert not faults, (name, faults)
    print(name, 'ok', 'fine-pointer' if fine else 'coarse', 'cap', cap, 'shots', len(shots))
    ctx.close()
    return shots

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome', args=['--enable-gpu'])
    shots = run(pw, browser, 'desktop', 1440, 900, False)
    shots += run(pw, browser, 'phone', 667, 375, True)
    browser.close()
assert not errors, errors
report = {'build': digest, 'shots': shots, 'errors': errors}
(out / 'report.json').write_text(json.dumps(report, indent=2))
print('KEYS PASS', digest[:12])
for s in shots:
    print(s)
