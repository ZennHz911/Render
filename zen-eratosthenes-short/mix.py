#!/usr/bin/env python3
"""python3 mix.py voice.mp3|none music.wav sfx.wav  -> mix_raw.wav
With a voice: music at -6 dB of the voice (gated RMS), SFX at most that. Voice is not altered."""
import sys, subprocess, wave
import numpy as np
SR = 48000
def load(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)
def gated(x):
    n = int(0.4 * SR); r = np.array([np.sqrt(np.mean(x[i:i+n]**2)) for i in range(0, max(1, len(x)-n+1), n//4)])
    r = r[r > max(1e-4, r.max() * 0.1)]
    return float(np.sqrt(np.mean(r**2))) if len(r) else 0.0
voice_path, mp, sp = sys.argv[1:4]
music, sfx = load(mp), load(sp)
if voice_path == "none":
    mix = music * 0.9 + sfx * 0.6
else:
    v = load(voice_path); N = max(len(v), 1)
    fit = lambda x: np.pad(x, (0, max(0, N - len(x))))[:N]
    music, sfx = fit(music), fit(sfx); target = gated(v) * 0.5
    music *= target / max(gated(music), 1e-9)
    sfx *= target / max(gated(sfx), 1e-9)
    sfx *= min(1.0, 0.7 * np.abs(v).max() / max(np.abs(sfx).max(), 1e-9))
    print(f"music {20*np.log10(gated(music)/gated(v)):.1f} dB, sfx {20*np.log10(max(gated(sfx),1e-9)/gated(v)):.1f} dB vs voice")
    mix = v + music + sfx
mix *= min(1.0, 0.89 / max(np.abs(mix).max(), 1e-9))
with wave.open("mix_raw.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
