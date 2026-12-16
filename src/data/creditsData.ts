import { VIDEO_ARCHIVES } from "./minnanData";
import { GITHUB_SEMANTIC_PROJECTS } from "../utils/semanticEngine";

export type LicenseTone = "permissive" | "sharealike" | "noderiv" | "noncommercial";

export interface DatasetAttribution {
  id: string;
  name: string;
  rightsHolder: string;
  contributors: string;
  license: string;
  licenseTone: LicenseTone;
  licenseUrl: string;
  flags: string[];
  usedInFiles: string[];
  scope: string;
  sourceUrl: string;
  commercialNote: string;
}

export interface ServiceAttribution {
  id: string;
  name: string;
  operator: string;
  endpoint: string;
  licenseOrTerms: string;
  tone: LicenseTone;
  usageMode: string;
  rateOrCommercialNote: string;
  url: string;
}

export interface NpmPackageAttribution {
  name: string;
  version: string;
  scope: "runtime" | "build";
  license: string;
  author: string;
  purpose: string;
  url: string;
}

export interface ExternalPortalAttribution {
  name: string;
  holder: string;
  url: string;
  relation: string;
}

export interface FontAttribution {
  family: string;
  designer: string;
  license: string;
  url: string;
}

export interface VisualAssetAttribution {
  file: string;
  title: string;
  origin: string;
  usageNote: string;
}

export interface NoticeCustomization {
  owner: string;
  email: string;
  repoUrl: string;
  year: string;
}

export const LICENSE_TONE_STYLE: Record<LicenseTone, string> = {
  permissive: "bg-[#E8F4EE] text-[#155C3E] border-[#C6E4D4]",
  sharealike: "bg-[#EAF2FA] text-[#134978] border-[#C9DDF0]",
  noderiv: "bg-[#FDF5E2] text-[#8F6100] border-[#F6E2AE]",
  noncommercial: "bg-[#FCEBE8] text-[#9A2A1B] border-[#F5CEC7]",
};

