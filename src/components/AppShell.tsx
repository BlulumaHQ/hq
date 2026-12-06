import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  Bot,
  Compass,
  Building2,
  ChevronDown,
  CircleDollarSign,
  ExternalLink,
  FolderKanban,
  GraduationCap,
  History,
  Landmark,
  LayoutGrid,
  ListChecks,
  LogOut,
  Menu,
  NotebookPen,
  Package,
  Palette,
  ScanFace,
  Sun,
  Sunrise,
  Tag,
  Users,
} from "lucide-react";
import { useEffect, useState, type ComponentType } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { supabase } from "@/lib/supabase";
import { TOOLS } from "@/lib/tools";
import { passkeySupported, registerFaceId } from "@/lib/passkey";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type NavItem = {
  to: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  exact?: boolean;
  /** Short label for the phone bottom bar. */
  tab?: string;
  /** Optional search params (e.g. 參考庫 = /styles?tab=ref). */
  search?: Record<string, string>;
};

/** Every HQ page, grouped for the HQ 3.0 top bar (Dec 4 2026). */
export type NavGroup = { label: string; items: NavItem[] };
export const NAV_GROUPS: NavGroup[] = [
  { label: "晨報", items: [{ to: "/morning", label: "晨報", icon: Sunrise }] },
  { label: "今日", items: [{ to: "/", label: "今日", icon: Sun, exact: true }] },
  {
    label: "公司",
    items: [
      { to: "/companies", label: "公司 KPI 週報", icon: Building2, tab: "公司" },
      { to: "/money", label: "財務", icon: CircleDollarSign },
      { to: "/pricing", label: "價目表 · 報價", icon: Tag },
    ],
  },
  { label: "產品", items: [{ to: "/products", label: "產品", icon: Package }] },
  {
    label: "專案",
    items: [
      { to: "/projects", label: "專案", icon: FolderKanban },
      { to: "/tasks", label: "任務", icon: ListChecks },
      { to: "/notes", label: "隨手記", icon: NotebookPen },
    ],
  },
  { label: "客戶", items: [{ to: "/clients", label: "客戶 · Leads", icon: Users }] },
  {
    label: "團隊",
    items: [
      { to: "/team", label: "AI 團隊", icon: Bot },
      { to: "/board", label: "董事會", icon: Landmark },
    ],
  },
  {
    label: "工具",
    items: [
      { to: "/tools", label: "工具 & 手冊", icon: LayoutGrid },
      { to: "/monitor", label: "監控", icon: Activity },
      { to: "/styles", search: {}, label: "風格庫", icon: Palette },
      { to: "/styles", search: { tab: "ref" }, label: "參考庫", icon: Compass },
      { to: "/learn", label: "學習", icon: GraduationCap },
      { to: "/log", label: "紀錄", icon: History },
    ],
  },
];

/** Flat list of every page (used by the phone 更多 sheet and other pages). */
export const NAV: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

/** Phone bottom bar: four tabs + 更多. */
const MOBILE_TABS = ["/", "/companies", "/products", "/projects"];

/** Standalone apps that open in a new tab; `soon` ones are planned but not built. */
const APPS: { name: string; url?: string; soon?: boolean }[] = [
  { name: "SEO Hub", soon: true },
  ...TOOLS.map((t) => ({ name: t.name, url: t.url })),
];

function useSignOut() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  return {
    busy,
    signOut: async () => {
      setBusy(true);
      await queryClient.cancelQueries();
      queryClient.clear();
      const { error } = await supabase.auth.signOut();
      setBusy(false);
      if (!error) await navigate({ to: "/login", replace: true });
    },
  };
}

