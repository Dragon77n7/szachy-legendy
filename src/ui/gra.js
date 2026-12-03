// Ekran partii: plansza, panele, obsługa kliknięć, zdolności, animacje i ruchy bota.
import { X, Y, nazwaPola, cloneState } from '../engine/core.js';
import { D } from '../engine/pieces.js';
import { setup, legal, apply, status, positionKey, inCheck, POWODY } from '../engine/rules.js';
import { applyMain } from '../engine/apply.js';
import { buildCtx, isFrozen, abilityReady } from '../engine/movegen.js';
import { think } from '../engine/ai.js';
import { koszt } from '../engine/deck.js';
import { svgFigury } from './art.js';
import { h, $, ikona, modal, potwierdz, toast, dzwiek, nazwaKlasy, POZIOM_PL } from './wspolne.js';

const IKONY_EFEKTU = { freeze: '❄️', shield: '🛡️', armor: '⛨', transmute: '✨', hex: '🐸', fire: '🔥', bard: '🎵', form: '🌀', pull: '🪝', trap: '🕸️' };
const NAZWY_ZDOLNOSCI = { pull: 'Harpun', raise: 'Wskrzeszenie', shield: 'Błogosławieństwo', armor: 'Pancerz', transmute: 'Transmutacja', freeze: 'Zamrożenie', hex: 'Klątwa żaby', fire: 'Kula ognia', swap: 'Zamiana miejsc', spyswap: 'Podmiana', trap: 'Sidła', throw: 'Rzut', bard: 'Pieśń marszowa', form: 'Przemiana' };

let WORKER = null;
function worker() {
  if (WORKER === null) {
    try { WORKER = new Worker(new URL('../ai-worker.js', import.meta.url), { type: 'module' }); } catch { WORKER = false; }
  }
  return WORKER;
}

const sameX = (a, b) => JSON.stringify(a || null) === JSON.stringify(b || null);
const takiSam = (a, b) => a.f === b.f && a.t === b.t && a.k === b.k && (a.ab || '') === (b.ab || '') && (a.tg ?? -1) === (b.tg ?? -1) && (a.tg2 ?? -1) === (b.tg2 ?? -1) && (a.pr || '') === (b.pr || '') && sameX(a.x, b.x);

export class Gra {
  constructor(root, o) {
    this.root = root;
    this.o = o; // { deckGracza, deckBota, poziom, kolorGracza, nazwaBota, tytul, tryb, cofanie, onKoniec, onWyjdz, porada, ustawienia }
    this.ty = o.kolorGracza ?? 0;
    this.flip = this.ty === 1;
    const dW = this.ty === 0 ? o.deckGracza : o.deckBota;
    const dB = this.ty === 0 ? o.deckBota : o.deckGracza;
    this.online = o.online || null; // { ruch(m, ply), poddaj(), opusc() }
    this.s = setup(dW, dB, o.seed ?? ((Math.random() * 1e9) | 0));
    this.hist = new Map();
    this.licz(this.s);
    // wznowienie partii online: odtwórz ruchy bez animacji
    for (const m of o.ruchy || []) { this.s = apply(this.s, m).s; this.licz(this.s); }
    this.cofki = [];
    this.logi = [];
    this.el = new Map();
    this.tryb = 'zwykly';
    this.wybrane = -1;
    this.koniecGry = false;
    this.blokada = false;
    this.ostatni = null;
    this.reqId = 0;
    this.buduj();
    this.st = status(this.s, 1);
    this.moves = this.st.moves;
    this.rysuj();
    this.log(`Partia: ${this.ty === 0 ? 'grasz Białymi' : 'grasz Czarnymi'} przeciwko: ${o.nazwaBota}${this.online ? ' (online)' : ` (${POZIOM_PL[o.poziom]})`}.`, 'info');
    if (o.ruchy?.length) this.log(`Wznowiono partię po ${o.ruchy.length} półruchach.`, 'info');
    if (o.porada && o.ustawienia?.podpowiedzi) setTimeout(() => toast(o.porada, 6500), 400);
    if (this.s.turn !== this.ty && !this.online) setTimeout(() => this.ruchBota(), 600);
    if (this.st.over) setTimeout(() => this.koniec(this.st), 300);
    this._klaw = (e) => { if (e.key === 'Escape') this.anuluj(); };
    window.addEventListener('keydown', this._klaw);
    this._resize = () => this.rozmiar();
    window.addEventListener('resize', this._resize);
  }

  zniszcz() {
    window.removeEventListener('keydown', this._klaw);
    window.removeEventListener('resize', this._resize);
    this.reqId++;
  }

  licz(s) {
    const k = positionKey(s);
    const n = (this.hist.get(k) || 0) + 1;
    this.hist.set(k, n);
    return n;
  }

