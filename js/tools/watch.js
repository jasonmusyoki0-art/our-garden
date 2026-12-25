/* 🎬🎵 One shared player for the whole site.
   • The player (the "dock") lives outside the pages, so video and music keep going while you browse, play or chat.
   • On the Watch / Playlist page it sits inside the page, anywhere else it is a mini screen you can move and resize.
   • Watch together: ONE shared timeline ("line") is saved in the shared room. Both phones follow it: start, pause, play, seek and
     drift are all synced, and the page tells you whether her phone really joined.
   • Playlist: songs play in the same player, with next / previous / auto-next and a clear message when a video can't be embedded. */
(function () {
  const LN = window.LN, U = LN.util, T = LN.tools, esc = U.esc, K = "watch:room", YT = "https://www.youtube-nocookie.com";
  const parse = (v) => { v = (v || "").trim(); const vid = v.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/); if (vid) return { kind: "yt", id: vid[1] }; const pl = v.match(/youtube\.com\/(?:watch\?(?:.*&)?list=|playlist\?list=)([\w-]+)/); if (pl) return { kind: "ytl", id: pl[1] }; const sp = v.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(track|playlist|album|episode|show)\/(\w+)/); if (sp) return { kind: "sp", id: sp[1] + "/" + sp[2] }; return null; };
  const isYT = (c) => c && (c.kind === "yt" || c.kind === "ytl");
  const src = (c, start) => c.kind === "yt" ? `${YT}/embed/${c.id}?autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}&start=${Math.max(0, Math.floor(start || 0))}`
    : c.kind === "ytl" ? `${YT}/embed/videoseries?list=${c.id}&autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`
    : `https://open.spotify.com/embed/${c.id}`;
  const webUrl = (c) => c.kind === "yt" ? "https://www.youtube.com/watch?v=" + c.id : c.kind === "ytl" ? "https://www.youtube.com/playlist?list=" + c.id : "https://open.spotify.com/" + c.id;
  const vidOf = (c) => c.kind + ":" + c.id;
  const uid = () => Math.random().toString(36).slice(2, 9);
  const ERR = { 2: "That video link isn't valid.", 5: "The player had a problem.", 100: "That video was removed or is private.", 101: "The owner doesn't allow this video to play outside YouTube.", 150: "The owner doesn't allow this video to play outside YouTube.", 153: "YouTube blocked this embed." };

  const W = (LN.watch = { st: { cur: null, queue: [], rx: [], line: null, ack: null }, playing: null, rt: null, base: null, line: null, subs: [], hLine: "", lastApply: 0, pollOk: 0, pollErr: "", log: [] });
  const dock = () => document.getElementById("dock");
  const me = () => LN.ctx.who, her = () => LN.ctx.name(LN.ctx.other);
  /* Two phones never have exactly the same clock. We measure each phone's offset to the server clock, so "now" means the same moment on both. */
  let skew = 0; const now = () => Date.now() + skew; W.now = now;
  const sync = async () => { try { const t0 = Date.now(); const r = await fetch("index.html?t=" + t0, { method: "HEAD", cache: "no-store" }); const d = r.headers.get("date"); if (d) { const t1 = Date.now(), srv = new Date(d).getTime() + 500; const off = srv - (t0 + t1) / 2; if (Math.abs(off) < 36e5) skew = Math.round(off); } } catch (e) {} };
  sync(); setInterval(sync, 5 * 60000); W.skew = () => skew;
  const target = (l) => (!l ? 0 : l.playing ? l.pos + Math.max(0, (now() - l.t) / 1000) : l.pos);
  W.target = target;

  /* ---------- the player (dock) ---------- */
  const ensureDock = () => {
    let d = dock(); if (d) return d;
    d = document.createElement("div"); d.id = "dock"; d.hidden = true;
    d.innerHTML = `<div class="dk-bar"><span class="dk-dot"></span><span class="dk-t"></span><button data-a="pv" aria-label="Previous" hidden>⏮</button><button data-a="nx" aria-label="Next" hidden>⏭</button><button data-a="go" aria-label="Open the page">↗</button><button data-a="sz" aria-label="Bigger or smaller">⤢</button><button data-a="x" aria-label="Close">✕</button></div><div class="dk-body"><iframe allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" title="player"></iframe><div class="dk-count" hidden></div><div class="dk-err" hidden></div></div><div class="dk-foot"><span class="dk-grip" aria-label="Resize"></span></div>`;
    document.body.appendChild(d);
    const q = (a) => d.querySelector(`[data-a="${a}"]`);
    q("x").onclick = () => W.close();
    q("sz").onclick = () => { try { localStorage.removeItem("ln_docksz"); } catch (x) {} d.style.width = ""; d.classList.toggle("big"); };
    q("go").onclick = () => { const p = W.playing; location.hash = p && p.list ? "#love/playlist" : "#love/watch"; };
    q("pv").onclick = () => W.listStep(-1); q("nx").onclick = () => W.listStep(1);
    /* drag by the top edge */
    const bar = d.querySelector(".dk-bar");
    const place = (x, y) => { const w = d.offsetWidth, h = d.offsetHeight; d.style.left = Math.max(4, Math.min(innerWidth - w - 4, x)) + "px"; d.style.top = Math.max(4, Math.min(innerHeight - h - 4, y)) + "px"; d.style.right = d.style.bottom = "auto"; };
    bar.addEventListener("pointerdown", (e) => { if (e.target.closest("button") || d.classList.contains("inpage")) return; e.preventDefault(); const r = d.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top; d.classList.add("dragging"); try { bar.setPointerCapture(e.pointerId); } catch (x) {}
      const mv = (m) => place(m.clientX - ox, m.clientY - oy);
      const up = () => { bar.removeEventListener("pointermove", mv); bar.removeEventListener("pointerup", up); bar.removeEventListener("pointercancel", up); d.classList.remove("dragging"); try { const b = d.getBoundingClientRect(); localStorage.setItem("ln_dockpos", JSON.stringify({ x: b.left, y: b.top })); } catch (x) {} };
      bar.addEventListener("pointermove", mv); bar.addEventListener("pointerup", up); bar.addEventListener("pointercancel", up); });
    /* resize from the corner */
    const grip = d.querySelector(".dk-grip");
    grip.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); const r = d.getBoundingClientRect(), sx = e.clientX, w0 = r.width; d.classList.add("dragging"); d.classList.remove("big"); try { grip.setPointerCapture(e.pointerId); } catch (x) {}
      const mv = (m) => { d.style.width = Math.max(150, Math.min(innerWidth - d.getBoundingClientRect().left - 4, w0 + (m.clientX - sx), innerWidth - 8)) + "px"; };
      const up = () => { grip.removeEventListener("pointermove", mv); grip.removeEventListener("pointerup", up); grip.removeEventListener("pointercancel", up); d.classList.remove("dragging"); try { localStorage.setItem("ln_docksz", String(Math.round(d.getBoundingClientRect().width))); } catch (x) {} };
      grip.addEventListener("pointermove", mv); grip.addEventListener("pointerup", up); grip.addEventListener("pointercancel", up); });
    W.restorePos = () => { try { const w = +localStorage.getItem("ln_docksz"); if (w && !d.classList.contains("inpage")) d.style.width = Math.min(w, innerWidth - 8) + "px"; const sp = JSON.parse(localStorage.getItem("ln_dockpos") || "null"); if (sp && !d.classList.contains("inpage")) place(sp.x, sp.y); } catch (x) {} };
    const f = d.querySelector("iframe");
    f.addEventListener("load", () => { let n = 0; const hello = () => { if (W.rt || ++n > 10 || !d.contains(f) || !W.playing) return; W.hello(); setTimeout(hello, 900); }; hello(); });
    return d;
  };
  /* talk to the YouTube player inside the iframe (no extra script needed) */
  const post = (o) => { const d = dock(); if (!d) return false; try { d.querySelector("iframe").contentWindow.postMessage(JSON.stringify(o), YT); return true; } catch (e) { return false; } };
  W.hello = () => { post({ event: "listening", id: 1, channel: "widget" }); ["onStateChange", "onError"].forEach((n) => post({ event: "command", func: "addEventListener", args: [n] })); };
  const cmd = (func, args) => { W.log.push(func + (args ? JSON.stringify(args) : "")); if (W.log.length > 60) W.log.shift(); if (!W.playing || !isYT(W.playing.c)) return false; return post({ event: "command", func, args: args || [] }); };
  W.cmd = cmd;
  W.pos = () => { if (W.rt) return W.rt.pos + (W.rt.state === 1 ? (Date.now() - W.rt.t) / 1000 : 0); if (W.base) return W.base.pos + (Date.now() - W.base.t) / 1000; return 0; };

  /* things the player tells us */
  W.onYT = (m) => {
    if (!m || !W.playing) return;
    if (m.event === "onError") return W.fail(+m.info);
    let changed = false; const r = W.rt || (W.rt = { pos: 0, state: -1, t: Date.now() });
    if (m.event === "infoDelivery" && m.info) { if (typeof m.info.currentTime === "number") { r.pos = m.info.currentTime; r.t = Date.now(); changed = true; } if (m.info.playerState != null) { r.state = m.info.playerState; changed = true; } }
    else if (m.event === "onStateChange" && typeof m.info === "number") { r.state = m.info; r.t = Date.now(); changed = true; }
    if (!changed) return;
    if (r.state === 1 && W.errShown) { W.errShown = false; const e = dock().querySelector(".dk-err"); e.hidden = true; }
    if (r.state === 0 && W.playing.list) W.listStep(1, true);          // song ended → next
    watchUser(r);
  };
  window.addEventListener("message", (e) => {
    if (e.origin !== YT) return; const d = dock(); if (!d || e.source !== d.querySelector("iframe").contentWindow) return;
    let m = e.data; if (typeof m === "string") { try { m = JSON.parse(m); } catch (x) { return; } } W.onYT(m);
  });
  W.fail = (code) => {
    const d = ensureDock(), e = d.querySelector(".dk-err"), p = W.playing; if (!p) return;
    const why = ERR[code] || "This one can't be played here.";
    W.errShown = true; e.hidden = false;
    e.innerHTML = `<p>🎬 ${esc(why)}</p><div class="row wrap center"><a class="btn small" href="${esc(webUrl(p.c))}" target="_blank" rel="noopener noreferrer">Open in YouTube ↗</a>${p.list && p.list.songs.length > 1 ? `<button class="btn small ghost" data-nx>Next ⏭</button>` : ""}</div>`;
    const nb = e.querySelector("[data-nx]"); if (nb) nb.onclick = () => W.listStep(1, true);
    W.emit();
    if (p.list && p.list.songs.length > 1) { clearTimeout(W.skipT); const i = p.list.i; W.skipT = setTimeout(() => { if (W.playing && W.playing.list && W.playing.list.i === i && W.errShown) W.listStep(1, true); }, 4500); U.toast("Can't play that one here, skipping ⏭"); }
  };
  const setBar = () => {
    const d = dock(); if (!d) return; const P = LN.presence, p = W.playing;
    d.querySelector(".dk-t").textContent = p ? (p.title ? p.title : (p.alone ? "Alone · " : "Together · ") + (p.c.kind === "sp" ? "🎵" : "🎬")) : "▶";
    d.querySelector(".dk-dot").className = "dk-dot " + (p && !p.alone && !p.list && P && P.known ? (P.online ? "on" : "off") : "none");
    d.querySelector('[data-a="pv"]').hidden = d.querySelector('[data-a="nx"]').hidden = !(p && p.list && p.list.songs.length > 1);
  };
  /* play something now (alone, together with a shared line, or a song from the playlist) */
  W.play = (c, o) => {
    o = o || {}; const d = ensureDock(), f = d.querySelector("iframe"), cnt = d.querySelector(".dk-count"), er = d.querySelector(".dk-err");
    clearInterval(W.cdTimer); clearTimeout(W.skipT); W.rt = null; W.last = null; W.errShown = false; er.hidden = true;
    W.playing = { c, alone: !o.line, list: o.list || null, title: o.title || "", vid: vidOf(c), startedAt: Date.now() };
    W.line = o.line || null; if (o.line) W.hLine = o.line.id;
    d.hidden = false; document.body.classList.add("has-dock"); setBar(); if (W.restorePos) W.restorePos();
    const go = () => { cnt.hidden = true; const p = o.line ? target(o.line) : o.from || 0; W.base = { pos: p, t: Date.now() }; W.lastApply = Date.now(); f.src = src(c, p); W.layout(); };
    if (o.line && o.line.t > now() + 300) {
      f.src = "about:blank"; cnt.hidden = false;
      const tick = () => { const left = Math.ceil((o.line.t - now()) / 1000); if (left <= 0) { clearInterval(W.cdTimer); go(); } else cnt.textContent = left; };
      tick(); W.cdTimer = setInterval(tick, 200);
    } else go();
    if (isYT(c)) { const sa = W.playing.startedAt; setTimeout(() => { if (W.playing && W.playing.startedAt === sa && !W.errShown && (!W.rt || (W.rt.state !== 1 && W.rt.state !== 2 && W.rt.state !== 3)) && !(o.line && o.line.t > now())) U.toast("Tap ▶ on the video to start it 👆"); }, 14000); }
    W.layout(); W.emit();
  };
  W.close = () => { clearInterval(W.cdTimer); clearTimeout(W.skipT); const d = dock(); if (d) { d.querySelector("iframe").src = "about:blank"; d.hidden = true; d.classList.remove("inpage", "big"); d.style.cssText = ""; } W.playing = null; W.rt = null; W.line = null; document.body.classList.remove("has-dock"); W.emit(); };
  LN.dock = { open(url, title) { const d = ensureDock(); W.playing = null; W.rt = null; d.querySelector(".dk-count").hidden = true; d.querySelector(".dk-err").hidden = true; d.querySelector(".dk-t").textContent = title || "Playing"; d.querySelector(".dk-dot").className = "dk-dot none"; d.querySelector("iframe").src = url; d.hidden = false; document.body.classList.add("has-dock"); W.layout(); }, close: () => W.close() };

  /* ---------- playlist mode ---------- */
  W.listPlay = (songs, i) => { if (!songs || !songs[i]) return; const s = songs[i]; W.play({ kind: s.kind, id: s.vid }, { list: { songs, i }, title: s.title || "Song" }); };
  W.listStep = (d, auto) => { const p = W.playing; if (!p || !p.list) return; const L = p.list, n = L.songs.length; if (!n) return; if (auto && n === 1) return; const i = d === "r" ? Math.floor(Math.random() * n) : (L.i + d + n) % n; W.listPlay(L.songs, i); };

  /* ---------- layout: inside the page, or a mini screen ---------- */
  W.layout = () => {
    const d = dock(); if (!d || d.hidden) return;
    const slot = document.getElementById("wslot"), top = document.querySelector(".top"), tb = document.querySelector(".tabbar"), p = W.playing;
    let ok = false, r;
    if (slot && slot.isConnected && p && (slot.dataset.vid === p.vid || (slot.dataset.list && p.list)) && !document.body.classList.contains("menu-open")) { r = slot.getBoundingClientRect(); const hb = top ? top.getBoundingClientRect().bottom : 0, lim = tb && getComputedStyle(tb).display !== "none" ? tb.getBoundingClientRect().top : innerHeight; const tol = d.classList.contains("inpage") ? r.height * 0.45 : 2; ok = r.top >= hb - tol && r.bottom <= lim + tol && r.width > 50; }
    if (ok) { d.classList.add("inpage"); d.classList.remove("big"); const s = d.style, k = [r.left, r.top, r.width, r.height].map((v) => Math.round(v)).join(); if (d.dataset.k !== k) { d.dataset.k = k; s.left = r.left + "px"; s.top = r.top + "px"; s.width = r.width + "px"; s.height = r.height + "px"; s.right = s.bottom = "auto"; } }
    else if (d.classList.contains("inpage")) { d.classList.remove("inpage"); delete d.dataset.k; d.style.cssText = ""; if (W.restorePos) W.restorePos(); }
    document.body.classList.toggle("watch-page", !!(slot && slot.isConnected));
  };
  addEventListener("scroll", () => W.layout(), { passive: true, capture: true }); addEventListener("resize", () => W.layout()); setInterval(W.layout, 400);

  /* ---------- the shared room ---------- */
  W.on = (cb) => { W.subs.push(cb); return () => (W.subs = W.subs.filter((x) => x !== cb)); };
  W.emit = () => W.subs.slice().forEach((f) => { try { f(); } catch (e) {} });
  W.save = async () => { try { await LN.db.kvSet(K, W.st); W.pollErr = ""; ping(); return true; } catch (e) { W.pollErr = (e && e.message) || "save failed"; U.toast("Couldn't reach the shared room. Check your internet 📶"); W.emit(); return false; } };
  W.merge = async () => { try { const s = await LN.db.kvGet(K); if (s) W.st = Object.assign({ queue: [], rx: [] }, s); W.pollOk = Date.now(); W.pollErr = ""; } catch (e) { W.pollErr = (e && e.message) || "can't read"; } return W.st; };
  let ch = null; const ping = () => { try { if (ch && ch.ready()) ch.send({ t: "ping", w: me() }); } catch (e) {} };

  /* publish a new point on the shared timeline */
  W.publish = async (playing, pos, extra) => {
    const l = Object.assign({ id: uid(), by: me(), pos: Math.max(0, pos), t: now(), playing: !!playing, vid: W.playing ? W.playing.vid : "" }, extra || {});
    W.line = l; W.hLine = l.id; await W.merge(); W.st.line = l; await W.save(); W.emit(); return l;
  };
  /* make this phone follow a point on the shared timeline */
  const follow = (l, why) => {
    W.lastApply = Date.now(); W.line = l;
    if (!W.playing || !isYT(W.playing.c) || W.playing.alone) return;
    const r = W.rt, off = Math.abs(W.pos() - (l.playing ? target(l) : l.pos));
    if (l.playing) { if (!r || off > 1.5 || l.force) cmd("seekTo", [target(l), true]); if (!r || r.state !== 1) cmd("playVideo"); }
    else { if (!r || r.state === 1 || r.state === 3) cmd("pauseVideo"); if (!r || off > 0.8) cmd("seekTo", [l.pos, true]); }
    if (why) U.toast(why);
  };
  /* did the person on THIS phone pause / play / scrub? then tell the other phone */
  const watchUser = (r) => {
    const prev = W.last; W.last = { state: r.state, pos: r.pos, t: Date.now() };
    const p = W.playing; if (!prev || !p || p.alone || p.c.kind !== "yt" || !W.line || W.line.t > now() || Date.now() - W.lastApply < 4000) return;
    if (prev.state === 1 && r.state === 2) W.publish(false, r.pos);
    else if (prev.state === 2 && r.state === 1) W.publish(true, r.pos);
    else if (prev.state === 1 && r.state === 1) { const exp = prev.pos + (Date.now() - prev.t) / 1000; if (Math.abs(r.pos - exp) > 4) W.publish(true, r.pos); }
  };
  /* gentle drift correction: only when we are clearly off (>4s) twice in a row, at most every 12s, so it never "tweaks" */
  let miss = 0;
  setInterval(() => {
    const p = W.playing, l = W.line, r = W.rt; if (!p || p.alone || p.c.kind !== "yt" || !l || !r || l.t > now() || Date.now() - W.lastApply < 12000) { miss = 0; return; }
    if (r.state !== 1 && r.state !== 2) { miss = 0; return; }                       // buffering / loading: leave it alone
    if (l.playing && r.state === 1 && Math.abs(W.pos() - target(l)) > 4) { if (++miss >= 2) { miss = 0; W.lastApply = Date.now(); cmd("seekTo", [target(l), true]); } }
    else if (!l.playing && r.state === 1) { if (++miss >= 2) { miss = 0; W.lastApply = Date.now(); cmd("pauseVideo"); cmd("seekTo", [l.pos, true]); } }
    else miss = 0;
  }, 2000);

  W.start = async (from) => {
    await W.merge(); const c = W.st.cur; if (!c) return;
    const l = { id: uid(), by: me(), pos: from || 0, t: now() + 10000, playing: true, vid: vidOf(c), start: true };
    W.st.line = l; W.st.ack = null; if (!(await W.save())) return;
    W.play({ kind: c.kind, id: c.id }, { line: l });
  };
  W.join = () => { const l = W.st.line, c = W.st.cur; if (!l || !c) return; W.play({ kind: c.kind, id: c.id }, { line: Object.assign({}, l, { start: false }) }); ackLine(l); };
  W.alonePlay = () => { const c = W.st.cur; if (c) W.play({ kind: c.kind, id: c.id }, { from: W.line ? target(W.line) : 0 }); };
  const ackLine = async (l) => { await W.merge(); W.st.ack = { id: l.id, by: me(), t: Date.now() }; W.save(); };
  /* ---- what we do when the shared room changes ---- */
  const handle = (first) => {
    const l = W.st.line; if (!l) return;
    if (first) { W.hLine = l.id; if (!(l.start && l.by !== me() && l.t > now() - 20000 && !W.playing)) return; }
    else if (l.id === W.hLine) return; else W.hLine = l.id;
    if (l.by === me()) return;
    const c = W.st.cur; if (!c) return;
    const same = W.playing && W.playing.vid === l.vid;
    if (same && !W.playing.alone) { follow(l, l.playing ? `▶ ${her()} pressed play` : `⏸ ${her()} paused for both`); return; }
    if (l.start && l.t > now() - 20000 && vidOf(c) === l.vid) {
      if (W.playing && W.playing.alone && !W.playing.list) { U.toast(`💞 ${her()} started watching together. Open Watch → Back to together`); return; }
      LN.notify.show(`💞 ${her()} is starting a watch together`, "Joining now…", { kind: "act", icon: "💞", link: "#love/watch", tag: "watch" }); W.play({ kind: c.kind, id: c.id }, { line: l }); ackLine(l);
    }
  };
  let booted = false, busy = false, pollT = 0;
  const poll = async (now) => {
    if (busy || !(LN.ctx && LN.ctx.who) || !document.querySelector(".top")) return; if (document.hidden && !now) return; busy = true;
    try { const prev = JSON.stringify([W.st.cur, W.st.queue, W.st.line, W.st.ack]); const s = await LN.db.kvGet(K); W.pollOk = Date.now(); W.pollErr = ""; if (s) { W.st = Object.assign({ queue: [], rx: [] }, s); handle(!booted); } booted = true; if (prev !== JSON.stringify([W.st.cur, W.st.queue, W.st.line, W.st.ack])) W.emit(); else if (W.subs.length) W.emit(); }
    catch (e) { W.pollErr = (e && e.message) || "can't read"; if (W.subs.length) W.emit(); }
    finally { busy = false; }
  };
  const loop = () => { poll(); const fast = W.playing && !W.playing.alone || document.body.classList.contains("watch-page"); pollT = setTimeout(loop, fast ? 1500 : 4000); };
  setTimeout(loop, 1200);
  const boot = setInterval(() => { if (LN.ctx && LN.ctx.who && LN.db && document.querySelector(".top")) { clearInterval(boot); try { ch = LN.db.channel("watchroom", (m) => { if (m && m.t === "ping" && m.w !== me()) poll(true); }); } catch (e) {} } }, 1500);
  const pr = setInterval(() => { if (LN.presence && LN.presence.on) { clearInterval(pr); LN.presence.on(() => { setBar(); W.emit(); }); } }, 1500);

  /* ---------- the Watch page ---------- */
  [["love", "Together"], ["adventures", "Date night"]].forEach(([area, group]) => T.register({ id: "watch", area, icon: "🎬", name: "Watch & Listen Together", desc: "Start a video or song at the same moment, from anywhere", group, order: 3, render: async (root) => {
    await W.merge(); let shown = "", seen = Date.now();
    const presence = () => { const P = LN.presence; if (LN.db.mode !== "cloud") return { cls: "local", t: "Same device · pass the phone" }; if (!P || !P.known) return { cls: "", t: `Checking if ${her()} is online…` }; return P.online ? { cls: "on", t: `💞 ${her()} is online · you can watch together right now` } : { cls: "off", t: `⚪ ${her()} is offline (${P.seenText()}). Start anyway and it'll be waiting for her` }; };
    const syncInfo = () => { const l = W.st.line, a = W.st.ack, p = W.playing;
      if (W.pollErr) return { cls: "off", t: `🔴 Can't reach the shared room (${W.pollErr}). Check the internet, or that the database setup was run.` };
      if (p && !p.alone && l && l.start && l.by === me()) return a && a.id === l.id && a.by !== me() ? { cls: "on", t: `✅ ${her()}'s phone joined. You're watching together` } : { cls: "", t: `⏳ Waiting for ${her()}'s phone to join… (she needs the garden open)` };
      if (p && !p.alone && l && l.by !== me()) return { cls: "on", t: `✅ Synced with ${her()}` };
      return { cls: W.pollOk ? "on" : "", t: W.pollOk ? "🟢 Connected to the shared room" : "Connecting to the shared room…" }; };
    const chips = (pr, sy) => { const e1 = root.querySelector("#wpres"), e2 = root.querySelector("#wsync"); if (e1 && e1.textContent !== pr.t) { e1.className = "pchip " + pr.cls; e1.textContent = pr.t; } if (e2 && e2.textContent !== sy.t) { e2.className = "pchip " + sy.cls; e2.textContent = sy.t; } };
    const draw = () => {
      const st = W.st, c = st.cur, p = W.playing, pr = presence(), sy = syncInfo(), same = p && c && p.vid === vidOf(c), l = st.line;
      const joinable = !!(c && !same && l && l.vid === vidOf(c) && l.by !== me() && (l.playing || l.pos > 0));
      const sig = JSON.stringify([c, st.queue, !!p && p.alone, same, joinable, p && p.title, !!l]); if (sig === shown) { chips(pr, sy); return; } shown = sig;
      const yt = c && c.kind === "yt";
      root.innerHTML = `<p class="pchip ${pr.cls}" id="wpres" role="status">${esc(pr.t)}</p><p class="pchip ${sy.cls}" id="wsync" role="status">${esc(sy.t)}</p>
        <div class="card">${c ? `<div class="wstage"><div id="wslot" class="wslot" data-vid="${esc(vidOf(c))}"><span class="muted">${same ? "" : c.kind === "sp" ? "🎵 Ready" : "🎬 Ready"}</span></div>
          <p class="muted">${same ? (p.alone ? "Watching on your own. Nothing is shared." : "Playing together. Leave this page and it keeps going in a mini screen 🎬") : "Press start when you're both here."}</p></div>
          <div class="row wrap center"><button class="btn" id="wst">▶ Start together (10s)</button>${joinable ? `<button class="btn" id="wjn">🚪 Join ${esc(her())}'s watch</button>` : ""}<button class="btn ghost small" id="wal">${same && p.alone ? "👫 Back to together" : "👤 Watch alone"}</button><button class="btn ghost small" id="wnx">⏭ Next in queue</button></div>
          ${same && !p.alone && yt ? `<div class="row wrap center"><button class="btn ghost small" id="wrs">🔁 Sync ${esc(her())} to me</button><button class="btn ghost small" id="wjp">🎯 Jump to ${esc(her())}'s spot</button><button class="btn ghost small" id="wpp">⏯ Pause / play for both</button></div>` : ""}
          ${same && !p.alone && !yt ? `<p class="muted center">Music can't be nudged. If you drift, press "Start together" again.</p>` : ""}
          ${same && !p.alone && yt && /iPhone|iPad/.test(navigator.userAgent) ? `<p class="muted center">iPhone: tap ▶ on the video once, it then catches up to the shared time by itself.</p>` : ""}
          <div class="chips">${["💗", "😂", "😮", "🔥", "🥹"].map((e) => `<button class="chip" data-e="${e}">${e}</button>`).join("")}</div>` : `<div id="wslot" class="wslot"><span class="muted">Paste a YouTube or Spotify link below 🎬</span></div>`}</div>
        <form class="card lform" id="wf"><label class="field">Paste a YouTube or Spotify link<input name="u" placeholder="https://youtu.be/…  or  https://open.spotify.com/…" inputmode="url"></label><div class="row"><button class="btn" data-m="play">Set as now playing</button><button class="btn ghost" data-m="queue" type="button">Add to queue</button></div></form>
        ${st.queue.length ? `<div class="card"><h3>Up next</h3>${st.queue.map((q, i) => `<div class="row"><span>${q.kind === "sp" ? "🎵" : "🎬"} ${esc(q.id)}</span><button class="btn small ghost" data-rm="${i}">✕</button></div>`).join("")}</div>` : ""}`;
      const $ = (s) => U.$(s, root);
      if ($("#wst")) $("#wst").onclick = async () => { const P = LN.presence; if (LN.db.mode === "cloud" && P && P.known && !P.online && !(await LN.ui.confirm(`${her()} looks offline. Start anyway?`, { ok: "Start anyway", cancel: "Wait" }))) return; await W.start(0); };
      if ($("#wjn")) $("#wjn").onclick = () => W.join();
      if ($("#wal")) $("#wal").onclick = () => { if (same && p.alone) { if (W.st.line && W.st.line.vid === vidOf(c)) W.join(); else W.start(0); } else W.alonePlay(); };
      if ($("#wrs")) $("#wrs").onclick = async () => { await W.publish(!W.rt || W.rt.state === 1, W.pos(), { force: 1 }); U.toast(`Sent. ${her()} jumps to your spot ✨`); };
      if ($("#wjp")) $("#wjp").onclick = () => { const ln = W.st.line; if (!ln) return; W.lastApply = Date.now(); const tg = target(ln); cmd("seekTo", [tg, true]); if (ln.playing) cmd("playVideo"); U.toast(`🎯 Jumped to ${her()}'s spot`); };
      if ($("#wpp")) $("#wpp").onclick = async () => { const playing = !W.rt || W.rt.state === 1; W.lastApply = Date.now(); if (playing) cmd("pauseVideo"); else cmd("playVideo"); await W.publish(!playing, W.pos()); };
      if ($("#wnx")) $("#wnx").onclick = async () => { await W.merge(); const n = W.st.queue.shift(); W.st.cur = n ? { kind: n.kind, id: n.id, by: me() } : null; W.st.line = null; await W.save(); W.close(); shown = ""; draw(); };
      U.$$("[data-e]", root).forEach((b) => (b.onclick = async () => { LN.art.burst(innerWidth / 2, innerHeight / 2, [b.dataset.e], 8); await W.merge(); W.st.rx = (W.st.rx || []).slice(-6).concat([{ e: b.dataset.e, t: Date.now(), by: me() }]); await W.save(); }));
      U.$$("[data-rm]", root).forEach((b) => (b.onclick = async () => { await W.merge(); W.st.queue.splice(+b.dataset.rm, 1); await W.save(); shown = ""; draw(); }));
      const add = async (m) => { const q = parse($("#wf [name=u]").value); if (!q) return U.toast("That doesn't look like a YouTube or Spotify link 🥀"); await W.merge(); if (m === "queue") W.st.queue.push(q); else { W.st.cur = { kind: q.kind, id: q.id, by: me() }; W.st.line = null; W.close(); } await W.save(); LN.xp.award("watch", 2, { cap: 3, quiet: true }); shown = ""; draw(); };
      U.$$("#wf [data-m]", root).forEach((b) => (b.onclick = (e) => { e.preventDefault(); add(b.dataset.m); })); $("#wf").onsubmit = (e) => { e.preventDefault(); add("play"); };
      W.layout();
    };
    draw();
    const unsub = W.on(() => { if (!root.isConnected) return unsub(); const f = root.querySelector("#wf [name=u]"); if (f && (document.activeElement === f || f.value)) { const pr = presence(), el = root.querySelector("#wpres"), sy = syncInfo(), e2 = root.querySelector("#wsync"); if (el) { el.className = "pchip " + pr.cls; el.textContent = pr.t; } if (e2) { e2.className = "pchip " + sy.cls; e2.textContent = sy.t; } return; } shown = ""; draw(); });
    const tm = setInterval(() => { if (!root.isConnected) return clearInterval(tm); (W.st.rx || []).filter((r) => r.by !== me() && r.t > seen).forEach((r) => LN.art.burst(innerWidth / 2, innerHeight / 2, [r.e], 8)); seen = Date.now(); }, 2000);
  } }));
})();
