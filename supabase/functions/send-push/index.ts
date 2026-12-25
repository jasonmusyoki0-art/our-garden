// 🔔 send-push: delivers a real phone/computer notification (like WhatsApp) even when the garden is closed.
// Free: runs on Supabase Edge Functions. Only the signed-in garden account can call it.
// Secrets needed (Supabase → Edge Functions → Secrets): VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (e.g. mailto:you@example.com)
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });
const ALLOWED = (Deno.env.get("GARDEN_EMAIL") || "garden@ourlittleworld.app").toLowerCase();

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const url = Deno.env.get("SUPABASE_URL")!, anon = Deno.env.get("SUPABASE_ANON_KEY")!, service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const auth = req.headers.get("Authorization") || "";
    const asUser = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const { data: u } = await asUser.auth.getUser();
    if (!u?.user || (u.user.email || "").toLowerCase() !== ALLOWED) return json({ error: "not allowed" }, 401);

    const pub = Deno.env.get("VAPID_PUBLIC_KEY"), priv = Deno.env.get("VAPID_PRIVATE_KEY");
    if (!pub || !priv) return json({ error: "VAPID keys are not set yet" }, 500);
    webpush.setVapidDetails(Deno.env.get("VAPID_SUBJECT") || "mailto:garden@ourlittleworld.app", pub, priv);

    const b = await req.json();
    const to = b.to === "a" || b.to === "b" ? b.to : "";
    if (!to) return json({ error: "bad request" }, 400);
    const text = (v: unknown, n: number) => String(v ?? "").slice(0, n);
    const payload = JSON.stringify({ title: text(b.title, 80), body: text(b.body, 180), link: text(b.link, 120), tag: text(b.tag, 30) || "garden", force: !!b.force });

    const db = createClient(url, service);
    const { data: rows } = await db.from("kv").select("key,value").like("key", `push:${to}:%`).limit(20);
    let sent = 0, gone = 0, failed = 0;
    await Promise.all((rows || []).map(async (r: { key: string; value: { endpoint?: string; keys?: unknown } }) => {
      try {
        await webpush.sendNotification(r.value as never, payload, { TTL: 86400, urgency: "high" });
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) { gone++; await db.from("kv").delete().eq("key", r.key); } else failed++;
      }
    }));
    return json({ ok: true, sent, gone, failed, devices: (rows || []).length });
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 500);
  }
});
