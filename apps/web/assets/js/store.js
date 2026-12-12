/* Video World local store + sync queue (plan §10.5)
   Local-first: favorites / history / playlists live locally and queue for
   cloud sync with idempotency keys. Cloud sync activates when the API
   is deployed; until then the queue is preserved, never dropped. */
(function () {
  const KEY = "vw-state-v1";
  const defaults = { user: null, favorites: {}, history: {}, playlists: [], queue: [] };
  let state;
  try { state = Object.assign({}, defaults, JSON.parse(localStorage.getItem(KEY) || "{}")); }
  catch { state = { ...defaults }; }

  function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
  function uid() {
    const a = new Uint8Array(16); crypto.getRandomValues(a);
    return [...a].map(b => b.toString(16).padStart(2, "0")).join("");
  }
  function enqueue(type, payload) {
    state.queue.push({ key: uid(), type, payload, at: Date.now(), retries: 0 });
    save();
  }

  window.VWStore = {
    get user() { return state.user; },
    setUser(u) { state.user = u; save(); },
    favorites() { return Object.values(state.favorites).filter(f => !f.deletedAt); },
    isFavorite(id) { const f = state.favorites[id]; return !!(f && !f.deletedAt); },
    toggleFavorite(video) {
      const now = Date.now();
      if (this.isFavorite(video.id)) {
        state.favorites[video.id] = { ...video, deletedAt: now }; // tombstone
        enqueue("favorite.remove", { videoId: video.id, at: now });
        save(); return false;
      }
      state.favorites[video.id] = { ...video, addedAt: now, deletedAt: null };
      enqueue("favorite.add", { video, at: now });
      save(); return true;
    },
    history() { return Object.values(state.history).sort((a, b) => b.watchedAt - a.watchedAt); },
    recordHistory(video, progress, duration, opts = {}) {
      const prev = state.history[video.id];
      let next = progress;
      if (prev && !opts.reset) next = Math.max(prev.progress || 0, progress); // auto-sync: max wins
      state.history[video.id] = { ...video, progress: next, duration, watchedAt: Date.now() };
      enqueue(opts.reset ? "history.reset" : "history.progress",
        { videoId: video.id, progress: next, duration, reset: !!opts.reset, at: Date.now() });
      save();
    },
    playlists() { return state.playlists; },
    createPlaylist(name) {
      const pl = { id: uid(), name, items: [], createdAt: Date.now() };
      state.playlists.push(pl);
      enqueue("playlist.create", { playlist: pl });
      save(); return pl;
    },
    queueLength() { return state.queue.length; },
  };
})();
