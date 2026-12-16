/* ============================================================================
 * 闽声 Bân-siann 语义理解与语境消歧引擎
 * 综合吸收 7 项 GitHub 开源台语／闽南语语义机器翻译研究思路：
 * 1. taigikeyboard/SARC-Taigi-LLM — 基于 Gemma-3 12B/27B 的开源台语语义大模型
 * 2. lbh0830/TW-Hokkien-LLM — Taigi-Llama-2-Translator（先译汉字再转罗马字策略）
 * 3. taigikeyboard/taigi-corpus — 平行语料标准化管线
 * 4. heisenberg7299/taigi-mt-project — Protected Token 专词／地名保护与词义消歧
 * 5. AlanCh29/language-confussion — 译文华语干扰（国语腔）检测
 * 6. tddschn/mandarin-to-hokkien-translation-prompt-builder — 辞典增强 RAG 提示词
 * 7. whiai/translate-hokkien — 萌典平行例句 Few-Shot 与汉字中间表示评测
 * ========================================================================== */

export type RegisterPreference = "auto" | "colloquial" | "literary";
export type ResolvedRegister = "colloquial" | "literary";

export interface DisambiguationTrace {
  source: string;
  resolvedHanzi: string;
  resolvedTailo: string;
  rule: string;
  contrast?: string;
}

export interface ProtectedPlaceToken {
  placeholder: string;
  source: string;
  hanzi: string;
  tailo: string;
}

export interface GithubSemanticRepo {
  id: string;
  name: string;
  author: string;
  category: "台语大模型" | "平行语料" | "消歧与安全" | "华语腔检测" | "RAG 提示工程";
  license: string;
  highlight: string;
  summary: string;
  adoptedInSite: string;
  url: string;
}

export const GITHUB_SEMANTIC_PROJECTS: GithubSemanticRepo[] = [
  {
    id: "sarc-taigi-llm",
    name: "taigikeyboard/SARC-Taigi-LLM",
    author: "阳明交通大学 SARC 语音 AI 中心",
    category: "台语大模型",
    license: "Gemma Terms",
    highlight: "12B / 27B · 评测准确率 89.6% / 92.6%",
    summary:
      "基于 Google Gemma-3-12b/27b-it，以 Taiwan Tongues 文学语料与教育部台语辞典经 CPT + SFT 两阶段训练的开源台语语义大模型，提供 GGUF 权重可经 Ollama 本机离线推理。",
    adoptedInSite: "仅作研究背景，本站不接入该模型。",
    url: "https://github.com/taigikeyboard/SARC-Taigi-LLM",
  },
  {
    id: "tw-hokkien-llm",
    name: "lbh0830/TW-Hokkien-LLM",
    author: "台湾中央大学研究团队（arXiv:2403.12024）",
    category: "台语大模型",
    license: "MIT / Llama-2",
    highlight: "26.3 万平行语料 · 华→台汉字 BLEU 39.53",
    summary:
      "推出 Taigi-Llama-2-Translator-7B/13B 与 iCorpus-100 评测基准，实证大模型直接生成罗马字 BLEU 仅 1.13，而先译为标准台语汉字 BLEU 高达 39.53。",
    adoptedInSite: "采用「AI 先做语义译成台语汉字 → 本站 5.3 万词确定性转臺羅／POJ」两段管线。",
    url: "https://github.com/lbh0830/TW-Hokkien-LLM",
  },
  {
    id: "taigi-mt-project",
    name: "heisenberg7299/taigi-mt-project",
    author: "低资源华台机器翻译开源研究",
    category: "消歧与安全",
    license: "Open Source",
    highlight: "Protected Token 专词保护机制",
    summary:
      "针对低资源华台翻译在未见句中出现专有名词／药名流失与词义漂移的问题，结合书写正规化、词义消歧与 Protected Token 占位保护防止关键实体被误译。",
    adoptedInSite: "本地翻译时优先匹配已收录地名，保留地名读音。",
    url: "https://github.com/heisenberg7299/taigi-mt-project",
  },
  {
    id: "language-confussion",
    name: "AlanCh29/language-confussion",
    author: "基于 MOE 16,879 平行例句研究",
    category: "华语腔检测",
    license: "Research",
    highlight: "华语干扰（国语腔）标记检测",
    summary:
      "利用教育部辞典平行例句与对数几率比（log-odds ratio）筛出纯华语与纯台语标记词，量化大模型输出中残留的普通话硬译痕迹。",
    adoptedInSite: "在本站译文底部内置轻量「台语地道度检测」，实时标出残留华语词并附替换建议。",
    url: "https://github.com/AlanCh29/language-confussion",
  },
  {
    id: "prompt-builder",
    name: "tddschn/mandarin-to-hokkien-translation-prompt-builder",
    author: "tddschn",
    category: "RAG 提示工程",
    license: "MIT",
    highlight: "辞典增强 RAG 翻译提示词",
    summary:
      "将简／繁体普通话输入先分词并检索台湾教育部辞典对应词条与单字释义，装配为结构化 Markdown 提示词，使通用大模型也能显著提升闽南语翻译准确度。",
    adoptedInSite: "仅供方法研究，未接入模型或提示词服务。",
    url: "https://github.com/tddschn/mandarin-to-hokkien-translation-prompt-builder",
  },
  {
    id: "whiai-translate",
    name: "whiai/translate-hokkien",
    author: "whiai",
    category: "RAG 提示工程",
    license: "Open Source",
    highlight: "萌典例句驱动 · 汉字作中间表示",
    summary:
      "系统评测萌典 12,000+ 平行例句对华→台语义翻译的增益，证实以标准台语漢字（Hàn-jī）配合 Few-Shot 平行示例较零样本大幅提升 BLEU。",
    adoptedInSite: "已直接纳入 9,457 句台湾教育部官方完整平行例句，毫秒检索 Top-K Few-Shot。",
    url: "https://github.com/whiai/translate-hokkien",
  },
  {
    id: "taigi-corpus",
    name: "taigikeyboard/taigi-corpus",
    author: "taigikeyboard 开源社群",
    category: "平行语料",
    license: "多源开放授权",
    highlight: "iCorpus 83,544 句平行语料管线",
    summary:
      "统一清洗 ChhoeTaigi 八部辞书、中研院 iCorpus（83,544 句华↔台句子对）与 59,558 段文学语料，输出规范化 JSONL 元数据。",
    adoptedInSite: "本站已同步整合其中教育部辞典、甘字典、台日大辞典与官方例句库。",
    url: "https://github.com/taigikeyboard/taigi-corpus",
  },
];

/* ============================================================================
 * 1. 古诗／文言 vs 现代口语体裁识别
 * ========================================================================== */

