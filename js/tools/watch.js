/* 🎬🎵 Watch & Listen Together.
   One player (the "dock") lives outside the pages, so the video keeps playing while you browse, play games or chat.
   On the Watch page it sits inside the page; anywhere else it shrinks to a mini screen.
   Together mode: a shared countdown starts it on both phones, Resync / Pause-for-both really move her player (YouTube). */
(function () {
  const LN = window.LN, U = LN.util, T = LN.tools, esc = U.esc, K = "watch:room", YT = "https://www.youtube-nocookie.com";
  const parse = (v) => { v = (v || "").trim(); let m = v.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/); if (m) return { kind: "yt", id: m[1] }; m = v.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(track|playlist|album|episode|show)\/(\w+)/); if (m) return { kind: "sp", id: m[1] + "/" + m[2] }; return null; };
  const src = (c, start) => c.kind === "yt" ? `${YT}/embed/${c.id}?autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}&start=${Math.max(0, Math.floor(start || 0))}` : `https://open.spotify.com/embed/${c.id}`;
  const uid = () => Math.random().toString(36).slice(2, 9);

  /* ---------- the player (dock) ---------- */
  const W = (LN.watch = { st: { cur: null, queue: [], rx: [], ctl: null }, playing: null, rt: null, base: null, subs: [], hRev: "", hCtl: "" });
  const dock = () => document.getElementById("dock");
  const ensureDock = () => {
    let d = dock(); if (d) return d;
    d = document.createElement("div"); d.id = "dock"; d.hidden = true;
    d.innerHTML = `<div class="dk-bar"><span class="dk-dot"></span><span class="dk-t"></span><button data-a="go" aria-label="Open the Watch page">↗</button><button data-a="sz" aria-label="Bigger or smaller">⤢</button><button data-a="x" aria-label="Close">✕</button></div><div class="dk-body"><iframe allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" title="player"></iframe><div class="dk-count" hidden></div></div><div class="dk-foot"><span class="dk-grip" aria-label="Resize"></span></div>`;
    document.body.appendChild(d);
    d.querySelector('[data-a="x"]').onclick = () => W.close();
    d.querySelector('[data-a="sz"]').onclick = () => { try { localStorage.removeItem("ln_docksz"); } catch (x) {} d.style.width = ""; d.classList.toggle("big"); };
    d.querySelector('[data-a="go"]').onclick = () => { location.hash = "#love/watch"; };
    /* drag the mini screen by its top edge, anywhere on the screen */
    const bar = d.querySelector(".dk-bar");
    const place = (x, y) => { const w = d.offsetWidth, h = d.offsetHeight; d.style.left = Math.max(4, Math.min(innerWidth - w - 4, x)) + "px"; d.style.top = Math.max(4, Math.min(innerHeight - h - 4, y)) + "px"; d.style.right = d.style.bottom = "auto"; };
    bar.addEventListener("pointerdown", (e) => { if (e.target.closest("button") || d.classList.contains("inpage")) return; e.preventDefault(); const r = d.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top; d.classList.add("dragging"); try { bar.setPointerCapture(e.pointerId); } catch (x) {}
      const mv = (m) => place(m.clientX - ox, m.clientY - oy);
      const up = () => { bar.removeEventListener("pointermove", mv); bar.removeEventListener("pointerup", up); bar.removeEventListener("pointercancel", up); d.classList.remove("dragging"); try { const b = d.getBoundingClientRect(); localStorage.setItem("ln_dockpos", JSON.stringify({ x: b.left, y: b.top })); } catch (x) {} };
      bar.addEventListener("pointermove", mv); bar.addEventListener("pointerup", up); bar.addEventListener("pointercancel", up); });
    /* resize from the bottom-right corner to any size you like */
    const grip = d.querySelector(".dk-grip");
    grip.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); const r = d.getBoundingClientRect(), sx = e.clientX, w0 = r.width; d.classList.add("dragging"); d.classList.remove("big"); try { grip.setPointerCapture(e.pointerId); } catch (x) {}
      const mv = (m) => { const w = Math.max(150, Math.min(innerWidth - d.getBoundingClientRect().left - 4, w0 + (m.clientX - sx), innerWidth - 8)); d.style.width = w + "px"; };
      const up = () => { grip.removeEventListener("pointermove", mv); grip.removeEventListener("pointerup", up); grip.removeEventListener("pointercancel", up); d.classList.remove("dragging"); try { localStorage.setItem("ln_docksz", String(Math.round(d.getBoundingClientRect().width))); } catch (x) {} };
      grip.addEventListener("pointermove", mv); grip.addEventListener("pointerup", up); grip.addEventListener("pointercancel", up); });
    W.restoreSize = () => { try { const w = +localStorage.getItem("ln_docksz"); if (w && !d.classList.contains("inpage")) d.style.width = Math.min(w, innerWidth - 8) + "px"; } catch (x) {} };
    W.restorePos = () => { W.restoreSize(); try { const sp = JSON.parse(localStorage.getItem("ln_dockpos") || "null"); if (sp && !d.classList.contains("inpage")) place(sp.x, sp.y); } catch (x) {} };
    const f = d.querySelector("iframe");
    f.addEventListener("load", () => { let n = 0; const hello = () => { if (W.rt || ++n > 8 || !d.contains(f)) return; try { f.contentWindow.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), YT); } catch (e) {} setTimeout(hello, 900); }; hello(); });
    return d;
  };
  window.addEventListener("message", (e) => {
    if (e.origin !== YT) return; const d = dock(); if (!d || e.source !== d.querySelector("iframe").contentWindow) return;
    let m = e.data; if (typeof m === "string") { try { m = JSON.parse(m); } catch (x) { return; } }
    if (m && m.event === "infoDelivery" && m.info) { const r = W.rt || (W.rt = { pos: 0, state: -1, t: Date.now() }); if (typeof m.info.currentTime === "number") { r.pos = m.info.currentTime; r.t = Date.now(); } if (m.info.playerState != null) r.state = m.info.playerState; }
  });
  const cmd = (func, args) => { const d = dock(); if (!d || !W.playing || W.playing.c.kind !== "yt") return false; try { d.querySelector("iframe").contentWindow.postMessage(JSON.stringify({ event: "command", func, args: args || [] }), YT); return true; } catch (e) { return false; } };
  /* where are we in the video, in seconds? */
  W.pos = () => { if (W.rt) return W.rt.pos + (W.rt.state === 1 ? (Date.now() - W.rt.t) / 1000 : 0); if (W.base) return W.base.pos + (Date.now() - W.base.t) / 1000; return 0; };
  const setTitle = () => { const d = dock(); if (!d) return; const P = LN.presence, p = W.playing; d.querySelector(".dk-t").textContent = (p ? (p.alone ? "Alone · " : "Together · ") : "") + (p ? (p.c.kind === "yt" ? "🎬" : "🎵") : "▶"); d.querySelector(".dk-dot").className = "dk-dot " + (p && !p.alone && P && P.known ? (P.online ? "on" : "off") : "none"); };
  /* play something now (or when the countdown ends) */
  W.play = (c, startAt, from, alone) => {
    const d = ensureDock(), f = d.querySelector("iframe"), cnt = d.querySelector(".dk-count");
    clearInterval(W.cdTimer); W.rt = null; W.playing = { c, alone: !!alone, startAt: startAt || 0, from: from || 0 };
    d.hidden = false; document.body.classList.add("has-dock"); setTitle(); if (W.restorePos) W.restorePos();
    const go = () => { cnt.hidden = true; const p = Math.max(0, (from || 0) + (startAt ? (Date.now() - startAt) / 1000 : 0)); W.base = { pos: p, t: Date.now() }; f.src = src(c, p); W.layout(); };
    if (startAt && startAt > Date.now() + 300) {
      f.src = "about:blank"; cnt.hidden = false;
      const tick = () => { const left = Math.ceil((startAt - Date.now()) / 1000); if (left <= 0) { clearInterval(W.cdTimer); go(); } else cnt.textContent = left; };
      tick(); W.cdTimer = setInterval(tick, 200);
    } else go();
    W.layout(); W.emit();
  };
  W.close = () => { clearInterval(W.cdTimer); const d = dock(); if (d) { d.querySelector("iframe").src = "about:blank"; d.hidden = true; d.classList.remove("inpage", "big"); d.style.cssText = ""; } W.playing = null; W.rt = null; document.body.classList.remove("has-dock"); W.emit(); };
  /* old simple API (used by the playlist page): a free-standing mini player */
  LN.dock = { open(url, title) { const d = ensureDock(); clearInterval(W.cdTimer); W.playing = null; W.rt = null; d.querySelector(".dk-count").hidden = true; d.querySelector(".dk-t").textContent = title || "Playing"; d.querySelector(".dk-dot").className = "dk-dot none"; d.querySelector("iframe").src = url; d.hidden = false; document.body.classList.add("has-dock"); W.layout(); }, close: () => W.close() };
  /* in the page when the Watch page is open and the video slot is on screen, otherwise a mini screen */
  W.layout = () => {
    const d = dock(); if (!d || d.hidden) return;
    const slot = document.getElementById("wslot"), top = document.querySelector(".top"), tb = document.querySelector(".tabbar");
    let ok = false, r;
    if (slot && slot.isConnected && W.playing && !document.body.classList.contains("menu-open")) { r = slot.getBoundingClientRect(); const hb = top ? top.getBoundingClientRect().bottom : 0, lim = tb && getComputedStyle(tb).display !== "none" ? tb.getBoundingClientRect().top : innerHeight; ok = r.top >= hb - 2 && r.bottom <= lim + 2 && r.width > 50; }
    if (ok) { d.classList.add("inpage"); d.classList.remove("big"); const s = d.style; s.left = r.left + "px"; s.top = r.top + "px"; s.width = r.width + "px"; s.height = r.height + "px"; s.right = s.bottom = "auto"; }
    else if (d.classList.contains("inpage")) { d.classList.remove("inpage"); d.style.cssText = ""; if (W.restorePos) W.restorePos(); }
    if (document.body.classList.contains("watch-page") !== !!(slot && slot.isConnected)) document.body.classList.toggle("watch-page", !!(slot && slot.isConnected));
  };
  addEventListener("scroll", () => W.layout(), { passive: true, capture: true }); addEventListener("resize", () => W.layout()); setInterval(W.layout, 400);

  /* ---------- shared room state ---------- */
  W.on = (cb) => { W.subs.push(cb); return () => (W.subs = W.subs.filter((x) => x !== cb)); };
  W.emit = () => W.subs.slice().forEach((f) => { try { f(); } catch (e) {} });
  W.save = async () => { await LN.db.kvSet(K, W.st).catch(() => U.toast("Couldn't save")); };
  W.merge = async () => { const s = await LN.db.kvGet(K).catch(() => null); if (s) W.st = Object.assign({ queue: [], rx: [] }, s); return W.st; };
  /* things the other phone asked for */
  const applyCtl = (k) => {
    if (!k || k.id === W.hCtl) return; W.hCtl = k.id; if (k.by === LN.ctx.who || Date.now() - k.t > 90000) return;
    if (!W.playing || W.playing.alone || W.playing.c.kind !== "yt") return;
    const name = LN.ctx.name(k.by);
    if (k.act === "seek") { const p = k.pos + (k.live ? (Date.now() - k.t) / 1000 : 0); cmd("seekTo", [Math.max(0, p), true]); if (k.live) cmd("playVideo"); U.toast(`🔁 Synced with ${name}`); }
    else if (k.act === "pause") { cmd("pauseVideo"); cmd("seekTo", [k.pos, true]); U.toast(`⏸ ${name} paused for both`); if (W.rt) W.rt.state = 2; }
    else if (k.act === "play") { cmd("seekTo", [k.pos, true]); cmd("playVideo"); U.toast(`▶ ${name} pressed play`); if (W.rt) W.rt.state = 1; }
    else if (k.act === "ask") { W.sendCtl("seek"); }
  };
  W.sendCtl = async (act) => {
    await W.merge(); const live = !(W.rt && W.rt.state !== 1);
    W.st.ctl = { id: uid(), by: LN.ctx.who, act, pos: act === "ask" ? 0 : W.pos(), live: act === "pause" ? false : live || act === "play", t: Date.now() }; W.hCtl = W.st.ctl.id; await W.save();
  };
  /* a fresh "start together" from the other phone begins here too, even while we browse */
  const handle = (first) => {
    const c = W.st.cur; if (first) W.hCtl = (W.st.ctl && W.st.ctl.id) || ""; if (!c) return;
    const rev = c.rev || c.startAt + ":" + c.by;
    if (rev === W.hRev) { if (!first) applyCtl(W.st.ctl); return; }
    W.hRev = rev;
    if (c.by === LN.ctx.who || !c.startAt || c.startAt < Date.now() - 20000) return;
    if (W.playing && W.playing.alone) { U.toast(`💞 ${LN.ctx.name(c.by)} started watching together. Open Watch → Back to together`); return; }
    U.toast(`💞 ${LN.ctx.name(c.by)} is starting something to watch together…`);
    W.play({ kind: c.kind, id: c.id }, c.startAt, c.from || 0, false);
  };
  W.start = async (n) => { await W.merge(); const st = W.st; if (!st.cur) return; st.cur.startAt = Date.now() + 10000; st.cur.from = n || 0; st.cur.by = LN.ctx.who; st.cur.rev = uid(); W.hRev = st.cur.rev; await W.save(); W.play({ kind: st.cur.kind, id: st.cur.id }, st.cur.startAt, st.cur.from, false); };
  W.join = () => { const c = W.st.cur; if (!c) return; const live = c.startAt && c.startAt < Date.now(); W.play({ kind: c.kind, id: c.id }, c.startAt || 0, c.from || 0, false); if (live) W.sendCtl("ask"); };
  W.alonePlay = () => { const c = W.st.cur; if (c) W.play({ kind: c.kind, id: c.id }, 0, 0, true); };
  let booted = false, busy = false;
  const poll = async () => {
    if (document.hidden || busy || !(LN.ctx && LN.ctx.who) || !document.querySelector(".top")) return; busy = true;
    try { const s = await LN.db.kvGet(K).catch(() => null); if (s) { const prev = JSON.stringify([W.st.cur, W.st.queue, W.st.ctl]); W.st = Object.assign({ queue: [], rx: [] }, s); const now = JSON.stringify([W.st.cur, W.st.queue, W.st.ctl]); handle(!booted); booted = true; if (prev !== now) W.emit(); else W.st.rx = s.rx; } else booted = true; } finally { busy = false; }
  };
  setInterval(poll, 2500); setTimeout(poll, 1500);
  if (LN.presence && LN.presence.on) LN.presence.on(() => { setTitle(); W.emit(); });
  const iv = setInterval(() => { if (LN.presence && LN.presence.on) { clearInterval(iv); LN.presence.on(() => { setTitle(); W.emit(); }); } }, 1500);

  /* ---------- the Watch page ---------- */
  [["love", "Together"], ["adventures", "Date night"]].forEach(([area, group]) => T.register({ id: "watch", area, icon: "🎬", name: "Watch & Listen Together", desc: "Start a video or song at the same moment, from anywhere", group, order: 3, render: async (root) => {
    await W.merge(); let shown = "", seen = Date.now();
    const me = LN.ctx.who, herName = () => LN.ctx.name(LN.ctx.other);
    const presence = () => { const P = LN.presence; if (LN.db.mode !== "cloud") return { cls: "local", t: "Same device · pass the phone" }; if (!P || !P.known) return { cls: "", t: `Checking if ${herName()} is online…` }; return P.online ? { cls: "on", t: `💞 ${herName()} is online · you can watch together right now` } : { cls: "off", t: `⚪ ${herName()} is offline (${P.seenText()}). Start anyway and it'll be waiting for her` }; };
    const draw = () => {
      const st = W.st, c = st.cur, p = W.playing, pr = presence(), isCur = p && c && p.c.id === c.id;
      const sig = JSON.stringify([c, st.queue, !!p && p.alone, isCur, pr.t, p && p.startAt]); if (sig === shown) return; shown = sig;
      const yt = c && c.kind === "yt", live = !!(c && c.startAt && c.startAt < Date.now() - 1000) && !!isCur;
      root.innerHTML = `<p class="pchip ${pr.cls}" id="wpres" role="status">${esc(pr.t)}</p>
        <div class="card">${c ? `<div class="wstage"><div id="wslot" class="wslot"><span class="muted">${isCur ? "" : c.kind === "yt" ? "🎬 Ready" : "🎵 Ready"}</span></div>
          <p class="muted">${isCur ? (p.alone ? "Watching on your own. Nothing is shared." : "Playing together. Leave this page and it keeps going in a mini screen 🎬") : "Press start when you're both here."}</p></div>
          <div class="row wrap center"><button class="btn" id="wst">▶ Start together (10s)</button><button class="btn ghost small" id="wal">${isCur && p.alone ? "👫 Back to together" : "👤 Watch alone"}</button>${isCur ? `<button class="btn ghost small" id="wmini">🪟 Mini screen</button>` : ""}<button class="btn ghost small" id="wnx">⏭ Next in queue</button></div>
          ${isCur && !p.alone && yt ? `<div class="row wrap center"><button class="btn ghost small" id="wrs">🔁 Sync ${esc(herName())} to me</button><button class="btn ghost small" id="wjp">🎯 Jump to ${esc(herName())}'s spot</button><button class="btn ghost small" id="wpp">⏯ Pause / play for both</button></div>` : ""}
          ${isCur && !p.alone && !yt ? `<p class="muted center">Music can't be nudged. If you drift, press "Start together" again.</p>` : ""}
          <div class="chips">${["💗", "😂", "😮", "🔥", "🥹"].map((e) => `<button class="chip" data-e="${e}">${e}</button>`).join("")}</div>` : `<div id="wslot" class="wslot"><span class="muted">Paste a YouTube or Spotify link below 🎬</span></div>`}</div>
        <form class="card lform" id="wf"><label class="field">Paste a YouTube or Spotify link<input name="u" placeholder="https://youtu.be/…  or  https://open.spotify.com/…" inputmode="url"></label><div class="row"><button class="btn" data-m="play">Set as now playing</button><button class="btn ghost" data-m="queue" type="button">Add to queue</button></div></form>
        ${st.queue.length ? `<div class="card"><h3>Up next</h3>${st.queue.map((q, i) => `<div class="row"><span>${q.kind === "yt" ? "🎬" : "🎵"} ${esc(q.id)}</span><button class="btn small ghost" data-rm="${i}">✕</button></div>`).join("")}</div>` : ""}`;
      const $ = (s) => U.$(s, root);
      if ($("#wst")) $("#wst").onclick = async () => { const P = LN.presence; if (LN.db.mode === "cloud" && P && P.known && !P.online && !(await LN.ui.confirm(`${herName()} looks offline. Start anyway?`, { ok: "Start anyway", cancel: "Wait" }))) return; await W.start(0); };
      if ($("#wal")) $("#wal").onclick = () => { if (isCur && p.alone) W.join(); else W.alonePlay(); };
      if ($("#wmini")) $("#wmini").onclick = () => { location.hash = "#today"; U.toast("Mini screen on. Browse, play, chat 💞"); };
      if ($("#wrs")) $("#wrs").onclick = async () => { await W.sendCtl("seek"); U.toast(`Sent. ${herName()} jumps to your spot ✨`); };
      if ($("#wjp")) $("#wjp").onclick = async () => { await W.sendCtl("ask"); U.toast(`Asked ${herName()}… you'll jump in a moment`); };
      if ($("#wpp")) $("#wpp").onclick = async () => { const playing = !W.rt || W.rt.state === 1; if (playing) { cmd("pauseVideo"); if (W.rt) W.rt.state = 2; } else { cmd("playVideo"); if (W.rt) W.rt.state = 1; } await W.sendCtl(playing ? "pause" : "play"); };
      if ($("#wnx")) $("#wnx").onclick = async () => { await W.merge(); const n = W.st.queue.shift(); W.st.cur = n ? { kind: n.kind, id: n.id, startAt: 0, from: 0, by: me } : null; await W.save(); W.close(); shown = ""; draw(); };
      U.$$("[data-e]", root).forEach((b) => (b.onclick = async () => { LN.art.burst(innerWidth / 2, innerHeight / 2, [b.dataset.e], 8); await W.merge(); W.st.rx = (W.st.rx || []).slice(-6).concat([{ e: b.dataset.e, t: Date.now(), by: me }]); await W.save(); }));
      U.$$("[data-rm]", root).forEach((b) => (b.onclick = async () => { await W.merge(); W.st.queue.splice(+b.dataset.rm, 1); await W.save(); shown = ""; draw(); }));
      const add = async (m) => { const q = parse($("#wf [name=u]").value); if (!q) return U.toast("That doesn't look like a YouTube or Spotify link 🥀"); await W.merge(); if (m === "queue") W.st.queue.push(q); else { W.st.cur = { kind: q.kind, id: q.id, startAt: 0, from: 0, by: me }; W.close(); } await W.save(); LN.xp.award("watch", 2, { cap: 3, quiet: true }); shown = ""; draw(); };
      U.$$("#wf [data-m]", root).forEach((b) => (b.onclick = (e) => { e.preventDefault(); add(b.dataset.m); })); $("#wf").onsubmit = (e) => { e.preventDefault(); add("play"); };
      W.layout();
    };
    draw();
    const unsub = W.on(() => { if (!root.isConnected) return unsub(); /* typing in the link box? don't wipe it */ const f = root.querySelector("#wf [name=u]"); if (f && (document.activeElement === f || f.value)) { const pr = presence(), el = root.querySelector("#wpres"); if (el) { el.className = "pchip " + pr.cls; el.textContent = pr.t; } return; } shown = ""; draw(); });
    const tm = setInterval(async () => { if (!root.isConnected) return clearInterval(tm); const s = W.st; (s.rx || []).filter((r) => r.by !== me && r.t > seen).forEach((r) => LN.art.burst(innerWidth / 2, innerHeight / 2, [r.e], 8)); seen = Date.now(); }, 2000);
  } }));
})();
