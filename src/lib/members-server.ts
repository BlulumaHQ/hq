// Server-only: App 會員 (shared Bluluma member hub, lives in the bluluma-apps / toyscope Supabase project).
// Caller must be Sony signed in to HQ; the hub is then reached with the HUB_SERVICE_KEY Worker secret.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./supabase";

const HUB_URL = "https://deknzrajghaatahmdrwn.supabase.co";
const OWNER = "sony@bluluma.com";

function readSecret(name: string): string | undefined {
  const fromProcess = typeof process !== "undefined" ? process.env?.[name] : undefined;
  if (fromProcess) return fromProcess;
  const env = (globalThis as { __env__?: Record<string, unknown> }).__env__;
  const value = env?.[name];
  return typeof value === "string" && value ? value : undefined;
}

export type MembersAction =
  | { kind: "overview" }
  | { kind: "errors"; app?: string }
  | { kind: "error_resolve"; id: number }
  | { kind: "members"; app: string }
  | { kind: "grant"; email: string; app: string; plan: "lifetime" | "trial"; days?: number; note?: string }
  | { kind: "revoke"; account_id: string; app: string }
  | { kind: "invites" }
  | { kind: "invite_create"; code: string; app: string; plan: "lifetime" | "trial"; days?: number; max_uses?: number; note?: string }
  | { kind: "invite_toggle"; code: string; active: boolean }
  | { kind: "support"; status?: "open" | "all" }
  | { kind: "support_thread"; user_id: string }
  | { kind: "support_reply"; user_id: string; body: string };

async function requireOwner(token: string) {
  const db = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await db.auth.getUser(token);
  if (error || data.user?.email !== OWNER) throw new Response("Unauthorized", { status: 401 });
}

