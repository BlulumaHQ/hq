import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { AgentRow, AgentRunRow, DepartmentRow } from "@/data/store";
import { STATIONS, spriteUrl, stationById, type Pose, type Station } from "@/data/office";
import { useSolidSprite } from "@/lib/solid-sprite";
import { cn } from "@/lib/utils";

// HQ Overseer office. Sony watches from behind the screen: every AI employee sits at its desk with its back
// to him, typing. Office life uses every pose drawn for the robots: they get up and walk to the coffee
// machine or printer, carry files to other departments, stand by their desk holding the approval sign when
// something waits for Sony, and glance back now and then. Tap a robot: it turns, stands up facing Sony and
// keeps standing there talking while its panel is open.
//
// Sprites: back.webp / turn.webp in public/office/<station>/ (seated, cut from ElevenLabs flow
// DGGC2OWyjYtOzed1Etfp at 1024px), standing poses from Storage via spriteUrl() (cut at 1280px, so x0.8).

export const FLOOR = "#0F1527";

/** Native heights (px) of back.webp / turn.webp. */
const SEAT_H: Record<string, [number, number]> = {
  atlas: [195, 205], design: [224, 225], marketing: [222, 221], support: [253, 258], sales: [265, 272], ads: [214, 218],
  research: [213, 218], engineering: [214, 215], qa: [226, 227], security: [232, 232], legal: [228, 229], finance: [216, 221],
};
const backUrl = (s: string) => `/office/${s}/back.webp`;
const turnUrl = (s: string) => `/office/${s}/turn.webp`;

/** Which station (look, chat, work queue) a robot belongs to: its own id first, then its department, else Atlas. */
export function stationForAgent(a: Pick<AgentRow, "id" | "department_id">): Station {
  return STATIONS.find((s) => s.agents.includes(a.id)) ?? (a.department_id ? stationById(a.department_id) : undefined) ?? STATIONS[0]!;
}

export type DeskMood = "working" | "busy" | "broken" | "off";
type Seat = "back" | "turn" | "empty";

export const OVS_CSS = `
.ovs-floor{background-color:${FLOOR};background-image:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px);background-size:36px 36px}
.ovs-type{animation:ovs-type 1.1s ease-in-out infinite alternate}
.ovs-busy{animation:ovs-type .38s ease-in-out infinite alternate}
@keyframes ovs-type{to{transform:translateY(-2px)}}
.ovs-turn{animation:ovs-turn .35s ease-out both}
@keyframes ovs-turn{0%{transform:scaleX(.6) translateY(1px)}100%{transform:none}}
.ovs-step{animation:ovs-step .3s ease-in-out infinite alternate}
@keyframes ovs-step{to{transform:translateY(-5px)}}
.ovs-talk{animation:ovs-talk 1.2s ease-in-out infinite}
@keyframes ovs-talk{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
.ovs-bar{animation:ovs-bar 1.8s ease-in-out infinite alternate;transform-origin:left}
@keyframes ovs-bar{0%{transform:scaleX(.35)}100%{transform:scaleX(1)}}
.ovs-col{animation:ovs-col 1.3s ease-in-out infinite alternate;transform-origin:bottom}
@keyframes ovs-col{0%{transform:scaleY(.3)}100%{transform:scaleY(1)}}
.ovs-pop{animation:ovs-pop 1.6s ease-in-out infinite}
@keyframes ovs-pop{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
.ovs-z{animation:ovs-z 2.6s ease-in-out infinite;opacity:0}
@keyframes ovs-z{0%{opacity:0;transform:translate(0,0)}30%{opacity:.9}100%{opacity:0;transform:translate(8px,-14px)}}
.ovs-dots i{display:inline-block;width:7px;height:7px;margin:0 2px;border-radius:9px;background:#334155;animation:ovs-dot 1.2s ease-in-out infinite}
.ovs-dots i:nth-child(2){animation-delay:.2s}.ovs-dots i:nth-child(3){animation-delay:.4s}
@keyframes ovs-dot{0%,100%{opacity:.25}50%{opacity:1}}
.ovs-steam{animation:ovs-z 2.4s ease-in-out infinite}
.ovs-desk:focus-visible,.ovs-hit:focus-visible{outline:3px solid #7DD3FC;outline-offset:2px;border-radius:12px}
@media (prefers-reduced-motion: reduce){.ovs-type,.ovs-busy,.ovs-bar,.ovs-col,.ovs-pop,.ovs-z,.ovs-turn,.ovs-step,.ovs-talk,.ovs-dots i{animation:none}}
`;

