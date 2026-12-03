// Test w prawdziwej przeglądarce (Chrome bez okna + DevTools Protocol).
// node tools/cdp.mjs <skrypt.mjs> [katalogNaZrzuty]
// skrypt eksportuje default async ({ ev, shot, wait, log }) => {...}
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9341;
const script = path.resolve(process.argv[2]);
const outDir = process.argv[3] || '.';
fs.mkdirSync(outDir, { recursive: true });
const prof = path.resolve(outDir, 'chrome-prof-' + Date.now());

const ch = spawn(CHROME, ['--headless=new', '--mute-audio', `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, '--window-size=1280,720', '--autoplay-policy=no-user-gesture-required', '--no-first-run', '--no-default-browser-check', '--enable-unsafe-swiftshader', '--use-angle=d3d11', '--ignore-gpu-blocklist', 'about:blank'], { stdio: 'ignore' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 120; i++) {
  try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); target = l.find((t) => t.type === 'page'); if (target) break; } catch { }
  await wait(250);
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const pending = new Map(); const logs = [];
ws.addEventListener('message', (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
  if (d.method === 'Runtime.consoleAPICalled') logs.push(d.params.type + ': ' + d.params.args.map((a) => a.value ?? a.description).join(' '));
  if (d.method === 'Runtime.exceptionThrown') logs.push('EXC: ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text));
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Runtime.enable'); await send('Page.enable');
const ev = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
  return r.result?.result?.value;
};
const shot = async (name) => { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); fs.writeFileSync(path.join(outDir, name + '.jpg'), Buffer.from(r.result.data, 'base64')); };
const log = (...a) => console.log(...a);
try {
  const mod = await import(pathToFileURL(script).href);
  await mod.default({ ev, shot, wait, log, send, nav: async (u) => { await send('Page.navigate', { url: u }); await wait(2500); } });
} catch (e) { console.log('BŁĄD TESTU:', e.message); }
if (logs.length) console.log('--- konsola ---\n' + logs.slice(-40).join('\n'));
ws.close(); ch.kill(); setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true }); } catch {} }, 1500);
setTimeout(() => process.exit(0), 2000);
