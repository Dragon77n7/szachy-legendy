// Decki (drużyny): koszt, podatek synergii, walidacja, analiza siły i automatyczne układanie.
import { SQ, seededRandom } from './core.js';
import { PIECES, D } from './pieces.js';
import { genPiece, buildCtx } from './movegen.js';

export const MAX_ZDOLNOSCI = 6; // ile figur ze zdolnościami bez dodatkowego podatku

// ── profil figury liczony z prawdziwego silnika (pusta plansza) ──
const PROFIL = {};
export function profil(id) {
  if (PROFIL[id]) return PROFIL[id];
  let ruchy = 0, bicia = 0, zasieg = 0, pola = 0;
  const def = D(id);
  for (let q = 0; q < 64; q++) {
    const s = { b: new Array(64).fill(null), turn: 0, ply: 0, hm: 0, ep: null, st: [], tr: [], last: [null, 'hetman'], seed: 1, uid: 0, dead: [[], []] };
    s.b[q] = { u: 1, t: id, c: 0, m: true, h: q, d: null, fz: 0, sh: 0, ar: false };
    const out = [];
    genPiece(s, buildCtx(s), q, s.b[q], out, { noExtra: true });
    const mv = out.filter((m) => m.k === 'n');
    ruchy += mv.length;
    // bicia: ustaw wroga na każdym polu kolejno (przybliżenie: liczymy pola zasięgu bicia)
    let bb = 0;
    for (let t = 0; t < 64; t++) {
      if (t === q) continue;
      s.b[t] = { u: 2, t: 'wieza', c: 1, m: true, h: t, d: null, fz: 0, sh: 0, ar: false };
      const o2 = [];
      genPiece(s, buildCtx(s), q, s.b[q], o2, { capOnly: true });
      if (o2.some((m) => m.cap && m.cap.includes(t))) bb++;
      s.b[t] = null;
    }
    bicia += bb;
    for (const m of mv) zasieg = Math.max(zasieg, Math.max(Math.abs((m.t & 7) - (q & 7)), Math.abs((m.t >> 3) - (q >> 3))));
    if (mv.length) pola++;
  }
  const r = { mob: ruchy / 64, bij: bicia / 64, zasieg, ruchome: pola / 64, zd: !!(def.fl && (def.fl.act || def.fl.post || def.fl.death || def.fl.onCap || def.fl.aura || def.fl.ranged || def.fl.spec === 'any' || def.fl.unc || def.fl.immune || def.fl.capMin || def.fl.adjOnly || def.fl.guardKing || def.fl.bridge || def.fl.immPawn)) };
  PROFIL[id] = r;
  return r;
}

export function nowyDeck(nazwa = 'Nowy deck', tryb = 'piaskownica', rows = 2) {
  const cells = new Array(rows * 8).fill(null);
  cells[4] = 'krol';
  for (let x = 0; x < 8; x++) cells[(rows - 1) * 8 + x] = 'pionek';
  return { id: 'd' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), nazwa, tryb, rows, cells };
}

// zmiana liczby rzędów z zachowaniem figur
export function zmienRzedy(deck, rows) {
  if (rows === deck.rows) return deck;
  const cells = new Array(rows * 8).fill(null);
  const front = deck.cells.slice((deck.rows - 1) * 8, deck.rows * 8);
  for (let x = 0; x < 8; x++) {
    cells[x] = deck.cells[x];
    cells[(rows - 1) * 8 + x] = front[x] || 'pionek';
  }
  if (rows === 3 && deck.rows === 3) for (let x = 0; x < 8; x++) cells[8 + x] = deck.cells[8 + x];
  return { ...deck, rows, cells };
}

export function policz(deck) {
  const n = {};
  for (const t of deck.cells) if (t) n[t] = (n[t] || 0) + 1;
  return n;
}

const ma = (n, ...ids) => ids.reduce((a, id) => a + (n[id] || 0), 0);

