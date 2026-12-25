"""
Makes every sound of the game and writes it to assets/sound.

    pip install numpy scipy        (ffmpeg with flite must be installed too)
    python tools/sound/make.py [names…]
"""
import json
import os
import sys
from multiprocessing import Pool

import effects
import voice
from dsp import SR, heard, save, trim

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'sound')
MUSIC = ['temple', 'dock', 'title', 'gym', 'win']                      # slowest first


def one(name):
    os.makedirs(OUT, exist_ok=True)
    path, loop = os.path.join(OUT, f'{name}.mp3'), None
    if name.startswith('music-'):
        import music                                                   # builds its drum kit when loaded
        x, loop = music.make(name[6:]); save(path, x, '128k')
    elif name.startswith('say-'): x = trim(voice.make(name[4:])); save(path, x, '96k')
    else: x = trim(effects.make(name)); save(path, x, '112k')
    return name, loop, len(x) / SR, heard(x), os.path.getsize(path)


if __name__ == '__main__':
    clips = [*effects.EFFECTS, *(f'say-{k}' for k in voice.LINES)]
    everything = [f'music-{k}' for k in MUSIC] + clips
    wanted = sys.argv[1:] or everything
    with Pool() as pool: made = list(pool.imap(one, wanted))
    for name, _, seconds, loud, weight in made: print(f'{name:18s} {seconds:6.2f} s  {loud:6.1f} dB  {weight / 1024:6.0f} kB')
    index = os.path.join(OUT, 'index.json')
    loops = json.load(open(index))['music'] if os.path.exists(index) else {}
    loops.update({name[6:]: [round(t, 5) for t in loop] for name, loop, *_ in made if loop})
    with open(index, 'w') as f: json.dump({'clips': clips, 'music': loops}, f, separators=(',', ':'))
    print(f'{sum(m[4] for m in made) / 1e6:.1f} MB')
