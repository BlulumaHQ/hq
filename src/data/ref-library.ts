// 參考庫 (Dec 6 2026): Sony's 13 categories of visual reference sites, top picks per category.
// ⭐ = open this one first. Every link opens in a new window.
// To add a site: add one row to the right category.

export interface RefSite {
  name: string;
  url: string;
  note: string;
  star?: boolean;
  paid?: boolean;
}

export interface RefCategory {
  id: string;
  label: string;
  use: string;
  sites: RefSite[];
}

export const REF_LIBRARY: RefCategory[] = [
  {
    id: "character",
    label: "兒童卡通角色",
    use: "小孩學中文 App、功課 App、Lumadesire",
    sites: [
      {
        name: "Character Design References",
        url: "https://characterdesignreferences.com",
        note: "動畫角色設定圖；Visual Library 按嬰兒、小孩、表情、輪廓分類",
        star: true,
      },
      {
        name: "Dribbble · 兒童繪本",
        url: "https://dribbble.com/tags/children-book-illustration",
        note: "吉祥物和繪本風最多，也可以搜 mascot",
      },
      {
        name: "Behance · picture book",
        url: "https://www.behance.net/search/projects/picture%20book",
        note: "整本繪本專案，作品比較完整",
      },
    ],
  },
  {
    id: "general",
    label: "綜合靈感",
    use: "取代 Google / Pinterest 找圖",
    sites: [
      {
        name: "Savee",
        url: "https://savee.com",
        note: "設計師社群挑的 400 萬張精選圖，沒有演算法雜訊",
        star: true,
      },
      { name: "Cosmos", url: "https://www.cosmos.so", note: "給設計師用的視覺搜尋" },
      {
        name: "Pinterest",
        url: "https://www.pinterest.com",
        note: "量最大、雜訊也最多，最後補漏用",
      },
    ],
  },
  {
    id: "logo",
    label: "Logo",
    use: "Sonykun / Bluluma logo 案、撞款檢查",
    sites: [
      {
        name: "Logobook",
        url: "https://www.logobook.com",
        note: "免費，按形狀/動物/字母分類，全部黑白，適合撞款檢查",
        star: true,
      },
      {
        name: "LogoLounge",
        url: "https://www.logolounge.com",
        note: "40 萬個 logo，按產業篩選，有年度趨勢報告",
        paid: true,
      },
      { name: "Logoinspo", url: "https://logoinspo.com", note: "免費，按類型、顏色、風格篩選" },
    ],
  },
  {
    id: "brand",
    label: "品牌與包裝",
    use: "品牌手冊、品牌作品牆",
    sites: [
      {
        name: "BP&O",
        url: "https://bpando.org",
        note: "看完整品牌系統：logo、名片、包裝怎麼配",
        star: true,
      },
      { name: "Dieline", url: "https://thedieline.com", note: "包裝設計龍頭網站" },
      {
        name: "Packaging of the World",
        url: "https://www.packagingoftheworld.com",
        note: "按產品、地區、材質搜尋",
      },
    ],
  },
  {
    id: "web",
    label: "網站",
    use: "所有客戶網站、SwiftLift 預覽",
    sites: [
      {
        name: "Land-book",
        url: "https://land-book.com",
        note: "真的上線網站，最貼近客戶要的東西",
        star: true,
      },
      { name: "Awwwards", url: "https://www.awwwards.com", note: "得獎作品，看視覺天花板" },
      { name: "Recent（原 Godly）", url: "https://recent.design", note: "精選新網站" },
    ],
  },
  {
    id: "app",
    label: "App / 軟體介面",
    use: "Housvis、Wayline、BossTwin、HQ",
    sites: [
      {
        name: "Mobbin",
        url: "https://mobbin.com",
        note: "真實 App 畫面、操作流程和元件",
        star: true,
      },
      { name: "Refero", url: "https://refero.design", note: "比 Mobbin 便宜，網頁介面比較多" },
      {
        name: "Screens Design",
        url: "https://screensdesign.com",
        note: "原 Design Vault，App 畫面庫",
      },
    ],
  },
  {
    id: "poster",
    label: "海報",
    use: "活動海報、社群貼文圖",
    sites: [
      {
        name: "Typographic Posters",
        url: "https://www.typographicposters.com",
        note: "6,500 多張海報，可用顏色和關鍵字搜",
        star: true,
      },
      {
        name: "Fonts In Use · Posters",
        url: "https://fontsinuse.com/formats/14/posters",
        note: "海報實際用了什麼字",
      },
      { name: "Savee · poster", url: "https://savee.com", note: "搜 poster 就有很多" },
    ],
  },
  {
    id: "photo",
    label: "攝影風格與光影",
    use: "寫 AI 生圖 prompt、真實感生圖",
    sites: [
      {
        name: "ShotDeck",
        url: "https://shotdeck.com",
        note: "150 萬張電影/廣告截圖，標好色調、構圖、打光",
        star: true,
        paid: true,
      },
      { name: "FILMGRAB", url: "https://film-grab.com", note: "免費電影劇照庫" },
      { name: "Cosmos", url: "https://www.cosmos.so", note: "生活風格、人像、產品攝影" },
    ],
  },
  {
    id: "color",
    label: "配色",
    use: "每個品牌和網站的配色",
    sites: [
      {
        name: "Happy Hues",
        url: "https://www.happyhues.co",
        note: "換配色整個示範網站跟著變，可以直接給客戶看",
        star: true,
      },
      { name: "Coolors", url: "https://coolors.co", note: "產生配色、從照片抓色最快" },
      { name: "Color Hunt", url: "https://colorhunt.co", note: "人工挑過的流行配色" },
    ],
  },
  {
    id: "type",
    label: "字體",
    use: "網站字體配對、品牌字體",
    sites: [
      {
        name: "Typewolf",
        url: "https://www.typewolf.com",
        note: "網站字體配對和流行字體",
        star: true,
      },
      { name: "Fonts In Use", url: "https://fontsinuse.com", note: "按字體、產業、年代看實際案例" },
      { name: "Google Fonts", url: "https://fonts.google.com", note: "免費直接用" },
    ],
  },
  {
    id: "ads",
    label: "廣告素材",
    use: "廣告部",
    sites: [
      {
        name: "Meta 廣告檔案庫",
        url: "https://www.facebook.com/ads/library",
        note: "免費，看同行現在在投什麼廣告",
        star: true,
      },
      {
        name: "Foreplay",
        url: "https://www.foreplay.co",
        note: "一鍵存 Meta / TikTok 廣告，開始投廣告再訂",
        paid: true,
      },
      {
        name: "TikTok Creative Center",
        url: "https://ads.tiktok.com/business/creativecenter",
        note: "免費，TikTok 表現最好的廣告",
      },
    ],
  },
  {
    id: "email",
    label: "Email 設計",
    use: "晨報、客戶通知信、行銷信",
    sites: [
      {
        name: "Really Good Emails",
        url: "https://reallygoodemails.com",
        note: "數千封人工挑選的真實行銷 email",
        star: true,
      },
      { name: "Milled", url: "https://milled.com", note: "搜任何品牌寄過的 email" },
    ],
  },
  {
    id: "zh",
    label: "中文市場",
    use: "欣曜、海外華人產品",
    sites: [
      {
        name: "站酷 ZCOOL",
        url: "https://www.zcool.com.cn",
        note: "中國最大設計師平台，國潮風和卡通 IP 多",
        star: true,
      },
      { name: "花瓣", url: "https://huaban.com", note: "中文版 Pinterest" },
      { name: "優設", url: "https://www.uisdc.com", note: "UI 設計和教學" },
    ],
  },
];

export const REF_COUNT = REF_LIBRARY.reduce((n, c) => n + c.sites.length, 0);
