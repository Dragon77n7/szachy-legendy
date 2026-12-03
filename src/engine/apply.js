// Wykonanie ruchu: jedyne miejsce, w którym zmienia się stan gry.
// apply(s, m) zwraca { s: nowyStan, ev: zdarzenia dla animacji }.
import { X, Y, SQ, on, fwd, relY, cheb, sasiednie, cloneState, rnd, DIR8 } from './core.js';
import { D } from './pieces.js';
import { buildCtx, genMoves, capOK } from './movegen.js';

export const CD_DEMON = 3; // tury odnowienia Opętania

function nowa(s, t, c, q) {
  const p = { u: ++s.uid, t, c, m: false, h: q, d: null, fz: 0, sh: 0, ar: false };
  s.b[q] = p;
  return p;
}

const freeze = (s, p, rundy) => { p.fz = Math.max(p.fz || 0, s.ply + 2 * rundy + 1); };

// Pułapka Myśliwego
function wejscie(s, q, p, ev) {
  if (!p || p.t === 'krol' || D(p.t).fl?.immune || D(p.t).fl?.unc) return;
  const i = s.tr.findIndex((o) => o.q === q && o.c !== p.c);
  if (i < 0) return;
  s.tr.splice(i, 1);
  freeze(s, p, 2);
  ev.push({ e: 'pulapka', q, u: p.u });
}

// zbicie figury z pola q (bez śmierci, jeśli ma pancerz) – zwraca czy zginęła
function zabij(s, q, ev, dead, cause) {
  const v = s.b[q];
  if (!v) return false;
  if (v.ar) { v.ar = false; ev.push({ e: 'pancerz', q }); return false; }
  s.b[q] = null;
  dead.push({ p: v, q });
  ev.push({ e: 'zbicie', q, t: v.t, c: v.c, u: v.u, przez: cause });
  return true;
}

function odpornyNaWybuch(s, v) {
  if (!v || v.t === 'krol') return true;
  const f = D(v.t).fl || {};
  return !!(f.unc || f.immune || (v.sh || 0) > s.ply);
}

function wolnePole(s, q) {
  return !s.b[q] && !s.st.some((o) => o.q === q);
}

// Hetman Idioty nie może od razu atakować wrogiego Króla
function hetmanBezpieczny(s, q, c) {
  const ek = s.b.findIndex((p) => p && p.t === 'krol' && p.c !== c);
  if (ek < 0) return true;
  const x = X(q), y = Y(q);
  for (const [dx, dy] of DIR8) {
    let cx = x + dx, cy = y + dy;
    while (on(cx, cy)) {
      const n = SQ(cx, cy);
      if (n === ek) return false;
      if (s.b[n] || s.st.some((o) => o.q === n)) break;
      cx += dx; cy += dy;
    }
  }
  return true;
}

