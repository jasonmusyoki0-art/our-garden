/* 🏠 Home. Other modules plug cards in with  LN.home.add({ id, order, render(el, env) })  (lower order = higher on the page).
   "Today's Little Surprise" picks from  LN.surprise.register({ id, make: async (env) => ({ icon, title, text, href?, label? }) }). */
LN.home = LN.home || { widgets: [] };
LN.home.add = (w) => { LN.home.widgets = LN.home.widgets.filter((x) => x.id !== w.id); LN.home.widgets.push(Object.assign({ order: 50 }, w)); };
LN.surprise = LN.surprise || { list: [] };
LN.surprise.register = (s) => { LN.surprise.list = LN.surprise.list.filter((x) => x.id !== s.id); LN.surprise.list.push(s); };
(function () {
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const C = () => LN.content;
  LN.surprise.register({ id: "kind", make: async () => ({ icon: "🎀", title: "A little kindness", text: pick(C().kindness || ["Send a sweet message out of nowhere 💌", "Make them a warm drink without being asked ☕"]) }) });
  LN.surprise.register({ id: "q", make: async () => ({ icon: "💭", title: "Something to wonder about", text: pick(C().deepQuestions || C().questionPool || ["What is a small moment from this week that you want to keep forever?"]), href: "#questions", label: "Answer together" }) });
  LN.surprise.register({ id: "compliment", make: async () => ({ icon: "🌷", title: "A compliment, just because", text: pick(C().compliments || ["You make ordinary days feel like little celebrations."]) }) });
  LN.surprise.register({ id: "play", make: async () => ({ icon: "🎲", title: "Fancy a game?", text: "A quick round is waiting in the arcade.", href: "#play", label: "Let's play" }) });
})();

