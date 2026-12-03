// Gra online w przeglądarce: strona = gospodarz, drugi gracz = klient WebSocket w Node.
import { setup, apply, status } from '../src/engine/rules.js';
import { klasycznyDeck } from '../src/engine/deck.js';

export default async ({ ev, shot, wait, log, send }) => {
  await send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:8850/?t=' + Date.now() });
  await wait(1500);
  await ev(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem('szachy-imie', 'Bartek'); window.__gra.M.ustaw('dzwiek', 0); window.__gra.onlineEkran(); document.querySelector('.karta select').value = 'klasyczny'; document.querySelector('.karta select').dispatchEvent(new Event('change'));`);
  await wait(1200);
  log('status:', await ev(`document.querySelector('.online-status').textContent`));
  await ev(`[...document.querySelectorAll('.przelacznik')][1].querySelectorAll('button')[0].click()`); // kolor: Białe
  await ev(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('Utwórz pokój')).click()`);
  await wait(800);
  const kod = await ev(`document.querySelector('.kod-pokoju')?.textContent`);
  log('kod pokoju:', kod);
  await shot('30-online-pokoj');

  // drugi gracz
  const ws = new WebSocket('ws://localhost:8850/ws');
  const wiad = [];
  ws.onmessage = (e) => wiad.push(JSON.parse(e.data));
  await new Promise((r) => (ws.onopen = r));
  const czekaj = async (t) => { for (let i = 0; i < 60; i++) { const k = wiad.findIndex((m) => m.t === t); if (k >= 0) return wiad.splice(k, 1)[0]; await wait(100); } throw new Error('brak ' + t); };
  ws.send(JSON.stringify({ t: 'dolacz', kod, nazwa: 'Znajomy', deck: klasycznyDeck(2) }));
  const start = await czekaj('start');
  log('gość gra kolorem', start.kolor);
  await wait(1200);
  log('tytuł:', await ev(`document.querySelector('.gora h2').textContent`), '| przeciwnik:', await ev(`document.querySelectorAll('.karta.gracz b')[0].textContent`));

  const klik = async (pole) => ev(`(() => { const g = document.querySelector('.klik'); const r = g.getBoundingClientRect(); const P = r.width / 8; const flip = window.__gra.gra().flip; let x = '${pole}'.charCodeAt(0) - 97, y = +'${pole}'[1] - 1; const kol = flip ? 7 - x : x, rz = flip ? y : 7 - y; g.dispatchEvent(new MouseEvent('click', { clientX: r.left + kol * P + P / 2, clientY: r.top + rz * P + P / 2, bubbles: true })); })()`);
  let s = setup(start.deckW, start.deckB, start.seed);
  await klik('e2'); await wait(200); await klik('e4'); await wait(800);
  const r1 = await czekaj('ruch');
  log('serwer przekazał ruch gospodarza:', r1.m.f, '→', r1.m.t);
  s = apply(s, r1.m).s;
  const odp = status(s).moves.find((m) => m.f === 52 && m.t === 36); // e7→e5
  ws.send(JSON.stringify({ t: 'ruch', m: odp, ply: s.ply }));
  s = apply(s, odp).s;
  await wait(1200);
  log('ply na stronie po odpowiedzi:', await ev(`window.__gra.gra().s.ply`), '| tura:', await ev(`document.querySelector('.tura').textContent`));
  await shot('31-online-partia');

  // odświeżenie strony w trakcie partii
  await send('Page.reload', {});
  await wait(2500);
  log('po odświeżeniu – ply:', await ev(`window.__gra.gra()?.s.ply`), '| online:', await ev(`!!window.__gra.gra()?.online`));
  await klik('g1'); await wait(300); log('zaznaczone:', await ev(`window.__gra.gra().wybrane`), 'blokada:', await ev(`window.__gra.gra().blokada`), 'tura gry:', await ev(`window.__gra.gra().s.turn`), 'ty:', await ev(`window.__gra.gra().ty`), 'ruchy:', await ev(`window.__gra.gra().moves.length`)); await klik('f3'); await wait(800); log('ply po kliknięciu:', await ev(`window.__gra.gra().s.ply`), 'stan sieci:', await ev(`window.__gra.siec.stan`));
  const r2 = await czekaj('ruch');
  log('ruch po odświeżeniu dotarł:', r2.m.f, '→', r2.m.t);

  // gość się poddaje
  ws.send(JSON.stringify({ t: 'poddaj' }));
  await wait(2000);
  log('okno końca:', await ev(`document.querySelector('#modal h2')?.textContent`), '|', await ev(`document.querySelector('#modal p')?.textContent`));
  await shot('32-online-wygrana');
  ws.close();
};