  // ── budowa DOM ──
  buduj() {
    const o = this.o;
    this.root.innerHTML = '';
    const gora = h('div', { class: 'gora' },
      h('button', { class: 'btn male', onclick: () => this.wyjdz() }, '← Menu'),
      h('h2', {}, o.tytul || 'Partia'),
      this.online ? (this.statusSieci = h('span', { class: 'online-status ok' }, '🌐 Online')) : h('span', { class: 'poziom-' + o.poziom }, 'Bot: ' + POZIOM_PL[o.poziom]));
    this.kartaBot = h('div', { class: 'karta gracz gracz-rywal' });
    this.kartaTy = h('div', { class: 'karta gracz gracz-ty' });
    this.lewa = h('div', { class: 'kolumna' }, this.kartaBot, h('div', { class: 'odstep', style: { flex: 1 } }), this.kartaTy);
    this.tura = h('div', { class: 'tura' });
    this.plansza = h('div', { class: 'plansza' });
    this.warstwaPol = h('div');
    this.warstwaTla = h('div');
    this.warstwaFig = h('div');
    this.warstwaZnacz = h('div');
    this.warstwaEf = h('div');
    this.klik = h('div', { class: 'klik' });
    this.plansza.append(this.warstwaPol, this.warstwaTla, this.warstwaFig, this.warstwaZnacz, this.warstwaEf, this.klik);
    this.baner = h('div', { class: 'baner ukryty' });
    const srodek = h('div', { class: 'plansza-wrap' }, this.tura, this.plansza, this.baner);
    this.info = h('div', { class: 'karta panel-info' });
    this.logEl = h('div', { class: 'log' });
    const przyciski = h('div', { class: 'przyciski przyciski-gry' },
      this.online ? null : h('button', { class: 'btn male', onclick: () => this.podpowiedz() }, '💡 Podpowiedź'),
      o.cofanie ? h('button', { class: 'btn male', onclick: () => this.cofnij() }, '↶ Cofnij') : null,
      h('button', { class: 'btn male czerwony', onclick: () => this.poddaj() }, '🏳 Poddaj się'));
    const prawa = h('div', { class: 'kolumna' }, this.info, h('div', { class: 'karta karta-log', style: { flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 } }, h('h3', {}, 'Przebieg partii'), this.logEl), przyciski);
    this.root.append(gora, h('div', { class: 'gra' }, this.lewa, srodek, prawa));
    this.klik.addEventListener('click', (e) => this.klikniecie(e));
    this.klik.addEventListener('contextmenu', (e) => { e.preventDefault(); this.anuluj(); });
    this.rozmiar();
    // pola
    for (let q = 0; q < 64; q++) {
      const x = X(q), y = Y(q);
      const p = h('div', { class: 'pole ' + ((x + y) % 2 ? 'j' : 'c') });
      const { l, t } = this.poz(q);
      p.style.left = l + 'px'; p.style.top = t + 'px';
      p.dataset.q = q;
      const kol = this.flip ? 7 - x : x, rz = this.flip ? y : 7 - y;
      if (kol === 0) p.append(h('span', { class: 'wsp l' }, String(y + 1)));
      if (rz === 7) p.append(h('span', { class: 'wsp d' }, 'abcdefgh'[x]));
      this.warstwaPol.append(p);
    }
  }

  rozmiar() {
    const vw = window.innerWidth, vh = window.innerHeight;
    let P;
    if (window.matchMedia('(max-width: 820px), (max-height: 560px)').matches) {
      // telefon: w pionie plansza na całą szerokość, w poziomie – na całą wysokość
      const gora = this.root.querySelector('.gora')?.offsetHeight || 44;
      if (vw > vh) P = Math.floor((vh - gora - 50) / 8);
      else P = Math.floor(Math.min(vw - 22, vh - gora - 150) / 8);
      P = Math.max(30, Math.min(88, P));
    } else {
      const H = vh - 178;
      const W = Math.max(300, vw - (vw < 1150 ? 480 : 590) - 60);
      P = Math.max(40, Math.min(88, Math.floor(Math.min(H, W) / 8)));
    }
    this.P = P;
    document.documentElement.style.setProperty('--pole', P + 'px');
    if (this.warstwaPol && this.warstwaPol.children.length) {
      for (const p of this.warstwaPol.children) { const { l, t } = this.poz(+p.dataset.q); p.style.left = l + 'px'; p.style.top = t + 'px'; }
      this.rysuj();
    }
  }

  poz(q) {
    const x = X(q), y = Y(q);
    const kol = this.flip ? 7 - x : x, rz = this.flip ? y : 7 - y;
    return { l: kol * this.P, t: rz * this.P };
  }

  poleZ(e) {
    const r = this.klik.getBoundingClientRect();
    const kol = Math.floor((e.clientX - r.left) / this.P), rz = Math.floor((e.clientY - r.top) / this.P);
    if (kol < 0 || kol > 7 || rz < 0 || rz > 7) return -1;
    const x = this.flip ? 7 - kol : kol, y = this.flip ? rz : 7 - rz;
    return y * 8 + x;
  }

