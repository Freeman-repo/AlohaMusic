'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { YandexMusic, tokenFromRedirect, loginUrl, signedStreamUrl, parseLrc, isMediaUrl } = require('../src/yandex');
const { start } = require('./mock');
const crypto = require('node:crypto');

test('sign-in accepts only the matching redirect', () => {
  const ok = 'https://music.yandex.ru/#access_token=abc123&token_type=bearer&state=s1';
  assert.equal(tokenFromRedirect(ok, 's1'), 'abc123');
  assert.equal(tokenFromRedirect('https://oauth.yandex.ru/authorize?x=1', 's1'), null);
  assert.equal(tokenFromRedirect('https://music.yandex.ru.evil.com/#access_token=a&state=s1', 's1'), null);
  assert.throws(() => tokenFromRedirect(ok, 'other'), /did not match/);
  assert.throws(() => tokenFromRedirect('https://music.yandex.ru/#error=access_denied&state=s1', 's1'), /did not grant/);
  assert.equal(new URL(loginUrl('s1')).searchParams.get('response_type'), 'token');
});

test('stream address is signed the same way as on Android', () => {
  const xml = '<download-info><host>cdn.yandex.net</host><path>/music/a.mp3</path><ts>abc</ts><s>salt</s></download-info>';
  const md5 = crypto.createHash('md5').update('XGRlBW9FXlekgbPrRHuSiAmusic/a.mp3salt').digest('hex');
  assert.equal(signedStreamUrl(xml), `https://cdn.yandex.net/get-mp3/${md5}/abc/music/a.mp3`);
  assert.throws(() => signedStreamUrl(xml.replace('abc', 'abc/def')), /Invalid/);
  assert.throws(() => signedStreamUrl(xml.replace('cdn.yandex.net', 'evil.example')), /host/);
  assert.equal(isMediaUrl('https://yandex.net.evil.com/a'), false);
  assert.equal(isMediaUrl('http://cdn.yandex.net/a'), false);
});

test('synced lyrics', () => {
  assert.deepEqual(parseLrc('\uFEFF[offset:100]\n[00:02.5][00:01.00]Hi\n[00:03]\n'), [{ time: 1100, text: 'Hi' }, { time: 2600, text: 'Hi' }]);
});

test('client against the stand-in server', async (t) => {
  const mock = await start({ seconds: 1 }); t.after(() => mock.close());
  const ym = new YandexMusic({ fetch, base: mock.base, wheelBase: mock.base, isMedia: (u) => u.startsWith(mock.base), resolveStream: (xml) => mock.base + xml.match(/<path>(.*)<\/path>/)[1] });
  await assert.rejects(ym.home(), /Sign in/);
  await assert.rejects(ym.signIn('wrong'), /expired/);
  const account = await ym.signIn('test-token'); ym.setAccount(account);
  assert.deepEqual([account.uid, account.name, account.plus], ['7', 'Test Listener', true]);
  const home = await ym.home();
  assert.equal(home.playlists.length, 4); assert.deepEqual(home.waves[0].seeds, ['genre:0']);
  assert.deepEqual((await ym.waveSettings()).map((g) => g.options.map((o) => o.seed)), [['activity:work', 'activity:run'], ['settingMoodEnergy:calm'], ['settingLanguage:russian'], ['settingDiversity:discover']]);
  assert.deepEqual((await ym.likedTracks()).map((x) => x.id), mock.state.liked.map(String), 'keeps the order of likes');
  await ym.setLiked('99', true); assert.deepEqual(await ym.isLiked(['99', '98', '1']), ['99', '1']);
  await ym.setLiked('99', false); assert.deepEqual(await ym.isLiked(['99']), []);
  const s = await ym.search('x', 'track', 0); assert.equal(s.items.length, 20); assert.equal(s.next, 1);
  assert.equal((await ym.search('x', 'track', 2)).next, null);
  assert.deepEqual(await ym.search('zzz', 'track'), { items: [], next: null });
  assert.equal((await ym.playlist('7:51')).tracks.length, 24, 'short rows are filled in');
  assert.equal((await ym.playlist('7:41', true)).tracks.length, 5);
  assert.equal((await ym.album('201')).tracks.length, 7);
  assert.equal((await ym.artist('101')).albums[0].year, 2022, 'newest first');
  assert.equal((await ym.streamUrl('5')).bitrate, 320); assert.equal((await ym.streamUrl('5', 'low')).bitrate, 192);
  mock.state.previewOnly.add('6'); await assert.rejects(ym.streamUrl('6'), /Plus/);
  assert.equal((await ym.lyrics('5')).lines.length, 4);
  assert.ok(mock.log.filter((l) => l.p.startsWith('/xml/') || l.p === '/lyrics.lrc').every((l) => !l.auth), 'the token goes to the API only');
  const first = await ym.station(['user:onyourwave']);
  assert.equal(first.sessionId, 'sess'); assert.equal(first.tracks[0].station.batchId, 'b0');
  await ym.feedback(first.tracks[0].station, 'trackStarted', first.tracks[0].id);
  await ym.station(['user:onyourwave'], 'sess');
  assert.deepEqual(JSON.parse(mock.log.at(-1).body), { queue: [first.tracks[0].id] });
  assert.equal((await ym.station(['user:onyourwave'], 'gone')).sessionId, 'sess', 'an expired station restarts');
  mock.state.expired = true; await assert.rejects(ym.chart(), (e) => e.status === 401);
});
