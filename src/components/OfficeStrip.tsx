import type { AgentRow, DepartmentRow } from "@/data/store";
import { Desk, FLOOR, OVS_CSS, stationForAgent } from "@/components/OverseerOffice";

// Home-page strip: the same Overseer office in one long row — every department, every AI employee at its
// desk with its back to you, typing. Decorative only; the clickable office is on the 團隊 page.

function Row({ cubes }: { cubes: { dept: DepartmentRow; members: AgentRow[] }[] }) {
  let seed = 0;
  return (
    <div className="flex shrink-0 items-end gap-3 pr-3">
      {cubes.map(({ dept, members }) => (
        <div key={dept.id} className="relative flex shrink-0 items-end rounded-xl border border-white/[0.07] bg-white/[0.025] px-1 pb-1 pt-6">
          <span className="absolute left-2.5 top-1.5 text-[11px] font-semibold text-slate-300">{dept.name_zh}</span>
          {members.length === 0
            ? <span className="flex h-[118px] w-24 items-center justify-center text-[11px] text-slate-500">籌備中</span>
            : members.map((a) => {
              const s = stationForAgent(a);
              return <Desk key={a.id} agent={a} station={s} scale={0.8} seed={seed++}
                mood={a.status === "idle" ? "off" : a.status === "broken" ? "broken" : "working"} turned={false} />;
            })}
        </div>
      ))}
    </div>
  );
}

export function OfficeStrip({ agents, departments }: { agents: AgentRow[]; departments: DepartmentRow[] }) {
  const cubes = [...departments]
    .sort((a, b) => (a.phase === "hq" ? -1 : 0) - (b.phase === "hq" ? -1 : 0) || (a.phase === b.phase ? a.sort - b.sort : a.phase === "pre" ? -1 : 1))
    .map((dept) => ({ dept, members: agents.filter((a) => a.department_id === dept.id).sort((a, b) => Number(b.is_manager) - Number(a.is_manager) || a.sort - b.sort) }));
  const secs = Math.max(40, agents.length * 3);
  return (
    <section className="panel col-span-2 flex flex-col overflow-hidden max-sm:col-span-1">
      <style>{`${OVS_CSS}
        @keyframes hq-pan{to{transform:translateX(-50%)}}
        .hq-pan{animation:hq-pan var(--pan) linear infinite;width:max-content}
        .hq-pan-wrap:hover .hq-pan{animation-play-state:paused}
        @media (prefers-reduced-motion: reduce){.hq-pan{animation:none}.hq-pan-wrap{overflow-x:auto}}
      `}</style>
      <div className="flex items-center justify-between px-4 pb-2 pt-3">
        <p className="text-[13px] font-semibold text-muted-foreground">Bluluma 辦公室</p>
        <span className="flex items-center gap-1.5 text-xs text-st-almost-fg">
          <span className="h-2 w-2 rounded-full bg-st-almost-bar" />
          {cubes.filter((c) => c.dept.phase !== "hq").length} 個部門 · {agents.length} 位 AI 員工上班中
        </span>
      </div>
      <div className="hq-pan-wrap overflow-hidden py-2" style={{ background: FLOOR }} role="img"
        aria-label={`Bluluma 辦公室：${agents.length} 位 AI 員工在各部門座位上工作`}>
        {cubes.length > 0 && (
          <div className="hq-pan flex pl-3" style={{ ["--pan" as string]: `${secs}s` }}>
            <Row cubes={cubes} />
            <Row cubes={cubes} />
          </div>
        )}
      </div>
    </section>
  );
}