// Synergie: koszt > 0 to „podatek” doliczany do kosztu decku, koszt 0 to tylko informacja.
export const SYNERGIE = [
  { id: 'demonTel', nazwa: 'Otchłań i portal', opis: 'Teleporter przebija się przez zasłony, a Demon wyciąga obrońców – razem rozbijają każdą obronę.', ile: (n) => (n.demon && n.teleporter ? 1 : 0), koszt: 2 },
  { id: 'idioci', nazwa: 'Fabryka Hetmanów', opis: 'Kilku Idiotów to kilka darmowych Hetmanów w zapasie.', ile: (n) => Math.max(0, (n.idiota || 0) - 1), koszt: 2 },
  { id: 'murarze', nazwa: 'Mur nie do przejścia', opis: 'Dwóch Kamieniarzy potrafi zamknąć połowę planszy.', ile: (n) => Math.max(0, (n.kamieniarz || 0) - 1), koszt: 1 },
  { id: 'blazenParaliz', nazwa: 'Cyrk osobliwości', opis: 'Nietykalny Błazen razem z Meduzą lub Mnichem tworzy zaporę, której nie da się ruszyć.', ile: (n) => (n.blazen && (n.meduza || n.mnich) ? 1 : 0), koszt: 1 },
  { id: 'tarcze', nazwa: 'Podwójna ochrona', opis: 'Tarcze Kapłana i pancerze Płatnerza nakładają się.', ile: (n) => (n.kaplan && n.platnerz ? 1 : 0), koszt: 1 },
  { id: 'kontrolaZasieg', nazwa: 'Klatka i działa', opis: 'Figury kontrolujące ruch wroga razem z ciężkimi figurami dalekiego zasięgu.', ile: (n) => (ma(n, 'magLodu', 'meduza', 'mysliwy', 'wiedzma', 'kamieniarz', 'kat') >= 2 && ma(n, 'hetman', 'amazonka', 'kanclerz', 'kardynal', 'smok') >= 2 ? 1 : 0), koszt: 2 },
  { id: 'magia', nazwa: 'Przeciążenie magią', opis: `Każda figura ze zdolnością ponad ${MAX_ZDOLNOSCI} podnosi koszt decku.`, ile: (n) => Math.max(0, Object.entries(n).reduce((a, [id, k]) => a + (id !== 'krol' && profil(id).zd && !D(id).fl?.pawn ? k : 0), 0) - MAX_ZDOLNOSCI), koszt: 1 },
  { id: 'nekroBomba', nazwa: 'Armia samobójców', opis: 'Nekromanta i Hydra odnawiają piechotę poświęcaną przez Bombardierów.', ile: (n) => (n.bombardier && (n.nekromanta || n.hydra) ? 1 : 0), koszt: 1 },
  // informacyjne (bez kosztu)
  { id: 'gwardia', nazwa: 'Żelazna gwardia', opis: 'Gwardziści i Strażnicy przy Królu – trudno się przebić.', ile: (n) => (ma(n, 'gwardzista', 'straznik', 'golem', 'paladyn') >= 2 ? 1 : 0), koszt: 0 },
  { id: 'armaty', nazwa: 'Bateria', opis: 'Armaty i Moździerze potrzebują zasłon – dobrze działają z Kamieniarzem lub gęstą piechotą.', ile: (n) => (ma(n, 'armata', 'mozdzierz', 'balista') >= 1 && ma(n, 'kamieniarz', 'blazen', 'tarczownik') >= 1 ? 1 : 0), koszt: 0 },
  { id: 'piechota', nazwa: 'Marsz piechoty', opis: 'Bard lub Dowódca przyspieszają awans pionków.', ile: (n) => (ma(n, 'bard', 'dowodca') >= 1 ? 1 : 0), koszt: 0 },
  { id: 'lustroBestie', nazwa: 'Zwierciadło bestii', opis: 'Lustro kopiuje ruchy egzotycznych figur przeciwnika.', ile: (n) => (n.lustro ? 1 : 0), koszt: 0 },
];

export function koszt(deck) {
  const n = policz(deck);
  let base = 0;
  for (const [id, k] of Object.entries(n)) base += D(id).cost * k;
  const szczegoly = [];
  let podatek = 0;
  for (const sy of SYNERGIE) {
    const k = sy.ile(n);
    if (k > 0) {
      szczegoly.push({ ...sy, razy: k, suma: k * sy.koszt });
      podatek += k * sy.koszt;
    }
  }
  return { base, podatek, total: base + podatek, szczegoly };
}

