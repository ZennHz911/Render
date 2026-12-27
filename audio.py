"""Synthesized Mediterranean curiosity music bed + SFX for Eratosthenes short (41.10 s)."""
import numpy as np, wave

SR = 48000
DUR = 1233 / 30.0
N = int(DUR * SR)
rng = np.random.default_rng(240)

def env(n, a=0.006, r=0.25):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)

def lp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** 4)
    return np.fft.irfft(X, len(x)).astype(np.float32)

def hp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 - 1 / (1 + (f / cutoff) ** 4)
    return np.fft.irfft(X, len(x)).astype(np.float32)

def place(buf, sig, t0, gain=1.0):
    i = int(t0 * SR); j = min(N, i + len(sig))
    if i < N and j > i:
        buf[i:j] += sig[: j - i] * gain

midi = lambda m: 440.0 * 2 ** ((m - 69) / 12.0)

# ---------------- music (D Hijaz / warm desert curiosity) ----------------
music = np.zeros(N, np.float32)
BPM = 96
beat = 60.0 / BPM
# Warm ancient-Mediterranean progression: Dm - Eb - Dm - A
prog = [
    (50, [50, 53, 57]),
    (51, [51, 55, 58]),
    (50, [50, 53, 57]),
    (45, [45, 49, 52]),
]

def oud_pluck(f, dur=0.45, bright=0.55):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum((bright ** k) * np.sin(2 * np.pi * f * (k + 1) * t) / (k + 1) for k in range(6))
    return (s * env(n, 0.004, dur * 0.36)).astype(np.float32)

def pad(fs, dur):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for f in fs:
        ph = 2 * np.pi * f * t + 0.003 * np.sin(2 * np.pi * 4.5 * t)
        s += sum(np.sin((k + 1) * ph) / (k + 1) ** 1.6 for k in range(5))
    a = np.minimum(1, t / 0.25) * np.minimum(1, (dur - t) / 0.35).clip(0)
    return lp_fast((s * a).astype(np.float32), 1400) / len(fs)

def hand_drum(kind):
    if kind == "dum":
        n = int(0.32 * SR); t = np.arange(n) / SR; f = 68 + 80 * np.exp(-t * 28)
        return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 10)).astype(np.float32)
    n = int(0.14 * SR); t = np.arange(n) / SR
    s = rng.standard_normal(n) * np.exp(-t * 34) * 0.55 + np.sin(2 * np.pi * 320 * t) * np.exp(-t * 24) * 0.35
    return hp_fast(s.astype(np.float32), 380)

MUSIC_PAUSE = 28.65  # brief drop right before "Artinya, permukaan Bumi pasti melengkung"
bar = 0; tt = 0.0
while tt < DUR:
    root, ch = prog[bar % 4]
    if tt < MUSIC_PAUSE - 0.1 or tt >= 31.1:
        place(music, pad([midi(m) for m in ch], beat * 4 * 0.96), tt, 0.11)
        for b in range(4):
            tb = tt + b * beat
            if tb >= DUR: break
            if tb >= MUSIC_PAUSE - 0.08 and tb < 31.1: continue
            place(music, hand_drum("dum" if b in (0, 2) else "tek"), tb, 0.42 if b == 0 else 0.25)
            place(music, oud_pluck(midi(root - 12), 0.45, 0.45), tb, 0.34)
            place(music, oud_pluck(midi(ch[(b + bar) % 3] + 12), 0.32, 0.62), tb + beat * 0.5, 0.15)
    bar += 1; tt += beat * 4

# Subtle fade out at end
fade_n = int(0.7 * SR)
music[-fade_n:] *= np.linspace(1.0, 0.0, fade_n)

# ---------------- sfx cues ----------------
sfx = np.zeros(N, np.float32)
def noise(d): return rng.standard_normal(int(d * SR)).astype(np.float32)
def whoosh(d=0.5):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 1500) * np.sin(np.pi * t / d) ** 2 * 0.65).astype(np.float32)
def thunk(f0=95, d=0.32):
    n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f0 * t * (1 + 0.7 * np.exp(-t * 36))) * np.exp(-t * 14) + lp_fast(noise(d), 1100) * np.exp(-t * 28) * 0.55).astype(np.float32)
def ting(f0=1760, d=1.0):
    n = int(d * SR); t = np.arange(n) / SR
    return (sum(np.sin(2 * np.pi * f0 * m * t) * np.exp(-t * k) for m, k in [(1, 3.8), (1.5, 5.5), (2, 7.5)]) * 0.35).astype(np.float32)
def swell_reveal(d=1.6):
    n = int(d * SR); t = np.arange(n) / SR
    low = np.sin(2 * np.pi * 73.4 * t) * np.sin(np.pi * t / d) * 0.6
    shimmer = sum(np.sin(2 * np.pi * f * t) for f in (293.7, 440, 587.3)) * np.sin(np.pi * t / d) ** 1.5 * 0.22
    return lp_fast((low + shimmer).astype(np.float32), 1800)
def chime_cta():
    out = np.zeros(int(1.4 * SR), np.float32)
    for idx, f in enumerate((587.33, 739.99, 880.0, 1174.66)):
        sig = ting(f, 0.75)
        i = int(idx * 0.09 * SR); j = min(len(out), i + len(sig))
        out[i:j] += sig[: j - i] * 0.55
    return out

F = lambda f: f / 30.0
place(sfx, whoosh(0.6), F(24), 0.45)        # hook camera pull-back
place(sfx, whoosh(0.5), F(252), 0.38)       # messenger arrives
place(sfx, whoosh(0.55), F(408), 0.55)      # cut to Syene well
place(sfx, ting(1318, 1.1), F(485), 0.48)   # sunbeam hits well bottom
place(sfx, thunk(92, 0.36), F(676), 0.95)   # Eratosthenes stamps stick into ground
place(sfx, whoosh(0.45), F(766), 0.42)      # cut to shadow angle
place(sfx, ting(2093, 1.0), F(800), 0.65)   # 7° angle badge pops
place(sfx, whoosh(0.6), F(863), 0.65)       # cut to curved Earth globe
place(sfx, swell_reveal(1.7), F(868), 0.72) # "Bumi pasti melengkung" reveal
place(sfx, ting(1568, 1.1), F(995), 0.62)   # ~40.000 km badge pops
place(sfx, whoosh(0.45), F(1158), 0.5)      # cut to CTA card
place(sfx, chime_cta(), F(1162), 0.72)      # Subscribe Zen Fakta Menarik chime

def save(name, x):
    x = x / max(1.0, float(np.abs(x).max()))
    with wave.open(name, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())

save("music.wav", music)
save("sfx.wav", sfx)
print("stems ok:", DUR, "s,", N, "samples")
