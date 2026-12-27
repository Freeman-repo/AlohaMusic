'use strict';
// Queue and playback. The page listens to `change`, `time` and `problem` events.
class Player extends EventTarget {
  constructor(audio, call) {
    super();
    Object.assign(this, { audio, call, queue: [], index: -1, original: null, shuffle: false, repeat: 'off', quality: 'high', loading: false, failures: 0, ticket: 0, heard: 0, last: 0, source: '' });
    audio.addEventListener('ended', () => { this.report('trackFinished'); this.advance(1, true); });
    audio.addEventListener('timeupdate', () => {
      const d = audio.currentTime - this.last;
      if (d > 0 && d < 2) this.heard += d;
      this.last = audio.currentTime;
      this.emit('time');
    });
    for (const e of ['play', 'pause']) audio.addEventListener(e, () => this.emit('change'));
    audio.addEventListener('playing', () => { this.failures = 0; this.loading = false; this.emit('change'); });
    audio.addEventListener('error', () => { if (audio.getAttribute('src')) this.recover(); });
  }
  emit(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail })); }
  get current() { return this.queue[this.index] || null; }
  get playing() { return this.current && !this.audio.paused; }
  get station() { return this.current?.station || null; }
  get duration() { return Number.isFinite(this.audio.duration) && this.audio.duration > 0 ? this.audio.duration : (this.current?.duration || 0) / 1000; }

  playList(tracks, start = 0, source = '') {
    const chosen = tracks[start];
    const list = tracks.filter((t) => t.available);
    if (!list.length) return this.emit('problem', 'None of these songs can be played right now.');
    this.skipReport();
    this.stationSeeds = null; this.source = source;
    this.queue = [...list]; this.original = [...list];
    let i = Math.max(0, list.indexOf(chosen));
    if (this.shuffle) { this.mix(i); i = 0; }
    this.load(i);
  }

  async playStation(seeds, source, name) {
    const ticket = ++this.ticket;
    this.loading = true; this.pendingSource = source; this.emit('change');
    try {
      const { sessionId, tracks } = await this.call('station', seeds);
      if (ticket !== this.ticket) return;
      if (!tracks.length) throw new Error('Yandex sent no songs for this station. Try different settings.');
      this.skipReport();
      this.stationSeeds = seeds; this.sessionId = sessionId; this.stationName = name; this.source = source;
      this.queue = tracks; this.original = null;
      this.call('feedback', tracks[0].station, 'radioStarted').catch(() => {});
      this.load(0);
    } catch (e) {
      if (ticket === this.ticket) { this.loading = false; this.emit('change'); }
      this.emit('problem', e.message);
    }
  }

  async refill() {
    if (!this.stationSeeds || this.refilling || this.index < this.queue.length - 2) return;
    const seeds = this.stationSeeds;
    this.refilling = (async () => {
      try {
        const { sessionId, tracks } = await this.call('station', seeds, this.sessionId);
        if (seeds !== this.stationSeeds) return;
        this.sessionId = sessionId;
        const have = new Set(this.queue.slice(-30).map((t) => t.id));
        this.queue.push(...tracks.filter((t) => !have.has(t.id)));
        this.emit('change');
      } catch (e) { this.refillError = e; }
    })();
    await this.refilling; this.refilling = null;
  }

  async load(i, at = 0) {
    const ticket = ++this.ticket;
    this.index = i; this.loading = true; this.heard = at ? this.heard : 0; this.last = at; this.retried = at > 0;
    this.audio.pause();
    this.emit('change');
    const track = this.current;
    try {
      const { url } = await this.call('stream', track.id, this.quality);
      if (ticket !== this.ticket) return;
      this.audio.src = url;
      if (at) this.audio.currentTime = at;
      await this.audio.play();
      if (!at && track.station) this.call('feedback', track.station, 'trackStarted', track.id).catch(() => {});
    } catch (e) {
      if (ticket !== this.ticket || e.name === 'AbortError') return;
      if (e.name === 'NotSupportedError') return; // the audio "error" event handles it
      this.fail(e);
    }
    this.refill();
  }

  // Stream links expire. Ask for a new one once and continue from the same place.
  recover() {
    if (!this.current) return;
    if (this.retried) return this.fail(new Error('This song could not be played.'));
    this.load(this.index, Math.max(0.01, this.last));
  }

  fail(e) {
    this.loading = false;
    this.audio.removeAttribute('src'); this.audio.load();
    this.emit('change');
    this.emit('problem', `${this.current?.title || 'Song'}: ${e.message}`);
    const canSkip = e.status !== 401 && ++this.failures < 3 && navigator.onLine && this.index < this.queue.length - 1;
    if (canSkip) { const t = this.ticket; setTimeout(() => { if (t === this.ticket) this.load(this.index + 1); }, 1500); }
  }

  toggle() {
    if (this.loading) return;
    if (!this.current) return;
    if (!this.audio.getAttribute('src')) { if (!this.loading) { this.failures = 0; this.load(this.index); } }
    else if (this.audio.paused) this.audio.play().catch(() => {}); else this.audio.pause();
  }

  async advance(step, natural = false) {
    if (!this.current) return;
    if (natural && this.repeat === 'one') return this.load(this.index);
    if (!natural) {
      if (step < 0 && this.audio.currentTime > 4) { this.seek(0); return; }
      this.skipReport();
    }
    let i = this.index + step;
    if (i >= this.queue.length && this.stationSeeds) {
      const ticket = this.ticket; this.loading = true; this.emit('change');
      await (this.refilling || this.refill());
      if (ticket !== this.ticket) return;
      if (i >= this.queue.length) { this.loading = false; this.emit('change'); return this.emit('problem', this.refillError?.message || 'The station has no more songs.'); }
    }
    if (i >= this.queue.length) {
      if (this.repeat !== 'all') { this.audio.pause(); this.seek(0); this.emit('change'); return; }
      i = 0;
    }
    this.failures = 0;
    this.load(Math.max(0, i));
  }

  seek(s) { if (this.audio.getAttribute('src')) { this.audio.currentTime = s; this.last = s; this.emit('time'); } }
  jump(i) { if (this.queue[i]) { this.skipReport(); this.failures = 0; this.load(i); } }
  playNext(track) {
    if (!this.current) return this.playList([track]);
    const { station, ...plain } = track;
    this.queue.splice(this.index + 1, 0, plain); this.original?.push(plain);
    this.emit('change');
  }
  remove(i) {
    if (i === this.index) return;
    const [t] = this.queue.splice(i, 1);
    if (this.original) this.original = this.original.filter((x) => x !== t);
    if (i < this.index) this.index--;
    this.emit('change');
  }

  mix(first) {
    const rest = [...this.queue], [head] = rest.splice(first, 1);
    for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    this.queue = [head, ...rest];
  }
  setShuffle(on) {
    this.shuffle = on;
    if (this.current && !this.stationSeeds) {
      const now = this.current;
      if (on) { this.mix(this.index); this.index = 0; }
      else if (this.original) { this.queue = [...this.original]; this.index = Math.max(0, this.queue.indexOf(now)); }
    }
    this.emit('change');
  }

  report(type) {
    const t = this.current;
    if (t?.station && this.heard > 0) this.call('feedback', t.station, type, t.id, Math.min(this.heard, this.duration || this.heard)).catch(() => {});
    this.heard = 0;
  }
  skipReport() { this.report(this.duration && this.audio.currentTime > this.duration - 1.5 ? 'trackFinished' : 'skip'); }
  stop() { this.ticket++; this.audio.pause(); this.audio.removeAttribute('src'); this.audio.load(); Object.assign(this, { queue: [], original: null, index: -1, stationSeeds: null, loading: false, source: '' }); this.emit('change'); }
}
