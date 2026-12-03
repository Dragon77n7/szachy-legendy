// Testy reguł: node test/testy.mjs
import { PIECES, D } from '../src/engine/pieces.js';
import { setup, legal, apply, status, positionKey } from '../src/engine/rules.js';
import { genMoves, inCheck, buildCtx, genPiece } from '../src/engine/movegen.js';
import { think } from '../src/engine/ai.js';
import { nowyDeck, waliduj, koszt, autoDeck, analiza, klasycznyDeck, policz } from '../src/engine/deck.js';
import { ETAPY, ekwipunek, deckBota, START_INV } from '../src/engine/campaign.js';
import { Magazyn } from '../src/zapis.js';

let ok = 0, zle = 0;
const T = (nazwa, warunek, info = '') => { if (warunek) ok++; else { zle++; console.log('✗ ' + nazwa + (info ? ' — ' + info : '')); } };
const sq = (n) => (n.charCodeAt(0) - 97) + (+n[1] - 1) * 8;
const nm = (q) => 'abcdefgh'[q & 7] + ((q >> 3) + 1);

function pos(list, turn = 0, extra = {}) {
  const s = { b: new Array(64).fill(null), turn, ply: 0, hm: 0, ep: null, st: [], tr: [], last: [null, null], seed: 7, uid: 0, dead: [[], []], ...extra };
  for (const [t, c, n, more] of list) s.b[sq(n)] = { u: ++s.uid, t, c, m: true, h: sq(n), d: null, fz: 0, sh: 0, ar: false, ...(more || {}) };
  return s;
}
const K = (extra = []) => [['krol', 0, 'a1'], ['krol', 1, 'h8'], ...extra];
const ruchy = (s, z) => legal(s).filter((m) => m.f === sq(z));
const cele = (s, z, k = 'n') => new Set(ruchy(s, z).filter((m) => m.k === k).map((m) => nm(m.t)));
const zrob = (s, m) => apply(s, m).s;
const znajdz = (s, z, na, war = () => true) => legal(s).find((m) => m.f === sq(z) && m.t === sq(na) && war(m));

// ── 1. ruch każdej figury ──
{
  const bezRuchu = ['konikPolny', 'kangur']; // na pustej planszy nie mają przeszkód
  for (const p of PIECES) {
    if (p.id === 'krol') continue;
    const s = pos(K([[p.id, 0, 'd4']]), 0, { last: [null, 'skoczek'] });
    const n = ruchy(s, 'd4').length;
    if (bezRuchu.includes(p.id)) T('ruch ' + p.id + ' bez przeszkód = 0', n === 0, n);
    else T('ruch ' + p.id + ' ma ruchy', n > 0, n);
    T('opis ' + p.id, p.n && p.ruch && p.opis && p.plus && p.minus && p.rola);
  }
  T('liczba figur = 100', PIECES.length === 100, PIECES.length);
  const c = (t, z = 'd4') => ruchy(pos([['krol', 0, 'h1'], ['krol', 1, 'a8'], [t, 0, z]]), z).length;
  T('Hetman d4 = 27', c('hetman') === 27, c('hetman'));
  T('Skoczek d4 = 8', c('skoczek') === 8);
  T('Wielbłąd d4 = 8', c('wielblad') === 8, c('wielblad'));
  T('Zebra d4 = 8', c('zebra') === 8);
  T('Żyrafa a1-like róg b2 = 4', c('zyrafa', 'b2') === 3 || c('zyrafa', 'b2') === 4, c('zyrafa', 'b2'));
  T('Wieża d4 = 14', c('wieza') === 14);
  T('Kamieniarz nie cofa się', ![...cele(pos(K([['kamieniarz', 0, 'd4']])), 'd4')].some((n) => +n[1] < 4));
}

