/* 🌍 Our World: XP & levels, reward shop, badges, fortune cookie, vending machine, collectible hearts, daily challenges */
(function () {
  const LN = window.LN, U = LN.util, T = LN.tools, X = LN.xp, esc = U.esc, A = "world";
  /* ----- shop catalogue (edit prices here) ----- */
  [["theme-midnight", "theme", "Midnight Love theme", "🌙", 120, "Deep plum night colours"], ["theme-dream", "theme", "Dreamy theme", "☁️", 120, "Soft pastel clouds"], ["theme-scrapbook", "theme", "Scrapbook theme", "📒", 150, "Warm paper tones"],
    ["garden-fountain", "garden", "Garden fountain", "⛲", 80, "A fountain for the garden"], ["garden-bench", "garden", "Little bench", "🪑", 40, "Sit and watch the flowers"], ["garden-butterflies", "garden", "Butterflies", "🦋", 60, "They float around"],
    ["pet-hat", "pet", "Tiny hat", "🎩", 50, "For the pet"], ["pet-bow", "pet", "Bow", "🎀", 40, "Sweet bow"], ["avatar-crown", "avatar", "Crown", "👑", 90, "For the royals"], ["avatar-glasses", "avatar", "Cool glasses", "🕶️", 50, "Looking good"],
    ["room-sofa", "room", "Cosy sofa", "🛋️", 70, "For the room"], ["room-plant", "room", "House plant", "🪴", 30, "Greenery"], ["island-cafe", "island", "Island café", "☕", 100, "A café on our island"], ["letter-secret", "letter", "A secret letter", "💌", 60, "Unlocks a long sweet letter"]]
    .forEach(([id, cat, name, icon, cost, desc]) => LN.shop.register({ id, cat, name, icon, cost, desc }));
  const BADGES = { "first-win": ["🏆", "First win", "Win a game together"], "xp-100": ["⭐", "Rising stars", "Reach 100 XP"], "xp-500": ["🌟", "Shining", "Reach 500 XP"], "shopper": ["🛍️", "Treat yourself", "Buy something in the shop"], "capsule": ["⏳", "Time travellers", "Seal a time capsule"], "bucket": ["🪣", "Dreamers", "Tick a bucket-list item"], "hug": ["🤗", "Huggers", "Send a hug"], "coupon": ["🎟️", "Coupon couple", "Redeem a love coupon"], "chat": ["💬", "Chatterboxes", "Send 50 messages"], "streak": ["🔥", "On fire", "Be active 7 days in a row"] };
  Object.keys(BADGES).forEach((id) => (X.catalog[id] = { icon: BADGES[id][0], name: BADGES[id][1], desc: BADGES[id][2] }));
  const checkBadges = async () => {
    try {
      const xp = await X.total(); if (xp >= 100) X.badge("xp-100"); if (xp >= 500) X.badge("xp-500");
      const [sp, cap, bu, hug, cou] = await Promise.all(["spend", "xp"].slice(0, 1).concat([]).map((c) => LN.store.list(c)).concat([LN.store.capsule.list().catch(() => []), LN.store.list("bucket"), LN.store.list("hug"), LN.store.list("coupon")]));
      if (sp.length) X.badge("shopper"); if (cap.length) X.badge("capsule"); if (bu.some((b) => b.done)) X.badge("bucket"); if (hug.length) X.badge("hug"); if (cou.some((c) => c.used)) X.badge("coupon");
      const days = new Set((await X.history(400)).map((r) => r.day)); let s = 0, d = U.dateKey(); while (days.has(d)) { s++; d = U.addDays(d, -1); } if (s >= 7) X.badge("streak");
    } catch (e) {}
  };
  X.on(() => checkBadges());
  /* ----- progress strip at the top of the Arcade and Our World ----- */
  const strip = async (el) => { const t = await X.total(), l = X.levelFor(t), c = await X.coins(); el.innerHTML = `<a class="xpstrip" href="#world/xp"><span class="xpl">${l.icon} <b>${esc(l.name)}</b></span><span class="xpbar"><i style="width:${l.pct}%"></i></span><span class="xpn">${t} XP · 🪙 ${c}</span></a>`; };
  T.header("world", strip); T.header("play", strip);
  T.register({ id: "xp", area: A, icon: "⭐", name: "XP & Levels", desc: "Our shared level and history", group: "Progress", order: 1, render: async (root) => {
    const t = await X.total(), l = X.levelFor(t), a = await X.by("a"), b = await X.by("b"), h = await X.history(30);
    root.innerHTML = `<div class="card center"><div class="bignum">${l.icon} ${esc(l.name)}</div><p class="muted">${t} XP together ${l.next ? `· ${l.toNext} to ${esc(l.next.name)}` : "· max level!"}</p><div class="xpbar big"><i style="width:${l.pct}%"></i></div><div class="grid2"><p><b style="color:var(--him)">${esc(LN.ctx.name("a"))}</b><br>${a} XP</p><p><b style="color:var(--her)">${esc(LN.ctx.name("b"))}</b><br>${b} XP</p></div></div>
      <div class="card"><p class="eyebrow">Levels</p>${X.LEVELS.map((v) => `<p class="${t >= v.at ? "" : "muted"}">${v.icon} ${esc(v.name)} <small>(${v.at} XP)</small></p>`).join("")}</div>
      <div class="card"><p class="eyebrow">Recent</p>${h.map((r) => `<p class="feedrow">+${r.pts} <b>${esc(LN.ctx.name(r.author))}</b> ${esc(r.why.replace(/^game:/, "played "))}</p>`).join("") || `<p class="muted">Play, write and plan to earn XP 🌸</p>`}</div>`;
  } });
  T.register({ id: "shop", area: A, icon: "🛍️", name: "Reward Shop", desc: "Spend coins on treats", group: "Progress", order: 2, render: async (root) => {
    const draw = async () => { const coins = await X.coins(); const own = await Promise.all(LN.shop.items.map((i) => X.owns(i.id)));
      root.innerHTML = `<div class="card center"><p class="bignum">🪙 ${coins}</p><small class="muted">1 XP earned = 1 coin</small></div><div class="cgrid">${LN.shop.items.map((i, k) => `<div class="card center"><div class="cpe" style="font-size:2.2rem">${i.icon}</div><b>${esc(i.name)}</b><small class="muted">${esc(i.desc)}</small>${own[k] ? `<p>✅ Owned</p>` : `<button class="btn small buy" data-id="${i.id}" ${coins < i.cost ? "disabled" : ""}>🪙 ${i.cost}</button>`}</div>`).join("")}</div>`;
      U.$$(".buy", root).forEach((b) => (b.onclick = async () => { const i = LN.shop.find(b.dataset.id); if (await U.confirm(`Buy ${i.name} for ${i.cost} coins?`, { ok: "Buy", cancel: "Not now" })) { if (await LN.shop.buy(i.id)) { LN.fx.confetti(22); U.toast("Bought " + i.name + " 🛍️"); draw(); } } })); }; draw();
  } });
  T.register({ id: "badges", area: A, icon: "🏅", name: "Achievement Badges", desc: "Little trophies for us", group: "Progress", order: 3, render: async (root) => {
    await checkBadges(); const got = new Set((await X.badges()).map((b) => b.badge));
    root.innerHTML = `<div class="cgrid">${Object.keys(X.catalog).map((id) => { const m = X.catalog[id], on = got.has(id); return `<div class="card center ${on ? "" : "locked"}"><div class="cpe" style="font-size:2.4rem;${on ? "" : "filter:grayscale(1);opacity:.4"}">${m.icon}</div><b>${esc(m.name)}</b><small class="muted">${esc(m.desc)}</small></div>`; }).join("")}</div>`;
  } });
  const COOKIES = ["A surprise hug is in your near future.", "Someone is thinking about you right now. (It's me.)", "Today, say yes to the small adventure.", "Your next laugh will be shared.", "Cook something together, love is the secret ingredient.", "A message you've been waiting for is on its way.", "You two are exactly where you're meant to be.", "Do the thing you've been postponing, with them by your side.", "A dance in the kitchen will fix everything today."];
  T.register({ id: "fortune", area: A, icon: "🥠", name: "Fortune Cookie", desc: "One cookie a day", group: "Treats", order: 1, render: async (root) => {
    const k = U.dateKey(), done = await LN.store.kv("cookie:" + k + ":" + LN.ctx.who, null);
    root.innerHTML = `<div class="card center"><div class="dstage" id="fk">🥠</div><p class="dtext" id="ft">${done ? esc(done) : "Crack today's cookie ✨"}</p>${done ? "" : `<button class="btn big" id="fb">Crack it</button>`}</div>`;
    const fb = U.$("#fb", root); if (fb) fb.onclick = async () => { const f = COOKIES[Math.floor(Math.random() * COOKIES.length)]; U.$("#fk", root).classList.add("shake"); setTimeout(async () => { U.$("#fk", root).classList.remove("shake"); U.$("#fk", root).textContent = "✨"; const t = U.$("#ft", root); t.textContent = f; t.classList.add("pop"); fb.remove(); await LN.store.kvSet("cookie:" + k + ":" + LN.ctx.who, f); X.award("cookie", 3, { key: "cookie:" + k + ":" + LN.ctx.who, quiet: true }); }, 700); };
  } });
  const PRIZES = ["💌 'You're my favourite person.'", "🎟️ A coupon: one free cuddle", "😂 Joke: Why did the heart go to school? To get a little more class-ic love.", "🌷 Compliment: you're a wonder", "🔮 Prediction: a good surprise is coming", "🍫 Reward: eat something sweet together"];
  T.register({ id: "vending", area: A, icon: "🎰", name: "Love Vending Machine", desc: "5 coins → a surprise", group: "Treats", order: 2, render: async (root) => {
    const coins = await X.coins(); root.innerHTML = `<div class="card center"><div class="dstage" id="vm">🎰</div><p class="bignum">🪙 ${coins}</p><p class="dtext" id="vt">Insert 5 coins for a surprise</p><button class="btn big" id="vb" ${coins < 5 ? "disabled" : ""}>Insert 🪙 5</button></div>`;
    U.$("#vb", root).onclick = async () => { if (!(await X.spend("vending", 5))) return U.toast("Not enough coins"); const vm = U.$("#vm", root); vm.classList.add("shake"); setTimeout(() => { vm.classList.remove("shake"); U.$("#vt", root).textContent = PRIZES[Math.floor(Math.random() * PRIZES.length)]; LN.fx.confetti(12); T.go(A, "vending"); }, 900); };
  } });
  const HEARTS = ["❤️", "🧡", "💛", "💚", "💙", "💜", "🤍", "🩷", "🩵", "💗", "💖", "💝", "💘", "💞", "💓", "🤎", "🖤", "❤️‍🔥"];
  T.register({ id: "hearts", area: A, icon: "💝", name: "Collectible Hearts", desc: "A heart for every 40 XP", group: "Treats", order: 3, render: async (root) => { const n = Math.floor((await X.total()) / 40); root.innerHTML = `<p class="muted center">${Math.min(n, HEARTS.length)} of ${HEARTS.length} collected</p><div class="cgrid hearts">${HEARTS.map((h, i) => `<div class="card center" style="font-size:2.6rem;${i < n ? "" : "filter:grayscale(1);opacity:.3"}">${h}</div>`).join("")}</div>`; } });
  const DAILY = ["Send a sweet message", "Play one game together", "Add something to the bucket list", "Pull a note from the Love Jar", "Leave a note on the Wall", "Check in your mood", "Do a Date Challenge card"];
  T.register({ id: "daily", area: A, icon: "📅", name: "Daily Challenges", desc: "Three little tasks a day", group: "Progress", order: 4, render: async (root) => {
    const k = U.dateKey(), r = U.rng(U.hash(k)), picks = U.shuffle(r, DAILY.slice()).slice(0, 3); const done = await LN.store.kv("daily:" + k + ":" + LN.ctx.who, []);
    const draw = (d) => { root.innerHTML = `<div class="stack">${picks.map((p, i) => `<label class="card litem"><button class="lck" data-i="${i}">${d.includes(i) ? "✅" : "⭕"}</button><div class="lbody"><b>${esc(p)}</b><small class="muted">+8 XP</small></div></label>`).join("")}</div>`; U.$$(".lck", root).forEach((b) => (b.onclick = async () => { const i = +b.dataset.i; if (d.includes(i)) return; d.push(i); await LN.store.kvSet("daily:" + k + ":" + LN.ctx.who, d); X.award("daily", 8, { key: "daily:" + k + ":" + LN.ctx.who + ":" + i, label: "Challenge" }); draw(d); })); }; draw(done);
  } });
})();