  // ── rysowanie ──
  rysuj(stan = this.s) {
    const s = stan;
    const ctx = buildCtx(s);
    const szach = [false, false];
    if (!this.koniecGry) { szach[s.turn] = this.st?.check && stan === this.s; }
    const zywe = new Set();
    for (let q = 0; q < 64; q++) {
      const p = s.b[q];
      if (!p) continue;
      zywe.add(p.u);
      let el = this.el.get(p.u);
      const { l, t } = this.poz(q);
      const tr = `translate(${l}px, ${t}px)`;
      if (!el) {
        el = h('div', { class: 'figura pojawia' });
        el.style.setProperty('--t', tr);
        this.warstwaFig.append(el);
        this.el.set(p.u, el);
        setTimeout(() => el.classList.remove('pojawia'), 600);
      }
      if (el.dataset.t !== p.t + p.c) { el.innerHTML = svgFigury(p.t, p.c); el.dataset.t = p.t + p.c; }
      el.style.transform = tr;
      el.style.setProperty('--t', tr);
      el.classList.toggle('szach', p.t === 'krol' && szach[p.c]);
      el.classList.toggle('zamrozona', isFrozen(s, ctx, q, p));
      el.classList.toggle('tarcza', (p.sh || 0) > s.ply);
      // znaczki
      el.querySelectorAll('.znaczek').forEach((z) => z.remove());
      const r = (u) => Math.ceil((u - s.ply) / 2);
      if ((p.fz || 0) > s.ply) el.append(h('span', { class: 'znaczek lod' }, '❄' + r(p.fz)));
      if (p.ar) el.append(h('span', { class: 'znaczek pancerz' }, '⛨'));
      if (p.hx) el.append(h('span', { class: 'znaczek zaba' }, '🐸' + r(p.hx.u)));
      const cd = p.d?.cd || 0;
      if (cd > s.ply && (D(p.t).fl?.act || D(p.t).fl?.post === 'demon')) el.append(h('span', { class: 'znaczek cd' }, '⏳' + r(cd)));
    }
    for (const [u, el] of this.el) {
      if (zywe.has(u)) continue;
      this.el.delete(u);
      el.classList.add('ginie');
      setTimeout(() => el.remove(), 500);
    }
    // kamienie i pułapki
    this.warstwaTla.innerHTML = '';
    for (const o of s.st) {
      const { l, t } = this.poz(o.q);
      this.warstwaTla.append(h('div', { class: 'kamien', style: { left: l + 'px', top: t + 'px' }, title: 'Kamienny blok' }, h('div', { class: 'blok' }), h('span', { class: 'licznik' }, String(Math.ceil((o.u - s.ply) / 2)))));
    }
    for (const o of s.tr) {
      const { l, t } = this.poz(o.q);
      this.warstwaTla.append(h('div', { class: 'pulapka', style: { left: l + 'px', top: t + 'px', filter: o.c === this.ty ? 'none' : 'hue-rotate(160deg)' } }, '🕸️'));
    }
    // podświetlenia pól
    for (const p of this.warstwaPol.children) {
      const q = +p.dataset.q;
      p.classList.toggle('ostatni', !!this.ostatni && (this.ostatni.includes(q)));
      p.classList.toggle('wybrane', q === this.wybrane);
    }
    this.panele(stan);
  }

  znaczniki(lista) {
    this.warstwaZnacz.innerHTML = '';
    for (const [q, cls] of lista) {
      const { l, t } = this.poz(q);
      this.warstwaZnacz.append(h('div', { class: 'znacznik ' + cls, style: { left: l + 'px', top: t + 'px' } }));
    }
  }

  panele(stan = this.s) {
    const s = stan;
    const karta = (el, c, nazwa) => {
      el.innerHTML = '';
      el.classList.toggle('na-ruchu', s.turn === c && !this.koniecGry);
      const kw = inCheck(this.s, c) && this.s.turn === c;
      el.append(
        h('div', { class: 'naglowek' }, h('div', { class: 'kolor', style: { background: c === 0 ? '#f4ecd9' : '#3a3142' } }), h('b', { class: 'serif', style: { fontSize: '17px' } }, nazwa)),
        h('div', { class: 'status-krola' + (kw ? ' szach' : '') }, kw ? '♚ SZACH! Król zagrożony' : '♚ Król bezpieczny'),
        h('div', { style: { fontSize: '12px', color: 'var(--szary)' } }, `Figury: ${s.b.filter((p) => p && p.c === c).length} · Straty: ${s.dead[c].length}`),
        h('div', { class: 'zbite' }, ...s.dead[c].map((t) => h('div', { title: D(t).n, html: svgFigury(t, c) }))),
      );
    };
    karta(this.kartaTy, this.ty, 'Ty');
    karta(this.kartaBot, 1 - this.ty, this.o.nazwaBota);
    if (this.koniecGry) this.tura.textContent = 'Koniec partii';
    else if (this.s.turn === this.ty) { this.tura.textContent = this.st?.check ? 'Twój ruch – SZACH!' : 'Twój ruch'; this.tura.className = 'tura'; }
    else { this.tura.textContent = `Ruch: ${this.o.nazwaBota}…`; this.tura.className = 'tura przeciwnik'; }
    this.panelFigury(s);
  }

