import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { requireSignedIn } from "@/lib/auth";
import { useStore } from "@/data/store";
import { useBizWeekly, type BizRow } from "@/data/biz-weekly";
import { LINEUP } from "@/data/product-lineup";
import { COMPANIES, SIGNAL, trendSignal, worst, type Company, type Signal } from "@/lib/companies";
import { ColourCard, SignalDot, SignalLegend, TodoList } from "@/components/hq3";
import { DataError, DataSkeleton } from "@/components/DataState";
import { LaunchBoard } from "@/components/LaunchBoard";
import { MASK, RevealButton } from "@/components/ui-bits";
import type { Project } from "@/data/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/companies")({
  ssr: false,
  beforeLoad: requireSignedIn,
  head: () => ({
    meta: [
      { title: "公司 KPI 週報 · Bluluma HQ" },
      {
        name: "description",
        content: "5 家公司每週的收入、leads、成交和該做的事，紅黃綠一眼看懂。",
      },
      { property: "og:title", content: "公司 KPI 週報 · Bluluma HQ" },
    ],
  }),
  component: CompaniesPage,
});

const md = (iso: string) => `${+iso.slice(5, 7)}/${+iso.slice(8, 10)}`;

function money(v: number | null | undefined, shown: boolean, currency = "CAD") {
  if (v == null) return "—";
  if (!shown) return MASK;
  return new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(v);
}
const num = (v: number | null | undefined) => (v == null ? "—" : String(v));

interface Cell {
  label: string;
  value: string;
  s: Signal;
  hint?: string;
}

/** Pure: the KPI cells and their signals for one company (all grey when there is no data). */
function cells(row: BizRow | null, prev: BizRow | null, shown: boolean): Cell[] {
  const cur = row?.currency ?? "CAD";
  const conv =
    row?.leads && row.leads > 0 && row.sales != null
      ? Math.round((row.sales / row.leads) * 100)
      : null;
  return [
    {
      label: "每月固定收入",
      value: money(row?.mrr, shown, cur),
      s: trendSignal(row?.mrr, prev?.mrr),
    },
    {
      label: "本週收入",
      value: money(row?.revenue, shown, cur),
      s: trendSignal(row?.revenue, prev?.revenue),
    },
    {
      label: "未付發票",
      value: money(row?.unpaid, shown, cur),
      s: row?.unpaid == null ? "grey" : row.unpaid > 0 ? "yellow" : "green",
      ...(row?.unpaid_count ? { hint: `${row.unpaid_count} 張` } : {}),
    },
    { label: "新 Leads", value: num(row?.leads), s: trendSignal(row?.leads, prev?.leads) },
    { label: "成交", value: num(row?.sales), s: trendSignal(row?.sales, prev?.sales) },
    {
      label: "轉換率",
      value: conv == null ? "—" : `${conv}%`,
      s: conv == null ? "grey" : conv >= 10 ? "green" : "yellow",
    },
  ];
}

/** Projects that belong to a company: same id (SwiftLift / SwiftSite) or the brand mentions it. */
function companyProjects(c: Company, projects: Project[]) {
  const key = c.short.toLowerCase();
  return projects.filter(
    (p) =>
      p.status !== "done" &&
      (p.id === c.id ||
        p.brand.toLowerCase().includes(key) ||
        (c.id === "shinya" && /欣曜|欣耀|shinya/i.test(`${p.brand} ${p.name}`))),
  );
}

function CompaniesPage() {
  const [shown, setShown] = useState(false);
  const store = useStore();
  const biz = useBizWeekly();
  if (store.error) return <DataError message={store.error} retry={store.retry} />;
  if (store.loading) return <DataSkeleton />;
  const v = biz.data;
  const projects = store.getProjects();

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">公司 KPI 週報</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            5 家公司 · 跟上週比：升 = 綠、持平 = 黃、跌 = 紅
            {v?.week ? ` · ${md(v.week)} 那週（財務部每週一更新）` : " · 財務部每週一更新"}
          </p>
        </div>
        <RevealButton
          shown={shown}
          onToggle={() => setShown((s) => !s)}
          showLabel="顯示金額"
          hideLabel="隱藏金額"
        />
      </header>
      <SignalLegend />
      {biz.error && <p className="text-sm text-sig-red">週報數字讀不到：{biz.error.message}</p>}

      <LaunchBoard />

      <div className="space-y-4">
        {COMPANIES.map((c) => {
          const b = c.bizBrand ? v?.brands.find((x) => x.brand === c.bizBrand) : undefined;
          const row = b?.row ?? null;
          const cs = cells(row, b?.prev ?? null, shown);
          const status = worst(cs.map((x) => x.s));
          const prods = LINEUP.filter((p) => p.companies.includes(c.id));
          const live = prods.filter((p) => p.stage === "live").length;
          const projs = companyProjects(c, projects);
          const tasks = projs.flatMap((p) => p.detail?.tasks ?? []);
          return (
            <ColourCard key={c.id} company={c.id} className="p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <h2 className={cn("text-xl font-bold", c.text)}>{c.name}</h2>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                  <SignalDot s={status} />
                  {SIGNAL[status].label}
                </span>
                <span className="ml-auto flex gap-3 text-sm text-muted-foreground">
                  <Link
                    to="/products"
                    search={{ co: c.id }}
                    className="hover:text-foreground hover:underline"
                  >
                    {prods.length} 個產品{live ? ` · ${live} 已上線` : ""}
                  </Link>
                  <span>{projs.length} 個進行中專案</span>
                </span>
              </div>

              {row ? (
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
                  {cs.map((x) => (
                    <div key={x.label} className={cn("rounded-xl p-3", SIGNAL[x.s].cell)}>
                      <p className="flex items-center gap-1.5 text-[13px] font-semibold text-muted-foreground">
                        <SignalDot s={x.s} />
                        {x.label}
                      </p>
                      <p className="mt-1 text-2xl font-bold tabular-nums">{x.value}</p>
                      {x.hint && <p className="text-xs text-muted-foreground">{x.hint}</p>}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 rounded-xl bg-sig-grey-bg p-3 text-sm text-muted-foreground">
                  {c.bizBrand
                    ? "這週還沒有數字（財務部週一從 Stripe 和 Leads 表寫入）。"
                    : "還沒接上收款帳號，接好 Stripe 之後每週一自動出現。"}
                </p>
              )}

              <div className="mt-4">
                <p className="mb-1.5 text-xs font-semibold tracking-wide text-muted-foreground">
                  該做的事
                </p>
                <TodoList tasks={tasks} empty="沒有待辦。" />
              </div>
            </ColourCard>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">
        數字全部來自 Stripe 和 Leads
        表，沒有數字就顯示「—」，不會猜。數量（leads、成交）不用按顯示也看得到。
      </p>
    </div>
  );
}
