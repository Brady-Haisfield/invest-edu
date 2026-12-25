"""
The music: one loop per stage, one for the menus and a jingle for the winner, all written for this game.

Notes are written as "E4.3" = note E4 held for 3 sixteenths; "-.4" is a rest. Bars are separated by "|".
"""
from functools import lru_cache

import numpy as np

import effects as fx
from dsp import SR, band, bell, clock, drive, echo, fade, full, glide, high, hz, limit, low, noise, peak, pluck, room, saw, shape, size, sweep, tone

RNG = np.random.default_rng(77)
HALL, PLATE_ROOM, SPRING = room(2.0, RNG, 6000, .018), room(.9, RNG, 7000, .008), room(1.3, RNG, 3600, .022)
MINOR, MAJOR = (0, 3, 7), (0, 4, 7)


class Tape:
    """One loop. Whatever rings past the end wraps round to the start, so that the loop has no seam."""

    def __init__(self, bpm, bars, tail=4.5):
        self.step, self.bars = 15 / bpm, bars
        self.n = round(bars * 16 * self.step * SR)
        self.long = self.n + size(tail)
        self.buses = {}

    def lay(self, bus, step, x, gain=1.0, pan=0.0, loose=0.0):
        """Record a sound at a sixteenth. pan -1..1; loose = a human being's timing, in seconds."""
        out = self.buses.setdefault(bus, np.zeros((self.long, 2)))
        i = max(0, round((step * self.step + (RNG.normal(0, loose) if loose else 0)) * SR))
        if x.ndim == 1: x = x[:, None] * [np.sqrt((1 - pan) / 2) * 1.414, np.sqrt((1 + pan) / 2) * 1.414]
        end = min(self.long, i + len(x))
        out[i:end] += x[:end - i] * gain

    def beat(self, bus, sound, pattern, bars, gain=1.0, pan=0.0):
        """Drum pattern: one character a sixteenth; x = hit, X = hard, o = soft."""
        for bar in bars:
            for i, c in enumerate(pattern):
                if c in 'xXo': self.lay(bus, bar * 16 + i, sound, gain * {'x': .8, 'X': 1, 'o': .42}[c] * RNG.uniform(.93, 1.05), pan, .0015)

    def line(self, text, play, start=0):
        """Play a melody: calls play(step, note, steps)."""
        for b, bar in enumerate(text.split('|')):
            at = 0
            for word in bar.split():
                note, long = word.rsplit('.', 1)
                if note != '-': play((start + b) * 16 + at, note, int(long))
                at += int(long)
            assert at == 16, f'bar {b + 1} of "{text[:40]}…" has {at} sixteenths'

    def finish(self, levels, duck=(), dip=.35, loud=-15.0):
        """
        Mix, wrap the tail, and bring the whole to a set loudness. Levels are how loud each
        instrument should feel, in dB below the melody, whatever its notes happen to add up to.
        """
        if duck:                                                        # basses and pads step back at every kick
            kicks = np.abs(self.buses['kick']).max(1); env = low(kicks, 9, 1); env = np.clip(env / max(env.max(), 1e-9), 0, 1)
            for bus in duck: self.buses[bus] *= (1 - dip * env)[:, None]
        mix = sum(self.buses[bus] * 10 ** ((db - felt(self.buses[bus])) / 20) for bus, db in levels.items())
        out = mix[:self.n].copy(); tail = mix[self.n:]; out[:len(tail)] += tail
        three = np.concatenate([out[-SR:], out, out[:SR]])              # filters and limiter see a loop, not a start and an end
        three = peak(peak(peak(high(three, 36), 48, .6, -4), 280, .7, -1.5), 9000, .6, 2)
        k = 10 ** ((loud - felt(three)) / 20)
        three = limit(drive(three * k * .9, .75) * .95, .9)
        return three[SR:SR + self.n]


