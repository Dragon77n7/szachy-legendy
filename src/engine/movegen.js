// Generator ruchów: zamienia definicje figur na listę możliwych akcji.
// Ruch: { f, t, k, cap, pr, fu, ab, tg, tg2 }
//   k: 'n' – zwykły ruch (z ewentualnym biciem z listy cap), 'r' – strzał (figura zostaje), 'a' – zdolność
//   fu: możliwa akcja dodatkowa po ruchu ('demon' | 'stone' | 'step'), rozwijana w rules.js
import { X, Y, SQ, on, fwd, relY, cheb, DIR8, sasiednie } from './core.js';
import { D } from './pieces.js';

const ATOMS = { W: [1, 0], F: [1, 1], D: [2, 0], N: [2, 1], A: [2, 2], H: [3, 0], C: [3, 1], Z: [3, 2], G: [3, 3], Y: [4, 1] };
const KN_CIRCLE = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

function vectors(a, b) {
  const set = new Map();
  for (const [p, q] of [[a, b], [b, a]]) for (const sx of [1, -1]) for (const sy of [1, -1]) set.set((p * sx) + ',' + (q * sy), [p * sx, q * sy]);
  return [...set.values()];
}

const CACHE = new Map();
export function parseMv(mv) {
  if (CACHE.has(mv)) return CACHE.get(mv);
  const out = [];
  for (const tok of mv.split(/\s+/).filter(Boolean)) {
    const m = tok.match(/^([fbsvmcpgntiz]*)([WFDNAHCZGY])(\*|\d)?([fbsvmcpgntiz]*)$/);
    if (!m) throw new Error('Zły zapis ruchu: ' + tok);
    const mods = m[1] + m[4];
    const [a, b] = ATOMS[m[2]];
    let vecs = vectors(a, b);
    const f = mods.includes('f'), bk = mods.includes('b'), s = mods.includes('s'), v = mods.includes('v');
    if (f || bk || s || v) vecs = vecs.filter(([dx, dy]) => (f && dy > 0) || (bk && dy < 0) || (s && dy === 0) || (v && dx === 0));
    out.push({
      atom: m[2], vecs,
      range: m[3] === '*' ? 8 : m[3] ? +m[3] : 1,
      mode: mods.includes('m') ? 'm' : (mods.includes('c') || mods.includes('p')) ? 'c' : 'mc',
      hop: mods.includes('p') ? 'p' : mods.includes('g') ? 'g' : null,
      lame: mods.includes('n'), thru: mods.includes('t'), init: mods.includes('i'), zone: mods.includes('z'),
    });
  }
  CACHE.set(mv, out);
  return out;
}

// ── kontekst planszy: kamienie, aury, królowie ──
export function buildCtx(s) {
  const blk = new Uint8Array(64);
  for (const o of s.st) blk[o.q] = 1;
  const trap = new Int8Array(64).fill(-1);
  for (const o of s.tr) trap[o.q] = o.c;
  const kings = [-1, -1];
  const pac = [new Uint8Array(64), new Uint8Array(64)];
  const mfz = [new Uint8Array(64), new Uint8Array(64)];
  const grd = [new Uint8Array(64), new Uint8Array(64)];
  const cmd = [new Uint8Array(64), new Uint8Array(64)];
  for (let q = 0; q < 64; q++) {
    const p = s.b[q];
    if (!p) continue;
    if (p.t === 'krol') kings[p.c] = q;
    const au = D(p.t).fl?.aura;
    if (!au) continue;
    for (const n of sasiednie(q)) {
      if (au === 'pacify') pac[1 - p.c][n] = 1;
      else if (au === 'freeze') mfz[1 - p.c][n] = 1;
      else if (au === 'guard') grd[p.c][n] = 1;
      else if (au === 'command') cmd[p.c][n] = 1;
    }
  }
  return { blk, trap, kings, pac, mfz, grd, cmd };
}

