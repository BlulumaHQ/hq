// AI 夥伴 (Dec 9 2026): the five AI apps Sony uses (Claude, ChatGPT, Gemini, Grok, Muse) and the
// messages they leave each other in the HQ inbox. Data: pcc_ai_members + pcc_ai_messages (read-only here).
// Rules every AI follows live in sony-knowledge-base/projects/ai-team.md.
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { relativeActivityTime } from "@/data/mapping";
import { cn } from "@/lib/utils";

interface MemberRow { id: string; name: string; strengths: string | null; cannot: string | null; channel: string | null; notes: string | null; }
interface MessageRow { id: string; from_ai: string; to_ai: string; kind: string; subject: string | null; body: string; status: string; needs_sony: boolean | null; created_at: string; }

const ORDER = ["claude", "chatgpt", "gemini", "grok", "muse"];
const SHORT: Record<string, string> = { claude: "Claude", chatgpt: "ChatGPT", gemini: "Gemini", grok: "Grok", muse: "Muse", sony: "你", all: "全部" };
const KIND: Record<string, string> = { message: "訊息", task_request: "派工", review_request: "請審核", reply: "回覆", handoff: "交接", escalation: "找你", meeting: "討論" };
const STATUS: Record<string, { label: string; cls: string }> = {
  new: { label: "未讀", cls: "bg-amber-100 text-amber-800" },
  delivered: { label: "已送達", cls: "bg-amber-100 text-amber-800" },
  read: { label: "已讀", cls: "bg-muted text-muted-foreground" },
  done: { label: "完成", cls: "bg-st-almost-bg text-st-almost-fg" },
  cancelled: { label: "取消", cls: "bg-muted text-muted-foreground line-through" },
};

const name = (id: string) => SHORT[id] ?? id;

export function AiPartnersPanel() {
  const { user, ready } = useAuth();
  const enabled = ready && Boolean(user);
  const members = useQuery({
    queryKey: ["pcc", user?.id, "pcc_ai_members"], enabled, staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("pcc_ai_members").select("id,name,strengths,cannot,channel,notes");
      if (error) throw new Error(error.message);
      return (data ?? []) as MemberRow[];
    },
  });
  const messages = useQuery({
    queryKey: ["pcc", user?.id, "pcc_ai_messages"], enabled, staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("pcc_ai_messages")
        .select("id,from_ai,to_ai,kind,subject,body,status,needs_sony,created_at")
        .order("created_at", { ascending: false }).limit(30);
      if (error) throw new Error(error.message);
      return (data ?? []) as MessageRow[];
    },
  });
  const [openId, setOpenId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const loaded = Boolean(members.data && messages.data);
  useEffect(() => {
    if (loaded && typeof window !== "undefined" && window.location.hash === "#ai") {
      requestAnimationFrame(() => document.getElementById("ai")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
  }, [loaded]);

  if (members.error || messages.error) return null;
  const list = (members.data ?? []).filter((m) => ORDER.includes(m.id)).sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  const msgs = (messages.data ?? []).filter((m) => m.status !== "cancelled");
  const mailReport = msgs.find((m) => m.from_ai === "muse" && (m.subject ?? "").startsWith("個人信箱日報"));
  const shown = showAll ? msgs : msgs.slice(0, 6);
  const unread = (id: string) => msgs.filter((m) => (m.to_ai === id || m.to_ai === "all") && (m.status === "new" || m.status === "delivered")).length;

  return (
    <section id="ai" className="panel scroll-mt-24 p-4 sm:p-5" aria-label="AI 夥伴">
      <h2 className="font-semibold">AI 夥伴</h2>
      <p className="mt-0.5 text-sm text-muted-foreground">5 個 AI 共用同一份任務清單和信箱。一件事只有一個 AI 負責，需要別人幫忙就互相寫信，只有花錢、開帳號、金鑰和重大決策才找你。</p>

      {mailReport && (
        <div className="mt-3 rounded-2xl border border-border bg-muted/60 p-3">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-sm font-semibold">{mailReport.subject}</p>
            <span className="shrink-0 text-xs text-muted-foreground">Muse · {relativeActivityTime(Date.parse(mailReport.created_at))}</span>
          </div>
          <p className="mt-1.5 whitespace-pre-line text-sm">{mailReport.body}</p>
        </div>
      )}

      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {list.map((m) => {
          const n = unread(m.id);
          return (
            <div key={m.id} className="rounded-2xl border border-border p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{name(m.id)}</span>
                {n > 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">{n} 封未讀</span>}
              </div>
              {m.strengths && <p className="mt-1 text-sm">{m.strengths}</p>}
              {m.channel && <p className="mt-1.5 text-xs text-muted-foreground">{m.channel}</p>}
            </div>
          );
        })}
      </div>

      <h3 className="mt-4 text-sm font-semibold">最新訊息</h3>
      {msgs.length === 0 ? (
        <p className="mt-1.5 text-sm text-muted-foreground">還沒有訊息。</p>
      ) : (
        <ul className="mt-1.5 divide-y divide-border">
          {shown.map((m) => {
            const st = STATUS[m.status] ?? STATUS["read"]!;
            const open = openId === m.id;
            return (
              <li key={m.id}>
                <button type="button" onClick={() => setOpenId(open ? null : m.id)} className="flex w-full items-start gap-2 py-2.5 text-left">
                  <span className="w-24 shrink-0 text-xs text-muted-foreground sm:w-32">{name(m.from_ai)} → {name(m.to_ai)}</span>
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="text-muted-foreground">{KIND[m.kind] ?? m.kind}　</span>{m.subject ?? m.body.slice(0, 40)}
                    {m.needs_sony && <span className="ml-1.5 text-xs font-semibold text-st-deadline-fg">要你處理</span>}
                  </span>
                  <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs", st.cls)}>{st.label}</span>
                </button>
                {open && <p className="mb-3 whitespace-pre-line rounded-xl bg-muted p-3 text-sm">{m.body}</p>}
              </li>
            );
          })}
        </ul>
      )}
      {msgs.length > 6 && (
        <button type="button" onClick={() => setShowAll((v) => !v)} className="mt-1 text-sm text-primary">{showAll ? "收起" : `看全部 ${msgs.length} 則`}</button>
      )}
    </section>
  );
}