def felt(x):
    """Loudness to the ear in dB, over the half seconds in which something plays."""
    y = high(peak(x.mean(1), 2500, .5, 4), 100); w = SR // 2
    p = (y[:len(y) // w * w].reshape(-1, w) ** 2).mean(1)
    return 10 * np.log10(max(p[p > p.max() * .02].mean(), 1e-12))


# --- drums ---------------------------------------------------------------------------------------
def kit():
    n = size(.35); snare = tone(glide(n, 290, 185, .02), n) * fade(n, .06) * .8 + band(noise(n, RNG), 1300, 9500) * fade(n, .085) * 1.1 + band(noise(n, RNG), 300, 900) * fade(n, .04)
    hat = high(noise(size(.12), RNG), 7500) * fade(size(.12), .016); ride = high(noise(size(.5), RNG), 7000) * fade(size(.5), .11)
    n = size(.3); clap = sum(np.concatenate([np.zeros(size(d)), band(noise(n, RNG), 900, 5200) * fade(n, r)])[:n] for d, r in ((0, .006), (.011, .006), (.023, .07)))
    tom = lambda f: full(drive(fx.thump(f * 1.7, f, .035, .16, .6) + fx.smack(400, 2500, .012, .6) * .5, 1.6))
    boomy = lambda f, ring: full(echo(drive(fx.thump(f * 1.9, f, .03, ring, 1.2) + low(noise(size(1.2), RNG), 900) * fade(size(1.2), .035) * 1.6, 1.8), HALL, .12))
    return {
        'kick': full(drive(fx.thump(165, 50, .022, .13, .4) + fx.smack(1800, 6000, .004, .4) * 1.1 + fx.thump(420, 120, .01, .02, .4) * .5, 1.9)),
        'snare': full(echo(drive(snare, 1.8), PLATE_ROOM, .14)), 'hat': full(hat, .6), 'open': full(ride, .55), 'clap': full(echo(clap, PLATE_ROOM, .2)),
        'crash': full(fx.cymbal(2.4, 3600) * fade(size(2.4), .55), .7), 'toms': [tom(f) for f in (196, 147, 110, 82)],
        'taiko': boomy(62, .24), 'taikoHigh': boomy(118, .12), 'rim': full(fx.smack(1200, 4200, .009, .12) + fx.thump(900, 600, .01, .012, .12) * .5, .7),
    }


KIT = kit()


# --- instruments ---------------------------------------------------------------------------------
def gate(x, seconds, release=.03):
    """Stop a note when the finger lifts."""
    n = size(seconds + release); x = x[:n].copy()
    m = min(len(x), size(release)); x[-m:] *= np.linspace(1, 0, m) ** 1.5
    return x


@lru_cache(None)
def crunch(root, ms, muted, take):
    """Distorted power chord (root, fifth, octave); take 0 and 1 differ, for left and right."""
    rng = np.random.default_rng(int(root * 100) + take * 7 + muted); n = size(ms / 1000 + .05)
    cents = 2 ** ((take * 2 - 1) * 4 / 1200)
    x = sum(pluck(root * r * cents, n, rng, .5, .982 if muted else .9985, .13) * g for r, g in ((1, 1), (1.4983, .8), (2, .55)))
    x = drive(high(x, 90) * (1.1 if muted else 1.5), 6)
    x = low(peak(peak(high(x, 95), 750, .8, -4), 2400, .9, 6), 4700, 3)          # what a guitar cabinet does
    if muted: x = x * fade(n, .085)
    return gate(x, ms / 1000)


@lru_cache(None)
def bass(freq, ms, bite=1.0):
    n = size(ms / 1000 + .06); x = saw(freq, n) * .7 + saw(freq * 1.004, n, .3) * .4 + tone(freq, n) * .9
    x = sweep(x, 260 + 1500 * bite * fade(n, .09), 1.0)
    return gate(drive(x * shape(n, (0, 0), (.004, 1), (.12, .75)), 1.5), ms / 1000, .02)


def lead(freq, seconds, bright=1.0):
    """Big singing synth."""
    n = size(seconds + .12); t = clock(n)
    sway = 1 + .0065 * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - .16) / .25, 0, 1)
    x = sum(saw(freq * sway * d, n, p) for d, p in ((.9955, .1), (1, .4), (1.0045, .75))) + saw(freq * sway, n, .2, .5) * .9 + saw(freq * sway / 2, n, .6, .5) * .45
    x = sweep(x, (900 + 5200 * bright * (.55 + .45 * fade(n, .22))) * np.ones(n), 1.1)
    return x * shape(n, (0, 0), (.007, 1), (.12, .8), (seconds, .72), (seconds + .11, 0)) * .22


def bells(freq, long=.5): n = size(long); return (tone(freq, n) + .5 * tone(freq * 2, n) * fade(n, .1) + .25 * tone(freq * 3.01, n) * fade(n, .05)) * fade(n, long / 3.2) * shape(n, (0, 0), (.002, 1)) * .5