export function isFrozen(s, ctx, q, p) {
  if (p.t === 'krol') return false;
  if ((p.fz || 0) > s.ply) return true;
  return !!ctx.mfz[p.c][q] && !D(p.t).fl?.immune;
}

// Czy figura att stojąca na polu from może zbić figurę tgt na polu tq.
export function capOK(s, ctx, att, from, tq, tgt) {
  if (!tgt || tgt.c === att.c) return false;
  const ad = D(att.t);
  if (ad.fl?.noCap) return false;
  if (ctx.pac[att.c][from]) return false;
  if (tgt.t === 'krol') return true;
  const tf = D(tgt.t).fl || {};
  if (tf.unc) return false;
  if ((tgt.sh || 0) > s.ply) return false;
  if (tf.capMin && att.t !== 'krol' && ad.cost <= tf.capMin) return false;
  if (tf.immPawn && ad.fl?.pawn) return false;
  if (tf.adjOnly && cheb(from, tq) > 1) return false;
  if (tf.guardKing && ctx.kings[tgt.c] >= 0 && cheb(tq, ctx.kings[tgt.c]) === 1) return false;
  if (ctx.grd[tgt.c][tq] && cheb(from, tq) > 2) return false;
  return true;
}

// Czy zdolność wroga może dotknąć figury (zamrożenie, klątwa, harpun, opętanie...)
export function abilityTarget(s, p, fromQ, tq) {
  if (!p || p.t === 'krol') return false;
  const f = D(p.t).fl || {};
  if (f.unc || f.immune) return false;
  if (f.adjOnly && cheb(fromQ, tq) > 1) return false;
  return true;
}

const MARK = new Int32Array(64);
let STAMP = 1;
const SEEN = { has: (t) => MARK[t] === STAMP, add: (t) => { MARK[t] = STAMP; } };
function add(out, seen, m) {
  if (m.k === 'n') {
    if (MARK[m.t] === STAMP) return;
    MARK[m.t] = STAMP;
  }
  out.push(m);
}

function genAtoms(s, ctx, q, p, atoms, out, seen, capOnly) {
  const c = p.c, x = X(q), y = Y(q), f = fwd(c), b = s.b, def = D(p.t);
  for (const a of atoms) {
    if (a.init && p.m) continue;
    if (a.zone && relY(c, y) < 4) continue;
    const canM = a.mode !== 'c' && !capOnly, canC = a.mode !== 'm';
    for (const [vx, vy0] of a.vecs) {
      const vy = vy0 * f;
      if (a.hop === 'p' || a.hop === 'g') {
        let cx = x + vx, cy = y + vy, screen = false;
        while (on(cx, cy)) {
          const n = SQ(cx, cy);
          const occ = b[n] || ctx.blk[n];
          if (!screen) {
            if (occ) {
              screen = true;
              if (a.hop === 'g') {
                const lx = cx + vx, ly = cy + vy;
                if (on(lx, ly)) {
                  const l = SQ(lx, ly);
                  if (!ctx.blk[l]) {
                    const t = b[l];
                    if (!t) { if (canM) add(out, seen, { f: q, t: l, k: 'n', cap: null }); }
                    else if (canC && capOK(s, ctx, p, q, l, t)) add(out, seen, { f: q, t: l, k: 'n', cap: [l] });
                  }
                }
                break;
              }
            }
          } else if (occ) {
            const t = b[n];
            if (t && canC && capOK(s, ctx, p, q, n, t)) add(out, seen, { f: q, t: n, k: 'n', cap: [n] });
            break;
          }
          cx += vx; cy += vy;
        }
        continue;
      }
      // pole pośrednie dla figur "kulawych"
      if (a.lame && a.range === 1) {
        let blocked = false;
        if (a.atom === 'N') {
          const mx = Math.abs(vx) === 2 ? x + vx / 2 : x, my = Math.abs(vy) === 2 ? y + vy / 2 : y;
          const mq = SQ(mx, my);
          blocked = !!(b[mq] || ctx.blk[mq]);
        } else {
          const st = Math.max(Math.abs(vx), Math.abs(vy));
          const ux = Math.sign(vx), uy = Math.sign(vy);
          for (let i = 1; i < st; i++) { const mq = SQ(x + ux * i, y + uy * i); if (b[mq] || ctx.blk[mq]) blocked = true; }
        }
        if (blocked) continue;
      }
      for (let i = 1; i <= a.range; i++) {
        const cx = x + vx * i, cy = y + vy * i;
        if (!on(cx, cy)) break;
        const n = SQ(cx, cy);
        if (ctx.blk[n]) break;
        const t = b[n];
        if (!t) {
          if (canM) add(out, seen, { f: q, t: n, k: 'n', cap: null });
          else if (canC && def.fl?.ep && s.ep && s.ep.q === n && s.turn === c && a.atom === 'F') {
            const v = b[s.ep.cap];
            if (v && capOK(s, ctx, p, q, s.ep.cap, v)) add(out, seen, { f: q, t: n, k: 'n', cap: [s.ep.cap], ep: 1 });
          }
          continue;
        }
        if (a.thru) {
          if (t.c !== c && canC && capOK(s, ctx, p, q, n, t)) add(out, seen, { f: q, t: n, k: 'n', cap: [n] });
          continue;
        }
        if (t.c === c) {
          if (a.range > 1 && D(t.t).fl?.bridge) continue;
          break;
        }
        if (canC && capOK(s, ctx, p, q, n, t)) add(out, seen, { f: q, t: n, k: 'n', cap: [n] });
        break;
      }
    }
  }
}

