// Test gry online: prawdziwy serwer + dwóch klientów WebSocket.  node test/online.mjs
import http from 'node:http';
import { podlaczOnline } from '../serwer/online.mjs';
import { setup, apply, status, positionKey } from '../src/engine/rules.js';
import { klasycznyDeck, autoDeck } from '../src/engine/deck.js';
import { LISTA } from '../src/engine/pieces.js';
import { think } from '../src/engine/ai.js';

let ok = 0, bledy = 0;
const t = (warunek, opis) => { if (warunek) ok++; else { bledy++; console.log('  BŁĄD:', opis); } };

const server = http.createServer((q, r) => { r.writeHead(404); r.end(); });
podlaczOnline(server);
await new Promise((r) => server.listen(0, r));
const port = server.address().port;

function klient() {
  const ws = new WebSocket(`ws://localhost:${port}/ws`);
  const k = { ws, wiad: [], czekaj: [] };
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    k.wiad.push(m);
    for (const c of [...k.czekaj]) if (c.f(m)) { k.czekaj.splice(k.czekaj.indexOf(c), 1); c.r(m); }
  };
  k.otwarty = new Promise((r) => (ws.onopen = r));
  k.wyslij = (o) => ws.send(JSON.stringify(o));
  k.na = (typ, ms = 3000) => new Promise((res, rej) => {
    const juz = k.wiad.findIndex((m) => m.t === typ);
    if (juz >= 0) return res(k.wiad.splice(juz, 1)[0]);
    const c = { f: (m) => m.t === typ && (k.wiad.splice(k.wiad.indexOf(m), 1), true), r: res };
    k.czekaj.push(c);
    setTimeout(() => rej(new Error('brak wiadomości ' + typ + ' – otrzymane: ' + JSON.stringify(k.wiad.map((m) => m.t + (m.txt ? ':' + m.txt : ''))))), ms);
  });
  return k;
}

const A = klient(), B = klient();
await A.otwarty; await B.otwarty;

// zły deck i budżet
A.wyslij({ t: 'utworz', nazwa: 'Ala', deck: { rows: 2, cells: ['hetman'] }, budzet: 39, rzedy: 2 });
t((await A.na('blad')).txt.includes('deck'), 'odrzucony nieprawidłowy deck');
const drogi = autoDeck({ pool: LISTA, budzet: 80, rows: 3, styl: 'agresywny', seed: 2 });
A.wyslij({ t: 'utworz', nazwa: 'Ala', deck: drogi, budzet: 39, rzedy: 3 });
t((await A.na('blad')).txt.includes('budżet'), 'odrzucony deck ponad budżet');

// pokój
A.wyslij({ t: 'utworz', nazwa: 'Ala<b>', deck: klasycznyDeck(2), budzet: 45, rzedy: 2, kolor: 0 });
const pokoj = await A.na('pokoj');
t(/^[A-Z2-9]{5}$/.test(pokoj.kod) && pokoj.token, 'kod pokoju i token');
B.wyslij({ t: 'sprawdz', kod: 'ZZZZZ' });
t((await B.na('blad')).txt.includes('Nie ma'), 'zły kod');
B.wyslij({ t: 'sprawdz', kod: pokoj.kod.toLowerCase() });
const info = await B.na('info');
t(info.budzet === 45 && info.host === 'Alab', 'info o pokoju (imię oczyszczone)');
const deckB = autoDeck({ pool: LISTA, budzet: 45, rows: 2, styl: 'magiczny', seed: 4 });
B.wyslij({ t: 'dolacz', kod: pokoj.kod, nazwa: 'Bolek', deck: deckB });
const sA = await A.na('start'), sB = await B.na('start');
t(sA.kolor === 0 && sB.kolor === 1 && sA.seed === sB.seed, 'kolory i wspólne ziarno');
t(sA.nazwy[0] === 'Alab' && sA.nazwy[1] === 'Bolek', 'nazwy graczy');

