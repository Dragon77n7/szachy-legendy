// Grafika figur: oryginalne rysunki SVG w stylu fantasy. Korpus + motyw głowy + kolor akcentu.
// Każda figura ma własny motyw, więc wszystkie 100 wygląda inaczej.

const KOL = {
  0: { M: '#f4ecd9', M2: '#d9c7a0', O: '#3b2a17', K: '#3b2a17' },
  1: { M: '#3a3142', M2: '#1d1822', O: '#f0dfb8', K: '#f0dfb8' },
};

// ── korpusy ──
const BODY = {
  p: () => `<path class="m" d="M28 90h44l-3-7H31z"/><path class="m" d="M36 83c2-10 6-16 6-24h16c0 8 4 14 6 24z"/><ellipse class="m" cx="50" cy="58" rx="13" ry="4"/>`,
  k: () => `<path class="m" d="M22 91h56l-4-8H26z"/><path class="m" d="M30 83c4-9 8-14 9-30h22c1 16 5 21 9 30z"/><path class="m" d="M35 53h30l-3-5H38z"/>`,
  r: () => `<path class="m" d="M22 91h56l-4-8H26z"/><path class="m" d="M27 83c5-12 9-24 11-34h24c2 10 6 22 11 34z"/><path class="a" d="M44 60h12v20H44z" opacity=".55"/>`,
  b: () => `<path class="m" d="M22 91h56l-4-8H26z"/><path class="m" d="M31 83c3-8 6-13 7-22h24c1 9 4 14 7 22z"/>`,
  t: () => `<path class="m" d="M22 91h56l-4-8H26z"/><path class="m" d="M32 83l3-30h30l3 30z"/><path class="o" d="M38 66h24M37 75h26" fill="none"/>`,
  w: () => `<path class="m" d="M24 84h52l-4-8H28z"/><circle class="m" cx="33" cy="86" r="7"/><circle class="m" cx="67" cy="86" r="7"/><circle class="d" cx="33" cy="86" r="2"/><circle class="d" cx="67" cy="86" r="2"/>`,
};

