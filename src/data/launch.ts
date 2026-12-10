// 開業總表 (Dec 10 2026): one row per company / client / product in pcc_launch, st1..st7 =
// the 7 stages of the 開業 SOP (doc "Bluluma 開業 SOP 總手冊"). 開業檢查員 updates it weekly.
// Browser-only, RLS limits the table to Sony.
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import type { Signal } from "@/lib/companies";

export const STAGES = ["身份", "門面", "帳號", "Citation", "養社群", "SEO", "廣告"] as const;
export const SOP_URL = "https://claude.ai/artifact/5RurEjP3YywJn69yUQ7WjZ";

export type LaunchStatus = "done" | "doing" | "need_sony" | "blocked" | "todo" | "skip" | "wait";
/** pro = 正式公司（Sony 回覆粉絲）· grow = 培養區（自己的產品＋300 實驗，同樣全套，AI 全自動）· client = 付費客戶（只做付費範圍） */
export type Tier = "pro" | "grow" | "client";

export interface LaunchRow {
  id: string;
  name: string;
  tier: Tier;
  kind: "own" | "client" | "product" | "venture";
  st1: LaunchStatus;
  st2: LaunchStatus;
  st3: LaunchStatus;
  st4: LaunchStatus;
  st5: LaunchStatus;
  st6: LaunchStatus;
  st7: LaunchStatus;
  notes: Record<string, string> | null;
  /** Brand whose social accounts promote this row. */
  brand: string | null;
  /** Sub-brand proposed by 開業檢查員, waiting for Sony. */
  brand_proposed: string | null;
  /** Industry category on apps.bluluma.com (Bluluma Apps products). */
  category: string | null;
  next_step: string | null;
  owner: string | null;
  sort: number | null;
  updated_at: string;
}

/** Status → signal colour (HQ only uses red / yellow / green / grey) + a short word for the cell. */
export const STATUS: Record<LaunchStatus, { s: Signal; word: string; label: string }> = {
  done: { s: "green", word: "完成", label: "完成" },
  doing: { s: "yellow", word: "進行", label: "進行中" },
  need_sony: { s: "yellow", word: "要你", label: "等 Sony（已排開帳號時段）" },
  blocked: { s: "red", word: "卡住", label: "卡住" },
  todo: { s: "grey", word: "未做", label: "還沒開始" },
  skip: { s: "grey", word: "—", label: "這個等級不用做" },
  wait: { s: "grey", word: "等", label: "刻意等待" },
};

export const stageStatus = (r: LaunchRow, i: number) =>
  r[`st${i + 1}` as keyof LaunchRow] as LaunchStatus;

/** Pure: stages that count (not skipped / waiting) and how many are done. */
export function progress(r: LaunchRow) {
  const all = STAGES.map((_, i) => stageStatus(r, i));
  const counted = all.filter((s) => s !== "skip" && s !== "wait");
  const done = counted.filter((s) => s === "done").length;
  return { done, total: counted.length };
}

/** Pure: everything waiting on Sony, across rows, for the 「需要你」 strip. */
export function needSony(rows: LaunchRow[]) {
  return rows.flatMap((r) =>
    STAGES.flatMap((stage, i) =>
      stageStatus(r, i) === "need_sony"
        ? [{ id: r.id, name: r.name, stage, note: r.notes?.[`st${i + 1}`] ?? "" }]
        : [],
    ),
  );
}

/** Pure: proposed sub-brands with the products waiting for each, for the 「等你批准」 strip. */
export function proposals(rows: LaunchRow[]) {
  const m = new Map<string, string[]>();
  for (const r of rows) {
    if (!r.brand_proposed) continue;
    m.set(r.brand_proposed, [...(m.get(r.brand_proposed) ?? []), r.name]);
  }
  return [...m.entries()].map(([brand, names]) => ({ brand, names }));
}

async function load() {
  if (typeof window === "undefined") throw new Error("資料僅在登入後於瀏覽器讀取");
  const { data, error } = await supabase
    .from("pcc_launch")
    .select("*")
    .order("sort", { ascending: true });
  if (error) throw new Error(`pcc_launch: ${error.message}`);
  return (data ?? []) as LaunchRow[];
}

export function useLaunch() {
  const { user, ready } = useAuth();
  return useQuery({
    queryKey: ["pcc", user?.id, "launch"],
    queryFn: load,
    enabled: ready && Boolean(user),
    staleTime: 5 * 60_000,
    retry: 1,
  });
}