export const DATASET_ATTRIBUTIONS: DatasetAttribution[] = [
  {
    id: "moe-twblg",
    name: "《臺灣台語常用詞辭典》（原名《臺灣閩南語常用詞辭典》）",
    rightsHolder: "中華民國教育部（Ministry of Education, R.O.C.）",
    contributors: "教育部國語推行委員會／終身教育司編纂團隊；數位整理經由 ChhoeTaigi 與 g0v/moedict-data-twblg",
    license: "CC BY-ND 3.0 TW",
    licenseTone: "noderiv",
    licenseUrl: "https://creativecommons.org/licenses/by-nd/3.0/tw/",
    flags: ["須標示來源", "禁止改作釋義與音檔", "非官方服務"],
    usedInFiles: [
      "src/data/hanziMinnanInline.ts（4,500 字索引，src='m'）",
      "public/data/hanzi-atlas.json（字頭、臺羅與詞目編號）",
      "public/data/minnan-compounds.json（官方詞目與 HoaBun 對照）",
      "public/data/moe-parallel.json（9,457 句完整例句與華譯）",
      "src/data/minnanDictionary.ts（推薦漢字與臺羅參考基準）",
    ],
    scope: "單字／詞目讀音、詞目對應華語、9,457 句完整例句與線上釋義呈現。",
    sourceUrl: "https://sutian.moe.edu.tw/",
    commercialNote:
      "允許非商業與商業使用，但須明確標示中華民國教育部來源且「不得改作」辭典原文釋義或修改原始音檔內容；華語對照表取自 g0v/moedict-data-twblg 公開整理版（格式轉換 CC0）。",
  },
  {
    id: "chhoetaigi-hub",
    name: "ChhoeTaigi 找台語資料庫（「台文雞絲麵」計畫）",
    rightsHolder: "ChhoeTaigi 找台語計畫與各原始辭書著作權人",
    contributors: "HêBí 及 ChhoeTaigi 數位化校對社群",
    license: "分檔維持原授權（Mixed）",
    licenseTone: "sharealike",
    licenseUrl: "https://github.com/ChhoeTaigi/ChhoeTaigiDatabase/blob/master/README.md",
    flags: ["須遵守各子典授權", "未納入 Maryknoll / Embree"],
    usedInFiles: ["構建期提取來源（已分層彙入上述索引檔，原始 CSV 未入庫）"],
    scope: "提供 Unicode 白話字／臺羅雙標準化 CSV 資料管線。註：本專案僅提取教育部辭典、台日大辭典、台華線頂典、甘字典與 iTaigi，未打包 Maryknoll 與 Embree 辭典。",
    sourceUrl: "https://github.com/ChhoeTaigi/ChhoeTaigiDatabase",
    commercialNote: "ChhoeTaigi 為聚合資料庫，各子典授權獨立計算，請逐一核對下方個別條目。",
  },
  {
    id: "kam-jitian",
    name: "1913《廈門音新字典（甘字典）》數位編修版",
    rightsHolder: "原著：甘為霖（William Campbell, 1913）；數位編修：林俊育（Lîm Chùn-io̍k）長老",
    contributors: "經由台語信望愛與 ChhoeTaigi 整理為 CSV",
    license: "CC BY-NC-SA 3.0 TW",
    licenseTone: "noncommercial",
    licenseUrl: "https://creativecommons.org/licenses/by-nc-sa/3.0/tw/",
    flags: ["須標示來源", "僅限非商業 (NC)", "相同方式分享 (SA)"],
    usedInFiles: [
      "src/data/hanziMinnanInline.ts（5,551 古籍／生僻單字音）",
      "public/data/hanzi-atlas.json（標記為 src='k' 之 5,551 筆條目）",
    ],
    scope: "補齊教育部常用字以外之古籍、詩詞與生僻傳統漢字廈門音讀音。",
    sourceUrl: "https://github.com/ChhoeTaigi/ChhoeTaigiDatabase",
    commercialNote:
      "重要提醒：雖 1913 年原始紙本因年代久遠已進入公有領域，但林俊育長老數位化與臺羅編修版採 CC BY-NC-SA 3.0 TW（非商業性）。若您需要將本專案用於商業營利，請過濾移除 src='k' 資料或另洽權利人授權。",
  },
  {
    id: "taijit-toasutian",
    name: "1932《台日大辭典（台文譯本）》",
    rightsHolder: "原著：小川尚義（臺灣總督府，1931–1932）；台文翻譯編修：林俊育（Lîm Chùn-io̍k）長老",
    contributors: "台語信望愛站（fhl-net）與 ChhoeTaigi 公開整理",
    license: "CC BY-NC-SA 3.0 TW",
    licenseTone: "noncommercial",
    licenseUrl: "https://creativecommons.org/licenses/by-nc-sa/3.0/tw/",
    flags: ["須標示來源", "僅限非商業 (NC)", "相同方式分享 (SA)"],
    usedInFiles: [
      "src/data/hanziMinnanInline.ts（部分 src='t' 補充單字音）",
      "public/data/hanzi-atlas.json（標記為 src='t' 之部分條目）",
    ],
    scope: "用於補充教育部辭典未列單字之閩南語對齊讀音，未轉載其完整詞條解說或例句本文。",
    sourceUrl: "https://github.com/fhl-net/Lim-Chun-iok_2008_Tai-jip-Tua-su-tian",
    commercialNote:
      "重要提醒：台文譯本數位版採 CC BY-NC-SA 3.0 TW（非商業性）。商業發行前須移除 src='t' 條目或取得原編修者書面授權。",
  },
  {
    id: "taihoa-soannteng",
    name: "《台文華文線頂辭典》",
    rightsHolder: "基礎資料：鄭良偉（Tēⁿ Liông-úi）教授；增補編修：楊允言（Iûⁿ Ún-giân）教授及志工",
    contributors: "經由 ChhoeTaigi 公開釋出",
    license: "CC BY-SA 4.0",
    licenseTone: "sharealike",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/deed.zh_TW",
    flags: ["須標示來源", "相同方式分享 (SA)"],
    usedInFiles: [
      "src/data/hanziMinnanInline.ts（部分 src='t' 補充單字音）",
      "public/data/minnan-compounds.json（經 taibun 間接對齊之詞彙讀音）",
    ],
    scope: "用於補齊現代多字複合詞連讀臺羅讀音與少數未收錄單字。",
    sourceUrl: "https://github.com/ChhoeTaigi/ChhoeTaigiDatabase",
    commercialNote: "允許分享與改作（含商用），但衍生之資料檔須維持相同 CC BY-SA 4.0 授權並保留原作者署名。",
  },
  {
    id: "itaigi-corpus",
    name: "iTaigi 愛台語華台對照典",
    rightsHolder: "g0v 零時政府萌典延伸專案及全體 iTaigi 群眾貢獻者",
    contributors: "由意傳科技（ÌTHUÂN）長期維運主機與社群服務",
    license: "CC0 1.0 公眾領域貢獻宣告",
    licenseTone: "permissive",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/deed.zh_TW",
    flags: ["公眾領域", "可商用與改作"],
    usedInFiles: [
      "public/data/minnan-compounds.json（經 taibun 間接對齊之詞彙）",
      "src/data/hanziMinnanInline.ts（少數補充單字音）",
    ],
    scope: "補充當代生活詞彙與新詞臺羅對照。",
    sourceUrl: "https://itaigi.tw/about",
    commercialNote: "辭典內容採 CC0 釋出，雖不強制法律署名，仍誠摯致謝所有參與投票與建詞的母語志工。",
  },
  {
    id: "taibun-opencc-data",
    name: "Taibun.js 詞彙表 & OpenCC 簡繁轉換表",
    rightsHolder: "Andrei Harbachov（taibun）；BYVoid / The nk2028 Project（opencc-js）",
    contributors: "Samuel Jen 等開源貢獻者",
    license: "CC BY-SA 4.0 / Apache-2.0",
    licenseTone: "sharealike",
    licenseUrl: "https://github.com/andreihar/taibun.js",
    flags: ["程式 MIT / Apache-2.0", "taibun 資料 CC BY-SA 4.0"],
    usedInFiles: [
      "public/data/minnan-compounds.json（53,696 條複合詞中源自 taibun 之 2–3 字詞）",
      "src/data/hanziMinnanInline.ts（2,650 組簡繁對應字表）",
    ],
    scope: "提供跨簡繁標準轉換能力與高頻多字詞書面／口語臺羅讀音。",
    sourceUrl: "https://github.com/nk2028/opencc-js",
    commercialNote: "OpenCC 為 Apache-2.0／MIT；taibun 程式碼為 MIT，其內附詞彙資料為 CC BY-SA 4.0。",
  },
];

