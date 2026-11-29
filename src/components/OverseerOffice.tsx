import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { AgentRow, AgentRunRow, DepartmentRow } from "@/data/store";
import { STATIONS, stationById, type Station } from "@/data/office";
import { cn } from "@/lib/utils";

// HQ Overseer office: Sony looks at the office from behind the screen. Every AI employee sits at its own
// desk with its back to him, typing at its monitor. Tap one and it turns around to look at him (then the
// department panel opens). Robots are the Q-version department robots; back/turn sprites live in
// public/office/<station>/{back,turn}.webp (cut from ElevenLabs flow DGGC2OWyjYtOzed1Etfp).

export const FLOOR = "#0F1527";

/** Native sprite heights (px) of back.webp / turn.webp, so every robot keeps its real proportions. */
const SPRITE_H: Record<string, [number, number]> = {
  atlas: [195, 205], design: [224, 225], marketing: [222, 221], support: [253, 258], sales: [265, 272], ads: [214, 218],
  research: [213, 218], engineering: [214, 215], qa: [226, 227], security: [232, 232], legal: [228, 229], finance: [216, 221],
};
const backUrl = (s: string) => `/office/${s}/back.webp`;
const turnUrl = (s: string) => `/office/${s}/turn.webp`;

/** Which station (look, chat, work queue) a robot belongs to: its own id first, then its department, else Atlas. */
export function stationForAgent(a: Pick<AgentRow, "id" | "department_id">): Station {
  return STATIONS.find((s) => s.agents.includes(a.id)) ?? (a.department_id ? stationById(a.department_id) : undefined) ?? STATIONS[0]!;
}

export type DeskMood = "working" | "busy" | "waiting" | "broken" | "off";

export const OVS_CSS = `
.ovs-floor{background-color:${FLOOR};background-image:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px);background-size:36px 36px}
.ovs-type{animation:ovs-type 1.1s ease-in-out infinite alternate}
.ovs-busy{animation:ovs-type .38s ease-in-out infinite alternate}
@keyframes ovs-type{to{transform:translateY(-2px)}}
.ovs-turn{animation:ovs-turn .35s ease-out both}
@keyframes ovs-turn{0%{transform:scaleX(.6) translateY(1px)}100%{transform:none}}
.ovs-bar{animation:ovs-bar 1.8s ease-in-out infinite alternate;transform-origin:left}
@keyframes ovs-bar{0%{transform:scaleX(.35)}100%{transform:scaleX(1)}}
.ovs-col{animation:ovs-col 1.3s ease-in-out infinite alternate;transform-origin:bottom}
@keyframes ovs-col{0%{transform:scaleY(.3)}100%{transform:scaleY(1)}}
.ovs-pop{animation:ovs-pop 1.6s ease-in-out infinite}
@keyframes ovs-pop{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
.ovs-z{animation:ovs-z 2.6s ease-in-out infinite;opacity:0}
@keyframes ovs-z{0%{opacity:0;transform:translate(0,0)}30%{opacity:.9}100%{opacity:0;transform:translate(8px,-14px)}}
.ovs-desk:focus-visible{outline:2px solid #7DD3FC;outline-offset:2px;border-radius:12px}
@media (prefers-reduced-motion: reduce){.ovs-type,.ovs-busy,.ovs-bar,.ovs-col,.ovs-pop,.ovs-z,.ovs-turn{animation:none}}
`;

/** What the monitor shows: a few department-coloured bars or columns, so each screen looks busy. */
function Screen({ accent, kind, mood, seed }: { accent: string; kind: number; mood: DeskMood; seed: number }) {
  const dim = mood === "off";
  const d = (i: number) => ({ animationDelay: `${((seed * 7 + i * 3) % 10) / 10}s` }) as CSSProperties;
  return (
    <div className={cn("relative h-full w-full overflow-hidden rounded-[5px] p-1.5", dim ? "bg-[#070A14]" : "bg-[#0B1020]")}>
      {dim ? null : kind % 2 === 0 ? (
        <div className="flex h-full flex-col justify-center gap-[5px]">
          {[0.9, 0.6, 0.75].map((w, i) => (
            <div key={i} className="h-[5px] rounded-full ovs-bar" style={{ width: `${w * 100}%`, background: i === 1 ? "#E2E8F0" : accent, opacity: i === 1 ? 0.5 : 0.9, ...d(i) }} />
          ))}
        </div>
      ) : (
        <div className="flex h-full items-end gap-[3px] px-0.5">
          {[0.5, 0.8, 0.4, 1, 0.65, 0.85].map((h, i) => (
            <div key={i} className="flex-1 rounded-t-[2px] ovs-col" style={{ height: `${h * 100}%`, background: accent, ...d(i) }} />
          ))}
        </div>
      )}
      {mood === "broken" && <div className="absolute inset-0 bg-red-500/35" />}
    </div>
  );
}

