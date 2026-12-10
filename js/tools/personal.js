/* 🎨 Make it ours: themes, day/night, cursor, ambience sounds, music, nickname generator, easter eggs, seasonal greetings */
(function () {
  const LN = window.LN, U = LN.util, T = LN.tools, P = LN.prefs, esc = U.esc, A = "us";
  const FREE = ["", "forest", "dream"], PAID = { midnight: "theme-midnight", scrapbook: "theme-scrapbook" };
  const apply = async () => {
    const h = document.documentElement; let th = P.get("theme") || "";
    if (PAID[th]) { try { if (!(await LN.xp.owns(PAID[th]))) th = ""; } catch (e) { th = ""; } }
    th ? (h.dataset.theme = th) : delete h.dataset.theme;
    const m = P.get("mode"); const dark = m === "dark" || (m === "auto" && (new Date().getHours() >= 20 || new Date().getHours() < 6));
    dark ? (h.dataset.mode = "dark") : delete h.dataset.mode;
    ["heart", "flower", "star"].forEach((c) => h.classList.remove("cur-" + c)); if (P.get("cursor")) h.classList.add("cur-" + P.get("cursor"));
  };
  window.addEventListener("load", () => setTimeout(apply, 400)); P.on(apply); apply();
  /* welcome line under the intro names */
  LN.personal = { welcomeLine: () => { const w = P.get("welcome_" + (LN.ctx && LN.ctx.who)); return w || ""; } };
  T.register({ id: "theme", area: A, icon: "🎨", name: "Look & Feel", desc: "Themes, night mode, cursor", order: 1, render: async (root) => {
    const owned = {}; for (const k of Object.keys(PAID)) owned[k] = await LN.xp.owns(PAID[k]).catch(() => false);
    const TH = [["", "Rosy 🌸"], ["forest", "Forest 🌿"], ["dream", "Dream ☁️"], ["scrapbook", "Scrapbook 📒"], ["midnight", "Midnight 🌙"]];
    const draw = () => { root.innerHTML = `<div class="card"><p class="eyebrow">Theme</p><div class="chips">${TH.map(([k, n]) => { const lock = PAID[k] && !owned[k]; return `<button class="chip ${P.get("theme") === k || (!P.get("theme") && !k) ? "on" : ""}" data-t="${k}" ${lock ? "disabled" : ""}>${n}${lock ? " 🔒" : ""}</button>`; }).join("")}</div><small class="muted">🔒 themes are in the Reward Shop (Our World)</small></div>
      <div class="card"><p class="eyebrow">Day / Night</p><div class="chips">${[["auto", "Auto 🌗"], ["light", "Day ☀️"], ["dark", "Night 🌙"]].map(([k, n]) => `<button class="chip ${P.get("mode") === k ? "on" : ""}" data-m="${k}">${n}</button>`).join("")}</div></div>
      <div class="card"><p class="eyebrow">Cursor</p><div class="chips">${[["", "Normal"], ["heart", "💗"], ["flower", "🌸"], ["star", "⭐"]].map(([k, n]) => `<button class="chip ${P.get("cursor") === k ? "on" : ""}" data-c="${k}">${n}</button>`).join("")}</div></div>
      <div class="card"><label class="field">My welcome line under our names<input id="wl" maxlength="40" value="${esc(P.get("welcome_" + LN.ctx.who) || "")}" placeholder="our little garden"></label></div>`;
      U.$$("[data-t]", root).forEach((b) => (b.onclick = () => { P.set("theme", b.dataset.t); draw(); })); U.$$("[data-m]", root).forEach((b) => (b.onclick = () => { P.set("mode", b.dataset.m); draw(); })); U.$$("[data-c]", root).forEach((b) => (b.onclick = () => { P.set("cursor", b.dataset.c); draw(); }));
      U.$("#wl", root).onchange = (e) => P.set("welcome_" + LN.ctx.who, e.target.value); }; draw();
  } });
  /* ambience: sounds made live with WebAudio, so there are no audio files to load */
  let amb = null;
  const stopAmb = () => { if (amb) { try { amb.src.stop(); amb.ctx.close(); } catch (e) {} amb = null; } };
  const startAmb = (kind) => { stopAmb(); const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const ctx = new AC(), len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0); let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; d[i] = kind === "rain" ? w : (last = (last + 0.02 * w) / 1.02) * 3.5; } const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; const f = ctx.createBiquadFilter(); f.type = kind === "rain" ? "highpass" : "lowpass"; f.frequency.value = kind === "rain" ? 1500 : kind === "fire" ? 500 : 700; const g = ctx.createGain(); g.gain.value = kind === "rain" ? 0.06 : 0.25; if (kind === "ocean") { const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.1; lg.gain.value = 0.12; lfo.connect(lg); lg.connect(g.gain); lfo.start(); } src.connect(f); f.connect(g); g.connect(ctx.destination); src.start(); amb = { ctx, src }; };
  T.register({ id: "ambience", area: A, icon: "🌧️", name: "Background Ambience", desc: "Rain, ocean or fireplace sounds", order: 2, render: async (root) => {
    root.innerHTML = `<div class="card center"><div class="chips">${[["rain", "🌧️ Rain"], ["ocean", "🌊 Ocean"], ["fire", "🔥 Fireplace"]].map(([k, n]) => `<button class="chip" data-k="${k}">${n}</button>`).join("")}<button class="chip" data-k="">⏹ Off</button></div><small class="muted">Plays while the site stays open on this device.</small></div>`;
    U.$$(".chip", root).forEach((b) => (b.onclick = () => { b.dataset.k ? startAmb(b.dataset.k) : stopAmb(); U.$$(".chip", root).forEach((x) => x.classList.toggle("on", x === b && !!b.dataset.k)); }));
  } });
  T.listTool({ id: "music", area: A, icon: "🎵", name: "Our Playlist", desc: "Songs & links, tap to open or embed", order: 3, coll: "playlist", fields: [{ k: "text", label: "Song", ph: "Perfect – Ed Sheeran" }, { k: "link", label: "YouTube or Spotify link (optional)", ph: "https://…" }], line: (it) => { const y = (it.link || "").match(/(?:youtu\.be\/|v=)([\w-]{11})/), sp = (it.link || "").match(/open\.spotify\.com\/(track|playlist|album)\/(\w+)/); return `<b>🎵 ${esc(it.text)}</b>${y ? `<iframe loading="lazy" style="width:100%;height:200px;border:0;border-radius:12px" src="https://www.youtube-nocookie.com/embed/${y[1]}" allow="autoplay; encrypted-media" allowfullscreen></iframe>` : sp ? `<iframe loading="lazy" style="width:100%;height:152px;border:0;border-radius:12px" src="https://open.spotify.com/embed/${sp[1]}/${sp[2]}"></iframe>` : /^https:\/\//.test(it.link || "") ? `<a href="${esc(it.link)}" target="_blank" rel="noopener noreferrer">Open ↗</a>` : ""}`; } });
  const A1 = ["Honey", "Sunshine", "Sweet", "Cuddle", "Starlight", "Little", "Moon", "Sugar", "Cutie", "Darling"], A2 = ["bun", "pie", "bear", "blossom", "pea", "muffin", "star", "bean", "petal", "cloud"];
  T.drawTool({ id: "nicknames", area: A, icon: "🏷️", name: "Nickname Generator", desc: "A fresh cute name", pool: A1.flatMap((a) => A2.map((b) => a + " " + b)).slice(0, 60), btn: "New nickname 🏷️", order: 4 });
  /* easter eggs: tap the garden title 7 times, or type "love" anywhere */
  let taps = 0, buf = ""; document.addEventListener("click", (e) => { if (e.target.closest(".brand, .logo, #menulbl")) { if (++taps === 7) { taps = 0; LN.ui.modal({ icon: "🥚", title: "You found a secret!", text: "I love you more than yesterday and less than tomorrow 💗", tone: "win", buttons: [{ label: "Aww 💗", value: true, kind: "primary" }], dismiss: true }); LN.fx.confetti(40); LN.xp.award("egg", 15, { key: "egg:7taps", label: "Easter egg" }); } setTimeout(() => (taps = 0), 4000); } });
  document.addEventListener("keydown", (e) => { if (/input|textarea/i.test(e.target.tagName)) return; buf = (buf + e.key).slice(-5).toLowerCase(); if (buf === "iloveu" || buf.endsWith("love")) { buf = ""; LN.art.burst(innerWidth / 2, innerHeight / 2, ["💗", "💜", "🌸"], 30); } });
  /* seasonal / special-day greeting on Home */
  LN.home.add({ id: "season", order: 5, render: () => { const d = new Date(), m = d.getMonth() + 1, day = d.getDate(), md = String(m).padStart(2, "0") + "-" + String(day).padStart(2, "0"), S = LN.gen.settings;
    const g = md === S.birthdayA ? `🎂 Happy birthday, ${LN.ctx.name("a")}!` : md === S.birthdayB ? `🎂 Happy birthday, ${LN.ctx.name("b")}!` : S.anniversary && S.anniversary.slice(5) === md ? "💍 Happy anniversary!" : md === "02-14" ? "💘 Happy Valentine's Day!" : (m === 12 && day >= 24 && day <= 26) ? "🎄 Merry Christmas, my love!" : md === "01-01" ? "🎆 Happy New Year!" : ""; return g ? `<section class="card center special"><p class="bignum" style="font-size:1.5rem">${esc(g)}</p></section>` : ""; } });
  T.register({ id: "suggest", area: A, icon: "💡", name: "Suggestion Box", desc: "Ideas to make our site better", order: 9, render: async (r) => T.byId("suggest").inner(r) });
  T.byId("suggest").inner = (r) => { const t = LN.tools; const tmp = { id: "suggest2" }; /* reuse list tool body */ return LN.store.list("suggest", { fresh: true }).then((items) => { r.innerHTML = `<form class="card lform" id="sf2"><label class="field">An idea<input name="t" maxlength="160" placeholder="A feature we'd love…"></label><button class="btn">Send 💡</button></form><div class="stack">${items.map((i) => `<div class="card litem"><b>💡 ${esc(i.t)}</b><span class="muted">${esc(LN.ctx.name(i.author))} · 👍 ${i.votes || 0}</span><button class="btn small ghost" data-v="${i.id}">👍</button></div>`).join("")}</div>`; U.$("#sf2", r).onsubmit = async (e) => { e.preventDefault(); const v = new FormData(e.target).get("t").trim(); if (v) { await LN.store.add("suggest", { t: v, votes: 0 }); T.byId("suggest").inner(r); } }; U.$$("[data-v]", r).forEach((b) => (b.onclick = async () => { const it = items.find((x) => x.id === b.dataset.v); await LN.store.update(it.id, { votes: (it.votes || 0) + 1 }); T.byId("suggest").inner(r); })); }); };
})();
/* 🌙 header slide toggle for day/night */
(function () {
  const LN = window.LN, P = LN.prefs;
  const isDark = () => document.documentElement.dataset.mode === "dark";
  const put = () => { const top = document.querySelector(".top"); if (!top || top.querySelector(".dmsw")) return; const b = document.createElement("button"); b.className = "dmsw"; b.setAttribute("role", "switch"); b.setAttribute("aria-label", "Dark mode");
    const sync = () => { b.setAttribute("aria-checked", isDark()); b.innerHTML = `<span class="dmk">${isDark() ? "🌙" : "☀️"}</span>`; }; sync();
    b.onclick = () => { P.set("mode", isDark() ? "light" : "dark"); setTimeout(sync, 60); }; const lb = top.querySelector("#lockbtn"); top.insertBefore(b, lb || null); P.on(() => setTimeout(sync, 80)); };
  new MutationObserver(put).observe(document.body, { childList: true, subtree: true }); put();
})();
/* ⚡ smoothness helpers: pause animations when the tab is hidden, lazy/async images everywhere */
(function () {
  document.addEventListener("visibilitychange", () => document.documentElement.classList.toggle("paused", document.hidden));
  const fix = (r) => (r || document).querySelectorAll("img:not([data-ok])").forEach((i) => { i.dataset.ok = "1"; if (!i.hasAttribute("loading") && !i.closest(".lb-media")) i.loading = "lazy"; i.decoding = "async"; });
  let t; new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => fix(), 120); }).observe(document.body, { childList: true, subtree: true }); fix();
})();