  panelFigury(s = this.s) {
    const q = this.podgladPole ?? this.wybrane;
    this.info.innerHTML = '';
    const p = q >= 0 ? s.b[q] : null;
    if (!p) {
      this.info.append(h('h3', {}, 'Wybrana figura'), h('div', { style: { color: 'var(--szary)', fontSize: '13px', lineHeight: 1.5 } },
        'Kliknij figurę, aby zobaczyć jej ruchy, zdolności i efekty.', h('br'), h('br'),
        h('span', {}, '● kropka – ruch'), h('br'), h('span', {}, '◯ czerwona obwódka – bicie'), h('br'), h('span', {}, '✛ celownik – strzał bez ruchu'), h('br'), h('span', {}, '▢ fioletowa ramka – cel zdolności'), h('br'), h('span', {}, 'Puste pole, prawy przycisk lub Esc – anuluj')));
      return;
    }
    const d = D(p.t);
    const r = (u) => Math.ceil((u - s.ply) / 2);
    const efekty = [];
    const ctx = buildCtx(s);
    if ((p.fz || 0) > s.ply) efekty.push(`❄ Zamrożona jeszcze przez ${r(p.fz)} rund(y)`);
    else if (isFrozen(s, ctx, q, p)) efekty.push('❄ Sparaliżowana spojrzeniem Meduzy');
    if (ctx.pac[p.c][q]) efekty.push('☮ Obok wrogiego Mnicha – nie może bić');
    if ((p.sh || 0) > s.ply) efekty.push(`🛡 Tarcza jeszcze przez ${r(p.sh)} rund(y)`);
    if (p.ar) efekty.push('⛨ Pancerz – zatrzyma jedno bicie');
    if (p.hx) efekty.push(`🐸 Zaklęta w Żabę (${r(p.hx.u)} rund), naprawdę to: ${D(p.hx.t).n}`);
    if (p.t === 'wampir' && p.d?.g) efekty.push(`🩸 Zasięg zwiększony o ${p.d.g}`);
    if (p.t === 'feniks') efekty.push(p.d?.rb ? '🔥 Odrodzenie już wykorzystane' : '🔥 Odrodzenie dostępne');
    if (p.t === 'chimera') efekty.push('Forma: ' + ['Skoczek', 'do 3 pól po skosie', 'do 3 pól prosto'][p.d?.f || 0]);
    if (p.t === 'druid') efekty.push('Forma: ' + ((p.d?.f || 0) ? 'Sokół (jak Goniec)' : 'Niedźwiedź'));
    if (p.t === 'lustro') efekty.push('Kopiuje teraz: ' + (s.last[1 - p.c] ? D(s.last[1 - p.c]).n : '— (przeciwnik jeszcze się nie ruszył)'));
    if (ctx.grd[p.c][q]) efekty.push('🛡 Osłaniana przez Strażnika przed dalekim biciem');
    if (ctx.cmd[p.c][q] && p.t !== 'krol') efekty.push('⚑ Rozkaz Dowódcy: dodatkowy krok');
    const act = d.fl?.act;
    if (act) {
      const gotowa = abilityReady(s, p);
      if (!gotowa && (p.d?.cd || 0) > s.ply) efekty.push(`⏳ Zdolność za ${r(p.d.cd)} tur(y)`);
      if (act.ch !== undefined) efekty.push(`Pozostałe użycia: ${p.d?.ch ?? act.ch}`);
    }
    if (d.fl?.post === 'demon') efekty.push((p.d?.cd || 0) > s.ply ? `⏳ Opętanie za ${r(p.d.cd)} tur(y)` : '😈 Opętanie gotowe');
    if (d.fl?.post === 'stone') efekty.push(`Aktywne bloki: ${s.st.filter((o) => o.o === p.u).length}/2`);
    const wlasna = p.c === this.ty;
    this.info.append(...[
      h('div', { class: 'figura-karta' }, ikona(p.t, p.c, 'ikona'),
        h('div', {}, h('div', { class: 'nazwa' }, d.n), h('div', { class: 'klasa' }, `${nazwaKlasy(p.t)} · koszt ${d.cost} · ${wlasna ? 'twoja' : 'przeciwnika'}`), h('div', { class: 'klasa' }, 'Pole ' + nazwaPola(q)))),
      h('div', { class: 'opis-ruchu' }, h('b', {}, 'Ruch: '), d.ruch),
      ...d.zd.map(([n, t]) => h('div', { class: 'zdolnosc' }, h('b', {}, n + ': '), t)),
      efekty.length ? h('div', { class: 'efekty-lista' }, ...efekty.map((e) => h('div', {}, e))) : null,
    ].filter(Boolean));
    if (wlasna && !this.koniecGry && s === this.s && this.s.turn === this.ty && !this.blokada) {
      const zd = this.moves.filter((m) => m.f === q && m.k === 'a');
      if (zd.length) {
        const ab = zd[0].ab;
        this.info.append(h('div', { class: 'akcje' }, h('button', { class: 'btn' + (this.tryb === 'zdolnosc' ? ' aktywny' : ''), onclick: () => this.trybZdolnosci(q) }, `✦ Użyj: ${NAZWY_ZDOLNOSCI[ab] || ab}`)));
      } else if (act && abilityReady(s, p) && !isFrozen(s, ctx, q, p)) {
        this.info.append(h('div', { class: 'akcje' }, h('button', { class: 'btn', disabled: true }, `✦ ${NAZWY_ZDOLNOSCI[act.t] || act.t}: brak celu w zasięgu`)));
      }
    }
  }

