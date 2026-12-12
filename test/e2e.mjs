// Browser test of a whole match, on a phone-sized screen.
//
//   npm install && npm run e2e                                  # tests local files
//   BASE_URL=https://substitutor.no/ npm run e2e   # tests the live site
//
// Needs Chromium (CHROMIUM=/path/to/chromium if not /usr/bin/chromium).
// Screenshots go to test/screenshots/ (ignored by git).

import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('..', import.meta.url));
const shots = fileURLToPath(new URL('./screenshots', import.meta.url));
mkdirSync(shots, { recursive: true });

let server = null;
let base = process.env.BASE_URL;
if (!base) {
  server = spawn('python3', ['-m', 'http.server', '8765', '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  base = 'http://127.0.0.1:8765/';
  for (let i = 0; i < 50; i++) {
    try { await fetch(base); break; } catch { await new Promise((r) => setTimeout(r, 100)); }
  }
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const nativeDialogs = [];
  page.on('dialog', (d) => { nativeDialogs.push(d.type()); d.dismiss(); }); // the app should only use its own popups
  const popup = (name) => page.waitForTimeout(300).then(() => page.screenshot({ path: `${shots}/${name}.png` })); // after the fade-in
  const names = (sel) => page.$$eval(sel, (els) => els.map((e) => e.firstChild.textContent));

  await page.goto(base);
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  // Team
  for (const n of ['Mia', 'Anna', 'Ben', 'Carl', 'Dana', 'Erik']) {
    await page.fill('#new-player-name', n);
    await page.press('#new-player-name', 'Enter');
  }
  // Rename a misspelt player by tapping their name
  await page.fill('#new-player-name', 'Fai');
  await page.press('#new-player-name', 'Enter');
  await page.click('#team-list button.rename:has-text("Fai")');
  await page.waitForSelector('#ask-dialog[open]');
  assert.equal(await page.inputValue('#ask-input'), 'Fai');
  await page.fill('#ask-input', 'Fia');
  await page.click('#ask-ok');
  assert.deepEqual(await page.$$eval('#team-list button.rename', (b) => b.map((x) => x.textContent)), ['Mia', 'Anna', 'Ben', 'Carl', 'Dana', 'Erik', 'Fia']);
  await page.screenshot({ path: `${shots}/1-team.png`, fullPage: true });

  // Setup: 5 on the field incl. GK, substitution every 3 seconds, 2 at a time
  await page.click('#to-setup');
  await page.fill('#field-size', '5');
  await page.click('#gk-list label:has-text("Mia")');
  for (const n of ['Anna', 'Ben', 'Carl', 'Dana']) await page.click(`#starter-list label:has-text("${n}")`);
  await page.fill('#interval', '0.05');
  await page.fill('#per-sub', '2');
  assert.equal(await page.textContent('#setup-error'), '');
  await page.screenshot({ path: `${shots}/2-setup.png`, fullPage: true });
  await page.click('#start-match');
  // The clock waits for Start match, so the coach can set things up first
  assert.ok(await page.isVisible('#kickoff'));
  assert.ok(await page.isHidden('#countdown'));
  assert.ok(await page.isHidden('#pause'));
  assert.equal(await page.textContent('#clock-label'), 'Not started yet');
  await page.screenshot({ path: `${shots}/3-before-start.png`, fullPage: true });
  await page.waitForTimeout(700);
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('substitutor.match')).runningSince), null, 'the clock stands still');
  await page.click('#kickoff');
  assert.ok(await page.isHidden('#kickoff'));
  assert.ok(await page.isVisible('#pause'));
  await page.screenshot({ path: `${shots}/3-match.png`, fullPage: true });

  // Scheduled substitution
  await page.waitForSelector('#swap-dialog[open]', { timeout: 6000 });
  assert.equal(await page.textContent('#swap-title'), 'Substitution time!');
  await popup('4-prompt');
  await page.click('#swap-confirm');
  assert.deepEqual(await names('#field-list .name'), ['Mia', 'Carl', 'Dana', 'Erik', 'Fia']);
  assert.deepEqual(await names('#bench-list .name'), ['Anna', 'Ben']);

  // Reload keeps the match
  await page.reload();
  assert.ok(await page.isVisible('#screen-match'));

  // Injury: Carl goes out, a bench player comes on
  await page.click('#field-list li:nth-child(2) button');
  await page.click('#action-list button:has-text("Injured")');
  await popup('5-injury');
  await page.click('#swap-confirm');
  assert.deepEqual(await names('#out-list .name'), ['Carl']);
  // Rename during a match, from the player options
  await page.click('#out-list li button');
  await page.click('#action-list button:has-text("Rename")');
  await page.fill('#ask-input', 'Carlos');
  await page.click('#ask-ok');
  assert.deepEqual(await names('#out-list .name'), ['Carlos']);
  await page.click('#out-list li button');
  await page.click('#action-list button:has-text("Rename")');
  await page.fill('#ask-input', 'Carl');
  await page.click('#ask-ok');

  // Late player, pause, end
  await page.click('#add-late');
  await page.waitForSelector('#ask-dialog[open]');
  await popup('5-add-player');
  await page.fill('#ask-input', 'Late Lisa');
  await page.click('#ask-ok');
  assert.ok((await names('#bench-list .name')).includes('Late Lisa'));
  await page.click('#pause');
  assert.ok(await page.isVisible('#paused-badge'));
  // Restart the countdown: back to the full 3 seconds
  await page.click('#restart-countdown');
  assert.equal(await page.textContent('#countdown'), '0:03');
  await page.screenshot({ path: `${shots}/6-paused.png`, fullPage: true });

  // The next substitution: two coloured pairs, on the strip and in the list
  const savedPlan = () => page.evaluate(() => JSON.parse(localStorage.getItem('substitutor.match')).plan ?? null);
  assert.equal(await page.locator('#next-strip .pair').count(), 2);
  assert.equal(await page.locator('#field-list .next-num, #bench-list .next-num').count(), 4);
  // Change it: keep only the first pair
  await page.click('#next-strip');
  assert.equal(await page.textContent('#swap-title'), 'Next substitution');
  await page.click('#swap-rows .swap-row:nth-child(2) button.icon');
  await popup('15-next-edit');
  await page.click('#swap-confirm');
  assert.equal(await page.locator('#next-strip .pair').count(), 1);
  assert.equal((await savedPlan()).length, 1);
  // Back to the app's suggestion
  await page.click('#next-strip');
  await page.click('#swap-reset');
  assert.equal(await savedPlan(), null);
  assert.equal(await page.locator('#next-strip .pair').count(), 2);
  // It can be switched off (and on again) in the match settings
  await page.click('#settings-btn');
  await page.click('label:has(#set-show-next)');
  await page.click('#settings-done');
  assert.ok(await page.isHidden('#next-strip'));
  assert.equal(await page.locator('#field-list .next-num, #bench-list .next-num').count(), 0);
  await page.click('#settings-btn');
  await page.click('label:has(#set-show-next)');
  await page.click('#settings-done');
  assert.ok(await page.isVisible('#next-strip'));

  // Correct the match time: +2 min, and not back before the last change of players
  const before = await page.evaluate(() => JSON.parse(localStorage.getItem('substitutor.match')).clockMs);
  const countBefore = await page.textContent('#countdown');
  await page.click('#edit-time');
  await page.click('#time-dialog [data-step="60000"]');
  await page.click('#time-dialog [data-step="60000"]');
  await page.click('#time-save');
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem('substitutor.match')).clockMs);
  assert.equal(after - before, 120000);
  assert.equal(await page.textContent('#countdown'), countBefore, 'the countdown keeps its time');
  await page.click('#edit-time');
  for (let i = 0; i < 4; i++) await page.click('#time-dialog [data-step="-60000"]');
  assert.match(await page.textContent('#time-note'), /Can’t go back before/);
  await page.fill('#time-input', '0:01');
  assert.match(await page.textContent('#time-note'), /Can’t go back before/);
  await page.click('#time-cancel');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('substitutor.match')).clockMs), after);
  // Take the 2 minutes off again, so the minutes below stay as they were
  await page.click('#edit-time');
  await page.click('#time-dialog [data-step="-60000"]');
  await page.click('#time-dialog [data-step="-60000"]');
  await page.click('#time-save');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('substitutor.match')).clockMs), before);
  // The countdown can be changed too, on its own
  await page.click('#edit-time');
  await page.fill('#count-input', '100'); // no colon on Android's number keyboard
  await page.click('#time-dialog [data-count="10000"]');
  assert.equal(await page.textContent('#count-value'), '1:10');
  await popup('15-time');
  await page.click('#time-save');
  assert.equal(await page.textContent('#countdown'), '1:10');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('substitutor.match')).clockMs), before);

  // Half time: the break's own timer, then the 2nd half (no swaps) with a fresh countdown
  await page.click('#half-time');
  assert.equal(await page.textContent('#clock-label'), 'Half time');
  assert.ok(await page.isHidden('#half-time'));
  assert.equal(await page.textContent('#pause'), 'Start 2nd half');
  await page.screenshot({ path: `${shots}/15-half-time.png`, fullPage: true });
  await page.click('#pause');
  assert.equal(await page.textContent('#swap-title'), 'Swaps for the 2nd half');
  await page.click('#swap-skip');
  assert.equal(await page.textContent('#half-label'), '2nd half');
  assert.equal(await page.textContent('#pause'), 'Pause');
  await page.click('#pause'); // paused again for the steps below
  await page.click('#restart-countdown');

  // Move to another phone: the link opens the same match on a fresh phone
  await page.evaluate(() => (navigator.share = async ({ url }) => (window.sharedUrl = url)));
  await page.click('#share-match');
  const link = await page.waitForFunction(() => window.sharedUrl).then((h) => h.jsonValue());
  const phone2 = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  phone2.on('pageerror', (e) => errors.push(e.message));
  phone2.on('dialog', (d) => { nativeDialogs.push(d.type()); d.dismiss(); });
  await phone2.goto(link);
  await phone2.waitForSelector('#screen-match:not([hidden])');
  for (const list of ['#field-list', '#bench-list', '#out-list']) {
    assert.deepEqual(await phone2.$$eval(`${list} .name`, (els) => els.map((e) => e.firstChild.textContent)), await names(`${list} .name`));
  }
  assert.equal(await phone2.textContent('#match-time'), await page.textContent('#match-time'));
  assert.ok(await phone2.isVisible('#paused-badge'));
  assert.ok(!phone2.url().includes('#share='), 'the link stays in the address bar');
  await phone2.screenshot({ path: `${shots}/6-phone2.png`, fullPage: true });
  await phone2.close();

  // Theme button: Auto -> Light -> Dark, remembered after a reload
  const theme = () => page.evaluate(() => document.documentElement.dataset.theme ?? 'auto');
  assert.equal(await theme(), 'auto');
  await page.click('#theme-toggle');
  await page.click('#theme-toggle');
  assert.equal(await theme(), 'dark');
  await page.reload();
  assert.equal(await theme(), 'dark');
  await page.screenshot({ path: `${shots}/6-dark.png`, fullPage: true });
  await page.click('#swap-now');
  await popup('6-dark-popup');
  // Pick another player from our own list (not the phone's dropdown)
  await page.click('#swap-rows .pick-row:nth-child(2) button.picker');
  await page.waitForSelector('#pick-dialog[open]');
  await popup('6-dark-picker');
  await page.click('#pick-list button:has-text("Ben")');
  assert.match(await page.textContent('#swap-rows .pick-row:nth-child(2)'), /Ben/);
  await page.click('#swap-cancel');

  await page.click('#end-match');
  await page.waitForSelector('#ask-dialog[open]');
  await popup('7-end-ask');
  await page.click('#ask-ok');
  await popup('7-summary');
  await page.click('#summary-close');
  await page.waitForSelector('#screen-team', { state: 'visible', timeout: 2000 });

  // Past matches: the match is saved, and a forgotten end can be fixed (back to the last change at the earliest)
  await page.click('#to-history');
  await page.waitForSelector('#screen-history:not([hidden])');
  assert.equal(await page.$$eval('#history-list li', (l) => l.length), 1);
  await page.screenshot({ path: `${shots}/7-history.png`, fullPage: true });
  await page.click('#history-list li button');
  await page.waitForSelector('#match-dialog[open]');
  assert.equal(await page.$$eval('#match-players li', (l) => l.length), await page.$$eval('#summary-list li', (l) => l.length));
  await popup('7-past-match');
  const savedPast = () => page.evaluate(() => JSON.parse(localStorage.getItem('substitutor.history')).matches[0]);
  const pastBefore = await savedPast();
  if (pastBefore.earliest < pastBefore.lengthMs) {
    await page.click('#match-fix');
    await page.waitForSelector('#ask-dialog[open]');
    await page.fill('#ask-input', '0');
    await page.click('#ask-ok');
    const after = await savedPast();
    assert.equal(after.lengthMs, pastBefore.earliest);
    const lastMinutes = await page.evaluate(() => JSON.parse(localStorage.getItem('substitutor.team')).lastMinutes);
    for (const p of after.players) assert.equal(lastMinutes[p.id], p.ms, 'next starters use the fixed minutes');
  }
  await page.click('#match-close');
  await page.click('#history-back');
  await page.waitForSelector('#screen-team:not([hidden])');

  // Next match: players who played least are ticked as starters
  const ticked = () => page.$$eval('#starter-list label', (ls) => ls.filter((l) => l.querySelector('input').checked).map((l) => l.textContent));
  await page.click('#to-setup');
  const starters = await ticked();
  assert.equal(starters.length, 4);
  for (const n of ['Late Lisa', 'Erik', 'Fia']) assert.ok(starters.includes(n), `${n} should start`);
  for (const n of ['Mia', 'Dana', 'Carl']) assert.ok(!starters.includes(n), `${n} should rest`);
  assert.match(await page.textContent('#starter-note'), /played least/);
  await page.screenshot({ path: `${shots}/8-next-setup.png`, fullPage: true });
  // Changing a pick by hand stops the suggestion, and the link brings it back
  await page.click('#starter-list label:has-text("Erik")');
  assert.equal((await ticked()).length, 3);
  await page.click('#starter-note button');
  assert.deepEqual(await ticked(), starters);

  // Paste a shared link on a phone that already has a team: asks first, then carries on the match
  await page.click('#setup-back');
  await page.click('#paste-link');
  await page.waitForSelector('#ask-dialog[open]');
  await page.fill('#ask-input', `Here: ${link}`);
  await page.click('#ask-ok');
  await page.waitForFunction(() => document.querySelector('#ask-title').textContent === 'Load the shared team?');
  await popup('8-paste-ask');
  await page.click('#ask-ok');
  await page.waitForSelector('#screen-match:not([hidden])');
  assert.ok((await names('#bench-list .name')).includes('Late Lisa'));
  await page.screenshot({ path: `${shots}/8-pasted.png`, fullPage: true });
  await page.click('#end-match');
  await page.click('#ask-ok');
  await page.click('#summary-close');
  // Two past matches now; delete the newest (asks first)
  await page.click('#to-history');
  assert.equal(await page.$$eval('#history-list li', (l) => l.length), 2);
  await page.click('#history-list li:first-child button');
  await page.click('#match-delete');
  await page.waitForSelector('#ask-dialog[open]');
  await page.click('#ask-ok');
  assert.equal(await page.$$eval('#history-list li', (l) => l.length), 1);
  await page.click('#history-back');

  // Positions: switched on in setup, shown on the match screen, and two players can swap
  await page.click('#to-setup');
  await page.fill('#interval', '10');
  // Tapping a number box selects the number, so typing replaces it
  await page.$eval('#interval', (e) => e.blur()); // fill() above left it focused
  await page.click('#interval');
  await page.waitForTimeout(50); // a person is never this fast; the selection comes just after the tap
  await page.keyboard.type('12');
  assert.equal(await page.inputValue('#interval'), '12');
  await page.fill('#interval', '10');
  await page.click('label:has(#use-positions)');
  const posInputs = await page.$$('#position-list input');
  assert.equal(posInputs.length, 4);
  // Suggested names fill the empty boxes, and every box has the suggestions in its dropdown
  assert.deepEqual(await page.$$eval('#position-list input', (l) => l.map((i) => i.value)), ['Left back', 'Right back', 'Left forward', 'Right forward']);
  assert.ok((await page.$$eval('#position-suggestions option', (l) => l.length)) > 10);
  assert.equal(await page.getAttribute('#position-list input', 'list'), 'position-suggestions');
  for (const [i, n] of ['Left', 'Right', 'Middle', 'Front'].entries()) await posInputs[i].fill(n);
  const firstStarter = await page.textContent('#position-list .pos-row:nth-child(1) .pick-name');
  const thirdStarter = await page.textContent('#position-list .pos-row:nth-child(3) .pick-name');
  await page.click('#position-list .pos-row:nth-child(1) button.picker');
  await page.click(`#pick-list button:has-text("${thirdStarter}")`); // swaps the first and third
  assert.equal(await page.textContent('#position-list .pos-row:nth-child(3) .pick-name'), firstStarter);
  await page.screenshot({ path: `${shots}/10-positions-setup.png`, fullPage: true });
  await page.click('label:has(#use-field-view)');
  await page.click('#start-match');
  // The field view has its own small Start button
  await page.$eval('#match-pages', (e) => e.scrollTo({ left: e.clientWidth }));
  await page.waitForFunction(() => document.querySelector('#page-dots button:nth-child(2)').classList.contains('active'));
  await page.waitForFunction(() => { const e = document.querySelector("#match-pages"); return Math.abs(e.scrollLeft - e.clientWidth) < 2; });
  await page.waitForTimeout(300); // the page fits itself to the field after the swipe
  await page.locator("#field-page").screenshot({ path: `${shots}/10-field-before-start.png` });
  await page.click('#field-kickoff');
  assert.ok(await page.isHidden('#field-kickoff'));
  await page.$eval('#match-pages', (e) => e.scrollTo({ left: 0 }));
  await page.waitForFunction(() => document.querySelector('#page-dots button:nth-child(1)').classList.contains('active'));
  const posOf = (n) => page.textContent(`#field-list li:has-text("${n}") .badge.pos`);
  assert.equal(await posOf(thirdStarter), 'Left');
  assert.equal(await posOf(firstStarter), 'Middle');
  await page.click(`#field-list li:has-text("${thirdStarter}") button`);
  await page.click('#action-list button:has-text("Change position")');
  await page.waitForSelector('#pick-dialog[open]');
  await popup('10-positions-swap');
  await page.click(`#pick-list button:has-text("${firstStarter}")`);
  assert.equal(await posOf(thirdStarter), 'Middle');
  assert.equal(await posOf(firstStarter), 'Left');
  // Own swaps restart the countdown (on by default): 5 minutes are taken off it first
  const countdownLeft = () => page.evaluate(() => {
    const m = JSON.parse(localStorage.getItem('substitutor.match'));
    return m.nextSubAt - (m.clockMs + (m.runningSince == null ? 0 : Date.now() - m.runningSince));
  });
  await page.evaluate(() => {
    const m = JSON.parse(localStorage.getItem('substitutor.match'));
    m.nextSubAt -= 5 * 60000;
    localStorage.setItem('substitutor.match', JSON.stringify(m));
  });
  await page.reload();
  await page.waitForSelector('#screen-match:not([hidden])');
  assert.ok((await countdownLeft()) < 5.5 * 60000);
  // Substitute by position: the lists show positions, and the player who comes off keeps a grey "last position" tag on the bench
  await page.click('#swap-now');
  await page.click('#swap-rows .pick-row:nth-child(1) button.picker');
  await page.waitForSelector('#pick-dialog[open]');
  await page.click('#pick-list button:has-text("Front")');
  const frontPlayer = await page.$eval('#swap-rows .pick-row:nth-child(1) .pick-name', (e) => e.firstChild.textContent);
  await popup('10-positions-swap-popup');
  await page.click('#swap-confirm');
  assert.ok((await countdownLeft()) > 9.9 * 60000, 'Swap now started a full countdown');
  assert.equal(await page.textContent(`#bench-list li:has-text("${frontPlayer}") .badge.last`), 'Front');
  assert.equal(await page.$$eval('#field-list .badge.pos', (b) => b.filter((x) => x.textContent === 'Front').length), 1);
  assert.ok(await page.isVisible('#last-pos-hint'));
  // Rotate positions (in the cog): at half time two come off, and the two who stay move to other positions
  await page.click('#settings-btn');
  await page.waitForSelector('#settings-dialog[open]');
  assert.ok(await page.isVisible('#set-rotate-option'));
  await page.click('label:has(#set-rotate)');
  await page.fill('#set-per-sub', '2');
  await page.click('#settings-done');
  const posMap = () => page.$$eval('#field-list li', (lis) => Object.fromEntries(lis.filter((li) => li.querySelector('.badge.pos')).map((li) => [li.querySelector('.name').firstChild.textContent, li.querySelector('.badge.pos').textContent])));
  const beforeRotate = await posMap();
  await page.click('#half-time');
  await page.click('#pause');
  await page.waitForSelector('#swap-dialog[open]');
  await page.click('#swap-confirm');
  const afterRotate = await posMap();
  const stayed = Object.keys(afterRotate).filter((n) => n in beforeRotate);
  assert.equal(stayed.length, 2);
  for (const n of stayed) assert.notEqual(afterRotate[n], beforeRotate[n], `${n} moved to another position`);
  assert.match(await page.textContent('#toast'), /New positions:/);
  await page.screenshot({ path: `${shots}/10-positions-rotated.png`, fullPage: true });

  // Field view: swipe left to see the positions on a field, with the bench beside it
  assert.ok(await page.isVisible('#page-dots'));
  await page.$eval('#match-pages', (e) => e.scrollTo({ left: e.clientWidth }));
  await page.waitForFunction(() => document.querySelector('#page-dots button:nth-child(2)').classList.contains('active'));
  const markers = () => page.$$eval('#pitch-markers .marker', (ms) => ms.map((m) => m.innerText.replace(/\s+/g, ' ').trim()));
  const onField = await markers();
  assert.equal(onField.length, 5);
  assert.ok(onField.includes('GK Mia'));
  assert.ok(onField.includes(`Front Anna`) || onField.some((m) => m.startsWith('Front ')));
  // Positions start where their names suggest: Front near the top, Left left of Right
  const top = (n) => page.$eval(`#pitch-markers .marker:nth-child(${n})`, (m) => parseFloat(m.style.top));
  const leftOf = (n) => page.$eval(`#pitch-markers .marker:nth-child(${n})`, (m) => parseFloat(m.style.left));
  assert.ok((await top(5)) < (await top(4)) && (await leftOf(2)) < (await leftOf(3)));
  assert.ok((await page.$$eval('#field-bench .bench-name', (b) => b.map((x) => x.textContent))).includes(frontPlayer));
  assert.equal(await page.$eval('#match-pages', (e) => e.scrollLeft), 390);
  await page.screenshot({ path: `${shots}/11-field.png` });
  // The screen ends after the bench, not as far down as the (longer) list
  await page.waitForTimeout(300); // the box is cut to the field once the swipe has settled
  const room = await page.evaluate(() => document.documentElement.scrollHeight - document.querySelector('#field-page').getBoundingClientRect().bottom - scrollY);
  assert.ok(room < 60, `${room}px of empty space below the field view`);
  // Press and hold "Left", then drag it to the top-left; it's remembered
  const left = await page.$('#pitch-markers .marker:nth-child(2)');
  const lb = await left.boundingBox();
  const pb = await (await page.$('#pitch')).boundingBox();
  await page.mouse.move(lb.x + lb.width / 2, lb.y + lb.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(600);
  await page.mouse.move(pb.x + pb.width * 0.2, pb.y + pb.height * 0.3, { steps: 5 });
  await page.screenshot({ path: `${shots}/11-field-drag.png` });
  await page.mouse.up();
  await page.waitForTimeout(100);
  assert.ok(!(await page.isVisible('#action-dialog')), 'letting go after a drag should not open the player options');
  // Now arranging: everything wiggles, and another position can be dragged without holding
  assert.ok(await page.$eval('#pitch', (e) => e.classList.contains('arranging')));
  assert.ok(await page.$eval('#pitch-markers .marker:nth-child(3)', (e) => getComputedStyle(e).animationName === 'wiggle'));
  const right = await page.$('#pitch-markers .marker:nth-child(3)');
  const rb = await right.boundingBox();
  await page.mouse.move(rb.x + rb.width / 2, rb.y + rb.height / 2);
  await page.mouse.down();
  await page.mouse.move(pb.x + pb.width * 0.8, pb.y + pb.height * 0.3, { steps: 5 });
  await page.mouse.up();
  await page.click('#field-done');
  assert.ok(!(await page.$eval('#pitch', (e) => e.classList.contains('arranging'))));
  // A quick drag without holding moves nothing
  const front = await page.$('#pitch-markers .marker:nth-child(5)');
  const fb = await front.boundingBox();
  await page.mouse.move(fb.x + fb.width / 2, fb.y + fb.height / 2);
  await page.mouse.down();
  await page.mouse.move(fb.x + 80, fb.y + 80, { steps: 3 });
  await page.mouse.up();
  assert.deepEqual(await front.boundingBox(), fb);
  // A quick tap still opens the player options
  await page.click('#pitch-markers .marker:nth-child(1)');
  await page.waitForSelector('#action-dialog[open]');
  await page.click('#action-list button:has-text("Cancel")');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('substitutor.team')).settings.layout.spots);
  assert.ok(Math.abs(saved[0].x - 0.2) < 0.03 && Math.abs(saved[0].y - 0.3) < 0.03, `saved ${JSON.stringify(saved[0])}`);
  assert.ok(Math.abs(saved[1].x - 0.8) < 0.03 && Math.abs(saved[1].y - 0.3) < 0.03, `saved ${JSON.stringify(saved[1])}`);
  // Swap by tapping, like Fantasy Premier League: "Swap with…" lights up the others, and a tap swaps
  const nameAt = (n) => page.textContent(`#pitch-markers .marker:nth-child(${n}) .marker-name`);
  const [leftName, frontName] = [await nameAt(2), await nameAt(5)];
  await page.click('#pitch-markers .marker:nth-child(2)');
  await page.click('#action-list button:has-text("Swap with")');
  assert.ok(await page.$eval('#pitch-markers .marker:nth-child(2)', (e) => e.classList.contains('selected')));
  assert.equal(await page.$$eval('#pitch-markers .marker.target', (m) => m.length), 4, 'the goalkeeper and the three other positions');
  assert.ok((await page.$$eval('#field-bench button.target', (b) => b.length)) > 0, 'the bench lights up too');
  assert.equal(await page.textContent('#field-done'), 'Cancel');
  await page.screenshot({ path: `${shots}/11-field-swap.png` });
  await page.click('#pitch-markers .marker:nth-child(5)');
  assert.equal(await nameAt(2), frontName);
  assert.equal(await nameAt(5), leftName);
  assert.ok(await page.isHidden('#field-done'));
  // ...and from the field to the bench: a substitution, the new player takes the spot
  const benchName = await page.textContent('#field-bench li:first-child .bench-name');
  await page.click('#pitch-markers .marker:nth-child(2)');
  await page.click('#action-list button:has-text("Swap with")');
  await page.click('#field-bench li:first-child button');
  assert.equal(await nameAt(2), benchName);
  assert.ok((await page.$$eval('#field-bench .bench-name', (b) => b.map((x) => x.textContent))).includes(frontName));
  // A tap on the empty field cancels
  await page.click('#pitch-markers .marker:nth-child(3)');
  await page.click('#action-list button:has-text("Swap with")');
  await page.mouse.click(pb.x + pb.width * 0.5, pb.y + pb.height * 0.05);
  assert.equal(await page.$$eval('#pitch-markers .marker.selected, #pitch-markers .marker.target', (m) => m.length), 0);
  await page.$eval('#match-pages', (e) => e.scrollTo({ left: 0 }));
  await page.screenshot({ path: `${shots}/10-positions-match.png`, fullPage: true });

  // Score and cards: switched on in the cog, a third page with goals for both teams and cards
  await page.click('#settings-btn');
  await page.click('label:has(#set-use-score)');
  await page.fill('#set-team-name', 'Lions');
  await page.fill('#set-opponent', 'Tigers');
  await page.click('label:has(#set-use-cards)');
  await page.click('#settings-done');
  assert.equal(await page.locator('#page-dots button').count(), 3);
  assert.equal(await page.textContent('#clock-score'), '0–0');
  await page.click('#clock-score'); // goes to the score page
  await page.waitForFunction(() => document.querySelector('#page-dots button:nth-child(3)').classList.contains('active'));
  assert.equal(await page.textContent('#us-name'), 'Lions');
  const scorer = (await names('#field-list .name'))[1];
  await page.click('#goal-us');
  await page.click(`#pick-list button:has-text("${scorer}")`);
  await page.click('#goal-them');
  await page.click('#goal-us');
  await page.click('#pick-list button:has-text("Own goal by Tigers")');
  assert.equal(await page.textContent('#us-score'), '2');
  assert.equal(await page.textContent('#them-score'), '1');
  assert.equal(await page.textContent('#clock-score'), '2–1');
  assert.deepEqual(await page.$$eval('#event-list .ev-score', (e) => e.map((x) => x.textContent)), ['1–0', '1–1', '2–1']);
  assert.equal(await page.textContent(`#field-list li:has-text("${scorer}") .badge.goals`), '1 goal');
  // Tap an event to delete it
  await page.click('#event-list li:nth-child(3) button');
  await page.click('#action-list button:has-text("Delete")');
  assert.equal(await page.textContent('#clock-score'), '1–1');
  // Two yellows for a bench player: a red, out of the match for good
  const benched = (await names('#bench-list .name'))[0];
  for (let i = 0; i < 2; i++) {
    await page.click('#card-yellow');
    await page.click(`#pick-list button:has-text("${benched}")`);
  }
  assert.ok((await names('#out-list .name')).includes(benched));
  assert.equal(await page.locator('#event-list .card.red').count(), 1);
  // A red card on the field: asks, and someone comes on in their place
  const redField = (await names('#field-list .name'))[2];
  await page.click('#card-red');
  await page.click(`#pick-list button:has-text("${redField}")`);
  await page.waitForSelector('#ask-dialog[open]');
  assert.equal(await page.textContent('#ask-cancel'), 'Play one short');
  await popup('16-red-card-ask');
  await page.click('#ask-ok');
  await page.waitForSelector('#swap-dialog[open]');
  await page.click('#swap-confirm');
  assert.ok((await names('#out-list .name')).includes(redField));
  assert.equal(await page.locator('#field-list li').count(), 5, 'still a full team');
  await page.screenshot({ path: `${shots}/16-score.png`, fullPage: true });
  // Sent off for good: no way back to the bench
  await page.$eval('#match-pages', (e) => e.scrollTo({ left: 0 }));
  await page.click(`#out-list li:has-text("${redField}") button`);
  assert.equal(await page.locator('#action-list button:has-text("Back to bench")').count(), 0);
  await page.click('#action-list button:has-text("Cancel")');
  // For cold hands: auto swap confirms a substitution by itself, glove mode makes a tap anywhere confirm
  await page.click('#settings-btn');
  await page.waitForSelector('#settings-dialog[open]');
  assert.ok(await page.isHidden('#set-auto-sec-row'));
  await page.click('label:has(#set-auto-swap)');
  await page.fill('#set-auto-sec', '3');
  await page.click('label:has(#set-glove)');
  await page.click('#settings-done');
  assert.ok(await page.evaluate(() => document.body.classList.contains('glove')));
  const dueNow = async () => {
    await page.evaluate(() => {
      const m = JSON.parse(localStorage.getItem('substitutor.match'));
      m.nextSubAt = 0;
      localStorage.setItem('substitutor.match', JSON.stringify(m));
    });
    await page.reload();
    await page.waitForSelector('#swap-dialog[open]');
  };
  const benchBefore = await names('#bench-list .name');
  await dueNow();
  assert.match(await page.textContent('#swap-auto'), /Swapping automatically in \d s · Tap anywhere to confirm/);
  assert.ok((await page.$eval('#swap-confirm', (b) => b.offsetHeight)) >= 120, 'a big Done button in glove mode');
  await popup('17-auto-swap');
  await page.waitForSelector('#swap-dialog', { state: 'hidden', timeout: 6000 }); // confirmed by itself
  assert.match(await page.textContent('#toast'), /Swapped automatically: .+ in for /);
  assert.notDeepEqual(await names('#bench-list .name'), benchBefore);
  // Touching a player stops the countdown; then a tap outside the popup confirms
  await dueNow();
  await page.click('#swap-rows .pick-row:nth-child(1) button.picker');
  await page.click('#pick-cancel');
  assert.doesNotMatch(await page.textContent('#swap-auto'), /automatically/);
  await page.waitForTimeout(3500);
  assert.ok(await page.isVisible('#swap-dialog'), 'no auto swap after a touch');
  const benchMid = await names('#bench-list .name');
  await page.mouse.click(5, 5);
  await page.waitForSelector('#swap-dialog', { state: 'hidden' });
  assert.notDeepEqual(await names('#bench-list .name'), benchMid);
  await page.screenshot({ path: `${shots}/17-glove.png`, fullPage: true });
  // The reloads above open the popup before any tap, so the browser blocks its vibration; that's only the test
  for (let i = errors.length - 1; i >= 0; i--) if (errors[i].includes('navigator.vibrate')) errors.splice(i, 1);
  await page.click('#settings-btn');
  await page.waitForSelector('#settings-dialog[open]');
  await page.click('label:has(#set-auto-swap)');
  await page.click('label:has(#set-glove)');
  await page.click('#settings-done');

  // Keyboard shortcuts (an iPad keyboard): the list in the cog only shows once a key has been pressed
  await page.click('#settings-btn');
  assert.ok(await page.isHidden('#shortcuts'));
  await page.click('#settings-done');
  await page.keyboard.press('Space');
  assert.ok(await page.isVisible('#paused-badge'), 'Space pauses');
  await page.keyboard.press('Space');
  assert.ok(await page.isHidden('#paused-badge'), 'Space resumes');
  const benchKeys = await names('#bench-list .name');
  await page.keyboard.press('s');
  await page.waitForSelector('#swap-dialog[open]');
  await page.keyboard.press('Escape'); // your own swap: Esc closes it
  await page.waitForSelector('#swap-dialog', { state: 'hidden' });
  assert.deepEqual(await names('#bench-list .name'), benchKeys);
  await page.keyboard.press('s');
  await page.waitForSelector('#swap-dialog[open]');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#swap-dialog', { state: 'hidden' });
  assert.notDeepEqual(await names('#bench-list .name'), benchKeys);
  await dueNow();
  const benchDue = await names('#bench-list .name');
  await page.keyboard.press('Escape'); // a planned substitution: Esc skips it
  await page.waitForSelector('#swap-dialog', { state: 'hidden' });
  assert.deepEqual(await names('#bench-list .name'), benchDue);
  for (let i = errors.length - 1; i >= 0; i--) if (errors[i].includes('navigator.vibrate')) errors.splice(i, 1);
  await page.click('#settings-btn');
  assert.ok(await page.isVisible('#shortcuts'));
  await page.fill('#set-interval', '5'); // typing a number isn't a shortcut
  await page.focus('#set-interval');
  await page.keyboard.press('s');
  assert.ok(await page.isHidden('#swap-dialog'));
  await page.click('#settings-cancel');
  // The cog: change settings during the match
  assert.ok(await page.isVisible('#settings-btn'));
  assert.ok(await page.isHidden('#lang-toggle'), 'no language flag on the match screen');
  await page.click('#settings-btn');
  await page.waitForSelector('#settings-dialog[open]');
  await popup('12-match-settings');
  await page.fill('#set-position-list input >> nth=0', 'Venstre back');
  assert.ok((await page.$$eval('#field-list .badge.pos', (b) => b.map((x) => x.textContent))).includes('Venstre back'));
  await page.fill('#set-interval', '3');
  await page.click('label:has(#set-use-positions)');
  assert.equal(await page.$$eval('#field-list .badge.pos', (b) => b.length), 0);
  assert.ok(await page.isHidden('#set-field-view-option'));
  await page.click('label:has(#set-use-positions)');
  assert.equal(await page.$$eval('#field-list .badge.pos', (b) => b.length), 4);
  // Sport and colour for the field view: a sport brings its own colour, which can be changed
  assert.ok(await page.isVisible('#set-field-style'));
  await page.click('#set-field-style button.picker');
  await page.click('#pick-list button:has-text("Ice hockey")');
  assert.equal(await page.$eval('#field-page', (e) => e.dataset.pitchColor), 'ice');
  assert.ok(await page.$eval('#pitch-lines', (e) => e.querySelectorAll('.thick').length === 3));
  await page.click('#set-field-style .swatch[aria-label="Red"]');
  assert.equal(await page.$eval('#field-page', (e) => e.dataset.pitchColor), 'red');
  await popup('12-match-settings-field');
  await page.click('#set-field-style button.picker');
  await page.click('#pick-list button:has-text("Football")');
  assert.equal(await page.$eval('#field-page', (e) => e.dataset.pitchColor), 'green');
  await page.click('#settings-done');
  assert.ok(!(await page.isVisible('#settings-dialog')));
  const stored = await page.evaluate(() => ({ team: JSON.parse(localStorage.getItem('substitutor.team')).settings, match: JSON.parse(localStorage.getItem('substitutor.match')).settings }));
  assert.equal(stored.match.intervalMs, 180000);
  assert.equal(stored.match.positions[0], 'Venstre back');
  assert.equal(stored.team.intervalMin, 3);
  assert.equal(stored.team.positions[0], 'Venstre back');
  // Cancel undoes the changes made since the popup opened, and Done stays in view without scrolling
  await page.click('#settings-btn');
  await page.waitForSelector('#settings-dialog[open]');
  assert.ok(await page.$eval('#settings-done', (b) => b.getBoundingClientRect().bottom <= innerHeight));
  await page.fill('#set-interval', '7');
  await page.fill('#set-position-list input >> nth=0', 'Midtstopper');
  await page.click('label:has(#set-use-positions)');
  await page.click('#settings-cancel');
  assert.ok(!(await page.isVisible('#settings-dialog')));
  assert.equal(await page.$$eval('#field-list .badge.pos', (b) => b.length), 4);
  const kept = await page.evaluate(() => ({ team: JSON.parse(localStorage.getItem('substitutor.team')).settings, match: JSON.parse(localStorage.getItem('substitutor.match')).settings }));
  assert.equal(kept.match.intervalMs, 180000);
  assert.equal(kept.match.positions[0], 'Venstre back');
  assert.equal(kept.team.intervalMin, 3);
  await page.click('#end-match');
  await page.click('#ask-ok');
  await page.click('#summary-close');
  await page.waitForSelector('#settings-btn', { state: 'hidden' }); // the cog is only on the match screen

  // Installable, and opens without internet
  const manifest = await (await page.request.get(new URL('manifest.webmanifest', base).href)).json();
  assert.equal(manifest.display, 'standalone');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.context().setOffline(true);
  await page.reload();
  assert.ok(await page.isVisible('#screen-team'));
  assert.equal(await page.$$eval('#team-list li', (li) => li.length), 8);
  await page.context().setOffline(false);
  // Chrome's own check finds nothing missing (the test browser is always incognito, which Chrome never installs from)
  const cdp = await page.context().newCDPSession(page);
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
  assert.deepEqual(installabilityErrors.map((e) => e.errorId).filter((id) => id !== 'in-incognito'), [], 'the page is not installable');
  for (const icon of manifest.icons) assert.ok((await page.request.get(new URL(icon.src, base).href)).ok, `icon ${icon.src} is missing`);
  // No install prompt from Chrome here, so no install card
  assert.ok(await page.$eval('#install-card', (e) => e.hidden));

  // iPhone: the install card shows, and its button explains Safari's Share → Add to Home Screen
  const iphone = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  });
  iphone.on('pageerror', (e) => errors.push(e.message));
  await iphone.goto(base);
  await iphone.waitForSelector('#install-card:not([hidden])');
  await iphone.screenshot({ path: `${shots}/9-install-card.png` });
  await iphone.click('#install-btn');
  await iphone.waitForSelector('#ios-install-dialog[open]');
  await iphone.waitForTimeout(300);
  await iphone.screenshot({ path: `${shots}/9-install-iphone.png` });
  await iphone.click('#ios-install-close');
  // "Not now" is remembered
  await iphone.click('#install-hide');
  await iphone.reload();
  assert.ok(await iphone.$eval('#install-card', (e) => e.hidden));

  // Norwegian: its own address, the page and the app's messages in Norwegian, and the flags switch back
  const norsk = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'en-GB' });
  norsk.on('pageerror', (e) => errors.push(e.message));
  await norsk.goto(new URL('?lang=no', base).href);
  assert.equal(await norsk.getAttribute('html', 'lang'), 'nb');
  assert.equal(await norsk.textContent('#screen-team h2'), 'Spillere');
  assert.ok((await norsk.title()).includes('rettferdige bytter'));
  assert.ok((await norsk.getAttribute('meta[name="description"]', 'content')).startsWith('Gratis app'));
  assert.ok(await norsk.isVisible('#team-empty .intro'));
  assert.equal(await norsk.getAttribute('.source-link a', 'href'), 'https://github.com/dbugger85/substitutor');
  assert.equal(await norsk.textContent('.source-link a'), 'Åpen kildekode – bidra på GitHub');
  assert.ok((await norsk.getAttribute('#lang-toggle', 'aria-label')).startsWith('Språk: Norsk'));
  await norsk.screenshot({ path: `${shots}/13-norsk-team.png` });
  for (const name of ['Ola', 'Kari', 'Per']) {
    await norsk.fill('#new-player-name', name);
    await norsk.press('#new-player-name', 'Enter');
  }
  await norsk.click('#to-setup');
  assert.equal(await norsk.textContent('#screen-setup h2'), 'Kampoppsett');
  // Only 3 players: the default 5 on the field drops to 3, so the setup works without typing
  assert.equal(await norsk.inputValue('#field-size'), '3');
  assert.equal(await norsk.textContent('#setup-error'), 'Velg en målvakt.');
  await norsk.screenshot({ path: `${shots}/13-norsk-setup.png`, fullPage: true });
  await norsk.click('#setup-back');
  // The choice is remembered without ?lang=, and the flag switches to English (and isn't on the match screen)
  await norsk.goto(base);
  assert.equal(await norsk.textContent('#screen-team h2'), 'Spillere');
  await norsk.click('#lang-toggle');
  await norsk.waitForURL(/lang=en/);
  assert.equal(await norsk.textContent('#screen-team h2'), 'Players');
  // English is the default for a phone in English
  await norsk.evaluate(() => localStorage.removeItem('substitutor.lang'));
  await norsk.goto(base);
  assert.equal(await norsk.textContent('#screen-team h2'), 'Players');

  // Tablets: upright a bit bigger (at least as many rows as a phone) in one wide column; sideways the normal size with the list and field side by side
  const tabletTeam = () => {
    const names = ['Nora', 'Emil', 'Jakob', 'Ella', 'Noah', 'Sofie', 'Lukas', 'Ingrid', 'Oskar'];
    const starters = names.slice(1, 7);
    localStorage.clear();
    localStorage.setItem('substitutor.lang', 'en');
    localStorage.setItem('substitutor.installHidden', '1');
    localStorage.setItem('substitutor.team', JSON.stringify({ v: 1, players: names.map((n) => ({ id: n, name: n })), settings: { fieldSize: 7, intervalMin: 5, perSub: 2, gkId: 'Nora', starterIds: starters, usePositions: true, positions: ['Left back', 'Right back', 'Midfield', 'Left wing', 'Right wing', 'Striker'], posIds: starters, fieldView: true } }));
  };
  for (const [label, width, height, cssWidth] of [['portrait', 820, 1180, 713], ['landscape', 1180, 820, 1180]]) {
    const tablet = await browser.newPage({ viewport: { width, height }, screen: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    tablet.on('pageerror', (e) => errors.push(e.message));
    await tablet.goto(base);
    await tablet.evaluate(tabletTeam);
    await tablet.reload();
    assert.ok(Math.abs((await tablet.evaluate(() => innerWidth)) - cssWidth) <= 1, `${label}: page width ${await tablet.evaluate(() => innerWidth)}`);
    assert.ok((await tablet.evaluate(() => innerHeight)) >= Math.min(844, height), `${label}: at least as many rows as a phone (or the normal size, if the screen is shorter)`);
    await tablet.click('#to-setup');
    await tablet.click('#start-match');
    await tablet.waitForTimeout(300);
    if (label === 'landscape') await tablet.screenshot({ path: `${shots}/14-ipad-before-start.png` });
    await tablet.click('#kickoff');
    await tablet.waitForTimeout(300);
    await tablet.screenshot({ path: `${shots}/14-ipad-${label}.png` });
    const sideBySide = await tablet.evaluate(() => {
      const list = document.querySelector('#clock').getBoundingClientRect();
      const field = document.querySelector('#pitch').getBoundingClientRect();
      return field.left > list.right && field.right <= innerWidth && field.width > 0 && field.top < innerHeight;
    });
    assert.equal(sideBySide, label === 'landscape', `${label}: field beside the list`);
    assert.equal(await tablet.isVisible('#page-dots'), label === 'portrait');
    if (label === 'portrait') {
      // Upright: swipe to the field; the whole field and the bench (a column beside it) fit on the screen
      await tablet.$eval('#match-pages', (e) => e.scrollTo({ left: e.clientWidth }));
      await tablet.waitForTimeout(500);
      const fits = await tablet.evaluate(() => {
        const f = document.querySelector('#pitch').getBoundingClientRect();
        const b = document.querySelector('#field-page .field-bench').getBoundingClientRect();
        return f.bottom <= innerHeight && b.left > f.right && b.top < f.bottom;
      });
      assert.ok(fits, 'portrait: whole field with the bench beside it');
      await tablet.click('#bench-side');
      assert.ok(await tablet.evaluate(() => document.querySelector('#field-page .field-bench').getBoundingClientRect().right < document.querySelector('#pitch').getBoundingClientRect().left), 'the bench moves to the left');
      await tablet.screenshot({ path: `${shots}/14-ipad-portrait-field.png` });
      await tablet.click('#bench-side');
      await tablet.$eval('#match-pages', (e) => e.scrollTo({ left: 0 }));
      await tablet.waitForTimeout(500);
    }
    if (label === 'landscape') {
      // The whole field fits on the screen, with no bench under it (the list has it), and positions can still be arranged
      assert.ok(await tablet.evaluate(() => document.querySelector('#pitch').getBoundingClientRect().bottom <= innerHeight));
      assert.ok(await tablet.isHidden('.field-bench'));
      // Only the list scrolls: the page stays put, and the clock (with ↻) stays in view at the bottom of the list
      assert.ok(await tablet.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1), 'the page itself does not scroll');
      await tablet.$eval('.match-scroll', (e) => e.scrollTo({ top: e.scrollHeight }));
      await tablet.waitForTimeout(100);
      assert.ok(await tablet.evaluate(() => {
        const r = (s) => document.querySelector(s).getBoundingClientRect();
        return r('#clock').top >= 0 && r('#restart-countdown').bottom <= r('#clock').bottom && r('#share-match').bottom <= innerHeight;
      }), 'clock pinned, last button reachable');
      await tablet.click('#restart-countdown');
      await tablet.waitForSelector('#toast:not([hidden])');
      assert.ok((await tablet.$eval('#clock', (e) => e.getBoundingClientRect().height)) < 150, 'the clock is one compact row');
      const m = await (await tablet.$('#pitch-markers .marker:nth-child(2)')).boundingBox();
      const pb = await (await tablet.$('#pitch')).boundingBox();
      await tablet.mouse.move(m.x + m.width / 2, m.y + m.height / 2);
      await tablet.mouse.down();
      await tablet.waitForTimeout(600);
      await tablet.mouse.move(pb.x + pb.width * 0.3, pb.y + pb.height * 0.6, { steps: 5 });
      await tablet.mouse.up();
      const spot = await tablet.evaluate(() => JSON.parse(localStorage.getItem('substitutor.team')).settings.layout.spots[0]);
      assert.ok(Math.abs(spot.x - 0.3) < 0.03 && Math.abs(spot.y - 0.6) < 0.03, `dragged to ${JSON.stringify(spot)}`);
      // Done is on the screen
      await tablet.screenshot({ path: `${shots}/14-ipad-${label}-arranging.png` });
      assert.ok(await tablet.$eval('#field-done', (e) => e.getBoundingClientRect().bottom <= innerHeight), 'Done is on the screen');
      await tablet.click('#field-done');
      // With the score on too: a Field | Score switch above the field picks which one shows
      await tablet.click('#settings-btn');
      await tablet.click('label:has(#set-use-score)');
      await tablet.click('#settings-done');
      assert.ok(await tablet.isVisible('#field-page .side-switch'));
      await tablet.click('#field-page .side-switch button:has-text("Score")');
      assert.ok(await tablet.isVisible('#goal-us'));
      assert.ok(await tablet.isHidden('#pitch'));
      await tablet.click('#goal-them');
      await tablet.screenshot({ path: `${shots}/14-ipad-${label}-score.png` });
      await tablet.click('#score-page .side-switch button:has-text("Field")');
      assert.ok(await tablet.isVisible('#pitch'));
    }
    await tablet.close();
  }
  // A phone keeps the normal size
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await phone.goto(base);
  assert.equal(await phone.evaluate(() => innerWidth), 390);
  // A tap on the field view (no swipe) must not leave empty space to scroll into below it (owner's report 2026-12-12)
  await phone.evaluate(() => {
    const names = ['Magnus', 'Emil', 'Edvard', 'Edvin', 'Otto', 'Bo', 'Liam'];
    const on = ['Otto', 'Edvard', 'Edvin', 'Emil'];
    localStorage.setItem('substitutor.installHidden', '1');
    localStorage.setItem('substitutor.team', JSON.stringify({ v: 1, players: names.map((n) => ({ id: n, name: n })), settings: { fieldSize: 5, gkId: 'Magnus', starterIds: on, usePositions: true, positions: ['Back', 'Left', 'Right', 'Front'], posIds: on, fieldView: true, perSub: 2 } }));
  });
  await phone.reload();
  await phone.click('#to-setup');
  await phone.click('#start-match');
  await phone.click('#kickoff');
  await phone.$eval('#match-pages', (e) => e.scrollTo({ left: e.clientWidth }));
  await phone.waitForTimeout(400);
  const below = () => phone.evaluate(() => document.documentElement.scrollHeight - (document.querySelector('#field-page').getBoundingClientRect().bottom + scrollY));
  assert.ok((await below()) < 60);
  await phone.touchscreen.tap(200, 830);
  await phone.waitForTimeout(400);
  assert.ok((await below()) < 60, `${await below()}px of empty space below the field view after a tap`);
  await phone.close();

  assert.deepEqual(errors, []);
  assert.deepEqual(nativeDialogs, [], 'the browser\'s own popups were used');
  console.log(`✔ e2e passed against ${base} (screenshots in test/screenshots/)`);
} finally {
  await browser.close();
  server?.kill();
}
