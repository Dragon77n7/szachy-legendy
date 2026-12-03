// Podstawowe narzędzia silnika: współrzędne, klonowanie stanu, losowość zależna od stanu.
// Pole: q = y*8 + x, y=0 to pierwszy rząd Białych (dół planszy).
export const X = (q) => q & 7;
export const Y = (q) => q >> 3;
export const SQ = (x, y) => y * 8 + x;
export const on = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8;
export const fwd = (c) => (c === 0 ? 1 : -1);
export const relY = (c, y) => (c === 0 ? y : 7 - y);
export const cheb = (a, b) => Math.max(Math.abs(X(a) - X(b)), Math.abs(Y(a) - Y(b)));
export const DIR8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export const PLIK = 'abcdefgh';
export const nazwaPola = (q) => PLIK[X(q)] + (Y(q) + 1);

export function sasiednie(q) {
  const r = [];
  const x = X(q), y = Y(q);
  for (const [dx, dy] of DIR8) if (on(x + dx, y + dy)) r.push(SQ(x + dx, y + dy));
  return r;
}

export function clonePiece(p) {
  if (!p) return null;
  const n = { ...p };
  if (p.d) n.d = { ...p.d };
  if (p.hx) n.hx = { ...p.hx };
  return n;
}

export function cloneState(s) {
  return {
    b: s.b.map(clonePiece),
    turn: s.turn,
    ply: s.ply,
    hm: s.hm,
    ep: s.ep,
    st: s.st.map((o) => ({ ...o })),
    tr: s.tr.map((o) => ({ ...o })),
    last: s.last.slice(),
    seed: s.seed,
    uid: s.uid,
    dead: [s.dead[0].slice(), s.dead[1].slice()],
  };
}

// Losowość deterministyczna względem stanu: ten sam stan + ten sam ruch = ten sam wynik,
// dzięki czemu sprawdzanie legalności ruchu i prawdziwy ruch zawsze się zgadzają.
export function rnd(s) {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function seededRandom(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