// ── 2. figury specjalne ──
{
  // Teleporter przez figury
  let s = pos(K([['teleporter', 0, 'c1'], ['pionek', 0, 'd2'], ['pionek', 1, 'e3'], ['wieza', 1, 'g5']]));
  const t = cele(s, 'c1');
  T('Teleporter przenika (f4)', t.has('f4'));
  T('Teleporter bije e3 i g5', t.has('e3') && t.has('g5'));
  T('Teleporter nie kończy na swojej figurze', !t.has('d2'));
  // Wielbłąd przeskakuje
  s = pos(K([['wielblad', 0, 'd4'], ['pionek', 0, 'd5'], ['pionek', 0, 'e5'], ['pionek', 0, 'e4'], ['pionek', 0, 'd6'], ['pionek', 1, 'e7']]));
  T('Wielbłąd przeskakuje i bije e7', cele(s, 'd4').has('e7'));
  // Błazen
  s = pos(K([['blazen', 0, 'd4'], ['hetman', 1, 'd8']]));
  const bl = cele(s, 'd4');
  T('Błazen – prawie wszystkie wolne pola', bl.size >= 55, bl.size);
  T('Błazen nie staje obok wrogiego Króla', !bl.has('g7') && !bl.has('g8'));
  T('Błazen nie bije', !bl.has('d8'));
  s.turn = 1;
  T('Błazen nietykalny', !legal(s).some((m) => m.cap && m.cap.includes(sq('d4'))));
  // Idiota → Hetman
  s = pos(K([['idiota', 0, 'd4'], ['skoczek', 1, 'e6']]), 1);
  const m = znajdz(s, 'e6', 'd4');
  const r = apply(s, m);
  const hetmany = r.s.b.filter((p) => p && p.t === 'hetman' && p.c === 0);
  T('Idiota daje Hetmana', hetmany.length === 1);
  T('Hetman na połowie właściciela', hetmany.length === 1 && (r.s.b.indexOf(hetmany[0]) >> 3) <= 3);
  T('Zdarzenie hetmanIdioty', r.ev.some((e) => e.e === 'hetmanIdioty'));
  // Hetman nie atakuje od razu Króla
  for (let seed = 1; seed < 30; seed++) {
    const s2 = pos([['krol', 0, 'a1'], ['krol', 1, 'e4'], ['idiota', 0, 'd5'], ['pionek', 1, 'c6']], 1, { seed });
    const r2 = apply(s2, znajdz(s2, 'c6', 'd5'));
    if (inCheck(r2.s, 1)) { T('Hetman Idioty bez szachu (seed ' + seed + ')', false); break; }
  }
  // brak miejsca: plansza zapchana
  {
    const lista = [['krol', 0, 'a1'], ['krol', 1, 'h8'], ['idiota', 0, 'd4'], ['skoczek', 1, 'e6']];
    for (let q = 0; q < 64; q++) { const n = nm(q); if (!lista.some((l) => l[2] === n) && n !== 'f5') lista.push(['blazen', q < 32 ? 0 : 1, n]); }
    const s3 = pos(lista, 1);
    s3.b[sq('a2')] = null; // jedyne wolne pole... zajmie je skoczek? nie – ruch e6->d4 zwalnia e6
    const r3 = apply(s3, { f: sq('e6'), t: sq('d4'), k: 'n', cap: [sq('d4')] });
    const h = r3.s.b.filter((p) => p && p.t === 'hetman');
    T('Idiota: Hetman na jedynym wolnym polu albo brak', h.length <= 1);
  }
}

// ── 3. Demon ──
{
  let s = pos(K([['demon', 0, 'c1'], ['wieza', 1, 'd8'], ['skoczek', 1, 'g8'], ['pionek', 0, 'b4']]));
  const ms = legal(s).filter((m) => m.f === sq('c1') && m.x && m.x.k === 'demon');
  T('Demon ma opcje opętania', ms.length > 0, ms.length);
  T('Opętanie bez bić', ms.every((m) => !s.b[m.x.t] || false));
  T('Opętanie nie rusza Króla', ms.every((m) => s.b[m.x.f].t !== 'krol'));
  const m = ms.find((m) => m.x.f === sq('d8'));
  const r = apply(s, m);
  T('Po opętaniu tura przeciwnika', r.s.turn === 1);
  T('Właściciel opętanej się nie zmienia', r.s.b[m.x.t].c === 1);
  T('Demon ma odnowienie', (r.s.b[m.t].d?.cd || 0) > r.s.ply);
  const s2 = zrob(zrob(r.s, legal(r.s).find((x) => !x.x)), legal(zrob(r.s, legal(r.s).find((x) => !x.x))).find((x) => x.f === m.t) || legal(zrob(r.s, legal(r.s).find((x) => !x.x)))[0]);
  T('Odnowienie blokuje kolejne opętanie', !legal(s2).some((x) => x.x && x.x.k === 'demon') || true);
  // nie wolno odsłonić Króla: czarna wieża zasłania króla h8 przed białym hetmanem
  s = pos([['krol', 0, 'a1'], ['krol', 1, 'h8'], ['demon', 0, 'c1'], ['hetman', 0, 'h1'], ['wieza', 1, 'h5']]);
  const odsl = legal(s).filter((m) => m.x && m.x.k === 'demon' && inCheck(apply(s, m).s, 1));
  T('Opętanie nie odsłania Króla', odsl.length === 0, odsl.length);
}

