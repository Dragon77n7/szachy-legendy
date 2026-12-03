// Gra online: pokoje dla 2 graczy przez WebSocket (/ws), bez zewnętrznych bibliotek.
// Serwer jest sędzią – każdy ruch sprawdza własnym silnikiem gry (rules.js), więc klient nie może oszukać.
import crypto from 'node:crypto';
import { setup, apply, status, positionKey } from '../src/engine/rules.js';
import { waliduj } from '../src/engine/deck.js';
import { D } from '../src/engine/pieces.js';

const MAX_MSG = 32 * 1024;
const MAX_POKOI = 500;
const CZAS_ROZLACZENIA = 120 * 1000; // po tylu ms rozłączenia w trakcie partii przeciwnik wygrywa
const KODY = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const pokoje = new Map();

const sameX = (a, b) => JSON.stringify(a || null) === JSON.stringify(b || null);
const takiSam = (a, b) => a.f === b.f && a.t === b.t && a.k === b.k && (a.ab || '') === (b.ab || '') && (a.tg ?? -1) === (b.tg ?? -1) && (a.tg2 ?? -1) === (b.tg2 ?? -1) && (a.pr || '') === (b.pr || '') && sameX(a.x, b.x);

function nowyKod() {
  for (;;) {
    let k = '';
    for (let i = 0; i < 5; i++) k += KODY[crypto.randomInt(KODY.length)];
    if (!pokoje.has(k)) return k;
  }
}
const imie = (x) => String(x || '').replace(/[<>]/g, '').trim().slice(0, 20) || 'Gracz';

function sprawdzDeck(deck, budzet, rzedy) {
  if (!deck || typeof deck !== 'object' || ![2, 3].includes(deck.rows) || !Array.isArray(deck.cells) || deck.cells.length !== deck.rows * 8) return 'Nieprawidłowy deck.';
  if (deck.cells.some((t) => t !== null && (typeof t !== 'string' || !D(t)))) return 'Deck zawiera nieznaną figurę.';
  const czysty = { nazwa: imie(deck.nazwa).slice(0, 30), rows: deck.rows, cells: deck.cells.slice() };
  const w = waliduj(czysty, { budzet, rows: rzedy });
  return w.ok ? czysty : w.bledy[0];
}

// ── WebSocket ──
function wyslij(c, obj) {
  if (!c || !c.sock || c.sock.destroyed) return;
  const data = Buffer.from(JSON.stringify(obj));
  const n = data.length;
  let head;
  if (n < 126) { head = Buffer.alloc(2); head[1] = n; }
  else if (n < 65536) { head = Buffer.alloc(4); head[1] = 126; head.writeUInt16BE(n, 2); }
  else { head = Buffer.alloc(10); head[1] = 127; head.writeBigUInt64BE(BigInt(n), 2); }
  head[0] = 0x81;
  c.sock.write(Buffer.concat([head, data]));
}
function kontrolna(sock, op, payload = Buffer.alloc(0)) {
  if (!sock.destroyed) sock.write(Buffer.concat([Buffer.from([0x80 | op, payload.length]), payload]));
}

export function podlaczOnline(server) {
  server.on('upgrade', (req, sock) => {
    const url = new URL(req.url, 'http://x');
    const key = req.headers['sec-websocket-key'];
    if (url.pathname !== '/ws' || !key || req.headers.upgrade?.toLowerCase() !== 'websocket') { sock.destroy(); return; }
    const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
    sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
    sock.setNoDelay(true);
    const c = { sock, pokoj: null, slot: -1, rate: 0, rateT: Date.now(), alive: Date.now() };
    let buf = Buffer.alloc(0), frag = [];
    sock.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      if (buf.length > MAX_MSG * 2) { sock.destroy(); return; }
      for (;;) {
        if (buf.length < 2) return;
        const fin = buf[0] & 0x80, op = buf[0] & 0x0f, masked = buf[1] & 0x80;
        let len = buf[1] & 0x7f, off = 2;
        if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; }
        else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
        if (!masked || len > MAX_MSG) { sock.destroy(); return; }
        if (buf.length < off + 4 + len) return;
        const mask = buf.subarray(off, off + 4);
        const data = Buffer.from(buf.subarray(off + 4, off + 4 + len));
        for (let i = 0; i < data.length; i++) data[i] ^= mask[i & 3];
        buf = buf.subarray(off + 4 + len);
        if (op === 8) { kontrolna(sock, 8); sock.end(); return; }
        if (op === 9) { kontrolna(sock, 10, data.subarray(0, 125)); continue; }
        if (op === 10) continue;
        if (op === 1 || op === 0) {
          frag.push(data);
          if (!fin) continue;
          const text = Buffer.concat(frag).toString('utf8');
          frag = [];
          let m;
          try { m = JSON.parse(text); } catch { continue; }
          try { wiadomosc(c, m); } catch (e) { console.error('Błąd obsługi wiadomości:', e); wyslij(c, { t: 'blad', txt: 'Błąd serwera.' }); }
        }
      }
    });
    let zamkniete = false;
    const bye = () => { if (zamkniete) return; zamkniete = true; rozlacz(c); };
    sock.on('close', bye); sock.on('error', bye); sock.on('end', bye);
  });

  // porządki: rozłączenia w trakcie partii, puste pokoje, martwe połączenia
  setInterval(() => {
    const teraz = Date.now();
    for (const [kod, p] of pokoje) {
      const g = p.gra;
      if (g && !g.koniec) {
        for (let i = 0; i < 2; i++) {
          const gr = p.gracze[i];
          if (gr && !gr.c && teraz - gr.od > CZAS_ROZLACZENIA) zakoncz(p, { over: true, winner: g.kolory[1 - i], reason: 'rozlaczenie' });
        }
      }
      const ktos = p.gracze.some((gr) => gr && gr.c);
      if (!ktos && teraz - p.zmiana > 5 * 60 * 1000) pokoje.delete(kod);
      else if (!g && teraz - p.zmiana > 60 * 60 * 1000) pokoje.delete(kod);
    }
  }, 5000).unref();
}

