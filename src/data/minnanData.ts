export type AccentColor = "blue" | "red" | "gold" | "green";
export type DialectAccentId = "amoy" | "quanzhou" | "zhangzhou";

export const ACCENT_HEX: Record<AccentColor, string> = {
  blue: "#1A5F9C",  // 东海瓷青
  red: "#C83E2B",   // 刺桐砖红
  gold: "#C98A00",  // 古籍宣金
  green: "#1F7A54", // 武夷竹青
};

export const ACCENT_SOFT_BG: Record<AccentColor, string> = {
  blue: "bg-[#EAF2FA] text-[#134978] border-[#C9DDF0]",
  red: "bg-[#FCEBE8] text-[#9A2A1B] border-[#F5CEC7]",
  gold: "bg-[#FDF5E2] text-[#8F6100] border-[#F6E2AE]",
  green: "bg-[#E8F4EE] text-[#155C3E] border-[#C6E4D4]",
};

export const HERO_FACTS = [
  {
    value: 8000,
    suffix: " 万+",
    label: "全球使用人口估算",
    detail: "含泉漳、台湾、潮汕及南洋",
    accent: "red" as AccentColor,
    decimals: 0,
  },
  {
    value: 1566,
    suffix: " 年",
    label: "最早刻本《荔镜记》",
    detail: "明嘉靖泉潮戏文，逾 450 年",
    accent: "blue" as AccentColor,
    decimals: 0,
  },
  {
    value: 7,
    suffix: " / 8 调",
    label: "传统八音声调体系",
    detail: "完整保留 -p -t -k -ʔ 古入声",
    accent: "gold" as AccentColor,
    decimals: 0,
  },
  {
    value: 35.3,
    suffix: " 万+",
    label: "开源聚合辞书词条",
    detail: "ChhoeTaigi 跨越百年 9 部典籍",
    accent: "green" as AccentColor,
    decimals: 1,
  },
];

/* ============================================================================
 * 01. 闽声双向译读词库（日常、饮食、文白异读、俗谚、古诗、非遗）
 * ========================================================================== */

export type PhraseCategory =
  | "all"
  | "daily"
  | "food"
  | "wenbai"
  | "proverb"
  | "poetry"
  | "culture";

export const PHRASE_CATEGORIES: { id: PhraseCategory; label: string }[] = [
  { id: "all", label: "全部精选" },
  { id: "daily", label: "日常寒暄" },
  { id: "food", label: "饮食市井" },
  { id: "wenbai", label: "文白异读" },
  { id: "proverb", label: "闽南俗谚" },
  { id: "poetry", label: "唐诗吟诵" },
  { id: "culture", label: "风物非遗" },
];

export interface PhraseSyllable {
  hanzi: string;
  tailo: string;
  toneNum: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  /** 本音节在词组中是否处于连读变调位（通常末字或停顿前读本调） */
  sandhi: boolean;
  /** 若为入声，区分喉塞尾 -h(-ʔ) 与口腔塞尾 -p/-t/-k */
  glottalStop?: boolean;
}

export interface LexiconEntry {
  id: string;
  category: Exclude<PhraseCategory, "all">;
  mandarin: string;
  aliases: string[];
  hanzi: string;
  tailo: string;
  poj: string;
  ipaAmoy: string;
  accents: Record<DialectAccentId, string>;
  syllables: PhraseSyllable[];
  note: string;
  etymology: string;
  lookupKeyword: string;
}