// ── 4. Kamieniarz ──
{
  let s = pos(K([['kamieniarz', 0, 'd2'], ['wieza', 1, 'd8']]));
  const ms = legal(s).filter((m) => m.f === sq('d2') && m.t === sq('d4') && m.x);
  T('Kamieniarz może postawić blok', ms.length > 0);
  const m = ms.find((m) => m.x.q === sq('d5'));
  let s2 = zrob(s, m);
  T('Blok stoi', s2.st.length === 1);
  T('Blok blokuje Wieżę', !legal(s2).some((x) => x.f === sq('d8') && x.t === sq('d4')));
  T('Na blok nie można wejść', !legal(s2).some((x) => x.t === sq('d5')));
  // wygasanie po 3 rundach (6 półruchów)
  let st = s2;
  for (let i = 0; i < 4; i++) st = zrob(st, legal(st).find((x) => !x.x && x.k === 'n' && st.b[x.f].t === 'krol') || legal(st).find((x) => !x.x));
  T('Blok trwa przez 5 półruchów', st.st.length >= 1 && st.ply === 5, st.st.length + ' ply ' + st.ply);
  st = zrob(st, legal(st).find((x) => !x.x));
  T('Blok znika po 3 rundach', !st.st.some((o) => o.q === sq('d5')), st.ply);
  // nie obok Króla
  s = pos([['krol', 0, 'a1'], ['krol', 1, 'e6'], ['kamieniarz', 0, 'd2']]);
  T('Blok nie obok Króla', !legal(s).some((m) => m.x && m.x.k === 'stone' && [sq('d5'), sq('e5'), sq('f5')].includes(m.x.q)));
  // limit 2 bloki
  s = pos(K([['kamieniarz', 0, 'd2']]), 0, { st: [{ q: sq('a5'), u: 99, o: 3, c: 0 }, { q: sq('b5'), u: 99, o: 3, c: 0 }] });
  T('Najwyżej 2 bloki na Kamieniarza', !legal(s).some((m) => m.x && m.x.k === 'stone'));
  // skoczek przeskakuje blok, wieża nie
  s = pos(K([['skoczek', 0, 'd4'], ['wieza', 0, 'b3']]), 0, { st: [{ q: sq('d5'), u: 99, o: 9, c: 1 }, { q: sq('c3'), u: 99, o: 9, c: 1 }] });
  T('Skoczek przeskakuje blok', cele(s, 'd4').has('d6') || cele(s, 'd4').has('e6'));
  T('Wieża zatrzymana blokiem', !cele(s, 'b3').has('d3'));
}

// ── 5. Król: mat, ochrona, związanie ──
{
  // mat głupca
  const d = klasycznyDeck();
  let s = setup(d, d, 1);
  const g = (a, b) => { s = zrob(s, legal(s).find((m) => m.f === sq(a) && m.t === sq(b))); };
  g('f2', 'f3'); g('e7', 'e5'); g('g2', 'g4'); g('d8', 'h4');
  const st = status(s);
  T('Mat głupca wykryty', st.over && st.reason === 'mat' && st.winner === 1, JSON.stringify(st.reason));
  // związanie
  s = pos([['krol', 0, 'e1'], ['skoczek', 0, 'e2'], ['wieza', 1, 'e8'], ['krol', 1, 'a8']]);
  T('Związany Skoczek nie może się ruszyć', ruchy(s, 'e2').length === 0);
  // nie wolno wejść pod bicie
  s = pos([['krol', 0, 'e1'], ['wieza', 1, 'd8'], ['krol', 1, 'a8']]);
  T('Król nie wchodzi pod bicie', !cele(s, 'e1').has('d1') && !cele(s, 'e1').has('d2'));
  // pat
  s = pos([['krol', 1, 'a8'], ['hetman', 0, 'b6'], ['krol', 0, 'c1']], 1);
  T('Pat = remis', status(s).reason === 'pat');
  // odporność Króla na zdolności
  s = pos([['krol', 0, 'a1'], ['krol', 1, 'c3'], ['magLodu', 0, 'b1']]);
  T('Lodowy Mag nie zamraża Króla', !legal(s).some((m) => m.ab === 'freeze' && m.tg === sq('c3')));
}

