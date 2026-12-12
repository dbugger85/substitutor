// Screens, buttons and popups. The match rules live in match.js.

import { loadTeam, withDefaults, saveTeam, loadMatch, saveMatch, clearMatch, loadTheme, saveTheme, loadInstallHidden, saveInstallHidden, loadKeyboardSeen, saveKeyboardSeen, loadBenchLeft, saveBenchLeft, loadHistory, saveHistory } from './storage.js';
import * as M from './match.js';
import { makeLink, readLink, hasShare } from './share.js';
import { SPORTS, COLORS, sportOf, colorOf, defaultPositions, positionSuggestions, isDefaultLineup } from './pitch.js';
import { lang, LANGS, FLAGS, tr, trPos, posLabel, setLang, translatePage } from './i18n.js';
import { unlockAudio, startAlarm, stopAlarm, keepScreenOn, releaseScreen } from './alerts.js';

const $ = (id) => document.getElementById(id);

let team = loadTeam();
let match = loadMatch();
let swap = null; // open swap popup: { mode: 'scheduled' | 'adhoc', rows: [{ offId, onId }], injuredId }

// ---------- helpers ----------

function el(tag, props = {}, children = []) {
  const e = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) e.addEventListener(key.slice(2), value);
    else if (key === 'class') e.className = value;
    else if (value === true) e.setAttribute(key, '');
    else if (value !== false && value != null) e.setAttribute(key, value);
  }
  e.append(...[].concat(children));
  return e;
}

// Our own popup instead of the browser's confirm() and prompt(). Resolves to true (or the typed text) for OK, or null.
// `value` fills the text box in advance.
function ask({ title, text = '', input = '', value = '', ok = tr('OK'), cancel = tr('Cancel'), danger = false }) {
  const dlg = $('ask-dialog');
  const field = $('ask-input');
  $('ask-title').textContent = title;
  $('ask-text').textContent = text;
  $('ask-text').hidden = !text;
  field.hidden = !input;
  field.placeholder = input;
  field.value = value;
  $('ask-ok').textContent = ok;
  $('ask-cancel').textContent = cancel;
  $('ask-ok').className = danger ? 'primary grow danger-fill' : 'primary grow';
  return new Promise((resolve) => {
    $('ask-form').onsubmit = (e) => {
      e.preventDefault();
      if (input && !field.value.trim()) return field.focus();
      dlg.onclose = null;
      dlg.close();
      resolve(input ? field.value : true);
    };
    $('ask-cancel').onclick = () => dlg.close();
    dlg.onclose = () => resolve(null);
    dlg.showModal();
    if (input) value ? field.select() : field.focus();
  });
}

function fmt(ms, round = Math.floor) {
  const s = Math.max(0, round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function show(name) {
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== `screen-${name}`;
  window.scrollTo(0, 0);
  $('settings-btn').hidden = name !== 'match';
  sideBySide();
  $('match-pages').scrollLeft = 0; // the match screen opens on the list
  $('match-pages').style.height = '';
  setArranging(false);
  setPicking(null);
}

function toast(message) {
  const t = $('toast');
  t.textContent = message;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.hidden = true), 4000);
}

const player = (id) => match.players.find((p) => p.id === id);
const now = () => M.elapsed(match);

// ---------- screen 1: team ----------

function renderTeam() {
  $('team-list').replaceChildren(
    ...team.players.map((p) =>
      el('li', {}, [
        el('button', { type: 'button', class: 'rename', 'aria-label': tr('Rename {name}', { name: p.name }), onclick: () => renamePlayer(p.id) }, p.name),
        el('button', {
          type: 'button',
          class: 'icon',
          'aria-label': tr('Remove {name}', { name: p.name }),
          onclick: () => {
            team.players = team.players.filter((x) => x.id !== p.id);
            saveTeam(team);
            renderTeam();
          },
        }, '✕'),
      ]),
    ),
  );
  $('team-empty').hidden = team.players.length > 0;
  $('to-setup').disabled = team.players.length < 2;
  $('to-history').hidden = !loadHistory().length;
  $('share-team').hidden = !team.players.length;
}

// Fix a misspelt name: in the team list and, during a match, in the player options.
async function renamePlayer(id) {
  const p = team.players.find((x) => x.id === id) ?? player(id);
  const name = (await ask({ title: tr('Rename player'), input: tr('Player name'), value: p.name, ok: tr('Save') }))?.trim();
  if (!name || name === p.name) return;
  for (const x of [...team.players, ...(match?.players ?? [])]) if (x.id === id) x.name = name;
  saveTeam(team);
  if (match) {
    saveMatch(match);
    renderMatch();
  } else {
    renderTeam();
  }
}

$('add-player-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = $('new-player-name');
  const name = input.value.trim();
  if (!name) return;
  team.players.push({ id: M.newId(), name });
  saveTeam(team);
  input.value = '';
  input.focus();
  renderTeam();
});

$('to-setup').addEventListener('click', () => {
  renderSetup();
  show('setup');
});

// ---------- screen 2: match setup ----------

function setupError() {
  const s = team.settings;
  const n = team.players.length;
  const fs = s.fieldSize;
  if (!Number.isInteger(fs) || fs < 2) return tr('Enter how many players are on the field.');
  if (fs > n) return tr('You only have {n} players in the team.', { n });
  if (!s.gkId) return tr('Choose a goalkeeper.');
  if (s.starterIds.length !== fs - 1) return tr('Pick {n} starting players besides the goalkeeper.', { n: fs - 1 });
  if (!(s.intervalMin > 0)) return tr('Enter the minutes between substitutions.');
  const maxSub = Math.min(fs - 1, n - fs);
  if (maxSub > 0 && !(Number.isInteger(s.perSub) && s.perSub >= 1 && s.perSub <= maxSub)) {
    return tr('Players per substitution must be between 1 and {n}.', { n: maxSub });
  }
  return '';
}

// Lists of names go two to a row only while every name is short, so long names stay on one line.
const allShort = (names) => names.every((n) => (n ?? '').trim().length <= 12);

function renderSetup() {
  const s = team.settings;
  const ids = new Set(team.players.map((p) => p.id));
  if (!ids.has(s.gkId)) s.gkId = null;
  s.starterIds = s.starterIds.filter((id) => ids.has(id) && id !== s.gkId);
  // A small squad: fewer players on the field than the default five, so everyone plays.
  if (team.players.length >= 2 && s.fieldSize > team.players.length) s.fieldSize = team.players.length;
  // An emptied box was saved as nothing; without a bench the box can't be fixed, and a late player would never come on
  if (!(Number.isInteger(s.perSub) && s.perSub >= 1)) s.perSub = 1;

  $('field-size').value = s.fieldSize ?? '';
  $('interval').value = s.intervalMin ?? '';
  $('per-sub').value = s.perSub ?? '';
  $('show-next').checked = s.showNext;
  $('restart-on-swap').checked = s.restartOnSwap;
  renderColdOptions();
  renderScoreOptions();

  $('gk-list').classList.toggle('two-col', allShort(team.players.map((p) => p.name)));
  $('starter-list').classList.toggle('two-col', allShort(team.players.map((p) => p.name)));
  $('gk-list').replaceChildren(
    ...team.players.map((p) =>
      el('label', {}, [
        el('input', {
          type: 'radio',
          name: 'gk',
          checked: p.id === s.gkId,
          onchange: () => {
            s.gkId = p.id;
            renderSetup();
          },
        }),
        p.name,
      ]),
    ),
  );
  renderStarters();
}

function renderStarters() {
  const s = team.settings;
  const needed = Math.max(0, (s.fieldSize || 0) - 1);
  if (s.autoStarters && team.lastMinutes) {
    s.starterIds = M.suggestStarters(team.players, team.lastMinutes, s.gkId, needed);
  }
  const full = s.starterIds.length >= needed;
  $('starter-list').replaceChildren(
    ...team.players
      .filter((p) => p.id !== s.gkId)
      .map((p) => {
        const checked = s.starterIds.includes(p.id);
        return el('label', { class: !checked && full ? 'disabled' : '' }, [
          el('input', {
            type: 'checkbox',
            checked,
            disabled: !checked && full,
            onchange: (e) => {
              s.autoStarters = false;
              s.starterIds = e.target.checked
                ? [...s.starterIds, p.id]
                : s.starterIds.filter((id) => id !== p.id);
              renderStarters();
            },
          }),
          p.name,
        ]);
      }),
  );
  $('starter-count').textContent = tr('({n} of {total})', { n: s.starterIds.length, total: needed });
  renderStarterNote();
  renderPositions();
  updateSetupStatus();
}

// Explains the suggested starters, or offers to suggest them again.
function renderStarterNote() {
  const note = $('starter-note');
  note.hidden = !team.lastMinutes;
  if (team.settings.autoStarters) {
    note.replaceChildren(tr('✓ Suggested: the players who played least last match start.'));
  } else {
    note.replaceChildren(
      el('button', {
        type: 'button',
        class: 'link',
        onclick: () => {
          team.settings.autoStarters = true;
          renderStarters();
        },
      }, tr('Suggest starters from last match')),
    );
  }
}

// Suggested position names (owner's wish 2026-11-02): a usual line-up for the sport and number of players,
// in the chosen language, and every suggestion in the dropdown of each position box (typing works too).
const suggestedLineup = (n) => {
  const sport = sportOf(team.settings);
  return defaultPositions(sport, n).map((name) => trPos(name, sport));
};
function fillSuggestions() {
  const sport = sportOf(team.settings);
  $('position-suggestions').replaceChildren(...positionSuggestions(sport).map((name) => el('option', { value: trPos(name, sport) })));
}
// Empty boxes, or a suggested line-up the coach hasn't changed, get the line-up that fits now
// (after a change of team size or sport); names the coach typed are kept.
function fillLineup(s) {
  const n = Math.max(0, (s.fieldSize || 0) - 1);
  const names = [...(s.positions ?? [])];
  while (names.length && !String(names.at(-1) ?? '').trim()) names.pop();
  const lineup = suggestedLineup(n);
  if (lineup.length && isDefaultLineup(names, trPos) && names.join('|') !== lineup.join('|')) s.positions = lineup;
}

