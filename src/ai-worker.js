// Wątek SI – liczy ruch bota w tle, żeby interfejs się nie zacinał.
import { think } from './engine/ai.js';

self.onmessage = (e) => {
  const { id, s, poziom, seed } = e.data;
  let m = null;
  try { m = think(s, poziom, { seed }); } catch (err) { self.postMessage({ id, blad: String(err && err.stack || err) }); return; }
  self.postMessage({ id, m });
};