def pad(freqs, seconds, bright=2200, attack=.12, release=.35):
    n = size(seconds + release); out = np.zeros((n, 2))
    for f in freqs:
        for v in range(4):
            pan = RNG.uniform(.15, .85); out += saw(f * (1 + RNG.uniform(-.005, .005)), n, RNG.uniform())[:, None] * [np.sqrt(1 - pan), np.sqrt(pan)]
    return low(high(out, 170), bright) * shape(n, (0, 0), (attack, 1), (seconds, .85), (seconds + release, 0))[:, None] * .1


@lru_cache(None)
def spiccato(freq, ms):
    """A section of strings playing short, bouncing notes."""
    n = size(.24); rng = np.random.default_rng(int(freq * 10)); x = sum(saw(freq * (1 + rng.uniform(-.006, .006)), n, rng.uniform()) for _ in range(6)) + band(noise(n, rng), 2500, 7000) * fade(n, .012) * 2.5
    return peak(peak(low(high(x, 150), 6500), 1200, .8, 3), 4200, .8, 4) * shape(n, (0, 0), (.006, 1), (.06, .5), (.22, 0)) * .13


def brass(freq, seconds):
    n = size(seconds + .1); t = clock(n); f = freq * (1 - .012 * fade(n, .03)) * (1 + .003 * np.sin(2 * np.pi * 5 * t) * np.clip(t - .3, 0, 1))
    x = sum(saw(f * d, n, p) for d, p in ((.997, .2), (1, 0), (1.003, .6), (.5, .4)))
    return sweep(x, 350 + freq * 1.2 + 2300 * shape(n, (0, 0), (.06, 1), (.3, .6), (seconds, .5)), .9) * shape(n, (0, 0), (.025, 1), (.2, .8), (seconds, .75), (seconds + .09, 0)) * .24


@lru_cache(None)
def twang(freq, ms, take=0):
    """Clean surf guitar, picked hard near the bridge."""
    n = size(ms / 1000 + .1); x = pluck(freq, n, np.random.default_rng(int(freq * 9) + take), .42, .9965, .09)
    x = x + .5 * np.roll(x, size(.009)) * 1
    return gate(peak(peak(high(drive(x * 1.6, 1.3), 120), 2700, .8, 7), 420, .8, -2), ms / 1000, .07)


def harp(freq, seconds):
    """Harmonica: a reed, a hand that opens and closes, and a bent start."""
    n = size(seconds + .07); t = clock(n); f = freq * (1 - .022 * fade(n, .045)) * (1 + .004 * np.sin(2 * np.pi * 5.4 * t) * np.clip((t - .15) * 4, 0, 1))
    x = saw(f, n, .1, .28) + .6 * saw(f * 1.003, n, .5, .4) + band(noise(n, RNG), 1500, 6000) * .12
    hand = 1500 + 900 * np.sin(2 * np.pi * 5.4 * t - 1) * np.clip((t - .15) * 4, 0, 1)
    return high(sweep(x, hand, 1.6, 'band') * 1.5 + low(x, 2600) * .35, 260) * shape(n, (0, 0), (.022, 1), (seconds, .85), (seconds + .06, 0)) * (1 + .16 * np.sin(2 * np.pi * 5.4 * t)) * .5


def later(x, seconds, back=.35, times=4, cross=True):
    """Tape echo that bounces from side to side."""
    out, d = x.copy(), size(seconds)
    y = x
    for i in range(times):
        y = np.concatenate([np.zeros((d, 2)), y])[:len(x)] * back
        if cross: y = y[:, ::-1]
        out += low(y, 4200, 1)
    return out


def wet(tape, bus, ir, amount): tape.buses[bus] = echo(tape.buses[bus], ir, amount)[:tape.long]


def triad(root, kind, low_note='E3'):
    """The three notes of a chord, moved up until they sit at or above low_note."""
    out = []
    for s in kind:
        f = hz(root) * 2 ** (s / 12)
        while f < hz(low_note): f *= 2
        while f >= hz(low_note) * 2: f /= 2
        out.append(f)
    return sorted(out)


