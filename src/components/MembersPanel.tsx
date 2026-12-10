import { useCallback, useEffect, useState } from "react";
import { Gift, KeyRound, MessageSquare, RefreshCw, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

/** App 會員: one place for every Bluluma app's members, gifts, invite codes and support (shared member hub). */

type AppRow = { id: string; name: string; url: string | null; beta_until: string | null; paying: number; free: number; signups: number; newThisMonth: number; children: number; openSupport: number; users: number; activeToday: number; active7: number; active30: number; returning: number };
type Member = { id: string; email: string | null; name: string | null; first_app: string | null; created_at: string; last_seen_at: string | null; access: { plan: string; source: string; expires_at: string | null; note: string | null } | null; activity: { first_seen: string; last_seen: string; opens: number; days_active: number; days_last7: number } | null };
type Code = { code: string; app: string; plan: string; days: number | null; max_uses: number | null; used: number; active: boolean; note: string | null };
type Pending = { email: string; app: string; plan: string; expires_at: string | null };
type Thread = { user_id: string; app: string; status: string; last_at: string; last_sender: string; admin_unread: number; email: string | null };
type Msg = { id: string; sender: string; body: string; created_at: string };

export async function call<T>(action: Record<string, unknown>): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("請重新登入");
  const res = await fetch("/api/members", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify(action),
  });
  if (res.status === 401) throw new Error("請重新登入");
  if (!res.ok) throw new Error("出錯了，請再試一次");
  return (await res.json()) as T;
}

const PLAN: Record<string, string> = { lifetime: "終身免費", trial: "試用", monthly: "月費", yearly: "年費", founder: "創始會員" };
const SOURCE: Record<string, string> = { stripe: "付費", gift: "你送的", invite: "邀請碼", founder: "創始", legacy: "舊用戶", beta: "測試期加入" };
function ago(s: string | null) {
  if (!s) return "從沒打開";
  const m = Math.round((Date.now() - Date.parse(s)) / 60000);
  if (m < 60) return `${Math.max(m, 1)} 分鐘前`;
  if (m < 1440) return `${Math.round(m / 60)} 小時前`;
  return `${Math.round(m / 1440)} 天前`;
}
function usage(a: Member["activity"]): { label: string; tone: string } {
  if (!a) return { label: "註冊了但沒用", tone: "bg-sig-grey-bg" };
  const idle = (Date.now() - Date.parse(a.last_seen)) / 864e5;
  if (a.days_last7 >= 3) return { label: "常用", tone: "bg-sig-green-bg" };
  if (idle <= 7) return { label: "這週有用", tone: "bg-sig-yellow-bg" };
  return { label: `${Math.round(idle)} 天沒來`, tone: "bg-sig-red-bg" };
}
const day = (s: string | null) => (s ? s.slice(0, 10) : "—");