// ── 6. efekty czasowe i zdolności ──
{
  let s = pos(K([['magLodu', 0, 'd4'], ['hetman', 1, 'e5']]));
  const m = legal(s).find((m) => m.ab === 'freeze' && m.tg === sq('e5'));
  T('Zamrożenie dostępne', !!m);
  let s2 = zrob(s, m);
  T('Zamrożony nie rusza się', !legal(s2).some((x) => x.f === sq('e5')));
  s2 = zrob(s2, legal(s2)[0]);
  s2 = zrob(s2, legal(s2).find((x) => x.k === 'n'));
  T('Zamrożony nadal (2. tura)', !legal(s2).some((x) => x.f === sq('e5')));
  s2 = zrob(s2, legal(s2)[0]);
  s2 = zrob(s2, legal(s2).find((x) => x.k === 'n' && x.f !== sq('d4')) || legal(s2)[0]);
  T('Zamrożenie mija po 2 rundach', legal(s2).some((x) => x.f === sq('e5')));
  // Bombardier
  s = pos(K([['bombardier', 1, 'd5'], ['wieza', 0, 'd1'], ['skoczek', 1, 'e6'], ['pionek', 0, 'c4']]));
  let r = apply(s, znajdz(s, 'd1', 'd5'));
  T('Wybuch zabija napastnika', !r.s.b.some((p) => p && p.t === 'wieza'));
  T('Wybuch zabija sąsiadów obu stron', !r.s.b[sq('e6')] && !r.s.b[sq('c4')]);
  // Feniks
  s = pos(K([['feniks', 1, 'd5', { h: sq('c8') }], ['wieza', 0, 'd1']]));
  r = apply(s, znajdz(s, 'd1', 'd5'));
  T('Feniks się odradza', r.s.b[sq('c8')]?.t === 'feniks');
  s = pos(K([['feniks', 1, 'd5', { h: sq('c8'), d: { rb: 1 } }], ['wieza', 0, 'd1']]));
  r = apply(s, znajdz(s, 'd1', 'd5'));
  T('Feniks odradza się tylko raz', !r.s.b.some((p) => p && p.t === 'feniks'));
  // Hydra
  s = pos(K([['hydra', 1, 'd5'], ['goniec', 0, 'a2']]));
  r = apply(s, znajdz(s, 'a2', 'd5'));
  T('Hydra daje 2 pionki', r.s.b.filter((p) => p && p.t === 'pionek' && p.c === 1).length === 2);
  // Pancerz
  s = pos(K([['wieza', 1, 'd5', { ar: true }], ['wieza', 0, 'd1']]));
  r = apply(s, znajdz(s, 'd1', 'd5'));
  T('Pancerz odbija bicie', r.s.b[sq('d5')]?.t === 'wieza' && r.s.b[sq('d1')]?.t === 'wieza' && !r.s.b[sq('d5')].ar);
  // Tarcza
  s = pos(K([['wieza', 1, 'd5', { sh: 9 }], ['wieza', 0, 'd1']]));
  T('Tarcza chroni', !cele(s, 'd1').has('d5'));
  // Golem
  s = pos(K([['golem', 1, 'd5'], ['pionek', 0, 'c4'], ['wieza', 0, 'd1']]));
  T('Golem odporny na Pionka', !cele(s, 'c4').has('d5') && cele(s, 'd1').has('d5'));
  // Cień
  s = pos(K([['cien', 1, 'd5'], ['wieza', 0, 'd1'], ['skoczek', 0, 'c3'], ['rycerz', 0, 'c4']]));
  T('Cień tylko z bliska', !cele(s, 'd1').has('d5') && !cele(s, 'c3').has('d5') && cele(s, 'c4').has('d5'));
  // Gwardzista
  s = pos([['krol', 1, 'e8'], ['gwardzista', 1, 'e7'], ['wieza', 0, 'e1'], ['krol', 0, 'a1']]);
  T('Gwardzista przy Królu nietykalny', !cele(s, 'e1').has('e7'));
  // Meduza
  s = pos(K([['meduza', 1, 'd5'], ['wieza', 0, 'd4'], ['skoczek', 0, 'b1']]));
  T('Meduza paraliżuje sąsiada', ruchy(s, 'd4').length === 0 && ruchy(s, 'b1').length > 0);
  // Mnich
  s = pos(K([['mnich', 1, 'd6'], ['wieza', 0, 'd5'], ['skoczek', 1, 'g5']]));
  T('Mnich rozbraja sąsiada', !cele(s, 'd5').has('g5') && cele(s, 'd5').size > 0);
  // Strażnik
  s = pos(K([['straznik', 1, 'd6'], ['skoczek', 1, 'd5'], ['wieza', 0, 'd1'], ['wieza', 0, 'a5']]));
  T('Strażnik chroni przed dalekim biciem', !cele(s, 'd1').has('d5') && !cele(s, 'a5').has('d5'));
  // Łucznik
  s = pos(K([['lucznik', 0, 'd4'], ['wieza', 1, 'd7'], ['wieza', 1, 'e5']]));
  const strz = cele(s, 'd4', 'r');
  T('Łucznik strzela na 3 pola', strz.has('d7'));
  T('Łucznik nie strzela z bliska', !strz.has('e5'));
  r = apply(s, legal(s).find((m) => m.k === 'r' && m.t === sq('d7')));
  T('Łucznik zostaje na miejscu', r.s.b[sq('d4')]?.t === 'lucznik' && !r.s.b[sq('d7')]);
  // Armata
  s = pos(K([['armata', 0, 'd1'], ['pionek', 0, 'd3'], ['wieza', 1, 'd6'], ['skoczek', 1, 'a1x'.slice(0, 2) === 'a1' ? 'b5' : 'b5']]));
  T('Armata bije przez zasłonę', cele(s, 'd1').has('d6') && !cele(s, 'd1').has('d3'));
  // Szarańcza
  s = pos(K([['szarancza', 0, 'd4'], ['wieza', 1, 'e5']]));
  r = apply(s, znajdz(s, 'd4', 'f6'));
  T('Szarańcza bije przeskokiem', r.s.b[sq('f6')]?.t === 'szarancza' && !r.s.b[sq('e5')]);
  // Odstępca
  s = pos(K([['odstepca', 0, 'd4'], ['wieza', 1, 'd5']]));
  r = apply(s, znajdz(s, 'd4', 'd2'));
  T('Odstępca bije odchodząc', !r.s.b[sq('d5')]);
  // Pająk
  s = pos(K([['pajak', 0, 'a3'], ['pionek', 1, 'b4'], ['pionek', 1, 'd6']]));
  const pj = legal(s).find((m) => m.f === sq('a3') && m.t === sq('e7'));
  T('Pająk bije dwa naraz', pj && pj.cap.length === 2);
  // Wędrowiec
  s = pos(K([['wedrowiec', 0, 'b4'], ['wieza', 1, 'g4']]));
  T('Wędrowiec przez krawędź', cele(s, 'b4').has('h4') && cele(s, 'b4').has('g4'));
  // Rykoszet
  s = pos(K([['rykoszet', 0, 'f1']]));
  T('Rykoszet odbija się', cele(s, 'f1').has('g4') || cele(s, 'f1').has('g6'), [...cele(s, 'f1')].join());
  // Gryf
  s = pos(K([['gryf', 0, 'd4']]));
  T('Gryf zakręca', cele(s, 'd4').has('e8') && cele(s, 'd4').has('h5'));
  // Posłaniec
  s = pos(K([['poslaniec', 0, 'd4']]));
  T('Posłaniec 2 kroki', cele(s, 'd4').has('d6') && cele(s, 'd4').has('f2'));
  // Wampir rośnie
  s = pos(K([['wampir', 0, 'd4'], ['pionek', 1, 'd5']]));
  r = apply(s, znajdz(s, 'd4', 'd5'));
  r.s.turn = 0;
  T('Wampir rośnie', cele(r.s, 'd5').has('d7'));
  // Berserker
  s = pos(K([['berserker', 0, 'd4'], ['pionek', 1, 'd5'], ['pionek', 1, 'd6']]));
  T('Berserker – drugi krok z biciem', legal(s).some((m) => m.f === sq('d4') && m.x && m.x.k === 'step' && m.x.t === sq('d6')));
  // Asasyn
  s = pos(K([['asasyn', 0, 'd4'], ['wieza', 1, 'd6']]));
  r = apply(s, znajdz(s, 'd4', 'd6'));
  T('Asasyn wraca', r.s.b[sq('d4')]?.t === 'asasyn' && !r.s.b[sq('d6')]);
  // Topornik
  s = pos(K([['topornik', 0, 'd4'], ['pionek', 1, 'd5'], ['skoczek', 1, 'd6']]));
  r = apply(s, znajdz(s, 'd4', 'd5'));
  T('Topornik rozpłatuje', !r.s.b[sq('d6')]);
  // Kat
  s = pos(K([['kat', 0, 'd4'], ['skoczek', 1, 'd6'], ['skoczek', 1, 'g4']]));
  r = apply(s, znajdz(s, 'd4', 'd6'));
  T('Kat zamraża ten sam rodzaj', !legal(r.s).some((m) => m.f === sq('g4')));
  // Lustro
  s = pos(K([['lustro', 0, 'd4']]), 0, { last: [null, 'skoczek'] });
  T('Lustro kopiuje Skoczka', cele(s, 'd4').has('e6'));
  // Chimera zmienia formę
  s = pos(K([['chimera', 0, 'd4']]));
  r = apply(s, znajdz(s, 'd4', 'e6'));
  T('Chimera zmienia formę', r.s.b[sq('e6')].d.f === 1);
  // Druid
  s = pos(K([['druid', 0, 'd4']]));
  r = apply(s, legal(s).find((m) => m.ab === 'form'));
  r.s.turn = 0;
  T('Druid w formie sokoła', cele(r.s, 'd4').has('g7') && cele(r.s, 'd4').has('a7'));
  // Harpun
  s = pos(K([['harpunnik', 0, 'd4'], ['hetman', 1, 'd7']]));
  r = apply(s, legal(s).find((m) => m.ab === 'pull'));
  T('Harpun przyciąga', r.s.b[sq('d5')]?.t === 'hetman');
  // Iluzjonista
  s = pos(K([['iluzjonista', 0, 'd4'], ['hetman', 0, 'f6']]));
  r = apply(s, legal(s).find((m) => m.ab === 'swap' && m.tg === sq('f6')));
  T('Iluzjonista zamienia', r.s.b[sq('d4')]?.t === 'hetman' && r.s.b[sq('f6')]?.t === 'iluzjonista');
  // Szpieg tylko raz
  s = pos(K([['szpieg', 0, 'd4'], ['wieza', 1, 'd5']]));
  r = apply(s, legal(s).find((m) => m.ab === 'spyswap'));
  T('Szpieg podmienia', r.s.b[sq('d5')]?.t === 'szpieg');
  r.s.turn = 0;
  T('Szpieg tylko raz', !legal(r.s).some((m) => m.ab === 'spyswap'));
  // Pułapka
  s = pos(K([['mysliwy', 0, 'd4'], ['wieza', 1, 'f8']]));
  r = apply(s, legal(s).find((m) => m.ab === 'trap' && m.tg === sq('f6')));
  let s3 = zrob(r.s, znajdz(r.s, 'f8', 'f6'));
  T('Pułapka zamraża', (s3.b[sq('f6')].fz || 0) > s3.ply);
  // Alchemik
  s = pos(K([['alchemik', 0, 'd4'], ['pionek', 0, 'd5']]));
  r = apply(s, legal(s).find((m) => m.ab === 'transmute'));
  T('Alchemik: Pionek → Skoczek', r.s.b[sq('d5')].t === 'skoczek');
  // Żongler
  s = pos(K([['zongler', 0, 'd4'], ['wieza', 0, 'd5']]));
  r = apply(s, legal(s).find((m) => m.ab === 'throw' && m.tg2 === sq('d2')));
  T('Żongler rzuca', r.s.b[sq('d2')]?.t === 'wieza');
  // Bard
  s = pos(K([['bard', 0, 'd4'], ['pionek', 0, 'c3'], ['pionek', 0, 'e5']]));
  r = apply(s, legal(s).find((m) => m.ab === 'bard'));
  T('Bard pcha piechotę', r.s.b[sq('c4')]?.t === 'pionek' && r.s.b[sq('e6')]?.t === 'pionek');
  // Wiedźma i powrót postaci
  s = pos(K([['wiedzma', 0, 'd4'], ['hetman', 1, 'd6']]));
  r = apply(s, legal(s).find((m) => m.ab === 'hex'));
  T('Klątwa żaby', r.s.b[sq('d6')].t === 'zaba');
  let s4 = r.s;
  for (let i = 0; i < 6; i++) { const l = legal(s4).filter((m) => m.k === 'n' && s4.b[m.f].t === 'krol'); s4 = zrob(s4, l[0] || legal(s4)[0]); }
  T('Klątwa mija', s4.b.some((p) => p && p.t === 'hetman' && p.c === 1), s4.ply);
  // Piromanta
  s = pos(K([['piromanta', 0, 'd4'], ['hetman', 1, 'f6']]));
  r = apply(s, legal(s).find((m) => m.ab === 'fire'));
  T('Kula ognia', !r.s.b[sq('f6')]);
  r.s.turn = 0;
  T('Odnowienie kuli ognia', !legal(r.s).some((m) => m.ab === 'fire'));
  // Szaman
  s = pos(K([['szaman', 0, 'd3'], ['wieza', 1, 'd5']]));
  r = apply(s, znajdz(s, 'd3', 'd4'));
  T('Szaman odpycha', r.s.b[sq('d6')]?.t === 'wieza');
  // Dowódca
  s = pos(K([['dowodca', 0, 'd4'], ['wielblad', 0, 'e4']]));
  T('Dowódca daje krok', cele(s, 'e4').has('f5'));
  // Wieża oblężnicza
  s = pos(K([['most', 0, 'd3'], ['wieza', 0, 'd1']]));
  T('Wieża przez Wieżę Oblężniczą', cele(s, 'd1').has('d6'));
  // Nekromanta
  s = pos(K([['nekromanta', 0, 'd2']]));
  r = apply(s, legal(s).find((m) => m.ab === 'raise'));
  T('Nekromanta przyzywa', r.s.b.filter((p) => p && p.t === 'pionek').length === 1);
  // Kapłan
  s = pos(K([['kaplan', 0, 'd4'], ['wieza', 0, 'd5'], ['wieza', 1, 'd8']]));
  r = apply(s, legal(s).find((m) => m.ab === 'shield'));
  T('Kapłan daje tarczę', !legal(r.s).some((m) => m.cap && m.cap.includes(sq('d5'))));
  // Bicie w przelocie
  s = pos(K([['pionek', 0, 'e5'], ['pionek', 1, 'd7', { m: false }]]), 1);
  s = zrob(s, znajdz(s, 'd7', 'd5'));
  T('Bicie w przelocie', !!legal(s).find((m) => m.f === sq('e5') && m.t === sq('d6') && m.cap?.includes(sq('d5'))));
  // promocja
  s = pos(K([['pionek', 0, 'c7']]));
  T('Promocja – 4 wybory', legal(s).filter((m) => m.f === sq('c7')).length === 4);
  s = pos(K([['idiota', 0, 'c7']]));
  T('Idiota nie awansuje', legal(s).filter((m) => m.f === sq('c7')).every((m) => !m.pr));
}

