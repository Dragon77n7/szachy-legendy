// Główny moduł interfejsu: menu i wszystkie ekrany.
import { PIECES, D, KLASY, LISTA } from './engine/pieces.js';
import { genPiece, buildCtx } from './engine/movegen.js';
import { nowyDeck, zmienRzedy, policz, koszt, waliduj, analiza, autoDeck, STYLE, klasycznyDeck } from './engine/deck.js';
import { ETAPY, ROZDZIALY, ekwipunek, dostepnyEtap, deckBota, dialog, PORADY } from './engine/campaign.js';
import { Magazyn } from './zapis.js';
import { Gra } from './ui/gra.js';
import { siec } from './siec.js';
import { svgFigury } from './ui/art.js';
import { h, $, ikona, modal, potwierdz, toast, zamknijModal, dzwiek, ustawDzwiek, nazwaKlasy, POZIOM_PL } from './ui/wspolne.js';

const M = new Magazyn();
ustawDzwiek(M.ustawienia());
const app = $('#app');
let aktywnaGra = null;
let ostatniRozdzial = null;

function ekran(...dzieci) {
  if (aktywnaGra) { aktywnaGra.zniszcz(); aktywnaGra = null; }
  zamknijModal();
  app.innerHTML = '';
  app.append(...dzieci);
}
const naglowek = (tytul, ...prawe) => h('div', { class: 'gora' }, h('button', { class: 'btn male', onclick: menu }, '← Menu'), h('h2', {}, tytul), ...prawe);

function stanKampanii() {
  const ukonczone = M.postep().ukonczone;
  const { inv, rzedy } = ekwipunek(ukonczone);
  const ile = Object.values(ukonczone).filter(Boolean).length;
  const nastepny = ETAPY.find((e) => !ukonczone[e.nr]) || ETAPY[99];
  return { ukonczone, inv, rzedy, ile, nastepny, budzet: nastepny.budzet, odblokowane: Object.keys(inv).filter((k) => inv[k] > 0).length };
}

// ═════════════ MENU ═════════════
function menu() {
  const figurki = ['krol', 'blazen', 'demon', 'wielblad', 'teleporter', 'kamieniarz', 'idiota', 'hetman'];
  ekran(h('div', { class: 'menu' },
    h('div', { class: 'figurki' }, ...figurki.map((t, i) => h('div', { style: { animationDelay: i * 0.2 + 's' }, html: svgFigury(t, i % 2) }))),
    h('h1', {}, 'Szachy: Legendy Planszy'),
    h('div', { class: 'pod' }, 'Sto figur. Jeden Król. Nieskończenie wiele kombinacji.'),
    h('button', { class: 'btn glowny', onclick: kampania }, '⚔ Kampania'),
    h('button', { class: 'btn', onclick: piaskownica }, '🏖 Piaskownica'),
    h('button', { class: 'btn', onclick: onlineEkran }, '🌐 Gra online'),
    h('button', { class: 'btn', onclick: () => kolekcja() }, '📖 Kolekcja figur'),
    h('button', { class: 'btn', onclick: decki }, '🗂 Moje Decki'),
    h('button', { class: 'btn', onclick: zasady }, '📜 Zasady gry'),
    h('button', { class: 'btn', onclick: ustawienia }, '⚙ Ustawienia'),
    h('div', { class: 'stopka' }, 'Wersja 1.2 · kampania i piaskownica z botem, gra online ze znajomym · postęp zapisuje się automatycznie')));
}

// ═════════════ KOLEKCJA ═════════════
function diagram(id) {
  const s = { b: new Array(64).fill(null), turn: 0, ply: 0, hm: 0, ep: null, st: [], tr: [], last: [null, 'skoczek'], seed: 1, uid: 9, dead: [[], []] };
  const q0 = 27;
  s.b[q0] = { u: 1, t: id, c: 0, m: true, h: q0, d: null, fz: 0, sh: 0, ar: false };
  if (id === 'pionek' || id === 'idiota' || id === 'pikinier' || id === 'zwiadowca') s.b[q0].m = false;
  const przeszkody = ['konikPolny', 'kangur', 'armata', 'mozdzierz', 'balista'].includes(id) ? [43, 29, 13, 41] : [];
  for (const q of przeszkody) s.b[q] = { u: 50 + q, t: 'pionek', c: 0, m: true, h: q, d: null, fz: 0, sh: 0, ar: false };
  const out = [];
  genPiece(s, buildCtx(s), q0, s.b[q0], out, { noExtra: true });
  const ruch = new Set(out.filter((m) => m.k === 'n' && !m.cap).map((m) => m.t));
  const bicie = new Set();
  for (let t = 0; t < 64; t++) {
    if (t === q0 || s.b[t]) continue;
    s.b[t] = { u: 2, t: 'wieza', c: 1, m: true, h: t, d: null, fz: 0, sh: 0, ar: false };
    const o2 = [];
    genPiece(s, buildCtx(s), q0, s.b[q0], o2, { capOnly: true });
    if (o2.some((m) => m.cap && m.cap.includes(t))) bicie.add(t);
    s.b[t] = null;
  }
  const g = h('div', { class: 'diagram' });
  for (let rz = 7; rz >= 0; rz--) for (let x = 0; x < 8; x++) {
    const q = rz * 8 + x;
    let cls = (x + rz) % 2 ? 'j' : 'c';
    if (ruch.has(q) && bicie.has(q)) cls += ' mx'; else if (ruch.has(q)) cls += ' m'; else if (bicie.has(q)) cls += ' x';
    const c = h('div', { class: cls });
    if (q === q0) { c.classList.add('s'); c.innerHTML = svgFigury(id, 0); }
    if (przeszkody.includes(q)) { c.classList.add('s'); c.innerHTML = svgFigury('pionek', 0); }
    g.append(c);
  }
  return h('div', {}, g, h('div', { class: 'legenda' }, '● zielone – ruch · ◯ czerwone – bicie · oba – ruch i bicie' + (przeszkody.length ? ' · pionki to przykładowe przeszkody' : '') + (id === 'lustro' ? ' · Lustro pokazane z ruchem Skoczka przeciwnika' : '') + (id === 'blazen' ? ' · Błazen może stanąć na każdym wolnym polu' : '')));
}

function kartaFigury(id, inv = null) {
  const d = D(id);
  const tresc = h('div', { class: 'szczegoly' },
    h('div', {}, h('div', { class: 'duza', html: svgFigury(id, 0) }), h('div', { style: { display: 'flex', gap: '6px', marginTop: '6px' } }, ikona(id, 1, 'ik'))),
    h('div', {},
      h('div', { class: 'cechy' },
        h('b', {}, 'Klasa'), h('span', {}, nazwaKlasy(id)),
        h('b', {}, 'Koszt'), h('span', {}, d.cost + ' pkt'),
        h('b', {}, 'Limit w decku'), h('span', {}, String(d.max)),
        h('b', {}, 'Rola'), h('span', {}, d.rola),
        h('b', {}, 'Pierwszy rząd'), h('span', {}, d.front ? 'tak – może zastąpić Pionka' : 'nie'),
        inv ? h('b', {}, 'Posiadasz') : null, inv ? h('span', {}, `${inv[id] || 0} szt. (kampania)`) : null),
      h('p', { class: 'opis-ruchu' }, h('b', {}, 'Ruch: '), d.ruch),
      ...d.zd.map(([n, t]) => h('div', { class: 'zdolnosc' }, h('b', {}, n + ': '), t)),
      h('p', { style: { fontStyle: 'italic', color: 'var(--szary)' } }, d.opis),
      h('div', { class: 'plus' }, '＋ ' + d.plus), h('div', { class: 'minus' }, '－ ' + d.minus),
      diagram(id)));
  return tresc;
}

function pokazFigure(id, inv) {
  modal(D(id).n, kartaFigury(id, inv), [{ t: 'Zamknij' }], { szerokosc: '820px' });
}