// ── motywy głów (współrzędne 0–100, głowa zwykle w okolicy y 10–55) ──
const H = {
  krolewska: () => `<path class="m" d="M30 52l-4-22 12 8 12-16 12 16 12-8-4 22z"/><path class="a" d="M47 8h6v6h6v6h-6v6h-6v-6h-6v-6h6z"/><circle class="a" cx="50" cy="42" r="4"/>`,
  tiara: () => `<path class="m" d="M30 52l-6-24 13 11 5-19 8 17 8-17 5 19 13-11-6 24z"/><circle class="a" cx="24" cy="26" r="4"/><circle class="a" cx="42" cy="18" r="4"/><circle class="a" cx="58" cy="18" r="4"/><circle class="a" cx="76" cy="26" r="4"/><circle class="a" cx="50" cy="12" r="5"/>`,
  blanki: () => `<path class="m" d="M30 52V22h9v8h7v-8h8v8h7v-8h9v30z"/><path class="d" d="M46 38h8v10h-8z"/>`,
  mitra: () => `<path class="m" d="M50 8c12 10 16 22 14 34-2 6-8 10-14 10s-12-4-14-10c-2-12 2-24 14-34z"/><path class="o" d="M56 18l-10 14" fill="none" stroke-width="4"/><circle class="a" cx="50" cy="7" r="4"/>`,
  kon: () => `<path class="m" d="M34 53c0-12 2-20 6-28l-6-6 8-2 6-9 4 6c12 3 20 14 20 24l-1 5-9-3-7 4c3 4 4 6 4 9z"/><circle class="d" cx="52" cy="21" r="2.5"/><path class="a" d="M42 15c-6 8-8 20-6 36" fill="none" stroke-width="4"/>`,
  kula: () => `<circle class="m" cx="50" cy="40" r="13"/>`,
  blazen: () => `<path class="m" d="M36 54c-4-8-2-16 14-16s18 8 14 16z"/><path class="a" d="M36 40C26 32 20 20 14 18c10 0 18 6 22 14zM64 40c10-8 16-20 22-22-10 0-18 6-22 14z"/><path class="m" d="M38 40c2-16 6-26 12-32 6 6 10 16 12 32z"/><circle class="a" cx="14" cy="18" r="4"/><circle class="a" cx="86" cy="18" r="4"/><circle class="a" cx="50" cy="8" r="4"/><circle class="d" cx="45" cy="46" r="2"/><circle class="d" cx="55" cy="46" r="2"/>`,
  rogi: () => `<ellipse class="m" cx="50" cy="40" rx="15" ry="14"/><path class="a" d="M38 30C30 22 28 12 32 6c2 8 8 14 12 18zM62 30c8-8 10-18 6-24-2 8-8 14-12 18z"/><path class="a" d="M42 38l6 3-6 3zM58 38l-6 3 6 3z"/><path class="d" d="M43 48q7 5 14 0" fill="none" stroke-width="2.5"/>`,
  osla: () => `<circle class="m" cx="50" cy="44" r="12"/><path class="a" d="M38 36L50 4l12 32z"/><text x="50" y="30" font-size="11" text-anchor="middle" class="tx">D</text><circle class="d" cx="45" cy="44" r="2.4"/><circle class="d" cx="56" cy="42" r="1.6"/><path class="d" d="M44 50q5 4 11-1" fill="none" stroke-width="2"/>`,
  wielblad: () => `<path class="m" d="M30 54c0-8 4-12 10-14 2-8 8-12 12-10 4-6 10-6 13 0 4 2 4 8 2 12l-6 2c-2 6-2 8 0 10z"/><path class="m" d="M64 30c2-8 6-14 12-16l6 4-4 6c-4 0-6 4-8 8z"/><circle class="d" cx="77" cy="19" r="1.8"/><path class="a" d="M40 40q4-8 10-8" fill="none" stroke-width="3"/>`,
  portal: () => `<circle class="m" cx="50" cy="34" r="17"/><circle class="a" cx="50" cy="34" r="11"/><circle class="m" cx="50" cy="34" r="6"/><path class="o" d="M50 17a17 17 0 0 1 17 17M33 34a17 17 0 0 1 17-17" fill="none"/><path class="m" d="M42 50h16l2 4H40z"/>`,
  mlot: () => `<path class="m" d="M36 54c-2-8 2-14 14-14s16 6 14 14z"/><path class="m" d="M47 40V14h6v26z"/><path class="a" d="M34 8h32v12H34z"/><path class="m" d="M30 26h14v8H30zM44 30h12v8H44z" opacity=".9"/>`,
  zebra: () => `<path class="m" d="M34 53c0-12 2-20 6-28l-6-6 8-2 6-9 4 6c12 3 20 14 20 24l-1 5-9-3-7 4c3 4 4 6 4 9z"/><path class="d" d="M40 30l10 4M38 38l12 3M38 46l12 2M56 18l4 8M62 22l2 8" fill="none" stroke-width="3"/><circle class="a" cx="52" cy="21" r="2.5"/>`,
  zyrafa: () => `<path class="m" d="M38 54l4-30c0-6 4-12 10-12h10l6 6-4 4h-8l-4 32z"/><path class="m" d="M52 12V4M60 12V5" stroke-width="3"/><circle class="a" cx="52" cy="4" r="2.5"/><circle class="a" cx="60" cy="5" r="2.5"/><path class="a" d="M44 30h4v4h-4zM46 40h4v4h-4zM50 22h4v4h-4z"/>`,
  helm: () => `<path class="m" d="M34 52c-2-18 4-30 16-30s18 12 16 30z"/><path class="d" d="M38 38h24v4H38z"/><path class="a" d="M48 22V10h4v12z"/>`,
  zwoj: () => `<path class="m" d="M34 52c0-14 6-24 16-24s16 10 16 24z"/><path class="m" d="M38 30c0-10 6-16 12-16s12 6 12 16z"/><path class="a" d="M40 20q10-8 20 0" fill="none" stroke-width="3"/><circle class="d" cx="50" cy="40" r="3"/>`,
  slon: () => `<path class="m" d="M30 50c-4-14 4-28 20-28s24 14 20 28l-4 2c0-6-2-10-6-12-2 4-4 6-4 10v10h-8v-8c-6-2-10 0-12 6z"/><path class="a" d="M38 42q-4 6 0 10M62 42q4 6 0 10" fill="none" stroke-width="3"/><path class="m" d="M28 30c-6 2-8 10-4 14l8-4zM72 30c6 2 8 10 4 14l-8-4z"/><circle class="d" cx="44" cy="32" r="2"/><circle class="d" cx="56" cy="32" r="2"/>`,
  baran: () => `<ellipse class="m" cx="50" cy="38" rx="12" ry="15"/><path class="a" d="M38 28c-10-6-16 4-12 12 3 6 10 4 10-1-2 2-6 1-6-3 0-5 6-6 8-4zM62 28c10-6 16 4 12 12-3 6-10 4-10-1 2 2 6 1 6-3 0-5-6-6-8-4z"/><circle class="d" cx="45" cy="36" r="2"/><circle class="d" cx="55" cy="36" r="2"/><path class="d" d="M46 48h8" stroke-width="2.5"/>`,
  przylbica: () => `<path class="m" d="M32 54c-2-20 4-36 18-36s20 16 18 36z"/><path class="d" d="M36 32h28v3H36zM36 39h28v3H36z"/><path class="a" d="M50 18c4-8 12-10 18-8-6 2-10 6-12 10z"/>`,
  gwiazda: () => `<path class="a" d="M50 8l6 14 15 1-11 10 4 15-14-8-14 8 4-15-11-10 15-1z"/><circle class="m" cx="50" cy="44" r="9"/><circle class="d" cx="50" cy="44" r="3"/>`,
  kirin: () => `<path class="m" d="M32 54c0-14 4-22 8-28l-6-8 10 2 6-8 4 8c10 4 18 12 18 22l-2 4-8-2-6 4c2 4 2 6 2 6z"/><path class="a" d="M50 12l-2-10 6 9z"/><path class="a" d="M38 26q-6 4-4 12M36 36q-6 4-4 12" fill="none" stroke-width="3"/><circle class="d" cx="53" cy="22" r="2.2"/>`,
  pancernik: () => `<path class="m" d="M26 52c0-18 10-30 24-30s24 12 24 30z"/><path class="a" d="M34 52c0-14 6-24 16-24s16 10 16 24" fill="none" stroke-width="3"/><path class="o" d="M42 52c0-10 3-18 8-18s8 8 8 18M50 22v30" fill="none"/><circle class="d" cx="74" cy="46" r="2"/>`,
  gnu: () => `<path class="m" d="M36 54c0-10 0-20 4-28l10-4 10 4c4 8 4 18 4 28z"/><path class="a" d="M40 26C30 26 22 18 22 10c6 6 12 8 18 8zM60 26c10 0 18-8 18-16-6 6-12 8-18 8z"/><path class="d" d="M44 34h3v3h-3zM53 34h3v3h-3z"/><path class="a" d="M42 40c4 8 12 8 16 0" fill="none" stroke-width="3"/>`,
  bawol: () => `<path class="m" d="M32 54c-2-12 2-24 18-26 16 2 20 14 18 26z"/><path class="a" d="M34 32C20 34 12 24 14 12c4 10 12 12 22 12zM66 32c14 2 22-8 20-20-4 10-12 12-22 12z"/><path class="m" d="M40 28c4-6 16-6 20 0" /><circle class="d" cx="43" cy="38" r="2.5"/><circle class="d" cx="57" cy="38" r="2.5"/><path class="a" d="M44 48h12v4H44z"/>`,
  centaur: () => `<path class="m" d="M40 54V30c0-8 4-12 10-12s10 4 10 12v24z"/><circle class="m" cx="50" cy="14" r="7"/><path class="a" d="M66 8c10 10 10 30 0 40M66 8v40" fill="none" stroke-width="3"/><path class="o" d="M58 28h12" fill="none" stroke-width="2.5"/>`,
  kapelusz: () => `<ellipse class="a" cx="50" cy="34" rx="30" ry="7"/><path class="a" d="M38 34c0-12 4-20 12-20s12 8 12 20z"/><path class="m" d="M38 54c-2-10 2-16 12-16s14 6 12 16z"/><path class="m" d="M34 36c-4 6-6 10-8 16M66 36c4 6 6 10 8 16" fill="none" stroke-width="2.5"/>`,
  kanclerz: () => `<path class="m" d="M34 52c0-14 6-22 16-22s16 8 16 22z"/><path class="a" d="M36 30l-2-12 8 6 8-10 8 10 8-6-2 12z"/><path class="m" d="M60 36h16v16H60z"/><path class="o" d="M63 41h10M63 46h10" fill="none"/>`,
  amazonka: () => `<path class="m" d="M34 54c-2-20 4-34 16-34s18 14 16 34z"/><path class="a" d="M50 20C46 10 52 2 66 2 58 6 56 12 56 20z"/><path class="d" d="M42 34h16v3H42z"/><path class="a" d="M40 54L28 30l2-2 14 24z"/>`,
  smok: () => `<path class="m" d="M30 54c-2-10 0-20 6-28l-4-10 10 6 6-10 4 10c12 2 22 10 24 20l-8 2 2 6-10-2-6 6z"/><path class="a" d="M36 26l-8-6 2 10zM44 18l-4-12 8 8zM54 16l2-12 4 12z"/><circle class="d" cx="60" cy="26" r="2.5"/><path class="a" d="M70 40l10 2-8 4z"/>`,
  pegaz: () => `<path class="m" d="M38 53c0-12 2-20 6-28l-6-6 8-2 6-9 4 6c12 3 20 14 20 24l-1 5-9-3-7 4c3 4 4 6 4 9z"/><path class="a" d="M38 34C26 30 18 18 18 6c6 8 14 10 22 12-6-2-10 2-10 6 4 0 8 2 10 4z"/><circle class="d" cx="56" cy="21" r="2.5"/>`,
  ksiezyc: () => `<path class="m" d="M34 53c0-12 2-20 6-28l-6-6 8-2 6-9 4 6c12 3 20 14 20 24l-1 5-9-3-7 4c3 4 4 6 4 9z"/><path class="a" d="M24 22a12 12 0 1 0 6-16 9 9 0 1 1-6 16z"/><circle class="a" cx="52" cy="21" r="2.5"/>`,
  jednorozec: () => `<path class="m" d="M34 53c0-12 2-20 6-28l-6-6 8-2 6-9 4 6c12 3 20 14 20 24l-1 5-9-3-7 4c3 4 4 6 4 9z"/><path class="a" d="M54 12L66 0l-6 16z"/><circle class="d" cx="52" cy="21" r="2.5"/><path class="a" d="M40 14c-6 10-8 22-6 36" fill="none" stroke-width="3"/>`,
  wiwerna: () => `<path class="m" d="M40 54c0-12 2-22 10-28l8-8 6 4-4 8c-2 6-2 14 0 24z"/><path class="a" d="M48 30C34 20 22 22 14 30c8-2 12 0 14 4 4-4 8-2 10 2 2-2 6-4 10-6zM56 30c14-10 26-8 34 0-8-2-12 0-14 4-4-4-8-2-10 2-2-2-6-4-10-6z"/><circle class="d" cx="60" cy="16" r="2"/>`,
  pioro: () => `<path class="m" d="M36 54c-2-10 2-18 14-18s16 8 14 18z"/><path class="m" d="M34 38c0-8 6-12 16-12s16 4 16 12z"/><path class="a" d="M60 28C66 14 76 6 88 4c-6 6-10 16-18 26z"/>`,
  stozek: () => `<path class="m" d="M38 54c-2-8 2-14 12-14s14 6 12 14z"/><path class="a" d="M24 40L50 16l26 24z"/><circle class="a" cx="50" cy="14" r="3"/>`,
  tarcza: () => `<path class="m" d="M38 54c-2-8 2-14 12-14s14 6 12 14z"/><circle class="m" cx="50" cy="34" r="10"/><path class="a" d="M30 22h28v18c0 8-6 14-14 16-8-2-14-8-14-16z"/><path class="m" d="M44 26v24M34 36h20" fill="none" stroke-width="3"/>`,
  pika: () => `<circle class="m" cx="44" cy="40" r="10"/><path class="m" d="M60 56V14" stroke-width="4"/><path class="a" d="M60 2l7 14H53z"/><path class="a" d="M54 22h12v4H54z"/>`,
  slomkowy: () => `<circle class="m" cx="50" cy="42" r="11"/><path class="a" d="M22 34q28-10 56 0-8 4-28 4t-28-4z"/><path class="a" d="M38 32q0-12 12-12t12 12z"/><path class="d" d="M45 42h2M53 42h2M46 48q4 3 8 0" fill="none" stroke-width="2"/>`,
  srebrny: () => `<path class="m" d="M34 54c-2-18 4-30 16-30s18 12 16 30z"/><path class="a" d="M30 30L50 6l20 24-8-2-12-14-12 14z"/><path class="d" d="M42 38h16v3H42z"/>`,
  zloty: () => `<path class="m" d="M34 54c-2-18 4-30 16-30s18 12 16 30z"/><path class="a" d="M32 28l2-14 8 6 8-12 8 12 8-6 2 14z"/><path class="d" d="M40 38h20v3H40z"/><circle class="a" cx="50" cy="46" r="3"/>`,
  grot: () => `<circle class="m" cx="42" cy="42" r="10"/><path class="m" d="M58 56V16" stroke-width="4"/><path class="a" d="M58 0l9 18-9-4-9 4z"/><path class="a" d="M52 26c4 2 8 2 12 0" fill="none" stroke-width="3"/>`,
  basztka: () => `<path class="m" d="M36 54V30h6v6h5v-6h6v6h5v-6h6v24z"/><path class="a" d="M46 42h8v12h-8z"/><path class="a" d="M50 30V12l12 5-12 5" />`,
  diadem: () => `<circle class="m" cx="50" cy="40" r="12"/><path class="a" d="M36 30l4-10 5 6 5-10 5 10 5-6 4 10z"/><path class="a" d="M36 44c-6 4-8 8-8 10M64 44c6 4 8 8 8 10" fill="none" stroke-width="3"/>`,
  kostur: () => `<circle class="m" cx="44" cy="42" r="10"/><path class="a" d="M26 34q18-8 36 0z"/><path class="m" d="M66 56V10" stroke-width="4"/><circle class="a" cx="66" cy="10" r="5"/>`,
  rykoszet: () => `<circle class="a" cx="50" cy="34" r="14"/><path class="m" d="M20 50L34 20M80 50L66 20" fill="none" stroke-width="4"/><path class="m" d="M30 16l6 2-1 6M70 16l-6 2 1 6" fill="none" stroke-width="3"/><circle class="m" cx="45" cy="29" r="4"/>`,
  orzel: () => `<path class="m" d="M30 54c0-16 6-30 20-34 10-2 18 4 20 10l12 4-12 6c0 6-4 10-8 14z"/><path class="a" d="M70 30l12 4-12 6z"/><circle class="d" cx="62" cy="28" r="2.5"/><path class="a" d="M36 34q8 4 12 14" fill="none" stroke-width="3"/>`,
  mantykora: () => `<circle class="a" cx="46" cy="40" r="15"/><circle class="m" cx="46" cy="40" r="9"/><path class="a" d="M62 40c10-2 14-12 12-22l-6 4 8-14 6 10-6-2c4 12-2 26-14 28z"/><circle class="d" cx="43" cy="38" r="1.8"/><circle class="d" cx="50" cy="38" r="1.8"/>`,
  roza: () => `<path class="a" d="M50 4l6 24 24 6-24 6-6 24-6-24-24-6 24-6z"/><path class="m" d="M50 18l4 12 12 4-12 4-4 12-4-12-12-4 12-4z"/><circle class="d" cx="50" cy="34" r="3"/>`,
  konik: () => `<ellipse class="m" cx="50" cy="40" rx="11" ry="14"/><path class="a" d="M44 28C40 16 30 10 22 10M56 28c4-12 14-18 22-18" fill="none" stroke-width="3"/><circle class="a" cx="44" cy="36" r="4"/><circle class="a" cx="56" cy="36" r="4"/><path class="m" d="M34 50L22 58M66 50l12 8" fill="none" stroke-width="3"/>`,
  kangur: () => `<ellipse class="m" cx="50" cy="40" rx="12" ry="12"/><path class="m" d="M42 32L38 8l10 18zM58 32l4-24-10 18z"/><path class="a" d="M41 14l2 12M59 14l-2 12" fill="none" stroke-width="2.5"/><circle class="d" cx="45" cy="40" r="2"/><circle class="d" cx="55" cy="40" r="2"/><circle class="a" cx="50" cy="47" r="2.5"/>`,
  lufa: () => `<path class="m" d="M26 52l8-18h32l8 18z"/><path class="a" d="M36 30l38-16 4 10-38 14z"/><circle class="d" cx="77" cy="18" r="4"/>`,
  mozdzierz: () => `<path class="m" d="M28 54l6-14h32l6 14z"/><path class="a" d="M38 40l-4-24h32l-4 24z"/><ellipse class="d" cx="50" cy="16" rx="16" ry="4"/>`,
  balista: () => `<path class="m" d="M30 54l6-10h28l6 10z"/><path class="a" d="M16 26q34 24 68 0" fill="none" stroke-width="4"/><path class="m" d="M16 26l34 14 34-14" fill="none" stroke-width="1.5"/><path class="m" d="M50 46V8" stroke-width="4"/><path class="a" d="M50 2l5 9h-10z"/>`,
  szarancza: () => `<ellipse class="m" cx="50" cy="40" rx="10" ry="14"/><path class="a" d="M42 32C24 20 16 30 14 40 22 34 32 34 42 38zM58 32c18-12 26-2 28 8-8-6-18-6-28-2z"/><circle class="d" cx="46" cy="30" r="2.5"/><circle class="d" cx="54" cy="30" r="2.5"/><path class="m" d="M46 26l-6-14M54 26l6-14" fill="none" stroke-width="2"/>`,
  kaptur: () => `<path class="m" d="M30 54c0-24 8-40 20-42 12 2 20 18 20 42z"/><path class="d" d="M38 54c0-14 4-26 12-28 8 2 12 14 12 28z"/><circle class="a" cx="45" cy="38" r="2.5"/><circle class="a" cx="55" cy="38" r="2.5"/><path class="a" d="M70 26l12-8-6 12z"/>`,
  pajak: () => `<ellipse class="m" cx="50" cy="40" rx="11" ry="13"/><circle class="m" cx="50" cy="24" r="7"/><path class="a" d="M40 34L22 22l-6 10M40 40l-22-2-6 10M40 46l-18 6-2 8M60 34l18-12 6 10M60 40l22-2 6 10M60 46l18 6 2 8" fill="none" stroke-width="3"/><circle class="a" cx="47" cy="22" r="2"/><circle class="a" cx="53" cy="22" r="2"/>`,
  lis: () => `<path class="m" d="M30 22l10 8h20l10-8-2 18-18 16-18-16z"/><path class="a" d="M34 26l4 6M66 26l-4 6" fill="none" stroke-width="3"/><path class="d" d="M43 38h3M54 38h3" stroke-width="3"/><path class="a" d="M46 48l4 4 4-4z"/>`,
  ogr: () => `<ellipse class="m" cx="46" cy="38" rx="16" ry="16"/><path class="d" d="M38 34h4M50 34h4" stroke-width="3"/><path class="a" d="M38 46l3-4 3 4M50 46l3-4 3 4" fill="none" stroke-width="2"/><path class="a" d="M64 54L76 12c6 0 8 4 6 10L72 54z"/>`,
  sokol: () => `<circle class="m" cx="40" cy="44" r="10"/><path class="m" d="M30 36q10-8 20 0z"/><path class="a" d="M54 30c0-10 8-18 18-18l6 6-8 2c4 6 2 14-6 18-4-6-8-8-10-8z"/><circle class="d" cx="70" cy="20" r="2"/>`,
  husarz: () => `<path class="m" d="M38 54c-2-18 2-28 12-28s14 10 12 28z"/><path class="a" d="M36 52C22 40 22 20 30 6c0 12 4 22 10 28zM64 52c14-12 14-32 6-46 0 12-4 22-10 28z"/><path class="m" d="M42 26c0-8 4-12 8-12s8 4 8 12z"/><path class="d" d="M48 14V6h4v8z"/>`,
  luk: () => `<circle class="m" cx="40" cy="42" r="10"/><path class="m" d="M30 34q10-8 20 0z"/><path class="a" d="M60 8q22 26 0 52" fill="none" stroke-width="4"/><path class="m" d="M60 8v52" fill="none" stroke-width="1.5"/><path class="a" d="M48 34h30l-4-4M78 34l-4 4" fill="none" stroke-width="2.5"/>`,
  kusza: () => `<circle class="m" cx="40" cy="44" r="10"/><path class="a" d="M52 30h34" stroke-width="5"/><path class="m" d="M60 16q8 14 0 28" fill="none" stroke-width="4"/><path class="a" d="M86 30l-6-4v8z"/>`,
  katapulta: () => `<path class="m" d="M24 54h52l-6-10H30z"/><path class="a" d="M40 44L66 10" stroke-width="5"/><path class="a" d="M60 6q10-4 14 6-4 8-12 6z"/><circle class="m" cx="68" cy="8" r="5"/>`,
  kosa: () => `<path class="m" d="M30 54c0-20 8-34 18-36 10 2 16 14 16 36z"/><path class="d" d="M38 54c0-12 4-22 10-24 6 2 10 10 10 24z"/><path class="a" d="M70 56V8" stroke-width="3"/><path class="a" d="M70 8C56 6 44 12 38 22 48 16 60 14 70 16z"/>`,
  harpun: () => `<circle class="m" cx="40" cy="42" r="10"/><path class="a" d="M52 56L78 8" stroke-width="3"/><path class="a" d="M78 8l-12 2 4 4-6 4 10 2z"/><path class="m" d="M52 56c-6-6-14-4-16 2" fill="none" stroke-width="2"/>`,
  bomba: () => `<circle class="m" cx="48" cy="40" r="15"/><path class="a" d="M58 28l6-6 4 4-6 6z"/><path class="a" d="M66 22c4-6 10-8 14-4" fill="none" stroke-width="3"/><path class="a" d="M80 12l2 4 4-2-2 4 4 2-4 1 1 4-4-2-2 4-1-4-4 1 2-4-4-2 4-1-1-4 4 2z"/><path class="d" d="M40 36a8 8 0 0 1 6-6" fill="none" stroke-width="2"/>`,
  feniks: () => `<path class="a" d="M50 56C34 50 22 36 22 18c6 10 12 14 18 16-4-10-2-20 4-28 0 10 4 18 6 22 2-4 6-12 6-22 6 8 8 18 4 28 6-2 12-6 18-16 0 18-12 32-28 38z"/><path class="m" d="M50 50c-6-4-8-10-6-16 2 2 4 4 6 4 2 0 4-2 6-4 2 6 0 12-6 16z"/>`,
  czaszka: () => `<path class="m" d="M34 40c0-14 8-24 16-24s16 10 16 24c0 6-4 8-6 10v6H40v-6c-2-2-6-4-6-10z"/><circle class="d" cx="43" cy="38" r="5"/><circle class="d" cx="57" cy="38" r="5"/><path class="d" d="M48 46l2-4 2 4z"/><circle class="a" cx="43" cy="38" r="2"/><circle class="a" cx="57" cy="38" r="2"/>`,
  aureola: () => `<ellipse class="a" cx="50" cy="16" rx="16" ry="5" fill="none" stroke-width="4"/><circle class="m" cx="50" cy="34" r="11"/><path class="a" d="M47 44h6v10h-6zM42 47h16v5H42z"/>`,
  sniezynka: () => `<path class="a" d="M50 6v52M26 18l48 28M74 18L26 46" stroke-width="4"/><path class="a" d="M44 12l6 6 6-6M44 52l6-6 6 6M28 26l8-2-2-8M72 38l-8 2 2 8M72 26l-8-2 2-8M28 38l8 2-2 8" fill="none" stroke-width="2.5"/><circle class="m" cx="50" cy="32" r="6"/>`,
  maska: () => `<path class="m" d="M24 26c8-4 18-4 26 2 8-6 18-6 26-2 0 14-6 24-14 24-6 0-10-4-12-8-2 4-6 8-12 8-8 0-14-10-14-24z"/><path class="d" d="M32 32q6-6 12 0-6 4-12 0zM56 32q6-6 12 0-6 4-12 0z"/><path class="a" d="M50 28c4-10 12-16 22-16-6 4-10 10-12 16z"/>`,
  piorun: () => `<circle class="m" cx="44" cy="40" r="12"/><path class="a" d="M66 2L52 30h10L48 58l26-34H62L72 2z"/><path class="d" d="M40 38h2M48 38h2" stroke-width="3"/>`,
  sidla: () => `<circle class="m" cx="50" cy="20" r="9"/><path class="a" d="M38 18q12-10 24 0z"/><path class="m" d="M24 54c4-14 14-20 26-20s22 6 26 20z"/><path class="a" d="M28 50l6-8 4 8 6-8 4 8 4-8 6 8 4-8 6 8" fill="none" stroke-width="3"/>`,
  golem: () => `<path class="m" d="M32 54l-2-30 8-8h24l8 8-2 30z"/><path class="a" d="M38 30h8v6h-8zM54 30h8v6h-8z"/><path class="d" d="M40 44h20M36 22l8 4M64 22l-6 6" fill="none" stroke-width="2.5"/>`,
  asasyn: () => `<path class="m" d="M30 54c0-26 8-42 20-42s20 16 20 42z"/><path class="d" d="M38 54c0-16 4-26 12-26s12 10 12 26z"/><path class="a" d="M42 36h6M52 36h6" stroke-width="3"/><path class="a" d="M72 56L84 24l2 2-8 30z"/>`,
  cien: () => `<path class="m" d="M30 56c-4-10 2-14 0-24-2-12 8-22 20-22s22 10 20 22c-2 10 4 14 0 24-6-6-10 2-14-4-4 6-8-2-12 4-4-6-8 2-14 0z"/><path class="a" d="M38 30q4-4 8 0-4 4-8 0zM54 30q4-4 8 0-4 4-8 0z"/>`,
  paladyn: () => `<path class="m" d="M32 54c-2-22 6-36 18-36s20 14 18 36z"/><path class="a" d="M46 22h8v30h-8zM38 32h24v7H38z"/><path class="d" d="M36 30h4v3h-4zM60 30h4v3h-4z"/>`,
  sztandar: () => `<circle class="m" cx="40" cy="42" r="10"/><path class="m" d="M30 34q10-8 20 0z"/><path class="m" d="M60 56V4" stroke-width="3"/><path class="a" d="M62 6h24l-6 8 6 8H62z"/>`,
  meduza: () => `<circle class="m" cx="50" cy="38" r="12"/><path class="a" d="M40 30C30 26 26 14 32 8c0 6 4 10 8 12M50 26c-2-8 0-16 6-20-2 6-2 12 0 16M60 30c10-4 14-16 8-22 0 6-4 10-8 12M38 40c-10 0-16-8-14-16 2 6 8 8 14 8M62 40c10 0 16-8 14-16-2 6-8 8-14 8" fill="none" stroke-width="3.5"/><circle class="a" cx="45" cy="38" r="2.5"/><circle class="a" cx="55" cy="38" r="2.5"/>`,
  wampir: () => `<path class="a" d="M20 54c4-20 8-34 18-40l4 14 8-4 8 4 4-14c10 6 14 20 18 40z"/><circle class="m" cx="50" cy="36" r="11"/><path class="d" d="M42 26l8 6 8-6" fill="none" stroke-width="2.5"/><path class="a" d="M46 44l1 5 2-5M52 44l1 5 2-5"/>`,
  berserker: () => `<path class="m" d="M34 54c-2-16 4-26 16-26s18 10 16 26z"/><path class="m" d="M36 30c0-10 6-16 14-16s14 6 14 16z"/><path class="a" d="M36 24C26 20 22 8 26 2c2 8 6 12 12 14zM64 24c10-4 14-16 10-22-2 8-6 12-12 14z"/><path class="d" d="M42 38h5M53 38h5" stroke-width="3"/>`,
  lustro: () => `<ellipse class="m" cx="50" cy="32" rx="16" ry="21"/><ellipse class="a" cx="50" cy="32" rx="11" ry="16"/><path class="m" d="M44 24l6-6M44 32l12-12" fill="none" stroke-width="2.5" opacity=".7"/>`,
  kolba: () => `<path class="m" d="M44 10h12v4h-2v12l14 22c2 4 0 8-4 8H36c-4 0-6-4-4-8l14-22V14h-2z"/><path class="a" d="M37 44h26l3 6c1 2 0 4-2 4H36c-2 0-3-2-2-4z"/><circle class="a" cx="56" cy="36" r="2.5"/>`,
  szpieg: () => `<circle class="m" cx="50" cy="40" r="12"/><path class="a" d="M24 32h52l-6-4c-2-10-8-14-20-14s-18 4-20 14z"/><path class="d" d="M38 40h8M54 40h8M46 40h8" fill="none" stroke-width="3"/><circle class="a" cx="42" cy="40" r="4" fill="none"/><circle class="a" cx="58" cy="40" r="4" fill="none"/>`,
  kowadlo: () => `<path class="a" d="M22 24h44c0 6 6 10 14 10-6 4-14 6-22 6l-2 6h6v6H34v-6h6l-2-6c-8 0-16-6-16-16z"/><path class="m" d="M60 14l10-10 4 4-10 10z"/><path class="m" d="M56 10h10v8H56z"/>`,
  poroze: () => `<circle class="m" cx="50" cy="40" r="12"/><path class="a" d="M42 30c-4-10-14-12-18-22 2 8-2 10-6 10 6 4 12 4 16 2-2 4 0 8 4 10M58 30c4-10 14-12 18-22-2 8 2 10 6 10-6 4-12 4-16 2 2 4 0 8-4 10" fill="none" stroke-width="3"/><path class="a" d="M44 48q6 4 12 0" fill="none" stroke-width="2"/>`,
  widmo: () => `<path class="m" d="M30 56V30c0-12 8-20 20-20s20 8 20 20v26l-6-6-6 6-8-6-8 6-6-6z" opacity=".85"/><ellipse class="d" cx="43" cy="30" rx="4" ry="6"/><ellipse class="d" cx="57" cy="30" rx="4" ry="6"/><ellipse class="a" cx="50" cy="44" rx="4" ry="3"/>`,
  zongler: () => `<circle class="m" cx="50" cy="44" r="10"/><circle class="a" cx="30" cy="22" r="6"/><circle class="a" cx="50" cy="12" r="6"/><circle class="a" cx="70" cy="22" r="6"/><path class="m" d="M32 30q18-24 36 0" fill="none" stroke-width="1.5" stroke-dasharray="3 3"/>`,
  skrzydla: () => `<circle class="m" cx="50" cy="42" r="11"/><path class="m" d="M36 36q14-12 28 0z"/><path class="a" d="M36 32C24 32 16 24 14 14c8 6 14 6 20 6-4 4-2 8 2 12zM64 32c12 0 20-8 22-18-8 6-14 6-20 6 4 4 2 8-2 12z"/>`,
  mnich: () => `<path class="m" d="M30 56c0-20 8-34 20-34s20 14 20 34z"/><circle class="m" cx="50" cy="22" r="10"/><path class="a" d="M40 20a10 10 0 0 1 20 0" fill="none" stroke-width="5"/><path class="a" d="M50 32v20M44 40h12" stroke-width="3"/>`,
  lutnia: () => `<circle class="m" cx="40" cy="42" r="10"/><path class="m" d="M30 34q10-8 20 0z"/><ellipse class="a" cx="66" cy="42" rx="10" ry="13"/><path class="a" d="M66 30L72 4l4 2-6 24z"/><circle class="d" cx="66" cy="42" r="3"/><path class="a" d="M30 30l-6-10 10 4z"/>`,
  topor: () => `<path class="m" d="M30 56c0-24 8-40 20-40s20 16 20 40z"/><path class="d" d="M42 34h4v4h-4zM54 34h4v4h-4z"/><path class="m" d="M72 56V8" stroke-width="3"/><path class="a" d="M72 10c10 0 14 6 14 14-6-4-10-4-14-2z"/>`,
  kapelusz_wiedzmy: () => `<path class="a" d="M22 38h56c-6-4-12-4-16-6L54 4 36 30c-6 2-10 4-14 8z"/><circle class="m" cx="50" cy="46" r="10"/><path class="a" d="M54 4c6 0 10 4 12 8" fill="none" stroke-width="3"/><path class="d" d="M45 46h2M53 46h2" stroke-width="3"/>`,
  plomien: () => `<path class="a" d="M50 4c4 12 18 16 18 32 0 12-8 20-18 20s-18-8-18-20c0-10 6-14 8-22 2 6 4 8 6 8 0-6 2-12 4-18z"/><path class="m" d="M50 26c2 6 8 8 8 16 0 6-4 10-8 10s-8-4-8-10c0-6 4-8 8-16z"/>`,
  wielkaTarcza: () => `<path class="a" d="M26 10h48v22c0 14-10 22-24 26-14-4-24-12-24-26z"/><path class="m" d="M34 18h32v14c0 10-8 16-16 18-8-2-16-8-16-18z"/><circle class="a" cx="50" cy="30" r="5"/>`,
  halabarda: () => `<path class="m" d="M36 54c-2-14 2-22 12-22s14 8 12 22z"/><path class="m" d="M36 32c0-8 4-14 12-14s12 6 12 14z"/><path class="a" d="M70 56V4" stroke-width="3"/><path class="a" d="M70 8c8 2 12 8 12 14-6-4-8-4-12-4zM70 2l-4 6h8z"/>`,
  hydra: () => `<path class="m" d="M40 56c0-10 2-18 0-26M50 56c0-14 0-24 0-34M60 56c0-10-2-18 0-26" fill="none" stroke-width="7"/><circle class="m" cx="38" cy="28" r="7"/><circle class="m" cx="50" cy="18" r="7"/><circle class="m" cx="62" cy="28" r="7"/><circle class="a" cx="36" cy="27" r="1.8"/><circle class="a" cx="48" cy="17" r="1.8"/><circle class="a" cx="64" cy="27" r="1.8"/>`,
  chimera: () => `<circle class="m" cx="34" cy="38" r="10"/><circle class="m" cx="50" cy="26" r="10"/><circle class="m" cx="66" cy="38" r="10"/><path class="a" d="M26 30l-4-8 8 4zM46 16l2-10 4 10zM70 30l6-6-2 8z"/><circle class="d" cx="34" cy="38" r="2"/><circle class="d" cx="50" cy="26" r="2"/><circle class="d" cx="66" cy="38" r="2"/>`,
  oblezenie: () => `<path class="m" d="M34 56V14h32v42z"/><path class="a" d="M38 20h24v6H38zM38 32h24v6H38zM38 44h24v6H38z"/><path class="m" d="M30 14h40l-4-8H34z"/><path class="d" d="M24 56L34 20M76 56L66 20" fill="none" stroke-width="2.5"/>`,
  zaba: () => `<ellipse class="m" cx="50" cy="42" rx="20" ry="13"/><circle class="m" cx="40" cy="28" r="7"/><circle class="m" cx="60" cy="28" r="7"/><circle class="a" cx="40" cy="28" r="3"/><circle class="a" cx="60" cy="28" r="3"/><path class="d" d="M38 46q12 6 24 0" fill="none" stroke-width="2.5"/>`,
  bastion2: () => `<path class="m" d="M32 54V26h8v6h6v-6h8v6h6v-6h8v28z"/><path class="a" d="M42 38h16v8H42z"/><path class="d" d="M50 26V14" stroke-width="3"/><circle class="a" cx="50" cy="12" r="4"/>`,
  posagowy: () => `<path class="m" d="M34 54c-2-16 4-24 16-24s18 8 16 24z"/><circle class="m" cx="50" cy="20" r="10"/><path class="a" d="M40 46l10-8 10 8M40 52l10-8 10 8" fill="none" stroke-width="3"/>`,
  gwiazdaRycerz: () => `<path class="m" d="M32 54c-2-22 6-36 18-36s20 14 18 36z"/><path class="d" d="M38 34h24v4H38z"/><path class="a" d="M50 18l3 6 7 1-5 4 1 7-6-3-6 3 1-7-5-4 7-1z"/>`,
};

