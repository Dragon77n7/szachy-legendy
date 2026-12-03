// Sprawdza zapis postępu i decków na opublikowanej stronie (po przeładowaniu).
const URL_GRY = process.env.URL_GRY || 'https://szachy-legendy.onrender.com/';
export default async ({ ev, shot, wait, log, send }) => {
  await send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: URL_GRY });
  for (let i = 0; i < 90; i++) { await wait(1000); if (await ev(`!!window.__gra`)) break; }
  log('strona załadowana:', await ev(`document.title`));
  await ev(`localStorage.clear()`);
  await ev(`(() => { const M = window.__gra.M; M.ukoncz(1); M.ukoncz(2); M.ukoncz(3);
    M.zapiszDeck({ id: 'test-zapisu', nazwa: 'Mój deck testowy', tryb: 'piaskownica', rows: 2, cells: ['wieza','skoczek','goniec','hetman','krol','goniec','skoczek','wieza', ...Array(8).fill('pionek')] }); })()`);
  log('klucze w pamięci przeglądarki:', await ev(`JSON.stringify(Object.keys(localStorage))`));
  await send('Page.reload', {});
  for (let i = 0; i < 60; i++) { await wait(1000); if (await ev(`!!window.__gra`)) break; }
  log('po przeładowaniu – ukończone etapy:', await ev(`JSON.stringify(window.__gra.M.postep().ukonczone)`));
  log('po przeładowaniu – decki:', await ev(`JSON.stringify(window.__gra.M.decki().map(d => d.nazwa))`));
  await ev(`window.__gra.kampania()`);
  await wait(800);
  await shot('40-render-kampania');
  await ev(`localStorage.clear()`); // sprzątanie profilu testowego
};
