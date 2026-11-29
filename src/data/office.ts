// HQ 互動辦公室: department robots, their work queue (pcc_office_tasks) and the approval desk.
// Browser-only queries; RLS limits every table to Sony's account. Nothing here ever sends anything out.
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase, SUPABASE_URL } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";

export type Pose = "idle" | "working" | "walking" | "carrying" | "waiting";
export type StationState = "idle" | "working" | "waiting";
export type OfficeTaskStatus = "queued" | "working" | "review" | "approved" | "rejected";

export interface OfficeTask {
  id: string; station: string; kind: string; title: string; detail: string | null; status: OfficeTaskStatus;
  ref_url: string | null; deliverable_url: string | null; deliverable_note: string | null; review_note: string | null;
  created_at: string; updated_at: string;
}

export interface Station {
  id: string;
  /** Robot's name on the desk plate. */
  name: string;
  /** Department label. */
  zh: string;
  /** What it does, one line. */
  duty: string;
  /** pcc_agents ids whose runs count as this robot's work. */
  agents: string[];
  accent: string;
  /** Sprite sizes (px) per pose, from the cut sheets. */
  size: Record<Pose, [number, number]>;
  /** Accepts a dropped reference image (creates a Logo task). */
  drop?: boolean;
  manager?: boolean;
}

const POSES: Pose[] = ["idle", "working", "walking", "carrying", "waiting"];
const sz = (...p: [number, number][]) => Object.fromEntries(POSES.map((k, i) => [k, p[i]!])) as Record<Pose, [number, number]>;

/** Sprites live in Supabase Storage (bucket hq-office) so looks can be swapped without a deploy. */
export const SPRITE_VERSION = 3;
export const spriteUrl = (station: string, pose: Pose) =>
  `${SUPABASE_URL}/storage/v1/object/public/hq-office/sprites/${station}/${pose}.webp?v=${SPRITE_VERSION}`;

export const STATIONS: Station[] = [
  { id: "atlas", name: "Atlas", zh: "總經理", duty: "排程、晨報、把工作分給各部門", agents: ["atlas", "memo", "worker"], accent: "#F5B83D", manager: true,
    size: sz([149, 165], [157, 166], [144, 167], [143, 166], [161, 216]) },
  { id: "design", name: "Pixel", zh: "設計部", duty: "Logo 提案、品牌手冊", agents: ["pixel", "guido"], accent: "#8B5CF6", drop: true,
    size: sz([153, 169], [148, 165], [151, 162], [120, 165], [157, 220]) },
  { id: "marketing", name: "Echo", zh: "行銷部", duty: "社群貼文、行銷週報、SEO", agents: ["echo", "seo"], accent: "#F472B6",
    size: sz([156, 199], [157, 197], [133, 195], [131, 198], [158, 215]) },
  { id: "support", name: "Sunny", zh: "客服部", duty: "客人問題、FAQ、回信草稿", agents: ["sunny", "mia"], accent: "#F97316",
    size: sz([154, 205], [154, 200], [138, 204], [133, 200], [156, 218]) },
  { id: "sales", name: "Deal", zh: "業務部", duty: "Lead 回覆草稿、跟進、報價", agents: ["deal", "dash", "chase", "funnel"], accent: "#22C55E",
    size: sz([155, 205], [154, 202], [136, 200], [131, 198], [155, 218]) },
  { id: "ads", name: "Spark", zh: "廣告部", duty: "廣告提案、素材、成效分析", agents: ["ads"], accent: "#22D3EE",
    size: sz([150, 200], [154, 199], [130, 196], [130, 198], [159, 218]) },
  { id: "research", name: "Scout", zh: "研發部", duty: "每週新點子、社群脈動", agents: ["scout", "lab", "strategist"], accent: "#EF4444",
    size: sz([154, 156], [136, 156], [130, 154], [114, 155], [149, 203]) },
  { id: "engineering", name: "Rocket", zh: "產品部", duty: "產品流程、網站上線", agents: ["rocket", "blueprint"], accent: "#3B82F6",
    size: sz([143, 177], [144, 177], [148, 173], [124, 174], [155, 224]) },
  { id: "qa", name: "Checky", zh: "品管部", duty: "上線前檢查、模擬顧客", agents: ["checky", "mirror"], accent: "#14B8A6",
    size: sz([148, 174], [147, 180], [129, 187], [125, 179], [154, 208]) },
  { id: "security", name: "Sentinel", zh: "資安部", duty: "資安掃描、AI 互審", agents: ["sentinel", "duel"], accent: "#94A3B8",
    size: sz([140, 172], [150, 172], [124, 176], [122, 171], [148, 209]) },
  { id: "legal", name: "Justice", zh: "法律部", duty: "隱私權、條款、退款政策", agents: [], accent: "#6366F1",
    size: sz([150, 171], [150, 172], [133, 174], [122, 170], [161, 208]) },
  { id: "finance", name: "Ledger", zh: "財務部", duty: "記帳、發票、AI 成本", agents: ["ledger"], accent: "#A3E635",
    size: sz([146, 189], [156, 196], [135, 196], [127, 193], [162, 217]) },
];

