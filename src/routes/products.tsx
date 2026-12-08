import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ExternalLink, Rocket } from "lucide-react";
import { toast } from "sonner";
import { requireSignedIn } from "@/lib/auth";
import { getProgress, useStore } from "@/data/store";
import { LINEUP, stageLabel, type LineupProduct, type ProductStage } from "@/data/product-lineup";
import { PRODUCTS } from "@/data/products";
import { COMPANIES, companyById, type CompanyId, type Signal } from "@/lib/companies";
import {
  ColourCard,
  CompanyChip,
  SignalDot,
  SignalLegend,
  TodoList,
  topTodos,
} from "@/components/hq3";
import { ProductsPanel } from "@/components/ProductsPanel";
import { MembersPanel } from "@/components/MembersPanel";
import { DataError, DataSkeleton } from "@/components/DataState";
import { RevealButton } from "@/components/ui-bits";
import type { Project } from "@/data/types";
import { cn } from "@/lib/utils";

const isCompany = (v: unknown): v is CompanyId => COMPANIES.some((c) => c.id === v);

export const Route = createFileRoute("/products")({
  ssr: false,
  beforeLoad: requireSignedIn,
  validateSearch: (s: Record<string, unknown>): { co?: CompanyId | undefined } => ({
    co: isCompany(s["co"]) ? s["co"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "產品 · Bluluma HQ" },
      {
        name: "description",
        content: "所有產品：已上線的 KPI、開發中的進度、點子，每個都有該做的事。",
      },
      { property: "og:title", content: "產品 · Bluluma HQ" },
    ],
  }),
  component: ProductsPage,
});

const STAGES: ProductStage[] = ["live", "building", "idea"];
const stageNote: Record<ProductStage, string> = {
  live: "在賣或在用 · 看數字",
  building: "還在做 · 看進度和下一步",
  idea: "還沒開始 · 按推進交給產品總管",
};

/** Product card signal: overdue task = red, waiting = yellow, moving = green, nothing = grey. */
function productSignal(p: LineupProduct, project: Project | undefined): Signal {
  const top = topTodos(project?.detail?.tasks ?? [], 1)[0];
  if (top?.s === "red") return "red";
  if (project?.status === "deadline") return "red";
  if (top?.s === "yellow" || project?.status === "waiting") return "yellow";
  if (project) return "green";
  return p.stage === "idea" ? "grey" : "grey";
}

/** App icon, or a letter tile in the parent company's colour when the product has no icon yet. */
function ProductIcon({ p, size = "md" }: { p: LineupProduct; size?: "sm" | "md" | "lg" }) {
  const box =
    size === "lg"
      ? "h-16 w-16 rounded-2xl text-2xl"
      : size === "sm"
        ? "h-9 w-9 rounded-lg text-sm"
        : "h-12 w-12 rounded-xl text-lg";
  if (p.icon) {
    return (
      <img
        src={p.icon}
        alt=""
        loading="lazy"
        className={cn(box, "shrink-0 object-cover shadow-sm ring-1 ring-black/5")}
      />
    );
  }
  const first = Array.from(p.name.replace(/^[^\p{L}\p{N}]+/u, ""))[0] ?? "?";
  return (
    <div
      aria-hidden
      className={cn(
        box,
        companyById(p.companies[0]!).bar,
        "flex shrink-0 items-center justify-center font-bold text-white shadow-sm",
      )}
    >
      {first.toUpperCase()}
    </div>
  );
}

/** Big, obvious button to the product's public landing page (opens a new window). */
function LandingLink({
  url,
  name,
  compact,
  className,
}: {
  url: string;
  name: string;
  compact?: boolean;
  className?: string;
}) {
  const host = url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      aria-label={`打開 ${name} landing page`}
      title={url}
      className={cn(
        "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90",
        className,
      )}
    >
      <ExternalLink className="h-4 w-4" />
      {compact ? (
        "網站"
      ) : (
        <span className="flex flex-col items-start leading-tight">
          <span>Landing page</span>
          <span className="max-w-[11rem] truncate text-[11px] font-normal opacity-80">{host}</span>
        </span>
      )}
    </a>
  );
}

