import {fallback,traditional} from "../reference";
import {
  HANZI_PRIMARY_RAW,
  HANZI_STATS,
  S2T_COMPACT,
  T2S_EXTRA_COMPACT,
} from "../data/hanziMinnanInline";

export { HANZI_STATS };

/* ============================================================================
 * 1. 完整 BMP 簡繁雙向對照（同步瞬查，源自 OpenCC 2,650+ 配對）
 * ========================================================================== */

const fullS2T = new Map<string, string>();
const fullT2S = new Map<string, string>();

for (let i = 0; i < S2T_COMPACT.length; i += 2) {
  const s = S2T_COMPACT[i];
  const t = S2T_COMPACT[i + 1];
  if (s && t) {
    if (!fullS2T.has(s)) fullS2T.set(s, t);
    if (!fullT2S.has(t)) fullT2S.set(t, s);
  }
}
for (let i = 0; i < T2S_EXTRA_COMPACT.length; i += 2) {
  const t = T2S_EXTRA_COMPACT[i];
  const s = T2S_EXTRA_COMPACT[i + 1];
  if (t && s && !fullT2S.has(t)) {
    fullT2S.set(t, s);
  }
}

// 修正少數異體字反向鍵：確保現代通用簡體字不被 fullT2S 誤翻成康熙異體字（如 吃→喫、才→纔、床→牀）
const VARIANT_TO_COMMON_SIMP: [string, string][] = [
  ["喫", "吃"],
  ["纔", "才"],
  ["癡", "痴"],
  ["牀", "床"],
  ["脣", "唇"],
  ["蔥", "葱"],
  ["峯", "峰"],
  ["覈", "核"],
  ["樑", "梁"],
  ["祕", "秘"],
  ["羣", "群"],
  ["叄", "叁"],
  ["臥", "卧"],
  ["皁", "皂"],
  ["竈", "灶"],
];
for (const [variant, common] of VARIANT_TO_COMMON_SIMP) {
  fullT2S.delete(common);
  fullT2S.set(variant, common);
}
fullT2S.delete("么");
fullT2S.set("麼", "么");

export function corpusSimpToTrad(text: string): string {
  let out = "";
  for (const ch of text) {
    out += fullS2T.get(ch) ?? ch;
  }
  return out;
}

export function corpusTradToSimp(text: string): string {
  let out = "";
  for (const ch of text) {
    out += fullT2S.get(ch) ?? ch;
  }
  return out;
}

/* ============================================================================
 * 2. 全量 11,762 傳統漢字 → 閩南語臺羅主讀音（同步離線瞬查，零網路等待）
 * ========================================================================== */

const inlinePrimaryMap = new Map<string, string>();
for (const pair of HANZI_PRIMARY_RAW.split("|")) {
  const sep = pair.indexOf(":");
  if (sep > 0) {
    inlinePrimaryMap.set(pair.slice(0, sep), pair.slice(sep + 1));
  }
}

export function lookupInlineHanzi(
  rawChar: string
): { hanzi: string; tailo: string } | null {
  const ch = rawChar.trim();
  if (!ch) return null;

  // 若輸入的簡體字需轉對應傳統字，優先看轉換後字形（例如 发→發、电→電、龙→龍）；
  // 對固有歧義字（面/里/后/干/回），S2T 表已保留原字故直接命中原字。
  const trad = fullS2T.get(ch);
  if (trad) {
    const tlTrad = inlinePrimaryMap.get(trad);
    if (tlTrad) return { hanzi: trad, tailo: tlTrad };
  }
  const direct = inlinePrimaryMap.get(ch);
  if (direct) return { hanzi: ch, tailo: direct };
  const alt=traditional(ch);
  if(inlinePrimaryMap.has(alt))return {hanzi:alt,tailo:inlinePrimaryMap.get(alt)!};
  return fallback(ch);

  return null;
}

export function getAllInlinePairsCount(): number {
  return inlinePrimaryMap.size;
}

/* ============================================================================
 * 3. 按需載入擴充複合詞庫（53,693 條上下文多字詞 + 4,169 條官方教育部華→台）
 * ========================================================================== */

export interface LoadedCompounds {
  hw: Record<string, string>;
  zh: Record<string, string>;
}

let compoundsData: LoadedCompounds | null = null;
let compoundsPromise: Promise<LoadedCompounds | null> | null = null;
const compoundsListeners = new Set<() => void>();

export function getLoadedCompounds(): LoadedCompounds | null {
  return compoundsData;
}

export function subscribeCompoundsReady(listener: () => void): () => void {
  compoundsListeners.add(listener);
  return () => {
    compoundsListeners.delete(listener);
  };
}

export function ensureCompoundsLoaded(): Promise<LoadedCompounds | null> {
  if (compoundsData) return Promise.resolve(compoundsData);
  if (compoundsPromise) return compoundsPromise;
  if (typeof window === "undefined" || typeof fetch === "undefined") {
    return Promise.resolve(null);
  }

  compoundsPromise = fetch("./data/minnan-compounds.json")
    .then(async (res) => {
      if (!res.ok) return null;
      const json = (await res.json()) as {
        hw?: Record<string, string>;
        zh?: Record<string, string>;
      };
      if (!json.hw || !json.zh) return null;
      compoundsData = { hw: json.hw, zh: json.zh };
      compoundsListeners.forEach((fn) => fn());
      return compoundsData;
    })
    .catch(() => null);

  return compoundsPromise;
}

