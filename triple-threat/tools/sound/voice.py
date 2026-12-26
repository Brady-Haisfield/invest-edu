"""The announcer: a plain computer voice made deep, wide and loud."""
import os
import subprocess
import tempfile

import numpy as np
from scipy import signal
from scipy.io import wavfile

from dsp import SR, drive, echo, full, heard, high, limit, low, peak, room, size

LINES = {
    'title': 'Triple Threat!', 'choose': 'Choose your fighter!', 'max': 'Max!', 'brady': 'Brady!', 'jon': 'John!',
    'round1': 'Round one', 'round2': 'Round two', 'round3': 'Round three', 'round4': 'Round four', 'round5': 'Round five', 'finalRound': 'Final round!', 'fight': 'Fight!',
    'raceMode': 'Race mode!', 'godMode': 'God mode!', 'heavyLine': 'Heavy line!', 'swimBikeRun': 'Swim! Bike! Run!', 'judgmentDay': 'Judgment day!', 'catchOfTheDay': 'Catch of the day!',
    'frothBros': 'Froth Broze. Unite!', 'bowDown': 'Bow down!', 'ko': 'K. O.!', 'doubleKo': 'Double K. O.!', 'timeUp': 'Time up!', 'perfect': 'Perfect!', 'draw': 'Draw!',
    'maxWins': 'Max wins!', 'bradyWins': 'Brady wins!', 'jonWins': 'John wins!',
}
SLOW = {'fight': .86, 'ko': .84, 'title': .88, 'judgmentDay': .87, 'perfect': .88, 'frothBros': .87}   # how far the voice is pulled down
ROOM = room(.8, np.random.default_rng(5), 4200, early=.03)


def speak(text):
    with tempfile.TemporaryDirectory() as folder:
        path = os.path.join(folder, 'a.wav')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'lavfi', '-i', f"flite=text='{text}':voice=rms", path], check=True)
        rate, x = wavfile.read(path)
    return rate, x.astype(float) / 32768


def make(name):
    rate, x = speak(LINES[name])
    loud = np.nonzero(np.abs(x) > .01)[0]
    x = x[max(0, loud[0] - 200):loud[-1] + 800]
    deep = SLOW.get(name, .9)
    pull = lambda k: signal.resample_poly(x, int(SR / k), rate, window=('kaiser', 8.0))
    y, under = pull(deep), signal.resample(pull(deep * .75), len(pull(deep)))      # the same words again, lower, give it size
    y = peak(peak(peak(high(y, 105), 210, .8, -4), 1700, .8, 4), 3000, .8, 9)
    loudness = np.sqrt(low(y ** 2, 14, 1).clip(1e-9)); top = loudness.max()
    y = y / (loudness + top * .16)                                                  # even out loud and soft, but leave gaps quiet
    y = drive(full(y) * 1.2, 1.5) + low(full(under), 700) * .16
    wide = np.stack([y, np.concatenate([np.zeros(size(.009)), y])[:len(y)]], 1) * .35 + y[:, None] * .7
    out = echo(wide, ROOM, .085)
    return limit(out * 10 ** ((-9.5 - heard(out)) / 20), .95)
