'use strict';
const $ = (id) => document.getElementById(id);
const WAVE = 'user:onyourwave';

const ICONS = {
  home: 'M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z',
  wave: 'M3 10h2v4H3ZM7 7h2v10H7ZM11 4h2v16h-2ZM15 7h2v10h-2ZM19 10h2v4h-2Z',
  chart: 'M4 13h4v7H4ZM10 5h4v15h-4ZM16 9h4v11h-4Z',
  heart: 'M12 20.5 10.6 19C5.4 14.4 2 11.300 2 7.500 2 4.900 4.100 3 6.700 3c2 0 3.800 1 5.300 2.900C13.500 4 15.300 3 17.300 3 19.900 3 22 4.900 22 7.500c0 3.800-3.400 6.900-8.600 11.500Z',
  heartO: 'M17.300 3C15.300 3 13.500 4 12 5.900 10.500 4 8.700 3 6.700 3 4.100 3 2 4.900 2 7.500c0 3.800 3.400 6.900 8.600 11.500l1.400 1.500 1.400-1.500C18.600 14.400 22 11.300 22 7.500 22 4.900 19.900 3 17.300 3Zm-5.200 14.500-.1.100-.1-.1C7.200 13.300 4 10.500 4 7.500 4 6 5.200 5 6.700 5c1.500 0 3 1 3.600 2.400h3.400C14.300 6 15.800 5 17.300 5 18.800 5 20 6 20 7.500c0 3-3.200 5.800-7.900 10Z',
  list: 'M4 6h12v2H4Zm0 5h12v2H4Zm0 5h8v2H4Zm12-1.500V20l5-3.200Z',
  save: 'M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z',
  disc: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 6a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z',
  person: 'M12 12a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9Zm0 2c-4 0-8 2-8 5v2h16v-2c0-3-4-5-8-5Z',
  search: 'M10 4a6 6 0 1 0 3.700 10.700l5 5 1.400-1.400-5-5A6 6 0 0 0 10 4Zm0 2a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z',
  back: 'M14.500 5 16 6.500 10.500 12l5.500 5.500-1.500 1.500-7-7Z',
  play: 'M8 5v14l11-7Z', pause: 'M7 5h4v14H7ZM13 5h4v14h-4Z',
  next: 'M6 5v14l9-7ZM16 5h2v14h-2Z', prev: 'M18 5v14l-9-7ZM6 5h2v14H6Z',
  shuffle: 'M17 4v3h-2.500L6.500 17H3v-2h2.600l8-10H17V2l4 3.500ZM3 5h3.500l2.600 3.200-1.300 1.600L5.600 7H3Zm14 10v-3l4 3.500-4 3.500v-2h-3.500l-2.600-3.200 1.300-1.600 2.300 2.800Z',
  repeat: 'M7 6h10v-3l4 4-4 4V8H8v4H6V7a1 1 0 0 1 1-1Zm10 12H7v3l-4-4 4-4v3h9v-4h2v5a1 1 0 0 1-1 1Z',
  volume: 'M4 9v6h4l5 5V4L8 9Zm11.500 3a4 4 0 0 0-2-3.500v7a4 4 0 0 0 2-3.500ZM13.500 4.500v2a6 6 0 0 1 0 11v2a8 8 0 0 0 0-15Z',
  mute: 'M4 9v6h4l5 5V4L8 9Zm17 .400L19.600 8 18 9.600 16.400 8 15 9.400l1.600 1.600L15 12.600l1.400 1.400L18 12.400l1.600 1.600 1.400-1.400-1.600-1.600Z',
  lyrics: 'M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm3 4v2h10V8Zm0 3.500v2h7v-2Z',
  queue: 'M4 6h16v2H4Zm0 5h16v2H4Zm0 5h10v2H4Z',
  close: 'M6.400 5 12 10.600 17.600 5 19 6.400 13.400 12l5.600 5.600-1.400 1.400-5.600-5.600L6.400 19 5 17.600l5.600-5.600L5 6.400Z',
  add: 'M4 6h12v2H4Zm0 5h12v2H4Zm0 5h7v2H4Zm13-2h2v3h3v2h-3v3h-2v-3h-3v-2h3Z',
  exit: 'M4 4h8v2H6v12h6v2H4Zm12 4 4 4-4 4v-3h-6v-2h6Z',
};
function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(svg.namespaceURI, 'path');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICONS[name]); svg.append(p);
  return svg;
}
/** h('div.a.b', {onclick, title}, child, ...). Text children are always inserted as text. */
function h(tag, props, ...children) {
  if (props instanceof Node || typeof props !== 'object' || Array.isArray(props) || props === null) { children.unshift(props); props = {}; }
  const [name, ...classes] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (classes.length) el.className = classes.join(' ');
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, ''); else if (v !== false && v != null) el.setAttribute(k, v);
  }
  el.append(...children.flat(9).filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}