export function detectTextRegister(
  simpText: string,
  preference: RegisterPreference
): ResolvedRegister {
  if (preference === "colloquial") return "colloquial";
  if (preference === "literary") return "literary";

  const trimmed = simpText.trim();
  if (!trimmed) return "colloquial";

  // 显式现代白话高频标志词：只要在等长句中出现即判为现代口语，绝不误判为唐诗
  const colloquialHits =
    trimmed.match(
      /(我们|你们|他们|她们|咱们|什么|怎么|为什么|知道|一点|有点|只是|因为|所以|但是|可是|如果|虽然|然后|已经|还是|就是|都是|不是|没有|不要|不用|可以|应该|喜欢|讨厌|觉得|忘记|记得|开始|准备|好吃|好喝|好玩|好看|好听|漂亮|便宜|不好意思|没关系|高铁|地铁|手机|电脑|奶茶|酒店|老板|谢谢|请问|打包|少冰|刚才|昨天|明天|今天|现在|真的|他|她|它|这|那|很|了|吗|呢|吧|啦|啊|的|着|把|被|给|跟|吗)/g
    )?.length ?? 0;
  if (colloquialHits >= 2) return "colloquial";

  // 检出典型五言／七言绝句或律诗（至少 2 个等长 5 字或 7 字纯汉字分句且完全不含现代白话字）
  const clauses = trimmed
    .split(/[，。！？；,.!?;\s\n]+/)
    .map((c) => c.trim())
    .filter(Boolean);
  if (
    clauses.length >= 2 &&
    clauses.every((c) => /^[\u4e00-\u9fff]+$/.test(c))
  ) {
    const all5 = clauses.every((c) => c.length === 5);
    const all7 = clauses.every((c) => c.length === 7);
    if ((all5 || all7) && colloquialHits === 0) {
      return "literary";
    }
  }

  // 文言高频虚词／诗文词密度
  const classicalHits =
    trimmed.match(
      /(之|乎|者|也|矣|焉|哉|吾|汝|莫非|岂|疑是|举头|低头|故人|独坐|遥看|孤帆|万里|千山|不觉|处处|闻啼|何处|归来|相思|明月|清风|江畔|霜满|白云|夕阳西下)/g
    )?.length ?? 0;
  if (classicalHits >= 2 && colloquialHits === 0) {
    return "literary";
  }

  return "colloquial";
}

/** 构造内联语义消歧锁定标记（确保后续分词器不再将其误拆回字面义） */
export const SEMANTIC_SLOT_RE = /^⟪T:([^|⟫]+)\|([^|⟫]+)\|([^⟫]*)⟫/;

/** 古典诗词／文言文吟诵常用文读音（唐宋雅言层，避免白读混入律诗绝句） */
export const LITERARY_CHAR_READINGS: Record<string, string> = {
  不: "put",
  無: "bû",
  月: "gua̍t",
  日: "ji̍t",
  白: "pi̍k",
  明: "bîng",
  光: "kong",
  地: "tē",
  上: "siōng",
  下: "hā",
  天: "thian",
  山: "san",
  水: "suí",
  風: "hong",
  雨: "ú",
  花: "hua",
  鳥: "niáu",
  聲: "sing",
  音: "im",
  多: "to",
  少: "siáu",
  落: "lo̍k",
  知: "ti",
  聞: "bûn",
  處: "tshù",
  啼: "thê",
  眠: "biân",
  覺: "kak",
  曉: "hiáu",
  春: "tshun",
  夏: "hā",
  秋: "tshiu",
  冬: "tong",
  床: "tshông",
  牀: "tshông",
  前: "tsiân",
  後: "hōo",
  疑: "gî",
  是: "sī",
  霜: "song",
  舉: "kí",
  頭: "thiô",
  望: "bōng",
  低: "te",
  思: "su",
  故: "kòo",
  鄉: "hiong",
  家: "ka",
  國: "kok",
  人: "jîn",
  生: "sing",
  老: "ló",
  大: "tāi",
  小: "siáu",
  長: "tiông",
  短: "tuán",
  高: "ko",
  遠: "uán",
  近: "kīn",
  來: "lâi",
  去: "khì",
  歸: "kui",
  回: "huê",
  衰: "sue",
  無改: "bû kái",
  改: "kái",
  鬢: "pìn",
  毛: "môo",
  飛: "hui",
  入: "ji̍p",
  出: "tshut",
  流: "liû",
  海: "hái",
  河: "hô",
  江: "kang",
  欲: "io̍k",
  窮: "kiông",
  千: "tshian",
  里: "lí",
  目: "bo̍k",
  更: "king",
  一: "it",
  二: "jī",
  三: "sam",
  四: "sù",
  五: "ngóo",
  六: "lio̍k",
  七: "tshit",
  八: "pat",
  九: "kiú",
  十: "si̍p",
  百: "pik",
  萬: "bān",
  層: "tsîng",
  樓: "lôo",
  夜: "iā",
  時: "sî",
  年: "liân",
  客: "khik",
  行: "hîng",
  走: "tsóo",
  食: "si̍t",
  飲: "ím",
  酒: "tsiú",
  夢: "bōng",
  心: "sim",
  情: "tsîng",
  淚: "luī",
  紅: "hông",
  黃: "hông",
  青: "tshing",
  綠: "lio̍k",
  黑: "hik",
  星: "sing",
  雲: "hûn",
  雪: "suat",
  石: "si̍k",
  樹: "sū",
  葉: "ia̍p",
  草: "tshó",
  木: "bo̍k",
  竹: "tik",
  船: "suân",
  橋: "kiâu",
  門: "bûn",
  路: "lōo",
  書: "su",
  詩: "si",
  歌: "ko",
  我: "ngóo",
  吾: "ngôo",
  汝: "jú",
  君: "kun",
  子: "tsú",
  何: "hô",
  之: "tsi",
  也: "iá",
  矣: "í",
  兮: "hê",
};
function slot(hanzi: string, tailo: string, label: string): string {
  return `⟪T:${hanzi}|${tailo}|${label}⟫`;
}

/** 在纯文字中安全跳过已锁定的 ⟪T:...⟫ 槽位执行正则替换 */
function replaceOutsideSlots(
  input: string,
  regex: RegExp,
  replacer: (...args: string[]) => string
): string {
  const parts = input.split(/(⟪T:[^⟫]+⟫)/g);
  return parts
    .map((part) => (part.startsWith("⟪T:") ? part : part.replace(regex, replacer)))
    .join("");
}

/* ============================================================================
 * 2. 语境语义消歧与华→台句法重组（25+ 高频多义词与核心构式）
 * ========================================================================== */

const ACTION_VERBS_AFTER_ZAI =
  "吃|喝|读|看|听|说|讲|写|睡|睏|哭|笑|走|跑|跳|唱|玩|忙|等|想|找|买|卖|煮|炒|泡|洗|做|干|学|教|开|关|打|拍|聊|画|修|等|下雨|刮风|打雷|上班|下班|上课|下课|散步|跑步|睡觉|洗澡|休息|工作|学习|读书|写字|说话|讲话|聊天|唱歌|跳舞|拍照|打电话|开车|坐车|游泳|爬山|排队|加班|准备|考虑|思考|研究|练习|朗读|翻译|查询|发呆|发烧|咳嗽|生气|担心|吵架|出差|旅游";

const SKILL_VERBS_AFTER_HUI =
  "说|讲|写|读|唱|跳|画|煮|炒|做饭|做菜|开车|骑车|骑自行车|骑脚踏车|游泳|弹琴|弹|打球|打字|翻译|修|用电脑|编程|写代码|泡茶|讲台语|讲闽南话|说台语|说闽南话|说英语|讲英语";

const WANT_VERBS_AFTER_XIANG =
  "去|来|回|出|进|吃|喝|买|卖|看|听|说|讲|问|睡|玩|学|做|找|拿|带|送|给|换|借|帮|唱|跳|拍|开|关|住|留|歇|休息|睡觉|吃饭|喝茶|喝水|喝咖啡|回家|出国|散步|旅游|旅行|游泳|爬山|洗澡|上班|下班|放弃|辞职|结婚|知道|了解|认识|确认|请教|问一下|看一下|试试|尝尝|买单|打包";