// id figury → [korpus, motyw, akcent]
export const WYGLAD = {
  krol: ['k', 'krolewska', '#d4a62a'], hetman: ['k', 'tiara', '#c0392b'], wieza: ['t', 'blanki', '#7f8c8d'], goniec: ['k', 'mitra', '#8e44ad'],
  skoczek: ['b', 'kon', '#a0522d'], pionek: ['p', 'kula', '#999'],
  blazen: ['r', 'blazen', '#e84393'], demon: ['r', 'rogi', '#c0392b'], idiota: ['p', 'osla', '#e1b12c'], wielblad: ['b', 'wielblad', '#d4a373'],
  teleporter: ['k', 'portal', '#00b5d8'], kamieniarz: ['r', 'mlot', '#8d8d8d'], zebra: ['b', 'zebra', '#555'], zyrafa: ['b', 'zyrafa', '#e1a03a'],
  giermek: ['p', 'helm', '#7f8c8d'], doradca: ['p', 'zwoj', '#2e86de'], slon: ['b', 'slon', '#95a5a6'], taran: ['b', 'baran', '#b9770e'],
  rycerz: ['k', 'przylbica', '#c0392b'], akrobata: ['r', 'gwiazda', '#f39c12'], kirin: ['b', 'kirin', '#16a085'], pancernik: ['b', 'pancernik', '#a67c52'],
  gnu: ['b', 'gnu', '#6d4c41'], bawol: ['b', 'bawol', '#4e342e'], centaur: ['b', 'centaur', '#27ae60'], kardynal: ['r', 'kapelusz', '#c0392b'],
  kanclerz: ['k', 'kanclerz', '#2c3e50'], amazonka: ['k', 'amazonka', '#e67e22'], smok: ['b', 'smok', '#27ae60'], pegaz: ['b', 'pegaz', '#74b9ff'],
  nocnyJezdziec: ['b', 'ksiezyc', '#6c5ce7'], jednorozec: ['b', 'jednorozec', '#fd79a8'], wiwerna: ['b', 'wiwerna', '#00a86b'],
  zwiadowca: ['p', 'pioro', '#27ae60'], zolnierz: ['p', 'stozek', '#c0392b'], tarczownik: ['p', 'tarcza', '#2980b9'], pikinier: ['p', 'pika', '#7f8c8d'],
  chlop: ['p', 'slomkowy', '#e1b12c'], srebrny: ['p', 'srebrny', '#bdc3c7'], zloty: ['k', 'zloty', '#f1c40f'], wlocznik: ['p', 'grot', '#a04000'],
  bastion: ['t', 'basztka', '#c0392b'], ksiezniczka: ['r', 'diadem', '#ff7eb6'], wedrowiec: ['r', 'kostur', '#8e6e53'], rykoszet: ['k', 'rykoszet', '#e74c3c'],
  gryf: ['b', 'orzel', '#d4a62a'], mantykora: ['b', 'mantykora', '#c0392b'], roza: ['k', 'roza', '#0984e3'], konikPolny: ['b', 'konik', '#2ecc71'],
  kangur: ['b', 'kangur', '#d35400'], armata: ['w', 'lufa', '#34495e'], mozdzierz: ['w', 'mozdzierz', '#2d3436'], balista: ['w', 'balista', '#8e5a2b'],
  szarancza: ['b', 'szarancza', '#9acd32'], odstepca: ['r', 'kaptur', '#636e72'], pajak: ['b', 'pajak', '#8e44ad'], lis: ['b', 'lis', '#e67e22'],
  ogr: ['b', 'ogr', '#6ab04c'], sokolnik: ['r', 'sokol', '#b9770e'], husarz: ['k', 'husarz', '#ecf0f1'], lucznik: ['r', 'luk', '#27ae60'],
  kusznik: ['r', 'kusza', '#7f8c8d'], katapulta: ['w', 'katapulta', '#a0522d'], zniwiarz: ['r', 'kosa', '#7f8c8d'], harpunnik: ['r', 'harpun', '#0097a7'],
  bombardier: ['b', 'bomba', '#e74c3c'], feniks: ['b', 'feniks', '#ff7b00'], nekromanta: ['r', 'czaszka', '#55efc4'], kaplan: ['r', 'aureola', '#f1c40f'],
  magLodu: ['r', 'sniezynka', '#74b9ff'], iluzjonista: ['r', 'maska', '#a29bfe'], szaman: ['r', 'piorun', '#fdcb6e'], mysliwy: ['r', 'sidla', '#6d4c41'],
  golem: ['t', 'golem', '#95a5a6'], asasyn: ['r', 'asasyn', '#d63031'], cien: ['r', 'cien', '#a29bfe'], paladyn: ['k', 'paladyn', '#f1c40f'],
  dowodca: ['k', 'sztandar', '#c0392b'], meduza: ['r', 'meduza', '#2ecc71'], wampir: ['r', 'wampir', '#b71540'], berserker: ['k', 'berserker', '#e17055'],
  lustro: ['k', 'lustro', '#81ecec'], alchemik: ['r', 'kolba', '#00b894'], szpieg: ['r', 'szpieg', '#2d3436'], platnerz: ['t', 'kowadlo', '#636e72'],
  druid: ['r', 'poroze', '#6ab04c'], widmo: ['r', 'widmo', '#81ecec'], zongler: ['r', 'zongler', '#e84393'], poslaniec: ['p', 'skrzydla', '#00cec9'],
  mnich: ['r', 'mnich', '#a0522d'], bard: ['r', 'lutnia', '#e17055'], kat: ['r', 'topor', '#2d3436'], wiedzma: ['r', 'kapelusz_wiedzmy', '#6c5ce7'],
  piromanta: ['r', 'plomien', '#ff4500'], straznik: ['t', 'wielkaTarcza', '#2980b9'], gwardzista: ['k', 'halabarda', '#c0392b'], hydra: ['b', 'hydra', '#00b894'],
  topornik: ['k', 'gwiazdaRycerz', '#e67e22'], chimera: ['b', 'chimera', '#e056fd'], most: ['t', 'oblezenie', '#a0522d'], zaba: ['p', 'zaba', '#2ecc71'],
};
// Topornik dostaje swój topór zamiast gwiazdy – motyw „topor” jest już dla Kata, więc topornik ma rycerza z gwiazdą i toporem-akcentem
WYGLAD.topornik = ['k', 'topornik', '#e67e22'];
H.topornik = () => `<path class="m" d="M34 54c-2-18 4-28 16-28s18 10 16 28z"/><path class="m" d="M38 28c0-8 6-12 12-12s12 4 12 12z"/><path class="d" d="M42 34h16v3H42z"/><path class="a" d="M24 56L34 10" stroke-width="3"/><path class="a" d="M30 14c-10-2-16 4-16 12 6-4 10-4 14-2zM32 16c10 0 14 6 12 14-4-4-8-6-12-6z"/>`;

