// Połączenie z serwerem gry online (WebSocket) z automatycznym wznawianiem.
export class Siec {
  constructor() {
    this.ws = null;
    this.handlery = new Set();
    this.kolejka = [];
    this.proby = 0;
    this.zamknieta = false;
    this.stan = 'rozlaczony'; // rozlaczony | laczenie | polaczony
  }

  get adres() {
    const p = location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${p}//${location.host}/ws`;
  }

  polacz() {
    if (this.ws && (this.ws.readyState === 0 || this.ws.readyState === 1)) return;
    this.zamknieta = false;
    this.ustawStan('laczenie');
    let ws;
    try { ws = new WebSocket(this.adres); } catch { this.ponow(); return; }
    this.ws = ws;
    ws.onopen = () => {
      this.proby = 0;
      this.ustawStan('polaczony');
      const sesja = this.sesja();
      if (sesja) this.ws.send(JSON.stringify({ t: 'wroc', kod: sesja.kod, token: sesja.token }));
      for (const m of this.kolejka.splice(0)) ws.send(m);
      clearInterval(this.pingT);
      this.pingT = setInterval(() => this.wyslij({ t: 'ping' }), 25000);
    };
    ws.onmessage = (e) => {
      let m;
      try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'pong') return;
      if (m.t === 'pokoj' || m.t === 'start') this.zapiszSesje({ kod: m.kod, token: m.token });
      if (m.t === 'wrocNie') this.zapiszSesje(null);
      for (const h of [...this.handlery]) h(m);
    };
    ws.onclose = () => {
      clearInterval(this.pingT);
      if (this.ws !== ws) return;
      this.ws = null;
      this.ustawStan('rozlaczony');
      if (!this.zamknieta) this.ponow();
    };
    ws.onerror = () => {};
  }

  ponow() {
    const ms = Math.min(8000, 600 * 2 ** this.proby++);
    clearTimeout(this.ponowT);
    this.ponowT = setTimeout(() => { if (!this.zamknieta) this.polacz(); }, ms);
  }

  ustawStan(s) {
    this.stan = s;
    for (const h of [...this.handlery]) h({ t: '_stan', stan: s });
  }

  wyslij(obj) {
    const txt = JSON.stringify(obj);
    if (this.ws && this.ws.readyState === 1) this.ws.send(txt);
    else if (obj.t !== 'ping') { this.kolejka.push(txt); this.polacz(); }
  }

  na(fn) { this.handlery.add(fn); return () => this.handlery.delete(fn); }

  sesja() { try { return JSON.parse(sessionStorage.getItem('szachy-online') || 'null'); } catch { return null; } }
  zapiszSesje(v) { try { if (v) sessionStorage.setItem('szachy-online', JSON.stringify(v)); else sessionStorage.removeItem('szachy-online'); } catch {} }

  opusc() {
    this.wyslij({ t: 'opusc' });
    this.zapiszSesje(null);
  }
}

export const siec = new Siec();