export const PHRASE_LEXICON: LexiconEntry[] = [
  {
    id: "chiah-pa-bue",
    category: "daily",
    mandarin: "吃饱了吗？",
    aliases: ["你好", "吃了没", "吃饭了吗", "打招呼"],
    hanzi: "食飽未？",
    tailo: "Tsia̍h-pá--buē?",
    poj: "Chia̍h-pá--bōe?",
    ipaAmoy: "[tɕiaʔ˨˩ pa˥˧ bue˨˨]",
    accents: {
      amoy: "tsia̍h-pá-buē / bē",
      quanzhou: "tsia̍h-pá-bə̄e（央元音特色）",
      zhangzhou: "tsia̍h-pá-buē",
    },
    syllables: [
      { hanzi: "食", tailo: "tsia̍h", toneNum: 8, sandhi: true, glottalStop: true },
      { hanzi: "飽", tailo: "pá", toneNum: 2, sandhi: false },
      { hanzi: "未", tailo: "buē", toneNum: 7, sandhi: false },
    ],
    note: "闽南社会最具温度的日常问候语，相当于“你好”。“未”作句末轻声疑问助词，表示“……了吗”。",
    etymology: "本字“食”承袭先秦汉唐古汉语用法；唐宋以来官话渐改用“吃”，而闽、粤、客仍留“食”。",
    lookupKeyword: "食飽未",
  },
  {
    id: "li-ho",
    category: "daily",
    mandarin: "你好",
    aliases: ["您好", "哈喽", "hello", "问好"],
    hanzi: "你好",
    tailo: "Lí hó",
    poj: "Lí hó",
    ipaAmoy: "[li˦˦ ho˥˧]",
    accents: {
      amoy: "lí hó（“你”变调 53→44）",
      quanzhou: "lír hó（保留高央元音 ir [ɯ]）",
      zhangzhou: "lí hó",
    },
    syllables: [
      { hanzi: "你", tailo: "lí", toneNum: 2, sandhi: true },
      { hanzi: "好", tailo: "hó", toneNum: 2, sandhi: false },
    ],
    note: "标准礼貌寒暄；“你”本调为阴上（2 调），在“好”前须发生连读变调，“好”位于词尾保持本调。",
    etymology: "《十五音》中“你”属“柳”母（[l]），正字亦常见写作“汝”。",
    lookupKeyword: "你好",
  },
  {
    id: "to-sia",
    category: "daily",
    mandarin: "谢谢 / 多谢",
    aliases: ["感谢", "非常感谢", "劳驾", "thanks"],
    hanzi: "多謝 / 感謝",
    tailo: "To-siā",
    poj: "To-siā",
    ipaAmoy: "[to˨˨ ɕia˨˨]",
    accents: {
      amoy: "to-siā / kám-siā（更郑重）",
      quanzhou: "to-siǎ（阳去并入去声读 41）",
      zhangzhou: "to-siā / kám-siā",
    },
    syllables: [
      { hanzi: "多", tailo: "to", toneNum: 1, sandhi: true },
      { hanzi: "謝", tailo: "siā", toneNum: 7, sandhi: false },
    ],
    note: "“多謝”常用于日常随口致谢；“感謝（kám-siā）”或“勞力（lóo-la̍t，辛苦您了）”情感更诚挚。",
    etymology: "直接保留古典书面礼辞“多谢”，歌韵“多”读 [o] 圆唇韵母。",
    lookupKeyword: "多謝",
  },
  {
    id: "phainn-se",
    category: "daily",
    mandarin: "不好意思 / 抱歉",
    aliases: ["对不起", "打扰了", "害羞", "excuse me"],
    hanzi: "歹勢",
    tailo: "Pháinn-sè",
    poj: "Pháiⁿ-sè",
    ipaAmoy: "[pʰãĩ˦˦ se˨˩]",
    accents: {
      amoy: "pháinn-sè（含鼻化双元音 ãĩ）",
      quanzhou: "pháinn-sè",
      zhangzhou: "pháinn-sè",
    },
    syllables: [
      { hanzi: "歹", tailo: "pháinn", toneNum: 2, sandhi: true },
      { hanzi: "勢", tailo: "sè", toneNum: 3, sandhi: false },
    ],
    note: "涵盖“抱歉、打扰、害羞、难为情”多重语境，堪称闽南语使用频率最高的交际词之一。",
    etymology: "“歹”意为不好、不顺，“勢”指情势、局面，原义“局面欠妥、于心有愧”。",
    lookupKeyword: "歹勢",
  },
  {
    id: "ka-ki-lang",
    category: "daily",
    mandarin: "自己人 / 同乡",
    aliases: ["咱人", "老乡", "自家人", "亲人"],
    hanzi: "家己人 / 咱人",
    tailo: "Ka-kī-lâng",
    poj: "Ka-kī-lâng",
    ipaAmoy: "[ka˨˨ ki˨˩ laŋ˨˦]",
    accents: {
      amoy: "ka-kī-lâng",
      quanzhou: "ka-kǐ-lâng（“咱人話”作 lán-nâng-uē）",
      zhangzhou: "ka-kī-lâng",
    },
    syllables: [
      { hanzi: "家", tailo: "ka", toneNum: 1, sandhi: true },
      { hanzi: "己", tailo: "kī", toneNum: 7, sandhi: true },
      { hanzi: "人", tailo: "lâng", toneNum: 5, sandhi: false },
    ],
    note: "全球闽南与潮汕社群相认时的亲切称呼；菲律宾华社至今称闽南话为“咱人話（Lán-nâng-ōe）”。",
    etymology: "“家己”源自中古口语“自家”的语素倒置；“人”读白读音 lâng。",
    lookupKeyword: "家己人",
  },
  {
    id: "thiann-u-bo",
    category: "daily",
    mandarin: "听得懂吗？",
    aliases: ["听懂了吗", "听不懂", "听无", "明白吗"],
    hanzi: "聽有無？",
    tailo: "Thiann ū--bô?",
    poj: "Thiaⁿ ū--bô?",
    ipaAmoy: "[tʰĩã˨˨ u˨˨ bo˨˦]",
    accents: {
      amoy: "thiann ū-bô（听不懂：thiann bô 聽無）",
      quanzhou: "thiann ǔ-bô",
      zhangzhou: "thiann ū-bô",
    },
    syllables: [
      { hanzi: "聽", tailo: "thiann", toneNum: 1, sandhi: true },
      { hanzi: "有", tailo: "ū", toneNum: 7, sandhi: false },
      { hanzi: "無", tailo: "bô", toneNum: 5, sandhi: false },
    ],
    note: "闽南语语法标志特征：用“有 / 無（ū / bô）”构成可能补语与正反问句，如“看有無、聽無”。",
    etymology: "“無”承袭古微母白读重唇音（或浊双唇塞音 b-），与“明、尾、問”同列文母。",
    lookupKeyword: "聽有",
  },
  {
    id: "tsia-tso",
    category: "daily",
    mandarin: "请进坐 / 来泡茶",
    aliases: ["坐啊", "请坐", "欢迎", "来坐"],
    hanzi: "入來坐，泡茶！",
    tailo: "Ji̍p-lâi tsē, phàu-tê!",
    poj: "Ji̍p-lâi chē, phàu-tê!",
    ipaAmoy: "[dʑip˨˩ lai˨˨ tse˨˨ pʰau˥˧ te˨˦]",
    accents: {
      amoy: "ji̍p-lâi tsē, phàu-tê",
      quanzhou: "li̍p-lâi tsě, phàu-tê（日母 j 并入 l）",
      zhangzhou: "ji̍p-lâi tsē, phàu-tê",
    },
    syllables: [
      { hanzi: "入", tailo: "ji̍p", toneNum: 8, sandhi: true },
      { hanzi: "來", tailo: "lâi", toneNum: 5, sandhi: true },
      { hanzi: "坐", tailo: "tsē", toneNum: 7, sandhi: false },
      { hanzi: "泡", tailo: "phàu", toneNum: 3, sandhi: true },
      { hanzi: "茶", tailo: "tê", toneNum: 5, sandhi: false },
    ],
    note: "“入”收双唇塞音韵尾 -p，发音结尾需轻闭双唇；英文 “Tea” 正是由厦门/闽南语“茶 tê”随海上贸易传入欧洲！",
    etymology: "17 世纪荷兰东印度公司自厦门与爪哇运茶赴欧，海路传播词源为 tê → tea / thé / Tee。",
    lookupKeyword: "泡茶",
  },
  {
    id: "tsiann-ho-tsiah",
    category: "food",
    mandarin: "真好吃 / 非常美味",
    aliases: ["好吃", "美味", "太香了", "赞"],
    hanzi: "誠好食",
    tailo: "Tsiânn hó-tsia̍h",
    poj: "Chiâⁿ hó-chia̍h",
    ipaAmoy: "[tɕĩã˨˨ ho˦˦ tɕiaʔ˦]",
    accents: {
      amoy: "tsiânn hó-tsia̍h / tsin hó-tsia̍h",
      quanzhou: "tsin hó-tsia̍h（“真”作程度副词常用）",
      zhangzhou: "tsiânn hó-tsia̍h",
    },
    syllables: [
      { hanzi: "誠", tailo: "tsiânn", toneNum: 5, sandhi: true },
      { hanzi: "好", tailo: "hó", toneNum: 2, sandhi: true },
      { hanzi: "食", tailo: "tsia̍h", toneNum: 8, sandhi: false, glottalStop: true },
    ],
    note: "“誠（tsiânn）”意为“非常、实在”，常被俗借写为“足”或“正”；词尾“食”收短促喉塞音 -h。",
    etymology: "《诗经》《孟子》中“诚”即作“确实、实在”副词解，如“诚哉是言”。",
    lookupKeyword: "好食",
  },
  {
    id: "o-a-tsian",
    category: "food",
    mandarin: "海蛎煎 / 蚵仔煎",
    aliases: ["蚵仔煎", "小吃", "泉州美食", "厦门美食"],
    hanzi: "蚵仔煎",
    tailo: "Ô-á-tsian",
    poj: "Ô-á-chian",
    ipaAmoy: "[o˨˨ a˦˦ tɕiɛn˦˦]",
    accents: {
      amoy: "ô-á-tsian（“仔”读轻灵高降变高平）",
      quanzhou: "ô-á-tsian",
      zhangzhou: "ô-á-tsian / ê-á-tsian（偏漳亦读 ô）",
    },
    syllables: [
      { hanzi: "蚵", tailo: "ô", toneNum: 5, sandhi: true },
      { hanzi: "仔", tailo: "á", toneNum: 2, sandhi: true },
      { hanzi: "煎", tailo: "tsian", toneNum: 1, sandhi: false },
    ],
    note: "闽台与东南亚共同的海岸风味名片，也是练习闽南语名词小称后缀“-仔（-á）”连读变调的经典词例。",
    etymology: "“蚵（ô）”指牡蛎、海蛎；“-á”源自古汉词尾“子”，对应普通话儿化音。",
    lookupKeyword: "蚵仔煎",
  },
  {
    id: "koe-tshia-tsui",
    category: "food",
    mandarin: "古早味 / 传统老味道",
    aliases: ["古早味", "怀旧", "传统味道"],
    hanzi: "古早味",
    tailo: "Kóo-tsá-bī",
    poj: "Kó͘-chá-bī",
    ipaAmoy: "[kɔ˦˦ tsa˦˦ bi˨˨]",
    accents: {
      amoy: "kóo-tsá-bī（注意 oo [ɔ] 与 o [o] 对立）",
      quanzhou: "kóo-tsá-bǐ",
      zhangzhou: "kóo-tsá-bī",
    },
    syllables: [
      { hanzi: "古", tailo: "kóo", toneNum: 2, sandhi: true },
      { hanzi: "早", tailo: "tsá", toneNum: 2, sandhi: true },
      { hanzi: "味", tailo: "bī", toneNum: 7, sandhi: false },
    ],
    note: "“古早”即“从前、古时候”，此词已借入当代华语通行词汇；注意“古”读开口后圆唇音 oo [ɔ]。",
    etymology: "保留 POJ 特色字母 o͘ 与台罗 oo 的经典区分例字。",
    lookupKeyword: "古早味",
  },
  {
    id: "wenbai-lang-jin",
    category: "wenbai",
    mandarin: "人（白读 vs 文读）",
    aliases: ["文白异读", "人生", "人民", "大人"],
    hanzi: "大人 / 人生",
    tailo: "tuā-lâng / jîn-sing",
    poj: "tōa-lâng / jîn-seng",
    ipaAmoy: "[tua˨˩ laŋ˨˦] / [dʑin˨˨ ɕiŋ˦˦]",
    accents: {
      amoy: "白读 lâng（人客）· 文读 jîn（人民）",
      quanzhou: "白读 lâng · 文读 lîn（日母合流）",
      zhangzhou: "白读 lâng · 文读 jîn / zîn",
    },
    syllables: [
      { hanzi: "大", tailo: "tuā", toneNum: 7, sandhi: true },
      { hanzi: "人", tailo: "lâng", toneNum: 5, sandhi: false },
      { hanzi: "人", tailo: "jîn", toneNum: 5, sandhi: true },
      { hanzi: "生", tailo: "sing", toneNum: 1, sandhi: false },
    ],
    note: "同一“人”字，日常口语（大人、人客、好人）读白读 lâng，书面成语与诗文（人生、人民、詩人）读文读 jîn。",
    etymology: "白读层源于汉晋六朝江东吴楚底层，文读层源自唐代长安中原读书音，在《雅俗通十五音》中分以墨、朱套印。",
    lookupKeyword: "人",
  },
  {
    id: "wenbai-suann-san",
    category: "wenbai",
    mandarin: "山水（白读 vs 文读）",
    aliases: ["山", "水", "爬山", "山水画"],
    hanzi: "爬山飲水 / 山水",
    tailo: "suann-tsuí / san-suí",
    poj: "soaⁿ-chúi / san-súi",
    ipaAmoy: "[sũã˨˨ tsui˥˧] / [san˨˨ sui˥˧]",
    accents: {
      amoy: "白读 suann / tsuí · 文读 san / suí",
      quanzhou: "白读 suann / tsuí · 文读 san / suí",
      zhangzhou: "白读 suann / tsuí · 文读 san / suí",
    },
    syllables: [
      { hanzi: "山", tailo: "suann", toneNum: 1, sandhi: true },
      { hanzi: "水", tailo: "tsuí", toneNum: 2, sandhi: false },
      { hanzi: "山", tailo: "san", toneNum: 1, sandhi: true },
      { hanzi: "水", tailo: "suí", toneNum: 2, sandhi: false },
    ],
    note: "白读常带有鼻化韵（如“山 suann”），而文读保留完整鼻音韵尾 -n（如“山 san、中山、鼓浪嶼旁萬石山”）。",
    etymology: "《广韵》山摄二等开合口演变在闽南语形成整齐的 -ann/-uann（白）与 -an（文）双层对应。",
    lookupKeyword: "山",
  },
  {
    id: "wenbai-ti-te",
    category: "wenbai",
    mandarin: "古无轻唇与舌上音（飞/猪/竹）",
    aliases: ["古音", "上古音", "飞", "猪", "房"],
    hanzi: "飛鳥 / 豬肉 / 竹仔",
    tailo: "pue / ti-bah / tik-á",
    poj: "poe / ti-bah / tek-á",
    ipaAmoy: "[pue˦˦] · [ti˨˨ baʔ˧˨] · [tik˦ a˥˧]",
    accents: {
      amoy: "飛 pue · 豬 ti · 竹 tik",
      quanzhou: "飛 pəe · 豬 tir · 竹 tiak",
      zhangzhou: "飛 pue · 豬 ti · 竹 tik",
    },
    syllables: [
      { hanzi: "飛", tailo: "pue", toneNum: 1, sandhi: false },
      { hanzi: "豬", tailo: "ti", toneNum: 1, sandhi: true },
      { hanzi: "肉", tailo: "bah", toneNum: 4, sandhi: false, glottalStop: true },
      { hanzi: "竹", tailo: "tik", toneNum: 4, sandhi: true },
      { hanzi: "仔", tailo: "á", toneNum: 2, sandhi: false },
    ],
    note: "印证清代大师钱大昕的两大音韵发现：“飞、肥、房、放”读双唇 p/ph（古无轻唇 f）；“猪、竹、中、茶”读舌尖 t/th（古无舌上 zh/ch）。",
    etymology: "闽语是汉语各大分支中脱离上古汉语最早的谱系之一，因此保留大量晚唐《切韵》以前的声音层次。",
    lookupKeyword: "飛",
  },
  {
    id: "proverb-ai-piann",
    category: "proverb",
    mandarin: "三分天注定，七分靠打拼",
    aliases: ["爱拼才会赢", "励志", "拼搏", "打拼"],
    hanzi: "愛拚才會贏",
    tailo: "Ài piànn tsiah ē iânn",
    poj: "Ài piàⁿ chiah ē iâⁿ",
    ipaAmoy: "[ai˥˧ pĩã˥˧ tɕiaʔ˨˩ e˨˩ ĩã˨˦]",
    accents: {
      amoy: "ài piànn tsiah ē iânn",
      quanzhou: "ài piànn tsiah ě iânn",
      zhangzhou: "ài piànn tsiah ē iânn",
    },
    syllables: [
      { hanzi: "愛", tailo: "ài", toneNum: 3, sandhi: true },
      { hanzi: "拚", tailo: "piànn", toneNum: 3, sandhi: true },
      { hanzi: "才", tailo: "tsiah", toneNum: 4, sandhi: true, glottalStop: true },
      { hanzi: "會", tailo: "ē", toneNum: 7, sandhi: true },
      { hanzi: "贏", tailo: "iânn", toneNum: 5, sandhi: false },
    ],
    note: "海内外闽南人开拓精神的象征句；连用三个鼻化韵（拚 piànn / 贏 iânn）与短促“才 tsiah”，节奏铿锵有力。",
    etymology: "“拚（piànn）”本义挥手豁出、竭力奋斗；1988 年同名歌曲由陈百潭词曲、叶启田唱响华人世界。",
    lookupKeyword: "愛拚才會贏",
  },
  {
    id: "proverb-tsiah-kue-tsi",
    category: "proverb",
    mandarin: "饮水思源（吃果子拜树头）",
    aliases: ["感恩", "饮水思源", "俗谚", "吃果子"],
    hanzi: "食果子，拜樹頭",
    tailo: "Tsia̍h kué-tsí, pài tshiū-thâu",
    poj: "Chia̍h kóe-chí, pài chhiū-thâu",
    ipaAmoy: "[tɕiaʔ˨˩ kue˦˦ tɕi˥˧ pai˥˧ tɕʰiu˨˩ tʰau˨˦]",
    accents: {
      amoy: "tsia̍h kué-tsí, pài tshiū-thâu",
      quanzhou: "tsia̍h kəé-tsír, pài tshiǔ-thâu",
      zhangzhou: "tsia̍h kué-tsí, pài tshiū-thâu",
    },
    syllables: [
      { hanzi: "食", tailo: "tsia̍h", toneNum: 8, sandhi: true, glottalStop: true },
      { hanzi: "果", tailo: "kué", toneNum: 2, sandhi: true },
      { hanzi: "子", tailo: "tsí", toneNum: 2, sandhi: false },
      { hanzi: "拜", tailo: "pài", toneNum: 3, sandhi: true },
      { hanzi: "樹", tailo: "tshiū", toneNum: 7, sandhi: true },
      { hanzi: "頭", tailo: "thâu", toneNum: 5, sandhi: false },
    ],
    note: "流传闽台与南洋的经典农耕谚语，下句常接“食米飯，敬鋤頭”，教导后代感恩溯源。",
    etymology: "收录于教育部辞典“俗諺”附录与各地闽南语民间文学志。",
    lookupKeyword: "食果子，拜樹頭",
  },
  {
    id: "poetry-tang-dengguanque",
    category: "poetry",
    mandarin: "白日依山尽，黄河入海流",
    aliases: ["登鹳雀楼", "唐诗", "古诗", "王之涣"],
    hanzi: "白日依山盡，黃河入海流",
    tailo: "Pi̍k-ji̍t i san tsīn, hông-hô ji̍p hái liû",
    poj: "Pe̍k-ji̍t i san chīn, hông-hô ji̍p hái liû",
    ipaAmoy: "[pik˨˩ dʑit˦ i˨˨ san˨˨ tɕin˨˨]",
    accents: {
      amoy: "文读吟诵：白 pi̍k · 日 ji̍t · 入 ji̍p（三字皆短促阳入！）",
      quanzhou: "白 pia̍k · 日 li̍t · 入 li̍p",
      zhangzhou: "白 pi̍k · 日 ji̍t · 入 ji̍p",
    },
    syllables: [
      { hanzi: "白", tailo: "pi̍k", toneNum: 8, sandhi: true },
      { hanzi: "日", tailo: "ji̍t", toneNum: 8, sandhi: false },
      { hanzi: "依", tailo: "i", toneNum: 1, sandhi: true },
      { hanzi: "山", tailo: "san", toneNum: 1, sandhi: true },
      { hanzi: "盡", tailo: "tsīn", toneNum: 7, sandhi: false },
    ],
    note: "以闽南语文读吟诵王之涣《登鹳雀楼》，“白 -k、日 -t、入 -p、欲 -k、目 -k”完整再现盛唐格律诗的仄声入声顿挫美。",
    etymology: "普通话已失入声导致“白、日、入”混入阳平/去声，而闽南语文读严格契合《平水韵》入声韵部。",
    lookupKeyword: "登鸛雀樓",
  },
  {
    id: "poetry-tang-huixiang",
    category: "poetry",
    mandarin: "少小离家老大回，乡音无改鬓毛衰",
    aliases: ["回乡偶书", "贺知章", "乡音", "押韵"],
    hanzi: "鄉音無改鬢毛衰",
    tailo: "Hiong-im bû kái pìn-môo sue",
    poj: "Hiong-im bû kái pìn-mô͘ soe",
    ipaAmoy: "[hiɔŋ˨˨ im˦˦ bu˨˨ kai˥˧ pin˥˧ mɔ˨˨ sue˦˦]",
    accents: {
      amoy: "回 huê / 衰 sue（完美押韵！）",
      quanzhou: "回 hê / 衰 səe",
      zhangzhou: "回 huê / 衰 sue",
    },
    syllables: [
      { hanzi: "鄉", tailo: "hiong", toneNum: 1, sandhi: true },
      { hanzi: "音", tailo: "im", toneNum: 1, sandhi: false },
      { hanzi: "無", tailo: "bû", toneNum: 5, sandhi: true },
      { hanzi: "改", tailo: "kái", toneNum: 2, sandhi: false },
      { hanzi: "鬢", tailo: "pìn", toneNum: 3, sandhi: true },
      { hanzi: "毛", tailo: "môo", toneNum: 5, sandhi: true },
      { hanzi: "衰", tailo: "sue", toneNum: 1, sandhi: false },
    ],
    note: "在普通话里“回 huí / 衰 shuāi / 来 lái”看似失韵，改用闽南语文读“huê / sue / lâi”立刻重现唐诗微灰哈通押与闭口尾“音 -m”。",
    etymology: "贺知章《回乡偶书》中“音（im）”精准保留中古侵韵双唇鼻音尾 [-m]。",
    lookupKeyword: "鄉音",
  },
  {
    id: "culture-nanyin",
    category: "culture",
    mandarin: "南音 / 南管（御前清曲）",
    aliases: ["南音", "南管", "非遗", "泉州", "琵琶"],
    hanzi: "泉州南音",
    tailo: "Tsuân-tsiu Lâm-im",
    poj: "Choân-chiu Lâm-im",
    ipaAmoy: "[tsuan˨˨ tɕiu˦˦ lam˨˨ im˦˦]",
    accents: {
      amoy: "lâm-im（双字皆收闭口鼻尾 -m！）",
      quanzhou: "lâm-im（曲词遵泉州古韵演唱）",
      zhangzhou: "lâm-im / lâm-kuán",
    },
    syllables: [
      { hanzi: "泉", tailo: "tsuân", toneNum: 5, sandhi: true },
      { hanzi: "州", tailo: "tsiu", toneNum: 1, sandhi: false },
      { hanzi: "南", tailo: "lâm", toneNum: 5, sandhi: true },
      { hanzi: "音", tailo: "im", toneNum: 1, sandhi: false },
    ],
    note: "2009 年列入联合国教科文组织《人类非物质文化遗产代表作名录》（编号 00199），分为“指、谱、曲”三大类，被誉为中国音乐史活化石。",
    etymology: "仍沿用汉唐曲项横抱琵琶、十目九节洞箫与古老工乂谱（khang-tshè-phóo），是海内外闽南人的母语精神纽带。",
    lookupKeyword: "南音",
  },
  {
    id: "culture-ban-lam-gu",
    category: "culture",
    mandarin: "闽南语 / 福建话 / 台语",
    aliases: ["闽南话", "福建话", "台语", "Hokkien", "河洛话"],
    hanzi: "閩南語 / 福建話",
    tailo: "Bân-lâm-gú / Hok-kiàn-uē",
    poj: "Bân-lâm-gú / Hok-kiàn-ōe",
    ipaAmoy: "[ban˨˨ lam˨˨ gu˥˧]",
    accents: {
      amoy: "bân-lâm-gú",
      quanzhou: "bân-lâm-gír（“语”读央元音 ir）",
      zhangzhou: "bân-lâm-gí（偏漳常读不圆唇 i）",
    },
    syllables: [
      { hanzi: "閩", tailo: "bân", toneNum: 5, sandhi: true },
      { hanzi: "南", tailo: "lâm", toneNum: 5, sandhi: true },
      { hanzi: "語", tailo: "gú", toneNum: 2, sandhi: false },
    ],
    note: "同一语言的“语”字正好构成辨别泉/厦/漳三大腔调的经典试金石：泉州 gír、厦门 gú、漳州 gí！",
    etymology: "福建大陆称闽南话/闽南语，台湾地区称台语/台湾闽南语，新马印尼称福建话，菲律宾称咱人话。",
    lookupKeyword: "閩南語",
  },
  {
    id: "culture-poe-tshia",
    category: "culture",
    mandarin: "红砖古厝 / 闽南老宅",
    aliases: ["古厝", "房子", "家", "老家"],
    hanzi: "紅磚古厝",
    tailo: "Âng-tsng kóo-tshù",
    poj: "Âng-chng kó͘-chhù",
    ipaAmoy: "[aŋ˨˨ tsŋ˦˦ kɔ˦˦ tɕʰu˨˩]",
    accents: {
      amoy: "âng-tsng kóo-tshù（“砖”为成音节鼻音 -ng）",
      quanzhou: "âng-tsng kóo-tshù",
      zhangzhou: "âng-tsuinn kóo-tshù（漳腔多对应 -uinn）",
    },
    syllables: [
      { hanzi: "紅", tailo: "âng", toneNum: 5, sandhi: true },
      { hanzi: "磚", tailo: "tsng", toneNum: 1, sandhi: false },
      { hanzi: "古", tailo: "kóo", toneNum: 2, sandhi: true },
      { hanzi: "厝", tailo: "tshù", toneNum: 3, sandhi: false },
    ],
    note: "“厝（tshù）”在闽南语中指代房屋、家园（如“轉厝 tńg-tshù”即回家），体现燕尾脊与出砖入石的传统营造美学。",
    etymology: "《说文解字》云“厝，厉石也”，引申为安放、安居之所。",
    lookupKeyword: "古厝",
  },
];

