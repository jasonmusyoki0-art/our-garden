/* Lets the site open and the computer games run with no internet.
   Network-first: when you're online you always get the newest files, so your edits show up right away.
   On the very first visit it also saves every page file, so the next visit works offline.
   (New files you add later are saved automatically the first time they load while you're online.) */
const V = "garden-v35";
const FILES = ["css/areas.css", "css/g-action.css", "css/g-classic.css", "css/g-couple.css", "css/holiday.css", "css/images/layers-2x.png", "css/images/layers.png", "css/images/marker-icon-2x.png", "css/images/marker-icon.png", "css/images/marker-shadow.png", "css/leaflet.css", "css/style.css", "css/t-adventures.css", "css/t-daily.css", "css/t-dream.css", "css/t-events.css", "css/t-fresh.css", "css/t-future.css", "css/t-live.css", "css/t-living.css", "css/t-love.css", "css/t-memory.css", "css/t-personal.css", "css/t-story.css", "css/t-world.css", "css/themes.css", "css/ui.css", "icons/badge-96.png", "icons/flower/icon-180.png", "icons/flower/icon-192.png", "icons/flower/icon-512.png", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-96.png", "icons/icon-maskable-192.png", "icons/icon-maskable-512.png", "index.html", "js/app.js", "js/content/adventures-content.js", "js/content/couple-content.js", "js/content/daily-content.js", "js/content/deeptalk.js", "js/content/future-content.js", "js/content/games.js", "js/content/gestures.js", "js/content/letters.js", "js/content/letters2.js", "js/content/love-content.js", "js/content/notes.js", "js/content/questions.js", "js/content/story-content.js", "js/content/world-content.js", "js/core/art.js", "js/core/chat.js", "js/core/db.js", "js/core/generator.js", "js/core/gestures-ui.js", "js/core/holiday.js", "js/core/map.js", "js/core/notify.js", "js/core/prefs.js", "js/core/presence.js", "js/core/push.js", "js/core/store.js", "js/core/tools.js", "js/core/ui.js", "js/core/util.js", "js/core/welcome.js", "js/core/xp.js", "js/games/action.js", "js/games/ai.js", "js/games/checkers.js", "js/games/chess.js", "js/games/classic.js", "js/games/connect4.js", "js/games/couple.js", "js/games/deeptalk.js", "js/games/dice.js", "js/games/dots.js", "js/games/events.js", "js/games/kit.js", "js/games/know.js", "js/games/ludo.js", "js/games/pong.js", "js/games/puzzle.js", "js/games/reversi.js", "js/games/rps.js", "js/games/scores.js", "js/games/tod.js", "js/games/ttt.js", "js/native.js", "js/tools/adventures.js", "js/tools/anime.js", "js/tools/daily.js", "js/tools/dream.js", "js/tools/events.js", "js/tools/fresh.js", "js/tools/future.js", "js/tools/legacy.js", "js/tools/live.js", "js/tools/living.js", "js/tools/love.js", "js/tools/memory.js", "js/tools/personal.js", "js/tools/places.js", "js/tools/playlist.js", "js/tools/search.js", "js/tools/sky.js", "js/tools/story.js", "js/tools/style.js", "js/tools/watch.js", "js/tools/world.js", "js/vendor/jszip.min.js", "js/vendor/leaflet.js", "js/vendor/supabase.js", "js/views/calendar.js", "js/views/chat.js", "js/views/letters.js", "js/views/lock.js", "js/views/memories.js", "js/views/play.js", "js/views/questions.js", "js/views/settings.js", "js/views/today.js", "js/views/voice.js"];
const LIBS = []; // libraries are now inside js/vendor/ (nothing is loaded from other websites)
self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    // one missing file must never stop the others from being saved
    await Promise.allSettled([
      ...["./"].concat(FILES).map((f) => c.add(new Request(f, { cache: "reload" }))),
      ...LIBS.map(async (u) => { const r = await fetch(u, { mode: "no-cors" }); await c.put(u, r); })
    ]);
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  const ours = u.origin === location.origin;
  const lib = ["cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com"].includes(u.hostname);
  if (!ours && !lib) return; // never touch the database / photo traffic
  e.respondWith(
    fetch(r, ours ? { cache: "no-cache" } : undefined)
      .then((res) => {
        if (res && (res.ok || res.type === "opaque")) { const copy = res.clone(); caches.open(V).then((c) => c.put(r, copy)).catch(() => {}); }
        return res;
      })
      .catch(() => caches.match(r, { ignoreSearch: true }).then((m) => m || (r.mode === "navigate" ? caches.match("./index.html") || caches.match("./") : Response.error())))
  );
});
/* tapping a notification opens (or focuses) the garden and jumps to the right page */
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const link = (e.notification.data && e.notification.data.link) || "";
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) { try { await c.focus(); c.postMessage({ type: "open", link }); return; } catch (x) {} }
    await self.clients.openWindow("./" + (link ? (link.startsWith("#") ? link : "#" + link) : ""));
  })());
});
/* a real push arrives (the garden may be closed). Show it, unless you're already looking at the garden. */
self.addEventListener("push", (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { try { d = { body: e.data.text() }; } catch (y) {} }
  e.waitUntil((async () => {
    const cl = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const ios = /iPhone|iPad|iPod/.test(self.navigator.userAgent);   // iOS needs every push to show something
    if (!ios && !d.force && cl.some((c) => c.visibilityState === "visible" && c.focused)) return;
    await self.registration.showNotification(d.title || "Our Little Garden", { body: d.body || "", icon: "icons/icon-512.png", badge: "icons/badge-96.png", tag: d.tag || "garden", renotify: true, data: { link: d.link || "" } });
  })());
});
