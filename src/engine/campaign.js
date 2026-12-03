// Kampania: 10 rozdziałów po 10 etapów. Każdy etap daje nagrodę – nową figurę, kopię lub rząd.
import { D } from './pieces.js';
import { autoDeck } from './deck.js';

export const START_INV = { krol: 1, pionek: 16, skoczek: 2, goniec: 2, wieza: 1 };

export const ROZDZIALY = [
  {
    nazwa: 'Wioska Pionków', styl: 'klasyczny',
    wstep: 'Twoja wędrówka zaczyna się w małej wiosce. Miejscowi gracze znają tylko proste figury – to dobry czas, by nauczyć się podstaw.',
    rywale: ['Sołtys Bartosz', 'Kowalowa Hanna', 'Młynarz Zenon', 'Pasterka Ola', 'Karczmarz Wit', 'Bartniczka Zofia', 'Kołodziej Maciej', 'Organista Feliks', 'Rybak Ignaś'],
    figury: ['hetman', 'giermek', 'wielblad', 'doradca', 'chlop', 'slon', 'taran', 'zebra', 'rycerz', 'blazen'],
    boss: 'Błazen Figiel, nadworny trefniś',
  },
  {
    nazwa: 'Trakt Kupiecki', styl: 'egzotyczny',
    wstep: 'Karawany z dalekich krain przywożą dziwne figury. Kupcy chętnie się nimi pochwalą – i przegrają je w partii.',
    rywale: ['Kupiec Ibrahim', 'Przemytniczka Zoja', 'Karawaniarz Hamid', 'Celnik Roch', 'Wróżka Esma', 'Poganiacz Jusuf', 'Kartografka Lena', 'Lichwiarz Mojżesz', 'Bandytka Ruda Kaśka'],
    figury: ['teleporter', 'zyrafa', 'akrobata', 'zwiadowca', 'idiota', 'kirin', 'pancernik', 'wlocznik', 'bastion', 'demon'],
    boss: 'Mroczny Kupiec Azazel',
  },
  {
    nazwa: 'Kamieniołom', styl: 'obronny',
    wstep: 'Masz już dwa rzędy na figury! W kamieniołomie mistrzowie budują mury, których nie przeskoczy byle kto.',
    rywale: ['Mistrz Kamieniarski Bogdan', 'Górnik Stach', 'Inżynier Tekla', 'Majster Wacław', 'Brygadzistka Ruta', 'Puszkarz Gerwazy', 'Sztygar Barbara', 'Murarz Kazimierz', 'Rzeźbiarka Inga'],
    figury: ['kamieniarz', 'zolnierz', 'srebrny', 'konikPolny', 'armata', 'tarczownik', 'golem', 'mozdzierz', 'kangur', 'zloty'],
    boss: 'Kamienny Książę Gromisław',
  },
  {
    nazwa: 'Dwór Błaznów', styl: 'agresywny',
    wstep: 'Na dworze króla zabawy nic nie jest tym, czym się wydaje. Uważaj na pułapki i podmiany.',
    rywale: ['Trefniś Pipek', 'Dama Pik', 'Kuglarz Mateo', 'Szpieg Lis', 'Hrabina Iluzja', 'Podczaszy Fryc', 'Akrobatka Mira', 'Szambelan Łaskawy', 'Księżna Kaprys'],
    figury: ['szarancza', 'lis', 'ogr', 'pikinier', 'jednorozec', 'wiwerna', 'bombardier', 'lustro', 'szpieg', 'zongler'],
    boss: 'Król Zabawy Wesołek III',
  },
  {
    nazwa: 'Twierdza Strażników', styl: 'obronny',
    wstep: 'Twierdza słynie z obrońców nie do przejścia. Naucz się przełamywać obronę – i sam ją budować.',
    rywale: ['Kasztelan Jaksa', 'Siostra Agata', 'Płatnerz Dobromir', 'Kapitan Straży Edyta', 'Brat Anzelm', 'Chorąży Mszczuj', 'Przeorysza Klara', 'Rycerz Zawisza Młodszy', 'Odźwierny Bolko'],
    figury: ['straznik', 'gwardzista', 'kaplan', 'platnerz', 'mnich', 'most', 'poslaniec', 'paladyn', 'dowodca', 'centaur'],
    boss: 'Hetman Koronny Zawisza',
  },
  {
    nazwa: 'Wieże Magów', styl: 'magiczny',
    wstep: 'Magowie walczą zaklęciami. Ich figury rzadko biją wprost – zamrażają, przyzywają i zamieniają miejscami.',
    rywale: ['Adeptka Mirella', 'Alchemik Teofil', 'Łowczyni Weles', 'Iluzjonista Kornel', 'Druidka Jagna', 'Astrolog Kasper', 'Bibliotekarka Runa', 'Zaklinacz Ognia Ignacy', 'Uczeń Mistrza Pafnucy'],
    figury: ['lucznik', 'mysliwy', 'harpunnik', 'alchemik', 'iluzjonista', 'bard', 'magLodu', 'druid', 'feniks', 'nekromanta'],
    boss: 'Arcymag Mroźnej Wieży',
  },
  {
    nazwa: 'Pola Bitewne', styl: 'agresywny',
    wstep: 'Wielka wojna dwóch królestw. Tu liczą się strzelcy, szarże i ciężkie machiny.',
    rywale: ['Rotmistrz Zbigniew', 'Kusznicy z Grodu', 'Hetmanka Bona', 'Puszkarz Ignacy', 'Wędrowny Rycerz Zych', 'Pułkownik Jarema', 'Łuczniczka Dobrawa', 'Inżynier Oblężeń Gaweł', 'Husarz Stanisław'],
    figury: ['kusznik', 'sokolnik', 'husarz', 'katapulta', 'ksiezniczka', 'wedrowiec', 'rykoszet', 'gnu', 'balista', 'kanclerz'],
    boss: 'Marszałek Wielkiej Armii',
  },
  {
    nazwa: 'Bagna Wiedźm', styl: 'magiczny',
    wstep: 'Mgła, klątwy i potwory. Na bagnach figury rosną, dzielą się i zamieniają w żaby.',
    rywale: ['Baba Jaga', 'Topielica Ina', 'Strzygoń Wład', 'Zielarka Marzanna', 'Utopiec Bulgot', 'Bies Rokita', 'Rusałka Wiła', 'Licho Jednookie', 'Południca Żarka'],
    figury: ['wampir', 'hydra', 'berserker', 'topornik', 'cien', 'zniwiarz', 'meduza', 'chimera', 'szaman', 'wiedzma'],
    boss: 'Wiedźma z Czarnego Bagna',
  },
  {
    nazwa: 'Otchłań', styl: 'agresywny',
    wstep: 'Najgłębsze podziemia. Przeciwnicy znają wszystkie sztuczki i nie wybaczają błędów.',
    rywale: ['Kat z Otchłani', 'Asasynka Nyx', 'Odstępca Malachiasz', 'Nocny Łowca', 'Pajęczyca Arachna', 'Gryfi Jeździec Kaj', 'Smocza Kapłanka Wiwiana', 'Mantykor Bezimienny', 'Upadły Kardynał Mortis'],
    figury: ['asasyn', 'odstepca', 'kat', 'nocnyJezdziec', 'mantykora', 'gryf', 'smok', 'pegaz', 'pajak', 'kardynal'],
    boss: 'Książę Otchłani',
  },
  {
    nazwa: 'Tron Legend', styl: 'klasyczny',
    wstep: 'Ostatnia prosta. Najwięksi mistrzowie świata czekają przy Tronie Legend.',
    rywale: ['Legenda Amazonek', 'Mistrz Róży', 'Piromanta Ignis', 'Widmowy Rycerz', 'Strażnik Tronu', 'Arcymistrzyni Wanda', 'Stary Mistrz Leon', 'Bliźniacy Kastor i Polluks', 'Wielki Wezyr Omar'],
    figury: ['bawol', 'widmo', 'piromanta', 'roza', 'amazonka'],
    boss: 'Mistrz Wszystkich Figur',
  },
];

