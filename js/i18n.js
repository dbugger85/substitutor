// English and Norwegian (bokmål). The English text is the key, so the code
// stays readable: tr('Add player') gives "Ny spiller" in Norwegian.
// {name}-style gaps are filled from the second argument.
//
// The language comes from "?lang=no" / "?lang=en" in the address (one address
// per language, for Google), then the coach's choice (the round flag in the top
// bar), then the phone's language. Changing it reloads the page.

const KEY = 'substitutor.lang';

export const NO = {
  // Head and the first screen
  'Substitutor – fair substitutions in kids’ sports': 'Substitutor – rettferdige bytter i barneidrett',
  'Free app for coaches: a countdown to the next substitution, who goes off and who comes on, positions and a field view, so every kid gets fair playing time. Football, bandy, handball, ice hockey, floorball and futsal. Works offline on any phone.':
    'Gratis app for trenere: nedtelling til neste bytte, hvem som skal ut og inn, posisjoner og banevisning, så alle barna får rettferdig spilletid. Fotball, bandy, håndball, ishockey, innebandy og futsal. Virker uten nett på alle mobiler.',
  'Fair playing time for every player': 'Rettferdig spilletid for alle spillerne',
  'Substitutor keeps track of playing time in kids’ matches and tells you who goes off and who comes on, so every player gets fair time on the field. For football, bandy, handball, ice hockey, floorball and futsal. Free, no sign-up, and it works without signal.':
    'Substitutor holder styr på spilletiden i barnekamper og sier fra hvem som skal ut og inn, så alle får like mye tid på banen. For fotball, bandy, håndball, ishockey, innebandy og futsal. Gratis, uten innlogging, og virker uten dekning.',
  Language: 'Språk',
  'Open source – help make it better on GitHub': 'Åpen kildekode – bidra på GitHub',
  'Language: {lang}. Tap for {other}.': 'Språk: {lang}. Trykk for {other}.',
  English: 'English',
  Norsk: 'Norsk',

  // Team
  Players: 'Spillere',
  'Player name': 'Spillernavn',
  Add: 'Legg til',
  'Add the players in your team.': 'Legg til spillerne på laget.',
  'Set up match': 'Sett opp kamp',
  'Share team': 'Del laget',
  'Paste a shared link': 'Lim inn en delt lenke',
  'Install the app': 'Installer appen',
  'Quick to open, works without signal.': 'Rask å åpne, virker uten dekning.',
  Install: 'Installer',
  'Not now': 'Ikke nå',
  'Remove {name}': 'Fjern {name}',
  'Rename player': 'Endre navn',
  Save: 'Lagre',
  'Rename {name}': 'Endre navn på {name}',

  // Setup
  'Match setup': 'Kampoppsett',
  'Players on the field (including goalkeeper)': 'Spillere på banen (med målvakt)',
  Goalkeeper: 'Målvakt',
  'Starting players': 'Startspillere',
  Positions: 'Posisjoner',
  'Give players positions': 'Gi spillerne posisjoner',
  'Field view': 'Banevisning',
  'Rotate positions': 'Bytt posisjoner',
  'Not started yet': 'Ikke startet ennå',
  'Swap automatically': 'Bytt automatisk',
  'When it’s time, after a short countdown': 'Når det er tid, etter en kort nedtelling',
  'Seconds before it swaps': 'Sekunder før den bytter',
  'Glove mode': 'Hanskemodus',
  'Big buttons, tap anywhere to confirm': 'Store knapper, trykk hvor som helst for å bekrefte',
  'Swapping automatically in {n} s': 'Bytter automatisk om {n} s',
  'Tap anywhere to confirm': 'Trykk hvor som helst for å bekrefte',
  'Finish match setup': 'Fullfør kampoppsett',
  'Move the bench to the other side': 'Flytt benken til den andre siden',
  'Keyboard shortcuts': 'Hurtigtaster',
  Space: 'Mellomrom',
  'Start, pause and resume': 'Start, stopp og fortsett',
  'Half time, then start the next half': 'Pause, så start neste omgang',
  'Done in the substitution popup': 'Ferdig i bytte-vinduet',
  'Skip the substitution': 'Hopp over byttet',
  'Swapped automatically: {list}': 'Byttet automatisk: {list}',
  '{on} in for {off}': '{on} inn for {off}',
  'Start': 'Start',
  'Those who stay on swap spots': 'De som blir på, bytter plass',
  'New positions: {list}': 'Nye posisjoner: {list}',
  'Swipe left': 'Sveip til venstre',
  'Swipe left to see it': 'Sveip til venstre for å se den',
  'Minutes between substitutions': 'Minutter mellom bytter',
  'Minutes between subs': 'Minutter mellom bytter',
  'Players per substitution': 'Spillere per bytte',
  Back: 'Tilbake',
  'Start match': 'Start kampen',
  'Enter how many players are on the field.': 'Skriv hvor mange spillere som er på banen.',
  'You only have {n} players in the team.': 'Du har bare {n} spillere på laget.',
  'Choose a goalkeeper.': 'Velg en målvakt.',
  'Pick {n} starting players besides the goalkeeper.': 'Velg {n} startspillere i tillegg til målvakten.',
  'Enter the minutes between substitutions.': 'Skriv minutter mellom byttene.',
  'Players per substitution must be between 1 and {n}.': 'Spillere per bytte må være mellom 1 og {n}.',
  '({n} of {total})': '({n} av {total})',
  '✓ Suggested: the players who played least last match start.': '✓ Forslag: de som spilte minst forrige kamp, starter.',
  'Suggest starters from last match': 'Foreslå startspillere fra forrige kamp',
  'Position {n}': 'Posisjon {n}',
  'position {n}': 'posisjon {n}',
  'Name of position {n}': 'Navn på posisjon {n}',
  'Who plays {pos}?': 'Hvem spiller {pos}?',
  Sport: 'Idrett',
  Colour: 'Farge',

  // Match
  'Match settings': 'Kampinnstillinger',
  'Show the list': 'Vis listen',
  'Show the field': 'Vis banen',
  'Restart the countdown': 'Start nedtellingen på nytt',
  'Next substitution': 'Neste bytte',
  'Match time': 'Kamptid',
  PAUSED: 'STOPPET',
  Pause: 'Stopp',
  Resume: 'Fortsett',
  Swap: 'Bytt',
  'Swap now': 'Bytt nå',
  'Add player': 'Ny spiller',
  'On the field': 'På banen',
  Bench: 'Benken',
  'Out of the match': 'Ute av kampen',
  'Minutes show total time played, and in small grey, time since they last came on.':
    'Minuttene viser total spilletid, og med liten grå skrift tiden siden de sist kom inn.',
  'Grey tags on the bench show where they last played.': 'Grå merker på benken viser hvor de spilte sist.',
  'Tap a player for more options.': 'Trykk på en spiller for flere valg.',
  'End match': 'Avslutt kampen',
  'Move to another phone': 'Flytt til en annen mobil',
  'Tip: press and hold a position to move it.': 'Tips: hold inne en posisjon for å flytte den.',
  'Drag the positions where you want them, then tap Done.': 'Dra posisjonene dit du vil ha dem, og trykk Ferdig.',
  Done: 'Ferdig',
  GK: 'MV',
  'Last played': 'Spilte sist',
  'No goalkeeper. Tap a player and choose "Make goalkeeper".': 'Ingen målvakt. Trykk på en spiller og velg «Gjør til målvakt».',
  'Only {n} of {total} players on the field.': 'Bare {n} av {total} spillere på banen.',
  'Substitution time, but nobody is on the bench.': 'Tid for bytte, men ingen sitter på benken.',
  'Countdown restarted: next substitution in {time}.': 'Nedtellingen startet på nytt: neste bytte om {time}.',
  'Nobody on the bench to swap with.': 'Ingen på benken å bytte med.',
  Name: 'Navn',
  '{name} is on the bench and will come on at the next substitution.': '{name} sitter på benken og kommer inn ved neste bytte.',
  'End the match?': 'Avslutte kampen?',
  'The minutes are saved for next match’s starters.': 'Minuttene lagres, så neste kamps startspillere kan foreslås.',
  'From the next substitution.': 'Gjelder fra neste bytte.',
  'Press ↻ to start it now.': 'Trykk ↻ for å starte den nå.',

  // Player options
  'Substitute now': 'Bytt ut nå',
  'Injured – take off': 'Skadet – ta ut',
  'Change position with…': 'Bytt posisjon med…',
  'Who swaps positions with {name}?': 'Hvem bytter posisjon med {name}?',
  'Swap with…': 'Bytt med…',
  'Tap who {name} swaps with.': 'Trykk på den {name} skal bytte med.',
  'Make goalkeeper': 'Gjør til målvakt',
  'Put on the field': 'Sett inn på banen',
  'Bring on now': 'Sett inn nå',
  'Remove from match': 'Fjern fra kampen',
  'Back to bench': 'Tilbake til benken',
  Rename: 'Endre navn',
  Cancel: 'Avbryt',
  OK: 'OK',

  // Swap popup
  Substitution: 'Bytte',
  'Substitution time!': 'Tid for bytte!',
  'Injury – swap player': 'Skade – bytt spiller',
  'Swap players': 'Bytt spillere',

  // Score and cards
  Score: 'Resultat',
  'Keep the score': 'Før resultatet',
  'Our team': 'Vårt lag',
  Opponent: 'Motstander',
  Cards: 'Kort',
  'Yellow and red': 'Gule og røde',
  'Show the score': 'Vis resultatet',
  Field: 'Bane',
  Us: 'Oss',
  Them: 'Motstander',
  '+ Goal': '+ Mål',
  'Yellow card': 'Gult kort',
  'Red card': 'Rødt kort',
  'Match events': 'Hendelser',
  'Goals and cards show up here, with the match time. Tap one to change it.': 'Mål og kort vises her, med kamptiden. Trykk på et for å endre det.',
  '1 goal': '1 mål',
  '{n} goals': '{n} mål',
  'Own goal by {team}': 'Selvmål av {team}',
  '{team}, scorer not known': '{team}, ukjent målscorer',
  '{name} (second yellow)': '{name} (andre gule)',
  'Change scorer': 'Endre målscorer',
  Delete: 'Slett',
  'Don’t know': 'Vet ikke',
  'Who scored?': 'Hvem scoret?',
  'Goal! {score}': 'Mål! {score}',
  'Goal for {team}: {score}. Tap it in the list to change it.': 'Mål for {team}: {score}. Trykk på det i listen for å endre det.',
  'Red card for…': 'Rødt kort til…',
  'Yellow card for…': 'Gult kort til…',
  'Yellow card for {name}.': 'Gult kort til {name}.',
  '{name} is sent off': '{name} er utvist',
  '{name} is sent off.': '{name} er utvist.',
  'Bring on someone from the bench, or play one short?': 'Sette inn en fra benken, eller spille med en mindre?',
  'Bring on': 'Sett inn',
  'Play one short': 'Spill med en mindre',
  'Who comes on for {name}?': 'Hvem kommer inn for {name}?',
  'own goal': 'selvmål',
  'not known': 'ukjent',
  'Goals: {list}': 'Mål: {list}',

  // The next substitution, half time and correcting the match time
  Next: 'Neste',
  'Show who swaps next': 'Vis hvem som bytter neste gang',
  'Coloured pairs on the list and the field': 'Fargede par på listen og banen',
  Change: 'Endre',
  'Use the app’s suggestion': 'Bruk appens forslag',
  'The next swaps are the app’s suggestion again.': 'Neste bytte er appens forslag igjen.',
  'Half time': 'Pause',
  '2nd half': '2. omgang',
  'Period {n}': 'Periode {n}',
  'Start 2nd half': 'Start 2. omgang',
  'Start period {n}': 'Start periode {n}',
  'Swaps for the 2nd half': 'Bytter til 2. omgang',
  'Swaps for period {n}': 'Bytter til periode {n}',
  'Adjust the clock': 'Juster klokka',
  'Next substitution in': 'Neste bytte om',
  'Or type it (530 = 5:30)': 'Eller skriv den (530 = 5:30)',
  'Players’ minutes move with it.': 'Spillernes minutter følger med.',
  'Can’t go back before {time}, when players last came on or off.': 'Kan ikke gå tilbake før {time}, da noen sist byttet.',
  'Match time {time}, next substitution in {left}.': 'Kamptid {time}, neste bytte om {left}.',
  'Change a player by tapping their name.': 'Trykk på et navn for å velge en annen spiller.',
  '+ Add another swap': '+ Legg til et bytte til',
  Skip: 'Hopp over',
  'Choose…': 'Velg…',
  'Who comes off?': 'Hvem skal ut?',
  'Who comes on?': 'Hvem skal inn?',
  OFF: 'UT',
  ON: 'INN',
  'Remove this swap': 'Fjern dette byttet',
  'No swaps.': 'Ingen bytter.',
  'Each player can only be picked once.': 'Hver spiller kan bare velges én gang.',

  // Summary
  'Match over': 'Kampen er over',
  'Minutes played:': 'Spilte minutter:',
  'Next match, the players who played least will be suggested to start. The match is saved in Past matches': 'Neste kamp blir de som spilte minst, foreslått som startspillere. Kampen er lagret under Tidligere kamper',
  Close: 'Lukk',

  // Past matches
  'Past matches': 'Tidligere kamper',
  'No matches yet. Every match you end is saved here': 'Ingen kamper ennå. Hver kamp du avslutter, lagres her',
  'Against {name}': 'Mot {name}',
  Match: 'Kamp',
  'Fix the end time': 'Rett sluttiden',
  'Delete match': 'Slett kampen',
  'The clock said {length}. When did the match really end? Those on the field at the end lose the extra time (530 = 5:30)': 'Klokka viste {length}. Når sluttet kampen egentlig? De som var på banen til slutt, mister den ekstra tiden (530 = 5:30)',
  'Type a time like 50:00 or 5000': 'Skriv en tid som 50:00 eller 5000',
  'Set to {time}: not before the last substitution or goal': 'Satt til {time}: ikke før siste bytte eller mål',
  'Delete this match?': 'Slette denne kampen?',
  'Match deleted': 'Kampen er slettet',
  'Match setup loaded. Check it, then tap Finish match setup': 'Kampoppsettet er lastet inn. Sjekk det, og trykk på Fullfør kampoppsett',

  // Own swaps restart the countdown (owner's wish 2026-12-12)
  'Own swaps restart the countdown': 'Egne bytter starter nedtellingen på nytt',
  'Swap now, or a swap you make on a player': 'Bytt nå, eller et bytte du gjør på en spiller',

  // Moving to another phone
  'Link copied. Send it to the other phone and open it there.': 'Lenken er kopiert. Send den til den andre mobilen og åpne den der.',
  'Copy this link': 'Kopier denne lenken',
  'Send it to the other phone and open it there.': 'Send den til den andre mobilen og åpne den der.',
  Link: 'Lenke',
  'Copy the link from the other phone and paste it here.': 'Kopier lenken fra den andre mobilen og lim den inn her.',
  'Paste the link here': 'Lim inn lenken her',
  Load: 'Hent',
  'That link doesn’t work. Ask for a new one.': 'Den lenken virker ikke. Be om en ny.',
  'Load the shared team?': 'Hente det delte laget?',
  'This phone’s team and match are replaced by the shared ones. The match carries on from where the other phone is.':
    'Laget og kampen på denne mobilen byttes ut med de delte. Kampen fortsetter der den andre mobilen er.',
  'This phone’s team and match are replaced by the shared team and setup.': 'Laget og kampen på denne mobilen byttes ut med det delte laget og oppsettet.',
  'Match loaded. Carry on from here.': 'Kampen er hentet. Fortsett herfra.',
  'Team loaded.': 'Laget er hentet.',

  // Theme, install
  Auto: 'Auto',
  Light: 'Lys',
  Dark: 'Mørk',
  'Theme: {theme}. Tap to change.': 'Tema: {theme}. Trykk for å bytte.',
  'Install on iPhone': 'Installer på iPhone',
  'Tap the <strong>Share</strong> button <span class="share-icon" aria-hidden="true"></span> in Safari’s toolbar.':
    'Trykk på <strong>Del</strong>-knappen <span class="share-icon" aria-hidden="true"></span> i verktøylinjen i Safari.',
  'Scroll down and tap <strong>Add to Home Screen</strong>.': 'Bla ned og trykk på <strong>Legg til på Hjem-skjerm</strong>.',
  'Tap <strong>Add</strong>. Substitutor is now on your home screen.': 'Trykk på <strong>Legg til</strong>. Nå ligger Substitutor på Hjem-skjermen.',
  'Got it': 'Skjønner',

  // Field view sports and colours (js/pitch.js)
  Football: 'Fotball',
  Bandy: 'Bandy',
  Handball: 'Håndball',
  'Ice hockey': 'Ishockey',
  Floorball: 'Innebandy',
  Futsal: 'Futsal',
  Green: 'Grønn',
  Blue: 'Blå',
  Ice: 'Is',
  Wood: 'Tre',
  Red: 'Rød',
  Purple: 'Lilla',
  Grey: 'Grå',
};