LN.views.today = {
  async render(root) {
    const { util: U, gen: G, art: A } = LN, S = LN.gen.settings;
    const key = U.dateKey();
    const L = G.letterFor(key, S);
    const mood = G.moodFor(key);
    const gest = G.gestureFor(key);
    const q = G.questionFor(key);
    const mission = G.missionFor(key);
    const days = S.anniversary ? U.daysBetween(S.anniversary, key) : null;
    const seedF = U.hash("bloom" + key);

    root.innerHTML = `
      <section class="hero">
        <div class="bloom">${A.flower(seedF, 150, { layers: 3 })}</div>
        <p class="eyebrow">${U.esc(U.fmtLong(key))}</p>
        <p class="welcome script" id="welcome"></p>
        <h2 class="script">Today's bloom: ${U.esc(L.flower.name)}</h2>
        <p class="muted">${U.esc(L.flower.meaning)}</p>
        ${days !== null && days >= 0 ? `<p class="counter"><b>${days.toLocaleString()}</b> days of us 💗</p><div class="mclock" id="mclock"></div><p class="muted" id="nextdate"></p>` : ""}
        <span class="mood-chip">Today's mood: ${U.esc(mood.name)}</span>
      </section>

      <div id="surprise"></div>
      <div id="homewidgets"></div>
      <section class="tiles" id="tiles">${LN.tools.AREAS.filter((a) => a.id !== "us").map((a, i) => `<a class="atile ${a.tone}" href="#${a.id}" style="--i:${i}"><span class="ae">${a.icon}</span><b>${U.esc(a.name)}</b><small>${U.esc(a.blurb)}</small></a>`).join("")}</section>
      <section class="card" id="feed" hidden><p class="eyebrow">What's new</p><div id="feedlist"></div></section>

      <section class="card letter ${L.paper} ${L.isSpecial ? "special" : ""}" id="letter">
        <div class="letter-head"><span class="stamp">${A.flower(seedF + 1, 44, { layers: 2 })}</span><p class="eyebrow">Today's letter</p></div>
        <h3 class="script">${U.esc(L.greeting)}</h3>
        ${L.paras.map((p) => `<p>${U.esc(p)}</p>`).join("")}
        <p class="closing">${U.esc(L.closing)}</p>
        <p class="sig script">${U.esc(L.signature)}</p>
        <p class="ps">${U.esc(L.ps)}</p>
        <div class="row end"><button class="btn small ghost" id="speak">🔊 Read aloud</button></div>
      </section>

      <section class="card">
        <p class="eyebrow">Today's playful gesture</p>
        <h3>${U.esc(LN.gestureUI.titles[gest.kind])}</h3>
        <div id="gesture"></div>
      </section>

      <section class="grid2">
        <div class="card mission">
          <p class="eyebrow">Tiny mission</p>
          <p class="big-text">🎀 ${U.esc(mission)}</p>
        </div>
        <a class="card linkcard" href="#questions">
          <p class="eyebrow">Question of the day</p>
          <p class="big-text">💭 ${U.esc(q)}</p>
          <span class="link">Answer it →</span>
        </a>
      </section>

      <a class="card linkcard" href="#memories">
        <p class="eyebrow">${S.cadence === "daily" ? "Today's" : "This week's"} memory drop</p>
        <p class="big-text">📸 ${U.esc(G.dropPromptFor(S.cadence === "daily" ? key : U.weekKey()))}</p>
        <span class="link">Share a moment →</span>
      </a>`;

    /* a welcome for whoever is here */
    const hr = new Date().getHours(), me = LN.ctx.who;
    const hello = hr < 5 ? "Still up, " : hr < 12 ? "Good morning, " : hr < 18 ? "Good afternoon, " : "Good evening, ";
    const wl = U.$("#welcome", root); if (wl) wl.textContent = hello + LN.ctx.name(me) + (me === "a" ? " 💜" : " 🌸");

    /* the milestone clock: years, months, days, hours, minutes, seconds */
    const mc = U.$("#mclock", root);
    if (mc) {
      clearInterval(LN._lt);
      const cell = (v, l) => `<div><b>${v}</b><small>${l}</small></div>`;
      const tick = () => {
        if (!document.body.contains(mc)) return clearInterval(LN._lt);
        const e = U.elapsed(S.anniversary), p = (n) => String(n).padStart(2, "0");
        mc.innerHTML = cell(e.years, "years") + cell(e.months, "months") + cell(e.days, "days") + cell(p(e.h), "hours") + cell(p(e.mi), "min") + cell(p(e.s), "sec");
      };
      tick(); LN._lt = setInterval(tick, 1000);
    }
    /* countdown to the next special date: anniversaries, birthdays, calendar events and your own countdowns */
    const nd = U.$("#nextdate", root);
    if (nd) (async () => {
      const cands = [];
      const next = (md, label, icon) => { if (!md) return; const pp = String(md).split("-").map(Number), m = pp[pp.length - 2], d = pp[pp.length - 1]; if (!m || !d) return; let y = new Date().getFullYear(); let k = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`; if (k < key) k = `${y + 1}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`; cands.push({ k, label, icon }); };
      next(S.anniversary, "our anniversary", "💍"); next(S.birthdayA, LN.ctx.name("a") + "'s birthday", "🎂"); next(S.birthdayB, LN.ctx.name("b") + "'s birthday", "🎂");
      try { (await LN.db.list("events")).filter((e) => e.day >= key && !e.done).forEach((e) => cands.push({ k: e.day, label: e.title, icon: "💕" })); } catch (e) {}
      try { (await LN.store.list("countdown")).filter((c) => c.date >= key).forEach((c) => cands.push({ k: c.date, label: c.title, icon: c.icon || "⏳" })); } catch (e) {}
      cands.sort((a, b) => (a.k < b.k ? -1 : 1));
      const n = cands[0];
      if (n && document.body.contains(nd)) { const d = U.daysBetween(key, n.k); nd.innerHTML = `${n.icon} <b>${d === 0 ? "Today" : d === 1 ? "Tomorrow" : d + " days"}</b> until ${U.esc(n.label)}`; }
    })();

    /* today's little surprise (a different one every time you tap the button) */
    const sx = U.$("#surprise", root);
    const spin = async () => {
      const env = LN.tools.env(), list = LN.surprise.list.slice();
      for (let tries = 0; tries < 4 && list.length; tries++) {
        const sp = list.splice(Math.floor(Math.random() * list.length), 1)[0];
        try {
          const r = await sp.make(env); if (!r) continue;
          sx.innerHTML = `<section class="card surprise"><p class="eyebrow">Today's little surprise</p><div class="sprow"><span class="spe">${r.icon || "🎁"}</span><div><h3>${U.esc(r.title || "")}</h3><p>${U.esc(r.text || "")}</p>${r.href ? `<a class="link" href="${U.esc(r.href)}">${U.esc(r.label || "Open")} →</a>` : ""}</div></div><button class="btn small ghost" id="spmore" aria-label="Another surprise">Another ✨</button></section>`;
          U.$("#spmore", sx).onclick = spin; return;
        } catch (e) { console.error(e); }
      }
    };
    if (sx) spin();

    /* cards other modules added */
    const hw = U.$("#homewidgets", root);
    for (const w of LN.home.widgets.slice().sort((a, b) => a.order - b.order)) {
      const el = document.createElement("div"); el.dataset.w = w.id; hw.appendChild(el);
      try { const h = await w.render(el, LN.tools.env()); if (typeof h === "string") el.innerHTML = h; } catch (e) { console.error(e); el.remove(); }
    }
    /* what's new */
    LN.feed.recent(6).then((rows) => {
      const f = U.$("#feed", root); if (!f || !rows.length) return;
      f.hidden = false;
      U.$("#feedlist", f).innerHTML = rows.map((r) => `<p class="feedrow">${U.esc(r.icon)} <b>${U.esc(LN.ctx.name(r.author))}</b> ${r.link ? `<a href="${U.esc(r.link)}">${U.esc(r.text)}</a>` : U.esc(r.text)} <small class="muted">${U.esc(U.fmtDate(r.created_at, { month: "short", day: "numeric" }))}</small></p>`).join("");
    });

    try {
      const evs = (await LN.db.list("events")).filter((e) => e.day >= key && !e.done).sort((a, b) => (a.day < b.day ? -1 : 1)).slice(0, 2);
      if (evs.length) {
        const c = document.createElement("a");
        c.className = "card linkcard"; c.href = "#calendar";
        c.innerHTML = `<p class="eyebrow">Coming up</p>${evs.map((e) => `<p class="big-text">💕 ${U.esc(e.title)} <small class="muted">${U.esc(U.relDay(e.day))}</small></p>`).join("")}<span class="link">Open calendar →</span>`;
        root.appendChild(c);
      }
    } catch (e) {}
    LN.gestureUI[gest.kind](U.$("#gesture", root), gest);

    U.$("#speak", root).onclick = () => {
      if (!("speechSynthesis" in window)) return U.toast("Reading aloud isn't supported on this device");
      speechSynthesis.cancel();
      const text = [L.greeting, ...L.paras, L.closing, L.signature, L.ps].join(". ");
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.95;
      speechSynthesis.speak(u);
    };
  }
};