const AB_A_POLAR_MAP: Record<string, { hz: string; tl: string; sense: string }> = {
  去: { hz: "敢欲去", tl: "kám beh khì", sense: "意愿正反问" },
  来: { hz: "敢欲來", tl: "kám beh lâi", sense: "意愿正反问" },
  吃: { hz: "敢欲食", tl: "kám beh tsia̍h", sense: "意愿正反问" },
  喝: { hz: "敢欲啉", tl: "kám beh lim", sense: "意愿正反问" },
  买: { hz: "敢欲買", tl: "kám beh bé", sense: "意愿正反问" },
  看: { hz: "敢欲看", tl: "kám beh khuànn", sense: "意愿正反问" },
  听: { hz: "敢欲聽", tl: "kám beh thiann", sense: "意愿正反问" },
  说: { hz: "敢欲講", tl: "kám beh kóng", sense: "意愿正反问" },
  讲: { hz: "敢欲講", tl: "kám beh kóng", sense: "意愿正反问" },
  走: { hz: "敢欲行", tl: "kám beh kiânn", sense: "意愿正反问" },
  回: { hz: "敢欲轉", tl: "kám beh tńg", sense: "意愿正反问" },
  冷: { hz: "敢會寒", tl: "kám ē kuânn", sense: "性状正反问" },
  热: { hz: "敢會熱", tl: "kám ē jua̍h", sense: "性状正反问" },
  贵: { hz: "敢會貴", tl: "kám ē kuì", sense: "性状正反问" },
  远: { hz: "敢會遠", tl: "kám ē hn̄g", sense: "性状正反问" },
  近: { hz: "敢會近", tl: "kám ē kīn", sense: "性状正反问" },
  累: { hz: "敢會忝", tl: "kám ē thiám", sense: "性状正反问" },
  饿: { hz: "敢會枵", tl: "kám ē iau", sense: "性状正反问" },
  渴: { hz: "敢會喙焦", tl: "kám ē tshuì-ta", sense: "性状正反问" },
  难: { hz: "敢會僫", tl: "kám ē oh", sense: "性状正反问" },
  辣: { hz: "敢會薟", tl: "kám ē hiam", sense: "性状正反问" },
  甜: { hz: "敢會甜", tl: "kám ē tinn", sense: "性状正反问" },
  咸: { hz: "敢會鹹", tl: "kám ē kiâm", sense: "性状正反问" },
  酸: { hz: "敢會酸", tl: "kám ē sng", sense: "性状正反问" },
  苦: { hz: "敢會苦", tl: "kám ē khóo", sense: "性状正反问" },
  香: { hz: "敢會芳", tl: "kám ē phang", sense: "性状正反问" },
  快: { hz: "敢會緊", tl: "kám ē kín", sense: "性状正反问" },
  慢: { hz: "敢會慢", tl: "kám ē bān", sense: "性状正反问" },
  大: { hz: "敢會大", tl: "kám ē tuā", sense: "性状正反问" },
  小: { hz: "敢會細", tl: "kám ē sè", sense: "性状正反问" },
  高: { hz: "敢會懸", tl: "kám ē kuân", sense: "性状正反问" },
  重: { hz: "敢會重", tl: "kám ē tāng", sense: "性状正反问" },
  痛: { hz: "敢會疼", tl: "kám ē thiànn", sense: "性状正反问" },
  疼: { hz: "敢會疼", tl: "kám ē thiànn", sense: "性状正反问" },
  忙: { hz: "敢有無閒", tl: "kám ū bô-îng", sense: "状态正反问" },
  像: { hz: "敢會像", tl: "kám ē siāng", sense: "状态正反问" },
  怕: { hz: "敢會驚", tl: "kám ē kiann", sense: "状态正反问" },
  懂: { hz: "聽有無", tl: "thiann ū--bô", sense: "理解正反问" },
  行: { hz: "敢會使", tl: "kám ē-sái", sense: "许可正反问" },
  真: { hz: "敢是真的", tl: "kám sī tsin--ê", sense: "判断正反问" },
};

const COMP_ADJ_SET =
  "高|矮|大|小|长|短|远|近|快|慢|早|晚|贵|便宜|多|少|重|轻|冷|热|暖和|温暖|凉快|甜|咸|酸|苦|辣|香|臭|亮|暗|深|浅|宽|窄|厚|薄|软|硬|干|湿|新|旧|老|年轻|好|坏|漂亮|美|帅|可爱|聪明|厉害|难|简单|容易|方便|热闹|安静|干净|舒服|开心|忙|累|饿|胖|瘦|强|弱|清楚|好吃|好喝|好看|好听|好玩|重要|安全|新鲜";

const TIME_WORDS_FOR_DOU =
  "[一二两三四五六七八九十0-9]+点半?|[一二两三四五六七八九十0-9]+月|半夜|深夜|中午|晚上|傍晚|天亮|天黑|几点|什么时候|冬天|夏天|秋天|春天|年底|月底|周末";

const POSTPOSITION_LOC_NOUNS_XIA =
  "星河|星空|天空|蓝天|月光|阳光|日光|灯光|树|大树|榕树|屋檐|桥|楼|山|山脚|水|海|床|桌|桌子|椅|椅子|脚|手|情况|情形|条件|背景|环境|压力|帮助|支持|带领|指导|保护";

const POSTPOSITION_LOC_NOUNS_SHANG =
  "地|桌|桌子|椅|椅子|床|墙|门|窗|路|街|桥|楼|车|船|飞机|火车|高铁|马路|广场|海面|水面|山顶|肩|头|脸|手|身|心|网|线|课|班|纸|书|报纸|电视|手机|电脑|地图|世界|历史|事实|实际|基本|原则|理论";