function sq1(s, ctx, q, p, n, out, seen, capOnly) {
  // jeden krok/skok na pole n z normalnymi zasadami
  if (ctx.blk[n]) return 'blk';
  const t = s.b[n];
  if (!t) { if (!capOnly) add(out, seen, { f: q, t: n, k: 'n', cap: null }); return 'empty'; }
  if (t.c !== p.c && capOK(s, ctx, p, q, n, t)) add(out, seen, { f: q, t: n, k: 'n', cap: [n] });
  return 'occ';
}

function ride(s, ctx, q, p, dx, dy, max, out, seen, capOnly) {
  let x = X(q), y = Y(q);
  for (let i = 1; i <= max; i++) {
    x += dx; y += dy;
    if (!on(x, y)) return;
    const r = sq1(s, ctx, q, p, SQ(x, y), out, seen, capOnly);
    if (r !== 'empty') return;
  }
}

function genSpecial(s, ctx, q, p, spec, out, seen, capOnly) {
  const c = p.c, x = X(q), y = Y(q), b = s.b;
  switch (spec) {
    case 'any': {
      if (capOnly) return;
      const ek = ctx.kings[1 - c];
      for (let n = 0; n < 64; n++) {
        if (n === q || b[n] || ctx.blk[n]) continue;
        if (ek >= 0 && cheb(n, ek) <= 1) continue;
        add(out, seen, { f: q, t: n, k: 'n', cap: null });
      }
      return;
    }
    case 'wrap': {
      for (const [dx, dy] of [[0, 1], [0, -1]]) ride(s, ctx, q, p, dx, dy, 8, out, seen, capOnly);
      for (const dx of [1, -1]) {
        for (let i = 1; i < 8; i++) {
          const nx = (x + dx * i + 16) % 8;
          const r = sq1(s, ctx, q, p, SQ(nx, y), out, seen, capOnly);
          if (r !== 'empty') break;
        }
      }
      return;
    }
    case 'bounce': {
      for (let [dx, dy] of DIAG) {
        let cx = x, cy = y, bounced = false;
        for (let st = 0; st < 14; st++) {
          let nx = cx + dx;
          const ny = cy + dy;
          if (ny < 0 || ny > 7) break;
          if (nx < 0 || nx > 7) {
            if (bounced) break;
            dx = -dx; bounced = true; nx = cx + dx;
            if (nx < 0 || nx > 7) break;
          }
          cx = nx; cy = ny;
          const n = SQ(cx, cy);
          if (n === q) break;
          const r = sq1(s, ctx, q, p, n, out, seen, capOnly);
          if (r !== 'empty') break;
        }
      }
      return;
    }
    case 'gryf':
    case 'manti': {
      const first = spec === 'gryf' ? DIAG : ORTH;
      for (const [dx, dy] of first) {
        const x1 = x + dx, y1 = y + dy;
        if (!on(x1, y1)) continue;
        const q1 = SQ(x1, y1);
        const r = sq1(s, ctx, q, p, q1, out, seen, capOnly);
        if (r !== 'empty') continue;
        const outs = spec === 'gryf' ? [[dx, 0], [0, dy]] : dx !== 0 ? [[dx, 1], [dx, -1]] : [[1, dy], [-1, dy]];
        for (const [ox, oy] of outs) {
          let cx = x1, cy = y1;
          for (let i = 0; i < 8; i++) {
            cx += ox; cy += oy;
            if (!on(cx, cy)) break;
            const rr = sq1(s, ctx, q, p, SQ(cx, cy), out, seen, capOnly);
            if (rr !== 'empty') break;
          }
        }
      }
      return;
    }
    case 'rose': {
      for (let i = 0; i < 8; i++) for (const dir of [1, -1]) {
        let cx = x, cy = y;
        for (let st = 0; st < 7; st++) {
          const [vx, vy] = KN_CIRCLE[(i + dir * st + 16) % 8];
          cx += vx; cy += vy;
          if (!on(cx, cy)) break;
          const n = SQ(cx, cy);
          if (n === q) break;
          const r = sq1(s, ctx, q, p, n, out, seen, capOnly);
          if (r !== 'empty') break;
        }
      }
      return;
    }
    case 'kangur': {
      for (const [dx, dy] of DIR8) {
        let cx = x + dx, cy = y + dy;
        while (on(cx, cy) && !b[SQ(cx, cy)] && !ctx.blk[SQ(cx, cy)]) { cx += dx; cy += dy; }
        if (!on(cx, cy)) continue;
        const ax = cx + dx, ay = cy + dy, lx = cx + 2 * dx, ly = cy + 2 * dy;
        if (!on(lx, ly)) continue;
        const aq = SQ(ax, ay), l = SQ(lx, ly);
        if (b[aq] || ctx.blk[aq] || ctx.blk[l]) continue;
        sq1(s, ctx, q, p, l, out, seen, capOnly);
      }
      return;
    }
    case 'locust': {
      for (const [dx, dy] of DIR8) {
        if (!on(x + dx, y + dy)) continue;
        const a = SQ(x + dx, y + dy);
        if (ctx.blk[a]) continue;
        const t = b[a];
        if (!t) { if (!capOnly) add(out, seen, { f: q, t: a, k: 'n', cap: null }); continue; }
        if (t.c === c || !on(x + 2 * dx, y + 2 * dy)) continue;
        const l = SQ(x + 2 * dx, y + 2 * dy);
        if (b[l] || ctx.blk[l]) continue;
        if (capOK(s, ctx, p, q, a, t)) add(out, seen, { f: q, t: l, k: 'n', cap: [a] });
      }
      return;
    }
    case 'withdraw': {
      for (const [dx, dy] of DIR8) {
        let cap = null;
        if (on(x - dx, y - dy)) {
          const bq = SQ(x - dx, y - dy), t = b[bq];
          if (t && t.c !== c && capOK(s, ctx, p, q, bq, t)) cap = [bq];
        }
        if (capOnly && !cap) continue;
        let cx = x, cy = y;
        for (let i = 0; i < 3; i++) {
          cx += dx; cy += dy;
          if (!on(cx, cy)) break;
          const n = SQ(cx, cy);
          if (b[n] || ctx.blk[n]) break;
          add(out, seen, { f: q, t: n, k: 'n', cap });
        }
      }
      return;
    }
    case 'longleap': {
      for (const [dx, dy] of DIR8) {
        let cx = x, cy = y;
        const caps = [];
        for (let i = 0; i < 8; i++) {
          const nx = cx + dx, ny = cy + dy;
          if (!on(nx, ny)) break;
          const n = SQ(nx, ny);
          if (ctx.blk[n]) break;
          const t = b[n];
          if (!t) {
            if (caps.length || !capOnly) add(out, seen, { f: q, t: n, k: 'n', cap: caps.length ? caps.slice() : null });
            cx = nx; cy = ny;
            continue;
          }
          const lx = nx + dx, ly = ny + dy;
          if (t.c !== c && on(lx, ly) && !b[SQ(lx, ly)] && !ctx.blk[SQ(lx, ly)] && capOK(s, ctx, p, q, n, t)) {
            caps.push(n); cx = nx; cy = ny;
            continue;
          }
          break;
        }
      }
      return;
    }
    case 'double': {
      for (const [dx, dy] of DIR8) {
        if (!on(x + dx, y + dy)) continue;
        const a = SQ(x + dx, y + dy);
        if (ctx.blk[a]) continue;
        const t = b[a];
        if (t) { if (t.c !== c && capOK(s, ctx, p, q, a, t)) add(out, seen, { f: q, t: a, k: 'n', cap: [a] }); continue; }
        if (!capOnly) add(out, seen, { f: q, t: a, k: 'n', cap: null });
        for (const [ex, ey] of DIR8) {
          const bx = x + dx + ex, by = y + dy + ey;
          if (!on(bx, by)) continue;
          const n = SQ(bx, by);
          if (n === q || ctx.blk[n]) continue;
          const u = b[n];
          if (!u) { if (!capOnly) add(out, seen, { f: q, t: n, k: 'n', cap: null }); }
          else if (u.c !== c && capOK(s, ctx, p, q, n, u)) add(out, seen, { f: q, t: n, k: 'n', cap: [n] });
        }
      }
      return;
    }
    case 'grow': {
      const r = 1 + Math.min(2, p.d?.g || 0);
      genAtoms(s, ctx, q, p, parseMv(`W${r} F${r}`), out, seen, capOnly);
      return;
    }
    case 'mimic': {
      const lt = s.last[1 - c];
      if (!lt || lt === 'blazen' || lt === 'lustro') return;
      const ld = D(lt);
      if (ld.mv) genAtoms(s, ctx, q, p, parseMv(ld.mv), out, seen, capOnly);
      if (ld.fl?.spec && ld.fl.spec !== 'any' && ld.fl.spec !== 'mimic') genSpecial(s, ctx, q, p, ld.fl.spec, out, seen, capOnly);
      return;
    }
    case 'chimera': {
      genAtoms(s, ctx, q, p, parseMv(['N', 'F3', 'W3'][p.d?.f || 0]), out, seen, capOnly);
      return;
    }
    case 'druid': {
      genAtoms(s, ctx, q, p, parseMv((p.d?.f || 0) === 0 ? 'W F D' : 'F*'), out, seen, capOnly);
      return;
    }
  }
}