/* ============================================================================
 * 02. 闽南语系谱与权威文献/数字档案探索器（三支柱主从架构）
 * ========================================================================== */

export interface ArchiveItem {
  id: string;
  name: string;
  subtitle: string;
  year: string;
  accent: AccentColor;
  tagline: string;
  summary: string;
  highlights: { label: string; value: string }[];
  milestone: string;
  url?: string;
  urlLabel?: string;
  featuredBadge?: string;
}

export interface ArchivePillar {
  id: "varieties" | "manuscripts" | "corpora";
  label: string;
  enLabel: string;
  accent: AccentColor;
  role: string;
  description: string;
  items: ArchiveItem[];
}

export const ARCHIVE_PILLARS: ArchivePillar[] = [
  {
    id: "varieties",
    label: "方言次片与腔调",
    enLabel: "Regional Varieties",
    accent: "red",
    role: "横跨海峡与南洋的四大活态声音版图",
    description:
      "闽南语形成于福建南部，以泉漳片人口最多、传播最广；自宋元明清以来沿海上丝绸之路扩散至台湾、粤东、浙南及东南亚各国，演化出和而不同的地域腔调。",
    items: [
      {
        id: "quanzhou-accent",
        name: "泉州府城腔（含晋江·南安）",
        subtitle: "泉漳片 · 保留古老央元音与阳上调",
        year: "唐宋刺桐港成型",
        accent: "red",
        tagline: "保留独立阳上声与 ir [ɯ]、er [ə] 央元音，是南音曲词与菲律宾“咱人话”的母腔。",
        summary:
          "分布于泉州鲤城、丰泽、晋江、南安、惠安、安溪、永春及德化等地。音韵存古度极高：独存“阳上”调值 22（与漳厦不同），并将古日母（入/人/日）在老城口语中普遍合流入柳母 [l]。如“语”读 gír、“飞”读 pəe、“饭”读 pn̄g。",
        highlights: [
          { label: "特征元音", value: "ir [ɯ] · er [ə] 央元音" },
          { label: "调类特征", value: "独存独立阳上调 (22)" },
          { label: "海外对应", value: "台湾鹿港海口 · 菲律宾咱人话" },
        ],
        milestone: "清嘉庆五年（1800）南安人黄谦编成《汇音妙悟》，系统奠定泉腔十五音文献传统。",
      },
      {
        id: "amoy-zhangzhou",
        name: "厦门通行腔与漳州腔",
        subtitle: "泉漳片 · 近现代辞书与混腔交汇点",
        year: "明清开港后融合演进",
        accent: "blue",
        tagline: "漳泉交融塑造出的“不漳不泉”厦门话，成为百年辞书与近代白话字标准音。",
        summary:
          "漳州腔保留典型前元音与 nasal 特征（如“猪”读 ti、“饭”读 puīnn、“羊”读 iônn，“日”读 j/z），阳平本调偏低升（13）。厦门自清代开埠后吸收同安泉音与漳州海澄音，去掉央元音，形成七调齐整的现代通行腔。",
        highlights: [
          { label: "代表特征字", value: "厦：语 gú · 漳：语 gí / 饭 puīnn" },
          { label: "调类格局", value: "七个实调（阳上并入阳去 22）" },
          { label: "海外对应", value: "新加坡（偏同安）· 槟城（偏漳）" },
        ],
        milestone: "1873 年《厦英大辞典》与 1931 年《厦门音新字典》均以厦门腔为主体记录。",
      },
      {
        id: "taiwan-hokkien",
        name: "台湾闽南语（台语 / 河洛话）",
        subtitle: "泉漳混合腔 · 数字化与规范化最完备",
        year: "明末清初大规模渡台",
        accent: "green",
        tagline: "在“漳泉滥”历史融合中孕育出第一优势腔（偏漳南部）与第二优势腔（偏泉北部）。",
        summary:
          "台湾约七成民众通晓或接触闽南语，主要分为南部偏漳通行腔（高雄/台南）、北部偏泉腔（台北）、海口老泉腔（鹿港/台西）及内埔偏漳腔（宜兰）。在当代建成了全球最系统的官方与开源台罗/白话字在线词典生态。",
        highlights: [
          { label: "主要拼音标准", value: "臺羅拼音 (Tâi-lô) · 白話字 (POJ)" },
          { label: "特征地域腔", value: "鹿港存泉央韵 · 宜兰存漳韵" },
          { label: "数字资产", value: "教育部辞典 · TAT 语音库" },
        ],
        milestone: "2008–2011 年官方网络辞典上线，2022 年成为 Meta AI 口语翻译系统首个基准语料来源。",
      },
      {
        id: "southeast-asia-hokkien",
        name: "东南亚福建话（过番南洋变体）",
        subtitle: "域外闽南语 · 马来语/英语/西语多元交融",
        year: "15 世纪 – 20 世纪初播迁",
        accent: "gold",
        tagline: "随下南洋帆影落地星马印菲，在多语社会中保留古老闽南词汇并吸收南洋借词。",
        summary:
          "新加坡与南马通行偏同安腔福建话，槟城与印尼棉兰通行偏漳州腔（如“巴刹 pasar”源自马来语市场、“罗里 lorry”源自英语卡车、“食风 tsia̍h-hong”意为兜风旅游）；菲律宾华人约九成为泉州晋江裔，称母语为“咱人话”，融有他加洛语与西班牙语词汇。",
        highlights: [
          { label: "马来西亚槟城", value: "约 86.9% 福建籍人口日常使用" },
          { label: "新加坡/南马", value: "同安音基底 + 马来/英/华借词" },
          { label: "菲律宾咱人话", value: "晋江泉腔基底 + 西/他加洛借词" },
        ],
        milestone: "1941 年成立的新加坡湘灵音乐社等华社团体至今活态传承泉州南音与福建乡音。",
      },
      {
        id: "chaoshan-zhednan",
        name: "潮汕片与浙南苍南片",
        subtitle: "广义闽南语重要姊妹分支",
        year: "宋元由莆田/泉漳南下北上",
        accent: "blue",
        tagline: "共享明代《荔镜记》双语戏文传统，与泉漳片声韵高度对应、互通部分核心语汇。",
        summary:
          "潮汕片（潮州、汕头、揭阳、海陆丰及泰国/柬埔寨广大潮裔社群）保留八个完整实调（含独立阳上），并有丰富侨批家书与潮剧档案；浙南苍南片分布于温州苍南、平阳与洞头沿海，保留独特的老闽南清初移民语音。",
        highlights: [
          { label: "潮汕声调", value: "八调分明，含独立阴/阳上声" },
          { label: "共同经典", value: "明嘉靖《重刊五色潮泉插科荔镜记》" },
          { label: "关联检索", value: "潮州音字典 czyzd.com" },
        ],
        milestone: "潮州侨批档案于 2013 年入选联合国教科文组织《世界记忆名录》。",
        url: "http://www.czyzd.com/",
        urlLabel: "访问潮州音字典",
      },
    ],
  },
  {
    id: "manuscripts",
    label: "历史典籍与韵书",
    enLabel: "Historical Manuscripts",
    accent: "gold",
    role: "跨越 450 余年的戏文刻本、十五音与早期词典",
    description:
      "与外界误解“闽南话没有文字”相反，自明嘉靖年间戏文刻本算起，闽南语拥有极其丰厚的汉字韵书、朱墨套印字书与拉丁罗马字出版传统。",
    items: [
      {
        id: "lijingji-1566",
        name: "《重刊五色潮泉插科增入诗词北曲勾栏荔镜记》",
        subtitle: "现存最早完整闽南语书面刻本",
        year: "1566 年（明嘉靖四十五年）",
        accent: "red",
        tagline: "现存最古老的泉州—潮州白话戏文刊本，比许多现代欧陆辞书更为早出。",
        summary:
          "简称《荔镜记》（民间俗称《陈三五娘》），全书以明代泉州、潮州口语白话记录人物对白与曲词，保存了四百五十多年前珍贵的代词（阮、恁）、虚词（乞、着）、量词与生活习俗，珍藏本分别流存英国牛津大学博德利图书馆与日本天理大学图书馆。",
        highlights: [
          { label: "刊行年代", value: "明嘉靖四十五年 (1566)" },
          { label: "语言风貌", value: "明代泉州 + 潮州活口语" },
          { label: "海内外藏本", value: "牛津大学博德利 · 日本天理" },
        ],
        milestone: "确证闽南语书面文学史至少延续 460 年，是历史语法与词汇断代的铁证。",
      },
      {
        id: "huiyin-miaowu-1800",
        name: "《汇音妙悟》（泉州音十五音）",
        subtitle: "清 · 黄谦（福建南安）撰",
        year: "1800 年（清嘉庆五年）",
        accent: "gold",
        tagline: "以五十字母为经、十五声母为纬、八音声调为梳节，首创《三推成字法》。",
        summary:
          "仿照福州《戚林八音》体例编写的首部泉州音韵书。用“柳边求气地普他争入时英文语出喜”15 字概括泉州声母系统，以“春朝飞花香欢高卿杯商……”50 韵部统摄 90 余韵母，书旨旨在“使农工商贾按卷而稽”，并独创笔画切音符号《三推新数法》。",
        highlights: [
          { label: "声母体系", value: "15 声母字母（含 3 组鼻音变体）" },
          { label: "韵部规模", value: "50 韵部 · 约 86–92 韵母" },
          { label: "检字创举", value: "《三推成字法》拼音化先声" },
        ],
        milestone: "两百年间多次石印重刊，至今仍是研究当代泉州府城音演变与《说咱闽南话》的基准蓝本。",
      },
      {
        id: "yasutong-1818",
        name: "《汇集雅俗通十五音》（红字十五音）",
        subtitle: "清 · 谢秀岚（漳州东苑）撰",
        year: "1818 年（清嘉庆二十三年）",
        accent: "red",
        tagline: "独创朱墨双色套印——红字标文读、黑字标白读，一目了然划分双层古音。",
        summary:
          "记录十九世纪初漳州府语音的传世名著。50 韵部中红字占 27 部（君坚金规嘉……），黑字占 23 部（桧监胶更裈……）。声调以“君滚棍骨、群滚郡滑”凑足八音，诚实注明漳州音无独立下上声。据黄典诚教授回忆，清末漳州私塾先生案头几乎人手一册。",
        highlights: [
          { label: "版刻特色", value: "朱墨套印（红文读 · 黑白读）" },
          { label: "音系规模", value: "18 实声母 · 86 韵母 · 7 实调" },
          { label: "学术价值", value: "麦都思 1832 字典直接母本" },
        ],
        milestone: "为现代语言学家（如马重奇教授）构拟 19 世纪漳浦与漳州音文白系统提供完整底本。",
      },
      {
        id: "douglas-1873",
        name: "《福建方言字典》&《厦英大辞典》",
        subtitle: "麦都思 (1832) · 杜嘉德 (1873)",
        year: "1832 / 1873 年刊行",
        accent: "blue",
        tagline: "19 世纪最具影响力的双语闽南语巨著，奠定白话字（POJ）与田野口语辞书典范。",
        summary:
          "1832 年麦都思（W. H. Medhurst）在澳门印行首部汉英双语《福建方言字典》（据《十五音》记漳浦音，兼收文白）。1873 年苏格兰宣教师杜嘉德（Carstairs Douglas）历时 18 年田野笔记，在伦敦刊印 612 页全罗马字《厦英大辞典》，细辨厦门主音及漳泉同安永春各属腔差。",
        highlights: [
          { label: "杜嘉德田野", value: "历时 18 年 · 正文 612 页" },
          { label: "覆盖地域", value: "厦门为主，兼及漳泉台 10+ 属地" },
          { label: "历史影响", value: "后世《补编》与《甘字典》基石" },
        ],
        milestone: "《厦英大辞典》全文纯用白话字排印，证明了罗马字完整承载闽南语复杂声韵与口语的表达力。",
        url: "https://taigi.fhl.net/loa/loa18.html",
        urlLabel: "阅读台语信望爱史料专文",
      },
      {
        id: "church-news-1885",
        name: "《台湾府城教会报》与白话字文献",
        subtitle: "巴克礼牧师创刊 · Tâi-oân-hú-siâⁿ Kàu-hōe-pò",
        year: "1885 年 7 月 12 日创刊",
        accent: "green",
        tagline: "全白话字排印的近代第一份台湾报纸，累计留存近百年连续闽南语社会史料。",
        summary:
          "为了让未曾受过古典汉文训练的平民妇女与商贩也能阅读世界新闻，巴克礼（Thomas Barclay）于台南聚珍堂引进新式印刷机创办此报。全报涵盖近代医学、铁路、地震、教育、诗歌与民间随笔，以全白话字延续逾千期，构成稀缺的近代口语历时语料库。",
        highlights: [
          { label: "创刊时间", value: "1885 年（清光绪十一年）" },
          { label: "书写系统", value: "厦门音白话字（Pe̍h-ōe-jī）" },
          { label: "史料延续", value: "全白话字连载 1050 期（至 1969）" },
        ],
        milestone: "与早期菲律宾 1600 年前后《基督教义》共同见证闽南语罗马字四百年跨洋书写史。",
      },
    ],
  },
  {
    id: "corpora",
    label: "当代数字语料库",
    enLabel: "Digital Corpora",
    accent: "blue",
    role: "可在线查词、听真人发音、下载开放数据的现代基础设施",
    description:
      "得益于国家级语言保护工程、学界辞典编纂团队与开源社群数十年的协力，如今任何人都可以在线聆听地道真人发音并开展量化语言研究。",
    items: [
      {
        id: "yubao-china",
        name: "中国语言资源保护工程采录展示平台",
        subtitle: "教育部 · 国家语委主导建设",
        year: "2015 年启动持续更新",
        accent: "red",
        featuredBadge: "真人音视频",
        tagline: "覆盖全国各县市方言点的国家级活态声像博物馆，收录地道老年/青年发音人视频。",
        summary:
          "由中国教育部与国家语言文字工作委员会组织实施，是全球规模最大的语言资源保护项目。平台可按地理坐标检索泉州、厦门、漳州、晋江、潮州、汕头、苍南、海口等方言点的 1,000 单字音、1,200 词汇、语法例句与民间口头文化长篇视频。",
        highlights: [
          { label: "核心优势", value: "原生真人发音口型视频" },
          { label: "记音规范", value: "国际音标（IPA）逐条标注" },
          { label: "覆盖范围", value: "泉漳厦潮雷琼浙南全谱系" },
        ],
        milestone: "可与“古音小镜”（kaom.net）联动查阅汉语字音与词汇地理分布地图。",
        url: "https://zhongguoyuyan.cn/",
        urlLabel: "前往语保工程平台",
      },
      {
        id: "moe-sutian",
        name: "教育部臺灣台語常用詞辭典",
        subtitle: "原名《臺灣閩南語常用詞辭典》",
        year: "2008 试用 · 2011 正式公告",
        accent: "blue",
        featuredBadge: "权威首选",
        tagline: "首部官方编纂的免费在线闽南语有声辞典，收录两万余词条与方言腔调对照。",
        summary:
          "历时七年邀集姚荣松等众多音韵学者编撰，支持汉字、臺羅拼音、对应华语与语音双向检索。主词目均附高质量真人录音与例句音档，并特设「方言差」专表对比鹿港、三峡、台北、宜兰、台南、高雄、马公、金门各地异读，附俗谚、地名与节气附录。",
        highlights: [
          { label: "词条规模", value: "24,600+ 条（1.6 万+ 主词有声）" },
          { label: "主腔标音", value: "高雄通行腔（兼注台北偏泉腔）" },
          { label: "特色附录", value: "方言差 · 俗谚 · 节气 · 百家姓" },
        ],
        milestone: "持续滚动修订并开放 CC 授权音频与数据，赋能数十款民间学习应用与输入法。",
        url: "https://sutian.moe.edu.tw/zh-hant/",
        urlLabel: "在线查词听音",
      },
      {
        id: "chhoetaigi",
        name: "ChhoeTaigi 找台語开源聚合数据库",
        subtitle: "开源跨辞书检索引擎 · GitHub CSV 开放",
        year: "开源社区持续维护",
        accent: "green",
        featuredBadge: "35 万+ 词条",
        tagline: "一站并行检索横跨百余年的 9 部经典与现代辞书，同步标准化 POJ 与臺羅双拼。",
        summary:
          "将《台日大辞典》（小川尚义原著 / 林俊育译）、1913《甘字典》、1973《Embree 台英辞典》、《Maryknoll 台英辞典》、教育部辞典与 iTaigi 华台对照典统一 digitized 为 Unicode 与数字调号双格式 CSV 数据集，完全向语言学与 AI 开发者开放。",
        highlights: [
          { label: "聚合总词条", value: "353,511 笔跨时代辞条" },
          { label: "标准化格式", value: "白话字 (POJ) + 台罗 (Tâi-lô) CSV" },
          { label: "历史跨度", value: "1913 甘字典 → 当代网络新词" },
        ],
        milestone: "直接支撑 PhahTaigi 输入法等开源生态，是检索罕见古词与历时词义变迁的宝库。",
        url: "https://chhoe.taigi.info/",
        urlLabel: "打开 ChhoeTaigi",
      },
      {
        id: "itaigi-forvo",
        name: "iTaigi 愛台語 & Forvo 母语发音库",
        subtitle: "群众共创现代新词 · 全球真实语音众包",
        year: "2016 上线（g0v 萌典延伸）",
        accent: "gold",
        tagline: "解决“智能手机、人工智能、奶茶”等当代新词怎么地道说，由母语者投票共编。",
        summary:
          "iTaigi 源自 g0v 零时政府萌典生态、现由意传科技维护，结合“台湾媠声”计划提供高质量神经网络台语语音合成服务；Forvo 闽南语专区则汇聚全球来自泉州、厦门、台湾、新加坡、槟城的母语志愿录音，便于直觉比较不同口音。",
        highlights: [
          { label: "iTaigi 特色", value: "新词众包投票 + AI 语音合成" },
          { label: "Forvo 特色", value: "标注录音者国籍与城市坐标" },
          { label: "学术补充", value: "说咱闽南话 App（当代泉府音）" },
        ],
        milestone: "让传统方言与当代数字生活词汇无缝衔接，激发年轻世代参与母语建档。",
        url: "https://itaigi.tw/",
        urlLabel: "访问 iTaigi 愛台語",
      },
      {
        id: "github-taigi-llms",
        name: "GitHub 开源台语语义大模型生态",
        subtitle: "SARC-Taigi-LLM · TW-Hokkien-LLM · iCorpus",
        year: "2024 – 2026",
        accent: "red",
        featuredBadge: "语义翻译",
        tagline: "从 Gemma-3 12B/27B 台语大模型到 26 万平行语料翻译器，推动机器真正理解闽南语语义。",
        summary:
          "阳明交大 SARC 推出的 SARC-Taigi-LLM（基于 Gemma-3 12B/27B，准确率达 89.6% / 92.6%）与中央大学 TW-Hokkien-LLM（Taigi-Llama-2-Translator，华→台汉字 BLEU 39.53）实证了「先用大模型做语义翻译产出标准台语汉字，再用确定性词典转臺羅／POJ」的最佳实践。配套生态还包括 taigi-corpus（8.3 万句 iCorpus）、Protected Token 实体保护与华语干扰检测。",
        highlights: [
          { label: "SARC-Taigi-LLM", value: "Gemma-3 12B/27B · Ollama 离线" },
          { label: "TW-Hokkien-LLM", value: "26.3 万平行句 · BLEU 39.53" },
          { label: "核心工程发现", value: "先译汉字再转臺羅准度高 30 倍" },
        ],
        milestone: "本站翻译台已吸收上述方案：内置语境消歧、9,457 句教育部例句与地名识别，未接入大模型。",
        url: "https://github.com/taigikeyboard/SARC-Taigi-LLM",
        urlLabel: "访问 SARC-Taigi-LLM",
      },
      {
        id: "paper-classics",
        name: "当代纸本巨著与学术语音库（TAT）",
        subtitle: "《闽南方言大词典》·《漳腔辞典》· TAT",
        year: "2006 – 2022",
        accent: "blue",
        tagline: "从周长楫泉漳厦三地对照大典，到 Meta AI 评测基准 TAT 全台语音语料库。",
        summary:
          "周长楫主编《闽南方言大词典》（福建人民出版社，2006）囊括泉、漳、厦三地读音与 IPA 记音；陈正统《闽南话漳腔辞典》（中华书局）专志漳音；在语音 AI 领域，台湾跨地域语料库 Taiwanese Across Taiwan (TAT) 与 Meta 开源的 TAT-S2ST 成为国际顶会 ACL 评测基准。",
        highlights: [
          { label: "泉漳厦全览", value: "周长楫《闽南方言大词典》" },
          { label: "漳音专典", value: "陈正统《闽南话漳腔辞典》" },
          { label: "AI 语音基准", value: "TAT-S2ST (Meta AI / ACL 2023)" },
        ],
        milestone: "另有“古音小镜”收录李荣主编《现代汉语方言大词典》厦门、海口、雷州等闽语点。",
        url: "http://www.kaom.net/si_word.php",
        urlLabel: "查看古音小镜图谱",
      },
    ],
  },
];