export function applySemanticRewrites(
  simpText: string,
  register: ResolvedRegister,
  knownPlaceNames: Set<string>
): { rewritten: string; traces: DisambiguationTrace[] } {
  const traces: DisambiguationTrace[] = [];
  const seenTrace = new Set<string>();
  const addTrace = (t: DisambiguationTrace) => {
    const key = `${t.source}->${t.resolvedHanzi}`;
    if (!seenTrace.has(key)) {
      seenTrace.add(key);
      traces.push(t);
    }
  };

  // 古诗／文言模式不做口语改写，交由文读查字层保持唐宋雅音
  if (register === "literary") {
    return { rewritten: simpText, traces };
  }

    const segments = simpText.split(/([，。！？；,!?;\n])/);
  const processed = segments.map((seg) => {
    if (!seg || /^[，。！？；,!?;\n]+$/.test(seg)) return seg;
    let s = seg;

    // 1. 常用固定处置式 & 被动式整块语义映射
    const fixedConstructions: [RegExp, string, string, string, string][] = [
      [/把门关(上|好|掉|起来)?/g, "共門關起來", "kā mn̂g kuainn--khí-lâi", "处置式「把…关上」", "「把」转「共 kā」"],
      [/把门(打开|开开)/g, "共門拍開", "kā mn̂g phah-khui", "处置式「把…打开」", "「把」转「共 kā」"],
      [/把窗(户|子)?关(上|好|掉|起来)?/g, "共窗仔門關起來", "kā thang-á-mn̂g kuainn--khí-lâi", "处置式「把窗关上」", ""],
      [/把窗(户|子)?(打开|开开)/g, "共窗仔門拍開", "kā thang-á-mn̂g phah-khui", "处置式「把窗打开」", ""],
      [/把灯(打开|开了)/g, "共電火拍開", "kā tiān-hué phah-khui", "处置式「把灯打开」", "「灯」口语「電火」"],
      [/把灯关(上|掉|了)/g, "共電火關起來", "kā tiān-hué kuainn--khí-lâi", "处置式「把灯关掉」", ""],
      [/把饭吃(完|光|掉)再走/g, "共飯食了才轉", "kā pn̄g tsia̍h-liáu tsiah tńg", "处置式＋离开「吃完再走」", ""],
      [/把饭吃(完|光|掉)/g, "共飯食了", "kā pn̄g tsia̍h-liáu", "处置式「把饭吃完」", ""],
      [/把水喝(完|光|掉)/g, "共水啉了", "kā tsuí lim-liáu", "处置式「把水喝完」", ""],
      [/我得走了/g, "我著愛轉矣", "guá tio̍h-ài tńg--ah", "多义词「得(děi)＋走(离开)」", "离开义用「轉 tńg」"],
      [/你得走了/g, "你著愛轉矣", "lí tio̍h-ài tńg--ah", "多义词「得(děi)＋走(离开)」", ""],
      [/他得走了/g, "伊著愛轉矣", "i tio̍h-ài tńg--ah", "多义词「得(děi)＋走(离开)」", ""],
      [/我们得走了/g, "阮著愛轉矣", "gún tio̍h-ài tńg--ah", "多义词「得(děi)＋走(离开)」", ""],
      [/一朵花/g, "一蕊花", "tsi̍t luí hue", "量词配搭「一朵花」", "花朵量词用「蕊 luí」"],
      [/这杯/g, "這杯", "tsit pue", "指示代词定语「这＋量词」", "作定语读 tsit（非 tse）"],
      [/那杯/g, "彼杯", "hit pue", "指示代词定语「那＋量词」", "作定语读 hit（非 he）"],
      [/这本/g, "這本", "tsit pún", "指示代词定语「这＋量词」", ""],
      [/那本/g, "彼本", "hit pún", "指示代词定语「那＋量词」", ""],
      [/这碗/g, "這碗", "tsit uánn", "指示代词定语「这＋量词」", ""],
      [/那碗/g, "彼碗", "hit uánn", "指示代词定语「那＋量词」", ""],
      [/这家/g, "這間", "tsit king", "指示代词＋店面量词", "商店／房屋量词用「間 king」"],
      [/那家/g, "彼間", "hit king", "指示代词＋店面量词", ""],
      [/一本书/g, "一本冊", "tsi̍t pún tsheh", "常用动宾「一本书」", ""],
      [/一碗面/g, "一碗麵", "tsi̍t uánn mī", "常用动宾「一碗面」", ""],
      [/一碗饭/g, "一碗飯", "tsi̍t uánn pn̄g", "常用动宾「一碗饭」", ""],
      [/一杯茶/g, "一杯茶", "tsi̍t pue tê", "常用动宾「一杯茶」", ""],
      [/一杯水/g, "一杯水", "tsi̍t pue tsuí", "常用动宾「一杯水」", ""],
      [/我先走/g, "我先來轉", "guá sing lâi tńg", "离开义「我先走」", "地道告别不说「先去」"],
      [/别走/g, "莫走", "mài tsáu", "离开义「别走」", "挽留用「莫走／莫離開」"],
      [/把茶喝(完|光)/g, "共茶啉了", "kā tê lim-liáu", "处置式「把茶喝完」", ""],
      [/把话说清楚/g, "共話講清楚", "kā uē kóng tshing-tshó", "处置式「把话说清楚」", ""],
      [/把书带走/g, "共冊紮走", "kā tsheh tsah-tsáu", "处置式「把书带走」", ""],
      [/把东西收(好|起来)/g, "共物件收好勢", "kā mi̍h-kiānn siu hó-sè", "处置式「把东西收好」", ""],
      [/被雨淋湿(了)?/g, "去予雨沃澹矣", "khì hōo hōo ak-tâm--ah", "被动式「被雨淋湿」", "「被」转「去予 khì hōo」"],
      [/抽(一[根支])?烟/g, "食薰", "tsia̍h-hun", "动词语义配搭「抽烟」", "闽南语说「食薰」而非抽"],
      [/吃一?惊/g, "著驚", "tio̍h-kiann", "多义动词「吃惊」", "表受惊，非进食"],
      [/吃亏/g, "食虧", "tsia̍h-khui", "固定词义「吃亏」", ""],
      [/打(个)?(车|的|滴|出租车|计程车)/g, "坐計程車", "tsē kè-thîng-tshia", "多义动词「打车」", "非拍打义，转「坐」"],
      [/打(着)?伞|撑伞/g, "夯雨傘", "gia̍h hōo-suànn", "多义动词「打伞」", "闽南语举伞用「夯 gia̍h」"],
      [/打字/g, "拍字", "phah-jī", "多义动词「打字」", "「打」→「拍 phah」"],
      [/打球/g, "拍球", "phah-kiû", "多义动词「打球」", ""],
      [/打扫/g, "拚掃", "piànn-sàu", "固有词「打扫」", ""],
      [/打折/g, "拍折", "phah-tsiat", "多义动词「打折」", ""],
      [/打开/g, "拍開", "phah-khui", "多义动词「打开」", ""],
      [/戴(着)?眼镜/g, "掛目鏡", "kuà ba̍k-kiànn", "穿戴动词搭配", "眼镜／口罩用「掛 kuà」"],
      [/戴(着)?口罩/g, "掛喙罨", "kuà tshuì-am", "穿戴动词搭配", "口罩推荐字「喙罨」"],
      [/戴(着)?手表/g, "掛手錶", "kuà tshiú-pió", "穿戴动词搭配", ""],
      [/戴(着)?帽子/g, "戴帽仔", "tì bō-á", "穿戴动词搭配", "帽子用「戴 tì」"],
      [/长大(了)?/g, "大漢矣", "tuā-hàn--ah", "多义字「长(zhǎng)」", "成长义，非长短「長 tn̂g」"],
      [/长高(了)?/g, "大漢較懸矣", "tuā-hàn khah kuân--ah", "多义字「长高」", ""],
      [/长得一模一样/g, "生做一模一樣", "senn-tsò it-bôo-it-iūnn", "多义字「长得」", "外貌义用「生做 senn-tsò」"],
      [/长得像/g, "生做像", "senn-tsò siāng", "多义字「长得」", "外貌义用「生做 senn-tsò」"],
      [/长得(很|真|好|特别|非常)/g, "生做真", "senn-tsò tsin", "多义字「长得」", "外貌义用「生做 senn-tsò」"],
      [/这样行吗|这样可以吗/g, "按呢敢會使", "án-ne kám ē-sái", "多义字「行(xíng)」", "许可义→「會使 ē-sái」"],
      [/这也行/g, "按呢嘛會使", "án-ne mā ē-sái", "多义字「行(xíng)」", "许可义→「會使 ē-sái」"],
      [/说得对|讲得对/g, "講甲著", "kóng kah tio̍h", "多义字「对」+ 补语", "正确义→「著 tio̍h」"],
      [/猜对了/g, "臆著矣", "ioh tio̍h--ah", "多义字「对」", "猜→「臆 ioh」，对→「著」"],
      [/你对了|你说对了/g, "你講著矣", "lí kóng tio̍h--ah", "多义字「对」", "正确义→「著 tio̍h」"],
      [/对不对/g, "著無", "tio̍h--bô", "多义字「对」", "正确义→「著 tio̍h」"],
      [/不对/g, "毋著", "m̄-tio̍h", "多义字「对」", "正确义→「毋著」"],
    ];

    for (const [re, hz, tl, rule, contrast] of fixedConstructions) {
      s = replaceOutsideSlots(s, re, (match) => {
        // 「长大」不带「了」时去掉「矣」
        if (match === "长大") {
          addTrace({ source: match, resolvedHanzi: "大漢", resolvedTailo: "tuā-hàn", rule, contrast });
          return slot("大漢", "tuā-hàn", rule);
        }
        if (match === "被雨淋湿") {
          addTrace({ source: match, resolvedHanzi: "去予雨沃澹", resolvedTailo: "khì hōo hōo ak-tâm", rule, contrast });
          return slot("去予雨沃澹", "khì hōo hōo ak-tâm", rule);
        }
        addTrace({ source: match, resolvedHanzi: hz, resolvedTailo: tl, rule, contrast });
        return slot(hz, tl, rule);
      });
    }

    // 2. 多义字「对」作为介词对象（对我/你/他/身体/大家/健康/孩子/工作/…来说）→ 對 (tuì)，绝不误译为「著 tio̍h」
    s = replaceOutsideSlots(
      s,
      /对(我|你|您|他|她|它|我们|你们|他们|咱们|大家|身体|健康|孩子|小孩|老人|朋友|家人|工作|学习|生活|自己|别人|这个|那个|这里|那里|[\u4e00-\u9fff]{1,3}来说)/g,
      (_, target) => {
        addTrace({
          source: `对${target}`,
          resolvedHanzi: `對`,
          resolvedTailo: "tuì",
          rule: "多义词消歧「对」→ 对象介词",
          contrast: "非正确义「著 tio̍h」",
        });
        return `${slot("對", "tuì", "介词")}${target}`;
      }
    );

    // 3. 多义字「还」：归还义 (hîng) vs 持续／仍然义 (猶/猶閣/猶未)
    s = replaceOutsideSlots(
      s,
      /还(钱|书|债|账|款|清|完|了钱|了书|给我|给你|给他|给她|回去了?|回来|回去)/g,
      (_, obj) => {
        const cleanObj = obj.replace(/^了/, "");
        addTrace({
          source: `还${obj}`,
          resolvedHanzi: `還${cleanObj === "钱" ? "錢" : cleanObj === "书" ? "冊" : ""}`,
          resolvedTailo: "hîng",
          rule: "多义词消歧「还(huán)」→ 归还",
          contrast: "区别于「还在／还没 → 猶／猶未」",
        });
        return `${slot("還", "hîng", "归还")}${cleanObj}`;
      }
    );
    s = replaceOutsideSlots(s, /还在/g, () => {
      addTrace({
        source: "还在",
        resolvedHanzi: "猶咧",
        resolvedTailo: "iáu-teh",
        rule: "体貌消歧「还在」→ 持续进行",
        contrast: "区别于归还义「還 hîng」",
      });
      return slot("猶咧", "iáu-teh", "持续");
    });

    // 4. 多义字「花」：花费金钱／时间 (開 khai) vs 花卉 (花 hue)
    s = replaceOutsideSlots(
      s,
      /花(了|掉|费|光)?(?=[0-9一二两三四五六七八九十百千万几多少半整]|钱|时间|功夫|精力|心思|大力气|元|块|毛|分|天|小时|分钟|个月|年)/g,
      (match) => {
        addTrace({
          source: `${match}…`,
          resolvedHanzi: "開",
          resolvedTailo: "khai",
          rule: "多义词消歧「花」→ 花费／消耗",
          contrast: "非名词花卉「花 hue」",
        });
        return slot("開", "khai", "花费");
      }
    );

    // 5. 多义字「快」：将然体「快(要) + V/A + 了」→「咧欲…矣 teh-beh …--ah」
    s = replaceOutsideSlots(
      s,
      /快要([\u4e00-\u9fff]{1,5})了/g,
      (match, inner) => {
        addTrace({
          source: match,
          resolvedHanzi: `咧欲…矣`,
          resolvedTailo: "teh-beh …--ah",
          rule: "体貌消歧「快要…了」→ 将然体",
          contrast: "非速度形容词「緊 kín」",
        });
        return `${slot("咧欲", "teh-beh", "将然体")}${inner}${slot("矣", "--ah", "句尾助词")}`;
      }
    );
    s = replaceOutsideSlots(
      s,
      /(?<![很真太好多飞加尽赶较])快(下雨|天亮|天黑|到|来|走|回|开|关|开始|结束|完了|好了|迟到|没电|死|哭|睡着|出发|下班|放学|过年|冬天|夏天|十点|十二点)了/g,
      (match, inner) => {
        const trimmedInner = inner.replace(/了$/, "");
        addTrace({
          source: match,
          resolvedHanzi: `咧欲…矣`,
          resolvedTailo: "teh-beh …--ah",
          rule: "体貌消歧「快…了」→ 将然体",
          contrast: "非速度「緊 kín」",
        });
        return `${slot("咧欲", "teh-beh", "将然体")}${trimmedInner}${slot("矣", "--ah", "句尾助词")}`;
      }
    );

    // 6. 多义字「在」：在 + 动作动词 → 进行体「咧 teh」（区分于处所介词「佇 tī」）
    const zaiVerbRe = new RegExp(`(?<![现正存实自内外所])在(${ACTION_VERBS_AFTER_ZAI})`, "g");
    s = replaceOutsideSlots(s, zaiVerbRe, (match, verb) => {
      addTrace({
        source: match,
        resolvedHanzi: `咧`,
        resolvedTailo: "teh",
        rule: "体貌消歧「在＋动词」→ 正在进行",
        contrast: "区别于处所「在家 → 佇 tī」",
      });
      return `${slot("咧", "teh", "进行体")}${verb}`;
    });

    // 7. 多义字「会」：习得技能 → 會曉 (ē-hiáu) / 袂曉 (bē-hiáu)
    const buHuiSkillRe = new RegExp(`不会(${SKILL_VERBS_AFTER_HUI})`, "g");
    s = replaceOutsideSlots(s, buHuiSkillRe, (match, verb) => {
      addTrace({
        source: match,
        resolvedHanzi: "袂曉",
        resolvedTailo: "bē-hiáu",
        rule: "情态消歧「不会＋技能」→ 不懂得",
        contrast: "区别于推测「不会下雨 → 袂 bē」",
      });
      return `${slot("袂曉", "bē-hiáu", "技能否定")}${verb}`;
    });
    const huiSkillRe = new RegExp(`(?<![敢不])会(${SKILL_VERBS_AFTER_HUI})`, "g");
    s = replaceOutsideSlots(s, huiSkillRe, (match, verb) => {
      addTrace({
        source: match,
        resolvedHanzi: "會曉",
        resolvedTailo: "ē-hiáu",
        rule: "情态消歧「会＋技能」→ 懂得会做",
        contrast: "区别于推测「明天会下雨 → 會 ē」",
      });
      return `${slot("會曉", "ē-hiáu", "技能情态")}${verb}`;
    });

    // 8. 多义字「想」：想 + 动作动词 → 想欲 (siūnn-beh)
    const wantRe = new RegExp(`(?<![梦理思回感])想(${WANT_VERBS_AFTER_XIANG})`, "g");
    s = replaceOutsideSlots(s, wantRe, (match, verb) => {
      addTrace({
        source: match,
        resolvedHanzi: "想欲",
        resolvedTailo: "siūnn-beh",
        rule: "多义词消歧「想＋动词」→ 想要",
        contrast: "区别于「想妈妈 → 思念 su-liām」",
      });
      return `${slot("想欲", "siūnn-beh", "意愿助动")}${verb}`;
    });

    // 9. 多义字「老」：老是 / 老 + 动词 → 定定 (tiānn-tiānn)
    s = replaceOutsideSlots(s, /老是/g, () => {
      addTrace({
        source: "老是",
        resolvedHanzi: "定定",
        resolvedTailo: "tiānn-tiānn",
        rule: "多义词消歧「老是」→ 经常总是",
        contrast: "非年老义「老 lāu」",
      });
      return slot("定定", "tiānn-tiānn", "频度副词");
    });
    s = replaceOutsideSlots(
      s,
      /(?<![长养变年古])老(忘|迟到|下雨|堵车|生气|抱怨|说|讲|吃|喝|问|出错)/g,
      (match, v) => {
        addTrace({
          source: match,
          resolvedHanzi: "定定",
          resolvedTailo: "tiānn-tiānn",
          rule: "多义词消歧「老＋动词」→ 总是",
          contrast: "非年老义「老 lāu」",
        });
        return `${slot("定定", "tiānn-tiānn", "频度副词")}${v}`;
      }
    );

    // 10. 多义字「重(chóng)」：重＋动词 → 重 (tîng)，区别于重量「重 tāng」
    s = replaceOutsideSlots(
      s,
      /(?<![严尊慎贵体轻沉])重(做|来|写|讲|说|买|看|听|读|念|算|唱|走|拍|考|装|启|建|组|排|打|问)/g,
      (match, v) => {
        addTrace({
          source: match,
          resolvedHanzi: "重",
          resolvedTailo: "tîng",
          rule: "多音字消歧「重(chóng)」→ 再次",
          contrast: "区别于重量「重(zhòng) tāng」",
        });
        return `${slot("重", "tîng", "副词")}${v}`;
      }
    );

    // 11. 多义字「都」：都 + 时间词 + 了 → 已經 (í-king)
    const douTimeRe = new RegExp(`都(${TIME_WORDS_FOR_DOU})(了)?`, "g");
    s = replaceOutsideSlots(s, douTimeRe, (match, timePart, le) => {
      addTrace({
        source: match,
        resolvedHanzi: "已經",
        resolvedTailo: "í-king",
        rule: "多义词消歧「都＋时间」→ 已经",
        contrast: "区别于全称「都来了 → 攏 lóng」",
      });
      return `${slot("已經", "í-king", "时间副词")}${timePart}${le ?? ""}`;
    });

    // 12. 焦距副词「一点都不 / 一点也不」→ 攏袂 / 攏無
    s = replaceOutsideSlots(s, /一点[儿]?(都|也)不/g, (match) => {
      addTrace({
        source: match,
        resolvedHanzi: "攏袂",
        resolvedTailo: "lóng bē",
        rule: "否定强调句「一点也不」",
        contrast: "闽南语用「攏袂」更自然顺口",
      });
      return slot("攏袂", "lóng bē", "否定强调");
    });
    s = replaceOutsideSlots(s, /一点[儿]?(都|也)没(有)?/g, (match) => {
      addTrace({
        source: match,
        resolvedHanzi: "攏無",
        resolvedTailo: "lóng bô",
        rule: "否定强调句「一点都没」",
        contrast: "",
      });
      return slot("攏無", "lóng bô", "否定强调");
    });
    s = replaceOutsideSlots(s, /有点[儿]?(?![赞名头绪])/g, (match) => {
      addTrace({
        source: match,
        resolvedHanzi: "小可",
        resolvedTailo: "sió-khuá",
        rule: "程度副词「有点(儿)」",
        contrast: "口语用「小可 sió-khuá」",
      });
      return slot("小可", "sió-khuá", "程度副词");
    });

    // 13. 比较句「比 + B（含已锁定槽位如 彼杯）+ Adj」自动补入闽南语必带的「較 khah」
    const compRe = new RegExp(
      `比((?:⟪T:[^⟫]+⟫|[\\u4e00-\\u9fff]){1,3}?)(${COMP_ADJ_SET})(?![了]?较|较)`,
      "g"
    );
    s = s.replace(compRe, (match, targetB: string, adj: string) => {
      const cleanB = targetB.replace(/⟪T:([^|⟫]+)\|[^⟫]*⟫/g, "$1");
      if (cleanB.includes("较") || cleanB.includes("更") || cleanB.includes("赛") || cleanB.includes("如") || cleanB.includes("例")) {
        return match;
      }
      addTrace({
        source: `比${cleanB}${adj}`,
        resolvedHanzi: `比…較`,
        resolvedTailo: "pí … khah",
        rule: "比较句句法补全",
        contrast: "闽南语比较句形容词前习惯加「較 khah」",
      });
      return `比${targetB}${slot("較", "khah", "比较标记")}${adj}`;
    });

    // 14. 正反问句「X 不 X」（避开「要不要/是不是/会不会/有没有/好不好/对不对/能不能/可不可以/差不多」）
    s = replaceOutsideSlots(
      s,
      /([\u4e00-\u9fff])不\1/g,
      (match, ch) => {
        const mapped = AB_A_POLAR_MAP[ch];
        if (!mapped) return match;
        addTrace({
          source: match,
          resolvedHanzi: mapped.hz,
          resolvedTailo: mapped.tl,
          rule: `正反问句「${match}」`,
          contrast: `改用闽南语前置疑问词「敢 kám」`,
        });
        return slot(mapped.hz, mapped.tl, mapped.sense);
      }
    );

    // 15. 多义字「得」：情态义务「主语 + 得(děi) + 动词」→ 著愛 (tio̍h-ài)
    s = replaceOutsideSlots(
      s,
      /(我|你|您|他|她|我们|你们|他们|咱们|大家|今天|明天|现在|等一下|还是)得(去|来|走|回|吃|喝|买|做|学|看|问|说|讲|带|穿|多|早|赶紧|先|注意|休息|上班|起床|排队)/g,
      (_, subj, verb) => {
        addTrace({
          source: `${subj}得${verb}`,
          resolvedHanzi: "著愛",
          resolvedTailo: "tio̍h-ài",
          rule: "多音字消歧「得(děi)」→ 必须",
          contrast: "区别于程度补语「跑得快 → 甲 kah」",
        });
        return `${subj}${slot("著愛", "tio̍h-ài", "义务情态")}${verb}`;
      }
    );
    // 程度补语「V/A + 得 + 程度/状态」→ 甲 (kah)
    s = replaceOutsideSlots(
      s,
      /([\u4e00-\u9fff])得(很|真|非常|特别|太|好|满|快|慢|早|晚|大|小|高|低|远|近|多|少|清楚|开心|高兴|漂亮|好听|好看|好吃|舒服|厉害|干净|整齐|辛苦|累|痛)/g,
      (fullMatch, head, comp) => {
        if (head === "觉" || head === "记" || head === "懂" || head === "舍" || head === "值" || head === "难" || head === "懒") {
          return fullMatch;
        }
        addTrace({
          source: `${head}得${comp}`,
          resolvedHanzi: "甲",
          resolvedTailo: "kah",
          rule: "结构助词「得」→ 程度补语标记",
          contrast: "如「跑得很快 → 走甲真緊」",
        });
        return `${head}${slot("甲", "kah", "程度补语")}${comp}`;
      }
    );


    // 16. 方位后置词「…下」「…上」防误译为动词「落 lo̍h / 上 tsiūnn」
    const locXiaRe = new RegExp(`(${POSTPOSITION_LOC_NOUNS_XIA})下`, "g");
    s = replaceOutsideSlots(s, locXiaRe, (match, noun) => {
      const colloquialFoot = /^(树|大树|榕树|桥|山|楼|桌|桌子|床|屋檐)$/.test(noun);
      const hz = colloquialFoot ? "腳" : "下";
      const tl = colloquialFoot ? "kha" : "ē";
      addTrace({
        source: match,
        resolvedHanzi: `${hz}`,
        resolvedTailo: tl,
        rule: "词性消歧「…下」→ 方位词",
        contrast: "非动词「下雨／下来 → 落 lo̍h」",
      });
      return `${noun}${slot(hz, tl, "方位词")}`;
    });
    const locShangRe = new RegExp(`(${POSTPOSITION_LOC_NOUNS_SHANG})上(?![班课学网海市车船飞机来去])`, "g");
    s = replaceOutsideSlots(s, locShangRe, (match, noun) => {
      if (noun === "地") {
        addTrace({
          source: "地上",
          resolvedHanzi: "塗腳",
          resolvedTailo: "thôo-kha",
          rule: "方位词汇「地上」",
          contrast: "非动词「上 tsiūnn」",
        });
        return slot("塗腳", "thôo-kha", "方位词");
      }
      const isSurface = /^(桌|桌子|椅|椅子|床|头|肩|山顶|楼|桥)$/.test(noun);
      const isAbstract = /^(事实|实际|基本|原则|理论|历史|世界)$/.test(noun);
      const hz = isSurface ? "頂" : isAbstract ? "上" : "裡";
      const tl = isSurface ? "tíng" : isAbstract ? "siōng" : "ni̍h";
      addTrace({
        source: match,
        resolvedHanzi: hz,
        resolvedTailo: tl,
        rule: "词性消歧「…上」→ 方位词",
        contrast: "非动词「上去 → 上 tsiūnn」",
      });
      return `${noun}${slot(hz, tl, "方位词")}`;
    });

    // 17. 「连 + X + 都」焦点句
    s = replaceOutsideSlots(
      s,
      /连([\u4e00-\u9fff]{1,4})都/g,
      (match, mid) => {
        addTrace({
          source: match,
          resolvedHanzi: `連…攏`,
          resolvedTailo: "liân … lóng",
          rule: "焦点构式「连…都…」",
          contrast: "",
        });
        return `${slot("連", "liân", "焦点词")}${mid}${slot("攏", "lóng", "全称副词")}`;
      }
    );

    // 18. 句中完成体「V + 了 + 数量／宾语（含已锁定槽位）」省略多余「矣」（仅句末保留变化态「矣 --ah」）
    s = s.replace(
      /(买|卖|吃|喝|看|读|写|听|唱|拍|拿|带|送|寄|找|学|做|煮|泡|洗|等|住|坐|走|跑|睡|玩|开|关|换|借|用|讲|说|问|点|订|收|给|留|遇见|遇到|看到|看见|听到|听见|找到|买到)了(?=⟪T:|[一二两三四五六七八九十百千万几很真好多新旧大小这那0-9饭茶水酒菜面书电影歌课话照片钱东西礼物时间])(?!$)/g,
      (_, verb) => {
        addTrace({
          source: `${verb}了…`,
          resolvedHanzi: `${verb}（省「矣」）`,
          resolvedTailo: "—",
          rule: "体貌润色：句中「V了＋宾语」",
          contrast: "闽南语不在动词后直接加「矣」，如「買一本冊」",
        });
        return verb;
      }
    );

    // 19. 人称与格 & 语序调整
    if (/我们一起/.test(s)) {
      s = replaceOutsideSlots(s, /我们一起/g, () => "咱们一起");
      addTrace({
        source: "我们一起",
        resolvedHanzi: "咱做伙",
        resolvedTailo: "lán tsò-hué",
        rule: "包容式第一人称",
        contrast: "邀请对方同行用「咱 lán」，排除对方用「阮 gún」",
      });
    }
    s = replaceOutsideSlots(s, /给([\u4e00-\u9fff]{1,3})打电话/g, (match, target) => {
      addTrace({
        source: match,
        resolvedHanzi: `敲電話予${target}`,
        resolvedTailo: "khà tiān-uē hōo …",
        rule: "与格语序重组",
        contrast: "闽南语受益对象「予 hōo」置于动词之后",
      });
      return `打电话给${target}`;
    });
    s = replaceOutsideSlots(
      s,
      /给(我|你|您|他|她|我们|你们|他们|妈妈|爸爸|朋友|老师|老板)(买|倒|拿|泡|煮|炒|洗|找|带|留|看|讲|说)/g,
      (_, who, verb) => {
        addTrace({
          source: `给${who}${verb}`,
          resolvedHanzi: `共…`,
          resolvedTailo: "kā …",
          rule: "受益介词「给→共」",
          contrast: "帮某人做某事用「共 kā」而非「予 hōo」",
        });
        return `${slot("共", "kā", "介词")}${who}${verb}`;
      }
    );
    s = replaceOutsideSlots(
      s,
      /告诉(爸爸|妈妈|爷爷|奶奶|哥哥|姐姐|弟弟|妹妹|朋友|老师|老板|家人|同学|同事)/g,
      (match, target) => {
        addTrace({
          source: match,
          resolvedHanzi: "共…講",
          resolvedTailo: "kā … kóng",
          rule: "宾语前置语序",
          contrast: "「告诉某人」→「共某人講」",
        });
        return `${slot("共", "kā", "介词")}${target}${slot("講", "kóng", "动词")}`;
      }
    );

    // 20. 疑问句「可以…吗 / 能…吗」
    s = replaceOutsideSlots(s, /可以([^，。！？?!]{1,14})吗/g, (match, body) => {
      addTrace({
        source: match,
        resolvedHanzi: "敢會使…",
        resolvedTailo: "kám ē-sái …",
        rule: "疑问句前置「敢 kám」",
        contrast: "去掉冗余句尾「嗎」",
      });
      return `可不可以${body}`;
    });

    // 21. 趋向补语「V 完了 → V 好矣」 & 「回 + 地名/处所 → 回去 + 处所」
    s = replaceOutsideSlots(s, /([\u4e00-\u9fff])完了/g, (_, v) => `${v}好了`);
    s = replaceOutsideSlots(s, /回([\u4e00-\u9fff]{2,4})/g, (match, place) => {
      if (/^(去|来|答|忆|到|头|消息|讯息|复|顾|想|避|收|报)/.test(place)) return match;
      if (
        knownPlaceNames.has(place) ||
        knownPlaceNames.has(place.slice(0, 3)) ||
        knownPlaceNames.has(place.slice(0, 2)) ||
        /^(宿舍|家门|家乡|故乡|酒店|宾馆|旅馆|饭店|民宿|学校|公司|房间|村里|老宅)/.test(place)
      ) {
        addTrace({
          source: match,
          resolvedHanzi: "轉去…",
          resolvedTailo: "tńg-khì …",
          rule: "趋向动词补全",
          contrast: "「回＋处所」→「轉去」",
        });
        return `回去${place}`;
      }
      return match;
    });

    // 22. 已有前置疑问词时剔除多余句尾「吗 / 呢」（保留「吃饱了吗／听得懂吗／听懂了吗」等完整套语）
    if (
      /(有没有|是不是|会不会|要不要|可不可以|怎么|什么|哪里|哪儿|多少|几点|几岁|几个|谁|好不好|对不对|敢欲|敢會|敢有)/.test(
        s
      ) &&
      !/(吃饱了吗|听得懂吗|听懂了吗|听明白了吗)$/.test(s)
    ) {
      s = replaceOutsideSlots(s, /([吗呢])$/g, () => "");
    }

    // 23. 程度副词口语化「好 + 单音形容词」→「真 + 形容词」
    s = replaceOutsideSlots(
      s,
      /(^|[^不没无最太很美良友完刚])好([大小美远近快慢难多少高深清软硬重轻晚早新旧长短胖瘦])(?![不见看看吃喝玩听笑])/g,
      (_, lead, adj) => `${lead}真${adj}`
    );

    return s;
  });

  return { rewritten: processed.join(""), traces: traces.slice(0, 8) };
}

