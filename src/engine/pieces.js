// Definicje wszystkich 100 figur. Każda figura to dane + nazwane mechaniki obsługiwane przez silnik.
//
// mv – zapis ruchu (żetony oddzielone spacją): [modyfikatory][atom][zasięg]
//   atomy: W(1,0) F(1,1) D(2,0) N(2,1) A(2,2) H(3,0) C(3,1) Z(3,2) G(3,3) Y(4,1)
//   zasięg: brak = jeden skok, liczba = jazda do n pól, * = jazda bez limitu
//   kierunki: f = do przodu, b = do tyłu, s = w bok, v = pionowo (łączą się sumą, np. "fs")
//   m = tylko ruch, c = tylko bicie, p = bicie przez dokładnie jedną przeszkodę (armata),
//   g = przeskok tuż za przeszkodę (konik polny), n = „kulawy” (pole pośrednie musi być wolne),
//   t = przenika przez figury, i = tylko pierwszy ruch figury, z = tylko na połowie przeciwnika
// fl – pasywne cechy i zdolności (obsługa w movegen.js i apply.js)
//
// klasy: klasyczna, piechota, skoczek, dalekosiezna, strzelec, mistyczna, obronna, chaos

export const KLASY = {
  klasyczna: 'Klasyczna',
  piechota: 'Piechota',
  skoczek: 'Skoczek',
  dalekosiezna: 'Dalekosiężna',
  strzelec: 'Strzelec',
  mistyczna: 'Mistyczna',
  obronna: 'Obronna',
  chaos: 'Chaos',
};

const PROMO = ['hetman', 'wieza', 'goniec', 'skoczek'];

