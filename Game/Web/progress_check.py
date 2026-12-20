"""Check the actual ledger and game in an isolated mobile browser; no personal saves."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import hashlib, json, sys, threading
from playwright.sync_api import sync_playwright

site = Path(sys.argv[1]).resolve()
if len(sys.argv) > 2:
    url = sys.argv[2]
    assert url.startswith('https://') and url.endswith('/')
else:
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(site)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', args=['--enable-gpu'])
    p = b.new_page(viewport=dict(width=667, height=375), is_mobile=True, has_touch=True)
    errors = []
    p.on('pageerror', lambda exc: errors.append(str(exc)))
    def visit(file):
        r = p.goto(url + file)
        assert r.ok and r.body() == (site / (file or 'index.html')).read_bytes()
    def merge(value):
        p.locator('#code').fill(value)
        p.locator('#merge').tap()
    def stored():
        return p.evaluate("localStorage.getItem('tsd.holywell.1')")
    visit('')
    p.wait_for_selector('#book[data-loaded=yes]')
    p.locator('[data-do=help]').first.tap()
    p.get_by_role('link', name='Transfer stars').tap()
    p.wait_for_url(url + 'progress.html')
    for bad in ['99999999\n00000000\n00000000', '123', '{"stars":null}', '<script>']:
        merge(bad)
        assert stored() is None
    merge('32111111\n00000000\n00000000')
    assert json.loads(stored())['stars'][0] == [3,2,1,1,1,1,1,1]
    merge(json.dumps({'stars':[[1]*8,[2]+[0]*7,[0]*8], 'mute': True}))
    assert json.loads(stored())['mute'] is False
    visit('')
    p.wait_for_selector('#book[data-loaded=yes]')
    assert p.evaluate('openCities() && progress.stars[0][0]===3 && progress.stars[1][0]===2')
    p.reload();p.wait_for_selector('#book[data-loaded=yes]')
    assert p.evaluate('openCities() && progress.stars[1][0]===2')
    visit('progress.html')
    assert p.locator('#code').input_value()=='32111111\n20000000\n00000000'
    p.evaluate("localStorage.setItem('tsd.holywell.1', 'invalid')")
    merge('33333333\n33333333\n33333333')
    assert stored()=='invalid' and not errors, errors
    b.close()
print('PASS invalid inputs, merge, unlock, reload, corrupt local save guard', url, hashlib.sha256((site/'index.html').read_bytes()).hexdigest())