function smierci(s, dead, ev) {
  while (dead.length) {
    const { p, q } = dead.shift();
    s.dead[p.c].push(p.hx ? p.hx.t : p.t);
    s.cap = true;
    if (p.t === 'krol') { s.krolZbity = p.c; continue; }
    const fl = D(p.t).fl || {};
    if (fl.death === 'queen') {
      let opcje = [];
      for (let n = 0; n < 64; n++) if (wolnePole(s, n) && !s.tr.some((o) => o.q === n) && relY(p.c, Y(n)) <= 3 && hetmanBezpieczny(s, n, p.c)) opcje.push(n);
      if (!opcje.length) for (let n = 0; n < 64; n++) if (wolnePole(s, n) && hetmanBezpieczny(s, n, p.c)) opcje.push(n);
      if (opcje.length) {
        const n = opcje[Math.floor(rnd(s) * opcje.length)];
        const h = nowa(s, 'hetman', p.c, n);
        h.m = true;
        ev.push({ e: 'hetmanIdioty', q: n, c: p.c, u: h.u });
      } else ev.push({ e: 'brakMiejsca', q, c: p.c });
    } else if (fl.death === 'explode') {
      ev.push({ e: 'wybuch', q });
      for (const n of [q, ...sasiednie(q)]) {
        const v = s.b[n];
        if (!v || odpornyNaWybuch(s, v)) continue;
        zabij(s, n, ev, dead, 'wybuch');
      }
    } else if (fl.death === 'reborn' && !p.d?.rb) {
      let cel = -1;
      if (p.h >= 0 && wolnePole(s, p.h)) cel = p.h;
      else {
        const y = p.c === 0 ? 0 : 7;
        let best = 99;
        for (let x = 0; x < 8; x++) { const n = SQ(x, y); if (wolnePole(s, n) && Math.abs(x - X(p.h)) < best) { best = Math.abs(x - X(p.h)); cel = n; } }
      }
      if (cel >= 0) {
        const f = nowa(s, p.t, p.c, cel);
        f.d = { rb: 1 }; f.h = p.h; f.m = true;
        ev.push({ e: 'odrodzenie', q: cel, c: p.c, u: f.u });
      }
    } else if (fl.death === 'split') {
      const opcje = sasiednie(q).filter((n) => wolnePole(s, n) && relY(p.c, Y(n)) < 7).sort((a, b) => relY(p.c, Y(a)) - relY(p.c, Y(b)));
      for (const n of opcje.slice(0, 2)) {
        const np = nowa(s, 'pionek', p.c, n);
        np.m = true;
        ev.push({ e: 'przywolanie', q: n, c: p.c, u: np.u });
      }
    }
  }
}

// Część główna ruchu (bez akcji dodatkowej i bez końca tury)
export function applyMain(s, m, ev) {
  const p = s.b[m.f];
  const c = p.c;
  const def = D(p.t);
  const dead = [];
  s.ep = null;
  s.cap = false;
  s.pawnMv = false;
  s.last[c] = p.t;
  if (m.k === 'n') {
    const direct = s.b[m.t];
    if (direct && direct.c !== c && direct.ar) {
      // pancerz – napastnik odbija się i zostaje na miejscu
      direct.ar = false;
      ev.push({ e: 'pancerz', q: m.t, f: m.f });
      s.cap = true;
      return;
    }
    if (m.cap) for (const q of m.cap) if (q !== m.t) zabij(s, q, ev, dead, p.t);
    if (direct && direct.c !== c) { s.b[m.t] = null; dead.push({ p: direct, q: m.t }); ev.push({ e: 'zbicie', q: m.t, t: direct.t, c: direct.c, u: direct.u, przez: p.t }); }
    s.b[m.f] = null;
    s.b[m.t] = p;
    p.m = true;
    ev.push({ e: 'ruch', f: m.f, t: m.t, u: p.u });
    if (def.fl?.pawn) s.pawnMv = true;
    if (m.pr) { p.t = m.pr; ev.push({ e: 'awans', q: m.t, t: m.pr }); }
    if (def.fl?.ep && X(m.f) === X(m.t) && Math.abs(Y(m.t) - Y(m.f)) === 2) s.ep = { q: SQ(X(m.f), (Y(m.f) + Y(m.t)) / 2), cap: m.t };
    wejscie(s, m.t, p, ev);
    const zbil = dead.length > 0;
    const ofiary = dead.map((d) => d.p.t);
    smierci(s, dead, ev);
    const zywy = s.b[m.t] === p;
    if (zbil && zywy) {
      const oc = def.fl?.onCap;
      if (oc === 'return' && !s.b[m.f]) { s.b[m.t] = null; s.b[m.f] = p; ev.push({ e: 'ruch', f: m.t, t: m.f, u: p.u, powrot: 1 }); }
      else if (oc === 'grow') { p.d = { ...(p.d || {}), g: Math.min(2, (p.d?.g || 0) + 1) }; ev.push({ e: 'wzrost', q: m.t }); }
      else if (oc === 'terror') {
        for (let q = 0; q < 64; q++) {
          const v = s.b[q];
          if (v && v.c !== c && ofiary.includes(v.t) && v.t !== 'krol' && !D(v.t).fl?.immune) { freeze(s, v, 1); ev.push({ e: 'zamrozenie', q }); }
        }
      } else if (oc === 'cleave') {
        const dx = Math.sign(X(m.t) - X(m.f)), dy = Math.sign(Y(m.t) - Y(m.f));
        const bx = X(m.t) + dx, by = Y(m.t) + dy;
        if (on(bx, by)) {
          const bq = SQ(bx, by), v = s.b[bq];
          const ctx = buildCtx(s);
          if (v && v.c !== c && v.t !== 'krol' && capOK(s, ctx, p, m.t, bq, v)) {
            const d2 = [];
            zabij(s, bq, ev, d2, p.t);
            smierci(s, d2, ev);
          }
        }
      }
    }
    if (zywy && def.fl?.spec === 'chimera') p.d = { ...(p.d || {}), f: ((p.d?.f || 0) + 1) % 3 };
    if (zywy && def.fl?.post === 'push') pchnij(s, s.b[m.t] === p ? m.t : m.f, c, ev);
  } else if (m.k === 'r') {
    ev.push({ e: 'strzal', f: m.f, t: m.t, ab: p.t });
    zabij(s, m.t, ev, dead, p.t);
    smierci(s, dead, ev);
  } else if (m.k === 'a') {
    zdolnosc(s, m, p, ev, dead);
    smierci(s, dead, ev);
  }
}