export const SERVICE_ATTRIBUTIONS: ServiceAttribution[] = [
  {
    id: "moedict-api",
    name: "g0v 萌典（Moedict）公開辭典 JSON API",
    operator: "g0v 萌典社群（Audrey Tang 唐鳳及維護者）",
    endpoint: "https://www.moedict.tw/t/*.json · /api/a/*.json",
    licenseOrTerms: "程式 CC0 1.0 · 辭典內容 CC BY-ND 3.0 TW",
    tone: "noderiv",
    usageMode: "瀏覽器端即時按需查詢（CORS 公開端點），僅快取於單次頁面記憶體中。",
    rateOrCommercialNote: "請維持原貌呈現教育部釋義與例句，並避免對萌典 Worker 進行高併發爬蟲抓取。",
    url: "https://github.com/g0v/moedict.tw",
  },
  {
    id: "moedict-r2-audio",
    name: "g0v 萌典 Cloudflare R2 教育部台語音檔 CDN",
    operator: "託管：g0v 萌典社群 · 錄音著作權：中華民國教育部",
    endpoint: "https://r2-assets.moedict.tw/audio/t/{id}.mp3",
    licenseOrTerms: "CC BY-ND 3.0 TW",
    tone: "noderiv",
    usageMode: "瀏覽器直接串流播放原檔，本專案原始碼與 dist 內未打包、未重製、未散布任何官方 MP3/WAV 檔案。",
    rateOrCommercialNote: "依 CC BY-ND 3.0 TW 條款，僅供串流原音播放，勿將音檔二次打包剪輯後重新分發。",
    url: "https://sutian.moe.edu.tw/zh-hant/siongkuantsuguan/",
  },
  {
    id: "ithuan-suisiann",
    name: "意傳科技「台灣媠聲 SuiSiann」公開示範語音合成",
    operator: "意傳科技股份有限公司（ÌTHUÂN KHOKI）· 語料發音人：王秀容老師",
    endpoint: "https://hapsing.ithuan.tw/bangtsam",
    licenseOrTerms: "公開示範服務（語料 SuiSiann 0.2.1 採 CC BY-SA 4.0）",
    tone: "noncommercial",
    usageMode: "由使用者主動點擊朗讀後，瀏覽器端將純標準臺羅 KIP 送往公開端點即時串流播放（本站已內建約每分鐘 3 段之客戶端節流冷卻與重播快取）。",
    rateOrCommercialNote:
      "重要提醒：此端點為意傳科技免費公開示範服務，具單 IP 限流且隨時可能調整政策。若您的開源部署面向大量公眾流量或任何商業用途，請務必事先聯繫意傳科技（ithuan.tw）取得正式授權或付費 API！",
    url: "https://suisiann.ithuan.tw/",
  },
  {
    id: "en-zh-bridge",
    name: "英語 → 簡體中文線上橋接端點（Google Translate gtx / MyMemory）",
    operator: "Google LLC（非商業公開客戶端端點）／ Translated S.r.l.（MyMemory 公開翻譯記憶庫）",
    endpoint: "translate.googleapis.com/translate_a/single · api.mymemory.translated.net/get",
    licenseOrTerms: "各自第三方服務條款（僅於選擇 English 模式時按需呼叫）",
    tone: "noderiv",
    usageMode: "僅在使用者切換「English → 中文 → 閩南話」或輸入英文單字查詞、且未命中本地精選句與快取時，由瀏覽器端直連取得簡體中文橋接譯文（斷網自動改用本地詞表，亦可隨時手動修改中文）。",
    rateOrCommercialNote: "上述端點皆屬免費公開服務，具流量配額限制；若用於高併發或商業部署，請改接官方付費 Google Cloud Translation API、DeepL API 或您自架之開源模型。",
    url: "https://mymemory.translated.net/doc/spec.php",
  },
  {
    id: "web-apis",
    name: "瀏覽器原生 Web Audio API & Web Speech Recognition",
    operator: "W3C 標準介面（本機端執行）",
    endpoint: "離線本機執行（語音辨識依瀏覽器供應商實作）",
    licenseOrTerms: "W3C 標準 · 本站合成程式碼原創",
    tone: "permissive",
    usageMode: "Web Audio API 負責五度標調共振峰合成與防破音限幅增益；SpeechRecognition 僅在使用者按下「語音輸入」時呼叫。",
    rateOrCommercialNote: "全站零呼叫普通話 window.speechSynthesis 語音輸出。",
    url: "https://www.w3.org/TR/webaudio/",
  },
];