export const LANGS = { en: 'English', no: 'Norsk' };

// Round flags for the language button: drawn, not emoji, so they look the same
// on every phone. The flag's own colours (fixed, not theme colours); the button crops them to a circle.
export const FLAGS = {
  en: `<svg viewBox="15 0 30 30" aria-hidden="true"><path d="M0 0h60v30H0z" fill="#012169"/>
    <path d="M0 0l60 30M60 0L0 30" stroke="#fff" stroke-width="6"/>
    <path d="M0 0l60 30M60 0L0 30" stroke="#c8102e" stroke-width="2"/>
    <path d="M30 0v30M0 15h60" stroke="#fff" stroke-width="10"/>
    <path d="M30 0v30M0 15h60" stroke="#c8102e" stroke-width="6"/></svg>`,
  no: `<svg viewBox="2 0 16 16" aria-hidden="true"><path d="M0 0h22v16H0z" fill="#ba0c2f"/>
    <path d="M6 0h4v16H6zM0 6h22v4H0z" fill="#fff"/>
    <path d="M7 0h2v16H7zM0 7h22v2H0z" fill="#00205b"/></svg>`,
};

function pick() {
  try {
    const asked = new URLSearchParams(location.search).get('lang');
    if (LANGS[asked]) {
      localStorage.setItem(KEY, asked);
      return asked;
    }
    const saved = localStorage.getItem(KEY);
    if (LANGS[saved]) return saved;
  } catch {}
  const phone = (navigator.languages ?? [navigator.language]).find((l) => /^(en|nb|nn|no)\b/i.test(l ?? ''));
  return /^(nb|nn|no)/i.test(phone ?? '') ? 'no' : 'en';
}