  log(txt, cls) {
    this.logi.push({ txt, cls });
    this.logEl.append(h('div', { class: cls || '' }, txt));
    this.logEl.scrollTop = 1e9;
  }

  opisRuchu(s, m) {
    const p = s.b[m.f];
    const n = D(p.t).n;
    const pole = nazwaPola;
    let t = '';
    if (m.k === 'n') {
      const ofiary = (m.cap || []).map((q) => s.b[q]).filter(Boolean).map((v) => D(v.t).n);
      t = `${n} ${pole(m.f)}${m.cap ? '✕' : '→'}${pole(m.t)}` + (ofiary.length ? ` (bije: ${ofiary.join(', ')})` : '');
      if (m.pr) t += ` = ${D(m.pr).n}`;
      if (m.x?.k === 'demon') t += ` · opętanie: ${D(s.b[m.x.f].t).n} ${pole(m.x.f)}→${pole(m.x.t)}`;
      if (m.x?.k === 'stone') t += ` · blok na ${pole(m.x.q)}`;
      if (m.x?.k === 'step') t += ` · szał → ${pole(m.x.t)}`;
    } else if (m.k === 'r') t = `${n} ${pole(m.f)} strzela w ${D(s.b[m.t].t).n} (${pole(m.t)})`;
    else {
      const cel = m.tg !== undefined && s.b[m.tg] ? `${D(s.b[m.tg].t).n} (${pole(m.tg)})` : m.tg !== undefined ? pole(m.tg) : '';
      t = `${n} ${pole(m.f)}: ${NAZWY_ZDOLNOSCI[m.ab] || m.ab}${cel ? ' → ' + cel : ''}${m.tg2 !== undefined ? ' na ' + pole(m.tg2) : ''}`;
    }
    return t;
  }

  // ── wejście gracza ──
  zablokowane() { return this.koniecGry || this.blokada || this.s.turn !== this.ty; }

  klikniecie(e) {
    const q = this.poleZ(e);
    if (q < 0) return;
    if (this.zablokowane()) { this.podglad(q); return; }
    if (this.tryb === 'dodatkowy') return this.klikDodatkowy(q);
    if (this.tryb === 'zdolnosc') return this.klikZdolnosc(q);
    if (this.tryb === 'cel2') return this.klikCel2(q);
    const s = this.s;
    if (this.wybrane >= 0) {
      const kand = this.moves.filter((m) => m.f === this.wybrane && (m.k === 'n' || m.k === 'r') && m.t === q);
      if (kand.length) return this.wybierzRuch(kand);
    }
    const p = s.b[q];
    if (p) { this.wybierz(q); return; }
    this.wybierz(-1);
  }

  podglad(q) {
    this.podgladPole = this.s.b[q] ? q : null;
    this.panelFigury();
    this.podgladPole = null;
  }

  wybierz(q) {
    this.wybrane = q;
    this.tryb = 'zwykly';
    this.baner.classList.add('ukryty');
    const zn = [];
    if (q >= 0 && this.s.b[q]?.c === this.ty && this.o.ustawienia?.pokazRuchy !== 0) {
      for (const m of this.moves) {
        if (m.f !== q) continue;
        if (m.k === 'n') zn.push([m.t, m.cap ? 'bicie' : 'ruch']);
        else if (m.k === 'r') zn.push([m.t, 'strzal']);
      }
      if (zn.length) dzwiek.klik();
    } else if (q >= 0 && this.s.b[q]) {
      // podgląd ruchów figury przeciwnika (bez wykonywania)
      const s2 = cloneState(this.s);
      s2.turn = this.s.b[q].c;
      for (const m of legal(s2)) if (m.f === q && (m.k === 'n' || m.k === 'r')) zn.push([m.t, m.k === 'r' ? 'strzal' : m.cap ? 'bicie' : 'ruch']);
    }
    this.znaczniki(zn);
    this.rysuj();
  }

  anuluj() {
    if (this.tryb === 'dodatkowy' && this.dod) { this.dod = null; this.tryb = 'zwykly'; this.rysuj(); }
    this.wybierz(-1);
  }

