import type { AgentRow, DepartmentRow } from "@/data/store";
import { MiniDesk, OFFICE_CSS, Robot, useOfficeLife } from "@/components/AgentOffice";

// Long, thin office strip for the home page: every department is a cubicle, every AI employee sits at
// a desk working. Decorative only (the real, clickable office is on the 團隊 page). Same rows as 團隊,
// so a new agent / department shows up here automatically.
const H = 116;
const SLOT = 46;
const PAD = 8;
const GAP = 6;
const SCALE = 0.6;
const BOT_Y = 62;

const ROOM_FLOOR: Record<DepartmentRow["phase"], string> = { hq: "#EEF1F5", pre: "#E9F0FB", post: "#F6EFE3" };
const ROOM_PLATE: Record<DepartmentRow["phase"], string> = { hq: "#383838", pre: "#1E3A8A", post: "#6B4E25" };

interface Cube { dept: DepartmentRow; x: number; w: number; members: AgentRow[] }

function layout(departments: DepartmentRow[], agents: AgentRow[]) {
  const order = [...departments].sort((a, b) =>
    (a.phase === "hq" ? -1 : 0) - (b.phase === "hq" ? -1 : 0) || (a.phase === b.phase ? a.sort - b.sort : a.phase === "pre" ? -1 : 1));
  let x = GAP;
  const cubes: Cube[] = order.map((dept) => {
    const members = agents.filter((a) => a.department_id === dept.id)
      .sort((a, b) => Number(b.is_manager) - Number(a.is_manager) || a.sort - b.sort);
    const w = PAD * 2 + Math.max(1, members.length) * SLOT;
    const c = { dept, x, w, members };
    x += w + GAP;
    return c;
  });
  return { cubes, width: x };
}

function Scene({ cubes, width, acts }: { cubes: Cube[]; width: number; acts: ReturnType<typeof useOfficeLife> }) {
  return (
    <svg className="hqo block h-[116px] shrink-0" width={width} height={H} viewBox={`0 0 ${width} ${H}`} aria-hidden="true">
      <rect width={width} height={H} fill="#F4F1EA" />
      <rect width={width} height={10} fill="#E3E9F1" />
      {cubes.map((c) => (
        <g key={c.dept.id}>
          <rect x={c.x} y={16} width={c.w} height={H - 20} rx={6} fill={ROOM_FLOOR[c.dept.phase]} />
          <rect x={c.x} y={16} width={c.w} height={6} rx={3} fill="#9AA6B8" />
          <rect x={c.x} y={22} width={4} height={H - 26} rx={2} fill="#C9D3E6" />
          <rect x={c.x + c.w - 4} y={22} width={4} height={H - 26} rx={2} fill="#C9D3E6" />
          {(() => {
            const label = c.dept.name_zh;
            const pw = Math.min(c.w - 8, 14 + label.length * 10);
            return (
              <g>
                <rect x={c.x + (c.w - pw) / 2} y={11} width={pw} height={15} rx={7.5} fill={ROOM_PLATE[c.dept.phase]} />
                <text x={c.x + c.w / 2} y={22} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#FFFFFF">{label}</text>
              </g>
            );
          })()}
          {c.members.length === 0 ? (
            <text x={c.x + c.w / 2} y={BOT_Y + 14} textAnchor="middle" fontSize={9} fill="#94A3B8">籌備中</text>
          ) : c.members.map((a, i) => {
            const st = acts[a.id];
            const action = st?.action === "board" ? "coffee" : st?.action ?? "work";
            return (
              <g key={a.id} transform={`translate(${c.x + PAD + SLOT * i + SLOT / 2},${BOT_Y}) scale(${SCALE})`}>
                <Robot agent={a} recent={false} action={action} actKey={st?.key ?? 0} dx={0} onPick={() => {}} />
                <MiniDesk agent={a} screen={a.status === "broken" ? "#FCA5A5" : a.status === "idle" ? "#1E293B" : "#7DD3FC"} />
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}

/** Home-page strip: the whole office pans slowly so every department and every AI employee is seen. */
export function OfficeStrip({ agents, departments }: { agents: AgentRow[]; departments: DepartmentRow[] }) {
  const { cubes, width } = layout(departments, agents);
  const acts = useOfficeLife(agents, () => false);
  const secs = Math.max(30, Math.round(width / 22));
  return (
    <section className="panel col-span-2 flex flex-col overflow-hidden max-sm:col-span-1">
      <style>{`${OFFICE_CSS}
        @keyframes hq-pan{to{transform:translateX(-50%)}}
        .hq-pan{animation:hq-pan var(--pan) linear infinite;width:max-content}
        .hq-pan-wrap:hover .hq-pan{animation-play-state:paused}
        @media (prefers-reduced-motion: reduce){.hq-pan{animation:none}.hq-pan-wrap{overflow-x:auto}}
      `}</style>
      <div className="flex items-center justify-between px-4 pb-1 pt-3">
        <p className="text-[13px] font-semibold text-muted-foreground">Bluluma 辦公室</p>
        <span className="flex items-center gap-1.5 text-xs text-st-almost-fg">
          <span className="h-2 w-2 rounded-full bg-st-almost-bar" />
          {cubes.filter((c) => c.dept.phase !== "hq").length} 個部門 · {agents.length} 位 AI 員工上班中
        </span>
      </div>
      <div className="hq-pan-wrap overflow-hidden" role="img" aria-label={`Bluluma 辦公室：${agents.length} 位 AI 員工在各部門座位上工作`}>
        {cubes.length > 0 && (
          <div className="hq-pan flex" style={{ ["--pan" as string]: `${secs}s` }}>
            <Scene cubes={cubes} width={width} acts={acts} />
            <Scene cubes={cubes} width={width} acts={acts} />
          </div>
        )}
      </div>
    </section>
  );
}
