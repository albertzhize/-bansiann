/* ============================================================================
 * 英语 → 简体中文（桥接层）→ 闽南话翻译引擎
 * 三层策略保证任意英文句子／段落均可顺畅桥接至简体普通话，再无缝衔接本站
 * 语境语义消歧、161 处台闽地名保护、全量 11,762 字／5.3 万复合词与纯闽南朗读：
 * 1. 内置常用句与台闽风物双语精选表（离线零延迟、最贴近闽南语语感）
 * 2. 在线公共 CORS 端点自动联级（Google Translate gtx → MyMemory 公开接口）
 *    并内置分句切片、内存缓存与台闽专名术语规范化
 * 3. 离线基础词表兜底（完全断网时仍能输出可手动微调的中文桥接提示）
 * ========================================================================== */

export type EnglishBridgeSource =
  | "curated"
  | "google"
  | "mymemory"
  | "offline-gloss"
  | "manual"
  | "ai"
  | "empty";

export interface EnglishBridgeResult {
  english: string;
  chinese: string;
  source: EnglishBridgeSource;
  sourceLabel: string;
  notice?: string;
}

export interface EnglishSampleItem {
  label: string;
  en: string;
  zh: string;
}

export const ENGLISH_SAMPLE_SENTENCES: EnglishSampleItem[] = [
  {
    label: "Paragraph: Quanzhou & Xiamen",
    en: "This weekend we plan to visit Fujian. On the first day, we will eat hot mianxianhu on Quanzhou West Street and listen to Nanyin music. On the second day, we will take the high-speed rail to Xiamen, watch the sunset at Shapowei, and drink oolong tea. On the third day, we will take a ferry to Kinmen to buy gifts for our family.",
    zh: "这个周末我们打算去福建玩。第一天先去泉州西街吃热腾腾的面线糊，顺便听南音。第二天坐高铁到厦门，傍晚在沙坡尾看夕阳喝乌龙茶。第三天从厦门坐船去金门，买礼物送给家人。",
  },
  {
    label: "Greeting",
    en: "Hello! Have you eaten yet? Long time no see!",
    zh: "你好！你吃饱了吗？好久不见！",
  },
  {
    label: "Order Food",
    en: "Excuse me, I would like one cup of bubble tea with less ice and half sugar, and one oyster omelet. How much is it?",
    zh: "不好意思，我要一杯珍珠奶茶，少冰半糖，还有一份海蛎煎。多少钱？",
  },
  {
    label: "Directions",
    en: "Excuse me, how do I get to the train station? I want to go back to my hotel.",
    zh: "不好意思，请问火车站怎么走？我要回酒店。",
  },
  {
    label: "Weather",
    en: "It is about to rain! Bring an umbrella. Today is colder than yesterday.",
    zh: "快下雨了！带雨伞。今天比昨天冷。",
  },
  {
    label: "Taiwan Heritage",
    en: "I love drinking oolong tea in Dadaocheng and visiting Bangka and Lukang.",
    zh: "我很喜欢在大稻埕喝乌龙茶，去艋舺和鹿港玩。",
  },
];