export const NPM_PACKAGES: NpmPackageAttribution[] = [
  { name: "react", version: "19.2.6", scope: "runtime", license: "MIT", author: "Meta Platforms, Inc.", purpose: "前端介面元件框架", url: "https://react.dev/" },
  { name: "react-dom", version: "19.2.6", scope: "runtime", license: "MIT", author: "Meta Platforms, Inc.", purpose: "React DOM 渲染層", url: "https://react.dev/" },
  { name: "framer-motion", version: "15.0.2", scope: "runtime", license: "MIT", author: "Matt Perry / Framer", purpose: "捲動進度、轉場與視差動效", url: "https://www.framer.com/motion/" },
  { name: "lucide-react", version: "1.90.0", scope: "runtime", license: "ISC", author: "Eric Fennis & Lucide Contributors", purpose: "開源線性向量圖示組", url: "https://lucide.dev/" },
  { name: "recharts", version: "3.11.3", scope: "runtime", license: "MIT", author: "Recharts Group", purpose: "使用人口與辭書詞條長條圖", url: "https://recharts.org/" },
  { name: "clsx", version: "2.1.1", scope: "runtime", license: "MIT", author: "Luke Edwards", purpose: "條件式 CSS class 拼接", url: "https://github.com/lukeed/clsx" },
  { name: "tailwind-merge", version: "3.4.0", scope: "runtime", license: "MIT", author: "Dany Castillo", purpose: "Tailwind 樣式衝突合併工具", url: "https://github.com/dcastil/tailwind-merge" },
  { name: "opencc-js", version: "1.4.2", scope: "runtime", license: "MIT AND Apache-2.0", author: "The nk2028 Project / BYVoid", purpose: "簡繁中文轉換詞表來源", url: "https://github.com/nk2028/opencc-js" },
  { name: "taibun", version: "1.1.3", scope: "runtime", license: "MIT（詞庫 CC BY-SA 4.0）", author: "Andrei Harbachov", purpose: "台語複合詞讀音對齊資料來源", url: "https://github.com/andreihar/taibun.js" },
  { name: "vite", version: "7.3.7", scope: "build", license: "MIT", author: "Evan You & Vite Contributors", purpose: "開發伺服器與生產建置工具", url: "https://vite.dev/" },
  { name: "@vitejs/plugin-react", version: "5.1.1", scope: "build", license: "MIT", author: "Evan You & Contributors", purpose: "Vite React 官方外掛", url: "https://github.com/vitejs/vite-plugin-react" },
  { name: "vite-plugin-singlefile", version: "2.3.0", scope: "build", license: "MIT", author: "Richard Tallent", purpose: "單檔 HTML 建置打包外掛", url: "https://github.com/richardtallent/vite-plugin-singlefile" },
  { name: "tailwindcss", version: "4.1.17", scope: "build", license: "MIT", author: "Tailwind Labs, Inc.", purpose: "原子化 CSS 設計系統框架", url: "https://tailwindcss.com/" },
  { name: "@tailwindcss/vite", version: "4.1.17", scope: "build", license: "MIT", author: "Tailwind Labs, Inc.", purpose: "Tailwind CSS v4 Vite 整合", url: "https://tailwindcss.com/" },
  { name: "typescript", version: "5.9.3", scope: "build", license: "Apache-2.0", author: "Microsoft Corporation", purpose: "靜態型別系統與編譯檢查", url: "https://www.typescriptlang.org/" },
  { name: "pinyin-pro", version: "3.29.5", scope: "build", license: "MIT", author: "zh-lx", purpose: "建置期生成單字表普通話拼音索引", url: "https://github.com/zh-lx/pinyin-pro" },
  { name: "@types/node", version: "22.19.17", scope: "build", license: "MIT", author: "DefinitelyTyped Contributors", purpose: "Node.js TypeScript 型別定義", url: "https://github.com/DefinitelyTyped/DefinitelyTyped" },
  { name: "@types/react", version: "19.2.7", scope: "build", license: "MIT", author: "DefinitelyTyped Contributors", purpose: "React TypeScript 型別定義", url: "https://github.com/DefinitelyTyped/DefinitelyTyped" },
  { name: "@types/react-dom", version: "19.2.3", scope: "build", license: "MIT", author: "DefinitelyTyped Contributors", purpose: "React DOM TypeScript 型別定義", url: "https://github.com/DefinitelyTyped/DefinitelyTyped" },
];