// ręcznie ustalone pierwsze kopie (np. drugi Wielbłąd szybko po pierwszym)
const KOPIE_RECZNE = { 2: ['wieza'], 4: ['wielblad'], 6: ['giermek'], 8: ['doradca'], 10: ['skoczek', 'wielblad'], 12: ['goniec'], 14: ['teleporter'], 16: ['zwiadowca'], 18: ['idiota'], 20: ['wieza'] };

function budzetGracza(i) { return i <= 20 ? 25 + Math.round((i - 1) * 0.6) : 44 + Math.round((i - 21) * 0.5); }
function wspBota(i) {
  let f = i <= 10 ? 0.7 + 0.02 * (i - 1) : i <= 20 ? 0.9 + 0.01 * (i - 11) : 1 + 0.0015 * (i - 21);
  if (i % 10 === 0) f *= 1.1;
  return f;
}
function poziom(i) {
  if (i <= 14) return 'latwy';
  if (i <= 35) return i % 10 === 0 ? 'normalny' : i % 3 === 0 ? 'latwy' : 'normalny';
  if (i <= 65) return i % 10 === 0 ? 'trudny' : 'normalny';
  return i % 10 === 0 ? 'trudny' : i % 3 === 0 ? 'normalny' : 'trudny';
}

const STYLE_ROT = ['klasyczny', 'obronny', 'agresywny', 'magiczny', 'egzotyczny'];

