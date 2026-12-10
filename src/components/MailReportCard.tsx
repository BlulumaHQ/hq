// 晨報：Muse 的「個人信箱日報」（pcc_ai_messages，subject 開頭「個人信箱日報」）。沒有資料就不顯示。
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { relativeActivityTime } from "@/data/mapping";
import { cn } from "@/lib/utils";

interface MailReportRow { id: string; subject: string | null; body: string; created_at: string; }

export function MailReportCard() {
  const { user, ready } = useAuth();
  const [open, setOpen] = useState(false);
  const report = useQuery({
    queryKey: ["pcc", user?.id, "pcc_ai_messages", "mail-report"], enabled: ready && Boolean(user), staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("pcc_ai_messages")
        .select("id,subject,body,created_at")
        .ilike("subject", "個人信箱日報%")
        .order("created_at", { ascending: false })
        .limit(1);
      if (error) throw new Error(error.message);
      return (data ?? [])[0] as MailReportRow | undefined;
    },
  });
  const row = report.data;
  if (report.error || !row) return null;

  const body = row.body ?? "";
  const long = body.split("\n").length > 6 || body.length > 240;

  return (
    <section className="panel space-y-2.5 p-4 sm:p-5" aria-label="個人信箱日報">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-semibold">個人信箱日報</h2>
          <p className="text-xs text-muted-foreground">Muse · {relativeActivityTime(Date.parse(row.created_at))}</p>
        </div>
      </div>
      <div className={cn("whitespace-pre-line text-sm leading-relaxed", long && !open && "line-clamp-6")}>{body}</div>
      {long && (
        <button type="button" className="inline-flex min-h-10 items-center gap-1 text-sm text-primary" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          {open ? "收合" : "展開"}<ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
        </button>
      )}
    </section>
  );
}
