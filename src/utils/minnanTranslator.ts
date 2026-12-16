import {readHokkien} from "../reading";
import { ACCENT_TONE_SYSTEMS, DialectAccentId } from "../data/minnanData";
import { CORE_DICT, DictEntryRaw } from "../data/minnanDictionary";
import { MINNAN_PLACES, PlaceEntry } from "../data/minnanPlaces";
import {
  HANZI_SOURCE_LABELS,
  corpusSimpToTrad,
  corpusTradToSimp,
  ensureAtlasLoaded,
  ensureCompoundsLoaded,
  lookupAtlasCharSync,
  lookupCompoundHeadword,
  lookupInlineHanzi,
  lookupMoeHoaBunWord,
} from "./hanziCorpus";
import {
  MoeDictEntry,
  ParagraphSegment,
  buildMoeAudioUrls,
  buildParagraphSegments,
  fetchMandarinWordMeta,
  fetchMoeEntry,
  pickBestHeteronym,
  sanitizeTailoForTts,
} from "./moeDictService";
import {
  DisambiguationTrace,
  LITERARY_CHAR_READINGS,
  PurityReport,
  RegisterPreference,
  ResolvedRegister,
  SEMANTIC_SLOT_RE,
  applySemanticRewrites,
  detectMandarinInterference,
  detectTextRegister,
} from "./semanticEngine";

/* ============================================================================
 * 全量 BMP 简繁双向转换（基于 OpenCC 2,650+ 字符对照）
 * ========================================================================== */

export function simpToTrad(text: string): string {
  return corpusSimpToTrad(text);
}

export function tradToSimp(text: string): string {
  return corpusTradToSimp(text);
}

export function stripToneMarks(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u0358]/g, "")
    .replace(/ⁿ/g, "nn")
    .toLowerCase();
}

/* ============================================================================
 * 臺羅拼音（Tâi-lô）→ 声调数字解析 / 數字調 / 白話字（POJ）互转
 * ========================================================================== */

export function parseTailoTone(syllable: string): {
  toneNum: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  isChecked: boolean;
  isGlottal: boolean;
  isNeutral: boolean;
} {
  const trimmed = syllable.trim();
  const isNeutral = trimmed.startsWith("--");
  const core = trimmed.replace(/^-+/, "");
  const nfd = core.normalize("NFD");
  const bare = nfd.replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const isGlottal = bare.endsWith("h") && !bare.endsWith("ch") && !bare.endsWith("ph");
  const isOralStop = /[ptk]$/.test(bare);
  const isChecked = isGlottal || isOralStop;

  if (nfd.includes("\u030D")) return { toneNum: 8, isChecked: true, isGlottal, isNeutral };
  if (nfd.includes("\u0301")) return { toneNum: 2, isChecked: false, isGlottal: false, isNeutral };
  if (nfd.includes("\u0300")) return { toneNum: 3, isChecked: false, isGlottal: false, isNeutral };
  if (nfd.includes("\u0302")) return { toneNum: 5, isChecked: false, isGlottal: false, isNeutral };
  if (nfd.includes("\u030C")) return { toneNum: 6, isChecked: false, isGlottal: false, isNeutral };
  if (nfd.includes("\u0304")) return { toneNum: 7, isChecked: false, isGlottal: false, isNeutral };
  if (isChecked) return { toneNum: 4, isChecked: true, isGlottal, isNeutral };
  return { toneNum: 1, isChecked: false, isGlottal: false, isNeutral };
}

/** 将臺羅調號轉為數字調（例如 tsia̍h-pá--buē → tsiah8-pa2--bue7） */
export function tailoToNumeric(text: string): string {
  return text.replace(
    /(--)?([A-Za-z\u00C0-\u024F\u1E00-\u1EFF\u0300-\u036F]+)/g,
    (match, neutral, syl) => {
      if (!/[a-zA-Z]/.test(syl.normalize("NFD"))) return match;
      const { toneNum } = parseTailoTone(syl);
      const bare = syl.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      return `${neutral ?? ""}${bare}${toneNum}`;
    }
  );
}

/** 将臺羅拼音（Tâi-lô）精准转换为传统白话字（Pe̍h-ōe-jī / POJ） */
export function tailoToPoj(text: string): string {
  return text
    .split(/(\s+|--|-|[,，。！？；：、!?;:()（）「」])/)
    .map((part) => {
      if (!/[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]/.test(part)) return part;
      let s = part.normalize("NFD");
      s = s.replace(/^Tsh/, "Chh").replace(/^tsh/, "chh");
      s = s.replace(/^Ts/, "Ch").replace(/^ts/, "ch");
      s = s.replace(/([Oo])([\u0300-\u036f]?)[Oo]/g, "$1$2\u0358");
      // 传统白话字 oa / oe 声调落于首字母 o 上（如 guá→góa、buē→bōe、hué→hóe）
      s = s
        .replace(/U([AaEe])([\u0300-\u036f]?)/g, "O$2$1")
        .replace(/u([AaEe])([\u0300-\u036f]?)/g, "o$2$1");
      s = s.replace(/([Ii])([\u0300-\u036f]?)(ng|k)$/i, (_, v, tone, tail) => {
        const mapped = v === "I" ? "E" : "e";
        return `${mapped}${tone}${tail}`;
      });
      s = s.replace(/nn(?=[hptk]?$)/i, "ⁿ");
      return s.normalize("NFC");
    })
    .join("");
}

/** 为任意单个臺羅短语（如地名卡片）生成五度标调连读序列 */
export function tailoPhraseToContours(
  tailo: string,
  accentId: DialectAccentId
): { contour: string; isChecked: boolean; isPhraseFinal: boolean }[] {
  const parts = tailo
    .replace(/--/g, " --")
    .split(/[\s-]+/)
    .filter((s) => /[a-zA-Z]/.test(s.normalize("NFD")));
  const system = ACCENT_TONE_SYSTEMS[accentId];
  let headIdx = parts.length - 1;
  while (headIdx > 0 && parts[headIdx].startsWith("--")) headIdx -= 1;

  return parts.map((part, idx) => {
    const info = parseTailoTone(part);
    let slot = system.tones.find((t) => t.num === info.toneNum);
    if (!slot?.citation && accentId === "quanzhou" && info.toneNum === 7) {
      slot = system.tones.find((t) => t.num === 3);
    }
    const citation = slot?.citation ?? "33";
    let sandhi = slot?.sandhi ?? citation;
    if (info.toneNum === 4 && info.isGlottal) {
      sandhi = accentId === "amoy" ? "21" : accentId === "quanzhou" ? "5" : "53";
    }
    const isFinal = idx === headIdx;
    return {
      contour: isFinal || info.isNeutral ? citation : sandhi,
      isChecked: info.isChecked,
      isPhraseFinal: isFinal,
    };
  });
}

/* ============================================================================
 * 索引构建（自动融合核心教育部词典 + 全部台闽地名及其古称／市县区镇别名）
 * ========================================================================== */

const PLACE_DICT_ENTRIES: DictEntryRaw[] = MINNAN_PLACES.map((p) => ({
  zh: p.zh,
  altZh: p.altZh,
  hanzi: p.hanzi,
  tailo: p.tailo,
  pos: "地名",
  note: p.oldName ? `古称：${p.oldName}。${p.note}` : p.note,
  quanzhou: p.quanzhou,
  zhangzhou: p.zhangzhou,
}));

export const MERGED_DICT_COUNT = CORE_DICT.length + PLACE_DICT_ENTRIES.length;

/** 精确地名快速查找索引（涵盖 161 处台闽地名及词库中全部国内外／古地名，供查词时「不刻意做词典对照」） */
const exactPlaceLookup = new Map<string, PlaceEntry>();
const exactPlaceRomanLookup = new Map<string, PlaceEntry>();
const knownPlaceShortNames = new Set<string>();

function addPlaceAlias(key: string, place: PlaceEntry) {
  const clean = key.trim();
  if (!clean) return;
  const simp = tradToSimp(clean).toLowerCase();
  if (!exactPlaceLookup.has(simp)) exactPlaceLookup.set(simp, place);
  const trad = simpToTrad(clean).toLowerCase();
  if (!exactPlaceLookup.has(trad)) exactPlaceLookup.set(trad, place);
  if (/^[\u4e00-\u9fff]{2,4}$/.test(simp)) {
    knownPlaceShortNames.add(simp);
  }
}