// ctx: { budzet, inv (null = bez limitu kolekcji), rows (maks. odblokowane rzędy) }
export function waliduj(deck, ctx = {}) {
  const bledy = [];
  const n = policz(deck);
  if ((n.krol || 0) !== 1) bledy.push('Deck musi mieć dokładnie jednego Króla.');
  if (ctx.rows && deck.rows > ctx.rows) bledy.push(`Masz odblokowane tylko ${ctx.rows - 1} rząd(y) figur.`);
  const front = deck.cells.slice((deck.rows - 1) * 8, deck.rows * 8);
  if (front.some((t) => !t)) bledy.push('Pierwszy rząd (piechota) musi być pełny – puste pola zastąp Pionkami.');
  if (front.some((t) => t && !D(t).front)) bledy.push('W pierwszym rzędzie mogą stać tylko Pionki i figury piechoty.');
  if (front.includes('krol')) bledy.push('Król nie może stać w pierwszym rzędzie.');
  for (const [id, k] of Object.entries(n)) {
    const d = D(id);
    if (!d || d.token) { bledy.push('Nieznana figura: ' + id); continue; }
    if (k > d.max) bledy.push(`${d.n}: najwyżej ${d.max} w decku (masz ${k}).`);
    if (ctx.inv && k > (ctx.inv[id] || 0)) bledy.push(`${d.n}: posiadasz ${ctx.inv[id] || 0} szt., w decku jest ${k}.`);
  }
  const k = koszt(deck);
  if (ctx.budzet != null && k.total > ctx.budzet) bledy.push(`Koszt ${k.total} przekracza budżet ${ctx.budzet} pkt.`);
  return { ok: bledy.length === 0, bledy, koszt: k };
}

const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));

// Analiza drużyny – kilka osi zamiast jednej liczby
export function analiza(deck) {
  const n = policz(deck);
  let mob = 0, atak = 0, obrona = 0, kontrola = 0, zdol = 0, ochrona = 0, figury = 0, klasyczne = 0, daleko = 0, piech = 0;
  for (const [id, k] of Object.entries(n)) {
    if (id === 'krol') continue;
    const p = profil(id), d = D(id), fl = d.fl || {};
    figury += k;
    if (['hetman', 'wieza', 'goniec', 'skoczek', 'pionek'].includes(id)) klasyczne += k;
    if (fl.pawn) piech += k;
    mob += p.mob * k;
    atak += (fl.noCap ? 0 : p.bij * (1 + d.cost / 6)) * k;
    if (p.zasieg >= 4) daleko += k;
    if (p.zd) zdol += k * (1 + d.cost / 5);
    if (fl.guardKing || fl.aura === 'guard' || fl.capMin || fl.immPawn || fl.immune || d.kl === 'obronna' || fl.post === 'stone' || fl.act?.t === 'shield' || fl.act?.t === 'armor') obrona += k * 2;
    if (fl.aura === 'freeze' || fl.aura === 'pacify' || fl.post === 'stone' || ['freeze', 'hex', 'trap', 'pull'].includes(fl.act?.t) || fl.spec === 'any') kontrola += k * 2.5;
    kontrola += p.bij * k * 0.25;
  }
  // ochrona Króla: figury bezpośrednio przy Królu w ustawieniu
  const kq = deck.cells.indexOf('krol');
  if (kq >= 0) {
    const kx = kq % 8, ky = Math.floor(kq / 8);
    for (let i = 0; i < deck.cells.length; i++) {
      const t = deck.cells[i];
      if (!t || t === 'krol') continue;
      const x = i % 8, y = Math.floor(i / 8);
      if (Math.max(Math.abs(x - kx), Math.abs(y - ky)) === 1) ochrona += D(t).fl?.guardKing ? 22 : (D(t).kl === 'obronna' ? 16 : 11);
    }
  }
  const k = koszt(deck);
  const osie = {
    'Mobilność': clamp(mob / Math.max(1, figury) * 9),
    'Siła ataku': clamp(atak * 0.32),
    'Obrona': clamp(obrona * 5 + piech * 3),
    'Kontrola pól': clamp(kontrola * 2.2),
    'Zdolności': clamp(zdol * 3.2),
    'Ochrona Króla': clamp(ochrona),
    'Synergia': clamp(k.szczegoly.length * 18),
  };
  const uwagi = [];
  if (figury - piech < 4) uwagi.push('Mało figur poza piechotą – łatwo zostać przytłoczonym.');
  if (daleko === 0) uwagi.push('Brak figur dalekiego zasięgu – trudno będzie atakować odległe cele.');
  if (klasyczne <= 8 && figury > 10) uwagi.push('Prawie bez klasycznych figur – drużyna zależy od zdolności (podatna na Paladynów, Meduzę i Mnicha).');
  if (zdol >= 10) uwagi.push('Bardzo dużo zdolności: pamiętaj o odnowieniach – jednej tury nie wykorzystasz dwa razy.');
  if (ochrona < 25) uwagi.push('Król ma słabą osłonę na starcie.');
  if ((n.armata || 0) + (n.mozdzierz || 0) + (n.balista || 0) >= 2 && piech < 6) uwagi.push('Działa potrzebują zasłon – przy małej liczbie figur stracą siłę.');
  if (!uwagi.length) uwagi.push('Zrównoważony skład bez wyraźnych słabości.');
  return { osie, uwagi, koszt: k, figury };
}

