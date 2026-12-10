/* 📸 Memory Lane: today's memory, on this day, timeline, viewer with reactions, before/after, quiz, puzzle, rewind, map, museum */
(function () {
  const LN = window.LN, U = LN.util, T = LN.tools, esc = U.esc, A = "memory";
  const photos = async () => { let m = []; try { m = (await LN.db.list("media")).filter((x) => x.kind === "photo"); } catch (e) {} const urls = m.length ? await LN.db.fileUrls(m.map((x) => x.thumb_path || x.path)) : []; return m.map((x, i) => Object.assign({}, x, { url: urls[i] })).filter((x) => x.url); };
  const when = (m) => U.fmtDate(m.created_at, { year: "numeric", month: "short", day: "numeric" });
  const pickDay = (arr, seedKey) => arr.length ? arr[U.hash(seedKey + U.dateKey()) % arr.length] : null;
  const card = (m) => `<figure class="mcard"><img src="${esc(m.url)}" alt="${esc(m.caption || m.name || "memory")}" loading="lazy"><figcaption>${esc(m.caption || m.name || "")}<small>${esc(when(m))}</small></figcaption></figure>`;
  T.register({ id: "today", area: A, icon: "🌟", name: "Memory of the Day", desc: "A moment from our story", group: "Browse", order: 1, render: async (root) => {
    const ps = await photos(); let cur = pickDay(ps, "mod");
    const draw = () => (root.innerHTML = cur ? `<div class="card center">${card(cur)}<button class="btn ghost" id="mo">Another memory ✨</button></div>` : `<p class="empty">Add photos in Albums & Uploads to see them here 📸</p>`);
    draw(); root.addEventListener("click", (e) => { if (e.target.id === "mo") { cur = ps[Math.floor(Math.random() * ps.length)]; draw(); } });
  } });
  T.register({ id: "onthisday", area: A, icon: "📆", name: "On This Day", desc: "What happened on this date before", group: "Browse", order: 2, render: async (root) => {
    const ps = await photos(), md = U.dateKey().slice(5), y = U.dateKey().slice(0, 4);
    const hit = ps.filter((p) => p.created_at.slice(5, 10) === md && p.created_at.slice(0, 4) !== y);
    let ev = []; try { ev = (await LN.db.list("events")).filter((e) => e.day && e.day.slice(5) === md && e.day.slice(0, 4) !== y); } catch (e) {}
    root.innerHTML = hit.length || ev.length ? hit.map(card).join("") + ev.map((e) => `<p class="card">💕 ${esc(e.title)} · ${esc(e.day)}</p>`).join("") : `<p class="empty">Nothing from this date in earlier years yet. Keep making memories 🌷</p>`;
  } });
  T.register({ id: "timeline", area: A, icon: "🧵", name: "Our Story Timeline", desc: "Milestones, firsts and uploads in order", group: "Browse", order: 3, render: async (root) => {
    const draw = async () => { const ms = await LN.store.list("milestone", { fresh: true }); let ev = []; try { ev = await LN.db.list("events"); } catch (e) {} const ps = await photos(); const a = LN.gen.settings.anniversary;
      const rows = ms.map((m) => ({ d: m.date, h: `<b>${esc(m.text)}</b>` })).concat(ev.map((e) => ({ d: e.day, h: `💕 ${esc(e.title)}` })), ps.slice(0, 40).map((p) => ({ d: p.created_at.slice(0, 10), h: `<img src="${esc(p.url)}" class="tlimg" alt="" loading="lazy">` })), a ? [{ d: a, h: "💍 <b>We got together</b>" }] : []).filter((r) => r.d).sort((x, y) => (x.d < y.d ? -1 : 1));
      root.innerHTML = `<form class="card lform" id="mf"><label class="field">A milestone<input name="text" maxlength="100" placeholder="Our first trip"></label><label class="field">Date<input type="date" name="date" required></label><button class="btn">Add to our story</button></form><div class="timeline">${rows.map((r) => `<div class="tl"><small class="muted">${esc(r.d)}</small><div>${r.h}</div></div>`).join("") || `<p class="empty">Your story starts here 🌷</p>`}</div>`;
      U.$("#mf", root).onsubmit = async (e) => { e.preventDefault(); const f = new FormData(e.target); if (!f.get("text").trim()) return; await LN.store.add("milestone", { text: f.get("text").trim(), date: f.get("date") }); LN.xp.award("ms", 3, { cap: 4, quiet: true }); draw(); }; }; draw();
  } });
  T.register({ id: "gallery", area: A, icon: "🖼️", name: "Photo Viewer", desc: "Open, react and comment", group: "Browse", order: 4, render: async (root) => {
    const ps = await photos(); if (!ps.length) { root.innerHTML = `<p class="empty">No photos yet 📸</p>`; return; }
    root.innerHTML = `<div class="pgrid">${ps.map((p, i) => `<button class="pcell" data-i="${i}"><img src="${esc(p.url)}" alt="" loading="lazy"></button>`).join("")}</div>`;
    const grid = root.innerHTML;
    const open = async (p) => {
      const rs = (await LN.store.list("mreact", { fresh: true })).filter((r) => r.mid === p.id), cs = (await LN.store.list("mcomm", { fresh: true })).filter((r) => r.mid === p.id).reverse();
      const full = (await LN.db.fileUrls([p.path]))[0] || p.url;
      root.innerHTML = `<button class="btn small ghost" id="vb">‹ All photos</button><div class="card"><img src="${esc(full)}" alt="" style="width:100%;border-radius:14px;max-height:min(78dvh,860px);object-fit:contain"><p class="muted">${esc(p.caption || "")} ${esc(when(p))}</p><div class="chips">${["❤️", "😘", "😂", "😍", "🥹", "🔥"].map((e) => `<button class="chip rx" data-e="${e}">${e} ${rs.filter((r) => r.e === e).length || ""}</button>`).join("")}</div>${cs.map((c) => `<p class="feedrow"><b>${esc(LN.ctx.name(c.author))}</b> ${esc(c.t)}</p>`).join("")}<form id="cf" class="row"><input name="t" maxlength="160" placeholder="Add a comment…"><button class="btn small">Send</button></form></div>`;
      U.$("#vb", root).onclick = () => { root.innerHTML = grid; wire(); };
      U.$$(".rx", root).forEach((b) => (b.onclick = async () => { await LN.store.add("mreact", { mid: p.id, e: b.dataset.e }); LN.art.burst(innerWidth / 2, innerHeight / 2, [b.dataset.e], 10); LN.xp.award("mreact", 1, { cap: 10, quiet: true }); open(p); }));
      U.$("#cf", root).onsubmit = async (e) => { e.preventDefault(); const t = new FormData(e.target).get("t").trim(); if (!t) return; await LN.store.add("mcomm", { mid: p.id, t }); LN.notify.send(`${LN.ctx.name(LN.ctx.who)} commented on a photo 💬`, { icon: "💬", link: "#memory/gallery" }); open(p); };
    };
    const wire = () => U.$$(".pcell", root).forEach((b) => (b.onclick = () => open(ps[+b.dataset.i])));
    wire();
  } });
  T.register({ id: "beforeafter", area: A, icon: "↔️", name: "Before & After", desc: "Slide between two photos", group: "Play with memories", order: 1, render: async (root) => {
    const ps = await photos(); if (ps.length < 2) { root.innerHTML = `<p class="empty">Add at least two photos first 📸</p>`; return; }
    let a = ps[0], b = ps[ps.length - 1]; const opt = (s) => ps.map((p, i) => `<option value="${i}" ${p === s ? "selected" : ""}>${esc(p.caption || p.name || when(p))}</option>`).join("");
    root.innerHTML = `<div class="card"><div class="grid2"><label class="field">Before<select id="ba">${opt(a)}</select></label><label class="field">After<select id="bb">${opt(b)}</select></label></div><div class="ba" id="bw"><img id="i2" src="${esc(b.url)}" alt=""><img id="i1" src="${esc(a.url)}" alt="" style="clip-path:inset(0 50% 0 0)"><i id="bh"></i></div><input type="range" id="br" min="0" max="100" value="50" aria-label="Slide"></div>`;
    const set = () => { U.$("#i1", root).style.clipPath = `inset(0 ${100 - U.$("#br", root).value}% 0 0)`; U.$("#bh", root).style.left = U.$("#br", root).value + "%"; }; U.$("#br", root).oninput = set; set();
    U.$("#ba", root).onchange = (e) => (U.$("#i1", root).src = ps[e.target.value].url); U.$("#bb", root).onchange = (e) => (U.$("#i2", root).src = ps[e.target.value].url);
  } });
  T.register({ id: "quiz", area: A, icon: "🔍", name: "Memory Quiz", desc: "Guess the blurred photo's month", group: "Play with memories", order: 2, render: async (root) => {
    const ps = await photos(); if (ps.length < 1) { root.innerHTML = `<p class="empty">Add photos first 📸</p>`; return; }
    let score = 0, n = 0; const next = () => { const p = ps[Math.floor(Math.random() * ps.length)], mo = +p.created_at.slice(5, 7); const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]; const opts = new Set([mo]); while (opts.size < 4) opts.add(1 + Math.floor(Math.random() * 12)); const o = [...opts].sort(() => Math.random() - 0.5);
      root.innerHTML = `<div class="card center"><p class="muted">Which month was this? · ${score}/${n}</p><img class="blurq" src="${esc(p.url)}" alt=""><div class="chips">${o.map((m) => `<button class="chip" data-m="${m}">${names[m - 1]}</button>`).join("")}</div></div>`;
      U.$$(".chip", root).forEach((c) => (c.onclick = () => { n++; const ok = +c.dataset.m === mo; if (ok) { score++; LN.xp.award("mquiz", 2, { cap: 10, quiet: true }); } U.$(".blurq", root).style.filter = "none"; U.toast(ok ? "Yes! 💗" : "It was " + names[mo - 1]); setTimeout(next, 1100); })); }; next();
  } });
  T.register({ id: "puzzle", area: A, icon: "🧩", name: "Memory Puzzle", desc: "Slide the tiles back into our photo", group: "Play with memories", order: 3, render: async (root) => {
    const ps = await photos(); if (!ps.length) { root.innerHTML = `<p class="empty">Add photos first 📸</p>`; return; }
    const p = ps[Math.floor(Math.random() * ps.length)], N = 3; let t = [...Array(N * N).keys()], moves = 0;
    const solved = () => t.every((v, i) => v === i); const shuffle = () => { for (let k = 0; k < 120; k++) { const e = t.indexOf(N * N - 1), nb = [e - 1, e + 1, e - N, e + N].filter((x) => x >= 0 && x < N * N && (Math.abs(x - e) !== 1 || Math.floor(x / N) === Math.floor(e / N))); const x = nb[Math.floor(Math.random() * nb.length)]; [t[e], t[x]] = [t[x], t[e]]; } };
    shuffle(); const draw = () => { root.innerHTML = `<div class="card center"><p class="muted">Moves: ${moves}</p><div class="spz" style="--n:${N}">${t.map((v, i) => v === N * N - 1 ? `<i class="gap"></i>` : `<button data-i="${i}" style="background-image:url('${esc(p.url)}');background-size:${N * 100}% ${N * 100}%;background-position:${(v % N) * (100 / (N - 1))}% ${Math.floor(v / N) * (100 / (N - 1))}%"></button>`).join("")}</div>${solved() ? `<p class="bignum">Solved! 🎉</p>` : ""}</div>`;
      U.$$(".spz button", root).forEach((b) => (b.onclick = () => { const i = +b.dataset.i, e = t.indexOf(N * N - 1); if ((Math.abs(i - e) === 1 && Math.floor(i / N) === Math.floor(e / N)) || Math.abs(i - e) === N) { [t[i], t[e]] = [t[e], t[i]]; moves++; LN.kit.fx.pop(); draw(); if (solved()) { LN.fx.confetti(24); LN.xp.award("puzzle", 8, { cap: 3, label: "Puzzle" }); } } })); }; draw();
  } });
  T.register({ id: "rewind", area: A, icon: "⏪", name: "Memory Rewind", desc: "A slideshow of us, oldest to newest", group: "Play with memories", order: 4, render: async (root) => {
    const ps = (await photos()).sort((a, b) => (a.created_at < b.created_at ? -1 : 1)); if (!ps.length) { root.innerHTML = `<p class="empty">Add photos first 📸</p>`; return; }
    root.innerHTML = `<div class="rewind" id="rw"></div><p class="center muted" id="rc"></p>`; let i = 0; const show = () => { const p = ps[i % ps.length]; U.$("#rw", root).innerHTML = `<img class="kb k${i % 4}" src="${esc(p.url)}" alt="">`; U.$("#rc", root).textContent = (p.caption || "") + " · " + when(p); i++; }; show(); const iv = setInterval(show, 4000); T.onLeave(() => clearInterval(iv));
  } });
  T.register({ id: "map", area: A, icon: "📍", name: "Memory Map", desc: "Pin our memories on the world", group: "Browse", order: 5, render: async (root) => {
    root.innerHTML = `<div class="card"><p class="muted">Tap the map to pin a memory.</p><div id="mp"></div></div><div id="ml" class="stack"></div>`;
    const draw = async () => { const pins = await LN.store.list("mempin", { fresh: true }); h.setPins(pins.map((p) => ({ lat: p.lat, lng: p.lng, emoji: "📸", title: p.name, html: `<b>${esc(p.name)}</b><br>${esc(p.note || "")}` }))); U.$("#ml", root).innerHTML = pins.map((p) => `<div class="card litem"><b>📸 ${esc(p.name)}</b><span class="muted">${esc(p.note || "")}</span></div>`).join(""); };
    const h = LN.map.show(U.$("#mp", root), { onPick: async (lat, lng) => { const n = await LN.ui.prompt("What happened here?", { placeholder: "Our first date" }); if (n) { await LN.store.add("mempin", { name: n, lat, lng, note: "" }); draw(); } } }); draw();
  } });
  T.listTool({ id: "museum", area: A, icon: "🏛️", name: "Our Digital Museum", desc: "Exhibits from our story", group: "Keepsakes", coll: "exhibit", fields: [{ k: "text", label: "Exhibit title", ph: "The ticket from our first movie" }, { k: "note", label: "Plaque text", type: "area", ph: "Where, when, why it matters…" }], line: (it) => `<b>🏛️ ${esc(it.text)}</b><span class="plaque">${esc(it.note || "")}</span>`, order: 1 });
  T.listTool({ id: "soundtrack", area: A, icon: "🎵", name: "Our Soundtrack", desc: "Songs that are ours", group: "Keepsakes", coll: "song", fields: [{ k: "text", label: "Song & artist", ph: "Perfect – Ed Sheeran" }, { k: "note", label: "Why it's ours", ph: "Played at our first dance" }, { k: "link", label: "Link (YouTube/Spotify, optional)", ph: "https://…" }], line: (it) => `<b>🎵 ${esc(it.text)}</b><span>${esc(it.note || "")}</span>${/^https:\/\//.test(it.link || "") ? `<a href="${esc(it.link)}" target="_blank" rel="noopener noreferrer">Listen ↗</a>` : ""}`, order: 2 });
  T.listTool({ id: "collections", area: A, icon: "📚", name: "Favourite Collections", desc: "Name the things we love collecting", group: "Keepsakes", coll: "coll", fields: [{ k: "text", label: "Collection name", ph: "Trip Photos" }, { k: "note", label: "What's in it", ph: "Best of Zanzibar" }], order: 3 });
  LN.home.add({ id: "memoryday", order: 20, render: async () => { try { const ps = await photos(), p = pickDay(ps, "home"); return p ? `<section class="card"><p class="eyebrow">Memory of the day</p>${card(p)}<a class="link" href="#memory/today">More memories →</a></section>` : ""; } catch (e) { return ""; } } });
  LN.surprise.register({ id: "memory", make: async () => ({ icon: "📸", title: "A memory for you", text: "Take a trip down memory lane.", href: "#memory/today", label: "Open" }) });
})();
