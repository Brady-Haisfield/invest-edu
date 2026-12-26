"""Every sound effect of the game, made from scratch. Each function returns samples between -1 and 1."""
import numpy as np

from dsp import SR, band, bell, clock, drive, echo, fade, full, glide, heard, high, limit, low, noise, peak, pluck, room, saw, shape, size, sweep, tone

RNG = np.random.default_rng(2024)
HALL, SMALL = room(1.9, RNG), room(0.55, RNG, 4200)
PLATE = [(1, 1, 1), (1.483, .7, .8), (2.09, .8, .7), (2.62, .5, .55), (3.41, .55, .42), (4.17, .35, .33), (5.43, .3, .25), (6.79, .2, .18), (8.21, .16, .12)]
GLASSY = [(1, 1, 1), (2.0, .5, .7), (3.01, .35, .5), (4.2, .3, .35), (5.4, .2, .25)]
n_ = lambda seconds: noise(size(seconds), RNG)


def layers(*parts):
    """Stack (delay in seconds, samples) on top of each other."""
    end = max(size(at) + len(x) for at, x in parts)
    two = any(x.ndim > 1 for _, x in parts)
    out = np.zeros((end, 2) if two else end)
    for at, x in parts:
        i = size(at) if at else 0
        out[i:i + len(x)] += x[:, None] if two and x.ndim == 1 else x
    return out


def thump(top, bottom, drop, ring, long=0.4): n = size(long); return tone(glide(n, top, bottom, drop), n) * fade(n, ring) * shape(n, (0, 0), (.0015, 1))
def smack(a, b, ring, long=0.3): n = size(long); return band(noise(n, RNG), a, b) * fade(n, ring)
def click(long=0.006): n = size(long); return high(noise(n, RNG), 2200) * np.linspace(1, 0, n) ** 2


def blow(top, bottom, body, a, b, skin, crunch=2.2, wet=0.1):
    """Something hitting a body: a click, the crack of skin, the knock of bone, and the weight behind it."""
    x = layers((0, click() * .8), (0, smack(a, b, skin) * 4.2), (.002, thump(top * 2.6, bottom * 3.2, .016, body * .5) * 1.1), (.001, thump(top, bottom * 1.25, .028, body) * .85), (.004, smack(220, 900, skin * 1.6) * 2.4))
    return echo(high(drive(x, crunch), 48), SMALL, wet)


def whoosh(long, start, top, end, q=1.1, peak_at=.45):
    n = size(long); f = np.exp(shape(n, (0, np.log(start)), (long * peak_at, np.log(top)), (long, np.log(end))))
    return sweep(noise(n, RNG), f, q, 'band') * np.sin(np.pi * np.linspace(0, 1, n) ** .8) ** 1.6 * 3


def clicks(long, start, end, freq=(1800, 5200), ring=.0035, even=.15):
    """Ratchet of a fishing reel: ticks that speed up or slow down."""
    out, at = np.zeros(size(long) + 900), 0.0
    while at < long:
        rate = start + (end - start) * at / long; m = size(.016)
        out[size(at):size(at) + m] += band(noise(m, RNG), *freq)[:m] * fade(m, ring) * RNG.uniform(.75, 1.1)
        at += (1 / rate) * RNG.uniform(1 - even, 1 + even)
    return out * 3


def choir(notes, long, attack=.08, release=.5, vowel=((700, 5, 13), (1150, 6, 10), (2700, 7, 7)), voices=6):
    """Many voices singing "aah": detuned saws pushed through the resonances of a throat."""
    n = size(long + release); out = np.zeros((n, 2)); t = clock(n)
    for f in notes:
        for v in range(voices):
            wobble = 1 + .0045 * np.sin(2 * np.pi * (4.6 + RNG.uniform(-.6, .6)) * t + RNG.uniform(0, 6)) * np.minimum(1, t / .5) + RNG.uniform(-.0065, .0065)
            pan = RNG.uniform(.2, .8); out += (saw(f * wobble, n, RNG.uniform()))[:, None] * [np.sqrt(1 - pan), np.sqrt(pan)]
    out += high(np.stack([noise(n, RNG), noise(n, RNG)], 1), 2500) * .35
    body = sum(10 ** (db / 20) * band(out, f * (1 - .5 / q), f * (1 + .5 / q)) for f, q, db in vowel) + low(out, 420) * .5
    return full(body * shape(n, (0, 0), (attack, 1), (long, .85), (long + release, 0))[:, None])