function kolekcja(tylkoPosiadane = false) {
  const { inv } = stanKampanii();
  let filtrKl = '', szukaj = '', sort = 'kampania';
  const siatka = h('div', { class: 'siatka' });
  const kolejnosc = ['krol', 'pionek', 'skoczek', 'goniec', 'wieza', ...ETAPY.map((e) => e.nagroda.figura).filter(Boolean)];
  const odswiez = () => {
    siatka.innerHTML = '';
    let lista = PIECES.map((p) => p.id);
    if (sort === 'kampania') lista = kolejnosc.filter((id, i) => kolejnosc.indexOf(id) === i);
    else if (sort === 'koszt') lista.sort((a, b) => D(a).cost - D(b).cost || D(a).n.localeCompare(D(b).n, 'pl'));
    else lista.sort((a, b) => D(a).n.localeCompare(D(b).n, 'pl'));
    for (const id of lista) {
      const d = D(id);
      if (filtrKl && d.kl !== filtrKl) continue;
      if (szukaj && !(d.n + ' ' + d.ruch + ' ' + d.zd.map((z) => z.join(' ')).join(' ')).toLowerCase().includes(szukaj)) continue;
      const mam = (inv[id] || 0) > 0;
      if (tylkoPosiadane && !mam) continue;
      siatka.append(h('div', { class: 'kafel' + (mam ? '' : ' zablokowana'), onclick: () => pokazFigure(id, inv), title: mam ? '' : 'Zablokowana w kampanii (dostępna w Piaskownicy)' },
        h('span', { class: 'koszt' }, String(d.cost)),
        mam ? h('span', { class: 'posiadane' }, '×' + inv[id]) : h('span', { class: 'klodka' }, '🔒'),
        ikona(id, 0), h('div', { class: 'n' }, d.n), h('div', { class: 'k' }, nazwaKlasy(id))));
    }
  };
  const filtry = h('div', { class: 'filtry' },
    h('input', { placeholder: '🔍 Szukaj figury lub zdolności…', oninput: (e) => { szukaj = e.target.value.toLowerCase(); odswiez(); }, style: { width: '260px' } }),
    h('select', { onchange: (e) => { filtrKl = e.target.value; odswiez(); } }, h('option', { value: '' }, 'Wszystkie klasy'), ...Object.entries(KLASY).map(([k, v]) => h('option', { value: k }, v))),
    h('select', { onchange: (e) => { sort = e.target.value; odswiez(); } }, h('option', { value: 'kampania' }, 'Kolejność kampanii'), h('option', { value: 'koszt' }, 'Wg kosztu'), h('option', { value: 'nazwa' }, 'Alfabetycznie')),
    h('label', {}, h('input', { type: 'checkbox', checked: tylkoPosiadane, onchange: (e) => { tylkoPosiadane = e.target.checked; odswiez(); } }), ' tylko odblokowane w kampanii'),
    h('span', { style: { color: 'var(--szary)', marginLeft: 'auto' } }, `Odblokowane w kampanii: ${Object.keys(inv).filter((k) => inv[k] > 0).length}/100 · w Piaskownicy dostępne są wszystkie`));
  ekran(naglowek('Kolekcja figur (100)'), filtry, h('div', { class: 'przewijane' }, siatka));
  odswiez();
}

// ═════════════ DECKI ═════════════
function miniPodglad(deck) {
  const g = h('div', { class: 'mini' });
  for (let r = deck.rows - 1; r >= 0; r--) for (let x = 0; x < 8; x++) {
    const t = deck.cells[r * 8 + x];
    g.append(h('div', { html: t ? svgFigury(t, 0) : '' }));
  }
  return g;
}

function kontekstDecku(deck) {
  if (deck.tryb === 'kampania') {
    const k = stanKampanii();
    return { budzet: k.budzet, inv: k.inv, rows: k.rzedy };
  }
  return { budzet: deck.budzet || null, inv: null, rows: 3 };
}

function decki() {
  const lista = h('div', { class: 'decki-lista' });
  const odswiez = () => {
    lista.innerHTML = '';
    const wszystkie = M.decki();
    if (!wszystkie.length) lista.append(h('div', { style: { color: 'var(--szary)', padding: '20px' } }, 'Nie masz jeszcze żadnego decku. Utwórz pierwszy – do Kampanii (z odblokowanych figur) albo do Piaskownicy (ze wszystkich 100 figur).'));
    for (const d of wszystkie) {
      const w = waliduj(d, kontekstDecku(d));
      lista.append(h('div', { class: 'deck-kafel' },
        h('h3', {}, d.nazwa, h('span', { class: 'znaczek-tryb ' + d.tryb }, d.tryb === 'kampania' ? 'Kampania' : 'Piaskownica')),
        miniPodglad(d),
        h('div', { style: { fontSize: '13px' } }, `Koszt: ${w.koszt.total} pkt${w.koszt.podatek ? ` (w tym podatek synergii ${w.koszt.podatek})` : ''} · rzędy figur: ${d.rows - 1}`),
        h('div', { class: w.ok ? 'ok' : 'bledy' }, w.ok ? '✔ Gotowy do gry' : '✖ ' + w.bledy[0]),
        h('div', { class: 'przyciski', style: { marginTop: '8px' } },
          h('button', { class: 'btn male', onclick: () => edytor(d) }, '✎ Edytuj'),
          h('button', { class: 'btn male', onclick: () => { M.duplikuj(d.id); odswiez(); toast('Skopiowano deck.'); } }, '⧉ Duplikuj'),
          h('button', { class: 'btn male czerwony', onclick: () => potwierdz('Usunąć deck?', `Deck „${d.nazwa}” zostanie usunięty.`, () => { M.usunDeck(d.id); odswiez(); }) }, '🗑 Usuń'))));
    }
  };
  const nowy = () => {
    const k = stanKampanii();
    modal('Nowy deck', h('div', {}, h('p', {}, 'Do jakiego trybu ma służyć deck?'),
      h('p', { style: { fontSize: '14px', color: 'var(--szary)' } }, `Kampania: tylko odblokowane figury (${k.odblokowane}/100) i tyle kopii, ile posiadasz. Budżet: ${k.budzet} pkt.`),
      h('p', { style: { fontSize: '14px', color: 'var(--szary)' } }, 'Piaskownica: wszystkie 100 figur, budżet ustalasz przy starcie partii.')),
    [{ t: 'Anuluj' }, { t: 'Kampania', cls: 'glowny', fn: () => edytor(nowyDeck('Mój deck kampanii', 'kampania', 2)) }, { t: 'Piaskownica', cls: 'glowny', fn: () => { const d = nowyDeck('Mój deck', 'piaskownica', 2); d.budzet = 39; edytor(d); } }]);
  };
  ekran(naglowek('Moje Decki', h('button', { class: 'btn glowny', onclick: nowy }, '+ Nowy deck')), h('div', { class: 'przewijane' }, lista));
  odswiez();
}