export const lang = typeof location === 'undefined' ? 'en' : pick();

export function tr(text, vars) {
  const s = (lang === 'no' && NO[text]) || text;
  return vars ? s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '') : s;
}

// Suggested position names (js/pitch.js) in Norwegian. Kept apart from NO, as "Back" is "Tilbake" there, and some
// sports say it their own way (handball's pivot is "Strek"). trPos(name, sport) gives the name in the chosen language.
export const POS_NO = {
  Midfield: 'Midtbane', Back: 'Back', Forward: 'Spiss', Striker: 'Spiss',
  'Left back': 'Venstre back', 'Right back': 'Høyre back', 'Centre back': 'Midtstopper',
  'Left centre back': 'Venstre midtstopper', 'Right centre back': 'Høyre midtstopper',
  'Left midfield': 'Venstre midtbane', 'Centre midfield': 'Sentral midtbane', 'Right midfield': 'Høyre midtbane',
  'Left forward': 'Venstre spiss', 'Right forward': 'Høyre spiss', 'Left wing': 'Venstre kant', 'Right wing': 'Høyre kant',
  Pivot: 'Pivot', Defence: 'Back', 'Left defence': 'Venstre back', 'Right defence': 'Høyre back', Centre: 'Senter',
};
export const POS_NO_SPORT = {
  handball: { 'Centre back': 'Midtback', Pivot: 'Strek' },
  icehockey: { 'Left wing': 'Venstre wing', 'Right wing': 'Høyre wing' },
};
export const trPos = (name, sport) => (lang === 'no' ? POS_NO_SPORT[sport]?.[name] ?? POS_NO[name] ?? name : name);

