/* 🧭 Areas + tools. The site has six areas (Love Corner, Memory Lane, Game Arcade, Our World, Adventures, Our Future).
   Every feature is a "tool" that registers itself into an area, and shows up as a tile on that area's page.

   LN.tools.register({
     id: "jar", area: "love", icon: "🫙", name: "The Love Jar", desc: "Pull out a little reason why I love you",
     group: "Little surprises",            // optional heading inside the area page
     render: async (root, env) => { ... }  // draw into `root`. env = { U, db, ctx, A, G, store, xp, notify, feed, prefs }
   });
   Open it with a link:  <a href="#love/jar">  or  LN.tools.go("love", "jar").
   Inside render(): call LN.tools.onLeave(() => clearInterval(timer)) to clean up timers / live channels when the page changes.
   Home page cards: LN.home.add({ id, order, render(el, env) })  (see js/views/today.js). */
(function () {
  const LN = window.LN, U = LN.util;
  const T = (LN.tools = { list: [], areas: {} });
  const AREAS = [
    { id: "love", icon: "💌", name: "Love Corner", blurb: "Letters, voice notes, little surprises and ways to say it", tone: "pink" },
    { id: "memory", icon: "📸", name: "Memory Lane", blurb: "Photos, videos, our timeline and keepsakes", tone: "rose" },
    { id: "play", icon: "🎮", name: "Game Arcade", blurb: "Games, quizzes, tournaments and challenges", tone: "plum" },
    { id: "world", icon: "🌍", name: "Our World", blurb: "Our pet, garden, island, avatars and rewards", tone: "green" },
    { id: "adventures", icon: "🧭", name: "Adventures", blurb: "Date nights, trips, coupons and bucket lists", tone: "sky" },
    { id: "future", icon: "⏳", name: "Our Future", blurb: "Time capsules, countdowns, predictions and dreams", tone: "lilac" },
    { id: "us", icon: "🤍", name: "Us", blurb: "Settings, look & feel and privacy", tone: "pink" }
  ];
  AREAS.forEach((a) => (T.areas[a.id] = a));
  T.AREAS = AREAS;
  /* old links keep working */
  T.legacy = { letters: ["love", "letters"], voice: ["love", "voice"], questions: ["love", "questions"], memories: ["memory", "albums"], calendar: ["adventures", "calendar"] };

  T.register = (t) => { T.list = T.list.filter((x) => !(x.id === t.id && x.area === t.area)); T.list.push(Object.assign({ group: "", desc: "", icon: "✨", order: 50 }, t)); };
  T.in = (area) => T.list.filter((t) => t.area === area).sort((a, b) => (a.order - b.order) || a.name.localeCompare(b.name));
  T.find = (area, id) => T.list.find((t) => t.area === area && t.id === id);
  T.byId = (id) => T.list.find((t) => t.id === id);
  T.go = (area, id) => { location.hash = "#" + area + (id ? "/" + id : ""); };
  T.env = () => ({ U, db: LN.db, ctx: LN.ctx, A: LN.art, G: LN.gen, store: LN.store, xp: LN.xp, notify: LN.notify, feed: LN.feed, prefs: LN.prefs });

  let leaves = [];
  T.onLeave = (fn) => { leaves.push(fn); };
  T.leave = () => { const l = leaves; leaves = []; l.forEach((f) => { try { f(); } catch (e) {} }); };

  T.headers = {}; // area -> [fn(el, env)]  extra strip at the top of an area page (e.g. level bar in Our World)
  T.header = (area, fn) => { (T.headers[area] = T.headers[area] || []).push(fn); };

  /* which nav item to light up for a route */
  T.navKey = (area) => (area === "play" ? "play" : area);

  T.renderArea = async (root, area, sub) => {
    const A = T.areas[area], env = T.env();
    if (!sub) {
      const tools = T.in(area);
      const groups = [];
      tools.forEach((t) => { let g = groups.find((x) => x.name === (t.group || "")); if (!g) groups.push((g = { name: t.group || "", items: [] })); g.items.push(t); });
      root.innerHTML = `<section class="areahead ${A.tone}"><span class="ae">${A.icon}</span><h2 class="page-title script">${U.esc(A.name)}</h2><p class="muted">${U.esc(A.blurb)}</p></section>
        <div id="areaextra"></div>
        ${tools.length > 9 ? `<input class="tsearch" id="tsearch" type="search" placeholder="Search ${U.esc(A.name)}…" aria-label="Search">` : ""}
        <div id="tgroups">${groups.map((g) => `<div class="tgroup">${g.name ? `<h3 class="tgtitle">${U.esc(g.name)}</h3>` : ""}<div class="tgrid">${g.items.map((t, i) => `<a class="tool" href="#${area}/${t.id}" style="--i:${i}" data-s="${U.esc((t.name + " " + t.desc + " " + (t.keywords || "")).toLowerCase())}"><span class="te">${t.icon}</span><b>${U.esc(t.name)}</b><small>${U.esc(t.desc)}</small></a>`).join("")}</div></div>`).join("") || `<p class="empty">Nothing here yet 🌱</p>`}</div>`;
      const extra = U.$("#areaextra", root);
      for (const f of T.headers[area] || []) { try { await f(extra, env); } catch (e) { console.error(e); } }
      const s = U.$("#tsearch", root);
      if (s) s.oninput = () => { const q = s.value.trim().toLowerCase(); U.$$(".tool", root).forEach((a) => (a.hidden = !!q && !(LN.search ? LN.search.score(q, a.dataset.s) >= 0.44 : a.dataset.s.includes(q)))); U.$$(".tgroup", root).forEach((g) => (g.hidden = !U.$$(".tool:not([hidden])", g).length)); };
      return;
    }
    const t = T.find(area, sub);
    if (!t) { root.innerHTML = `<div class="card center"><p class="big-text">That page isn't here 🥀</p><a class="btn" href="#${area}">Back to ${U.esc(A.name)}</a></div>`; return; }
    root.innerHTML = `<a class="backlink" href="#${area}">‹ ${U.esc(A.name)}</a><div id="toolbody" class="toolbody tool-${U.esc(t.id)}"></div>`;
    const body = U.$("#toolbody", root);
    if (t.title !== false) body.innerHTML = `<h2 class="page-title script"><span class="ti">${t.icon}</span> ${U.esc(t.name)}</h2><div id="toolmain"></div>`;
    else body.innerHTML = `<div id="toolmain"></div>`;
    await t.render(U.$("#toolmain", body), env);
  };

  /* little shared visual effects */
  LN.fx = LN.fx || {};
  LN.fx.confetti = (n = 24) => { try { LN.art.burst(innerWidth / 2, innerHeight * 0.4, ["🌸", "💜", "✨", "🌷", "💗", "🎉"], n); } catch (e) {} };

  /* the other person, a tiny helper used everywhere */
  LN.me = () => LN.ctx.who; LN.you = () => LN.ctx.other;
  T.who = (w) => LN.ctx.name(w);
})();

