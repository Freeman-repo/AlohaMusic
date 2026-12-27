'use strict';
const { app, BrowserWindow, ipcMain, safeStorage, session, shell, net, Menu } = require('electron');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { YandexMusic, loginUrl, tokenFromRedirect } = require('./yandex');

// Tests run the unpackaged app against a local stand-in for Yandex.
const mock = !app.isPackaged && process.env.ALOHA_MOCK;
if (mock) app.setPath('userData', process.env.ALOHA_DATA);
app.setAppUserModelId('app.alohamusic.pc');

const file = (name) => path.join(app.getPath('userData'), name);
const readJson = (name) => { try { return JSON.parse(fs.readFileSync(file(name), 'utf8')); } catch { return {}; } };
const writeJson = (name, value) => { fs.mkdirSync(app.getPath('userData'), { recursive: true }); fs.writeFileSync(file(name), JSON.stringify(value)); };

let win = null, loginWindow = null, client = null;

// ---- Account: the token is encrypted by Windows for this user and never reaches the page ----

function saveAccount(account) {
  const { token, ...info } = account;
  const canEncrypt = safeStorage.isEncryptionAvailable();
  writeJson('account.json', { ...info, token: canEncrypt ? safeStorage.encryptString(token).toString('base64') : null });
}
function loadAccount() {
  const saved = readJson('account.json');
  if (!saved.token || !safeStorage.isEncryptionAvailable()) return null;
  try { return { ...saved, token: safeStorage.decryptString(Buffer.from(saved.token, 'base64')) }; } catch { return null; }
}
const publicAccount = () => (client.account ? { name: client.account.name, plus: client.account.plus } : null);

function openLogin() {
  if (mock) return Promise.resolve('test-token');
  if (loginWindow) { loginWindow.focus(); return Promise.reject(new Error('The sign-in window is already open.')); }
  return new Promise((resolve, reject) => {
    const state = crypto.randomBytes(32).toString('hex');
    // A temporary session: nothing from the sign-in page is kept on disk.
    const ses = session.fromPartition('login-' + state.slice(0, 8), { cache: false });
    const chrome = process.versions.chrome.split('.')[0];
    ses.setUserAgent(`Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chrome}.0.0.0 Safari/537.36`);
    ses.setPermissionRequestHandler((_wc, _permission, done) => done(false));
    const w = loginWindow = new BrowserWindow({
      parent: win, width: 520, height: 760, title: 'Sign in to Yandex', autoHideMenuBar: true,
      webPreferences: { session: ses, sandbox: true, contextIsolation: true, nodeIntegration: false },
    });
    let done = false;
    const finish = (error, token) => {
      if (done) return;
      done = true; loginWindow = null;
      if (error) reject(error); else resolve(token);
      ses.clearStorageData().catch(() => {});
      if (!w.isDestroyed()) w.destroy();
    };
    const check = (url) => {
      try {
        const token = tokenFromRedirect(url, state);
        if (token) finish(null, token);
        return !!token;
      } catch (e) { finish(e); return true; }
    };
    const onNavigate = (event, url) => { if (check(event.url || url)) event.preventDefault?.(); };
    w.webContents.on('will-redirect', onNavigate);
    w.webContents.on('will-navigate', onNavigate);
    w.webContents.on('did-navigate', (_e, url) => check(url));
    w.webContents.on('did-navigate-in-page', (_e, url) => check(url));
    ses.webRequest.onHeadersReceived((details, next) => {
      const location = Object.entries(details.responseHeaders || {}).find(([k]) => k.toLowerCase() === 'location')?.[1]?.[0];
      if (location && details.resourceType === 'mainFrame') setImmediate(() => check(location));
      next({});
    });
    w.webContents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith('https://')) w.loadURL(url);
      return { action: 'deny' };
    });
    w.on('page-title-updated', (e) => { e.preventDefault(); try { w.setTitle('Sign in to Yandex: ' + new URL(w.webContents.getURL()).hostname); } catch { /* keep the title */ } });
    w.on('closed', () => finish(new Error('cancelled')));
    w.loadURL(loginUrl(state)).catch((e) => {
      if (!done && e.code !== 'ERR_ABORTED') finish(new Error('Could not open the Yandex sign-in page. Check your internet connection.'));
    });
  });
}

// ---- What the page may ask for ----