/** 高频完整英文句／问候语离线精准直译（直出最地道、最利转译闽南语的中文表达） */
const CURATED_EN_TO_ZH: [string, string][] = [
  ...ENGLISH_SAMPLE_SENTENCES.map((s): [string, string] => [s.en, s.zh]),
  ["hello", "你好"],
  ["hi", "你好"],
  ["good morning", "早上好"],
  ["good afternoon", "午安"],
  ["good evening", "晚上好"],
  ["good night", "晚安"],
  ["goodbye", "再见"],
  ["bye", "再见"],
  ["see you tomorrow", "明天见"],
  ["see you later", "晚点聊"],
  ["take care", "路上小心"],
  ["have a safe trip", "一路顺风"],
  ["how are you", "你好吗？"],
  ["how have you been", "最近怎么样？"],
  ["have you eaten", "吃饱了吗？"],
  ["have you eaten yet", "吃饱了吗？"],
  ["i am full", "吃饱了"],
  ["i am hungry", "肚子好饿"],
  ["i am thirsty", "好渴"],
  ["i am tired", "好累"],
  ["thank you", "谢谢"],
  ["thank you very much", "非常感谢"],
  ["thanks a lot", "非常感谢"],
  ["thanks", "谢谢"],
  ["you are welcome", "不用客气"],
  ["no problem", "没问题"],
  ["no worries", "没关系"],
  ["it is okay", "没关系"],
  ["it's okay", "没关系"],
  ["never mind", "算了"],
  ["forget it", "算了"],
  ["excuse me", "不好意思"],
  ["i am sorry", "对不起"],
  ["sorry", "不好意思"],
  ["just kidding", "开玩笑的"],
  ["don't worry", "别担心"],
  ["do not worry", "别担心"],
  ["don't be angry", "别生气"],
  ["do not be angry", "别生气"],
  ["wait a moment", "等一下"],
  ["please wait for me", "等我一下"],
  ["please speak slower", "请说慢一点"],
  ["can you speak slower", "可以说慢一点吗？"],
  ["i don't understand", "听不懂"],
  ["i do not understand", "听不懂"],
  ["do you understand", "听得懂吗？"],
  ["i don't know", "不知道"],
  ["i do not know", "不知道"],
  ["i know", "知道"],
  ["can you speak hokkien", "你会说闽南话吗？"],
  ["do you speak hokkien", "你会说闽南话吗？"],
  ["do you speak taiwanese", "你会说闽南话吗？"],
  ["how much is it", "多少钱？"],
  ["how much is this", "这个多少钱？"],
  ["too expensive", "太贵了"],
  ["it is too expensive", "太贵了"],
  ["check please", "买单"],
  ["bill please", "买单"],
  ["delicious", "真好吃"],
  ["very delicious", "真好吃"],
  ["it is delicious", "真好吃"],
  ["where is the restroom", "请问洗手间在哪里？"],
  ["where is the bathroom", "请问洗手间在哪里？"],
  ["where is the toilet", "请问洗手间在哪里？"],
  ["where is the train station", "请问火车站在哪里？"],
  ["how do i get to the train station", "请问火车站怎么走？"],
  ["i am lost", "迷路了"],
  ["help me please", "帮我一下"],
  ["i love you", "我爱你"],
  ["i miss you", "我想你"],
  ["happy birthday", "生日快乐"],
  ["happy new year", "新年快乐"],
  ["what is your name", "你叫什么名字？"],
  ["welcome", "欢迎"],
  ["please come in and have a seat", "请进坐"],
  ["let's have some tea", "我们一起泡茶吧"],
  ["let's go", "我们出发吧"],
  ["i have to go now", "我得走了"],
  ["for here or to go", "在这吃还是打包带走？"],
  ["for here", "在这吃"],
  ["to go please", "打包带走"],
  ["no spicy", "不要辣"],
  ["not spicy", "不要辣"],
  ["no cilantro", "不要香菜"],
  ["less ice half sugar", "少冰半糖"],
  ["it is my treat", "我请客"],
  ["long time no see", "好久不见"],
  ["not bad", "不错"],
  ["awesome", "真棒"],
  ["great job", "真厉害"],
  ["up to you", "随便你"],
  ["i spent fifty dollars buying a flower", "我花了五十块买了一朵花"],
  ["i want to return the money, he is still sleeping", "我要还钱，他还在睡觉"],
  ["today is colder than yesterday", "今天比昨天冷"],
  ["it is going to rain", "快下雨了"],
  ["are you cold", "你冷不冷？"],
  ["are you hungry", "你饿不饿？"],
  ["tomato", "番茄"],
  ["peanut", "花生"],
  ["peanuts", "花生"],
  ["bicycle", "自行车"],
  ["bike", "自行车"],
  ["typhoon", "台风"],
  ["refrigerator", "冰箱"],
  ["fridge", "冰箱"],
  ["slippers", "拖鞋"],
  ["soap", "肥皂"],
  ["chopsticks", "筷子"],
  ["corn", "玉米"],
  ["mango", "芒果"],
  ["pineapple", "菠萝"],
  ["guava", "番石榴"],
  ["bubble tea", "珍珠奶茶"],
  ["oyster omelet", "海蛎煎"],
  ["oyster omelette", "海蛎煎"],
  ["oolong tea", "乌龙茶"],
  ["coffee", "咖啡"],
  ["tea", "茶"],
  ["water", "水"],
];