function FaceIdSetup() {
  const [busy, setBusy] = useState(false);
  const [supported, setSupported] = useState(false);
  useEffect(() => setSupported(passkeySupported()), []);
  if (!supported) return null;
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await registerFaceId();
          toast.success("Face ID 設定好了，下次直接刷臉登入");
        } catch (e) {
          toast.error(e instanceof Error ? e.message : "Face ID 設定失敗");
        } finally {
          setBusy(false);
        }
      }}
      className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-60"
    >
      <ScanFace className="h-4 w-4" />
      設定 Face ID 登入
    </button>
  );
}

function Logo({ className }: { className?: string }) {
  const [failed, setFailed] = useState(false);
  return failed ? (
    <span className={cn("text-[13px] font-bold tracking-[0.12em] text-foreground", className)}>
      BLULUMA
    </span>
  ) : (
    <img
      src="/images/bluluma-logo.svg"
      alt="Bluluma Design"
      className={cn("h-9 w-auto", className)}
      onError={() => setFailed(true)}
    />
  );
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="space-y-4">
      {NAV_GROUPS.map((g) => (
        <div key={g.label}>
          {g.items.length > 1 && (
            <p className="mb-1 px-3 text-xs font-semibold tracking-wide text-muted-foreground">
              {g.label}
            </p>
          )}
          <NavList items={g.items} {...(onNavigate ? { onNavigate } : {})} />
        </div>
      ))}
    </div>
  );
}