for (const p of MINNAN_PLACES) {
  addPlaceAlias(p.zh, p);
  addPlaceAlias(p.hanzi, p);
  if (p.altZh) p.altZh.forEach((a) => addPlaceAlias(a, p));
  if (p.oldName) {
    p.oldName
      .split(/[\/／、]/)
      .map((s) => s.replace(/[（(][^）)]*[）)]/g, "").trim())
      .filter((s) => s.length >= 2)
      .forEach((o) => addPlaceAlias(o, p));
  }
  const tlKey = stripToneMarks(p.tailo).replace(/--/g, "-").trim();
  const pojKey = stripToneMarks(tailoToPoj(p.tailo)).replace(/--/g, "-").trim();
  if (tlKey && !exactPlaceRomanLookup.has(tlKey)) exactPlaceRomanLookup.set(tlKey, p);
  if (pojKey && !exactPlaceRomanLookup.has(pojKey)) exactPlaceRomanLookup.set(pojKey, p);
}

for (const entry of CORE_DICT) {
  if (entry.pos !== "地名") continue;
  const synthetic: PlaceEntry = {
    id: `core-place-${entry.zh}`,
    zh: entry.zh,
    altZh: entry.altZh,
    hanzi: entry.hanzi,
    tailo: entry.tailo,
    region: "fujian-other",
    regionLabel: "地名",
    quanzhou: entry.quanzhou,
    zhangzhou: entry.zhangzhou,
    note: entry.note ?? "专有地名，保留原名并按闽南语习惯音读。",
    sampleZh: `有机会我想去${entry.zh}走走看看。`,
  };
  addPlaceAlias(entry.zh, synthetic);
  addPlaceAlias(entry.hanzi, synthetic);
  if (entry.altZh) entry.altZh.forEach((a) => addPlaceAlias(a, synthetic));
}

/** 判断一个独立输入词是否为地名（若是则返回地名信息，查词时将跳过刻意词典对照） */
export function findPlaceByQuery(rawQuery: string): PlaceEntry | null {
  const clean = rawQuery.trim();
  if (!clean || clean.length > 24) return null;
  if (/[，。！？；,.!?;\n]/.test(clean)) return null;
  const key = clean.toLowerCase();
  const byHan =
    exactPlaceLookup.get(key) ?? exactPlaceLookup.get(tradToSimp(key));
  if (byHan) return byHan;
  const rom = stripToneMarks(clean).replace(/--/g, "-").trim();
  return exactPlaceRomanLookup.get(rom) ?? null;
}

const zhForwardMap = new Map<string, DictEntryRaw>();
let maxZhKeyLen = 1;

const nanHanziMap = new Map<string, DictEntryRaw>();
let maxNanHanziLen = 1;

function registerZhKey(key: string, entry: DictEntryRaw) {
  const k = tradToSimp(key.trim());
  if (!k) return;
  if (!zhForwardMap.has(k)) {
    zhForwardMap.set(k, entry);
    if (k.length > maxZhKeyLen) maxZhKeyLen = k.length;
  }
}

// 优先注册完整地名（保证艋舺/打狗/基隆/泉州西街/鹿港/安海/漳浦等精确优先匹配）
const travel:DictEntryRaw[]=[["各位","各位","kok-uī"],["旅客","旅客","lí-kheh"],["下一站","下一站","ē tsi̍t tsām"],["站起来","徛起來","khiā khí-lâi"],["站着","徛咧","khiā--leh"]].map(([zh,hanzi,tailo])=>({zh,hanzi,tailo}));
for (const entry of [...PLACE_DICT_ENTRIES,...travel, ...CORE_DICT]) {
  registerZhKey(entry.zh, entry);
  if (entry.altZh) {
    for (const alt of entry.altZh) registerZhKey(alt, entry);
  }
  const hanKeys = [entry.hanzi, tradToSimp(entry.hanzi)];
  for (const hk of hanKeys) {
    const clean = hk.trim();
    if (clean && !nanHanziMap.has(clean)) {
      nanHanziMap.set(clean, entry);
      if (clean.length > maxNanHanziLen) maxNanHanziLen = clean.length;
    }
  }
}

/* ============================================================================
 * 翻译输出数据结构
 * ========================================================================== */

export type TokenSource =
  | "local-dict"
  | "place"
  | "moe-live"
  | "char-dict"
  | "unmatched"
  | "punct";

export interface SyllableSandhi {
  tailo: string;
  toneNum: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  citation: string;
  actual: string;
  shifted: boolean;
  isChecked: boolean;
}

export interface TranslatedToken {
  sourceText: string;
  hanzi: string;
  tailo: string;
  poj: string;
  mandarinGloss: string;
  source: TokenSource;
  pos?: string;
  note?: string;
  accentVariant?: string;
  moeId?: string;
  pauseAfter?: "none" | "word" | "comma" | "period";
  syllables: SyllableSandhi[];
}

export interface BilingualSentence {
  index: number;
  paragraphIndex: number;
  sourceSentence: string;
  hanzi: string;
  tailo: string;
  poj: string;
  tokenStart: number;
  tokenEnd: number;
  segmentIndex: number;
}

export interface TranslationResult {
  direction: "zh-to-nan" | "nan-to-zh";
  accentId: DialectAccentId;
  input: string;
  outputHanzi: string;
  outputTailo: string;
  /** 标准 NFC 臺羅 KIP 文本，直接供台湾媠声自然整段朗读 */
  speechTailo: string;
  outputPoj: string;
  outputNumeric: string;
  outputMandarin: string;
  tokens: TranslatedToken[];
  /** 按自然句界切分的双语对照句列（供「畅读全文」与「逐句双语」流畅阅读） */
  sentences: BilingualSentence[];
  /** 已按段落／句界切分好的自然纯臺羅朗读队列（每段 ≤165 字符，供连贯播报） */
  segments: ParagraphSegment[];
  coverage: number;
  resolvedRegister: ResolvedRegister;
  disambiguations: DisambiguationTrace[];
  purity: PurityReport;
  placeHits: string[];
  placeTuples: { source: string; hanzi: string; tailo: string }[];
  unmatchedWords: string[];
  grammarNotes: string[];
}