export const EXTERNAL_PORTALS: ExternalPortalAttribution[] = [
  { name: "中國語言資源保護工程採錄展示平台", holder: "中國教育部 · 國家語言文字工作委員會", url: "https://zhongguoyuyan.cn/", relation: "純外部導覽連結，未抓取或鏡像音視頻" },
  { name: "教育部臺灣台語常用詞辭典官網", holder: "中華民國教育部", url: "https://sutian.moe.edu.tw/", relation: "查詞跳轉與 CC BY-ND 3.0 TW 資料來源" },
  { name: "UNESCO 非物質文化遺產：泉州南音（00199）", holder: "聯合國教科文組織（UNESCO）", url: "https://ich.unesco.org/en/RL/nanyin-00199", relation: "官方檔案索引連結與公開事實摘要" },
  { name: "Meta AI — Universal Speech Translator (Hokkien)", holder: "Meta AI（ACL 2023）", url: "https://ai.meta.com/blog/ai-translation-hokkien/", relation: "學術論文公開成果簡介與外鏈" },
  { name: "ChhoeTaigi 找台語線上辭典", holder: "ChhoeTaigi 找台語計畫", url: "https://chhoe.taigi.info/", relation: "跨辭書查詞外鏈與 CSV 資料彙整源" },
  { name: "iTaigi 愛台語群眾辭典", holder: "g0v / 意傳科技維運", url: "https://itaigi.tw/", relation: "新詞外鏈與 CC0 詞彙貢獻源" },
  { name: "Forvo 閩南語母語發音詞典", holder: "Forvo Media SL", url: "https://forvo.com/languages/nan/", relation: "純外部發音參考連結" },
  { name: "古音小鏡 · 漢語字音地理分布", holder: "古音小鏡專案", url: "http://www.kaom.net/si_word.php", relation: "純外部學術工具導覽連結" },
  { name: "潮州音字典 & 台語信望愛史料文庫", holder: "潮州音字典 / 信望愛資訊文化藝術基金會", url: "https://taigi.fhl.net/loa/loa18.html", relation: "純外部史料與姊妹方言連結" },
];

export const FONT_ATTRIBUTIONS: FontAttribution[] = [
  { family: "Plus Jakarta Sans", designer: "Tokotype Foundry", license: "SIL Open Font License 1.1 (OFL-1.1)", url: "https://fonts.google.com/specimen/Plus+Jakarta+Sans" },
  { family: "Noto Sans SC（思源黑體簡體）", designer: "Google & Adobe", license: "SIL Open Font License 1.1 (OFL-1.1)", url: "https://fonts.google.com/noto/specimen/Noto+Sans+SC" },
  { family: "Noto Serif SC（思源宋體簡體）", designer: "Google & Adobe", license: "SIL Open Font License 1.1 (OFL-1.1)", url: "https://fonts.google.com/noto/specimen/Noto+Serif+SC" },
  { family: "JetBrains Mono", designer: "JetBrains s.r.o.", license: "SIL Open Font License 1.1 (OFL-1.1)", url: "https://fonts.google.com/specimen/JetBrains+Mono" },
];

export const VISUAL_ASSETS: VisualAssetAttribution[] = [
  {
    file: "public/images/minnan-courtyard.jpg",
    title: "首屏主題圖：閩南紅磚古厝與現代展館庭院意象",
    origin: "AI 生成之原創風格化建築意象圖（無真實人物肖像、無商標與浮水印）",
    usageNote: "僅作文化氛圍示意，非特定單一攝影師實拍作品；商業品牌發行前請同時確認生成平台之最新服務條款。",
  },
  {
    file: "public/images/phonology-archive.jpg",
    title: "音韻專題圖：朱墨線裝古韻書、音叉與光學三稜鏡意象",
    origin: "AI 生成之靜物風格意象圖（頁內為抽象紅格線條，無任何真實古籍掃描影印）",
    usageNote: "呼應清代《匯集雅俗通十五音》朱墨套印精神之視覺示意。",
  },
  {
    file: "public/images/nanyin-maritime.jpg",
    title: "非遺專題圖：臨海清音亭南音曲項琵琶與洞簫意象",
    origin: "AI 生成之場景風格意象圖（無真實人物肖像或特定場館商標）",
    usageNote: "僅作泉州南音與海上絲路聲景意象展示。",
  },
];

export const COMPLIANCE_WARNINGS = [
  {
    level: "high" as const,
    tag: "最關鍵 · 非商業限制 (NC)",
    title: "勿將整個倉庫（含資料檔）一併標示為「MIT 可任意商用」",
    detail:
      "專案原創程式碼可以 MIT 授權開源，但 src/data/hanziMinnanInline.ts 與 public/data/hanzi-atlas.json 中包含源自 ChhoeTaigi 之《甘字典（林俊育數位編修版）》（src='k'）與《台日大辭典台文譯本》（src='t'），兩者均採 CC BY-NC-SA 3.0 TW（非商業性－相同方式分享）。正確做法是「程式與資料分離授權」：倉庫整體預設供非商業教育與研究使用；若未來要轉商用，須先剔除 src='k' 與 src='t' 條目或另洽林俊育長老等權利人授權。",
  },
  {
    level: "high" as const,
    tag: "最關鍵 · 禁止改作 (ND)",
    title: "保持中華民國教育部辭典釋義與音檔原貌，並標註非官方",
    detail:
      "教育部《臺灣台語常用詞辭典》詞條、例句（public/data/moe-parallel.json）及萌典 R2 音檔皆採 CC BY-ND 3.0 TW。請勿自行修改其釋義本文或剪輯重新散布官方 MP3/WAV；頁面與 README 須明示「本專案非中華民國教育部官方服務」。",
  },
  {
    level: "medium" as const,
    tag: "第三方服務條款",
    title: "「台灣媠聲 SuiSiann」公開端點僅限展示／低流量試用",
    detail:
      "hapsing.ithuan.tw/bangtsam 為意傳科技佛心開放之示範服務（限流約 1 IP 每分鐘 3 段）。若您開源部署後有大量用戶訪問、App 上架或商業收費計畫，請務必聯繫意傳科技（ithuan.tw）洽談授權或改換自建／付費 TTS。",
  },
  {
    level: "medium" as const,
    tag: "商標與影像版權",
    title: "YouTube 影片僅採官方嵌入，不提供下載與鏡像",
    detail:
      "影像典藏區的 8 支影片均以 YouTube 隱私增強模式（youtube-nocookie.com）按需嵌入播放，未下載託管任何影音檔，版權完全歸屬 UNESCO、說咱閩南話團隊等原頻道。若未來有原創作者不願被嵌入，應依聯絡信箱立即移除該筆索引。",
  },
  {
    level: "low" as const,
    tag: "免責邊界說明",
    title: "鳴謝頁大幅降低風險，但不構成正式法律意見書",
    detail:
      "完整的署名、分離授權檔、非官方聲明與下架機制是國際開源社群（GitHub / OSI / CC）的標準合規實踐；但各地著作權法存在差異，如涉及企業商用發行、融資或大規模營運，仍建議由執業智慧財產權律師審閱。",
  },
];