function pchnij(s, q, c, ev) {
  const x = X(q), y = Y(q);
  const ruchy = [];
  for (const [dx, dy] of DIR8) {
    if (!on(x + dx, y + dy) || !on(x + 2 * dx, y + 2 * dy)) continue;
    const a = SQ(x + dx, y + dy), l = SQ(x + 2 * dx, y + 2 * dy);
    const v = s.b[a];
    if (!v || v.c === c || v.t === 'krol' || D(v.t).fl?.immune || D(v.t).fl?.unc) continue;
    ruchy.push([a, l]);
  }
  for (const [a, l] of ruchy) {
    if (s.b[l] || s.st.some((o) => o.q === l)) continue;
    const v = s.b[a];
    s.b[a] = null; s.b[l] = v;
    ev.push({ e: 'ruch', f: a, t: l, u: v.u, pchniecie: 1 });
    wejscie(s, l, v, ev);
  }
}

function zdolnosc(s, m, p, ev, dead) {
  const a = D(p.t).fl.act;
  const c = p.c;
  p.d = { ...(p.d || {}) };
  if (a.cd) p.d.cd = s.ply + 2 * a.cd;
  if (a.ch !== undefined) p.d.ch = (p.d.ch ?? a.ch) - 1;
  const t = s.b[m.tg];
  switch (m.ab) {
    case 'pull':
      s.b[m.tg] = null; s.b[m.tg2] = t;
      ev.push({ e: 'ruch', f: m.tg, t: m.tg2, u: t.u, harpun: 1 }, { e: 'efekt', q: m.tg2, ab: 'pull', z: m.f });
      freeze(s, t, 1);
      wejscie(s, m.tg2, t, ev);
      break;
    case 'raise': {
      const np = nowa(s, 'pionek', c, m.tg);
      np.m = true;
      ev.push({ e: 'przywolanie', q: m.tg, c, u: np.u });
      break;
    }
    case 'shield': t.sh = s.ply + 5; ev.push({ e: 'efekt', q: m.tg, ab: 'shield', z: m.f }); break;
    case 'armor': t.ar = true; ev.push({ e: 'efekt', q: m.tg, ab: 'armor', z: m.f }); break;
    case 'transmute': t.t = 'skoczek'; ev.push({ e: 'efekt', q: m.tg, ab: 'transmute', z: m.f }); break;
    case 'freeze': freeze(s, t, 2); ev.push({ e: 'efekt', q: m.tg, ab: 'freeze', z: m.f }); break;
    case 'hex':
      t.hx = { t: t.t, u: s.ply + 7 };
      t.t = 'zaba';
      ev.push({ e: 'efekt', q: m.tg, ab: 'hex', z: m.f });
      break;
    case 'fire':
      ev.push({ e: 'efekt', q: m.tg, ab: 'fire', z: m.f });
      zabij(s, m.tg, ev, dead, p.t);
      break;
    case 'swap':
    case 'spyswap':
      s.b[m.f] = t; s.b[m.tg] = p;
      ev.push({ e: 'ruch', f: m.f, t: m.tg, u: p.u, zamiana: 1 }, { e: 'ruch', f: m.tg, t: m.f, u: t.u, zamiana: 1 });
      if (m.ab === 'spyswap') wejscie(s, m.f, t, ev);
      break;
    case 'trap':
      s.tr.push({ q: m.tg, u: s.ply + 13, o: p.u, c });
      ev.push({ e: 'efekt', q: m.tg, ab: 'trap', z: m.f });
      break;
    case 'throw':
      s.b[m.tg] = null; s.b[m.tg2] = t;
      ev.push({ e: 'ruch', f: m.tg, t: m.tg2, u: t.u, rzut: 1 });
      break;
    case 'bard': {
      const lista = [];
      for (let q = 0; q < 64; q++) {
        const v = s.b[q];
        if (!v || v.c !== c || !D(v.t).fl?.pawn || cheb(q, m.f) > 2) continue;
        lista.push(q);
      }
      lista.sort((a2, b2) => relY(c, Y(b2)) - relY(c, Y(a2)));
      for (const q of lista) {
        const v = s.b[q];
        const ny = Y(q) + fwd(c);
        if (ny < 0 || ny > 7) continue;
        const n = SQ(X(q), ny);
        if (s.b[n] || s.st.some((o) => o.q === n)) continue;
        s.b[q] = null; s.b[n] = v; v.m = true;
        ev.push({ e: 'ruch', f: q, t: n, u: v.u });
        const vf = D(v.t).fl;
        if (vf?.promo && relY(c, ny) === 7) { v.t = 'hetman'; ev.push({ e: 'awans', q: n, t: 'hetman' }); }
        wejscie(s, n, v, ev);
      }
      s.pawnMv = true;
      ev.push({ e: 'efekt', q: m.f, ab: 'bard', z: m.f });
      break;
    }
    case 'form':
      p.d.f = (p.d.f || 0) ? 0 : 1;
      ev.push({ e: 'efekt', q: m.f, ab: 'form', z: m.f });
      break;
  }
}

