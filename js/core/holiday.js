/* 🎄 Christmas & New Year mode.
   Auto-on from 1 Dec to 6 Jan (you can switch it off any time in Us → Privacy & comfort, or with the 🎄 button on the greeting).
   Snow, a flying Santa, twinkling lights, festive colours + font, and a daily Merry Christmas / Happy New Year wish from 24 Dec to 1 Jan.
   LN.holiday.force("2026-12-25") pretends it's that date (for testing); LN.holiday.force("") goes back to normal. */
(function () {
  const LN = window.LN, U = LN.util;
  const H = (LN.holiday = {});
  const TEST = () => { try { return localStorage.getItem("ln_xdate") || ""; } catch (e) { return ""; } };
  H.force = (d) => { try { d ? localStorage.setItem("ln_xdate", d) : localStorage.removeItem("ln_xdate"); } catch (e) {} H.apply(); };
  H.today = () => { const t = TEST(); return t ? new Date(t + "T12:00:00") : new Date(); };
  H.season = () => { const d = H.today(), m = d.getMonth() + 1, day = d.getDate(); return m === 12 || (m === 1 && day <= 6); };
  H.on = () => { const v = LN.prefs.get("xmas"); return v === null || v === undefined ? H.season() : !!v; };
  /* the wishes: key = "MM-DD" */
  const W = {
    "12-24": ["🎄 Merry Christmas Eve, {me}!", "Tonight the whole world feels softer. I'm so glad I get to share it with you, {her}. Hot chocolate, lights, and you. That's all I want 💗"],
    "12-25": ["🎅 Merry Christmas, {me}!", "You are the best gift I never knew to ask for. Thank you for every laugh and every quiet moment this year. I love you more than all the lights on all the trees ❤️"],
    "12-26": ["🎁 Happy Boxing Day, {me}!", "Hope your heart is as full as your plate was yesterday. Another day of being grateful for you ✨"],
    "12-27": ["⛄ Cozy day wishes, {me}!", "Winter is better with you in it. Wrap up warm and know I'm thinking of you 💞"],
    "12-28": ["❄️ Sweet holiday wishes, {me}!", "Every day of this season has your name written all over it. Thank you for being my favourite person 💗"],
    "12-29": ["🌟 Sparkly wishes, {me}!", "This year had so many good things in it, and the best one is you ✨"],
    "12-30": ["🕯️ Almost a new year, {me}!", "Let's carry all our favourite moments into the new year and make a hundred more 💞"],
    "12-31": ["🎆 Happy New Year's Eve, {me}!", "Tonight I'll toast to us: to every adventure behind us and every one ahead. See you in the new year, my love 🥂"],
    "01-01": ["🎉 Happy New Year, {me}!", "A brand new year and I'm choosing you again, today and every day. Here's to us, to dreams, and to a year full of love 💖"]
  };
  H.wish = () => {
    const d = H.today(), k = String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"), w = W[k];
    if (!w) return null; const me = LN.ctx && LN.ctx.who ? LN.ctx.name(LN.ctx.who) : "love";
    return { key: d.getFullYear() + "-" + k, title: w[0].replace("{me}", me), body: w[1].replace("{me}", me).replace("{her}", "love") };
  };
  const calm = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches || LN.prefs.get("calm"); } catch (e) { return false; } };

  /* ❄️ snow */
  let cv, cx, flakes = [], raf = 0, W0 = 0, H0 = 0;
  const size = () => { const r = Math.min(window.devicePixelRatio || 1, 1.5); W0 = innerWidth; H0 = innerHeight; cv.width = W0 * r; cv.height = H0 * r; cx.setTransform(r, 0, 0, r, 0, 0); };
  const mk = (top) => ({ x: Math.random() * W0, y: top ? -10 : Math.random() * H0, r: 1 + Math.random() * 3, v: 0.5 + Math.random() * 1.3, s: Math.random() * Math.PI * 2, a: 0.5 + Math.random() * 0.5 });
  const draw = () => {
    raf = 0; if (!H.on() || document.hidden) return;
    cx.clearRect(0, 0, W0, H0); cx.fillStyle = "#fff"; cx.shadowColor = "rgba(120,160,220,.6)"; cx.shadowBlur = 3;
    flakes.forEach((f) => { f.y += f.v; f.s += 0.012; f.x += Math.sin(f.s) * 0.5; if (f.y > H0 + 6) Object.assign(f, mk(true)); if (f.x > W0 + 6) f.x = -6; if (f.x < -6) f.x = W0 + 6; cx.globalAlpha = f.a; cx.beginPath(); cx.arc(f.x, f.y, f.r, 0, 6.283); cx.fill(); });
    raf = requestAnimationFrame(draw);
  };
  const edges = (on) => { let e = document.getElementById("snowedge"); if (!on) { if (e) e.remove(); return; } if (e) return; e = document.createElement("div"); e.id = "snowedge"; e.setAttribute("aria-hidden", "true"); e.innerHTML = "<i class='se-b'></i><i class='se-l'></i><i class='se-r'></i><i class='se-t'></i>"; document.body.appendChild(e); };
  const snow = (on) => {
    edges(on);
    if (!on) { if (cv) { cv.remove(); cv = null; } cancelAnimationFrame(raf); raf = 0; return; }
    if (!cv) { cv = document.createElement("canvas"); cv.id = "snow"; cv.setAttribute("aria-hidden", "true"); cx = cv.getContext("2d"); document.body.appendChild(cv); addEventListener("resize", () => cv && size()); }
    size(); const n = calm() ? 0 : Math.min(90, Math.round(innerWidth / 11)); flakes = Array.from({ length: n }, () => mk(false)); if (!raf) raf = requestAnimationFrame(draw);
  };
  document.addEventListener("visibilitychange", () => { if (!document.hidden && cv && !raf) raf = requestAnimationFrame(draw); });

  /* 🎅 Santa flies across now and then */
  let santaT = 0;
  const santa = () => {
    clearTimeout(santaT); if (!H.on() || calm()) return;
    santaT = setTimeout(() => { if (H.on() && !document.hidden && !document.body.classList.contains("fs-open")) { const s = document.createElement("div"); s.className = "santa"; s.setAttribute("aria-hidden", "true"); s.textContent = "🦌🦌🛷🎅"; s.style.top = 70 + Math.random() * 25 + "px"; document.body.appendChild(s); setTimeout(() => s.remove(), 14000); } santa(); }, 45000 + Math.random() * 30000);
  };

  /* wish: a once-a-day greeting card + a ribbon on the home page */
  const greet = () => {
    const w = H.wish(); if (!w || !H.on()) return;
    let k = ""; try { k = localStorage.getItem("ln_xgreet") || ""; } catch (e) {}
    if (k === w.key || document.getElementById("xgreet")) return;
    const d = document.createElement("div"); d.id = "xgreet"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Holiday wish");
    d.innerHTML = `<div class="xcard"><div class="xemoji">🎄</div><h2>${U.esc(w.title)}</h2><p>${U.esc(w.body)}</p><div class="row wrap center"><button class="btn" data-x="ok">Thank you 💗</button><button class="btn ghost small" data-x="off">Turn off Christmas mode</button></div></div>`;
    document.body.appendChild(d); requestAnimationFrame(() => d.classList.add("in"));
    const close = () => { d.classList.remove("in"); setTimeout(() => d.remove(), 350); try { localStorage.setItem("ln_xgreet", w.key); } catch (e) {} };
    d.onclick = (e) => { const b = e.target.closest("[data-x]"); if (b && b.dataset.x === "off") { LN.prefs.set("xmas", false); close(); U.toast("Christmas mode is off. You can turn it on in Us → Privacy & comfort"); } else if (b || e.target === d) close(); };
    try { LN.art && LN.art.burst && LN.art.burst(innerWidth / 2, innerHeight / 3, ["❄️", "🎄", "✨", "🎁"], 14); } catch (e) {}
  };
  const ribbon = () => {
    const w = H.wish(), v = document.getElementById("view"), old = document.getElementById("xwish");
    const home = !location.hash || location.hash === "#today" || location.hash === "#";
    if (!w || !H.on() || !home || !v) { if (old && !(w && H.on() && home)) old.remove(); return; }
    if (old && old.isConnected && v.contains(old)) return; if (old) old.remove();
    const r = document.createElement("div"); r.id = "xwish"; r.className = "card"; r.innerHTML = `<b>${U.esc(w.title)}</b><span>${U.esc(w.body)}</span>`; v.prepend(r);
  };

  H.apply = () => {
    const on = H.on(), h = document.documentElement; h.classList.toggle("xmas", on);
    snow(on); santa(); if (!on) { const o = document.getElementById("xwish"); if (o) o.remove(); const g = document.getElementById("xgreet"); if (g) g.remove(); }
    else if (LN.ctx && LN.ctx.who) { ribbon(); greet(); }
  };
  LN.prefs.on((k) => { if (k === "xmas" || k === "calm") H.apply(); });
  addEventListener("hashchange", () => setTimeout(ribbon, 700));
  setInterval(() => { if (H.on() && LN.ctx && LN.ctx.who) { ribbon(); greet(); } }, 2500);
  H.apply();
})();