// Optional positions: a name for each outfield spot, and which starter plays there.
function renderPositions() {
  const s = team.settings;
  const needed = Math.max(0, (s.fieldSize || 0) - 1);
  s.posIds = M.assignSpots(s.starterIds, s.posIds, needed);
  if (s.usePositions) {
    fillLineup(s);
    fillSuggestions();
  }
  $('use-positions').checked = s.usePositions;
  $('use-field-view').checked = s.fieldView;
  $('field-view-option').hidden = !s.usePositions;
  $('use-rotate').checked = !!s.rotatePositions;
  $('rotate-option').hidden = !s.usePositions;
  renderFieldStyle();
  if (!s.usePositions) return $('position-list').replaceChildren();
  const starters = team.players.filter((p) => s.starterIds.includes(p.id));
  $('position-list').replaceChildren(
    ...s.posIds.map((id, i) =>
      el('div', { class: 'pos-row' }, [
        el('input', {
          value: s.positions[i] ?? '',
          placeholder: tr('Position {n}', { n: i + 1 }),
          'aria-label': tr('Name of position {n}', { n: i + 1 }),
          list: 'position-suggestions',
          autocomplete: 'off',
          enterkeyhint: 'done',
          oninput: (e) => {
            s.positions[i] = e.target.value;
            saveTeam(team);
          },
        }),
        playerPicker(starters, id, (v) => {
          // Picking someone who already has a spot swaps the two.
          const j = s.posIds.indexOf(v);
          if (j >= 0) s.posIds[j] = id;
          s.posIds[i] = v;
          renderPositions();
          saveTeam(team);
        }, null, tr('Who plays {pos}?', { pos: s.positions[i]?.trim() || tr('position {n}', { n: i + 1 }) })),
      ]),
    ),
  );
}

$('use-rotate').addEventListener('change', (e) => {
  team.settings.rotatePositions = e.target.checked;
  saveTeam(team);
});

$('use-field-view').addEventListener('change', (e) => {
  team.settings.fieldView = e.target.checked;
  saveTeam(team);
  renderFieldStyle();
});

// The field view's sport (its lines, and what position names mean) and colour,
// in setup and in the cog popup: a dropdown and colour swatches. Picking a sport also picks its own colour
// (pitchColor null); picking a colour keeps it until the sport changes.
function renderFieldStyle() {
  const s = team.settings;
  const sport = sportOf(s);
  const color = colorOf(s);
  for (const [id, show] of [['field-style', s.usePositions && s.fieldView], ['set-field-style', match?.settings.positions && s.fieldView]]) {
    $(id).hidden = !show;
    $(id).replaceChildren(
      // The label, then the app's own dropdown filling the rest of the line (the player picker works for any list of names)
      el('div', { class: 'style-row' }, [
        el('span', { class: 'style-label' }, tr('Sport')),
        playerPicker(Object.entries(SPORTS).map(([key, { name }]) => ({ id: key, name: tr(name) })), sport, (key) => setFieldStyle({ sport: key, pitchColor: null }), null, tr('Sport')),
      ]),
      el('div', { class: 'style-label' }, tr('Colour')),
      el('div', { class: 'swatches' }, Object.entries(COLORS).map(([key, name]) =>
        el('button', { type: 'button', class: 'swatch', 'data-pitch-color': key, 'aria-label': tr(name), title: tr(name), 'aria-pressed': String(key === color), onclick: () => setFieldStyle({ pitchColor: key }) }))),
    );
  }
}

function setFieldStyle(change) {
  Object.assign(team.settings, change);
  if (!$('screen-setup').hidden) renderPositions(); // a new sport may bring its own suggested positions
  saveTeam(team);
  renderFieldStyle();
  if (match) renderMatch();
}

$('use-positions').addEventListener('change', (e) => {
  team.settings.usePositions = e.target.checked;
  renderPositions();
  saveTeam(team);
});

function updateSetupStatus() {
  const s = team.settings;
  const maxSub = Math.min((s.fieldSize || 0) - 1, team.players.length - (s.fieldSize || 0));
  $('per-sub').disabled = maxSub <= 0;
  if (maxSub > 0) $('per-sub').max = maxSub;
  const error = setupError();
  $('setup-error').textContent = error;
  $('start-match').disabled = !!error;
  saveTeam(team);
}

$('field-size').addEventListener('input', (e) => {
  team.settings.fieldSize = parseInt(e.target.value, 10);
  renderStarters();
});
$('interval').addEventListener('input', (e) => {
  team.settings.intervalMin = parseFloat(e.target.value);
  updateSetupStatus();
});
$('per-sub').addEventListener('input', (e) => {
  team.settings.perSub = parseInt(e.target.value, 10);
  updateSetupStatus();
});

$('setup-back').addEventListener('click', () => {
  renderTeam();
  show('team');
});

$('start-match').addEventListener('click', () => {
  if (setupError()) return;
  unlockAudio();
  match = M.createMatch(team.players, { ...team.settings, waitToStart: true }); // the clock waits for Start match
  saveMatch(match);
  keepScreenOn();
  renderMatch();
  show('match');
});

// ---------- screen 3: match ----------

// Small tags after a name: GK, the position they play (green), or on the
// bench the position they last played (grey outline).
function tags(p) {
  if (!match) return [];
  return [...placeTags(p), ...scoreTags(p)];
}

function placeTags(p) {
  if (p.status === 'gk') return [el('span', { class: 'badge gk' }, tr('GK'))];
  const pos = M.positionName(match, p);
  if (pos) return [el('span', { class: 'badge pos' }, posLabel(pos))];
  const last = p.status === 'bench' && M.lastPositionName(match, p);
  return last ? [el('span', { class: 'badge last', title: tr('Last played') }, posLabel(last))] : [];
}

// With the score on: how many goals they scored, and a yellow or red card.
const cardTag = (color) => el('span', { class: `card ${color}`, title: color === 'red' ? tr('Red card') : tr('Yellow card') });
function scoreTags(p) {
  if (!team.settings.score || !p.status) return []; // not for "Don't know" in the scorer list
  const out = [];
  const goals = M.goalsBy(match, p.id);
  if (goals) out.push(el('span', { class: 'badge goals' }, goals === 1 ? tr('1 goal') : tr('{n} goals', { n: goals })));
  if (team.settings.cards && M.sentOff(match, p.id)) out.push(cardTag('red'));
  else if (team.settings.cards && M.yellows(match, p.id)) out.push(cardTag('yellow'));
  return out;
}

function playerRow(p) {
  const n = upcoming.get(p.id);
  return el('li', { class: `player ${p.status}${n ? ' next' : ''}`, style: n ? pairColor(n) : '' }, [
    el('button', { type: 'button', onclick: () => openActions(p.id) }, [
      el('span', { class: 'name' }, [p.name, ...tags(p), ...nextNum(n)]),
      el('span', { class: 'stint', 'data-stint': p.id }),
      el('span', { class: 'mins', 'data-id': p.id }),
    ]),
  ]);
}

// ---------- the next substitution ----------
// Who swaps at the next substitution, shown all the time because the players
// keep asking. Each pair has its own colour and number, on the list, the field
// and the "Next" strip under the clock; tapping the strip changes them
// (match.plan, used by M.nextSwaps).

// The small pencil from the match time, for the one-line strip above the field
const pencil = () => $('edit-time').querySelector('.edit').cloneNode(true);
let upcoming = new Map(); // player id → pair number (1, 2...)
const pairColor = (n) => `--next: var(--next-${((n - 1) % 4) + 1})`; // four colours, then they repeat
const nextNum = (n) => (n ? [el('span', { class: 'next-num' }, String(n))] : []);

function renderNext(t) {
  const pairs = team.settings.showNext ? M.nextSwaps(match, t, frontDepth()) : []; // the coach can switch it off
  upcoming = new Map(pairs.flatMap((r, i) => [[r.offId, i + 1], [r.onId, i + 1]]));
  const strip = () => [
    el('span', { class: 'next-label' }, tr('Next')),
    el('span', { class: 'pairs' }, pairs.map((r, i) =>
      el('span', { class: 'pair', style: pairColor(i + 1) }, [
        ...nextNum(i + 1),
        el('span', { class: 'pair-names' }, `${player(r.offId).name} ⇄ ${player(r.onId).name}`),
      ]),
    )),
    el('span', { class: 'next-edit' }, tr('Change')),
    el('span', { class: 'next-edit-icon', 'aria-label': tr('Change') }, [pencil()]),
  ];
  for (const id of ['next-strip', 'field-next']) {
    $(id).hidden = !pairs.length;
    $(id).replaceChildren(...strip());
  }
}

// For cold hands (owner's wish 2026-11-02), in setup and the cog popup (prefix
// '' or 'set-'): auto swap confirms a scheduled substitution by itself after a
// countdown; glove mode makes the buttons big and a tap anywhere confirms.
function renderColdOptions() {
  const s = team.settings;
  for (const pre of ['', 'set-']) {
    $(`${pre}auto-swap`).checked = s.autoSwap;
    $(`${pre}auto-sec-row`).hidden = !s.autoSwap;
    if (document.activeElement !== $(`${pre}auto-sec`)) $(`${pre}auto-sec`).value = s.autoSwapSec;
    $(`${pre}glove`).checked = s.gloveMode;
  }
  document.body.classList.toggle('glove', !!s.gloveMode);
}

for (const pre of ['', 'set-']) {
  $(`${pre}auto-swap`).addEventListener('change', (e) => {
    team.settings.autoSwap = e.target.checked;
    saveTeam(team);
    renderColdOptions();
  });
  $(`${pre}auto-sec`).addEventListener('input', (e) => {
    const n = parseInt(e.target.value, 10);
    if (!(n >= 3 && n <= 60)) return; // half-typed: wait for a real number
    team.settings.autoSwapSec = n;
    saveTeam(team);
  });
  $(`${pre}glove`).addEventListener('change', (e) => {
    team.settings.gloveMode = e.target.checked;
    saveTeam(team);
    renderColdOptions();
  });
}

// On by default; in setup and the cog popup
for (const id of ['show-next', 'set-show-next']) {
  $(id).addEventListener('change', (e) => {
    team.settings.showNext = e.target.checked;
    saveTeam(team);
    if (match) renderMatch();
  });
}

// Own swaps (Swap now, a player's options, the field view) start a full countdown again: on by default (owner's wish 2026-12-12)
for (const id of ['restart-on-swap', 'set-restart-on-swap']) {
  $(id).addEventListener('change', (e) => {
    team.settings.restartOnSwap = e.target.checked;
    saveTeam(team);
  });
}

for (const id of ['next-strip', 'field-next']) {
  $(id).addEventListener('click', () => openSwap('plan', M.nextSwaps(match, now(), frontDepth())));
}

