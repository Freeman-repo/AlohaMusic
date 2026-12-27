'use strict';
// A stand-in for Yandex Music with invented songs. Used only by the tests.
const http = require('node:http');
const { execFileSync } = require('node:child_process');
const WORDS = ['Paper Lanterns', 'Low Tide', 'Северный ветер', 'Glass Harbour', 'Slow Comet', 'שיר של בוקר', 'Copper Rain', 'Night Tram', 'Salt and Neon', 'Мята', 'Quiet Engines', 'Long Way Down to the Harbour Lights (Extended Evening Version)'];
const BANDS = ['Vera Lund', 'Тихий Час', 'The Harbour Set', 'Noam Peled', 'Ada Wren'];
const hue = (i) => ['0f9d8f', 'd9784f', '3f6fb5', '8a5fb0', 'c7a13c', '4f9d5b'][i % 6];
function start({ seconds = 6 } = {}) {
  const mp3 = execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', `sine=frequency=330:duration=${seconds}`, '-b:a', '64k', '-f', 'mp3', '-'], { maxBuffer: 1e8 });
  const log = [], state = { liked: [1, 2, 3, 5, 6, 8, 10, 11, 12], failStream: new Set(), previewOnly: new Set(), expired: false, station: 0 };
  let base;
  const art = (i) => `${base}/cover/${i}.svg?`;
  const track = (i) => ({ id: String(i), title: WORDS[i % WORDS.length], artists: [{ id: 100 + (i % 5), name: BANDS[i % 5] }], coverUri: art(i), albums: [{ id: 200 + (i % 4), title: ['Harbour Lights', 'Тихие песни', 'Blue Hour', 'Field Notes'][i % 4] }], durationMs: 150000 + i * 7000, available: i !== 8, explicit: i % 7 === 3 });
  const pl = (kind, title) => ({ uid: 7, kind, title, trackCount: 20, coverUri: '', cover: { uri: art(kind) }, playlistUuid: null });
  const al = (i) => ({ id: 200 + i, title: ['Harbour Lights', 'Тихие песни', 'Blue Hour', 'Field Notes'][i % 4], year: 2020 + i, coverUri: art(i + 3), artists: [{ id: 101, name: BANDS[1] }], trackCount: 10 });
  const session = () => { const n = state.station++; return { radioSessionId: 'sess', batchId: 'b' + n, sequence: [0, 1, 2, 3, 4].map((k) => ({ track: track(300 + n * 5 + k) })) }; };
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (d) => { body += d; });
    req.on('end', () => {
      const url = new URL(req.url, base), p = url.pathname;
      const send = (value, code = 200) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(value)); };
      const ok = (result) => send({ result });
      if (p.startsWith('/cover/')) { const i = parseInt(p.slice(7), 10); res.writeHead(200, { 'Content-Type': 'image/svg+xml' }); return res.end(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#${hue(i)}"/><circle cx="${20 + (i * 17) % 60}" cy="${30 + (i * 29) % 50}" r="${18 + (i * 7) % 20}" fill="#ffffff55"/></svg>`); }
      if (p.startsWith('/audio/')) {
        log.push({ p });
        if (state.failStream.has(p.slice(7))) { res.writeHead(403); return res.end(); }
        const m = /bytes=(\d+)-(\d*)/.exec(req.headers.range || ''), from = m ? +m[1] : 0, to = m && m[2] ? +m[2] : mp3.length - 1;
        res.writeHead(m ? 206 : 200, { 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Content-Length': to - from + 1, ...(m ? { 'Content-Range': `bytes ${from}-${to}/${mp3.length}` } : {}) });
        return res.end(mp3.subarray(from, to + 1));
      }
      if (p.startsWith('/xml/')) { log.push({ p, auth: req.headers.authorization }); return res.end(`<x><path>/audio/${p.slice(5)}</path></x>`); }
      if (p === '/lyrics.lrc') { log.push({ p, auth: req.headers.authorization }); return res.end('[00:00.00]First light on the water\n[00:01.50]Every lantern learns your name\n[00:03.00]Hold the evening a little longer\n[00:04.50]Then let it go'); }
      log.push({ p, method: req.method, body, query: Object.fromEntries(url.searchParams) });
      if (req.headers.authorization !== 'OAuth test-token' || state.expired) return send({ error: 'session-expired' }, 401);
      let m;
      if (p === '/account/status') return ok({ account: { uid: 7, displayName: 'Test Listener' }, plus: { hasPlus: true } });
      if (p === '/feed') return ok({ generatedPlaylists: [pl(41, 'Playlist of the Day'), pl(42, 'Déjà Vu'), pl(43, 'New Releases'), pl(44, 'Тайник')].map((data) => ({ data: { ...data, tracks: [1, 2, 3, 4, 5].map((i) => ({ track: track(i) })) } })) });
      if (p === '/wheel/new') return send({ items: ['Rainy window', 'Focus', 'Harbour jazz'].map((name, i) => ({ type: 'WAVE', data: { wave: { name, description: 'A mixed station', seeds: ['genre:' + i] }, agent: { cover: { uri: art(i + 20) } } } })) });
      if (p === '/landing3/chart') return ok({ chart: { tracks: Array.from({ length: 12 }, (_, i) => ({ track: track(i + 20) })) } });
      if (p === '/rotor/wave/settings') return ok({ blocks: [{ items: [{ id: { type: 'activity', tag: 'work' }, name: 'Working' }, { id: { type: 'activity', tag: 'run' }, name: 'Running' }] }], settingRestrictions: { moodEnergy: { possibleValues: [{ name: 'Any', unspecified: true, serializedSeed: 'x' }, { name: 'Calm', serializedSeed: 'settingMoodEnergy:calm' }] }, language: { possibleValues: [{ name: 'Russian', serializedSeed: 'settingLanguage:russian' }] }, diversity: { possibleValues: [{ name: 'Discover', serializedSeed: 'settingDiversity:discover' }] } } });
      if (p === '/rotor/session/new') return ok(session());
      if ((m = p.match(/^\/rotor\/session\/([^/]+)\/tracks$/))) return ok(m[1] === 'gone' ? { unknownSession: true } : session());
      if (p.endsWith('/feedback')) return ok(true);
      if (p === '/search') {
        const type = url.searchParams.get('type'), page = +url.searchParams.get('page');
        if (url.searchParams.get('text') === 'zzz') return ok({});
        const make = { track: (i) => track(i), artist: (i) => ({ id: 100 + i, name: BANDS[i % 5], cover: { uri: art(i) } }), album: al, playlist: (i) => pl(60 + i, 'Mix ' + (i + 1)) }[type];
        return ok({ [type + 's']: { total: type === 'track' ? 45 : 5, perPage: 20, results: Array.from({ length: type === 'track' ? (page === 2 ? 5 : 20) : 5 }, (_, i) => make(page * 20 + i)) } });
      }
      if (p === '/search/suggest') return ok({ suggestions: ['harbour lights', 'harbour jazz', 'harbour'] });
      if (p === '/tracks') return ok(new URLSearchParams(body).get('track-ids').split(',').map((id) => track(parseInt(id, 10))));
      if (p === '/users/7/likes/tracks') return ok({ library: { tracks: state.liked.map((id) => ({ id: String(id), albumId: '200' })) } });
      if ((m = p.match(/^\/users\/7\/likes\/tracks\/(add-multiple|remove)$/))) { const id = +new URLSearchParams(body).get('track-ids'); state.liked = state.liked.filter((x) => x !== id); if (m[1] !== 'remove') state.liked.unshift(id); return ok({ revision: 2 }); }
      if (p === '/users/7/playlists/list') return ok([pl(50, 'Road trip'), pl(51, 'שבת בבוקר')]);
      if (p === '/users/7/likes/playlists') return ok([]);
      if (p === '/users/7/likes/albums') return ok([0, 1, 2, 3].map((i) => ({ album: al(i) })));
      if (p === '/users/7/likes/artists') return ok(BANDS.map((name, i) => ({ artist: { id: 100 + i, name, cover: { uri: art(i) } } })));
      if ((m = p.match(/^\/users\/7\/playlists\/(\d+)$/))) return ok({ ...pl(+m[1], 'Road trip'), description: 'Windows down, volume up.', tracks: Array.from({ length: 24 }, (_, i) => (m[1] === '51' ? { id: i + 1 } : { track: track(i + 1) })) });
      if ((m = p.match(/^\/albums\/(\d+)\/with-tracks$/))) return ok({ ...al(+m[1] - 200), volumes: [[1, 2, 3, 4, 5].map(track), [6, 7].map(track)] });
      if ((m = p.match(/^\/artists\/(\d+)\/brief-info$/))) return ok({ artist: { id: +m[1], name: BANDS[(+m[1] - 100) % 5], cover: { uri: art(+m[1]) }, description: { text: 'Songs for late trams and early ferries.' } }, popularTracks: [1, 6, 11, 16].map(track), albums: [0, 1, 2].map(al) });
      if (/^\/artists\/\d+\/tracks$/.test(p)) return ok({ pager: { total: 60, perPage: 50 }, tracks: Array.from({ length: url.searchParams.get('page') === '0' ? 50 : 10 }, (_, i) => track(i + 1)) });
      if ((m = p.match(/^\/tracks\/(\d+)\/download-info$/))) {
        const row = (bitrateInKbps, extra) => ({ codec: 'mp3', preview: false, bitrateInKbps, direct: false, downloadInfoUrl: `${base}/xml/${m[1]}`, ...extra });
        return ok(state.previewOnly.has(m[1]) ? [row(192, { preview: true })] : [row(192), row(320), row(999, { codec: 'flac' })]);
      }
      if (/^\/tracks\/\d+\/lyrics$/.test(p)) return ok({ downloadUrl: `${base}/lyrics.lrc` });
      send({ error: 'not found ' + p }, 404);
    });
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => { base = `http://127.0.0.1:${server.address().port}`; resolve({ base, log, state, close: () => server.close() }); }));
}
module.exports = { start };