/* ============================================================================
 * 3. 华语干扰／国语腔实时检测（灵感源自 AlanCh29/language-confussion）
 * ========================================================================== */

const MANDARIN_LEAK_HINTS: [string, string][] = [
  ["沒有", "無 (bô)"],
  ["什麼", "啥物 (siánn-mih)"],
  ["怎麼", "按怎 (án-tsuánn)"],
  ["東西", "物件 (mi̍h-kiānn)"],
  ["事情", "代誌 (tāi-tsì)"],
  ["我們", "阮 / 咱 (gún / lán)"],
  ["你們", "恁 (lín)"],
  ["他們", "𪜶 (in)"],
  ["知道", "知影 (tsai-iánn)"],
  ["漂亮", "媠 (suí)"],
  ["便宜", "俗 (sio̍k)"],
  ["喜歡", "佮意 (kah-ì)"],
  ["孩子", "囡仔 (gín-á)"],
  ["時候", "時陣 (sî-tsūn)"],
  ["這裡", "遮 (tsia)"],
  ["那裡", "遐 (hia)"],
  ["哪裡", "佗位 (tó-uī)"],
  ["現在", "這馬 (tsit-má)"],
  ["今天", "今仔日 (kin-á-ji̍t)"],
  ["明天", "明仔載 (bîn-á-tsài)"],
  ["昨天", "昨昏 (tsa-hng)"],
  ["但是", "毋過 (m̄-koh)"],
  ["如果", "若是 (nā-sī)"],
  ["不要", "莫 / 無愛 (mài / bô-ài)"],
  ["幫忙", "鬥相共 (tàu-sann-kāng)"],
  ["回家", "轉去厝 (tńg-khì tshù)"],
  ["吃飯", "食飯 (tsia̍h-pn̄g)"],
  ["喝茶", "啉茶 (lim-tê)"],
  ["說話", "講話 (kóng-uē)"],
  ["謝謝", "多謝 / 感謝"],
];