function renderMatch() {
  const t = now();
  renderNext(t);
  const gk = match.players.filter((p) => p.status === 'gk');
  const field = match.players.filter((p) => p.status === 'field').sort((a, b) => (a.pos ?? 99) - (b.pos ?? 99));
  const bench = M.rankOn(match.players, t);
  const out = match.players.filter((p) => p.status === 'out');

  $('field-list').replaceChildren(...[...gk, ...field].map(playerRow));
  $('bench-list').replaceChildren(...bench.map(playerRow));
  if (!bench.length) $('bench-list').replaceChildren();
  $('out-list').replaceChildren(...out.map(playerRow));
  $('out-section').hidden = !out.length;
  $('last-pos-hint').hidden = !match.settings.positions;

  const onField = gk.length + field.length;
  const warning = !gk.length
    ? tr('No goalkeeper. Tap a player and choose "Make goalkeeper".')
    : onField < match.settings.fieldSize
      ? tr('Only {n} of {total} players on the field.', { n: onField, total: match.settings.fieldSize })
      : '';
  $('match-warning').textContent = warning;
  $('match-warning').hidden = !warning;

  const fieldView = !!(match.settings.positions && team.settings.fieldView);
  $('field-page').hidden = !fieldView;
  if (fieldView) renderField();
  renderScore();
  if (pageIndex() >= visiblePages().length) {
    // The page showing was switched off: back to the list
    $('match-pages').scrollLeft = 0;
    $('match-pages').style.height = '';
  }
  renderDots();
  sideBySide();
  updateClock();
}

// The match screen's pages that are switched on: the list, then the field view and the score.
const visiblePages = () => [...$('match-pages').children].filter((p) => !p.hidden);
const pageIndex = () => Math.round($('match-pages').scrollLeft / ($('match-pages').clientWidth || 1));
const sideLayout = () => getComputedStyle($('match-pages')).display === 'grid'; // tablet sideways

// One dot per page, above the pages
function renderDots() {
  const pages = visiblePages();
  const label = { 'field-page': tr('Show the field'), 'score-page': tr('Show the score') };
  $('page-dots').hidden = pages.length < 2;
  $('page-dots').replaceChildren(
    ...pages.map((page, i) => el('button', { type: 'button', 'data-page': i, class: i === pageIndex() ? 'active' : '', 'aria-label': label[page.id] ?? tr('Show the list') })),
  );
}

// On a tablet sideways the match screen shows the list and the field side by
// side (style.css, "Tablets"). The body gets a class while the match screen and
// the field view or the score are showing, for those styles to hook onto. With
// both switched on, a Field | Score switch above them picks which one shows.
let side = 'field';
function sideBySide() {
  const field = !$('field-page').hidden;
  const score = !$('score-page').hidden;
  document.body.classList.toggle('with-field', !$('screen-match').hidden && (field || score));
  document.body.classList.toggle('side-score', score && (!field || side === 'score'));
  for (const box of document.querySelectorAll('.side-switch')) {
    box.hidden = !(field && score);
    box.replaceChildren(
      ...[['field', tr('Field')], ['score', tr('Score')]].map(([key, text]) =>
        el('button', { type: 'button', 'aria-pressed': String(side === key), onclick: () => { side = key; sideBySide(); } }, text),
      ),
    );
  }
}

// The score in the clock's corner opens the score page.
function showScorePage() {
  if (sideLayout()) {
    side = 'score';
    return sideBySide();
  }
  const pages = $('match-pages');
  openPages(visiblePages().indexOf($('score-page')));
  pages.scrollTo({ left: visiblePages().indexOf($('score-page')) * pages.clientWidth, behavior: 'smooth' });
}
$('clock-score').addEventListener('click', showScorePage);

// ---------- score and cards ----------
// Optional (the Score box in setup and the cog): goals for both teams, who
// scored for us, and yellow and red cards, each with the match time. A red card
// sends the player off for good (match.js, sendOff).

const usName = () => team.settings.teamName?.trim() || tr('Us');
const themName = () => team.settings.opponent?.trim() || tr('Them');
const nameOf = (id) => match.players.find((p) => p.id === id)?.name ?? '?';
const UNKNOWN = '?'; // "Don't know" in the scorer list

function renderScore() {
  const on = !!team.settings.score;
  $('score-page').hidden = !on;
  $('clock-score').hidden = !on;
  if (!on) return;
  const s = M.score(match);
  $('us-name').textContent = usName();
  $('them-name').textContent = themName();
  $('us-score').textContent = s.us;
  $('them-score').textContent = s.them;
  $('clock-score').textContent = `${s.us}–${s.them}`;
  $('clock-score').setAttribute('aria-label', `${usName()} ${s.us}, ${themName()} ${s.them}`);
  $('card-buttons').hidden = !team.settings.cards;
  const isGoal = (e) => e.type === 'goal' || e.type === 'against';
  const shown = (match.events ?? []).filter((e) => team.settings.cards || isGoal(e));
  $('event-list').replaceChildren(
    ...shown.map((e) => {
      const at = M.scoreAt(match, e.id);
      return el('li', { class: `event ${e.type}` }, [
        el('button', { type: 'button', onclick: () => eventOptions(e) }, [
          el('span', { class: 'ev-time' }, fmt(e.t)),
          isGoal(e) ? el('span', { class: `ev-score ${e.type}` }, `${at.us}–${at.them}`) : cardTag(e.type),
          el('span', { class: 'ev-text' }, eventText(e)),
        ]),
      ]);
    }),
  );
}

function eventText(e) {
  if (e.type === 'against') return themName();
  if (e.type === 'goal') {
    if (e.playerId === 'og') return tr('Own goal by {team}', { team: themName() });
    return e.playerId ? nameOf(e.playerId) : tr('{team}, scorer not known', { team: usName() });
  }
  return e.second ? tr('{name} (second yellow)', { name: nameOf(e.playerId) }) : nameOf(e.playerId);
}

// A list of choices in the player options popup.
function menu(title, items) {
  $('action-title').textContent = title;
  $('action-list').replaceChildren(
    ...[...items, [tr('Cancel'), () => {}]].map(([label, fn]) =>
      el('button', { type: 'button', onclick: () => { $('action-dialog').close(); fn(); } }, label),
    ),
  );
  $('action-dialog').showModal();
}

// Tap an event to fix a mistake.
function eventOptions(e) {
  const items = [];
  if (e.type === 'goal') {
    items.push([tr('Change scorer'), async () => {
      const id = await pickScorer(e.playerId ?? UNKNOWN);
      if (id) change(() => (match.events.find((x) => x.id === e.id).playerId = id === UNKNOWN ? null : id));
    }]);
  }
  items.push([tr('Delete'), () => change(() => M.removeEvent(match, e.id))]);
  menu(`${fmt(e.t)} ${eventText(e)}`, items);
}

// Who scored: the players on the field first, then the bench, then "Don't know" and an own goal.
function pickScorer(value = null) {
  const players = [...match.players.filter((p) => M.onPitch(p.status)), ...M.rankOn(match.players, now())];
  const other = [{ id: UNKNOWN, name: tr('Don’t know') }, { id: 'og', name: tr('Own goal by {team}', { team: themName() }) }];
  return pickPlayer(tr('Who scored?'), [...players, ...other], value, null);
}

const scoreText = () => {
  const s = M.score(match);
  return `${usName()} ${s.us}–${s.them} ${themName()}`;
};

$('goal-us').addEventListener('click', async () => {
  const t = now(); // when the goal was scored, not when the scorer was picked
  const id = await pickScorer();
  if (!id) return;
  change(() => M.addEvent(match, { t, type: 'goal', playerId: id === UNKNOWN ? null : id }));
  toast(tr('Goal! {score}', { score: scoreText() }));
});

$('goal-them').addEventListener('click', () => {
  change(() => M.addEvent(match, { t: now(), type: 'against' }));
  toast(tr('Goal for {team}: {score}. Tap it in the list to change it.', { team: themName(), score: scoreText() }));
});

// A card for a player on the field or the bench. A red card (or a second
// yellow) sends them off: from the field, the coach chooses each time whether
// someone comes on in their place or the team plays one short.
async function giveCard(color) {
  const t = now();
  const players = [...match.players.filter((p) => M.onPitch(p.status)), ...M.rankOn(match.players, t)];
  const id = await pickPlayer(color === 'red' ? tr('Red card for…') : tr('Yellow card for…'), players, null, null);
  if (!id) return;
  const p = player(id);
  const red = M.giveCard(match, id, color, t);
  saveMatch(match);
  if (!red) {
    renderMatch();
    return toast(tr('Yellow card for {name}.', { name: p.name }));
  }
  const bench = M.rankOn(match.players, now());
  if (M.onPitch(p.status) && bench.length) {
    renderMatch();
    const replace = await ask({
      title: tr('{name} is sent off', { name: p.name }),
      text: tr('Bring on someone from the bench, or play one short?'),
      ok: tr('Bring on'),
      cancel: tr('Play one short'),
    });
    if (replace) {
      openSwap('adhoc', [{ offId: id, onId: bench[0].id }], id);
      swap.redId = id; // closing without swapping still sends them off
      $('swap-title').textContent = tr('Who comes on for {name}?', { name: p.name });
      return;
    }
  }
  change(() => M.sendOff(match, id, now()));
  toast(tr('{name} is sent off.', { name: p.name }));
}
$('card-yellow').addEventListener('click', () => giveCard('yellow'));
$('card-red').addEventListener('click', () => giveCard('red'));

// The Score settings, in setup and the cog popup (same ids, "set-" in the popup).
// The team's name is kept; the opponent is cleared when a match ends.
function renderScoreOptions() {
  const s = team.settings;
  for (const pre of ['', 'set-']) {
    $(`${pre}use-score`).checked = !!s.score;
    $(`${pre}score-options`).hidden = !s.score;
    $(`${pre}team-name`).value = s.teamName ?? '';
    $(`${pre}opponent`).value = s.opponent ?? '';
    $(`${pre}use-cards`).checked = !!s.cards;
  }
}
for (const pre of ['', 'set-']) {
  const set = (key) => (e) => {
    team.settings[key] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    saveTeam(team);
    if (e.target.type === 'checkbox') renderScoreOptions();
    if (match) renderMatch();
  };
  $(`${pre}use-score`).addEventListener('change', set('score'));
  $(`${pre}use-cards`).addEventListener('change', set('cards'));
  $(`${pre}team-name`).addEventListener('input', set('teamName'));
  $(`${pre}opponent`).addEventListener('input', set('opponent'));
}

// ---------- field view ----------
// A picture of the field with each position and who plays there, and the bench
// below it. Swipe left from the list to see it. Press and hold a position to
// arrange them (they wiggle, like app icons on an iPhone) and drag them where you
// want; the places are saved in team.settings.layout.
// "Swap with…" in the player options lights up who the player can swap with,
// and a tap on one of them swaps the two (like Fantasy Premier League).

const HOLD_MS = 450;
let arranging = false; // positions wiggle and can be dragged (like moving app icons on an iPhone)
let dragging = false; // a marker is being dragged: the tap that follows mustn't open the options
let picking = null; // id of the player chosen with "Swap with…": tapping a lit-up player swaps the two