  trybZdolnosci(q) {
    const zd = this.moves.filter((m) => m.f === q && m.k === 'a');
    if (!zd.length) return;
    if (zd.length === 1 && zd[0].tg === undefined) { this.wykonaj(zd[0]); return; }
    this.tryb = 'zdolnosc';
    this.zdol = zd;
    const cele = [...new Set(zd.map((m) => m.tg))];
    this.znaczniki(cele.map((t) => [t, 'zdolnosc']));
    this.pokazBaner(`${NAZWY_ZDOLNOSCI[zd[0].ab]}: wybierz cel (fioletowe ramki).`, [['Anuluj', () => this.anuluj()]]);
    this.panelFigury();
  }

  klikZdolnosc(q) {
    const pas = this.zdol.filter((m) => m.tg === q);
    if (!pas.length) { this.anuluj(); return; }
    if (pas.length === 1) { this.wykonaj(pas[0]); return; }
    // drugi wybór (np. miejsce lądowania przy rzucie)
    this.tryb = 'cel2';
    this.zdol2 = pas;
    this.znaczniki(pas.map((m) => [m.tg2, 'dodatkowy']));
    this.pokazBaner('Wybierz pole docelowe.', [['Anuluj', () => this.anuluj()]]);
  }

  klikCel2(q) {
    const m = this.zdol2.find((x) => x.tg2 === q);
    if (m) this.wykonaj(m); else this.anuluj();
  }

  pokazBaner(txt, przyciski) {
    this.baner.innerHTML = '';
    this.baner.append(h('span', {}, txt), ...przyciski.map(([t, fn]) => h('button', { class: 'btn male', onclick: fn }, t)));
    this.baner.classList.remove('ukryty');
  }

  async wybierzRuch(kand) {
    if (kand.some((m) => m.pr)) {
      const opcje = [...new Set(kand.map((m) => m.pr))];
      const wybor = await new Promise((res) => {
        modal('Promocja', h('div', { class: 'wybor-promocji' }, ...opcje.map((t) => h('button', { onclick: () => { res(t); $('#modal').classList.add('ukryty'); } }, ikona(t, this.ty), D(t).n))), [], { zamykalne: false });
      });
      kand = kand.filter((m) => m.pr === wybor);
    }
    const zDod = kand.filter((m) => m.x);
    if (!zDod.length) { this.wykonaj(kand[0]); return; }
    // akcja dodatkowa: pokaż stan po ruchu i poproś o wybór
    const mid = cloneState(this.s);
    applyMain(mid, { ...kand[0], x: null }, { push() {} });
    this.dod = { kand, mid, bez: kand.find((m) => !m.x), fu: kand[0].fu };
    this.tryb = 'dodatkowy';
    this.rysuj(mid);
    this.krokDodatkowy();
  }

  krokDodatkowy(wybranaWroga = -1) {
    const { kand, bez, fu } = this.dod;
    const przyc = [];
    if (bez) przyc.push([fu === 'demon' ? 'Pomiń opętanie' : fu === 'stone' ? 'Bez bloku' : 'Bez kroku', () => this.wykonaj(bez)]);
    przyc.push(['Cofnij ruch', () => this.anuluj()]);
    if (fu === 'demon') {
      if (wybranaWroga < 0) {
        const src = [...new Set(kand.filter((m) => m.x).map((m) => m.x.f))];
        this.znaczniki(src.map((q) => [q, 'cel-opetania']));
        this.pokazBaner('😈 Opętanie: wybierz figurę przeciwnika, którą przesuniesz.', przyc);
      } else {
        const dst = kand.filter((m) => m.x && m.x.f === wybranaWroga);
        this.znaczniki([[wybranaWroga, 'cel-opetania'], ...dst.map((m) => [m.x.t, 'dodatkowy'])]);
        this.pokazBaner('😈 Wybierz, dokąd ma pójść opętana figura.', przyc);
      }
      this.dod.wroga = wybranaWroga;
    } else if (fu === 'stone') {
      this.znaczniki(kand.filter((m) => m.x).map((m) => [m.x.q, 'kamien-cel']));
      this.pokazBaner('🧱 Kamieniarz: wybierz pole na kamienny blok (3 rundy).', przyc);
    } else {
      this.znaczniki(kand.filter((m) => m.x).map((m) => [m.x.t, m.x.cap ? 'bicie' : 'dodatkowy']));
      this.pokazBaner('🪓 Szał Berserkera: możesz wykonać jeszcze jeden krok.', przyc);
    }
  }

  klikDodatkowy(q) {
    const { kand, fu } = this.dod;
    if (fu === 'demon') {
      if (this.dod.wroga >= 0) {
        const m = kand.find((m) => m.x && m.x.f === this.dod.wroga && m.x.t === q);
        if (m) return this.wykonaj(m);
      }
      if (kand.some((m) => m.x && m.x.f === q)) return this.krokDodatkowy(q);
      return;
    }
    const m = kand.find((m) => m.x && (fu === 'stone' ? m.x.q === q : m.x.t === q));
    if (m) this.wykonaj(m);
  }

