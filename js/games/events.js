/* 🎲 Random events: every so often a little surprise pops up during a game (bonus, dare or twist). Can be switched off with the 🎲 button. */
(function () {
  const LN = window.LN; LN.kit = LN.kit || {};
  const SKIP = { reaction: 1, simon: 1, scores: 1, pong: 1, mystery: 1 };
  const BONUS = [["🍀", "Lucky star! +4 XP", 4], ["💎", "You found a gem! +5 XP", 5], ["🎁", "Mystery gift: +3 XP", 3], ["🌈", "Rainbow bonus! +6 XP", 6]];
  const DARE = ["😘 Dare: whoever loses this game gives a kiss", "🎤 Sing one line of your favourite song", "💬 Say one thing you love about them", "🥤 Sip of water break!", "📸 Take a silly selfie together", "🤝 Compliment battle: 3 each, go!", "🕺 10 second dance break", "🥇 Loser picks the next movie"];
  const TWIST = ["🌀 Twist: play the next move with your non-writing hand", "⏱️ Speed round: no thinking longer than 5 seconds", "🔄 Swap seats for the next game", "🤫 Silent mode: no talking for the next minute"];
  const ev = (LN.kit.events = { on: () => { try { return localStorage.getItem("ln-events") !== "0"; } catch (e) { return true; } }, set: (v) => { try { localStorage.setItem("ln-events", v ? "1" : "0"); } catch (e) {} },
    start(box, game, alive) { if (SKIP[game]) return; let tm; const U = LN.util, next = (first) => { tm = setTimeout(fire, (first ? 30 : 45) * 1000 + Math.random() * 40000); };
      const fire = () => { if (!alive() || !box.isConnected) return; if (!ev.on()) return next(); const r = Math.random(); let icon, text;
        if (r < 0.4) { const b = BONUS[Math.floor(Math.random() * BONUS.length)]; icon = b[0]; text = b[1]; LN.xp.award("event", b[2], { key: "evt:" + Date.now(), quiet: true }); } else if (r < 0.8) { text = DARE[Math.floor(Math.random() * DARE.length)]; } else { text = TWIST[Math.floor(Math.random() * TWIST.length)]; }
        let el = document.getElementById("gevent"); if (el) el.remove(); el = document.createElement("div"); el.id = "gevent"; el.className = "revent gev"; el.innerHTML = `<b>🎲 Random event</b><br>${icon ? icon + " " : ""}${U.esc(text)} <button class="linkbtn" id="gev-x">Got it ✓</button>`; box.before(el); el.querySelector("#gev-x").onclick = () => el.remove(); setTimeout(() => el.remove(), 14000); try { LN.kit.fx.pop(); } catch (e) {} next(); };
      next(true); return () => clearTimeout(tm); } });
})();