function edytor(deckWe, powrot = decki) {
  let deck = JSON.parse(JSON.stringify(deckWe));
  let wybrana = null;
  let zmiany = false;
  let filtr = '', szukaj = '';
  const kamp = deck.tryb === 'kampania';
  const k = stanKampanii();
  const limit = (id) => Math.min(D(id).max, kamp ? (k.inv[id] || 0) : D(id).max);
  const uklad = h('div', { class: 'uklad' });
  const paleta = h('div', { class: 'lista' });
  const podsum = h('div', { class: 'karta' });
  const anal = h('div', { class: 'karta' });
  const budzetInput = h('input', { type: 'number', min: 5, max: 200, value: deck.budzet || 39, style: { width: '80px' }, oninput: (e) => { deck.budzet = +e.target.value; zmiany = true; odswiez(); } });
  const ustaw = (i, id) => {
    const front = Math.floor(i / 8) === deck.rows - 1;
    if (id && front && !D(id).front) { toast(`${D(id).n} nie może stać w pierwszym rzędzie – tu tylko piechota.`); return false; }
    if (id === 'krol') { const st = deck.cells.indexOf('krol'); if (st >= 0) deck.cells[st] = null; }
    if (id && id !== 'krol' && (policz(deck)[id] || 0) >= limit(id) && deck.cells[i] !== id) { toast(kamp ? `Masz tylko ${limit(id)} szt. figury ${D(id).n}.` : `Limit: ${D(id).max} szt. w decku.`); return false; }
    if (!id && deck.cells[i] === 'krol') { toast('Króla nie można usunąć – przeciągnij go na inne pole.'); return false; }
    deck.cells[i] = id || (front ? 'pionek' : null);
    zmiany = true;
    return true;
  };
  const odswiez = () => {
    // układ
    uklad.innerHTML = '';
    for (let r = deck.rows - 1; r >= 0; r--) for (let x = 0; x < 8; x++) {
      const i = r * 8 + x;
      const t = deck.cells[i];
      const slot = h('div', {
        class: 'slot ' + ((x + r) % 2 ? 'j' : 'c') + (r === deck.rows - 1 ? ' front' : ''), draggable: !!t,
        title: t ? D(t).n + ' – kliknij, aby usunąć (lub przeciągnij)' : 'Puste pole',
        onclick: () => { if (wybrana) { if (ustaw(i, wybrana)) odswiez(); } else if (t) { if (ustaw(i, null)) odswiez(); } },
        oncontextmenu: (e) => { e.preventDefault(); if (t) { pokazFigure(t, kamp ? k.inv : null); } },
        ondragstart: (e) => e.dataTransfer.setData('text', 'slot:' + i),
        ondragover: (e) => { e.preventDefault(); slot.classList.add('cel'); },
        ondragleave: () => slot.classList.remove('cel'),
        ondrop: (e) => {
          e.preventDefault();
          const d = e.dataTransfer.getData('text');
          if (d.startsWith('slot:')) {
            const j = +d.slice(5);
            const a = deck.cells[j], b = deck.cells[i];
            const fi = Math.floor(i / 8) === deck.rows - 1, fj = Math.floor(j / 8) === deck.rows - 1;
            if ((a && fi && !D(a).front) || (b && fj && !D(b).front)) { toast('W pierwszym rzędzie mogą stać tylko figury piechoty.'); odswiez(); return; }
            deck.cells[i] = a; deck.cells[j] = b || (fj ? 'pionek' : null);
            zmiany = true;
          } else ustaw(i, d);
          odswiez();
        },
      }, t ? h('div', { html: svgFigury(t, 0), style: { width: '100%', height: '100%' } }) : null, t && t !== 'krol' ? h('span', { class: 'c-koszt' }, String(D(t).cost)) : null);
      uklad.append(slot);
    }
    // paleta
    paleta.innerHTML = '';
    const n = policz(deck);
    for (const p of PIECES) {
      const id = p.id;
      if (filtr === 'front' ? !p.front : filtr && p.kl !== filtr) continue;
      if (szukaj && !p.n.toLowerCase().includes(szukaj)) continue;
      const lim = limit(id);
      if (kamp && lim === 0 && !szukaj) continue;
      const uzyte = n[id] || 0;
      paleta.append(h('div', {
        class: 'el' + (wybrana === id ? ' wybrana' : '') + (uzyte >= lim ? ' brak' : ''), draggable: true,
        ondragstart: (e) => e.dataTransfer.setData('text', id),
        onclick: () => { wybrana = wybrana === id ? null : id; odswiez(); },
        oncontextmenu: (e) => { e.preventDefault(); pokazFigure(id, kamp ? k.inv : null); },
        title: p.ruch,
      }, ikona(id, 0), h('div', { class: 'info' }, h('div', {}, p.n), h('small', {}, `${p.cost} pkt · ${uzyte}/${lim}${p.front ? ' · piechota' : ''}`)),
      h('button', { class: 'opis-btn', title: 'Opis figury', onclick: (e) => { e.stopPropagation(); pokazFigure(id, kamp ? k.inv : null); } }, 'ⓘ')));
    }
    // podsumowanie
    const ctx = kamp ? { budzet: k.budzet, inv: k.inv, rows: k.rzedy } : { budzet: deck.budzet || null };
    const w = waliduj(deck, ctx);
    const kz = w.koszt;
    podsum.innerHTML = '';
    podsum.append(
      h('div', { style: { display: 'flex', alignItems: 'baseline', gap: '10px' } },
        h('span', { class: 'koszt-duzy' + (ctx.budzet && kz.total > ctx.budzet ? ' za-duzo' : '') }, `${kz.total}`),
        h('span', {}, ctx.budzet ? `/ ${ctx.budzet} pkt` : 'pkt'),
        kz.podatek ? h('span', { style: { color: '#ff9f9b', fontSize: '13px' } }, `(figury ${kz.base} + podatek synergii ${kz.podatek})`) : null),
      kamp ? h('div', { style: { fontSize: '13px', color: 'var(--szary)' } }, `Budżet kampanii na najbliższy etap (${k.nastepny.nr}): ${k.budzet} pkt`) : h('div', { style: { fontSize: '13px' } }, 'Budżet docelowy: ', budzetInput, ' pkt'),
      w.ok ? h('div', { class: 'ok' }, '✔ Deck jest poprawny') : h('div', { class: 'bledy' }, ...w.bledy.map((b) => h('div', {}, '✖ ' + b))));
    // analiza
    const a = analiza(deck);
    anal.innerHTML = '';
    anal.append(...[h('h3', {}, 'Analiza drużyny'),
      h('div', { class: 'osie' }, ...Object.entries(a.osie).flatMap(([nm, v]) => [h('span', {}, nm), h('div', { class: 'os' }, h('div', { style: { width: v + '%' } })), h('span', {}, String(v))])),
      ...a.uwagi.map((u) => h('div', { style: { fontSize: '13px', marginTop: '4px' } }, '• ' + u)),
      kz.szczegoly.length ? h('h3', { style: { marginTop: '10px' } }, 'Synergie') : null,
      ...kz.szczegoly.map((sy) => h('div', { class: 'synergia' + (sy.koszt ? ' podatek' : '') }, h('b', {}, sy.nazwa), sy.koszt ? ` (+${sy.suma} pkt)` : '', h('br'), sy.opis))].filter(Boolean));
  };
  const zapisz = () => {
    if (!deck.nazwa.trim()) deck.nazwa = 'Deck bez nazwy';
    M.zapiszDeck(deck);
    zmiany = false;
    toast('Zapisano deck „' + deck.nazwa + '”.');
  };
  const wyjdz = () => { if (zmiany) potwierdz('Niezapisane zmiany', 'Wyjść bez zapisywania?', powrot); else powrot(); };
  let styl = 'klasyczny';
  const auto = () => {
    const budzet = kamp ? k.budzet : (deck.budzet || 39);
    const pool = kamp ? Object.keys(k.inv).filter((id) => k.inv[id] > 0) : LISTA;
    const nowy = autoDeck({ pool, budzet, rows: deck.rows, styl, seed: (Math.random() * 1e9) | 0, inv: kamp ? k.inv : null });
    deck.cells = nowy.cells;
    zmiany = true;
    odswiez();
  };
  const rzedySel = h('div', { class: 'przelacznik' }, ...[2, 3].map((r) => h('button', {
    class: deck.rows === r ? 'on' : '', disabled: kamp && r > k.rzedy,
    title: kamp && r > k.rzedy ? 'Drugi rząd figur odblokujesz w kampanii (etap 20)' : '',
    onclick: () => { deck = { ...zmienRzedy(deck, r), nazwa: deck.nazwa, budzet: deck.budzet }; zmiany = true; rzedySel.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i + 2 === r)); odswiez(); },
  }, r === 2 ? '1 rząd figur' : '2 rzędy figur')));
  ekran(
    h('div', { class: 'gora' }, h('button', { class: 'btn male', onclick: wyjdz }, '← Wróć'), h('h2', {}, 'Edytor decku'),
      h('span', { class: 'znaczek-tryb ' + deck.tryb }, kamp ? 'Kampania' : 'Piaskownica'),
      h('button', { class: 'btn glowny', onclick: zapisz }, '💾 Zapisz')),
    h('div', { class: 'edytor' },
      h('div', { class: 'edytor-lewa' },
        h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' } },
          h('input', { value: deck.nazwa, maxlength: 40, oninput: (e) => { deck.nazwa = e.target.value; zmiany = true; }, style: { width: '240px', fontSize: '16px' } }),
          rzedySel,
          h('select', { onchange: (e) => { styl = e.target.value; } }, ...Object.entries(STYLE).map(([k2, v]) => h('option', { value: k2 }, 'Styl: ' + v.nazwa))),
          h('button', { class: 'btn male', onclick: auto }, '🎲 Ułóż automatycznie'),
          h('button', { class: 'btn male', onclick: () => { const r = deck.rows; deck = { ...nowyDeck(deck.nazwa, deck.tryb, r), id: deck.id, budzet: deck.budzet }; zmiany = true; odswiez(); } }, '🧹 Wyczyść')),
        h('div', { style: { fontSize: '13px', color: 'var(--szary)' } }, 'Kliknij figurę w palecie, a potem pole (albo przeciągnij). Kliknięcie figury na planszy ją usuwa. ⓘ lub prawy przycisk – opis figury. Niebieskie pola to pierwszy rząd – tylko piechota.'),
        h('div', { class: 'uklad-opis' }, h('span', {}, '↑ w stronę przeciwnika'), h('span', {}, 'Twój tylny rząd ↓')),
        uklad, podsum, anal),
      h('div', { class: 'paleta' },
        h('div', { style: { padding: '8px', display: 'flex', gap: '6px', flexWrap: 'wrap' } },
          h('input', { placeholder: '🔍 Szukaj…', style: { flex: 1 }, oninput: (e) => { szukaj = e.target.value.toLowerCase(); odswiez(); } }),
          h('select', { onchange: (e) => { filtr = e.target.value; odswiez(); } }, h('option', { value: '' }, 'Wszystkie'), h('option', { value: 'front' }, 'Pierwszy rząd'), ...Object.entries(KLASY).map(([k2, v]) => h('option', { value: k2 }, v)))),
        paleta)));
  odswiez();
}

