'use strict';
// Runs the real window against the stand-in server. Usage: xvfb-run node test/e2e.js [shots folder]
const { _electron } = require('playwright-core');
const assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { start } = require('./mock');
const shots = process.argv[2];
(async () => {
  const mock = await start({ seconds: 6 });
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'aloha-'));
  const run = async () => {
    const app = await _electron.launch({ args: ['.', '--no-sandbox', '--password-store=basic', '--use-gl=swiftshader'], env: { ...process.env, ALOHA_MOCK: mock.base, ALOHA_DATA: data } });
    const page = await app.firstWindow(); page.setDefaultTimeout(12000);
    const errors = []; page.on('pageerror', (e) => errors.push(e.stack)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    return { app, page, errors };
  };
  let { app, page, errors } = await run();
  const shot = async (name) => { if (shots) { await page.waitForTimeout(350); await page.screenshot({ path: path.join(shots, name + '.png') }); } };
  page.on('close', () => {}); global.dump = async () => { await page.screenshot({ path: path.join(shots || os.tmpdir(), 'err.png') }); console.log(errors, await page.evaluate(() => JSON.stringify([route, document.querySelector('#view').innerText.slice(0, 200), document.querySelectorAll('#view .row').length, document.getElementById('toast').innerText]))); };
  const step = (name) => console.log('ok  ' + name);
  const playing = (title) => page.waitForFunction((t) => { const a = document.getElementById('audio'); return !a.paused && a.currentTime > 0.1 && document.title.startsWith(t); }, title);
  const title = () => page.evaluate(() => document.querySelector('#player b').textContent);

  await page.waitForSelector('.welcome'); await shot('1-welcome');
  assert.equal(await page.evaluate(() => typeof require + typeof process), 'undefinedundefined');
  await page.click('text=Sign in with Yandex');
  await page.waitForSelector('text=Made for you'); await page.waitForSelector('.filters select'); step('sign in and home');

  await page.click('[aria-label="Play My Wave"]');
  await playing('Paper Lanterns'); await shot('2-home');
  assert.ok(mock.log.some((l) => l.p.endsWith('/feedback') && l.body.includes('trackStarted'))); step('My Wave plays');
  for (let i = 0; i < 7; i++) { const before = await title(); await page.click('[aria-label="Next"]'); await page.waitForFunction((b) => document.querySelector('#player b').textContent !== b && !player.loading, before); }
  assert.ok(await page.evaluate(() => player.queue.length >= 10)); assert.ok(mock.log.some((l) => l.body?.includes('"skip"'))); step('My Wave keeps going past the first batch');
  await page.selectOption('.filters select >> nth=1', 'settingMoodEnergy:calm');
  await page.waitForFunction(() => player.stationSeeds?.length === 2 && !player.loading); step('mood filter restarts the wave');

  await page.click('nav >> text=Liked songs'); await page.waitForSelector('.row'); assert.equal(await page.locator('.row').count(), 9);
  await page.locator('.row .num').nth(1).click(); await playing('Северный ветер'); await shot('3-liked');
  await page.locator('.row [data-like]').nth(1).click(); await page.waitForTimeout(200); assert.ok(!mock.state.liked.includes(2));
  assert.equal(await page.locator('#player [data-like]').getAttribute('aria-pressed'), 'false'); step('unlike updates Yandex and the player bar');
  await page.keyboard.press('Escape'); await page.evaluate(() => document.activeElement.blur()); await page.keyboard.press('Space'); await page.waitForFunction(() => document.getElementById('audio').paused); await page.keyboard.press('Space'); await playing('Северный'); step('Space pauses and resumes');
  await page.waitForFunction(() => document.title.startsWith('Glass Harbour'), null, { timeout: 15000 }); step('moves to the next song at the end');
  mock.state.failStream.add('5'); await page.click('[aria-label="Next"]'); await page.waitForSelector('#toast:not([hidden])'); await page.waitForFunction(() => player.current.id === '6' && player.playing); step('skips a song that cannot be played');
  await page.fill('.filter', 'glass'); assert.equal(await page.locator('.row:visible').count(), 1); step('find in list');

  await page.click('[aria-label="Lyrics"]'); await page.waitForSelector('.lyric.now'); await shot('4-lyrics');
  await page.click('[aria-label="Queue"]'); assert.ok(await page.locator('#panel .row').count() > 2); await shot('5-queue'); await page.click('#panel [aria-label="Close"]'); step('lyrics and queue');

  await page.fill('#search', 'har'); await page.waitForSelector('#suggest button'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelectorAll('#view .row').length >= 20).catch(async (e) => { await page.screenshot({ path: path.join(shots || os.tmpdir(), 'err.png') }); console.log(errors, await page.evaluate(() => [route, document.querySelector('#view').innerText.slice(0, 200)])); throw e; }); assert.equal(await page.inputValue('#search'), 'harbour lights');
  await page.waitForFunction(() => { document.getElementById('view').scrollTop = 1e6; return document.querySelectorAll('#view .row').length === 45; }); step('search with suggestions, loads more on scroll');
  await page.click('.tabs >> text=Artists'); await page.waitForSelector('.card.round'); await page.locator('.card').first().click(); await page.waitForSelector('h2 >> text=Albums'); await shot('6-artist');
  await page.locator('.card').first().click(); await page.waitForSelector('text=Start station'); await shot('7-album');
  await page.click('#back'); await page.waitForSelector('h2 >> text=Albums'); await page.click('#back'); await page.waitForSelector('.tabs'); step('artist, album and back');
  await page.fill('#search', 'zzz'); await page.keyboard.press('Enter'); await page.waitForSelector('text=Nothing found');
  for (const n of ['Chart', 'My playlists', 'Saved playlists', 'Albums', 'Artists']) { await page.click(`nav >> text="${n}"`); await page.waitForFunction((x) => document.querySelector('#view h1')?.textContent === x, n); }
  await page.click('nav >> text=My playlists'); await page.locator('.card').nth(1).click(); await page.waitForSelector('.row'); await page.click('.btn.main'); await page.waitForFunction(() => player.playing); step('library pages and playlist');
  await page.click('[aria-label="Shuffle"]'); assert.equal(await page.evaluate(() => player.index), 0); await page.click('[aria-label="Shuffle"]');
  await page.click('[aria-label="Repeat: off"]'); step('shuffle and repeat');
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(780, 560)); await page.waitForTimeout(300); await shot('8-small');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways overflow');
  const stored = fs.readFileSync(path.join(data, 'account.json'), 'utf8'); assert.ok(!stored.includes('test-token')); step('the token is not stored as plain text');
  const unexpected = errors.filter((e) => !/403/.test(e)); assert.deepEqual(unexpected, []);
  await app.close();

  ({ app, page, errors } = await run());
  await page.waitForSelector('text=Made for you'); assert.equal(await page.getAttribute('#player [aria-label^="Repeat"]', 'aria-label'), 'Repeat: all'); step('still signed in after a restart');
  mock.state.expired = true; await page.click('nav [title="Chart"]'); await page.waitForSelector('.welcome'); step('an expired sign-in returns to the first page');
  assert.ok(!fs.existsSync(path.join(data, 'account.json')));
  await app.close(); mock.close(); console.log('ALL PASSED');
})().catch((e) => { console.error(e.stack || e); return global.dump?.().catch(() => {}).then(() => process.exit(1)); });