/* ============================================================================
 * 03. 八音七调五度标调与连读变调实验室数据
 * 数据核对自《闽南语连读变调》及《汇音妙悟》《汇集雅俗通十五音》
 * ========================================================================== */

export interface ToneSlot {
  num: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  traditionalName: string;
  pingze: "平" | "上" | "去" | "入";
  yinyang: "阴" | "阳";
  exampleChar: string;
  exampleTailo: string;
  exampleMeaning: string;
  citation: string | null; // null 表示该腔调中此调类空缺/已合并
  sandhi: string | null;
  sandhiGlottal?: string;  // 喉塞音 -h(-ʔ) 与 -p/-t/-k 变调分化说明
  mergedNote?: string;
  sandhiTargetNum?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  isChecked: boolean;
  diacriticDesc: string;
  color: AccentColor;
}

export interface AccentToneSystem {
  id: DialectAccentId;
  name: string;
  enName: string;
  activeCount: string;
  sandhiSummary: string;
  sandhiCircleOrder: (1 | 2 | 3 | 5 | 7)[];
  tones: ToneSlot[];
}

export const ACCENT_TONE_SYSTEMS: Record<DialectAccentId, AccentToneSystem> = {
  amoy: {
    id: "amoy",
    name: "厦门腔（通行参考）",
    enName: "Amoy / Xiamen",
    activeCount: "7 个实调（阳上并入阳去）",
    sandhiSummary:
      "经典右重型“变调圈”：除词组末字或停顿前读本调外，前面每个音节均须依环路变调——阳平(5)/阴平(1)→阳去(7)→阴去(3)→阴上(2)→阴平(1)。",
    sandhiCircleOrder: [1, 7, 3, 2],
    tones: [
      {
        num: 1,
        traditionalName: "阴平",
        pingze: "平",
        yinyang: "阴",
        exampleChar: "君 / 東",
        exampleTailo: "kun / tong",
        exampleMeaning: "高平调 · 不加调号",
        citation: "44",
        sandhi: "22",
        sandhiTargetNum: 7,
        isChecked: false,
        diacriticDesc: "a（无符号）",
        color: "blue",
      },
      {
        num: 2,
        traditionalName: "阴上",
        pingze: "上",
        yinyang: "阴",
        exampleChar: "滾 / 董",
        exampleTailo: "kún / tóng",
        exampleMeaning: "高降调 · 干脆利落",
        citation: "53",
        sandhi: "44",
        sandhiTargetNum: 1,
        isChecked: false,
        diacriticDesc: "á（尖音符）",
        color: "red",
      },
      {
        num: 3,
        traditionalName: "阴去",
        pingze: "去",
        yinyang: "阴",
        exampleChar: "棍 / 凍",
        exampleTailo: "kùn / tòng",
        exampleMeaning: "低降调 · 沉稳下压",
        citation: "21",
        sandhi: "53",
        sandhiTargetNum: 2,
        isChecked: false,
        diacriticDesc: "à（重音符）",
        color: "gold",
      },
      {
        num: 4,
        traditionalName: "阴入",
        pingze: "入",
        yinyang: "阴",
        exampleChar: "骨 / 督",
        exampleTailo: "kut / tok",
        exampleMeaning: "中低短促 · 收 -p/-t/-k/-h",
        citation: "32",
        sandhi: "4",
        sandhiGlottal: "收 -p/-t/-k 变高短 4；收喉塞 -h 脱落变低降 21（台湾通行腔常升 53）",
        sandhiTargetNum: 8,
        isChecked: true,
        diacriticDesc: "ap/at/ak/ah",
        color: "green",
      },
      {
        num: 5,
        traditionalName: "阳平",
        pingze: "平",
        yinyang: "阳",
        exampleChar: "群 / 銅",
        exampleTailo: "kûn / tông",
        exampleMeaning: "中升调 · 近似普通话二声",
        citation: "24",
        sandhi: "22",
        sandhiTargetNum: 7,
        isChecked: false,
        diacriticDesc: "â（抑扬符）",
        color: "blue",
      },
      {
        num: 6,
        traditionalName: "阳上",
        pingze: "上",
        yinyang: "阳",
        exampleChar: "（並入陽去）",
        exampleTailo: "—",
        exampleMeaning: "现代厦门腔无独立 6 调",
        citation: null,
        sandhi: null,
        mergedNote: "古全浊上声在厦门腔已合流归入第 7 调（阳去 22）；泉州与潮汕仍独立保留。",
        isChecked: false,
        diacriticDesc: "ǎ（历史留空）",
        color: "gold",
      },
      {
        num: 7,
        traditionalName: "阳去",
        pingze: "去",
        yinyang: "阳",
        exampleChar: "郡 / 洞",
        exampleTailo: "kūn / tōng",
        exampleMeaning: "中低平调 · 平缓厚重",
        citation: "22",
        sandhi: "21",
        sandhiTargetNum: 3,
        isChecked: false,
        diacriticDesc: "ā（长音符）",
        color: "red",
      },
      {
        num: 8,
        traditionalName: "阳入",
        pingze: "入",
        yinyang: "阳",
        exampleChar: "滑 / 毒",
        exampleTailo: "ku̍t / to̍k",
        exampleMeaning: "高短促调 · 短而清脆",
        citation: "4",
        sandhi: "21",
        sandhiGlottal: "无论收 -p/-t/-k 抑或 -h，连读均降至低短 21（-h 常弱化）",
        sandhiTargetNum: 4,
        isChecked: true,
        diacriticDesc: "a̍p/a̍t/a̍k/a̍h",
        color: "green",
      },
    ],
  },
  quanzhou: {
    id: "quanzhou",
    name: "泉州腔（府城鲤城音）",
    enName: "Quanzhou / Chinchew",
    activeCount: "7 个实调（独存阳上，去声合流）",
    sandhiSummary:
      "与厦漳显著不同！泉州老城腔保留独立的第 6 调“阳上(22)”，阴阳去合流为统一去声(41)；连读时阴平(33)与阳上(22)保持不变，去声(41)高扬为高平(55)。",
    sandhiCircleOrder: [2, 5, 1, 3],
    tones: [
      {
        num: 1,
        traditionalName: "阴平",
        pingze: "平",
        yinyang: "阴",
        exampleChar: "方 / 春",
        exampleTailo: "hng / tshun",
        exampleMeaning: "中平调 · 连读不变调",
        citation: "33",
        sandhi: "33",
        sandhiTargetNum: 1,
        isChecked: false,
        diacriticDesc: "a（无符号）",
        color: "blue",
      },
      {
        num: 2,
        traditionalName: "阴上",
        pingze: "上",
        yinyang: "阴",
        exampleChar: "訪 / 蠢",
        exampleTailo: "hóng / tshún",
        exampleMeaning: "高平调 55（非常独特！）",
        citation: "55",
        sandhi: "24",
        sandhiTargetNum: 5,
        isChecked: false,
        diacriticDesc: "á（尖音符）",
        color: "red",
      },
      {
        num: 3,
        traditionalName: "去声（合流）",
        pingze: "去",
        yinyang: "阴",
        exampleChar: "放 / 寸",
        exampleTailo: "hòng / tshùn",
        exampleMeaning: "高降调 41 · 含原阳去字",
        citation: "41",
        sandhi: "55",
        sandhiTargetNum: 2,
        isChecked: false,
        diacriticDesc: "à（重音符）",
        color: "gold",
      },
      {
        num: 4,
        traditionalName: "阴入",
        pingze: "入",
        yinyang: "阴",
        exampleChar: "福 / 出",
        exampleTailo: "hok / tshut",
        exampleMeaning: "高促调 5 · 清脆极短",
        citation: "5",
        sandhi: "24",
        sandhiGlottal: "收 -p/-t/-k 变升促 24；收喉塞 -h 保持 5 不变",
        sandhiTargetNum: 8,
        isChecked: true,
        diacriticDesc: "ap/at/ak/ah",
        color: "green",
      },
      {
        num: 5,
        traditionalName: "阳平",
        pingze: "平",
        yinyang: "阳",
        exampleChar: "皇 / 唇",
        exampleTailo: "hông / sûn",
        exampleMeaning: "中升调 24 · 变调落为 22",
        citation: "24",
        sandhi: "22",
        sandhiTargetNum: 6,
        isChecked: false,
        diacriticDesc: "â（抑扬符）",
        color: "blue",
      },
      {
        num: 6,
        traditionalName: "阳上（独存）",
        pingze: "上",
        yinyang: "阳",
        exampleChar: "奉 / 靜",
        exampleTailo: "hǒng / tsěng",
        exampleMeaning: "低平调 22 · 存古活化石",
        citation: "22",
        sandhi: "22",
        sandhiTargetNum: 6,
        isChecked: false,
        diacriticDesc: "ǎ（抑扬倒符）",
        color: "gold",
      },
      {
        num: 7,
        traditionalName: "阳去",
        pingze: "去",
        yinyang: "阳",
        exampleChar: "（歸入去聲）",
        exampleTailo: "—",
        exampleMeaning: "府城单字并入统一去声 41",
        citation: null,
        sandhi: null,
        mergedNote: "泉州府城单字中“放(阴去)=凤(阳去)”皆读 41，但在连读变调中部分原阳去字仍保留读低平 22 的古迹！",
        isChecked: false,
        diacriticDesc: "ā（府城合流）",
        color: "red",
      },
      {
        num: 8,
        traditionalName: "阳入",
        pingze: "入",
        yinyang: "阳",
        exampleChar: "伏 / 怵",
        exampleTailo: "ho̍k / tshu̍t",
        exampleMeaning: "升促调 24 · 短而上扬",
        citation: "24",
        sandhi: "22",
        sandhiGlottal: "连读变调平落为低促 22（近似第 6 调高矮）",
        sandhiTargetNum: 6,
        isChecked: true,
        diacriticDesc: "a̍p/a̍t/a̍k/a̍h",
        color: "green",
      },
    ],
  },
  zhangzhou: {
    id: "zhangzhou",
    name: "漳州腔（市区参考）",
    enName: "Zhangzhou / Changchew",
    activeCount: "7 个实调（阳平低升、阳入曲折）",
    sandhiSummary:
      "变调拓扑与厦门相近，均循“5/1→7→3→2→1”环路；特色在于阳平本调起音更低(13)，且阳入常呈现柔和微曲折的 121 调姿，听感婉转沉厚。",
    sandhiCircleOrder: [1, 7, 3, 2],
    tones: [
      {
        num: 1,
        traditionalName: "阴平",
        pingze: "平",
        yinyang: "阴",
        exampleChar: "君 / 江",
        exampleTailo: "kun / kang",
        exampleMeaning: "高平调 44",
        citation: "44",
        sandhi: "22",
        sandhiTargetNum: 7,
        isChecked: false,
        diacriticDesc: "a（无符号）",
        color: "blue",
      },
      {
        num: 2,
        traditionalName: "阴上",
        pingze: "上",
        yinyang: "阴",
        exampleChar: "滾 / 港",
        exampleTailo: "kún / káng",
        exampleMeaning: "高降调 53",
        citation: "53",
        sandhi: "44",
        sandhiTargetNum: 1,
        isChecked: false,
        diacriticDesc: "á（尖音符）",
        color: "red",
      },
      {
        num: 3,
        traditionalName: "阴去",
        pingze: "去",
        yinyang: "阴",
        exampleChar: "棍 / 降",
        exampleTailo: "kùn / kàng",
        exampleMeaning: "低降调 21",
        citation: "21",
        sandhi: "53",
        sandhiTargetNum: 2,
        isChecked: false,
        diacriticDesc: "à（重音符）",
        color: "gold",
      },
      {
        num: 4,
        traditionalName: "阴入",
        pingze: "入",
        yinyang: "阴",
        exampleChar: "骨 / 角",
        exampleTailo: "kut / kak",
        exampleMeaning: "中低促调 32",
        citation: "32",
        sandhi: "5",
        sandhiGlottal: "收 -p/-t/-k 变高促 5；收喉塞 -h 脱落变高降 53",
        sandhiTargetNum: 8,
        isChecked: true,
        diacriticDesc: "ap/at/ak/ah",
        color: "green",
      },
      {
        num: 5,
        traditionalName: "阳平",
        pingze: "平",
        yinyang: "阳",
        exampleChar: "群 / 紅",
        exampleTailo: "kûn / âng",
        exampleMeaning: "低升调 13 · 漳腔标志听感",
        citation: "13",
        sandhi: "22",
        sandhiTargetNum: 7,
        isChecked: false,
        diacriticDesc: "â（抑扬符）",
        color: "blue",
      },
      {
        num: 6,
        traditionalName: "阳上",
        pingze: "上",
        yinyang: "阳",
        exampleChar: "（全韻空音）",
        exampleTailo: "—",
        exampleMeaning: "并入阳去 22（《十五音》空位）",
        citation: null,
        sandhi: null,
        mergedNote: "谢秀岚《汇集雅俗通十五音》注明“全韵与上上同”以凑八音，实际口语已并入阳去 22。",
        isChecked: false,
        diacriticDesc: "ǎ（历史留空）",
        color: "gold",
      },
      {
        num: 7,
        traditionalName: "阳去",
        pingze: "去",
        yinyang: "阳",
        exampleChar: "郡 / 巷",
        exampleTailo: "kūn / hāng",
        exampleMeaning: "中低平调 22",
        citation: "22",
        sandhi: "21",
        sandhiTargetNum: 3,
        isChecked: false,
        diacriticDesc: "ā（长音符）",
        color: "red",
      },
      {
        num: 8,
        traditionalName: "阳入",
        pingze: "入",
        yinyang: "阳",
        exampleChar: "滑 / 學",
        exampleTailo: "ku̍t / o̍h",
        exampleMeaning: "低曲短促 121",
        citation: "121",
        sandhi: "21",
        sandhiGlottal: "连读变调收束为低降促调 21",
        sandhiTargetNum: 4,
        isChecked: true,
        diacriticDesc: "a̍p/a̍t/a̍k/a̍h",
        color: "green",
      },
    ],
  },
};