const iconButton = (name, label, onclick, extra = '') => h('button.icon' + extra, { 'aria-label': label, title: label, onclick }, icon(name));
const clock = (s) => (Number.isFinite(s) && s >= 0 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');
const names = (t) => t.artists.map((a) => a.name).join(', ');
function cover(url, fallback = 'wave') {
  const box = h('div.cover', icon(fallback));
  if (url) { const img = h('img', { alt: '', loading: 'lazy' }); img.onload = () => box.replaceChildren(img); img.src = url; if (img.loading === 'lazy') box.append(img); }
  return box;
}

let toastTimer;
function toast(message) { $('toast').textContent = message; $('toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, 5000); }

async function call(name, ...args) {
  const r = await window.aloha.call(name, ...args);
  if (r.error !== undefined) {
    const e = new Error(r.error); e.status = r.status;
    if (r.status === 401 && account) { await window.aloha.call('signOut'); account = null; player.stop(); toast(r.error); renderAccount(); show({ page: 'welcome' }, true); }
    throw e;
  }
  return r.value;
}

let account = null, ui = {}, liked = new Set(), waveChoice = {}, waveGroups = null;
const player = new Player($('audio'), (...a) => call(...a));
const saveUi = () => { ui = { ...ui, volume: $('audio').volume, muted: $('audio').muted, repeat: player.repeat, shuffle: player.shuffle, quality: player.quality }; call('saveSettings', ui).catch(() => {}); };

// ---- Navigation ----

const NAV = [['home', 'home', 'My Wave'], ['chart', 'chart', 'Chart'], null, ['liked', 'heart', 'Liked songs'], ['playlists', 'list', 'My playlists'], ['likedPlaylists', 'save', 'Saved playlists'], ['albums', 'disc', 'Albums'], ['artists', 'person', 'Artists']];
let route = null, stack = [], viewTicket = 0;

function show(next, reset = false) {
  if (route) { route.scroll = $('view').scrollTop; if (reset) stack = []; else if (route.page !== 'welcome') stack.push(route); }
  render(next);
}
function back() { if (stack.length) render(stack.pop(), true); }

async function render(next, restore = false) {
  route = next;
  const ticket = ++viewTicket;
  stopWaves();
  $('back').disabled = !stack.length;
  if (next.page !== 'search') $('search').value = '';
  renderNav();
  const view = $('view');
  view.replaceChildren(h('div.spin', { role: 'progressbar', 'aria-label': 'Loading' }));
  view.scrollTop = 0;
  try {
    const nodes = await PAGES[next.page](next, () => ticket === viewTicket);
    if (ticket !== viewTicket) return;
    view.replaceChildren(...[nodes].flat());
    if (restore) view.scrollTop = next.scroll || 0;
    markCurrent();
  } catch (e) {
    if (ticket !== viewTicket || e.status === 401) return;
    view.replaceChildren(note('This page did not load', e.message, h('button.btn', { onclick: () => render(next) }, 'Try again')));
  }
}
function renderNav() {
  $('nav').replaceChildren(...(account ? NAV.map((n) => n ? h('button', { title: n[2], 'aria-current': route?.page === n[0] ? 'page' : null, onclick: () => show({ page: n[0] }) }, icon(n[1]), h('span', n[2])) : h('hr')) : []));
  $('searchForm').hidden = !account;
}
function renderAccount() {
  $('account').replaceChildren(...(account ? [
    h('div', h('span.clip', { style: 'display:block' }, account.name), h('small', account.plus ? 'Yandex Plus' : 'Yandex Music')),
    iconButton('exit', 'Sign out', async () => { player.stop(); await call('signOut'); account = null; liked.clear(); waveGroups = null; renderAccount(); show({ page: 'welcome' }, true); }),
  ] : []));
}
const note = (title, text, ...more) => h('div.note', h('b', title), text, h('div', ...more));

// ---- Building blocks ----

function open(item) {
  if (item.type === 'wave') return player.playStation(item.seeds, 'wave:' + item.id, item.title);
  show({ page: item.type, id: item.id, generated: item.generated });
}
function card(item) {
  const sub = item.type === 'album' ? [item.subtitle, item.year].filter(Boolean).join(', ') : item.type === 'playlist' && item.count ? `${item.count} songs` : item.subtitle;
  return h('button.card' + (item.type === 'artist' ? '.round' : ''), { onclick: () => open(item), title: item.title },
    cover(item.cover, { artist: 'person', album: 'disc', playlist: 'list' }[item.type]),
    h('b.clip', { dir: 'auto' }, item.title), sub ? h('small.clip', { dir: 'auto', style: 'display:block' }, sub) : null);
}
const grid = (items) => h('div.grid', items.map(card));
const artistLinks = (t) => t.artists.flatMap((a, i) => [i ? ', ' : '', h('button.link', { onclick: (e) => { e.stopPropagation(); show({ page: 'artist', id: a.id }); } }, a.name)]);

function heart(t) {
  const b = iconButton('heartO', 'Like', async (e) => {
    e.stopPropagation();
    const on = !liked.has(t.id);
    setHeart(t.id, on);
    try { await call('setLiked', t.id, on); } catch (err) { setHeart(t.id, !on); toast(err.message); }
  });
  b.dataset.like = t.id; paintHeart(b);
  return b;
}
function paintHeart(b) { const on = liked.has(b.dataset.like); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Remove from liked songs' : 'Like'); b.title = b.getAttribute('aria-label'); b.replaceChildren(icon(on ? 'heart' : 'heartO')); }
function setHeart(id, on) { if (on) liked.add(id); else liked.delete(id); document.querySelectorAll(`[data-like="${CSS.escape(id)}"]`).forEach(paintHeart); }

function rows(tracks, source, { filter = false } = {}) {
  const box = h('div.tracks');
  const add = (items, from) => box.append(...items.map((t, i) => {
    const play = () => { if (!t.available) return toast('This song is not available on Yandex Music.'); if (player.current?.id === t.id && player.source === source) player.toggle(); else player.playList(tracks, from + i, source); };
    return h('div.row' + (t.available ? '' : '.off'), { 'data-track': t.id, ondblclick: play },
      h('button.num', { 'aria-label': `Play ${t.title}`, onclick: play }, h('span', String(from + i + 1)), icon('play')),
      cover(t.cover), h('div', h('div.clip', { dir: 'auto' }, h('b', t.title), t.version ? h('small', ' ' + t.version) : null, t.explicit ? h('span.e', { title: 'Explicit' }, 'E') : null), h('small.clip', { dir: 'auto', style: 'display:block' }, artistLinks(t))),
      h('div.clip.albumCell', { dir: 'auto' }, t.album ? h('button.link', { onclick: () => show({ page: 'album', id: t.album.id }) }, t.album.title) : ''),
      heart(t), h('span.time', clock(t.duration / 1000)),
      iconButton('add', 'Play next', () => { player.playNext(t); toast('Plays next: ' + t.title); }));
  }));
  add(tracks, 0);
  if (!filter) return Object.assign(box, { add });
  const input = h('input.filter', { placeholder: 'Find in this list', 'aria-label': 'Find in this list', dir: 'auto', oninput: () => {
    const q = input.value.trim().toLowerCase();
    [...box.children].forEach((el, i) => { el.hidden = q && !`${tracks[i].title} ${names(tracks[i])} ${tracks[i].album?.title || ''}`.toLowerCase().includes(q); });
  } });
  return [input, box];
}
function pageHead({ kind, title, sub, description, coverUrl, fallback, round, tracks, source, seeds }) {
  return h('div.head' + (round ? '.round' : ''), cover(coverUrl, fallback), h('div',
    h('small', { style: 'color:var(--soft)' }, kind), h('h1', { dir: 'auto' }, title), sub ? h('p', { dir: 'auto' }, sub) : null, description ? h('p', { dir: 'auto', title: description }, description) : null,
    h('div.actions', tracks?.length ? h('button.btn.main', { onclick: () => player.playList(tracks, player.shuffle ? Math.floor(Math.random() * tracks.length) : tracks.findIndex((t) => t.available), source) }, icon('play'), 'Play') : null,
      seeds ? h('button.btn', { onclick: () => player.playStation(seeds, 'station:' + seeds[0], title) }, icon('wave'), 'Start station') : null)));
}
const total = (tracks) => { const m = Math.round(tracks.reduce((s, t) => s + t.duration, 0) / 60000); return `${tracks.length} ${tracks.length === 1 ? 'song' : 'songs'}, ${m >= 60 ? `${Math.floor(m / 60)} hr ${m % 60} min` : `${m} min`}`; };
const checkLikes = (tracks) => call('isLiked', tracks.map((t) => t.id)).then((ids) => ids.forEach((id) => setHeart(id, true))).catch(() => {});

function pager(box, load, source) {
  let next = 1, busy = false;
  const more = h('div', { style: 'height:60px' });
  const watch = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting || busy || next === null) return;
    busy = true;
    try { const r = await load(next); next = r.next; box.push(r.items); } catch (err) { next = null; toast(err.message); }
    busy = false;
    if (next === null) { watch.disconnect(); more.remove(); } else { watch.unobserve(more); watch.observe(more); }
  }, { root: $('view'), rootMargin: '600px' });
  watch.observe(more);
  return more;
}
function pagedTracks(first, load, source) {
  const all = [...first.items], box = rows(all, source);
  checkLikes(all);
  const push = (items) => { const from = all.length; all.push(...items); box.add(items, from); checkLikes(items); markCurrent(); };
  return first.next === null ? [box] : [box, pager({ push }, load)];
}

// ---- Pages ----

const PAGES = {
  async welcome() {
    const button = h('button.btn.main', { onclick: async () => {
      button.disabled = true; button.textContent = 'Waiting for Yandex…';
      try { account = await call('signIn'); renderAccount(); show({ page: 'home' }, true); }
      catch (e) { if (e.message !== 'cancelled') toast(e.message); button.disabled = false; button.textContent = 'Sign in with Yandex'; }
    } }, 'Sign in with Yandex');
    return h('div.welcome', h('img', { src: 'icon.png', alt: '' }), h('h1', 'Your Yandex Music on this PC'),
      h('p', 'Sign in on Yandex’s own page. AlohaMusic never sees your password.'), button,
      h('p', { style: 'font-size:12px;margin-top:20px' }, 'Unofficial app. Not made or approved by Yandex. What you can play depends on your Yandex plan.'));
  },

  async home(_r, alive) {
    const canvas = h('canvas', { 'aria-hidden': 'true' });
    const state = h('p');
    const filters = h('div.filters');
    const seeds = () => [WAVE, ...Object.values(waveChoice).filter(Boolean)];
    const start = () => player.playStation(seeds(), 'mywave', 'My Wave');
    const big = h('button.big', { 'aria-label': 'Play My Wave', onclick: () => (player.source === 'mywave' && player.current ? player.toggle() : start()) }, icon('play'));
    const paint = () => {
      const on = player.source === 'mywave' && player.current;
      big.replaceChildren(icon(on && player.playing ? 'pause' : 'play')); big.setAttribute('aria-label', on && player.playing ? 'Pause My Wave' : 'Play My Wave');
      state.textContent = player.loading && player.pendingSource === 'mywave' ? 'Tuning in…' : on ? `${player.current.title}, ${names(player.current)}` : 'Endless music picked for you';
    };
    homePaint = paint; paint();
    (waveGroups ? Promise.resolve(waveGroups) : call('waveSettings')).then((groups) => {
      waveGroups = groups;
      filters.replaceChildren(...groups.map((g) => {
        const s = h('select', { onchange: () => { waveChoice[g.key] = s.value; start(); } }, h('option', { value: '' }, 'Any'), g.options.map((o) => h('option', { value: o.seed }, o.name)));
        s.value = waveChoice[g.key] || '';
        return h('label', g.title, s);
      }));
    }).catch(() => {});
    const rest = h('div', h('div.spin'));
    call('home').then(({ playlists, waves, error }) => {
      if (!alive()) return;
      const parts = [];
      if (playlists.length) parts.push(h('h2', 'Made for you'), grid(playlists));
      if (waves.length) parts.push(h('h2', 'More stations'), grid(waves));
      if (!parts.length) parts.push(note('No suggestions right now', error || 'Yandex sent no playlists. My Wave above still works.'));
      rest.replaceChildren(...parts);
    }).catch((e) => rest.replaceChildren(note('Suggestions did not load', e.message)));
    requestAnimationFrame(() => startWaves(canvas));
    return [h('div.wave', canvas, h('div.waveHead', big, h('div', { style: 'min-width:0' }, h('h1', 'My Wave'), state)), filters), rest];
  },

  async chart() { const t = await call('chart'); checkLikes(t); return [h('h1', 'Chart'), rows(t, 'chart')]; },

  async liked() {
    const t = await call('likedTracks');
    t.forEach((x) => setHeart(x.id, true));
    if (!t.length) return [h('h1', 'Liked songs'), note('No liked songs yet', 'Press the heart next to a song and it appears here, and in Yandex Music on your phone.')];
    return [pageHead({ kind: 'Library', title: 'Liked songs', sub: total(t), fallback: 'heart', tracks: t, source: 'liked' }), ...rows(t, 'liked', { filter: true })];
  },

  async search(r) {
    const types = [['track', 'Songs'], ['artist', 'Artists'], ['album', 'Albums'], ['playlist', 'Playlists']];
    $('search').value = r.text;
    const load = (page) => call('search', r.text, r.type, page);
    const first = await load(0);
    const tabs = h('div.tabs', { role: 'tablist' }, types.map(([id, label]) => h('button', { role: 'tab', 'aria-selected': String(id === r.type), onclick: () => render({ ...r, type: id }) }, label)));
    if (!first.items.length) return [tabs, note('Nothing found', `No ${types.find((t) => t[0] === r.type)[1].toLowerCase()} match “${r.text}”. Check the spelling or try another tab.`)];
    if (r.type === 'track') return [tabs, ...pagedTracks(first, load, 'search:' + r.text)];
    const g = grid(first.items);
    return [tabs, g, ...(first.next === null ? [] : [pager({ push: (items) => g.append(...items.map(card)) }, load)])];
  },

  async playlist(r) {
    const p = await call('playlist', r.id, r.generated);
    checkLikes(p.tracks);
    return [pageHead({ kind: 'Playlist', title: p.title, sub: total(p.tracks), description: p.description, coverUrl: p.cover, fallback: 'list', tracks: p.tracks, source: 'playlist:' + p.id, seeds: [p.uuid ? `playlist:${p.uuid}` : `playlist:${p.id.replace(':', '_')}`] }), rows(p.tracks, 'playlist:' + p.id, { filter: p.tracks.length > 20 })].flat();
  },
  async album(r) {
    const a = await call('album', r.id);
    checkLikes(a.tracks);
    return [pageHead({ kind: 'Album', title: a.title, sub: [a.subtitle, a.year, total(a.tracks)].filter(Boolean).join(' · '), description: a.description, coverUrl: a.cover, fallback: 'disc', tracks: a.tracks, source: 'album:' + a.id, seeds: [`album:${a.id}`] }), rows(a.tracks, 'album:' + a.id)];
  },
  async artist(r) {
    const a = await call('artist', r.id);
    checkLikes(a.tracks);
    return [pageHead({ kind: 'Artist', title: a.title, description: a.description, coverUrl: a.cover, fallback: 'person', round: true, tracks: a.tracks, source: 'artist:' + a.id, seeds: [`artist:${a.id}`] }),
      a.tracks.length ? [h('h2', 'Popular'), rows(a.tracks.slice(0, 10), 'artist:' + a.id), h('button.btn', { style: 'margin-top:12px', onclick: () => show({ page: 'artistTracks', id: a.id, title: a.title }) }, 'All songs')] : [],
      a.albums.length ? [h('h2', 'Albums'), grid(a.albums)] : []].flat();
  },
  async artistTracks(r) {
    const load = (page) => call('artistTracks', r.id, page);
    return [h('h1', { dir: 'auto' }, r.title), ...pagedTracks(await load(0), load, 'artistAll:' + r.id)];
  },
};
const EMPTY = { playlists: 'Playlists you make in Yandex Music appear here.', likedPlaylists: 'Playlists you save in Yandex Music appear here.', albums: 'Albums you like in Yandex Music appear here.', artists: 'Artists you like in Yandex Music appear here.' };
for (const key of Object.keys(EMPTY)) PAGES[key] = async () => {
  const items = await call('library', key), title = NAV.find((n) => n?.[0] === key)[2];
  return [h('h1', title), items.length ? grid(items) : note('Nothing here yet', EMPTY[key])];
};

// ---- My Wave animation: calm when idle, livelier while it plays ----

let homePaint = null, waveFrame = 0;
function stopWaves() { cancelAnimationFrame(waveFrame); homePaint = null; }
function startWaves(canvas) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let level = 0.35, t = 2, last = performance.now();
  const draw = (now) => {
    if (!canvas.isConnected) return;
    const w = canvas.clientWidth, hgt = canvas.clientHeight, dpr = devicePixelRatio;
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(hgt * dpr); }
    const goal = player.playing && player.source === 'mywave' ? 1 : 0.35;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    level += (goal - level) * Math.min(1, dt * 2); t += dt * (0.25 + level * 0.9);
    const c = canvas.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, hgt);
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      for (let x = 0; x <= w + 8; x += 8) {
        const edge = Math.min(1, Math.max(0, (x / w - 0.18) / 0.6));
        const y = hgt * 0.52 + edge * hgt * 0.36 * level * Math.sin(x * 0.0075 + t + i * 0.32) * Math.cos(x * 0.0031 - t * 0.6 + i * 0.12) + (i - 4) * 5 * edge;
        if (x) c.lineTo(x, y); else c.moveTo(x, y);
      }
      const g = c.createLinearGradient(w * 0.2, 0, w * 0.75, 0); g.addColorStop(0, 'rgba(204,255,219,0)'); g.addColorStop(1, `rgba(204,255,219,${0.12 + 0.06 * i * level})`);
      c.strokeStyle = g; c.lineWidth = 1.5; c.stroke();
    }
    if (!still) waveFrame = requestAnimationFrame(draw);
  };
  draw(last);
}

