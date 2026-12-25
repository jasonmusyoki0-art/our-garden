/* 🔔 Gentle notifications + the little activity feed.
   LN.notify.send("🎟️ Jason used the 'breakfast in bed' coupon!", { icon:"🎟️", link:"#adventures/coupons" })  -> the OTHER person sees it
   (a soft toast while the site is open, and a phone/computer notification if they allowed it). It respects their "notifications" switch.
   LN.feed.push("📸", "added a new memory", "#memory/albums")   -> shows up in "What's new" on the home page.  LN.feed.recent(6) */
(function () {
  const LN = window.LN, U = LN.util;
  const N = (LN.notify = {});
  const F = (LN.feed = {});
  N.send = async (text, o = {}) => {
    try {
      const to = LN.ctx.other;
      if (LN.prefs.theirs().notify === false) return false; // they switched notifications off
      await LN.store.add("notif", { to, text, icon: o.icon || "💌", link: o.link || "", seen: false });
      if (LN.push) LN.push.send({ title: text, body: o.body || "", link: o.link || "", tag: "act" });   // real push, even if their garden is closed
      return true;
    } catch (e) { return false; }
  };
  const lp = (k, d) => { const v = LN.prefs.get(k); return v === undefined || v === null ? d : v; };
  N.can = () => "Notification" in window;
  N.off = () => { try { return localStorage.getItem("ln_nopush") === "1"; } catch (e) { return false; } };
  N.setOff = (v) => { try { v ? localStorage.setItem("ln_nopush", "1") : localStorage.removeItem("ln_nopush"); } catch (e) {} };
  N.ask = async () => { if (!N.can()) return "unsupported"; try { return await Notification.requestPermission(); } catch (e) { return "denied"; } };
  /* what kind of device is this, and can it show system notifications? */
  N.info = () => {
    const ua = navigator.userAgent || "", ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const standalone = !!(window.navigator.standalone || (window.matchMedia && matchMedia("(display-mode: standalone)").matches));
    const android = /Android/i.test(ua), native = !!window.LNNative;
    const perm = N.can() ? Notification.permission : "unsupported";
    return { ios, android, standalone, native, perm, device: native ? "the Android app" : ios ? "iPhone" : android ? "Android phone" : "computer", needInstall: ios && !standalone && !native };
  };
  N.canSystem = () => { const i = N.info(); return !N.off() && i.perm === "granted"; };
  N.canBg = () => N.canSystem() && LN.prefs.shared.get("notify") !== false;
  /* the actual system notification. Android Chrome only allows it through the service worker, so go through that when we can. */
  const sys = async (title, body, o) => {
    if (!N.canSystem()) return false;
    const opt = { body, icon: "icons/icon-512.png", badge: "icons/badge-96.png", tag: o.tag || "garden", renotify: true, data: { link: o.link || "" } };
    try {
      if (!window.LNNative && navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
        const reg = (await navigator.serviceWorker.getRegistration()) || (await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(r, 1500))]));
        if (reg && reg.showNotification) { await reg.showNotification(title, opt); return true; }
      }
    } catch (e) {}
    try { const n = new Notification(title, opt); n.onclick = () => { try { window.focus(); } catch (e) {} if (o.link) location.hash = o.link.replace(/^#?/, "#"); n.close(); }; return true; } catch (e) { return false; }
  };
  /* a soft two-note "ping" made with WebAudio (no sound files needed) */
  let actx = null;
  N.ping = () => {
    if (!lp("n_sound", true) || !lp("sounds", true)) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === "suspended") actx.resume();
      [[880, 0], [1320, 0.12]].forEach(([f, d]) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = "sine"; o.frequency.value = f; const t = actx.currentTime + d; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + 0.4); });
    } catch (e) {}
  };
  /* unread counter on the tab title and (where supported) the app icon */
  let unread = 0; const baseTitle = document.title.replace(/^\(\d+\)\s*/, "");
  const badge = () => { document.title = (unread ? "(" + unread + ") " : "") + baseTitle; try { unread ? navigator.setAppBadge && navigator.setAppBadge(unread) : navigator.clearAppBadge && navigator.clearAppBadge(); } catch (e) {} };
  const clear = () => { if (document.hidden) return; unread = 0; badge(); };
  document.addEventListener("visibilitychange", clear); addEventListener("focus", clear);
  const popup = (title, body, o) => {
    let box = document.getElementById("ntoasts"); if (!box) { box = document.createElement("div"); box.id = "ntoasts"; box.setAttribute("aria-live", "polite"); document.body.appendChild(box); }
    Array.from(box.children).slice(0, Math.max(0, box.children.length - 2)).forEach((c) => c.remove());
    const t = document.createElement("button"); t.className = "ntoast"; t.type = "button";
    t.innerHTML = `<span>${U.esc(o.icon || "💌")}</span><div><b>${U.esc(title)}</b>${body ? `<small>${U.esc(body)}</small>` : ""}</div>`;
    t.onclick = () => { t.remove(); if (o.link) location.hash = o.link.replace(/^#?/, "#"); };
    box.appendChild(t); setTimeout(() => t.classList.add("in"), 20);
    setTimeout(() => { t.classList.remove("in"); setTimeout(() => t.remove(), 400); }, 6500);
  };
  /* THE one door every notification goes through.  kind = "msg" | "online" | "act" | "test" */
  N.show = async (title, body, o = {}) => {
    const kind = o.kind || "act";
    if (kind !== "test") {
      if (LN.prefs.shared.get("notify") === false) return "off";
      if ((kind === "msg" && !lp("n_msgs", true)) || (kind === "online" && !lp("n_online", true)) || (kind === "act" && !lp("n_acts", true))) return "off";
    }
    const away = document.hidden || !document.hasFocus();
    let how = "";
    if (!document.hidden && lp("n_popup", true)) { popup(title, body, o); N.ping(); how = "popup"; }
    if ((away || o.force) && (await sys(title, body, o))) { how = how ? how + "+system" : "system"; if (away) { unread++; badge(); } }
    else if (away && !how) { unread++; badge(); }
    return how || "none";
  };
  N.test = async () => {
    const i = N.info(), how = await N.show("🔔 It works!", "This is a test notification from your garden 💗", { kind: "test", icon: "🔔", force: true, tag: "test", link: "#settings" });
    return how;
  };
  N.testPartner = async () => { const ok = await N.send(`🔔 ${LN.ctx.name(LN.ctx.who)} sent you a test notification. It works!`, { icon: "🔔" }); return ok; };
  N.enable = async () => {
    const i = N.info();
    if (i.needInstall) return "install";
    N.setOff(false);
    const r = await N.ask();
    if (r === "granted") { if (LN.push) { const pr = await LN.push.subscribe(); N.pushWhy = pr.ok ? "" : pr.why; } await N.show("🔔 Notifications are on", `You'll get pings from ${LN.ctx.name(LN.ctx.other)} here 💗`, { kind: "test", icon: "🔔", force: true, tag: "test" }); }
    return r;
  };
  /* tapping a system notification: the service worker tells the page where to go */
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener("message", (e) => { const d = e.data; if (d && d.type === "open" && d.link) location.hash = d.link.replace(/^#?/, "#"); });

  /* ---- asks nicely when the site is opened: "Allow notifications?" (our own card, so it also works on iPhone, which needs a tap) ---- */
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} return null; };
  const overlay = (html, id) => { const d = document.createElement("div"); d.id = id; d.className = "nprompt"; d.innerHTML = `<div class="ncard">${html}</div>`; document.body.appendChild(d); requestAnimationFrame(() => d.classList.add("in")); return { el: d, close: () => { d.classList.remove("in"); setTimeout(() => d.remove(), 300); } }; };
  const iosOld = () => { const m = (navigator.userAgent || "").match(/OS (\d+)_(\d+)/); return m ? (+m[1] < 16 || (+m[1] === 16 && +m[2] < 4)) : false; };
  const askCard = () => {
    const her = LN.ctx.name(LN.ctx.other), o = overlay(`<div class="nemoji">🔔</div><h3>Allow notifications?</h3><p>Get a little ping when <b>${U.esc(her)}</b> messages you or comes online, even when the garden is closed 💗</p><div class="row wrap center"><button class="btn" data-n="yes">Allow</button><button class="btn ghost" data-n="no">Don't allow</button></div><p class="muted"><small><a href="#" data-n="later">Ask me later</a></small></p>`, "nask");
    o.el.onclick = async (e) => { const b = e.target.closest("[data-n]"); if (!b) return; e.preventDefault(); const v = b.dataset.n; o.close();
      if (v === "yes") { const r = await N.enable(); ls("ln_nprompt", r === "granted" ? "done" : "no"); U.toast(r === "granted" ? "Notifications are on 🔔" : "No problem, you can change it in Us → Notifications"); }
      else if (v === "no") { ls("ln_nprompt", "no"); N.setOff(true); U.toast("Okay, notifications stay off. You can turn them on in Us → Notifications"); }
      else ls("ln_nprompt", "later:" + Date.now()); };
  };
  const iosCard = () => {
    const chrome = /CriOS|FxiOS|EdgiOS/.test(navigator.userAgent), old = iosOld();
    const body = old ? `<p>Her iPhone needs a newer iOS (16.4 or later) for notifications. Settings → General → Software Update.</p>` : chrome ? `<p>Please open this website in <b>Safari</b> (the blue compass), then follow the steps again.</p>` : `<ol class="nsteps"><li><span>1</span>Tap the <b>Share</b> button <big>⬆️</big> at the bottom of Safari</li><li><span>2</span>Scroll down, tap <b>Add to Home Screen</b> <big>➕</big></li><li><span>3</span>Tap <b>Add</b>, then open the 🌸 <b>icon on your Home Screen</b></li></ol><p>It will then ask <b>"Allow notifications?"</b>. Tap <b>Allow</b> 💗</p><div class="narrow" aria-hidden="true">👇</div>`;
    const o = overlay(`<div class="nemoji">📱</div><h3>One tiny step for notifications</h3>${body}<div class="row wrap center"><button class="btn ghost small" data-n="later">Maybe later</button></div>`, "nios");
    o.el.onclick = (e) => { if (e.target.closest("[data-n]") || e.target === o.el) { o.close(); ls("ln_iprompt", String(Date.now())); } };
  };
  let asked = false;
  const startup = () => {
    if (LN.welcomeDone !== true || document.querySelector(".nprompt")) return;
    if (asked || !LN.ctx.who || LN.db.mode !== "cloud" || document.hidden || document.getElementById("xgreet") || document.getElementById("lock") || document.querySelector(".intro,.onboard,.umodal.in")) return;
    const i = N.info(); if (i.native) { asked = true; return; }
    const st = ls("ln_nprompt") || "";
    if (i.needInstall) { const t = +ls("ln_iprompt") || 0; asked = true; if (Date.now() - t > 2 * 864e5) iosCard(); return; }
    if (i.perm === "granted") { asked = true; if (!N.off() && LN.push) LN.push.subscribe(); return; }
    if (i.perm === "denied" || st === "no" || st === "done") { asked = true; return; }
    if (st.startsWith("later:") && Date.now() - +st.slice(6) < 2 * 864e5) { asked = true; return; }
    if (!N.can()) { asked = true; return; }
    asked = true; askCard();
  };
  N.startupAsk = startup; N.resetAsk = () => { asked = false; };
  setInterval(startup, 3500);

  const shown = new Set();
  const poll = async () => {
    if (!LN.ctx.who) return;
    if (document.hidden && !N.canBg()) return;
    try {
      const rows = (await LN.store.list("notif", { fresh: true })).filter((n) => n.to === LN.ctx.who && !n.seen && !shown.has(n.id));
      for (const n of rows.slice(0, 3)) {
        shown.add(n.id);
        await N.show(n.text, "", { kind: "act", icon: n.icon, link: n.link, tag: "act" });
        LN.store.update(n.id, { seen: true }).catch(() => {});
      }
    } catch (e) {}
  };
  N.start = () => { poll(); setInterval(poll, 8000); document.addEventListener("visibilitychange", () => !document.hidden && poll()); };

  F.push = async (icon, text, link) => { try { await LN.store.add("feed", { icon, text, link: link || "" }); } catch (e) {} };
  F.recent = async (n = 8) => { try { return (await LN.store.list("feed")).slice(0, n); } catch (e) { return []; } };
})();