// ═════════════ KAMPANIA ═════════════
function kampania() {
  const k = stanKampanii();
  let rozdz = ostatniRozdzial ?? Math.floor((k.nastepny.nr - 1) / 10);
  const tresc = h('div', {});
  const odswiez = () => {
    ostatniRozdzial = rozdz;
    tresc.innerHTML = '';
    const R = ROZDZIALY[rozdz];
    tresc.append(
      h('div', { class: 'rozdzialy' }, ...ROZDZIALY.map((r, i) => {
        const otwarty = dostepnyEtap(k.ukonczone, i * 10 + 1);
        return h('button', { class: 'btn male' + (i === rozdz ? ' aktywny' : ''), disabled: !otwarty, onclick: () => { rozdz = i; odswiez(); } }, `${i + 1}. ${r.nazwa}`);
      })),
      h('div', { class: 'rozdzial-opis' }, R.wstep),
      h('div', { class: 'etapy' }, ...ETAPY.slice(rozdz * 10, rozdz * 10 + 10).map((e) => {
        const otwarty = dostepnyEtap(k.ukonczone, e.nr);
        const uk = !!k.ukonczone[e.nr];
        const nag = e.nagroda;
        const opisNag = [nag.figura ? D(nag.figura).n : null, ...nag.kopie.map((c) => '+1 ' + D(c).n), nag.rzad ? '+ rząd figur' : null].filter(Boolean).join(', ');
        return h('div', { class: 'etap' + (otwarty ? '' : ' zamkniety') + (uk ? ' ukonczony' : '') + (e.boss ? ' boss' : '') + (e.nr === k.nastepny.nr && !uk ? ' blask' : ''), onclick: () => otwarty && odprawa(e) },
          uk ? h('span', { class: 'znak' }, '✔') : null,
          h('div', { class: 'nr' }, (e.boss ? '👑 Boss · ' : '') + 'Etap ' + e.nr),
          ikona(e.wyroznik, 1),
          h('div', { class: 'rywal' }, e.rywal),
          h('div', { class: 'poziom poziom-' + e.poziom }, POZIOM_PL[e.poziom]),
          h('div', { style: { fontSize: '11px', color: 'var(--szary)', marginTop: '3px' } }, '🎁 ' + (opisNag || '—')));
      })));
  };
  ekran(
    naglowek('Kampania',
      h('div', { style: { fontSize: '13px', textAlign: 'right' } }, `Etapy: ${k.ile}/100 · Figury: ${k.odblokowane}/100 · Budżet: ${k.budzet} pkt · Rzędy figur: ${k.rzedy - 1}`, h('div', { class: 'pasek-postepu' }, h('div', { style: { width: k.ile + '%' } }))),
      h('button', { class: 'btn male', onclick: () => kolekcja(true) }, '🎒 Ekwipunek'),
      h('button', { class: 'btn male', onclick: decki }, '🗂 Decki')),
    h('div', { class: 'przewijane' }, tresc));
  odswiez();
}

function odprawa(e) {
  const k = stanKampanii();
  const R = ROZDZIALY[e.rozdzial];
  const d = D(e.wyroznik);
  const pool = Object.keys(k.inv).filter((id) => k.inv[id] > 0);
  const ctx = { budzet: e.budzet, inv: k.inv, rows: Math.min(k.rzedy, e.rzedy) };
  const autoGracza = () => autoDeck({ pool, budzet: e.budzet, rows: ctx.rows, styl: 'klasyczny', seed: e.nr * 7 + 3, inv: k.inv, nazwa: 'Automatyczny' });
  const opcje = [{ id: 'auto', nazwa: 'Automatyczny deck z twojej kolekcji', ok: true, deck: null }];
  for (const dk of M.decki().filter((x) => x.tryb === 'kampania')) {
    const w = waliduj(dk, ctx);
    opcje.push({ id: dk.id, nazwa: dk.nazwa + ` (${w.koszt.total} pkt)`, ok: w.ok, blad: w.bledy[0], deck: dk });
  }
  let wybor = M.dane.ostatniDeckKampanii && opcje.find((o) => o.id === M.dane.ostatniDeckKampanii && o.ok) ? M.dane.ostatniDeckKampanii : 'auto';
  const nag = e.nagroda;
  const tresc = h('div', {},
    h('div', { style: { display: 'flex', gap: '14px', alignItems: 'center' } }, ikona(e.wyroznik, 1, 'ik'),
      h('div', {}, h('div', { class: 'serif', style: { fontSize: '20px' } }, e.rywal), h('div', { class: 'poziom-' + e.poziom }, `Poziom: ${POZIOM_PL[e.poziom]} · ${R.nazwa}`),
        h('div', { style: { fontSize: '14px' } }, `Twój budżet: ${e.budzet} pkt (rzędy figur: ${ctx.rows - 1}) · Budżet przeciwnika: ${e.budzetBota} pkt`))),
    ...dialog(e).map((l) => h('div', { class: 'dialog' }, l)),
    PORADY[e.nr] ? h('div', { class: 'porada' }, '💡 ' + PORADY[e.nr]) : null,
    h('div', { class: 'zdolnosc' }, h('b', {}, `Figura etapu – ${d.n}: `), d.ruch, ...d.zd.map(([n, t]) => [h('br'), h('b', {}, n + ': '), t]), ' ', h('a', { href: '#', onclick: (ev) => { ev.preventDefault(); pokazFigure(e.wyroznik, k.inv); } }, '(szczegóły)')),
    h('div', { style: { marginTop: '8px' } }, '🎁 Nagroda: ', [nag.figura ? `nowa figura: ${D(nag.figura).n}` : null, ...nag.kopie.map((c) => `kolejna kopia: ${D(c).n}`), nag.rzad ? 'drugi rząd figur i większy budżet' : null].filter(Boolean).join(', ') || '—', k.ukonczone[e.nr] ? ' (już zdobyta)' : ''),
    h('h3', { style: { marginTop: '14px' } }, 'Twój deck'),
    h('div', { class: 'wybor-decku' }, ...opcje.map((o) => h('label', { class: o.ok ? '' : 'zly', title: o.blad || '' },
      h('input', { type: 'radio', name: 'deck', disabled: !o.ok, checked: wybor === o.id, onchange: () => { wybor = o.id; } }),
      h('span', {}, o.nazwa), o.ok ? null : h('small', { class: 'bledy' }, ' – ' + o.blad)))));
  modal(`Etap ${e.nr}${e.boss ? ' – walka z bossem' : ''}`, tresc, [
    { t: 'Podgląd decku', fn: () => { const dk = wybor === 'auto' ? autoGracza() : opcje.find((o) => o.id === wybor).deck; podgladDecku(dk, () => odprawa(e)); return false; } },
    { t: 'Edytuj decki', fn: () => decki() },
    { t: 'Anuluj' },
    { t: '⚔ Graj!', cls: 'glowny', fn: () => {
      M.dane.ostatniDeckKampanii = wybor; M.zapisz();
      const dk = wybor === 'auto' ? autoGracza() : opcje.find((o) => o.id === wybor).deck;
      graj({
        deckGracza: dk, deckBota: deckBota(e), poziom: e.poziom, kolorGracza: 0, nazwaBota: e.rywal, tytul: `Kampania · Etap ${e.nr}`, tryb: 'kampania', porada: PORADY[e.nr],
        onKoniec: (wynik, gra) => koniecEtapu(e, wynik, gra),
      });
    } },
  ], { szerokosc: '720px' });
}

