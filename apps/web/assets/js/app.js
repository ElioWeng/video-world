/* Video World web shell — Phase 1 scaffold.
   Pages: home / search / category / player / favorites / history /
   playlist / profile / login / register / settings.
   Video discovery data is NOT wired yet: sections are labelled 待接入
   instead of showing fake results. Local favorites/history/playlists
   work offline via VWStore. */
(function () {
  const app = document.getElementById("app");
  const toast = document.getElementById("toast");
  const CATEGORIES = ["电影", "剧集", "动漫", "纪录片", "音乐", "游戏", "科技", "体育", "新闻", "旅行"];
  const SOURCES = [
    { name: "YouTube", note: "官方 API 搜索 + 官方嵌入播放", status: "待接入 API Key" },
    { name: "哔哩哔哩", note: "官方嵌入播放（无官方搜索 API）", status: "待接入" },
    { name: "腾讯视频", note: "部分视频支持官方嵌入", status: "待接入" },
    { name: "自有 / 公共领域", note: "站内原生播放器", status: "播放器已就绪" },
  ];

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.remove("show"), 2600);
  }
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function sourceCards() {
    return `<div class="grid">${SOURCES.map(s => `
      <div class="card glass">
        <div class="thumb"><span class="src">${esc(s.status)}</span>
          <img src="assets/icons/icon-play.svg" alt=""></div>
        <div class="card-body"><h3>${esc(s.name)}</h3><p>${esc(s.note)}</p></div>
      </div>`).join("")}</div>`;
  }
  function videoRow(v, extra = "") {
    return `<a class="row glass" href="#/player?id=${encodeURIComponent(v.id)}">
      <img class="cover" src="assets/icons/icon-play.svg" alt="">
      <div class="grow"><h3>${esc(v.title)}</h3><p>${esc(v.source || "")} ${extra}</p>
      ${v.duration ? `<div class="progress"><i style="width:${Math.min(100, (v.progress || 0) / v.duration * 100)}%"></i></div>` : ""}
      </div></a>`;
  }
  const empty = (icon, text, btn = "") =>
    `<div class="empty glass"><img src="assets/icons/${icon}" alt=""><div>${text}</div>${btn}</div>`;

  const pages = {
    home() {
      const hist = VWStore.history();
      return `<section class="page">
        <div class="hero-planet">
          <h1>Explore<br><b>The Video World</b></h1>
          <p>Discover · Play · Create</p>
          <img class="chev" src="assets/icons/icon-category.svg" alt="">
        </div>
        <h2 class="section-title">热门推荐</h2>
        <a class="hot-main" href="#/player?id=hot-main&title=热门推荐">
          <div class="scene scene-a"></div>
          <span class="label">沉浸式精选<small>视频来源待接入 · 界面预览</small></span></a>
        <div class="hot-row">
          <a class="hot-sub" href="#/search?q=${encodeURIComponent("城市")}">
            <div class="scene scene-b"></div><span class="label">城市夜色</span></a>
          <a class="hot-sub" href="#/search?q=${encodeURIComponent("旅行")}">
            <div class="scene scene-c"></div><span class="label">落日海岸</span></a>
        </div>
        <h2 class="section-title">分类探索</h2>
        <div class="cat-tiles">
          <a class="cat-tile glass c1" href="#/search?q=${encodeURIComponent("电影")}"><img src="assets/icons/icon-category.svg" alt=""><span>电影</span></a>
          <a class="cat-tile glass c2" href="#/search?q=${encodeURIComponent("音乐")}"><img src="assets/icons/icon-volume.svg" alt=""><span>音乐</span></a>
          <a class="cat-tile glass c3" href="#/search?q=${encodeURIComponent("动漫")}"><img src="assets/icons/icon-favorite.svg" alt=""><span>动漫</span></a>
          <a class="cat-tile glass c4" href="#/search?q=${encodeURIComponent("游戏")}"><img src="assets/icons/icon-fullscreen.svg" alt=""><span>游戏</span></a>
        </div>
        <h2 class="section-title"><img src="assets/icons/icon-history.svg" alt="">继续观看</h2>
        ${hist.length ? `<div class="list">${hist.slice(0, 5).map(v => videoRow(v)).join("")}</div>`
          : empty("icon-history.svg", "还没有观看记录。播放器已就绪，视频来源接入后这里会显示续播进度。")}
      </section>`;
    },
    search(params) {
      const q = params.get("q") || "";
      return `<section class="page">
        <h2 class="section-title"><img src="assets/icons/icon-search.svg" alt="">搜索</h2>
        <form id="searchForm" class="top-search" style="margin-bottom:18px">
          <img src="assets/icons/icon-search.svg" alt="" width="22" height="22">
          <input id="searchInput" type="search" value="${esc(q)}" placeholder="输入关键词…" aria-label="搜索关键词">
        </form>
        ${q ? `<div class="notice glass">「${esc(q)}」的跨平台搜索待接入：YouTube 官方 API（每日搜索配额 100 次）为第一来源，B 站与腾讯视频无官方搜索 API，只能部分实现。这里不显示假结果。</div>`
            : `<div class="chips">${CATEGORIES.map(c =>
                `<a class="chip glass" href="#/search?q=${encodeURIComponent(c)}">${c}</a>`).join("")}</div>`}
      </section>`;
    },
    category() {
      const rows = [
        ["电影", "scene-b", "官方嵌入与站内播放"], ["音乐", "scene-d", "MV 与现场"],
        ["动漫", "scene-a", "番剧与剧场版"], ["游戏", "scene-c", "实况与赛事"],
        ["纪录片", "scene-b", "自然与人文"], ["科技", "scene-d", "评测与发布会"],
      ];
      return `<section class="page">
        <h2 class="section-title"><img src="assets/icons/icon-category.svg" alt="">分类探索</h2>
        <div class="list">${rows.map(([name, scene, note]) => `
          <a class="cat-list-row glass" href="#/search?q=${encodeURIComponent(name)}">
            <span class="cat-thumb"><span class="scene ${scene}" style="position:absolute;inset:0"></span></span>
            <span><h3>${name}</h3><p>${note} · 待接入</p></span>
            <span class="chev-r">›</span></a>`).join("")}</div>
        <h2 class="section-title"><img src="assets/icons/icon-play.svg" alt="">来源状态</h2>
        ${sourceCards()}
      </section>`;
    },
    player(params) {
      const id = params.get("id") || "demo";
      const src = params.get("src") || "";
      const title = params.get("title") || "站内播放器";
      const fav = VWStore.isFavorite(id);
      return `<section class="page">
        <div class="player-immersive" id="playerShell">
          ${src ? `<video id="video" src="${esc(src)}" playsinline></video>`
                : `<video id="video" playsinline></video>`}
          <div class="player-overlay">
            <div class="times"><span id="curTime">00:00</span><span id="durTime">--:--</span></div>
            <input type="range" id="seekRange" min="0" max="100" value="0" aria-label="播放进度">
            <div class="player-controls">
              <button class="icon-btn" id="favBtn" aria-label="收藏">
                <img src="assets/icons/icon-favorite.svg" alt=""></button>
              <button class="icon-btn" id="volBtn" aria-label="音量">
                <img src="assets/icons/icon-volume.svg" alt=""></button>
              <button class="icon-btn" id="playBtn" aria-label="播放或暂停">
                <img src="assets/icons/icon-play.svg" alt=""></button>
              <input type="range" id="volRange" min="0" max="1" step="0.05" value="1" aria-label="音量大小" style="width:74px">
              <button class="icon-btn" id="fsBtn" aria-label="全屏">
                <img src="assets/icons/icon-fullscreen.svg" alt=""></button>
            </div>
          </div>
        </div>
        <h2 class="section-title">${esc(title)}</h2>
        ${src ? "" : `<div class="notice glass">沉浸式播放器已按设计图重做：自有 / 公共领域视频走原生播放，YouTube 与 B 站走官方嵌入。当前没有传入视频地址，控件为真实控件、暂无可播内容。</div>`}
      </section>`;
    },
    favorites() {
      const favs = VWStore.favorites();
      return `<section class="page">
        <h2 class="section-title"><img src="assets/icons/icon-favorite.svg" alt="">收藏</h2>
        ${favs.length ? `<div class="list">${favs.map(v => videoRow(v)).join("")}</div>`
          : empty("icon-favorite.svg", "还没有收藏。播放页点收藏图标即可加入，本地保存、云端同步队列已就绪。")}
      </section>`;
    },
    history() {
      const hist = VWStore.history();
      return `<section class="page">
        <h2 class="section-title"><img src="assets/icons/icon-history.svg" alt="">历史记录</h2>
        ${hist.length ? `<div class="list">${hist.map(v => videoRow(v)).join("")}</div>`
          : empty("icon-history.svg", "还没有观看历史。")}
      </section>`;
    },
    playlist() {
      const pls = VWStore.playlists();
      return `<section class="page">
        <h2 class="section-title"><img src="assets/icons/icon-playlist.svg" alt="">播放列表</h2>
        ${pls.length ? `<div class="list">${pls.map(pl => `
          <div class="row glass"><img class="cover" src="assets/icons/icon-playlist.svg" alt="">
            <div class="grow"><h3>${esc(pl.name)}</h3><p>${pl.items.length} 个视频</p></div></div>`).join("")}</div>`
          : empty("icon-playlist.svg", "还没有播放列表。")}
        <p style="margin-top:18px"><button class="btn" id="newPlaylist">
          <img src="assets/icons/icon-playlist.svg" alt="" width="24" height="24">新建播放列表</button></p>
      </section>`;
    },
    profile() {
      const u = VWStore.user;
      return `<section class="page">
        <div class="profile-head glass">
          <div class="avatar"><img src="assets/icons/icon-profile.svg" alt=""></div>
          <div><h2>${u ? esc(u.email) : "Video User"}</h2>
          <p>${u ? "本地演示登录 · 云端账号待部署" : "未登录 · 点下方登录"}</p></div>
        </div>
        ${u ? "" : `<p style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:18px">
          <a class="btn" href="#/login">登录</a><a class="btn ghost" href="#/register">注册</a></p>`}
        <div class="list">
          <a class="menu-row glass" href="#/favorites"><img src="assets/icons/icon-favorite.svg" alt="">我的收藏<span class="chev-r">${VWStore.favorites().length} ›</span></a>
          <a class="menu-row glass" href="#/history"><img src="assets/icons/icon-history.svg" alt="">观看历史<span class="chev-r">${VWStore.history().length} ›</span></a>
          <a class="menu-row glass" href="#/playlist"><img src="assets/icons/icon-playlist.svg" alt="">我的播放列表<span class="chev-r">${VWStore.playlists().length} ›</span></a>
          <a class="menu-row glass" href="#/settings"><img src="assets/icons/icon-settings.svg" alt="">个性化设置<span class="chev-r">›</span></a>
          <a class="menu-row glass" href="#/settings"><img src="assets/icons/icon-search.svg" alt="">关于我们<span class="chev-r">›</span></a>
        </div>
      </section>`;
    },
    login() { return authPage("login"); },
    register() { return authPage("register"); },
    settings() {
      const pref = JSON.parse(localStorage.getItem("vw-ui-pref") || "{}");
      const alpha = pref.alpha ?? 82, speed = pref.speed ?? 1, fx = pref.fx !== false, bg = pref.bg || "bg-1";
      return `<section class="page">
        <h2 class="section-title"><img src="assets/icons/icon-settings.svg" alt="">个性化设置</h2>
        <h3 style="margin:6px 2px 12px">背景选择</h3>
        <div class="bg-choices">${["bg-1","bg-2","bg-3","bg-4"].map(b =>
          `<button class="bg-choice ${b} ${bg === b ? "active" : ""}" data-bg="${b}" aria-label="背景 ${b}"></button>`).join("")}</div>
        <div class="list" style="margin-top:18px">
          <div class="setting-row glass"><div class="grow">界面效果<br><small>粒子与玻璃光效</small></div>
            <button class="switch ${fx ? "on" : ""}" id="fxSwitch" aria-label="界面效果开关"></button></div>
          <div class="setting-row glass"><div class="grow">透明度<br><small>玻璃面板不透明度</small></div>
            <input type="range" id="alphaRange" min="30" max="100" value="${alpha}">
            <b id="alphaVal">${alpha}%</b></div>
          <div class="setting-row glass"><div class="grow">动画速度<br><small>页面转场速度</small></div>
            <input type="range" id="speedRange" min="0.5" max="2" step="0.1" value="${speed}">
            <b id="speedVal">${Number(speed).toFixed(1)}x</b></div>
          <div class="setting-row glass"><div class="grow">本地数据同步<br>
            <small>待同步操作 ${VWStore.queueLength()} 条，API 部署后自动上报</small></div></div>
          <div class="setting-row glass"><div class="grow">账号安全<br>
            <small>PBKDF2-SHA256 100,000 次 + 随机盐 + 服务端 pepper</small></div></div>
        </div>
      </section>`;
    }
  };

  function authPage(mode) {
    const isLogin = mode === "login";
    return `<section class="page"><form class="form glass" id="authForm">
      <h2>${isLogin ? "登录" : "注册"}</h2>
      <p class="sub">独立账号系统（Workers + D1）待部署批准后启用；邮箱验证与密码重置邮件先不开（无自有发信域名，Ma 2026-12-12 定）。当前提交只保存本地演示状态，不发送到服务器。</p>
      <div class="field"><label for="email">邮箱</label>
        <input id="email" type="email" required autocomplete="email" placeholder="you@example.com"></div>
      <div class="field"><label for="password">密码</label>
        <input id="password" type="password" required minlength="8"
          autocomplete="${isLogin ? "current-password" : "new-password"}" placeholder="至少 8 位"></div>
      <button class="btn" type="submit">${isLogin ? "登录" : "创建账号"}</button>
      <p class="alt">${isLogin ? `没有账号？<a href="#/register">去注册</a>`
                               : `已有账号？<a href="#/login">去登录</a>`}</p>
    </form></section>`;
  }

  function bind(route, params) {
    document.querySelectorAll(".tabbar a").forEach(a =>
      a.classList.toggle("active", a.dataset.route === route));
    const sf = document.getElementById("searchForm");
    if (sf) sf.addEventListener("submit", e => {
      e.preventDefault();
      location.hash = "#/search?q=" + encodeURIComponent(document.getElementById("searchInput").value.trim());
    });
    const np = document.getElementById("newPlaylist");
    if (np) np.addEventListener("click", () => {
      const name = prompt("播放列表名称");
      if (name && name.trim()) { VWStore.createPlaylist(name.trim()); render(); showToast("已创建播放列表"); }
    });
    const af = document.getElementById("authForm");
    if (af) af.addEventListener("submit", e => {
      e.preventDefault();
      VWStore.setUser({ email: document.getElementById("email").value.trim() });
      showToast("本地演示登录状态已保存（云端账号待部署）");
      location.hash = "#/profile";
    });
    if (route === "player") bindPlayer(params);
    if (route === "settings") bindSettings();
  }

  function applyUiPref() {
    const pref = JSON.parse(localStorage.getItem("vw-ui-pref") || "{}");
    document.body.style.setProperty("--ui-alpha", (pref.alpha ?? 82) / 100);
    document.body.style.setProperty("--anim-speed", pref.speed ?? 1);
    document.getElementById("particles").style.display = pref.fx === false ? "none" : "";
    const bgs = { "bg-1": "#0B1440", "bg-2": "#082F49", "bg-3": "#431407", "bg-4": "#022C22" };
    document.body.style.background =
      `radial-gradient(120% 90% at 50% 0%, ${bgs[pref.bg] || bgs["bg-1"]} 0%, #050B1E 45%, #04081A 100%)`;
  }
  function saveUiPref(patch) {
    const pref = Object.assign(JSON.parse(localStorage.getItem("vw-ui-pref") || "{}"), patch);
    localStorage.setItem("vw-ui-pref", JSON.stringify(pref));
    applyUiPref();
  }
  function bindSettings() {
    document.querySelectorAll(".bg-choice").forEach(btn =>
      btn.addEventListener("click", () => { saveUiPref({ bg: btn.dataset.bg }); render(); }));
    const fx = document.getElementById("fxSwitch");
    fx.addEventListener("click", () => { saveUiPref({ fx: !fx.classList.contains("on") }); render(); });
    const alpha = document.getElementById("alphaRange");
    alpha.addEventListener("input", () => {
      document.getElementById("alphaVal").textContent = alpha.value + "%";
      saveUiPref({ alpha: Number(alpha.value) });
    });
    const speed = document.getElementById("speedRange");
    speed.addEventListener("input", () => {
      document.getElementById("speedVal").textContent = Number(speed.value).toFixed(1) + "x";
      saveUiPref({ speed: Number(speed.value) });
    });
  }

  function bindPlayer(params) {
    const video = document.getElementById("video");
    const playBtn = document.getElementById("playBtn");
    const playIcon = playBtn.querySelector("img");
    const id = params.get("id") || "demo";
    const title = params.get("title") || "站内播放器";
    const setIcon = () => { playIcon.src = video.paused
      ? "assets/icons/icon-play.svg" : "assets/icons/icon-pause.svg"; };
    playBtn.addEventListener("click", () => {
      if (!video.src) { showToast("暂无可播内容：视频来源待接入"); return; }
      video.paused ? video.play() : video.pause();
    });
    video.addEventListener("play", setIcon);
    video.addEventListener("pause", () => {
      setIcon();
      if (video.duration) VWStore.recordHistory(
        { id, title, source: "站内播放" }, video.currentTime, video.duration);
    });
    const vol = document.getElementById("volRange");
    vol.addEventListener("input", () => { video.volume = Number(vol.value); });
    document.getElementById("volBtn").addEventListener("click", () => {
      video.muted = !video.muted;
      showToast(video.muted ? "已静音" : "已取消静音");
    });
    document.getElementById("fsBtn").addEventListener("click", () => {
      const shell = document.getElementById("playerShell");
      if (document.fullscreenElement) document.exitFullscreen();
      else if (shell.requestFullscreen) shell.requestFullscreen();
    });
    const favBtn = document.getElementById("favBtn");
    favBtn.classList.toggle("active", VWStore.isFavorite(id));
    favBtn.addEventListener("click", () => {
      const on = VWStore.toggleFavorite({ id, title, source: "站内播放" });
      favBtn.classList.toggle("active", on);
      showToast(on ? "已收藏" : "已取消收藏");
    });
    const seek = document.getElementById("seekRange");
    const fmt = t => isFinite(t) ? String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(Math.floor(t % 60)).padStart(2, "0") : "--:--";
    video.addEventListener("timeupdate", () => {
      document.getElementById("curTime").textContent = fmt(video.currentTime);
      document.getElementById("durTime").textContent = fmt(video.duration);
      if (video.duration) seek.value = video.currentTime / video.duration * 100;
    });
    seek.addEventListener("input", () => {
      if (video.duration) video.currentTime = seek.value / 100 * video.duration;
    });
    setIcon();
  }

  function render() {
    const raw = location.hash.replace(/^#\//, "") || "home";
    const [route, qs] = raw.split("?");
    const params = new URLSearchParams(qs || "");
    const page = pages[route] || pages.home;
    app.innerHTML = page(params);
    bind(route in pages ? route : "home", params);
    window.scrollTo({ top: 0 });
  }

  document.getElementById("topSearch").addEventListener("submit", e => {
    e.preventDefault();
    const q = document.getElementById("topSearchInput").value.trim();
    location.hash = "#/search" + (q ? "?q=" + encodeURIComponent(q) : "");
  });
  window.addEventListener("hashchange", render);
  applyUiPref();
  render();

  /* Blue-purple particles */
  const canvas = document.getElementById("particles");
  const ctx = canvas.getContext("2d");
  let stars = [];
  function resize() {
    canvas.width = innerWidth; canvas.height = innerHeight;
    stars = Array.from({ length: Math.min(140, innerWidth / 9) }, () => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      r: Math.random() * 1.7 + .4, s: Math.random() * .35 + .06,
      hue: 205 + Math.random() * 75, tw: Math.random() * Math.PI * 2,
    }));
  }
  resize(); addEventListener("resize", resize);
  (function tick(t) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const st of stars) {
      st.y -= st.s; if (st.y < -4) { st.y = canvas.height + 4; st.x = Math.random() * canvas.width; }
      const a = .35 + .55 * Math.abs(Math.sin(t / 900 + st.tw));
      ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${st.hue},95%,76%,${a})`;
      ctx.shadowColor = `hsla(${st.hue},95%,70%,.9)`; ctx.shadowBlur = 7;
      ctx.fill(); ctx.shadowBlur = 0;
    }
    requestAnimationFrame(tick);
  })(0);
})();
