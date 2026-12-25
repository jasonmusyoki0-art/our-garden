/* 📲 Real push notifications (arrive even when the garden is closed, like WhatsApp).
   This phone/computer subscribes with the browser's push service (free) and saves its address in the shared "kv" table.
   When you send a message etc., LN.push.send() asks the free Supabase Edge Function "send-push" to deliver it to the other person's devices.
   The key below is a PUBLIC key (safe in the code). The matching private key lives only in Supabase secrets. */
(function () {
  const LN = window.LN, U = LN.util;
  const KEY = "BFZvsElb08c5w8w3d0pQv415_SaFwiuNpGS1GP7N-wJI-VI7X9Dstc3TZF-YJg4Jt9hyfphjnP9jeQ26XtV13mQ";
  const P = (LN.push = { last: "" });
  const dev = () => { try { return localStorage.getItem("ln_dev") || "x"; } catch (e) { return "x"; } };
  const u8 = (b) => { const p = "=".repeat((4 - (b.length % 4)) % 4), s = atob((b + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(s, (c) => c.charCodeAt(0)); };
  P.supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window && !window.LNNative && LN.db.mode === "cloud";
  const reg = async () => (await navigator.serviceWorker.getRegistration()) || (await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 4000))]));
  /* turn push on for THIS device (must come from a tap; permission is asked by LN.notify.enable) */
  P.subscribe = async () => {
    if (!P.supported()) return { ok: false, why: "unsupported" };
    try {
      const r = await reg(); if (!r) return { ok: false, why: "no service worker (open the site over https)" };
      let sub = await r.pushManager.getSubscription();
      if (sub) { const cur = sub.options && sub.options.applicationServerKey; if (cur && btoa(String.fromCharCode(...new Uint8Array(cur))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") !== KEY) { await sub.unsubscribe(); sub = null; } }
      if (!sub) sub = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(KEY) });
      await LN.db.kvSet("push:" + LN.ctx.who + ":" + dev(), sub.toJSON());
      return { ok: true };
    } catch (e) { return { ok: false, why: (e && e.message) || "failed" }; }
  };
  P.unsubscribe = async () => {
    try { const r = await reg(); const sub = r && (await r.pushManager.getSubscription()); if (sub) await sub.unsubscribe(); } catch (e) {}
    try { await LN.db.kvSet("push:" + LN.ctx.who + ":" + dev(), { gone: true }); } catch (e) {}
  };
  P.active = async () => { try { if (!P.supported()) return false; const r = await reg(); return !!(r && (await r.pushManager.getSubscription())); } catch (e) { return false; } };
  /* ask the server to deliver something to the OTHER person (or to="me" for a test) */
  P.send = async (o) => {
    if (LN.db.mode !== "cloud" || !LN.db.fn) return { ok: false, why: "local" };
    try {
      if (LN.prefs.theirs().notify === false && !o.force) return { ok: false, why: "theirs off" };
      const r = await LN.db.fn("send-push", { to: o.me ? LN.ctx.who : LN.ctx.other, title: o.title, body: o.body || "", link: o.link || "", tag: o.tag || "", force: !!o.force });
      P.last = r.ok ? "" : r.why; return r;
    } catch (e) { return { ok: false, why: (e && e.message) || "error" }; }
  };
  /* keep this device's address fresh once it's allowed */
  P.keep = async () => { if (!P.supported() || !LN.ctx.who || LN.notify.off() || Notification.permission !== "granted") return; P.subscribe(); };
  setTimeout(() => P.keep(), 6000);
})();