function podgladDecku(dk, wroc) {
  const a = analiza(dk);
  modal(dk.nazwa, h('div', {}, h('div', { class: 'deck-kafel' }, miniPodglad(dk)), h('div', {}, `Koszt: ${koszt(dk).total} pkt`),
    h('div', { class: 'osie', style: { marginTop: '8px' } }, ...Object.entries(a.osie).flatMap(([nm, v]) => [h('span', {}, nm), h('div', { class: 'os' }, h('div', { style: { width: v + '%' } })), h('span', {}, String(v))]))),
  [{ t: 'Wróć', fn: () => { setTimeout(wroc, 0); } }]);
}

function koniecEtapu(e, wynik, gra) {
  const juz = !!M.postep().ukonczone[e.nr];
  if (wynik.wygrana) {
    M.ukoncz(e.nr);
    const nag = e.nagroda;
    const nowe = [];
    if (!juz) {
      if (nag.figura) nowe.push({ id: nag.figura, txt: 'Nowa figura!' });
      for (const c of nag.kopie) nowe.push({ id: c, txt: 'Kolejna kopia' });
    }
    dzwiek.odblokowanie();
    const tresc = h('div', {},
      h('p', {}, `Pokonałeś: ${e.rywal} w ${wynik.ruchy} ${wynik.ruchy === 1 ? 'ruchu' : 'ruchach'}.`),
      juz ? h('p', { style: { color: 'var(--szary)' } }, 'Ten etap był już ukończony – nagroda została zdobyta wcześniej.') : null,
      nowe.length ? h('div', { class: 'nagroda' }, ...nowe.map((n) => h('div', { class: 'kafel blask' }, h('div', { style: { color: 'var(--zloto2)', fontSize: '13px' } }, n.txt), ikona(n.id, 0), h('div', { class: 'n' }, D(n.id).n), h('div', { class: 'k' }, `${D(n.id).cost} pkt · ${nazwaKlasy(n.id)}`)))) : null,
      !juz && nag.rzad ? h('div', { class: 'porada' }, '🏰 Odblokowano drugi rząd figur! Od teraz układasz figury w dwóch rzędach, a pierwszy rząd (piechota) przesuwa się do przodu. Budżet rośnie.') : null,
      !juz && nag.figura ? h('div', { class: 'zdolnosc' }, h('b', {}, D(nag.figura).n + ': '), D(nag.figura).ruch, ...D(nag.figura).zd.map(([n, t]) => [h('br'), h('b', {}, n + ': '), t])) : null,
      e.nr === 100 && !juz ? h('div', { class: 'porada' }, '🏆 Ukończyłeś całą kampanię! Wszystkie 100 figur jest twoje.') : null);
    modal('🏆 Zwycięstwo!', tresc, [
      nag.figura && !juz ? { t: 'Zobacz figurę', fn: () => { kampania(); setTimeout(() => pokazFigure(nag.figura, stanKampanii().inv), 50); } } : null,
      { t: 'Do kampanii', cls: 'glowny', fn: kampania },
    ].filter(Boolean), { zamykalne: false });
  } else {
    modal(wynik.remis ? 'Remis' : 'Porażka', h('p', {}, wynik.remis ? 'Partia zakończyła się remisem – aby zdobyć nagrodę, musisz wygrać.' : `${e.rywal} tym razem okazał się lepszy. Spróbuj innego decku albo innej taktyki!`),
      [{ t: 'Zostań przy planszy' }, { t: 'Do kampanii', fn: kampania }, { t: 'Spróbuj ponownie', cls: 'glowny', fn: () => odprawa(e) }]);
  }
}

// ═════════════ PIASKOWNICA ═════════════
function piaskownica() {
  const zap = M.piaskownica() || {};
  const o = { deckTy: 'auto:klasyczny', budzetTy: 39, rzedyTy: 2, deckBot: 'auto:agresywny', budzetBot: 39, rzedyBot: 2, poziom: 'normalny', kolor: 0, ...zap };
  const wszystkie = M.decki();
  const opcjeDecku = (wartosc) => [
    ...Object.entries(STYLE).map(([k, v]) => h('option', { value: 'auto:' + k, selected: wartosc === 'auto:' + k }, `Automatyczny – ${v.nazwa}`)),
    h('option', { value: 'klasyczny', selected: wartosc === 'klasyczny' }, 'Klasyczne szachy (39 pkt)'),
    ...wszystkie.map((d) => h('option', { value: d.id, selected: wartosc === d.id }, `Deck: ${d.nazwa} (${koszt(d).total} pkt)`)),
  ];
  const suwak = (klucz, etykieta) => {
    const wart = h('span', { class: 'wartosc' }, String(o[klucz]));
    return h('label', { class: 'pole-formularza' }, h('span', {}, etykieta, ': ', wart, ' pkt'),
      h('input', { type: 'range', min: 10, max: 150, step: 1, value: o[klucz], oninput: (e) => { o[klucz] = +e.target.value; wart.textContent = e.target.value; } }));
  };
  const przel = (klucz, opcje) => {
    const el = h('div', { class: 'przelacznik' });
    const rys = () => { el.innerHTML = ''; for (const [v, t] of opcje) el.append(h('button', { class: o[klucz] === v ? 'on' : '', onclick: () => { o[klucz] = v; rys(); } }, t)); };
    rys();
    return el;
  };
  const zbuduj = (wart, budzet, rzedy, seed) => {
    if (wart.startsWith('auto:')) return autoDeck({ pool: LISTA, budzet, rows: rzedy, styl: wart.slice(5), seed, nazwa: 'Automatyczny' });
    if (wart === 'klasyczny') return klasycznyDeck(rzedy);
    const d = M.deck(wart);
    return d ? (d.rows === rzedy ? d : zmienRzedy(d, rzedy)) : klasycznyDeck(rzedy);
  };
  const start = () => {
    M.zapiszPiaskownice(o);
    const seed = (Math.random() * 1e9) | 0;
    const dTy = zbuduj(o.deckTy, o.budzetTy, o.rzedyTy, seed);
    const dBot = zbuduj(o.deckBot, o.budzetBot, o.rzedyBot, seed + 1);
    const wTy = waliduj(dTy, { budzet: o.budzetTy });
    const wBot = waliduj(dBot, { budzet: o.budzetBot });
    if (!wTy.ok) { modal('Twój deck nie pasuje', h('div', {}, ...wTy.bledy.map((b) => h('div', { class: 'bledy' }, '✖ ' + b)), h('p', {}, 'Zwiększ swój budżet albo zmień deck.')), [{ t: 'OK' }]); return; }
    if (!wBot.ok) { modal('Deck bota nie pasuje', h('div', {}, ...wBot.bledy.map((b) => h('div', { class: 'bledy' }, '✖ ' + b)), h('p', {}, 'Zwiększ budżet bota albo zmień jego deck.')), [{ t: 'OK' }]); return; }
    const kolor = o.kolor === 2 ? (Math.random() < 0.5 ? 0 : 1) : o.kolor;
    graj({
      deckGracza: dTy, deckBota: dBot, poziom: o.poziom, kolorGracza: kolor, nazwaBota: 'Bot ' + POZIOM_PL[o.poziom], tytul: 'Piaskownica', tryb: 'piaskownica', cofanie: true,
      onKoniec: (wynik) => modal(wynik.remis ? 'Remis' : wynik.wygrana ? '🏆 Wygrana!' : 'Porażka', h('p', {}, `Partia trwała ${wynik.ruchy} ${wynik.ruchy === 1 ? 'ruch' : [2, 3, 4].includes(wynik.ruchy % 10) && ![12, 13, 14].includes(wynik.ruchy % 100) ? 'ruchy' : 'ruchów'}.`), [{ t: 'Zostań przy planszy' }, { t: 'Ustawienia partii', fn: piaskownica }, { t: 'Zagraj ponownie', cls: 'glowny', fn: start }]),
    });
  };
  const selTy = h('select', { onchange: (e) => { o.deckTy = e.target.value; const d = M.deck(o.deckTy); if (d) { o.rzedyTy = d.rows; } } }, ...opcjeDecku(o.deckTy));
  const selBot = h('select', { onchange: (e) => { o.deckBot = e.target.value; const d = M.deck(o.deckBot); if (d) { o.rzedyBot = d.rows; } } }, ...opcjeDecku(o.deckBot));
  const podglad = (kto) => {
    const dk = kto === 'ty' ? zbuduj(o.deckTy, o.budzetTy, o.rzedyTy, 7) : zbuduj(o.deckBot, o.budzetBot, o.rzedyBot, 8);
    podgladDecku(dk, piaskownica);
  };
  ekran(naglowek('Piaskownica'),
    h('div', { class: 'przewijane' },
      h('p', { style: { textAlign: 'center', color: 'var(--szary)', margin: '14px 20px 0' } }, 'Wszystkie 100 figur bez odblokowywania. Sam ustalasz budżety obu stron i poziom bota. Partie w Piaskownicy nie zmieniają postępu kampanii.'),
      h('div', { class: 'formularz' },
        h('div', { class: 'karta' }, h('h3', {}, '🧑 Ty'),
          h('label', { class: 'pole-formularza' }, 'Deck', selTy),
          suwak('budzetTy', 'Twój budżet'),
          h('div', { class: 'pole-formularza' }, 'Rzędy figur', przel('rzedyTy', [[2, '1 rząd'], [3, '2 rzędy']])),
          h('div', { class: 'pole-formularza' }, 'Kolor', przel('kolor', [[0, 'Białe'], [1, 'Czarne'], [2, 'Losowo']])),
          h('button', { class: 'btn male', onclick: () => podglad('ty') }, '👁 Podgląd decku')),
        h('div', { class: 'karta' }, h('h3', {}, '🤖 Bot'),
          h('label', { class: 'pole-formularza' }, 'Deck bota', selBot),
          suwak('budzetBot', 'Budżet bota'),
          h('div', { class: 'pole-formularza' }, 'Rzędy figur', przel('rzedyBot', [[2, '1 rząd'], [3, '2 rzędy']])),
          h('div', { class: 'pole-formularza' }, 'Trudność', przel('poziom', [['latwy', 'Łatwy'], ['normalny', 'Normalny'], ['trudny', 'Trudny']])),
          h('button', { class: 'btn male', onclick: () => podglad('bot') }, '👁 Podgląd decku bota'))),
      h('div', { style: { textAlign: 'center', paddingBottom: '30px', display: 'flex', gap: '10px', justifyContent: 'center' } },
        h('button', { class: 'btn', onclick: () => { M.zapiszPiaskownice(o); edytor(Object.assign(nowyDeck('Deck piaskownicy', 'piaskownica', o.rzedyTy), { budzet: o.budzetTy }), piaskownica); } }, '✎ Nowy deck'),
        h('button', { class: 'btn glowny', style: { fontSize: '18px', padding: '12px 40px' }, onclick: start }, '▶ Rozpocznij partię'))));
}

