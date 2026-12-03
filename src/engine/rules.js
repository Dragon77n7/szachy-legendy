// Reguły partii: ustawienie, legalne ruchy (bezpieczeństwo Króla), koniec gry.
import { X, Y, SQ, relY } from './core.js';
import { D } from './pieces.js';
import { genMoves, inCheck } from './movegen.js';
import { apply, applyFast, followOptions } from './apply.js';

export { apply, applyFast };

export const LIMIT_PLY = 400; // 200 rund – twardy limit długości partii

// deck: { rows: 2|3, cells: [rows*8] } – rząd 0 to tylny rząd (przy Królu), ostatni to rząd piechoty
export function setup(deckW, deckB, seed = 1) {
  const s = { b: new Array(64).fill(null), turn: 0, ply: 0, hm: 0, ep: null, st: [], tr: [], last: [null, null], seed: seed | 0, uid: 0, dead: [[], []] };
  [deckW, deckB].forEach((deck, c) => {
    for (let r = 0; r < deck.rows; r++) for (let x = 0; x < 8; x++) {
      const t = deck.cells[r * 8 + x];
      if (!t) continue;
      const y = c === 0 ? r : 7 - r;
      const q = SQ(x, y);
      s.b[q] = { u: ++s.uid, t, c, m: false, h: q, d: null, fz: 0, sh: 0, ar: false };
    }
  });
  return s;
}

// Wszystkie legalne ruchy strony na posunięciu (z rozwiniętymi akcjami dodatkowymi).
export function legal(s) {
  const c = s.turn;
  const base = genMoves(s, c);
  const out = [];
  for (const m of base) {
    if (!m.fu) {
      if (!inCheck(applyFast(s, m), c)) out.push(m);
      continue;
    }
    const opts = followOptions(s, m);
    const bez = { ...m, x: null };
    const sBez = applyFast(s, bez);
    if (!inCheck(sBez, c)) out.push(bez);
    for (const x of opts) {
      const v = { ...m, x };
      const s2 = applyFast(s, v);
      if (inCheck(s2, c)) continue;
      // po Opętaniu wrogi Król nie może być szachowany (żadnych „darmowych” matów Demonem)
      if (x.k === 'demon' && inCheck(s2, 1 - c)) continue;
      out.push(v);
    }
  }
  return out;
}

export function positionKey(s) {
  let k = '';
  for (let q = 0; q < 64; q++) {
    const p = s.b[q];
    k += p ? p.t + p.c + ((p.fz || 0) > s.ply ? '*' : '') + ',' : '.';
  }
  return k + s.turn + '|' + s.st.map((o) => o.q).join(',');
}

function mozeBic(t) {
  return t !== 'krol' && !D(t).fl?.noCap;
}

export const POWODY = {
  mat: 'Król nie ma ucieczki – zostaje zbity!',
  pat: 'Pat – brak legalnych ruchów bez szachu. Remis.',
  '50': 'Zasada 50 ruchów – brak bicia i ruchu piechotą. Remis.',
  powtorzenie: 'Trzykrotne powtórzenie pozycji. Remis.',
  material: 'Żadna ze stron nie ma czym bić. Remis.',
  limit: 'Osiągnięto limit 200 rund. Remis.',
  poddanie: 'Poddanie partii.',
  rozlaczenie: 'Przeciwnik rozłączył się i nie wrócił na czas.',
};

// Stan partii po ruchu. rep – ile razy wystąpiła bieżąca pozycja.
export function status(s, rep = 1) {
  const moves = legal(s);
  if (!moves.length) {
    if (inCheck(s, s.turn)) return { over: true, winner: 1 - s.turn, reason: 'mat', moves };
    return { over: true, winner: -1, reason: 'pat', moves };
  }
  if (s.hm >= 100) return { over: true, winner: -1, reason: '50', moves };
  if (rep >= 3) return { over: true, winner: -1, reason: 'powtorzenie', moves };
  let bije = false;
  for (const p of s.b) if (p && mozeBic(p.t)) { bije = true; break; }
  if (!bije) return { over: true, winner: -1, reason: 'material', moves };
  if (s.ply >= LIMIT_PLY) return { over: true, winner: -1, reason: 'limit', moves };
  return { over: false, check: inCheck(s, s.turn), moves };
}

export { inCheck };
export const relRow = relY;
export { X, Y };