// Akcja dodatkowa po ruchu (Opętanie Demona, blok Kamieniarza, krok Berserkera)
export function applyFollow(s, m, x, ev) {
  if (!x) return;
  const dead = [];
  if (x.k === 'demon') {
    const demon = s.b[m.t];
    const v = s.b[x.f];
    s.b[x.f] = null; s.b[x.t] = v; v.m = true;
    ev.push({ e: 'ruch', f: x.f, t: x.t, u: v.u, opetanie: 1 });
    if (demon) demon.d = { ...(demon.d || {}), cd: s.ply + 2 * CD_DEMON };
    wejscie(s, x.t, v, ev);
  } else if (x.k === 'stone') {
    const mason = s.b[m.t];
    s.st.push({ q: x.q, u: s.ply + 6, o: mason ? mason.u : -1, c: mason ? mason.c : s.turn });
    ev.push({ e: 'kamien', q: x.q });
  } else if (x.k === 'step') {
    const p = s.b[m.t];
    if (!p) return;
    const t = s.b[x.t];
    if (t && t.ar) { t.ar = false; ev.push({ e: 'pancerz', q: x.t, f: m.t }); return; }
    if (t) { s.b[x.t] = null; dead.push({ p: t, q: x.t }); ev.push({ e: 'zbicie', q: x.t, t: t.t, c: t.c, u: t.u, przez: p.t }); }
    s.b[m.t] = null; s.b[x.t] = p;
    ev.push({ e: 'ruch', f: m.t, t: x.t, u: p.u });
    wejscie(s, x.t, p, ev);
    smierci(s, dead, ev);
  }
}

