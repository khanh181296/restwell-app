"""Sleep sounds for Restwell, synthesized from scratch (no samples), as seamless 30 second loops.
Usage: python3 tools/sound/sleep.py <outDir> [name ...]   then convert each .wav to .m4a with afconvert.
"""
import math, random, struct, wave, sys, os

SR = 22050
SECONDS = 30
FADE = int(1.5 * SR)
OUT = sys.argv[1]


def loop(buf):
    """Cross-fades the extra tail into the head so the sound repeats without a seam"""
    n = len(buf) - FADE
    out = buf[:n]
    for i in range(FADE):
        t = i / FADE
        out[i] = out[i] * math.sqrt(t) + buf[n + i] * math.sqrt(1 - t)
    return out


def length():
    return SECONDS * SR + FADE


def white(seed):
    rnd = random.Random(seed)
    return [rnd.uniform(-1, 1) for _ in range(length())]


def lowpass(buf, k):
    out = []; y = 0.0
    for x in buf:
        y += k * (x - y); out.append(y)
    return out


def highpass(buf, k):
    out = []; y = 0.0; prev = 0.0
    for x in buf:
        y = k * (y + x - prev); prev = x; out.append(y)
    return out


def pink(seed):
    """Paul Kellet's economy pink noise filter"""
    b0 = b1 = b2 = 0.0; out = []
    for x in white(seed):
        b0 = 0.99765 * b0 + x * 0.0990460
        b1 = 0.96300 * b1 + x * 0.2965164
        b2 = 0.57000 * b2 + x * 1.0526913
        out.append(b0 + b1 + b2 + x * 0.1848)
    return out


def brown(seed):
    out = []; y = 0.0
    for x in white(seed):
        y = (y + 0.02 * x) / 1.02; out.append(y)
    return out


def mix(*parts):
    return [sum(p[i] * g for p, g in parts) for i in range(length())]


def rain():
    bed = lowpass(pink(1), 0.35)
    rnd = random.Random(2); drops = [0.0] * length()
    for _ in range(SECONDS * 60):
        at = rnd.randrange(length() - 400); amp = rnd.uniform(0.2, 1.0); f = rnd.uniform(1800, 4200)
        for i in range(300):
            drops[at + i] += amp * math.sin(2 * math.pi * f * i / SR) * math.exp(-i / 40)
    return mix((bed, 1.0), (highpass(drops, 0.9), 0.25))


def ocean():
    base = lowpass(brown(3), 0.6); hiss = lowpass(pink(4), 0.2)
    out = []
    for i in range(length()):
        t = i / SR
        # four waves per loop so the swell lines up with the seam
        swell = 0.5 - 0.5 * math.cos(2 * math.pi * t * 4 / SECONDS)
        out.append(base[i] * (0.35 + 0.65 * swell) + hiss[i] * 0.6 * swell ** 3)
    return out


def white_noise():
    return lowpass(white(5), 0.5)


def brown_noise():
    return brown(6)


def fan():
    air = lowpass(pink(7), 0.25)
    return [air[i] + 0.04 * math.sin(2 * math.pi * 100 * i / SR) for i in range(length())]


def bell(freq, dur=2.6):
    n = int(dur * SR); out = [0.0] * n
    for ratio, amp, dk in ((1, 1.0, 1.6), (2.0, 0.25, 3.5), (3.01, 0.08, 6)):
        w = 2 * math.pi * freq * ratio / SR
        for i in range(n): out[i] += amp * math.sin(w * i) * math.exp(-dk * i / SR)
    for i in range(min(60, n)): out[i] *= i / 60
    return out


def lullaby():
    """A slow original music-box tune over a soft pad, 8 bars of 3/4 at 50 bpm"""
    out = [0.0] * length()
    beat = SECONDS / 24
    def midi(n): return 440.0 * 2 ** ((n - 69) / 12)
    tune = [76, 79, 81, 79, 76, 74, 72, 74, 76, 74, 72, 69, 72, 74, 76, 79, 76, 74, 72, 74, 72, 67, 69, 72]
    for k, m in enumerate(tune):
        b = bell(midi(m)); at = int(k * beat * SR)
        for i, s in enumerate(b): out[(at + i) % (SECONDS * SR)] += s * 0.5
    chords = [(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59)]
    for c, notes in enumerate(chords):
        start = int(c * 6 * beat * SR); n = int(6 * beat * SR)
        for m in notes:
            w = 2 * math.pi * midi(m) / SR
            for i in range(n):
                env = min(1, i / (0.8 * SR)) * min(1, (n - i) / (0.8 * SR))
                out[(start + i) % (SECONDS * SR)] += 0.08 * env * math.sin(w * i)
    # the tune wraps around the loop length itself, so no cross-fade is needed
    return out[: SECONDS * SR] + [0.0] * FADE


def finish(buf, name, peak=0.6):
    looped = loop(buf) if name != 'lullaby' else buf[: SECONDS * SR]
    m = max(1e-9, max(abs(s) for s in looped))
    path = os.path.join(OUT, f'sleep-{name}.wav')
    with wave.open(path, 'w') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b''.join(struct.pack('<h', int(s / m * peak * 32767)) for s in looped))
    print('wrote', name)


jobs = dict(rain=rain, ocean=ocean, white=white_noise, brown=brown_noise, fan=fan, lullaby=lullaby)
for name in sys.argv[2:] or list(jobs): finish(jobs[name](), name)
