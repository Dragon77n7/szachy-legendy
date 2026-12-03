// Test w prawdziwej przeglądarce: node tools/cdp.mjs test/przegladarka.mjs test/shots (z działającym serwerem na 8850)
export default async ({ ev, shot, wait, log, send }) => {
  await send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:8850/?t=' + Date.now() });
  await wait(2000);
  await ev(`localStorage.clear(); location.reload()`).catch(() => {});
  await wait(2000);
  await ev(`window.__gra.M.ustaw('dzwiek', 0)`);
  await shot('01-menu');
  log('menu:', await ev(`document.querySelectorAll('.menu .btn').length`), 'przyciski');

  await ev(`window.__gra.kolekcja()`); await wait(600);
  log('kolekcja kafli:', await ev(`document.querySelectorAll('.kafel').length`));
  await shot('02-kolekcja');
  await ev(`document.querySelectorAll('.kafel')[6].click()`); await wait(500);
  await shot('03-figura');

  await ev(`window.__gra.kampania()`); await wait(600);
  await shot('04-kampania');
  await ev(`document.querySelector('.etap').click()`); await wait(500);
  await shot('05-odprawa');
  await ev(`[...document.querySelectorAll('#modal .btn')].find(b => b.textContent.includes('Graj')).click()`); await wait(1500);
  await shot('06-gra-start');
  // kliknij pionek e2 i ruch e4
  const klik = async (pole) => ev(`(() => { const g = document.querySelector('.klik'); const r = g.getBoundingClientRect(); const P = r.width / 8; const x = '${pole}'.charCodeAt(0) - 97, y = +'${pole}'[1] - 1; const ev = new MouseEvent('click', { clientX: r.left + x * P + P / 2, clientY: r.top + (7 - y) * P + P / 2, bubbles: true }); g.dispatchEvent(ev); })()`);
  await klik('e2'); await wait(300);
  log('znaczniki po wyborze e2:', await ev(`document.querySelectorAll('.znacznik').length`));
  await shot('07-wybor');
  await klik('e4'); await wait(3000);
  log('log:', await ev(`[...document.querySelectorAll('.log div')].map(d => d.textContent).join(' | ')`));
  await shot('08-po-ruchu');

  // piaskownica z niezwykłymi figurami
  await ev(`(() => { const d = { id: 'testowy', nazwa: 'Test', tryb: 'piaskownica', rows: 3, budzet: 80, cells: ['wieza','demon','teleporter','hetman','krol','blazen','skoczek','mysliwy', null,'magLodu',null,'kamieniarz',null,'lucznik',null,null, 'pionek','pionek','idiota','pionek','pionek','tarczownik','pionek','pionek'] }; window.__gra.M.zapiszDeck(d); })()`);
  await ev(`window.__gra.graj({ deckGracza: window.__gra.M.deck('testowy'), deckBota: window.__gra.M.deck('testowy'), poziom: 'latwy', kolorGracza: 0, nazwaBota: 'Bot', tytul: 'Test', tryb: 'piaskownica', cofanie: true, onKoniec: () => {} })`);
  await wait(1200);
  await klik('d3'); await wait(300); // pusty? magLodu jest na b2 (rows3: r1 x1)
  await klik('b2'); await wait(300);
  await shot('09-maglodu');
  log('przycisk zdolności:', await ev(`!!document.querySelector('.akcje .btn')`));
  await klik('d2'); await wait(300); // kamieniarz r1 x3 = d2
  await klik('d5'); await wait(500);
  log('baner kamieniarza:', await ev(`document.querySelector('.baner').textContent`));
  await shot('10-kamien-wybor');
  await klik('d6'); await wait(2500);
  log('kamienie:', await ev(`document.querySelectorAll('.kamien').length`));
  await shot('11-kamien');

  await ev(`window.__gra.decki()`); await wait(500);
  await shot('12-decki');
  await ev(`window.__gra.edytor(window.__gra.M.deck('testowy'))`); await wait(700);
  await shot('13-edytor');
  await ev(`window.__gra.piaskownica()`); await wait(500);
  await shot('14-piaskownica');
};