export const stationById = (id: string) => STATIONS.find((s) => s.id === id);

const OPEN: OfficeTaskStatus[] = ["queued", "working"];
const RECENT_MS = 30 * 60 * 1000;

/** Pure: a robot's state from real data. Waiting beats working beats idle. Exported for tests. */
export function stationState(
  station: Pick<Station, "id" | "agents">,
  tasks: Pick<OfficeTask, "station" | "status">[],
  lastRunAt: number,
  openDecisions: number,
  now = Date.now(),
): { state: StationState; open: number; review: number } {
  const mine = tasks.filter((t) => t.station === station.id);
  const review = mine.filter((t) => t.status === "review").length + (station.id === "atlas" ? openDecisions : 0);
  const open = mine.filter((t) => OPEN.includes(t.status)).length;
  const state: StationState = review > 0 ? "waiting" : open > 0 || now - lastRunAt < RECENT_MS ? "working" : "idle";
  return { state, open, review };
}

export const poseFor = (s: StationState): Pose => (s === "waiting" ? "waiting" : s === "working" ? "working" : "idle");

export const STATE_LABEL: Record<StationState, string> = { idle: "閒置", working: "工作中", waiting: "等你批准" };
export const TASK_LABEL: Record<OfficeTaskStatus, string> = { queued: "排隊中", working: "進行中", review: "等你批准", approved: "已批准", rejected: "已退回" };

/** Pure: safe storage name for a dropped file. Exported for tests. */
export function refPath(fileName: string, now = Date.now(), rand = Math.random()) {
  const ext = (fileName.split(".").pop() ?? "").toLowerCase();
  const safe = ["png", "jpg", "jpeg", "webp", "gif", "svg"].includes(ext) ? (ext === "jpeg" ? "jpg" : ext) : "png";
  return `refs/${now}-${rand.toString(36).slice(2, 8)}.${safe}`;
}

export function useOffice() {
  const { user, ready } = useAuth();
  const client = useQueryClient();
  const enabled = ready && Boolean(user) && typeof window !== "undefined";
  const tasksKey = ["pcc", user?.id, "pcc_office_tasks"];
  const tasksQuery = useQuery({
    queryKey: tasksKey, enabled, refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("pcc_office_tasks").select("*").order("created_at", { ascending: false }).limit(200);
      if (error) throw new Error(error.message);
      return (data ?? []) as OfficeTask[];
    },
  });
  const decisionsQuery = useQuery({
    queryKey: ["pcc", user?.id, "office_open_decisions"], enabled, refetchInterval: 60_000,
    queryFn: async () => {
      const { count, error } = await supabase.from("pcc_proposals").select("id", { count: "exact", head: true }).eq("status", "open");
      if (error) throw new Error(error.message);
      return count ?? 0;
    },
  });
  const refresh = () => void client.invalidateQueries({ queryKey: tasksKey });

  const createTask = async (row: { station: string; title: string; kind?: string; detail?: string | null; ref_url?: string | null }) => {
    const { data, error } = await supabase.from("pcc_office_tasks").insert({ kind: "general", ...row }).select().single();
    if (error) { toast.error(`建立失敗：${error.message}`); return null; }
    refresh();
    return data as OfficeTask;
  };

  const review = async (id: string, status: "approved" | "rejected", note?: string) => {
    client.setQueryData<OfficeTask[]>(tasksKey, (list) => (list ?? []).map((t) => (t.id === id ? { ...t, status } : t)));
    const { error } = await supabase.from("pcc_office_tasks")
      .update({ status, review_note: note?.trim() || null, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) toast.error(`儲存失敗：${error.message}`);
    refresh();
    return !error;
  };

  /** Drop a reference image on 設計部: upload it, then queue a Logo task. */
  const dropReference = async (file: File) => {
    if (!file.type.startsWith("image/")) { toast.error("請放圖片檔（PNG、JPG、WebP）"); return null; }
    if (file.size > 10 * 1024 * 1024) { toast.error("圖片太大，請小於 10 MB"); return null; }
    const path = refPath(file.name);
    const { error } = await supabase.storage.from("hq-office").upload(path, file, { contentType: file.type, upsert: false });
    if (error) { toast.error(`上傳失敗：${error.message}`); return null; }
    const ref_url = supabase.storage.from("hq-office").getPublicUrl(path).data.publicUrl;
    const base = file.name.replace(/\.[^.]+$/, "").slice(0, 60) || "參考圖";
    return createTask({ station: "design", kind: "logo", title: `Logo 任務：${base}`, detail: "參考圖從辦公室拖進來，等設計部接手。", ref_url });
  };

  return {
    loading: tasksQuery.isLoading,
    error: tasksQuery.error ? String(tasksQuery.error.message) : null,
    tasks: tasksQuery.data ?? [],
    openDecisions: decisionsQuery.data ?? 0,
    createTask, review, dropReference,
  };
}
