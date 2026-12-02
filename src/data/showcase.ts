// 展示模式 (/showcase): a public, read-only snapshot of the HQ office for screenshots, the website and videos.
// Only department and robot names — no clients, projects, tasks, amounts or runs. Never queries Supabase,
// so it works signed out and can never leak real data. Update this list when the team changes.
import type { AgentRow, AgentRunRow, DepartmentRow } from "@/data/store";

const dept = (id: string, num: number | null, name_zh: string, phase: DepartmentRow["phase"], avatar: string, sort: number): DepartmentRow =>
  ({ id, num, name_zh, phase, avatar, summary: null, sort });

export const SHOWCASE_DEPARTMENTS: DepartmentRow[] = [
  dept("hq", null, "總經理室", "hq", "atlas", 0),
  dept("research", 1, "研發部", "pre", "scout", 1),
  dept("product", 2, "產品部", "pre", "blueprint", 2),
  dept("qa", 3, "品管部", "pre", "checky", 3),
  dept("security", 4, "資安部", "pre", "sentinel", 4),
  dept("legal", 5, "法律部", "pre", "justice", 5),
  dept("marketing", 6, "行銷部", "post", "echo", 6),
  dept("sales", 7, "業務部", "post", "deal", 7),
  dept("support", 8, "客服部", "post", "sunny", 8),
  dept("success", 9, "客戶成功部", "post", "ally", 9),
  dept("finance", 10, "財務部", "post", "ledger", 10),
];

const DEPT_EN: Record<string, string> = {
  hq: "Head Office", research: "Research", product: "Product", qa: "Quality", security: "Security", legal: "Legal",
  marketing: "Marketing", sales: "Sales", support: "Support", success: "Client Success", finance: "Finance",
};
/** English labels for ?lang=en (the English website's screenshot). */
export const showcaseDepartments = (lang: "zh" | "en") =>
  lang === "en" ? SHOWCASE_DEPARTMENTS.map((d) => ({ ...d, name_zh: DEPT_EN[d.id] ?? d.name_zh })) : SHOWCASE_DEPARTMENTS;

// [id, name, name_zh, avatar, department]
const TEAM: [string, string, string, string, string][] = [
  ["atlas", "Atlas", "阿特", "atlas", "hq"], ["memo", "Memo", "小憶", "memo", "hq"], ["worker", "Bolt", "執行員", "bolt", "hq"],
  ["scout", "Scout", "偵察兵", "scout", "research"], ["lab", "Lab", "研發員", "scout", "research"], ["validator", "Validator", "市場驗證師", "scout", "research"],
  ["customer_voice", "Listener", "客戶洞察師", "mirror", "research"], ["strategist", "Compass", "策略顧問", "compass", "research"],
  ["rocket", "Rocket", "火箭", "rocket", "product"], ["pixel", "Pixel", "畫素", "pixel", "product"], ["guido", "Guido", "指南", "guido", "product"], ["blueprint", "Blueprint", "產品總管", "blueprint", "product"],
  ["checky", "Checky", "小檢", "checky", "qa"], ["mirror", "Mirror", "模擬顧客", "mirror", "qa"],
  ["sentinel", "Sentinel", "資安總管", "sentinel", "security"], ["duel", "Duel", "AI 互審", "duel", "security"],
  ["echo", "Echo", "行銷部", "echo", "marketing"], ["ads", "Spark", "廣告部", "echo", "marketing"], ["seo", "Seeker", "搜尋總管", "compass", "marketing"],
  ["seo_monitor", "Seeker Monitor", "搜尋監控", "compass", "marketing"], ["growth_os", "Growth OS", "成長總控", "compass", "marketing"],
  ["growth_analytics", "Pulse", "成效分析師", "ledger", "marketing"], ["audience", "Audience", "受眾經營師", "echo", "marketing"],
  ["content_ops", "Studio", "內容拆版師", "pixel", "marketing"], ["offer_optimizer", "Convert", "轉換優化師", "blueprint", "marketing"], ["partner_growth", "Partner", "合作拓展師", "guido", "marketing"],
  ["deal", "Deal", "報價員", "deal", "sales"], ["dash", "Dash", "快手", "dash", "sales"], ["chase", "Chase", "阿追", "chase", "sales"],
  ["funnel", "Funnel", "問卷漏斗", "deal", "sales"], ["outreach", "Reach", "開發研究員", "chase", "sales"],
  ["sunny", "Sunny", "客服部", "sunny", "support"], ["mia", "Mia", "米亞", "mia", "support"],
  ["retention", "Keeper", "留存顧問", "sunny", "success"],
  ["ledger", "Ledger", "財務部", "ledger", "finance"],
];

export const SHOWCASE_AGENTS: AgentRow[] = TEAM.map(([id, name, name_zh, avatar, department_id], sort) => ({
  id, name, name_zh, role: "", skill: null, trigger_hint: null, avatar, is_manager: id === "atlas",
  status: "ok", status_note: null, last_run_at: null, sort, department_id,
}));

/** Fake "today" activity so the wall screen chart looks alive. Built relative to now. */
export function showcaseRuns(now = Date.now()): AgentRunRow[] {
  const perSlot = [3, 5, 2, 6, 8, 7, 9, 6, 10, 8, 11, 7];
  const out: AgentRunRow[] = [];
  perSlot.forEach((n, i) => {
    for (let k = 0; k < n; k++) {
      const hoursAgo = (11 - i) * 2 + (k + 0.5) / (n + 1) * 2;
      out.push({ id: `demo-${i}-${k}`, agent_id: SHOWCASE_AGENTS[(i * 3 + k) % SHOWCASE_AGENTS.length]!.id, project_id: null,
        summary: "", outcome: "ok", created_at: new Date(now - hoursAgo * 3600000).toISOString() });
    }
  });
  return out;
}

/** A few desks look busy and two are waiting for approval, like a normal day. */
export const SHOWCASE_BUSY = new Set(["marketing", "sales", "design", "research"]);
export const SHOWCASE_WAITING = new Set(["design", "sales"]);