  // ── wykonanie ruchu ──
  async wykonaj(m) {
    if (this.blokada) return;
    this.blokada = true;
    this.baner.classList.add('ukryty');
    this.znaczniki([]);
    this.wybrane = -1;
    this.tryb = 'zwykly';
    this.dod = null;
    if (this.s.turn === this.ty) this.cofki.push({ s: this.s, hist: new Map(this.hist), logi: this.logi.length, st: this.st });
    const przed = this.s;
    if (this.online && przed.turn === this.ty) this.online.ruch(m, przed.ply);
    const opis = this.opisRuchu(przed, m);
    const { s, ev } = apply(przed, m);
    this.s = s;
    this.log((przed.turn === this.ty ? 'Ty: ' : this.o.nazwaBota + ': ') + opis, 'b' + (przed.turn === this.ty ? 0 : 1));
    const n = this.licz(s);
    this.ostatni = m.k === 'a' ? [m.f, m.tg ?? m.f] : [m.f, m.t];
    this.st = status(s, n);
    this.moves = this.st.moves;
    this.rysuj();
    await this.efekty(ev, przed);
    this.blokada = false;
    if (this.st.over) return this.koniec(this.st);
    if (this.st.check) { dzwiek.szach(); toast(s.turn === this.ty ? 'Szach! Twój Król jest zagrożony.' : 'Szach!', 1600); }
    this.panele();
    if (s.turn !== this.ty && !this.online) this.ruchBota();
    if (this.zdalne?.length) { const m2 = this.zdalne.shift(); this.ruchZdalny(m2.m, m2.ply); }
  }

  // ── online ──
  // ruch przeciwnika z serwera (serwer już go sprawdził)
  ruchZdalny(m, ply) {
    if (this.koniecGry) return;
    if (this.blokada) { (this.zdalne ||= []).push({ m, ply }); return; }
    if (ply !== this.s.ply || this.s.turn === this.ty) { this.online?.desync(); return; }
    const legalny = this.moves.find((x) => takiSam(x, m));
    if (!legalny) { this.online?.desync(); return; }
    this.wykonaj(legalny);
  }

  koniecZdalny(st) {
    if (this.koniecGry) return;
    this.koniec({ over: true, ...st });
  }

  stanSieci(tekst, ok) {
    if (!this.statusSieci) return;
    this.statusSieci.textContent = tekst;
    this.statusSieci.className = 'online-status ' + (ok ? 'ok' : 'zle');
  }

  efekt(q, cls, txt = '', ms = 800) {
    const { l, t } = this.poz(q);
    const e = h('div', { class: 'efekt ' + cls, style: { left: l + 'px', top: t + 'px' } }, txt);
    this.warstwaEf.append(e);
    setTimeout(() => e.remove(), ms);
  }

  async efekty(ev, przed) {
    let bicie = false, zd = false;
    for (const e of ev) {
      if (e.e === 'zbicie') bicie = true;
      else if (e.e === 'wybuch') { this.efekt(e.q, 'wybuch'); dzwiek.wybuch(); }
      else if (e.e === 'efekt') { this.efekt(e.q, 'blysk', IKONY_EFEKTU[e.ab] || '✦'); zd = true; }
      else if (e.e === 'strzal') {
        const a = this.poz(e.f), b = this.poz(e.t);
        const p = h('div', { class: 'efekt pocisk', style: { left: a.l + this.P / 2 - 7 + 'px', top: a.t + this.P / 2 - 7 + 'px' } });
        this.warstwaEf.append(p);
        requestAnimationFrame(() => { p.style.transform = `translate(${b.l - a.l}px, ${b.t - a.t}px)`; });
        setTimeout(() => p.remove(), 380);
      } else if (e.e === 'hetmanIdioty') { this.efekt(e.q, 'blysk', '👑'); toast(`Idiota zginął! ${e.c === this.ty ? 'Dostajesz' : 'Przeciwnik dostaje'} nowego Hetmana.`); zd = true; }
      else if (e.e === 'brakMiejsca') toast('Idiota zginął, ale nie ma wolnego pola na Hetmana.');
      else if (e.e === 'odrodzenie') { this.efekt(e.q, 'blysk', '🔥'); toast('Feniks odradza się z popiołów!'); zd = true; }
      else if (e.e === 'przywolanie') { this.efekt(e.q, 'blysk', '💀'); zd = true; }
      else if (e.e === 'pancerz') { this.efekt(e.q, 'blysk', '⛨'); toast('Pancerz przyjął cios – napastnik odbity!', 1800); }
      else if (e.e === 'pulapka') { this.efekt(e.q, 'blysk', '🕸️'); toast('Pułapka! Figura zamrożona.', 1600); }
      else if (e.e === 'zamrozenie') this.efekt(e.q, 'blysk', '❄️');
      else if (e.e === 'awans') this.efekt(e.q, 'blysk', '✨');
      else if (e.e === 'kamien') { this.efekt(e.q, 'blysk', '🧱'); zd = true; }
      else if (e.e === 'odczarowanie') this.efekt(e.q, 'blysk', '✨');
      else if (e.e === 'ruch' && e.opetanie) { this.efekt(e.t, 'blysk', '😈'); zd = true; }
    }
    if (bicie) dzwiek.bicie(); else dzwiek.ruch();
    if (zd) dzwiek.zdolnosc();
    const anim = this.o.ustawienia?.animacje === 0 ? 50 : 380;
    await new Promise((r) => setTimeout(r, anim));
  }

