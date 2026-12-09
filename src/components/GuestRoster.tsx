// 神秘嘉賓名冊 — every guest in GUEST_POOL (the same list the board-meeting engine picks from),
// with how often each one has been invited and their last meeting, read from pcc_board_meetings.
import { useMemo } from "react";
import { GUEST_POOL } from "@/lib/board";
import type { MeetingRow } from "@/data/board-store";
import { boardSprite } from "@/components/BoardRoom";
import { relativeActivityTime } from "@/data/mapping";
import { cn } from "@/lib/utils";

type Stat = { count: number; lastAt: number; lastTopic: string };

/** Count each guest once per meeting; remember the latest meeting they sat in. */
export function guestStats(meetings: MeetingRow[]): Map<string, Stat> {
  const stats = new Map<string, Stat>();
  for (const m of meetings) {
    const seen = new Set<string>();
    for (const t of m.turns) {
      const g = t.minutes.guest;
      if (!g || seen.has(g.id)) continue;
      seen.add(g.id);
      const at = Date.parse(t.at || m.created_at) || Date.parse(m.created_at);
      const cur = stats.get(g.id);
      if (!cur) stats.set(g.id, { count: 1, lastAt: at, lastTopic: m.topic });
      else {
        cur.count += 1;
        if (at > cur.lastAt) {
          cur.lastAt = at;
          cur.lastTopic = m.topic;
        }
      }
    }
  }
  return stats;
}

export function GuestRoster({ meetings }: { meetings: MeetingRow[] }) {
  const stats = useMemo(() => guestStats(meetings), [meetings]);
  // Most recently invited first; guests who have never sat keep the pool order at the end.
  const guests = useMemo(
    () =>
      GUEST_POOL.map((g, i) => ({ g, i, s: stats.get(g.id) })).sort((a, b) =>
        a.s && b.s ? b.s.lastAt - a.s.lastAt : a.s ? -1 : b.s ? 1 : a.i - b.i,
      ),
    [stats],
  );
  const neverCount = guests.filter((x) => !x.s).length;

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">神秘嘉賓名冊</h2>
          <p className="text-sm text-muted-foreground">
            {GUEST_POOL.length} 位候選 · 主席每場依議題邀一位坐第 6 席
            {neverCount > 0 && ` · ${neverCount} 位還沒上場`}
          </p>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {guests.map(({ g, s }) => (
          <article key={g.id} className={cn("panel flex flex-col p-4", !s && "opacity-80")}>
            <div className="flex items-start gap-3">
              <span className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-[#1B2440]">
                <img
                  src={boardSprite("guest")}
                  alt=""
                  className="h-auto w-full"
                  style={{ transform: "scale(1.5) translateY(14%)" }}
                  loading="lazy"
                />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold">{g.name}</h3>
                <p className="text-sm font-medium text-[#7C3AED]">{g.focus}</p>
              </div>
              <span
                className={cn(
                  "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium",
                  s ? "bg-st-almost-bg text-st-almost-fg" : "bg-muted text-muted-foreground",
                )}
              >
                {s ? `出席 ${s.count} 次` : "還沒上場"}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{g.lens}</p>
            <p className="mt-2 text-sm">必問：{g.asks}</p>
            {s && (
              <p className="mt-auto truncate pt-3 text-xs text-muted-foreground">
                上次：{relativeActivityTime(s.lastAt)} · {s.lastTopic}
              </p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