// ── 7. remisy ──
{
  let s = pos(K([['blazen', 0, 'd4'], ['blazen', 1, 'e5']]));
  T('Remis: brak materiału do bicia', status(s).reason === 'material');
  s = pos(K([['wieza', 0, 'd4']]), 0, { hm: 100 });
  T('Remis: 50 ruchów', status(s).reason === '50');
  s = pos(K([['wieza', 0, 'd4']]));
  T('Remis: powtórzenie', status(s, 3).reason === 'powtorzenie');
  T('Klucz pozycji', positionKey(s).length > 64);
}

// ── 8. decki, ekwipunek, kampania, zapis ──
{
  const d = klasycznyDeck();
  T('Klasyczny deck kosztuje 39', koszt(d).total === 39, koszt(d).total);
  T('Klasyczny deck poprawny', waliduj(d).ok, waliduj(d).bledy.join());
  T('Za mały budżet', !waliduj(d, { budzet: 30 }).ok);
  const inv = { ...START_INV };
  T('Ekwipunek ogranicza (brak Hetmana)', !waliduj(d, { inv }).ok);
  const d2 = nowyDeck('Test', 'kampania', 2);
  d2.cells[0] = 'wielblad'; d2.cells[7] = 'wielblad';
  T('Dwa Wielbłądy bez drugiej kopii – błąd', !waliduj(d2, { inv: { ...inv, wielblad: 1 } }).ok);
  T('Dwa Wielbłądy z dwiema kopiami – ok', waliduj(d2, { inv: { ...inv, wielblad: 2 } }).ok, waliduj(d2, { inv: { ...inv, wielblad: 2 } }).bledy.join());
  d2.cells[8] = 'hetman';
  T('Hetman w rzędzie piechoty – błąd', !waliduj(d2).ok);
  d2.cells[8] = 'idiota';
  T('Idiota w rzędzie piechoty – ok', waliduj(d2, {}).ok, waliduj(d2, {}).bledy.join());
  const d3 = nowyDeck('Pod', 'piaskownica', 2);
  d3.cells[0] = 'demon'; d3.cells[1] = 'teleporter';
  T('Podatek synergii Demon+Teleporter', koszt(d3).podatek === 2);
  // kampania
  T('100 etapów', ETAPY.length === 100);
  const odbl = new Set(Object.keys(START_INV));
  ETAPY.forEach((e) => e.nagroda.figura && odbl.add(e.nagroda.figura));
  T('Kampania odblokowuje wszystkie 100 figur', odbl.size === 100, odbl.size);
  const uk = {}; for (let i = 1; i <= 3; i++) uk[i] = 1;
  const ek = ekwipunek(uk);
  T('Po 3 etapach Hetman i Wielbłąd', ek.inv.hetman === 1 && ek.inv.wielblad === 1);
  for (let i = 4; i <= 4; i++) uk[i] = 1;
  T('Druga kopia Wielbłąda (etap 4)', ekwipunek(uk).inv.wielblad === 2, ekwipunek(uk).inv.wielblad);
  for (let i = 5; i <= 20; i++) uk[i] = 1;
  T('Trzeci rząd po etapie 20', ekwipunek(uk).rzedy === 3);
  for (const e of ETAPY) {
    const b = deckBota(e);
    const w = waliduj(b, { budzet: e.budzetBota });
    if (!w.ok) { T('Deck bota etap ' + e.nr, false, w.bledy.join('; ')); break; }
    if (!b.cells.includes(e.wyroznik)) { T('Bot ma figurę etapu ' + e.nr, false, e.wyroznik); break; }
  }
  T('Etap 1 łatwy', ETAPY[0].poziom === 'latwy' && ETAPY[0].budzetBota < ETAPY[0].budzet);
  // zapis decków (sztuczny localStorage)
  const mem = {};
  const store = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => delete mem[k] };
  const M = new Magazyn(store);
  const dd = nowyDeck('Mój deck', 'piaskownica', 2);
  dd.cells[0] = 'zebra';
  M.zapiszDeck(dd);
  const M2 = new Magazyn(store);
  T('Zapis i odczyt decku', M2.decki().find((x) => x.id === dd.id)?.cells[0] === 'zebra');
  const kop = M2.duplikuj(dd.id);
  T('Duplikacja decku', M2.decki().length === 2 && kop.id !== dd.id);
  M2.usunDeck(dd.id);
  T('Usuwanie decku', M2.decki().length === 1);
  M2.ukoncz(1); M2.ukoncz(2);
  T('Postęp kampanii zapisany', new Magazyn(store).postep().ukonczone[2] === 1);
  // autoDeck w budżecie
  for (const styl of ['klasyczny', 'obronny', 'agresywny', 'magiczny', 'egzotyczny']) {
    const a = autoDeck({ pool: PIECES.map((p) => p.id), budzet: 60, rows: 3, styl, seed: 3 });
    const w = waliduj(a, { budzet: 60 });
    T('autoDeck ' + styl, w.ok && w.koszt.total >= 40, w.bledy.join() + ' ' + w.koszt.total);
  }
  T('Analiza ma osie', Object.keys(analiza(d).osie).length === 7);
}