// Who the picked player can swap with: anyone else on the field (they change
// positions), or from the field to the bench and back (a substitution).
const canSwap = (a, b) => !!b && a.id !== b.id && (M.onPitch(a.status) ? M.onPitch(b.status) || b.status === 'bench' : M.onPitch(b.status));

function renderField() {
  const names = match.settings.positions;
  const sport = sportOf(team.settings);
  const layout = M.layoutFor(team.settings.layout, names, sport);
  $('pitch-lines').innerHTML = SPORTS[sport].lines;
  $('field-page').dataset.pitchColor = colorOf(team.settings);
  const gk = match.players.find((p) => p.status === 'gk');
  const picked = picking && match.players.find((p) => p.id === picking && p.status !== 'out');
  if (!picked) picking = null; // e.g. substituted meanwhile
  $('pitch').classList.toggle('picking', !!picked);
  const pickClass = (p) => (!picked || !p ? '' : p.id === picked.id ? ' selected' : canSwap(picked, p) ? ' target' : '');
  const next = (p) => (!picked && p && upcoming.get(p.id)) || 0; // the next swap's colours, but not while picking
  const tap = (p) => (picked ? swapWith(p) : p && openActions(p.id));
  const marker = (key, label, p, place) =>
    el('button', {
      type: 'button',
      class: `marker${key === 'gk' ? ' gk' : ''}${p ? '' : ' empty'}${pickClass(p)}${next(p) ? ' next' : ''}`,
      style: `left: ${place.x * 100}%; top: ${place.y * 100}%;${next(p) ? pairColor(next(p)) : ''}`,
      onclick: () => !arranging && !dragging && tap(p),
      onpointerdown: (e) => markerDown(e, key),
      oncontextmenu: (e) => e.preventDefault(), // Android's long-press menu
    }, [el('span', { class: 'marker-pos' }, label), el('span', { class: 'marker-name' }, p ? p.name : '–'), ...nextNum(next(p))]);
  $('pitch-markers').replaceChildren(
    marker('gk', tr('GK'), gk, layout.gk),
    ...names.map((name, i) => marker(i, posLabel(name), match.players.find((p) => p.status === 'field' && p.pos === i), layout.spots[i])),
  );

  $('field-bench').replaceChildren(
    ...M.rankOn(match.players, now()).map((p) => {
      const last = M.lastPositionName(match, p);
      return el('li', {}, [
        el('button', { type: 'button', class: `${pickClass(p)}${next(p) ? ' next' : ''}`.trim(), style: next(p) ? pairColor(next(p)) : '', onclick: () => tap(p) }, [
          el('span', { class: 'bench-name' }, p.name),
          ...(last ? [el('span', { class: 'bench-last' }, posLabel(last))] : []),
          ...nextNum(next(p)),
        ]),
      ]);
    }),
  );
  fieldTip();
}

// The tip under the field, and the button in the field's corner (Done, or Cancel while picking).
function fieldTip() {
  const picked = picking && match && player(picking);
  $('field-done').hidden = !arranging && !picked;
  $('field-done').textContent = picked ? tr('Cancel') : tr('Done');
  $('field-tip').textContent = picked
    ? tr('Tap who {name} swaps with.', { name: picked.name })
    : arranging
      ? tr('Drag the positions where you want them, then tap Done.')
      : tr('Tip: press and hold a position to move it.');
}

function setArranging(on) {
  arranging = on;
  $('pitch').classList.toggle('arranging', on);
  $('match-pages').classList.toggle('locked', on); // no swiping to the list meanwhile
  fieldTip();
}

// "Swap with…": light up who the player can swap with (null stops it).
function setPicking(id) {
  if (picking === id) return;
  picking = id;
  if (match && !$('field-page').hidden) renderField();
}

// A tap while picking: swap positions on the field, or substitute with the bench.
// Tapping anyone else (or the picked player again) just stops picking.
function swapWith(target) {
  const a = player(picking);
  picking = null;
  if (!canSwap(a, target)) return renderField();
  const t = now();
  change(() => {
    if (M.onPitch(a.status) && M.onPitch(target.status)) M.swapPositions(match, a.id, target.id, t);
    else {
      if (a.status === 'bench') M.applySwaps(match, [{ offId: target.id, onId: a.id }], t);
      else M.applySwaps(match, [{ offId: a.id, onId: target.id }], t);
      if (team.settings.restartOnSwap) M.scheduleNext(match);
    }
  });
}

// The field view is in front: swiped to, or beside the list on a tablet sideways
// (its left edge is on the screen, not off to the right).
function fieldShowing() {
  const r = $('field-page').getBoundingClientRect();
  return !$('field-page').hidden && r.width > 0 && r.left < innerWidth * 0.8 && r.right > innerWidth * 0.2;
}

// Press and hold a position to start arranging; while arranging, any position
// can be dragged straight away. Moving before the hold is up counts as a swipe,
// and a quick tap still opens the player options. key is 'gk' or the spot number.
function markerDown(e, key) {
  const m = e.currentTarget;
  if (arranging) return startDrag(e, m, key);
  if (picking) return; // a tap picks who to swap with
  const x0 = e.clientX;
  const y0 = e.clientY;
  const cancel = () => {
    clearTimeout(timer);
    m.onpointermove = m.onpointerup = m.onpointercancel = null;
  };
  const timer = setTimeout(() => {
    cancel();
    setArranging(true);
    navigator.vibrate?.(15);
    startDrag(e, m, key);
  }, HOLD_MS);
  m.onpointermove = (ev) => Math.hypot(ev.clientX - x0, ev.clientY - y0) > 10 && cancel();
  m.onpointerup = m.onpointercancel = cancel;
}

function startDrag(e, m, key) {
  const clamp = (v) => Math.round(Math.min(0.94, Math.max(0.06, v)) * 1000) / 1000;
  let place = null;
  dragging = true;
  try {
    m.setPointerCapture(e.pointerId);
  } catch {} // the finger may already be gone
  m.classList.add('lifted');
  m.onpointermove = (ev) => {
    const box = $('pitch').getBoundingClientRect();
    place = { x: clamp((ev.clientX - box.left) / box.width), y: clamp((ev.clientY - box.top) / box.height) };
    m.style.left = `${place.x * 100}%`;
    m.style.top = `${place.y * 100}%`;
  };
  m.onpointerup = m.onpointercancel = () => {
    m.onpointermove = m.onpointerup = m.onpointercancel = null;
    m.classList.remove('lifted');
    setTimeout(() => (dragging = false)); // after the click that follows the release
    if (!place) return;
    team.settings.layout = M.placeSpot(team.settings.layout, match.settings.positions, key, place);
    saveTeam(team);
  };
}

// While dragging, the finger moves the position instead of scrolling the page.
$('pitch').addEventListener('touchmove', (e) => dragging && e.preventDefault(), { passive: false });
// Done, or a tap on an empty part of the field, stops arranging.
// While picking, the same button is Cancel, and a tap on the empty field cancels too.
$('field-done').addEventListener('click', () => {
  setArranging(false);
  setPicking(null);
});
$('pitch').addEventListener('click', (e) => {
  if (e.target.closest('.marker, #field-done')) return;
  setArranging(false);
  setPicking(null);
});

// The dots above the pages show which one is open, and can be tapped too.
// The pages sit side by side, so their box is as tall as the longer one (the
// list); on the field view it's cut to the field page, so the screen ends
// after the bench instead of scrolling on into empty space.
// Changing the box's height or scroll position mid-swipe stops the swipe half-way
// on iPhones, so that waits until the swipe has settled.
let fitTimer;
// Tablet upright (owner's wish 2026-11-03): the whole field and the bench in view without scrolling. The field
// box gets the height that is left below it (minus the tip), and the CSS fits the field and a bench column in it.
const tabletUpright = matchMedia('(min-width: 600px) and (orientation: portrait)');
function fitField() {
  const wrap = $('field-page').querySelector('.field-wrap');
  let height = '';
  if (tabletUpright.matches && !$('field-page').hidden && !$('screen-match').hidden) {
    const top = wrap.getBoundingClientRect().top + scrollY;
    const tip = $('field-tip').hidden ? 0 : $('field-tip').offsetHeight + 10;
    height = `${Math.max(320, Math.floor(innerHeight - top - tip - 20))}px`;
  }
  if (wrap.style.getPropertyValue('--wrap-h') !== height) wrap.style.setProperty('--wrap-h', height);
}
// Before a swipe (a finger down, or a tap on a dot): the box gets the height of the tallest page next to this one,
// so the page coming in isn't cropped and then stretched (owner's report 2026-11-03). Done before the swipe
// starts, as changing it mid-swipe stops the swipe on iPhones; fitPages() trims it again once it settles.
function openPages(toIndex = null) {
  const pages = $('match-pages');
  if (sideLayout() || pages.style.height === '') return;
  const list = visiblePages();
  const i = pageIndex();
  const near = toIndex != null ? [i, toIndex] : [i - 1, i, i + 1];
  if (near.includes(0)) return void (pages.style.height = ''); // the list: its own height
  const tallest = Math.max(...near.map((j) => list[j]?.offsetHeight ?? 0));
  if (tallest > pages.offsetHeight) pages.style.height = `${tallest}px`;
}
$('match-pages').addEventListener('touchstart', () => openPages(), { passive: true });
$('match-pages').addEventListener('pointerdown', (e) => e.pointerType === 'mouse' || openPages());
// A touch that didn't swipe (a tap on a player, or scrolling down) must not leave the box as tall as the list
// (owner's report 2026-12-12: lots of empty scrolling under the field). Trimmed once the finger is up and the
// pages are still, never mid-swipe.
function settleAfterTouch() {
  setTimeout(() => {
    const pages = $('match-pages');
    if (!fitTimer && Math.abs(pages.scrollLeft - pageIndex() * pages.clientWidth) < 2) fitPages();
  }, 200);
}
$('match-pages').addEventListener('touchend', settleAfterTouch, { passive: true });
$('match-pages').addEventListener('touchcancel', settleAfterTouch, { passive: true });
function fitPages() {
  fitField();
  const pages = $('match-pages');
  const i = pageIndex();
  const height = i > 0 && visiblePages()[i] ? `${visiblePages()[i].offsetHeight}px` : '';
  if (pages.style.height !== height) pages.style.height = height;
  if (pages.scrollTop) pages.scrollTop = 0; // never slid up or down inside (that left an empty gap under the field)
  if (!fieldShowing()) setPicking(null); // swiped back to the list
}
$('match-pages').addEventListener('scroll', () => {
  const i = pageIndex();
  $('page-dots').querySelectorAll('button').forEach((b, j) => b.classList.toggle('active', i === j));
  clearTimeout(fitTimer);
  fitTimer = setTimeout(() => {
    fitTimer = null;
    fitPages();
  }, 150);
});
const resized = new ResizeObserver(() => !fitTimer && fitPages()); // at once, unless mid-swipe
tabletUpright.addEventListener('change', () => fitPages());
addEventListener('resize', () => !fitTimer && fitPages());
// The ⇄ in the bench's heading (tablet upright) moves the bench to the other side of the field, remembered on this device
let benchLeft = loadBenchLeft();
const placeBench = () => $('field-page').querySelector('.field-wrap').classList.toggle('bench-left', benchLeft);
placeBench();
$('bench-side').addEventListener('click', () => {
  benchLeft = !benchLeft;
  saveBenchLeft(benchLeft);
  placeBench();
});
resized.observe($('field-page'));
resized.observe($('score-page'));
$('page-dots').addEventListener('click', (e) => {
  const page = e.target.closest('button')?.dataset.page;
  if (page == null) return;
  setArranging(false);
  setPicking(null);
  const pages = $('match-pages');
  openPages(Number(page));
  pages.scrollTo({ left: page * pages.clientWidth, behavior: 'smooth' });
});

