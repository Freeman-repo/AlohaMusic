// Yandex Music client for AlohaMusic PC.
// Ported from the Yandex module of AlohaMusic for Android, which is adapted from
// github.com/bronenosez1337/echo-yandex-music-extension (GPL-3.0).
// It uses only the standard MP3 stream that Yandex offers to the signed-in account.
'use strict';
const crypto = require('node:crypto');

const WAVE = 'user:onyourwave';
const CLIENT_ID = '23cabbbdc6cd418abb4b39c32c41195d';
const REDIRECT = 'https://music.yandex.ru/';
const SIGN_PREFIX = 'XGRlBW9FXlekgbPrRHuSiA';
const LYRICS_KEY = 'p93jhgh689SBReK6ghtw62';
const TRACK_BATCH = 200;

class YandexError extends Error {
  constructor(message, status) { super(message); this.name = 'YandexError'; this.status = status; }
}

// ---- Sign-in ----

function loginUrl(state) {
  const url = new URL('https://oauth.yandex.ru/authorize');
  url.search = new URLSearchParams({
    response_type: 'token', client_id: CLIENT_ID, redirect_uri: REDIRECT, state,
  });
  return url.toString();
}

/** Returns null while `url` is not the final redirect; throws if sign-in was refused or forged. */
function tokenFromRedirect(url, state) {
  if (typeof url !== 'string' || !url.startsWith(REDIRECT + '#')) return null;
  const params = new URLSearchParams(url.slice(url.indexOf('#') + 1));
  if (params.get('state') !== state) throw new YandexError('Sign-in response did not match this request. Please try again.');
  if (params.has('error')) throw new YandexError('Yandex did not grant access to the account.');
  const token = params.get('access_token');
  if (!token || !/^[\x21-\x7e]+$/.test(token)) throw new YandexError('Yandex returned no access token.');
  return token;
}

// ---- Mapping ----

const str = (v) => (typeof v === 'string' && v.trim() ? v.trim() : typeof v === 'number' ? String(v) : null);
const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
const baseId = (id) => String(id).split(':')[0];