function zbuduj() {
  const etapy = [];
  const inv = { ...START_INV };
  let nowe = [];
  ROZDZIALY.forEach((r, ri) => nowe.push(...r.figury.map((f) => ({ f, ri }))));
  let k = 0;
  for (let i = 1; i <= 100; i++) {
    const ri = Math.floor((i - 1) / 10);
    const R = ROZDZIALY[ri];
    const nagroda = { figura: null, kopie: [], rzad: i === 20 };
    const pulaPrzed = Object.keys(inv).filter((id) => inv[id] > 0);
    if (k < nowe.length && (nowe[k].ri === ri || i > 95)) { nagroda.figura = nowe[k].f; k++; }
    // kopie
    let kopie = KOPIE_RECZNE[i] ? KOPIE_RECZNE[i].slice() : [];
    if (!KOPIE_RECZNE[i] && (i % 2 === 0 || i > 95)) {
      const ile = i % 10 === 0 ? 2 : i > 95 ? 3 : 1;
      const kand = Object.keys(inv).filter((id) => id !== 'krol' && id !== 'pionek' && inv[id] < D(id).max)
        .sort((a, b) => inv[a] / D(a).max - inv[b] / D(b).max || D(a).cost - D(b).cost || a.localeCompare(b));
      kopie = kand.slice(0, ile);
    }
    nagroda.kopie = kopie;
    const wyroznik = nagroda.figura || (kopie[0] ?? 'hetman');
    const boss = i % 10 === 0;
    const rywal = boss ? R.boss : R.rywale[(i - 1) % 10 % R.rywale.length];
    const styl = boss ? R.styl : (i % 2 ? R.styl : STYLE_ROT[(i + ri) % STYLE_ROT.length]);
    etapy.push({
      nr: i, rozdzial: ri, boss, rywal, styl,
      poziom: poziom(i),
      budzet: budzetGracza(i),
      budzetBota: Math.round(budzetGracza(i) * wspBota(i)),
      rzedy: i <= 20 ? 2 : 3,
      rzedyBota: i <= 20 ? 2 : 3,
      nagroda,
      wyroznik,
      pula: [...new Set([...pulaPrzed, wyroznik])],
    });
    if (nagroda.figura) inv[nagroda.figura] = (inv[nagroda.figura] || 0) + 1;
    for (const c of kopie) inv[c] = Math.min(D(c).max, (inv[c] || 0) + 1);
  }
  return etapy;
}

export const ETAPY = zbuduj();

// Ekwipunek po ukończeniu zbioru etapów (wyliczany z nagród – nie da się go „rozjechać”)
export function ekwipunek(ukonczone) {
  const inv = { ...START_INV };
  let rzedy = 2;
  for (const e of ETAPY) {
    if (!ukonczone[e.nr]) continue;
    const n = e.nagroda;
    if (n.figura) inv[n.figura] = Math.min(D(n.figura).max, (inv[n.figura] || 0) + 1);
    for (const c of n.kopie) inv[c] = Math.min(D(c).max, (inv[c] || 0) + 1);
    if (n.rzad) rzedy = 3;
  }
  return { inv, rzedy };
}

export function dostepnyEtap(ukonczone, nr) {
  return nr === 1 || !!ukonczone[nr - 1] || !!ukonczone[nr];
}

export function deckBota(etap, seed = 0) {
  const must = [etap.wyroznik];
  if (D(etap.wyroznik).max >= 2 && etap.nr > 30 && etap.nr % 2 === 0) must.push(etap.wyroznik);
  return autoDeck({ pool: etap.pula, budzet: etap.budzetBota, rows: etap.rzedyBota, styl: etap.styl, seed: etap.nr * 101 + seed, must, nazwa: etap.rywal });
}

export function dialog(etap) {
  const R = ROZDZIALY[etap.rozdzial];
  const d = D(etap.wyroznik);
  const linie = [];
  if (etap.nr % 10 === 1) linie.push(R.wstep);
  if (etap.boss) linie.push(`${etap.rywal}: „Doszedłeś daleko, ale tu twoja droga się kończy. Pokaż, czego się nauczyłeś!”`);
  else {
    const frazy = [
      `${etap.rywal}: „Widzisz tę figurę? To ${d.n}. Pokonaj mnie, a będzie twoja.”`,
      `${etap.rywal}: „Mój ${d.n} jeszcze nigdy nie przegrał. No, prawie nigdy.”`,
      `${etap.rywal}: „Zagrajmy o stawkę – jeśli wygrasz, dostaniesz figurę: ${d.n}.”`,
      `${etap.rywal}: „Mówią, że ${d.n} to najdziwniejsza figura w okolicy. Sprawdź sam.”`,
    ];
    linie.push(frazy[etap.nr % frazy.length]);
  }
  return linie;
}

export const PORADY = {
  1: 'Kliknij swoją figurę, aby zobaczyć jej ruchy. Kropki to ruchy, czerwone obwódki to bicia. Wygrywasz, gdy wrogi Król nie ma ucieczki.',
  2: 'Każda figura ma koszt w punktach. Przed partią układasz deck w ramach budżetu – pierwszy rząd zawsze stanowi piechota.',
  3: 'Wielbłąd skacze 3+1 – dalej niż Skoczek, ale zawsze po polach jednego koloru.',
  10: 'Błazen może stanąć na dowolnym wolnym polu i jest nietykalny – ale nie bije. Używaj go do blokowania linii.',
  11: 'Teleporter przenika przez figury na przekątnych.',
  15: 'Idiota to pułapka: kto go zbije, ten da właścicielowi nowego Hetmana.',
  20: 'Demon po ruchu może przesunąć figurę przeciwnika. Po wygranej odblokujesz drugi rząd figur!',
  21: 'Kamieniarz po ruchu stawia kamienne bloki na 3 rundy. Masz teraz dwa rzędy na figury i większy budżet.',
};