export function endTurn(s, ev) {
  const c = s.turn;
  if (s.cap || s.pawnMv) s.hm = 0; else s.hm++;
  s.ply++;
  s.turn = 1 - c;
  const przed = s.st.length;
  s.st = s.st.filter((o) => o.u > s.ply);
  if (s.st.length !== przed) ev.push({ e: 'kamienZnika' });
  s.tr = s.tr.filter((o) => o.u > s.ply);
  for (let q = 0; q < 64; q++) {
    const p = s.b[q];
    if (p && p.hx && p.hx.u <= s.ply) { p.t = p.hx.t; delete p.hx; ev.push({ e: 'odczarowanie', q }); }
  }
  delete s.cap; delete s.pawnMv;
}

export function apply(s0, m) {
  const s = cloneState(s0);
  const ev = [];
  applyMain(s, m, ev);
  if (m.x) applyFollow(s, m, m.x, ev);
  endTurn(s, ev);
  return { s, ev };
}

// lekka wersja dla SI (bez zdarzeń)
const NOEV = { push() {} };
export function applyFast(s0, m) {
  const s = cloneState(s0);
  applyMain(s, m, NOEV);
  if (m.x) applyFollow(s, m, m.x, NOEV);
  endTurn(s, NOEV);
  return s;
}

// Opcje akcji dodatkowej dla ruchu z flagą fu
export function followOptions(s, m) {
  const mid = cloneState(s);
  applyMain(mid, m, NOEV);
  const out = [];
  if (m.fu === 'demon') {
    if (mid.b[m.t]?.t !== 'demon' || m.k !== 'n') return out;
    const ctx = buildCtx(mid);
    const c = s.b[m.f].c;
    const all = genMoves(mid, 1 - c, { ctx, noExtra: true });
    for (const e of all) {
      if (e.k !== 'n' || e.cap || e.pr) continue;
      const v = mid.b[e.f];
      if (v.t === 'krol' || D(v.t).fl?.immune) continue;
      if (D(v.t).fl?.promo && relY(v.c, Y(e.t)) === 7) continue;
      if (relY(v.c, Y(e.t)) === 7 && D(v.t).fl?.pawn) continue;
      out.push({ k: 'demon', f: e.f, t: e.t });
    }
  } else if (m.fu === 'stone') {
    const mason = mid.b[m.t];
    if (!mason || mason.t !== 'kamieniarz') return out;
    const kings = [];
    for (let q = 0; q < 64; q++) if (mid.b[q]?.t === 'krol') kings.push(q);
    for (const n of sasiednie(m.t)) {
      if (mid.b[n] || mid.st.some((o) => o.q === n) || mid.tr.some((o) => o.q === n)) continue;
      if (kings.some((k) => cheb(k, n) <= 1)) continue;
      out.push({ k: 'stone', q: n });
    }
  } else if (m.fu === 'step') {
    const p = mid.b[m.t];
    if (!p || p.t !== 'berserker' || m.k !== 'n') return out;
    const ctx = buildCtx(mid);
    if ((p.fz || 0) > mid.ply || ctx.mfz[p.c][m.t]) return out;
    for (const n of sasiednie(m.t)) {
      if (ctx.blk[n]) continue;
      const t = mid.b[n];
      if (!t) out.push({ k: 'step', t: n });
      else if (t.c !== p.c && capOK(mid, ctx, p, m.t, n, t)) out.push({ k: 'step', t: n, cap: 1 });
    }
  }
  return out;
}
