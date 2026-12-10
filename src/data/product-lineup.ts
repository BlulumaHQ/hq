// HQ 3.0 產品區 (Dec 4 2026): every product Sony has made or is making, each under a parent company.
// - stage "live": on sale / in use → shows its KPI row (訪客 · 註冊 · 付費 · 月收入).
// - stage "building": in progress → shows progress + next step from its pcc_projects row.
// - stage "idea": one line + 推進 button.
// 「該做的事」 = the project's open pcc_tasks (max 3), never typed here.
// KPI numbers come from a data source only; until one is wired the card says 未接數據 (never guess).
// To add a product: add one row here. `projectId` links it to pcc_projects, `catalogId` to the
// 銷售手冊 entry in products.ts.
import type { CompanyId } from "@/lib/companies";

export type ProductStage = "live" | "building" | "idea";

export interface ProductKpi {
  visitors: number | null;
  signups: number | null;
  paying: number | null;
  mrr: number | null;
}

export interface LineupProduct {
  id: string;
  name: string;
  /** First company is the parent (colour); others also sell it. */
  companies: CompanyId[];
  stage: ProductStage;
  pitch: string;
  projectId?: string;
  catalogId?: string;
  url?: string;
  /** App icon in /public/product-icons/ (copied from the app's repo / brand-assets). No icon → letter tile. */
  icon?: string;
  kpi?: ProductKpi;
}

export const stageLabel: Record<ProductStage, string> = {
  live: "已上線",
  building: "開發中",
  idea: "點子",
};

