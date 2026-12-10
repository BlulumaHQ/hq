// Venture Factory (Dec 10 2026): the 300 business opportunities from the ChatGPT 「商業機會盤點」 chat,
// each with its track (A 全自動 / B 先養 / 之後 / 現有) and status. Data: pcc_ventures (300 rows).
// Work on them is tracked as pcc_tasks under project 'venture-studio'. Rules: sony-knowledge-base/projects/venture-factory.md
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

export interface VentureRow { num: number; grp: string; cat: number; name: string; track: string; cluster: string | null; existing: string | null; status: string; }

const CATS: Record<number, string> = {
  1: "自媒體與內容變現", 2: "數位商品", 3: "教育與知識經濟", 4: "Affiliate 聯盟行銷", 5: "電子商務", 6: "AI 內容與創意資產",
  7: "SaaS 軟體訂閱", 8: "AI Agent 與企業自動化", 9: "Micro SaaS 與小型工具", 10: "資料與 API 變現", 11: "網路基礎設施",
  12: "Marketplace 交易平台", 13: "Lead Generation 名單經濟", 14: "Directory 與搜尋平台", 15: "人力資源與專業媒合",
  16: "房地產 PropTech", 17: "旅遊與住宿", 18: "汽車產業", 19: "租賃經濟", 20: "智慧財產權", 21: "群眾募資與企業服務",
  22: "數位資產買賣", 23: "代理、經銷與批發", 24: "醫療與健康科技", 25: "餐飲與食品科技", 26: "建築與工程科技",
  27: "收藏、娛樂與遊戲", 28: "個人及家庭消費服務", 29: "循環經濟與特殊商業機會", 30: "B2B 利基市場",
};
// track: A = AI 全自動, B = 先養社群和名單（要你本人）, L = 之後（要本金）, E = 你已經在做
const TRACK: Record<string, { label: string; cls: string }> = {
  A: { label: "A 全自動", cls: "bg-sky-100 text-sky-800" },
  B: { label: "B 先養", cls: "bg-violet-100 text-violet-800" },
  L: { label: "之後", cls: "bg-muted text-muted-foreground" },
  E: { label: "已在做", cls: "bg-st-almost-bg text-st-almost-fg" },
};
type Filter = "all" | "batch" | "A" | "B" | "E" | "L";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "batch", label: "第 1 批" }, { id: "A", label: "A 全自動" }, { id: "B", label: "B 先養" }, { id: "E", label: "已在做" }, { id: "L", label: "之後" }, { id: "all", label: "全部 300" },
];

export function useVentures() {
  const { user, ready } = useAuth();
  return useQuery({
    queryKey: ["pcc", user?.id, "pcc_ventures"], enabled: ready && Boolean(user), staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("pcc_ventures").select("num,grp,cat,name,track,cluster,existing,status").order("num");
      if (error) throw new Error(error.message);
      return (data ?? []) as VentureRow[];
    },
  });
}

const match = (v: VentureRow, f: Filter) => f === "all" || (f === "batch" ? v.status === "1" : v.track === f);

export function VentureBoard() {
  const q = useVentures();
  const [filter, setFilter] = useState<Filter>("batch");
  const loaded = Boolean(q.data?.length);
  useEffect(() => {
    if (loaded && typeof window !== "undefined" && window.location.hash === "#venture") {
      requestAnimationFrame(() => document.getElementById("venture")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
  }, [loaded]);
  if (q.error || !q.data?.length) return null;
  const all = q.data;
  const count = (f: Filter) => all.filter((v) => match(v, f)).length;
  const shown = all.filter((v) => match(v, filter));
  const cats = [...new Set(shown.map((v) => v.cat))];

  return (
    <section id="venture" className="scroll-mt-24 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold">Venture Factory · 300 商機</h2>
        <Link to="/project/$id" params={{ id: "venture-studio" }} className="text-sm text-primary">看任務和進度 →</Link>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">AI 自動孵化：A 全自動上架賣；B 先做內容、社群和等候名單，等你開門；已在做的不重複開；要本金的放之後。</p>

      <div className="-mx-4 mt-3 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="inline-flex gap-1.5">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" onClick={() => setFilter(f.id)}
              className={cn("h-9 whitespace-nowrap rounded-full border px-3.5 text-sm", filter === f.id ? "border-ink bg-ink text-ink-foreground" : "border-border hover:bg-accent")}>
              {f.label} {f.id !== "all" && <span className="tabular-nums opacity-70">{count(f.id)}</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 space-y-2">
        {cats.map((c) => {
          const items = shown.filter((v) => v.cat === c);
          return (
            <details key={c} open={filter === "batch"} className="group rounded-xl border border-border">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5">
                <span className="font-medium">{String(c).padStart(2, "0")} {CATS[c]}</span>
                <span className="text-xs text-muted-foreground">{items.length} 個 <span className="inline-block transition-transform group-open:rotate-90">›</span></span>
              </summary>
              <ul className="divide-y divide-border border-t border-border">
                {items.map((v) => {
                  const t = TRACK[v.track] ?? TRACK["L"]!;
                  return (
                    <li key={v.num} className="flex flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2 text-sm">
                      <span className="w-8 shrink-0 tabular-nums text-xs text-muted-foreground">{String(v.num).padStart(3, "0")}</span>
                      <span className="min-w-0 flex-1">{v.name}</span>
                      {v.status === "1" && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">第 1 批{v.cluster ? `·${v.cluster}` : ""}</span>}
                      {v.existing ? <span className={cn("rounded-full px-2 py-0.5 text-xs", t.cls)}>已在做·{v.existing}</span> : <span className={cn("rounded-full px-2 py-0.5 text-xs", t.cls)}>{t.label}</span>}
                    </li>
                  );
                })}
              </ul>
            </details>
          );
        })}
      </div>
    </section>
  );
}