// ---- Player bar ----

const ui$ = {};
function buildPlayer() {
  ui$.cover = h('div'); ui$.title = h('b.clip', { dir: 'auto' }); ui$.sub = h('small.clip', { dir: 'auto' }); ui$.like = h('span');
  ui$.play = h('button.play', { 'aria-label': 'Play', onclick: () => player.toggle() });
  ui$.prev = iconButton('prev', 'Previous', () => player.advance(-1)); ui$.next = iconButton('next', 'Next', () => player.advance(1));
  ui$.shuffle = iconButton('shuffle', 'Shuffle', () => { player.setShuffle(!player.shuffle); saveUi(); });
  ui$.repeat = iconButton('repeat', 'Repeat', () => { player.repeat = { off: 'all', all: 'one', one: 'off' }[player.repeat]; paintPlayer(); saveUi(); });
  ui$.pos = h('span', '0:00'); ui$.len = h('span', '0:00');
  ui$.seek = h('input', { type: 'range', min: 0, max: 1000, value: 0, 'aria-label': 'Position', oninput: () => { ui$.drag = true; fill(ui$.seek); ui$.pos.textContent = clock(ui$.seek.value / 1000 * player.duration); }, onchange: () => { ui$.drag = false; player.seek(ui$.seek.value / 1000 * player.duration); } });
  ui$.mute = iconButton('volume', 'Mute', () => { $('audio').muted = !$('audio').muted; paintVolume(); saveUi(); });
  ui$.volume = h('input', { type: 'range', min: 0, max: 100, 'aria-label': 'Volume', oninput: () => { $('audio').muted = false; $('audio').volume = (ui$.volume.value / 100) ** 2; paintVolume(); }, onchange: saveUi });
  ui$.lyrics = iconButton('lyrics', 'Lyrics', () => togglePanel('lyrics')); ui$.queue = iconButton('queue', 'Queue', () => togglePanel('queue'));
  $('player').replaceChildren(h('div.now', ui$.cover, h('div', ui$.title, ui$.sub), ui$.like),
    h('div.mid', h('div.keys', ui$.shuffle, ui$.prev, ui$.play, ui$.next, ui$.repeat), h('div.seek', ui$.pos, ui$.seek, ui$.len)),
    h('div.right', ui$.lyrics, ui$.queue, ui$.mute, ui$.volume));
}
const fill = (r) => r.style.setProperty('--p', `${(r.value - r.min) / (r.max - r.min) * 100}%`);
function paintVolume() { const a = $('audio'); ui$.volume.value = a.muted ? 0 : Math.sqrt(a.volume) * 100; fill(ui$.volume); ui$.mute.replaceChildren(icon(a.muted || !a.volume ? 'mute' : 'volume')); }
let shown;
function paintPlayer() {
  const t = player.current;
  if (t !== shown) {
    shown = t;
    ui$.cover.replaceWith(ui$.cover = cover(t?.cover));
    ui$.title.textContent = t ? t.title : 'Nothing playing'; ui$.sub.replaceChildren(...(t ? artistLinks(t) : ['Pick a song or start My Wave']));
    ui$.like.replaceChildren(...(t ? [heart(t)] : []));
    document.title = t ? `${t.title} · ${names(t)}` : 'AlohaMusic';
    if (t) checkLikes([t]);
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = t ? new MediaMetadata({ title: t.title, artist: names(t), album: t.album?.title || '', artwork: t.cover ? [{ src: t.cover, sizes: '400x400' }] : [] }) : null;
    if (panel === 'lyrics') renderPanel();
  }
  ui$.play.replaceChildren(icon(player.playing ? 'pause' : 'play')); ui$.play.setAttribute('aria-label', player.playing ? 'Pause' : 'Play');
  ui$.play.disabled = !t; ui$.prev.disabled = !t; ui$.next.disabled = !t || (!player.stationSeeds && player.repeat !== 'all' && player.index >= player.queue.length - 1);
  ui$.shuffle.classList.toggle('on', player.shuffle && !player.stationSeeds); ui$.shuffle.disabled = !!player.stationSeeds; ui$.shuffle.setAttribute('aria-pressed', player.shuffle);
  ui$.repeat.classList.toggle('on', player.repeat !== 'off'); ui$.repeat.classList.toggle('one', player.repeat === 'one');
  const label = { off: 'Repeat: off', all: 'Repeat: all', one: 'Repeat: this song' }[player.repeat]; ui$.repeat.title = label; ui$.repeat.setAttribute('aria-label', label);
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = player.playing ? 'playing' : t ? 'paused' : 'none';
  paintTime(); markCurrent(); homePaint?.();
  if (panel === 'queue') renderPanel();
}
function paintTime() {
  const a = $('audio'), d = player.duration, now = player.loading && !a.currentTime ? 0 : a.currentTime;
  if (!ui$.drag) { ui$.seek.value = d ? now / d * 1000 : 0; fill(ui$.seek); ui$.pos.textContent = clock(now); }
  ui$.seek.disabled = !player.current; ui$.len.textContent = clock(d);
  if (panel === 'lyrics') followLyrics(now);
}
function markCurrent() { document.querySelectorAll('.row[data-track]').forEach((r) => r.classList.toggle('current', r.dataset.track === player.current?.id)); }