export const LINEUP: LineupProduct[] = [
  // ── 已上線 ──
  {
    id: "nightclerk",
    icon: "/product-icons/nightclerk.webp",
    name: "NightClerk",
    companies: ["bluluma", "sonykun"],
    stage: "live",
    pitch: "Shopify 供應商同步、定價、庫存、預購自動化",
    projectId: "nightclerk",
    catalogId: "nightclerk",
    url: "https://nightclerk.ca",
  },
  {
    id: "agentaide",
    name: "Agentaide",
    companies: ["bluluma"],
    stage: "live",
    pitch: "agentaide.ca",
    projectId: "agentaide",
    url: "https://agentaide.ca",
  },
  {
    id: "toyscope",
    icon: "/product-icons/toyscope.webp",
    name: "ToyScope",
    companies: ["bluluma"],
    stage: "live",
    pitch: "拍照辨識玩具、估價的手機 app",
    projectId: "toyscope",
    url: "https://toyscope.app",
  },
  {
    id: "ai-receptionist",
    name: "AI 接待員 Mia",
    companies: ["sonykun", "bluluma"],
    stage: "live",
    pitch: "Vapi 電話接待員，每個行業一套模板",
    projectId: "ai-receptionist",
  },
  {
    id: "ai-readiness-quiz",
    name: "AI 準備度測驗",
    companies: ["bluluma"],
    stage: "live",
    pitch: "免費問卷漏斗，收 lead 接 Bluluma 提案",
    url: "https://score.bluluma.com",
    projectId: "ai-readiness-quiz",
  },

  // ── 開發中 ──
  {
    id: "venture-factory",
    name: "Venture Factory — 300 商機孵化",
    companies: ["bluluma"],
    stage: "building",
    pitch: "AI 自動孵化 300 個商機：7 個主題群、A 組全自動上架、B 組先養社群和名單，等你開門",
    projectId: "venture-studio",
  },
  {
    id: "housvis",
    name: "Housvis 地產經紀 AI 助理",
    companies: ["bluluma"],
    stage: "building",
    pitch: "經紀的 AI 助理 + lead 漏斗 CRM",
    catalogId: "housvis",
    projectId: "housvis",
    url: "https://housvis.bluluma.com",
  },
  {
    id: "realtor-ai-kit",
    name: "Realtor AI 小幫手包",
    companies: ["bluluma"],
    stage: "building",
    pitch: "Housvis 的入門訂閱包",
    projectId: "realtor-ai-kit",
  },
  {
    id: "bosstwin",
    icon: "/product-icons/bosstwin.webp",
    name: "老闆分身 BossTwin",
    companies: ["bluluma"],
    stage: "building",
    pitch: "一人公司 AI 部門包",
    projectId: "ai-dept-kit",
    url: "https://bosstwin.bluluma.com",
  },
  {
    id: "bluluma-solo",
    name: "Bluluma Solo",
    companies: ["bluluma"],
    stage: "building",
    pitch: "一人公司的 AI 老闆特助",
    projectId: "bluluma-solo",
  },
  {
    id: "shinya-ai-team",
    name: "Shinya AI Team",
    companies: ["shinya"],
    stage: "building",
    pitch: "現有公司的 AI 團隊 + 老闆每週儀表板",
    projectId: "shinya-ai-team",
  },
  {
    id: "trucust",
    name: "Patient Flow / Trucust",
    companies: ["bluluma"],
    stage: "building",
    pitch: "廣告 → 表單 → 預約 → AI 跟進",
    catalogId: "trucust",
    projectId: "trucust",
  },
  {
    id: "spark-and-sold",
    icon: "/product-icons/spark-and-sold.webp",
    name: "Spark & Sold",
    companies: ["bluluma"],
    stage: "building",
    pitch: "點子 → 數位產品 → 銷售頁 → 交付",
    projectId: "spark-and-sold",
    url: "https://spark.bluluma.com",
  },
  {
    id: "partner-program",
    name: "Partner Program",
    companies: ["bluluma"],
    stage: "building",
    pitch: "白牌網站/主機/email 平台給合作夥伴",
    projectId: "partner-platform",
    url: "https://partner.bluluma.com",
  },
  {
    id: "bluluma-studio",
    name: "BluLuma Studio",
    companies: ["bluluma"],
    stage: "building",
    pitch: "白牌聊天視窗改網站、自動部署",
    projectId: "bluluma-studio",
  },
  {
    id: "wayline",
    icon: "/product-icons/wayline.webp",
    name: "Wayline",
    companies: ["bluluma"],
    stage: "building",
    pitch: "旅遊記帳 / 分帳 app",
    url: "https://wayline.bluluma.com",
    projectId: "wayline",
  },
  {
    id: "ai-backup",
    name: "AI 資產自動備份",
    companies: ["bluluma"],
    stage: "building",
    pitch: "Bluluma Solo 加購",
    projectId: "ai-backup",
  },
  {
    id: "ai-arch-video",
    name: "AI 建築影片",
    companies: ["bluluma"],
    stage: "building",
    pitch: "3D 骨架 → AI 一致影片",
    projectId: "ai-arch-video",
  },
  {
    id: "video-translator",
    name: "影片翻譯字幕",
    companies: ["bluluma"],
    stage: "building",
    pitch: "手機開連結就有翻譯字幕",
    projectId: "video-translator",
  },

  {
    id: "little-landing",
    name: "Little Landing 落地小英雄",
    companies: ["bluluma"],
    stage: "building",
    pitch: "新移民小孩英文闖關遊戲（6–13 歲）",
    icon: "/product-icons/little-landing.webp",
    url: "https://littlelanding.bluluma.com",
    projectId: "kids-english-quest",
  },
  {
    id: "zizu",
    name: "Zizu 字獸學中文",
    companies: ["bluluma"],
    stage: "building",
    pitch: "海外華人小孩學中文 App",
    icon: "/product-icons/zizu.webp",
    url: "https://zizu.bluluma.com",
    projectId: "kids-chinese-app",
  },
  {
    id: "plumpot",
    name: "Plumpot 今晚煮什麼",
    companies: ["bluluma"],
    stage: "building",
    pitch: "一週菜單 + 買菜規劃 + 冰箱拍照快煮",
    icon: "/product-icons/plumpot.webp",
    url: "https://plumpot.bluluma.com",
    projectId: "meal-planner-app",
  },
  {
    id: "bowlwise",
    name: "碗算 BowlWise",
    companies: ["bluluma"],
    stage: "building",
    pitch: "華人飲食拍照算熱量",
    icon: "/product-icons/bowlwise.webp",
    url: "https://bowlwise.bluluma.com",
    projectId: "chinese-calorie",
  },
  {
    id: "inktuo",
    name: "墨拓 InkTuo",
    companies: ["bluluma"],
    stage: "building",
    pitch: "刺青師的中文轉印稿工具",
    icon: "/product-icons/inktuo.webp",
    url: "https://inktuo.bluluma.com",
    projectId: "tattoo-stencil",
  },
  {
    id: "immigrant-english",
    name: "生活英文小幫手",
    companies: ["bluluma"],
    stage: "building",
    pitch: "新移民長輩現場翻譯 + 每日生活英文",
    projectId: "immigrant-english",
  },
  {
    id: "canto-captions",
    name: "繁中／粵語動態字幕工具",
    companies: ["bluluma"],
    stage: "building",
    pitch: "影片自動上繁中 / 粵語動態字幕",
    projectId: "canto-captions",
  },
  {
    id: "bilingual-social",
    name: "華人小商家雙語社群代管",
    companies: ["sonykun", "bluluma"],
    stage: "building",
    pitch: "中英雙語社群貼文自動排程",
    projectId: "bilingual-social",
  },
  {
    id: "kids-homework-tutor",
    name: "小朋友功課 AI 家教",
    companies: ["bluluma"],
    stage: "building",
    pitch: "IXL 式 AI 家教，功課做完才開網路和遊戲",
    projectId: "kids-homework-tutor",
    url: "https://hootstep.bluluma.com",
  },
  {
    id: "arch-precheck",
    name: "建築師 AI 送審預檢",
    companies: ["bluluma"],
    stage: "building",
    pitch: "BC 建築法規圖面預檢",
    projectId: "arch-precheck",
  },
  {
    id: "permit-concierge",
    name: "Contractor 許可證管家",
    companies: ["bluluma"],
    stage: "building",
    pitch: "幫 contractor 跑許可證行政",
    projectId: "permit-concierge",
  },
  {
    id: "toy-budget",
    name: "玩具預算推薦",
    companies: ["bluluma"],
    stage: "building",
    pitch: "$25 / $50 / $100 玩具推薦 + affiliate 連結",
    projectId: "toy-budget-affiliate",
  },
  {
    id: "website-grader",
    name: "Website Grader 網站健檢評分",
    companies: ["bluluma"],
    stage: "building",
    pitch: "輸入網址就給網站健檢分數",
    projectId: "website-grader",
    url: "https://nearscore.designpreview.dev",
  },

  {
    id: "signalspruce",
    name: "SignalSpruce",
    companies: ["bluluma"],
    stage: "building",
    pitch: "n8n lead intake 套件（ChatGPT 自營實驗公司）",
    projectId: "signal-spruce",
  },

  // ── 點子 ──
  {
    id: "design-subscription",
    name: "包月設計",
    companies: ["sonykun"],
    stage: "idea",
    pitch: "公司每月固定設計：社群、海報、廣告",
  },
  {
    id: "contractor-quote",
    name: "工程報價 App",
    companies: ["sonykun"],
    stage: "idea",
    pitch: "勾工項 + 呎數 → 報價和利潤",
  },
  {
    id: "manga-translator",
    name: "漫畫翻譯 App",
    companies: ["bluluma"],
    stage: "idea",
    pitch: "比漫畫翻譯機更方便",
  },
  {
    id: "ai-sketchup",
    name: "AI SketchUp 建模",
    companies: ["bluluma"],
    stage: "idea",
    pitch: "給建築師朋友的 AI → 3D 模型流程",
  },
];
