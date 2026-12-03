# Szachy: Legendy Planszy

Strategiczna gra oparta na szachach: 100 unikalnych figur, kampania z odblokowywaniem figur,
drużyny budowane za punkty (decki), Piaskownica i bot w trzech poziomach trudności.
Cały interfejs jest po polsku. Gra działa offline w przeglądarce (2D).

## Uruchomienie (Windows)

1. Zainstaluj **Node.js** (https://nodejs.org, wersja 18 lub nowsza). Python też wystarczy.
2. Kliknij dwukrotnie **`start.bat`**.
3. Gra otworzy się w przeglądarce pod adresem `http://localhost:8850/`.
   Nie zamykaj czarnego okna serwera podczas gry.

Ręcznie: `node tools/serve.mjs 8850` i otwórz `http://localhost:8850/`.
Gra nie wymaga instalowania żadnych pakietów (`npm install` nie jest potrzebne).

Postęp kampanii, decki i ustawienia zapisują się automatycznie w przeglądarce (localStorage).
W Ustawieniach można zrobić kopię zapasową do pliku i wczytać ją z powrotem.

## Zasady w skrócie

- Plansza 8×8, ruchy na zmianę, jedna akcja na turę (ruch, strzał albo zdolność).
- Wygrywasz, gdy wrogi Król nie ma ucieczki przed biciem (zostaje zbity). Nie wolno wykonać ruchu,
  po którym własny Król stałby pod biciem – silnik pilnuje tego dla wszystkich zdolności.
- **Punkty:** każda figura ma koszt (Pionek 1, Skoczek/Goniec 3, Wieża 5, Hetman 9...). Król jest darmowy.
  Deck musi zmieścić się w budżecie.
- **Rzędy:** pierwszy rząd zawsze wypełnia piechota (Pionki albo figury z cechą „piechota”, np. Idiota,
  Kamieniarz, Tarczownik). Na start masz 1 rząd na figury; w kampanii po etapie 20 odblokowujesz drugi
  (figury w 2 rzędach, piechota w 3. rzędzie) i większy budżet.
- **Limity:** każda figura ma maksymalną liczbę sztuk w decku; w kampanii dodatkowo tyle, ile posiadasz kopii.
- **Podatek synergii:** silne połączenia figur podnoszą koszt decku (patrz niżej).
- **Remisy:** pat, 50 ruchów bez bicia i ruchu piechotą, trzykrotne powtórzenie, brak figur zdolnych
  do bicia, limit 200 rund.
- Król jest odporny na wszystkie zdolności. Kamienie i Błazen nie mogą stanąć tuż obok Króla, więc nigdy
  nie zamkną go na stałe.

## Tryby

- **Kampania** – 10 rozdziałów × 10 etapów. Każdy etap daje nagrodę: nową figurę, kolejną kopię figury
  albo nowy rząd. Rywal zawsze używa figury, którą możesz zdobyć – najpierw ją poznajesz, potem ją dostajesz.
  Pierwsze etapy są łatwe (słaby bot i mniejszy budżet przeciwnika), później boty są trudniejsze.
- **Piaskownica** – wszystkie 100 figur od razu. Sam ustalasz budżet swój i bota, liczbę rzędów,
  kolor, deck bota (własny lub automatyczny w jednym z 5 stylów) i poziom: Łatwy / Normalny / Trudny.
  Można cofać ruchy. Nie wpływa na kampanię.
- **Kolekcja figur** – opis, koszt, rola, mocne i słabe strony oraz diagram ruchu każdej figury.
- **Moje Decki** – tworzenie, nazywanie, edycja, duplikowanie i usuwanie decków (do kampanii lub piaskownicy),
  z analizą drużyny na 7 osiach (mobilność, atak, obrona, kontrola pól, zdolności, ochrona Króla, synergia).

## Figury

100 figur w 8 klasach: klasyczne, piechota, skoczki, dalekosiężne, strzelcy, mistyczne, obronne i chaos.
Mechaniki są naprawdę różne: skoczki o różnych wektorach (Wielbłąd 3+1, Zebra 3+2, Żyrafa 4+1...),
figury jeżdżące z ograniczeniami, przenikające (Teleporter, Widmo), zawijające się przez krawędź (Wędrowiec),
odbijające (Rykoszet), zakręcające (Gryf, Mantykora, Róża Wiatrów), przeskakujące (Konik Polny, Kangur),
armaty bijące przez zasłonę, bicie warcabowe (Szarańcza, Pająk), bicie przez odejście (Odstępca),
strzelcy, aury (Meduza, Mnich, Strażnik, Dowódca), zdolności aktywne z odnowieniem (zamrożenie, klątwa,
kula ognia, harpun, sidła, zamiana miejsc, wskrzeszenie...), efekty po śmierci (Idiota, Bombardier,
Feniks, Hydra) i po biciu (Asasyn, Wampir, Berserker, Topornik, Kat).

Szóstka z opisu projektu: **Błazen, Demon, Idiota, Wielbłąd, Teleporter, Kamieniarz** – reguły dokładnie
jak w specyfikacji, z doprecyzowaniami:

- **Demon** – opętana figura nie może bić ani wejść na ostatni rząd, a po opętaniu wrogi Król nie może być
  szachowany (Demon nie daje „darmowych” matów). Odnowienie 3 tury. Nie działa na Króla i Paladyna.
- **Idiota** – Hetman pojawia się na losowym wolnym polu połowy właściciela (jeśli brak – gdziekolwiek,
  jeśli zupełnie brak miejsca – nie pojawia się), nigdy na polu, z którego od razu atakowałby wrogiego Króla.
- **Kamieniarz** – 1 blok po ruchu, najwyżej 2 aktywne, trwają 3 pełne rundy, nie obok Króla.
- **Błazen** – nie może stanąć obok wrogiego Króla; partie z samymi Błaznami kończą się remisem.

## Balans

Balans był sprawdzany symulacjami (boty grają setki partii ze sobą):

- `node tools/sim.mjs figury 16` – każda figura zastępuje Gońca w klasycznym ustawieniu; wynik przeliczany
  jest na „efektywną różnicę punktów”, porównywaną z kosztem figury.
- `node tools/sim.mjs druzyny 6 60` – turniej archetypów drużyn (klasyczna, Demon+Teleportery,
  Idioci+Kamieniarze, Błazen+obrońcy, zasięg+kontrola, same zdolności, egzotyczna, agresywna, obronna).

Narzędzia balansu: koszt figury, limit sztuk w decku, odnowienia, podatek synergii za groźne kombinacje
(np. Demon + Teleporter, kilku Idiotów, dwóch Kamieniarzy, Błazen z Meduzą/Mnichem, ponad 6 figur
ze zdolnościami) i kontry (Paladyn odporny na zdolności, Golem odporny na tanie figury, Strażnik
przeciw dalekim biciom, Mnich rozbrajający napastników). Wyniki: patrz sekcja „Wyniki symulacji” niżej. Uwaga: pojedynczy pomiar figury (16 partii) ma szum ok. ±5 pkt, dlatego koszty zmieniano tylko przy silnym sygnale.

## Testy

- `node test/testy.mjs` – testy reguł (ruch każdej z 100 figur, wszystkie zdolności i interakcje,
  Demon, Idiota, Błazen, Teleporter, Wielbłąd, Kamieniarz i wygasanie bloków, mat/pat/remisy, związanie,
  decki, ekwipunek, kampania, zapis, SI używająca zdolności, SI kontra nietypowe drużyny).
- `node tools/cdp.mjs test/przegladarka.mjs test/shots` oraz `test/przegladarka2.mjs` – testy w prawdziwej
  przeglądarce (Chrome bez okna) przy działającym serwerze: menu, kolekcja, kampania, ruchy klikaniem,
  Opętanie, zdolność, promocja, wygrana z nagrodą.

## Struktura projektu

```
index.html, css/style.css        – strona i wygląd
src/engine/core.js               – współrzędne, klonowanie stanu, losowość zależna od stanu
src/engine/pieces.js             – definicje 100 figur (ruch, zdolności, opisy)
src/engine/movegen.js            – generator ruchów (zapis ruchu + mechaniki specjalne, aury, strzały, zdolności)
src/engine/apply.js              – wykonanie ruchu: bicia, śmierci, efekty, akcje dodatkowe, koniec tury
src/engine/rules.js              – ustawienie, legalne ruchy (bezpieczeństwo Króla), koniec gry i remisy
src/engine/ai.js                 – SI (alfa-beta, pogłębianie iteracyjne, wyszukiwanie bić)
src/engine/deck.js               – koszt, podatek synergii, walidacja, analiza drużyny, automatyczne decki
src/engine/campaign.js           – 100 etapów, nagrody, ekwipunek, decki botów, dialogi
src/ui/                          – plansza i partia (gra.js), grafika SVG figur (art.js), wspólne narzędzia
src/main.js                      – menu i ekrany
src/ai-worker.js                 – SI w osobnym wątku
src/zapis.js                     – zapis lokalny
src/siec.js                      – połączenie z serwerem online (WebSocket, wznawianie)
serwer/online.mjs                – pokoje i sędziowanie partii online
tools/serve.mjs, tools/sim.mjs   – serwer i symulacje balansu
test/                            – testy
```

Silnik nie zależy od przeglądarki (działa też w Node), a każda akcja przechodzi przez jedną funkcję
`apply(stan, ruch)` – to przygotowanie pod przyszły tryb online.

## Wyniki symulacji

Turniej drużyn, budżet ~54 pkt, 8 partii na parę, bot vs bot (`test/sim-druzyny-3.txt`):

| Drużyna | Wygrane |
|---|---|
| Demon + Teleportery | 67% |
| Klasyczna+ | 65% |
| Zasięg + Kontrola | 64% |
| Agresywna (auto) | 64% |
| Obronna (auto) | 57% |
| Idioci + Kamieniarze | 49% |
| Błazen + Obrońcy | 39% |
| Same zdolności (auto) | 27% |
| Egzotyczna (auto) | 18% |

Żadna strategia nie dominuje: pięć różnych podejść mieści się w granicach szumu (±6%), a każda drużyna
przegrywa z którąś inną. Koszty zmieniono tylko dla figur, których wynik w `sim.mjs figury` odbiegał od
kosztu ponad 2σ (np. Piromanta 5→7, Płatnerz 3→5, Bawół 6→8, Teleporter i Kamieniarz 4→5;
tańsze: Konik Polny, Kangur, Wielbłąd, Wampir, Bombardier, Żongler; wzmocnieni: Strażnik, Harpunnik, Żołnierz).
Znane słabe miejsce: automatyczne decki „magiczne” i „egzotyczne” dobierają słabe zestawy,
a bot nie wykorzystuje w pełni zdolności – drużyny złożone ręcznie z tych figur grają lepiej.

## Gra online

W menu: **🌐 Gra online**. Jeden gracz tworzy pokój (ustala budżet, liczbę rzędów i swój kolor)
i dostaje 5-znakowy kod oraz link. Drugi gracz wpisuje kod albo otwiera link, wybiera deck i partia rusza.
Dostępne są wszystkie figury (jak w Piaskownicy), a deck musi zmieścić się w budżecie pokoju.

- Serwer sprawdza każdy ruch własnym silnikiem gry – nie da się wysłać nielegalnego ruchu.
- Odświeżenie strony lub chwilowa utrata internetu nie przerywa partii: gra sama wraca do pokoju.
  Jeśli przeciwnik nie wróci w ciągu 2 minut, wygrywasz.
- Po partii można zagrać **rewanż** (kolory się zamieniają). Wyjście z trwającej partii = poddanie.

**Lokalnie / w sieci domowej:** `start.bat` uruchamia serwer z grą online. Drugi komputer w tej samej
sieci otwiera `http://<adres-IP-tego-komputera>:8850/` (zapora Windows może zapytać o zgodę dla Node.js).
Przy uruchomieniu przez Pythona gra online nie działa – potrzebny jest Node.js.

**W internecie (Render.com):** repozytorium zawiera `render.yaml`. Serwer nie ma żadnych zależności,
startuje komendą `npm start` i słucha na porcie ze zmiennej `PORT`. Darmowy plan Render usypia serwer
po ~15 minutach bez ruchu – pierwsze otwarcie strony trwa wtedy do minuty.

Testy online: `node test/online.mjs` (serwer + dwóch klientów) i
`node tools/cdp.mjs test/przegladarka-online.mjs test/shots` (przeglądarka, przy działającym serwerze).