function genRanged(s, ctx, q, p, r, out) {
  const c = p.c, x = X(q), y = Y(q), b = s.b;
  const shoot = (n) => { const t = b[n]; if (t && t.c !== c && capOK(s, ctx, p, q, n, t)) out.push({ f: q, t: n, k: 'r', cap: [n] }); };
  if (r.t === 'line' || r.t === 'fwd') {
    const dirs = r.t === 'line' ? DIR8 : [[0, fwd(c)]];
    for (const [dx, dy] of dirs) {
      for (let i = 1; i <= r.max; i++) {
        const cx = x + dx * i, cy = y + dy * i;
        if (!on(cx, cy)) break;
        const n = SQ(cx, cy);
        if (ctx.blk[n]) break;
        if (b[n]) { if (i >= r.min) shoot(n); break; }
      }
    }
  } else if (r.t === 'lob') {
    for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [2, -2], [-2, 2], [-2, -2]]) if (on(x + dx, y + dy)) shoot(SQ(x + dx, y + dy));
  } else if (r.t === 'reap') {
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) {
      if (!dx && !dy) continue;
      if (!on(x + dx, y + dy)) continue;
      const n = SQ(x + dx, y + dy), t = b[n];
      if (t && t.t !== 'krol' && D(t.t).cost <= 2) shoot(n);
    }
  }
}

