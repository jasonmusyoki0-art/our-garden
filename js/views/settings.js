LN.views.settings = {
  async render(root) {
    const { util: U, db } = LN, S = LN.gen.settings, ctx = LN.ctx;
    root.innerHTML = `<h2 class="page-title script">Us</h2>
      <form class="card" id="sf">
        <h3>About us</h3>
        <p class="muted">This is stored privately in your ${db.mode === "cloud" ? "cloud database" : "browser"}, never in the public code. It personalises the daily letters.</p>
        <div class="grid2">
          <label class="field">His name<input name="nameA" maxlength="30" value="${U.esc(S.nameA)}" required></label>
          <label class="field">Her name<input name="nameB" maxlength="30" value="${U.esc(S.nameB)}" required></label>
        </div>
        <label class="field">I am…
          <select name="who"><option value="a" ${ctx.who === "a" ? "selected" : ""}>${U.esc(S.nameA)} (him)</option><option value="b" ${ctx.who === "b" ? "selected" : ""}>${U.esc(S.nameB)} (her)</option></select>
          <small>(set separately on each phone)</small></label>
        <div class="grid2">
          <label class="field">Our anniversary / day we got together<input type="date" name="anniversary" value="${U.esc(S.anniversary)}"></label>
          <label class="field">Her birthday (month-day)<input type="text" name="birthdayB" pattern="\\d\\d-\\d\\d" placeholder="MM-DD e.g. 03-14" value="${U.esc(S.birthdayB)}"></label>
        </div>
        <label class="field">His birthday (month-day)<input type="text" name="birthdayA" pattern="\\d\\d-\\d\\d" placeholder="MM-DD e.g. 09-21" value="${U.esc(S.birthdayA || "")}"></label>
        <label class="field">Nicknames for her (comma separated)<input name="nicknames" placeholder="love, baby, my sunshine" value="${U.esc((S.nicknames || []).join(", "))}"></label>
        <label class="field">Inside jokes (one per line, they show up as P.S. lines)<textarea name="jokes" rows="3" placeholder="Remember the pancake incident? 🥞">${U.esc((S.jokes || []).join("\n"))}</textarea></label>
        <label class="field">Things I love about her (one per line, mixed into daily letters)<textarea name="loveLines" rows="4" placeholder="I love the way you hum when you cook.">${U.esc((S.loveLines || []).join("\n"))}</textarea></label>
        <label class="field">Memory drops are<select name="cadence"><option value="weekly" ${S.cadence === "weekly" ? "selected" : ""}>weekly</option><option value="daily" ${S.cadence === "daily" ? "selected" : ""}>daily</option></select></label>
        <button class="btn">Save 💗</button>
      </form>
      <section class="card">
        <h3>Security</h3>
        <p class="muted">Mode: <b>${db.mode === "cloud" ? "☁️ Cloud (shared between you two)" : "🏠 Local (this device only)"}</b>. Auto-locks after ${LN.config.idleLockMinutes || "never"} min of inactivity.</p>
        <div class="row wrap"><button class="btn ghost" id="locknow">🔒 Lock now</button><button class="btn ghost" id="bk">⬇ Download a backup</button>${db.mode === "local" ? '<button class="btn ghost" id="chg">Change local code</button>' : ""}</div>

      <section class="card" id="privacy">
        <h3>Privacy & comfort</h3>
        <p class="muted">Your choices. Nothing is shared unless you want it to be 💗</p>
        <div class="switches" id="sw"></div>
      </section>
      <section class="card" id="ours">
        <h3>Make it ours</h3>
        <div class="tgrid" id="ourtools"></div>
      </section>`;
    U.$("#sf", root).onsubmit = async (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      const lines = (k) => f.get(k).split("\n").map((s) => s.trim()).filter(Boolean);
      const next = {
        nameA: f.get("nameA").trim(), nameB: f.get("nameB").trim(), anniversary: f.get("anniversary") || "",
        birthdayB: (f.get("birthdayB") || "").trim(), birthdayA: (f.get("birthdayA") || "").trim(), cadence: f.get("cadence"),
        nicknames: f.get("nicknames").split(",").map((s) => s.trim()).filter(Boolean),
        jokes: lines("jokes"), loveLines: lines("loveLines")
      };
      try {
        await db.kvSet("settings", next);
        Object.assign(S, next);
        LN.setWho(f.get("who"));
        U.toast("Saved 💗");
        LN.refreshShell();
      } catch (err) { U.toast("Couldn't save. Try again."); }
    };
    /* privacy & comfort switches */
    const P = LN.prefs;
    const rows = [
      ["shared", "share_online", "Show when I'm online", "The other person can see if you're here and when you were last here."],
      ["shared", "read_receipts", "Read receipts in chat", "Let them see when you've read their messages."],
      ["shared", "typing", "Typing indicator", "Let them see when you're typing in chat."],
      ["shared", "notify", "Receive gentle notifications", "Little pings like a redeemed coupon or a new surprise."],
      ["shared", "share_mood", "Share my mood check-in", "Optional. A mood is never a demand for a reply."],
      ["local", "calm", "Calm mode (less motion)", "Turns off floating petals, big animations and page-flower transitions on this device."],
      ["local", "sounds", "Game & app sounds", "Soft sound effects on this device."],
      ["local", "petals", "Falling petals", "The floating flowers in the background."],
      ["local", "names", "Names floating in the background", "Jason & Linet drifting softly behind the pages."]
    ];
    const paintSw = () => {
      U.$("#sw", root).innerHTML = rows.map(([kind, k, t, d]) => { const on = kind === "shared" ? P.shared.get(k) !== false : !!P.get(k); return `<label class="sw"><span><b>${U.esc(t)}</b><small>${U.esc(d)}</small></span><input type="checkbox" data-k="${k}" data-kind="${kind}" ${on ? "checked" : ""}><i></i></label>`; }).join("") + (LN.notify.can() ? (Notification.permission === "denied" ? `<p class="muted">Phone notifications are blocked in your browser settings.</p>` : Notification.permission === "granted" && !LN.notify.off() ? `<button class="btn small ghost" id="offn">🔕 Turn off phone/computer notifications</button>` : `<div class="row wrap"><button class="btn small ghost" id="askn">🔔 Allow phone/computer notifications</button>${Notification.permission === "default" && LN.notify.off() ? "" : `<button class="btn small ghost" id="offn">🚫 Don't allow</button>`}</div>`) : "");
      U.$$("#sw input", root).forEach((c) => (c.onchange = () => { c.dataset.kind === "shared" ? P.shared.set(c.dataset.k, c.checked) : P.set(c.dataset.k, c.checked); }));
      const an = U.$("#askn", root); if (an) an.onclick = async () => { LN.notify.setOff(false); await LN.notify.ask(); paintSw(); };
      const on2 = U.$("#offn", root); if (on2) on2.onclick = () => { LN.notify.setOff(true); U.toast("Notifications are off on this device"); paintSw(); };
    };
    paintSw();
    /* tools that live under "Us" */
    const ours = LN.tools.in("us");
    U.$("#ourtools", root).innerHTML = ours.map((t, i) => `<a class="tool" href="#us/${t.id}" style="--i:${i}"><span class="te">${t.icon}</span><b>${U.esc(t.name)}</b><small>${U.esc(t.desc)}</small></a>`).join("") || `<p class="muted">Nothing here yet.</p>`;
    U.$("#locknow", root).onclick = () => LN.lockNow();
    /* a safety copy of all your words (letters, answers, plans, settings). Photos and videos: use Memories → Everything → Download. */
    U.$("#bk", root).onclick = async () => {
      try {
        const out = { app: "our-garden", saved: new Date().toISOString(), settings: S };
        for (const t of ["answers", "letters", "albums", "events", "media", "items", "messages", "results"]) { try { out[t] = await db.list(t); } catch (e) { out[t] = []; } }
        try { out.capsules = (await LN.store.capsule.list()).map((c) => ({ ...c, note: c.is_open ? "" : "still locked: contents are not included" })); } catch (e) {}
        U.download(new Blob([JSON.stringify(out, null, 2)], { type: "application/json" }), `our-garden-backup-${U.dateKey()}.json`);
        U.toast("Backup saved 💗");
      } catch (e) { U.toast("Couldn't make a backup. Try again."); }
    };
    const chg = U.$("#chg", root);
    if (chg) chg.onclick = async () => {
      const old = await LN.ui.prompt("Enter your current code", { type: "password", inputmode: "numeric", max: 12, ok: "Next" });
      if (old === null) return;
      if ((await db.login(old)) !== "ok") return U.toast("That's not the current code");
      const nw = await LN.ui.prompt(`Choose a new ${LN.config.codeLength}-digit code`, { type: "password", inputmode: "numeric", max: 12, ok: "Change code" });
      if (!nw || !new RegExp(`^\\d{${LN.config.codeLength}}$`).test(nw)) return U.toast(`Needs exactly ${LN.config.codeLength} digits`);
      await db.setLocalCode(nw);
      U.toast("Code changed 🔐");
    };
  }
};
