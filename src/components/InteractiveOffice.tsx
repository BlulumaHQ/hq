import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Check, ExternalLink, ImagePlus, Loader2, Send, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { AgentRow, AgentRunRow, DepartmentRow } from "@/data/store";
import { AgentOffice, type RoomBadge } from "@/components/AgentOffice";
import {
  STATIONS, STATE_LABEL, TASK_LABEL, poseFor, spriteUrl, stationById, stationState, useOffice,
  type OfficeTask, type Pose, type Station, type StationState,
} from "@/data/office";
import { relativeActivityTime } from "@/data/mapping";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

// Same navy as the pose sheets' background, so cut-out edges disappear into the floor.
const FLOOR = "#0F1527";

const chip: Record<StationState, string> = {
  idle: "bg-muted text-muted-foreground",
  working: "bg-sky-100 text-sky-800",
  waiting: "bg-amber-100 text-amber-900",
};

type Msg = { role: "user" | "assistant"; content: string; actions?: string[] };
interface Live { state: StationState; open: number; review: number }

function Sprite({ s, pose, scale, className }: { s: Station; pose: Pose; scale: number; className?: string }) {
  const [w, h] = s.size[pose];
  return (
    <img src={spriteUrl(s.id, pose)} alt="" width={Math.round(w * scale)} height={Math.round(h * scale)}
      draggable={false} className={cn("pointer-events-none select-none", className)} loading="lazy" decoding="async" />
  );
}

function StatusChip({ live }: { live: Live }) {
  const extra = live.state === "waiting" ? ` · ${live.review}` : live.state === "working" && live.open > 0 ? ` · ${live.open}` : "";
  return <span className={cn("inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium", chip[live.state])}>{STATE_LABEL[live.state]}{extra}</span>;
}

function OfficeTaskRow({ t }: { t: OfficeTask }) {
  return (
    <li className="flex gap-3 rounded-xl border border-border p-3">
      {t.ref_url && <img src={t.ref_url} alt="" className="h-12 w-12 shrink-0 rounded-lg border border-border object-contain" />}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{t.title}</span>
          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">{TASK_LABEL[t.status]}</span>
        </div>
        {t.detail && <p className="mt-0.5 text-xs text-muted-foreground">{t.detail}</p>}
        {t.review_note && <p className="mt-0.5 text-xs">你的備註：{t.review_note}</p>}
        <p className="mt-0.5 text-[11px] text-muted-foreground">{relativeActivityTime(Date.parse(t.updated_at))}</p>
      </div>
    </li>
  );
}

