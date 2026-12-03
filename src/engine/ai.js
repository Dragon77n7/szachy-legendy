// Sztuczna inteligencja: negamax z cięciami alfa-beta, pogłębianiem iteracyjnym i wyszukiwaniem bić.
import { X, Y, relY, cheb, seededRandom } from './core.js';
import { D, wartosc } from './pieces.js';
import { genMoves, buildCtx, isFrozen, inCheck, abilityReady } from './movegen.js';
import { applyFast, followOptions } from './apply.js';
import { legal } from './rules.js';

const WIN = 100000;

export const POZIOMY = {
  latwy: { maxDepth: 1, time: 250, noise: 140, blunder: 0.3, q: 2 },
  normalny: { maxDepth: 3, time: 900, noise: 25, blunder: 0.04, q: 4 },
  trudny: { maxDepth: 6, time: 2600, noise: 0, blunder: 0, q: 6 },
};

export function evaluate(s) {
  const ctx = buildCtx(s);
  const me = s.turn;
  let sc = 0;
  let ciezkie = [0, 0];
  for (const p of s.b) if (p && p.t !== 'krol' && !D(p.t).fl?.pawn) ciezkie[p.c] += wartosc(p.t);
  const koncowka = ciezkie[0] + ciezkie[1] < 2400;
  for (let q = 0; q < 64; q++) {
    const p = s.b[q];
    if (!p) continue;
    const def = D(p.t);
    const x = X(q), y = Y(q), ry = relY(p.c, y);
    const cent = 3.5 - Math.max(Math.abs(x - 3.5), Math.abs(y - 3.5));
    let v = wartosc(p.t);
    if (p.t === 'krol') {
      v += koncowka ? cent * 12 : -ry * 18 - (cent > 2 ? 10 : 0);
      // osłona i zagrożenie Króla
      for (let n = 0; n < 64; n++) {
        const o = s.b[n];
        if (!o || o === p) continue;
        const d = cheb(n, q);
        if (o.c === p.c && d === 1 && !koncowka) v += 7;
        if (o.c !== p.c && d <= 2 && o.t !== 'krol' && !D(o.t).fl?.noCap) v -= 22;
      }
    } else {
      if (def.fl?.pawn) v += ry * ry * 3 + (ry >= 5 ? 30 : 0);
      else v += cent * 9;
      if (isFrozen(s, ctx, q, p)) v *= 0.82;
      if (p.ar) v += 45;
      if ((p.sh || 0) > s.ply) v += 25;
      if (def.fl?.act && abilityReady(s, p)) v += 12;
      if (p.t === 'wampir') v += (p.d?.g || 0) * 90;
      if (def.fl?.death === 'reborn' && !p.d?.rb) v += 120;
    }
    sc += p.c === me ? v : -v;
  }
  return sc;
}

function victimVal(s, m) {
  if (!m.cap) return 0;
  let v = 0;
  for (const q of m.cap) { const p = s.b[q]; if (p) v += p.t === 'krol' ? 50000 : wartosc(p.t); }
  return v;
}

// Pseudo-legalne ruchy SI z ograniczonymi wariantami akcji dodatkowych
function aiMoves(s, c, ctx) {
  const base = genMoves(s, c, { ai: true, ctx });
  const out = [];
  for (const m of base) {
    if (!m.fu) { out.push(m); continue; }
    out.push({ ...m, x: null });
    const opts = followOptions(s, m);
    if (!opts.length) continue;
    if (m.fu === 'step') { for (const x of opts) out.push({ ...m, x }); continue; }
    const ocen = opts.map((x) => ({ x, v: -evaluate(applyFast(s, { ...m, x })) }));
    ocen.sort((a, b) => b.v - a.v);
    const ile = m.fu === 'demon' ? 3 : 2;
    for (const o of ocen.slice(0, ile)) out.push({ ...m, x: o.x });
  }
  return out;
}

function order(s, moves, killer) {
  for (const m of moves) {
    let o = 0;
    if (m.cap) { const att = s.b[m.f]; o = 10 * victimVal(s, m) - (att ? wartosc(att.t) : 0) / 10 + 1000; }
    if (m.pr) o += 800;
    if (m.k === 'a') o += 60;
    if (m.x) o += 40;
    if (killer && killer.f === m.f && killer.t === m.t && killer.k === m.k) o += 500;
    m._o = o;
  }
  moves.sort((a, b) => b._o - a._o);
}

class Stop extends Error {}

