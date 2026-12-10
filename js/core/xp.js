/* ⭐ Relationship XP, levels, coins and badges. One shared pot: what EITHER of you does grows OUR level.
   The ledger lives in the database (coll "xp"), every award is a row with a reason, so nothing is faked from the browser.

   LN.xp.award("game:chess", 15, { key: "game:" + id })   -> adds XP. `key` makes it happen only once (use a date or id in it).
   LN.xp.total() / .coins() / .level() / .by("a")           (async)
   LN.xp.spend("shop:theme-midnight", 120)                  -> false if not enough coins
   LN.xp.owns("theme-midnight")                              (async, true/false)  items bought in the shop
   LN.xp.badge("first-win", { icon:"🏆", name:"First win", desc:"..." })  -> unlock once (celebrates). Returns true if new.
   LN.xp.badges()  -> unlocked list; LN.xp.catalog = {id: {icon,name,desc}} (rewards module fills it)  */
(function () {
  const LN = window.LN, U = LN.util;
  const X = (LN.xp = { catalog: {}, LEVELS: [
    { at: 0, name: "Sweethearts", icon: "💗" }, { at: 100, name: "Dream Team", icon: "✨" }, { at: 300, name: "Adventure Partners", icon: "🧭" },
    { at: 700, name: "Garden Keepers", icon: "🌷" }, { at: 1400, name: "Soulmates", icon: "💞" }, { at: 2500, name: "Star Gazers", icon: "🌠" },
    { at: 4000, name: "Universe Builders", icon: "🪐" }, { at: 6500, name: "Forever & Always", icon: "♾️" }
  ] });
  let cache = null, t0 = 0, busy = null;
  const load = async (force) => {
    if (!force && cache && Date.now() - t0 < 8000) return cache;
    if (busy) return busy;
    busy = (async () => {
      try {
        const [xp, spend, bad] = await Promise.all([LN.store.list("xp", { fresh: true }), LN.store.list("spend", { fresh: true }), LN.store.list("badge", { fresh: true })]);
        cache = { xp, spend, bad }; t0 = Date.now();
      } catch (e) { cache = cache || { xp: [], spend: [], bad: [] }; }
      busy = null; return cache;
    })();
    return busy;
  };
  X.refresh = () => load(true);
  X.total = async () => (await load()).xp.reduce((n, r) => n + (r.pts || 0), 0);
  X.by = async (who) => (await load()).xp.filter((r) => r.author === who).reduce((n, r) => n + (r.pts || 0), 0);
  X.spent = async () => (await load()).spend.reduce((n, r) => n + (r.cost || 0), 0);
  X.coins = async () => (await X.total()) - (await X.spent());
  X.levelFor = (xp) => { let i = 0; X.LEVELS.forEach((l, k) => { if (xp >= l.at) i = k; }); const cur = X.LEVELS[i], nxt = X.LEVELS[i + 1]; return { index: i, ...cur, next: nxt || null, pct: nxt ? Math.round(((xp - cur.at) / (nxt.at - cur.at)) * 100) : 100, toNext: nxt ? nxt.at - xp : 0 }; };
  X.level = async () => X.levelFor(await X.total());
  X.history = async (n = 50) => (await load()).xp.slice(0, n);
  X.award = async (why, pts, o = {}) => {
    try {
      pts = Math.max(0, Math.round(pts)); if (!pts) return 0;
      const c = await load();
      if (o.key && c.xp.some((r) => r.key === o.key)) return 0;
      if (o.cap) { const day = U.dateKey(); const today = c.xp.filter((r) => r.why === why && r.day === day && r.author === LN.ctx.who).length; if (today >= o.cap) return 0; }
      const before = X.levelFor(c.xp.reduce((n, r) => n + (r.pts || 0), 0));
      const row = await LN.store.add("xp", { why, pts, key: o.key || "", day: U.dateKey() });
      c.xp.unshift(row);
      const after = X.levelFor(c.xp.reduce((n, r) => n + (r.pts || 0), 0));
      if (!o.quiet) U.toast(`+${pts} XP 🌸${o.label ? " · " + o.label : ""}`, 1800);
      if (after.index > before.index) setTimeout(() => LN.ui.modal({ icon: after.icon, title: "Level up! " + after.name, text: "You two just reached a new level together. Check the Our World page for what it unlocks 💞", tone: "win", buttons: [{ label: "Yay 🎉", value: true, kind: "primary" }], dismiss: true }), 900);
      X._cb.forEach((f) => { try { f(row); } catch (e) {} });
      return pts;
    } catch (e) { console.error("xp", e); return 0; }
  };
  X._cb = []; X.on = (f) => X._cb.push(f);
  X.spend = async (what, cost) => {
    if ((await X.coins()) < cost) return false;
    const row = await LN.store.add("spend", { what, cost });
    (await load()).spend.unshift(row); return true;
  };
  X.owns = async (what) => (await load()).spend.some((r) => r.what === what || r.what === "shop:" + what);
  /* the reward shop catalogue: anyone can add things to buy.  LN.shop.register({ id, cat:"theme"|"garden"|"pet"|"avatar"|"room"|"island"|"letter"|"misc", name, icon, cost, desc })
     buying is  LN.shop.buy(id)  (spends coins, returns true/false);  LN.shop.owned(id) tells if it's ours. */
  const shop = (LN.shop = { items: [] });
  shop.register = (i) => { shop.items = shop.items.filter((x) => x.id !== i.id); shop.items.push(Object.assign({ cat: "misc", cost: 50, icon: "🎁", desc: "" }, i)); };
  shop.find = (id) => shop.items.find((i) => i.id === id);
  shop.owned = (id) => X.owns(id);
  shop.buy = async (id) => { const i = shop.find(id); if (!i) return false; if (await X.owns(id)) return true; return X.spend("shop:" + id, i.cost); };
  X.badges = async () => (await load()).bad;
  X.badge = async (id, meta) => {
    try {
      const c = await load();
      if (c.bad.some((b) => b.badge === id)) return false;
      if (meta) X.catalog[id] = Object.assign({}, X.catalog[id], meta);
      const row = await LN.store.add("badge", { badge: id });
      c.bad.unshift(row);
      const m = X.catalog[id] || { icon: "🏅", name: id, desc: "" };
      LN.ui.modal({ icon: m.icon, title: "New badge: " + m.name, text: m.desc || "You earned a little badge 🌸", tone: "win", buttons: [{ label: "Lovely 💗", value: true, kind: "primary" }], dismiss: true });
      try { LN.fx && LN.fx.confetti(); } catch (e) {}
      return true;
    } catch (e) { return false; }
  };
})();