/** 断网兜底基础英文短语／词根对照表（按长度降序） */
const OFFLINE_EN_GLOSS: [string, string][] = [
  // 台闽地名与风物
  ["sun moon lake", "日月潭"],
  ["kaiyuan temple", "开元寺"],
  ["longshan temple", "龙山寺"],
  ["dongshan island", "东山岛"],
  ["luoyang bridge", "洛阳桥"],
  ["nanjing tulou", "南靖土楼"],
  ["west street", "西街"],
  ["night market", "夜市"],
  ["train station", "火车站"],
  ["high-speed rail", "高铁"],
  ["high speed rail", "高铁"],
  ["bubble tea", "珍珠奶茶"],
  ["milk tea", "奶茶"],
  ["boba tea", "珍珠奶茶"],
  ["oyster omelet", "海蛎煎"],
  ["oyster omelette", "海蛎煎"],
  ["beef noodles", "牛肉面"],
  ["oolong tea", "乌龙茶"],
  ["shacha noodles", "沙茶面"],
  ["mianxianhu", "面线糊"],
  ["tieguanyin", "铁观音"],
  ["quanzhou", "泉州"],
  ["chinchew", "泉州"],
  ["zayton", "刺桐"],
  ["xiamen", "厦门"],
  ["amoy", "厦门"],
  ["gulangyu", "鼓浪屿"],
  ["shapowei", "沙坡尾"],
  ["zengcuoan", "曾厝垵"],
  ["nanputuo", "南普陀"],
  ["kinmen", "金门"],
  ["quemoy", "金门"],
  ["zhangzhou", "漳州"],
  ["changchew", "漳州"],
  ["jinjiang", "晋江"],
  ["shishi", "石狮"],
  ["nan'an", "南安"],
  ["nanan", "南安"],
  ["hui'an", "惠安"],
  ["huian", "惠安"],
  ["anxi", "安溪"],
  ["yongchun", "永春"],
  ["dehua", "德化"],
  ["anhai", "安海"],
  ["chongwu", "崇武"],
  ["tongan", "同安"],
  ["jimei", "集美"],
  ["zhangpu", "漳浦"],
  ["longhai", "龙海"],
  ["fuzhou", "福州"],
  ["putian", "莆田"],
  ["fujian", "福建"],
  ["taiwan", "台湾"],
  ["taipei", "台北"],
  ["dadaocheng", "大稻埕"],
  ["bangka", "艋舺"],
  ["manka", "艋舺"],
  ["wanhua", "万华"],
  ["ximending", "西门町"],
  ["shilin", "士林"],
  ["beitou", "北投"],
  ["danshui", "淡水"],
  ["tamsui", "淡水"],
  ["sanxia", "三峡"],
  ["jiufen", "九份"],
  ["keelung", "基隆"],
  ["taoyuan", "桃园"],
  ["hsinchu", "新竹"],
  ["taichung", "台中"],
  ["lugang", "鹿港"],
  ["lukang", "鹿港"],
  ["changhua", "彰化"],
  ["dajia", "大甲"],
  ["nantou", "南投"],
  ["yunlin", "云林"],
  ["beigang", "北港"],
  ["chiayi", "嘉义"],
  ["alishan", "阿里山"],
  ["tainan", "台南"],
  ["anping", "安平"],
  ["kaohsiung", "高雄"],
  ["takao", "打狗"],
  ["zuoying", "左营"],
  ["fengshan", "凤山"],
  ["xiziwan", "西子湾"],
  ["qijin", "旗津"],
  ["pingtung", "屏东"],
  ["kenting", "垦丁"],
  ["yilan", "宜兰"],
  ["luodong", "罗东"],
  ["jiaoxi", "礁溪"],
  ["hualien", "花莲"],
  ["taroko", "太鲁阁"],
  ["taitung", "台东"],
  ["penghu", "澎湖"],
  ["magong", "马公"],
  ["matsu", "马祖"],
  ["singapore", "新加坡"],
  ["malaysia", "马来西亚"],
  ["penang", "槟城"],
  ["philippines", "菲律宾"],
  ["taiwanese hokkien", "闽南话"],
  ["hokkien", "闽南话"],
  ["minnan", "闽南话"],
  ["taiwanese", "台湾话"],
  ["mandarin", "普通话"],
  ["english", "英语"],
  ["nanyin", "南音"],
  // 高频语法与生活词
  ["this weekend", "这个周末"],
  ["tomorrow morning", "明天早上"],
  ["tomorrow night", "明天晚上"],
  ["tonight", "今晚"],
  ["yesterday", "昨天"],
  ["tomorrow", "明天"],
  ["today", "今天"],
  ["now", "现在"],
  ["morning", "早上"],
  ["afternoon", "下午"],
  ["evening", "晚上"],
  ["night", "晚上"],
  ["would like", "想要"],
  ["want to", "想要"],
  ["going to", "快要"],
  ["about to", "快要"],
  ["have to", "必须"],
  ["need to", "需要"],
  ["how much", "多少"],
  ["how many", "几个"],
  ["what time", "几点"],
  ["a cup of", "一杯"],
  ["one cup", "一杯"],
  ["a bowl of", "一碗"],
  ["one bowl", "一碗"],
  ["less ice", "少冰"],
  ["no ice", "去冰"],
  ["half sugar", "半糖"],
  ["no sugar", "无糖"],
  ["watch the sunset", "看夕阳"],
  ["hot spring", "温泉"],
  ["umbrella", "雨伞"],
  ["weather", "天气"],
  ["airport", "机场"],
  ["subway", "地铁"],
  ["ferry", "船"],
  ["boat", "船"],
  ["hotel", "酒店"],
  ["restaurant", "餐厅"],
  ["market", "市场"],
  ["hospital", "医院"],
  ["school", "学校"],
  ["company", "公司"],
  ["family", "家人"],
  ["friend", "朋友"],
  ["friends", "朋友"],
  ["mother", "妈妈"],
  ["mom", "妈妈"],
  ["father", "爸爸"],
  ["dad", "爸爸"],
  ["teacher", "老师"],
  ["boss", "老板"],
  ["hello", "你好"],
  ["please", "请"],
  ["sorry", "不好意思"],
  ["thanks", "谢谢"],
  ["thank", "谢谢"],
  ["welcome", "欢迎"],
  ["together", "一起"],
  ["everyone", "大家"],
  ["we", "我们"],
  ["you", "你"],
  ["i", "我"],
  ["he", "他"],
  ["she", "她"],
  ["they", "他们"],
  ["this", "这个"],
  ["that", "那个"],
  ["here", "这里"],
  ["there", "那里"],
  ["where", "哪里"],
  ["what", "什么"],
  ["why", "为什么"],
  ["who", "谁"],
  ["how", "怎么"],
  ["yes", "是"],
  ["no", "不"],
  ["not", "不"],
  ["very", "很"],
  ["too", "太"],
  ["also", "也"],
  ["all", "都"],
  ["and", "和"],
  ["but", "但是"],
  ["because", "因为"],
  ["so", "所以"],
  ["if", "如果"],
  ["or", "还是"],
  ["with", "和"],
  ["from", "从"],
  ["to", "去"],
  ["in", "在"],
  ["at", "在"],
  ["go", "去"],
  ["come", "来"],
  ["visit", "去玩"],
  ["eat", "吃"],
  ["drink", "喝"],
  ["buy", "买"],
  ["sell", "卖"],
  ["see", "看"],
  ["look", "看"],
  ["watch", "看"],
  ["listen", "听"],
  ["hear", "听"],
  ["speak", "说"],
  ["say", "说"],
  ["talk", "聊天"],
  ["read", "读"],
  ["write", "写"],
  ["learn", "学习"],
  ["study", "学习"],
  ["work", "工作"],
  ["rest", "休息"],
  ["sleep", "睡觉"],
  ["walk", "走路"],
  ["run", "跑"],
  ["sit", "坐"],
  ["wait", "等"],
  ["help", "帮忙"],
  ["bring", "带"],
  ["take", "坐"],
  ["give", "给"],
  ["love", "喜欢"],
  ["like", "喜欢"],
  ["want", "要"],
  ["know", "知道"],
  ["rain", "下雨"],
  ["raining", "在下雨"],
  ["hot", "热"],
  ["cold", "冷"],
  ["warm", "温暖"],
  ["cool", "凉快"],
  ["good", "好"],
  ["bad", "坏"],
  ["big", "大"],
  ["small", "小"],
  ["new", "新"],
  ["old", "旧"],
  ["fast", "快"],
  ["slow", "慢"],
  ["near", "近"],
  ["far", "远"],
  ["expensive", "贵"],
  ["cheap", "便宜"],
  ["happy", "开心"],
  ["tired", "累"],
  ["hungry", "饿"],
  ["beautiful", "漂亮"],
  ["music", "音乐"],
  ["gift", "礼物"],
  ["gifts", "礼物"],
  ["food", "美食"],
  ["rice", "米饭"],
  ["noodles", "面条"],
  ["tea", "茶"],
  ["coffee", "咖啡"],
  ["water", "水"],
  ["fish", "鱼"],
  ["chicken", "鸡肉"],
  ["pork", "猪肉"],
  ["beef", "牛肉"],
  ["fruit", "水果"],
  ["flower", "花"],
  ["book", "书"],
  ["money", "钱"],
  ["home", "家"],
  ["house", "房子"],
  ["sea", "海"],
  ["mountain", "山"],
  ["sunset", "夕阳"],
  ["sunrise", "日出"],
];