const id = (v) => { if (!/^[\w:.-]{1,80}$/.test(String(v))) throw new Error('Invalid ID'); return String(v); };
const seedList = (v) => { if (!Array.isArray(v) || !v.length || v.length > 20 || !v.every((s) => typeof s === 'string' && s.length < 300)) throw new Error('Invalid station'); return v; };
const api = {
  account: () => publicAccount(),
  async signIn() {
    const account = await client.signIn(await openLogin());
    client.setAccount(account);
    saveAccount(account);
    return publicAccount();
  },
  signOut() { client.setAccount(null); fs.rmSync(file('account.json'), { force: true }); return null; },
  home: () => client.home(),
  chart: () => client.chart(),
  waveSettings: () => client.waveSettings(),
  search: (text, type, page) => {
    if (!['track', 'artist', 'album', 'playlist'].includes(type)) throw new Error('Invalid search');
    return client.search(String(text).slice(0, 200), type, Number(page) || 0);
  },
  suggest: (text) => client.suggest(String(text).slice(0, 200)),
  likedTracks: () => client.likedTracks(),
  isLiked: (ids) => client.isLiked(ids.map(id)),
  setLiked: (trackId, liked) => client.setLiked(id(trackId), liked === true),
  library: (section) => {
    if (!['playlists', 'likedPlaylists', 'albums', 'artists'].includes(section)) throw new Error('Invalid library section');
    return client.library(section);
  },
  playlist: (playlistId, generated) => client.playlist(id(playlistId), generated === true),
  album: (albumId) => client.album(id(albumId)),
  artist: (artistId) => client.artist(id(artistId)),
  artistTracks: (artistId, page) => client.artistTracks(id(artistId), Number(page) || 0),
  stream: (trackId, quality) => client.streamUrl(id(trackId), quality),
  lyrics: (trackId) => client.lyrics(id(trackId)),
  station: (seeds, sessionId) => client.station(seedList(seeds), sessionId ? String(sessionId) : undefined),
  feedback: (station, type, trackId, seconds) => {
    if (!['radioStarted', 'trackStarted', 'trackFinished', 'skip'].includes(type)) throw new Error('Invalid event');
    return client.feedback({ sessionId: String(station.sessionId), batchId: station.batchId, seeds: seedList(station.seeds) }, type, trackId && id(trackId), seconds);
  },
  settings: () => readJson('settings.json'),
  saveSettings: (value) => { writeJson('settings.json', { ...readJson('settings.json'), ui: value }); },
  version: () => app.getVersion(),
};

ipcMain.handle('api', async (event, name, args) => {
  if (event.sender !== win?.webContents || !Object.hasOwn(api, name)) return { error: 'Not allowed' };
  try { return { value: await api[name](...args) }; }
  catch (e) { return { error: e.message, status: e.status }; }
});

// ---- Window ----

function createWindow() {
  const { bounds = {}, maximized } = readJson('window.json');
  win = new BrowserWindow({
    width: bounds.width || 1180, height: bounds.height || 780, minWidth: 760, minHeight: 540,
    show: false, title: 'AlohaMusic', backgroundColor: '#081a29', autoHideMenuBar: true,
    icon: path.join(__dirname, 'ui', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'), sandbox: true, contextIsolation: true, nodeIntegration: false,
      backgroundThrottling: false, spellcheck: false, autoplayPolicy: 'no-user-gesture-required',
    },
  });
  if (maximized) win.maximize();
  win.once('ready-to-show', () => win.show());
  win.on('close', () => writeJson('window.json', { bounds: win.getNormalBounds(), maximized: win.isMaximized() }));
  win.on('closed', () => { win = null; });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.loadFile(path.join(__dirname, 'ui', 'index.html'));
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(app.isPackaged ? null : Menu.getApplicationMenu());
    session.defaultSession.setPermissionRequestHandler((_wc, _permission, done) => done(false));
    const language = ['ru', 'uk', 'be', 'kk', 'uz', 'hy', 'he', 'en'].find((l) => app.getLocale().startsWith(l)) || 'en';
    client = new YandexMusic({
      language, fetch: (url, init) => net.fetch(url, { ...init, credentials: 'omit' }),
      ...(mock ? { base: mock, images: mock, wheelBase: mock, isMedia: (u) => u.startsWith(mock), resolveStream: (xml) => mock + xml.match(/<path>(.*)<\/path>/)[1] } : {}),
    });
    if (mock) safeStorage.setUsePlainTextEncryption?.(true); // the Linux test machine has no key store
    client.setAccount(loadAccount());
    createWindow();
  });
  app.on('window-all-closed', () => app.quit());
}
