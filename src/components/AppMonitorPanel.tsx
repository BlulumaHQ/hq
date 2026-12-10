import { useCallback, useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { call } from "@/components/MembersPanel";
import type { SiteRow } from "@/data/monitor-store";
import { cn } from "@/lib/utils";

/** App 監控: every app on the shared member hub in one list — online, errors, users, support. */

type AppRow = {
  id: string; name: string; url: string | null; beta_until: string | null;
  signups: number; activeToday: number; active7: number; paying: number; openSupport: number;
};
type ErrRow = { id: number; app: string; kind: string; message: string; url: string | null; ua: string | null; count: number; first_seen: string; last_seen: string };
type Light = "red" | "yellow" | "green" | "grey";

const DOT: Record<Light, string> = { red: "bg-sig-red", yellow: "bg-sig-yellow", green: "bg-sig-green", grey: "bg-muted-foreground/40" };

function host(url: string | null) {
  try { return url ? new URL(url).host : ""; } catch { return ""; }
}
function ago(s: string) {
  const m = Math.round((Date.now() - Date.parse(s)) / 60000);
  if (m < 60) return `${Math.max(m, 1)} 分鐘前`;
  if (m < 1440) return `${Math.round(m / 60)} 小時前`;
  return `${Math.round(m / 1440)} 天前`;
}

export function AppMonitorPanel({ sites }: { sites: SiteRow[] }) {
  const [apps, setApps] = useState<AppRow[] | null>(null);
  const [errors, setErrors] = useState<ErrRow[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const [a, e] = await Promise.all([
        call<AppRow[] | { notConnected: true }>({ kind: "overview" }),
        call<ErrRow[]>({ kind: "errors" }),
      ]);
      if (!Array.isArray(a)) { setFailed(true); return; }
      setApps(a);
      setErrors(Array.isArray(e) ? e : []);
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  if (failed) return null;
  if (!apps) return <div className="panel p-6 text-sm text-muted-foreground">App 監控載入中…</div>;

  const day = Date.now() - 864e5;
  const rows = apps.map((app) => {
    const site = sites.find((s) => s.domain === host(app.url));
    const errs = errors.filter((e) => e.app === app.id);
    const recent = errs.filter((e) => Date.parse(e.last_seen) > day).reduce((n, e) => n + e.count, 0);
    let light: Light = site ? (site.status as Light) : "grey";
    if (light === "green" && (recent > 0 || app.openSupport > 0)) light = "yellow";
    const notes: string[] = [];
    if (site?.status === "red") notes.push("打不開");
    if (!site) notes.push("還沒監控上線狀態");
    if (recent) notes.push(`24 小時內 ${recent} 次錯誤`);
    if (app.openSupport) notes.push(`${app.openSupport} 則客服沒回`);
    return { app, site, errs, light, notes };
  });
  const order: Record<Light, number> = { red: 0, yellow: 1, grey: 2, green: 3 };
  rows.sort((a, b) => order[a.light] - order[b.light] || b.app.active7 - a.app.active7);
  const bad = rows.filter((r) => r.light === "red" || r.light === "yellow").length;

  const resolve = async (id: number) => {
    try {
      await call({ kind: "error_resolve", id });
      setErrors((list) => list.filter((e) => e.id !== id));
      toast.success("標成已處理");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <section id="apps" className="scroll-mt-24">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h2 className="text-xs font-semibold tracking-wide text-muted-foreground">App 監控 · {apps.length} 個 App</h2>
        <span className="text-xs text-muted-foreground">{bad ? `${bad} 個要看一下` : "全部正常"}</span>
      </div>
      <div className="panel overflow-hidden p-0">
        <ul className="divide-y divide-border">
          {rows.map(({ app, errs, light, notes }) => (
            <li key={app.id}>
              <button
                type="button"
                onClick={() => setOpen(open === app.id ? null : app.id)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted/50"
              >
                <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", DOT[light])} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{app.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{notes.length ? notes.join(" · ") : "正常"}</p>
                </div>
                <div className="grid shrink-0 grid-cols-3 gap-3 text-right text-xs tabular-nums">
                  <div><p className="font-semibold text-foreground">{app.activeToday}</p><p className="text-muted-foreground">今天</p></div>
                  <div><p className="font-semibold text-foreground">{app.active7}</p><p className="text-muted-foreground">7 天</p></div>
                  <div><p className="font-semibold text-foreground">{app.signups}</p><p className="text-muted-foreground">註冊</p></div>
                </div>
              </button>
              {open === app.id && (
                <div className="space-y-2 bg-muted/30 px-4 pb-4 pt-1 text-xs">
                  <div className="flex flex-wrap gap-3 text-muted-foreground">
                    {app.url && (
                      <a href={app.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-foreground underline-offset-2 hover:underline">
                        打開 App <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <span>付費 {app.paying}</span>
                    {app.beta_until && <span>免費測試到 {app.beta_until.slice(0, 10)}</span>}
                  </div>
                  {errs.length === 0 ? (
                    <p className="text-muted-foreground">沒有錯誤紀錄</p>
                  ) : (
                    <ul className="space-y-2">
                      {errs.slice(0, 10).map((e) => (
                        <li key={e.id} className="rounded-lg border border-border bg-card p-2.5">
                          <p className="break-words font-mono text-[11px]">{e.message}</p>
                          <div className="mt-1.5 flex items-center justify-between gap-2 text-muted-foreground">
                            <span>{e.count} 次 · 最近 {ago(e.last_seen)}</span>
                            <button type="button" onClick={() => void resolve(e.id)} className="rounded-md border px-2 py-1 hover:bg-muted">已處理</button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