function hubDb(): SupabaseClient | null {
  const key = readSecret("HUB_SERVICE_KEY");
  if (!key) return null;
  return createClient(HUB_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

const clean = (s: unknown, max = 200) => String(s ?? "").trim().slice(0, max);

export async function runMembers(token: string, a: MembersAction): Promise<unknown> {
  await requireOwner(token);
  const db = hubDb();
  if (!db) return { notConnected: true };

  switch (a.kind) {
    case "overview": {
      const since30 = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
      const [apps, access, accounts, kids, threads, act, days] = await Promise.all([
        db.from("hub_apps").select("id,name,url,beta_until"),
        db.from("hub_access").select("app,plan,source,expires_at"),
        db.from("hub_accounts").select("first_app,created_at"),
        db.from("hub_children").select("app"),
        db.from("support_threads").select("app,status,admin_unread"),
        db.from("hub_activity").select("app,account_id,days_active"),
        db.from("hub_activity_days").select("app,account_id,day").gte("day", since30),
      ]);
      const today = new Date(Date.now() - 8 * 36e5).toISOString().slice(0, 10); // Vancouver day
      const since7 = new Date(Date.now() - 8 * 36e5 - 6 * 864e5).toISOString().slice(0, 10);
      const uniq = (rows: { account_id: string }[]) => new Set(rows.map((r) => r.account_id)).size;
      const now = Date.now();
      const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime();
      return (apps.data ?? []).map((app) => {
        const acc = (access.data ?? []).filter((r) => r.app === app.id && (!r.expires_at || Date.parse(r.expires_at) > now));
        const signups = (accounts.data ?? []).filter((r) => r.first_app === app.id);
        return {
          ...app,
          paying: acc.filter((r) => r.source === "stripe").length,
          free: acc.filter((r) => r.source !== "stripe").length,
          signups: signups.length,
          newThisMonth: signups.filter((r) => Date.parse(r.created_at) >= monthStart).length,
          children: (kids.data ?? []).filter((r) => r.app === app.id).length,
          openSupport: (threads.data ?? []).filter((t) => t.app === app.id && t.status === "open").length,
          users: uniq((act.data ?? []).filter((r) => r.app === app.id)),
          activeToday: uniq((days.data ?? []).filter((r) => r.app === app.id && r.day >= today)),
          active7: uniq((days.data ?? []).filter((r) => r.app === app.id && r.day >= since7)),
          active30: uniq((days.data ?? []).filter((r) => r.app === app.id)),
          returning: (act.data ?? []).filter((r) => r.app === app.id && r.days_active >= 2).length,
        };
      });
    }
    case "errors": {
      let q = db.from("hub_errors").select("id,app,kind,message,url,ua,count,first_seen,last_seen,resolved_at")
        .is("resolved_at", null).order("last_seen", { ascending: false }).limit(100);
      if (a.app) q = q.eq("app", clean(a.app, 40));
      const { data, error } = await q;
      if (error) return [];
      return data ?? [];
    }
    case "error_resolve": {
      const { error } = await db.from("hub_errors").update({ resolved_at: new Date().toISOString() }).eq("id", Number(a.id));
      if (error) throw error;
      return { ok: true };
    }
    case "members": {
      const app = clean(a.app, 40);
      const since7 = new Date(Date.now() - 8 * 36e5 - 6 * 864e5).toISOString().slice(0, 10);
      const [{ data: access }, { data: accounts }, { data: act }, { data: days }] = await Promise.all([
        db.from("hub_access").select("account_id,plan,source,expires_at,note,created_at").eq("app", app),
        db.from("hub_accounts").select("id,email,name,first_app,created_at,last_seen_at"),
        db.from("hub_activity").select("account_id,first_seen,last_seen,opens,days_active").eq("app", app),
        db.from("hub_activity_days").select("account_id").eq("app", app).gte("day", since7),
      ]);
      const byId = new Map((access ?? []).map((r) => [r.account_id, r]));
      const actBy = new Map((act ?? []).map((r) => [r.account_id, r]));
      const d7 = new Map<string, number>();
      for (const r of days ?? []) d7.set(r.account_id, (d7.get(r.account_id) ?? 0) + 1);
      const last = (u: { id: string; created_at: string }) => Date.parse(actBy.get(u.id)?.last_seen ?? u.created_at);
      return (accounts ?? [])
        .filter((u) => u.first_app === app || byId.has(u.id) || actBy.has(u.id))
        .map((u) => ({ ...u, access: byId.get(u.id) ?? null, activity: actBy.get(u.id) ? { ...actBy.get(u.id), days_last7: d7.get(u.id) ?? 0 } : null }))
        .sort((x, y) => last(y) - last(x));
    }
    case "grant": {
      const email = clean(a.email, 200).toLowerCase();
      const app = clean(a.app, 40);
      if (!email.includes("@")) throw new Response("Bad email", { status: 400 });
      const plan = a.plan === "trial" ? "trial" : "lifetime";
      const expires_at = plan === "trial" ? new Date(Date.now() + (a.days ?? 30) * 864e5).toISOString() : null;
      const note = clean(a.note, 200) || "HQ 送的";
      const { data: acct } = await db.from("hub_accounts").select("id").ilike("email", email).maybeSingle();
      if (acct) {
        const { error } = await db.from("hub_access").upsert(
          { account_id: acct.id, app, plan, source: "gift", expires_at, note, updated_at: new Date().toISOString() },
          { onConflict: "account_id,app" },
        );
        if (error) throw error;
        return { ok: true, pending: false };
      }
      const { error } = await db.from("hub_pending_grants").upsert({ email, app, plan, expires_at, note }, { onConflict: "email,app" });
      if (error) throw error;
      return { ok: true, pending: true };
    }
    case "revoke": {
      // only gifts and invite codes; paid (Stripe) access is changed in Stripe
      const { error } = await db.from("hub_access").delete()
        .eq("account_id", clean(a.account_id, 60)).eq("app", clean(a.app, 40)).in("source", ["gift", "invite"]);
      if (error) throw error;
      return { ok: true };
    }
    case "invites": {
      const [{ data: codes }, { data: pending }] = await Promise.all([
        db.from("hub_invite_codes").select("*").order("created_at", { ascending: false }),
        db.from("hub_pending_grants").select("*").order("created_at", { ascending: false }),
      ]);
      return { codes: codes ?? [], pending: pending ?? [] };
    }
    case "invite_create": {
      const code = clean(a.code, 40).toUpperCase().replace(/[^A-Z0-9-]/g, "");
      if (code.length < 4) throw new Response("Bad code", { status: 400 });
      const { error } = await db.from("hub_invite_codes").insert({
        code, app: clean(a.app, 40), plan: a.plan === "trial" ? "trial" : "lifetime",
        days: a.plan === "trial" ? (a.days ?? 30) : null, max_uses: a.max_uses ?? 20, note: clean(a.note, 200) || null,
      });
      if (error) throw error;
      return { ok: true };
    }
    case "invite_toggle": {
      const { error } = await db.from("hub_invite_codes").update({ active: !!a.active }).eq("code", clean(a.code, 40));
      if (error) throw error;
      return { ok: true };
    }
    case "support": {
      let q = db.from("support_threads").select("user_id,app,status,last_at,last_sender,admin_unread").order("last_at", { ascending: false }).limit(100);
      if (a.status !== "all") q = q.eq("status", "open");
      const { data: threads } = await q;
      const ids = (threads ?? []).map((t) => t.user_id);
      const { data: people } = ids.length ? await db.from("hub_accounts").select("id,email").in("id", ids) : { data: [] };
      const email = new Map((people ?? []).map((p) => [p.id, p.email]));
      return (threads ?? []).map((t) => ({ ...t, email: email.get(t.user_id) ?? null }));
    }
    case "support_thread": {
      const uid = clean(a.user_id, 60);
      const { data } = await db.from("support_messages").select("id,sender,body,created_at").eq("user_id", uid).order("created_at").limit(200);
      await db.from("support_threads").update({ admin_unread: 0 }).eq("user_id", uid);
      return data ?? [];
    }
    case "support_reply": {
      const uid = clean(a.user_id, 60);
      const body = clean(a.body, 4000);
      if (!body) throw new Response("Empty", { status: 400 });
      const { error } = await db.from("support_messages").insert({ user_id: uid, sender: "admin", body });
      if (error) throw error;
      const { data: t } = await db.from("support_threads").select("user_unread").eq("user_id", uid).maybeSingle();
      await db.from("support_threads").update({
        last_at: new Date().toISOString(), last_sender: "admin", admin_unread: 0, user_unread: (t?.user_unread ?? 0) + 1,
      }).eq("user_id", uid);
      return { ok: true };
    }
  }
}
