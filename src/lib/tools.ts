export type Tool = { name: string; desc: string; url: string; group: string };

// Add a new tool here — it shows up on /tools automatically.
export const TOOLS: Tool[] = [
  { name: "BluLuma Studio", desc: "用聊天改網站、自動部署", url: "https://studio.bluluma.com/", group: "Bluluma" },
  { name: "Bluluma Hub", desc: "多客戶 CMS：作品集、Blog、媒體庫", url: "https://hub.bluluma.com", group: "Bluluma" },
  { name: "Realtor Brand Hub", desc: "Realtor CMS：物件、個人檔案、網域", url: "https://realtor.bluluma.com", group: "Bluluma" },
  { name: "見客前看一下", desc: "該講 vs 不該講對照表、見面前 30 秒自問", url: "https://claude.ai/artifact/C1eEiZwp7QV7QDUg4JqHZ6", group: "業務" },
  { name: "ToyScope Admin", desc: "會員、檢舉、意見回饋", url: "https://admin.toyscope.app", group: "ToyScope" },
];
