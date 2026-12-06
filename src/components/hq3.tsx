// HQ 3.0 shared pieces: colour bar, company chip, signal dot, signal legend, "該做的事" list.
import type { Task } from "@/data/types";
import { companyById, SIGNAL, type CompanyId, type Signal } from "@/lib/companies";
import { cn } from "@/lib/utils";

export function SignalDot({ s, className }: { s: Signal; className?: string }) {
  return (
    <span
      aria-label={SIGNAL[s].label}
      title={SIGNAL[s].label}
      className={cn("inline-block h-2.5 w-2.5 shrink-0 rounded-full", SIGNAL[s].dot, className)}
    />
  );
}

export function CompanyChip({ id }: { id: CompanyId }) {
  const c = companyById(id);
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        c.chip,
      )}
    >
      {c.short}
    </span>
  );
}

/** Card with the company colour bar on the left. */
export function ColourCard({
  company,
  className,
  children,
  id,
}: {
  company: CompanyId;
  className?: string;
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <div id={id} className={cn("panel relative overflow-hidden pl-2", className)}>
      <span aria-hidden className={cn("absolute inset-y-0 left-0 w-2", companyById(company).bar)} />
      {children}
    </div>
  );
}

export function SignalLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {(["red", "yellow", "green", "grey"] as Signal[]).map((s) => (
        <span key={s} className="inline-flex items-center gap-1.5">
          <SignalDot s={s} />
          {SIGNAL[s].label}
        </span>
      ))}
    </div>
  );
}

const today = () => new Date().toISOString().slice(0, 10);

export function taskSignal(t: Task): Signal {
  if (t.dueDate && t.dueDate < today()) return "red";
  if (t.status === "waiting") return "yellow";
  if (t.status === "doing") return "green";
  return "grey";
}

const ORDER: Record<Signal, number> = { red: 0, yellow: 1, green: 2, grey: 3 };

/** Open tasks, most urgent first: overdue → 等別人 → 進行中 → 未開始. */
export function topTodos(tasks: Task[], max = 3) {
  return tasks
    .filter((t) => t.status !== "done" && t.status !== "cancelled")
    .map((t) => ({ t, s: taskSignal(t) }))
    .sort(
      (a, b) => ORDER[a.s] - ORDER[b.s] || (a.t.dueDate ?? "9").localeCompare(b.t.dueDate ?? "9"),
    )
    .slice(0, max);
}

const statusWord: Record<Signal, string> = {
  red: "過期",
  yellow: "等別人",
  green: "進行中",
  grey: "",
};

export function TodoList({ tasks, empty }: { tasks: Task[]; empty: string }) {
  const list = topTodos(tasks);
  if (!list.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="space-y-1.5">
      {list.map(({ t, s }) => (
        <li key={t.id} className="flex items-start gap-2 text-[15px] leading-snug">
          <SignalDot s={s} className="mt-1.5" />
          <span className="min-w-0">{t.title}</span>
          {statusWord[s] && (
            <span className="mt-0.5 shrink-0 rounded-full bg-muted px-2 text-xs font-medium text-muted-foreground">
              {statusWord[s]}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
