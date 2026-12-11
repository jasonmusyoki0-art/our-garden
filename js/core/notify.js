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
      return true;
    } catch (e) { return false; }
  };
  N.can = () => "Notification" in window;
  N.off = () => { try { return localStorage.getItem("ln_nopush") === "1"; } catch (e) { return false; } };
  N.setOff = (v) => { try { v ? localStorage.setItem("ln_nopush", "1") : localStorage.removeItem("ln_nopush"); } catch (e) {} };
  N.ask = async () => { if (!N.can()) return "unsupported"; try { return await Notification.requestPermission(); } catch (e) { return "denied"; } };
  const shown = new Set();
  const poll = async () => {
    if (document.hidden || !LN.ctx.who) return;
    try {
      const rows = (await LN.store.list("notif", { fresh: true })).filter((n) => n.to === LN.ctx.who && !n.seen && !shown.has(n.id));
      for (const n of rows.slice(0, 3)) {
        shown.add(n.id);
        if (LN.prefs.shared.get("notify") === false) continue;
        const t = document.createElement("button");
        t.className = "ntoast"; t.type = "button";
        t.innerHTML = `<span>${U.esc(n.icon || "💌")}</span><b>${U.esc(n.text)}</b>`;
        t.onclick = () => { t.remove(); if (n.link) location.hash = n.link.replace(/^#?/, "#"); };
        document.body.appendChild(t);
        setTimeout(() => t.classList.add("in"), 20);
        setTimeout(() => { t.classList.remove("in"); setTimeout(() => t.remove(), 400); }, 6500);
        try { if (N.can() && !N.off() && Notification.permission === "granted") new Notification(LN.config.appTitle, { body: n.text }); } catch (e) {}
        LN.store.update(n.id, { seen: true }).catch(() => {});
      }
    } catch (e) {}
  };
  N.start = () => { poll(); setInterval(poll, 12000); document.addEventListener("visibilitychange", () => !document.hidden && poll()); };

  F.push = async (icon, text, link) => { try { await LN.store.add("feed", { icon, text, link: link || "" }); } catch (e) {} };
  F.recent = async (n = 8) => { try { return (await LN.store.list("feed")).slice(0, n); } catch (e) { return []; } };
})();