def cymbal(long, start=5200): n = size(long); return high(noise(n, RNG), start) * .7 + sum(tone(f, n, f % 1) for f in (3123., 4211., 5480., 6533., 7901., 9170.)) * .06


def crackle(long, density, a=900, b=9000):
    n = size(long); hits = (RNG.uniform(0, 1, n) < density / SR) * RNG.uniform(-1, 1, n)
    return band(np.convolve(hits, fade(size(.004), .0009))[:n], a, b) * 5


def thunder(long, cracks, weight):
    n = size(long); out = np.zeros(n)
    for at, loud in cracks:
        m = n - size(at); burst = noise(m, RNG) * (fade(m, .035) + .35 * fade(m, .16)) * loud
        out[size(at):] += high(burst, 420) + tone(glide(m, 150, 34, .05), m) * fade(m, .3) * 1.3 * loud
    grain = 1 + .7 * low(noise(n, RNG), 9, 1) * 14
    rumble = low(noise(n, RNG), 170) * grain * shape(n, (0, 0), (.04, 1), (long * .35, .6), (long, 0)) * weight
    return echo(drive(out * 1.5 + rumble * 3.4, 1.8), HALL, .22)


def riser(long, start, end, voices=5):
    n = size(long); k = np.linspace(0, 1, n); f = start * (end / start) ** k
    body = sum(saw(f * (1 + d), n, RNG.uniform()) for d in np.linspace(-.012, .012, voices)) / voices
    return sweep(body, 300 + 6200 * k ** 2, 1.4) * k ** 1.4 + band(noise(n, RNG), 1500, 9000) * k ** 2.4 * .5


def chord(notes, long, ring): n = size(long); return sum(saw(f * d, n, RNG.uniform()) for f in notes for d in (.995, 1, 1.006)) * fade(n, ring) / (len(notes) * 2)
def guitar(notes, long, ring=.9975, gain=9): n = size(long); x = sum(pluck(f, n, RNG, .5, ring) for f in notes); return low(peak(high(drive(x * .4, gain), 85), 2300, .9, 5), 4600)


def boom(long=1.4, top=95, bottom=27, ring=.42): n = size(long); return drive(tone(glide(n, top, bottom, .09), n) * fade(n, ring), 2.2)
def sparkle(notes, gap, ring=.16, long=.5): return layers(*[(i * gap, bell(f, size(long), GLASSY, ring) * .5) for i, f in enumerate(notes)])


def bubbles(long, count, low_, high_, ring=.03):
    """Air rising through something thick: each bubble is a short tone sliding upward."""
    parts = [(RNG.uniform(0, long), tone(np.linspace(f, f * RNG.uniform(1.3, 1.9), size(ring * 3)), size(ring * 3)) * fade(size(ring * 3), ring) * shape(size(ring * 3), (0, 0), (.004, 1)) * RNG.uniform(.3, 1)) for f in RNG.uniform(low_, high_, count)]
    return layers((0, np.zeros(size(long + ring * 4))), *parts)