const curatedMap = new Map<string, string>();
for (const [en, zh] of CURATED_EN_TO_ZH) {
  const key = normalizeEnKey(en);
  if (key && !curatedMap.has(key)) {
    curatedMap.set(key, zh);
  }
}

const liveBridgeCache = new Map<string, { chinese: string; source: "google" | "mymemory" }>();
const inflightBridge = new Map<string, Promise<EnglishBridgeResult>>();

function normalizeEnKey(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, " ")
    .replace(/[.!?]+$/, "");
}

/** 仅当英文明显未带闽南罗马字附加声调符号且无汉字时，识别为疑似英文输入 */
export function looksLikeEnglishInput(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed || /[\u3400-\u9FFF]/.test(trimmed)) return false;
  // 若包含臺羅／白話字声调符号或双连字符轻声，说明用户本来就在输入闽南罗马字
  if (/[\u00C0-\u024F\u1E00-\u1EFF\u0300-\u036F\u0358ⁿ]|--/.test(trimmed)) {
    return false;
  }
  const words = trimmed.match(/[A-Za-z']+/g) ?? [];
  if (words.length === 0) return false;
  // 排除典型无调号连字符闽南罗马字（如 phainn-se / tsiah-pa / tshit-tho / ban-lam-gu）
  if (!/\s/.test(trimmed) && trimmed.includes("-")) {
    if (/(nn|tsh|chh|oo|^(ts|kh|ph|th|ng|bb|gg)|[a-z][1-9])/i.test(trimmed)) {
      return false;
    }
  }
  if (words.length >= 2) {
    return true;
  }
  return (words[0]?.length ?? 0) >= 4 && !trimmed.includes("-");
}

/** 在线翻译前后统一校对台闽专有地名与特色饮食名称，确保下游精准命中传统闽南读音 */
const PRE_EN_TERMS: [RegExp, string][] = [
  [/\bchinchew\b/gi, "Quanzhou"],
  [/\bamoy\b/gi, "Xiamen"],
  [/\bquemoy\b/gi, "Kinmen"],
  [/\bchangchew\b/gi, "Zhangzhou"],
  [/\bbangka\b/gi, "Monga Wanhua"],
  [/\btakao\b/gi, "Takao Kaohsiung"],
  [/\blukang\b/gi, "Lugang"],
  [/\btamsui\b/gi, "Danshui"],
  [/\bmianxianhu\b/gi, "面线糊"],
  [/\bshacha noodles?\b/gi, "沙茶面"],
  [/\bnanyin\b/gi, "南音"],
  [/\btieguanyin\b/gi, "铁观音"],
  [/\bdadaocheng\b/gi, "大稻埕"],
  [/\bshapowei\b/gi, "沙坡尾"],
  [/\bzengcuoan\b/gi, "曾厝垵"],
  [/\btaiwanese hokkien\b/gi, "Hokkien"],
];

function normalizePivotChinese(zh: string, originalEn: string): string {
  let out = zh.trim();
  const replacements: [RegExp, string][] = [
    [/福建话|河洛话|台语/g, "闽南话"],
    [/霍克金|霍基恩|福佬话/g, "闽南话"],
    [/牡蛎煎蛋卷?|蚝烙/g, "海蛎煎"],
    [/波霸茶|波霸奶茶|泡泡茶/g, "珍珠奶茶"],
    [/大稻程/g, "大稻埕"],
    [/蒙加万华|万华蒙加|勐舺|孟加/g, "艋舺"],
    [/高雄打狗|打狗高雄/g, "打狗"],
    [/芦港|陆港/g, "鹿港"],
    [/吉隆(?!坡)/g, "基隆"],
    [/金门岛/g, "金门"],
    [/澎湖列岛/g, "澎湖"],
    [/南音音乐/g, "南音"],
  ];
  for (const [re, rep] of replacements) {
    out = out.replace(re, rep);
  }
  if (/\bbangka\b/i.test(originalEn)) {
    out = out.replace(/万华/g, "艋舺");
  }
  if (/\bwest street\b/i.test(originalEn) && /\bquanzhou\b/i.test(originalEn)) {
    out = out.replace(/西大街/g, "西街");
  }
  if (/\bcheck please\b|\bbill please\b/i.test(originalEn)) {
    out = "买单。";
  }
  return out
    .replace(/\s+([，。！？；：、])/g, "$1")
    .replace(/([，。！？；：、])\s+/g, "$1")
    .replace(/([\u4e00-\u9fff])\s+([\u4e00-\u9fff])/g, "$1$2")
    .trim();
}

function splitEnglishChunks(text: string, maxLen = 420): string[] {
  const paragraphs = text.replace(/\r\n/g, "\n").split("\n");
  const chunks: string[] = [];

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
    const para = paragraphs[pIdx].trim();
    if (!para) {
      if (chunks.length > 0 && chunks[chunks.length - 1] !== "\n") {
        chunks.push("\n");
      }
      continue;
    }
    if (para.length <= maxLen) {
      chunks.push(para);
    } else {
      const sents = para.split(/(?<=[.!?])\s+/);
      let buf = "";
      for (const s of sents) {
        if (buf && buf.length + s.length + 1 > maxLen) {
          chunks.push(buf);
          buf = s;
        } else {
          buf = buf ? `${buf} ${s}` : s;
        }
      }
      if (buf) chunks.push(buf);
    }
    if (pIdx < paragraphs.length - 1) {
      chunks.push("\n");
    }
  }
  return chunks;
}