export interface FifteenInitialRow {
  char: string;
  ipa: string;
  tailo: string;
  poj: string;
  mnp: string;
  place: string;
  nasalAlt?: string;
}

export const FIFTEEN_INITIALS: FifteenInitialRow[] = [
  { char: "柳", ipa: "l / n", tailo: "l / n", poj: "l / n", mnp: "l / ln", place: "齿龈边/鼻音", nasalAlt: "鼻化韵前读 n" },
  { char: "邊", ipa: "p", tailo: "p", poj: "p", mnp: "b", place: "双唇清不送气" },
  { char: "求", ipa: "k", tailo: "k", poj: "k", mnp: "g", place: "舌根清不送气" },
  { char: "氣", ipa: "kʰ", tailo: "kh", poj: "kh", mnp: "k", place: "舌根清送气" },
  { char: "地", ipa: "t", tailo: "t", poj: "t", mnp: "d", place: "齿龈清不送气" },
  { char: "普", ipa: "pʰ", tailo: "ph", poj: "ph", mnp: "p", place: "双唇清送气" },
  { char: "他", ipa: "tʰ", tailo: "th", poj: "th", mnp: "t", place: "齿龈清送气" },
  { char: "爭", ipa: "ts / tɕ", tailo: "ts", poj: "ch", mnp: "z / zz", place: "塞擦清不送气" },
  { char: "入", ipa: "dz / dʑ", tailo: "j", poj: "j", mnp: "—", place: "浊塞擦（泉多并 l）" },
  { char: "時", ipa: "s / ɕ", tailo: "s", poj: "s", mnp: "s", place: "清擦音" },
  { char: "英", ipa: "ʔ", tailo: "（零）", poj: "（零）", mnp: "（零）", place: "零声母喉塞" },
  { char: "文", ipa: "b / m", tailo: "b / m", poj: "b / m", mnp: "bb / bbn", place: "双唇浊/鼻音", nasalAlt: "鼻化韵前读 m" },
  { char: "語", ipa: "g / ŋ", tailo: "g / ng", poj: "g / ng", mnp: "gg / ggn", place: "舌根浊/鼻音", nasalAlt: "鼻化韵前读 ng" },
  { char: "出", ipa: "tsʰ / tɕʰ", tailo: "tsh", poj: "chh", mnp: "c", place: "塞擦清送气" },
  { char: "喜", ipa: "h", tailo: "h", poj: "h", mnp: "h", place: "声门清擦音" },
];

