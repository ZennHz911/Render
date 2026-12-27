// usage (inside a project): node charsheet.mjs out.jpg  -> every outfit in OUTFITS
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.resolve('web');
const srv = http.createServer((q, s) => { if (q.url === '/') { s.writeHead(200, { 'Content-Type': 'text/html' }); return s.end('<canvas id=c></canvas>'); }
  const p = path.join(root, q.url); if (!fs.existsSync(p)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': 'text/javascript' }); fs.createReadStream(p).pipe(s); }).listen(0);
await new Promise(r => srv.on('listening', r));
const b = await chromium.launch(); const pg = await b.newPage();
await pg.goto(`http://localhost:${srv.address().port}/`);
const d = await pg.evaluate(async () => {
  const T = await import('/toon.js'), names = Object.keys(T.OUTFITS), ex = ['stern', 'neutral', 'smile', 'grin', 'shock', 'nervous', 'laugh', 'smile'];
  const c = document.getElementById('c'); c.width = 1600; c.height = 1100; const g = c.getContext('2d'); g.fillStyle = '#c3daf2'; g.fillRect(0, 0, c.width, c.height);
  names.forEach((n, i) => { g.save(); g.translate((i % 4) * 400 + 20, Math.floor(i / 4) * 550); g.scale(0.6, 0.55);
    T.romanFront(new T.Pen(g), n, { expr: ex[i % 8], seed: i + 3 }); g.restore(); g.fillStyle = '#241726'; g.font = 'bold 26px sans-serif'; g.fillText(n, (i % 4) * 400 + 20, Math.floor(i / 4) * 550 + 30); });
  return c.toDataURL('image/jpeg', 0.9);
});
fs.writeFileSync(process.argv[2] || 'karakter.jpg', Buffer.from(d.split(',')[1], 'base64')); await b.close(); srv.close();
