// Scenariusze w przeglądarce: Demon, zdolność, promocja, wygrana w kampanii z nagrodą.
export default async ({ ev, shot, wait, log, send }) => {
  await send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:8850/?t=' + Date.now() });
  await wait(2000);
  await ev(`localStorage.clear(); window.__gra.M.dane.decki = []; window.__gra.M.ustaw('dzwiek', 0)`);
  const klik = async (pole, prawy) => ev(`(() => { const g = document.querySelector('.klik'); const r = g.getBoundingClientRect(); const P = r.width / 8; const flip = window.__gra.gra().flip; let x = '${pole}'.charCodeAt(0) - 97, y = +'${pole}'[1] - 1; const kol = flip ? 7 - x : x, rz = flip ? y : 7 - y; g.dispatchEvent(new MouseEvent('click', { clientX: r.left + kol * P + P / 2, clientY: r.top + rz * P + P / 2, bubbles: true })); })()`);
  const pos = (list, turn = 0) => `(() => { const s = { b: new Array(64).fill(null), turn: ${turn}, ply: 0, hm: 0, ep: null, st: [], tr: [], last: [null, null], seed: 3, uid: 0, dead: [[], []] }; const sq = (n) => (n.charCodeAt(0) - 97) + (+n[1] - 1) * 8; for (const [t, c, n] of ${JSON.stringify(list)}) s.b[sq(n)] = { u: ++s.uid, t, c, m: true, h: sq(n), d: null, fz: 0, sh: 0, ar: false }; return s; })()`;
  const ustawStan = async (list, turn = 0) => ev(`(() => { const g = window.__gra.gra(); g.s = ${pos(list, turn)}; g.hist = new Map(); g.st = window.__status(g.s, 1); g.moves = g.st.moves; g.blokada = false; g.wybierz(-1); g.rysuj(); })()`);
  await ev(`import('/src/engine/rules.js').then(m => { window.__status = m.status; })`);
  const klas = `{ rows: 2, cells: ['wieza','skoczek','goniec','hetman','krol','goniec','skoczek','wieza', ...Array(8).fill('pionek')] }`;
  await ev(`window.__gra.graj({ deckGracza: ${klas}, deckBota: ${klas}, poziom: 'latwy', kolorGracza: 0, nazwaBota: 'Bot', tytul: 'Scenariusz', tryb: 'piaskownica', cofanie: true, onKoniec: (w) => { window.__wynik = w; } })`);
  await wait(800);

  // 1. Demon + opętanie
  await ustawStan([['krol', 0, 'a1'], ['krol', 1, 'h8'], ['demon', 0, 'c1'], ['wieza', 1, 'd8'], ['skoczek', 1, 'b8'], ['pionek', 1, 'h7'], ['pionek', 1, 'g7']]);
  await klik('c1'); await wait(200);
  await klik('f4'); await wait(400);
  log('baner demona:', await ev(`document.querySelector('.baner').textContent`));
  log('cele opętania:', await ev(`document.querySelectorAll('.znacznik.cel-opetania').length`));
  await shot('20-demon-wybor');
  await klik('d8'); await wait(300);
  log('cele ruchu opętanej:', await ev(`document.querySelectorAll('.znacznik.dodatkowy').length`));
  await klik('d5'); await wait(800);
  log('po opętaniu – log:', await ev(`[...document.querySelectorAll('.log div')].slice(-2).map(d => d.textContent).join(' | ')`));
  await shot('21-demon-po');
  await wait(2500);

  // 2. Zdolność: Lodowy Mag
  await ustawStan([['krol', 0, 'a1'], ['krol', 1, 'h8'], ['magLodu', 0, 'd4'], ['hetman', 1, 'e6'], ['pionek', 1, 'h7']]);
  await klik('d4'); await wait(200);
  await ev(`document.querySelector('.akcje .btn').click()`); await wait(200);
  log('cele zdolności:', await ev(`document.querySelectorAll('.znacznik.zdolnosc').length`));
  await klik('e6'); await wait(800);
  log('zamrożona?', await ev(`!!document.querySelector('.figura.zamrozona')`));
  await shot('22-zamrozenie');
  await wait(2500);

  // 3. Promocja
  await ustawStan([['krol', 0, 'a1'], ['krol', 1, 'h8'], ['pionek', 0, 'c7'], ['pionek', 1, 'h7']]);
  await klik('c7'); await wait(200);
  await klik('c8'); await wait(400);
  log('okno promocji:', await ev(`document.querySelectorAll('.wybor-promocji button').length`));
  await shot('23-promocja');
  await ev(`document.querySelectorAll('.wybor-promocji button')[3].click()`); await wait(600);
  log('po promocji – skoczek na c8?', await ev(`window.__gra.gra().s.b[58]?.t`));
  await wait(2500);

  // 4. Kampania: wygrana etapu 3 i nagroda
  await ev(`window.__gra.M.ukoncz(1); window.__gra.M.ukoncz(2);`);
  await ev(`window.__gra.kampania()`); await wait(400);
  await ev(`window.__gra.odprawa(window.__gra.ETAPY[2])`); await wait(300);
  await ev(`[...document.querySelectorAll('#modal .btn')].find(b => b.textContent.includes('Graj')).click()`); await wait(1200);
  await ustawStan([['krol', 0, 'a1'], ['krol', 1, 'h8'], ['hetman', 0, 'g1'], ['wieza', 0, 'a7']]);
  await klik('g1'); await wait(200);
  await klik('g7'); await wait(2500);
  log('modal po wygranej:', await ev(`document.querySelector('#modal h2')?.textContent`));
  await shot('24-nagroda');
  log('ukończone etapy:', await ev(`JSON.stringify(window.__gra.M.postep().ukonczone)`));
};