/** One desk: name tag, monitor, desk top, and the robot sitting in front of it with its back to Sony. */
export function Desk({ agent, station, mood, turned, onPick, big = false, scale = 1, seed = 0 }: {
  agent: Pick<AgentRow, "id" | "name" | "name_zh">; station: Station; mood: DeskMood; turned: boolean;
  onPick?: (() => void) | undefined; big?: boolean; scale?: number; seed?: number;
}) {
  const k = (big ? 0.64 : 0.52) * scale;
  const [hb, ht] = SPRITE_H[station.id] ?? [220, 220];
  const w = (big ? 168 : 128) * scale;
  const h = (big ? 190 : 150) * scale;
  const monW = (big ? 132 : 92) * scale;
  const monH = (big ? 64 : 50) * scale;
  const label = (
    <span className="pointer-events-none absolute left-1/2 top-0 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap text-[11px] font-semibold text-slate-200">
      <span className="h-2 w-2 rounded-full" style={{ background: station.accent }} />{agent.name}
    </span>
  );
  const body = (
    <>
      {label}
      {/* monitor + stand */}
      <div className="absolute left-1/2 -translate-x-1/2 rounded-[7px] border-2 border-[#3B4470] bg-[#151B30] p-[2px] shadow-[0_0_18px_-6px]"
        style={{ top: 18 * scale, width: monW, height: monH, color: mood === "off" ? "transparent" : station.accent }}>
        <Screen accent={station.accent} kind={seed} mood={mood} seed={seed} />
      </div>
      <div className="absolute left-1/2 -translate-x-1/2 bg-[#3B4470]" style={{ top: 18 * scale + monH, width: 6 * scale, height: 7 * scale }} />
      {/* desk top with department-colour edge */}
      <div className="absolute left-1/2 -translate-x-1/2 rounded-[4px] bg-[#2A3152]"
        style={{ top: 24 * scale + monH, width: w - 6, height: 9 * scale, boxShadow: `inset 0 -2px 0 ${station.accent}` }} />
      {/* robot */}
      <div className={cn("pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2", !turned && (mood === "busy" ? "ovs-busy" : mood === "off" ? "" : "ovs-type"))}
        style={{ animationDelay: `${(seed % 5) * 0.17}s` }}>
        <img key={turned ? "t" : "b"} src={turned ? turnUrl(station.id) : backUrl(station.id)} alt="" draggable={false}
          className={cn("block select-none", turned && "ovs-turn", mood === "off" && "opacity-55 grayscale-[.4]")}
          style={{ height: (turned ? ht : hb) * k }} loading="lazy" decoding="async" />
      </div>
      {mood === "waiting" && (
        <span className="ovs-pop pointer-events-none absolute right-0 top-3 z-10 flex items-center gap-1 whitespace-nowrap rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-slate-900 shadow">
          <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-slate-900 text-[9px] text-amber-300">!</span>等你批准
        </span>
      )}
      {mood === "broken" && (
        <span className="ovs-pop pointer-events-none absolute right-0 top-3 z-10 rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white shadow">! 出錯</span>
      )}
      {mood === "off" && (
        <span className="pointer-events-none absolute right-4 top-12 text-xs font-bold text-slate-400">
          <span className="ovs-z absolute">z</span><span className="ovs-z absolute left-2" style={{ animationDelay: "1.2s" }}>Z</span>
        </span>
      )}
    </>
  );
  const box = { width: w, height: h + 14 * scale };
  if (!onPick) return <div className="relative shrink-0" style={box}>{body}</div>;
  return (
    <button type="button" onClick={onPick} className="ovs-desk relative shrink-0 cursor-pointer transition-transform hover:-translate-y-0.5" style={box}
      aria-label={`${agent.name}（${station.zh}）`} title={`${agent.name} · ${agent.name_zh} · ${station.zh}`}>
      {body}
    </button>
  );
}