export interface PurityReport {
  level: "idiomatic" | "literary" | "mixed";
  label: string;
  leaks: { word: string; suggest: string }[];
}

export function detectMandarinInterference(
  outputHanzi: string,
  register: ResolvedRegister,
  placeHanziList: string[]
): PurityReport {
  if (register === "literary") {
    return { level: "literary", label: "诗文文读层", leaks: [] };
  }
  let stripped = outputHanzi;
  for (const p of placeHanziList) {
    if (p) stripped = stripped.split(p).join(" ");
  }
  const leaks: { word: string; suggest: string }[] = [];
  for (const [bad, suggest] of MANDARIN_LEAK_HINTS) {
    if (stripped.includes(bad)) {
      leaks.push({ word: bad, suggest });
      if (leaks.length >= 4) break;
    }
  }
  if (leaks.length === 0) {
    return { level: "idiomatic", label: "地道台闽用字", leaks: [] };
  }
  return { level: "mixed", label: `可再口语化 (${leaks.length})`, leaks };
}

/* ============================================================================
 * 4. 9,457 句台湾教育部官方平行例句检索（翻译记忆库 + Few-Shot RAG）
 * ========================================================================== */

export interface ParallelSentenceMatch {
  zh: string;
  taigi: string;
  tailo: string;
  score: number;
}