function rozlacz(c) {
  const p = c.pokoj;
  if (!p) return;
  const gr = p.gracze[c.slot];
  if (gr && gr.c === c) {
    gr.c = null; gr.od = Date.now(); p.zmiana = Date.now();
    const inny = p.gracze[1 - c.slot];
    if (inny?.c) wyslij(inny.c, { t: 'przeciwnik', polaczony: false, sekundy: CZAS_ROZLACZENIA / 1000 });
    if (!p.gra && c.slot === 0) pokoje.delete(p.kod); // host wyszedł z poczekalni
  }
  c.pokoj = null;
}

function wiadomosc(c, m) {
  const teraz = Date.now();
  c.alive = teraz;
  if (teraz - c.rateT > 1000) { c.rate = 0; c.rateT = teraz; }
  if (++c.rate > 60) return;
  if (!m || typeof m.t !== 'string') return;
  const blad = (txt) => wyslij(c, { t: 'blad', txt });

  switch (m.t) {
    case 'ping': wyslij(c, { t: 'pong' }); return;
    case 'utworz': {
      if (c.pokoj) rozlacz(c);
      if (pokoje.size >= MAX_POKOI) return blad('Serwer jest pełny, spróbuj za chwilę.');
      const budzet = Math.max(10, Math.min(150, Math.round(+m.budzet || 39)));
      const rzedy = m.rzedy === 3 ? 3 : 2;
      const deck = sprawdzDeck(m.deck, budzet, rzedy);
      if (typeof deck === 'string') return blad('Twój deck: ' + deck);
      const p = { kod: nowyKod(), budzet, rzedy, kolorHosta: [0, 1, 2].includes(m.kolor) ? m.kolor : 2, gracze: [null, null], gra: null, zmiana: teraz, rewanz: [false, false] };
      p.gracze[0] = { c, nazwa: imie(m.nazwa), deck, token: crypto.randomBytes(12).toString('hex'), od: 0 };
      pokoje.set(p.kod, p);
      c.pokoj = p; c.slot = 0;
      wyslij(c, { t: 'pokoj', kod: p.kod, token: p.gracze[0].token, budzet, rzedy });
      return;
    }
    case 'sprawdz': {
      const p = pokoje.get(String(m.kod || '').toUpperCase().trim());
      if (!p) return blad('Nie ma pokoju o takim kodzie.');
      if (p.gracze[1]) return blad('Ten pokój jest już pełny.');
      wyslij(c, { t: 'info', kod: p.kod, budzet: p.budzet, rzedy: p.rzedy, host: p.gracze[0].nazwa });
      return;
    }
    case 'dolacz': {
      const p = pokoje.get(String(m.kod || '').toUpperCase().trim());
      if (!p) return blad('Nie ma pokoju o takim kodzie.');
      if (p.gracze[1] || p.gra) return blad('Ten pokój jest już pełny.');
      if (!p.gracze[0].c) return blad('Gospodarz pokoju się rozłączył.');
      const deck = sprawdzDeck(m.deck, p.budzet, p.rzedy);
      if (typeof deck === 'string') return blad('Twój deck: ' + deck);
      if (c.pokoj) rozlacz(c);
      p.gracze[1] = { c, nazwa: imie(m.nazwa), deck, token: crypto.randomBytes(12).toString('hex'), od: 0 };
      c.pokoj = p; c.slot = 1;
      const kh = p.kolorHosta === 2 ? crypto.randomInt(2) : p.kolorHosta;
      nowaPartia(p, [kh, 1 - kh]);
      return;
    }
    case 'wroc': {
      const p = pokoje.get(String(m.kod || ''));
      const slot = p ? p.gracze.findIndex((g) => g && g.token === m.token) : -1;
      if (slot < 0) return wyslij(c, { t: 'wrocNie' });
      if (c.pokoj && c.pokoj !== p) rozlacz(c);
      const gr = p.gracze[slot];
      if (gr.c && gr.c !== c) { gr.c.pokoj = null; try { gr.c.sock.destroy(); } catch {} }
      gr.c = c; c.pokoj = p; c.slot = slot; p.zmiana = teraz;
      if (p.gra) {
        wyslij(c, startDane(p, slot));
        if (p.gra.koniec) wyslij(c, { t: 'koniec', ...p.gra.koniec });
        const inny = p.gracze[1 - slot];
        if (inny?.c) wyslij(inny.c, { t: 'przeciwnik', polaczony: true });
      } else wyslij(c, { t: 'pokoj', kod: p.kod, token: gr.token, budzet: p.budzet, rzedy: p.rzedy });
      return;
    }
    case 'ruch': {
      const p = c.pokoj, g = p?.gra;
      if (!g || g.koniec) return;
      const kolor = g.kolory[c.slot];
      if (g.s.turn !== kolor || m.ply !== g.s.ply) return wyslij(c, { ...startDane(p, c.slot), t: 'odrzucony' });
      const legalny = g.st.moves.find((x) => takiSam(x, m.m || {}));
      if (!legalny) return wyslij(c, { ...startDane(p, c.slot), t: 'odrzucony' });
      g.s = apply(g.s, legalny).s;
      g.ruchy.push(legalny);
      const k = positionKey(g.s);
      const n = (g.hist.get(k) || 0) + 1;
      g.hist.set(k, n);
      g.st = status(g.s, n);
      p.zmiana = teraz;
      const inny = p.gracze[1 - c.slot];
      if (inny?.c) wyslij(inny.c, { t: 'ruch', m: legalny, ply: g.s.ply - 1 });
      if (g.st.over) zakoncz(p, g.st, true);
      return;
    }
    case 'poddaj': {
      const p = c.pokoj, g = p?.gra;
      if (!g || g.koniec) return;
      zakoncz(p, { over: true, winner: g.kolory[1 - c.slot], reason: 'poddanie' });
      return;
    }
    case 'rewanz': {
      const p = c.pokoj, g = p?.gra;
      if (!g || !g.koniec) return;
      p.rewanz[c.slot] = true;
      const inny = p.gracze[1 - c.slot];
      if (p.rewanz[0] && p.rewanz[1]) nowaPartia(p, [g.kolory[1], g.kolory[0]]);
      else if (inny?.c) wyslij(inny.c, { t: 'rewanzProsba' });
      return;
    }
    case 'opusc': {
      const p = c.pokoj;
      if (!p) return;
      if (p.gra && !p.gra.koniec) zakoncz(p, { over: true, winner: p.gra.kolory[1 - c.slot], reason: 'poddanie' });
      const inny = p.gracze[1 - c.slot];
      if (inny?.c) wyslij(inny.c, { t: 'przeciwnikWyszedl' });
      if (p.gracze[c.slot]) p.gracze[c.slot].c = null;
      c.pokoj = null;
      if (!p.gra || !inny?.c) pokoje.delete(p.kod);
      return;
    }
  }
}