function EmptyDesk({ scale = 1 }: { scale?: number }) {
  return (
    <div className="relative shrink-0" style={{ width: 128 * scale, height: 160 * scale }}>
      <div className="absolute left-1/2 -translate-x-1/2 rounded-[7px] border-2 border-dashed border-[#3B4470]" style={{ top: 18 * scale, width: 92 * scale, height: 50 * scale }} />
      <div className="absolute left-1/2 -translate-x-1/2 rounded-[4px] bg-[#232945]" style={{ top: 74 * scale, width: 122 * scale, height: 9 * scale }} />
      <div className="absolute left-1/2 -translate-x-1/2 rounded-md bg-[#B08D5B] text-center text-[10px] font-semibold leading-6 text-[#3D2B12]" style={{ top: 96 * scale, width: 52 * scale, height: 26 * scale }}>籌備中</div>
    </div>
  );
}

/** Small wall screen with a real number and a sparkline (like the big screens in an ops room). */
function WallScreen({ title, value, tone, points }: { title: string; value: string; tone: string; points?: number[] | undefined }) {
  const max = Math.max(1, ...(points ?? [0]));
  const path = points && points.length > 1
    ? points.map((p, i) => `${i ? "L" : "M"}${(i / (points.length - 1)) * 100},${28 - (p / max) * 24}`).join(" ")
    : null;
  return (
    <div className="min-w-0 rounded-xl border-2 border-[#2B3358] bg-[#0A0E1C] p-3">
      <p className="flex items-center gap-1.5 truncate text-[11px] font-semibold text-slate-400"><span className="h-2 w-2 rounded-full" style={{ background: tone }} />{title}</p>
      <div className="mt-1 flex items-end justify-between gap-2">
        <span className="text-2xl font-bold tabular-nums text-white sm:text-3xl">{value}</span>
        {path && (
          <svg viewBox="0 0 100 30" className="hidden h-8 w-32 shrink-0 sm:block" preserveAspectRatio="none" aria-hidden="true">
            <path d={path} fill="none" stroke={tone} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
        )}
      </div>
    </div>
  );
}

