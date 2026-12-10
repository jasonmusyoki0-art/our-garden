/* 🗃️ The flexible store: almost every new feature saves its things here.
   Rows live in the "items" table: { id, created_at, coll, author, unlock_at, data }.
   An "item" you get back is flat: your own fields PLUS  id, created_at, author, coll, unlock_at.
   (So don't name your own fields id / created_at / author / coll / unlock_at.)

   LN.store.list("jar")                       -> newest first
   LN.store.add("jar", { text: "..." })       -> the new item (author = whoever is signed in)
   LN.store.update(id, { done: true })        -> merges into the item
   LN.store.remove(id)
   LN.store.watch("jar", cb, 6000)            -> cb(items) now + whenever it changes (polls). returns stop()
   LN.store.kv("pet")  / .kvSet("pet", v)     -> ONE small shared note (JSON) with a name, e.g. settings-like state
   LN.store.capsule.*                          -> time capsules locked by the SERVER (see bottom) */
(function () {
  const LN = window.LN, U = LN.util, db = LN.db;
  const RESERVED = ["id", "created_at", "author", "coll", "unlock_at"];
  const flat = (r) => Object.assign({}, r.data || {}, { id: r.id, created_at: r.created_at, author: r.author, coll: r.coll, unlock_at: r.unlock_at || null });
  const strip = (o) => { const d = {}; for (const k of Object.keys(o)) if (!RESERVED.includes(k)) d[k] = o[k]; return d; };
  const S = (LN.store = {});
  const cache = new Map(); // coll -> { t, rows } tiny cache so many widgets don't hammer the server
  const fresh = (c, ms) => cache.has(c) && Date.now() - cache.get(c).t < ms;

  S.list = async (coll, o = {}) => {
    if (!o.fresh && fresh(coll, 1500)) return cache.get(coll).rows.slice();
    const rows = (await db.list("items", { coll })).map(flat);
    cache.set(coll, { t: Date.now(), rows });
    return rows.slice();
  };
  S.add = async (coll, data, o = {}) => {
    const row = await db.add("items", { coll, author: LN.ctx.who || "a", data: strip(data || {}), unlock_at: o.unlock_at || null });
    cache.delete(coll);
    return flat(row);
  };
  S.get = async (id) => { const r = await db.get("items", id); return r ? flat(r) : null; };
  S.update = async (id, patch) => {
    const r = await db.get("items", id);
    if (!r) throw new Error("not found");
    await db.update("items", id, { data: Object.assign({}, r.data || {}, strip(patch)) });
    cache.delete(r.coll);
    return flat(Object.assign({}, r, { data: Object.assign({}, r.data || {}, strip(patch)) }));
  };
  S.remove = async (id) => {
    const r = await db.get("items", id).catch(() => null);
    await db.remove("items", id);
    if (r) cache.delete(r.coll);
  };
  /* poll a collection; calls cb(items) now and again only when something changed */
  S.watch = (coll, cb, ms = 6000) => {
    let sig = null, stopped = false, t;
    const tick = async () => {
      if (stopped) return;
      if (!document.hidden) {
        try { const rows = await S.list(coll, { fresh: true }); const s = rows.length + ":" + rows.map((r) => r.id + (r.rev || "") + JSON.stringify(strip(r)).length).join(","); if (s !== sig) { sig = s; cb(rows); } } catch (e) {}
      }
      t = setTimeout(tick, ms);
    };
    tick();
    return () => { stopped = true; clearTimeout(t); };
  };
  /* mine = only what I wrote; theirs = only what the other person wrote */
  S.mine = (items) => items.filter((i) => i.author === LN.ctx.who);
  S.theirs = (items) => items.filter((i) => i.author !== LN.ctx.who);

  /* ---------- one named note (small JSON). Use for state that is "one thing": a pet, a garden, a counter ---------- */
  S.kv = async (name, dflt) => { try { const v = await db.kvGet("u:" + name); return v === null || v === undefined ? dflt : v; } catch (e) { return dflt; } };
  S.kvSet = (name, value) => db.kvSet("u:" + name, value);
  /* read-modify-write: S.kvUpdate("pet", (v) => { v.food++; return v; }, {food: 0}) */
  S.kvUpdate = async (name, fn, dflt) => { const cur = await S.kv(name, dflt); const next = fn(JSON.parse(JSON.stringify(cur))); await S.kvSet(name, next === undefined ? cur : next); return next === undefined ? cur : next; };

  /* ---------- time capsules ----------
     In cloud mode the DATABASE keeps the contents locked until unlock_at (browser dev-tools can't read them).
     In local (this-device-only) mode the check is done by the page, which is fine for trying things out.
     LN.store.capsule.add({ title, kind: "letter"|"voice"|"video"|"photo"|"promise"|"prediction"..., unlock_at: ISO string, body: {...} })
     LN.store.capsule.list() -> [{ id, created_at, author, title, kind, unlock_at, is_open, body }]  (body is null while locked)
     LN.store.capsule.remove(id) */
  S.capsule = {
    async now() { if (db.mode === "cloud") { try { return new Date(await db.rpc("server_now")); } catch (e) {} } return new Date(); },
    async add({ title, kind, unlock_at, body }) {
      const row = { id: U.uuid(), created_at: new Date().toISOString(), author: LN.ctx.who || "a", title: title || "A surprise", kind: kind || "letter", unlock_at, body: body || {} };
      if (db.mode === "cloud") await db.add("capsules", row); else await db.add("items", { id: row.id, coll: "_capsule", author: row.author, data: { title: row.title, kind: row.kind, body: row.body }, unlock_at: row.unlock_at });
      return row;
    },
    async list() {
      if (db.mode === "cloud") return await db.rpc("capsule_list");
      const now = Date.now();
      return (await db.list("items", { coll: "_capsule" })).map((r) => {
        const open = new Date(r.unlock_at).getTime() <= now;
        return { id: r.id, created_at: r.created_at, author: r.author, title: r.data.title, kind: r.data.kind, unlock_at: r.unlock_at, is_open: open, body: open ? r.data.body : null };
      }).sort((a, b) => (a.unlock_at < b.unlock_at ? -1 : 1));
    },
    async remove(id) { if (db.mode === "cloud") await db.rpc("capsule_remove", { p_id: id }); else await db.remove("items", id); }
  };
})();
