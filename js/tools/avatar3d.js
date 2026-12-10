/* 🧍 3D Characters: low-poly Jason & Linet you can spin, dress up and save. Uses three.js (loaded only when this page opens). */
(function () {
  const LN = window.LN, U = LN.util, T = LN.tools, esc = U.esc;
  const DEF = { a: { skinC: "#f5c9a0", hairC: "#3b2417", topC: "#8d6bd6", botC: "#2f3a5a", shoeC: "#ffffff", hair: "short", top: "hoodie", bot: "pants", acc: "none" }, b: { skinC: "#ffe0c8", hairC: "#5a3420", topC: "#ff9ec4", botC: "#ffffff", shoeC: "#ff6fb5", hair: "long", top: "dress", bot: "skirt", acc: "bow" } };
  const OPT = { hair: [["short", "Short"], ["long", "Long"], ["bun", "Bun"], ["pigtails", "Pigtails"], ["curly", "Curly"], ["bald", "None"]], top: [["tee", "T-shirt"], ["hoodie", "Hoodie"], ["dress", "Dress"]], bot: [["pants", "Pants"], ["shorts", "Shorts"], ["skirt", "Skirt"]], acc: [["none", "None"], ["glasses", "👓 Glasses"], ["crown", "👑 Crown"], ["bow", "🎀 Bow"], ["beanie", "🧢 Beanie"], ["flower", "🌸 Flower"]] };
  const loadThree = () => new Promise((res, rej) => { if (window.THREE) return res(); const s = document.createElement("script"); s.src = "js/vendor/three.min.js"; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  const webgl = () => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } };
  const build = (o) => { const R = window.THREE, G = new R.Group(), M = (c) => new R.MeshLambertMaterial({ color: c }), add = (g, m, x, y, z, p) => { const me = new R.Mesh(g, m); me.position.set(x, y, z); (p || G).add(me); return me; };
    const sk = M(o.skinC), hr = M(o.hairC), tp = M(o.topC), bt = M(o.botC), sh = M(o.shoeC), dk = M("#2a1a24"), S = (r, w = 24, h = 16) => new R.SphereGeometry(r, w, h), C = (a, b, h, s = 20) => new R.CylinderGeometry(a, b, h, s);
    /* legs + shoes */
    const legLen = o.bot === "shorts" || o.bot === "skirt" ? 0.34 : 0.62; [-0.2, 0.2].forEach((x) => { add(C(0.13, 0.12, 0.62, 14), sk, x, 0.4, 0); if (o.bot === "pants") add(C(0.17, 0.16, 0.62, 14), bt, x, 0.4, 0); if (o.bot === "shorts") add(C(0.18, 0.18, 0.34, 14), bt, x, 0.62, 0); add(S(0.19, 14, 10), sh, x, 0.1, 0.06).scale.set(1, .65, 1.35); });
    /* body */
    if (o.top === "dress") { add(new R.ConeGeometry(0.72, 1.25, 28, 1, true), tp, 0, 0.75, 0).material.side = R.DoubleSide; add(C(0.44, 0.5, 0.5, 24), tp, 0, 1.2, 0); }
    else { if (o.bot === "skirt") add(new R.ConeGeometry(0.58, 0.5, 24, 1, true), bt, 0, 0.72, 0).material.side = R.DoubleSide; add(C(0.42, 0.5, o.top === "hoodie" ? 0.95 : 0.85, 24), tp, 0, 1.1, 0); if (o.top === "hoodie") { const h = add(new R.TorusGeometry(0.34, 0.1, 10, 24), tp, 0, 1.56, -0.12); h.rotation.x = 1.2; add(C(0.2, 0.2, 0.02, 12), M("#00000022"), 0, 0.95, 0.5).visible = false; } }
    /* arms (pivot at shoulder so they can wave) */
    const arms = [-1, 1].map((s) => { const g = new R.Group(); g.position.set(s * 0.56, 1.46, 0); G.add(g); add(C(0.13, 0.12, 0.62, 14), o.top === "dress" || o.top === "tee" ? sk : tp, 0, -0.3, 0, g); if (o.top === "tee" || o.top === "dress") add(C(0.15, 0.14, 0.22, 14), tp, 0, -0.08, 0, g); add(S(0.13, 12, 10), sk, 0, -0.64, 0, g); g.rotation.z = s * 0.12; return g; });
    /* head + face */
    add(C(0.1, 0.12, 0.14, 12), sk, 0, 1.64, 0); const head = new R.Group(); head.position.set(0, 2.18, 0); G.add(head); add(S(0.66, 32, 24), sk, 0, 0, 0, head);
    [-0.22, 0.22].forEach((x) => { add(S(0.075, 12, 10), dk, x, 0.02, 0.6, head); add(S(0.022, 8, 6), M("#fff"), x + 0.025, 0.05, 0.665, head); add(S(0.09, 12, 8), M("#ff9ab5"), x * 1.6, -0.14, 0.52, head).scale.set(1, .6, .4); });
    const sm = add(new R.TorusGeometry(0.11, 0.022, 8, 20, Math.PI), dk, 0, -0.1, 0.62, head); sm.rotation.z = Math.PI;
    /* hair */
    const cap = (r, t) => new R.SphereGeometry(r, 28, 18, 0, Math.PI * 2, 0, t);
    if (o.hair !== "bald") { add(cap(0.69, Math.PI * 0.52), hr, 0, 0.02, -0.02, head); if (o.hair !== "curly") add(S(0.5, 16, 10), hr, 0, 0.34, 0.34, head).scale.set(1.15, .5, .5); }
    if (o.hair === "long") { add(S(0.7, 20, 16), hr, 0, -0.35, -0.2, head).scale.set(1, 1.25, .62); }
    if (o.hair === "bun") add(S(0.26, 16, 12), hr, 0, 0.78, -0.1, head);
    if (o.hair === "pigtails") [-1, 1].forEach((s) => { add(S(0.22, 14, 10), hr, s * 0.7, -0.02, -0.05, head); add(S(0.17, 12, 10), hr, s * 0.78, -0.3, -0.05, head); });
    if (o.hair === "curly") for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, ph = 0.35 + (i % 3) * 0.28; add(S(0.2, 10, 8), hr, Math.sin(a) * 0.6 * Math.sin(ph + .7), 0.2 + Math.cos(ph) * 0.45, Math.cos(a) * 0.55 * Math.sin(ph + .7) - 0.08, head); }
    /* accessories */
    if (o.acc === "glasses") { [-0.22, 0.22].forEach((x) => add(new R.TorusGeometry(0.14, 0.02, 8, 20), M("#222"), x, 0.03, 0.64, head)); add(C(0.012, 0.012, 0.16, 6), M("#222"), 0, 0.05, 0.64, head).rotation.z = Math.PI / 2; }
    if (o.acc === "crown") { const cr = M("#ffd54f"); add(C(0.36, 0.38, 0.14, 16, 1), cr, 0, 0.7, 0, head); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; add(new R.ConeGeometry(0.07, 0.2, 8), cr, Math.sin(a) * 0.36, 0.86, Math.cos(a) * 0.36, head); } }
    if (o.acc === "bow") { const bw = M("#ff4f9a"); [-1, 1].forEach((s) => { const c = add(new R.ConeGeometry(0.14, 0.26, 12), bw, s * 0.2, 0.62, 0.35, head); c.rotation.z = -s * Math.PI / 2; }); add(S(0.07, 10, 8), bw, 0, 0.62, 0.35, head); }
    if (o.acc === "beanie") { add(cap(0.72, Math.PI * 0.45), M("#ff6f91"), 0, 0.06, 0, head); add(S(0.12, 10, 8), M("#fff"), 0, 0.78, 0, head); }
    if (o.acc === "flower") { add(S(0.08, 10, 8), M("#ffd54f"), 0.38, 0.5, 0.35, head); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(S(0.07, 8, 6), M("#fff"), 0.38 + Math.cos(a) * 0.12, 0.5 + Math.sin(a) * 0.12, 0.38, head); } }
    G.userData = { head, arms }; return G; };
  const render = async (root) => {
    if (!webgl()) { root.innerHTML = `<div class="card center"><p>Your phone's browser doesn't support 3D here 🥀. Use the 2D Avatars page instead.</p></div>`; return; }
    root.innerHTML = `<div class="card center"><p class="muted">Loading your characters…</p></div>`; try { await loadThree(); } catch (e) { root.innerHTML = `<p class="empty">Couldn't load 3D 🥀</p>`; return; }
    const R = window.THREE, me = LN.ctx.who, ot = LN.ctx.other, cfg = {}; for (const w of ["a", "b"]) cfg[w] = Object.assign({}, DEF[w], (await LN.store.kv("avatar:" + w, null)) || {});
    let tab = me, wave = true, spin = 0, drag = false, lx = 0;
    root.innerHTML = `<div class="card av3"><canvas id="c3"></canvas><div class="row wrap center"><button class="chip on" data-t="${me}">Me · ${esc(LN.ctx.name(me))}</button><button class="chip" data-t="${ot}">${esc(LN.ctx.name(ot))} (view)</button><button class="chip" id="wv">👋 Wave</button><button class="chip" id="rz">🎲 Random</button></div><small class="muted center">Drag to spin them around ✨</small></div><div class="card" id="ed"></div>`;
    const cv = U.$("#c3", root), ren = new R.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }), sc = new R.Scene(), cam = new R.PerspectiveCamera(36, 1, 0.1, 50); cam.position.set(0, 2.6, 9.6); cam.lookAt(0, 1.45, 0);
    sc.add(new R.HemisphereLight(0xffffff, 0xffc8e0, 0.9)); const dl = new R.DirectionalLight(0xffffff, 0.8); dl.position.set(3, 6, 5); sc.add(dl);
    const floor = new R.Mesh(new R.CircleGeometry(3.2, 40), new R.MeshLambertMaterial({ color: document.documentElement.dataset.mode === "dark" ? 0x4a2a7a : 0xffd1e5 })); floor.rotation.x = -Math.PI / 2; sc.add(floor);
    const slot = { a: new R.Group(), b: new R.Group() }; slot.a.position.x = -1.35; slot.b.position.x = 1.35; sc.add(slot.a, slot.b); const hearts = [];
    const rebuild = (w) => { while (slot[w].children.length) slot[w].remove(slot[w].children[0]); slot[w].add(build(cfg[w])); slot[w].rotation.y = w === "a" ? 0.35 : -0.35; }; rebuild("a"); rebuild("b");
    const size = () => { const w = cv.parentElement.clientWidth - 8, h = Math.min(420, Math.max(300, w * 0.85)); ren.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); ren.setSize(w, h, false); cv.style.width = w + "px"; cv.style.height = h + "px"; cam.aspect = w / h; cam.updateProjectionMatrix(); }; size(); window.addEventListener("resize", size);
    cv.style.touchAction = "none"; cv.onpointerdown = (e) => { drag = true; lx = e.clientX; cv.setPointerCapture(e.pointerId); }; cv.onpointerup = () => (drag = false); cv.onpointermove = (e) => { if (!drag) return; spin += (e.clientX - lx) * 0.012; lx = e.clientX; };
    let raf, t0 = performance.now(), alive = true; const loop = (t) => { if (!alive || !cv.isConnected) { stop(); return; } raf = requestAnimationFrame(loop); const s = (t - t0) / 1000;
      ["a", "b"].forEach((w) => { const g = slot[w]; g.position.y = Math.abs(Math.sin(s * 2 + (w === "b" ? 1 : 0))) * 0.05; g.rotation.y = (w === "a" ? 0.35 : -0.35) + spin; const u = g.children[0] && g.children[0].userData; if (u && u.arms) { u.head.rotation.z = Math.sin(s * 1.5 + (w === "b" ? 1 : 0)) * 0.05; u.arms[1].rotation.z = wave ? 2.6 + Math.sin(s * 8) * 0.35 : 0.12; } }); ren.render(sc, cam); };
    const stop = () => { alive = false; cancelAnimationFrame(raf); window.removeEventListener("resize", size); try { ren.dispose(); } catch (e) {} }; T.onLeave(stop); raf = requestAnimationFrame(loop);
    const ed = U.$("#ed", root), col = (k, label) => `<label class="cpick"><span>${label}</span><input type="color" data-c="${k}" value="${cfg[tab][k]}"></label>`;
    const draw = () => { const mine = tab === me, o = cfg[tab]; U.$$("[data-t]", root).forEach((b) => b.classList.toggle("on", b.dataset.t === tab));
      ed.innerHTML = mine ? `<h3>Style</h3>${["hair", "top", "bot", "acc"].map((k) => `<p class="eyebrow">${{ hair: "Hair", top: "Top", bot: "Bottom", acc: "Extra" }[k]}</p><div class="chips">${OPT[k].map(([v, n]) => `<button class="chip ${o[k] === v ? "on" : ""}" data-k="${k}" data-v="${v}">${n}</button>`).join("")}</div>`).join("")}<h3>Colours</h3><div class="cgrid">${col("skinC", "Skin")}${col("hairC", "Hair")}${col("topC", "Top")}${col("botC", "Bottom")}${col("shoeC", "Shoes")}</div><div class="row"><button class="btn" id="sv3">Save our look 💗</button></div>` : `<p class="muted center">You can only change your own look. ${esc(LN.ctx.name(tab))} dresses themself 💞</p>`;
      U.$$("[data-k]", ed).forEach((b) => (b.onclick = () => { o[b.dataset.k] = b.dataset.v; rebuild(tab); draw(); })); U.$$("[data-c]", ed).forEach((i) => (i.oninput = () => { o[i.dataset.c] = i.value; rebuild(tab); })); const sv = U.$("#sv3", ed); if (sv) sv.onclick = async () => { const prev = (await LN.store.kv("avatar:" + me, null)) || {}; await LN.store.kvSet("avatar:" + me, Object.assign(prev, o)); LN.avatar.cache[me] = Object.assign(prev, o); LN.xp.award("avatar3d", 5, { key: "avatar3d:save", quiet: true }); LN.fx.confetti(); U.toast("Saved 💗"); }; };
    U.$$("[data-t]", root).forEach((b) => (b.onclick = () => { tab = b.dataset.t; draw(); })); U.$("#wv", root).onclick = () => { wave = !wave; U.$("#wv", root).classList.toggle("on", wave); }; U.$("#wv", root).classList.add("on");
    U.$("#rz", root).onclick = () => { if (tab !== me) return U.toast("Only your own look 💞"); const P = (a) => a[Math.floor(Math.random() * a.length)], H = () => "#" + [0, 0, 0].map(() => Math.floor(Math.random() * 200 + 40).toString(16).padStart(2, "0")).join(""), o = cfg[me]; o.hairC = H(); o.topC = H(); o.botC = H(); o.shoeC = H(); o.hair = P(OPT.hair)[0]; o.top = P(OPT.top)[0]; o.bot = P(OPT.bot)[0]; o.acc = P(OPT.acc)[0]; rebuild(me); draw(); };
    draw();
  };
  T.register({ id: "avatar3d", area: "world", icon: "🧍", name: "3D Characters", desc: "Spin and dress up Jason & Linet in 3D", group: "Us", order: 0, render });
})();