// ── automatyczne układanie decku ──
export const STYLE = {
  klasyczny: { nazwa: 'Klasyczny', w: { klasyczna: 3, piechota: 1, skoczek: 1, dalekosiezna: 1, strzelec: 0.5, mistyczna: 0.3, obronna: 0.8, chaos: 0.3 } },
  obronny: { nazwa: 'Obronny', w: { klasyczna: 1, piechota: 1.2, skoczek: 0.6, dalekosiezna: 0.7, strzelec: 1, mistyczna: 1, obronna: 3, chaos: 0.5 } },
  agresywny: { nazwa: 'Agresywny', w: { klasyczna: 1.2, piechota: 0.6, skoczek: 1.6, dalekosiezna: 2.2, strzelec: 1, mistyczna: 0.6, obronna: 0.4, chaos: 1.4 } },
  magiczny: { nazwa: 'Zdolności', w: { klasyczna: 0.6, piechota: 0.6, skoczek: 0.6, dalekosiezna: 0.8, strzelec: 1, mistyczna: 3, obronna: 1, chaos: 2 } },
  egzotyczny: { nazwa: 'Egzotyczny', w: { klasyczna: 0.4, piechota: 1, skoczek: 2.4, dalekosiezna: 1.8, strzelec: 1.2, mistyczna: 1, obronna: 0.8, chaos: 1.6 } },
};