export function think(s, level = 'normalny', opts = {}) {
  const L = { ...POZIOMY[level], ...opts };
  const rng = seededRandom(opts.seed ?? ((Date.now() ^ (s.ply * 7919)) | 0));
  const t0 = Date.now();
  let nodes = 0;
  const killers = [];
  const enemyKing = (st) => st.b.findIndex((p) => p && p.t === 'krol' && p.c !== st.turn);

  function qsearch(st, alpha, beta, qd) {
    if ((++nodes & 1023) === 0 && Date.now() - t0 > L.time) throw new Stop();
    const ek = enemyKing(st);
    const ctx = buildCtx(st);
    const caps = genMoves(st, st.turn, { capOnly: true, ai: true, ctx });
    for (const m of caps) if (m.cap && m.cap.includes(ek)) return WIN;
    let stand = evaluate(st);
    if (qd <= 0 || stand >= beta) return stand;
    if (stand > alpha) alpha = stand;
    order(st, caps, null);
    for (const m of caps) {
      const v = -qsearch(applyFast(st, m), -beta, -alpha, qd - 1);
      if (v >= beta) return v;
      if (v > alpha) alpha = v;
    }
    return alpha;
  }

  function negamax(st, depth, alpha, beta, ply) {
    if ((++nodes & 1023) === 0 && Date.now() - t0 > L.time) throw new Stop();
    if (depth <= 0) return qsearch(st, alpha, beta, L.q);
    const ctx = buildCtx(st);
    const moves = aiMoves(st, st.turn, ctx);
    const ek = enemyKing(st);
    for (const m of moves) if (m.cap && m.cap.includes(ek)) return WIN - ply;
    if (!moves.length) return inCheck(st, st.turn) ? -WIN + ply : 0;
    order(st, moves, killers[ply]);
    let best = -Infinity;
    for (const m of moves) {
      const v = -negamax(applyFast(st, m), depth - 1, -beta, -alpha, ply + 1);
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) { if (!m.cap) killers[ply] = m; break; }
    }
    // wszystkie ruchy kończą się utratą Króla: mat albo pat
    if (best <= -WIN + 200 && !inCheck(st, st.turn)) return 0;
    return best;
  }

  const root = opts.moves || legal(s);
  if (!root.length) return null;
  if (root.length === 1) return root[0];
  // przytnij warianty Opętania/bloków na korzeniu (bywa ich setki)
  let rootMoves = root;
  if (root.length > 60) {
    const groups = new Map();
    for (const m of root) {
      const k = m.f + '-' + m.t + '-' + m.k + '-' + (m.ab || '') + (m.tg ?? '') + (m.pr || '');
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(m);
    }
    rootMoves = [];
    for (const g of groups.values()) {
      if (g.length <= 3) { rootMoves.push(...g); continue; }
      const sc = g.map((m) => ({ m, v: -evaluate(applyFast(s, m)) })).sort((a, b) => b.v - a.v);
      rootMoves.push(...sc.slice(0, 3).map((o) => o.m));
      const bez = g.find((m) => !m.x);
      if (bez && !rootMoves.includes(bez)) rootMoves.push(bez);
    }
  }
  let scores = rootMoves.map((m) => ({ m, v: 0 }));
  order(s, rootMoves, null);
  scores = rootMoves.map((m) => ({ m, v: -Infinity }));
  let done = null;
  for (let d = 1; d <= L.maxDepth; d++) {
    try {
      let alpha = -Infinity;
      const cur = [];
      for (const o of scores) {
        const v = -negamax(applyFast(s, o.m), d - 1, -Infinity, L.noise ? Infinity : -alpha, 1);
        cur.push({ m: o.m, v });
        if (v > alpha) alpha = v;
      }
      cur.sort((a, b) => b.v - a.v);
      scores = cur;
      done = cur;
      if (cur[0].v >= WIN - 100) break;
    } catch (e) {
      if (!(e instanceof Stop)) throw e;
      break;
    }
    if (Date.now() - t0 > L.time * 0.45) break;
  }
  if (!done) done = scores.map((o) => ({ m: o.m, v: 0 }));
  const noisy = done.map((o) => ({ m: o.m, v: o.v + (L.noise ? (rng() * 2 - 1) * L.noise : 0) }));
  noisy.sort((a, b) => b.v - a.v);
  if (L.blunder && rng() < L.blunder && noisy.length > 2) {
    const top = noisy.slice(0, Math.min(5, noisy.length));
    // błąd SI nie może oddawać partii w jednym ruchu
    const ok = top.filter((o) => o.v > -WIN + 500);
    if (ok.length) return ok[Math.floor(rng() * ok.length)].m;
  }
  return noisy[0].m;
}

export const _stats = {};