type RawParallelTuple = [string, string, string];

let parallelRows: RawParallelTuple[] | null = null;
let bigramIndex: Map<string, number[]> | null = null;
let parallelPromise: Promise<RawParallelTuple[] | null> | null = null;
const parallelListeners = new Set<() => void>();

function extractBigrams(text: string): string[] {
  const clean = text.replace(/[^\u4e00-\u9fff]/g, "");
  if (clean.length === 0) return [];
  if (clean.length === 1) return [clean];
  const grams = new Set<string>();
  for (let i = 0; i < clean.length - 1; i++) {
    grams.add(clean.slice(i, i + 2));
  }
  return Array.from(grams);
}

function buildParallelIndex(rows: RawParallelTuple[]) {
  const index = new Map<string, number[]>();
  for (let i = 0; i < rows.length; i++) {
    const grams = extractBigrams(rows[i][0]);
    for (const g of grams) {
      let arr = index.get(g);
      if (!arr) {
        arr = [];
        index.set(g, arr);
      }
      if (arr.length < 320) {
        arr.push(i);
      }
    }
  }
  parallelRows = rows;
  bigramIndex = index;
}

export function getParallelCount(): number {
  return parallelRows?.length ?? 9457;
}

export function isParallelReady(): boolean {
  return parallelRows !== null;
}

