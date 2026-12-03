// Wspólne narzędzia interfejsu: elementy DOM, okna, komunikaty, dźwięk.
import { D, KLASY } from '../engine/pieces.js';
import { svgFigury } from './art.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function h(tag, attrs = {}, ...dzieci) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const d of dzieci.flat()) if (d !== null && d !== undefined && d !== false) e.append(d instanceof Node ? d : document.createTextNode(String(d)));
  return e;
}

export function ikona(t, c = 0, cls = 'ik') {
  return h('div', { class: cls, html: svgFigury(t, c) });
}

export function toast(txt, ms = 2600) {
  const t = $('#toast');
  t.textContent = txt;
  t.classList.add('widoczny');
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove('widoczny'), ms);
}

export function zamknijModal() {
  const m = $('#modal');
  m.classList.add('ukryty');
  m.innerHTML = '';
}

// otwiera okno; tresc – element; przyciski: [{t, cls, fn}] (fn zwraca false = nie zamykaj)
export function modal(tytul, tresc, przyciski = [{ t: 'OK', cls: 'glowny' }], opcje = {}) {
  const m = $('#modal');
  m.innerHTML = '';
  const stopka = h('div', { class: 'stopka' });
  for (const p of przyciski) {
    stopka.append(h('button', { class: 'btn ' + (p.cls || ''), onclick: () => { const r = p.fn ? p.fn() : undefined; if (r !== false) zamknijModal(); } }, p.t));
  }
  const okno = h('div', { class: 'okno', style: opcje.szerokosc ? { maxWidth: opcje.szerokosc } : null }, tytul ? h('h2', {}, tytul) : null, tresc, przyciski.length ? stopka : null);
  m.append(okno);
  m.classList.remove('ukryty');
  m.onclick = (e) => { if (e.target === m && opcje.zamykalne !== false) zamknijModal(); };
  return okno;
}

export function potwierdz(tytul, txt, ok) {
  modal(tytul, h('p', {}, txt), [{ t: 'Anuluj' }, { t: 'Tak', cls: 'glowny', fn: ok }]);
}

export const nazwaKlasy = (id) => KLASY[D(id).kl] || D(id).kl;
export const POZIOM_PL = { latwy: 'Łatwy', normalny: 'Normalny', trudny: 'Trudny' };

// ── dźwięk (syntezowany, bez plików) ──
let AC = null;
let ust = { dzwiek: 1, glosnosc: 0.5 };
export function ustawDzwiek(u) { ust = u; }
function ctx() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch { AC = null; } }
  if (AC && AC.state === 'suspended') AC.resume();
  return AC;
}
function ton(freq, dlug, typ = 'sine', gl = 0.2, opoz = 0, slide = 0) {
  const a = ctx();
  if (!a || !ust.dzwiek) return;
  const t = a.currentTime + opoz;
  const o = a.createOscillator(), g = a.createGain();
  o.type = typ; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dlug);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gl * ust.glosnosc, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dlug);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dlug + 0.02);
}
function szum(dlug, gl = 0.2, filtr = 1200) {
  const a = ctx();
  if (!a || !ust.dzwiek) return;
  const n = Math.floor(a.sampleRate * dlug);
  const buf = a.createBuffer(1, n, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = a.createBufferSource(); s.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filtr;
  const g = a.createGain(); g.gain.value = gl * ust.glosnosc;
  s.connect(f).connect(g).connect(a.destination);
  s.start();
}
export const dzwiek = {
  ruch: () => { szum(0.07, 0.35, 2500); ton(220, 0.06, 'triangle', 0.08); },
  bicie: () => { szum(0.16, 0.5, 900); ton(120, 0.18, 'square', 0.06, 0, -60); },
  zdolnosc: () => { ton(660, 0.25, 'sine', 0.1); ton(990, 0.3, 'sine', 0.07, 0.07); ton(1320, 0.35, 'sine', 0.05, 0.14); },
  szach: () => { ton(880, 0.12, 'square', 0.06); ton(660, 0.18, 'square', 0.06, 0.13); },
  wybuch: () => { szum(0.6, 0.8, 500); ton(80, 0.5, 'sawtooth', 0.1, 0, -40); },
  wygrana: () => [523, 659, 784, 1047].forEach((f, i) => ton(f, 0.35, 'triangle', 0.12, i * 0.13)),
  przegrana: () => [392, 330, 262, 196].forEach((f, i) => ton(f, 0.4, 'triangle', 0.1, i * 0.18)),
  klik: () => ton(500, 0.04, 'sine', 0.05),
  odblokowanie: () => [659, 784, 988, 1319, 1568].forEach((f, i) => ton(f, 0.4, 'sine', 0.1, i * 0.09)),
};

export function opisFigury(id) {
  const d = D(id);
  return d;
}