/** What the monitor shows: department-coloured bars or columns, so each screen looks busy. */
function Screen({ accent, kind, mood, seed }: { accent: string; kind: number; mood: DeskMood; seed: number }) {
  const off = mood === "off";
  const d = (i: number) => ({ animationDelay: `${((seed * 7 + i * 3) % 10) / 10}s` }) as CSSProperties;
  return (
    <div className={cn("relative h-full w-full overflow-hidden rounded-[5px] p-1.5", off ? "bg-[#070A14]" : "bg-[#0B1020]")}>
      {off ? null : kind % 2 === 0 ? (
        <div className="flex h-full flex-col justify-center gap-[5px]">
          {[0.9, 0.6, 0.75].map((w, i) => (
            <div key={i} className="ovs-bar h-[5px] rounded-full" style={{ width: `${w * 100}%`, background: i === 1 ? "#E2E8F0" : accent, opacity: i === 1 ? 0.5 : 0.9, ...d(i) }} />
          ))}
        </div>
      ) : (
        <div className="flex h-full items-end gap-[3px] px-0.5">
          {[0.5, 0.8, 0.4, 1, 0.65, 0.85].map((h, i) => (
            <div key={i} className="ovs-col flex-1 rounded-t-[2px]" style={{ height: `${h * 100}%`, background: accent, ...d(i) }} />
          ))}
        </div>
      )}
      {mood === "broken" && <div className="absolute inset-0 bg-red-500/35" />}
    </div>
  );
}