let imagePrefix = 'https://';
function image(uri, size = 400) {
  const raw = str(uri);
  if (!raw) return null;
  const full = raw.replace('%%', `${size}x${size}`);
  const url = full.includes('://') ? full : 'https://' + full.replace(/^\/\//, '');
  return url.startsWith(imagePrefix) && URL.canParse(url) ? url : null;
}

function artist(o) {
  const id = str(o?.id), name = str(o?.name);
  return id && name ? { type: 'artist', id, title: name, cover: image(o.cover?.uri) } : null;
}
const artists = (o) => list(o?.artists).map(artist).filter(Boolean).map(({ id, title }) => ({ id, name: title }));

function album(o) {
  const id = str(o?.id), title = str(o?.title);
  if (!id || !title) return null;
  const by = artists(o);
  return {
    type: 'album', id, title, cover: image(o.coverUri), artists: by,
    subtitle: by.map((a) => a.name).join(', '),
    year: Number(str(o.year)) || Number(str(o.releaseDate)?.slice(0, 4)) || null,
    count: Number(o.trackCount) || null,
  };
}

function playlist(o, fallbackUid, generated = false) {
  const uid = str(o?.uid) || str(o?.owner?.uid) || fallbackUid, kind = str(o?.kind), title = str(o?.title);
  if (!uid || !kind || !title) return null;
  const uuid = str(o.playlistUuid);
  return {
    type: 'playlist', id: `${uid}:${kind}`, title, generated,
    cover: image(o.cover?.uri || o.cover?.itemsUri?.[0] || o.ogImage),
    count: Number(o.trackCount) || null, subtitle: str(o.owner?.name) || '',
    uuid: uuid && /^[0-9a-fA-F-]{36}$/.test(uuid) ? uuid : null,
  };
}

function track(o) {
  const id = str(o?.id), title = str(o?.title);
  if (!id || !title) return null;
  const al = list(o.albums)[0];
  return {
    type: 'track', id: baseId(id), title, version: str(o.version),
    artists: artists(o), cover: image(o.coverUri),
    album: al && str(al.id) && str(al.title) ? { id: str(al.id), title: str(al.title) } : null,
    duration: Number(o.durationMs) || 0,
    explicit: o.explicit === true || o.contentWarning === 'explicit',
    available: o.available !== false,
  };
}
const nestedTracks = (o) => list(o?.tracks).map((row) => track(row.track)).filter(Boolean);
const uniqueBy = (rows, key) => [...new Map(rows.map((r) => [key(r), r])).values()];

function stationSeed(o) {
  const type = str(o?.id?.type), tag = str(o?.id?.tag);
  return type && tag ? `${type}:${tag}` : null;
}

function radioSeed(item) {
  if (item.type === 'playlist') return item.uuid ? `playlist:${item.uuid}` : `playlist:${item.id.replace(':', '_')}`;
  return `${item.type}:${item.id}`;
}

// ---- Streaming and lyrics ----

const isMediaUrl = (raw, suffix = '.yandex.net') => {
  if (!URL.canParse(raw)) return false;
  const u = new URL(raw);
  return u.protocol === 'https:' && !u.port && !u.username && !u.password && u.hostname.endsWith(suffix);
};

/** Classic download-info protocol: the path is signed with the salt that the server returned. */
function signedStreamUrl(xml) {
  if (xml.includes('<!DOCTYPE')) throw new YandexError('Unexpected stream response');
  const field = (name) => {
    const value = xml.match(new RegExp(`<${name}>([^<]*)</${name}>`))?.[1]?.trim();
    if (!value) throw new YandexError(`Missing ${name} in stream response`);
    return value.replace(/&amp;/g, '&');
  };
  const host = field('host'), path = field('path'), ts = field('ts'), salt = field('s');
  if (!path.startsWith('/') || !/^[A-Za-z0-9._~=-]+$/.test(ts) || /^\.\.?$/.test(ts)) throw new YandexError('Invalid stream response');
  const sign = crypto.createHash('md5').update(SIGN_PREFIX + path.slice(1) + salt).digest('hex');
  const url = `https://${host}/get-mp3/${sign}/${ts}${path}`;
  if (!isMediaUrl(url)) throw new YandexError('Unexpected stream host');
  return url;
}

function parseLrc(source) {
  const lines = source.replace(/^\uFEFF/, '').split(/\r?\n/).map((l) => l.trim());
  const offset = Number(lines.map((l) => l.match(/^\[offset:([+-]?\d{1,9})\]$/i)?.[1]).find(Boolean) || 0);
  const out = [];
  for (const line of lines) {
    let rest = line, m; const times = [];
    while ((m = rest.match(/^\[(\d{1,6}):([0-5]\d)(?:[.:](\d{1,3}))?\]/))) {
      times.push(m[1] * 60000 + m[2] * 1000 + Number((m[3] || '').padEnd(3, '0')));
      rest = rest.slice(m[0].length);
    }
    for (const t of times) if (rest.trim()) out.push({ time: Math.max(0, t + offset), text: rest.trim() });
  }
  return out.sort((a, b) => a.time - b.time);
}

// ---- Client ----

class YandexMusic {
  constructor({ fetch, base = 'https://api.music.yandex.net', wheelBase = 'https://api.music.yandex.ru', language = 'en', resolveStream = signedStreamUrl, isMedia = isMediaUrl, images = 'https://' }) {
    imagePrefix = images;
    Object.assign(this, { fetch, base, wheelBase, language, resolveStream, isMedia });
    this.setAccount(null);
  }

  setAccount(account) {
    this.account = account;
    this.trackCache = new Map();
    this.likedIds = null;
    this.waveHistory = new Map();
  }

  get uid() { return this.account?.uid; }

  headers() {
    return {
      'User-Agent': 'Yandex-Music-API', Authorization: `OAuth ${this.account.token}`,
      'Accept-Language': this.language, 'X-Yandex-Music-Client': 'DESKTOP_CLIENT',
    };
  }

  async request(path, { query, form, json, what = 'request', base = this.base } = {}) {
    if (!this.account?.token) throw new YandexError('Sign in to Yandex Music first', 401);
    const url = new URL(base + path);
    for (const [k, v] of Object.entries(query || {})) url.searchParams.set(k, v);
    const init = { headers: this.headers(), signal: AbortSignal.timeout(20000) };
    if (form) { init.method = 'POST'; init.body = new URLSearchParams(form).toString(); init.headers['Content-Type'] = 'application/x-www-form-urlencoded'; }
    else if (json) { init.method = 'POST'; init.body = JSON.stringify(json); init.headers['Content-Type'] = 'application/json'; }
    let response;
    try { response = await this.fetch(url.toString(), init); }
    catch (e) {
      throw new YandexError(e.name === 'TimeoutError' ? 'Yandex Music took too long to answer' : 'Could not reach Yandex Music. Check your internet connection.');
    }
    if (response.status === 401) throw new YandexError('Your Yandex sign-in has expired. Please sign in again.', 401);
    if (response.status === 451) throw new YandexError('Yandex Music is not available in your region.', 451);
    if (!response.ok) throw new YandexError(`Yandex Music could not complete the ${what} (error ${response.status})`, response.status);
    try { return await response.json(); } catch { throw new YandexError('Yandex Music sent an unreadable answer'); }
  }

  async result(path, options) {
    const body = await this.request(path, options);
    if (body?.result === undefined || body.result === null) throw new YandexError(`Yandex Music returned nothing for the ${options?.what || 'request'}`);
    return body.result;
  }

  /** Checks a token and returns the account that it belongs to. */
  async signIn(token) {
    const previous = this.account;
    this.account = { token };
    try {
      const status = await this.result('/account/status', { what: 'sign-in' });
      const uid = str(status.account?.uid);
      if (!uid) throw new YandexError('Yandex returned no account');
      return {
        token, uid, name: str(status.account.displayName) || str(status.account.login) || 'Yandex Music',
        plus: status.plus?.hasPlus === true,
      };
    } finally { this.account = previous; }
  }

  // Home

  async home() {
    const [feed, wheel] = await Promise.allSettled([
      this.result('/feed', { what: 'home page' }),
      this.request('/wheel/new', { base: this.wheelBase, json: { context: { type: 'WAVE', data: { seeds: [WAVE] } }, feedbacks: [] }, what: 'wave suggestions' }),
    ]);
    if (feed.status === 'rejected' && feed.reason.status === 401) throw feed.reason;
    const playlists = feed.status === 'fulfilled'
      ? uniqueBy(list(feed.value.generatedPlaylists).map((r) => playlist(r.data, this.uid, true)).filter(Boolean), (p) => p.id) : [];
    const waves = wheel.status === 'fulfilled' ? list(wheel.value.items).map((item) => {
      const wave = item.type === 'WAVE' && item.data?.wave;
      const seeds = wave && Array.isArray(wave.seeds) && wave.seeds.every(str) ? wave.seeds : [];
      return seeds.length && str(wave.name) ? {
        type: 'wave', id: seeds.join('|'), seeds, title: str(wave.name),
        subtitle: str(wave.description) || '', cover: image(item.data.agent?.cover?.uri),
      } : null;
    }).filter(Boolean) : [];
    return {
      playlists, waves,
      error: feed.status === 'rejected' && wheel.status === 'rejected' ? feed.reason.message : null,
    };
  }

  async chart() {
    return nestedTracks((await this.result('/landing3/chart', { what: 'chart' })).chart);
  }

  async waveSettings() {
    const data = await this.result('/rotor/wave/settings', { query: { seeds: WAVE }, what: 'wave settings' });
    const activity = uniqueBy(list(data.blocks).flatMap((b) => list(b.items)).map((s) => ({ seed: stationSeed(s), name: str(s.name) }))
      .filter((c) => c.seed && c.name && c.seed !== WAVE), (c) => c.seed);
    const group = (key) => uniqueBy(list(data.settingRestrictions?.[key]?.possibleValues)
      .filter((o) => o.unspecified !== true).map((o) => ({ seed: str(o.serializedSeed), name: str(o.name) }))
      .filter((c) => c.seed && c.name), (c) => c.seed);
    return [
      { key: 'activity', title: 'Activity', options: activity },
      { key: 'mood', title: 'Mood', options: group('moodEnergy') },
      { key: 'language', title: 'Language', options: group('language') },
      { key: 'diversity', title: 'Character', options: group('diversity') },
    ].filter((g) => g.options.length);
  }

  // Search

  async search(text, type, page = 0) {
    const data = await this.result('/search', { query: { text, type, page: String(page) }, what: 'search' });
    const section = data[type + 's'];
    const rows = list(section?.results);
    const map = { track, artist, album, playlist: (o) => playlist(o) }[type];
    const total = Number(section?.total ?? section?.pager?.total) || 0;
    const perPage = Number(section?.perPage ?? section?.pager?.perPage ?? data.perPage) || rows.length;
    return { items: rows.map((r) => map(r)).filter(Boolean), next: rows.length && (page + 1) * perPage < total ? page + 1 : null };
  }

  async suggest(part) {
    const data = await this.result('/search/suggest', { query: { part }, what: 'suggestions' });
    return [...new Set((data.suggestions || []).filter((s) => typeof s === 'string' && s.trim()))].slice(0, 8);
  }

  // Library

  async tracks(ids) {
    const wanted = [...new Set(ids.map(String))];
    const missing = wanted.filter((id) => !this.trackCache.has(baseId(id)));
    const batches = [];
    for (let i = 0; i < missing.length; i += TRACK_BATCH) batches.push(missing.slice(i, i + TRACK_BATCH));
    const cache = this.trackCache;
    for (let i = 0; i < batches.length; i += 3) {
      await Promise.all(batches.slice(i, i + 3).map(async (batch) => {
        const rows = await this.result('/tracks', { form: { 'track-ids': batch.join(',') }, what: 'songs' });
        for (const t of list(rows).map(track)) if (t) cache.set(t.id, t);
      }));
    }
    return wanted.map((id) => cache.get(baseId(id))).filter(Boolean);
  }

  async likedTracks() {
    const data = await this.result(`/users/${this.uid}/likes/tracks`, { what: 'liked songs' });
    const rows = data.tracks || data.library?.tracks;
    if (!Array.isArray(rows)) throw new YandexError('Yandex Music returned no liked songs list');
    const ids = rows.map((r) => {
      const id = str(r?.id) || str(r?.track?.id);
      return id && str(r.albumId) && !id.includes(':') ? `${id}:${r.albumId}` : id;
    }).filter(Boolean);
    this.likedIds = new Set(ids.map(baseId));
    return this.tracks(ids);
  }

  async isLiked(ids) {
    if (!this.likedIds) {
      const data = await this.result(`/users/${this.uid}/likes/tracks`, { what: 'liked songs' });
      this.likedIds = new Set((data.tracks || data.library?.tracks || []).map((r) => str(r?.id)).filter(Boolean).map(baseId));
    }
    return ids.filter((id) => this.likedIds.has(id));
  }

  async setLiked(id, liked) {
    await this.request(`/users/${this.uid}/likes/tracks/${liked ? 'add-multiple' : 'remove'}`, { form: { 'track-ids': id }, what: 'like' });
    if (liked) this.likedIds?.add(id); else this.likedIds?.delete(id);
    return liked;
  }

  async library(section) {
    const paths = {
      playlists: ['playlists/list', (r) => playlist(r, this.uid)],
      likedPlaylists: ['likes/playlists', (r) => playlist(r.playlist || r)],
      albums: ['likes/albums', (r) => album(r.album || r), { rich: 'true' }],
      artists: ['likes/artists', (r) => artist(r.artist || r)],
    };
    const [path, map, query] = paths[section];
    return list(await this.result(`/users/${this.uid}/${path}`, { query, what: 'library' })).map(map).filter(Boolean);
  }

  // Pages

  async playlist(id, generated) {
    const [uid, kind] = id.split(':');
    if (!uid || !kind) throw new YandexError('Invalid playlist');
    if (generated) {
      const feed = await this.result('/feed', { what: 'playlist' });
      const data = list(feed.generatedPlaylists).map((r) => r.data).find((d) => playlist(d, this.uid)?.id === id);
      const tracks = nestedTracks(data);
      if (tracks.length) return { ...playlist(data, this.uid, true), description: str(data.description), tracks };
    }
    const data = await this.result(`/users/${encodeURIComponent(uid)}/playlists/${encodeURIComponent(kind)}`, { what: 'playlist' });
    let tracks = nestedTracks(data);
    const rows = list(data.tracks);
    if (tracks.length < rows.length) tracks = await this.tracks(rows.map((r) => str(r.id) || str(r.track?.id)).filter(Boolean));
    return { ...playlist(data, uid, generated), description: str(data.description), tracks };
  }

  async album(id) {
    const data = await this.result(`/albums/${encodeURIComponent(id)}/with-tracks`, { what: 'album' });
    const info = album(data);
    if (!info || !Array.isArray(data.volumes)) throw new YandexError('Yandex Music returned no album');
    const tracks = data.volumes.flatMap((v) => list(v).map(track)).filter(Boolean).map((t) => ({ ...t, cover: t.cover || info.cover }));
    return { ...info, description: str(data.description) || str(data.shortDescription), tracks };
  }

  async artist(id) {
    const data = await this.result(`/artists/${encodeURIComponent(id)}/brief-info`, { what: 'artist' });
    const info = artist(data.artist);
    if (!info) throw new YandexError('Yandex Music returned no artist');
    return {
      ...info, description: str(data.artist.description?.text),
      tracks: list(data.popularTracks).map(track).filter(Boolean),
      albums: list(data.albums).map(album).filter(Boolean).sort((a, b) => (b.year || 0) - (a.year || 0)),
    };
  }

  async artistTracks(id, page = 0) {
    const data = await this.result(`/artists/${encodeURIComponent(id)}/tracks`, { query: { page: String(page), 'page-size': '50' }, what: 'artist songs' });
    const rows = list(data.tracks), perPage = Number(data.pager?.perPage) || 50, total = Number(data.pager?.total) || 0;
    return { items: rows.map(track).filter(Boolean), next: rows.length && (page + 1) * perPage < total ? page + 1 : null };
  }

  // Playback

  /** quality: 'high' takes the best bitrate the account is offered, 'low' saves data. */
  async streamUrl(id, quality = 'high') {
    const rows = await this.result(`/tracks/${encodeURIComponent(id)}/download-info`, { what: 'song' });
    const options = list(rows)
      .filter((o) => o.codec === 'mp3' && o.preview === false && Number(o.bitrateInKbps) > 0 && this.isMedia(o.downloadInfoUrl))
      .sort((a, b) => b.bitrateInKbps - a.bitrateInKbps);
    if (!options.length) throw new YandexError('Yandex offers no full version of this song to your account. A Yandex Plus plan may be needed.');
    const option = quality === 'low' ? options.at(-1) : options[0];
    if (option.direct === true) return { url: option.downloadInfoUrl, bitrate: option.bitrateInKbps };
    const response = await this.fetch(option.downloadInfoUrl, { headers: { 'User-Agent': 'Yandex-Music-API' }, signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new YandexError(`Could not start this song (error ${response.status})`, response.status);
    return { url: this.resolveStream(await response.text()), bitrate: option.bitrateInKbps };
  }

  async lyrics(id) {
    const fetchFormat = async (format) => {
      const timeStamp = String(Math.floor(Date.now() / 1000));
      const sign = crypto.createHmac('sha256', LYRICS_KEY).update(id + timeStamp).digest('base64');
      try {
        const meta = await this.result(`/tracks/${id}/lyrics`, { query: { format, timeStamp, sign }, what: 'lyrics' });
        if (!URL.canParse(meta.downloadUrl) || (new URL(meta.downloadUrl).protocol !== 'https:' && this.isMedia === isMediaUrl)) return null;
        // The text is on a separate server; the account token is never sent there.
        const response = await this.fetch(meta.downloadUrl, { signal: AbortSignal.timeout(20000) });
        return response.ok ? (await response.text()).trim() || null : null;
      } catch (e) { if (e.status === 401) throw e; return null; }
    };
    const lrc = await fetchFormat('LRC');
    const lines = lrc ? parseLrc(lrc) : [];
    if (lines.length) return { synced: true, lines };
    const text = await fetchFormat('TEXT');
    return text ? { synced: false, lines: text.replace(/^\uFEFF/, '').split(/\r?\n/).map((t) => ({ text: t })) } : null;
  }

  // Stations

  history(seeds) { return this.waveHistory.get(seeds.join('|')) || []; }
  rememberPlayed(seeds, id) {
    const key = seeds.join('|');
    this.waveHistory.set(key, [...this.history(seeds).filter((x) => x !== id), id].slice(-20));
  }

  /** Starts a station, or continues one when `sessionId` is given. */
  async station(seeds, sessionId) {
    const start = (queue) => this.result('/rotor/session/new', {
      json: { seeds, ...(queue.length ? { queue } : {}), includeTracksInResponse: true, interactive: true }, what: 'station',
    });
    let id = sessionId;
    let data = id ? await this.result(`/rotor/session/${encodeURIComponent(id)}/tracks`, { json: { queue: this.history(seeds) }, what: 'station' }) : await start([]);
    if (data.unknownSession === true) { id = null; data = await start(this.history(seeds)); }
    id = id || str(data.radioSessionId);
    if (!id) throw new YandexError('Yandex Music could not start this station');
    const batchId = str(data.batchId);
    const tracks = list(data.sequence).map((s) => track(s.track)).filter((t) => t && t.available)
      .map((t) => ({ ...t, station: { sessionId: id, batchId, seeds } }));
    return { sessionId: id, tracks };
  }

  /** Tells Yandex what was played, so My Wave can adapt. Failures never disturb playback. */
  async feedback({ sessionId, batchId, seeds }, type, trackId, playedSeconds) {
    if (type === 'trackStarted') this.rememberPlayed(seeds, trackId);
    const event = { type, timestamp: new Date().toISOString() };
    if (trackId && type !== 'radioStarted') event.trackId = trackId;
    if (playedSeconds != null) event.totalPlayedSeconds = playedSeconds;
    try {
      await this.request(`/rotor/session/${encodeURIComponent(sessionId)}/feedback`, { json: { ...(batchId ? { batchId } : {}), event }, what: 'feedback' });
      return true;
    } catch { return false; }
  }
}

module.exports = { YandexMusic, YandexError, WAVE, loginUrl, tokenFromRedirect, signedStreamUrl, parseLrc, radioSeed, isMediaUrl };