export const WENBAI_PAIRS = [
  { char: "人", colloquial: "lâng（大人 / 人客）", literary: "jîn（人生 / 人民）", stratum: "日母白读 l- vs 文读 j-" },
  { char: "山", colloquial: "suann（爬山 / 山頂）", literary: "san（山水 / 中山）", stratum: "白读鼻化 -uann vs 文读 -an" },
  { char: "雨", colloquial: "hōo（落雨 / 雨傘）", literary: "ú（風雨 / 梅雨）", stratum: "上古匣/云合口存擦音 h-" },
  { char: "月", colloquial: "gue̍h（月娘 / 正月）", literary: "gua̍t（歲月 / 日月）", stratum: "白读喉塞 -h vs 文读舌尖 -t" },
  { char: "學", colloquial: "o̍h（學堂 / 學講話）", literary: "ha̍k（大學 / 科學）", stratum: "白读喉塞 -h vs 文读舌根 -k" },
  { char: "大", colloquial: "tuā（大漢 / 大細）", literary: "tāi（大學 / 偉大）", stratum: "唐代泰韵文读 -ai 层叠" },
  { char: "香", colloquial: "phang（真香 / 芳水）", literary: "hiong（香料 / 香港）", stratum: "日常“芳”训读 vs 阳韵 -iong" },
  { char: "林", colloquial: "nâ（樹林 / 員林）", literary: "lîm（森林 / 林先生）", stratum: "白读鼻音成音节化声母 n-" },
];

/* ============================================================================
 * 04. 经过联网核验的真实视频与影像档案库
 * 全部 YouTube ID 均直接摘自本次 web_search 检索结果
 * ========================================================================== */

export type VideoCategory = "all" | "heritage" | "course" | "tones" | "diaspora";

export const VIDEO_CATEGORIES: { id: VideoCategory; label: string }[] = [
  { id: "all", label: "全部影像 (8)" },
  { id: "heritage", label: "非遗与纪录片" },
  { id: "course", label: "北大博士语音课" },
  { id: "tones", label: "声调与变调专题" },
  { id: "diaspora", label: "海峡与南洋风物" },
];