export function subscribeParallelReady(fn: () => void): () => void {
  parallelListeners.add(fn);
  return () => {
    parallelListeners.delete(fn);
  };
}

export function ensureParallelLoaded(): Promise<RawParallelTuple[] | null> {
  if (parallelRows) return Promise.resolve(parallelRows);
  if (parallelPromise) return parallelPromise;
  if (typeof window === "undefined" || typeof fetch === "undefined") {
    return Promise.resolve(null);
  }
  parallelPromise = fetch("./data/moe-parallel.json")
    .then(async (res) => {
      if (!res.ok) return null;
      const json = (await res.json()) as { s?: RawParallelTuple[] };
      if (!Array.isArray(json.s)) return null;
      buildParallelIndex(json.s);
      parallelListeners.forEach((fn) => fn());
      return parallelRows;
    })
    .catch(() => null);
  return parallelPromise;
}

/** 检索与当前普通话输入语义／字面最接近的官方台湾教育部平行例句（Top-K） */
export function searchParallelExamples(
  simpQuery: string,
  topK = 4
): ParallelSentenceMatch[] {
  if (!parallelRows || !bigramIndex) return [];
  const qClean = simpQuery.replace(/[^\u4e00-\u9fff]/g, "");
  if (qClean.length < 2) return [];

  const qBigrams = extractBigrams(qClean);
  const candidateHits = new Map<number, number>();
  const qChars = new Set(Array.from(qClean));

  for (const g of qBigrams) {
    const list = bigramIndex.get(g);
    if (!list) continue;
    // 罕见 2-gram 权重更高（简易 IDF）
    const idf = 1 / Math.log2(list.length + 2);
    for (const rowIdx of list) {
      candidateHits.set(rowIdx, (candidateHits.get(rowIdx) ?? 0) + idf);
    }
  }

  const scored: ParallelSentenceMatch[] = [];
  for (const [idx, weightedOverlap] of candidateHits.entries()) {
    const [zh, taigi, tailo] = parallelRows[idx];
    const rClean = zh.replace(/[^\u4e00-\u9fff]/g, "");
    if (!rClean) continue;

    if (rClean === qClean) {
      scored.push({ zh, taigi, tailo, score: 1 });
      continue;
    }

    const rBigrams = extractBigrams(rClean);
    let exactBigram = 0;
    const qBgSet = new Set(qBigrams);
    for (const rb of rBigrams) {
      if (qBgSet.has(rb)) exactBigram += 1;
    }
    const diceBg = (2 * exactBigram) / (qBigrams.length + rBigrams.length);

    let charMatch = 0;
    for (const ch of new Set(Array.from(rClean))) {
      if (qChars.has(ch)) charMatch += 1;
    }
    const diceCh = (2 * charMatch) / (qChars.size + rClean.length);

    const score = Math.min(0.99, diceBg * 0.68 + diceCh * 0.22 + Math.min(0.18, weightedOverlap * 0.08));
    if (score >= 0.2) {
      scored.push({ zh, taigi, tailo, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK);
}