/** A robot glances back at Sony now and then, so the office feels alive. */
function useGlances(ids: string[]) {
  const [glance, setGlance] = useState<string | null>(null);
  const key = ids.join(",");
  useEffect(() => {
    if (!ids.length) return;
    let off = 0;
    const t = window.setInterval(() => {
      setGlance(ids[Math.floor(Math.random() * ids.length)] ?? null);
      off = window.setTimeout(() => setGlance(null), 1600);
    }, 7000);
    return () => { window.clearInterval(t); window.clearTimeout(off); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return glance;
}

const RECENT = 30 * 60 * 1000;

export interface OverseerProps {
  departments: DepartmentRow[];
  agents: AgentRow[];
  lastRunOf: (a: AgentRow) => number;
  runs: AgentRunRow[];
  /** Station ids whose robots wait for Sony's approval. */
  waitingStations: Set<string>;
  /** Station ids with open tasks (queued / working). */
  busyStations: Set<string>;
  reviewCount: number;
  onPick: (a: AgentRow, s: Station) => void;
}

/** The full Overseer office: wall screens on top, one zone per department, one desk per AI employee. */
export function OverseerOffice({ departments, agents, lastRunOf, runs, waitingStations, busyStations, reviewCount, onPick }: OverseerProps) {
  const [turned, setTurned] = useState<string | null>(null);
  const timer = useRef(0);
  const glance = useGlances(agents.filter((a) => a.status !== "idle").map((a) => a.id));
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const [small, setSmall] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const up = () => setSmall(mq.matches);
    up(); mq.addEventListener("change", up);
    return () => mq.removeEventListener("change", up);
  }, []);
  const scale = small ? 0.74 : 1;
  const now = Date.now();

  const order = [...departments].sort((a, b) =>
    (a.phase === "hq" ? -1 : 0) - (b.phase === "hq" ? -1 : 0) || (a.phase === b.phase ? a.sort - b.sort : a.phase === "pre" ? -1 : 1));
  const shownWaiting = new Set<string>();
  const moodOf = (a: AgentRow, s: Station): DeskMood => {
    if (a.status === "broken") return "broken";
    if (waitingStations.has(s.id) && !shownWaiting.has(s.id)) { shownWaiting.add(s.id); return "waiting"; }
    if (a.status === "idle") return "off";
    if (busyStations.has(s.id) || now - lastRunOf(a) < RECENT) return "busy";
    return "working";
  };
  const pick = (a: AgentRow, s: Station) => {
    setTurned(a.id);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { onPick(a, s); setTurned(null); }, 550);
  };

  const day = runs.filter((r) => now - Date.parse(r.created_at) < 24 * 3600 * 1000);
  const hourly = Array.from({ length: 12 }, (_, i) => day.filter((r) => {
    const age = (now - Date.parse(r.created_at)) / 3600000;
    return age >= (11 - i) * 2 && age < (12 - i) * 2;
  }).length);
  const working = agents.filter((a) => a.status !== "idle" && a.status !== "broken").length;

  let seed = 0;
  return (
    <div className="ovs-floor overflow-hidden rounded-[18px] border border-[#232B4A] p-2.5 sm:p-4">
      <style>{OVS_CSS}</style>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <WallScreen title="上班中" value={`${working}/${agents.length}`} tone="#7DD3FC" />
        <WallScreen title="今天完成" value={String(day.length)} tone="#F472B6" points={hourly} />
        <WallScreen title="等你批准" value={String(reviewCount)} tone="#F5B83D" />
      </div>

      <div className="mt-3 flex flex-wrap gap-2.5 sm:gap-3">
        {order.map((d) => {
          const members = agents.filter((a) => a.department_id === d.id)
            .sort((a, b) => Number(b.is_manager) - Number(a.is_manager) || a.sort - b.sort);
          const hq = d.phase === "hq";
          const n = Math.max(1, members.length) + (hq ? 0.5 : 0);
          return (
            <section key={d.id} aria-label={d.name_zh}
              className={cn("relative min-w-0 rounded-2xl border border-white/[0.07] bg-white/[0.025] px-2 pb-2 pt-8")}
              style={{ flex: `${n} 1 min(100%, ${n * 132 * scale + 24}px)` }}>
              <span className="absolute left-3 top-2.5 flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                {d.name_zh}<span className="text-[11px] font-normal text-slate-500">{members.length ? `${members.length} 人` : "籌備中"}</span>
              </span>
              <div className="flex flex-wrap items-end justify-center gap-x-1 gap-y-2">
                {members.length === 0 ? <EmptyDesk scale={scale} /> : members.map((a) => {
                  const s = stationForAgent(a);
                  return (
                    <Desk key={a.id} agent={a} station={s} mood={moodOf(a, s)} seed={seed++} scale={scale}
                      big={a.is_manager} turned={turned === a.id || glance === a.id} onPick={() => pick(a, s)} />
                  );
                })}
              </div>
            </section>
          );
        })}
        {/* lounge */}
        <section aria-hidden="true" className="relative hidden min-w-0 items-end justify-center gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.025] px-3 pb-3 pt-8 sm:flex" style={{ flex: "1 1 200px" }}>
          <span className="absolute left-3 top-2.5 text-xs font-semibold text-slate-300">茶水間</span>
          <svg viewBox="0 0 120 70" className="h-20 w-auto">
            <rect x="4" y="18" width="112" height="40" rx="12" fill="#3E4C9A" />
            <rect x="14" y="10" width="44" height="30" rx="9" fill="#5568C9" /><rect x="62" y="10" width="44" height="30" rx="9" fill="#5568C9" />
            <rect x="0" y="26" width="16" height="34" rx="7" fill="#4A5BB5" /><rect x="104" y="26" width="16" height="34" rx="7" fill="#4A5BB5" />
          </svg>
          <svg viewBox="0 0 40 70" className="h-20 w-auto">
            <rect x="10" y="44" width="20" height="24" rx="3" fill="#B45309" />
            <ellipse cx="14" cy="34" rx="7" ry="14" fill="#22C55E" transform="rotate(-18 14 34)" />
            <ellipse cx="26" cy="32" rx="7" ry="15" fill="#16A34A" transform="rotate(16 26 32)" />
          </svg>
          <svg viewBox="0 0 36 60" className="h-16 w-auto">
            <rect x="2" y="4" width="32" height="54" rx="4" fill="#475569" /><rect x="7" y="10" width="22" height="10" rx="2" fill="#0B1020" />
            <circle cx="28" cy="15" r="2" fill="#22C55E" /><rect x="12" y="34" width="12" height="12" rx="2" fill="#F8FAFC" />
          </svg>
        </section>
      </div>
    </div>
  );
}