const PUNCT_REGEX = /^[0-9\s.,!?;:'"()[\]{}，。！？；：、（）「」『』《》【】—…\-~·]+$/;
const PERIOD_PUNCT_REGEX = /[.!?。！？；;]/;
const COMMA_PUNCT_REGEX = /[,，、:：—…]/;

function computeSyllableSandhi(
  tailo: string,
  isPhraseEnd: boolean,
  accentId: DialectAccentId
): SyllableSandhi[] {
  if (!tailo) return [];
  const rawParts = tailo
    .replace(/--/g, " --")
    .split(/[\s-]+/)
    .filter((s) => /[a-zA-Z]/.test(s.normalize("NFD")));
  const system = ACCENT_TONE_SYSTEMS[accentId];

  let headIndex = rawParts.length - 1;
  while (headIndex > 0 && rawParts[headIndex].startsWith("--")) {
    headIndex -= 1;
  }

  return rawParts.map((part, idx) => {
    const info = parseTailoTone(part);
    let slot = system.tones.find((t) => t.num === info.toneNum);
    if (!slot?.citation && accentId === "quanzhou" && info.toneNum === 7) {
      slot = system.tones.find((t) => t.num === 3);
    }
    const citation = slot?.citation ?? "33";
    let sandhi = slot?.sandhi ?? citation;
    if (info.toneNum === 4 && info.isGlottal) {
      sandhi = accentId === "amoy" ? "21" : accentId === "quanzhou" ? "5" : "53";
    }
    const staysCitation = (isPhraseEnd && idx === headIndex) || info.isNeutral;
    const actual = staysCitation ? citation : sandhi;
    return {
      tailo: part.replace(/^--/, ""),
      toneNum: info.toneNum,
      citation,
      actual,
      shifted: !staysCitation && actual !== citation,
      isChecked: info.isChecked,
    };
  });
}

function applyAccentOverride(
  entry: DictEntryRaw,
  accentId: DialectAccentId
): { tailo: string; variant?: string } {
  if (accentId === "quanzhou" && entry.quanzhou) {
    return { tailo: entry.quanzhou, variant: `泉州腔特色：${entry.quanzhou}` };
  }
  if (accentId === "zhangzhou" && entry.zhangzhou) {
    return { tailo: entry.zhangzhou, variant: `漳州腔特色：${entry.zhangzhou}` };
  }
  return { tailo: entry.tailo };
}

function buildStandardKipSpeechTailo(tokens: TranslatedToken[]): string {
  const out: string[] = [];
  for (const tk of tokens) {
    if (tk.source === "punct") {
      const p = tk.tailo.trim();
      if (/\n/.test(tk.sourceText)) {
        if (out.length > 0 && !/[.!?;,]$/.test(out[out.length - 1])) {
          out[out.length - 1] += ".";
        }
      } else if (out.length > 0 && /^[,!?;:.]/.test(p)) {
        out[out.length - 1] += p[0];
      }
      continue;
    }
    if (!tk.tailo) continue;
    const piece = tk.tailo.trim();
    if (piece.startsWith("--") && out.length > 0) {
      out[out.length - 1] += piece;
    } else {
      out.push(piece);
    }
  }
  return sanitizeTailoForTts(out.join(" "));
}

function buildSegmentsFromTokens(tokens: TranslatedToken[]): ParagraphSegment[] {
  return buildParagraphSegments(
    tokens.map((tk, idx) => ({
      tokenIndex: idx,
      hanzi: tk.hanzi,
      tailo: tk.tailo,
      moeId: tk.moeId,
      pauseAfter: tk.pauseAfter,
      isPunct: tk.source === "punct",
      rawPunct: tk.source === "punct" ? tk.sourceText : undefined,
      toneContours: tk.syllables.map((s, sIdx) => ({
        contour: s.actual,
        isChecked: s.isChecked,
        isPhraseFinal:
          sIdx === tk.syllables.length - 1 &&
          (tk.pauseAfter === "comma" || tk.pauseAfter === "period"),
      })),
    }))
  );
}

/** 按自然句界与换行构建双语对照句列，尽量保留用户原句并绑定各自所属的音频播放段落序号 */
function buildBilingualSentences(
  tokens: TranslatedToken[],
  segments: ParagraphSegment[],
  rawInput = ""
): BilingualSentence[] {
  const tokenToSegment = new Map<number, number>();
  for (const seg of segments) {
    for (const ti of seg.tokenIndices) {
      tokenToSegment.set(ti, seg.index);
    }
  }

  const sentences: BilingualSentence[] = [];
  let start = 0;
  let paragraphIndex = 0;

  const flush = (endExclusive: number, incPara: boolean) => {
    const slice = tokens.slice(start, endExclusive);
    const hasContent = slice.some((t) => t.source !== "punct");
    if (hasContent) {
      const sourceSentence = slice.map((t) => t.sourceText).join("").trim();
      const hanzi = slice.map((t) => t.hanzi).join("").trim();
      const tailoRaw = buildStandardKipSpeechTailo(slice);
      const tailo = tailoRaw
        ? tailoRaw.charAt(0).toUpperCase() + tailoRaw.slice(1)
        : "";
      let segmentIndex = 0;
      for (let k = start; k < endExclusive; k++) {
        const mapped = tokenToSegment.get(k);
        if (mapped !== undefined) {
          segmentIndex = mapped;
          break;
        }
      }
      sentences.push({
        index: sentences.length,
        paragraphIndex,
        sourceSentence,
        hanzi,
        tailo,
        poj: tailoToPoj(tailo),
        tokenStart: start,
        tokenEnd: endExclusive,
        segmentIndex,
      });
    }
    start = endExclusive;
    if (incPara) paragraphIndex += 1;
  };

  for (let i = 0; i < tokens.length; i++) {
    const tk = tokens[i];
    if (tk.source !== "punct") continue;
    if (/\n/.test(tk.sourceText)) {
      flush(i, true);
      start = i + 1;
    } else if (PERIOD_PUNCT_REGEX.test(tk.sourceText)) {
      flush(i + 1, false);
    }
  }
  flush(tokens.length, false);

  const rawSentences = rawInput
    .trim()
    .split(/\n+|(?<=[。！？；.!?;])\s*/)
    .map((s) => s.trim())
    .filter((s) => /[\u3400-\u9FFFA-Za-z0-9]/.test(s));
  if (rawSentences.length === sentences.length) {
    sentences.forEach((s, idx) => {
      s.sourceSentence = rawSentences[idx];
    });
  }

  return sentences;
}

/** 从在线萌典华→台 xrefs 缓存 + 台语词条缓存中解析真实台语词汇与经过挑选的口语读音 */
function lookupOnlineTaigiForMandarin(
  tradWord: string,
  liveMoeCache: Record<string, MoeDictEntry | null>,
  liveXrefCache: Record<string, string[]>
): { entry: MoeDictEntry; tailo: string; id: string; viaXref: boolean } | null {
  // 1. 优先看官方华语辞典跨典对照 xrefs（如 颱風→風颱、冰箱→電冰箱、腳踏車→跤踏車）
  const xrefWords = liveXrefCache[tradWord];
  if (xrefWords && xrefWords.length > 0) {
    for (const candidate of xrefWords) {
      const target = liveMoeCache[candidate];
      const het = pickBestHeteronym(target);
      if (target && het?.tailo) {
        return {
          entry: target,
          tailo: het.tailo.split(/\s*\/\s*/)[0].trim(),
          id: het.id,
          viaXref: true,
        };
      }
    }
  }
  // 2. 次选台华共同词直查 moedict.tw/t/<tradWord>.json（优先口语白读/替读）
  const direct = liveMoeCache[tradWord];
  const het = pickBestHeteronym(direct);
  if (direct && het?.tailo) {
    return {
      entry: direct,
      tailo: het.tailo.split(/\s*\/\s*/)[0].trim(),
      id: het.id,
      viaXref: false,
    };
  }
  return null;
}

/** 自由句子／段落翻译：普通话 → 闽南话（语境语义消歧 + 体裁文白感知 + 161 台闽地名 + 全量 11,762 字与 53k 复合词） */
export function translateMandarinToMinnan(
  rawInput: string,
  accentId: DialectAccentId,
  liveMoeCache: Record<string, MoeDictEntry | null> = {},
  liveXrefCache: Record<string, string[]> = {},
  registerPref: RegisterPreference = "auto"
): TranslationResult {
  if (!rawInput.trim()) {
    return {
      direction: "zh-to-nan",
      accentId,
      input: "",
      outputHanzi: "",
      outputTailo: "",
      speechTailo: "",
      outputPoj: "",
      outputNumeric: "",
      outputMandarin: "",
      tokens: [],
      sentences: [],
      segments: [],
      coverage: 100,
      resolvedRegister: "colloquial",
      disambiguations: [],
      purity: { level: "idiomatic", label: "地道台闽用字", leaks: [] },
      placeHits: [],
      placeTuples: [],
      unmatchedWords: [],
      grammarNotes: [],
    };
  }

  const simpInput = Array.from(rawInput.trim(), ch => { const simple = tradToSimp(ch); return simple !== ch && !lookupInlineHanzi(simple) && lookupInlineHanzi(ch) ? ch : simple; }).join("");
  const resolvedRegister = detectTextRegister(simpInput, registerPref);
  const { rewritten: normalized, traces: disambiguations } =
    applySemanticRewrites(simpInput, resolvedRegister, knownPlaceShortNames);
  const notes = disambiguations.map((t) => `${t.rule}：${t.source} → ${t.resolvedHanzi}`);
  const rawTokens: Omit<TranslatedToken, "syllables" | "pauseAfter">[] = [];
  let i = 0;

  while (i < normalized.length) {
    const ch = String.fromCodePoint(normalized.codePointAt(i)!);

    // 0. 消费由语义消歧引擎锁定的 ⟪T:hanzi|tailo|label⟫ 槽位（绝不被字面单字覆盖）
    if (ch === "⟪") {
      const slotMatch = normalized.slice(i).match(SEMANTIC_SLOT_RE);
      if (slotMatch) {
        const [full, hz, tl, lbl] = slotMatch;
        const cleanTl = tl.trim();
        const comp = lookupCompoundHeadword(hz);
        const live = liveMoeCache[hz];
        const verifiedId =
          pickBestHeteronym(live, cleanTl)?.id ??
          (comp?.moeId &&
          stripToneMarks(comp.tailo).replace(/--/g, "-") ===
            stripToneMarks(cleanTl).replace(/--/g, "-")
            ? comp.moeId
            : undefined);
        rawTokens.push({
          sourceText: hz,
          hanzi: hz,
          tailo: cleanTl,
          poj: tailoToPoj(cleanTl),
          mandarinGloss: hz,
          source: "local-dict",
          pos: lbl || "语义消歧",
          note: lbl ? `语境语义消歧：${lbl}` : undefined,
          moeId: verifiedId,
        });
        i += full.length;
        continue;
      }
    }

    if (PUNCT_REGEX.test(ch)) {
      let j = i + 1;
      while (j < normalized.length && PUNCT_REGEX.test(normalized[j])) j++;
      const p = normalized.slice(i, j);
      rawTokens.push({
        sourceText: p,
        hanzi: p,
        tailo: p
          .replace(/，/g, ", ")
          .replace(/。/g, ". ")
          .replace(/？/g, "? ")
          .replace(/！/g, "! ")
          .replace(/；/g, "; ")
          .replace(/、/g, ", "),
        poj: p,
        mandarinGloss: p,
        source: "punct",
      });
      i = j;
      continue;
    }

    // 古诗／文言文体：采用唐宋文读雅音层，保持典雅正字不转成白话口语词
    if (resolvedRegister === "literary") {
      const tradChar = simpToTrad(ch);
      const litTailo = LITERARY_CHAR_READINGS[tradChar];
      if (litTailo) {
        rawTokens.push({
          sourceText: ch,
          hanzi: tradChar,
          tailo: litTailo,
          poj: tailoToPoj(litTailo),
          mandarinGloss: ch,
          source: "local-dict",
          pos: "诗文文读",
        });
        i += ch.length;
        continue;
      }
      const inlineHit = lookupInlineHanzi(ch);
      rawTokens.push({
        sourceText: ch,
        hanzi: inlineHit?.hanzi ?? tradChar,
        tailo: inlineHit?.tailo ?? "",
        poj: inlineHit ? tailoToPoj(inlineHit.tailo) : "",
        mandarinGloss: ch,
        source: inlineHit ? "char-dict" : "unmatched",
        pos: inlineHit ? "诗文文读" : undefined,
      });
      i += ch.length;
      continue;
    }

    let matched: DictEntryRaw | null = null;
    let matchedLen = 0;
    const nextSlotIdx = normalized.indexOf("⟪", i);
    const maxSpan =
      nextSlotIdx === -1 ? normalized.length - i : nextSlotIdx - i;
    const limit = Math.min(maxZhKeyLen, maxSpan);
    for (let len = limit; len >= 1; len--) {
      const slice = normalized.slice(i, i + len);
      const hit = slice==="站" && i>0 && /(?:一|終點|终点|火车|厦门|北|南|东|西|州|港|站台|车|地铁|高铁)$/.test(normalized.slice(0,i)) ? {zh:"站",hanzi:"站",tailo:"tsām",pos:"名词"} as DictEntryRaw : zhForwardMap.get(slice);
      if (hit) {
        if (len === 1) {
          let multiResolved = false;
          for (let mLen = Math.min(4, maxSpan); mLen >= 2; mLen--) {
            const sub = normalized.slice(i, i + mLen);
            // 保护地名子串，不拆坏也不强制华→台改写
            if (exactPlaceLookup.has(sub)) break;
            const tradSub = simpToTrad(sub);
            const onlineHit = lookupOnlineTaigiForMandarin(
              tradSub,
              liveMoeCache,
              liveXrefCache
            );
            if (onlineHit) {
              const { entry, tailo, id, viaXref } = onlineHit;
              const het = pickBestHeteronym(entry, tailo);
              rawTokens.push({
                sourceText: sub,
                hanzi: entry.title,
                tailo,
                poj: tailoToPoj(tailo),
                mandarinGloss: sub,
                source: "moe-live",
                pos: viaXref ? "教典华→台" : het?.definitions[0]?.type || "教典共同词",
                note: het?.definitions[0]?.gloss,
                moeId: id || undefined,
              });
              i += mLen;
              matchedLen = -1;
              multiResolved = true;
              break;
            }

            const hoabunHit = lookupMoeHoaBunWord(sub);
            if (hoabunHit) {
              rawTokens.push({
                sourceText: sub,
                hanzi: hoabunHit.hanzi,
                tailo: hoabunHit.tailo,
                poj: tailoToPoj(hoabunHit.tailo),
                mandarinGloss: sub,
                source: "moe-live",
                pos: "教育部华→台",
                moeId: hoabunHit.moeId,
              });
              i += mLen;
              matchedLen = -1;
              multiResolved = true;
              break;
            }

            const compHit = lookupCompoundHeadword(tradSub);
            if (compHit) {
              rawTokens.push({
                sourceText: sub,
                hanzi: compHit.hanzi,
                tailo: compHit.tailo,
                poj: tailoToPoj(compHit.tailo),
                mandarinGloss: sub,
                source: "moe-live",
                pos: compHit.moeId ? "教典词目" : "词库连读",
                moeId: compHit.moeId,
              });
              i += mLen;
              matchedLen = -1;
              multiResolved = true;
              break;
            }
          }
          if (multiResolved) break;
        }
        matched = hit;
        matchedLen = len;
        break;
      }
    }

    if (matchedLen === -1) continue;

    if (matched) {
      const srcSlice = normalized.slice(i, i + matchedLen);
      const liveEntry = liveMoeCache[matched.hanzi];
      const { tailo, variant } = applyAccentOverride(matched, accentId);
      const matchedHet = pickBestHeteronym(liveEntry, matched.tailo);
      // 优先使用同源离线 MOE 复合词／单字 R2 ID（须与译文臺羅一致，绝不串台）
      let verifiedId = matchedHet?.id || undefined;
      if (!verifiedId && matched.pos !== "地名") {
        const comp = lookupCompoundHeadword(matched.hanzi);
        if (
          comp?.moeId &&
          stripToneMarks(comp.tailo).replace(/--/g, "-") ===
            stripToneMarks(matched.tailo).replace(/--/g, "-")
        ) {
          verifiedId = comp.moeId;
        } else if (matched.hanzi.length === 1) {
          const atl = lookupAtlasCharSync(matched.hanzi);
          if (
            atl?.moeId &&
            atl.primaryTailo.normalize("NFC") === (matched.tailo)
          ) {
            verifiedId = atl.moeId;
          }
        }
      }
      rawTokens.push({
        sourceText: srcSlice,
        hanzi: matched.hanzi,
        tailo,
        poj: tailoToPoj(tailo),
        mandarinGloss: srcSlice,
        source: matched.pos === "地名" ? "place" : "local-dict",
        pos: matched.pos ?? matchedHet?.definitions[0]?.type,
        note: matched.note ?? matchedHet?.definitions[0]?.gloss,
        accentVariant: variant,
        moeId: verifiedId,
      });
      i += matchedLen;
      continue;
    }

    let resolvedMultiOrSingle = false;
    for (let mLen = Math.min(4, maxSpan); mLen >= 2; mLen--) {
      const sub = normalized.slice(i, i + mLen);
      const tradSub = simpToTrad(sub);
      const online = lookupOnlineTaigiForMandarin(
        tradSub,
        liveMoeCache,
        liveXrefCache
      );
      if (online) {
        const het = pickBestHeteronym(online.entry, online.tailo);
        rawTokens.push({
          sourceText: sub,
          hanzi: online.entry.title,
          tailo: online.tailo,
          poj: tailoToPoj(online.tailo),
          mandarinGloss: sub,
          source: "moe-live",
          pos: online.viaXref ? "教典华→台" : het?.definitions[0]?.type || "教典词目",
          note: het?.definitions[0]?.gloss,
          moeId: online.id || undefined,
        });
        i += mLen;
        resolvedMultiOrSingle = true;
        break;
      }

      const hoabunHit = lookupMoeHoaBunWord(sub);
      if (hoabunHit) {
        rawTokens.push({
          sourceText: sub,
          hanzi: hoabunHit.hanzi,
          tailo: hoabunHit.tailo,
          poj: tailoToPoj(hoabunHit.tailo),
          mandarinGloss: sub,
          source: "moe-live",
          pos: "教育部华→台",
          moeId: hoabunHit.moeId,
        });
        i += mLen;
        resolvedMultiOrSingle = true;
        break;
      }

      const compHit = lookupCompoundHeadword(tradSub);
      if (compHit) {
        rawTokens.push({
          sourceText: sub,
          hanzi: compHit.hanzi,
          tailo: compHit.tailo,
          poj: tailoToPoj(compHit.tailo),
          mandarinGloss: sub,
          source: "moe-live",
          pos: compHit.moeId ? "教典词目" : "词库连读",
          moeId: compHit.moeId,
        });
        i += mLen;
        resolvedMultiOrSingle = true;
        break;
      }
    }
    if (resolvedMultiOrSingle) continue;

    // 单字级全量映射：在线萌典缓存 → 同步离线 11,762 字全表（100% GB2312 一级字全覆盖）
    const tradChar = simpToTrad(ch);
    const liveSingle = lookupOnlineTaigiForMandarin(tradChar, liveMoeCache, {});
    if (liveSingle) {
      const het = pickBestHeteronym(liveSingle.entry, liveSingle.tailo);
      rawTokens.push({
        sourceText: ch,
        hanzi: liveSingle.entry.title,
        tailo: liveSingle.tailo,
        poj: tailoToPoj(liveSingle.tailo),
        mandarinGloss: ch,
        source: "char-dict",
        pos: "单字全表",
        note: het?.definitions[0]?.gloss,
        moeId: liveSingle.id || undefined,
      });
      i += ch.length;
      continue;
    }

    const inlineHit = lookupInlineHanzi(ch);
    if (inlineHit) {
      const atl = lookupAtlasCharSync(inlineHit.hanzi);
      const matchedId =
        atl?.moeId &&
        atl.primaryTailo.normalize("NFC") === (inlineHit.tailo)
          ? atl.moeId
          : undefined;
      rawTokens.push({
        sourceText: ch,
        hanzi: inlineHit.hanzi,
        tailo: inlineHit.tailo,
        poj: tailoToPoj(inlineHit.tailo),
        mandarinGloss: ch,
        source: "char-dict",
        pos: atl ? HANZI_SOURCE_LABELS[atl.source] : "全字库字音",
        note: atl ? `全字库读音：${atl.readings}（普：${atl.pinyin}）` : undefined,
        moeId: matchedId,
      });
      i += ch.length;
      continue;
    }

    rawTokens.push({
      sourceText: ch,
      hanzi: tradChar,
      tailo: "",
      poj: "",
      mandarinGloss: ch,
      source: "unmatched",
    });
    i += ch.length;
  }

  const tokens: TranslatedToken[] = rawTokens.map((tk, idx) => {
    if (tk.source === "punct" || !tk.tailo) {
      return { ...tk, syllables: [], pauseAfter: "none" };
    }
    const next = rawTokens[idx + 1];
    let pauseAfter: TranslatedToken["pauseAfter"] = "word";
    if (!next) {
      pauseAfter = "period";
    } else if (next.source === "punct") {
      if (PERIOD_PUNCT_REGEX.test(next.sourceText)) pauseAfter = "period";
      else if (COMMA_PUNCT_REGEX.test(next.sourceText)) pauseAfter = "comma";
    } else if (next.tailo.startsWith("--")) {
      pauseAfter = "none";
    }
    const isPhraseEnd =
      pauseAfter === "period" || pauseAfter === "comma" || next?.tailo.startsWith("--");
    return {
      ...tk,
      pauseAfter,
      syllables: computeSyllableSandhi(tk.tailo, Boolean(isPhraseEnd), accentId),
    };
  });

  const outputHanzi = tokens.map((t) => t.hanzi).join("");
  const tailoPieces: string[] = [];
  for (const tk of tokens) {
    if (tk.source === "punct") {
      const p = tk.tailo.trim();
      if (tailoPieces.length > 0 && /^[,!?;:.]/.test(p)) {
        tailoPieces[tailoPieces.length - 1] += p;
      } else if (p) {
        tailoPieces.push(p);
      }
    } else if (tk.tailo) {
      if (tk.tailo.startsWith("--") && tailoPieces.length > 0) {
        tailoPieces[tailoPieces.length - 1] += tk.tailo;
      } else {
        tailoPieces.push(tk.tailo);
      }
    } else {
      tailoPieces.push(`[${tk.hanzi}]`);
    }
  }

  const outputTailoRaw = tailoPieces.join(" ").replace(/\s+/g, " ").trim();
  const outputTailo = outputTailoRaw
    ? outputTailoRaw.replace(
        /(^|[.!?]\s+)([a-z\u00e0-\u024f\u1e00-\u1eff])/gi,
        (_, lead: string, ch: string) => `${lead}${ch.toUpperCase()}`
      )
    : "";

  const contentTokens = tokens.filter((t) => t.source !== "punct");
  const matchedTokens = contentTokens.filter((t) => t.source !== "unmatched");
  const coverage =
    contentTokens.length === 0
      ? 100
      : Math.round((matchedTokens.length / contentTokens.length) * 100);

  const placeTuples: { source: string; hanzi: string; tailo: string }[] = [];
  const seenPlaceKey = new Set<string>();
  for (const t of contentTokens) {
    if (t.source !== "place" || seenPlaceKey.has(t.sourceText)) continue;
    seenPlaceKey.add(t.sourceText);
    placeTuples.push({ source: t.sourceText, hanzi: t.hanzi, tailo: t.tailo });
  }
  const placeHits = Array.from(
    new Set(placeTuples.map((p) => `${p.hanzi} ${p.tailo}`))
  );
  const unmatchedWords = Array.from(
    new Set(contentTokens.filter((t) => t.source === "unmatched").map((t) => t.hanzi))
  );

  const purity = detectMandarinInterference(
    outputHanzi,
    resolvedRegister,
    placeTuples.map((p) => p.hanzi)
  );
  const segments = buildSegmentsFromTokens(tokens);

  return {
    direction: "zh-to-nan",
    accentId,
    input: rawInput,
    outputHanzi,
    outputTailo,
    speechTailo: buildStandardKipSpeechTailo(tokens),
    outputPoj: tailoToPoj(outputTailo),
    outputNumeric: tailoToNumeric(outputTailo),
    outputMandarin: rawInput.trim(),
    tokens,
    sentences: buildBilingualSentences(tokens, segments, rawInput),
    segments,
    coverage,
    resolvedRegister,
    disambiguations,
    purity,
    placeHits,
    placeTuples,
    unmatchedWords,
    grammarNotes: notes.slice(0, 3),
  };
}

/** 反向翻译：闽南话（推荐汉字 / 臺羅 / 白話字）→ 普通话 */
export function translateMinnanToMandarin(
  rawInput: string,
  accentId: DialectAccentId,
  liveMoeCache: Record<string, MoeDictEntry | null> = {}
): TranslationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      direction: "nan-to-zh",
      accentId,
      input: "",
      outputHanzi: "",
      outputTailo: "",
      speechTailo: "",
      outputPoj: "",
      outputNumeric: "",
      outputMandarin: "",
      tokens: [],
      sentences: [],
      segments: [],
      coverage: 100,
      resolvedRegister: "colloquial",
      disambiguations: [],
      purity: { level: "idiomatic", label: "地道台闽用字", leaks: [] },
      placeHits: [],
      placeTuples: [],
      unmatchedWords: [],
      grammarNotes: [],
    };
  }

  const rawTokens: Omit<TranslatedToken, "syllables" | "pauseAfter">[] = [];
  const parsed = readHokkien(trimmed);
  if (/[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]/.test(trimmed) || parsed.choices.length) {
    for (const word of parsed.words) {
      const punct=PUNCT_REGEX.test(word.han);
      rawTokens.push({sourceText:word.han,hanzi:word.han,tailo:word.tl,poj:tailoToPoj(word.tl),
        mandarinGloss:word.zh,source:punct?"punct":parsed.missing.includes(word.han)?"unmatched":"local-dict"});
    }
  } else {
    let i = 0;
    while (i < trimmed.length) {
      const ch = String.fromCodePoint(trimmed.codePointAt(i)!);
      if (PUNCT_REGEX.test(ch)) {
        let j = i + 1;
        while (j < trimmed.length && PUNCT_REGEX.test(trimmed[j])) j++;
        const p = trimmed.slice(i, j);
        rawTokens.push({
          sourceText: p,
          hanzi: p,
          tailo: p
            .replace(/，/g, ", ")
            .replace(/。/g, ". ")
            .replace(/？/g, "? ")
            .replace(/！/g, "! "),
          poj: p,
          mandarinGloss: p,
          source: "punct",
        });
        i = j;
        continue;
      }

      let hit: DictEntryRaw | null = null;
      let hitLen = 0;
      for (let len = Math.min(maxNanHanziLen, trimmed.length - i); len >= 1; len--) {
        const slice = trimmed.slice(i, i + len);
        const found = nanHanziMap.get(slice) ?? nanHanziMap.get(simpToTrad(slice));
        if (found) {
          hit = found;
          hitLen = len;
          break;
        }
      }

      if (hit) {
        const src = trimmed.slice(i, i + hitLen);
        const live = liveMoeCache[hit.hanzi];
        rawTokens.push({
          sourceText: src,
          hanzi: hit.hanzi,
          tailo: hit.tailo,
          poj: tailoToPoj(hit.tailo),
          mandarinGloss: hit.zh,
          source: hit.pos === "地名" ? "place" : "local-dict",
          pos: hit.pos,
          note: hit.note ?? pickBestHeteronym(live, hit.tailo)?.definitions[0]?.gloss,
          moeId: pickBestHeteronym(live, hit.tailo)?.id || undefined,
        });
        i += hitLen;
        continue;
      }

      const trad = simpToTrad(ch);
      const live = liveMoeCache[trad];
      const het = pickBestHeteronym(live);
      if (live && het) {
        const firstGloss = (het.definitions[0]?.gloss ?? trad)
          .split(/[。；、，]/)[0]
          .slice(0, 8);
        const firstTailo = het.tailo.split(" / ")[0].trim();
        rawTokens.push({
          sourceText: ch,
          hanzi: live.title,
          tailo: firstTailo,
          poj: tailoToPoj(firstTailo),
          mandarinGloss: firstGloss || trad,
          source: "moe-live",
          pos: het.definitions[0]?.type,
          note: het.definitions[0]?.gloss,
          moeId: het.id || undefined,
        });
      } else {
        const inlineHit = lookupInlineHanzi(ch);
        if (inlineHit) {
          rawTokens.push({
            sourceText: ch,
            hanzi: inlineHit.hanzi,
            tailo: inlineHit.tailo,
            poj: tailoToPoj(inlineHit.tailo),
            mandarinGloss: tradToSimp(ch),
            source: "char-dict",
            pos: "全字库字音",
          });
        } else {
          rawTokens.push({
            sourceText: ch,
            hanzi: trad,
            tailo: "",
            poj: "",
            mandarinGloss: ch,
            source: "unmatched",
          });
        }
      }
      i += ch.length;
    }
  }

  const tokens: TranslatedToken[] = rawTokens.map((tk, idx) => {
    if (tk.source === "punct" || !tk.tailo) {
      return { ...tk, syllables: [], pauseAfter: "none" };
    }
    const next = rawTokens[idx + 1];
    let pauseAfter: TranslatedToken["pauseAfter"] = "word";
    if (!next || PERIOD_PUNCT_REGEX.test(next.sourceText)) pauseAfter = "period";
    else if (COMMA_PUNCT_REGEX.test(next.sourceText)) pauseAfter = "comma";
    return {
      ...tk,
      pauseAfter,
      syllables: computeSyllableSandhi(
        tk.tailo,
        pauseAfter === "period" || pauseAfter === "comma",
        accentId
      ),
    };
  });

  const outputMandarin = tokens
    .map((t) => t.mandarinGloss)
    .join("")
    .replace(/\s+/g, " ")
    .trim();
  const outputHanzi = tokens.map((t) => t.hanzi).join("").replace(/\s+/g, "").trim();
  const outputTailo = tokens
    .map((t) => t.tailo)
    .filter(Boolean)
    .join(" ")
    .replace(/\s+([，。！？；：,.!?;:])/g, "$1")
    .trim();

  const content = tokens.filter((t) => t.source !== "punct");
  const matchedCount = content.filter((t) => t.source !== "unmatched").length;
  const coverage =
    content.length === 0 ? 100 : Math.round((matchedCount / content.length) * 100);
  const placeHits = Array.from(
    new Set(content.filter((t) => t.source === "place").map((t) => `${t.hanzi} ${t.tailo}`))
  );

  return {
    direction: "nan-to-zh",
    accentId,
    input: rawInput,
    outputHanzi,
    outputTailo,
    speechTailo: buildStandardKipSpeechTailo(tokens),
    outputPoj: tailoToPoj(outputTailo),
    outputNumeric: tailoToNumeric(outputTailo),
    outputMandarin,
    tokens,
    ...(() => {
      const segments = buildSegmentsFromTokens(tokens);
      return {
        sentences: buildBilingualSentences(tokens, segments),
        segments,
      };
    })(),
    coverage,
    resolvedRegister: "colloquial",
    disambiguations: [],
    purity: { level: "idiomatic", label: "闽→普反向", leaks: [] },
    placeHits,
    placeTuples: [],
    unmatchedWords: Array.from(
      new Set(content.filter((t) => t.source === "unmatched").map((t) => t.hanzi))
    ),
    grammarNotes: [],
  };
}

