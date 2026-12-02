// 產品庫 — every packaged product Sony can sell to other businesses.
// Lives on the 價目表 page (mode 「產品庫」); no new tab (HQ house rule).
// Rule (Dec 2 2026): any new feature that works for our own companies or for
// SBS Toy Shop (the test shop) gets packaged here: how to sell it, how to
// install it, and who already has it. Claude updates this file in the repo;
// 產品總管 stage 17–18 adds a card when a product launches.
// Prices are shown masked until Sony presses 顯示價錢. Never write 「起／from」
// before a NightClerk price. Use "待定" for anything not decided yet; never guess.

export type ProductStatus = "selling" | "testing" | "pitching" | "planning";

export const productStatusLabel: Record<ProductStatus, string> = {
  selling: "可以賣",
  testing: "白老鼠測試中",
  pitching: "提案中",
  planning: "規劃中",
};

export interface ProductInstall {
  client: string;
  status: string;
  result?: string;
}

export interface Product {
  id: string;
  name: string;
  /** Which brand sells it (shown as a chip). */
  brand: string;
  status: ProductStatus;
  /** One line: what problem it solves. */
  pitch: string;
  price: { setup: string | null; monthly: string | null; note?: string };
  /** Who to sell to. */
  target: string;
  /** Selling points / 話術 in order of strength. */
  sell: string[];
  /** Accounts / access the client must set up themselves (client-owned SOP). */
  clientPrepares: string[];
  /** Install SOP, step by step. */
  install: string[];
  installs: ProductInstall[];
  links?: { label: string; url: string }[];
  next: string;
}