/** Side panel for one robot: 對話 / 進度 / 交付物. */
function StationPanel({ s, live, tasks, runs, desktop, msgs, onMsgs, office }: {
  s: Station; live: Live; tasks: OfficeTask[]; runs: AgentRunRow[]; desktop: boolean;
  msgs: Msg[]; onMsgs: (m: Msg[]) => void; office: ReturnType<typeof useOffice>;
}) {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [job, setJob] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const client = useQueryClient();
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [msgs, busy]);

  const send = async (text: string) => {
    const clean = text.trim();
    if (!clean || busy) return;
    const next: Msg[] = [...msgs, { role: "user", content: clean }];
    onMsgs(next);
    setInput("");
    setBusy(true);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("請重新登入");
      // Same HQ 助理 API; the first message tells it which department Sony is talking to.
      const context = `（我在 HQ 辦公室點了「${s.zh}」的機器人 ${s.name}，負責：${s.duty}。請用這個部門的角度回答。）\n`;
      const payload = next.map(({ role, content }, i) => ({ role, content: i === 0 ? context + content : content }));
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
        body: JSON.stringify({ messages: payload }),
      });
      if (res.status === 401) throw new Error("請重新登入");
      const reply = (await res.json()) as { text: string; actions: string[] };
      onMsgs([...next, { role: "assistant", content: reply.text, actions: reply.actions }]);
      if (reply.actions.length) void client.invalidateQueries({ queryKey: ["pcc"] });
    } catch (e) {
      onMsgs([...next, { role: "assistant", content: e instanceof Error ? e.message : "出錯了，請再試一次。" }]);
    } finally {
      setBusy(false);
    }
  };

  const addJob = async () => {
    if (!job.trim()) return;
    const row = await office.createTask({ station: s.id, title: job.trim().slice(0, 140) });
    if (row) { setJob(""); toast.success(`已交給${s.zh}`); }
  };
  const upload = async (f: File | undefined) => {
    if (!f) return;
    setUploading(true);
    const row = await office.dropReference(f);
    setUploading(false);
    if (row) toast.success("Logo 任務已建立，設計部會接手");
  };

  const active = tasks.filter((t) => t.status === "queued" || t.status === "working" || t.status === "review");
  const done = tasks.filter((t) => t.deliverable_url || t.ref_url || t.status === "approved");

  return (
    <SheetContent side={desktop ? "right" : "bottom"}
      className={cn("flex flex-col gap-0 p-0", desktop ? "w-full sm:max-w-md" : "h-[92dvh] rounded-t-3xl")}>
      <SheetHeader className="border-b border-border px-5 py-4 text-left">
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 shrink-0 items-end justify-center overflow-hidden rounded-2xl" style={{ background: FLOOR }}>
            <Sprite s={s} pose={poseFor(live.state)} scale={0.3} />
          </div>
          <div className="min-w-0">
            <SheetTitle>{s.zh} · {s.name}</SheetTitle>
            <SheetDescription>{s.duty} · {STATE_LABEL[live.state]}</SheetDescription>
          </div>
        </div>
      </SheetHeader>
      <Tabs defaultValue="chat" className="flex min-h-0 flex-1 flex-col">
        <TabsList className="mx-5 mt-3 grid grid-cols-3">
          <TabsTrigger value="chat">對話</TabsTrigger>
          <TabsTrigger value="progress">進度{active.length > 0 && ` · ${active.length}`}</TabsTrigger>
          <TabsTrigger value="files">交付物</TabsTrigger>
        </TabsList>

        <TabsContent value="chat" className="mt-0 flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden">
          <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
            {msgs.length === 0 && <p className="text-sm text-muted-foreground">跟 {s.name} 說要做什麼，或問它現在的進度。</p>}
            {msgs.map((m, i) => (
              <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                <div className={cn("max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                  m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground")}>
                  {m.content}
                  {m.actions && m.actions.length > 0 && (
                    <ul className="mt-2 space-y-1 border-t border-border pt-2 text-xs text-muted-foreground">
                      {m.actions.map((a) => <li key={a} className="flex gap-1"><Check className="mt-0.5 h-3 w-3 shrink-0" />{a}</li>)}
                    </ul>
                  )}
                </div>
              </div>
            ))}
            {busy && <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />{s.name} 想一下…</div>}
            <div ref={endRef} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); void send(input); }}
            className="flex items-end gap-2 border-t border-border p-3 pb-[calc(env(safe-area-inset-bottom)+12px)]">
            <label htmlFor={`office-chat-${s.id}`} className="sr-only">跟 {s.name} 說</label>
            <textarea id={`office-chat-${s.id}`} value={input} onChange={(e) => setInput(e.target.value)} rows={1}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(input); } }}
              placeholder={`跟 ${s.name} 說…`}
              className="max-h-32 min-h-11 flex-1 resize-none rounded-xl border border-input bg-background px-3 py-2.5 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            <button type="submit" disabled={busy || !input.trim()} aria-label="送出"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground disabled:opacity-50">
              <Send className="h-4 w-4" />
            </button>
          </form>
        </TabsContent>

        <TabsContent value="progress" className="mt-0 flex-1 space-y-4 overflow-y-auto px-5 py-4 data-[state=inactive]:hidden">
          <form onSubmit={(e) => { e.preventDefault(); void addJob(); }} className="flex gap-2">
            <label htmlFor={`office-job-${s.id}`} className="sr-only">交代一件事</label>
            <input id={`office-job-${s.id}`} value={job} onChange={(e) => setJob(e.target.value)} placeholder="交代一件事…"
              className="h-11 min-w-0 flex-1 rounded-xl border border-input bg-background px-3 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            <Button type="submit" className="h-11" disabled={!job.trim()}>交給它</Button>
          </form>
          {s.drop && (
            <>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
              <Button variant="outline" className="h-11 w-full" disabled={uploading} onClick={() => fileRef.current?.click()}>
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}上傳參考圖，開 Logo 任務
              </Button>
            </>
          )}
          {s.id === "atlas" && live.review > 0 && (
            <Link to="/morning" className="flex items-center justify-between rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
              Atlas 有決定等你回覆 <ExternalLink className="h-4 w-4" />
            </Link>
          )}
          <section>
            <h3 className="text-sm font-semibold">手上的工作</h3>
            {active.length === 0 ? <p className="mt-1 text-sm text-muted-foreground">目前沒有排隊的工作。</p>
              : <ul className="mt-2 space-y-2">{active.map((t) => <OfficeTaskRow key={t.id} t={t} />)}</ul>}
          </section>
          <section>
            <h3 className="text-sm font-semibold">最近做過</h3>
            {runs.length === 0 ? <p className="mt-1 text-sm text-muted-foreground">還沒有工作紀錄。</p> : (
              <ul className="mt-2 space-y-1.5 text-sm">
                {runs.slice(0, 8).map((r) => (
                  <li key={r.id} className="flex gap-2"><span className="w-16 shrink-0 text-xs text-muted-foreground">{relativeActivityTime(Date.parse(r.created_at))}</span><span>{r.summary}</span></li>
                ))}
              </ul>
            )}
          </section>
        </TabsContent>

        <TabsContent value="files" className="mt-0 flex-1 overflow-y-auto px-5 py-4 data-[state=inactive]:hidden">
          {done.length === 0 ? <p className="text-sm text-muted-foreground">還沒有交付物。做完的東西會先放到審批桌，等你批准。</p> : (
            <ul className="space-y-2">
              {done.map((t) => (
                <li key={t.id} className="rounded-xl border border-border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{t.title}</span>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">{TASK_LABEL[t.status]}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {t.ref_url && <a href={t.ref_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-primary underline-offset-2 hover:underline">參考圖 <ExternalLink className="h-3.5 w-3.5" /></a>}
                    {t.deliverable_url && <a href={t.deliverable_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-primary underline-offset-2 hover:underline">成品 <ExternalLink className="h-3.5 w-3.5" /></a>}
                  </div>
                  {t.deliverable_note && <p className="mt-1 text-xs text-muted-foreground">{t.deliverable_note}</p>}
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>
    </SheetContent>
  );
}

/** 審批桌: everything a robot finished waits here. Approve or send back — nothing is sent anywhere automatically. */
function ApprovalDesk({ tasks, openDecisions, office }: { tasks: OfficeTask[]; openDecisions: number; office: ReturnType<typeof useOffice> }) {
  const queue = tasks.filter((t) => t.status === "review");
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [note, setNote] = useState("");
  return (
    <section id="approval-desk" className="panel scroll-mt-24 p-4 sm:p-5" aria-label="審批桌">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold">審批桌{queue.length > 0 && ` · ${queue.length}`}</h2>
        <p className="text-xs text-muted-foreground">批准只是標記，不會自動寄出任何東西。</p>
      </div>
      {openDecisions > 0 && (
        <Link to="/morning" className="mt-3 flex items-center justify-between rounded-xl border border-border p-3 text-sm hover:bg-accent">
          <span>Atlas 還有 {openDecisions} 個決定等你（晨報）</span><ExternalLink className="h-4 w-4 text-muted-foreground" />
        </Link>
      )}
      {queue.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">目前沒有等你批准的東西。</p> : (
        <ul className="mt-3 grid gap-3 md:grid-cols-2">
          {queue.map((t) => {
            const s = stationById(t.station);
            return (
              <li key={t.id} className="rounded-2xl border border-border p-3" data-review={t.id}>
                <div className="flex gap-3">
                  {s && <div className="flex h-14 w-14 shrink-0 items-end justify-center overflow-hidden rounded-xl" style={{ background: FLOOR }}><Sprite s={s} pose="carrying" scale={0.3} /></div>}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-muted-foreground">{s?.zh ?? t.station}</p>
                    <p className="font-medium">{t.title}</p>
                    {(t.deliverable_note || t.detail) && <p className="mt-0.5 text-xs text-muted-foreground">{t.deliverable_note ?? t.detail}</p>}
                    <div className="mt-1 flex flex-wrap gap-3 text-sm">
                      {t.deliverable_url && <a href={t.deliverable_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">打開成品 <ExternalLink className="h-3.5 w-3.5" /></a>}
                      {t.ref_url && <a href={t.ref_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-muted-foreground hover:underline">參考圖</a>}
                    </div>
                  </div>
                </div>
                {rejecting === t.id ? (
                  <div className="mt-3 space-y-2">
                    <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="哪裡要改？（可以不填）" autoFocus />
                    <div className="grid grid-cols-2 gap-2">
                      <Button variant="outline" className="h-11" onClick={() => { setRejecting(null); setNote(""); }}>取消</Button>
                      <Button variant="destructive" className="h-11" onClick={async () => { if (await office.review(t.id, "rejected", note)) toast.success("已退回"); setRejecting(null); setNote(""); }}>確定退回</Button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Button variant="outline" className="h-11" onClick={() => setRejecting(t.id)}><Undo2 className="h-4 w-4" />退回</Button>
                    <Button className="h-11" onClick={async () => { if (await office.review(t.id, "approved")) toast.success("已批准"); }}><Check className="h-4 w-4" />批准</Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function useIsDesktop() {
  const [desktop, setDesktop] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return desktop;
}

/** Which station (chat / work queue) a robot belongs to: its own id first, then its department. */
export function stationForAgent(a: Pick<AgentRow, "id" | "department_id">): Station | undefined {
  return STATIONS.find((s) => s.agents.includes(a.id)) ?? (a.department_id ? stationById(a.department_id) : undefined) ?? stationById("atlas");
}

/**
 * HQ 互動辦公室: every department is a room and every AI employee sits at a desk working
 * (same office as before, all employees). Room chips come from real data
 * (pcc_office_tasks + recent pcc_agent_runs + Atlas's open decisions). Tap any robot to chat with its
 * department, see progress and deliverables; drop a reference image on the office to start a 設計部 Logo task.
 */
export function InteractiveOffice({ runsFor, departments, agents, lastRunOf }: {
  runsFor: (agentId: string) => AgentRunRow[];
  departments: DepartmentRow[]; agents: AgentRow[]; lastRunOf: (a: AgentRow) => number;
}) {
  const office = useOffice();
  const desktop = useIsDesktop();
  const [openId, setOpenId] = useState<string | null>(null);
  const [chats, setChats] = useState<Record<string, Msg[]>>({});
  const [dragging, setDragging] = useState(false);

  const runsOf = (s: Station) => s.agents.flatMap((a) => runsFor(a)).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  const live = Object.fromEntries(STATIONS.map((s) => {
    const last = runsOf(s)[0];
    return [s.id, stationState(s, office.tasks, last ? Date.parse(last.created_at) : 0, office.openDecisions)];
  })) as Record<string, Live>;
  const reviewCount = office.tasks.filter((t) => t.status === "review").length + office.openDecisions;

  // Room chip = the stations whose robots sit in that room.
  const stationsIn = (d: DepartmentRow) => {
    const ids = new Set(agents.filter((a) => a.department_id === d.id).map((a) => stationForAgent(a)?.id).filter(Boolean) as string[]);
    if (d.phase === "hq") ids.add("atlas");
    return STATIONS.filter((s) => ids.has(s.id));
  };
  const badgeOf = (d: DepartmentRow): RoomBadge | null => {
    const st = stationsIn(d).map((s) => live[s.id]!);
    const review = st.reduce((t, l) => t + (l.state === "waiting" ? l.review : 0), 0);
    if (review > 0) return { text: `等你批准 ${review}`, tone: "waiting" };
    const open = st.reduce((t, l) => t + l.open, 0);
    if (open > 0) return { text: `工作中 ${open}`, tone: "working" };
    return null;
  };

  const dropFile = async (f: File) => {
    setDragging(false);
    const row = await office.dropReference(f);
    if (row) { toast.success("Logo 任務已建立，設計部會接手"); setOpenId("design"); }
  };

  const current = openId ? stationById(openId) : undefined;

  return (
    <div className="space-y-4">
      <section aria-label="AI 團隊互動辦公室"
        className={cn("overflow-hidden rounded-[18px] border border-border bg-card p-2 sm:p-3", dragging && "border-dashed border-violet-400 bg-violet-50")}
        onDragEnter={(e) => { if (e.dataTransfer.types.includes("Files")) setDragging(true); }}
        onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; }}
        onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) void dropFile(f); else setDragging(false); }}
        onDragLeave={(e) => { if (e.currentTarget === e.target) setDragging(false); }}>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
          <p className="text-sm text-muted-foreground">
            {dragging ? "放開就交給設計部，開一個 Logo 任務" : `${agents.length} 位 AI 員工上班中 · 點任何一個機器人：對話、看進度、拿交付物`}
          </p>
          <a href="#approval-desk" className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-900 hover:bg-amber-200">
            審批桌 {reviewCount > 0 ? `· ${reviewCount} 件等你` : "· 空的"}
          </a>
        </div>
        <AgentOffice bare departments={departments} agents={agents} lastRunOf={lastRunOf} badgeOf={badgeOf}
          onPickAgent={(a) => { const s = stationForAgent(a); if (s) setOpenId(s.id); }} />
        <p className="mt-1 px-1 text-[11px] text-muted-foreground lg:hidden">左右滑看整間辦公室</p>

        {/* phones / tablets: one tap per department, no big robots */}
        <ul className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:hidden">
          {STATIONS.map((s) => (
            <li key={s.id}>
              <button type="button" onClick={() => setOpenId(s.id)} data-station-card={s.id}
                className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-border px-2.5 py-2 text-left active:bg-accent">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: s.accent }} />
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{s.zh}</span>
                <StatusChip live={live[s.id]!} />
              </button>
            </li>
          ))}
        </ul>
        {office.error && <p className="mt-2 px-1 text-xs text-red-600">讀取工作清單失敗：{office.error}</p>}
      </section>

      <ApprovalDesk tasks={office.tasks} openDecisions={office.openDecisions} office={office} />

      <Sheet open={Boolean(current)} onOpenChange={(o) => { if (!o) setOpenId(null); }}>
        {current && (
          <StationPanel key={current.id} s={current} live={live[current.id]!} desktop={desktop} office={office}
            tasks={office.tasks.filter((t) => t.station === current.id)} runs={runsOf(current)}
            msgs={chats[current.id] ?? []} onMsgs={(m) => setChats((c) => ({ ...c, [current.id]: m }))} />
        )}
      </Sheet>
    </div>
  );
}
