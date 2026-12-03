// Zapis lokalny: postęp kampanii, decki i ustawienia (localStorage).
const KLUCZ = 'szachy-legendy-v1';

export const DOMYSLNE_USTAWIENIA = { animacje: 1, dzwiek: 1, glosnosc: 0.5, podpowiedzi: 1, pokazRuchy: 1, potwierdzPoddanie: 1, ostatniRuch: 1 };

export class Magazyn {
  constructor(store) {
    this.store = store || (typeof localStorage !== 'undefined' ? localStorage : null);
    this.dane = this.wczytaj();
  }
  wczytaj() {
    let d = null;
    try { d = JSON.parse(this.store?.getItem(KLUCZ) || 'null'); } catch { d = null; }
    if (!d || typeof d !== 'object') d = {};
    d.decki = Array.isArray(d.decki) ? d.decki : [];
    d.postep = d.postep || { ukonczone: {}, widziane: {} };
    d.postep.ukonczone = d.postep.ukonczone || {};
    d.postep.widziane = d.postep.widziane || {};
    d.ustawienia = { ...DOMYSLNE_USTAWIENIA, ...(d.ustawienia || {}) };
    d.piaskownica = d.piaskownica || null;
    return d;
  }
  zapisz() {
    try { this.store?.setItem(KLUCZ, JSON.stringify(this.dane)); } catch (e) { console.warn('Nie udało się zapisać', e); }
  }
  decki() { return this.dane.decki; }
  deck(id) { return this.dane.decki.find((d) => d.id === id) || null; }
  zapiszDeck(deck) {
    const i = this.dane.decki.findIndex((d) => d.id === deck.id);
    const kopia = JSON.parse(JSON.stringify(deck));
    if (i >= 0) this.dane.decki[i] = kopia; else this.dane.decki.push(kopia);
    this.zapisz();
  }
  usunDeck(id) {
    this.dane.decki = this.dane.decki.filter((d) => d.id !== id);
    this.zapisz();
  }
  duplikuj(id) {
    const d = this.deck(id);
    if (!d) return null;
    const n = JSON.parse(JSON.stringify(d));
    n.id = 'd' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
    n.nazwa = d.nazwa + ' (kopia)';
    this.dane.decki.push(n);
    this.zapisz();
    return n;
  }
  postep() { return this.dane.postep; }
  ukoncz(nr) {
    this.dane.postep.ukonczone[nr] = 1;
    this.zapisz();
  }
  oznaczWidziane(id) {
    this.dane.postep.widziane[id] = 1;
    this.zapisz();
  }
  ustawienia() { return this.dane.ustawienia; }
  ustaw(k, v) {
    this.dane.ustawienia[k] = v;
    this.zapisz();
  }
  piaskownica() { return this.dane.piaskownica; }
  zapiszPiaskownice(o) { this.dane.piaskownica = o; this.zapisz(); }
  resetKampanii() {
    this.dane.postep = { ukonczone: {}, widziane: {} };
    this.zapisz();
  }
  eksport() { return JSON.stringify(this.dane, null, 1); }
  import(txt) {
    const d = JSON.parse(txt);
    if (!d || !Array.isArray(d.decki)) throw new Error('To nie jest plik zapisu gry.');
    this.store?.setItem(KLUCZ, JSON.stringify(d));
    this.dane = this.wczytaj();
  }
}