export function MembersPanel() {
  const [apps, setApps] = useState<AppRow[] | null>(null);
  const [notConnected, setNotConnected] = useState(false);
  const [app, setApp] = useState<string>("little-landing");
  const [view, setView] = useState<"members" | "gift" | "codes" | "support">("members");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setErr("");
    try {
      const r = await call<AppRow[] | { notConnected: true }>({ kind: "overview" });
      if (!Array.isArray(r)) { setNotConnected(true); return; }
      setApps(r);
    } catch (e) { setErr((e as Error).message); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  if (notConnected)
    return <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">會員總後台還沒接上：HQ 的 Cloudflare Worker 還沒設定 HUB_SERVICE_KEY。</p>;

  return (
    <div className="space-y-4">
      {err && <p className="text-sm text-destructive">{err}</p>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {(apps ?? []).map((a) => (
          <button key={a.id} type="button" onClick={() => setApp(a.id)}
            className={cn("rounded-2xl border p-4 text-left transition", app === a.id ? "border-primary bg-primary/5" : "border-border bg-card hover:bg-accent")}>
            <p className="font-bold">{a.name}</p>
            <div className="mt-2 grid grid-cols-4 gap-1.5 text-center">
              {[["今天在用", a.activeToday], ["7 天內", a.active7], ["回訪 2 天+", a.returning], ["用過的人", a.users]].map(([l, v]) => (
                <div key={l as string} className="rounded-lg bg-primary/10 p-1.5"><p className="text-[11px] text-muted-foreground">{l}</p><p className="text-lg font-bold tabular-nums">{v}</p></div>
              ))}
            </div>
            <div className="mt-1.5 grid grid-cols-4 gap-1.5 text-center">
              {[["付費", a.paying], ["免費", a.free], ["註冊", a.signups], ["本月新", a.newThisMonth]].map(([l, v]) => (
                <div key={l as string} className="rounded-lg bg-muted p-1.5"><p className="text-[11px] text-muted-foreground">{l}</p><p className="text-lg font-bold tabular-nums">{v}</p></div>
              ))}
            </div>
            {a.openSupport > 0 && <p className="mt-2 text-sm font-semibold text-sig-red">{a.openSupport} 則客服未處理</p>}
          </button>
        ))}
        {!apps && !err && <p className="text-sm text-muted-foreground">載入中…</p>}
      </div>

      <div className="flex flex-wrap gap-2">
        {([["members", "名單", Users], ["gift", "送免費", Gift], ["codes", "邀請碼", KeyRound], ["support", "客服", MessageSquare]] as const).map(([k, l, Icon]) => (
          <button key={k} type="button" onClick={() => setView(k)}
            className={cn("inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold", view === k ? "border-transparent bg-foreground text-background" : "border-border bg-card hover:bg-accent")}>
            <Icon className="h-4 w-4" />{l}
          </button>
        ))}
        <button type="button" onClick={() => void load()} aria-label="重新整理" className="ml-auto grid h-10 w-10 place-items-center rounded-full border border-border hover:bg-accent"><RefreshCw className="h-4 w-4" /></button>
      </div>

      {view === "members" && <MemberList app={app} onChange={load} />}
      {view === "gift" && <GiftForm apps={apps ?? []} app={app} onDone={load} />}
      {view === "codes" && <Codes apps={apps ?? []} app={app} />}
      {view === "support" && <Support />}
    </div>
  );
}

function MemberList({ app, onChange }: { app: string; onChange: () => void }) {
  const [rows, setRows] = useState<Member[] | null>(null);
  const [q, setQ] = useState("");
  const load = useCallback(() => { setRows(null); call<Member[]>({ kind: "members", app }).then(setRows).catch((e) => toast.error((e as Error).message)); }, [app]);
  useEffect(load, [load]);
  const list = (rows ?? []).filter((m) => !q || (m.email ?? "").toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-2">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜尋 email" aria-label="搜尋 email"
        className="h-11 w-full rounded-xl border border-border bg-card px-3 text-sm focus:border-primary focus:outline-hidden" />
      {!rows && <p className="text-sm text-muted-foreground">載入中…</p>}
      {rows && list.length === 0 && <p className="text-sm text-muted-foreground">還沒有會員。</p>}
      <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
        {list.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{m.email ?? "（沒有 email）"}</p>
              <p className="text-xs text-muted-foreground">
                加入 {day(m.created_at)} · 最後使用 {ago(m.activity?.last_seen ?? null)}
                {m.activity ? ` · 用過 ${m.activity.days_active} 天、開了 ${m.activity.opens} 次 · 近 7 天 ${m.activity.days_last7} 天` : ""}
              </p>
            </div>
            <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", usage(m.activity).tone)}>{usage(m.activity).label}</span>
            {m.access ? (
              <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold">
                {PLAN[m.access.plan] ?? m.access.plan} · {SOURCE[m.access.source] ?? m.access.source}{m.access.expires_at ? ` · 到 ${day(m.access.expires_at)}` : ""}
              </span>
            ) : <span className="rounded-full bg-sig-grey-bg px-2.5 py-1 text-xs">免費版</span>}
            {m.access && (m.access.source === "gift" || m.access.source === "invite") && (
              <button type="button" className="h-9 rounded-lg border border-border px-2.5 text-xs hover:bg-accent"
                onClick={async () => { if (!confirm(`收回 ${m.email} 的${PLAN[m.access!.plan] ?? ""}？`)) return; await call({ kind: "revoke", account_id: m.id, app }); toast.success("已收回"); load(); onChange(); }}>
                收回
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function AppSelect({ apps, value, onChange }: { apps: AppRow[]; value: string; onChange: (v: string) => void }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} aria-label="App" className="h-11 rounded-xl border border-border bg-card px-3 text-sm">
      {apps.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
    </select>
  );
}

function GiftForm({ apps, app, onDone }: { apps: AppRow[]; app: string; onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [to, setTo] = useState(app);
  const [plan, setPlan] = useState<"lifetime" | "trial">("lifetime");
  const [days, setDays] = useState(30);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<Pending[]>([]);
  const loadPending = useCallback(() => { call<{ pending: Pending[] }>({ kind: "invites" }).then((r) => setPending(r.pending)).catch(() => {}); }, []);
  useEffect(loadPending, [loadPending]);
  return (
    <div className="space-y-3">
      <form className="space-y-2 rounded-2xl border border-border bg-card p-4" onSubmit={async (e) => {
        e.preventDefault(); setBusy(true);
        try {
          const r = await call<{ pending: boolean }>({ kind: "grant", email, app: to, plan, days });
          toast.success(r.pending ? "已記下：對方用這個 email 註冊就自動開通" : "已開通");
          setEmail(""); loadPending(); onDone();
        } catch (er) { toast.error((er as Error).message); }
        setBusy(false);
      }}>
        <p className="font-semibold">送朋友免費使用</p>
        <p className="text-sm text-muted-foreground">還沒註冊也可以先送，對方用同一個 email 登入就自動開通。不用付款。</p>
        <label className="block text-sm font-semibold" htmlFor="gift-email">朋友的 email</label>
        <input id="gift-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="h-11 w-full rounded-xl border border-border bg-background px-3" />
        <div className="flex flex-wrap gap-2">
          <AppSelect apps={apps} value={to} onChange={setTo} />
          <select value={plan} onChange={(e) => setPlan(e.target.value as "lifetime" | "trial")} aria-label="方案" className="h-11 rounded-xl border border-border bg-card px-3 text-sm">
            <option value="lifetime">終身免費</option><option value="trial">試用（天數）</option>
          </select>
          {plan === "trial" && <input type="number" min={1} max={365} value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="天數" className="h-11 w-24 rounded-xl border border-border bg-background px-3" />}
        </div>
        <button disabled={busy} className="h-11 rounded-xl bg-primary px-5 font-semibold text-primary-foreground disabled:opacity-60">送出</button>
      </form>
      {pending.length > 0 && (
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="mb-2 font-semibold">已送出、等對方註冊</p>
          <ul className="space-y-1 text-sm">{pending.map((p) => <li key={p.email + p.app}>{p.email} · {apps.find((a) => a.id === p.app)?.name ?? p.app} · {PLAN[p.plan] ?? p.plan}</li>)}</ul>
        </div>
      )}
    </div>
  );
}

function Codes({ apps, app }: { apps: AppRow[]; app: string }) {
  const [codes, setCodes] = useState<Code[]>([]);
  const [code, setCode] = useState("");
  const [to, setTo] = useState(app);
  const [plan, setPlan] = useState<"lifetime" | "trial">("lifetime");
  const [days, setDays] = useState(30);
  const [max, setMax] = useState(20);
  const load = useCallback(() => { call<{ codes: Code[] }>({ kind: "invites" }).then((r) => setCodes(r.codes)).catch((e) => toast.error((e as Error).message)); }, []);
  useEffect(load, [load]);
  return (
    <div className="space-y-3">
      <form className="space-y-2 rounded-2xl border border-border bg-card p-4" onSubmit={async (e) => {
        e.preventDefault();
        try { await call({ kind: "invite_create", code, app: to, plan, days, max_uses: max }); toast.success("邀請碼已建立"); setCode(""); load(); }
        catch (er) { toast.error((er as Error).message); }
      }}>
        <p className="font-semibold">新增邀請碼</p>
        <p className="text-sm text-muted-foreground">把碼傳給一群朋友，他們在 App 的家長區輸入就開通。</p>
        <input required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="例如 LANDING-FRIENDS" aria-label="邀請碼" className="h-11 w-full rounded-xl border border-border bg-background px-3 uppercase" />
        <div className="flex flex-wrap gap-2">
          <AppSelect apps={apps} value={to} onChange={setTo} />
          <select value={plan} onChange={(e) => setPlan(e.target.value as "lifetime" | "trial")} aria-label="方案" className="h-11 rounded-xl border border-border bg-card px-3 text-sm">
            <option value="lifetime">終身免費</option><option value="trial">試用（天數）</option>
          </select>
          {plan === "trial" && <input type="number" min={1} max={365} value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="天數" className="h-11 w-24 rounded-xl border border-border bg-background px-3" />}
          <label className="flex items-center gap-2 text-sm">最多<input type="number" min={1} max={1000} value={max} onChange={(e) => setMax(Number(e.target.value))} className="h-11 w-20 rounded-xl border border-border bg-background px-3" />人</label>
        </div>
        <button className="h-11 rounded-xl bg-primary px-5 font-semibold text-primary-foreground">建立</button>
      </form>
      <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
        {codes.length === 0 && <li className="p-3 text-sm text-muted-foreground">還沒有邀請碼。</li>}
        {codes.map((c) => (
          <li key={c.code} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="font-mono font-semibold">{c.code}</p>
              <p className="text-xs text-muted-foreground">{apps.find((a) => a.id === c.app)?.name ?? c.app} · {PLAN[c.plan] ?? c.plan}{c.days ? ` ${c.days} 天` : ""} · 已用 {c.used}/{c.max_uses ?? "∞"}</p>
            </div>
            <button type="button" className="h-9 rounded-lg border border-border px-2.5 text-xs hover:bg-accent"
              onClick={async () => { await call({ kind: "invite_toggle", code: c.code, active: !c.active }); load(); }}>
              {c.active ? "停用" : "啟用"}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Support() {
  const [all, setAll] = useState(false);
  const [threads, setThreads] = useState<Thread[] | null>(null);
  const [open, setOpen] = useState<Thread | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [reply, setReply] = useState("");
  const load = useCallback(() => { call<Thread[]>({ kind: "support", status: all ? "all" : "open" }).then(setThreads).catch((e) => toast.error((e as Error).message)); }, [all]);
  useEffect(load, [load]);
  const openThread = async (t: Thread) => { setOpen(t); setMsgs(await call<Msg[]>({ kind: "support_thread", user_id: t.user_id })); };
  if (open) return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
      <button type="button" onClick={() => { setOpen(null); load(); }} className="text-sm text-primary underline">← 回客服列表</button>
      <p className="font-semibold">{open.email ?? open.user_id} · {open.app}</p>
      <ul className="max-h-96 space-y-2 overflow-y-auto">
        {msgs.map((m) => (
          <li key={m.id} className={cn("max-w-[85%] rounded-2xl px-3 py-2 text-sm", m.sender === "admin" ? "ml-auto bg-primary text-primary-foreground" : "bg-muted")}>
            {m.body}<span className="mt-1 block text-[11px] opacity-70">{m.created_at.slice(0, 16).replace("T", " ")}</span>
          </li>
        ))}
      </ul>
      <form className="flex gap-2" onSubmit={async (e) => {
        e.preventDefault(); if (!reply.trim()) return;
        try { await call({ kind: "support_reply", user_id: open.user_id, body: reply }); setReply(""); setMsgs(await call<Msg[]>({ kind: "support_thread", user_id: open.user_id })); }
        catch (er) { toast.error((er as Error).message); }
      }}>
        <textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={2} aria-label="回覆" placeholder="回覆會出現在對方 App 的客服對話裡" className="min-w-0 flex-1 rounded-xl border border-border bg-background p-2 text-sm" />
        <button className="h-11 self-end rounded-xl bg-primary px-4 font-semibold text-primary-foreground">回覆</button>
      </form>
    </div>
  );
  return (
    <div className="space-y-2">
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} />顯示已處理的</label>
      <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
        {threads?.length === 0 && <li className="p-3 text-sm text-muted-foreground">沒有待回的客服訊息。</li>}
        {(threads ?? []).map((t) => (
          <li key={t.user_id}>
            <button type="button" onClick={() => void openThread(t)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-accent">
              <span className="min-w-0 flex-1 truncate font-semibold">{t.email ?? t.user_id}</span>
              <span className="text-xs text-muted-foreground">{t.app} · {t.last_at.slice(0, 10)}</span>
              {t.admin_unread > 0 && <span className="rounded-full bg-sig-red px-2 text-xs font-bold text-white">{t.admin_unread}</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