// partia: oba klienty liczą lokalnie, serwer sprawdza
let s = setup(sA.deckW, sA.deckB, sA.seed);
const hist = new Map([[positionKey(s), 1]]);
let st = status(s, 1);
const gracz = [A, B];
// ruch nie w swojej turze
B.wyslij({ t: 'ruch', m: st.moves[0], ply: 0 });
t((await B.na('odrzucony')).ruchy.length === 0, 'ruch poza kolejnością odrzucony');
// nielegalny ruch
A.wyslij({ t: 'ruch', m: { f: 12, t: 44, k: 'n' }, ply: 0 });
t((await A.na('odrzucony')).t === 'odrzucony', 'nielegalny ruch odrzucony');

let n = 0, przekazane = 0;
for (; n < 40 && !st.over; n++) {
  const kto = s.turn;
  const m = think(s, 'latwy', { maxDepth: 1, time: 40, seed: n, moves: st.moves });
  gracz[kto].wyslij({ t: 'ruch', m: JSON.parse(JSON.stringify(m)), ply: s.ply });
  const r = await gracz[1 - kto].na('ruch').catch((e) => { console.log('ruch', n, JSON.stringify(m), 'nadawca:', JSON.stringify(gracz[kto].wiad.map((x) => x.t))); throw e; });
  if (r.ply === s.ply && r.m.f === m.f) przekazane++;
  s = apply(s, m).s;
  const k = positionKey(s); hist.set(k, (hist.get(k) || 0) + 1);
  st = status(s, hist.get(k));
}
t(przekazane === n, `wszystkie ruchy przekazane (${przekazane}/${n})`);

// rozłączenie i powrót z tokenem
const kolejB = s.turn === 1;
B.ws.close();
const rozl = await A.na('przeciwnik');
t(rozl.polaczony === false, 'informacja o rozłączeniu');
const B2 = klient(); await B2.otwarty;
B2.wyslij({ t: 'wroc', kod: pokoj.kod, token: 'zly' });
t((await B2.na('wrocNie')).t === 'wrocNie', 'zły token odrzucony');
B2.wyslij({ t: 'wroc', kod: sB.kod, token: sB.token });
const wz = await B2.na('start');
t(wz.ruchy.length === n && wz.kolor === 1, 'wznowienie: pełna lista ruchów');
let s2 = setup(wz.deckW, wz.deckB, wz.seed);
for (const m of wz.ruchy) s2 = apply(s2, m).s;
t(positionKey(s2) === positionKey(s), 'odtworzona pozycja identyczna');
t((await A.na('przeciwnik')).polaczony === true, 'informacja o powrocie');
void kolejB;

// poddanie i rewanż
if (!st.over) {
  B2.wyslij({ t: 'poddaj' });
  const kA = await A.na('koniec'), kB = await B2.na('koniec');
  t(kA.winner === 0 && kA.reason === 'poddanie' && kB.winner === 0, 'poddanie – wygrywa przeciwnik');
}
A.wyslij({ t: 'rewanz' });
t((await B2.na('rewanzProsba')).t === 'rewanzProsba', 'prośba o rewanż');
B2.wyslij({ t: 'rewanz' });
const rA = await A.na('start'), rB = await B2.na('start');
t(rA.kolor === 1 && rB.kolor === 0 && rA.ruchy.length === 0, 'rewanż – zamiana kolorów');

// wyjście z pokoju
A.wyslij({ t: 'opusc' });
t((await B2.na('przeciwnikWyszedl')).t === 'przeciwnikWyszedl', 'wyjście przeciwnika');
const kB2 = await B2.na('koniec');
t(kB2.reason === 'poddanie' && kB2.winner === 0, 'wyjście w trakcie = poddanie');

console.log(`\nTesty online: ${ok} OK, ${bledy} błędów`);
for (const k of [A, B2]) k.ws.close();
server.close();
setTimeout(() => process.exit(bledy ? 1 : 0), 100);
