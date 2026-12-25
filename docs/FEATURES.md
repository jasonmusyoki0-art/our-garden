# Our Little Universe: what is built (honest status)

✅ built and tested · 🟡 simplified version · ❌ not built (needs paid services or a native app, or was cut for time)

| Section | Status | Notes |
|---|---|---|
| Time Capsules / Future (#1-10) | ✅ | Capsules are locked **server-side** (the text is hidden by the database until the unlock date). Countdowns, predictions, promises, dreams, 5-year and anniversary/birthday capsules. |
| Love Corner (#11-25) | ✅ | Jar, compliments, reasons, appreciation, notes, apology, bottle, hugs, open-when, handwritten, video, generator, codes, AMA. |
| Memory Lane (#26-40) | ✅ | Gallery with reactions and comments, timeline, on-this-day, before/after, quiz, puzzle, rewind, map, museum, soundtrack. |
| Adventures (#41-55) | ✅ | Roulette, budget, in/out, challenges, bucket list, food, movies, wishlist, trips, map, coupons. |
| Game Arcade (#56-88) | 🟡 | 25 games (incl. 4 online race games: Match Race, word search, sudoku, maze; plus hangman, would-you-rather, trivia, memory, reaction, mystery box). Built online: Checkers, Word Duel (Scrabble-style), Who Is More Likely To. Not built: battleship, mini golf, drawing games. |
| Gamification (#89-100) | ✅ | XP, levels, coins, badges, reward shop. 🟡 weekly missions and leaderboard are lighter. |
| Daily Connection (#101-115) | ✅ | Mood, status, gratitude, diary, feelings, kindness, weekly question. |
| Personalization (#116-130) | ✅ | Themes, dark mode, ambience, music, nicknames, seasons. |
| Real-time (#131-145) | 🟡 | Chat, typing, presence, read receipts work. Watch/music sync built as a shared countdown start (browsers cannot pause both phones). Shared whiteboard not built. |
| Special Events (#146-155) | 🟡 | Anniversary page, gift box, year wrapped. Birthday room and awards added; grand surprise not built yet. |
| Dream World / Extras (#156-165) | 🟡 | Avatars, garden, pet, room, starry sky, dream map. A short love-story adventure added; detective and escape room not built. |

Things that cannot be done on a free static site: real push notifications when the site is closed, video calls, and anything needing a paid backend.

## Next time (where we stopped)
- Dark "galaxy" look: toggle added, some home cards still look washed out in dark mode. Needs a pass.
- Still to build: battleship, mini golf, whiteboard, grand surprise, escape room, detective story, weekly missions, leaderboard.

## Phone design (iPhone + Samsung)
Under 700px wide the site is an app-style layout: bottom tab bar (Home, Love, Play, Chat, More), More opens a bottom sheet with every area, iPhone notch/home-bar safe areas, 16px inputs (stops iPhone zoom on typing), 48px buttons. On iPhone: Safari > Share > Add to Home Screen gives a full-screen app. On Samsung: Chrome > menu > Install app.

## Our Places map
Adventures and Our World both have 'Our Places Map': Nairobi or world view, search or tap to pin, status been/want/planned with date, per-place chat thread, 'Surprise me' picker. Dream Destination pins show up here too.

## Our Characters (anime style)
Our World > Our Characters: anime-style Jason and Linet (layered SVG): 8 hairstyles, 4 tops, 3 bottoms, 7 extras, 4 expressions, any colour for hair/eyes/clothes/skin, blinking, waving, floating petals. The same look shows as the face on the home pages. (The earlier low-poly 3D version was removed.)

## Outfit Matcher + Our Playlist
- Love Corner / Adventures > Outfit Matcher: save looks by photo or Pinterest link (pins embed if the link is a pinterest.com/pin/ link), Pinterest search shortcuts, colour palette pulled from each photo, "match our colours" helper, reactions, comment threads with notifications, plan a day, mark as worn.
- Love Corner / Adventures > Our Playlist: add YouTube or Spotify songs or whole playlists, they play inside the site, with next / previous / shuffle.
- The 2D and 3D character pages were removed.

## Search, sky, full screen, watch tile (latest)
- Search everything: bar on Home, 🔍 in the header, "/" or Ctrl/Cmd+K. Typo-tolerant and synonym-aware; finds pages, tools, games, settings and your own places, outfits, songs, letters, events, photo captions. The smaller search bars (Arcade and every area page) use the same matcher.
- Our Starry Sky: canvas night sky (stars grow with milestones, shooting stars, aurora, nebula, real moon phase, heart constellation, tap to wish) plus a Day sky (sun, clouds, birds, rainbow, butterflies). Full-screen button.
- Full screen also on every map (Our Places Map and the others).
- Watch & Listen: Together (synced start), Watch alone, or Pop out as a mini tile that stays while you browse.
- Photos: grids and the photo viewer now fit phone and laptop screens.
- Speed: no blur on phones, animations pause in background tabs, lazy images.

## Game modes (latest)
Every game that is two-sided now offers: play Linet online (from different devices) OR play the computer offline with Easy / Medium / Hard.
- Board/classic: Chess, Ludo, Tic-Tac-Toe, Connect 4, Reversi, Dots & Boxes, Pong, Rock-Paper-Scissors (already had both), plus Checkers (new computer player, 3 levels).
- Race games (same puzzle for both, or race a computer): Match Race, Word Search, Sudoku, Heart Maze, Word Duel, Couple Trivia. The computer gets random distractions (butterfly, snack, dizzy) that slow it down.
- Who Is More Likely To? and Would You Rather: play with Linet, or with the computer picking.
- Random events: every 30-70 seconds a surprise can pop up (bonus XP, a playful dare, or a twist). Switch off with the 🎲 button in any game.
Still solo-only: Hangman, Memory Sequence, Reaction Speed, Mystery Box (they have no opponent by nature), and the couple-talk games Truth or Dare / Deep Questions / How Well Do You Know Me.

## v22 fixes
- Map uses your CARTO key (restrict it to your site in the CARTO dashboard, see SECURITY.md).
- 🔒 works on every page (header, More menu, fullscreen-safe) and always reaches the lock screen.
- Phone: floating chat bubble removed (Chat is in the bottom bar); the More tab is bigger.
- Word Duel: built-in dictionary (~190k words, offline), 10 tiles, many words per round, best-word reveal.
- "Something new" banner now takes you to the new thing (notification link, or the right page).
- Dark mode: keypad numbers and chat reply readable. Toggles are smaller and prettier.

## v26
- Mini video screen: drag by its top edge, resize with the corner grip (⤢ resets to small/big).
- Board games (Chess, Checkers, Tic-Tac-Toe, Connect 4, Reversi, Dots & Boxes, Ludo) can also be played by two people on one phone ("Both of us, on this phone"), besides online with Linet or against the computer.
- Dark-mode contrast pass, ON/OFF pill switches, notifications Allow/Don't allow.

## v30: Watch Together and Our Playlist fixed
- Watch Together: one shared timeline. Start, pause, play, scrubbing and drift are synced; the page shows "✅ Linet's phone joined" or an error if the shared room can't be reached.
- Our Playlist: songs play in the shared player (mini screen while you browse/play/chat), auto-next, previous/shuffle, error skip and "Open ↗". Fixed a bug where the video id was never saved (older songs are recovered from their saved link).

## v31
- Watch Together no longer jitters: both phones use the server clock, drift is only corrected when clearly off (>4s twice, at most every 12s), and the page updates in place.
- 🎄 Christmas & New Year mode (auto 1 Dec–6 Jan; toggle in Us → Privacy & comfort): snow, Santa, twinkling lights, festive colours/font, daily wishes 24 Dec–1 Jan.
- 🔔 Notifications: pop-ups + system notifications (laptop, Android, iPhone home-screen app), per-type switches, tests, and real background push (docs/PUSH-SETUP.md).
