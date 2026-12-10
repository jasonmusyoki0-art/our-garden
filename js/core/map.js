/* 🗺️ Little map helper (Leaflet + OpenStreetMap, free, no key).
   const m = LN.map.show(el, { center:[lat,lng], zoom:3, pins:[{ lat, lng, emoji:"📍", title:"Paris", html:"<b>...</b>", id }], onPick:(lat,lng)=>{} , onPin:(pin)=>{} });
   m.setPins(pins)  m.fit()  m.flyTo(lat,lng,zoom)  m.destroy()
   LN.map.search("Nairobi") -> [{ name, lat, lng }]  (OpenStreetMap Nominatim; light use only)
   Pin emojis are drawn as little markers, so no image files are needed. */
(function () {
  const LN = window.LN, U = LN.util;
  const M = (LN.map = {});
  /* CARTO map key. A key used in a website is public by nature (anyone can see it in the browser),
     so in the CARTO dashboard restrict it to your site's address. Override it with LN.config.mapKey. */
  const KEY = (LN.config && LN.config.mapKey) || "cb1_5o06_1_e77c66be65a5d128e419c99a";
  M.ok = () => !!window.L;
  M.show = (el, o = {}) => {
    if (!window.L) { el.innerHTML = `<p class="empty">The map couldn't load 🥀</p>`; return { setPins() {}, fit() {}, flyTo() {}, destroy() {} }; }
    el.classList.add("lnmap");
    const map = L.map(el, { zoomControl: true, attributionControl: true, worldCopyJump: true }).setView(o.center || [20, 10], o.zoom || 2);
    el.style.position = el.style.position || "relative"; if (LN.fs) LN.fs.add(el, () => setTimeout(() => { try { map.invalidateSize(); } catch (e) {} }, 120));
    const url = () => "https://basemaps.cartocdn.com/" + (document.documentElement.dataset.mode === "dark" ? "dark_all" : "rastertiles/voyager") + "/{z}/{x}/{y}{r}.png?key=" + KEY;
    const tiles = L.tileLayer(url(), { maxZoom: 19, attribution: "© OpenStreetMap © CARTO" }).addTo(map);
    if (LN.prefs && LN.prefs.on) LN.prefs.on(() => setTimeout(() => { try { tiles.setUrl(url()); } catch (e) {} }, 200));
    let layer = L.layerGroup().addTo(map), temp = null;
    const icon = (e) => L.divIcon({ className: "lnpin", html: `<span>${U.esc(e || "📍")}</span>`, iconSize: [34, 34], iconAnchor: [17, 32], popupAnchor: [0, -28] });
    const h = {
      map,
      setPins(pins) {
        layer.clearLayers();
        (pins || []).forEach((p) => {
          const mk = L.marker([p.lat, p.lng], { icon: icon(p.emoji), title: p.title || "" }).addTo(layer);
          if (p.html || p.title) mk.bindPopup(p.html || `<b>${U.esc(p.title)}</b>`);
          mk.on("click", () => o.onPin && o.onPin(p));
        });
      },
      fit() { const pts = []; layer.eachLayer((l) => pts.push(l.getLatLng())); if (pts.length) map.fitBounds(L.latLngBounds(pts).pad(0.3), { maxZoom: 9 }); },
      flyTo(lat, lng, z) { map.flyTo([lat, lng], z || 8, { duration: 0.8 }); },
      mark(lat, lng, emoji) { if (temp) map.removeLayer(temp); temp = L.marker([lat, lng], { icon: icon(emoji || "📍") }).addTo(map); },
      destroy() { try { map.remove(); } catch (e) {} }
    };
    if (o.onPick) map.on("click", (e) => { h.mark(e.latlng.lat, e.latlng.lng); o.onPick(+e.latlng.lat.toFixed(5), +e.latlng.lng.toFixed(5)); });
    h.setPins(o.pins || []);
    if (o.pins && o.pins.length && !o.center) setTimeout(() => { h.fit(); }, 50);
    setTimeout(() => map.invalidateSize(), 250);
    if (LN.tools) LN.tools.onLeave(() => h.destroy());
    return h;
  };
  M.search = async (q) => {
    try {
      const r = await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=5&q=" + encodeURIComponent(q), { headers: { Accept: "application/json" } });
      return (await r.json()).map((x) => ({ name: x.display_name, lat: +x.lat, lng: +x.lon }));
    } catch (e) { return []; }
  };
})();