// ---------- match settings (the cog) ----------
// The setup settings that can safely change during a match. Changes apply at
// once and are also kept in team.settings for the next match. The number of
// players on the field isn't here (that means taking someone off or putting
// someone on), nor the goalkeeper (tap a player and choose "Make goalkeeper").

let settingsBefore = null; // copies from when the popup opened, for Cancel

function openSettings() {
  settingsBefore = { team: structuredClone(team), match: structuredClone(match) };
  const s = match.settings;
  $('set-interval').value = s.intervalMs / 60000;
  $('set-per-sub').value = s.perSub;
  $('set-per-sub').max = Math.max(1, s.fieldSize - 1);
  $('set-show-next').checked = team.settings.showNext;
  $('set-restart-on-swap').checked = team.settings.restartOnSwap;
  renderColdOptions();
  renderScoreOptions();
  renderSettingsPositions();
  $('settings-dialog').showModal();
}

function renderSettingsPositions() {
  const names = match.settings.positions;
  $('set-use-positions').checked = !!names;
  $('set-field-view').checked = !!team.settings.fieldView;
  $('set-field-view-option').hidden = !names;
  $('set-rotate').checked = !!team.settings.rotatePositions;
  $('set-rotate-option').hidden = !names;
  renderFieldStyle();
  fillSuggestions();
  $('set-position-list').classList.toggle('two-col', allShort(names ?? []));
  $('set-position-list').replaceChildren(
    ...(names ?? []).map((name, i) =>
      el('input', {
        // A name left empty shows as "Position 2"; show the box empty then, like in setup.
        value: name === `Position ${i + 1}` ? '' : name,
        placeholder: tr('Position {n}', { n: i + 1 }),
        'aria-label': tr('Name of position {n}', { n: i + 1 }),
        list: 'position-suggestions',
        autocomplete: 'off',
        enterkeyhint: 'done',
        oninput: (e) => {
          team.settings.positions[i] = e.target.value;
          saveTeam(team);
          change(() => M.renamePosition(match, i, e.target.value));
        },
      }),
    ),
  );
}

$('settings-btn').addEventListener('click', () => match && openSettings());
$('settings-done').addEventListener('click', () => $('settings-dialog').close());
// Cancel puts everything back as it was when the popup opened. (The back button keeps the changes, as before.)
$('settings-cancel').addEventListener('click', () => {
  ({ team, match } = settingsBefore);
  saveTeam(team);
  saveMatch(match);
  renderColdOptions();
  renderFieldStyle();
  renderMatch();
  $('settings-dialog').close();
});
$('set-interval').addEventListener('input', (e) => {
  const min = parseFloat(e.target.value);
  if (!(min >= 0.5 && min <= 60)) return; // half-typed: wait for a real number
  team.settings.intervalMin = min;
  saveTeam(team);
  change(() => M.setIntervalMin(match, min));
});
$('set-per-sub').addEventListener('input', (e) => {
  const n = parseInt(e.target.value, 10);
  if (!(n >= 1 && n <= match.settings.fieldSize - 1)) return;
  team.settings.perSub = n;
  saveTeam(team);
  change(() => (match.settings.perSub = n));
});
$('set-use-positions').addEventListener('change', (e) => {
  team.settings.usePositions = e.target.checked;
  team.settings.positions ??= [];
  if (e.target.checked) {
    // Switched on mid-match: suggested names for the match's number of players (names typed earlier are kept)
    const s = { fieldSize: match.settings.fieldSize, positions: team.settings.positions };
    fillLineup(s);
    team.settings.positions = s.positions;
  }
  saveTeam(team);
  change(() => M.setPositions(match, e.target.checked, team.settings.positions));
  renderSettingsPositions();
});
$('set-rotate').addEventListener('change', (e) => {
  team.settings.rotatePositions = e.target.checked;
  saveTeam(team);
});
$('set-field-view').addEventListener('change', (e) => {
  team.settings.fieldView = e.target.checked;
  saveTeam(team);
  renderFieldStyle();
  renderMatch();
});

// Runs twice a second: updates the clocks and opens the popup when it's time.
function updateClock() {
  if (!match) return;
  const t = now();
  const remaining = match.nextSubAt - t;
  const running = M.isRunning(match);
  const onBreak = M.onBreak(match);
  // At half time the big number is how long the break has lasted
  const big = onBreak ? fmt(Date.now() - match.breakAt) : fmt(remaining, Math.ceil);
  const half = M.halfOf(match);
  const waiting = M.notStarted(match);

  $('countdown').textContent = big;
  $('field-countdown').textContent = big;
  const done = `${Math.min(100, Math.max(0, (1 - remaining / match.settings.intervalMs) * 100))}%`;
  // The big clock on the list, and the small one above the field view
  for (const [clock, label, countdown, progress, time, halfLabel, badge] of [
    ['clock', 'clock-label', 'countdown', 'sub-progress', 'match-time', 'half-label', 'paused-badge'],
    ['field-clock', 'field-clock-label', 'field-countdown', 'field-progress', 'field-match-time', 'field-half', 'field-paused'],
  ]) {
    $(countdown).classList.toggle('due', remaining <= 0 && !onBreak);
    $(clock).classList.toggle('due', remaining <= 0 && !onBreak);
    $(clock).classList.toggle('paused', !running);
    $(clock).classList.toggle('break', onBreak);
    $(clock).classList.toggle('waiting', waiting); // the Start match button instead of the countdown
    $(label).textContent = waiting ? tr('Not started yet') : onBreak ? tr('Half time') : tr('Next substitution');
    $(progress).style.width = done;
    $(time).textContent = fmt(t);
    $(halfLabel).textContent = halfName(half);
    $(halfLabel).hidden = half < 2;
    $(badge).hidden = running || onBreak || waiting;
  }
  $('pause').textContent = onBreak ? startLabel(half + 1) : running ? tr('Pause') : tr('Resume');
  $('pause').classList.toggle('primary', onBreak);
  $('half-time').hidden = onBreak || waiting;
  $('pause').hidden = waiting;
  if ($('time-dialog').open) showTime();
  $('score-match-time').textContent = fmt(t);

  for (const span of document.querySelectorAll('.mins[data-id]')) {
    const p = player(span.dataset.id);
    if (p) span.textContent = fmt(M.fieldTime(p, t));
  }
  // Time since they last came on. Left out while it's the same as the total (their first time on).
  for (const span of document.querySelectorAll('.stint[data-stint]')) {
    const p = player(span.dataset.stint);
    span.textContent = p && M.onPitch(p.status) && p.fieldMs > 0 ? fmt(t - p.since) : '';
  }

  if (remaining <= 0 && running && !swap && !$('action-dialog').open && !$('ask-dialog').open && !$('settings-dialog').open && !$('time-dialog').open && !$('pick-dialog').open) substitutionDue();
  checkAuto(); // last: `remaining` above is from before an auto swap
}

// Halves: "2nd half", then "Period 3" if half time is pressed again.
const halfName = (n) => (n === 2 ? tr('2nd half') : tr('Period {n}', { n }));
const startLabel = (n) => (n === 2 ? tr('Start 2nd half') : tr('Start period {n}', { n }));

function substitutionDue() {
  const pairs = M.nextSwaps(match, now(), frontDepth());
  if (!pairs.length) {
    M.scheduleNext(match);
    saveMatch(match);
    toast(tr('Substitution time, but nobody is on the bench.'));
    return;
  }
  openSwap('scheduled', pairs);
  startAlarm();
}

function change(fn) {
  fn();
  M.fillSpots(match);
  saveMatch(match);
  renderMatch();
}

// The big Start match button (and the small Start on the field view) starts the clock.
for (const id of ['kickoff', 'field-kickoff']) {
  $(id).addEventListener('click', () => {
    unlockAudio();
    change(() => M.startMatch(match));
    keepScreenOn();
  });
}

$('pause').addEventListener('click', () => {
  if (M.onBreak(match)) return startNextHalf();
  change(() => (M.isRunning(match) ? M.pause(match) : M.resume(match)));
});

// Half time stops the clock and shows how long the break has been. Starting
// the next half offers the next swaps first, then starts a full countdown.
$('half-time').addEventListener('click', () => change(() => M.startBreak(match)));

function startNextHalf() {
  const pairs = M.nextSwaps(match, now(), frontDepth());
  if (pairs.length) openSwap('half', pairs);
  else change(() => M.endBreak(match));
}

// Start the countdown again from the full interval, without a substitution.
$('restart-countdown').addEventListener('click', () => {
  change(() => M.scheduleNext(match));
  toast(tr('Countdown restarted: next substitution in {time}.', { time: fmt(match.settings.intervalMs) }));
});

$('swap-now').addEventListener('click', () => {
  const pairs = M.nextSwaps(match, now(), frontDepth()).slice(0, 1); // the first of the next swaps
  if (!pairs.length) pairs.push(...M.pickSubstitution(match.players, 1, now(), frontDepth()));
  if (!pairs.length) return toast(tr('Nobody on the bench to swap with.'));
  openSwap('adhoc', pairs);
});

$('add-late').addEventListener('click', async () => {
  const name = (await ask({ title: tr('Add player'), input: tr('Player name'), ok: tr('Add') }))?.trim();
  if (!name) return;
  const p = { id: M.newId(), name };
  team.players.push(p);
  saveTeam(team);
  change(() => M.addPlayer(match, p, now()));
  toast(tr('{name} is on the bench and will come on at the next substitution.', { name }));
});

