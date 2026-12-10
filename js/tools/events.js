/* 🎉 Special days: anniversary page, gift box, our year wrapped */
(function () {
  const LN = window.LN, U = LN.util, T = LN.tools, esc = U.esc, A = "future";
  const ann = () => (LN.gen.settings || {}).anniversary || "";
  T.register({ id: "anniversary", area: A, icon: "💍", name: "Anniversary Page", desc: "Our time together, milestones and next big day", group: "Special days", order: 1, render: async (root) => {
    const a = ann(); if (!a) { root.innerHTML = `<div class="card center"><p>Set your anniversary date in Settings → Make it ours first 💞</p></div>`; return; }
    const e = U.elapsed(a), now = new Date(), [y, m, d] = U.ymd(a); let nx = new Date(now.getFullYear(), m, d); if (nx < new Date(now.getFullYear(), now.getMonth(), now.getDate())) nx = new Date(now.getFullYear() + 1, m, d);
    const left = U.daysBetween(U.dateKey(now), U.dateKey(nx)), ms = [100, 365, 500, 1000, 1500, 2000, 3000].map((n) => ({ n, key: U.addDays(a, n) })), mem = await LN.store.list("memory").catch(() => []);
    root.innerHTML = `<div class="card center"><h2>💞 ${e.years}y ${e.months}m ${e.days}d</h2><p>${e.total} days together</p><p class="muted">${left === 0 ? "🎉 Happy anniversary today!" : left + " days until our next anniversary"}</p></div><div class="card"><h3>Milestone days</h3>${ms.map((x) => `<div class="row"><span>${x.n} days</span><b>${U.fmtDate ? U.fmtDate(x.key) : x.key}</b><span>${x.key <= U.dateKey(now) ? "✅" : "⏳"}</span></div>`).join("")}</div>`;
    if (left === 0) LN.fx.confetti();
  } });
  const GIFTS = ["A forehead kiss coupon 💋", "You pick the movie tonight 🎬", "One long hug, no timer 🤗", "I write you a tiny poem ✍️", "Breakfast in bed, my treat 🥞", "A slow dance in the kitchen 💃", "Ask me anything, honest answer 💭", "A 10 minute massage 💆"];
  T.register({ id: "giftbox", area: A, icon: "🎁", name: "Gift Box", desc: "Leave surprises the other can open once a day", group: "Special days", order: 2, render: async (root) => {
    const draw = async () => { const gs = await LN.store.list("gift", { fresh: true }), me = LN.ctx.who, mine = gs.filter((g) => g.author === me), forMe = gs.filter((g) => g.author !== me && !g.opened);
      root.innerHTML = `<div class="card center"><div class="bigemoji">🎁</div><p>${forMe.length ? `${forMe.length} gift${forMe.length > 1 ? "s" : ""} waiting for you!` : "No gifts waiting right now"}</p><button class="btn" id="op" ${forMe.length ? "" : "disabled"}>Open one</button></div><form class="card lform" id="gf"><label class="field">Hide a gift for them<input name="t" maxlength="120" placeholder="${esc(GIFTS[Math.floor(Math.random() * GIFTS.length)])}"></label><button class="btn">Wrap it 🎀</button></form><small class="muted">You have wrapped ${mine.length} gifts so far.</small>`;
      U.$("#gf", root).onsubmit = async (e) => { e.preventDefault(); const t = new FormData(e.target).get("t").trim(); if (!t) return; await LN.store.add("gift", { t, opened: false }); LN.xp.award("gift", 3, { cap: 3, quiet: true }); U.toast("Wrapped 🎀"); draw(); };
      U.$("#op", root).onclick = async () => { const g = forMe[Math.floor(Math.random() * forMe.length)]; await LN.store.update(g.id, { opened: true }); LN.fx.confetti(); await LN.ui.modal({ icon: "🎁", title: "From " + LN.ctx.name(g.author), text: g.t, buttons: [{ label: "Aww 💗", value: true, kind: "primary" }] }); draw(); }; }; draw();
  } });
  T.register({ id: "wrapped", area: A, icon: "📊", name: "Our Year Wrapped", desc: "Your year in numbers", group: "Special days", order: 3, render: async (root) => {
    const yr = new Date().getFullYear(), inY = (r) => new Date(r.created_at || 0).getFullYear() === yr, cnt = async (c) => (await LN.store.list(c).catch(() => [])).filter(inY).length;
    const rows = [["📸", "memories", await cnt("memory")], ["🎁", "gifts wrapped", await cnt("gift")], ["💧", "flowers watered", await cnt("water")], ["🎯", "predictions", await cnt("prediction")], ["🌈", "mood check-ins", await cnt("mood")], ["⭐", "total XP", await LN.xp.total()]];
    root.innerHTML = `<div class="card center"><h2>Our ${yr}</h2><div class="dwmap">${rows.map(([e, l, n]) => `<div class="card center"><div class="bigemoji">${e}</div><h3>${n}</h3><small>${l}</small></div>`).join("")}</div></div>`;
  } });
})();