export interface VideoArchiveItem {
  id: string;
  youtubeId: string;
  category: Exclude<VideoCategory, "all">;
  title: string;
  creator: string;
  year: string;
  languageTag: string;
  accent: AccentColor;
  summary: string;
  keyTakeaways: string[];
  watchUrl: string;
}

export const VIDEO_ARCHIVES: VideoArchiveItem[] = [
  {
    id: "unesco-nanyin",
    youtubeId: "x0EXIrADaIU",
    category: "heritage",
    title: "UNESCO 官方申遗影像：泉州南音（Nanyin）",
    creator: "UNESCO · 泉州市文化局 (2008/2009)",
    year: "2009",
    languageTag: "泉州古韵 · 英文解说",
    accent: "red",
    summary:
      "联合国教科文组织 2009 年将泉州南音列入《人类非物质文化遗产代表作名录》（档案号 00199）时的官方申报纪录片，完整呈现洞箫、曲项横抱琵琶、拍板与泉州方言清唱三部曲。",
    keyTakeaways: [
      "实景记录泉州春秋祭祀乐神孟府郎君仪式与庭院馆阁“和弦”",
      "展示“指、谱、曲”三大古典曲目结构及古老工乂谱抄本",
    ],
    watchUrl: "https://www.youtube.com/watch?v=x0EXIrADaIU",
  },
  {
    id: "yiqi-tones-1",
    youtubeId: "LuW80dyVbWM",
    category: "course",
    title: "易起学闽南语｜声调第一课（系统语音课）",
    creator: "说咱闽南话团队 · 曾南逸 博士",
    year: "2019",
    languageTag: "泉州府城腔 · 普通话讲解",
    accent: "blue",
    summary:
      "由北京大学语言学博士曾南逸教授主讲的公益系列课。结合现代汉语音韵学成果与标准化国际音标，系统拆解泉州腔闽南语声调框架，兼顾学术严谨性与零基础易懂性。",
    keyTakeaways: [
      "建立“平上去入各分阴阳”的八音历史声调概念",
      "配合泉州母语示范发音，适合配合本页上方声调实验室跟练",
    ],
    watchUrl: "https://www.youtube.com/watch?v=LuW80dyVbWM",
  },
  {
    id: "hokkien-sandhi",
    youtubeId: "5tHIxszmpiI",
    category: "tones",
    title: "Tones and Tone Sandhi 變調 Piàn-tiàu 声调与变调基础",
    creator: "Spoken Taiwanese & Hokkien Linguistics",
    year: "2015",
    languageTag: "闽台通行腔 · 英文讲解",
    accent: "gold",
    summary:
      "广受海外语言学爱好者好评的声调与连读变调可视化教程，清晰解释为何编号为 1–8 调而实际通行 7 调（第 2、6 调区分），并逐步示范真实句子里的连读变调循环规律。",
    keyTakeaways: [
      "直观演示连读变调圈与“末字本调、前字皆变”核心原则",
      "中英双语罗马字标注，适合国际研究者对照阅读",
    ],
    watchUrl: "https://www.youtube.com/watch?v=5tHIxszmpiI",
  },
  {
    id: "yiqi-entering-tones",
    youtubeId: "xrcxZNAQ6MM",
    category: "tones",
    title: "易起学闽南语｜声调第五课：古入声（阴入与阳入）",
    creator: "说咱闽南话团队 · 曾南逸 博士",
    year: "2019",
    languageTag: "泉州府城腔 · 音韵专题",
    accent: "green",
    summary:
      "深度剖析汉语史上极具韵律美感的“古入声”如何在闽南语中一分为二（阴入七声、阳入八声），并细讲 -p / -t / -k / -ʔ 四种塞音韵尾“持阻不除阻”的精确发音口型。",
    keyTakeaways: [
      "区分舒声韵尾与塞音入声韵尾的听觉短促成因",
      "解答普通话母语者学习入声时最容易“把尾音吐出来”的误区",
    ],
    watchUrl: "https://www.youtube.com/watch?v=xrcxZNAQ6MM",
  },
  {
    id: "yiqi-initials-1",
    youtubeId: "YQtpdFgzWHE",
    category: "course",
    title: "易起学闽南语｜声母第一课（十五音声母入门）",
    creator: "说咱闽南话团队 · 曾南逸 博士",
    year: "2020",
    languageTag: "泉州府城腔 · 音韵专题",
    accent: "blue",
    summary:
      "从传统韵书“十五音”出发，逐一讲解闽南语最具特色的清不送气、清送气与全浊塞音（b / l / g）三分对立，以及遇鼻化韵自动转为鼻音（m / n / ng）的互补分布规律。",
    keyTakeaways: [
      "听辨 b/p/ph 与 g/k/kh 三组声母在声带振动上的差异",
      "连接《汇音妙悟》传统字母与现代 IPA 国际音标",
    ],
    watchUrl: "https://www.youtube.com/watch?v=YQtpdFgzWHE",
  },
  {
    id: "quanzhou-world-heritage",
    youtubeId: "GdKRVcNGFWg",
    category: "heritage",
    title: "世界遗产泉州：红砖古厝、南音与活态声景（Heritage So Young）",
    creator: "UNESCO × 中国传媒大学青年田野团队",
    year: "2023",
    languageTag: "泉州实景 · 中英文化短片",
    accent: "red",
    summary:
      "2023 年青年志愿田野团队深入泉州鲤城与丰泽，走访开元寺、府文庙、清净寺、洛阳桥与南音艺苑，对话闽南传统民居营造与南音省级传承人庄丽芬，记录世遗城市的活态母语记忆。",
    keyTakeaways: [
      "全景折射“宋元中国·世界海洋商贸中心”22 处遗产点人文生态",
      "连接古建筑木石技艺与泉州街头巷尾的日常闽南乡音",
    ],
    watchUrl: "https://www.youtube.com/watch?v=GdKRVcNGFWg",
  },
  {
    id: "taiwan-four-accents",
    youtubeId: "fpBTIMaY-dI",
    category: "diaspora",
    title: "臺灣閩南話：四大腔調與語言文化巡禮",
    creator: "侨务文化纪实短片",
    year: "2016",
    languageTag: "台湾四大腔 · 中文旁白",
    accent: "green",
    summary:
      "简要梳理闽南话渡海赴台后交融演化的四大代表腔调——南部腔、北部腔、内埔腔与海口腔，展示不同县市如何借由方言声腔保存先民原乡地理印记与生活哲学。",
    keyTakeaways: [
      "快速建立台湾偏泉腔与偏漳腔地理分布的直观印象",
      "展现俚语、戏曲与当代影视中的母语生命力",
    ],
    watchUrl: "https://www.youtube.com/watch?v=fpBTIMaY-dI",
  },
  {
    id: "singapore-siong-leng",
    youtubeId: "OHI5LJQGJ_8",
    category: "diaspora",
    title: "南洋清音：新加坡湘灵音乐社谈南音与《九歌·意象》",
    creator: "Esplanade 新加坡滨海艺术中心",
    year: "2015",
    languageTag: "新加坡南音 · 华英访谈",
    accent: "gold",
    summary:
      "对话创立于 1941 年的新加坡湘灵音乐社创意总监，探讨发源于泉州的古老闽南南音如何在东南亚扎根八十余载，并与梨园戏身段、屈原《九歌》及当代剧场展开跨世纪对话。",
    keyTakeaways: [
      "见证南音作为“海上丝绸之路”海外闽南社群身份象征的延续",
      "观察古老方言表演艺术在当代国际剧场的年轻化焕新",
    ],
    watchUrl: "https://www.youtube.com/watch?v=OHI5LJQGJ_8",
  },
];

/* ============================================================================
 * 05. 千年语音迁徙与文献编年轴
 * ========================================================================== */

export interface TimelineEvent {
  year: string;
  era: "migration" | "manuscript" | "modern";
  eraLabel: string;
  title: string;
  description: string;
  significance: string;
  accent: AccentColor;
}

export const TIMELINE_EVENTS: TimelineEvent[] = [
  {
    year: "308–317",
    era: "migration",
    eraLabel: "南迁",
    title: "永嘉南渡与“八姓入闽”传说",
    description:
      "西晋末年中原战乱，大量河洛与江东士庶沿浙南与赣东入闽，主要沿晋江流域聚居，带入汉魏晋古汉语底层，与古闽越原住民语言深度接触融合。",
    significance: "奠定闽语最早脱离上古汉语干流的白读古音基础（如古无轻唇、无舌上音）。",
    accent: "blue",
  },
  {
    year: "669–909",
    era: "migration",
    eraLabel: "成型",
    title: "陈政陈元光开漳与唐末王氏建闽",
    description:
      "唐总章年间中原将领陈政、陈元光父子入漳置州；唐末五代王潮、王审知兄弟率固始军民定鼎福建建立闽国。中原唐代雅言（长安读书音）大规模叠覆于既有白读层之上。",
    significance: "造就闽南语冠绝汉语方言的严谨“文白异读”双层系统。",
    accent: "red",
  },
  {
    year: "960–1433",
    era: "migration",
    eraLabel: "跨海",
    title: "宋元刺桐港繁荣与下南洋序幕",
    description:
      "泉州（Zayton 刺桐港）跃升为马可·波罗笔下“东方第一大港”，随后漳州月港于明代隆庆开海接棒。闽南商舶纵横琉球、台湾、吕宋、马六甲与爪哇，语言正式迈向海洋化与全球化。",
    significance: "将“茶（tê → tea）”与泉漳乡音播撒至环太平洋与印度洋沿岸。",
    accent: "gold",
  },
  {
    year: "1566",
    era: "manuscript",
    eraLabel: "刻本",
    title: "明嘉靖《荔镜记》刊行",
    description:
      "现存最早的闽南语完整戏文印刷刻本《重刊五色潮泉插科增入诗词北曲勾栏荔镜记》问世，以鲜活的明代泉州、潮州口语谱写陈三五娘故事。",
    significance: "成为迄今为止年代最早、篇幅最完整的闽南白话断代语料里程碑。",
    accent: "red",
  },
  {
    year: "1800 / 1818",
    era: "manuscript",
    eraLabel: "韵书",
    title: "《汇音妙悟》与《汇集雅俗通十五音》双璧问世",
    description:
      "清嘉庆年间，南安黄谦撰成泉腔《汇音妙悟》（1800），首创“三推成字法”；漳州谢秀岚刊行《汇集雅俗通十五音》（1818），以朱墨套印区分文读红字与白读黑字。",
    significance: "确立沿用两百余年的传统闽南语“十五音声母 · 五十韵部 · 八音”音韵学范式。",
    accent: "gold",
  },
  {
    year: "1832 / 1873",
    era: "manuscript",
    eraLabel: "辞典",
    title: "《福建方言字典》与《厦英大辞典》出版",
    description:
      "1832 年麦都思在澳门印行首部双语闽南字典（漳浦音）；1873 年杜嘉德在伦敦出版 612 页全白话字《厦英大辞典》，详录厦门腔及泉漳台属地口音变异。",
    significance: "打通中西语言学对话，标志着闽南语拉丁罗马字正写法（POJ）走向成熟。",
    accent: "blue",
  },
  {
    year: "1885",
    era: "manuscript",
    eraLabel: "报刊",
    title: "《台湾府城教会报》创刊",
    description:
      "巴克礼牧师在台南以全白话字创办近代台湾首份报刊，连载新闻、科普与文学逾千期；其后 1913 年甘为霖《厦门音新字典》、1931 年小川尚义《台日大辞典》相继刊行。",
    significance: "留下逾百万字连续一个世纪的近代真实闽南白话文本档案。",
    accent: "green",
  },
  {
    year: "2006–2011",
    era: "modern",
    eraLabel: "典藏",
    title: "权威大典、UNESCO 南音申遗与官方有声辞典",
    description:
      "2006 年周长楫《闽南方言大词典》出版；2009 年泉州南音列入联合国人类非物质文化遗产名录；2008–2011 年《教育部台湾闽南语常用词辞典》网络版免费向全球开放有声查询。",
    significance: "闽南话全面迈入跨学科规范整理、国际非遗保护与互联网全民检索时代。",
    accent: "red",
  },
  {
    year: "2015–2024+",
    era: "modern",
    eraLabel: "数位 AI",
    title: "中国语保工程、ChhoeTaigi 与 AI 语音翻译突破",
    description:
      "2015 年国家语保工程系统采录各县市真人音视频；iTaigi 与 ChhoeTaigi 开源聚合 35 万+ 辞书词条；2022–2023 年 Meta AI 开源首个基于 HuBERT 与 S2UT 的闽南语—英语端到端语音翻译系统。",
    significance: "从古刻木版走到神经网络离散声学单元，低资源口语迎来 AI 活态传承新纪元。",
    accent: "green",
  },
];

