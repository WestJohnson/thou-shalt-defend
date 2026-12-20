"""Exercise the standalone build or an exact, hash-pinned HTTPS export."""
from hashlib import sha256
import os


def navigate(page, standalone, target=None):
    url = target or os.getenv('GAME_URL')
    if not url:
        page.goto(standalone.as_uri())
        return
    assert url.startswith('https://') and url.endswith('/')
    response = page.goto(url, wait_until='domcontentloaded', timeout=60000)
    assert response.status == 200 and response.url == url
    digest = sha256(response.body()).hexdigest()
    assert digest == os.environ['WEB_SHA256'], 'Different web index'
    assert page.locator('meta[name=game-build]').get_attribute('content') == sha256(standalone.read_bytes()).hexdigest()
    print('Verified web index', digest)
