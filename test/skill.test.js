// The Claude skill (skill/substitutor-setup): its script's links open in the app as a match setup.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readLink } from '../js/share.js';
import { withDefaults } from '../js/storage.js';

const script = new URL('../skill/substitutor-setup/scripts/setup_link.py', import.meta.url).pathname;
const dir = mkdtempSync(join(tmpdir(), 'substitutor-skill-'));
function run(setup) {
  const file = join(dir, 'setup.json');
  writeFileSync(file, JSON.stringify(setup));
  try {
    return { ok: true, out: execFileSync('python3', [script, file], { encoding: 'utf8' }) };
  } catch (e) {
    return { ok: false, out: e.stdout };
  }
}
const base = { players: ['Magnus', 'Emil', 'Edvard', 'Edvin', 'Otto', 'Bo', 'Liam'], goalkeeper: 'Magnus', starters: ['Otto', 'Edvard', 'Edvin', 'Emil'] };

test('a setup link opens Match setup with the team and settings', async () => {
  const { ok, out } = run({ ...base, minutes: 6, perSub: 2, opponent: 'Lyn', score: true, lang: 'no', positions: base.starters.map((p, i) => ({ name: ['Back', 'Venstre', 'Høyre', 'Spiss'][i], player: p })), fieldView: true });
  assert.ok(ok, out);
  const url = out.trim().split('\n').pop();
  assert.ok(url.startsWith('https://substitutor.no/?lang=no#share=z'));
  const shared = await readLink(url);
  assert.equal(shared.open, 'setup');
  assert.equal(shared.match, null);
  const s = withDefaults(shared.team).settings;
  assert.equal(s.fieldSize, 5);
  assert.equal(s.gkId, 'Magnus');
  assert.deepEqual(s.starterIds, base.starters);
  assert.deepEqual(s.posIds, base.starters);
  assert.deepEqual(s.positions, ['Back', 'Venstre', 'Høyre', 'Spiss']);
  assert.equal(s.intervalMin, 6);
  assert.equal(s.opponent, 'Lyn');
  assert.equal(s.autoStarters, false);
  // Every setting the script writes is one the app knows
  assert.deepEqual(Object.keys(s).sort(), Object.keys(withDefaults({ v: 1, players: [] }).settings).sort());
});

test('a setup with mistakes lists them instead of a link', () => {
  const { ok, out } = run({ ...base, starters: ['Otto', 'Magnus', 'Nobody'], cards: true, sport: 'tennis' });
  assert.ok(!ok);
  for (const word of ['goalkeeper', 'Nobody', 'cards', 'sport']) assert.match(out, new RegExp(word));
});

test('an ordinary shared link does not open setup', async () => {
  const { makeLink } = await import('../js/share.js');
  const shared = await readLink(await makeLink('https://substitutor.no/', { v: 1, players: [] }, null));
  assert.equal(shared.open, null);
});