def fill(tape, bar, start=8):
    """Tumble down the toms at the end of a section."""
    for i in range(start, 16): tape.lay('drums', bar * 16 + i, KIT['toms'][min(3, (i - start) * 4 // (16 - start))], .75 + .02 * i, .5 - (i - start) / (16 - start))


# --- pieces --------------------------------------------------------------------------------------
def title():
    """Heroic: E minor, big drums, a melody that climbs."""
    t = Tape(128, 16); S = t.step
    chords = [('E2', MINOR), ('C2', MAJOR), ('G2', MAJOR), ('D2', MAJOR), ('E2', MINOR), ('C2', MAJOR), ('A2', MINOR), ('B2', MAJOR),
              ('C2', MAJOR), ('D2', MAJOR), ('E2', MINOR), ('E2', MINOR), ('C2', MAJOR), ('D2', MAJOR), ('B2', MAJOR), ('B2', MAJOR)]
    a, b = range(0, 8), range(8, 16)
    t.beat('kick', KIT['kick'], 'X.....x.X.....x.', a); t.beat('kick', KIT['kick'], 'X...x...X...x.x.', b)
    t.beat('drums', KIT['snare'], '....X.......X...', range(16)); t.beat('hats', KIT['hat'], 'x.o.x.o.x.o.x.o.', a, .5, .3); t.beat('hats', KIT['hat'], 'xoxoxoxoxoxoxoxo', b, .5, .3)
    t.beat('hats', KIT['open'], '......x.......x.', range(16), .45, .3)
    for bar in (0, 4, 8, 12): t.lay('hats', bar * 16, KIT['crash'], .8, -.3)
    fill(t, 7); fill(t, 15, 4)
    for bar, (root, kind) in enumerate(chords):
        f = hz(root); g = f * 2 if f < 73 else f
        for i in range(0, 16, 2): t.lay('bass', bar * 16 + i, bass(f * (2 if i in (6, 14) else 1), int(S * 1700)), 1 if i % 4 == 0 else .8)
        for at, long in ((0, 6), (6, 2), (8, 8)):
            for take in (0, 1): t.lay('guitar', bar * 16 + at, crunch(g, int(S * long * 1000 * .94), False, take), .8, take * 1.7 - .85, .002)
        notes = triad(root, kind, 'E4'); notes = notes + [notes[0] * 2]
        for i in range(16): t.lay('arp', bar * 16 + i, bells(notes[(0, 1, 2, 3, 2, 1, 2, 3)[i % 8]]), .9 if i % 4 == 0 else .6, .5 if i % 2 else -.5)
        t.lay('pad', bar * 16, pad(triad(root, kind, 'G3'), S * 16))
    tune = ('E4.3 B4.3 E5.10 | D5.3 C5.3 G4.10 | B4.3 D5.3 G5.10 | F#5.3 E5.3 D5.6 A4.4 | E4.3 B4.3 E5.10 | G5.3 F#5.3 E5.10 | C5.4 D5.4 E5.4 A5.4 | F#5.12 D#5.4 |'
            'G5.6 E5.2 G5.4 E5.4 | A5.6 F#5.2 A5.4 F#5.4 | B5.6 G5.2 B5.8 | A5.4 G5.4 F#5.4 E5.4 | E5.6 G5.2 C6.8 | D6.6 C6.2 A5.8 | B5.12 F#5.4 | B5.4 A5.4 F#5.4 D#5.4')
    t.line(tune, lambda at, note, long: t.lay('lead', at, lead(hz(note), S * long * .95)))
    t.line(tune, lambda at, note, long: t.lay('under', at, brass(hz(note) / 2, S * long * .92)))
    t.buses['lead'] = later(t.buses['lead'], S * 3, .3); wet(t, 'lead', HALL, .1); t.buses['arp'] = later(t.buses['arp'], S * 3, .4); wet(t, 'pad', HALL, .2); wet(t, 'under', HALL, .12)
    return t.finish({'lead': 0, 'guitar': -4.5, 'drums': -4, 'kick': -7, 'bass': -6, 'under': -7, 'arp': -11, 'pad': -11, 'hats': -17}, ('bass', 'pad', 'guitar'))


def gym():
    """Heavy: a stop-start riff in D minor, a hip-hop beat and dropped weights."""
    t = Tape(112, 16); S = t.step; root = hz('D2')
    riff = [[(0, 0, 2, 1), (2, 0, 1, 1), (3, 0, 3, 0), (6, 0, 2, 1), (8, 3, 2, 0), (10, 0, 2, 1), (12, 5, 2, 0), (14, 3, 2, 0)], [(0, 0, 2, 1), (2, 0, 1, 1), (3, 0, 3, 0), (6, 0, 2, 1), (8, 6, 2, 0), (10, 5, 2, 0), (12, 3, 2, 0), (14, -2, 2, 0)]]
    roof = [-4, -2, 0, 0, -4, -2, 7, 7]                                 # Bb C D D Bb C A A
    for bar in range(16):
        part = riff[bar % 2] if bar < 8 else [(0, r := roof[bar - 8], 6, 0), (6, r, 2, 1), (8, r, 2, 1), (10, r, 2, 1), (12, r, 4, 0)]
        for at, semi, long, muted in part:
            f = root * 2 ** (semi / 12)
            for take in (0, 1): t.lay('guitar', bar * 16 + at, crunch(f, int(S * long * 1000 * .93), bool(muted), take), .95, take * 1.8 - .9, .002)
            t.lay('bass', bar * 16 + at, bass(f / (1 if f < 70 else 2), int(S * long * 950), .8), 1)
    t.beat('kick', KIT['kick'], 'X..x..x...X.....', range(0, 16, 2)); t.beat('kick', KIT['kick'], 'X..x..x...X..x..', range(1, 16, 2))
    t.beat('drums', KIT['snare'], '....X.......X...', range(16)); t.beat('drums', KIT['clap'], '....X.......X...', range(16), .6); t.beat('drums', KIT['snare'], '.......o.o.....o', range(1, 16, 2), .5)
    t.beat('hats', KIT['hat'], 'x.xox.x.x.xox.xo', range(8), .55, .35); t.beat('hats', KIT['open'], 'x.x.x.x.x.x.x.x.', range(8, 16), .4, .35)
    iron = full(bell(587, size(.9), fx.PLATE, .2) + bell(392, size(.9), fx.PLATE, .12) * .7, .7); iron = np.concatenate([iron, np.zeros(200)])
    t.beat('iron', iron, '......x.......x.', range(1, 8, 2), .8, -.5); t.beat('iron', iron, '..x...x...x...x.', range(8, 16), .38, -.5)
    for bar in (0, 4, 8, 12): t.lay('hats', bar * 16, KIT['crash'], .85, -.35)
    fill(t, 7, 8); fill(t, 15, 8)
    stab = lambda at, note, long: t.lay('lead', at, lead(hz(note), S * long * .85, .8))
    t.line('-.16 | -.8 A4.2 C5.2 D5.2 F5.2 | D5.3 -.13 | -.8 G5.2 F5.2 D5.2 C5.2 | D5.3 -.13 | -.8 A4.2 C5.2 D5.2 F5.2 | G5.3 -.3 G#5.3 -.7 | G5.2 F5.2 D5.2 C5.2 D5.4 -.4', stab)
    t.line('D5.6 F5.2 D5.8 | E5.6 G5.2 E5.8 | A5.4 G5.2 F5.2 D5.8 | -.4 A4.2 C5.2 D5.2 F5.2 G5.4 | F5.6 D5.2 F5.4 A#5.4 | G5.6 E5.2 G5.4 C6.4 | A5.12 G5.4 | A5.4 G5.4 E5.4 C#5.4', stab, 8)
    for bar in range(8, 16): t.lay('pad', bar * 16, pad([root * 2 * 2 ** ((roof[bar - 8] + s) / 12) for s in (0, 7, 12, 15 if roof[bar - 8] == 0 else 16)], S * 16, 1800))
    t.buses['lead'] = later(t.buses['lead'], S * 3, .32); wet(t, 'iron', HALL, .2); wet(t, 'lead', PLATE_ROOM, .12)
    return t.finish({'lead': 0, 'guitar': -1.5, 'drums': -4, 'kick': -7, 'bass': -7, 'iron': -12, 'pad': -13, 'hats': -17}, ('bass', 'guitar', 'pad'), .3)


def temple():
    """Vast: D minor, war drums, galloping strings and a choir."""
    t = Tape(144, 24, 6); S = t.step
    D, B, A, G, C = ('D2', MINOR), ('A#1', MAJOR), ('A1', MAJOR), ('G1', MINOR), ('C2', MAJOR)
    chords = [D, D, B, A, D, G, A, A, B, C, D, D, G, B, A, A, D, C, B, A, G, D, A, A]
    for bar, (root, kind) in enumerate(chords):
        f = hz(root); up = triad(root, kind, 'D3')
        for i, k in ((0, 0), (2, 0), (3, 0), (4, 1), (6, 0), (7, 0), (8, 2), (10, 0), (11, 0), (12, 1), (14, 0), (15, 0)):
            for octave, pan in ((1, -.45), (2, .45)): t.lay('strings', bar * 16 + i, spiccato(up[k] * octave, 200), (1 if i % 4 == 0 else .7) * (1 if octave == 1 else .7), pan, .003)
        for i, long in ((0, 6), (6, 2), (8, 8)): t.lay('bass', bar * 16 + i, bass(f, int(S * long * 950), .5), .95)
        if bar >= 8: t.lay('pad', bar * 16, pad(triad(root, kind, 'A3'), S * 16, 4200, .2, .5))
        voices = [x for x in triad(root, kind, 'D3')] + [x * 2 for x in triad(root, kind, 'D3')]
        t.lay('choir', bar * 16, fx.choir(voices, S * 15, .12, .5, voices=3), .8 if bar < 8 else 1)
    t.beat('kick', KIT['taiko'], 'X..x..x.X...x...', [b for b in range(24) if b % 4 != 3]); t.beat('kick', KIT['taiko'], 'X..x..x.X.x.X.x.', [b for b in range(24) if b % 4 == 3])
    t.beat('drums', KIT['taikoHigh'], '....x..x....x.xx', range(0, 24, 2), .7, .35); t.beat('drums', KIT['taikoHigh'], '..x...x...x.xxxx', range(1, 24, 2), .7, -.35); t.beat('drums', KIT['rim'], 'x.oox.oox.oox.oo', range(24), .28, .5); t.beat('hats', KIT['hat'], 'o.x.o.x.o.x.o.xx', range(8, 24), .5, -.4)
    t.beat('drums', KIT['snare'], '....x.......x...', range(16, 24), .55)
    for bar in (0, 8, 16, 20): t.lay('hats', bar * 16, KIT['crash'], .8, -.2)
    toll = bell(hz('D4'), size(3), [(1, 1, 1), (2, .8, .8), (2.4, .6, .7), (3, .4, .6), (4.02, .3, .4), (5.4, .2, .3)], 1.0) * .3
    for bar in range(0, 24, 4): t.lay('bell', bar * 16, toll, .8, .2)
    horn = lambda at, note, long: [t.lay('brass', at, brass(hz(note) / o, S * long * .95), g) for o, g in ((1, .8), (2, .7))]
    t.line('D4.12 A4.4 | A4.16 | D5.12 C5.4 | C#5.16 | D5.12 A4.4 | A#4.8 A4.4 G4.4 | A4.16 | E4.8 G4.4 A4.4', horn)
    t.line('D5.8 C5.4 D5.4 | E5.8 D5.4 C5.4 | F5.12 E5.4 | D5.16 | A#4.8 A4.4 G4.4 | D5.8 C5.4 A#4.4 | A4.16 | C#5.8 E5.8', horn, 8)
    high_part = 'A5.6 F5.2 D5.8 | G5.6 E5.2 C5.8 | F5.6 D5.2 A#4.8 | E5.8 C#5.8 | D5.6 A#4.2 G4.8 | F5.8 D5.4 A4.4 | E5.8 F5.4 E5.4 | C#5.8 E5.4 A5.4'
    t.line(high_part, horn, 16)
    t.line(high_part, lambda at, note, long: t.lay('voices', at, fx.choir([hz(note), hz(note) / 2], S * long * .92, .05, .2, voices=5)), 16)
    for bus, much in (('strings', .1), ('choir', .16), ('brass', .15), ('bell', .3)): wet(t, bus, HALL, much)
    t.buses['voices'] = echo(t.buses['voices'], HALL, .18)[:t.long]
    return t.finish({'brass': 0, 'voices': -2, 'strings': -3, 'kick': -6, 'drums': -7, 'choir': -6, 'bass': -9, 'bell': -9, 'pad': -10, 'hats': -14}, ('bass', 'pad', 'choir'), .3)


def dock():
    """Salty: surf guitar and a harmonica in A minor."""
    t = Tape(152, 24); S = t.step
    names = 'Am Am G G F F E E Am Am G G F E Am Am Dm Dm Am Am E E Am E'.split()
    roots = {'Am': ('A2', MINOR), 'G': ('G2', MAJOR), 'F': ('F2', MAJOR), 'E': ('E2', MAJOR), 'Dm': ('D2', MINOR)}
    for bar, name in enumerate(names):
        root, kind = roots[name]; f = hz(root); f = f / 2 if f > 85 else f
        walk = (0, 0, kind[2], kind[2], 12, 12, kind[2], kind[1]) if bar % 2 else (0, 0, kind[2], 12, 0, 0, kind[2], kind[1])
        for i, s in enumerate(walk): t.lay('bass', bar * 16 + i * 2, bass(f * 2 ** (s / 12), int(S * 1650), .6), 1 if i % 2 == 0 else .8)
        for at in (4, 12):
            for i, x in enumerate(triad(root, kind, 'E4')): t.lay('chick', bar * 16 + at, twang(x, int(S * 1500), i), .6, -.6, .002 + i * .001)
        for at in (0, 6, 8, 14):
            for i, x in enumerate(triad(root, kind, 'A3')): t.lay('strum', bar * 16 + at, twang(x, int(S * 1900), 9 + i), .5, .6, .002)
    surf = [b for b in range(24) if b % 8 != 7]
    t.beat('kick', KIT['kick'], 'X.......X.x.....', range(24)); t.beat('drums', KIT['snare'], '....X.x.....X...', surf); t.beat('hats', KIT['open'], 'x...x...x...x...', range(24), .5, .3); t.beat('hats', KIT['hat'], '..x...x...x...x.', range(24), .5, .3)
    for bar in (7, 15, 23): t.beat('drums', KIT['snare'], '....X.x.xoxoXxXX', [bar], .9)
    t.beat('drums', KIT['clap'], '............X...', range(16, 24), .5)
    for bar in (0, 8, 16): t.lay('hats', bar * 16, KIT['crash'], .8, -.3)
    pick = lambda at, note, long: [t.lay('twang', at, twang(hz(note), int(S * long * 1000 * 1.05), k), g, p, .001) for k, g, p in ((0, 1, -.15), (1, .6, .3))]
    shake = ' '.join(['E5.1'] * 12) + ' -.4'
    t.line('A4.2 A4.2 C5.2 B4.2 A4.2 E4.2 A4.4 | A4.2 C5.2 E5.4 D5.2 C5.2 B4.4 | B4.2 B4.2 D5.2 C5.2 B4.2 G4.2 B4.4 | B4.2 D5.2 G5.4 F5.2 E5.2 D5.4 |'
           'C5.2 C5.2 A4.2 C5.2 F5.4 E5.2 D5.2 | C5.4 A4.4 F4.4 A4.4 | B4.2 G#4.2 B4.2 E5.2 D5.2 B4.2 G#4.2 B4.2 | ' + shake, pick)
    t.line('-.8 A3.2 C4.2 D4.2 E4.2 | A3.2 A3.2 E4.2 A3.2 D4.2 A3.2 C4.2 B3.2 | G3.2 G3.2 D4.2 G3.2 B3.2 D4.2 G4.4 | G3.2 G3.2 D4.2 G3.2 C4.2 B3.2 A3.2 G3.2 | F3.2 F3.2 C4.2 F3.2 A3.2 C4.2 F4.4 | E3.2 E3.2 B3.2 E3.2 G#3.2 B3.2 E4.4 |'
           'A3.2 C4.2 E4.2 A4.2 G4.2 E4.2 C4.4 | E5.2 D5.2 C5.2 B4.2 A4.4 -.4', pick, 8)
    t.line('D4.2 F4.2 A4.2 D5.2 F5.4 E5.4 | D5.4 C5.4 A4.8 | C5.2 A4.2 E4.2 A4.2 C5.4 E5.4 | D5.4 C5.4 B4.8 | G#4.2 B4.2 E5.2 B4.2 D5.4 C5.4 | B4.4 C5.4 D5.4 B4.4 | A4.4 E4.4 A4.4 C5.4 | ' + ' '.join(['E5.1'] * 16), pick, 16)
    blow = lambda at, note, long: t.lay('harp', at, harp(hz(note), S * long * .93), 1, .12)
    t.line('E5.6 D5.2 C5.4 A4.4 | A4.4 C5.4 E5.8 | D5.6 C5.2 B4.4 G4.4 | G4.4 B4.4 D5.8 | C5.6 D5.2 C5.4 A4.4 | B4.6 C5.2 B4.4 G#4.4 | A4.12 -.4 | -.16', blow, 8)
    t.line('-.16 | -.8 A5.2 G5.2 F5.4 | -.16 | -.8 E5.2 D5.2 C5.4 | -.16 | -.8 G#5.2 B5.2 E5.4 | A5.8 E5.8 | -.16', blow, 16)
    for bus, much in (('twang', .22), ('strum', .16), ('chick', .16)): wet(t, bus, SPRING, much)
    t.buses['harp'] = later(t.buses['harp'], S * 3, .24); wet(t, 'harp', PLATE_ROOM, .14)
    return t.finish({'twang': 0, 'harp': 0, 'drums': -6, 'kick': -8, 'bass': -7, 'strum': -9, 'chick': -10, 'hats': -18}, ('bass',), .3)


def win():
    """A fanfare in D for whoever is left standing."""
    t = Tape(126, 4, 1); S = t.step
    for bar, at, root, kind, long in ((0, 0, 'D2', MAJOR, 4), (0, 4, 'D2', MAJOR, 12), (1, 0, 'G2', MAJOR, 8), (1, 8, 'A2', MAJOR, 8), (2, 0, 'D2', MAJOR, 22)):
        i = bar * 16 + at; f = hz(root); g = f if f > 73 else f * 2
        for take in (0, 1): t.lay('guitar', i, crunch(g, int(S * long * 960), False, take), .8, take * 1.7 - .85)
        t.lay('bass', i, bass(f / (2 if f > 90 else 1), int(S * long * 950)), 1); t.lay('pad', i, pad(triad(root, kind, 'G3'), S * long, 2600, .04, .8)); t.lay('kick', i, KIT['kick']); t.lay('drums', i, KIT['taiko'], .7)
    tune = 'A4.2 A4.1 A4.1 D5.4 A4.2 D5.2 F#5.4 | G5.4 F#5.2 G5.2 E5.4 F#5.2 G5.2 | A5.16 | -.16'
    for third, gain in ((0, 1), (1, .6)):
        text = tune if not third else 'F#4.2 F#4.1 F#4.1 A4.4 F#4.2 A4.2 D5.4 | B4.4 A4.2 B4.2 C#5.4 D5.2 E5.2 | F#5.16 | -.16'
        t.line(text, lambda at, note, long: (t.lay('lead', at, lead(hz(note), S * (long if long < 16 else 22) * .95), gain * .7), t.lay('brass', at, brass(hz(note), S * (long if long < 16 else 22) * .95), gain)))
    t.lay('hats', 4, KIT['crash'], .6, -.3); t.lay('hats', 32, KIT['crash'], 1, .2); t.beat('drums', KIT['snare'], 'X.xxX...X.x.X...', [0], .8); t.beat('drums', KIT['snare'], 'X...x.x.X.x.xxXX', [1], .8); t.lay('drums', 32, KIT['snare'], 1)
    for i, note in enumerate(('D5', 'F#5', 'A5', 'D6', 'F#6', 'A6', 'D7')): t.lay('arp', 32 + i, bells(hz(note), .8), .8, i / 5 - .6)
    t.buses['lead'] = later(t.buses['lead'], S * 3, .3); wet(t, 'brass', HALL, .16); wet(t, 'pad', HALL, .2); wet(t, 'arp', HALL, .2)
    x = t.finish({'brass': 0, 'lead': -3, 'guitar': -4, 'drums': -4, 'kick': -7, 'bass': -7, 'arp': -8, 'pad': -11, 'hats': -14}, ('bass',), .3)
    return x * shape(len(x), (0, 1), (len(x) / SR - 1.3, 1), (len(x) / SR, 0))[:, None]


PIECES = {'title': title, 'gym': gym, 'temple': temple, 'dock': dock, 'win': win}
LEAD_IN = 0.25                                                          # a slice of the end before the start: MP3 needs a run-up


def make(name):
    """@returns samples to save, and (loop start, loop end) in seconds, or None if it is played once."""
    x = PIECES[name]()
    if name == 'win': return x, None
    n = size(LEAD_IN)
    file = np.concatenate([x[-n:] * np.linspace(0, 1, n)[:, None] ** 2, x, x[:n * 2]])
    return file, (LEAD_IN + .05, LEAD_IN + .05 + len(x) / SR)