// ═════════════ GRA ONLINE ═════════════
const lobby = { widok: null, pokoj: null, info: null, o: null };
const imieGracza = () => localStorage.getItem('szachy-imie') || '';
const STAN_SIECI = { polaczony: ['🟢 Połączono z serwerem', 'ok'], laczenie: ['🟡 Łączenie z serwerem…', 'czeka'], rozlaczony: ['🔴 Brak połączenia – ponawiam…', 'zle'] };

function zbudujDeck(wart, budzet, rzedy, seed) {
  if (wart.startsWith('auto:')) return autoDeck({ pool: LISTA, budzet, rows: rzedy, styl: wart.slice(5), seed, nazwa: 'Automatyczny' });
  if (wart === 'klasyczny') return klasycznyDeck(rzedy);
  const d = M.deck(wart);
  return d ? (d.rows <= rzedy ? d : zmienRzedy(d, rzedy)) : klasycznyDeck(rzedy);
}
const opcjeDeckow = (wartosc) => [
  ...Object.entries(STYLE).map(([k, v]) => h('option', { value: 'auto:' + k, selected: wartosc === 'auto:' + k }, `Automatyczny – ${v.nazwa}`)),
  h('option', { value: 'klasyczny', selected: wartosc === 'klasyczny' }, 'Klasyczne szachy (39 pkt)'),
  ...M.decki().map((d) => h('option', { value: d.id, selected: wartosc === d.id }, `Deck: ${d.nazwa} (${koszt(d).total} pkt)`)),
];
function przygotujDeck(wart, budzet, rzedy) {
  const d = zbudujDeck(wart, budzet, rzedy, (Math.random() * 1e9) | 0);
  const w = waliduj(d, { budzet, rows: rzedy });
  if (!w.ok) { modal('Deck nie pasuje do pokoju', h('div', {}, ...w.bledy.map((b) => h('div', { class: 'bledy' }, '✖ ' + b)), h('p', {}, `Budżet pokoju: ${budzet} pkt, rzędy figur: ${rzedy - 1}. Wybierz inny deck albo deck automatyczny.`)), [{ t: 'OK' }]); return null; }
  return { nazwa: d.nazwa, rows: d.rows, cells: d.cells };
}

