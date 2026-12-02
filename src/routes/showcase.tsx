import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { OverseerOffice } from "@/components/OverseerOffice";
import { SHOWCASE_AGENTS, SHOWCASE_BUSY, SHOWCASE_WAITING, showcaseDepartments, showcaseRuns } from "@/data/showcase";

// 展示模式: the HQ office with snapshot data only (see src/data/showcase.ts). Public, no shell, no panels,
// nothing clickable does anything, and it never reads Supabase tables.
export const Route = createFileRoute("/showcase")({
  ssr: false,
  head: () => ({ meta: [
    { title: "AI Team · Bluluma HQ" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: Showcase,
});

function Showcase() {
  const runs = useMemo(() => showcaseRuns(), []);
  const now = Date.now();
  // ?still = everyone seated (for static screenshots)
  const q = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : new URLSearchParams();
  const still = q.has("still");
  // ?lang=en = English labels (for the English website)
  const lang = q.get("lang") === "en" ? "en" : "zh";
  return (
    <main className="min-h-dvh bg-[#0A0F1E] p-3 sm:p-6">
      <OverseerOffice departments={showcaseDepartments(lang)} lang={lang} agents={SHOWCASE_AGENTS} runs={runs}
        lastRunOf={(a) => (a.id.length % 3 === 0 ? now - 5 * 60_000 : now - 3 * 3600_000)}
        waitingStations={still ? new Set<string>() : SHOWCASE_WAITING} busyStations={SHOWCASE_BUSY} reviewCount={still ? 3 : 2}
        talkingId={null} onPick={() => {}} />
    </main>
  );
}