/* ============================================================================
 * 06. 全球人口估算与 ChhoeTaigi 经典辞书规模（Recharts 数据）
 * ========================================================================== */

export const POPULATION_BY_REGION = [
  { region: "中国大陆", millions: 28.0, note: "福建南部、粤东潮汕、浙南等" },
  { region: "台湾地区", millions: 15.0, note: "含母语及常用双语人口口径" },
  { region: "印度尼西亚", millions: 3.5, note: "棉兰、苏门答腊、爪哇等" },
  { region: "泰国/越柬", millions: 3.2, note: "以潮汕片为主，泰南通行漳腔" },
  { region: "马来西亚", millions: 2.3, note: "槟城、巴生、马六甲、柔佛等" },
  { region: "新加坡", millions: 1.5, note: "福建籍约百万 + 潮州籍近 50 万" },
  { region: "菲律宾", millions: 0.9, note: "菲华约九成为泉州晋江裔" },
];

/** 直接引自 ChhoeTaigi 官方开源数据库文档 (hackmd.io/@ChhoeTaigi/S1KlW5p1t) */
export const DICTIONARY_ENTRIES_CHHOETAIGI = [
  { name: "台日大辞典(1931)", entries: 90.0, exact: "约 90,000+（台文译本为主库）" },
  { name: "台文华文线顶典", entries: 65.0, exact: "约 65,000+（当代线上对照）" },
  { name: "Maryknoll 台英典", entries: 55.9, exact: "55,903 条" },
  { name: "Embree 台英典(1973)", entries: 36.8, exact: "36,800 条" },
  { name: "教育部台语辞典", entries: 24.6, exact: "24,608 条（含真人录音）" },
  { name: "甘字典(1913)", entries: 24.4, exact: "24,367 条（甘为霖厦门音）" },
  { name: "iTaigi 华台对照典", entries: 19.0, exact: "19,046 条（群众共创）" },
];

export const SE_ASIA_HIGHLIGHTS = [
  { name: "马来西亚 · 槟城", share: 86.9, color: "#C83E2B", note: "福建籍日常使用率（偏漳腔）" },
  { name: "菲律宾华社 · 咱人话", share: 90.0, color: "#1A5F9C", note: "菲华泉州晋江籍占比（偏泉腔）" },
  { name: "新加坡华族广义闽南", share: 81.0, color: "#1F7A54", note: "历史调查泉漳潮海南等广义占比" },
  { name: "马来西亚 · 霹雳州", share: 82.5, color: "#C98A00", note: "福建籍日常使用率" },
  { name: "马来西亚 · 雪兰莪州", share: 64.8, color: "#5F6368", note: "含巴生港口偏泉同安腔区" },
];

export const SCHOLARS = [
  {
    name: "黄谦 & 谢秀岚",
    enName: "Qing Dynasty Phonologists (1800 / 1818)",
    role: "传统“十五音”泉漳韵书双璧",
    bio: "分别于清嘉庆年间编著泉腔《汇音妙悟》与漳腔《汇集雅俗通十五音》，创立“三推成字法”与朱墨套印文白对照体例，泽被两百余年。",
    accent: "gold" as AccentColor,
  },
  {
    name: "麦都思 · 杜嘉德 · 巴克礼",
    enName: "Medhurst · Douglas · Barclay (1832–1885)",
    role: "近代双语辞典与白话字出版先驱",
    bio: "以数十年严谨田野记录编译《福建方言字典》与《厦英大辞典》，并创办全白话字《台湾府城教会报》，为后世保存无价的 19 世纪活口语标本。",
    accent: "blue" as AccentColor,
  },
  {
    name: "周长楫 · 洪惟仁 · 马重奇 · 姚荣松",
    enName: "Contemporary Minnan Linguists",
    role: "现代闽南语学科与权威辞书奠基人",
    bio: "分别主持《闽南方言大词典》、《闽南语经典辞书汇编》、《十五音》文白系统考证与官方有声常用词辞典编纂，推动学科全面现代化。",
    accent: "red" as AccentColor,
  },
  {
    name: "曾南逸 · 开源社群 · AI 语音团队",
    enName: "Open Corpora & Speech AI Researchers",
    role: "新生代影像科普与技术传承力量",
    bio: "从《说咱闽南话》“易起学闽南语”公益课堂、ChhoeTaigi / iTaigi 开源社群，到陈鹏仁、范蕙蕙主导的 Meta Hokkien 端到端语音翻译研究，赋予乡音数字生命力。",
    accent: "green" as AccentColor,
  },
];

export const FAQ_ITEMS = [
  {
    q: "能切换到泉州腔或漳州腔朗读吗？",
    a: "目前仅支持厦门腔通行音和台湾腔参考人声。整句、词语、单字和地名共用同一套朗读设置。暂不支持泉州腔和漳州腔朗读。展开译文下的「本句词语读音对比」可查看有标音的词语。声调实验室只演示音高变化。",
  },
  {
    q: "闽南话真的等于“唐朝官话”吗？",
    a: "更严谨的语言学表述是：闽南话保留了异常丰富的上古汉语（汉魏晋）和中古汉语（唐宋）音韵层次，而非原封不动的“某一朝代录音机”。具体来说，它的“白读音”（日常口语，如“飞 pue、猪 ti”）比唐代还早，上溯先秦两汉；它的“文读音”（读书吟诗音，如《登鹳雀楼》）则高度接近唐代长安中原雅言，并完整留存 -m / -n / -ng 与 -p / -t / -k / -ʔ 六套古韵尾。",
  },
  {
    q: "如何用一句话快速听出泉州腔、厦门腔和漳州腔的区别？",
    a: "可以请对方念“吃晚饭、说闽南语、猪、鸡、火”这几个关键词：“语”字泉州读带央元音的 gír、厦门读圆唇 gú、漳州读扁唇 gí；“饭”字泉厦多读 pn̄g，漳州常读 puīnn；“日/人(文)”字厦门与漳州读 j-/z- 声母，泉州老城则普遍读作边音 l-；在声调上，泉州老城独存第 6 调“阳上(22)”，而漳州“阳平(5 调)”起音偏低沉婉转(13)。",
  },
  {
    q: "为什么闽南话听起来几乎“每个字都在变调”？",
    a: "这是闽南语最迷人的音韵机制——右重型连读变调（Tone Sandhi）。在一个完整的词组或意群里，只有最后一个音节读字典上的“单字本调”，前面所有音节都必须按照固定规则转成另一个声调。例如“台(tâi, 24) + 湾(uân, 24) + 话(uē, 22)”连读时，前两字双双变为中低平(22)，唯独末字“话”守住本调。母语者在童年便内化了整套变调环路。",
  },
  {
    q: "白话字（POJ）、台罗拼音（Tâi-lô）和闽南拼音有什么关系？",
    a: "白话字（Pe̍h-ōe-jī，19 世纪成型）与台湾教育部颁布的台罗拼音（Tâi-lô，2006 年公布）高度互通，二者声调符号完全一致，仅调整了少数不便键盘输入的字母（如 ch→ts、chh→tsh、o͘→oo、ⁿ→nn、oa→ua、oe→ue、ek→ik）。闽南话拼音方案则由厦门大学于 1982 年编拟，借用较接近汉语拼音的字母习惯（如 b/p/bb 对立），主要见于福建部分教材与词典。",
  },
  {
    q: "本网站的“整段连贯朗读闽南话”是如何实现的？为什么不会乱读或读普通话？",
    a: "① 默认主引擎采用意传科技「台灣媠聲 SuiSiann」公开神经网络台语语音（hapsing.ithuan.tw），只送入清洗后的标准 NFC 臺羅 KIP 与纯 ASCII 标点，绝不喂汉字或粘连假长词；长段落按 ≤165 罗马字自动拆段并带队列进度，遇公益接口每分钟约 3 段限流时自动倒计时续播，且重听命中缓存秒播。② 切换「教育部辞典真人（R2 正音逐词）」时，统一使用与萌典 JSON 同源编号的 Cloudflare R2 真人 MP3/OGG 音档（r2-assets.moedict.tw/audio/t/{5位补零id}.mp3），且严格按臺羅拼音核对文白异读（如 門 mn̂g 仅播 #04511、人 lâng 仅播 #00053），杜绝编号错位乱读。③ 全站零浏览器 speechSynthesis 调用，100% 避免回退读普通话。",
  },
  {
    q: "这次改造是如何结合「闽声 Bân-siann」与全网公开档案的？",
    a: "我们延续「闽声 Bân-siann · 闽南话双向翻译与朗读」的主题定位，保留既有极简白灰年报级网页架构，在首屏之后打造了双向译读检索台，并系统接入了经联网检索核实的权威档案（中国语保工程、教育部辞典、ChhoeTaigi 35 万词库、UNESCO 泉州南音档案、Meta AI 2022–2023 闽南语语音翻译论文）以及 8 支精选视频资源（含 UNESCO 申遗片与北大曾南逸博士语音课）。",
  },
];

export const POJ_TAILO_MAP = [
  { feature: "不送气塞擦音", poj: "ch（chia̍h）", tailo: "ts（tsia̍h）", ipa: "[ts / tɕ]" },
  { feature: "送气塞擦音", poj: "chh（chhù）", tailo: "tsh（tshù）", ipa: "[tsʰ / tɕʰ]" },
  { feature: "开口后圆唇音", poj: "o͘（kó͘）", tailo: "oo（kóo）", ipa: "[ɔ]" },
  { feature: "鼻化韵母标记", poj: "上标 ⁿ（soaⁿ）", tailo: "双写 nn（suann）", ipa: "[◌̃]" },
  { feature: "合口介音拼写", poj: "oa / oe（tōa）", tailo: "ua / ue（tuā）", ipa: "[ua / ue]" },
  { feature: "高前舌根韵尾", poj: "eng / ek（seng）", tailo: "ing / ik（sing）", ipa: "[iŋ / ik]" },
];

export const QUICK_LINKS = [
  { name: "中国语言资源保护工程采录平台", desc: "真人发音口型视频 · 全国方言点", url: "https://zhongguoyuyan.cn/" },
  { name: "教育部臺灣台語常用詞辭典", desc: "2.4 万+ 词条 · 官方真人录音", url: "https://sutian.moe.edu.tw/zh-hant/" },
  { name: "ChhoeTaigi 找台語聚合词典", desc: "353,511 笔跨时代开源辞书", url: "https://chhoe.taigi.info/" },
  { name: "iTaigi 愛台語群众协作辞典", desc: "现代新词投票 · AI 合成朗读", url: "https://itaigi.tw/" },
  { name: "UNESCO 泉州南音非遗档案", desc: "2009 人类非遗 · 编号 00199", url: "https://ich.unesco.org/en/RL/nanyin-00199" },
  { name: "Forvo 闽南语母语发音词典", desc: "多国多城市母语志愿者实录", url: "https://forvo.com/languages/nan/" },
  { name: "Meta AI 闽南语语音翻译报告", desc: "UST / S2UT / TAT 论文博客", url: "https://ai.meta.com/blog/ai-translation-hokkien/" },
];