$('end-match').addEventListener('click', async () => {
  const sure = await ask({ title: tr('End the match?'), text: tr('The minutes are saved for next match’s starters.'), ok: tr('End match'), danger: true });
  if (!sure) return;
  const t = now();
  $('summary-time').textContent = fmt(t);
  // With the score on: the result and who scored
  $('summary-score').hidden = $('summary-events').hidden = !team.settings.score;
  if (team.settings.score) {
    $('summary-score').textContent = scoreText();
    const goals = (match.events ?? []).filter((e) => e.type === 'goal');
    const scorers = [...new Set(goals.map((e) => e.playerId))].map((id) => {
      const n = goals.filter((e) => e.playerId === id).length;
      const name = id === 'og' ? tr('own goal') : id ? nameOf(id) : tr('not known');
      return n > 1 ? `${name} (${n})` : name;
    });
    $('summary-events').textContent = scorers.length ? tr('Goals: {list}', { list: scorers.join(', ') }) : '';
    $('summary-events').hidden = !scorers.length;
  }
  $('summary-list').replaceChildren(
    ...[...match.players]
      .sort((a, b) => M.fieldTime(b, t) - M.fieldTime(a, t))
      .map((p) => el('li', {}, [el('span', {}, p.name), el('span', { class: 'mins' }, fmt(M.fieldTime(p, t)))])),
  );
  team.lastMinutes = M.minutesPlayed(match, t);
  // Kept in Past matches (not a match ended before it started)
  // The names only with Score on (the opponent box is under Score), else it's just "Match"
  if (t > 0) saveHistory([M.historyEntry(match, t, { teamName: team.settings.score ? usName() : '', opponent: team.settings.score ? team.settings.opponent?.trim() ?? '' : '', withScore: team.settings.score }), ...loadHistory()]);
  team.settings.opponent = ''; // a new opponent next match
  team.settings.autoStarters = true;
  saveTeam(team);
  clearMatch();
  match = null;
  stopAlarm();
  releaseScreen();
  $('summary-dialog').showModal();
});

$('summary-close').addEventListener('click', () => $('summary-dialog').close());

// ---------- past matches (owner's wish 2026-12-12) ----------
// Every ended match, newest first. Tap one for its minutes; the end time can be fixed (the coach forgot to end it)
// and a match can be deleted. Fixing or deleting the newest match updates the minutes used to suggest the next starters.

const dateText = (ms, withTime = false) =>
  new Date(ms).toLocaleDateString(lang === 'no' ? 'nb-NO' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: new Date(ms).getFullYear() === new Date().getFullYear() ? undefined : 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}) });
const entryTitle = (m) => (m.opponent ? tr('Against {name}', { name: m.opponent }) : tr('Match'));

function renderHistory() {
  const matches = loadHistory();
  $('history-empty').hidden = matches.length > 0;
  $('history-list').replaceChildren(
    ...matches.map((m) =>
      el('li', {}, [
        el('button', { type: 'button', onclick: () => openPastMatch(m.id) }, [
          el('span', { class: 'h-main' }, [el('span', {}, entryTitle(m)), el('span', {}, m.score ? `${m.score.us}–${m.score.them}` : '')]),
          el('span', { class: 'h-sub' }, `${dateText(m.endedAt)} · ${fmt(m.lengthMs)}`),
        ]),
      ]),
    ),
  );
}

$('to-history').addEventListener('click', () => {
  renderHistory();
  show('history');
});
$('history-back').addEventListener('click', () => {
  renderTeam();
  show('team');
});

let pastId = null; // the match open in the popup
const pastMatch = () => loadHistory().find((m) => m.id === pastId);

function openPastMatch(id) {
  pastId = id;
  renderPastMatch();
  $('match-dialog').showModal();
}

function renderPastMatch() {
  const m = pastMatch();
  if (!m) return;
  $('match-title').textContent = entryTitle(m);
  $('match-date').textContent = dateText(m.endedAt, true);
  $('match-score').hidden = !m.score;
  if (m.score) $('match-score').textContent = `${m.teamName || tr('Us')} ${m.score.us}–${m.score.them} ${m.opponent || tr('Them')}`;
  const goals = m.events.filter((e) => e.type === 'goal');
  const scorers = [...new Set(goals.map((e) => e.playerId))].map((id) => {
    const n = goals.filter((e) => e.playerId === id).length;
    const name = id === 'og' ? tr('own goal') : id ? goals.find((e) => e.playerId === id).name ?? '?' : tr('not known');
    return n > 1 ? `${name} (${n})` : name;
  });
  $('match-goals').hidden = !scorers.length;
  $('match-goals').textContent = scorers.length ? tr('Goals: {list}', { list: scorers.join(', ') }) : '';
  $('match-length').textContent = fmt(m.lengthMs);
  $('match-players').replaceChildren(
    ...[...m.players].sort((a, b) => b.ms - a.ms).map((p) => el('li', {}, [el('span', {}, p.name), el('span', { class: 'mins' }, fmt(p.ms))])),
  );
  $('match-fix').hidden = m.earliest >= m.lengthMs; // nothing to take off
}

// Saves a change to one past match (or removes it), and keeps the next starters' minutes in step with the newest match.
function updateHistory(fn) {
  const matches = loadHistory();
  const i = matches.findIndex((m) => m.id === pastId);
  if (i < 0) return;
  fn(matches, i);
  saveHistory(matches);
  if (i === 0) {
    if (matches[0]) team.lastMinutes = M.entryMinutes(matches[0]);
    else delete team.lastMinutes;
    saveTeam(team);
  }
}

$('match-fix').addEventListener('click', async () => {
  const m = pastMatch();
  const typed = await ask({
    title: tr('Fix the end time'),
    text: tr('The clock said {length}. When did the match really end? Those on the field at the end lose the extra time (530 = 5:30)', { length: fmt(m.lengthMs) }),
    input: tr('Match time'),
    value: fmt(m.lengthMs),
    ok: tr('Save'),
  });
  if (typed == null) return;
  const ms = typedTime(typed);
  if (ms == null) return toast(tr('Type a time like 50:00 or 5000'));
  let end;
  updateHistory((matches, i) => (end = M.correctEnd(matches[i], ms)));
  if (end > ms) toast(tr('Set to {time}: not before the last substitution or goal', { time: fmt(end) }));
  renderPastMatch();
  renderHistory();
});

$('match-delete').addEventListener('click', async () => {
  $('match-dialog').close();
  const sure = await ask({ title: tr('Delete this match?'), text: entryTitle(pastMatch()), ok: tr('Delete'), danger: true });
  if (!sure) return $('match-dialog').showModal();
  updateHistory((matches, i) => matches.splice(i, 1));
  renderHistory();
  toast(tr('Match deleted'));
});

$('match-close').addEventListener('click', () => $('match-dialog').close());
$('summary-dialog').addEventListener('close', () => {
  renderTeam();
  show('team');
});

// ---------- player options popup ----------

function openActions(id) {
  const t = now(); // for the lists; the actions use now() when tapped, as the popup may stay open a while
  const p = player(id);
  const bench = M.rankOn(match.players, t);
  const off = M.rankOff(match.players, t, frontDepth());
  const onField = match.players.filter((x) => M.onPitch(x.status)).length;
  const items = [];
  const action = (label, fn, cls = '') =>
    items.push(el('button', { type: 'button', class: cls, onclick: () => { $('action-dialog').close(); fn(); } }, label));

  // On the field view, "Swap with…" comes first (owner's wish): tap who to swap with.
  const others = match.players.filter((x) => M.onPitch(x.status) && x.id !== id);
  if (fieldShowing() && (M.onPitch(p.status) ? others.length || bench.length : p.status === 'bench' && onField)) {
    action(tr('Swap with…'), () => setPicking(id));
  }
  if (M.onPitch(p.status)) {
    if (bench.length) action(tr('Substitute now'), () => openSwap('adhoc', [{ offId: id, onId: bench[0].id }]));
    action(tr('Injured – take off'), () =>
      bench.length
        ? openSwap('adhoc', [{ offId: id, onId: bench[0].id }], id)
        : change(() => M.setStatus(p, 'out', now())),
    );
    // Anyone on the field, the goalkeeper included: swapping with the goalkeeper puts the other player in goal.
    if (!fieldShowing() && (p.status === 'gk' || match.settings.positions) && others.length) {
      action(tr('Change position with…'), () =>
        pickPlayer(tr('Who swaps positions with {name}?', { name: p.name }), others, null, t).then((otherId) => {
          if (otherId) change(() => M.swapPositions(match, id, otherId, now()));
        }),
      );
    }
    if (p.status === 'field') action(tr('Make goalkeeper'), () => change(() => M.makeGoalkeeper(match, id, now())));
  } else if (p.status === 'bench') {
    if (onField < match.settings.fieldSize) action(tr('Put on the field'), () => change(() => M.setStatus(p, 'field', now())));
    if (off.length) action(tr('Bring on now'), () => openSwap('adhoc', [{ offId: off[0].id, onId: id }]));
    action(tr('Make goalkeeper'), () => change(() => M.makeGoalkeeper(match, id, now())));
    action(tr('Remove from match'), () => change(() => M.setStatus(p, 'out', now())));
  } else {
    if (!M.sentOff(match, id)) action(tr('Back to bench'), () => change(() => M.setStatus(p, 'bench', now()))); // a red card is for good
  }
  action(tr('Rename'), () => renamePlayer(id));
  action(tr('Cancel'), () => {});

  $('action-title').textContent = p.name;
  $('action-list').replaceChildren(...items);
  $('action-dialog').showModal();
}

// ---------- swap popup ----------

// mode: 'scheduled' (the countdown ran out), 'adhoc' (the coach's own swap),
// 'plan' (choosing the next swaps, from the "Next" strip) or 'half' (before the next half starts).
function openSwap(mode, rows, injuredId = null) {
  swap = { mode, rows: rows.map((r) => ({ ...r })), injuredId, tabbed: false };
  const n = M.halfOf(match) + 1;
  $('swap-title').textContent = {
    scheduled: tr('Substitution time!'),
    plan: tr('Next substitution'),
    half: n === 2 ? tr('Swaps for the 2nd half') : tr('Swaps for period {n}', { n }),
    adhoc: injuredId ? tr('Injury – swap player') : tr('Swap players'),
  }[mode];
  $('swap-confirm').textContent = { scheduled: tr('Done'), plan: tr('Save'), half: startLabel(n), adhoc: tr('Swap') }[mode];
  $('swap-skip').hidden = mode !== 'scheduled' && mode !== 'half';
  $('swap-cancel').hidden = mode === 'scheduled' || mode === 'half';
  $('swap-reset').hidden = mode !== 'plan' || !match.plan;
  // Auto swap: a scheduled substitution confirms itself at autoAt (a Date.now() time) unless the coach touches anything
  if (mode === 'scheduled' && team.settings.autoSwap) swap.autoAt = Date.now() + team.settings.autoSwapSec * 1000;
  renderSwap();
  showAuto();
  $('swap-dialog').showModal();
}