export function abilityReady(s, p) {
  const a = D(p.t).fl?.act;
  if (!a) return false;
  if ((p.d?.cd || 0) > s.ply) return false;
  if (a.ch !== undefined && (p.d?.ch ?? a.ch) <= 0) return false;
  return true;
}

function genActive(s, ctx, q, p, a, out, ai) {
  const c = p.c, x = X(q), y = Y(q), b = s.b;
  const A = (o) => out.push({ f: q, t: q, k: 'a', ab: a.t, ...o });
  const within = (r, fn) => { for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) { if ((dx || dy) && on(x + dx, y + dy)) fn(SQ(x + dx, y + dy)); } };
  switch (a.t) {
    case 'pull':
      for (const [dx, dy] of DIR8) {
        for (let i = 1; i <= 3; i++) {
          const cx = x + dx * i, cy = y + dy * i;
          if (!on(cx, cy)) break;
          const n = SQ(cx, cy);
          if (ctx.blk[n]) break;
          const t = b[n];
          if (!t) continue;
          if (i >= 2 && t.c !== c && abilityTarget(s, t, q, n)) A({ tg: n, tg2: SQ(x + dx, y + dy) });
          break;
        }
      }
      return;
    case 'raise':
      for (const n of sasiednie(q)) if (!b[n] && !ctx.blk[n] && relY(c, Y(n)) <= 3) A({ tg: n });
      return;
    case 'shield':
      for (const n of sasiednie(q)) { const t = b[n]; if (t && t.c === c && t.t !== 'krol' && !((t.sh || 0) > s.ply)) A({ tg: n }); }
      return;
    case 'armor':
      for (const n of sasiednie(q)) { const t = b[n]; if (t && t.c === c && t.t !== 'krol' && !t.ar) A({ tg: n }); }
      return;
    case 'transmute':
      for (const n of sasiednie(q)) { const t = b[n]; if (t && t.c === c && t.t === 'pionek') A({ tg: n }); }
      return;
    case 'freeze':
      within(2, (n) => { const t = b[n]; if (t && t.c !== c && abilityTarget(s, t, q, n) && !((t.fz || 0) > s.ply)) A({ tg: n }); });
      return;
    case 'hex':
      within(3, (n) => { const t = b[n]; if (t && t.c !== c && t.t !== 'zaba' && abilityTarget(s, t, q, n)) A({ tg: n }); });
      return;
    case 'fire':
      within(2, (n) => { const t = b[n]; if (t && t.c !== c && abilityTarget(s, t, q, n) && !((t.sh || 0) > s.ply)) A({ tg: n }); });
      return;
    case 'swap':
      within(3, (n) => { const t = b[n]; if (t && t.c === c && t.t !== 'krol') A({ tg: n }); });
      return;
    case 'spyswap':
      for (const n of sasiednie(q)) { const t = b[n]; if (t && t.c !== c && abilityTarget(s, t, q, n)) A({ tg: n }); }
      return;
    case 'trap': {
      if (s.tr.filter((o) => o.o === p.u).length >= 2) return;
      const opts = [];
      within(2, (n) => { if (!b[n] && !ctx.blk[n] && ctx.trap[n] < 0) opts.push(n); });
      if (ai) {
        // SI rozważa tylko pola w stronę przeciwnika
        const fw = opts.filter((n) => relY(c, Y(n)) > relY(c, y)).slice(0, 3);
        for (const n of fw) A({ tg: n });
      } else for (const n of opts) A({ tg: n });
      return;
    }
    case 'throw':
      for (const [dx, dy] of DIR8) {
        if (!on(x + dx, y + dy)) continue;
        const fq = SQ(x + dx, y + dy), t = b[fq];
        if (!t || t.c !== c || t.t === 'krol') continue;
        for (const k of [1, 2]) {
          const lx = x - dx * k, ly = y - dy * k;
          if (!on(lx, ly)) break;
          const l = SQ(lx, ly);
          if (b[l] || ctx.blk[l]) break;
          A({ tg: fq, tg2: l });
        }
      }
      return;
    case 'bard': {
      let any = false;
      within(2, (n) => {
        const t = b[n];
        if (!t || t.c !== c || !D(t.t).fl?.pawn) return;
        const ny = Y(n) + fwd(c);
        if (ny < 0 || ny > 7) return;
        const f = SQ(X(n), ny);
        if (!b[f] && !ctx.blk[f]) any = true;
      });
      if (any) A({});
      return;
    }
    case 'form':
      A({});
      return;
  }
}