/**
 * 【两段式确定性转音管线 — 源自 TW-Hokkien-LLM (arXiv:2403.12024)】
 * 当语义 AI 模型（本机 Ollama SARC-Taigi-LLM 或云端大模型）输出纯台语推薦漢字后，
 * 由本地确定性 161 地名 + 53,693 复合词 + 11,762 单字全表精准标注臺羅、白話字、变调与同源 R2 音档，
 * 彻底避免 LLM 直接吐罗马字时出现错误声调或乱码。
 */
export function transliterateTaigiHanziToResult(
  taigiHanzi: string,
  originalMandarin: string,
  accentId: DialectAccentId,
  liveMoeCache: Record<string, MoeDictEntry | null> = {},
  resolvedRegister: ResolvedRegister = "colloquial"
): TranslationResult {
  const clean = taigiHanzi.trim();
  const rawTokens: Omit<TranslatedToken, "syllables" | "pauseAfter">[] = [];
  let i = 0;

  while (i < clean.length) {
    const ch = String.fromCodePoint(clean.codePointAt(i)!);
    if (PUNCT_REGEX.test(ch)) {
      let j = i + 1;
      while (j < clean.length && PUNCT_REGEX.test(clean[j])) j++;
      const p = clean.slice(i, j);
      rawTokens.push({
        sourceText: p,
        hanzi: p,
        tailo: p
          .replace(/，/g, ", ")
          .replace(/。/g, ". ")
          .replace(/？/g, "? ")
          .replace(/！/g, "! ")
          .replace(/；/g, "; ")
          .replace(/、/g, ", "),
        poj: p,
        mandarinGloss: p,
        source: "punct",
      });
      i = j;
      continue;
    }

    // 1. 优先匹配 53,693 条台闽复合词目、地名与内置台语词条（最长匹配）
    let done = false;
    for (let len = Math.min(6, clean.length - i); len >= 1; len--) {
      const slice = clean.slice(i, i + len);
      const tradSlice = simpToTrad(slice);
      if (len >= 2) {
        const placeHit = findPlaceByQuery(slice);
        if (placeHit) {
          const tl =
            accentId === "quanzhou" && placeHit.quanzhou
              ? placeHit.quanzhou
              : accentId === "zhangzhou" && placeHit.zhangzhou
                ? placeHit.zhangzhou
                : placeHit.tailo;
          rawTokens.push({
            sourceText: slice,
            hanzi: placeHit.hanzi,
            tailo: tl,
            poj: tailoToPoj(tl),
            mandarinGloss: placeHit.zh,
            source: "place",
            pos: "地名",
            note: placeHit.note,
          });
          i += len;
          done = true;
          break;
        }
        const comp = lookupCompoundHeadword(tradSlice) ?? lookupCompoundHeadword(slice);
        if (comp) {
          rawTokens.push({
            sourceText: slice,
            hanzi: comp.hanzi,
            tailo: comp.tailo,
            poj: tailoToPoj(comp.tailo),
            mandarinGloss: slice,
            source: "moe-live",
            pos: "AI 语义＋教典标音",
            moeId: comp.moeId,
          });
          i += len;
          done = true;
          break;
        }
      }
      const nanHit = nanHanziMap.get(slice) ?? nanHanziMap.get(tradSlice);
      if (nanHit && (len >= 2 || nanHit.hanzi === slice || nanHit.hanzi === tradSlice)) {
        const live = liveMoeCache[nanHit.hanzi];
        const tl =
          accentId === "quanzhou" && nanHit.quanzhou
            ? nanHit.quanzhou
            : accentId === "zhangzhou" && nanHit.zhangzhou
              ? nanHit.zhangzhou
              : nanHit.tailo;
        rawTokens.push({
          sourceText: slice,
          hanzi: nanHit.hanzi,
          tailo: tl,
          poj: tailoToPoj(tl),
          mandarinGloss: nanHit.zh,
          source: nanHit.pos === "地名" ? "place" : "local-dict",
          pos: "AI 语义",
          moeId: pickBestHeteronym(live, nanHit.tailo)?.id || undefined,
        });
        i += len;
        done = true;
        break;
      }
    }
    if (done) continue;

    // 2. 单字全表（11,762 字）确定性兜底
    const tradChar = simpToTrad(ch);
    if (resolvedRegister === "literary" && LITERARY_CHAR_READINGS[tradChar]) {
      const lit = LITERARY_CHAR_READINGS[tradChar];
      rawTokens.push({
        sourceText: ch,
        hanzi: tradChar,
        tailo: lit,
        poj: tailoToPoj(lit),
        mandarinGloss: ch,
        source: "local-dict",
        pos: "诗文文读",
      });
      i += ch.length;
      continue;
    }
    const inlineHit = lookupInlineHanzi(ch);
    const atl = inlineHit ? lookupAtlasCharSync(inlineHit.hanzi) : null;
    rawTokens.push({
      sourceText: ch,
      hanzi: inlineHit?.hanzi ?? ch,
      tailo: inlineHit?.tailo ?? "",
      poj: inlineHit ? tailoToPoj(inlineHit.tailo) : "",
      mandarinGloss: ch,
      source: inlineHit ? "char-dict" : "unmatched",
      moeId:
        atl?.moeId &&
        inlineHit &&
        atl.primaryTailo.normalize("NFC") === (inlineHit.tailo)
          ? atl.moeId
          : undefined,
    });
    i += ch.length;
  }

  const tokens: TranslatedToken[] = rawTokens.map((tk, idx) => {
    if (tk.source === "punct" || !tk.tailo) {
      return { ...tk, syllables: [], pauseAfter: "none" };
    }
    const next = rawTokens[idx + 1];
    let pauseAfter: TranslatedToken["pauseAfter"] = "word";
    if (!next || PERIOD_PUNCT_REGEX.test(next.sourceText)) pauseAfter = "period";
    else if (COMMA_PUNCT_REGEX.test(next.sourceText)) pauseAfter = "comma";
    else if (next.tailo.startsWith("--")) pauseAfter = "none";
    const isPhraseEnd =
      pauseAfter === "period" || pauseAfter === "comma" || next?.tailo.startsWith("--");
    return {
      ...tk,
      pauseAfter,
      syllables: computeSyllableSandhi(tk.tailo, Boolean(isPhraseEnd), accentId),
    };
  });

  const outputHanzi = tokens.map((t) => t.hanzi).join("");
  const speechTailo = buildStandardKipSpeechTailo(tokens);
  const outputTailo = speechTailo
    ? speechTailo.replace(
        /(^|[.!?]\s+)([a-z\u00e0-\u024f\u1e00-\u1eff])/gi,
        (_, lead: string, c: string) => `${lead}${c.toUpperCase()}`
      )
    : "";
  const contentTokens = tokens.filter((t) => t.source !== "punct");
  const matchedTokens = contentTokens.filter((t) => t.source !== "unmatched");
  const placeTuples = contentTokens
    .filter((t) => t.source === "place")
    .map((t) => ({ source: t.sourceText, hanzi: t.hanzi, tailo: t.tailo }));
  const segments = buildSegmentsFromTokens(tokens);

  return {
    direction: "zh-to-nan",
    accentId,
    input: originalMandarin,
    outputHanzi,
    outputTailo,
    speechTailo,
    outputPoj: tailoToPoj(outputTailo),
    outputNumeric: tailoToNumeric(outputTailo),
    outputMandarin: originalMandarin,
    tokens,
    sentences: buildBilingualSentences(tokens, segments, originalMandarin),
    segments,
    coverage:
      contentTokens.length === 0
        ? 100
        : Math.round((matchedTokens.length / contentTokens.length) * 100),
    resolvedRegister,
    disambiguations: [],
    purity: detectMandarinInterference(
      outputHanzi,
      resolvedRegister,
      placeTuples.map((p) => p.hanzi)
    ),
    placeHits: Array.from(new Set(placeTuples.map((p) => `${p.hanzi} ${p.tailo}`))),
    placeTuples,
    unmatchedWords: Array.from(
      new Set(contentTokens.filter((t) => t.source === "unmatched").map((t) => t.hanzi))
    ),
    grammarNotes: [],
  };
}

