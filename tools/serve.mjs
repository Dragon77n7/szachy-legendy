// Serwer gry: pliki + gra online (WebSocket /ws).  node tools/serve.mjs [port]   (na Render: zmienna PORT)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { podlaczOnline } from '../serwer/online.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = +process.env.PORT || +process.argv[2] || 8850;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.bin': 'application/octet-stream' };
const server = http.createServer((req, res) => {
  let url;
  try { url = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400); return res.end(); }
  if (url === '/health') { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('ok'); }
  if (/(^|\/)\./.test(url) || /^\/(serwer|node_modules)\//.test(url)) { res.writeHead(404); return res.end('404'); }
  const file = path.join(root, url === '/' ? 'index.html' : url);
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});
podlaczOnline(server);
// port zajęty: jeśli to już działający serwer tej gry (np. drugie okno start.bat) - wszystko w porządku, bez błędu
server.on('error', (e) => {
  if (e.code !== 'EADDRINUSE') { console.error('Błąd serwera:', e.message); process.exit(1); }
  http.get(`http://localhost:${port}/index.html`, (r) => {
    let body = ''; r.on('data', (d) => (body += d));
    r.on('end', () => {
      if (body.includes('Szachy: Legendy Planszy')) {
        console.log(`  Serwer gry juz dziala (port ${port}) - gra korzysta z niego, wszystko w porzadku.`);
        console.log('  To okno mozesz zamknac.');
      } else {
        console.log(`  Port ${port} jest zajety przez inny program. Zamknij go albo uruchom gre na innym porcie:`);
        console.log('  node tools/serve.mjs 8851   (i otworz http://localhost:8851/)');
      }
      process.exit(0);
    });
  }).on('error', () => { console.log(`  Port ${port} jest zajety przez inny program.`); process.exit(0); });
});
server.listen(port, () => console.log(`  Serwer gry dziala: http://localhost:${port}/  (nie zamykaj tego okna)`));