export const OPEN_SOURCE_CHECKLIST = [
  {
    id: "root-files",
    title: "在 GitHub 倉庫根目錄放入 LICENSE、DATA-LICENSE.md 與 THIRD_PARTY_NOTICES.md",
    detail: "本專案根目錄已附帶範本，亦可直接從下方填入你的姓名與信箱後匯出覆蓋。",
  },
  {
    id: "fill-contact",
    title: "將範例中的「專案作者／聯絡信箱」替換為你本人可收信的管道",
    detail: "確保權利人若對任何詞條、地名敘述或嵌入影片有疑問，能透過 Issue 或 Email 聯繫到你優先處理。",
  },
  {
    id: "readme-badge",
    title: "在 README.md 頂部明確寫出「程式碼 MIT／第三方資料沿用原授權（含 NC/ND/SA）」",
    detail: "避免他人在未閱讀明細的情況下誤以為整包語料皆可商用或隨意改作。",
  },
  {
    id: "link-credits",
    title: "在 README.md 附上線上鳴謝頁直達連結（https://你的網址/#/credits）",
    detail: "讓審核者、教師與上游貢獻者一眼即可查閱完整來源清單。",
  },
  {
    id: "decide-commercial",
    title: "確認你的發布性質：非商業學習研究 vs. 商業專案",
    detail: "非商業開源可直接保留全量 11,762 字；若計劃收費／接廣告，請移除 src='k'/'t' 甘字典與台日譯本字條並向意傳科技洽詢 TTS 授權。",
  },
  {
    id: "no-audio-bundle",
    title: "不要將教育部 MP3/WAV 或 YouTube 影片檔案 commit 進倉庫",
    detail: "維持目前「線上按需串流／官方 iframe 嵌入」作法，切勿私自鏡像重散布。",
  },
  {
    id: "ai-images",
    title: "保留三幅主題配圖的「AI 生成意象圖」標示",
    detail: "勿將 public/images/*.jpg 宣稱為特定歷史古籍原件掃描或實地新聞攝影。",
  },
];

export function generateCodeMitLicense(cfg: NoticeCustomization): string {
  const year = cfg.year.trim() || String(new Date().getFullYear());
  const owner = cfg.owner.trim() || "[Your Name / Organization]";
  return `MIT License (Source Code Only)

Copyright (c) ${year} ${owner}

NOTE ON SCOPE:
This MIT License applies SOLELY to the original source code written for this
project (React/TypeScript components, styling, layout, Web Audio tone synthesis
utilities, and client-side logic). It DOES NOT apply to bundled third-party
linguistic datasets, dictionary compilations, embedded videos, external audio
streams, fonts, or third-party trademarks. Please see DATA-LICENSE.md and
THIRD_PARTY_NOTICES.md for the applicable licenses and restrictions (including
CC BY-ND 3.0 TW and CC BY-NC-SA 3.0 TW obligations).

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`;
}