// zamiana klas na atrybuty (style w osadzonym SVG byłyby globalne dla całej strony)
function koloruj(src, acc, k) {
  return src.replace(/<(\w+)([^>]*?)(\/?)>/g, (all, tag, attrs, sl) => {
    const brak = /fill="none"/.test(attrs);
    attrs = attrs.replace(/class="(\w+)"/, (m, c) => {
      if (c === 'a') return brak ? `stroke="${acc}"` : `fill="${acc}"`;
      if (c === 'd') return brak ? `stroke="${k.K}"` : `fill="${k.K}"`;
      if (c === 'o') return `stroke="${k.O}"`;
      if (c === 'tx') return `fill="${k.K}" stroke="none" font-weight="700" font-family="Georgia,serif"`;
      return '';
    });
    return '<' + tag + attrs + sl + '>';
  });
}

const CACHE = new Map();
export function svgFigury(t, c, extra = '') {
  const key = t + c + extra;
  if (CACHE.has(key)) return CACHE.get(key);
  const [body, head, acc] = WYGLAD[t] || ['p', 'kula', '#999'];
  const k = KOL[c];
  const grad = `g${c}`;
  const svg = `<svg viewBox="0 0 100 100" class="fig-svg" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="${grad}${t}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${k.M}"/><stop offset="1" stop-color="${k.M2}"/></linearGradient></defs>
<g stroke="${k.O}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" fill="url(#${grad}${t})" style="--a:${acc};--d:${k.K}">
${koloruj(BODY[body]() + H[head](), acc, k)}${extra}
</g></svg>`;
  CACHE.set(key, svg);
  return svg;
}

export function kolorAkcentu(t) {
  return (WYGLAD[t] || [0, 0, '#999'])[2];
}