EFFECTS = {
    # Froth Bros Unite
    'canOpen': lambda: echo(layers((0, click() * 1.4), (0, bell(2100, size(.2), PLATE, .03) * .5), (.05, smack(1200, 7000, .02) * 3), (.06, band(n_(.75), 3200, 12000) * shape(size(.75), (0, 0), (.02, 1), (.2, .5), (.75, 0)) * 1.6), (.15, crackle(.6, 260, 2500, 11000) * .3)), SMALL, .12),
    'gulp': lambda: echo(layers((0, tone(shape(size(.16), (0, 210), (.05, 130), (.16, 420)), size(.16)) * shape(size(.16), (0, 0), (.02, 1), (.09, .8), (.16, 0))), (.02, band(n_(.12), 300, 1400) * shape(size(.12), (0, 0), (.03, 1), (.12, 0)) * .7), (.1, bubbles(.08, 3, 500, 900, .012) * .5)), SMALL, .1),
    'pour': lambda: echo(layers((0, sweep(n_(2.0), shape(size(2.0), (0, 900), (.4, 1700), (2.0, 700)), .8) * shape(size(2.0), (0, 0), (.12, 1), (1.6, .85), (2.0, 0)) * 1.7), (0, bubbles(1.8, 70, 320, 1500, .02) * .9), (.05, band(n_(1.8), 3500, 11000) * shape(size(1.8), (0, 0), (.2, .5), (1.8, 0)) * .5)), SMALL, .16),
    'melt': lambda: echo(drive(layers((0, tone(glide(size(1.5), 330, 62, .55) * (1 + .05 * np.sin(clock(size(1.5)) * 41)), size(1.5)) * shape(size(1.5), (0, 0), (.08, .8), (1.1, .6), (1.5, 0)) * .7), (0, bubbles(1.45, 44, 130, 620, .035) * 1.1), (0, low(noise(size(1.5), RNG), 500) * shape(size(1.5), (0, 0), (.3, 1), (1.5, 0)) * 1.3)), 1.4), SMALL, .14),
    # blows
    'punch1': lambda: blow(190, 58, .07, 900, 3600, .024),
    'punch2': lambda: blow(165, 52, .08, 750, 3100, .027),
    'punch3': lambda: blow(210, 62, .065, 1100, 4200, .021),
    'kick1': lambda: blow(150, 46, .105, 520, 2500, .034, 2.6),
    'kick2': lambda: blow(135, 43, .115, 600, 2900, .031, 2.6),
    'heavy1': lambda: layers((0, blow(140, 38, .16, 420, 3000, .05, 3.4, .16)), (.012, echo(smack(1500, 6000, .05), SMALL, .2) * .6), (0, boom(.6, 80, 34, .15) * .5)),
    'heavy2': lambda: layers((0, blow(125, 34, .18, 350, 2600, .055, 3.6, .16)), (.016, echo(smack(1200, 5200, .06), SMALL, .2) * .6), (0, boom(.7, 74, 31, .17) * .5)),
    'thud': lambda: drive(layers((0, thump(110, 40, .04, .12, .5)), (0, thump(280, 95, .02, .05)), (0, band(n_(.25), 120, 800) * fade(size(.25), .05) * 3)), 1.8),
    'slap': lambda: echo(drive(layers((0, smack(700, 4200, .03) * 2.6), (.05, smack(500, 3000, .05) * 1.5), (0, thump(120, 44, .03, .1))), 2), SMALL, .2),
    'clang': lambda: echo(layers((0, click(.01)), (0, bell(392, size(.95), PLATE, .24) * .32), (0, bell(538, size(.7), PLATE, .13) * .2), (0, thump(170, 70, .03, .07) * .9)), SMALL, .2),
    'hook': lambda: layers((0, whoosh(.12, 1500, 6500, 5200) * .7), (.07, bell(1760, size(.6), GLASSY, .15) * .34), (.075, blow(170, 60, .05, 1200, 4600, .018))),
    'chime': lambda: echo(layers((0, sparkle([1174.7, 1480, 1760, 2349.3], .028, .3, .9) * .7), (0, blow(150, 55, .07, 600, 2600, .03) * .7)), HALL, .16),
    'zap': lambda: echo(drive(layers((0, crackle(.24, 900) * fade(size(.24), .09) * 1.3), (0, saw(glide(size(.24), 190, 76, .05), size(.24)) * fade(size(.24), .07) * .8 * np.sign(tone(47, size(.24)))), (0, click(.012)), (0, thump(140, 45, .03, .09))), 2.4), SMALL, .18),
    # air
    'swish': lambda: whoosh(.17, 500, 2600, 900),
    'swishBig': lambda: layers((0, whoosh(.3, 260, 1700, 420)), (0, whoosh(.3, 120, 420, 160) * .8)),
    'throw': lambda: whoosh(.42, 350, 1900, 700, .8) * (.62 + .38 * np.sin(2 * np.pi * 17 * clock(size(.42)))),
    'charge': lambda: layers((0, whoosh(.5, 180, 1400, 500)), (0, blow(110, 42, .07, 200, 900, .04) * .55), (.15, blow(105, 40, .07, 200, 900, .04) * .6), (.29, blow(115, 42, .08, 200, 900, .04) * .7)),
    'bike': lambda: layers((0, whoosh(.62, 260, 2300, 800, .9) * .9), (0, clicks(.55, 46, 30, (2600, 7200), .006) * .55), (0, low(n_(.6), 420) * fade(size(.6), .3) * .7)),
    'lift': lambda: layers((0, whoosh(.36, 220, 2100, 1100, .9, .75)), (.03, clicks(.2, 24, 34, (1500, 4200), .008) * .3), (.2, bell(620, size(.4), PLATE, .07) * .16)),
    'dash': lambda: layers((0, whoosh(.2, 200, 900, 300)), (0, low(n_(.09), 700) * fade(size(.09), .02) * 1.2)),
    'jump': lambda: layers((0, whoosh(.18, 350, 1500, 900, .8, .6) * .8), (0, low(n_(.06), 500) * fade(size(.06), .016))),
    'step': lambda: drive(layers((0, thump(120, 52, .02, .04, .2)), (0, low(n_(.08), 1500) * fade(size(.08), .016) * .9)), 1.5),
    'fall': lambda: echo(drive(layers((0, thump(105, 38, .035, .13, .5)), (0, thump(300, 110, .02, .05) * .9), (0, band(n_(.3), 200, 1500) * fade(size(.3), .05) * 4), (.07, thump(90, 42, .03, .07, .3) * .55)), 1.9), SMALL, .14),
    'grab': lambda: layers((0, band(n_(.09), 500, 3000) * fade(size(.09), .025) * 1.8), (.055, band(n_(.12), 350, 2400) * fade(size(.12), .034) * 2.2), (.05, thump(130, 60, .02, .05, .2) * .8)),
    'whip': lambda: echo(layers((0, whoosh(.2, 700, 5200, 7000, 1.2, .8)), (.17, high(n_(.05), 1800) * fade(size(.05), .006) * 1.5), (.17, thump(400, 120, .01, .02, .1) * .6)), SMALL, .2),
    'cast': lambda: layers((0, whoosh(.26, 600, 4600, 2400)), (.12, clicks(.42, 95, 52) * shape(size(.42) + 900, (0, .8), (.42, .25)) * .6)),
    'reel': lambda: clicks(.5, 46, 74) * shape(size(.5) + 900, (0, .7), (.35, 1), (.5, .3)),
    # guarding
    'block': lambda: echo(drive(layers((0, band(n_(.12), 250, 1500) * fade(size(.12), .026) * 2.4), (0, thump(240, 110, .02, .045, .2)), (0, click(.004) * .5)), 1.6), SMALL, .12),
    'glass': lambda: echo(layers((0, high(n_(.35), 3000) * fade(size(.35), .05) * .7), *[(RNG.uniform(0, .16) ** 1.3, bell(RNG.uniform(1900, 5400), size(.5), GLASSY, RNG.uniform(.05, .17)) * .15) for _ in range(16)]), HALL, .14),
    'rubble': lambda: layers(*[(RNG.uniform(0, .38), blow(RNG.uniform(200, 420), RNG.uniform(120, 200), .018, 900, 4200, .01, 1.5, 0)[:, 0] * RNG.uniform(.2, .7)) for _ in range(12)]),
    # sky and god
    'spark': lambda: layers((0, crackle(.42, 500) * np.linspace(.3, 1, size(.42)) * 1.1), (0, riser(.42, 170, 720) * .5)),
    'charge2': lambda: riser(.5, 130, 560) * .8,
    'thunder': lambda: thunder(1.5, [(0, 1), (.05, .55), (.11, .4)], .8),
    'thunderBig': lambda: thunder(2.7, [(0, 1.2), (.045, .9), (.1, .8), (.21, .45)], 1.25),
    'wave': lambda: echo(layers((0, whoosh(.62, 260, 2300, 700)), (0, choir([293.7, 440, 587.3], .4, .05, .25) * .7), (.03, sparkle([1174.7, 1760, 2349.3], .06, .2) * .3)), HALL, .16),
    'choir': lambda: echo(choir([146.8, 220, 293.7, 440, 587.3], .75, .05, .55), HALL, .28),
    'choirBig': lambda: echo(layers((0, choir([73.4, 146.8, 220, 293.7, 440, 587.3], 1.7, .12, .9)), (0, boom(1.8, 74, 36, .6) * .8)), HALL, .32),
    'rise': lambda: echo(layers((0, riser(.5, 220, 880) * .8), (0, choir([440, 659.3, 880], .4, .1, .3) * .5)), HALL, .16),
    'pillar': lambda: echo(layers((0, whoosh(.8, 400, 3800, 1800, .8, .35)), (0, chord([293.7, 440, 587.3, 880], .9, .3) * .7), (0, boom(.7, 90, 38, .2))), HALL, .2),
    # weight and water
    'quake': lambda: echo(drive(layers((0, boom(.8, 92, 32, .19)), (0, thump(330, 100, .025, .07)), (0, band(n_(.5), 150, 1100) * fade(size(.5), .09) * 4)), 2), SMALL, .12),
    'quakeBig': lambda: echo(drive(layers((0, boom(1.9, 105, 24, .5) * 1.3), (0, low(n_(1.4), 260) * fade(size(1.4), .3) * 2.4), (0, bell(196, size(1.3), PLATE, .3) * .28), (.09, bell(262, size(1), PLATE, .2) * .2), (.19, bell(311, size(.8), PLATE, .12) * .13), (0, smack(300, 4000, .07) * 4.5), (.004, thump(420, 130, .03, .09) * 1.4)), 2.6), HALL, .16),
    'splash': lambda: echo(layers((0, sweep(n_(1.2), glide(size(1.2), 5200, 700, .3), .8) * shape(size(1.2), (0, 0), (.02, 1), (.3, .55), (1.2, 0)) * 1.7), (.1, band(n_(.9), 1500, 7000) * fade(size(.9), .2) * .8), (0, boom(.6, 120, 45, .14) * .8), *[(RNG.uniform(.2, .8), tone(glide(size(.05), RNG.uniform(500, 900), RNG.uniform(1100, 1900), .02), size(.05)) * fade(size(.05), .012) * .16) for _ in range(16)]), HALL, .1),
    # powering up
    'gather': lambda: riser(.42, 90, 520) * 1.1,
    'powerMax': lambda: echo(layers((0, guitar([82.4, 123.5, 164.8, 247], 1.8) * .8), (0, boom(1.4, 110, 30, .4)), (0, smack(700, 5000, .08) * 1.4), (0, cymbal(1.2) * fade(size(1.2), .3) * .5)), HALL, .18),
    'powerBrady': lambda: echo(layers((0, choir([146.8, 220, 293.7, 370, 440, 587.3], 1.1, .03, .8)), (0, sparkle([1174.7, 1480, 1760, 2349.3, 2960], .05, .4, 1.2) * .4), (0, boom(1.4, 100, 34, .36)), (0, cymbal(1.5) * fade(size(1.5), .36) * .4)), HALL, .24),
    'powerJon': lambda: echo(layers((0, whoosh(1.0, 300, 4200, 500, .8, .3)), (0, chord([130.8, 196, 261.6, 392, 523.3], 1.5, .42) * .8), (.05, clicks(.5, 40, 110) * .4), (0, boom(1.3, 105, 32, .34)), (.05, band(n_(.9), 1200, 7000) * fade(size(.9), .22) * .5)), HALL, .18),
    'fade': lambda: sweep(chord([220, 330], .5, .3), glide(size(.5), 3200, 200, .12)) * .9 + tone(glide(size(.5), 520, 130, .16), size(.5)) * fade(size(.5), .15) * .35,
    # referee and menus
    'cutIn': lambda: echo(layers((0, boom(1.3, 120, 30, .36) * 1.1), (0, smack(800, 6000, .07) * 1.5), (0, bell(1320, size(1.2), PLATE, .34) * .16), (.02, whoosh(.55, 900, 7500, 3000, .9, .3) * .7), (0, cymbal(1.4) * fade(size(1.4), .4) * .5)), HALL, .2),
    'gong': lambda: echo(layers((0, bell(110, size(2.4), [(1, 1, 1), (1.52, .8, .8), (2.03, .9, .7), (2.71, .7, .55), (3.4, .6, .45), (4.3, .5, .35), (5.6, .35, .25), (7.1, .25, .16)], .75) * .3), (0, cymbal(1.3, 3000) * fade(size(1.3), .24) * .28), (0, thump(130, 55, .04, .16, .6) * .7)), HALL, .16),
    'ko': lambda: echo(drive(layers((0, boom(2.2, 130, 24, .6)), (0, smack(300, 5200, .1, .6) * 5), (.003, thump(460, 120, .035, .12) * 1.5), (.02, bell(147, size(2), PLATE, .5) * .3), (0, cymbal(2, 2600) * fade(size(2), .5) * .7)), 2), HALL, .3),
    'bigHit': lambda: echo(drive(layers((0, boom(1.8, 125, 26, .5) * 1.2), (0, smack(500, 5200, .09, .5) * 1.8), (0, guitar([82.4, 123.5, 164.8], 1.9) * .6), (0, cymbal(1.7) * fade(size(1.7), .45) * .6)), 1.7), HALL, .22),
    'versus': lambda: echo(layers((0, whoosh(.32, 200, 3000, 6000, .9, .9) * 1.1), (.27, drive(layers((0, boom(1.6, 125, 27, .45)), (0, bell(294, size(1.4), PLATE, .36) * .4), (0, smack(300, 5600, .08, .5) * 4), (.003, thump(440, 130, .03, .1) * 1.3), (0, cymbal(1.5) * fade(size(1.5), .4) * .6)), 1.8))), HALL, .2),
    'move': lambda: layers((0, band(n_(.03), 1500, 5000) * fade(size(.03), .005) * 1.3), (0, tone(880, size(.05)) * fade(size(.05), .011) * .45)),
    'ok': lambda: echo(layers((0, blow(260, 95, .04, 900, 4200, .014) * .7), (0, sparkle([659.3, 987.8], .045, .1, .3) * .8)), SMALL, .15),
    'back': lambda: layers((0, tone(glide(size(.12), 620, 300, .04), size(.12)) * fade(size(.12), .035) * .7), (0, click(.004) * .4)),
    'lock': lambda: echo(layers((0, blow(170, 48, .1, 500, 3600, .03) * .9), (0, bell(784, size(.7), PLATE, .16) * .16), (.02, sparkle([784, 1174.7, 1568], .03, .16) * .5)), SMALL, .2),
    'drop': lambda: sparkle([2093, 1760, 1568, 1318.5, 1046.5], .06, .14) * .8,
    'pickup': lambda: layers((0, sparkle([784, 1046.5, 1318.5, 1568, 2093], .045, .16)), (0, whoosh(.25, 600, 3600, 5200, .9, .7) * .35)),
    'tick': lambda: layers((0, tone(1240, size(.07)) * fade(size(.07), .012)), (0, click(.003) * .6)),
}
# How loud each one feels (dB), so that a footstep is never as loud as thunder.
LOUD = {
    'canOpen': -14, 'gulp': -13, 'pour': -15, 'melt': -13,
    'punch1': -13, 'punch2': -13, 'punch3': -13, 'kick1': -12, 'kick2': -12, 'heavy1': -9.5, 'heavy2': -9.5, 'thud': -16, 'slap': -11, 'clang': -13, 'hook': -13, 'chime': -14, 'zap': -12,
    'swish': -23, 'swishBig': -19, 'throw': -19, 'charge': -17, 'bike': -17, 'lift': -18, 'dash': -22, 'jump': -25, 'step': -25, 'fall': -14, 'grab': -18, 'whip': -16, 'cast': -18, 'reel': -20,
    'block': -15, 'glass': -13, 'rubble': -20, 'spark': -18, 'charge2': -21, 'thunder': -11, 'thunderBig': -7.5, 'wave': -15, 'choir': -15, 'choirBig': -13, 'rise': -16, 'pillar': -14,
    'quake': -13, 'quakeBig': -8, 'splash': -11, 'gather': -17, 'powerMax': -10, 'powerBrady': -11, 'powerJon': -11, 'fade': -19, 'cutIn': -10, 'gong': -14, 'ko': -7, 'bigHit': -9, 'versus': -9,
    'move': -24, 'ok': -18, 'back': -22, 'lock': -14, 'drop': -21, 'pickup': -17, 'tick': -20,
}


def make(name):
    global RNG
    RNG = np.random.default_rng(sum(map(ord, name)) * 7919)   # the same every time, whatever is made before it
    x = peak(high(EFFECTS[name](), 36), 46, .6, -8)          # small speakers cannot play it, and it eats up headroom
    x = x * 10 ** ((LOUD[name] - heard(x)) / 20)
    return limit(x if x.ndim > 1 else np.stack([x, x], 1), .95)