/* ---------- ready-made tool shapes (so a new feature is mostly just words) ---------- */
(function () {
  const LN = window.LN, U = LN.util, T = LN.tools;
  const esc = U.esc;
  /* A shared list: both of you add, tick off, delete. cfg: {id, area, icon, name, desc, group, coll, fields:[{k,label,ph,type}], line(item)->html, check:true, xp:3, intro} */
  T.listTool = (cfg) => T.register({
    id: cfg.id, area: cfg.area, icon: cfg.icon, name: cfg.name, desc: cfg.desc, group: cfg.group, order: cfg.order,
    render: async (root) => {
      const fields = cfg.fields || [{ k: "text", label: cfg.label || "Add one", ph: cfg.ph || "Write here…" }];
      root.innerHTML = `${cfg.intro ? `<p class="muted center">${esc(cfg.intro)}</p>` : ""}
        <form class="card lform" id="lf">${fields.map((f) => `<label class="field">${esc(f.label)}${f.type === "area" ? `<textarea name="${f.k}" rows="3" maxlength="600" placeholder="${esc(f.ph || "")}"></textarea>` : f.type === "select" ? `<select name="${f.k}">${f.options.map((o) => `<option>${esc(o)}</option>`).join("")}</select>` : `<input name="${f.k}" type="${f.type || "text"}" maxlength="160" placeholder="${esc(f.ph || "")}">`}</label>`).join("")}<button class="btn">Add 💗</button></form>
        <div id="ll" class="stack"></div>`;
      const ll = U.$("#ll", root);
      const draw = async () => {
        let items = []; try { items = await LN.store.list(cfg.coll, { fresh: true }); } catch (e) { U.toast("Couldn't load 🥀"); }
        if (cfg.sort) items.sort(cfg.sort);
        ll.innerHTML = items.length ? "" : `<p class="empty">${esc(cfg.empty || "Nothing here yet. Add the first one 🌷")}</p>`;
        items.forEach((it) => {
          const c = document.createElement("article"); c.className = "card litem by-" + it.author + (it.done ? " done" : "");
          c.innerHTML = `${cfg.check ? `<button class="lck" aria-label="Done" aria-pressed="${!!it.done}">${it.done ? "✅" : "⭕"}</button>` : ""}<div class="lbody">${cfg.line ? cfg.line(it) : `<b>${esc(it.text)}</b>`}<small class="muted">${esc(LN.ctx.name(it.author))} · ${esc(U.fmtDate(it.created_at, { month: "short", day: "numeric" }))}</small></div><button class="btn small ghost ldel" aria-label="Delete">✕</button>`;
          const ck = U.$(".lck", c);
          if (ck) ck.onclick = async () => { await LN.store.update(it.id, { done: !it.done }); if (!it.done) { LN.fx.confetti(14); LN.xp.award(cfg.id + ":done", 5, { key: cfg.id + ":" + it.id, label: cfg.name }); LN.feed.push(cfg.icon, `ticked off “${(it.text || it.title || "").slice(0, 40)}”`, "#" + cfg.area + "/" + cfg.id); } draw(); };
          U.$(".ldel", c).onclick = async () => { if (await U.confirm("Remove this one?", { danger: true, ok: "Remove", cancel: "Keep" })) { await LN.store.remove(it.id); draw(); } };
          ll.appendChild(c);
        });
      };
      U.$("#lf", root).onsubmit = async (e) => {
        e.preventDefault(); const f = new FormData(e.target), d = {};
        fields.forEach((x) => (d[x.k] = String(f.get(x.k) || "").trim()));
        if (!d[fields[0].k]) return U.toast("Write something first 🌷");
        try { await LN.store.add(cfg.coll, Object.assign(d, cfg.defaults || {})); e.target.reset(); LN.xp.award(cfg.id + ":add", cfg.xp || 3, { cap: 5, label: cfg.name, quiet: true }); if (cfg.notify) LN.notify.send(cfg.notify.replace("{name}", LN.ctx.name(LN.ctx.who)), { icon: cfg.icon, link: "#" + cfg.area + "/" + cfg.id }); draw(); } catch (er) { U.toast("Couldn't save. Try again 🌷"); }
      };
      draw(); const stop = LN.store.watch(cfg.coll, () => draw(), 9000); T.onLeave(stop);
    }
  });

  /* A "pull one out" machine: builtin pool + your own additions. cfg: {id, area, icon, name, desc, group, pool:[...strings], coll (for custom), btn, emoji, surprise:true} */
  T.drawTool = (cfg) => {
    T.register({
      id: cfg.id, area: cfg.area, icon: cfg.icon, name: cfg.name, desc: cfg.desc, group: cfg.group, order: cfg.order,
      render: async (root) => {
        root.innerHTML = `<div class="card draw center"><div class="dstage" id="ds"><span class="dbig">${cfg.icon}</span></div><p class="dtext" id="dt">${esc(cfg.prompt || "Tap to pull one out ✨")}</p><button class="btn big" id="db">${esc(cfg.btn || "Pull one")}</button><p class="muted" id="dc"></p></div>
          ${cfg.coll ? `<form class="card" id="df"><label class="field">Add your own<input name="t" maxlength="200" placeholder="${esc(cfg.addPh || "Write one…")}"></label><button class="btn small">Add to ours</button></form>` : ""}`;
        let custom = []; if (cfg.coll) { try { custom = (await LN.store.list(cfg.coll)).map((x) => x.text); } catch (e) {} }
        const all = () => cfg.pool.concat(custom);
        U.$("#dc", root).textContent = all().length + " in the pile";
        let last = "";
        U.$("#db", root).onclick = () => {
          const st = U.$("#ds", root), tx = U.$("#dt", root), pool = all(); let n = 0;
          st.classList.add("shake"); const iv = setInterval(() => { tx.textContent = pool[Math.floor(Math.random() * pool.length)]; if (++n > 9) { clearInterval(iv); let p; do { p = pool[Math.floor(Math.random() * pool.length)]; } while (p === last && pool.length > 1); last = p; tx.textContent = p; st.classList.remove("shake"); tx.classList.remove("pop"); void tx.offsetWidth; tx.classList.add("pop"); LN.kit && LN.kit.fx.pop(); LN.xp.award(cfg.id, 2, { cap: 3, quiet: true }); if (cfg.after) cfg.after(p); } }, 70);
        };
        const f = U.$("#df", root); if (f) f.onsubmit = async (e) => { e.preventDefault(); const t = new FormData(f).get("t").trim(); if (!t) return; await LN.store.add(cfg.coll, { text: t }); custom.push(t); f.reset(); U.toast("Added 💗"); U.$("#dc", root).textContent = all().length + " in the pile"; };
      }
    });
    if (cfg.surprise) LN.surprise.register({ id: cfg.id, make: async () => ({ icon: cfg.icon, title: cfg.name, text: cfg.pool[Math.floor(Math.random() * cfg.pool.length)], href: "#" + cfg.area + "/" + cfg.id, label: "More" }) });
  };
})();
