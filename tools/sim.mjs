// Symulacje balansu (boty grają ze sobą równolegle).
//   node tools/sim.mjs figury [gier=10] [id,id,...]   – efektywna wartość każdej figury względem kosztu
//   node tools/sim.mjs druzyny [gier=6] [budzet=60]    – turniej archetypów drużyn (kombinacje)
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const AI = { maxDepth: 2, time: 70, noise: 18, blunder: 0, q: 3 };

async function graj(deckW, deckB, seed) {
  const { setup, apply, status, positionKey } = await import('../src/engine/rules.js');
  const { think, evaluate } = await import('../src/engine/ai.js');
  let s = setup(deckW, deckB, seed);
  const hist = new Map();
  for (let ply = 0; ply < 400; ply++) {
    const k = positionKey(s);
    hist.set(k, (hist.get(k) || 0) + 1);
    const st = status(s, hist.get(k));
    if (st.over) return { w: st.winner === 0 ? 1 : st.winner === 1 ? 0 : 0.5, ply, pow: st.reason };
    if (ply >= 180) {
      const e = evaluate(s) * (s.turn === 0 ? 1 : -1);
      return { w: e > 250 ? 1 : e < -250 ? 0 : 0.5, ply, pow: 'ocena' };
    }
    const m = think(s, 'latwy', { ...AI, seed: seed * 1000 + ply, moves: st.moves });
    s = apply(s, m).s;
  }
  return { w: 0.5, ply: 400, pow: 'limit' };
}