/** Home-screen style wall: every product's icon at a glance; tap jumps to its card. */
function IconWall({ items }: { items: LineupProduct[] }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <div className="grid grid-cols-4 gap-x-2 gap-y-4 sm:grid-cols-6 md:grid-cols-8 xl:grid-cols-10">
        {items.map((p) => (
          <div key={p.id} className="flex flex-col items-center gap-1">
            <a href={`#p-${p.id}`} className="group flex flex-col items-center gap-1.5 text-center">
              <div className="relative">
                <ProductIcon p={p} size="lg" />
                <span
                  className={cn(
                    "absolute -right-1 -top-1 rounded-full px-1.5 text-[10px] font-semibold leading-4 text-white ring-2 ring-card",
                    p.stage === "live"
                      ? "bg-sig-green"
                      : p.stage === "building"
                        ? "bg-sig-yellow"
                        : "bg-sig-grey",
                  )}
                >
                  {stageLabel[p.stage]}
                </span>
              </div>
              <span className="line-clamp-2 text-xs font-medium leading-tight group-hover:underline">
                {p.name}
              </span>
            </a>
            {p.url && (
              <a
                href={p.url}
                target="_blank"
                rel="noreferrer"
                aria-label={`打開 ${p.name} landing page`}
                className="inline-flex items-center gap-0.5 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary hover:bg-primary/20"
              >
                網站
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function Kpis({ p }: { p: LineupProduct }) {
  const k = p.kpi;
  const items = [
    { label: "訪客", v: k?.visitors },
    { label: "註冊", v: k?.signups },
    { label: "付費客戶", v: k?.paying },
    { label: "月收入", v: k?.mrr },
  ];
  const wired = items.some((i) => i.v != null);
  return (
    <div>
      <div className="grid grid-cols-4 gap-1.5">
        {items.map((i) => (
          <div
            key={i.label}
            className={cn("rounded-lg p-2 text-center", wired ? "bg-muted" : "bg-sig-grey-bg")}
          >
            <p className="text-[11px] text-muted-foreground">{i.label}</p>
            <p className="text-lg font-bold tabular-nums">
              {i.v == null ? "—" : i.label === "月收入" ? "••••" : i.v}
            </p>
          </div>
        ))}
      </div>
      {!wired && (
        <p className="mt-1 text-xs text-muted-foreground">數據還沒接上（不會用猜的數字）</p>
      )}
    </div>
  );
}

function ProductCard({
  p,
  project,
  onPush,
}: {
  p: LineupProduct;
  project: Project | undefined;
  onPush: () => void;
}) {
  const parent = p.companies[0]!;
  const s = productSignal(p, project);
  const catalog = p.catalogId ? PRODUCTS.find((x) => x.id === p.catalogId) : undefined;
  const pr = project ? getProgress(project) : null;

  if (p.stage === "idea") {
    return (
      <ColourCard
        id={`p-${p.id}`}
        company={parent}
        className="flex scroll-mt-24 items-center gap-3 p-3 pl-5"
      >
        <ProductIcon p={p} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{p.name}</p>
          <p className="truncate text-sm text-muted-foreground">{p.pitch}</p>
        </div>
        {p.url && <LandingLink url={p.url} name={p.name} compact />}
        <button
          type="button"
          onClick={onPush}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-primary px-3 text-sm font-semibold text-primary hover:bg-primary/5"
        >
          <Rocket className="h-4 w-4" />
          推進
        </button>
      </ColourCard>
    );
  }

  return (
    <ColourCard
      id={`p-${p.id}`}
      company={parent}
      className="flex scroll-mt-24 flex-col gap-3 p-4 pl-6"
    >
      <div className="flex items-start gap-3">
        <ProductIcon p={p} />
        <SignalDot s={s} className="mt-2" />
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold leading-snug">{p.name}</p>
          <p className="text-sm text-muted-foreground">{p.pitch}</p>
        </div>
        {p.url && <LandingLink url={p.url} name={p.name} className="hidden sm:inline-flex" />}
      </div>
      {p.url && (
        <LandingLink url={p.url} name={p.name} className="w-full justify-center sm:hidden" />
      )}
      <div className="flex flex-wrap gap-1.5">
        {p.companies.map((c) => (
          <CompanyChip key={c} id={c} />
        ))}
        {catalog && (
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
            銷售手冊有
          </span>
        )}
      </div>

      {p.stage === "live" ? (
        <Kpis p={p} />
      ) : (
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
              <div
                className={cn("h-full rounded-full", companyById(parent).bar)}
                style={{ width: `${pr?.pct ?? 0}%` }}
              />
            </div>
            <span className="w-11 text-right text-sm font-semibold tabular-nums">
              {pr ? `${pr.pct}%` : "—"}
            </span>
          </div>
          <p className="text-sm">
            <span className="mr-2 text-muted-foreground">下一步</span>
            {project?.next || catalog?.next || "還沒排"}
          </p>
        </div>
      )}

      <div className="mt-auto border-t border-border pt-3">
        <p className="mb-1.5 text-xs font-semibold tracking-wide text-muted-foreground">該做的事</p>
        <TodoList
          tasks={project?.detail?.tasks ?? []}
          empty={project ? "沒有待辦。" : "還沒建 HQ 專案，待辦會在建好後出現。"}
        />
      </div>
    </ColourCard>
  );
}

function ProductsPage() {
  const store = useStore();
  const { co } = Route.useSearch();
  const navigate = useNavigate();
  const [shown, setShown] = useState(false);
  if (store.error) return <DataError message={store.error} retry={store.retry} />;
  if (store.loading) return <DataSkeleton />;
  const list = LINEUP.filter((p) => !co || p.companies.includes(co));
  const push = (p: LineupProduct) => {
    store.addNote(
      p.projectId ?? null,
      `推進產品點子：${p.name}（${p.pitch}）— 請產品總管開始第 1 關，結果放晨報。`,
    );
    toast.success(`已交給產品總管：${p.name}`);
  };

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">產品</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {LINEUP.length} 個產品 · 色條 = 母公司 · 圓點 = 狀態
          </p>
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          <button
            type="button"
            onClick={() => void navigate({ to: "/products", search: {}, replace: true })}
            className={cn(
              "h-10 shrink-0 rounded-full border px-4 text-sm font-semibold",
              !co
                ? "border-ink bg-ink text-ink-foreground"
                : "border-border bg-card hover:bg-accent",
            )}
          >
            全部
          </button>
          {COMPANIES.map((c) => {
            const n = LINEUP.filter((p) => p.companies.includes(c.id)).length;
            const on = co === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() =>
                  void navigate({
                    to: "/products",
                    search: { co: on ? undefined : c.id },
                    replace: true,
                  })
                }
                className={cn(
                  "inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold",
                  on
                    ? cn(c.bar, "border-transparent text-white")
                    : "border-border bg-card hover:bg-accent",
                )}
              >
                {!on && <span className={cn("h-2.5 w-2.5 rounded-full", c.bar)} />}
                {c.short} {n}
              </button>
            );
          })}
        </div>
        <SignalLegend />
      </header>

      <IconWall items={list} />

      {STAGES.map((stage) => {
        const items = list.filter((p) => p.stage === stage);
        if (!items.length) return null;
        return (
          <section key={stage} className="space-y-3">
            <h2 className="flex items-baseline gap-3">
              <span className="text-xl font-bold">{stageLabel[stage]}</span>
              <span className="text-sm text-muted-foreground">
                {items.length} 個 · {stageNote[stage]}
              </span>
            </h2>
            <div
              className={cn(
                "grid gap-3",
                stage === "idea"
                  ? "sm:grid-cols-2 xl:grid-cols-3"
                  : "sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4",
              )}
            >
              {items.map((p) => (
                <ProductCard
                  key={p.id}
                  p={p}
                  project={p.projectId ? store.getProject(p.projectId) : undefined}
                  onPush={() => push(p)}
                />
              ))}
            </div>
          </section>
        );
      })}

      <section id="members" className="space-y-3 border-t border-border pt-6">
        <div>
          <h2 className="text-xl font-bold">App 會員</h2>
          <p className="text-sm text-muted-foreground">
            所有 App 共用一個會員總後台：名單、送免費、邀請碼、客服
          </p>
        </div>
        <MembersPanel />
      </section>

      <section className="space-y-3 border-t border-border pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">銷售手冊</h2>
            <p className="text-sm text-muted-foreground">可以賣的產品：怎麼賣、怎麼安裝、誰裝了</p>
          </div>
          <RevealButton
            shown={shown}
            onToggle={() => setShown((s) => !s)}
            showLabel="顯示價錢"
            hideLabel="隱藏價錢"
          />
        </div>
        <ProductsPanel shown={shown} />
      </section>
    </div>
  );
}