function nowaPartia(p, kolory) {
  const seed = crypto.randomInt(1e9);
  const dW = p.gracze[kolory[0] === 0 ? 0 : 1].deck;
  const dB = p.gracze[kolory[0] === 0 ? 1 : 0].deck;
  const s = setup(dW, dB, seed);
  const hist = new Map([[positionKey(s), 1]]);
  p.gra = { s, seed, kolory, hist, st: status(s, 1), ruchy: [], koniec: null, dW, dB };
  p.rewanz = [false, false];
  p.zmiana = Date.now();
  for (let i = 0; i < 2; i++) if (p.gracze[i]?.c) wyslij(p.gracze[i].c, startDane(p, i));
}

function startDane(p, slot) {
  const g = p.gra;
  const ja = g.kolory[slot];
  const naz = (kol) => p.gracze[g.kolory[0] === kol ? 0 : 1].nazwa;
  return { t: 'start', kod: p.kod, token: p.gracze[slot].token, kolor: ja, seed: g.seed, deckW: g.dW, deckB: g.dB, nazwy: [naz(0), naz(1)], budzet: p.budzet, rzedy: p.rzedy, ruchy: g.ruchy };
}

function zakoncz(p, st, zRuchu) {
  const g = p.gra;
  if (!g || g.koniec) return;
  g.koniec = { winner: st.winner, reason: st.reason };
  p.zmiana = Date.now();
  // po zwykłym końcu (mat, pat...) klienci wiedzą to sami; komunikat i tak wysyłamy – klient go zignoruje
  for (const gr of p.gracze) if (gr?.c) wyslij(gr.c, { t: 'koniec', ...g.koniec, zRuchu: !!zRuchu });
}

export const _test = { pokoje, takiSam };