/**
 * 收集整句／整段输入中需要向萌典／台湾教育部辞典异步补全的候选词（支持长段落完整翻译）：
 * 1. 未匹配单字及其相邻 2–3 字短语（优先走 api/a/ 官方华→台 xrefs 真正翻译成地道台语）
 * 2. 连续 2 个本地只落到单字兜底的相邻字（尝试合并升级为官方 2 字台语词）
 * 3. 已匹配词条本身（拉取精确萌典 "_" ID，经拼音核对后用于 R2 真人录音）
 */
export function extractMoeCandidates(
  result: TranslationResult,
  limit = 60
): string[] {
  const priority = new Set<string>();
  const secondary = new Set<string>();
  const unmatchedSet = new Set(result.unmatchedWords);

  const simp = tradToSimp(result.input);
  for (let len = 3; len >= 2; len--) {
    for (let i = 0; i <= simp.length - len; i++) {
      const sub = simp.slice(i, i + len);
      if (/^[\u4e00-\u9fff]+$/.test(sub)) {
        const tradSub = simpToTrad(sub);
        if (Array.from(tradSub).some((ch) => unmatchedSet.has(ch))) {
          priority.add(tradSub);
        }
      }
    }
  }
  for (const u of unmatchedSet) {
    priority.add(u);
  }

  // 连续 2 个仅落到单字映射的相邻汉字，尝试查萌典 api/a/ 华→台跨典对照
  for (let i = 0; i < result.tokens.length - 1; i++) {
    const a = result.tokens[i];
    const b = result.tokens[i + 1];
    const aSingle =
      (a.source === "local-dict" || a.source === "char-dict") &&
      a.sourceText.length === 1 &&
      /^[\u4e00-\u9fff]$/.test(a.sourceText);
    const bSingle =
      (b.source === "local-dict" || b.source === "char-dict") &&
      b.sourceText.length === 1 &&
      /^[\u4e00-\u9fff]$/.test(b.sourceText);
    if (aSingle && bSingle) {
      const pair = simpToTrad(a.sourceText + b.sourceText);
      if (a.source === "char-dict" || b.source === "char-dict") {
        priority.add(pair);
      } else {
        secondary.add(pair);
      }
    }
  }

  for (const tk of result.tokens) {
    // 地名保留原名与习惯读音，不主动向教育部辞典发跨典词义对照请求；已有同源 R2 ID 的不再重复抓取
    if (tk.source === "punct" || tk.source === "place" || tk.moeId) continue;
    if (/[\u4e00-\u9fff]/.test(tk.hanzi) && tk.hanzi.length <= 5) {
      secondary.add(tk.hanzi);
    }
  }

  return Array.from(new Set([...priority, ...secondary])).slice(0, limit);
}

