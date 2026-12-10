// 額度模式（pcc_meta key 'credit_mode'）：今日頁頂部一眼看得到。沒有資料就只不顯示，不擋頁面。
import { useQuery } from "@tanstack/react-query";
import { Zap, Leaf } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

type Groups = Record<string, string>;
interface CreditMode { mode?: string; since?: string; reason?: string; paused_by_watchdog?: unknown[]; A?: Groups; B?: Groups; C?: Groups; }

export function CreditModeBanner() {
  const { user, ready } = useAuth();
  const q = useQuery({
    queryKey: ["pcc", user?.id, "pcc_meta", "credit_mode"], enabled: ready && Boolean(user), staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("pcc_meta").select("value").eq("key", "credit_mode").maybeSingle();
      if (error) throw new Error(error.message);
      return (data?.value ?? null) as CreditMode | null;
    },
  });
  const v = q.data;
  if (q.error || !v || !v.mode) return null;

  const eco = v.mode !== "normal";
  const names: Record<string, string> = { ...(v.A ?? {}), ...(v.B ?? {}), ...(v.C ?? {}) };
  const paused = (v.paused_by_watchdog ?? []).map((x) => {
    if (typeof x === "string") return names[x] ?? x;
    if (x && typeof x === "object") {
      const o = x as { id?: string; name?: string };
      return o.name ?? (o.id ? names[o.id] ?? o.id : "");
    }
    return "";
  }).filter(Boolean);
  const Icon = eco ? Leaf : Zap;

  return (
    <div className={cn("flex items-start gap-3 rounded-2xl p-3.5 text-sm", eco ? "bg-amber-100 text-amber-950 ring-1 ring-amber-500" : "bg-st-almost-bg text-st-almost-fg")} role="status" aria-label="額度模式">
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 space-y-0.5">
        <p className="font-semibold">{eco ? "額度模式：省電" : "額度模式：正常"}</p>
        <p className="text-xs opacity-85">
          {eco ? "省電時 B、C 類排程會跳過" : "全部排程照常跑"}{v.since ? ` · 自 ${v.since.slice(5).replace("-", "/")}` : ""}
        </p>
        {paused.length > 0 && <p className="text-xs font-medium">被看門狗暫停：{paused.join("、")}</p>}
      </div>
    </div>
  );
}
