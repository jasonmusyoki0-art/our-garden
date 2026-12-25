# 📲 Real notifications (like WhatsApp): step by step, free, about 5 minutes

You do this **once**, on a computer. Nothing here costs money.

## Part A: create the function in Supabase
1. Go to **supabase.com** → **Sign in** → click your garden **project**.
2. In the left menu click **Edge Functions** (the ⚡ icon).
3. Click **Deploy a new function** → choose **Via Editor**.
4. Where it asks for a name, type exactly: `send-push` (lowercase, with the dash).
5. You'll see sample code in the editor. Click inside it, press **Ctrl+A** (select all) then **Delete**.
6. In VS Code open `supabase/functions/send-push/index.ts`, press **Ctrl+A**, **Ctrl+C** (copy). Go back to Supabase, click in the editor and press **Ctrl+V** (paste).
7. Click the green **Deploy function** button. Wait until it says it's deployed (you'll see `send-push` in the list with status **Active**).

## Part B: add the three secrets
1. Still in **Edge Functions**, click **Secrets** (left side of that page; or Project Settings → Edge Functions → Secrets).
2. Click **Add new secret** and add these one at a time (Name, then Value, then Save):

| Name | Value |
|---|---|
| `VAPID_PUBLIC_KEY` | `BFZvsElb08c5w8w3d0pQv415_SaFwiuNpGS1GP7N-wJI-VI7X9Dstc3TZF-YJg4Jt9hyfphjnP9jeQ26XtV13mQ` |
| `VAPID_PRIVATE_KEY` | the private key from the chat (never put it in a file or on GitHub) |
| `VAPID_SUBJECT` | `mailto:` and your email, e.g. `mailto:you@gmail.com` |

3. If the function was deployed before you added the secrets, click **Deploy** again (or just wait a minute).

## Part C: test it
1. Open the website → **Us** → **🔔 Notifications** → **Allow** (or tap Allow on the pop-up).
2. Press **📲 Push test to MY phone**. You should see "Sent to 1 device ✅" and a notification.
3. Press **📲 Push test to Linet's phone** to test hers (she must have allowed notifications once).
4. Real test: close the garden completely and ask her to send you a message.

If you see "The push server isn't set up yet": Part A isn't done or the name isn't exactly `send-push`.
If you see "VAPID keys are not set yet": redo Part B.

## Linet's iPhone (the only slightly longer part, once, Apple's rule)
Apple allows notifications only for websites added to the Home Screen (iPhone X/11 work if updated to iOS 16.4 or newer, Settings → General → Software Update).
When she opens the site in Safari, a big friendly card shows her exactly three taps:
1. **Share** ⬆️ → 2. **Add to Home Screen** → 3. open the 🌸 icon. Then the card asks **Allow notifications?** and she taps **Allow**. After that it is automatic forever.
Easiest: do it on her phone together, it takes about 2 minutes.

## What gets pushed
New chat messages, "Jason is online" (at most once every 20 minutes), coupons and other surprises, and watch-together invites. Each person can switch any of these off in **Us → Notifications**.

## Security
Only the garden's signed-in account can call the function, and it only ever sends to the two of you. The private key lives only in Supabase secrets.
