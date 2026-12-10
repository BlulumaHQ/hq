// 開業總表 on the 公司 page: every company / client / product × the 7 開業 SOP stages.
// Tap a cell to see the note behind its status. Data: pcc_launch (see src/data/launch.ts).
import { useState } from "react";
import {
  needSony,
  proposals,
  progress,
  SOP_URL,
  STAGES,
  STATUS,
  stageStatus,
  useLaunch,
  type LaunchRow,
  type Tier,
} from "@/data/launch";
import { SIGNAL } from "@/lib/companies";
import { SignalDot } from "@/components/hq3";
import { cn } from "@/lib/utils";

const TIERS: { id: Tier; label: string }[] = [
  { id: "pro", label: "正式公司 · 你親自回覆粉絲" },
  { id: "grow", label: "培養區 · AI 全自動，社群跟所屬品牌走（你偶爾 po 文）" },
  { id: "client", label: "付費客戶 · 只做付費範圍" },
];

export function LaunchBoard() {
  const q = useLaunch();
  const [open, setOpen] = useState<{ row: LaunchRow; i: number } | null>(null);
  if (q.error) return <p className="text-sm text-sig-red">開業總表讀不到：{q.error.message}</p>;
  if (!q.data) return null;
  const rows = q.data;
  const waiting = needSony(rows);
  const props = proposals(rows);
  const blocked = rows.reduce(
    (n, r) => n + STAGES.filter((_, i) => stageStatus(r, i) === "blocked").length,
    0,
  );

  return (
    <section className="panel space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">開業總表</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            每間公司走 7 關，開業檢查員每週一更新 · {blocked} 格卡住 · {waiting.length} 格等你
          </p>
        </div>
        <a
          href={SOP_URL}
          target="_blank"
          rel="noreferrer"
          className="text-sm font-semibold text-primary hover:underline"
        >
          開業 SOP 手冊 ↗
        </a>
      </div>

      {waiting.length > 0 && (
        <div className="rounded-xl bg-sig-yellow-bg p-3 text-sm">
          <p className="font-semibold">需要你（下次開帳號時段）</p>
          <ul className="mt-1 space-y-0.5">
            {waiting.map((w) => (
              <li key={`${w.id}-${w.stage}`}>
                {w.name} · {w.stage}
                {w.note ? <span className="text-muted-foreground"> — {w.note}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      )}

      {props.length > 0 && (
        <div className="rounded-xl bg-muted p-3 text-sm">
          <p className="font-semibold">子品牌提案（等你批准）</p>
          <ul className="mt-1 space-y-1">
            {props.map((p) => (
              <li key={p.brand}>
                <span className="font-semibold">{p.brand}</span>
                <span className="text-muted-foreground">
                  ：{p.names.length} 個產品 · {p.names.join("、")}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {TIERS.map((t) => {
        const list = rows.filter((r) => r.tier === t.id);
        if (!list.length) return null;
        return (
          <div key={t.id}>
            <p className="mb-1.5 text-xs font-semibold tracking-wide text-muted-foreground">
              {t.label}
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-separate border-spacing-1 text-sm">
                <thead>
                  <tr className="text-xs text-muted-foreground">
                    <th className="sticky left-0 bg-card text-left font-semibold">公司</th>
                    {STAGES.map((s, i) => (
                      <th key={s} className="font-semibold">
                        {i + 1} {s}
                      </th>
                    ))}
                    <th className="font-semibold">進度</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((r) => {
                    const p = progress(r);
                    return (
                      <tr key={r.id}>
                        <td className="sticky left-0 max-w-[11rem] bg-card pr-2 font-semibold">
                          <span className="block truncate">{r.name}</span>
                          {r.brand && r.tier !== "pro" && (
                            <span className="block truncate text-xs font-normal text-muted-foreground">
                              品牌：{r.brand}
                              {r.category ? ` · ${r.category}` : ""}
                              {r.brand_proposed ? ` → 提案 ${r.brand_proposed}` : ""}
                            </span>
                          )}
                          {r.next_step && (
                            <span className="block truncate text-xs font-normal text-muted-foreground">
                              下一步：{r.next_step}
                            </span>
                          )}
                        </td>
                        {STAGES.map((s, i) => {
                          const st = STATUS[stageStatus(r, i)];
                          const active = open?.row.id === r.id && open.i === i;
                          return (
                            <td key={s} className="p-0">
                              <button
                                type="button"
                                onClick={() => setOpen(active ? null : { row: r, i })}
                                title={st.label}
                                className={cn(
                                  "flex w-full items-center justify-center gap-1 rounded-lg px-1.5 py-2 text-xs font-semibold",
                                  SIGNAL[st.s].cell,
                                  active && "ring-2 ring-foreground/40",
                                )}
                              >
                                <SignalDot s={st.s} />
                                {st.word}
                              </button>
                            </td>
                          );
                        })}
                        <td className="text-center text-xs tabular-nums text-muted-foreground">
                          {p.done}/{p.total}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}

      {open && (
        <div className="rounded-xl bg-muted p-3 text-sm">
          <p className="font-semibold">
            {open.row.name} · 第 {open.i + 1} 關 {STAGES[open.i]}：
            {STATUS[stageStatus(open.row, open.i)].label}
          </p>
          <p className="mt-1 text-muted-foreground">
            {open.row.notes?.[`st${open.i + 1}`] || "沒有備註。"}
          </p>
        </div>
      )}
    </section>
  );
}