// ---- Side panel: queue and lyrics ----

let panel = null, lyricLines = null, lyricNow = -1, lyricTicket = 0;
function togglePanel(name) { panel = panel === name ? null : name; $('panel').hidden = !panel; ui$.queue.classList.toggle('on', panel === 'queue'); ui$.lyrics.classList.toggle('on', panel === 'lyrics'); if (panel) renderPanel(); }
function panelFrame(title, ...body) { $('panel').replaceChildren(h('header', h('h2', title), iconButton('close', 'Close', () => togglePanel(panel))), h('div.body', ...body)); }
function renderPanel() {
  if (panel === 'queue') {
    const top = $('panel').querySelector('.body')?.scrollTop || 0;
    const from = Math.max(0, player.index), items = player.queue.slice(from, from + 100);
    panelFrame(player.stationSeeds ? player.stationName : 'Queue', ...(items.length ? items.map((t, i) => h('div.row', { 'data-track': i ? '' : t.id, ondblclick: () => player.jump(from + i) },
      h('button', { 'aria-label': `Play ${t.title}`, onclick: () => (i ? player.jump(from + i) : player.toggle()) }, cover(t.cover)), h('div', { style: 'min-width:0' }, h('b.clip', { dir: 'auto', style: 'display:block' }, t.title), h('small.clip', { dir: 'auto', style: 'display:block' }, names(t))),
      i ? iconButton('close', 'Remove from queue', () => player.remove(from + i)) : h('span'))) : [note('The queue is empty', 'Songs you play appear here.')]));
    $('panel').querySelector('.body').scrollTop = top; markCurrent();
  } else if (panel === 'lyrics') {
    const t = player.current, ticket = ++lyricTicket; lyricLines = null; lyricNow = -1;
    if (!t) return panelFrame('Lyrics', note('Nothing playing', 'Play a song to see its lyrics.'));
    panelFrame('Lyrics', h('div.spin'));
    call('lyrics', t.id).then((l) => {
      if (ticket !== lyricTicket || panel !== 'lyrics') return;
      if (!l) return panelFrame('Lyrics', note('No lyrics', 'Yandex has no lyrics for this song.'));
      const lines = l.lines.map((x) => l.synced ? h('button.lyric', { dir: 'auto', onclick: () => player.seek(x.time / 1000) }, x.text) : h('p.lyric.plain', { dir: 'auto' }, x.text));
      panelFrame('Lyrics', ...lines);
      if (l.synced) { lyricLines = l.lines.map((x, i) => ({ time: x.time, el: lines[i] })); followLyrics($('audio').currentTime); }
    }).catch((e) => { if (ticket === lyricTicket && panel === 'lyrics') panelFrame('Lyrics', note('Lyrics did not load', e.message)); });
  }
}
function followLyrics(sec) {
  if (!lyricLines) return;
  let i = -1; for (let k = 0; k < lyricLines.length && lyricLines[k].time <= sec * 1000 + 150; k++) i = k;
  if (i === lyricNow) return;
  lyricLines[lyricNow]?.el.classList.remove('now'); lyricNow = i;
  if (i >= 0) { const el = lyricLines[i].el, body = el.parentElement; el.classList.add('now'); body.scrollTo({ top: el.offsetTop - body.offsetTop - body.clientHeight / 3, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
}

// ---- Search box ----

let suggestTimer, suggestTicket = 0;
function closeSuggest() { clearTimeout(suggestTimer); suggestTicket++; $('suggest').hidden = true; $('suggest').replaceChildren(); }
function runSearch(text) {
  text = text.trim(); if (!text) return;
  closeSuggest(); $('search').value = text; $('search').blur();
  const next = { page: 'search', text, type: route?.page === 'search' ? route.type : 'track' };
  if (route?.page === 'search') render(next); else show(next);
}
$('searchForm').addEventListener('submit', (e) => { e.preventDefault(); runSearch($('suggest').querySelector('.sel')?.textContent || $('search').value); });
$('search').addEventListener('input', () => {
  closeSuggest();
  const text = $('search').value.trim(), ticket = suggestTicket;
  if (text.length > 1) suggestTimer = setTimeout(async () => {
    const found = await call('suggest', text).catch(() => []);
    if (ticket !== suggestTicket || !found.length) return;
    $('suggest').replaceChildren(...found.map((s) => h('button', { type: 'button', tabindex: -1, dir: 'auto', onmousedown: (e) => { e.preventDefault(); runSearch(s); } }, s)));
    $('suggest').hidden = false;
  }, 220);
});
$('search').addEventListener('blur', closeSuggest);
$('search').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeSuggest(); $('search').blur(); }
  if (!['ArrowDown', 'ArrowUp'].includes(e.key) || $('suggest').hidden) return;
  e.preventDefault();
  const all = [...$('suggest').children], at = all.findIndex((b) => b.classList.contains('sel'));
  all[at]?.classList.remove('sel'); all[(at + (e.key === 'ArrowDown' ? 1 : at < 0 ? 0 : -1) + all.length) % all.length].classList.add('sel');
});

