import { useState } from "react";
import { ChevronDown, ExternalLink } from "lucide-react";
import { PRODUCTS, productStatusLabel, type Product, type ProductStatus } from "@/data/products";
import { MASK } from "@/components/ui-bits";
import { cn } from "@/lib/utils";

const statusChip: Record<ProductStatus, string> = {
  selling: "bg-st-almost-bg text-st-almost-fg",
  testing: "bg-st-progress-bg text-st-progress-fg",
  pitching: "bg-st-waiting-bg text-st-waiting-fg",
  planning: "bg-muted text-muted-foreground",
};

const FILTERS: { id: "all" | ProductStatus; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "selling", label: productStatusLabel.selling },
  { id: "testing", label: productStatusLabel.testing },
  { id: "pitching", label: productStatusLabel.pitching },
  { id: "planning", label: productStatusLabel.planning },
];

function priceLine(p: Product, shown: boolean) {
  const parts = [p.price.setup, p.price.monthly].filter(Boolean) as string[];
  if (parts.length === 0) return "待定";
  const free = parts.every((x) => x === "免費" || x === "待定");
  return shown || free ? parts.join(" + ") : MASK;
}

function Section({ title, items, ordered }: { title: string; items: string[]; ordered?: boolean }) {
  if (items.length === 0) return null;
  const List = ordered ? "ol" : "ul";
  return (
    <div>
      <h3 className="mb-1.5 text-sm font-semibold">{title}</h3>
      <List
        className={cn(
          "space-y-1 pl-5 text-[14px] leading-relaxed text-muted-foreground",
          ordered ? "list-decimal" : "list-disc",
        )}
      >
        {items.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </List>
    </div>
  );
}

function ProductCard({ p, shown }: { p: Product; shown: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="panel overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-start gap-3 p-4 text-left sm:p-5"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[16px] font-semibold">{p.name}</p>
            <span
              className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", statusChip[p.status])}
            >
              {productStatusLabel[p.status]}
            </span>
          </div>
          <p className="mt-0.5 text-xs font-semibold text-primary">{p.brand}</p>
          <p className="mt-1.5 text-[14px] leading-relaxed">{p.pitch}</p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
            <span className="font-semibold tabular-nums text-foreground">
              {priceLine(p, shown)}
            </span>
            <span>已裝 {p.installs.filter((i) => i.status.includes("上線")).length} 家</span>
          </div>
        </div>
        <ChevronDown
          className={cn(
            "mt-1 h-5 w-5 shrink-0 text-muted-foreground transition",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div className="space-y-4 border-t border-border p-4 sm:p-5">
          {p.price.note && (
            <p className="rounded-xl bg-primary/10 px-3 py-2 text-[13px]">
              {shown ? p.price.note : "價錢備註：按上面「顯示價錢」才看得到。"}
            </p>
          )}
          <div>
            <h3 className="mb-1 text-sm font-semibold">賣給誰</h3>
            <p className="text-[14px] text-muted-foreground">{p.target}</p>
          </div>
          <Section title="怎麼賣" items={p.sell} />
          <Section title="客人要自己準備" items={p.clientPrepares} />
          <Section title="怎麼安裝" items={p.install} ordered />
          <div>
            <h3 className="mb-1.5 text-sm font-semibold">誰裝了</h3>
            {p.installs.length === 0 ? (
              <p className="text-[14px] text-muted-foreground">還沒有客人。</p>
            ) : (
              <ul className="divide-y divide-border rounded-xl border border-border">
                {p.installs.map((i) => (
                  <li key={i.client} className="px-3 py-2">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="text-[14px] font-semibold">{i.client}</p>
                      <p className="shrink-0 text-xs text-muted-foreground">{i.status}</p>
                    </div>
                    {i.result && (
                      <p className="mt-0.5 text-[13px] text-muted-foreground">{i.result}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="rounded-xl border border-dashed border-primary/40 px-3 py-2">
            <p className="text-xs font-semibold text-primary">下一步</p>
            <p className="text-[14px]">{p.next}</p>
          </div>
          {p.links && p.links.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {p.links.map((l) => (
                <a
                  key={l.url}
                  href={l.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-semibold text-primary hover:bg-accent"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {l.label}
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </li>
  );
}

export function ProductsPanel({ shown }: { shown: boolean }) {
  const [filter, setFilter] = useState<"all" | ProductStatus>("all");
  const list = PRODUCTS.filter((p) => filter === "all" || p.status === filter);
  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="產品狀態"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {FILTERS.map((f) => {
          const n =
            f.id === "all" ? PRODUCTS.length : PRODUCTS.filter((p) => p.status === f.id).length;
          return (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                "h-10 shrink-0 rounded-full border px-4 text-sm font-semibold transition",
                filter === f.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card hover:bg-accent",
              )}
            >
              {f.label} {n}
            </button>
          );
        })}
      </div>
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">這個狀態目前沒有產品。</p>
      ) : (
        <ul className="space-y-3">
          {list.map((p) => (
            <ProductCard key={p.id} p={p} shown={shown} />
          ))}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">
        規則：新功能先裝在 SBS Toy Shop
        測試，有效就包成產品放進這裡（怎麼賣、怎麼安裝、誰裝了一次補齊）。
      </p>
    </div>
  );
}