function onlineEkran() {
  siec.polacz();
  const o = lobby.o ||= { deck: 'auto:klasyczny', budzet: 39, rzedy: 2, kolor: 2, deckDol: 'auto:klasyczny', kod: (new URLSearchParams(location.search).get('pokoj') || '').toUpperCase() };
  lobby.widok = 'lobby';
  const stanEl = h('span', { class: 'online-status' });
  const odswiezStan = () => { const [t, c] = STAN_SIECI[siec.stan]; stanEl.textContent = t; stanEl.className = 'online-status ' + c; };
  lobby.odswiezStan = odswiezStan;
  odswiezStan();
  const imie = h('input', { type: 'text', maxlength: 20, value: imieGracza(), placeholder: 'np. Bartek', oninput: (e) => localStorage.setItem('szachy-imie', e.target.value.trim()) });
  const nazwa = () => imie.value.trim() || 'Gracz';
  const przel = (klucz, opcje, po) => {
    const el = h('div', { class: 'przelacznik' });
    const rys = () => { el.innerHTML = ''; for (const [v, t] of opcje) el.append(h('button', { class: o[klucz] === v ? 'on' : '', onclick: () => { o[klucz] = v; rys(); po?.(); } }, t)); };
    rys();
    return el;
  };
  // karta: utwórz pokój
  const kartaHost = h('div', { class: 'karta' });
  const rysujHost = () => {
    kartaHost.innerHTML = '';
    if (lobby.pokoj) {
      const link = `${location.origin}/?pokoj=${lobby.pokoj.kod}`;
      kartaHost.append(h('h3', {}, '🏠 Twój pokój'),
        h('div', { class: 'kod-pokoju' }, lobby.pokoj.kod),
        h('p', { style: { textAlign: 'center' } }, 'Podaj ten kod znajomemu albo wyślij mu link:'),
        h('div', { class: 'link-pokoju' }, h('input', { type: 'text', readonly: true, value: link, onclick: (e) => e.target.select() }),
          h('button', { class: 'btn male', onclick: () => { navigator.clipboard?.writeText(link).then(() => toast('Skopiowano link.'), () => toast('Zaznacz link i skopiuj ręcznie.')); } }, '📋 Kopiuj')),
        h('p', { style: { textAlign: 'center', color: 'var(--szary)' } }, `Budżet: ${lobby.pokoj.budzet} pkt · rzędy figur: ${lobby.pokoj.rzedy - 1}`),
        h('div', { class: 'czekanie' }, '⏳ Czekam na przeciwnika…'),
        h('button', { class: 'btn male czerwony', onclick: () => { siec.opusc(); lobby.pokoj = null; rysujHost(); } }, '✖ Zamknij pokój'));
      return;
    }
    const wart = h('span', { class: 'wartosc' }, String(o.budzet));
    kartaHost.append(h('h3', {}, '🏠 Utwórz pokój'),
      h('label', { class: 'pole-formularza' }, 'Twój deck', h('select', { onchange: (e) => { o.deck = e.target.value; const d = M.deck(o.deck); if (d) { o.rzedy = d.rows; rysujHost(); } } }, ...opcjeDeckow(o.deck))),
      h('label', { class: 'pole-formularza' }, h('span', {}, 'Budżet dla obu graczy: ', wart, ' pkt'),
        h('input', { type: 'range', min: 10, max: 150, value: o.budzet, oninput: (e) => { o.budzet = +e.target.value; wart.textContent = e.target.value; } })),
      h('div', { class: 'pole-formularza' }, 'Rzędy figur', przel('rzedy', [[2, '1 rząd'], [3, '2 rzędy']])),
      h('div', { class: 'pole-formularza' }, 'Twój kolor', przel('kolor', [[0, 'Białe'], [1, 'Czarne'], [2, 'Losowo']])),
      h('button', { class: 'btn male', onclick: () => podgladDecku(zbudujDeck(o.deck, o.budzet, o.rzedy, 7), onlineEkran) }, '👁 Podgląd decku'),
      h('button', { class: 'btn glowny', onclick: () => {
        const deck = przygotujDeck(o.deck, o.budzet, o.rzedy);
        if (deck) siec.wyslij({ t: 'utworz', nazwa: nazwa(), deck, budzet: o.budzet, rzedy: o.rzedy, kolor: o.kolor });
      } }, '➕ Utwórz pokój'));
  };
  // karta: dołącz
  const kartaGosc = h('div', { class: 'karta' });
  const rysujGosc = () => {
    kartaGosc.innerHTML = '';
    const kodIn = h('input', { type: 'text', maxlength: 5, value: o.kod, placeholder: 'KOD', class: 'kod-wejscie', oninput: (e) => { o.kod = e.target.value.toUpperCase(); e.target.value = o.kod; } });
    kartaGosc.append(h('h3', {}, '🚪 Dołącz do pokoju'), h('label', { class: 'pole-formularza' }, 'Kod pokoju', kodIn));
    if (!lobby.info || lobby.info.kod !== o.kod) {
      kartaGosc.append(h('button', { class: 'btn glowny', onclick: () => { if (o.kod.length < 5) { toast('Wpisz 5-znakowy kod.'); return; } siec.wyslij({ t: 'sprawdz', kod: o.kod }); } }, '🔍 Sprawdź pokój'));
      return;
    }
    const inf = lobby.info;
    kartaGosc.append(h('div', { class: 'info-pokoju' }, 'Pokój gracza ', h('b', {}, inf.host), ` · budżet ${inf.budzet} pkt · rzędy figur: ${inf.rzedy - 1}`),
      h('label', { class: 'pole-formularza' }, 'Twój deck', h('select', { onchange: (e) => { o.deckDol = e.target.value; } }, ...opcjeDeckow(o.deckDol))),
      h('button', { class: 'btn male', onclick: () => podgladDecku(zbudujDeck(o.deckDol, inf.budzet, inf.rzedy, 7), onlineEkran) }, '👁 Podgląd decku'),
      h('button', { class: 'btn glowny', onclick: () => {
        const deck = przygotujDeck(o.deckDol, inf.budzet, inf.rzedy);
        if (deck) siec.wyslij({ t: 'dolacz', kod: inf.kod, nazwa: nazwa(), deck });
      } }, '⚔ Dołącz i graj'));
  };
  lobby.rysujHost = rysujHost;
  lobby.rysujGosc = rysujGosc;
  rysujHost(); rysujGosc();
  ekran(naglowek('Gra online', stanEl),
    h('div', { class: 'przewijane' },
      h('p', { style: { textAlign: 'center', color: 'var(--szary)', margin: '14px 20px 0' } }, 'Zagraj ze znajomym przez internet. Jeden gracz tworzy pokój i ustala budżet, drugi wpisuje kod. Dostępne są wszystkie figury, jak w Piaskownicy.'),
      h('div', { class: 'formularz jedna' }, h('div', { class: 'karta' }, h('label', { class: 'pole-formularza' }, 'Twoje imię (widzi je przeciwnik)', imie))),
      h('div', { class: 'formularz' }, kartaHost, kartaGosc)));
}

function grajOnline(m) {
  lobby.widok = 'gra';
  lobby.pokoj = null; lobby.info = null;
  const ty = m.kolor;
  graj({
    deckGracza: ty === 0 ? m.deckW : m.deckB, deckBota: ty === 0 ? m.deckB : m.deckW, kolorGracza: ty, seed: m.seed, ruchy: m.ruchy,
    poziom: 'normalny', nazwaBota: m.nazwy[1 - ty], tytul: `Online · pokój ${m.kod}`, tryb: 'online', cofanie: false, powrot: () => { lobby.widok = 'lobby'; onlineEkran(); },
    online: {
      ruch: (mv, ply) => siec.wyslij({ t: 'ruch', m: mv, ply }),
      poddaj: () => siec.wyslij({ t: 'poddaj' }),
      opusc: () => siec.opusc(),
      desync: () => { const se = siec.sesja(); if (se) siec.wyslij({ t: 'wroc', ...se }); },
    },
    onKoniec: (wynik) => modal(wynik.remis ? 'Remis' : wynik.wygrana ? '🏆 Wygrana!' : 'Porażka',
      h('p', {}, wynik.powod === 'rozlaczenie' ? 'Przeciwnik nie wrócił do gry.' : wynik.powod === 'poddanie' ? (wynik.wygrana ? 'Przeciwnik się poddał.' : 'Poddałeś partię.') : `Partia trwała ${wynik.ruchy} ${wynik.ruchy === 1 ? 'ruch' : [2, 3, 4].includes(wynik.ruchy % 10) && ![12, 13, 14].includes(wynik.ruchy % 100) ? 'ruchy' : 'ruchów'}.`),
      [{ t: 'Zostań przy planszy' }, { t: 'Wyjdź do lobby', fn: () => { siec.opusc(); onlineEkran(); } }, { t: '🔁 Rewanż', cls: 'glowny', fn: () => { siec.wyslij({ t: 'rewanz' }); toast('Czekam na zgodę przeciwnika na rewanż…', 4000); } }]),
  });
  aktywnaGra?.stanSieci(siec.stan === 'polaczony' ? '🌐 Online' : '🔴 Brak połączenia', siec.stan === 'polaczony');
}

siec.na((m) => {
  const g = aktywnaGra && aktywnaGra.online ? aktywnaGra : null;
  switch (m.t) {
    case '_stan':
      if (lobby.widok === 'lobby') lobby.odswiezStan?.();
      g?.stanSieci(m.stan === 'polaczony' ? '🌐 Online' : m.stan === 'laczenie' ? '🟡 Łączenie…' : '🔴 Brak połączenia', m.stan === 'polaczony');
      break;
    case 'pokoj': if (lobby.widok === 'lobby') { lobby.pokoj = m; lobby.rysujHost?.(); } break;
    case 'info': if (lobby.widok === 'lobby') { lobby.info = m; lobby.rysujGosc?.(); } break;
    case 'start':
      if (g && !g.koniecGry && g.s.ply > 0 && m.ruchy.length === g.s.ply) break; // po wznowieniu połączenia – już zgodni
      grajOnline(m);
      break;
    case 'odrzucony': toast('Serwer nie przyjął ruchu – wczytuję aktualną pozycję.', 3000); grajOnline(m); break;
    case 'ruch': g?.ruchZdalny(m.m, m.ply); break;
    case 'koniec': if (g && !m.zRuchu) g.koniecZdalny({ winner: m.winner, reason: m.reason }); break;
    case 'przeciwnik':
      if (m.polaczony) toast('Przeciwnik wrócił do gry.');
      else toast(`Przeciwnik stracił połączenie. Jeśli nie wróci w ciągu ${m.sekundy} s, wygrywasz.`, 5000);
      g?.stanSieci(m.polaczony ? '🌐 Online' : '⏳ Przeciwnik rozłączony', m.polaczony);
      break;
    case 'rewanzProsba': toast('Przeciwnik proponuje rewanż – kliknij „Rewanż”, aby zagrać ponownie.', 6000); break;
    case 'przeciwnikWyszedl': toast('Przeciwnik opuścił pokój.', 4000); break;
    case 'blad': toast('⚠ ' + m.txt, 4500); break;
  }
});
if (siec.sesja()) siec.polacz();
queueMicrotask(() => { if (new URLSearchParams(location.search).get('pokoj') && !siec.sesja()) onlineEkran(); }); // odświeżenie strony w trakcie partii – powrót do gry

