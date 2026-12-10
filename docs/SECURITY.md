# Security notes (plain English)

**What is public.** Everything in this repository is public on GitHub Pages: the code, `js/config.js`, the map key and the Supabase *anon* key. That is normal and safe because:

- The **Supabase anon key** can only do what your Row Level Security rules allow (see `supabase/`). Never put the `service_role` key anywhere in the site.
- Your **secret digit code is never written in the code**. It lives only in your Supabase login password.
- The **CARTO map key** (`LN.config.mapKey`) is visible to anyone who opens the site, like every browser map key. Protect it in the CARTO dashboard: open your API key's settings and **restrict it to your site address** (`https://YOURNAME.github.io`). Then nobody can use it elsewhere. If it ever leaks, create a new key and change one line in `js/config.js`.

**What the site does to protect you**
- Strict Content-Security-Policy in `index.html`: only the site's own scripts run; only the listed hosts (Supabase, CARTO maps, YouTube, Spotify, Pinterest, OpenStreetMap search) can be contacted.
- All text typed by either of you is escaped before it is shown.
- External links open with `rel="noopener noreferrer"`.
- The Word Duel dictionary is a file inside the site (`js/vendor/words.txt`), so no outside word service is contacted.
- 🔒 locks the garden (header, menu, every page); it also auto-locks after inactivity, and always returns to the lock screen even if sign-out is slow.

**Habits**
- Only commit `js/config.js` with the Supabase URL + anon key + map key. Never paste passwords, `service_role` keys or tokens into any file.
- Change the secret code in Supabase if you think someone saw it.
