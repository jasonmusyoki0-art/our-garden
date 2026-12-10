/* ⚡ Quick games: Memory Sequence (Simon), Reaction Speed, Mystery Box */
(function () {
  const LN = (window.LN = window.LN || {}); LN.games = LN.games || {};
  const best = async (env, k, v, low) => { const key = k + ":" + env.ctx.who; const old = await env.db.kvGet(key).catch(() => null); if (old === null || old === undefined || (low ? v < old : v > old)) { await env.db.kvSet(key, v).catch(() => {}); return true; } return false; };
  const getBest = (env, k, who) => env.db.kvGet(k + ":" + who).catch(() => null);
  LN.games.simon = { offlineOk: true, cat: "action", icon: "🎹", name: "Memory Sequence", desc: "Repeat the growing pattern", vs: false,
    tut: [{ icon: "🎹", title: "Watch, then repeat", text: "The flowers light up in order. Repeat it. Each round adds one more!" }],
    async run(box, env) {
      const U = env.U, F = ["🌸", "🌻", "🌷", "🌼"], T = [330, 392, 440, 523]; let seq = [], pos = 0, busy = true, dead = false;
      const hi = LN.kit.fx.tone; const flash = (i) => { const b = U.$(`[data-i="${i}"]`, box); if (!b) return; b.classList.add("lit"); hi([[T[i], 0.25]], { vol: 0.15 }); setTimeout(() => b.classList.remove("lit"), 280); };
      const play = async () => { busy = true; U.$("#sm", box).textContent = "Watch…"; for (const s of seq) { await new Promise((r) => setTimeout(r, 520)); if (!box.isConnected) return; flash(s); } busy = false; pos = 0; U.$("#sm", box).textContent = "Your turn!"; };
      const add = () => { seq.push(Math.floor(Math.random() * 4)); play(); };
      const bestN = (await getBest(env, "simon", env.ctx.who)) || 0, oth = await getBest(env, "simon", env.ctx.other);
      box.innerHTML = `<div class="card center"><p class="muted">Best: ${bestN}${oth ? ` · ${U.esc(env.ctx.name(env.ctx.other))}: ${oth}` : ""}</p><p class="bignum" id="sc">0</p><div class="simon">${F.map((f, i) => `<button class="sbtn s${i}" data-i="${i}" aria-label="${f}">${f}</button>`).join("")}</div><p class="dtext" id="sm">Get ready…</p></div>`;
      U.$$(".sbtn", box).forEach((b) => (b.onclick = async () => { if (busy || dead) return; const i = +b.dataset.i; flash(i); if (i !== seq[pos]) { dead = true; LN.kit.fx.lose(); const sc = seq.length - 1; U.$("#sm", box).innerHTML = `Oops! You reached ${sc}. <button class="btn small" id="sa">Again</button>`; if (sc > 0) { LN.xp.award("simon", Math.min(12, sc * 2), { cap: 5, label: "Sequence" }); if (await best(env, "simon", sc)) LN.fx.confetti(16); } U.$("#sa", box).onclick = () => env.reopen ? env.reopen() : LN.games.simon.run(box, env); return; } if (++pos === seq.length) { U.$("#sc", box).textContent = seq.length; busy = true; setTimeout(add, 700); } }));
      setTimeout(add, 700);
    } };
  LN.games.reaction = { offlineOk: true, cat: "action", icon: "⚡", name: "Reaction Speed", desc: "Tap the instant it turns green", vs: false,
    tut: [{ icon: "⚡", title: "Be quick, not early", text: "Wait for the pad to turn green, then tap. Tap too early and you restart." }],
    async run(box, env) {
      const U = env.U; let state = "idle", t0 = 0, tm; const b = await getBest(env, "react", env.ctx.who), o = await getBest(env, "react", env.ctx.other);
      box.innerHTML = `<div class="card center"><p class="muted">Best: ${b ? b + " ms" : "—"}${o ? ` · ${U.esc(env.ctx.name(env.ctx.other))}: ${o} ms` : ""}</p><button class="rpad" id="rp">Tap to start</button></div>`;
      const pad = U.$("#rp", box);
      pad.onclick = async () => { if (state === "idle") { state = "wait"; pad.className = "rpad wait"; pad.textContent = "Wait for green…"; tm = setTimeout(() => { if (!box.isConnected) return; state = "go"; pad.className = "rpad go"; pad.textContent = "TAP!"; t0 = performance.now(); }, 1200 + Math.random() * 2800); } else if (state === "wait") { clearTimeout(tm); state = "idle"; pad.className = "rpad"; pad.textContent = "Too early! Tap to retry"; LN.kit.fx.lose(); } else if (state === "go") { const ms = Math.round(performance.now() - t0); state = "idle"; pad.className = "rpad"; pad.textContent = `${ms} ms · tap to go again`; LN.kit.fx.win(); LN.xp.award("react", 3, { cap: 5, quiet: true }); if (await best(env, "react", ms, true)) { LN.fx.confetti(14); U.toast("New personal best! ⚡"); } } };
    } };
  const BOX = ["💌 Write one sweet sentence to your person right now", "🎁 You found 20 bonus XP!", "🕺 Dance for 15 seconds", "😘 Send a kiss emoji with a secret message", "🍫 Reward: share a treat today", "🪙 You found 10 coins!", "📸 Take a silly selfie together", "🌟 You earned a badge: Curious Hearts"];
  LN.games.mystery = { offlineOk: true, cat: "action", icon: "🎁", name: "Mystery Box", desc: "Open a box, see what's inside", vs: false,
    tut: [{ icon: "🎁", title: "One box a day", text: "Open it for a challenge, a message or a bonus prize." }],
    async run(box, env) {
      const U = env.U, k = "mbox:" + U.dateKey() + ":" + env.ctx.who, got = await env.db.kvGet(k).catch(() => null);
      box.innerHTML = `<div class="card center"><div class="dstage ${got ? "" : "bounce"}" id="mb">${got ? "📭" : "🎁"}</div><p class="dtext" id="mt">${got ? U.esc(got) : "Today's box is waiting…"}</p><button class="btn big" id="mo">${got ? "Open another box 🎁" : "Open it"}</button></div>`;
      const bt = U.$("#mo", box); if (bt) bt.onclick = async () => { const p = BOX[Math.floor(Math.random() * BOX.length)]; U.$("#mb", box).classList.add("shake"); setTimeout(async () => { U.$("#mb", box).classList.remove("shake"); U.$("#mb", box).textContent = "✨"; U.$("#mt", box).textContent = p; bt.textContent = "Open another box 🎁"; LN.fx.confetti(20); LN.kit.fx.win(); await env.db.kvSet(k, p).catch(() => {}); LN.xp.award("mbox", /XP/.test(p) ? 20 : /coins/.test(p) ? 10 : 4, { key: k, label: "Mystery box" }); }, 800); };
    } };
})();
