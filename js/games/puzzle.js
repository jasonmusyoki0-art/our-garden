/* 🧩 Memory Match, Word Search, Sudoku, Heart Maze (play solo or take turns on one device) */
(function () {
  const LN = (window.LN = window.LN || {}); LN.games = LN.games || {};
  const shuf = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(RND() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let RND = Math.random;
  /* Race wrapper: online = you both get the SAME puzzle (shared seed) on your own devices; computer = race a bot (Easy/Medium/Hard) with random distractions. */
  const BOT = { pairs: { s: [95, 62, 40], m: [28, 21, 15] }, wordsearch: { s: [150, 100, 62] }, sudoku: { s: [620, 380, 210] }, maze: { s: [75, 48, 30] }, worddual: { s: [300, 240, 200], p: [110, 190, 290] }, trivia: { s: [70, 50, 34], p: [30, 40, 50] } };
  LN.race = (...a) => race(...a);
  async function race(key, box, env, build, levels, opts) {
    const U = env.U, cpu = !!(opts && opts.cpu), lvl = (opts && opts.level) || 2, me = cpu ? "a" : env.ctx.who, other = cpu ? "bot" : env.ctx.other, k = "race:" + key;
    const nameOf = (w) => (w === "bot" ? "🤖 Computer" : env.ctx.name(w)), jit = () => 0.88 + Math.random() * 0.3;
    const kvGet = cpu ? async () => null : (x) => env.db.kvGet(x), kvSet = cpu ? async () => {} : (x, v) => env.db.kvSet(x, v);
    const newRace = async (h) => { const st = { seed: (Date.now() % 1e9) + 1, h: h || 0, res: {} }; await kvSet(k, st).catch(() => {}); return st; };
    let st = await kvGet(k).catch(() => null); if (!st || !st.seed) st = await newRace(levels ? levels[0][1] : 0);
    let t0 = Date.now(), done = false, botTimer = null, botEvt = null; const clearBot = () => { clearTimeout(botTimer); clearTimeout(botEvt); };
    box.innerHTML = `<div class="card center racehd" id="rh"></div><div class="revbar" id="rv"></div><div id="rg"></div>`; const hd = U.$("#rh", box), g = U.$("#rg", box), rv = U.$("#rv", box);
    const fmt = (r) => (r ? (r.p != null ? `✅ ${r.p} pts` : `✅ ${r.s}s${r.m ? " · " + r.m + " moves" : ""}`) : "⏳ playing");
    const head = () => { const mine = st.res[me], her = st.res[other]; hd.innerHTML = `<b>${cpu ? "🤖 You vs the computer · " + ["Easy", "Medium", "Hard"][lvl - 1] : "💜🌸 Race: same puzzle, anywhere"}</b><div class="row wrap center"><span class="pchip ${mine ? "on" : ""}">${U.esc(cpu ? "You" : nameOf(me))}: ${fmt(mine)}</span><span class="pchip ${her ? "on" : ""}">${U.esc(nameOf(other))}: ${fmt(her)}</span></div>${mine && her ? `<p><b>${(mine.p != null ? mine.p === her.p : mine.s === her.s) ? "A tie! 💞" : (mine.p != null ? mine.p > her.p : mine.s < her.s) ? "You win! 🏆" : U.esc(nameOf(other)) + " wins 🏆"}</b></p>` : ""}<div class="row wrap center">${levels ? levels.map(([n, v]) => `<button class="btn small ghost" data-nr="${v}">New race: ${n}</button>`).join("") : `<button class="btn small ghost" data-nr="0">🔄 New race</button>`}</div>`;
      U.$$("[data-nr]", hd).forEach((b) => (b.onclick = async () => { st = await newRace(+b.dataset.nr); begin(); })); };
    const botPlan = () => { const B = BOT[key], scale = key === "sudoku" ? (st.h || 34) / 34 : 1; let secs = Math.round(B.s[lvl - 1] * jit() * scale); const fin = () => { st.res.bot = { s: secs, m: B.m ? Math.round(B.m[lvl - 1] * jit()) : 0 }; if (B.p) st.res.bot.p = Math.round(B.p[lvl - 1] * jit()); if (!done) { /* bot won */ } head(); }; const arm = () => { clearTimeout(botTimer); botTimer = setTimeout(fin, Math.max(500, secs * 1000 - (Date.now() - t0))); }; arm();
      if (Math.random() < 0.7) botEvt = setTimeout(() => { if (done || st.res.bot) return; const add = Math.round(secs * (0.12 + Math.random() * 0.12)); secs += add; arm(); const ev = ["🦋 The computer got distracted by a butterfly", "🍪 The computer stopped for a snack", "🌀 The computer got dizzy"][Math.floor(Math.random() * 3)]; rv.innerHTML = `<div class="revent">${ev}! +${add}s for you 🎉</div>`; setTimeout(() => (rv.innerHTML = ""), 5000); }, secs * 1000 * (0.3 + Math.random() * 0.35)); };
    const begin = () => { clearBot(); done = false; t0 = Date.now(); RND = U.rng(st.seed); head(); rv.innerHTML = ""; if (cpu) botPlan(); build(g, st, (m, pts) => { if (done) return; done = true; const r = { s: Math.round((Date.now() - t0) / 1000), m: m || 0 }; if (pts != null) r.p = pts; st.res[me] = r; if (!cpu) kvGet(k).then((cur) => { cur = cur && cur.seed === st.seed ? cur : st; cur.res[me] = r; st.res = cur.res; return kvSet(k, cur); }).catch(() => {}); head(); }); };
    if (!cpu) { const poll = setInterval(async () => { if (!box.isConnected) return clearInterval(poll); const cur = await kvGet(k).catch(() => null); if (!cur) return; if (cur.seed !== st.seed) { st = cur; begin(); U.toast("A new race started 🏁"); } else if (JSON.stringify(cur.res) !== JSON.stringify(st.res)) { st.res = Object.assign({}, cur.res, st.res[me] ? { [me]: st.res[me] } : {}); head(); } }, 4000); } else { const chk = setInterval(() => { if (!box.isConnected) { clearInterval(chk); clearBot(); } }, 2000); }
    begin();
  }
  const win = (k, xp, label) => { LN.fx.confetti(30); LN.kit.fx.win(); LN.xp.award(k, xp, { cap: 3, label }); };
  /* ---- Memory Match ---- */
  LN.games.pairs = { offlineOk: true, cat: "classic", icon: "🃏", name: "Match Race", desc: "Same card board for both of you. Who clears it faster?", vs: true,
    tut: [{ icon: "🃏", title: "Find pairs", text: "Flip two cards. If they match they stay. Clear the board in as few moves as you can." }],
    async run(rbox, env, opts) { return race("pairs", rbox, env, (box, st, fin) => { const U = env.U, E = ["🌷", "💜", "🌸", "🦋", "🍓", "⭐", "🐱", "🎁", "🌙", "🍰"];
      const go = () => { const d = shuf(E.concat(E)); let open = [], done = new Set(), moves = 0, lock = false;
        const paint = () => { box.innerHTML = `<div class="card center"><p>Moves: <b>${moves}</b></p><div class="mgrid">${d.map((e, i) => `<button class="mc ${open.includes(i) || done.has(i) ? "up" : ""}" data-i="${i}" aria-label="card">${open.includes(i) || done.has(i) ? e : "❔"}</button>`).join("")}</div>${done.size === d.length ? `<h3>Done in ${moves} moves! 🎉</h3>` : ""}</div>`;
          if (done.size === d.length) { win("pairs", 6, "Match Race"); fin(moves); return; }
          U.$$(".mc", box).forEach((b) => (b.onclick = () => { const i = +b.dataset.i; if (lock || open.includes(i) || done.has(i)) return; open.push(i); LN.kit.fx.pop(); if (open.length === 2) { moves++; if (d[open[0]] === d[open[1]]) { open.forEach((x) => done.add(x)); open = []; } else { lock = true; paint(); return void setTimeout(() => { open = []; lock = false; paint(); }, 800); } } paint(); })); };
        paint(); }; go(); }, null, opts); } };
  /* ---- Word Search ---- */
  LN.games.wordsearch = { offlineOk: true, cat: "classic", icon: "🔎", name: "Love Word Search", desc: "Same grid for both. Who finds them faster?", vs: true,
    tut: [{ icon: "🔎", title: "Find words", text: "Tap the first and last letter of a word (across, down or diagonal) to select it." }],
    async run(rbox, env, opts) { return race("wordsearch", rbox, env, (box, st, fin) => { const U = env.U, N = 10, WORDS = shuf(["LOVE", "KISS", "HEART", "HUG", "ROSE", "DATE", "SWEET", "FOREVER", "CUDDLE", "SMILE"]).slice(0, 6), D = [[0, 1], [1, 0], [1, 1], [0, -1], [-1, 0]];
      const g = Array.from({ length: N }, () => Array(N).fill("")); const placed = [];
      WORDS.forEach((w) => { for (let t = 0; t < 80; t++) { const [dr, dc] = D[Math.floor(RND() * D.length)], r = Math.floor(RND() * N), c = Math.floor(RND() * N), er = r + dr * (w.length - 1), ec = c + dc * (w.length - 1); if (er < 0 || er >= N || ec < 0 || ec >= N) continue; let ok = true; for (let i = 0; i < w.length; i++) { const x = g[r + dr * i][c + dc * i]; if (x && x !== w[i]) ok = false; } if (!ok) continue; for (let i = 0; i < w.length; i++) g[r + dr * i][c + dc * i] = w[i]; placed.push(w); return; } });
      const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!g[r][c]) g[r][c] = A[Math.floor(RND() * 26)];
      const found = new Set(), hit = new Set(); let first = null;
      const paint = () => { box.innerHTML = `<div class="card center"><div class="wsg" style="grid-template-columns:repeat(${N},1fr)">${g.map((row, r) => row.map((ch, c) => `<button class="wc ${hit.has(r + "," + c) ? "hit" : ""} ${first && first[0] === r && first[1] === c ? "sel" : ""}" data-r="${r}" data-c="${c}">${ch}</button>`).join("")).join("")}</div><p class="wl">${placed.map((w) => `<span class="${found.has(w) ? "fd" : ""}">${w}</span>`).join(" · ")}</p>${found.size === placed.length ? `<h3>All found! 🎉</h3>` : ""}</div>`;
        if (found.size === placed.length) { win("wordsearch", 8, "Word Search"); fin(0); return; }
        U.$$(".wc", box).forEach((b) => (b.onclick = () => { const r = +b.dataset.r, c = +b.dataset.c; if (!first) { first = [r, c]; return paint(); } const [r0, c0] = first; first = null; const dr = Math.sign(r - r0), dc = Math.sign(c - c0), len = Math.max(Math.abs(r - r0), Math.abs(c - c0)) + 1; if (!(r === r0 || c === c0 || Math.abs(r - r0) === Math.abs(c - c0))) return paint(); let s = "", cells = []; for (let i = 0; i < len; i++) { s += g[r0 + dr * i][c0 + dc * i]; cells.push((r0 + dr * i) + "," + (c0 + dc * i)); } const rev = [...s].reverse().join(""), w = placed.find((x) => x === s || x === rev); if (w && !found.has(w)) { found.add(w); cells.forEach((x) => hit.add(x)); LN.kit.fx.pop(); } paint(); })); }; paint(); }, null, opts); } };
  /* ---- Sudoku (4x4 easy / 9x9) ---- */
  LN.games.sudoku = { offlineOk: true, cat: "classic", icon: "🔢", name: "Sudoku", desc: "Same puzzle for both. Race from anywhere", vs: true,
    tut: [{ icon: "🔢", title: "Fill the grid", text: "Every row, column and box must contain each number once. Tap a square, then a number." }],
    async run(rbox, env, opts) { return race("sudoku", rbox, env, (box, st, fin) => { const U = env.U; const gen = (hole) => { const base = (r, c) => (3 * (r % 3) + Math.floor(r / 3) + c) % 9, rg = shuf([0, 1, 2]), rows = [].concat(...rg.map((a) => shuf([0, 1, 2]).map((b) => a * 3 + b))), cols = [].concat(...shuf([0, 1, 2]).map((a) => shuf([0, 1, 2]).map((b) => a * 3 + b))), num = shuf([1, 2, 3, 4, 5, 6, 7, 8, 9]); const sol = rows.map((r) => cols.map((c) => num[base(r, c)])); const p = sol.map((r) => r.slice()); shuf([...Array(81).keys()]).slice(0, hole).forEach((i) => (p[Math.floor(i / 9)][i % 9] = 0)); return { sol, p }; };
      const play = (h) => { const { sol, p } = gen(h), fixed = p.map((r) => r.map((v) => v !== 0)); let sel = null, check = false;
        const paint = () => { const done = p.every((r, i) => r.every((v, j) => v === sol[i][j])); box.innerHTML = `<div class="card center"><div class="sdg">${p.map((r, i) => r.map((v, j) => `<button class="sc ${fixed[i][j] ? "fx" : ""} ${sel && sel[0] === i && sel[1] === j ? "sel" : ""} ${check && v && v !== sol[i][j] ? "bad" : ""} ${j % 3 === 2 && j < 8 ? "rb" : ""} ${i % 3 === 2 && i < 8 ? "bb" : ""}" data-r="${i}" data-c="${j}">${v || ""}</button>`).join("")).join("")}</div><div class="chips">${[1, 2, 3, 4, 5, 6, 7, 8, 9, "⌫"].map((n) => `<button class="chip" data-n="${n}">${n}</button>`).join("")}</div><div class="row wrap center"><button class="btn ghost small" id="ck">Check mistakes</button></div>${done ? `<h3>Solved! 🎉</h3>` : ""}</div>`;
          if (done) { win("sudoku", h > 50 ? 14 : h > 40 ? 10 : 6, "Sudoku"); fin(0); return; }
          U.$$(".sc", box).forEach((b) => (b.onclick = () => { sel = [+b.dataset.r, +b.dataset.c]; paint(); })); U.$$("[data-n]", box).forEach((b) => (b.onclick = () => { if (!sel || fixed[sel[0]][sel[1]]) return; p[sel[0]][sel[1]] = b.dataset.n === "⌫" ? 0 : +b.dataset.n; check = false; paint(); })); U.$("#ck", box).onclick = () => { check = true; paint(); }; }; paint(); };
      play(st.h || 34); }, [["Easy", 34], ["Medium", 44], ["Hard", 52]], opts); } };
  /* ---- Heart Maze ---- */
  LN.games.maze = { offlineOk: true, cat: "action", icon: "🌀", name: "Heart Maze", desc: "Race through the same maze, from anywhere", vs: true,
    tut: [{ icon: "🌀", title: "Find the way", text: "Use the arrow buttons or your keyboard arrows to reach the heart." }],
    async run(rbox, env, opts) { return race("maze", rbox, env, (box, st, fin) => { const U = env.U, N = 11; const go = () => { const m = Array.from({ length: N }, () => Array(N).fill(1)); const st = [[1, 1]]; m[1][1] = 0; while (st.length) { const [r, c] = st[st.length - 1], nb = shuf([[0, 2], [2, 0], [0, -2], [-2, 0]]).filter(([a, b]) => r + a > 0 && r + a < N - 1 && c + b > 0 && c + b < N - 1 && m[r + a][c + b]); if (!nb.length) { st.pop(); continue; } const [a, b] = nb[0]; m[r + a / 2][c + b / 2] = 0; m[r + a][c + b] = 0; st.push([r + a, c + b]); }
        let pr = 1, pc = 1, moves = 0; const mv = (a, b) => { if (m[pr + a][pc + b]) return; pr += a; pc += b; moves++; paint(); };
        const key = (e) => { const k = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key]; if (k) { e.preventDefault(); if (!box.isConnected) return document.removeEventListener("keydown", key); mv(...k); } }; document.addEventListener("keydown", key);
        const paint = () => { const won = pr === N - 2 && pc === N - 2; box.innerHTML = `<div class="card center"><div class="mz" style="grid-template-columns:repeat(${N},1fr)">${m.map((row, r) => row.map((w, c) => `<i class="${w ? "w" : ""}">${r === pr && c === pc ? "💜" : r === N - 2 && c === N - 2 ? "💗" : ""}</i>`).join("")).join("")}</div>${won ? `<h3>Reached in ${moves} steps! 🎉</h3>` : `<div class="dpad"><button data-d="-1,0">▲</button><div><button data-d="0,-1">◀</button><button data-d="1,0">▼</button><button data-d="0,1">▶</button></div></div>`}</div>`;
          if (won) { document.removeEventListener("keydown", key); win("maze", 6, "Heart Maze"); fin(moves); return; } U.$$("[data-d]", box).forEach((b) => (b.onclick = () => mv(...b.dataset.d.split(",").map(Number)))); }; paint(); }; go(); }, null, opts); } };

  /* ---- Word Duel (Scrabble-style): same 8 tiles each round for both of you, best word score wins ---- */
  const VAL = { A: 1, E: 1, I: 1, O: 1, U: 1, L: 1, N: 1, S: 1, T: 1, R: 1, D: 2, G: 2, B: 3, C: 3, M: 3, P: 3, F: 4, H: 4, V: 4, W: 4, Y: 4, K: 5, J: 8, X: 8, Q: 10, Z: 10 };
  const BAG = "AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ";
  /* the dictionary lives in the site itself (js/vendor/words.txt, ~190k English words, 2-10 letters): works offline, no outside service */
  let DICT = null, DLOAD = null, DLIST = null;
  const loadDict = () => DLOAD || (DLOAD = fetch("js/vendor/words.txt", { cache: "force-cache" }).then((r) => { if (!r.ok) throw 0; return r.text(); }).then((t) => { DLIST = t.split("\n"); DICT = new Set(DLIST); return DICT; }).catch(() => { DLOAD = null; return null; }));
  const counts = (w) => { const c = {}; for (const ch of w) c[ch] = (c[ch] || 0) + 1; return c; };
  const WSC = (w) => [...w.toUpperCase()].reduce((a, c) => a + (VAL[c] || 0), 0) + (w.length >= 8 ? 35 : w.length === 7 ? 20 : w.length === 6 ? 10 : w.length === 5 ? 4 : 0);
  /* the best word hiding in a rack (shown at the end of each round) */
  const bestIn = (rack) => { if (!DLIST) return null; const rc = counts(rack.join("").toLowerCase()); let best = null, bs = 0; for (const w of DLIST) { if (w.length > rack.length || w.length < 3) continue; const wc = counts(w); let ok = true; for (const k in wc) if (!(rc[k] >= wc[k])) { ok = false; break; } if (ok) { const sc = WSC(w); if (sc > bs) { bs = sc; best = w; } } } return best ? { w: best, pts: bs } : null; };
  /* a rack = a real 6-7 letter word + a few random letters, so there is always something good to find */
  const makeRack = (rnd) => {
    let seed = "";
    if (DLIST) { for (let k = 0; k < 400 && !seed; k++) { const w = DLIST[Math.floor(rnd() * DLIST.length)]; if (w.length >= 6 && w.length <= 7 && !/[jqxz]/.test(w) && /[aeiou]/.test(w) && new Set(w).size >= w.length - 1) seed = w; } }
    const r = [...seed.toUpperCase()]; const want = 10;
    while (r.length < want) { const c = BAG[Math.floor(rnd() * BAG.length)]; if (c !== "Q" && c !== "J" && c !== "X" && c !== "Z" || rnd() < 0.15) r.push(c); }
    if (r.filter((c) => "AEIOU".includes(c)).length < 3) r[r.length - 1] = "AEIOU"[Math.floor(rnd() * 5)];
    for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
    return r;
  };
  LN.games.worddual = { offlineOk: true, cat: "classic", icon: "🔤", name: "Word Duel", desc: "Scrabble-style: 10 tiles, build as many real words as you can, 5 rounds, highest score wins", vs: true,
    tut: [{ icon: "🔤", title: "Build words", text: "Tap tiles to spell words (any real English word, 2+ letters). Each letter has points and long words earn bonuses. Make as many words as you like each round, then tap Next round. Same tiles for both of you, even on different phones." }],
    async run(rbox, env, opts) { return race("worddual", rbox, env, (box, st, fin) => { const U = env.U;
      box.innerHTML = `<div class="card center"><p class="muted">Opening the dictionary… 📖</p></div>`;
      loadDict().then((D) => { if (!box.isConnected) return;
      const racks = Array.from({ length: 5 }, () => makeRack(RND));
      let round = 0, total = 0, cur = [], msg = "", log = [], found = [], used = new Set(), ended = false;
      const paint = () => { if (round >= 5) { box.innerHTML = `<div class="card center"><h3>Your score: ${total} 🎉</h3><p class="muted">${U.esc(log.join(" · "))}</p></div>`; win("worddual", 8, "Word Duel"); fin(0, total); return; }
        const rack = racks[round]; const last = round === 4;
        if (ended) { const bw = bestIn(rack); box.innerHTML = `<div class="card center"><p class="eyebrow">Round ${round + 1} of 5 · ${total} pts</p><h3>Round done</h3><p>${found.length ? U.esc(found.join(" · ")) : "No words this round"}</p>${bw ? `<p class="muted">Best word hiding in these tiles: <b>${U.esc(bw.w.toUpperCase())}</b> (${bw.pts} pts)</p>` : ""}<button class="btn" id="wnx">${last ? "Finish" : "Next round ➜"}</button></div>`; U.$("#wnx", box).onclick = () => { round++; cur = []; msg = ""; found = []; ended = false; paint(); }; return; }
        const word = cur.map((i) => rack[i]).join("");
        box.innerHTML = `<div class="card center"><p class="eyebrow">Round ${round + 1} of 5 · ${total} pts</p><div class="wdword">${U.esc(word) || "&nbsp;"}</div><div class="wdrack">${rack.map((c, i) => `<button class="wt" data-i="${i}" ${cur.includes(i) ? "disabled" : ""}>${c}<sub>${VAL[c]}</sub></button>`).join("")}</div><p class="muted" role="status">${msg || (found.length ? "Found: " + U.esc(found.join(" · ")) : "Spell a word")}</p><div class="row wrap center"><button class="btn small ghost" id="wb">⌫</button><button class="btn small ghost" id="wsh">🔀</button><button class="btn small ghost" id="wsk">${found.length ? "Done ➜" : "Skip ➜"}</button><button class="btn" id="wok" ${cur.length < 2 ? "disabled" : ""}>Submit</button></div></div>`;
        U.$$(".wt", box).forEach((b) => (b.onclick = () => { cur.push(+b.dataset.i); msg = ""; paint(); })); U.$("#wb", box).onclick = () => { cur.pop(); paint(); };
        U.$("#wsh", box).onclick = () => { for (let i = rack.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rack[i], rack[j]] = [rack[j], rack[i]]; } cur = []; paint(); };
        U.$("#wsk", box).onclick = () => { log.push(found.length ? found.length + " words" : "–"); ended = true; cur = []; paint(); };
        U.$("#wok", box).onclick = () => { const w = word.toLowerCase();
          if (used.has(w)) { msg = `You already used “${word}”.`; cur = []; return paint(); }
          if (D && !D.has(w)) { msg = `“${word}” isn't in the dictionary. Try another!`; cur = []; return paint(); }
          const pts = WSC(w); total += pts; used.add(w); found.push(word + " +" + pts); LN.kit.fx.pop(); msg = `✨ ${word} +${pts}`; cur = []; paint(); }; };
      paint(); }); }, null, opts); } };
  /* ---- Who Is More Likely To? ---- */
  const WIML = ["Forget our anniversary", "Cry at a movie", "Fall asleep first", "Cook dinner tonight", "Get lost on a trip", "Say sorry first", "Plan the next date", "Spend too much on a gift", "Be late to a date", "Eat the last bite", "Start a silly fight", "Text back the fastest", "Win a board game", "Dance in public", "Remember the little details", "Adopt ten pets", "Say I love you first", "Steal the blanket", "Get jealous over nothing", "Be the first to cave on a silly argument"];
  LN.games.wiml = { offlineOk: true, cat: "couple", icon: "🙋", name: "Who Is More Likely To?", desc: "Both pick who fits each statement, then reveal", vs: true,
    tut: [{ icon: "🙋", title: "Pick one", text: "Five statements. For each, pick who is more likely. When you've both finished you see who agreed." }],
    async run(box, env, opts) { const U = env.U, cpu = !!(opts && opts.cpu), me = cpu ? "a" : env.ctx.who, ot = cpu ? "bot" : env.ctx.other, K = "wiml:state"; let st = null, mine = [], stop = false; let mem = null; const kvGet = cpu ? async () => mem : (k) => env.db.kvGet(k), kvSet = cpu ? async (k, v) => { mem = v; } : (k, v) => env.db.kvSet(k, v); const env2 = { db: { kvGet, kvSet }, ctx: { name: (w) => (w === "bot" ? "🤖 Computer" : cpu ? "You" : env.ctx.name(w)) } };
      const fresh = () => { const idx = []; while (idx.length < 5) { const i = Math.floor(Math.random() * WIML.length); if (!idx.includes(i)) idx.push(i); } return { id: Date.now(), q: idx, ans: cpu ? { bot: idx.map(() => (Math.random() < 0.5 ? "a" : "bot")) } : {} }; };
      const load = async () => { let s = await kvGet(K).catch(() => null); if (!s || !s.q) { s = fresh(); await kvSet(K, s).catch(() => {}); } if (!st || st.id !== s.id) mine = []; st = s; };
      const save = async () => { const cur = (await kvGet(K).catch(() => null)) || st; if (cur.id !== st.id) return; cur.ans = cur.ans || {}; cur.ans[me] = mine; st = cur; await kvSet(K, cur).catch(() => U.toast("Couldn't save")); };
      const nm = (w) => U.esc(env2.ctx.name(w));
      const paint = () => { const a = (st.ans || {}), my = a[me], her = a[ot];
        if (my && my.length === 5) { box.innerHTML = `<div class="card center">${her && her.length === 5 ? `<h3>Reveal 🎉</h3>${st.q.map((qi, i) => `<div class="totrow ${my[i] === her[i] ? "same" : ""}"><span>${nm(my[i])}</span><small>${WIML[qi]} ${my[i] === her[i] ? "💞" : "🙈"}</small><span>${nm(her[i])}</span></div>`).join("")}<p class="muted">You agreed on ${st.q.filter((_, i) => my[i] === her[i]).length} of 5</p><button class="btn" id="wn">🔄 New round</button>` : `<p>Waiting for ${nm(ot)} to finish… 🌷</p>`}</div>`; const n = U.$("#wn", box); if (n) { LN.fx.confetti(14); n.onclick = async () => { await kvSet(K, fresh()).catch(() => {}); await load(); paint(); }; } return; }
        const i = mine.length; box.innerHTML = `<div class="card center"><p class="eyebrow">Question ${i + 1} of 5</p><h3>Who is more likely to…<br>${WIML[st.q[i]]}?</h3><div class="row wrap center"><button class="btn" data-w="${me}">${nm(me)}</button><button class="btn ghost" data-w="${ot}">${nm(ot)}</button></div></div>`;
        U.$$("[data-w]", box).forEach((b) => (b.onclick = async () => { mine.push(b.dataset.w); if (mine.length === 5) { await save(); LN.xp.award("wiml", 4, { cap: 3, quiet: true }); } paint(); })); };
      await load(); paint(); const poll = setInterval(async () => { if (!box.isConnected || stop || cpu) return clearInterval(poll); if (mine.length === 5 || (st.ans || {})[me]) { const was = JSON.stringify(st); await load(); if (JSON.stringify(st) !== was) paint(); } }, 3000); } };
})();