/** Empty office chair seen from behind (when its robot is up and about). */
function Chair({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 60 70" style={{ width: size, height: (size * 70) / 60 }} className="block" aria-hidden="true">
      <rect x="9" y="4" width="42" height="34" rx="9" fill="#1F2640" stroke="#0A0E1C" strokeWidth="3" />
      <rect x="27" y="38" width="6" height="8" fill="#0A0E1C" />
      <rect x="6" y="44" width="48" height="10" rx="5" fill="#2A3150" stroke="#0A0E1C" strokeWidth="3" />
      <path d="M30 54 V62 M30 62 L12 67 M30 62 L48 67 M30 62 L22 69 M30 62 L38 69" stroke="#0A0E1C" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

function Cup() {
  return (
    <svg viewBox="0 0 20 22" className="block h-5 w-5" aria-hidden="true">
      <path d="M3 7 h11 v9 a4 4 0 0 1 -4 4 h-3 a4 4 0 0 1 -4 -4z" fill="#F8FAFC" stroke="#0A0E1C" strokeWidth="1.5" />
      <path d="M14 9 h2 a2.5 2.5 0 0 1 0 5 h-2" fill="none" stroke="#0A0E1C" strokeWidth="1.5" />
      <path className="ovs-steam" d="M7 4 q1 -2 0 -3 M10 4 q1 -2 0 -3" stroke="#CBD5E1" strokeWidth="1.2" fill="none" />
    </svg>
  );
}

export const DESK_W = 128;
export const DESK_W_BIG = 168;
export const DESK_H = 168;

/** One desk: name tag, monitor, desk top and the seated robot (or its empty chair). Drawn in design units. */
export function Desk({ agent, station, mood, seat = "back", turned, onPick, big = false, scale = 1, seed = 0 }: {
  agent: Pick<AgentRow, "id" | "name" | "name_zh">; station: Station; mood: DeskMood; seat?: Seat; turned?: boolean;
  onPick?: (() => void) | undefined; big?: boolean; scale?: number; seed?: number;
}) {
  const s: Seat = turned && seat !== "empty" ? "turn" : seat;
  const k = (big ? 0.64 : 0.52) * scale;
  const [hb, ht] = SEAT_H[station.id] ?? [220, 220];
  const w = (big ? DESK_W_BIG : DESK_W) * scale;
  const monW = (big ? 132 : 92) * scale;
  const monH = (big ? 64 : 50) * scale;
  const body = (
    <>
      <span className="pointer-events-none absolute left-1/2 top-0 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap font-semibold text-slate-200" style={{ fontSize: 12 * Math.max(scale, 0.9) }}>
        <span className="h-2 w-2 rounded-full" style={{ background: station.accent }} />{agent.name}
      </span>
      <div className="absolute left-1/2 -translate-x-1/2 rounded-[7px] border-2 border-[#3B4470] bg-[#151B30] p-[2px] shadow-[0_0_18px_-6px]"
        style={{ top: 18 * scale, width: monW, height: monH, color: mood === "off" ? "transparent" : station.accent }}>
        <Screen accent={station.accent} kind={seed} mood={mood} seed={seed} />
      </div>
      <div className="absolute left-1/2 -translate-x-1/2 bg-[#3B4470]" style={{ top: 18 * scale + monH, width: 6 * scale, height: 7 * scale }} />
      <div className="absolute left-1/2 -translate-x-1/2 rounded-[4px] bg-[#2A3152]"
        style={{ top: 24 * scale + monH, width: w - 6, height: 9 * scale, boxShadow: `inset 0 -2px 0 ${station.accent}` }} />
      <div className={cn("pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2", s === "back" && (mood === "busy" ? "ovs-busy" : mood === "off" ? "" : "ovs-type"))}
        style={{ animationDelay: `${(seed % 5) * 0.17}s` }}>
        {s === "empty" ? (
          <div style={{ paddingBottom: 2 * scale }}><Chair size={(58 * k) / 0.52} /></div>
        ) : (
          <SolidImg key={s} src={s === "turn" ? turnUrl(station.id) : backUrl(station.id)}
            className={cn("block select-none", s === "turn" && "ovs-turn", mood === "off" && "brightness-[.72] grayscale-[.5]")}
            style={{ height: (s === "turn" ? ht : hb) * k }} />
        )}
      </div>
      {mood === "broken" && (
        <span className="ovs-pop pointer-events-none absolute right-0 top-3 z-10 rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-bold text-white shadow">! 出錯</span>
      )}
      {mood === "off" && s !== "empty" && (
        <span className="pointer-events-none absolute right-4 top-12 text-sm font-bold text-slate-400">
          <span className="ovs-z absolute">z</span><span className="ovs-z absolute left-2" style={{ animationDelay: "1.2s" }}>Z</span>
        </span>
      )}
    </>
  );
  const box = { width: w, height: DESK_H * scale };
  if (!onPick) return <div className="relative shrink-0" style={box}>{body}</div>;
  return (
    <button type="button" onClick={onPick} className="ovs-desk relative shrink-0 cursor-pointer" style={box}
      aria-label={`${agent.name}（${station.zh}）`} title={`${agent.name} · ${agent.name_zh} · ${station.zh}`}>
      {body}
    </button>
  );
}

/** Sprite with the see-through pixels inside the robot filled, so no transparent faces when robots overlap. */
function SolidImg({ src, className, style }: { src: string; className?: string; style?: CSSProperties }) {
  const url = useSolidSprite(src);
  return <img src={url} alt="" draggable={false} decoding="async" className={className} style={style} />;
}

/** A standing robot (front poses from Storage). */
function Standing({ station, pose, big, flip }: { station: Station; pose: Pose; big?: boolean; flip?: boolean }) {
  const [, nh] = station.size[pose];
  const k = (big ? 0.64 : 0.52) * 0.8;
  return (
    <SolidImg src={spriteUrl(station.id, pose)} className="block max-w-none select-none"
      style={{ height: nh * k, transform: flip ? "scaleX(-1)" : undefined }} />
  );
}

/* ---------- layout (design units) ---------- */

const ZONE_PAD = 10;
const ZONE_HEAD = 26;
const ZONE_H = ZONE_HEAD + DESK_H + 8;
const GAP = 12;
const WALL_H = 92;
const LOUNGE_W = 320;
/** Extra height per additional line of desks when a department is wider than the office (phones). */
const LINE_H = DESK_H + 6;

export type OfficeLang = "zh" | "en";
const LABELS = {
  zh: { working: "上班中", done: "今天完成", approve: "等你批准", people: (n: number) => `${n} 人`, soon: "籌備中", lounge: "茶水間", coffee: "咖啡", printer: "印表機" },
  en: { working: "On duty", done: "Done today", approve: "Needs approval", people: (n: number) => `${n}`, soon: "Coming soon", lounge: "Lounge", coffee: "Coffee", printer: "Printer" },
} as const;

interface ZoneBox { dept: DepartmentRow | null; x: number; y: number; w: number; h: number; members: AgentRow[]; lines: AgentRow[][] }
interface Spot { x: number; y: number } // bottom-centre of a standing robot
interface DeskBox { x: number; y: number; w: number; stand: Spot; front: Spot }

export function officeLayout(departments: DepartmentRow[], agents: AgentRow[], W: number) {
  const order = [...departments].sort((a, b) =>
    (a.phase === "hq" ? -1 : 0) - (b.phase === "hq" ? -1 : 0) || (a.phase === b.phase ? a.sort - b.sort : a.phase === "pre" ? -1 : 1));
  const items = order.map((dept) => {
    const members = agents.filter((a) => a.department_id === dept.id)
      .sort((a, b) => Number(b.is_manager) - Number(a.is_manager) || a.sort - b.sort);
    // a department wider than the office (e.g. 10 desks on a phone) wraps its desks onto extra lines
    const maxInner = W - ZONE_PAD * 2;
    const lines: AgentRow[][] = [];
    let line: AgentRow[] = []; let lw = 0;
    for (const a of members) {
      const dw = a.is_manager ? DESK_W_BIG : DESK_W;
      if (line.length && lw + dw > maxInner) { lines.push(line); line = []; lw = 0; }
      line.push(a); lw += dw;
    }
    if (line.length) lines.push(line);
    const widths = lines.map((l) => l.reduce((t, a) => t + (a.is_manager ? DESK_W_BIG : DESK_W), 0));
    const inner = widths.length ? Math.max(...widths) : DESK_W;
    const h = ZONE_H + Math.max(0, lines.length - 1) * LINE_H;
    return { dept: dept as DepartmentRow | null, members, lines, w: inner + ZONE_PAD * 2, h };
  });
  items.push({ dept: null, members: [], lines: [], w: LOUNGE_W, h: ZONE_H });
  const rows: (typeof items)[] = [];
  let row: typeof items = [];
  let used = 0;
  for (const it of items) {
    const need = it.w + (row.length ? GAP : 0);
    if (row.length && used + need > W) { rows.push(row); row = []; used = 0; }
    used += it.w + (row.length ? GAP : 0);
    row.push(it);
  }
  if (row.length) rows.push(row);
  const zones: ZoneBox[] = [];
  let y = WALL_H + GAP;
  for (const r of rows) {
    const base = r.reduce((t, it) => t + it.w, 0) + GAP * (r.length - 1);
    const extra = (W - base) / r.length;
    const rowH = Math.max(...r.map((it) => it.h));
    let x = 0;
    for (const it of r) { zones.push({ dept: it.dept, members: it.members, lines: it.lines, x, y, w: it.w + extra, h: rowH }); x += it.w + extra + GAP; }
    y += rowH + GAP;
  }
  const H = y - GAP;
  const desks = new Map<string, DeskBox>();
  let lounge: ZoneBox | undefined;
  for (const z of zones) {
    if (!z.dept) { lounge = z; continue; }
    z.lines.forEach((ln, li) => {
      const inner = ln.reduce((t, a) => t + (a.is_manager ? DESK_W_BIG : DESK_W), 0);
      let x = z.x + (z.w - inner) / 2;
      const y = z.y + ZONE_HEAD + li * LINE_H;
      for (const a of ln) {
        const w = a.is_manager ? DESK_W_BIG : DESK_W;
        desks.set(a.id, { x, y, w, stand: { x: x + w * 0.82, y: y + DESK_H }, front: { x: x + w / 2, y: y + DESK_H + 2 } });
        x += w;
      }
    });
  }
  const coffee: Spot = lounge ? { x: lounge.x + lounge.w * 0.56, y: lounge.y + lounge.h - 8 } : { x: W - 60, y: H - 8 };
  const printer: Spot = lounge ? { x: lounge.x + lounge.w * 0.8, y: lounge.y + lounge.h - 8 } : { x: W - 30, y: H - 8 };
  return { zones, desks, H, coffee, printer };
}
type Layout = ReturnType<typeof officeLayout>;

/* ---------- office life ---------- */

type Errand = "coffee" | "printer" | "deliver";
interface Walker { id: string; x: number; y: number; pose: Pose; flip: boolean; dur: number; errand: Errand; sip?: boolean }

const SPEED = 150; // design units per second

/** Robots get up on their own: coffee, printer, or carrying a file to a colleague in another department. */
function useOfficeLife(eligible: string[], L: Layout) {
  const [walkers, setWalkers] = useState<Record<string, Walker>>({});
  const timers = useRef<number[]>([]);
  const lRef = useRef(L);
  lRef.current = L;
  const eRef = useRef(eligible);
  eRef.current = eligible;
  const out = useRef(new Set<string>());

  useEffect(() => {
    const later = (ms: number, fn: () => void) => { timers.current.push(window.setTimeout(fn, ms)); };
    const put = (id: string, w: Walker | null) => setWalkers((all) => {
      const next = { ...all };
      if (w) next[id] = w; else delete next[id];
      return next;
    });
    const start = () => {
      const pool = eRef.current.filter((id) => !out.current.has(id));
      if (out.current.size >= 3 || pool.length === 0) return;
      const id = pool[Math.floor(Math.random() * pool.length)]!;
      const sp = lRef.current;
      const desk = sp.desks.get(id);
      if (!desk) return;
      const others = [...sp.desks.entries()].filter(([o]) => o !== id);
      const r = Math.random();
      const errand: Errand = r < 0.35 ? "coffee" : r < 0.6 || others.length === 0 ? "printer" : "deliver";
      const dest = errand === "coffee" ? sp.coffee : errand === "printer" ? sp.printer : others[Math.floor(Math.random() * others.length)]![1].front;
      const home = desk.stand;
      const dur = Math.max(1.2, Math.hypot(dest.x - home.x, dest.y - home.y) / SPEED);
      const stay = errand === "coffee" ? 3200 : 2200;
      const goPose: Pose = errand === "deliver" ? "carrying" : "walking";
      const backPose: Pose = errand === "printer" ? "carrying" : "walking";
      out.current.add(id);
      put(id, { id, ...home, pose: "idle", flip: false, dur: 0, errand });
      later(450, () => put(id, { id, ...dest, pose: goPose, flip: dest.x < home.x, dur, errand }));
      later(450 + dur * 1000, () => put(id, { id, ...dest, pose: "idle", flip: false, dur: 0, errand, sip: errand === "coffee" }));
      later(450 + dur * 1000 + stay, () => put(id, { id, ...home, pose: backPose, flip: home.x < dest.x, dur, errand, sip: errand === "coffee" }));
      later(450 + dur * 2000 + stay, () => put(id, { id, ...home, pose: "idle", flip: false, dur: 0, errand }));
      later(800 + dur * 2000 + stay, () => { put(id, null); out.current.delete(id); });
    };
    later(1200, start);
    later(3000, start);
    const t = window.setInterval(start, 4000);
    const all = timers.current;
    return () => { window.clearInterval(t); all.forEach((x) => window.clearTimeout(x)); };
  }, []);
  return walkers;
}

/** A robot glances back at Sony now and then. */
function useGlances(ids: string[]) {
  const [glance, setGlance] = useState<string | null>(null);
  const ref = useRef(ids);
  ref.current = ids;
  useEffect(() => {
    let off = 0;
    const t = window.setInterval(() => {
      const list = ref.current;
      if (!list.length) return;
      setGlance(list[Math.floor(Math.random() * list.length)] ?? null);
      off = window.setTimeout(() => setGlance(null), 1600);
    }, 6000);
    return () => { window.clearInterval(t); window.clearTimeout(off); };
  }, []);
  return glance;
}

/** Wall screen with a real number and a sparkline. */
function WallScreen({ title, value, tone, points }: { title: string; value: string; tone: string; points?: number[] | undefined }) {
  const max = Math.max(1, ...(points ?? [0]));
  const path = points && points.length > 1
    ? points.map((p, i) => `${i ? "L" : "M"}${(i / (points.length - 1)) * 100},${28 - (p / max) * 24}`).join(" ")
    : null;
  return (
    <div className="flex h-full min-w-0 flex-col justify-center rounded-xl border-2 border-[#2B3358] bg-[#0A0E1C] px-5">
      <p className="flex items-center gap-2 truncate text-[15px] font-semibold text-slate-400"><span className="h-2.5 w-2.5 rounded-full" style={{ background: tone }} />{title}</p>
      <div className="mt-1 flex items-end justify-between gap-2">
        <span className="text-[38px] font-bold leading-none tabular-nums text-white">{value}</span>
        {path && (
          <svg viewBox="0 0 100 30" className="h-10 w-44 shrink-0" preserveAspectRatio="none" aria-hidden="true">
            <path d={path} fill="none" stroke={tone} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
        )}
      </div>
    </div>
  );
}

function Lounge({ z, lang }: { z: ZoneBox; lang: OfficeLang }) {
  const T = LABELS[lang];
  return (
    <div className="absolute rounded-2xl border border-white/[0.07] bg-white/[0.025]" style={{ left: z.x, top: z.y, width: z.w, height: z.h }} aria-hidden="true">
      <span className="absolute left-3 top-1.5 text-[14px] font-semibold text-slate-300">{T.lounge}</span>
      <svg viewBox="0 0 120 70" className="absolute" style={{ left: "4%", bottom: 18, width: Math.min(150, z.w * 0.36) }}>
        <rect x="4" y="18" width="112" height="40" rx="12" fill="#3E4C9A" />
        <rect x="14" y="10" width="44" height="30" rx="9" fill="#5568C9" /><rect x="62" y="10" width="44" height="30" rx="9" fill="#5568C9" />
        <rect x="0" y="26" width="16" height="34" rx="7" fill="#4A5BB5" /><rect x="104" y="26" width="16" height="34" rx="7" fill="#4A5BB5" />
      </svg>
      <svg viewBox="0 0 40 70" className="absolute" style={{ left: "40%", bottom: 16, height: 74 }}>
        <rect x="10" y="44" width="20" height="24" rx="3" fill="#B45309" />
        <ellipse cx="14" cy="34" rx="7" ry="14" fill="#22C55E" transform="rotate(-18 14 34)" />
        <ellipse cx="26" cy="32" rx="7" ry="15" fill="#16A34A" transform="rotate(16 26 32)" />
      </svg>
      <svg viewBox="0 0 36 64" className="absolute" style={{ left: "60%", bottom: 70, height: 82 }}>
        <rect x="2" y="6" width="32" height="56" rx="4" fill="#475569" /><rect x="7" y="12" width="22" height="10" rx="2" fill="#0B1020" />
        <circle cx="28" cy="17" r="2" fill="#22C55E" /><rect x="12" y="36" width="12" height="12" rx="2" fill="#F8FAFC" />
      </svg>
      <svg viewBox="0 0 60 50" className="absolute" style={{ right: "4%", bottom: 76, width: 70 }}>
        <rect x="4" y="16" width="52" height="30" rx="5" fill="#64748B" /><rect x="12" y="4" width="36" height="14" rx="2" fill="#F8FAFC" />
        <rect x="10" y="24" width="40" height="4" rx="2" fill="#0B1020" /><circle cx="48" cy="38" r="2.5" fill="#22D3EE" />
      </svg>
      <span className="absolute text-[11px] text-slate-500" style={{ left: "58%", bottom: 54 }}>{T.coffee}</span>
      <span className="absolute text-[11px] text-slate-500" style={{ right: "7%", bottom: 58 }}>{T.printer}</span>
    </div>
  );
}

const RECENT = 30 * 60 * 1000;

export interface OverseerProps {
  departments: DepartmentRow[];
  agents: AgentRow[];
  lastRunOf: (a: AgentRow) => number;
  runs: AgentRunRow[];
  waitingStations: Set<string>;
  busyStations: Set<string>;
  reviewCount: number;
  /** The robot Sony is talking to: it stands up facing him until this is cleared. */
  talkingId: string | null;
  onPick: (a: AgentRow, s: Station) => void;
  /** Max height (px) the office may take on wide screens, so the whole office fits without scrolling. */
  maxHeight?: number | undefined;
  /** Label language for the wall, zones and lounge (展示模式 English screenshots). Default zh. */
  lang?: OfficeLang;
}

/** The whole office, laid out in design units and scaled to fit the width (and height on desktop). */
export function OverseerOffice({ departments, agents, lastRunOf, runs, waitingStations, busyStations, reviewCount, talkingId, onPick, maxHeight, lang = "zh" }: OverseerProps) {
  const T = LABELS[lang];
  const wrap = useRef<HTMLDivElement>(null);
  const [cw, setCw] = useState(0);
  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const up = () => setCw(el.clientWidth);
    up();
    const ro = new ResizeObserver(up);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const portrait = cw > 0 && cw < 640;
  const W = portrait ? 860 : 1640;
  const L = useMemo(() => officeLayout(departments, agents, W), [departments, agents, W]);
  const PAD = 16;
  const fitW = cw ? (cw - 2) / (W + PAD * 2) : 0.4;
  const scale = maxHeight && !portrait ? Math.min(fitW, maxHeight / (L.H + PAD * 2)) : fitW;

  const now = Date.now();
  const moodOf = (a: AgentRow, s: Station): DeskMood => {
    if (a.status === "broken") return "broken";
    if (a.status === "idle") return "off";
    if (busyStations.has(s.id) || now - lastRunOf(a) < RECENT) return "busy";
    return "working";
  };
  // the first robot of each station with something to approve stands by its desk holding the sign
  const waitingIds = new Set<string>();
  const seenSt = new Set<string>();
  for (const a of agents) {
    const s = stationForAgent(a);
    if (waitingStations.has(s.id) && !seenSt.has(s.id) && a.status !== "idle") { seenSt.add(s.id); waitingIds.add(a.id); }
  }
  const eligible = agents.filter((a) => a.status === "ok" && !a.is_manager && !waitingIds.has(a.id) && a.id !== talkingId).map((a) => a.id);
  const walkers = useOfficeLife(eligible, L);
  const glance = useGlances(eligible.filter((id) => !walkers[id]));
  const [turning, setTurning] = useState<string | null>(null);
  const tm = useRef(0);
  useEffect(() => () => window.clearTimeout(tm.current), []);

  const pick = (a: AgentRow, s: Station) => {
    setTurning(a.id);
    onPick(a, s);
    window.clearTimeout(tm.current);
    tm.current = window.setTimeout(() => setTurning(null), 450);
  };

  const day = runs.filter((r) => now - Date.parse(r.created_at) < 24 * 3600 * 1000);
  const hourly = Array.from({ length: 12 }, (_, i) => day.filter((r) => {
    const age = (now - Date.parse(r.created_at)) / 3600000;
    return age >= (11 - i) * 2 && age < (12 - i) * 2;
  }).length);
  const working = agents.filter((a) => a.status !== "idle" && a.status !== "broken").length;
  const byId = new Map(agents.map((a) => [a.id, a]));

  let seed = 0;
  return (
    <div ref={wrap} className="ovs-floor w-full overflow-hidden rounded-[18px] border border-[#232B4A]">
      <style>{OVS_CSS}</style>
      <div className="relative mx-auto" style={{ width: (W + PAD * 2) * scale, height: (L.H + PAD * 2) * scale }}>
        <div className="absolute left-0 top-0 origin-top-left" style={{ width: W, height: L.H, transform: `scale(${scale}) translate(${PAD}px, ${PAD}px)` }}>
          <div className="absolute left-0 right-0 top-0 grid grid-cols-3 gap-3" style={{ height: WALL_H }}>
            <WallScreen title={T.working} value={`${working}/${agents.length}`} tone="#7DD3FC" />
            <WallScreen title={T.done} value={String(day.length)} tone="#F472B6" points={hourly} />
            <WallScreen title={T.approve} value={String(reviewCount)} tone="#F5B83D" />
          </div>

          {L.zones.map((z) => z.dept ? (
            <div key={z.dept.id} className="absolute rounded-2xl border border-white/[0.07] bg-white/[0.025]" style={{ left: z.x, top: z.y, width: z.w, height: z.h }}>
              <span className="absolute left-3 top-1.5 flex items-center gap-1.5 text-[14px] font-semibold text-slate-300">
                {z.dept.name_zh}<span className="text-[12px] font-normal text-slate-500">{z.members.length ? T.people(z.members.length) : T.soon}</span>
              </span>
              {z.members.length === 0 && (
                <div className="absolute left-1/2 -translate-x-1/2 rounded-md bg-[#B08D5B] px-3 text-[12px] font-semibold leading-7 text-[#3D2B12]" style={{ top: ZONE_HEAD + 80 }}>{T.soon}</div>
              )}
            </div>
          ) : <Lounge key="lounge" z={z} lang={lang} />)}

          {agents.map((a) => {
            const d = L.desks.get(a.id);
            if (!d) return null;
            const s = stationForAgent(a);
            const talking = talkingId === a.id && turning !== a.id;
            const away = Boolean(walkers[a.id]) || waitingIds.has(a.id) || talking;
            return (
              <div key={a.id} className="absolute" style={{ left: d.x, top: d.y }}>
                <Desk agent={a} station={s} mood={moodOf(a, s)} seed={seed++} big={a.is_manager}
                  seat={away ? "empty" : "back"} turned={glance === a.id || turning === a.id} onPick={() => pick(a, s)} />
              </div>
            );
          })}

          {/* waiting for Sony: standing beside the desk holding the approval sign */}
          {[...waitingIds].map((id) => {
            const a = byId.get(id); const d = L.desks.get(id);
            if (!a || !d || id === talkingId) return null;
            const s = stationForAgent(a);
            return (
              <button key={`w-${id}`} type="button" onClick={() => pick(a, s)} className="ovs-hit ovs-pop absolute z-20 -translate-x-1/2 -translate-y-full cursor-pointer"
                style={{ left: d.stand.x, top: d.stand.y }} aria-label={`${a.name} 等你批准`}>
                <Standing station={s} pose="waiting" big={a.is_manager} />
              </button>
            );
          })}

          {/* the robot Sony is talking to: stood up, facing him, until the panel closes */}
          {talkingId && turning !== talkingId && (() => {
            const a = byId.get(talkingId); const d = L.desks.get(talkingId);
            if (!a || !d) return null;
            const s = stationForAgent(a);
            return (
              <div className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-full" style={{ left: d.stand.x, top: d.stand.y }}>
                <div className="ovs-talk origin-bottom" style={{ transform: "scale(1.3)" }}>
                  <Standing station={s} pose={waitingIds.has(a.id) ? "waiting" : "idle"} big={a.is_manager} />
                </div>
                <div className="ovs-dots absolute -right-9 -top-9 whitespace-nowrap rounded-2xl rounded-bl-sm bg-white px-3 py-2 shadow-lg"><i /><i /><i /></div>
                <div className="absolute -bottom-1 left-1/2 -z-10 h-3 w-[90%] -translate-x-1/2 rounded-full" style={{ background: s.accent, opacity: 0.55, filter: "blur(6px)" }} />
              </div>
            );
          })()}

          {/* robots out of their seats */}
          {Object.values(walkers).map((w) => {
            const a = byId.get(w.id);
            if (!a || w.id === talkingId) return null;
            const s = stationForAgent(a);
            return (
              <button key={`walk-${w.id}`} type="button" onClick={() => pick(a, s)} aria-label={a.name}
                className="ovs-hit absolute z-20 -translate-x-1/2 -translate-y-full cursor-pointer"
                style={{ left: w.x, top: w.y, transition: `left ${w.dur}s linear, top ${w.dur}s linear` }}>
                <div className={w.dur ? "ovs-step" : undefined}>
                  <Standing station={s} pose={w.pose} flip={w.flip} big={a.is_manager} />
                </div>
                {w.sip && <span className="absolute right-0 top-1/3"><Cup /></span>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