export function generateDataLicenseMd(cfg: NoticeCustomization): string {
  const owner = cfg.owner.trim() || "[你的姓名或組織名稱]";
  const email = cfg.email.trim() || "[your-email@example.com]";
  const year = cfg.year.trim() || String(new Date().getFullYear());

  return `# 資料與語料授權說明（DATA-LICENSE）

> 維護者：${owner} ｜ 聯絡／下架回饋信箱：${email} ｜ 更新年份：${year}

本專案 **「閩聲 Bân-siann」** 採取 **程式碼與資料分離授權（Code vs. Data Dual Licensing）** 原則：
- **原創程式碼**：依根目錄 \`LICENSE\`（MIT License）授權。
- **第三方辭書與語料索引資料**：各自完整保留上游原始著作權與創用 CC 授權條款，**不受 MIT 授權覆蓋**。因專案內含 \`CC BY-NC-SA 3.0 TW\`（非商業性）數位編修資料，**整體打包發行（含完整資料檔）僅限非商業性之教育、學習與學術研究用途**。

## 一、檔案對應授權總表

| 專案檔案路徑 | 包含資料來源 | 授權條款 | 主要義務與限制 |
| --- | --- | --- | --- |
| \`public/data/moe-parallel.json\` | 中華民國教育部《臺灣台語常用詞辭典》例句（9,457 句，經由 \`g0v/moedict-data-twblg/uni/例句.csv\`） | **CC BY-ND 3.0 TW**（格式轉換 CC0） | 須標示教育部來源；**禁止改作**原始例句與釋義；非官方服務 |
| \`public/data/minnan-compounds.json\` | 1. 教育部《臺灣台語常用詞辭典》詞目與 HoaBun 對照<br>2. \`andreihar/taibun\` 複合詞表（源自《台文華文線頂辭典》與 iTaigi） | **CC BY-ND 3.0 TW**（教育部條目）＋ **CC BY-SA 4.0**（taibun 衍生詞表） | 須標示來源；教育部條目禁止改作；SA 衍生資料須以相同方式分享 |
| \`public/data/hanzi-atlas.json\` | • \`src="m"\`（4,500 字）：教育部《臺灣台語常用詞辭典》<br>• \`src="t"\`（1,671 字）：《台日大辭典（台文譯本）》、《台文華文線頂辭典》、iTaigi<br>• \`src="k"\`（5,551 字）：1913《甘字典》（林俊育數位編修版）<br>• \`src="s"\`（40 字）：現代常用／化學元素讀音增補<br>• 普通話拼音索引：由 \`pinyin-pro\`（MIT）於建置期產生 | 混合（含 **CC BY-ND 3.0 TW**、**CC BY-SA 4.0**、**CC BY-NC-SA 3.0 TW**） | **因 \`src="k"\` 與 \`src="t"\` 含林俊育長老數位編修版，此檔整體受非商業性（NC）與相同方式分享（SA）限制** |
| \`src/data/hanziMinnanInline.ts\` | 1. 同上 11,762 字主讀音精簡索引<br>2. 2,650 組簡繁字對（源自 \`opencc-js\`） | 簡繁表 **Apache-2.0 / MIT**；單字主讀音沿用上述 **CC BY-NC-SA / BY-ND / BY-SA** | 同上，若需商業使用請剔除 \`k\`／\`t\` 來源條目並重新建置 |
| \`src/data/minnanDictionary.ts\` | 原創整理的日常常用語與短句對照（正字與臺羅遵循教育部公開拼音方案） | 程式碼結構 MIT；推薦漢字／臺羅系統依教育部公告規範 | 僅作雙語對照與教學參考 |
| \`src/data/minnanPlaces.ts\` | 台閩公開行政區劃、古地名考據與習讀臺羅彙整 | 原創彙編 CC BY-SA 4.0 | 參考維基百科（CC BY-SA 4.0）、地方志與公開語文資料 |
| \`public/images/*.jpg\` | 三幅 AI 生成之風格化建築與器物意象圖（無真實人物肖像與商標） | 僅作文化意象示意 | 非特定攝影師或古籍原件掃描；商用前請複核生成平台之服務條款 |

## 二、若下游開發者需要進行「商業使用」

在將本專案用於任何營利／商業服務前，您必須自行完成以下三項調整：
1. **移除非商業（NC）資料子集**：自 \`hanzi-atlas.json\` 與 \`hanziMinnanInline.ts\` 過濾移除 \`src="k"\`（甘字典數位編修版）與 \`src="t"\`（含台日大辭典台文譯本），或直接向林俊育長老／各著作權人取得商業授權。
2. **嚴守教育部 \`CC BY-ND 3.0 TW\` 條款**：完整保留教育部來源標示與「非官方服務」聲明，且不得改作原始釋義與音檔位元組。
3. **替換公開示範語音端點**：停止呼叫意傳科技免費公開示範網址 \`hapsing.ithuan.tw/bangtsam\`，改向意傳科技（https://ithuan.tw/）購買正式商用授權，或改串接您擁有商用授權的其他 TTS 引擎。

## 三、各授權條款全文連結
- CC BY-ND 3.0 TW：https://creativecommons.org/licenses/by-nd/3.0/tw/
- CC BY-NC-SA 3.0 TW：https://creativecommons.org/licenses/by-nc-sa/3.0/tw/
- CC BY-SA 4.0：https://creativecommons.org/licenses/by-sa/4.0/deed.zh_TW
- CC0 1.0：https://creativecommons.org/publicdomain/zero/1.0/deed.zh_TW
`;
}