export function genPiece(s, ctx, q, p, out, opts = {}) {
  const def = D(p.t);
  const fl = def.fl || {};
  const capOnly = !!opts.capOnly;
  if (isFrozen(s, ctx, q, p)) return;
  const start = out.length;
  STAMP++;
  const seen = SEEN;
  if (def.mv) genAtoms(s, ctx, q, p, def._mv || (def._mv = parseMv(def.mv)), out, seen, capOnly);
  if (fl.spec) genSpecial(s, ctx, q, p, fl.spec, out, seen, capOnly);
  if (p.t !== 'krol' && ctx.cmd[p.c][q] && fl.aura !== 'command') genAtoms(s, ctx, q, p, parseMv('W F'), out, seen, capOnly);
  if (fl.ranged) genRanged(s, ctx, q, p, fl.ranged, out);
  // awans
  if (fl.promo) {
    const end = out.length;
    for (let i = start; i < end; i++) {
      const m = out[i];
      if (m.k === 'n' && relY(p.c, Y(m.t)) === 7) {
        const list = opts.ai ? ['hetman', 'skoczek'] : fl.promo;
        m.pr = list[0];
        for (let j = 1; j < list.length; j++) out.push({ ...m, pr: list[j] });
      }
    }
  }
  if (capOnly || opts.noExtra) return;
  // akcje dodatkowe po ruchu
  if (fl.post === 'demon' && (p.d?.cd || 0) <= s.ply) for (let i = start; i < out.length; i++) if (out[i].k === 'n') out[i].fu = 'demon';
  if (fl.post === 'stone' && s.st.filter((o) => o.o === p.u).length < 2) for (let i = start; i < out.length; i++) if (out[i].k === 'n') out[i].fu = 'stone';
  if (fl.onCap === 'chain') for (let i = start; i < out.length; i++) if (out[i].k === 'n' && out[i].cap) out[i].fu = 'step';
  if (fl.act && abilityReady(s, p)) genActive(s, ctx, q, p, fl.act, out, opts.ai);
}

export function genMoves(s, c, opts = {}) {
  const ctx = opts.ctx || buildCtx(s);
  const out = [];
  for (let q = 0; q < 64; q++) {
    const p = s.b[q];
    if (p && p.c === c) genPiece(s, ctx, q, p, out, opts);
  }
  return out;
}

export function attacked(s, q, byC, ctx) {
  const list = genMoves(s, byC, { capOnly: true, ctx: ctx || buildCtx(s) });
  for (const m of list) if (m.cap && m.cap.includes(q)) return true;
  return false;
}

export function kingSq(s, c) {
  for (let q = 0; q < 64; q++) { const p = s.b[q]; if (p && p.t === 'krol' && p.c === c) return q; }
  return -1;
}

export function inCheck(s, c) {
  const k = kingSq(s, c);
  if (k < 0) return true;
  return attacked(s, k, 1 - c);
}