// Glove mode: a tap outside the popup confirms it, when it's a substitution (not choosing or a swap of your own)
const gloveConfirms = () => team.settings.gloveMode && (swap?.mode === 'scheduled' || swap?.mode === 'half');

// The line above the buttons: auto swap's countdown, and glove mode's tip. Called by the clock tick too.
function showAuto() {
  if (!swap) return;
  const parts = [];
  if (swap.autoAt) parts.push(tr('Swapping automatically in {n} s', { n: Math.max(0, Math.ceil((swap.autoAt - Date.now()) / 1000)) }));
  if (gloveConfirms()) parts.push(tr('Tap anywhere to confirm'));
  $('swap-auto').textContent = parts.join(' · ');
  $('swap-auto').hidden = !parts.length;
}

// Touching anything in the popup (a player, add, remove) stops auto swap, so a change is never confirmed half-done.
function stopAuto() {
  if (!swap?.autoAt) return;
  swap.autoAt = null;
  showAuto();
}
// click too, for a keyboard or switch that opens the player list without a touch
for (const id of ['swap-rows', 'swap-add']) for (const ev of ['pointerdown', 'click']) $(id).addEventListener(ev, stopAuto, true);

// Called by the clock tick: confirm once the countdown is over (not while a player list or a question is open).
function checkAuto() {
  if (!swap?.autoAt) return;
  showAuto();
  if (Date.now() < swap.autoAt || $('pick-dialog').open || $('ask-dialog').open) return;
  swap.autoAt = null; // only once, even if something stops the swap
  confirmSwap(true);
}

// Playing time next to the name, only during a match (t is null in setup).
const pickMins = (p, t) => (t == null ? [] : [el('span', { class: 'mins' }, fmt(M.fieldTime(p, t)))]);

// A button that shows the chosen player and opens a list to pick another (instead of the phone's own dropdown).
function playerPicker(players, value, onchange, t, title) {
  const label = (p) => [el('span', { class: 'pick-name' }, [el('span', { class: 'pick-text' }, p.name), ...tags(p)]), ...pickMins(p, t)];
  const chosen = players.find((p) => p.id === value);
  return el(
    'button',
    {
      type: 'button',
      class: 'picker',
      onclick: () =>
        pickPlayer(title, players, value, t).then((id) => {
          if (id && id !== value) onchange(id);
        }),
    },
    chosen ? label(chosen) : el('span', { class: 'pick-name muted' }, tr('Choose…')),
  );
}

function pickPlayer(title, players, value, t) {
  const dlg = $('pick-dialog');
  $('pick-title').textContent = title;
  return new Promise((resolve) => {
    const done = (id) => {
      dlg.onclose = null;
      dlg.close();
      resolve(id);
    };
    $('pick-list').replaceChildren(
      ...players.map((p) =>
        el('li', { class: 'player' }, [
          el('button', { type: 'button', class: p.id === value ? 'chosen' : '', onclick: () => done(p.id) }, [
            el('span', { class: 'name' }, [p.name, ...tags(p)]),
            ...pickMins(p, t),
          ]),
        ]),
      ),
    );
    $('pick-cancel').onclick = () => done(null);
    dlg.onclose = () => resolve(null);
    dlg.showModal();
  });
}

function nextFreePair(t) {
  const usedOff = new Set(swap.rows.map((r) => r.offId));
  const usedOn = new Set(swap.rows.map((r) => r.onId));
  const off = M.rankOff(match.players, t, frontDepth()).find((p) => !usedOff.has(p.id));
  const on = M.rankOn(match.players, t).find((p) => !usedOn.has(p.id));
  return off && on ? { offId: off.id, onId: on.id } : null;
}

function renderSwap() {
  const t = now();
  // The goalkeeper is only offered for swaps you start yourself.
  const offOptions = match.players
    .filter((p) => p.status === 'field' || (p.status === 'gk' && swap.mode === 'adhoc'))
    .sort((a, b) => a.since - b.since || M.fieldTime(b, t) - M.fieldTime(a, t)); // longest on first, like rankOff
  const onOptions = M.rankOn(match.players, t);

  const rows = swap.rows.map((row, i) => {
    const locked = row.offId === swap.injuredId;
    const offPicker = playerPicker(offOptions, row.offId, (v) => { row.offId = v; renderSwap(); }, t, tr('Who comes off?'));
    offPicker.disabled = locked;
    return el('div', { class: 'swap-row' }, [
      el('div', { class: 'pick' }, [
        el('div', { class: 'pick-row' }, [el('span', { class: 'tag off' }, tr('OFF')), offPicker]),
        el('div', { class: 'pick-row' }, [
          el('span', { class: 'tag on' }, tr('ON')),
          playerPicker(onOptions, row.onId, (v) => { row.onId = v; renderSwap(); }, t, tr('Who comes on?')),
        ]),
      ]),
      locked
        ? el('span')
        : el('button', {
            type: 'button',
            class: 'icon',
            'aria-label': tr('Remove this swap'),
            onclick: () => {
              swap.rows.splice(i, 1);
              renderSwap();
            },
          }, '✕'),
    ]);
  });
  $('swap-rows').replaceChildren(...(rows.length ? rows : [el('p', { class: 'muted' }, tr('No swaps.'))]));
  $('swap-add').hidden = !nextFreePair(t);
  $('swap-error').textContent = '';
}

function closeSwap() {
  if (swap?.redId && M.onPitch(player(swap.redId).status)) M.sendOff(match, swap.redId, now()); // nobody came on: one short
  stopAlarm();
  swap = null;
  $('swap-dialog').close();
  saveMatch(match);
  renderMatch();
}

$('swap-add').addEventListener('click', () => {
  const pair = nextFreePair(now());
  if (pair) swap.rows.push(pair);
  renderSwap();
});

$('swap-confirm').addEventListener('click', () => confirmSwap());

// With Rotate positions: how far back each spot is on the field view, so the front players come off together first
function frontDepth() {
  const names = match?.settings.positions;
  if (!names || !team.settings.rotatePositions) return null;
  return M.layoutFor(team.settings.layout, names, sportOf(team.settings)).spots.map((p) => p.y);
}

// auto: confirmed by auto swap's countdown, so a message says who swapped
function confirmSwap(auto = false) {
  const offs = swap.rows.map((r) => r.offId);
  const ons = swap.rows.map((r) => r.onId);
  if (new Set(offs).size !== offs.length || new Set(ons).size !== ons.length) {
    $('swap-error').textContent = tr('Each player can only be picked once.');
    return;
  }
  if (swap.mode === 'plan') {
    if (swap.rows.length) match.plan = swap.rows;
    else delete match.plan; // nothing chosen: back to the app's suggestion
    return closeSwap();
  }
  const messages = [];
  if (auto) messages.push(tr('Swapped automatically: {list}', { list: swap.rows.map((r) => tr('{on} in for {off}', { on: player(r.onId).name, off: player(r.offId).name })).join(', ') }));
  M.applySwaps(match, swap.rows, now(), swap.injuredId);
  // Rotate positions: at a planned substitution or half time (not an ad-hoc swap), the players who stayed on move round their spots
  if (swap.mode !== 'adhoc' && team.settings.rotatePositions && match.settings.positions) {
    const names = match.settings.positions;
    const places = M.layoutFor(team.settings.layout, names, sportOf(team.settings)).spots; // where the field view puts them
    const moved = M.rotatePositions(match, swap.rows, places);
    if (moved.length) messages.push(tr('New positions: {list}', { list: moved.map((p) => `${p.name} ${posLabel(names[p.pos])}`).join(', ') }));
  }
  if (messages.length) toast(messages.join('. '));
  if (swap.mode !== 'adhoc') delete match.plan; // done, so the next ones are suggested again
  if (swap.mode === 'scheduled' || (swap.mode === 'adhoc' && team.settings.restartOnSwap)) M.scheduleNext(match);
  if (swap.mode === 'half') M.endBreak(match);
  closeSwap();
}

// Glove mode: a tap anywhere that isn't a button or a player (the dark area around, the title, the text) confirms it.
// Both the press and the release must be there, so a slip off a button (or a mouse drag) doesn't confirm.
const emptySpot = (e) => !e.target.closest('button, input, select, label, a, #swap-rows');
let pressedEmpty = false;
$('swap-dialog').addEventListener('pointerdown', (e) => (pressedEmpty = emptySpot(e)));
$('swap-dialog').addEventListener('click', (e) => {
  if (pressedEmpty && emptySpot(e) && gloveConfirms()) confirmSwap();
  pressedEmpty = false;
});

// Skip keeps the chosen next swaps for later.
$('swap-skip').addEventListener('click', () => {
  if (swap.mode === 'half') M.endBreak(match);
  else M.scheduleNext(match);
  closeSwap();
});

$('swap-reset').addEventListener('click', () => {
  delete match.plan;
  closeSwap();
  toast(tr('The next swaps are the app’s suggestion again.'));
});

$('swap-cancel').addEventListener('click', closeSwap);

// Escape / back button: close a swap you started yourself (at half time it
// stays half time), but a scheduled substitution has to be answered with Done or Skip.
$('swap-dialog').addEventListener('cancel', (e) => {
  e.preventDefault();
  if (swap && swap.mode !== 'scheduled') closeSwap();
});

// ---------- adjusting the clock ----------
// Tap the match time on either clock: the match time and the countdown to the
// next substitution can both be changed, each on its own. The steps and typed
// times only change the numbers in the popup; Save moves the match clock
// (M.setElapsed) and then sets the countdown to what the popup shows.

let timeDelta = 0; // how far the popup's match time is from the match clock
let countDelta = 0; // how far the popup's countdown is from the real one
let timeLimited = false; // it was stopped at the earliest time allowed

const shownTime = () => now() + timeDelta;
const shownCount = () => match.nextSubAt - now() + countDelta;

function openTime() {
  timeDelta = 0;
  countDelta = 0;
  timeLimited = false;
  $('time-input').value = '';
  $('count-input').value = '';
  showTime();
  $('time-dialog').showModal();
}

// "12:30", "12.30", "12,30", digits only ("1230", as Android's number keyboard
// has no colon), or just minutes ("12"), in ms; null while half-typed
function typedTime(text) {
  const t = text.trim();
  const m = /^\d{3,4}$/.test(t) ? [t, t.slice(0, -2), t.slice(-2)] : t.match(/^(\d{1,3})(?:[:.,](\d{1,2}))?$/);
  return !m || (m[2] != null && Number(m[2]) > 59) ? null : (Number(m[1]) * 60 + Number(m[2] ?? 0)) * 1000;
}