function NavList({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  return (
    <ul className="space-y-0.5">
      {items.map((n) => (
        <li key={n.to}>
          <Link
            to={n.to}
            {...(n.search ? { search: n.search as never } : {})}
            activeOptions={{ exact: Boolean(n.exact), includeSearch: Boolean(n.search) }}
            onClick={onNavigate}
            className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            activeProps={{ className: "!bg-primary/10 !text-primary font-semibold" }}
          >
            <n.icon className="h-[18px] w-[18px]" />
            {n.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function AppLinks() {
  return (
    <div>
      <p className="mb-1.5 px-3 text-xs font-semibold tracking-wide text-muted-foreground">
        獨立 App · 開新分頁
      </p>
      <ul className="space-y-0.5">
        {APPS.map((a) => (
          <li key={a.name}>
            {a.url ? (
              <a
                href={a.url}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm text-foreground transition-colors hover:bg-accent"
              >
                <span className="min-w-0 flex-1 truncate">{a.name}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
              </a>
            ) : (
              <span className="flex min-h-10 items-center gap-2 px-3 text-sm text-muted-foreground">
                <span className="min-w-0 flex-1 truncate">{a.name}</span>
                <span className="rounded-full bg-st-deadline-bg px-2 py-0.5 text-[11px] text-st-deadline-fg">
                  即將推出
                </span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function groupActive(g: NavGroup, path: string) {
  return g.items.some((i) =>
    i.exact ? path === i.to : path === i.to || path.startsWith(`${i.to}/`),
  );
}

/** Desktop top bar (md and up): logo, grouped menus with hover/focus dropdowns, account menu. */
export function TopBar() {
  const { busy, signOut } = useSignOut();
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <header className="sticky top-0 z-30 hidden border-b border-border bg-card/95 backdrop-blur md:block">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-6 px-6 lg:px-10">
        <Link to="/" className="shrink-0">
          <Logo className="h-12" />
        </Link>
        <nav aria-label="HQ 分頁" className="flex min-w-0 flex-1 items-center gap-1">
          {NAV_GROUPS.map((g) => {
            const active = groupActive(g, path);
            const base = cn(
              "flex h-10 items-center gap-1 whitespace-nowrap rounded-xl px-3 text-[15px] font-semibold transition-colors",
              active
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
            );
            if (g.items.length === 1) {
              const n = g.items[0]!;
              return (
                <Link
                  key={g.label}
                  to={n.to}
                  {...(n.search ? { search: n.search as never } : {})}
                  activeOptions={{ exact: Boolean(n.exact), includeSearch: Boolean(n.search) }}
                  className={base}
                >
                  {g.label}
                </Link>
              );
            }
            return (
              <div key={g.label} className="group relative">
                <button type="button" className={base} aria-haspopup="true">
                  {g.label}
                  <ChevronDown className="h-3.5 w-3.5 opacity-60 transition-transform group-hover:rotate-180" />
                </button>
                <div className="invisible absolute left-0 top-full z-40 pt-2 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                  <ul className="panel min-w-52 p-1.5 shadow-lg">
                    {g.items.map((n) => (
                      <li key={n.to}>
                        <Link
                          to={n.to}
                          {...(n.search ? { search: n.search as never } : {})}
                          activeOptions={{
                            exact: Boolean(n.exact),
                            includeSearch: Boolean(n.search),
                          }}
                          className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-[15px] font-medium text-foreground hover:bg-accent"
                          activeProps={{ className: "!bg-primary/10 !text-primary font-semibold" }}
                        >
                          <n.icon className="h-[18px] w-[18px] text-muted-foreground" />
                          {n.label}
                        </Link>
                      </li>
                    ))}
                    {g.label === "工具" && (
                      <li className="mt-1 border-t border-border pt-2">
                        <AppLinks />
                      </li>
                    )}
                  </ul>
                </div>
              </div>
            );
          })}
        </nav>
        <div className="group relative shrink-0">
          <button
            type="button"
            className="flex h-10 items-center gap-1 rounded-xl px-3 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-haspopup="true"
          >
            帳號
            <ChevronDown className="h-3.5 w-3.5 opacity-60" />
          </button>
          <div className="invisible absolute right-0 top-full z-40 pt-2 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
            <div className="panel w-56 p-1.5 shadow-lg">
              <FaceIdSetup />
              <button
                type="button"
                onClick={signOut}
                disabled={busy}
                className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-60"
              >
                <LogOut className="h-4 w-4" />
                登出
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

/** Phone top bar: logo + the assistant button slot. */
export function MobileTopBar({ children }: { children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-background/95 px-4 pt-[env(safe-area-inset-top)] backdrop-blur md:hidden">
      <Link to="/">
        <Logo className="h-10" />
      </Link>
      {children}
    </header>
  );
}

/** Phone bottom bar: 今日 / 公司 / 產品 / 專案 / 更多. */
export function MobileTabBar() {
  const [open, setOpen] = useState(false);
  const { busy, signOut } = useSignOut();
  const tabs = MOBILE_TABS.map((to) => NAV.find((n) => n.to === to)).filter((n): n is NavItem =>
    Boolean(n),
  );
  return (
    <>
      <nav
        aria-label="主選單"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <ul className="grid grid-cols-5">
          {tabs.map((n) => (
            <li key={n.to}>
              <Link
                to={n.to}
                {...(n.search ? { search: n.search as never } : {})}
                activeOptions={{ exact: Boolean(n.exact), includeSearch: Boolean(n.search) }}
                className="flex h-16 flex-col items-center justify-center gap-1 text-[11px] text-muted-foreground"
                activeProps={{ className: "!text-primary font-semibold" }}
              >
                <n.icon className="h-[22px] w-[22px]" />
                {n.tab ?? n.label}
              </Link>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="flex h-16 w-full flex-col items-center justify-center gap-1 text-[11px] text-muted-foreground"
            >
              <Menu className="h-[22px] w-[22px]" />
              更多
            </button>
          </li>
        </ul>
      </nav>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[85vh] overflow-y-auto rounded-t-3xl pb-[calc(env(safe-area-inset-bottom)+16px)]"
        >
          <SheetHeader>
            <SheetTitle>全部分頁</SheetTitle>
          </SheetHeader>
          <div className="space-y-5 px-2">
            <NavLinks onNavigate={() => setOpen(false)} />
            <AppLinks />
            <FaceIdSetup />
            <button
              type="button"
              onClick={signOut}
              disabled={busy}
              className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm text-muted-foreground hover:bg-accent"
            >
              <LogOut className="h-4 w-4" />
              登出
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