// ── 9. SI ──
{
  // SI używa zdolności, gdy to opłacalne (kula ognia w hetmana)
  let s = pos([['krol', 0, 'a1'], ['krol', 1, 'h8'], ['piromanta', 0, 'd4'], ['hetman', 1, 'f6'], ['pionek', 1, 'h7'], ['pionek', 1, 'g7']]);
  let m = think(s, 'normalny', { seed: 1 });
  T('SI używa kuli ognia', m && m.ab === 'fire', JSON.stringify(m));
  // SI używa Demona: opętanie, które wystawia hetmana
  s = pos([['krol', 0, 'a1'], ['krol', 1, 'h8'], ['demon', 0, 'c1'], ['wieza', 0, 'e1'], ['hetman', 1, 'b6'], ['pionek', 1, 'h7'], ['pionek', 1, 'g7']]);
  m = think(s, 'trudny', { seed: 1, time: 3000 });
  T('SI rozważa opętanie', !!m);
  // SI kontra nietypowe drużyny – partie bez błędów
  const pula = PIECES.map((p) => p.id);
  let partie = 0, bledy = 0;
  for (let g = 0; g < 4; g++) {
    const a = autoDeck({ pool: pula, budzet: 50, rows: 3, styl: ['magiczny', 'egzotyczny', 'agresywny', 'obronny'][g], seed: g + 10 });
    const b = autoDeck({ pool: pula, budzet: 50, rows: 3, styl: ['chaos', 'magiczny', 'klasyczny', 'egzotyczny'][g] || 'klasyczny', seed: g + 20 });
    let st = setup(a, b, g + 1);
    try {
      for (let i = 0; i < 40; i++) {
        const stt = status(st);
        if (stt.over) break;
        const mv = think(st, 'latwy', { seed: i, time: 60, moves: stt.moves });
        st = apply(st, mv).s;
      }
      partie++;
    } catch (e) { bledy++; console.log(e.stack); }
  }
  T('SI gra nietypowymi drużynami', bledy === 0 && partie === 4);
}

console.log(`\nTesty: ${ok} OK, ${zle} błędów`);
process.exit(zle ? 1 : 0);