// Not back before the last change of players: their minutes would go wrong.
function showTime() {
  const earliest = M.earliestTime(match);
  if (now() + timeDelta < earliest) {
    timeDelta = earliest - now();
    timeLimited = true;
  }
  if (countDelta && shownCount() < 0) countDelta -= shownCount(); // the countdown stops at 0:00
  $('time-value').textContent = fmt(shownTime());
  $('count-value').textContent = fmt(shownCount(), Math.ceil);
  $('time-note').textContent = timeLimited
    ? tr('Can’t go back before {time}, when players last came on or off.', { time: fmt(earliest) })
    : tr('Players’ minutes move with it.');
}

for (const b of document.querySelectorAll('#time-dialog [data-step]')) {
  b.addEventListener('click', () => {
    timeDelta += Number(b.dataset.step);
    timeLimited = false;
    $('time-input').value = '';
    showTime();
  });
}
for (const b of document.querySelectorAll('#time-dialog [data-count]')) {
  b.addEventListener('click', () => {
    countDelta += Number(b.dataset.count);
    $('count-input').value = '';
    showTime();
  });
}
$('time-input').addEventListener('input', (e) => {
  const ms = typedTime(e.target.value);
  if (ms == null) return;
  timeDelta = ms - now();
  timeLimited = false;
  showTime();
});
$('count-input').addEventListener('input', (e) => {
  const ms = typedTime(e.target.value);
  if (ms == null) return;
  countDelta += ms - shownCount();
  showTime();
});
$('time-save').addEventListener('click', () => {
  const left = shownCount();
  let t;
  change(() => {
    t = M.setElapsed(match, shownTime());
    match.nextSubAt = t + left;
  });
  $('time-dialog').close();
  toast(tr('Match time {time}, next substitution in {left}.', { time: fmt(t), left: fmt(left, Math.ceil) }));
});
$('time-cancel').addEventListener('click', () => $('time-dialog').close());
$('edit-time').addEventListener('click', openTime);
$('field-edit-time').addEventListener('click', openTime);
// The big countdown numbers open it too (not at half time, when they show the break)
for (const id of ['countdown', 'field-countdown']) $(id).addEventListener('click', () => !M.onBreak(match) && openTime());

// ---------- moving to another phone ----------
// A link with the team, the setup and the match in it (see share.js).

async function shareLink() {
  const link = await makeLink(location.href, team, match);
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Substitutor', url: link });
      return;
    } catch (e) {
      if (e.name === 'AbortError') return; // the coach closed the share menu
    }
  }
  try {
    await navigator.clipboard.writeText(link);
    toast(tr('Link copied. Send it to the other phone and open it there.'));
  } catch {
    await ask({ title: tr('Copy this link'), text: tr('Send it to the other phone and open it there.'), input: tr('Link'), value: link, ok: tr('Done') });
  }
}

$('share-team').addEventListener('click', shareLink);
$('share-match').addEventListener('click', shareLink);

$('paste-link').addEventListener('click', async () => {
  const text = await ask({ title: tr('Paste a shared link'), text: tr('Copy the link from the other phone and paste it here.'), input: tr('Paste the link here'), ok: tr('Load') });
  if (text) await loadShared(text);
});

// Replace this phone's team and match with the ones in a shared link.
async function loadShared(text) {
  const shared = await readLink(text);
  if (!shared) return toast(tr('That link doesn’t work. Ask for a new one.'));
  if (team.players.length || match) {
    const sure = await ask({
      title: tr('Load the shared team?'),
      text: shared.match
        ? tr('This phone’s team and match are replaced by the shared ones. The match carries on from where the other phone is.')
        : tr('This phone’s team and match are replaced by the shared team and setup.'),
      ok: tr('Load'),
    });
    if (!sure) return;
  }
  if (swap) {
    swap = null;
    $('swap-dialog').close();
  }
  stopAlarm();
  team = withDefaults(shared.team); // fills in any missing settings, even if this phone can't save
  saveTeam(team);
  match = shared.match;
  if (match) saveMatch(match);
  else clearMatch();
  start();
  if (shared.open === 'setup') {
    renderSetup();
    show('setup');
    return toast(tr('Match setup loaded. Check it, then tap Finish match setup'));
  }
  toast(match ? tr('Match loaded. Carry on from here.') : tr('Team loaded.'));
}

// ---------- theme ----------

const THEMES = { auto: ['🌓', 'Auto'], light: ['☀', 'Light'], dark: ['☾', 'Dark'] };
const NEXT_THEME = { auto: 'light', light: 'dark', dark: 'auto' };
const darkQuery = matchMedia('(prefers-color-scheme: dark)');
let theme = loadTheme();

function applyTheme() {
  if (theme === 'auto') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
  const [icon, label] = THEMES[theme];
  $('theme-toggle').replaceChildren(el('span', { class: 'theme-icon' }, icon), el('span', { class: 'theme-label' }, tr(label)));
  $('theme-toggle').setAttribute('aria-label', tr('Theme: {theme}. Tap to change.', { theme: tr(THEMES[theme][1]) }));
  const dark = theme === 'dark' || (theme === 'auto' && darkQuery.matches);
  document.querySelector('meta[name="theme-color"]').content = dark ? '#0a0f1c' : '#f1eee8';
}

$('theme-toggle').addEventListener('click', () => {
  theme = NEXT_THEME[theme];
  saveTheme(theme);
  applyTheme();
});
darkQuery.addEventListener('change', applyTheme);
applyTheme();

// ---------- start ----------

document.addEventListener('pointerdown', unlockAudio);
// Tapping a number box selects its number, so typing replaces it (owner's wish 2026-11-02).
// After a tick, as iPhone and Android move the cursor themselves just after focusing.
// Again on the tap's own click, since letting go of the finger or mouse puts the cursor back.
// Position boxes too: typing a letter then shows the suggestions that start with it.
const numberBox = (t) => t.matches?.('input[type="number"], input[inputmode="numeric"], input[inputmode="decimal"], input[list]');
let justFocused = null;
document.addEventListener('focusin', (e) => {
  const box = e.target;
  if (!numberBox(box)) return;
  justFocused = box;
  setTimeout(() => {
    if (document.activeElement === box) box.select();
  });
});
document.addEventListener('click', (e) => {
  if (e.target === justFocused && document.activeElement === e.target) e.target.select();
  justFocused = null;
});
document.addEventListener('click', unlockAudio);

// ---------- keyboard shortcuts (owner's wish 2026-11-02: an iPad keyboard is easier than the screen with gloves) ----------
// Match screen: Space starts the match, then pauses and resumes (at half time: starts the next half), S = Swap now,
// H = Half time. Substitution popup: Space or Enter = Done, Esc = Skip (planned substitutions only).
// Never while typing, with Ctrl/Cmd/Alt, or while another popup is open.
const typing = (e) => e.target.closest?.('input, textarea, select, [contenteditable]');
const openDialogs = () => [...document.querySelectorAll('dialog[open]')];
const visible = (id) => !$(id).hidden && $(id).offsetParent !== null;
document.addEventListener('keydown', (e) => {
  unlockAudio(); // a key press counts as a tap for the sound
  // Outside a text box: a real keyboard (the phone's own keyboard only shows for text boxes), so show the list in the cog
  if (!keyboardSeen && !typing(e)) {
    keyboardSeen = true;
    saveKeyboardSeen();
    $('shortcuts').hidden = false;
  }
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || typing(e) || !match || $('screen-match').hidden) return;
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  const dialogs = openDialogs();
  if (dialogs.length === 1 && dialogs[0].id === 'swap-dialog' && swap) {
    if (key === 'Tab') swap.tabbed = true; // moving round the popup: Enter and Space work on the chosen button again
    if (key === 'Escape' && swap.mode === 'scheduled') {
      e.preventDefault();
      return $('swap-skip').click();
    }
    if ((key === ' ' || key === 'Enter') && !swap.tabbed) {
      e.preventDefault();
      return confirmSwap();
    }
    if (key !== 'Escape') stopAuto(); // any other key, like a touch, stops auto swap
    return;
  }
  if (dialogs.length) return;
  const press = { ' ': visible('kickoff') ? 'kickoff' : 'pause', s: 'swap-now', h: M.onBreak(match) ? 'pause' : 'half-time' }[key];
  if (!press || !visible(press)) return;
  e.preventDefault(); // Space would scroll the page, or press a button that has focus
  $(press).click();
});
let keyboardSeen = loadKeyboardSeen();
$('shortcuts').hidden = !keyboardSeen;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && match) {
    keepScreenOn();
    updateClock();
  }
});
setInterval(updateClock, 500);

// Offline support and installing as an app (needs HTTPS or localhost).
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});

// ---------- install button ----------
// Chrome and Edge (Android, computers) fire beforeinstallprompt, so our button opens their install popup.
// iPhones and iPads can only install from Safari's Share menu, so there the button shows the steps.
// Hidden inside the installed app, and after "Not now".

function setupInstall() {
  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (installed || loadInstallHidden()) return;
  const card = $('install-card');
  let installPrompt = null;
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installPrompt = e;
    card.hidden = false;
  });
  addEventListener('appinstalled', () => (card.hidden = true));
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios) card.hidden = false;

  $('install-btn').addEventListener('click', async () => {
    if (installPrompt) {
      installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      installPrompt = null;
      if (outcome === 'accepted') card.hidden = true;
    } else if (ios) {
      $('ios-install-dialog').showModal();
    }
  });
  $('install-hide').addEventListener('click', () => {
    card.hidden = true;
    saveInstallHidden();
  });
  $('ios-install-close').addEventListener('click', () => $('ios-install-dialog').close());
}
setupInstall();

// Language: the page's own text, and a round flag in the top bar showing the
// current language. Tapping it switches to the other one.
translatePage();
// The ↻ in a note: the same icon as the clock's button, not the font's arrow
for (const note of document.querySelectorAll('[data-restart-icon]')) {
  const [before, after] = note.textContent.split('↻');
  const icon = $('restart-countdown').querySelector('svg').cloneNode(true);
  icon.classList.add('inline-icon');
  note.replaceChildren(before, icon, after);
}
{
  const other = lang === 'no' ? 'en' : 'no';
  $('lang-toggle').innerHTML = `<span class="flag">${FLAGS[lang]}</span>`;
  $('lang-toggle').setAttribute('aria-label', tr('Language: {lang}. Tap for {other}.', { lang: LANGS[lang], other: LANGS[other] }));
  $('lang-toggle').addEventListener('click', () => setLang(other));
}

function start() {
  renderColdOptions(); // glove mode's big buttons
  if (match) {
    renderMatch();
    show('match');
    keepScreenOn();
  } else {
    releaseScreen();
    renderTeam();
    show('team');
  }
}
start();

// Opened from a shared link: load it, and take it out of the address bar so a reload doesn't load it again.
if (hasShare(location.hash)) {
  const link = location.href;
  history.replaceState(null, '', location.pathname + location.search);
  loadShared(link);
}
