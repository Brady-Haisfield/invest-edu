"""Building blocks for making sounds out of nothing: oscillators, filters, plucked strings, echo rooms."""
import os
import subprocess
import tempfile

import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 44100
NAMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def hz(note):
    """'A4' -> 440.0; sharps as 'C#4', flats as 'Bb3'. Numbers pass through."""
    if not isinstance(note, str): return float(note)
    semi = NAMES[note[0]] + note.count('#') - note[1:].count('b')
    return 440.0 * 2 ** ((semi + 12 * (int(note[-1]) + 1) - 69) / 12)


def size(seconds): return max(1, int(seconds * SR))
def clock(n): return np.arange(n) / SR
def fade(n, seconds, power=1.0): return np.exp(-clock(n) / max(seconds, 1e-4) * power)


def shape(n, *points):
    """Straight lines through (second, level) points; the last level is held."""
    at, level = zip(*points)
    return np.interp(clock(n), at, level)


def glide(n, start, end, seconds): return end + (start - end) * np.exp(-clock(n) / seconds)


def tone(freq, n, phase=0.0): return np.sin(2 * np.pi * (phase + np.cumsum(np.broadcast_to(freq, n)) / SR))


def saw(freq, n, phase=0.0, width=None):
    """Sawtooth without harsh aliasing; with `width` a pulse wave instead."""
    step = np.broadcast_to(np.asarray(freq, float), n) / SR
    ph = (phase + np.cumsum(step)) % 1

    def smooth(p):
        out = np.zeros(n)
        a, b = p < step, p > 1 - step
        u = p[a] / step[a]; out[a] = u + u - u * u - 1
        u = (p[b] - 1) / step[b]; out[b] = u * u + u + u + 1
        return out
    if width is None: return 2 * ph - 1 - smooth(ph)
    return np.where(ph < width, 1.0, -1.0) + smooth(ph) - smooth((ph - width) % 1) - (2 * width - 1)


def noise(n, rng): return rng.uniform(-1, 1, n)


def _sos(kind, freq, order): return signal.butter(order, np.clip(np.asarray(freq, float) / (SR / 2), 1e-4, 0.98), kind, output='sos')
def low(x, freq, order=2): return signal.sosfilt(_sos('low', freq, order), x, axis=0)
def high(x, freq, order=2): return signal.sosfilt(_sos('high', freq, order), x, axis=0)
def band(x, a, b, order=2): return signal.sosfilt(_sos('band', (a, b), order), x, axis=0)


def peak(x, freq, q, db):
    """Boost or cut around one frequency."""
    a, w = 10 ** (db / 40), 2 * np.pi * freq / SR
    alpha = np.sin(w) / (2 * q)
    b = [1 + alpha * a, -2 * np.cos(w), 1 - alpha * a]
    return signal.lfilter(b, [1 + alpha / a, -2 * np.cos(w), 1 - alpha / a], x, axis=0)


def sweep(x, freq, q=0.9, kind='low', block=64):
    """Filter whose frequency moves; `freq` is an array as long as x."""
    out, state = np.empty_like(x), np.zeros(2)
    for i in range(0, len(x), block):
        w = 2 * np.pi * min(max(freq[i], 20), SR * 0.45) / SR
        alpha, c = np.sin(w) / (2 * q), np.cos(w)
        b = {'low': [(1 - c) / 2, 1 - c, (1 - c) / 2], 'high': [(1 + c) / 2, -1 - c, (1 + c) / 2], 'band': [alpha, 0, -alpha]}[kind]
        out[i:i + block], state = signal.lfilter(np.divide(b, 1 + alpha), [1, -2 * c / (1 + alpha), (1 - alpha) / (1 + alpha)], x[i:i + block], zi=state)
    return out


def pluck(freq, n, rng, soft=0.5, ring=0.996, pick=0.2):
    """A plucked string: a burst of noise running round and round a loop."""
    delay = SR / freq - soft
    whole = int(delay); part = delay - whole
    burst = noise(whole, rng); burst -= burst.mean()
    burst = burst - np.roll(burst, int(whole * pick)) * 0.8          # where along the string it is picked
    x = np.zeros(n); x[:min(n, whole)] = burst[:n]
    loop = np.zeros(whole + 3); loop[0] = 1
    loop[whole:whole + 3] -= ring * np.convolve([1 - part, part], [1 - soft, soft])
    return signal.lfilter([1], loop, x)