/* ============================================================================
 * 单字词「台湾教育部辞典对照翻译」专用接口
 * 规则：若为地名 → 保留原名与习惯读音，不刻意做辞典词义对照；
 *       若为普通词语 → 按教育部辞典（api/a/ 官方华→台 xrefs + t/ 正字音档 + 推荐词库）对照输出。
 * ========================================================================== */

export interface WordContrastOption {
  hanzi: string;
  tailo: string;
  poj: string;
  numeric: string;
  reading: string;
  sourceLabel: string;
  moeId?: string;
  audioUrls: string[];
  gloss?: string;
  note?: string;
}

export type WordContrastResult =
  | {
      kind: "place";
      query: string;
      place: PlaceEntry;
      tailo: string;
      poj: string;
      numeric: string;
    }
  | {
      kind: "word";
      query: string;
      tradQuery: string;
      mandarinDef: string;
      matchBasis: "moe-xref" | "local-moe" | "moe-direct" | "not-found";
      basisLabel: string;
      options: WordContrastOption[];
      moeEntries: MoeDictEntry[];
    };

export async function lookupWordWithMoeContrast(
  rawQuery: string,
  accentId: DialectAccentId
): Promise<WordContrastResult> {
  const query = rawQuery.trim();

  // 1. 优先判定是否为地名 —— 是地名则保留原名与习惯音读，不刻意做辞典对照！
  const place = findPlaceByQuery(query);
  if (place) {
    const tailo =
      accentId === "quanzhou" && place.quanzhou
        ? place.quanzhou
        : accentId === "zhangzhou" && place.zhangzhou
          ? place.zhangzhou
          : place.tailo;
    return {
      kind: "place",
      query,
      place,
      tailo,
      poj: tailoToPoj(tailo),
      numeric: tailoToNumeric(tailo),
    };
  }

  // 2. 普通词语／单字：确保本地全量单字表（11,762 字）与教育部复合词库就绪
  await Promise.all([ensureCompoundsLoaded(), ensureAtlasLoaded()]);

  const tradQuery = simpToTrad(query);
  const simpQuery = tradToSimp(query).toLowerCase();
  const romQuery = stripToneMarks(query).replace(/--/g, "-").trim();
  const offlineHoaBun = lookupMoeHoaBunWord(simpQuery);
  const offlineCompound = lookupCompoundHeadword(tradQuery);
  const offlineAtlasChar =
    Array.from(query).length === 1
      ? lookupAtlasCharSync(query) ?? lookupAtlasCharSync(tradQuery)
      : null;

  const localExact: DictEntryRaw[] = [];
  const seenLocal = new Set<string>();
  for (const item of CORE_DICT) {
    if (item.pos === "地名") continue;
    const hitZh =
      tradToSimp(item.zh).toLowerCase() === simpQuery ||
      Boolean(item.altZh?.some((a) => tradToSimp(a).toLowerCase() === simpQuery));
    const hitHan =
      item.hanzi === query ||
      item.hanzi === tradQuery ||
      tradToSimp(item.hanzi).toLowerCase() === simpQuery;
    const hitRom =
      romQuery.length > 0 &&
      (stripToneMarks(item.tailo).replace(/--/g, "-") === romQuery ||
        stripToneMarks(tailoToPoj(item.tailo)).replace(/--/g, "-") === romQuery);
    if ((hitZh || hitHan || hitRom) && !seenLocal.has(item.hanzi)) {
      seenLocal.add(item.hanzi);
      localExact.push(item);
      if (localExact.length >= 4) break;
    }
  }

  const mandarinMeta = /^[\u3400-\u9FFF]+$/.test(tradQuery)
    ? await fetchMandarinWordMeta(tradQuery)
    : { xrefs: [], mandarinDef: "" };

  const targetHanzi = new Set<string>();
  if (offlineHoaBun) targetHanzi.add(offlineHoaBun.hanzi);
  if (offlineCompound) targetHanzi.add(offlineCompound.hanzi);
  if (offlineAtlasChar) targetHanzi.add(offlineAtlasChar.trad);
  for (const xw of mandarinMeta.xrefs.slice(0, 6)) targetHanzi.add(xw);
  for (const loc of localExact) targetHanzi.add(loc.hanzi);
  if (/^[\u3400-\u9FFF\u{20000}-\u{2FA1F}]+$/u.test(query)) {
    targetHanzi.add(query);
    targetHanzi.add(tradQuery);
  }

  const fetchedList = await Promise.all(
    Array.from(targetHanzi).map(async (w) => [w, await fetchMoeEntry(w)] as const)
  );
  const entryByTitle = new Map<string, MoeDictEntry>();
  for (const [w, entry] of fetchedList) {
    if (entry) {
      entryByTitle.set(w, entry);
      entryByTitle.set(entry.title, entry);
    }
  }

  const options: WordContrastOption[] = [];
  const addedOption = new Set<string>();

  const pushOption = (opt: WordContrastOption) => {
    const key = `${opt.hanzi}|${opt.tailo.normalize("NFC")}`;
    if (!opt.tailo || addedOption.has(key)) return;
    addedOption.add(key);
    options.push(opt);
  };

  // A. 内置高可信教育部常用语／词汇对照（配合萌典同源 R2 音档核对）
  for (const loc of localExact) {
    const moe = entryByTitle.get(loc.hanzi);
    const het = pickBestHeteronym(moe, loc.tailo);
    const chosenTailo =
      accentId === "quanzhou" && loc.quanzhou
        ? loc.quanzhou
        : accentId === "zhangzhou" && loc.zhangzhou
          ? loc.zhangzhou
          : loc.tailo;
    const isAlsoXref = mandarinMeta.xrefs.includes(loc.hanzi);
    pushOption({
      hanzi: loc.hanzi,
      tailo: chosenTailo,
      poj: tailoToPoj(chosenTailo),
      numeric: tailoToNumeric(chosenTailo),
      reading: het?.reading ?? "",
      sourceLabel: isAlsoXref
        ? "教育部华→台对照"
        : het
          ? "教育部辞典推荐"
          : "常用口语对照",
      moeId: het?.id || undefined,
      audioUrls: het ? het.audioUrls : buildMoeAudioUrls(undefined),
      gloss: het?.definitions[0]?.gloss ?? `普通话：${loc.zh}`,
      note: loc.note,
    });
  }

  // B. 萌典官方华→台跨典对照 xrefs（补足同义台语说法及内置库之外的新词）
  for (const xw of mandarinMeta.xrefs) {
    const moe = entryByTitle.get(xw);
    const het = pickBestHeteronym(moe);
    if (!moe || !het?.tailo) continue;
    const primaryTailo = het.tailo.split(/\s*\/\s*/)[0].trim();
    pushOption({
      hanzi: moe.title,
      tailo: primaryTailo,
      poj: tailoToPoj(primaryTailo),
      numeric: tailoToNumeric(primaryTailo),
      reading: het.reading,
      sourceLabel: "教育部华→台对照",
      moeId: het.id || undefined,
      audioUrls: het.audioUrls,
      gloss: het.definitions[0]?.gloss,
    });
  }

  // B2. 本地全量台湾教育部 HoaBun 对照 & 53,693 复合词兜底（无须等待网络即可秒出）
  if (offlineHoaBun) {
    pushOption({
      hanzi: offlineHoaBun.hanzi,
      tailo: offlineHoaBun.tailo,
      poj: tailoToPoj(offlineHoaBun.tailo),
      numeric: tailoToNumeric(offlineHoaBun.tailo),
      reading: "",
      sourceLabel: "教育部华→台对照",
      moeId: offlineHoaBun.moeId,
      audioUrls: buildMoeAudioUrls(offlineHoaBun.moeId),
    });
  }
  if (offlineCompound) {
    pushOption({
      hanzi: offlineCompound.hanzi,
      tailo: offlineCompound.tailo,
      poj: tailoToPoj(offlineCompound.tailo),
      numeric: tailoToNumeric(offlineCompound.tailo),
      reading: "",
      sourceLabel: offlineCompound.moeId ? "教育部辞典词目" : "台闽词库对照",
      moeId: offlineCompound.moeId,
      audioUrls: buildMoeAudioUrls(offlineCompound.moeId),
    });
  }

  // C. 台华共同词／直接输入台语正字查 moedict.tw/t/
  for (const directKey of [query, tradQuery]) {
    const moe = entryByTitle.get(directKey);
    if (!moe) continue;
    for (const het of moe.heteronyms.slice(0, 3)) {
      const primaryTailo = het.tailo.split(/\s*\/\s*/)[0].trim();
      pushOption({
        hanzi: moe.title,
        tailo: primaryTailo,
        poj: tailoToPoj(primaryTailo),
        numeric: tailoToNumeric(primaryTailo),
        reading: het.reading,
        sourceLabel: het.reading ? `台语辞典（${het.reading}读）` : "台华共同词直查",
        moeId: het.id || undefined,
        audioUrls: het.audioUrls,
        gloss: het.definitions[0]?.gloss,
      });
    }
  }

  // D. 全量 11,762 单字音韵库（含 1913 甘字典生僻字与现代化学元素）
  if (offlineAtlasChar) {
    const pieces = offlineAtlasChar.readings.split(",").map((s) => s.trim()).filter(Boolean);
    pieces.forEach((p, idx) => {
      const tagMatch = p.match(/\(([^)]+)\)/);
      const readingTag = tagMatch ? tagMatch[1] : "";
      const tl = p.replace(/\([^)]*\)/g, "").trim();
      const id = idx === 0 && offlineAtlasChar.moeId ? offlineAtlasChar.moeId : undefined;
      pushOption({
        hanzi: offlineAtlasChar.trad,
        tailo: tl,
        poj: tailoToPoj(tl),
        numeric: tailoToNumeric(tl),
        reading: readingTag,
        sourceLabel: HANZI_SOURCE_LABELS[offlineAtlasChar.source],
        moeId: id,
        audioUrls: buildMoeAudioUrls(id),
        gloss: offlineAtlasChar.pinyin
          ? `普通话拼音：${offlineAtlasChar.pinyin}${
              offlineAtlasChar.simp !== offlineAtlasChar.trad
                ? `（简：${offlineAtlasChar.simp} / 繁：${offlineAtlasChar.trad}）`
                : ""
            }`
          : undefined,
      });
    });
  } else if (Array.from(query).length === 1) {
    const inlineOne = lookupInlineHanzi(query);
    if (inlineOne) {
      pushOption({
        hanzi: inlineOne.hanzi,
        tailo: inlineOne.tailo,
        poj: tailoToPoj(inlineOne.tailo),
        numeric: tailoToNumeric(inlineOne.tailo),
        reading: "",
        sourceLabel: "全字库单字表",
        audioUrls: [],
      });
    }
  }

  let matchBasis: Extract<WordContrastResult, { kind: "word" }>["matchBasis"] =
    "not-found";
  let basisLabel = "暂未直接收录";
  if ((mandarinMeta.xrefs.length > 0 || offlineHoaBun) && options.length > 0) {
    matchBasis = "moe-xref";
    basisLabel = "已按台湾教育部辞典华→台对照完成翻译输出";
  } else if (localExact.length > 0) {
    matchBasis = "local-moe";
    basisLabel = "已按教育部《臺灣台語常用詞辭典》常用语基准对照翻译";
  } else if (offlineAtlasChar && options.length > 0 && offlineAtlasChar.source === "k") {
    matchBasis = "moe-direct";
    basisLabel = "已按 1913《廈門音新字典（甘字典）》全字库完成单字注音";
  } else if (offlineAtlasChar && options.length > 0 && offlineAtlasChar.source === "s") {
    matchBasis = "moe-direct";
    basisLabel = "已按现代汉字／化学元素闽南语读音完成单字对应";
  } else if (options.length > 0) {
    matchBasis = "moe-direct";
    basisLabel = "已按台湾教育部台语辞典词目完成正字读音对照";
  }

  const moeEntries = Array.from(
    new Map(Array.from(entryByTitle.values()).map((e) => [e.title, e])).values()
  );

  return {
    kind: "word",
    query,
    tradQuery,
    mandarinDef: mandarinMeta.mandarinDef,
    matchBasis,
    basisLabel,
    options,
    moeEntries,
  };
}
