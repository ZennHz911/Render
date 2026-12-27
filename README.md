# Zen Fakta Menarik — Eratosthenes: Mengukur Bumi Cuma Pakai Tongkat

Paket proyek video vertikal **1080×1920 (30 fps, ~41,1 detik, 1.233 frame)** lengkap dengan voiceover Bahasa Indonesia (`voice.wav`), naskah (`script.txt`), scene 3D Mesir Kuno (Alexandria, Sumur Syene, dan Bumi melengkung 3D), serta musik latar dan SFX sintetis.

## Struktur File
- `voice.wav` — Voiceover Bahasa Indonesia (41,1 detik, sudah termasuk CTA *"Jangan lupa Subscribe Zen Fakta Menarik."*)
- `script.txt` — Naskah narasi lengkap
- `web/main.js` — Scene 3D Alexandria, Sumur Syene, tongkat gnomon, bayangan 7°, dan globe Bumi melengkung
- `web/story.js` — Rencana 9 shot kamera, pencahayaan, dan animasi yang sudah disinkronkan dengan `voice.wav`
- `web/roman.js` — Desain karakter 2D (Eratosthenes, kurir Syene, warga Mesir) + lencana `7°`, `~40.000 KM`, dan `SUBSCRIBE ZEN FAKTA MENARIK`
- `audio.py` & `mix.py` — Generator musik & SFX serta mixer audio (−6 dB di bawah suara)
- `render.mjs` & `finish.sh` — Renderer Chromium WebGL & encoder H.264 MP4 + loudness `-14 LUFS`
- `run_render.sh` — Skrip satu perintah untuk build & render penuh di GitHub Codespaces
- `.devcontainer/devcontainer.json` — Konfigurasi otomatis Codespaces (Node 22 + Python 3.11 + ffmpeg + numpy)

## Langkah Unzip, Push, dan Render di GitHub Codespaces

### 1. Upload & Unzip di Codespace
Upload file `zen-eratosthenes-short.zip` ke terminal/workspace Codespace (bisa drag-and-drop ke panel Explorer kiri di VS Code Codespaces), lalu jalankan:

```bash
unzip zen-eratosthenes-short.zip -d zen-eratosthenes-short
cd zen-eratosthenes-short
chmod +x run_render.sh finish.sh setup.sh
```

### 2. Push ke Repository GitHub
Jika belum terhubung ke repo, atau ingin menyimpan source project ke GitHub:

```bash
git add .
git commit -m "Add Zen Eratosthenes animated short project"
git push origin main
```

### 3. Pastikan Environment Siap (Node 22, ffmpeg, numpy)
Jika tidak memakai `.devcontainer`, jalankan sekali:

```bash
sudo apt-get update && sudo apt-get install -y ffmpeg
pip3 install numpy
nvm install 22 && nvm use 22
```

### 4. Render Video Penuh
```bash
bash run_render.sh
```

Hasil video siap upload ada di:
```
out/Zen-Eratosthenes-Short.mp4
```

Klik kanan file tersebut di Explorer Codespaces → **Download**.
