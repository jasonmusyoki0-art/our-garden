/* ⚙️ Preferences.
   LN.prefs.get("calm")            this device (stays on this phone/computer): theme, cursor, sounds, calm mode...
   LN.prefs.set("calm", true)
   LN.prefs.shared.get("share_online")   MY choice that the other person's phone also needs to know: online status,
   LN.prefs.shared.set(...)              read receipts, notifications, mood sharing. Saved in the cloud as prefs:<who>.
   LN.prefs.theirs()                       -> the other person's shared prefs (cached, refreshed every minute) */
(function () {
  const LN = window.LN;
  const P = (LN.prefs = {});
  const K = "ln_pref_";
  const DEF = { calm: false, sounds: true, cursor: "", theme: "", mode: "auto", ambience: "", petals: true, names: true, n_msgs: true, n_online: true, n_acts: true, n_sound: true, n_popup: true, xmas: null };
  const SHARED_DEF = { share_online: true, read_receipts: true, notify: true, share_mood: true, typing: true };
  P.get = (k) => { try { const v = localStorage.getItem(K + k); return v === null ? DEF[k] : JSON.parse(v); } catch (e) { return DEF[k]; } };
  P.set = (k, v) => { try { localStorage.setItem(K + k, JSON.stringify(v)); } catch (e) {} P.apply(); (P._cb || []).forEach((f) => { try { f(k, v); } catch (e) {} }); };
  P.on = (f) => { (P._cb = P._cb || []).push(f); };
  P.apply = () => {
    const h = document.documentElement;
    h.classList.toggle("calm", !!P.get("calm"));
    h.classList.toggle("no-petals", P.get("petals") === false);
    h.classList.toggle("no-names", P.get("names") === false);
  };
  let mine = Object.assign({}, SHARED_DEF), theirs = Object.assign({}, SHARED_DEF), t0 = 0;
  P.shared = {
    get: (k) => mine[k],
    all: () => Object.assign({}, mine),
    async set(k, v) { mine[k] = v; try { await LN.db.kvSet("prefs:" + LN.ctx.who, mine); } catch (e) { LN.util.toast("Couldn't save that setting"); } }
  };
  P.theirs = () => theirs;
  P.load = async () => {
    try {
      const m = await LN.db.kvGet("prefs:" + LN.ctx.who); if (m) mine = Object.assign({}, SHARED_DEF, m);
      const o = await LN.db.kvGet("prefs:" + LN.ctx.other); if (o) theirs = Object.assign({}, SHARED_DEF, o);
      t0 = Date.now();
    } catch (e) {}
  };
  setInterval(() => { if (LN.ctx && LN.ctx.who && !document.hidden && Date.now() - t0 > 60000) P.load(); }, 20000);
  P.apply();
})();