export function generateThirdPartyNoticesMd(cfg: NoticeCustomization): string {
  const owner = cfg.owner.trim() || "[你的姓名或組織名稱]";
  const email = cfg.email.trim() || "[your-email@example.com]";
  const repoUrl = cfg.repoUrl.trim() || "https://github.com/<your-username>/<your-repo>";
  const year = cfg.year.trim() || String(new Date().getFullYear());

  const datasetBlock = DATASET_ATTRIBUTIONS.map(
    (d) =>
      `### ${d.name}\n- **權利人／原著**：${d.rightsHolder}\n- **整理與貢獻者**：${d.contributors}\n- **授權條款**：${d.license}（${d.licenseUrl}）\n- **使用範圍**：${d.scope}\n- **官方來源**：${d.sourceUrl}\n- **備註**：${d.commercialNote}`
  ).join("\n\n");

  const serviceBlock = SERVICE_ATTRIBUTIONS.map(
    (s) =>
      `- **${s.name}**（${s.operator}）\n  - 端點：\`${s.endpoint}\`\n  - 條款／授權：${s.licenseOrTerms}\n  - 說明：${s.usageMode} ${s.rateOrCommercialNote}\n  - 連結：${s.url}`
  ).join("\n");

  const videoBlock = VIDEO_ARCHIVES.map(
    (v) =>
      `- **${v.title}** — ${v.creator}（${v.year}）｜${v.watchUrl}`
  ).join("\n");

  const githubBlock = GITHUB_SEMANTIC_PROJECTS.map(
    (g) =>
      `- **${g.name}**（${g.author}，${g.license}）— ${g.adoptedInSite}｜${g.url}`
  ).join("\n");

  const portalBlock = EXTERNAL_PORTALS.map(
    (p) => `- **${p.name}**（${p.holder}）— ${p.relation}｜${p.url}`
  ).join("\n");

  const npmBlock = NPM_PACKAGES.map(
    (p) =>
      `| ${p.name} | ${p.version} | ${p.scope} | ${p.license} | ${p.author} | ${p.url} |`
  ).join("\n");

  const fontBlock = FONT_ATTRIBUTIONS.map(
    (f) => `- **${f.family}**（${f.designer}）— ${f.license}｜${f.url}`
  ).join("\n");

  return `# 鳴謝與第三方授權聲明（THIRD-PARTY NOTICES）

**專案名稱**：閩聲 Bân-siann — 閩南話聲音檔案、雙向譯讀與音韻研究  
**維護者**：${owner}（${year}）  
**倉庫位址**：${repoUrl}  
**權利人聯絡與下架回饋信箱**：${email}

本專案得以完成，深切感謝無數閩南語／台語前輩學者、辭書編修者、錄音發音人、文化傳承藝師與開源社群志工數十年來的無私耕耘。謹依各上游授權條款完整署名如下。

> **非官方與免責聲明**：本專案為獨立之開源學習與文化展示網站，與中華民國教育部、中國教育部／國家語委、中央研究院、聯合國教科文組織（UNESCO）、g0v 零時政府、ChhoeTaigi、意傳科技、陽明交通大學 SARC、中央大學、Google、Meta 等機構或企業**無任何隸屬、贊助、合作或官方背書關係**。文中所提及之所有商標、機構名稱與影音作品版權均歸其各自權利人所有。

---

## 一、辭書與語料資料庫（詳見 \`DATA-LICENSE.md\`）

${datasetBlock}

---

## 二、執行期呼叫之外部公開 API 與語音服務

${serviceBlock}

---

## 三、嵌入播放之公開 YouTube 影像（未下載／未鏡像）

以下影片僅於使用者主動點擊後，透過 YouTube 隱私增強模式（\`youtube-nocookie.com\`）嵌入播放，完整著作權歸屬各原創頻道：

${videoBlock}

---

## 四、致謝參考之 GitHub 語義研究專案（僅理念借鏡與連結導覽）

${githubBlock}

---

## 五、外部公共檔案與導覽連結（未抓取／未鏡像）

${portalBlock}

---

## 六、開源軟體相依套件（${NPM_PACKAGES.length} 項）

| 套件名稱 | 版本 | 類型 | 授權條款（SPDX） | 作者／維護組織 | 專案網址 |
| --- | --- | --- | --- | --- | --- |
${npmBlock}

---

## 七、字型與視覺意象素材

### 網頁字型（經由 Google Fonts 載入）
${fontBlock}

### AI 生成風格化意象配圖
- \`public/images/minnan-courtyard.jpg\` — 閩南紅磚古厝與現代展館意象圖
- \`public/images/phonology-archive.jpg\` — 朱墨線裝韻書、音叉與光學三稜鏡意象圖
- \`public/images/nanyin-maritime.jpg\` — 臨海清音亭南音曲項琵琶與洞簫意象圖

以上圖片為 AI 生成之風格化文化示意圖，不含真實人物肖像、第三方商標或古籍原件掃描。

---

## 八、隱私聲明與權利人快速下架機制（Notice & Takedown）

1. **隱私保護**：本網站為純前端應用，無自有後端追蹤伺服器。您的翻譯歷史、語音量偏好、合規自查勾選狀態，**僅儲存於您本機瀏覽器的 \`localStorage\` 中**。
2. **侵權回饋與下架承諾**：若您為上述任何詞條、音檔、影片、資料或連結之著作權人，認為本站之引用、標示或嵌入方式有欠妥適或侵犯您的合法權益，請致信 **${email}** 或於專案 GitHub 開立 Issue，並註明相關項目與證明資訊。我們將於收到通知後儘速核實，於 **48–72 小時內** 補正署名、更換連結或移除該項內容。
3. **本文件非正式法律意見**：本聲明係依各上游公開授權文件盡力彙整編寫；若涉及商業部署或跨境合規需求，請另行諮詢專業智慧財產權律師。
`;
}
