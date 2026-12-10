// 今日頁捷徑 (Dec 10 2026): Venture Factory 300 商機 and AI 夥伴 are always one tap away from the home page.
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { useVentures } from "@/components/VentureBoard";

export function HomeShortcuts() {
  const ventures = useVentures();
  const { user, ready } = useAuth();
  const inbox = useQuery({
    queryKey: ["pcc", user?.id, "pcc_ai_messages", "unread"], enabled: ready && Boolean(user), staleTime: 30_000,
    queryFn: async () => {
      const { count, error } = await supabase.from("pcc_ai_messages").select("id", { count: "exact", head: true }).in("status", ["new", "delivered"]);
      if (error) throw new Error(error.message);
      return count ?? 0;
    },
  });
  const v = ventures.data ?? [];
  const batch = v.filter((x) => x.status === "1").length;
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <Link to="/products" hash="venture" className="panel flex items-center justify-between gap-3 p-4 transition-colors hover:border-primary/50">
        <div className="min-w-0">
          <p className="font-semibold">Venture Factory · 300 商機</p>
          <p className="mt-0.5 text-sm text-muted-foreground">{v.length ? `第 1 批 ${batch} 個進行中 · 共 ${v.length} 個` : "載入中"}</p>
        </div>
        <span className="shrink-0 text-sm text-primary">打開 →</span>
      </Link>
      <Link to="/team" hash="ai" className="panel flex items-center justify-between gap-3 p-4 transition-colors hover:border-primary/50">
        <div className="min-w-0">
          <p className="font-semibold">AI 夥伴 · 信箱</p>
          <p className="mt-0.5 text-sm text-muted-foreground">Claude · ChatGPT · Gemini · Grok · Muse{inbox.data ? ` · ${inbox.data} 封未讀` : ""}</p>
        </div>
        <span className="shrink-0 text-sm text-primary">打開 →</span>
      </Link>
    </div>
  );
}