if (!isMainThread) {
  parentPort.on('message', async (t) => {
    try { parentPort.postMessage({ id: t.id, r: await graj(t.w, t.b, t.seed) }); } catch (e) { parentPort.postMessage({ id: t.id, err: e.stack }); }
  });
} else {
  const { klasycznyDeck, autoDeck, koszt, nowyDeck } = await import('../src/engine/deck.js');
  const { PIECES, D } = await import('../src/engine/pieces.js');
  const tryb = process.argv[2] || 'druzyny';
  const N = Math.max(1, os.cpus().length - 1);
  const pula = [];
  for (let i = 0; i < N; i++) pula.push(new Worker(fileURLToPath(import.meta.url)));
  async function uruchom(zadania, postep) {
    let i = 0, done = 0;
    const wyn = new Array(zadania.length);
    await new Promise((res) => {
      const dalej = (w) => {
        if (i >= zadania.length) { if (done === zadania.length) res(); return; }
        const id = i++;
        w.once('message', (msg) => {
          if (msg.err) console.error(msg.err);
          wyn[id] = msg.r || { w: 0.5 };
          done++;
          if (postep && done % 20 === 0) process.stderr.write(`  ${done}/${zadania.length}\n`);
          if (done === zadania.length) res(); else dalej(w);
        });
        w.postMessage({ id, ...zadania[id] });
      };
      for (const w of pula) dalej(w);
    });
    return wyn;
  }
  const t0 = Date.now();

  if (tryb === 'figury') {
    const G = +process.argv[3] || 10;
    const tylko = process.argv[4] ? process.argv[4].split(',') : null;
    const baza = klasycznyDeck(2);
    // wariant: zamień Gońca c1 (3 pkt) na figurę X; piechota: zamień pionki c2 i f2
    const warianty = [];
    for (const p of PIECES) {
      if (p.id === 'krol' || p.id === 'pionek') continue;
      if (tylko && !tylko.includes(p.id)) continue;
      const d = JSON.parse(JSON.stringify(baza));
      if (p.front) { d.cells[8 + 2] = p.id; if (p.max >= 2) d.cells[8 + 5] = p.id; }
      else d.cells[2] = p.id;
      warianty.push({ id: p.id, d, delta: p.front ? (p.max >= 2 ? 2 : 1) * (p.cost - 1) : p.cost - 3 });
    }
    // kalibracja: skoczek(0), wieża(+2), hetman(+6), pionek w miejsce gońca(-2), bez gońca(-3)
    const kal = [];
    for (const [nazwa, id, delta] of [['Goniec→Pionek', 'pionek', -2], ['Goniec→puste', null, -3], ['Goniec→Wieża', 'wieza', 2], ['Goniec→Hetman', 'hetman', 6], ['Goniec→Smok(7)', 'smok', 4]]) {
      const d = JSON.parse(JSON.stringify(baza));
      d.cells[2] = id;
      kal.push({ id: nazwa, d, delta, kal: 1 });
    }
    const wszystkie = [...kal, ...warianty];
    const zad = [];
    wszystkie.forEach((v, vi) => { for (let g = 0; g < G; g++) zad.push({ vi, w: g % 2 ? baza : v.d, b: g % 2 ? v.d : baza, seed: 1000 + g * 7 + vi * 131, odwr: g % 2 }); });
    const r = await uruchom(zad, true);
    const wyn = wszystkie.map(() => ({ s: 0, n: 0 }));
    zad.forEach((z, i) => { const sc = z.odwr ? 1 - r[i].w : r[i].w; wyn[z.vi].s += sc; wyn[z.vi].n++; });
    const pts = wszystkie.map((v, i) => ({ id: v.id, delta: v.delta, score: wyn[i].s / wyn[i].n, kal: v.kal }));
    // regresja wynik ~ delta (kalibracja + klasyczne)
    const cal = pts.filter((p) => p.kal || ['skoczek', 'goniec', 'wieza', 'hetman'].includes(p.id));
    const mx = cal.reduce((a, p) => a + p.delta, 0) / cal.length, my = cal.reduce((a, p) => a + p.score, 0) / cal.length;
    const b = cal.reduce((a, p) => a + (p.delta - mx) * (p.score - my), 0) / cal.reduce((a, p) => a + (p.delta - mx) ** 2, 0);
    const a = my - b * mx;
    console.log(`\nKalibracja: wynik ≈ ${a.toFixed(3)} + ${b.toFixed(3)} × (różnica punktów)`);
    console.log('figura'.padEnd(16), 'koszt', 'wynik', 'efekt.różnica', 'sugestia');
    for (const p of pts) {
      const eff = (p.score - a) / b;
      const d = p.kal ? null : D(p.id);
      const ile = d ? (d.front ? (d.max >= 2 ? 2 : 1) : 1) : 1;
      const sugerowany = d ? (d.front ? 1 + eff / ile : 3 + eff) : null;
      const flaga = d && Math.abs(sugerowany - d.cost) >= 1.5 ? '  <<<' : '';
      console.log(String(p.id).padEnd(16), String(d ? d.cost : '').padEnd(5), p.score.toFixed(2).padEnd(5), eff.toFixed(1).padStart(6), d ? ('   ~' + sugerowany.toFixed(1) + flaga) : '');
    }
  } else if (tryb === 'druzyny') {
    const G = +process.argv[3] || 6;
    const B = +process.argv[4] || 60;
    const all = PIECES.map((p) => p.id);
    const reczny = (nazwa, back, second, front) => {
      const d = nowyDeck(nazwa, 'piaskownica', 3);
      back.forEach((t, x) => (d.cells[x] = t));
      second.forEach((t, x) => (d.cells[8 + x] = t));
      front.forEach((t, x) => (d.cells[16 + x] = t));
      return d;
    };
    const P8 = Array(8).fill('pionek');
    const druzyny = [
      reczny('Klasyczna+', ['wieza', 'skoczek', 'goniec', 'hetman', 'krol', 'goniec', 'skoczek', 'wieza'], [null, null, 'rycerz', 'skoczek', 'goniec', 'rycerz', 'goniec', null], P8),
      reczny('Demon+Teleportery', ['wieza', 'teleporter', 'demon', 'hetman', 'krol', 'teleporter', 'skoczek', 'wieza'], [null, null, 'rycerz', null, null, 'rycerz', null, null], P8),
      reczny('Idioci+Kamieniarze', ['wieza', 'skoczek', 'goniec', 'hetman', 'krol', 'goniec', 'skoczek', 'wieza'], [null, null, null, null, null, null, null, null], ['pionek', 'kamieniarz', 'idiota', 'pionek', 'pionek', 'idiota', 'kamieniarz', 'pionek']),
      reczny('Błazen+Obrońcy', ['wieza', 'skoczek', 'goniec', 'hetman', 'krol', 'goniec', 'blazen', 'wieza'], [null, 'golem', 'straznik', 'gwardzista', 'gwardzista', 'meduza', null, null], P8),
      reczny('Zasięg+Kontrola', ['wieza', 'mysliwy', 'magLodu', 'hetman', 'krol', 'kanclerz', 'meduza', 'wieza'], [null, null, null, 'rycerz', null, null, null, null], P8),
      autoDeck({ pool: all, budzet: B, rows: 3, styl: 'magiczny', seed: 5, nazwa: 'Same zdolności' }),
      autoDeck({ pool: all, budzet: B, rows: 3, styl: 'egzotyczny', seed: 6, nazwa: 'Egzotyczna' }),
      autoDeck({ pool: all, budzet: B, rows: 3, styl: 'agresywny', seed: 7, nazwa: 'Agresywna' }),
      autoDeck({ pool: all, budzet: B, rows: 3, styl: 'obronny', seed: 8, nazwa: 'Obronna' }),
    ];
    for (const d of druzyny) d.nazwa = d.nazwa + ` (${koszt(d).total})`;
    const zad = [];
    for (let i = 0; i < druzyny.length; i++) for (let j = i + 1; j < druzyny.length; j++) for (let g = 0; g < G; g++) {
      const odwr = g % 2;
      zad.push({ i, j, odwr, w: odwr ? druzyny[j] : druzyny[i], b: odwr ? druzyny[i] : druzyny[j], seed: 77 + g * 13 + i * 101 + j * 7 });
    }
    const r = await uruchom(zad, true);
    const pkt = druzyny.map(() => ({ s: 0, n: 0 }));
    const mac = druzyny.map(() => druzyny.map(() => ({ s: 0, n: 0 })));
    zad.forEach((z, k) => {
      const wi = z.odwr ? 1 - r[k].w : r[k].w;
      pkt[z.i].s += wi; pkt[z.i].n++; pkt[z.j].s += 1 - wi; pkt[z.j].n++;
      mac[z.i][z.j].s += wi; mac[z.i][z.j].n++; mac[z.j][z.i].s += 1 - wi; mac[z.j][z.i].n++;
    });
    console.log(`\nTurniej drużyn (budżet ~${B}, ${G} gier na parę):`);
    druzyny.map((d, i) => ({ d, i, w: pkt[i].s / pkt[i].n })).sort((a, b) => b.w - a.w).forEach(({ d, i, w }) => {
      console.log(d.nazwa.padEnd(30), (w * 100).toFixed(0).padStart(3) + '%', '  ', mac[i].map((m, j) => (i === j ? ' -- ' : ((m.s / m.n) * 100).toFixed(0).padStart(4))).join(''));
    });
    const powody = {};
    for (const x of r) powody[x.pow] = (powody[x.pow] || 0) + 1;
    console.log('Zakończenia:', JSON.stringify(powody), 'śr. półruchów:', (r.reduce((a, x) => a + x.ply, 0) / r.length).toFixed(0));
  }
  console.log(`(czas ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  for (const w of pula) w.terminate();
}