// The default position names are stored in English ("Position 2"), and shown in the chosen language.
export const posLabel = (name) => {
  if (name === 'GK') return tr('GK');
  const n = /^Position (\d+)$/.exec(name ?? '')?.[1];
  return n ? tr('Position {n}', { n }) : name;
};

// Switch language: save it and reload on that language's own address.
export function setLang(code) {
  try {
    localStorage.setItem(KEY, code);
  } catch {}
  const url = new URL(location.href);
  url.searchParams.set('lang', code);
  location.replace(url);
}

// Translates the page's own text: elements marked data-t (their text),
// data-t-html (their HTML, for a few with bold words), data-t-placeholder and data-t-label.
export function translatePage() {
  document.documentElement.lang = lang === 'no' ? 'nb' : 'en';
  if (lang === 'en') return;
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = tr(e.textContent.trim());
  for (const e of document.querySelectorAll('[data-t-html]')) e.innerHTML = tr(e.innerHTML.trim());
  for (const e of document.querySelectorAll('[data-t-placeholder]')) e.placeholder = tr(e.placeholder);
  for (const e of document.querySelectorAll('[data-t-label]')) e.setAttribute('aria-label', tr(e.getAttribute('aria-label')));
  document.title = tr(document.title);
  const desc = document.querySelector('meta[name="description"]');
  desc.content = tr(desc.content);
  for (const m of document.querySelectorAll('meta[property="og:title"], meta[property="og:description"]')) m.content = tr(m.content);
  document.querySelector('meta[property="og:locale"]').content = 'nb_NO';
  document.querySelector('link[rel="canonical"]').href = 'https://substitutor.no/?lang=no';
}