function graj(o) {
  zamknijModal();
  app.innerHTML = '';
  if (aktywnaGra) aktywnaGra.zniszcz();
  const powrot = o.powrot || (o.tryb === 'kampania' ? kampania : piaskownica);
  aktywnaGra = new Gra(app, { ...o, ustawienia: M.ustawienia(), onWyjdz: () => { aktywnaGra = null; powrot(); } });
}

// ═════════════ USTAWIENIA ═════════════
function ustawienia() {
  const u = M.ustawienia();
  const prz = (klucz, etykieta) => h('label', { class: 'pole-formularza', style: { flexDirection: 'row', gap: '10px', alignItems: 'center' } },
    h('input', { type: 'checkbox', checked: !!u[klucz], onchange: (e) => { M.ustaw(klucz, e.target.checked ? 1 : 0); ustawDzwiek(M.ustawienia()); } }), etykieta);
  const plik = h('input', { type: 'file', accept: '.json', class: 'ukryty', onchange: async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try { M.import(await f.text()); ustawDzwiek(M.ustawienia()); toast('Wczytano zapis.'); } catch (err) { toast('Błąd: ' + err.message); }
  } });
  ekran(naglowek('Ustawienia'),
    h('div', { class: 'przewijane' }, h('div', { class: 'formularz' },
      h('div', { class: 'karta' }, h('h3', {}, 'Gra'),
        prz('pokazRuchy', 'Pokazuj możliwe ruchy po kliknięciu figury'),
        prz('animacje', 'Płynne animacje'),
        prz('podpowiedzi', 'Porady samouczka w kampanii'),
        prz('potwierdzPoddanie', 'Pytaj przed poddaniem partii')),
      h('div', { class: 'karta' }, h('h3', {}, 'Dźwięk'),
        prz('dzwiek', 'Efekty dźwiękowe'),
        h('label', { class: 'pole-formularza' }, 'Głośność', h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: u.glosnosc, oninput: (e) => { M.ustaw('glosnosc', +e.target.value); ustawDzwiek(M.ustawienia()); }, onchange: () => dzwiek.ruch() }))),
      h('div', { class: 'karta' }, h('h3', {}, 'Zapis'),
        h('div', { style: { fontSize: '13px', color: 'var(--szary)' } }, 'Postęp, decki i ustawienia zapisują się automatycznie w przeglądarce. Możesz zrobić kopię zapasową w pliku.'),
        h('button', { class: 'btn', onclick: () => { const a = h('a', { href: URL.createObjectURL(new Blob([M.eksport()], { type: 'application/json' })), download: 'szachy-legendy-zapis.json' }); a.click(); } }, '⬇ Eksportuj zapis'),
        h('button', { class: 'btn', onclick: () => plik.click() }, '⬆ Wczytaj zapis z pliku'), plik),
      h('div', { class: 'karta' }, h('h3', {}, 'Kampania'),
        h('button', { class: 'btn czerwony', onclick: () => potwierdz('Zresetować kampanię?', 'Stracisz wszystkie ukończone etapy i odblokowane figury. Decki zostaną.', () => { M.resetKampanii(); ostatniRozdzial = null; toast('Kampania zresetowana.'); }) }, '↺ Zresetuj postęp kampanii')))));
}

// ═════════════ ZASADY ═════════════
function zasady() {
  const li = (...t) => h('li', {}, ...t);
  ekran(naglowek('Zasady gry'), h('div', { class: 'przewijane' }, h('div', { class: 'zasady' },
    h('h3', {}, 'Cel gry'),
    h('p', {}, 'Gra toczy się na zwykłej szachownicy 8×8. Gracze ruszają się na zmianę – w każdej turze wykonujesz jedną akcję: ruch figurą, strzał albo zdolność. Wygrywasz, gdy wrogi Król nie ma ucieczki przed biciem (zostaje zbity). Nie możesz wykonać ruchu, po którym twój Król stałby pod biciem.'),
    h('h3', {}, 'Punkty i ustawienie'),
    h('ul', {},
      li('Każda figura kosztuje punkty – jak w szachach: Pionek 1, Skoczek i Goniec 3, Wieża 5, Hetman 9. Król jest darmowy i zawsze jest dokładnie jeden.'),
      li('Deck (drużyna) musi zmieścić się w budżecie. W kampanii budżet rośnie z każdym etapem, w Piaskownicy sam go ustalasz dla siebie i dla bota.'),
      li('Pierwszy rząd (najbliżej przeciwnika) zawsze wypełnia piechota: Pionki albo figury, które mają cechę „piechota” (np. Idiota, Kamieniarz, Tarczownik).'),
      li('Na początku masz jeden rząd na figury. W kampanii, po etapie 20, odblokujesz drugi rząd – wtedy figury stoją w dwóch rzędach, a piechota przesuwa się o rząd do przodu.'),
      li('Każda figura ma limit sztuk w decku. W kampanii możesz użyć tylko tylu kopii, ile odblokowałeś.')),
    h('h3', {}, 'Synergie i podatek'),
    h('p', {}, 'Siła drużyny zależy od współpracy figur. Niektóre połączenia są tak silne, że doliczają „podatek synergii” do kosztu decku (np. Demon razem z Teleporterem, kilku Idiotów, dwóch Kamieniarzy, bardzo wiele figur ze zdolnościami). Edytor decku pokazuje analizę drużyny na 7 osiach i wykryte synergie.'),
    h('h3', {}, 'Zdolności i efekty'),
    h('ul', {},
      li('Aktywne zdolności (np. Zamrożenie, Kula ognia) zastępują ruch i mają odnowienie liczone w turach. Przycisk zdolności pojawia się w prawym panelu po wybraniu figury.'),
      li('Akcje dodatkowe po ruchu: Demon może opętać figurę przeciwnika, Kamieniarz postawić kamienny blok, Berserker po biciu zrobić dodatkowy krok. Zawsze można je pominąć.'),
      li('Runda to ruch obu graczy. Efekty pokazują liczbę pozostałych rund (❄ zamrożenie, kamień, 🐸 klątwa, ⏳ odnowienie).'),
      li('Król jest odporny na wszystkie zdolności: nie da się go zamrozić, opętać, przyciągnąć, zaczarować ani wysadzić. Kamienie i Błazen nie mogą stanąć tuż obok Króla, więc nigdy nie zamkną go na stałe.')),
    h('h3', {}, 'Remisy'),
    h('ul', {}, li('Pat – brak legalnego ruchu, gdy Król nie jest szachowany.'), li('50 ruchów bez bicia i bez ruchu piechotą.'), li('Trzykrotne powtórzenie pozycji.'), li('Żadna ze stron nie ma figur zdolnych do bicia (np. same Błazny).'), li('Limit 200 rund.')),
    h('h3', {}, 'Promocja i bicie w przelocie'),
    h('p', {}, 'Pionek (oraz Zwiadowca, Tarczownik, Pikinier i Chłop) po dojściu do ostatniego rzędu awansuje na Hetmana, Wieżę, Gońca lub Skoczka. Pionek, Idiota i Pikinier mogą bić w przelocie. Roszady nie ma – ustawienie jest dowolne.'),
    h('h3', {}, 'Sterowanie'),
    h('ul', {}, li('Kliknij figurę, potem pole docelowe.'), li('Prawy przycisk myszy lub Esc anuluje wybór.'), li('Kliknięcie figury przeciwnika pokazuje jej ruchy i opis.'), li('W Piaskownicy możesz cofać ruchy. Podpowiedź działa w każdym trybie.')))));
}

menu();
window.__gra = { M, ETAPY, graj, kampania, piaskownica, kolekcja, decki, edytor, menu, odprawa, koniecEtapu, onlineEkran, siec, gra: () => aktywnaGra };
