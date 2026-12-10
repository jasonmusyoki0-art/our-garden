/* 🌷 Hangman, the flower way: every wrong letter wilts a petal. One of you picks the secret word, or draw one from a pack. */
(function () {
  const LN = (window.LN = window.LN || {}); LN.games = LN.games || {};
  const PACKS = { love: ["KISS", "HEART", "ROMANCE", "FOREVER", "CUDDLE", "SOULMATE", "SWEETHEART", "VALENTINE", "BLOSSOM", "TOGETHER", "ADORE", "DEVOTION"], travel: ["PASSPORT", "SUNSET", "ISLAND", "ADVENTURE", "AIRPLANE", "LANTERN", "MOUNTAIN", "COMPASS", "BEACH", "JOURNEY"], food: ["PANCAKES", "CHOCOLATE", "STRAWBERRY", "SPAGHETTI", "CHEESECAKE", "AVOCADO", "DUMPLING", "MILKSHAKE", "CROISSANT"], nature: ["BUTTERFLY", "RAINBOW", "SUNFLOWER", "WATERFALL", "FIREFLY", "LAVENDER", "MEADOW", "DANDELION"] };
  LN.games.hangman = { offlineOk: true, cat: "classic", icon: "🌷", name: "Flower Hangman", desc: "Guess the word before the petals fall", vs: false,
    tut: [{ icon: "🔤", title: "Guess the word", text: "Tap letters. A wrong letter makes a petal fall. Lose all 7 and the flower wilts." }],
    async run(box, env) {
      const U = env.U; let word = "", got = new Set(), wrong = 0, over = false;
      const start = (w) => { word = w; got = new Set(); wrong = 0; over = false; paint(); };
      const menu = () => { box.innerHTML = `<div class="card center"><h3>Pick a pack</h3><div class="chips">${Object.keys(PACKS).map((k) => `<button class="chip" data-p="${k}">${k}</button>`).join("")}</div><p class="muted">or set a secret word for ${U.esc(env.ctx.name(env.ctx.other))} to guess on their phone:</p><div class="row"><input id="hw" maxlength="14" placeholder="secret word"><button class="btn small" id="hs">Set it</button></div></div>`;
        U.$$(".chip", box).forEach((c) => (c.onclick = () => { const l = PACKS[c.dataset.p]; start(l[Math.floor(Math.random() * l.length)]); }));
        U.$("#hs", box).onclick = async () => { const w = U.$("#hw", box).value.toUpperCase().replace(/[^A-Z]/g, ""); if (w.length < 3) return U.toast("At least 3 letters"); await env.db.kvSet("hangman:" + env.ctx.other, { w, from: env.ctx.who }); U.toast("Sent! They'll see it in Flower Hangman 💌"); };
        env.db.kvGet("hangman:" + env.ctx.who).then((v) => { if (v && v.w && box.isConnected) { const b = document.createElement("button"); b.className = "btn"; b.textContent = `Play ${env.ctx.name(v.from)}'s secret word 💌`; b.onclick = async () => { await env.db.kvSet("hangman:" + env.ctx.who, null); start(v.w); }; U.$(".card", box).appendChild(b); } }).catch(() => {}); };
      const paint = () => { const won = [...word].every((c) => got.has(c)); over = won || wrong >= 7;
        const petals = Array.from({ length: 7 }, (_, i) => `<ellipse cx="60" cy="30" rx="12" ry="26" fill="#ff9ec4" transform="rotate(${i * 51.4} 60 60)" style="opacity:${i < 7 - wrong ? 1 : 0};transition:opacity .5s"/>`).join("");
        box.innerHTML = `<div class="card center"><svg viewBox="0 0 120 120" width="150" class="hangflower"><g class="${wrong >= 7 ? "wilt" : ""}">${petals}<circle cx="60" cy="60" r="11" fill="#ffd54f"/></g></svg><p class="hangw">${[...word].map((c) => (got.has(c) || over ? c : "_")).join(" ")}</p>${over ? `<p class="bignum">${won ? "You did it! 🌸" : "It was " + word}</p><button class="btn" id="hn">Play again</button>` : `<div class="kb">${"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((l) => `<button class="key" data-l="${l}" ${got.has(l) || (!word.includes(l) && false) ? "disabled" : ""}>${l}</button>`).join("")}</div>`}</div>`;
        if (over) { U.$("#hn", box).onclick = menu; if (won) { LN.fx.confetti(24); LN.kit.fx.win(); LN.xp.award("hangman", 8, { cap: 4, label: "Hangman" }); } else LN.kit.fx.lose(); return; }
        U.$$(".key", box).forEach((k) => (k.onclick = () => { const l = k.dataset.l; got.add(l); if (!word.includes(l)) { wrong++; LN.kit.fx.lose(); } else LN.kit.fx.pop(); paint(); })); };
      menu();
    } };
})();