// pool: lista dostępnych id; inv: limity sztuk (null = maks. z zasad); must: figury, które muszą się znaleźć
export function autoDeck({ pool, budzet, rows = 2, styl = 'klasyczny', seed = 1, inv = null, must = [], nazwa = 'Automatyczny' }) {
  const rng = seededRandom(seed);
  const W = STYLE[styl]?.w || STYLE.klasyczny.w;
  const limit = (id) => Math.min(D(id).max, inv ? (inv[id] || 0) : D(id).max);
  const deck = nowyDeck(nazwa, inv ? 'kampania' : 'piaskownica', rows);
  const cnt = { krol: 1, pionek: 8 };
  const frontRow = (rows - 1) * 8;
  const front = new Array(8).fill('pionek');
  const back = [];
  const dostepne = pool.filter((id) => id !== 'krol' && D(id) && !D(id).token && limit(id) > 0);
  const kosztTeraz = () => {
    const d = { ...deck, cells: deck.cells.slice() };
    for (let x = 0; x < 8; x++) d.cells[frontRow + x] = front[x];
    let i = 0;
    for (let r = 0; r < rows - 1; r++) for (let x = 0; x < 8; x++) { const q = r * 8 + x; if (q !== 4) d.cells[q] = back[i++] || null; }
    return { d, k: koszt(d).total };
  };
  const slotyTyl = (rows - 1) * 8 - 1;
  // obowiązkowe
  for (const id of must) {
    if (!dostepne.includes(id) && !pool.includes(id)) continue;
    if (D(id).front && styl !== 'klasyczny' && front.filter((t) => t !== 'pionek').length < 3 && rng() < 0.5) {
      const i = front.indexOf('pionek');
      front[i] = id;
    } else back.push(id);
    cnt[id] = (cnt[id] || 0) + 1;
  }
  // nie przekraczaj budżetu już na starcie (bot w kampanii może mieć mały budżet)
  while (kosztTeraz().k > budzet && back.length) { const id = back.pop(); cnt[id]--; }
  // piechota w pierwszym rzędzie (style nieklasyczne czasem wymieniają pionki)
  const frontOpcje = dostepne.filter((id) => D(id).front && id !== 'pionek');
  if (styl !== 'klasyczny' && frontOpcje.length) {
    const ile = Math.floor(rng() * 3);
    for (let i = 0; i < ile; i++) {
      const id = frontOpcje[Math.floor(rng() * frontOpcje.length)];
      if ((cnt[id] || 0) >= limit(id)) continue;
      const j = [0, 7, 1, 6, 2, 5, 3, 4].find((x) => front[x] === 'pionek' && rng() < 0.6);
      if (j === undefined) continue;
      front[j] = id;
      cnt[id] = (cnt[id] || 0) + 1;
      if (kosztTeraz().k > budzet * 0.4 + 8) { front[j] = 'pionek'; cnt[id]--; }
    }
  }
  // figury z tyłu
  let proby = 0;
  while (back.length < slotyTyl && proby++ < 200) {
    const { k } = kosztTeraz();
    const zostalo = budzet - k;
    if (zostalo <= 0) break;
    const wolne = slotyTyl - back.length;
    const cel = zostalo / Math.max(1, Math.min(wolne, rows === 2 ? 7 : 9));
    const kand = dostepne.filter((id) => (cnt[id] || 0) < limit(id) && D(id).cost <= zostalo && D(id).cost > 0);
    if (!kand.length) break;
    const wagi = kand.map((id) => {
      const d = D(id);
      let w = (W[d.kl] || 1) * Math.exp(-Math.abs(d.cost - cel) / 2.2);
      if (d.front) w *= 0.35; // piechota raczej z przodu
      w *= 0.6 + rng() * 0.8;
      return w;
    });
    let r = rng() * wagi.reduce((a, b) => a + b, 0);
    let wyb = kand[0];
    for (let i = 0; i < kand.length; i++) { r -= wagi[i]; if (r <= 0) { wyb = kand[i]; break; } }
    back.push(wyb);
    cnt[wyb] = (cnt[wyb] || 0) + 1;
    if (kosztTeraz().k > budzet) { back.pop(); cnt[wyb]--; }
  }
  // rozstawienie: daleki zasięg na skrzydła tylnego rzędu, obrońcy przy Królu
  const ocena = (id) => {
    const d = D(id), p = profil(id);
    let v = p.zasieg * 2 + p.mob;
    if (d.fl?.guardKing || d.kl === 'obronna') v -= 30;
    return v;
  };
  back.sort((a, b) => D(b).cost - D(a).cost);
  const pozycje = [];
  // pola przy Królu najpierw dla obrońców
  const tylne = [3, 5, 2, 6, 1, 7, 0].map((x) => x);
  const drugie = rows === 3 ? [11, 12, 10, 13, 9, 14, 8, 15] : [];
  const obroncy = back.filter((id) => D(id).fl?.guardKing || D(id).kl === 'obronna');
  const reszta = back.filter((id) => !obroncy.includes(id)).sort((a, b) => ocena(b) - ocena(a));
  const cells = deck.cells.slice();
  for (let x = 0; x < 8; x++) cells[frontRow + x] = front[x];
  const wolneTyl = tylne.slice();
  const wolneDrugie = drugie.slice();
  for (const id of obroncy) {
    const q = wolneDrugie.length ? wolneDrugie.shift() : wolneTyl.shift();
    if (q !== undefined) cells[q] = id;
  }
  // daleki zasięg do tylnego rzędu (od skrzydeł), krótszy do drugiego rzędu
  const zKrawedzi = [0, 7, 1, 6, 2, 5, 3];
  for (const id of reszta) {
    const p = profil(id);
    let q;
    if (rows === 3 && p.zasieg <= 2 && wolneDrugie.length) q = wolneDrugie.shift();
    else {
      const opcje = zKrawedzi.filter((x) => wolneTyl.includes(x));
      q = opcje.length ? opcje[0] : wolneDrugie.shift();
      if (opcje.length) wolneTyl.splice(wolneTyl.indexOf(q), 1);
    }
    if (q === undefined) q = wolneTyl.shift() ?? wolneDrugie.shift();
    if (q !== undefined) cells[q] = id;
  }
  pozycje.length = 0;
  return { ...deck, cells };
}

export function klasycznyDeck(rows = 2) {
  const d = nowyDeck('Klasyczny', 'piaskownica', rows);
  ['wieza', 'skoczek', 'goniec', 'hetman', 'krol', 'goniec', 'skoczek', 'wieza'].forEach((t, x) => (d.cells[x] = t));
  return d;
}

export function wszystkieId() {
  return PIECES.map((p) => p.id);
}

export { SQ };
