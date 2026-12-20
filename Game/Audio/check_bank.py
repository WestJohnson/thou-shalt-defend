"""Check exact offline files and the actor-to-prompt mapping; no generation calls."""
from pathlib import Path
import base64, hashlib, json, re, sys
root=Path(__file__).resolve().parents[1]
ids=[*range(40),45,46]
html=(root/'Defend.html').read_bytes()
items=re.findall(rb'<script type="audio/wav" id="cue(\d+)">([^<]+)</script>',html)
assert [int(n) for n,_ in items]==ids, f'Expected 42 embedded unit recordings, saw {len(items)}'
names=json.loads((root/'names.json').read_text())
rows=json.loads((root/'Audio/effects.json').read_text())
hashes=set()
for (n,encoded),row in zip(items,rows,strict=True):
    i=int(n); assert row['id']==i and names[i]==row['name']
    data=base64.b64decode(encoded,validate=True)
    assert data==(root/f'Audio/Cues/{i:02}.wav').read_bytes(),names[i]
    hashes.add(hashlib.sha256(data).digest())
assert len(hashes)==42
print('42 distinct embedded synthesized cues match their source recordings and character IDs')