export const PRODUCTS: Product[] = [
  {
    id: "nightclerk",
    name: "NightClerk Shopify 自動化",
    brand: "NightClerk",
    status: "selling",
    pitch: "供應商商品、價錢、庫存、預購每天自動同步到 Shopify，出錯我們先知道。",
    price: {
      setup: "$888",
      monthly: "$88/mo",
      note: "Starter（1 家供應商）。Pro 價錢看提案 PDF。加供應商 $388 + $38/mo。優惠只打 setup，月費不打折。",
    },
    target: "跟供應商拿貨、手動上架的獨立 Shopify 店（玩具、模型、零售）。",
    sell: [
      "先算省多少人工時間和錯誤，再講功能。",
      "監控系統：同步出錯我們先知道、先修，老闆睡得著。",
      "保證：客人看過測試跑才上線；接不到供應商 setup 全退。",
      "不打電話推銷：價錢和 PDF 公開，表單只問定價需要的幾項。",
    ],
    clientPrepares: [
      "Shopify 加 Bluluma Design 為 collaborator（Partner 帳號 sony@bluluma.com）。",
      "Shopify Dev Dashboard 建 app，給 API 權限。",
      "供應商後台的登入方式（客人自己輸入，不經過我們）。",
    ],
    install: [
      "確認供應商、要賣的範圍（現貨／預購）、庫存規則、定價規則。",
      "接上供應商抓資料腳本，先匯出一次檢查 SKU 數量。",
      "設定分級加價和庫存規則，下架供應商賣完的商品。",
      "同步排到 GitHub Actions（每天 2 次），避開供應商的維護時間。",
      "Shopify Flow 自動把新商品上架到網站。",
      "接上 HQ 監控：紅燈推手機 + email，黃燈 email，綠燈不通知。",
      "給客人看測試跑，客人批准才正式上線。",
    ],
    installs: [
      {
        client: "SBS Toy Shop（白老鼠）",
        status: "已上線",
        result: "Plamod 4,000+ SKU 每天 2 次自動同步、分級定價、新品自動上架。",
      },
    ],
    links: [{ label: "nightclerk.ca", url: "https://nightclerk.ca" }],
    next: "把 SBS 的成果做成 before/after 案例，放進廣告和提案 PDF。",
  },
  {
    id: "shopify-cro-audit",
    name: "Shopify 轉換健檢",
    brand: "NightClerk",
    status: "testing",
    pitch: "免費檢查首頁、分類、商品、購物車 4 頁，找出客人為什麼不買。",
    price: {
      setup: "免費",
      monthly: null,
      note: "Lead magnet。報告最後接 NightClerk 和轉換優化的報價。",
    },
    target: "有流量但轉換低的 Shopify 店。",
    sell: [
      "「你在付錢買不會買的訪客」：用 before/after 漏斗圖一眼看懂。",
      "外人的眼睛：老闆看自己網站太久，看不到問題。",
      "免費、沒風險，報告直接告訴他先改哪 3 件事。",
    ],
    clientPrepares: ["只要網址。有 Shopify 數據（加入購物車、結帳率）可以更準。"],
    install: [
      "用 Sony 的 Chrome 截圖：首頁、一個分類、一個商品、購物車、手機版。",
      "按轉換清單逐頁檢查，只寫真的看到的問題（工具在 NightClerk repo 的 tools/audit-report）。",
      "挑效果最大、最好做的 3 件事放最前面，再列做得好的地方。",
      "產出桌機 + 手機版 PDF，放 Gmail 草稿給 Sony 寄。",
      "30 天後用 Shopify 數據再量一次，做成前後對比。",
    ],
    installs: [
      {
        client: "SBS Toy Shop（白老鼠）",
        status: "第一份報告完成（2026-12-02）",
        result:
          "16 個發現。12/2 已上線：購物車湊免運推薦、信任標示、庫存狀態、新品訂閱、截止日系統（等 Yu-Wei 給日期）。",
      },
    ],
    next: "等 Yu-Wei 給聖誕節截止日；1 月初用 Shopify 數據量改善前後。",
  },
  {
    id: "housvis",
    name: "Housvis 地產經紀 AI 助理",
    brand: "Housvis",
    status: "testing",
    pitch: "地產經紀的 AI 助理：客人筆記、配對 listing、跟進、生日問候，手機上講話就能做事。",
    price: {
      setup: null,
      monthly: "待定",
      note: "試用要綁卡。對話語音 Pro 是另外付費的加購，AI 用量有額度、可以加買。",
    },
    target: "個人經紀或 4–5 人小團隊（買賣都做，多語言）。",
    sell: [
      "經紀最想要的是更多 lead，講法先從「不漏掉任何一個 lead」開始。",
      "見完客人講一句話就記好筆記，下次見面前 AI 先提醒。",
      "依客人偏好自動推薦 listing（寵物、學區、價錢）。",
    ],
    clientPrepares: ["Google / Apple 日曆授權。", "CREA DDF feed（用經紀自己的）。"],
    install: [
      "建經紀帳號，匯入手機聯絡人（含生日）。",
      "接上 CREA DDF listing feed。",
      "接日曆同步。",
      "教學影片 + 第一次使用的按鈕提示。",
    ],
    installs: [
      { client: "Tony Lin", status: "準備邀請試用" },
      { client: "Ryan Liu", status: "已 demo" },
    ],
    links: [{ label: "原型", url: "https://agent-assistant.designpreview.dev" }],
    next: "請 Tony Lin 用他的 DDF feed 試用第一版。",
  },
  {
    id: "trucust",
    name: "Patient Flow / Trucust 廣告漏斗",
    brand: "Bluluma",
    status: "pitching",
    pitch: "廣告 → 篩選表單 → 預約 → AI 跟進，前台回報結果讓廣告越跑越準。",
    price: {
      setup: "$1,288",
      monthly: "$288/mo",
      note: "廣告費客人自己付。Google Ads 為主，Meta 加購。診所叫 Patient Flow，其他行業叫 Trucust。",
    },
    target: "診所（植牙、矯正）先做，之後所有行業。",
    sell: [
      "廣告會從前台的結果學習，越跑越省錢。",
      "不用再開無聊的關鍵字預算會議。",
      "先給看提案 PDF 和畫面，不先做完整系統（避免被殺價）。",
    ],
    clientPrepares: [
      "自己的 Google Ads / Meta 廣告帳號，加 sony@bluluma.com。",
      "Resend 帳號（自己的 email 註冊）。",
    ],
    install: [
      "做專用 landing page（例如植牙、MARPE）。",
      "篩選表單 + 預約。",
      "lead 進 HQ，自動跟進草稿。",
      "前台每週回報結果，餵回廣告。",
    ],
    installs: [],
    next: "等 Tsai Orthodontics / Little Mountain Dental 回覆提案。",
  },
  {
    id: "ai-receptionist",
    name: "AI 接待員（電話）",
    brand: "Sonykun / Bluluma",
    status: "testing",
    pitch: "24 小時接電話，照價目表回答，用簡訊表單收客人資料。",
    price: { setup: "待定", monthly: "待定" },
    target: "電話多、沒人手接的小店和診所。",
    sell: [
      "不會漏接，下班也有人接。",
      "只用聲音收電話號碼，其他資料用簡訊表單收，不會聽錯 email。",
    ],
    clientPrepares: ["原本的電話號碼保留，忙線／沒接轉到 VoIP 號碼。"],
    install: [
      "照行業複製接待員模板（Vapi + Twilio）。",
      "放進客人的價目表和常見問題。",
      "設好簡訊表單跟進。",
      "打測試電話，檢查發音和回答。",
    ],
    installs: [
      {
        client: "Sonykun Design（Mia）",
        status: "上線中",
        result: "到 11 月底還沒收到 lead，要檢查。",
      },
    ],
    next: "先檢查 Mia 的通話紀錄，確認真的有在接 lead 再對外賣。",
  },
  {
    id: "ai-boss-assistant",
    name: "AI 老闆特助",
    brand: "Bluluma Solo / 欣耀",
    status: "selling",
    pitch: "用客人自己的 Claude Team 帳號，把重複的工作變成自動流程，每月加一個新自動化。",
    price: {
      setup: "$888",
      monthly: "$168/mo",
      note: "Bluluma Solo（一人公司）。欣耀 Shinya AI Team：$1,688 + $388/mo，加部門 +$888。Claude 費用客人直接付 Anthropic。",
    },
    target: "一人公司老闆（Solo）、已經在營運的公司（欣耀）。",
    sell: ["月費講成「每月升級」：每個月多一個自動化。", "客人自己的帳號，資料和密碼都在他手上。"],
    clientPrepares: ["自己開 Claude Team 方案，給 sony@bluluma.com 一個 seat。"],
    install: [
      "訪談：列出老闆每週重複做的事。",
      "挑第一個自動化，先做出來給他看。",
      "放進他的 Claude Team（skills、連接器）。",
      "每月加一個新自動化。",
    ],
    installs: [],
    next: "Facebook 社團和個人頁宣布新定位後，收第一個客人。",
  },
];