def bell(freq, n, partials, seconds):
    """Metal: partials as (ratio, level, how long it rings compared with the first)."""
    return sum(level * tone(freq * ratio, n, ratio * 0.37) * fade(n, seconds * ring) for ratio, level, ring in partials)


def room(seconds, rng, bright=5200, early=0.011):
    """Stereo echo of a hall, as an impulse response."""
    n = size(seconds * 1.6)
    out = np.stack([low(noise(n, rng), bright, 1) * fade(n, seconds / 3.2) for _ in range(2)], 1)
    out[:size(early)] *= 0.15
    out = high(out, 160, 1)
    return out / np.sqrt((out ** 2).sum(0).mean())


def echo(x, ir, wet):
    """Mix in the room; mono becomes stereo."""
    if x.ndim == 1: x = np.stack([x, x], 1)
    tail = np.stack([signal.fftconvolve(x[:, c], ir[:, c]) for c in (0, 1)], 1) * wet
    tail[:len(x)] += x
    return tail


def drive(x, amount): return np.tanh(x * amount) / np.tanh(amount)


def limit(x, ceiling=0.92, look=0.004, release=0.12):
    """Catch peaks before they clip."""
    loud = np.abs(x).max(axis=1) if x.ndim > 1 else np.abs(x)
    need = np.minimum(1, ceiling / np.maximum(loud, 1e-9))
    n = size(look)
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    need = minimum_filter1d(need, 2 * n + 1)
    # fast down, slow back up
    slow, g, k = np.empty_like(need), 1.0, 1 - np.exp(-32 / (release * SR))
    for i in range(0, len(need), 32):
        m = need[i:i + 32].min(); g = m if m < g else g + (m - g) * k; slow[i:i + 32] = g
    gain = np.minimum(uniform_filter1d(slow, 2 * n + 1), 1)
    return x * (gain[:, None] if x.ndim > 1 else gain)


def level(x, rms_db):
    """Bring the loud half of a sound to a given level."""
    y = x if x.ndim == 1 else x.mean(1)
    m = len(y) // 1024 * 1024
    blocks = np.sqrt((y[:m].reshape(-1, 1024) ** 2).mean(1)) if m else np.array([np.sqrt((y ** 2).mean())])
    loud = np.sqrt((np.sort(blocks)[len(blocks) // 2:] ** 2).mean())
    return x * 10 ** (rms_db / 20) / max(loud, 1e-9)


def heard(x, window=0.1):
    """How loud the loudest moment feels, in dB: deep bass counts for little, as it does for our ears and for small speakers."""
    y = x if x.ndim == 1 else x.mean(1)
    y = high(peak(np.concatenate([y, np.zeros(size(window))]), 3200, .5, 4), 110)
    n = size(window)
    return 10 * np.log10(max(np.convolve(y ** 2, np.ones(n) / n, 'valid').max(), 1e-12))


def full(x, top=0.9): return x / max(np.abs(x).max(), 1e-9) * top


def trim(x, quiet=0.0015, out=0.012):
    """Cut the silence at the end and fade the last few milliseconds."""
    loud = np.abs(x).max(axis=1) if x.ndim > 1 else np.abs(x)
    last = np.nonzero(loud > quiet)[0]
    x = x[:last[-1] + 1].copy() if len(last) else x
    n = min(len(x), size(out)); ramp = np.linspace(1, 0, n)
    x[-n:] *= ramp[:, None] if x.ndim > 1 else ramp
    return x


def save(path, x, rate='128k', wav=None):
    """Write an MP3, and the untouched WAV beside it when asked."""
    x = np.clip(x, -1, 1)
    with tempfile.TemporaryDirectory() as folder:
        raw = wav or os.path.join(folder, 'a.wav')
        wavfile.write(raw, SR, (x * 32767).astype(np.int16))
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-b:a', rate, '-map_metadata', '-1', path], check=True)