async function fetchGoogleEnToZh(chunk: string): Promise<string | null> {
  let prepped = chunk;
  for (const [re, rep] of PRE_EN_TERMS) {
    prepped = prepped.replace(re, rep);
  }
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-CN&dt=t&q=${encodeURIComponent(
    prepped
  )}`;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 7500);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as unknown;
    if (!Array.isArray(data) || !Array.isArray(data[0])) return null;
    const joined = (data[0] as unknown[])
      .map((seg) => (Array.isArray(seg) && typeof seg[0] === "string" ? seg[0] : ""))
      .join("")
      .trim();
    return joined || null;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

async function fetchMyMemoryEnToZh(chunk: string): Promise<string | null> {
  let prepped = chunk;
  for (const [re, rep] of PRE_EN_TERMS) {
    prepped = prepped.replace(re, rep);
  }
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
    prepped
  )}&langpair=en|zh-CN`;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 7500);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      responseStatus?: number;
      quotaFinished?: boolean;
      responseData?: { translatedText?: string };
    };
    if (data.quotaFinished || data.responseStatus !== 200) return null;
    const text = (data.responseData?.translatedText ?? "").trim();
    if (!text || /MYMEMORY WARNING/i.test(text)) return null;
    return text;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

/** 同步离线英文→中文快速近似映射（命中精选句直接返回地道中文，否则做逐短语词表映射） */
export function lookupOfflineEnglishToChinese(
  rawEnglish: string
): { chinese: string; exact: boolean } {
  const trimmed = rawEnglish.trim();
  if (!trimmed) return { chinese: "", exact: true };

  const key = normalizeEnKey(trimmed);
  const direct = curatedMap.get(key);
  if (direct) return { chinese: direct, exact: true };

  // 若整段由多句精选句组成（如 "Hello! Thank you."），逐句无缝命中
  const sentenceParts = trimmed
    .split(/([.!?\n]+)/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (sentenceParts.length >= 2) {
    let allCurated = true;
    const mappedParts = sentenceParts.map((part) => {
      if (/^[.!?\n]+$/.test(part)) {
        return part.includes("?") ? "？" : part.includes("!") ? "！" : "。";
      }
      const hit = curatedMap.get(normalizeEnKey(part));
      if (!hit) {
        allCurated = false;
        return "";
      }
      return hit.replace(/[。！？?!.]+$/, "");
    });
    if (allCurated) {
      return { chinese: mappedParts.join(""), exact: true };
    }
  }

  let out = trimmed.replace(/[’‘]/g, "'");
  out = out
    .replace(/\bI'm\b/gi, "i am")
    .replace(/\bdon't\b/gi, "not")
    .replace(/\bdoesn't\b/gi, "not")
    .replace(/\bcan't\b/gi, "not can")
    .replace(/\bit's\b/gi, "it is")
    .replace(/\blet's\b/gi, "we together");

  for (const [en, zh] of OFFLINE_EN_GLOSS) {
    const escaped = en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`\\b${escaped}\\b`, "gi");
    out = out.replace(re, zh);
  }

  // 清除无实义英文冠词与多余空格
  out = out
    .replace(/\b(the|a|an|am|is|are|will|would|do|does|of)\b/gi, "")
    .replace(/,/g, "，")
    .replace(/\./g, "。")
    .replace(/\?/g, "？")
    .replace(/!/g, "！")
    .replace(/([\u4e00-\u9fff])\s+([\u4e00-\u9fff])/g, "$1$2")
    .replace(/([\u4e00-\u9fff])\s+([\u4e00-\u9fff])/g, "$1$2")
    .replace(/\s+([，。！？])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

  return { chinese: out, exact: false };
}

/** 读取已缓存的英文→中文译文（同步） */
export function getCachedEnglishBridge(
  rawEnglish: string
): EnglishBridgeResult | null {
  const trimmed = rawEnglish.trim();
  if (!trimmed) {
    return { english: "", chinese: "", source: "empty", sourceLabel: "" };
  }
  const offline = lookupOfflineEnglishToChinese(trimmed);
  if (offline.exact) {
    return {
      english: trimmed,
      chinese: offline.chinese,
      source: "curated",
      sourceLabel: "精选双语直译",
    };
  }
  const cached = liveBridgeCache.get(trimmed);
  if (cached) {
    return {
      english: trimmed,
      chinese: cached.chinese,
      source: cached.source,
      sourceLabel:
        cached.source === "google" ? "在线英译中" : "MyMemory 英译中",
    };
  }
  return null;
}

/** 异步执行完整英文→简体中文桥接翻译（精选句 → 缓存 → Google gtx → MyMemory → 离线兜底） */
export async function translateEnglishToChinese(
  rawEnglish: string,
  options: { skipCurated?: boolean } = {}
): Promise<EnglishBridgeResult> {
  const trimmed = rawEnglish.trim();
  if (!trimmed) {
    return { english: "", chinese: "", source: "empty", sourceLabel: "" };
  }

  if (!options.skipCurated) {
    const cached = getCachedEnglishBridge(trimmed);
    if (cached) return cached;
  } else {
    const cached = liveBridgeCache.get(trimmed);
    if (cached) {
      return {
        english: trimmed,
        chinese: cached.chinese,
        source: cached.source,
        sourceLabel:
          cached.source === "google" ? "在线英译中" : "MyMemory 英译中",
      };
    }
  }

  // 若本身已是纯中文直接透传
  if (/[\u4e00-\u9fff]/.test(trimmed) && !/[A-Za-z]{3,}/.test(trimmed)) {
    return {
      english: trimmed,
      chinese: trimmed,
      source: "manual",
      sourceLabel: "中文原文",
    };
  }

  const inflight = inflightBridge.get(trimmed);
  if (inflight) return inflight;

  const task = (async (): Promise<EnglishBridgeResult> => {
    try {
      const chunks = splitEnglishChunks(trimmed, 380);
      const outGoogle: string[] = [];
      let googleOk = true;
      for (const ch of chunks) {
        if (ch === "\n") {
          outGoogle.push("\n");
          continue;
        }
        const piece = await fetchGoogleEnToZh(ch);
        if (!piece) {
          googleOk = false;
          break;
        }
        outGoogle.push(piece);
      }
      if (googleOk && outGoogle.length > 0) {
        const chinese = normalizePivotChinese(outGoogle.join(""), trimmed);
        if (liveBridgeCache.size > 40) {
          const oldest = liveBridgeCache.keys().next().value;
          if (oldest) liveBridgeCache.delete(oldest);
        }
        liveBridgeCache.set(trimmed, { chinese, source: "google" });
        return {
          english: trimmed,
          chinese,
          source: "google",
          sourceLabel: "在线英译中",
        };
      }

      // 备用：MyMemory 公开 CORS 接口（按较短句子切片）
      const shortChunks = splitEnglishChunks(trimmed, 300);
      const outMm: string[] = [];
      let mmOk = true;
      for (const ch of shortChunks) {
        if (ch === "\n") {
          outMm.push("\n");
          continue;
        }
        const piece = await fetchMyMemoryEnToZh(ch);
        if (!piece) {
          mmOk = false;
          break;
        }
        outMm.push(piece);
      }
      if (mmOk && outMm.length > 0) {
        const chinese = normalizePivotChinese(outMm.join(""), trimmed);
        liveBridgeCache.set(trimmed, { chinese, source: "mymemory" });
        return {
          english: trimmed,
          chinese,
          source: "mymemory",
          sourceLabel: "MyMemory 英译中",
        };
      }

      // 离线兜底：返回本地短语表映射并提示用户可直接微调中文桥接栏
      const offline = lookupOfflineEnglishToChinese(trimmed);
      return {
        english: trimmed,
        chinese: offline.chinese,
        source: "offline-gloss",
        sourceLabel: "离线词表直译",
        notice:
          "当前网络暂无法连通在线英译中服务，已使用本地基础词表生成参考中文；您可直接修改上方「中文桥接」框获得精准闽南语译文。",
      };
    } finally {
      inflightBridge.delete(trimmed);
    }
  })();

  inflightBridge.set(trimmed, task);
  return task;
}

/** 将英文原段按句切分，便于「逐句三语」与中文／闽南语句子温和对齐 */
export function splitEnglishDisplaySentences(text: string): string[] {
  return text
    .trim()
    .split(/\n+|(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => /[A-Za-z0-9\u4e00-\u9fff]/.test(s));
}
