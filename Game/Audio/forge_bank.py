"""Render a short resonator behind each actor's live UnitSfx attack. No samples or network."""
import hashlib
import json
import math
import random
import struct
import wave
from pathlib import Path

root = Path(__file__).resolve().parent
rate = 16000
# Root pitch, overtone ratio, and damping. In roster order: metal, wood, then mechanisms.
voices = [
    (196, 2.73, 7), (523, 2.56, 9), (146, 1.5, 8), (659, 1.5, 6), (103, 2.12, 16),
    (740, 1.33, 12), (988, 2.41, 9), (440, 1.5, 10), (123, 3.1, 14), (784, 1.25, 7),
    (349, 1.52, 8), (392, 2.01, 9), (294, 2.71, 5), (174, 2.9, 12), (82, 1.49, 11),
    (247, 1.5, 10), (130, 2.02, 11), (277, 1.48, 8), (233, 2.18, 14), (466, 2.03, 11),
    (98, 3.24, 16), (622, 1.61, 8), (831, 1.5, 7), (587, 1.51, 10), (110, 2.64, 12),
    (698, 1.25, 6), (117, 2.17, 10), (156, 3.1, 15), (73, 2.73, 9), (87, 1.92, 13),
    (123, 2.93, 13), (370, 2.61, 16), (82, 3.27, 15), (880, 1.68, 8), (415, 1.5, 9),
    (1047, 2.15, 11), (147, 2.18, 14), (196, 3.39, 12), (554, 1.51, 8), (164, 2.66, 10),
    (131, 2.35, 12), (65, 2.67, 10),
]

def render(i, frequency, ratio, damping):
    rng = random.Random(i)
    frames = bytearray()
    for n in range(rate // 2):
        t = n / rate
        phase = math.tau * frequency * (t + .0025 * (1 - math.exp(-85*t)))
        body = math.sin(phase) + .46 * math.sin(ratio * phase) * math.exp(-8*t)
        hit = rng.uniform(-.6, .6) * math.exp(-70*t)
        env = min(1, t * 700, (.5-t)*60) * math.exp(-damping*t)
        frames.extend(struct.pack('<h', round((body + hit) * env * 14000)))
    path = root / 'Cues' / f'{i:02}.wav'
    with wave.open(str(path), 'wb') as stream:
        stream.setparams((1, 2, rate, 0, 'NONE', 'not compressed'))
        stream.writeframes(frames)
    return hashlib.sha256(path.read_bytes()).hexdigest()

if __name__ == '__main__':
    (root / 'Cues').mkdir(exist_ok=True)
    prompts = (root / 'effects.json').read_bytes()
    bank = {'generator': 'forge_bank.py', 'prompt_sha256': hashlib.sha256(prompts).hexdigest(),
            'recordings': {str(row['id']): render(row['id'], *voice)
                           for row, voice in zip(json.loads(prompts), voices, strict=True)}}
    (root / 'bank.json').write_text(json.dumps(bank, indent=2) + '\n')
    print('Rendered', len(set(bank['recordings'].values())), 'distinct PCM sounds')