// ---- Keyboard, media keys, start ----

addEventListener('keydown', (e) => {
  if ((e.ctrlKey && e.key.toLowerCase() === 'f') || (e.key === '/' && !e.target.closest('input'))) { e.preventDefault(); $('search').focus(); $('search').select(); return; }
  if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); back(); return; }
  if (e.ctrlKey && e.key === 'ArrowRight') { e.preventDefault(); player.advance(1); return; }
  if (e.ctrlKey && e.key === 'ArrowLeft') { e.preventDefault(); player.advance(-1); return; }
  if (e.key === ' ' && !e.target.closest('input,select,button')) { e.preventDefault(); player.toggle(); }
});
addEventListener('mouseup', (e) => { if (e.button === 3) back(); });
if ('mediaSession' in navigator) {
  const on = (a, f) => navigator.mediaSession.setActionHandler(a, f);
  on('play', () => { if (!player.playing) player.toggle(); }); on('pause', () => { if (player.playing) player.toggle(); });
  on('nexttrack', () => player.advance(1)); on('previoustrack', () => player.advance(-1)); on('seekto', (d) => player.seek(d.seekTime));
}
player.addEventListener('change', paintPlayer); player.addEventListener('time', paintTime);
player.addEventListener('problem', (e) => toast(e.detail));
$('audio').addEventListener('volumechange', paintVolume);

(async () => {
  $('back').append(icon('back')); $('back').addEventListener('click', back); $('searchIcon').append(icon('search'));
  ui = (await call('settings')).ui || {};
  $('audio').volume = ui.volume ?? 0.6; $('audio').muted = !!ui.muted; player.repeat = ui.repeat || 'off'; player.shuffle = !!ui.shuffle; player.quality = ui.quality || 'high';
  buildPlayer(); paintVolume(); paintPlayer();
  account = await call('account'); renderAccount();
  show({ page: account ? 'home' : 'welcome' }, true);
})();