export const PIECES = [
  // ───────────── KLASYCZNE ─────────────
  {
    id: 'krol', n: 'Król', cost: 0, max: 1, kl: 'klasyczna', mv: 'W F', fl: { royal: 1 },
    ruch: 'Jedno pole w dowolnym kierunku.',
    zd: [['Serce armii', 'Gdy Król nie ma ucieczki przed biciem, zostaje zbity i partia się kończy. Nie można wykonać ruchu, po którym własny Król stałby pod biciem. Król jest odporny na wszystkie zdolności (zamrożenie, kontrolę, klątwy, eksplozje, pułapki).']],
    opis: 'Władca, którego trzeba chronić za wszelką cenę.',
    plus: 'Odporny na każdą zdolność, sam potrafi bić.', minus: 'Powolny, jego utrata kończy grę.', rola: 'Cel gry',
  },
  {
    id: 'hetman', n: 'Hetman', cost: 9, max: 2, kl: 'klasyczna', mv: 'W* F*',
    ruch: 'Dowolnie daleko w pionie, poziomie i po skosie.', zd: [],
    opis: 'Najsilniejsza klasyczna figura.', plus: 'Ogromna kontrola planszy.', minus: 'Bardzo droga, każda strata boli.', rola: 'Uderzenie',
  },
  {
    id: 'wieza', n: 'Wieża', cost: 5, max: 3, kl: 'klasyczna', mv: 'W*',
    ruch: 'Dowolnie daleko w pionie i poziomie.', zd: [],
    opis: 'Ciężka figura do kontroli linii.', plus: 'Silna w otwartych liniach i końcówkach.', minus: 'Zablokowana w ciasnych pozycjach.', rola: 'Kontrola linii',
  },
  {
    id: 'goniec', n: 'Goniec', cost: 3, max: 3, kl: 'klasyczna', mv: 'F*',
    ruch: 'Dowolnie daleko po skosie.', zd: [],
    opis: 'Figura dalekiego zasięgu po przekątnych.', plus: 'Szybki, kontroluje przekątne.', minus: 'Przez całą grę stoi na polach jednego koloru.', rola: 'Kontrola przekątnych',
  },
  {
    id: 'skoczek', n: 'Skoczek', cost: 3, max: 3, kl: 'klasyczna', mv: 'N',
    ruch: 'Ruchem litery L (2+1), przeskakuje figury.', zd: [],
    opis: 'Zwinny jeździec.', plus: 'Przeskakuje przeszkody, świetny w ciasnych pozycjach.', minus: 'Krótki zasięg.', rola: 'Taktyka',
  },
  {
    id: 'pionek', n: 'Pionek', cost: 1, max: 16, kl: 'piechota', front: 1, mv: 'mfW mfW2i cfF', fl: { pawn: 1, promo: PROMO, ep: 1 },
    ruch: 'O jedno pole do przodu (z pozycji startowej o dwa), bije po skosie do przodu. Bicie w przelocie.',
    zd: [['Promocja', 'Na ostatnim rzędzie zamienia się w Hetmana, Wieżę, Gońca lub Skoczka.']],
    opis: 'Podstawa każdej armii, wypełnia pierwszy rząd.', plus: 'Tani, może awansować.', minus: 'Nie cofa się.', rola: 'Pierwsza linia',
  },

  // ───────────── SZÓSTKA Z PIERWSZEJ WYPRAWY ─────────────
  {
    id: 'blazen', n: 'Błazen', cost: 3, max: 1, kl: 'chaos', mv: '', fl: { spec: 'any', noCap: 1, unc: 1 },
    ruch: 'Na dowolne wolne pole planszy (poza polami sąsiadującymi z wrogim Królem).',
    zd: [['Nietykalny', 'Nie może bić i nie może zostać zbity – przez nic, łącznie z eksplozjami i zdolnościami.'], ['Bez pułapek na Króla', 'Nie może stanąć obok wrogiego Króla, więc nigdy nie zamknie go na stałe.']],
    opis: 'Neutralny figlarz, który zajmuje ważne pola.', plus: 'Blokuje linie i pola ucieczki, nigdy nie ginie.', minus: 'Nie zadaje żadnych strat.', rola: 'Blokada',
  },
  {
    id: 'demon', n: 'Demon', cost: 6, max: 1, kl: 'chaos', mv: 'F*', fl: { post: 'demon' },
    ruch: 'Jak Goniec: dowolnie daleko po skosie.',
    zd: [['Opętanie (odnowienie 3 tury)', 'Po ruchu Demona możesz od razu przesunąć jedną figurę przeciwnika jej normalnym ruchem. Opętana figura nie może bić ani wejść na ostatni rząd, a po opętaniu wrogi Król nie może być szachowany (Demon nie daje tanich matów). Nie działa na Króla ani figury odporne. Właściciel się nie zmienia.']],
    opis: 'Mroczny mistrz manipulacji.', plus: 'Rozbija obronę, wystawia figury przeciwnika na bicie.', minus: 'Długie odnowienie, sam jest tylko Gońcem.', rola: 'Manipulacja',
  },
  {
    id: 'idiota', n: 'Idiota', cost: 3, max: 2, kl: 'chaos', front: 1, mv: 'mfW mfW2i cfF', fl: { pawn: 1, ep: 1, death: 'queen' },
    ruch: 'Jak Pionek (również bicie w przelocie), ale nie umie awansować.',
    zd: [['Głupi fart', 'Gdy Idiota zostaje zbity (w dowolny sposób), jego właściciel dostaje nowego Hetmana na losowym wolnym polu swojej połowy planszy. Hetman nigdy nie pojawia się tak, by od razu atakował wrogiego Króla.']],
    opis: 'Nieprzewidywalny pionek-pułapka.', plus: 'Przeciwnik boi się go zbić.', minus: 'Drogi jak na pionka, nie awansuje.', rola: 'Pułapka',
  },
  {
    id: 'wielblad', n: 'Wielbłąd', cost: 1, max: 3, kl: 'skoczek', mv: 'C',
    ruch: 'Skok 3+1 (dłuższa litera L), przeskakuje figury.', zd: [],
    opis: 'Daleki skoczek pustyni.', plus: 'Atakuje z daleka i z zaskoczenia.', minus: 'Mało pól docelowych, zawsze na polach jednego koloru.', rola: 'Daleki skok',
  },
  {
    id: 'teleporter', n: 'Teleporter', cost: 5, max: 2, kl: 'dalekosiezna', mv: 'tF*',
    ruch: 'Po skosie dowolnie daleko, przenika przez figury (ale nie przez kamienie).',
    zd: [['Przenikanie', 'Ignoruje figury na drodze. Nie może zakończyć ruchu na własnej figurze, może zbić wroga na polu docelowym.']],
    opis: 'Goniec, którego nie da się zasłonić.', plus: 'Groźny w zatłoczonych pozycjach.', minus: 'Wciąż jeden kolor pól.', rola: 'Przebicie',
  },
  {
    id: 'kamieniarz', n: 'Kamieniarz', cost: 5, max: 2, kl: 'obronna', front: 1, mv: 'fW* sW', fl: { post: 'stone' },
    ruch: 'Do przodu jak Wieża, w bok o jedno pole. Nigdy do tyłu.',
    zd: [['Kamienny blok', 'Po swoim ruchu może postawić blok na wolnym polu obok siebie. Blok trwa 3 pełne rundy, nie da się go zbić ani przejść przez niego (skoczki go przeskakują). Najwyżej 2 bloki na Kamieniarza. Blok nie może stanąć obok żadnego Króla.']],
    opis: 'Budowniczy barier.', plus: 'Zamyka linie i tworzy osłony.', minus: 'Nie wraca do tyłu.', rola: 'Kontrola terenu',
  },

  // ───────────── SKOCZKI ─────────────
  { id: 'zebra', n: 'Zebra', cost: 2, max: 3, kl: 'skoczek', mv: 'Z', ruch: 'Skok 3+2.', zd: [], opis: 'Pasiasty skoczek o nietypowym zasięgu.', plus: 'Atakuje pola, których nikt nie pilnuje.', minus: 'Słaba blisko i przy krawędziach.', rola: 'Daleki skok' },
  { id: 'zyrafa', n: 'Żyrafa', cost: 2, max: 2, kl: 'skoczek', mv: 'Y', ruch: 'Skok 4+1.', zd: [], opis: 'Najdłuższa szyja na planszy.', plus: 'Bardzo daleki atak.', minus: 'W rogu ma tylko 2 pola ruchu.', rola: 'Daleki skok' },
  { id: 'giermek', n: 'Giermek', cost: 1, max: 4, kl: 'piechota', front: 1, mv: 'W', ruch: 'Jedno pole w pionie lub poziomie.', zd: [], opis: 'Wierny pomocnik.', plus: 'Tani, może się cofać.', minus: 'Bardzo wolny.', rola: 'Wsparcie' },
  { id: 'doradca', n: 'Doradca', cost: 1, max: 4, kl: 'piechota', front: 1, mv: 'F', ruch: 'Jedno pole po skosie.', zd: [], opis: 'Ostrożny dworzanin.', plus: 'Tani, dobry obrońca.', minus: 'Wolny, jeden kolor pól.', rola: 'Wsparcie' },
  { id: 'slon', n: 'Słoń Bojowy', cost: 1, max: 3, kl: 'skoczek', mv: 'A', ruch: 'Skok dokładnie o 2 pola po skosie.', zd: [], opis: 'Ciężki słoń, który przeskakuje szeregi.', plus: 'Tani, przeskakuje.', minus: 'Dociera tylko do 1/4 pól planszy.', rola: 'Wsparcie' },
  { id: 'taran', n: 'Taran', cost: 1, max: 3, kl: 'skoczek', mv: 'D', ruch: 'Skok dokładnie o 2 pola w pionie lub poziomie.', zd: [], opis: 'Belka, która przelatuje nad murami.', plus: 'Tani, przeskakuje.', minus: 'Dociera tylko do 1/4 pól planszy.', rola: 'Wsparcie' },
  { id: 'rycerz', n: 'Rycerz', cost: 3, max: 3, kl: 'obronna', mv: 'W F', ruch: 'Jedno pole w dowolnym kierunku (jak Król, ale bez królewskich zasad).', zd: [], opis: 'Ciężkozbrojny obrońca.', plus: 'Wszechstronny w zwarciu.', minus: 'Wolny.', rola: 'Obrona Króla' },
  { id: 'akrobata', n: 'Akrobata', cost: 2, max: 2, kl: 'skoczek', mv: 'H F', ruch: 'Skok o 3 pola w pionie lub poziomie albo krok po skosie.', zd: [], opis: 'Cyrkowiec z trzema saltami.', plus: 'Zmienia kolor pól, przeskakuje.', minus: 'Mało pól ruchu.', rola: 'Wsparcie' },
  { id: 'kirin', n: 'Kirin', cost: 2, max: 2, kl: 'skoczek', mv: 'F D', ruch: 'Krok po skosie albo skok o 2 pola prosto.', zd: [], opis: 'Wschodni duch szczęścia.', plus: 'Przeskakuje, tani.', minus: 'Zawsze na polach jednego koloru.', rola: 'Wsparcie' },
  { id: 'pancernik', n: 'Pancernik', cost: 2, max: 2, kl: 'skoczek', mv: 'W A', ruch: 'Krok prosto albo skok o 2 pola po skosie.', zd: [], opis: 'Opancerzony zwierz.', plus: 'Elastyczny obrońca.', minus: 'Krótki zasięg.', rola: 'Wsparcie' },
  { id: 'gnu', n: 'Gnu', cost: 7, max: 2, kl: 'skoczek', mv: 'N C', ruch: 'Skacze jak Skoczek (2+1) lub jak Wielbłąd (3+1).', zd: [], opis: 'Wędrowny gigant stepu.', plus: '16 pól skoku, trudny do zablokowania.', minus: 'Drogi.', rola: 'Daleki skok' },
  { id: 'bawol', n: 'Bawół', cost: 8, max: 1, kl: 'skoczek', mv: 'N C Z', ruch: 'Skacze jak Skoczek, Wielbłąd i Zebra.', zd: [], opis: 'Najpotężniejszy skoczek.', plus: 'Ogromna liczba skoków.', minus: 'Nie kontroluje linii, drogi.', rola: 'Daleki skok' },
  { id: 'centaur', n: 'Centaur', cost: 5, max: 2, kl: 'skoczek', mv: 'W F N', ruch: 'Jak Król i jak Skoczek.', zd: [], opis: 'Pół człowiek, pół koń.', plus: 'Silny w zwarciu i w skoku.', minus: 'Brak dalekiego zasięgu.', rola: 'Uderzenie' },
  { id: 'kardynal', n: 'Kardynał', cost: 7, max: 1, kl: 'dalekosiezna', mv: 'F* N', ruch: 'Jak Goniec i jak Skoczek.', zd: [], opis: 'Duchowny z jazdą u boku.', plus: 'Groźne podwójne ataki.', minus: 'Drogi.', rola: 'Uderzenie' },
  { id: 'kanclerz', n: 'Kanclerz', cost: 10, max: 1, kl: 'dalekosiezna', mv: 'W* N', ruch: 'Jak Wieża i jak Skoczek.', zd: [], opis: 'Pierwszy minister korony.', plus: 'Prawie tak silny jak Hetman.', minus: 'Drogi.', rola: 'Uderzenie' },
  { id: 'amazonka', n: 'Amazonka', cost: 12, max: 1, kl: 'dalekosiezna', mv: 'W* F* N', ruch: 'Jak Hetman i jak Skoczek.', zd: [], opis: 'Legendarna wojowniczka.', plus: 'Najsilniejsza zwykła figura w grze.', minus: 'Pochłania ogromną część budżetu.', rola: 'Uderzenie' },
  { id: 'smok', n: 'Smok', cost: 7, max: 1, kl: 'dalekosiezna', mv: 'W* F', ruch: 'Jak Wieża oraz jedno pole po skosie.', zd: [], opis: 'Wieża ze skrzydłami.', plus: 'Wieża, która zmienia kolor pól i broni się z bliska.', minus: 'Drogi.', rola: 'Kontrola linii' },
  { id: 'pegaz', n: 'Pegaz', cost: 5, max: 2, kl: 'dalekosiezna', mv: 'F* W', ruch: 'Jak Goniec oraz jedno pole prosto.', zd: [], opis: 'Skrzydlaty koń.', plus: 'Goniec, który zmienia kolor pól.', minus: 'Krótki ruch prosty.', rola: 'Kontrola przekątnych' },
  { id: 'nocnyJezdziec', n: 'Nocny Jeździec', cost: 5, max: 2, kl: 'dalekosiezna', mv: 'N*', ruch: 'Seria skoków Skoczka w tym samym kierunku, dopóki pola są wolne.', zd: [], opis: 'Widmowy kawalerzysta.', plus: 'Atakuje z bardzo daleka po nietypowych liniach.', minus: 'Łatwo go zablokować.', rola: 'Daleki skok' },
  { id: 'jednorozec', n: 'Jednorożec', cost: 4, max: 2, kl: 'skoczek', mv: 'F N', ruch: 'Jak Skoczek oraz jedno pole po skosie.', zd: [], opis: 'Szlachetny i zwinny.', plus: 'Lepszy Skoczek.', minus: 'Brak dalekiego zasięgu.', rola: 'Taktyka' },
  { id: 'wiwerna', n: 'Wiwerna', cost: 4, max: 2, kl: 'skoczek', mv: 'N D', ruch: 'Jak Skoczek albo skok o 2 pola prosto.', zd: [], opis: 'Mały smok bez przednich łap.', plus: 'Wiele skoków.', minus: 'Słaba blisko.', rola: 'Taktyka' },
  { id: 'zwiadowca', n: 'Zwiadowca', cost: 1, max: 8, kl: 'piechota', front: 1, mv: 'mfF mfF2i cfW', fl: { pawn: 1, promo: PROMO },
    ruch: 'Porusza się po skosie do przodu (ze startu nawet o 2), bije prosto do przodu.', zd: [['Promocja', 'Na ostatnim rzędzie awansuje jak Pionek.']],
    opis: 'Pionek „na opak”.', plus: 'Omija blokady, zaskakuje.', minus: 'Słabo broni sąsiadów.', rola: 'Pierwsza linia' },
  { id: 'zolnierz', n: 'Żołnierz', cost: 1, max: 8, kl: 'piechota', front: 1, mv: 'fW zsW', fl: { pawn: 1, promo: PROMO },
    ruch: 'O jedno pole do przodu (rusza się i bije tak samo). Na połowie przeciwnika także w bok.', zd: [['Promocja', 'Na ostatnim rzędzie awansuje jak Pionek.']],
    opis: 'Prosty wojownik ze Wschodu.', plus: 'Bije do przodu, a za połową planszy staje się zwrotny.', minus: 'Nie bije po skosie – łatwo go obejść.', rola: 'Pierwsza linia' },
  { id: 'tarczownik', n: 'Tarczownik', cost: 2, max: 6, kl: 'piechota', front: 1, mv: 'mfW msW cfF', fl: { pawn: 1, promo: PROMO, immPawn: 1 },
    ruch: 'O jedno pole do przodu lub w bok, bije po skosie do przodu.', zd: [['Tarcza', 'Nie może zostać zbity przez piechotę (pionki i podobne).'], ['Promocja', 'Awansuje na ostatnim rzędzie.']],
    opis: 'Pionek z wielką tarczą.', plus: 'Odporny na wymiany pionkami.', minus: 'Bez podwójnego kroku.', rola: 'Pierwsza linia' },
  { id: 'pikinier', n: 'Pikinier', cost: 2, max: 6, kl: 'piechota', front: 1, mv: 'mfW mfW2i cfF ncfD', fl: { pawn: 1, promo: PROMO, ep: 1 },
    ruch: 'Jak Pionek, a dodatkowo bije 2 pola prosto do przodu, jeśli pole pośrednie jest wolne.', zd: [['Długa pika', 'Dodatkowe bicie na dystans 2 pól prosto.'], ['Promocja', 'Awansuje na ostatnim rzędzie.']],
    opis: 'Pionek z długą piką.', plus: 'Groźny dla wrogiej piechoty.', minus: 'Droższy od Pionka.', rola: 'Pierwsza linia' },
  { id: 'chlop', n: 'Chłop', cost: 1, max: 8, kl: 'piechota', front: 1, mv: 'mfW mbW cfF', fl: { pawn: 1, promo: PROMO },
    ruch: 'O jedno pole do przodu lub do tyłu (bez bicia), bije po skosie do przodu. Bez podwójnego kroku.', zd: [['Promocja', 'Awansuje na ostatnim rzędzie.']],
    opis: 'Rozważny wieśniak, który umie się wycofać.', plus: 'Może się cofnąć.', minus: 'Wolny start.', rola: 'Pierwsza linia' },
  { id: 'srebrny', n: 'Srebrny Generał', cost: 2, max: 4, kl: 'piechota', front: 1, mv: 'fW F', ruch: 'Prosto do przodu albo po skosie w każdą stronę, o jedno pole.', zd: [], opis: 'Generał ze Wschodu.', plus: 'Zwinny w ataku.', minus: 'Słabo broni boków.', rola: 'Pierwsza linia' },
  { id: 'zloty', n: 'Złoty Generał', cost: 3, max: 3, kl: 'obronna', front: 1, mv: 'W fF', ruch: 'Jedno pole prosto (w 4 strony) albo po skosie do przodu.', zd: [], opis: 'Niezłomny obrońca Króla.', plus: 'Świetna obrona.', minus: 'Nie cofa się po skosie.', rola: 'Obrona Króla' },
  { id: 'wlocznik', n: 'Włócznik', cost: 2, max: 4, kl: 'piechota', front: 1, mv: 'fW* bW', ruch: 'Dowolnie daleko prosto do przodu, cofa się o jedno pole.', zd: [], opis: 'Szarża z długą włócznią.', plus: 'Daleki atak wzdłuż kolumny.', minus: 'Tylko jedna linia ataku.', rola: 'Pierwsza linia' },
  { id: 'bastion', n: 'Bastion', cost: 3, max: 3, kl: 'obronna', mv: 'W2', ruch: 'Do 2 pól w pionie lub poziomie.', zd: [], opis: 'Mała wieżyczka.', plus: 'Tania kontrola kolumn.', minus: 'Krótki zasięg.', rola: 'Kontrola linii' },
  { id: 'ksiezniczka', n: 'Księżniczka', cost: 5, max: 2, kl: 'dalekosiezna', mv: 'W2 F2', ruch: 'Jak Hetman, ale najwyżej 2 pola.', zd: [], opis: 'Młoda następczyni tronu.', plus: 'Bardzo wszechstronna.', minus: 'Krótki zasięg.', rola: 'Uderzenie' },
  { id: 'wedrowiec', n: 'Wędrowiec', cost: 5, max: 2, kl: 'dalekosiezna', mv: '', fl: { spec: 'wrap' }, ruch: 'Jak Wieża, ale w poziomie przechodzi przez krawędź planszy na drugą stronę.', zd: [['Świat jest okrągły', 'Linie poziome zawijają się (kolumna h sąsiaduje z a).']], opis: 'Podróżnik, który zna skróty.', plus: 'Atakuje z nieoczekiwanej strony.', minus: 'Drogi jak Wieża.', rola: 'Kontrola linii' },
  { id: 'rykoszet', n: 'Rykoszet', cost: 4, max: 2, kl: 'dalekosiezna', mv: '', fl: { spec: 'bounce' }, ruch: 'Jak Goniec, ale może raz odbić się od bocznej krawędzi planszy.', zd: [['Odbicie', 'Po dotarciu do krawędzi kontynuuje lot w odbitym kierunku.']], opis: 'Kula odbijająca się od ścian.', plus: 'Atakuje zza rogu.', minus: 'Jeden kolor pól.', rola: 'Kontrola przekątnych' },
  { id: 'gryf', n: 'Gryf', cost: 6, max: 1, kl: 'dalekosiezna', mv: '', fl: { spec: 'gryf' }, ruch: 'Jedno pole po skosie, a potem (opcjonalnie) dalej prosto na zewnątrz, jak Wieża.', zd: [], opis: 'Orzeł o ciele lwa.', plus: 'Zakręca w locie.', minus: 'Krótki zasięg wstecz.', rola: 'Uderzenie' },
  { id: 'mantykora', n: 'Mantykora', cost: 5, max: 1, kl: 'dalekosiezna', mv: '', fl: { spec: 'manti' }, ruch: 'Jedno pole prosto, a potem (opcjonalnie) dalej po skosie na zewnątrz, jak Goniec.', zd: [], opis: 'Lew ze skorpionim ogonem.', plus: 'Zakręca w locie, zmienia kolor pól.', minus: 'Łatwo ją zablokować na pierwszym polu.', rola: 'Uderzenie' },
  { id: 'roza', n: 'Róża Wiatrów', cost: 6, max: 1, kl: 'dalekosiezna', mv: '', fl: { spec: 'rose' }, ruch: 'Seria skoków Skoczka po łuku (każdy skok skręca o 45°), dopóki pola są wolne.', zd: [], opis: 'Wir zataczający koła.', plus: 'Bardzo daleki, kręty zasięg.', minus: 'Trudna do przewidzenia także dla właściciela.', rola: 'Daleki skok' },
  { id: 'konikPolny', n: 'Konik Polny', cost: 1, max: 3, kl: 'chaos', mv: 'gW* gF*', ruch: 'W 8 kierunkach do pierwszej przeszkody, ląduje tuż za nią (bije, jeśli tam stoi wróg).', zd: [['Przeskok', 'Potrzebuje przeszkody (figury albo kamienia), żeby się ruszyć.']], opis: 'Skaczący owad.', plus: 'Wpada głęboko w obronę.', minus: 'Bez przeszkód stoi w miejscu.', rola: 'Przebicie' },
  { id: 'kangur', n: 'Kangur', cost: 1, max: 2, kl: 'chaos', mv: '', fl: { spec: 'kangur' }, ruch: 'Przeskakuje pierwszą przeszkodę na linii i ląduje 2 pola za nią (pole tuż za przeszkodą musi być wolne).', zd: [], opis: 'Australijski sprinter.', plus: 'Długie przeskoki.', minus: 'Potrzebuje przeszkód.', rola: 'Przebicie' },
  { id: 'armata', n: 'Armata', cost: 4, max: 2, kl: 'strzelec', mv: 'mW* pW*', ruch: 'Rusza się jak Wieża (bez bicia). Bije, przeskakując dokładnie jedną przeszkodę na linii.', zd: [['Ostrzał', 'Do bicia potrzebna jest dokładnie jedna zasłona między Armatą a celem.']], opis: 'Działo ze Wschodu.', plus: 'Bije przez zasłony.', minus: 'Bezradna na pustej planszy.', rola: 'Wsparcie ogniowe' },
  { id: 'mozdzierz', n: 'Moździerz', cost: 3, max: 2, kl: 'strzelec', mv: 'mF* pF*', ruch: 'Rusza się jak Goniec (bez bicia). Bije po skosie, przeskakując dokładnie jedną przeszkodę.', zd: [['Ostrzał', 'Bije przez jedną zasłonę.']], opis: 'Działo stromotorowe.', plus: 'Bije przez zasłony.', minus: 'Jeden kolor pól, potrzebuje zasłony.', rola: 'Wsparcie ogniowe' },
  { id: 'balista', n: 'Balista', cost: 5, max: 1, kl: 'strzelec', mv: 'mW2 mF2 pW* pF*', ruch: 'Rusza się o 1–2 pola w dowolnym kierunku (bez bicia). Bije w 8 kierunkach, przeskakując dokładnie jedną przeszkodę.', zd: [['Ostrzał', 'Bije przez jedną zasłonę w dowolnej linii.']], opis: 'Ciężka machina oblężnicza.', plus: 'Ostrzał w 8 kierunkach.', minus: 'Wolna.', rola: 'Wsparcie ogniowe' },
  { id: 'szarancza', n: 'Szarańcza', cost: 3, max: 2, kl: 'chaos', mv: '', fl: { spec: 'locust' }, ruch: 'Rusza się o jedno pole (bez bicia). Bije jak w warcabach: przeskakuje sąsiedniego wroga na wolne pole tuż za nim.', zd: [], opis: 'Plaga z pustyni.', plus: 'Omija obronę zwykłych bić.', minus: 'Wymaga wolnego pola za celem.', rola: 'Taktyka' },
  { id: 'odstepca', n: 'Odstępca', cost: 5, max: 1, kl: 'chaos', mv: '', fl: { spec: 'withdraw' }, ruch: 'Do 3 pól w dowolnym kierunku (bez zwykłego bicia). Bije, odchodząc: gdy odsuwa się dokładnie od sąsiedniego wroga, ten wróg zostaje zbity.', zd: [], opis: 'Zdrajca, który uderza w plecy.', plus: 'Bije i jednocześnie ucieka.', minus: 'Musi stać obok celu.', rola: 'Taktyka' },
  { id: 'pajak', n: 'Pająk', cost: 8, max: 1, kl: 'chaos', mv: '', fl: { spec: 'longleap' }, ruch: 'Jak Hetman (bez zwykłego bicia). Bije przeskakując wrogów na linii (jak damka w warcabach) – może zbić kilku naraz.', zd: [['Sieć', 'Za każdym przeskoczonym wrogiem musi być wolne pole.']], opis: 'Łowca z sieci.', plus: 'Wielokrotne bicia.', minus: 'Wymaga wolnych pól za celami.', rola: 'Uderzenie' },
  { id: 'lis', n: 'Lis', cost: 3, max: 2, kl: 'skoczek', mv: 'mN cW cF', ruch: 'Rusza się jak Skoczek, ale bije jak Król (sąsiednie pole).', zd: [], opis: 'Przebiegły drapieżnik.', plus: 'Podkrada się skokiem i atakuje z bliska.', minus: 'Nie bije skokiem.', rola: 'Taktyka' },
  { id: 'ogr', n: 'Ogr', cost: 3, max: 2, kl: 'skoczek', mv: 'mW mF cN', ruch: 'Rusza się jak Król, ale bije jak Skoczek.', zd: [], opis: 'Ciężki olbrzym z maczugą.', plus: 'Bije przez zasłony.', minus: 'Powolny.', rola: 'Taktyka' },
  { id: 'sokolnik', n: 'Sokolnik', cost: 4, max: 2, kl: 'dalekosiezna', mv: 'fF* W', ruch: 'Dowolnie daleko po skosie do przodu oraz jedno pole prosto.', zd: [], opis: 'Łowca z sokołem.', plus: 'Groźny w ataku.', minus: 'Nie wraca szybko.', rola: 'Uderzenie' },
  { id: 'husarz', n: 'Husarz', cost: 4, max: 2, kl: 'skoczek', mv: 'fN2 bN', ruch: 'Do 2 skoków Skoczka w tym samym kierunku do przodu albo jeden skok do tyłu.', zd: [], opis: 'Skrzydlata jazda szarżująca w przód.', plus: 'Daleka szarża.', minus: 'Słabszy w obronie.', rola: 'Uderzenie' },
  {
    id: 'lucznik', n: 'Łucznik', cost: 4, max: 2, kl: 'strzelec', mv: 'mW mF', fl: { ranged: { t: 'line', min: 2, max: 3 } },
    ruch: 'Rusza się o jedno pole (bez bicia).', zd: [['Strzał', 'Zamiast ruchu bije wroga w linii prostej lub po skosie w odległości 2–3 pól (pierwsza figura na linii). Sam zostaje na miejscu.']],
    opis: 'Strzelec z długim łukiem.', plus: 'Bije bez ruszania się.', minus: 'Bezbronny wobec wroga tuż obok.', rola: 'Wsparcie ogniowe',
  },
  {
    id: 'kusznik', n: 'Kusznik', cost: 3, max: 2, kl: 'strzelec', mv: 'mW2', fl: { ranged: { t: 'fwd', min: 1, max: 5 } },
    ruch: 'Rusza się do 2 pól prosto (bez bicia).', zd: [['Bełt', 'Zamiast ruchu bije pierwszego wroga na swojej kolumnie do przodu (do 5 pól).']],
    opis: 'Żołnierz z ciężką kuszą.', plus: 'Ostrzał całej kolumny.', minus: 'Strzela tylko w przód.', rola: 'Wsparcie ogniowe',
  },
  {
    id: 'katapulta', n: 'Katapulta', cost: 4, max: 1, kl: 'strzelec', mv: 'mW', fl: { ranged: { t: 'lob' } },
    ruch: 'Rusza się o jedno pole prosto (bez bicia).', zd: [['Pocisk', 'Zamiast ruchu bije wroga dokładnie 3 pola prosto albo 2 pola po skosie, nad wszystkimi przeszkodami.']],
    opis: 'Ciska kamieniami nad murami.', plus: 'Ignoruje zasłony.', minus: 'Bardzo wolna.', rola: 'Wsparcie ogniowe',
  },
  {
    id: 'zniwiarz', n: 'Żniwiarz', cost: 4, max: 1, kl: 'strzelec', mv: 'F2 mW', fl: { ranged: { t: 'reap' } },
    ruch: 'Do 2 pól po skosie albo krok prosto (bez bicia).', zd: [['Kosa', 'Zamiast ruchu bije dowolną wrogą figurę o koszcie najwyżej 2 w promieniu 2 pól, nad przeszkodami.']],
    opis: 'Zbiera plon z wrogiej piechoty.', plus: 'Kosi pionki i tanie figury.', minus: 'Bezsilny wobec drogich figur.', rola: 'Wsparcie ogniowe',
  },
  {
    id: 'harpunnik', n: 'Harpunnik', cost: 2, max: 2, kl: 'mistyczna', mv: 'W F', fl: { act: { t: 'pull', cd: 2 } },
    ruch: 'Jedno pole w dowolnym kierunku.', zd: [['Harpun (odnowienie 2 tury)', 'Zamiast ruchu przyciąga wrogą figurę (nie Króla) z linii prostej lub skosu w odległości 2–3 pól na pole tuż obok siebie. Linia musi być wolna. Przyciągnięta figura jest ogłuszona (zamrożona) na 1 rundę.']],
    opis: 'Wyciąga ofiary z szyku.', plus: 'Rozbija formacje, wyciąga obrońców.', minus: 'Nie zabija sam.', rola: 'Manipulacja',
  },
  {
    id: 'bombardier', n: 'Bombardier', cost: 2, max: 2, kl: 'chaos', mv: 'W F', fl: { death: 'explode' },
    ruch: 'Jedno pole w dowolnym kierunku.', zd: [['Wybuch', 'Gdy zginie, eksploduje: niszczy figury (obu stron) na swoim polu i na 8 sąsiednich. Odporni: Królowie, Błazen, figury z tarczą lub odporne. Pancerz chroni raz.']],
    opis: 'Żywa beczka prochu.', plus: 'Zabicie go kosztuje napastnika życie.', minus: 'Może zranić własne figury.', rola: 'Pułapka',
  },
  {
    id: 'feniks', n: 'Feniks', cost: 5, max: 1, kl: 'mistyczna', mv: 'F3', fl: { death: 'reborn' },
    ruch: 'Do 3 pól po skosie.', zd: [['Odrodzenie (raz)', 'Po pierwszej śmierci odradza się na swoim polu startowym (lub najbliższym wolnym w pierwszym rzędzie).']],
    opis: 'Ognisty ptak, który nie umiera.', plus: 'Trzeba go zabić dwa razy.', minus: 'Jeden kolor pól, krótki zasięg.', rola: 'Uderzenie',
  },
  {
    id: 'nekromanta', n: 'Nekromanta', cost: 5, max: 1, kl: 'mistyczna', mv: 'F2', fl: { act: { t: 'raise', cd: 3, ch: 3 } },
    ruch: 'Do 2 pól po skosie.', zd: [['Wskrzeszenie (3 razy, odnowienie 3 tury)', 'Zamiast ruchu przywołuje nowego Pionka na wolne pole obok siebie, na własnej połowie planszy.']],
    opis: 'Władca nieumarłych.', plus: 'Odbudowuje pierwszą linię.', minus: 'Słaby sam w sobie.', rola: 'Wsparcie',
  },
  {
    id: 'kaplan', n: 'Kapłan', cost: 3, max: 2, kl: 'mistyczna', mv: 'F2 mW', fl: { act: { t: 'shield', cd: 3 } },
    ruch: 'Do 2 pól po skosie albo krok prosto (bez bicia).', zd: [['Błogosławieństwo (odnowienie 3 tury)', 'Zamiast ruchu daje sąsiedniej własnej figurze (nie Królowi) tarczę na 2 rundy – nie można jej zbić.']],
    opis: 'Opiekun armii.', plus: 'Chroni kluczowe figury.', minus: 'Mało groźny w ataku.', rola: 'Wsparcie',
  },
  {
    id: 'magLodu', n: 'Lodowy Mag', cost: 5, max: 1, kl: 'mistyczna', mv: 'F3', fl: { act: { t: 'freeze', cd: 4 } },
    ruch: 'Do 3 pól po skosie.', zd: [['Zamrożenie (odnowienie 4 tury)', 'Zamiast ruchu zamraża wrogą figurę (nie Króla) w promieniu 2 pól na 2 rundy – nie może się ruszać ani bić.']],
    opis: 'Czarodziej mrozu.', plus: 'Wyłącza z gry najgroźniejszą figurę.', minus: 'Długie odnowienie.', rola: 'Kontrola',
  },
  {
    id: 'iluzjonista', n: 'Iluzjonista', cost: 4, max: 1, kl: 'mistyczna', mv: 'N', fl: { act: { t: 'swap', cd: 2 } },
    ruch: 'Jak Skoczek.', zd: [['Zamiana miejsc (odnowienie 2 tury)', 'Zamiast ruchu zamienia się miejscami z własną figurą (nie Królem) w promieniu 3 pól.']],
    opis: 'Mistrz złudzeń.', plus: 'Błyskawicznie przerzuca figury.', minus: 'Zdolność nie bije.', rola: 'Manipulacja',
  },
  {
    id: 'szaman', n: 'Szaman Burzy', cost: 4, max: 1, kl: 'mistyczna', mv: 'W F', fl: { post: 'push' },
    ruch: 'Jedno pole w dowolnym kierunku.', zd: [['Podmuch', 'Po każdym ruchu odpycha sąsiednie wrogie figury (nie Królów) o jedno pole dalej, jeśli za nimi jest wolne miejsce.']],
    opis: 'Przywoływacz wichrów.', plus: 'Rozbija szyk, odsłania Króla wroga.', minus: 'Wolny.', rola: 'Manipulacja',
  },
  {
    id: 'mysliwy', n: 'Myśliwy', cost: 3, max: 2, kl: 'mistyczna', mv: 'N', fl: { act: { t: 'trap', cd: 1 } },
    ruch: 'Jak Skoczek.', zd: [['Sidła', 'Zamiast ruchu stawia pułapkę na wolnym polu w promieniu 2 (najwyżej 2 naraz, trwa 6 rund). Wroga figura (nie Król), która zakończy na niej ruch, zostaje zamrożona na 2 rundy.']],
    opis: 'Tropiciel z sidłami.', plus: 'Kontroluje drogi podejścia.', minus: 'Pułapki są widoczne.', rola: 'Kontrola',
  },
  {
    id: 'golem', n: 'Golem', cost: 3, max: 2, kl: 'obronna', mv: 'W', fl: { capMin: 2 },
    ruch: 'Jedno pole w pionie lub poziomie.', zd: [['Kamienna skóra', 'Nie mogą go zbić figury o koszcie 2 lub mniej (np. pionki). Król może.']],
    opis: 'Ożywiony kamień.', plus: 'Odporny na tanich napastników.', minus: 'Bardzo wolny.', rola: 'Obrona',
  },
  {
    id: 'asasyn', n: 'Asasyn', cost: 5, max: 1, kl: 'chaos', mv: 'W2 F2', fl: { onCap: 'return' },
    ruch: 'Do 2 pól w dowolnym kierunku.', zd: [['Uderz i znikaj', 'Po zbiciu wraca na pole, z którego wyruszył.']],
    opis: 'Cichy zabójca.', plus: 'Bije bez narażania się.', minus: 'Krótki zasięg.', rola: 'Uderzenie',
  },
  {
    id: 'cien', n: 'Cień', cost: 4, max: 1, kl: 'chaos', mv: 'W3', fl: { adjOnly: 1 },
    ruch: 'Do 3 pól w pionie lub poziomie.', zd: [['Nieuchwytny', 'Może go zbić tylko figura stojąca tuż obok (także zdolności działają na niego tylko z bliska).']],
    opis: 'Postać z mroku.', plus: 'Odporny na ostrzał z daleka.', minus: 'Krótki zasięg.', rola: 'Infiltracja',
  },
  {
    id: 'paladyn', n: 'Paladyn', cost: 5, max: 2, kl: 'obronna', mv: 'N W', fl: { immune: 1 },
    ruch: 'Jak Skoczek albo jedno pole prosto.', zd: [['Święta odporność', 'Odporny na wszystkie wrogie zdolności: zamrożenie, opętanie, klątwy, harpun, odepchnięcie, pułapki i eksplozje.']],
    opis: 'Rycerz światła.', plus: 'Nie da się nim manipulować.', minus: 'Drogi.', rola: 'Obrona',
  },
  {
    id: 'dowodca', n: 'Dowódca', cost: 4, max: 1, kl: 'obronna', mv: 'W F', fl: { aura: 'command' },
    ruch: 'Jedno pole w dowolnym kierunku.', zd: [['Rozkaz', 'Własne figury (nie Król) stojące obok Dowódcy mogą dodatkowo ruszyć się (i bić) o jedno pole w dowolnym kierunku.']],
    opis: 'Weteran wielu bitew.', plus: 'Ożywia wolne figury.', minus: 'Działa tylko z bliska.', rola: 'Wsparcie',
  },
  {
    id: 'meduza', n: 'Meduza', cost: 6, max: 1, kl: 'mistyczna', mv: 'mW mF', fl: { aura: 'freeze', noCap: 1 },
    ruch: 'Jedno pole w dowolnym kierunku (nie bije).', zd: [['Kamienne spojrzenie', 'Wrogie figury (nie Król, nie odporne) stojące obok Meduzy nie mogą się ruszać ani bić.']],
    opis: 'Jej wzrok zamienia w kamień.', plus: 'Paraliżuje grupy wrogów.', minus: 'Nie bije.', rola: 'Kontrola',
  },
  {
    id: 'wampir', n: 'Wampir', cost: 2, max: 2, kl: 'chaos', mv: '', fl: { spec: 'grow', onCap: 'grow' },
    ruch: 'W dowolnym kierunku o 1 pole + 1 za każde zbicie (najwyżej 3).', zd: [['Krwawy głód', 'Każde zbicie na stałe zwiększa zasięg Wampira o jedno pole.']],
    opis: 'Rośnie w siłę z każdą ofiarą.', plus: 'Staje się bardzo groźny.', minus: 'Słaby na początku.', rola: 'Uderzenie',
  },
  {
    id: 'berserker', n: 'Berserker', cost: 4, max: 2, kl: 'chaos', mv: 'W F', fl: { onCap: 'chain' },
    ruch: 'Jedno pole w dowolnym kierunku.', zd: [['Szał', 'Po zbiciu może od razu wykonać jeszcze jeden krok (także z biciem).']],
    opis: 'Wojownik w bitewnym szale.', plus: 'Podwójne bicia.', minus: 'Wolny bez ofiar.', rola: 'Uderzenie',
  },
  {
    id: 'lustro', n: 'Lustro', cost: 4, max: 1, kl: 'chaos', mv: 'W', fl: { spec: 'mimic' },
    ruch: 'Jedno pole prosto oraz ruchem ostatniej figury, którą ruszył przeciwnik.', zd: [['Odbicie', 'Kopiuje sposób ruchu ostatniej ruszonej figury przeciwnika (oprócz Błazna).']],
    opis: 'Zaczarowane zwierciadło.', plus: 'Odbiera przeciwnikowi przewagę jego figur.', minus: 'Nieprzewidywalne.', rola: 'Taktyka',
  },
  {
    id: 'alchemik', n: 'Alchemik', cost: 3, max: 1, kl: 'mistyczna', mv: 'F mW', fl: { act: { t: 'transmute', cd: 4, ch: 2 } },
    ruch: 'Jedno pole po skosie albo krok prosto (bez bicia).', zd: [['Transmutacja (2 razy, odnowienie 4 tury)', 'Zamiast ruchu zamienia sąsiedniego własnego Pionka w Skoczka.']],
    opis: 'Uczony szukający kamienia filozoficznego.', plus: 'Zamienia pionki w figury.', minus: 'Ograniczona liczba użyć.', rola: 'Wsparcie',
  },
  {
    id: 'szpieg', n: 'Szpieg', cost: 3, max: 1, kl: 'chaos', mv: 'N', fl: { act: { t: 'spyswap', ch: 1 } },
    ruch: 'Jak Skoczek.', zd: [['Podmiana (raz na grę)', 'Zamiast ruchu zamienia się miejscami z sąsiednią wrogą figurą (nie Królem, nie odporną).']],
    opis: 'Mistrz przebrań.', plus: 'Zaskakujące przestawienie wroga.', minus: 'Tylko raz.', rola: 'Manipulacja',
  },
  {
    id: 'platnerz', n: 'Płatnerz', cost: 5, max: 1, kl: 'obronna', mv: 'W', fl: { act: { t: 'armor', cd: 4 } },
    ruch: 'Jedno pole w pionie lub poziomie.', zd: [['Pancerz (odnowienie 4 tury)', 'Zamiast ruchu zakłada sąsiedniej własnej figurze (nie Królowi) pancerz. Pierwsze bicie tylko niszczy pancerz – napastnik zostaje na miejscu.']],
    opis: 'Kowal zbroi.', plus: 'Wydłuża życie kluczowych figur.', minus: 'Bardzo wolny.', rola: 'Wsparcie',
  },
  {
    id: 'druid', n: 'Druid', cost: 5, max: 1, kl: 'mistyczna', mv: '', fl: { spec: 'druid', act: { t: 'form', cd: 0 } },
    ruch: 'Forma Niedźwiedzia: 1 pole w każdą stronę lub skok o 2 prosto. Forma Sokoła: jak Goniec.', zd: [['Przemiana', 'Zamiast ruchu zmienia formę (Niedźwiedź ↔ Sokół).']],
    opis: 'Strażnik natury o dwóch obliczach.', plus: 'Dopasowuje się do sytuacji.', minus: 'Przemiana kosztuje turę.', rola: 'Uniwersalna',
  },
  { id: 'widmo', n: 'Widmo', cost: 6, max: 1, kl: 'dalekosiezna', mv: 'tW4', ruch: 'Do 4 pól w pionie lub poziomie, przenika przez figury.', zd: [['Przenikanie', 'Ignoruje figury na drodze (ale nie kamienie).']], opis: 'Duch przechodzący przez ściany.', plus: 'Nie da się go zasłonić.', minus: 'Ograniczony zasięg.', rola: 'Przebicie' },
  {
    id: 'zongler', n: 'Żongler', cost: 2, max: 1, kl: 'mistyczna', mv: 'W F', fl: { act: { t: 'throw', cd: 2 } },
    ruch: 'Jedno pole w dowolnym kierunku.', zd: [['Rzut (odnowienie 2 tury)', 'Zamiast ruchu przerzuca sąsiednią własną figurę (nie Króla) nad sobą na pole 1 lub 2 dalej po przeciwnej stronie (musi być wolne).']],
    opis: 'Artysta wędrownej trupy.', plus: 'Szybko przerzuca wsparcie.', minus: 'Sam słaby.', rola: 'Wsparcie',
  },
  { id: 'poslaniec', n: 'Posłaniec', cost: 4, max: 2, kl: 'obronna', mv: '', fl: { spec: 'double' }, ruch: 'Dwa kroki Króla w jednej turze (pierwszy bez bicia).', zd: [], opis: 'Szybki goniec z listami.', plus: 'Szybki i zwrotny.', minus: 'Brak dalekiego zasięgu.', rola: 'Wsparcie' },
  {
    id: 'mnich', n: 'Mnich', cost: 3, max: 1, kl: 'obronna', mv: 'mW2 mF2', fl: { aura: 'pacify', noCap: 1 },
    ruch: 'Do 2 pól w dowolnym kierunku (nie bije).', zd: [['Ślub pokoju', 'Wrogie figury stojące obok Mnicha nie mogą bić.']],
    opis: 'Pacyfista w zakonnym habicie.', plus: 'Rozbraja napastników.', minus: 'Sam nie bije.', rola: 'Obrona',
  },
  {
    id: 'bard', n: 'Bard', cost: 3, max: 1, kl: 'mistyczna', mv: 'F2', fl: { act: { t: 'bard', cd: 4 } },
    ruch: 'Do 2 pól po skosie.', zd: [['Pieśń marszowa (odnowienie 4 tury)', 'Zamiast ruchu wszystkie własne figury piechoty w promieniu 2 pól idą o jedno pole do przodu (jeśli jest wolne).']],
    opis: 'Grajek podnoszący morale.', plus: 'Błyskawicznie pcha pionki.', minus: 'Mało groźny sam.', rola: 'Wsparcie',
  },
  {
    id: 'kat', n: 'Kat', cost: 5, max: 1, kl: 'chaos', mv: 'W3', fl: { onCap: 'terror' },
    ruch: 'Do 3 pól w pionie lub poziomie.', zd: [['Postrach', 'Gdy Kat bije, wszystkie wrogie figury tego samego rodzaju co ofiara są zamrożone na 1 rundę.']],
    opis: 'Mroczny wykonawca wyroków.', plus: 'Paraliżuje całe oddziały.', minus: 'Krótki zasięg.', rola: 'Kontrola',
  },
  {
    id: 'wiedzma', n: 'Wiedźma', cost: 6, max: 1, kl: 'mistyczna', mv: 'F2 W', fl: { act: { t: 'hex', cd: 5 } },
    ruch: 'Do 2 pól po skosie albo jedno pole prosto.', zd: [['Klątwa żaby (odnowienie 5 tur)', 'Zamiast ruchu zamienia wrogą figurę (nie Króla) w promieniu 3 pól w Żabę na 3 rundy. Żaba rusza się tylko o 1 pole prosto.']],
    opis: 'Czarownica z bagien.', plus: 'Wyłącza nawet Hetmana.', minus: 'Bardzo długie odnowienie, droga.', rola: 'Kontrola',
  },
  {
    id: 'piromanta', n: 'Piromanta', cost: 7, max: 1, kl: 'mistyczna', mv: 'W F', fl: { act: { t: 'fire', cd: 5 } },
    ruch: 'Jedno pole w dowolnym kierunku.', zd: [['Kula ognia (odnowienie 5 tur)', 'Zamiast ruchu niszczy wrogą figurę (nie Króla) w promieniu 2 pól, nad przeszkodami.']],
    opis: 'Mag ognia.', plus: 'Zabija z dystansu, nawet przez zasłony.', minus: 'Bardzo długie odnowienie.', rola: 'Wsparcie ogniowe',
  },
  {
    id: 'straznik', n: 'Strażnik', cost: 2, max: 2, kl: 'obronna', mv: 'W F', fl: { aura: 'guard' },
    ruch: 'Jedno pole w dowolnym kierunku.', zd: [['Osłona', 'Własne figury obok Strażnika (i on sam nie) nie mogą zostać zbite z odległości większej niż 2 pola.']],
    opis: 'Weteran z wielką tarczą.', plus: 'Chroni przed dalekim ostrzałem.', minus: 'Wolny.', rola: 'Obrona',
  },
  {
    id: 'gwardzista', n: 'Gwardzista', cost: 3, max: 2, kl: 'obronna', mv: 'W F', fl: { guardKing: 1 },
    ruch: 'Jedno pole w dowolnym kierunku.', zd: [['Przysięga', 'Dopóki stoi obok własnego Króla, nie może zostać zbity.']],
    opis: 'Osobista ochrona Króla.', plus: 'Twarda zapora wokół Króla.', minus: 'Z dala od Króla jest zwykłym piechurem.', rola: 'Obrona Króla',
  },
  {
    id: 'hydra', n: 'Hydra', cost: 4, max: 1, kl: 'chaos', mv: 'W2 F', fl: { death: 'split' },
    ruch: 'Do 2 pól prosto albo jedno po skosie.', zd: [['Dwie głowy', 'Gdy zginie, na sąsiednich wolnych polach pojawiają się 2 Pionki jej właściciela.']],
    opis: 'Odrastają jej głowy.', plus: 'Jej śmierć wzmacnia linię.', minus: 'Wolna.', rola: 'Obrona',
  },
  {
    id: 'topornik', n: 'Topornik', cost: 4, max: 2, kl: 'chaos', mv: 'W F', fl: { onCap: 'cleave' },
    ruch: 'Jedno pole w dowolnym kierunku.', zd: [['Rozpłatanie', 'Gdy bije, zabija też wrogą figurę (nie Króla) stojącą tuż za ofiarą w tej samej linii.']],
    opis: 'Wojownik z dwuręcznym toporem.', plus: 'Podwójne zabójstwa.', minus: 'Wolny.', rola: 'Uderzenie',
  },
  { id: 'chimera', n: 'Chimera', cost: 4, max: 1, kl: 'chaos', mv: '', fl: { spec: 'chimera' }, ruch: 'Zmienia sposób ruchu po każdym ruchu: Skoczek → do 3 pól po skosie → do 3 pól prosto → Skoczek...', zd: [['Trzy głowy', 'Aktualna forma jest widoczna na figurze.']], opis: 'Potwór o trzech głowach.', plus: 'Wszechstronna w dłuższej grze.', minus: 'Nie zawsze ma właściwą formę.', rola: 'Uniwersalna' },
  {
    id: 'most', n: 'Wieża Oblężnicza', cost: 3, max: 1, kl: 'obronna', mv: 'W2', fl: { bridge: 1 },
    ruch: 'Do 2 pól w pionie lub poziomie.', zd: [['Przejście', 'Własne figury dalekiego zasięgu mogą przejść przez Wieżę Oblężniczą jak przez puste pole.']],
    opis: 'Ruchoma machina z drabinami.', plus: 'Nie blokuje własnych linii.', minus: 'Słaba sama.', rola: 'Wsparcie',
  },
];

// Żetony, których nie można wybrać do decku (powstają w trakcie gry).
export const TOKENS = [
  { id: 'zaba', n: 'Żaba', cost: 1, max: 0, kl: 'chaos', mv: 'W', token: 1, ruch: 'Jedno pole prosto.', zd: [['Klątwa', 'Figura zaklęta przez Wiedźmę. Wraca do swojej postaci po 3 rundach.']], opis: 'Ofiara klątwy.', plus: '-', minus: 'Bezbronna.', rola: '-' },
];

export const DEF = {};
for (const p of [...PIECES, ...TOKENS]) DEF[p.id] = p;
export const D = (t) => DEF[t];
export const LISTA = PIECES.map((p) => p.id);

// Ile kosztuje figura według wartości dla SI (setki) – na bazie kosztu, z poprawkami.
export const WARTOSC_SI = { krol: 0, blazen: 150, idiota: 120, meduza: 380, mnich: 280 };
export const wartosc = (t) => (WARTOSC_SI[t] ?? D(t).cost * 100);