export function lookupCompoundHeadword(
  tradWord: string
): { hanzi: string; tailo: string; moeId?: string } | null {
  if (!compoundsData) return null;
  const raw = compoundsData.hw[tradWord];
  if (!raw) return null;
  const hash = raw.indexOf("#");
  if (hash > 0) {
    return {
      hanzi: tradWord,
      tailo: raw.slice(0, hash),
      moeId: raw.slice(hash + 1),
    };
  }
  return { hanzi: tradWord, tailo: raw };
}

export function lookupMoeHoaBunWord(
  simpWord: string
): { hanzi: string; tailo: string; moeId?: string } | null {
  if (!compoundsData) return null;
  const raw = compoundsData.zh[simpWord];
  if (!raw) return null;
  const [hanzi, tailo, moeId] = raw.split("|");
  if (!hanzi || !tailo) return null;
  return { hanzi, tailo, moeId: moeId || undefined };
}

/* ============================================================================
 * 4. 按需載入「普閩單字全表」（11,762 字完整拼音、文白多音、同源 R2 音檔 ID）
 * ========================================================================== */

export type HanziSourceCode = "m" | "t" | "k" | "s";

export interface HanziAtlasRecord {
  trad: string;
  simp: string;
  /** 簡繁合併顯示或單字 */
  pinyin: string;
  /** 去聲調小寫普通話拼音（供極速檢索） */
  pinyinPlain: string;
  /** 普通話首字母 A-Z */
  initialLetter: string;
  /** 完整並列讀音（例如 "lâng(替), jîn, lîn"） */
  readings: string;
  /** 首要顯示讀音（不含括號標籤，供朗讀與 POJ 換算） */
  primaryTailo: string;
  /** 去聲調小寫臺羅（供反查） */
  tailoPlain: string;
  /** 與 primaryTailo 精準一致的萌典 R2 官方真人音檔編號 */
  moeId: string;
  source: HanziSourceCode;
  isMulti: boolean;
  hasEntering: boolean;
  hasNasalVowel: boolean;
  hasBilabialM: boolean;
}

export const HANZI_SOURCE_LABELS: Record<HanziSourceCode, string> = {
  m: "教育部辭典",
  t: "台日／線頂",
  k: "1913 甘字典",
  s: "現代增補",
};

type RawAtlasTuple = [string, string, string, string, string, HanziSourceCode];

let atlasList: HanziAtlasRecord[] | null = null;
let atlasByChar: Map<string, HanziAtlasRecord> | null = null;
let atlasPromise: Promise<HanziAtlasRecord[] | null> | null = null;

function stripLatinMarks(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u0358]/g, "")
    .replace(/ⁿ/g, "nn")
    .toLowerCase();
}

function hydrateAtlas(rows: RawAtlasTuple[]): HanziAtlasRecord[] {
  const byChar = new Map<string, HanziAtlasRecord>();
  const list: HanziAtlasRecord[] = rows.map((row) => {
    const [trad, simp, py, readings, moeId, source] = row;
    const primaryTailo = readings
      .split(",")[0]
      .replace(/\([^)]*\)/g, "")
      .trim();
    const pinyinPlain = stripLatinMarks(py);
    const firstAlpha = pinyinPlain.match(/[a-z]/)?.[0]?.toUpperCase() ?? "#";
    const tailoPlain = stripLatinMarks(readings.replace(/\([^)]*\)/g, ""));
    const syllables = tailoPlain.split(/[\s,/]+/).filter(Boolean);

    const rec: HanziAtlasRecord = {
      trad,
      simp: simp || trad,
      pinyin: py,
      pinyinPlain,
      initialLetter: firstAlpha,
      readings,
      primaryTailo,
      tailoPlain,
      moeId,
      source,
      isMulti: readings.includes(","),
      hasEntering: syllables.some((s) => /[ptkh]$/.test(s) && !s.endsWith("ch") && !s.endsWith("ph")),
      hasNasalVowel: syllables.some((s) => s.includes("nn")),
      hasBilabialM: syllables.some((s) => /m$/.test(s)),
    };

    if (!byChar.has(trad)) byChar.set(trad, rec);
    if (simp && simp !== trad && !byChar.has(simp)) byChar.set(simp, rec);
    return rec;
  });

  atlasList = list;
  atlasByChar = byChar;
  return list;
}

export function getLoadedAtlas(): HanziAtlasRecord[] | null {
  return atlasList;
}

export function lookupAtlasCharSync(ch: string): HanziAtlasRecord | null {
  if (!atlasByChar) return null;
  const direct = atlasByChar.get(ch);
  if (direct) return direct;
  const trad = fullS2T.get(ch);
  return trad ? atlasByChar.get(trad) ?? null : null;
}

export function ensureAtlasLoaded(): Promise<HanziAtlasRecord[] | null> {
  if (atlasList) return Promise.resolve(atlasList);
  if (atlasPromise) return atlasPromise;
  if (typeof window === "undefined" || typeof fetch === "undefined") {
    return Promise.resolve(null);
  }

  atlasPromise = fetch("./data/hanzi-atlas.json")
    .then(async (res) => {
      if (!res.ok) return null;
      const json = (await res.json()) as { chars?: RawAtlasTuple[] };
      if (!Array.isArray(json.chars)) return null;
      return hydrateAtlas(json.chars);
    })
    .catch(() => null);

  return atlasPromise;
}