  // ── bot ──
  ruchBota() {
    if (this.koniecGry) return;
    this.blokada = true;
    this.panele();
    const id = ++this.reqId;
    const start = Date.now();
    const zrob = (m) => {
      if (id !== this.reqId || this.koniecGry) return;
      const legalny = this.moves.find((x) => takiSam(x, m)) || this.moves.find((x) => x.f === m.f && x.t === m.t && x.k === m.k) || this.moves[0];
      const czekaj = Math.max(0, 450 - (Date.now() - start));
      setTimeout(() => { if (id !== this.reqId) return; this.blokada = false; this.wykonaj(legalny); }, czekaj);
    };
    const w = worker();
    const dane = { id, s: this.s, poziom: this.o.poziom, seed: (Math.random() * 1e9) | 0 };
    if (w) {
      const fn = (e) => {
        if (e.data.id !== id) return;
        w.removeEventListener('message', fn);
        if (e.data.blad) { console.error(e.data.blad); zrob(think(this.s, 'latwy')); return; }
        zrob(e.data.m);
      };
      w.addEventListener('message', fn);
      w.postMessage(dane);
    } else setTimeout(() => zrob(think(this.s, this.o.poziom)), 30);
  }

  podpowiedz() {
    if (this.zablokowane()) { toast('Poczekaj na swój ruch.'); return; }
    toast('Szukam dobrego ruchu…', 1200);
    const id = ++this.reqId;
    const w = worker();
    const pokaz = (m) => {
      if (!m || id !== this.reqId) return;
      this.wybrane = m.f;
      this.znaczniki([[m.k === 'a' ? (m.tg ?? m.f) : m.t, m.k === 'a' ? 'zdolnosc' : 'dodatkowy']]);
      this.rysuj();
      toast('Podpowiedź: ' + this.opisRuchu(this.s, m), 4500);
    };
    if (w) {
      const fn = (e) => { if (e.data.id !== id) return; w.removeEventListener('message', fn); pokaz(e.data.m); };
      w.addEventListener('message', fn);
      w.postMessage({ id, s: this.s, poziom: 'normalny', seed: 1 });
    } else pokaz(think(this.s, 'normalny'));
  }

  cofnij() {
    if (this.koniecGry || !this.cofki.length) { toast('Nie ma czego cofnąć.'); return; }
    this.reqId++;
    const c = this.cofki.pop();
    this.s = c.s; this.hist = c.hist; this.st = c.st; this.moves = c.st.moves;
    this.logi.length = c.logi;
    this.logEl.innerHTML = '';
    for (const l of this.logi) this.logEl.append(h('div', { class: l.cls || '' }, l.txt));
    this.blokada = false;
    this.ostatni = null;
    this.wybierz(-1);
    toast('Cofnięto ruch.');
  }

  poddaj() {
    if (this.koniecGry) return;
    const fn = () => { this.online?.poddaj(); this.koniec({ over: true, winner: 1 - this.ty, reason: 'poddanie' }); };
    if (this.o.ustawienia?.potwierdzPoddanie === 0) fn(); else potwierdz('Poddać partię?', 'Partia zostanie zapisana jako przegrana.', fn);
  }

  wyjdz() {
    if (this.koniecGry) { this.online?.opusc(); this.zniszcz(); this.o.onWyjdz(); return; }
    potwierdz('Wyjść z partii?', this.online ? 'Wyjście z partii online oznacza poddanie.' : 'Bieżąca partia zostanie przerwana.', () => { this.online?.opusc(); this.zniszcz(); this.o.onWyjdz(); });
  }

  koniec(st) {
    this.koniecGry = true;
    this.blokada = false;
    this.reqId++;
    this.rysuj();
    const wygrana = st.winner === this.ty;
    const remis = st.winner === -1;
    if (st.reason === 'mat') {
      const kq = this.s.b.findIndex((p) => p && p.t === 'krol' && p.c === 1 - st.winner);
      if (kq >= 0) { this.efekt(kq, 'wybuch'); const el = this.el.get(this.s.b[kq].u); if (el) setTimeout(() => el.classList.add('ginie'), 300); }
    }
    this.log(remis ? 'Remis. ' + POWODY[st.reason] : (wygrana ? 'Wygrana! ' : 'Porażka. ') + POWODY[st.reason], 'info');
    if (wygrana) dzwiek.wygrana(); else dzwiek.przegrana();
    setTimeout(() => this.o.onKoniec({ wygrana, remis, powod: st.reason, ruchy: Math.ceil(this.s.ply / 2) }, this), 900);
  }
}
