/* 👋 Every time the garden is opened (once per visit):
   1) "Is this Jason or Linet?"  so pings and messages always go to the right person
   2) "Install Our Little Garden" so it sits on the home screen like a real app (until it is installed)
   3) then the "Allow notifications?" card (see notify.js) */
(function () {
  const LN = window.LN, U = LN.util;
  const ss = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) {} return null; };
  const standalone = () => !!(navigator.standalone || (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || window.LNNative);
  let bip = null;
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); bip = e; });
  addEventListener("appinstalled", () => { bip = null; ss("ln_inst", "done"); try { localStorage.setItem("ln_installed", "1"); } catch (e) {} });
  const card = (id, html) => { const d = document.createElement("div"); d.id = id; d.className = "nprompt"; d.innerHTML = `<div class="ncard">${html}</div>`; document.body.appendChild(d); requestAnimationFrame(() => d.classList.add("in")); return { el: d, close: () => { d.classList.remove("in"); setTimeout(() => d.remove(), 300); } }; };
  const busy = () => !!(document.getElementById("xgreet") || document.getElementById("lock") || document.querySelector(".nprompt,.intro,.onboard,.umodal.in") || document.hidden);

  const who = () => {
    const a = LN.ctx.name("a"), b = LN.ctx.name("b"), me = LN.ctx.who;
    const o = card("nwho", `<div class="nemoji">👋</div><h3>Hi! Who's this?</h3><p>So messages and notifications reach the right person 💗</p><div class="row wrap center"><button class="btn ${me === "a" ? "" : "ghost"}" data-w="a">💜 I'm ${U.esc(a)}</button><button class="btn ${me === "b" ? "" : "ghost"}" data-w="b">🌸 I'm ${U.esc(b)}</button></div>`);
    o.el.onclick = (e) => { const x = e.target.closest("[data-w]"); if (!x) return; ss("ln_who_ok", "1"); o.close(); if (x.dataset.w !== LN.ctx.who) { LN.setWho(x.dataset.w); U.toast("Switched to " + LN.ctx.name(x.dataset.w) + " 💗"); try { LN.refreshShell(); } catch (er) {} } };
  };
  const ios = () => /iPhone|iPad|iPod/.test(navigator.userAgent);
  const install = () => {
    const iosSteps = `<ol class="nsteps"><li><span>1</span>Tap <b>Share</b> <big>⬆️</big> at the bottom of Safari</li><li><span>2</span>Tap <b>Add to Home Screen</b> <big>➕</big></li><li><span>3</span>Tap <b>Add</b>. The garden icon appears on your Home Screen 🌸</li></ol>`;
    const manual = `<ol class="nsteps"><li><span>1</span>Tap the <b>⋮</b> menu in Chrome (top right)</li><li><span>2</span>Tap <b>Install app</b> or <b>Add to Home screen</b></li></ol>`;
    const chrome = ios() && /CriOS|FxiOS|EdgiOS/.test(navigator.userAgent);
    const body = chrome ? `<p>Open this website in <b>Safari</b> first, then you can add it to the Home Screen.</p>` : ios() ? iosSteps : bip ? `<p>Put the garden on your home screen like a real app, with our photo as its icon 💞</p>` : manual;
    const o = card("ninst", `<div class="nemoji">📲</div><h3>Install Our Little Garden</h3>${body}<div class="row wrap center">${!ios() && bip ? `<button class="btn" data-i="go">Install</button>` : ""}<button class="btn ghost small" data-i="no">Not now</button></div>`);
    o.el.onclick = async (e) => { const x = e.target.closest("[data-i]"); if (!x && e.target !== o.el) return; o.close(); if (x && x.dataset.i === "go" && bip) { try { bip.prompt(); await bip.userChoice; } catch (er) {} bip = null; } };
  };
  let st = 0;
  const step = () => {
    if (!LN.ctx || !LN.ctx.who || busy()) return;
    if (st === 0) { st = 1; if (LN.db.mode === "cloud" && !ss("ln_who_ok")) { who(); return; } }
    if (st === 1) { st = 2; if (!standalone() && !ss("ln_inst")) { ss("ln_inst", "shown"); install(); return; } }
    if (st === 2) { st = 3; LN.welcomeDone = true; }
  };
  setInterval(step, 1500);
})();
