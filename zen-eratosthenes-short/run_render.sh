#!/usr/bin/env bash
# One-command render pipeline for GitHub Codespaces / Linux (Node 22+, Python 3, numpy, ffmpeg, Playwright Chromium).
set -e
cd "$(dirname "$0")"

echo "1) Memastikan Node type-stripping & web/toon.js..."
if [ ! -f web/toonbase.js ]; then
  if node -e "const m=require('node:module'); if(!m.stripTypeScriptTypes) process.exit(1)" 2>/dev/null; then
    node -e "const m=require('node:module'),fs=require('fs');fs.writeFileSync('web/toonbase.js',m.stripTypeScriptTypes(fs.readFileSync('vendor/toon.ts.txt','utf8'),{mode:'transform'}))"
  else
    echo "Node >= 22.6 dibutuhkan untuk stripTypeScriptTypes. Saat ini: $(node -v)"
    echo "Di Codespaces, jalankan: nvm install 22 && nvm use 22"
    exit 1
  fi
fi
cat web/toonbase.js web/roman.js > web/toon.js

echo "2) Memeriksa Playwright & Chromium..."
if [ ! -e node_modules/playwright ]; then
  npm install --no-save playwright
fi
npx playwright install chromium

echo "3) Menyiapkan timing (opsional) & audio stems..."
mkdir -p work stills frames out
python3 timing.py voice.wav script.txt --out work || true
python3 audio.py
python3 mix.py voice.wav music.wav sfx.wav

echo "4) Merender frame 0..1232 (1080x1920 @ 30fps)..."
node render.mjs 0 1232 frames

echo "5) Menggabungkan video + audio -> MP4..."
bash finish.sh "Zen-Eratosthenes-Short"

echo "SELESAI! File video ada di: out/Zen-Eratosthenes-Short.mp4"
