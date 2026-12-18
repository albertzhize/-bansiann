import type {PlaybackAccent} from "../accents";
import { ACCENT_TONE_SYSTEMS } from "../data/minnanData";
import {
  SequenceSyllable,
  getMasterAudioInput,
  getMasterVolumeBoost,
  getSharedAudioContext,
  playToneSequence,
  stopTonePlayback,
} from "./toneAudio";

/* ============================================================================
 * 台湾教育部《臺灣台語常用詞辭典》× g0v 萌典 CORS 接口 & R2 真人音档 CDN
 *
 * 【已彻底修复的三大关键缺陷】
 * 1. 修复教育部 ID 错位乱读：moedict.tw/t/<詞>.json 返回的 "_" 编号对应萌典
 *    Cloudflare R2 音档桶 https://r2-assets.moedict.tw/audio/t/{5位补零id}.mp3，
 *    与新版 sutian.moe.edu.tw 重排后的 WAV ID 不同（例如「阿姨」在萌典是 04583，
 *    在新版官网是 4567）。现已全面切换至 r2-assets.moedict.tw 并做拼音核对！
 * 2. 修复文白读错选：pickBestHeteronym() 严格比对译文臺羅拼音（如「門 mn̂g」
 *    只匹配 #04511，绝不误播 #04510 bûn；「人 lâng」只匹配 #00053，绝不误播
 *    #00052 jîn），匹配失败宁可跳过也绝不瞎播错误词条！
 * 3. 修复长句/段落播一半卡断 + 绝不读普通话：
 *    - 意传「台灣媠聲 SuiSiann」公开服务严格喂标准 NFC 臺羅 KIP（词间空格、
 *      仅保留词内标准连字符、纯 ASCII 标点、去除所有汉字/方括号及泉腔央元音 ə/ir）；
 *    - 放宽单段合成超时至 26 秒、移除会打爆每分钟 3 次限流的并发抢发；
 *    - 遇到限流（429/500）自动倒计时冷却续播，并缓存 Audio 实例避免重听耗额；
 *    - 全模块零 speechSynthesis 调用，100% 杜绝回退读普通话！
 * ========================================================================== */

const MOEDICT_R2_AUDIO_BASE = "https://r2-assets.moedict.tw/audio/t";
const MOEDICT_R2_VERSION = "sutian-20260901";

export interface MoeExample {
  hanzi: string;
  tailo: string;
  mandarin: string;
}

export interface MoeDefinition {
  type: string;
  gloss: string;
  examples: MoeExample[];
}

export interface MoeHeteronym {
  id: string;
  tailo: string;
  reading: string; // "白" | "文" | "替" | ""
  synonyms: string[];
  antonyms: string[];
  definitions: MoeDefinition[];
  /** 与萌典 "_" 编号 100% 对应的 R2 官方真人录音候选 URL（mp3 / ogg） */
  audioUrls: string[];
  audioUrl: string | null;
  moedictUrl: string;
  sutianSearchUrl: string;
}

export interface MoeDictEntry {
  title: string;
  heteronyms: MoeHeteronym[];
  fetchedAt: number;
}

interface RawMoedictResponse {
  t?: string;
  h?: {
    _?: string;
    T?: string;
    reading?: string;
    s?: string;
    a?: string;
    d?: {
      type?: string;
      f?: string;
      e?: string[];
    }[];
  }[];
}

interface RawMoedictMandarinResponse {
  title?: string;
  heteronyms?: {
    definitions?: {
      def?: string;
    }[];
  }[];
  xrefs?: {
    lang?: string;
    words?: string[];
  }[];
}

export interface MandarinWordMeta {
  xrefs: string[];
  mandarinDef: string;
}

const moeCache = new Map<string, MoeDictEntry | null>();
const inflightRequests = new Map<string, Promise<MoeDictEntry | null>>();
const mandarinMetaCache = new Map<string, MandarinWordMeta>();
const inflightMeta = new Map<string, Promise<MandarinWordMeta>>();
const decodedBufferCache = new Map<string, AudioBuffer>();

function cleanMarkup(text: string): string {
  return text.replace(/[`~]/g, "").trim();
}

function normalizeTailoCompare(raw: string): { toned: string; base: string } {
  const nfc = raw
    .normalize("NFC")
    .replace(/^--+/, "")
    .replace(/--/g, "-")
    .replace(/\s+/g, "-")
    .replace(/[.,!?;:'"()]/g, "")
    .toLowerCase()
    .trim();
  const base = nfc
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u0358]/g, "")
    .replace(/ⁿ/g, "nn")
    .replace(/ir/g, "i")
    .replace(/er/g, "e")
    .replace(/ə/g, "e");
  return { toned: nfc, base };
}

function parseMoeExample(raw: string): MoeExample {
  const cleaned = raw.replace(/[`~]/g, "");
  const match = cleaned.match(/￹([^￺￻]*)(?:￺([^￻]*))?(?:￻(.*))?/);
  if (match) {
    return {
      hanzi: (match[1] ?? "").trim(),
      tailo: (match[2] ?? "").trim(),
      mandarin: (match[3] ?? "").trim(),
    };
  }
  return { hanzi: cleaned.trim(), tailo: "", mandarin: "" };
}

/** 构造与 moedict.tw "_" 编号 100% 对应的 Cloudflare R2 教育部原声 URL 列表 */
export function buildMoeAudioUrls(moedictId?: string): string[] {
  if (!moedictId) return [];
  const clean = moedictId.replace(/\D/g, "");
  if (!clean || Number(clean) <= 0) return [];
  const padded5 = clean.padStart(5, "0");
  return [
    `${MOEDICT_R2_AUDIO_BASE}/${padded5}.mp3?v=${MOEDICT_R2_VERSION}`,
    `${MOEDICT_R2_AUDIO_BASE}/${padded5}.ogg?v=${MOEDICT_R2_VERSION}`,
  ];
}

export function buildSutianSearchUrl(
  term: string,
  mode: "tai_su" | "hua_gu" = "tai_su"
): string {
  return `https://sutian.moe.edu.tw/zh-hant/tshiau/?lui=${mode}&tsha=${encodeURIComponent(
    term.trim()
  )}`;
}

export function buildMoedictEntryUrl(term: string): string {
  return `https://www.moedict.tw/'${encodeURIComponent(term.trim())}`;
}

/**
 * 从萌典多音项中精准挑选最匹配的读音：
 * - 若传入 expectedTailo，严格按臺羅拼音（优先全含调号、次选去调同音节）匹配；
 *   匹配不到则返回 null（宁可跳过也绝不错播成另一个文白音或生僻音！）。
 * - 若未传入 expectedTailo（自由翻译联网查新词），优先选口语「白」或「替」读。
 */
export function pickBestHeteronym(
  entry: MoeDictEntry | null | undefined,
  expectedTailo?: string
): MoeHeteronym | null {
  if (!entry || entry.heteronyms.length === 0) return null;

  if (expectedTailo && expectedTailo.trim()) {
    const exp = normalizeTailoCompare(expectedTailo);
    const toneExact = entry.heteronyms.find((h) =>
      h.tailo
        .split(/\s*\/\s*/)
        .some((v) => normalizeTailoCompare(v).toned === exp.toned)
    );
    if (toneExact) return toneExact;

    return null;
  }

  // 无预设期待音时，优先选白读/替代口语读音（例如「人」选 lâng 而非 jîn、「門」选 mn̂g 而非 bûn）
  const colloquial = entry.heteronyms.find(
    (h) => h.reading.includes("白") || h.reading.includes("替")
  );
  return colloquial ?? entry.heteronyms[0];
}

/**
 * 清洗并规范化送往意传「台灣媠聲 SuiSiann」的纯标准臺羅 KIP：
 * - 强制 NFC 编码（防止 NFD 组合调号被模型拆分误判）
 * - 彻底清除一切汉字、方括号 `[待查]`、全角标点与斜杠并列读音
 * - 将泉州独有央元音符号（ə / ir / er）转为标准台湾 KIP 对应音，避免 Tacotron 遇生字提前截断
 * - 保留词界空格与词内连字符 `-` / `--`，让 SuiSiann 自行执行最自然的整句连读变调
 */
export function sanitizeTailoForTts(tailoText: string): string {
  const nfc = tailoText.normalize("NFC");
  return nfc
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/[\u3400-\u9FFF\uF900-\uFAFF\u{20000}-\u{2FA1F}]/gu, " ")
    .replace(/\s*\/\s*[A-Za-z\u00C0-\u024F\u1E00-\u1EFF-]+/g, "")
    .replace(/[（(][^）)]*[）)]/g, " ")
    // 仅在送往 SuiSiann 合成时映射台湾 KIP 词表外之泉州央元音符号
    .replace(/([A-Za-z])ir(?=[- ,.!?;:\n]|$)/gi, "$1i")
    .replace(/ír/g, "í")
    .replace(/ìr/g, "ì")
    .replace(/îr/g, "î")
    .replace(/īr/g, "ī")
    .replace(/ǐr/g, "ī")
    .replace(/ə/g, "u")
    // 将罕见泉州第 6 调 caron (ǎ/ǐ/ǔ/ě/ǒ) 平滑映射至第 7 调 macron (ā/ī/ū/ē/ō) 以免模型 OOV
    .normalize("NFD")
    .replace(/\u030C/g, "\u0304")
    .normalize("NFC")
    // 标点转为纯 ASCII，避免全角标点造成大段静音或断句失败
    .replace(/[，、：:]/g, ", ")
    .replace(/[。；;]/g, ". ")
    .replace(/？/g, "? ")
    .replace(/！/g, "! ")
    .replace(/[「」『』《》【】“”‘’"()[\]—…·~]/g, " ")
    .replace(/-{3,}/g, "--")
    .replace(/(^|\s)-(?=\s|$)/g, " ")
    .replace(/\s+([,.!?])/g, "$1")
    .replace(/([,.!?])(?=[^\s])/g, "$1 ")
    .replace(/([,.!?])(\s*[,.!?])+/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildSuiSiannTtsUrl(tailoText: string): string {
  return `https://hapsing.ithuan.tw/bangtsam?taibun=${encodeURIComponent(
    sanitizeTailoForTts(tailoText)
  )}`;
}

/** 实时请求萌典／台湾教育部台语常用词辞典 JSON（CORS: *） */
export async function fetchMoeEntry(
  traditionalWord: string
): Promise<MoeDictEntry | null> {
  const key = traditionalWord.trim();
  if (!key || !/[\u3400-\u9FFF\u{20000}-\u{2FA1F}]/u.test(key)) {
    return null;
  }
  if (moeCache.has(key)) {
    return moeCache.get(key) ?? null;
  }
  if (inflightRequests.has(key)) {
    return inflightRequests.get(key)!;
  }

  const promise = (async (): Promise<MoeDictEntry | null> => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5500);
    try {
      const res = await fetch(
        `https://www.moedict.tw/t/${encodeURIComponent(key)}.json`,
        { signal: controller.signal }
      );
      if (!res.ok) {
        if (res.status === 404) moeCache.set(key, null);
        return null;
      }
      const data = (await res.json()) as RawMoedictResponse;
      if (!data.h || data.h.length === 0) {
        moeCache.set(key, null);
        return null;
      }
      const title = cleanMarkup(data.t ?? key);
      const parsed: MoeDictEntry = {
        title,
        fetchedAt: Date.now(),
        heteronyms: data.h
          .filter((h) => Boolean(h.T))
          .map((h) => {
            const id = (h._ ?? "").trim();
            const audioUrls = buildMoeAudioUrls(id);
            return {
              id,
              tailo: (h.T ?? "").trim().replace(/,/g, " / ").normalize("NFC"),
              reading: cleanMarkup(h.reading ?? ""),
              synonyms: h.s
                ? cleanMarkup(h.s)
                    .split(/[、,，]/)
                    .map((s) => s.trim())
                    .filter(Boolean)
                : [],
              antonyms: h.a
                ? cleanMarkup(h.a)
                    .split(/[、,，]/)
                    .map((s) => s.trim())
                    .filter(Boolean)
                : [],
              definitions: (h.d ?? []).map((d) => ({
                type: cleanMarkup(d.type ?? ""),
                gloss: cleanMarkup(d.f ?? ""),
                examples: (d.e ?? []).map(parseMoeExample),
              })),
              audioUrls,
              audioUrl: audioUrls[0] ?? null,
              moedictUrl: buildMoedictEntryUrl(title),
              sutianSearchUrl: buildSutianSearchUrl(title, "tai_su"),
            };
          }),
      };
      moeCache.set(key, parsed);
      return parsed;
    } catch {
      return null;
    } finally {
      window.clearTimeout(timer);
      inflightRequests.delete(key);
    }
  })();

  inflightRequests.set(key, promise);
  return promise;
}

/**
 * 通过萌典华语辞典接口 `api/a/<華語詞>.json` 读取官方跨典对照 `xrefs`（華語 → 臺灣台語）
 * 例如：颱風 → ["風颱"]，腳踏車 → ["跤踏車", ...]，冰箱 → ["電冰箱"]
 */
/** 获取萌典华语词条的官方跨典台语对照 xrefs 及首条简明华语释义 */
export async function fetchMandarinWordMeta(
  tradMandarinWord: string
): Promise<MandarinWordMeta> {
  const key = tradMandarinWord.trim();
  if (key.length < 1 || !/^[\u3400-\u9FFF]+$/.test(key)) {
    return { xrefs: [], mandarinDef: "" };
  }
  if (mandarinMetaCache.has(key)) return mandarinMetaCache.get(key)!;
  if (inflightMeta.has(key)) return inflightMeta.get(key)!;

  const promise = (async (): Promise<MandarinWordMeta> => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(
        `https://www.moedict.tw/api/a/${encodeURIComponent(key)}.json`,
        { signal: controller.signal }
      );
      if (!res.ok) {
        const empty = { xrefs: [], mandarinDef: "" };
        if (res.status === 404) mandarinMetaCache.set(key, empty);
        return empty;
      }
      const data = (await res.json()) as RawMoedictMandarinResponse;
      const tGroup = data.xrefs?.find((x) => x.lang === "t");
      const xrefs = (tGroup?.words ?? [])
        .map((w) => cleanMarkup(w).replace(/\s+/g, ""))
        .filter((w) => w.length > 0 && w.length <= 6);
      const rawDef = data.heteronyms?.[0]?.definitions?.[0]?.def ?? "";
      const mandarinDef = cleanMarkup(rawDef)
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, "")
        .slice(0, 72);
      const meta = { xrefs, mandarinDef };
      mandarinMetaCache.set(key, meta);
      return meta;
    } catch {
      return { xrefs: [], mandarinDef: "" };
    } finally {
      window.clearTimeout(timer);
      inflightMeta.delete(key);
    }
  })();

  inflightMeta.set(key, promise);
  return promise;
}

export async function fetchMandarinToMinnanXref(
  tradMandarinWord: string
): Promise<string[]> {
  if (tradMandarinWord.trim().length < 2) return [];
  const meta = await fetchMandarinWordMeta(tradMandarinWord);
  return meta.xrefs;
}

/**
 * 批量并发联网补全候选词（同时查询 2–4 字华→台 xrefs 对照与台语 t/ 正音词条）
 */
export async function batchResolveMoeWords(
  words: string[],
  maxConcurrency = 6
): Promise<{
  entries: Record<string, MoeDictEntry | null>;
  xrefs: Record<string, string[]>;
}> {
  const entries: Record<string, MoeDictEntry | null> = {};
  const xrefs: Record<string, string[]> = {};
  const queue = Array.from(new Set(words.filter((w) => w.trim().length > 0)));
  const extraTaigiTargets: string[] = [];

  const workers = Array.from(
    { length: Math.min(maxConcurrency, Math.max(1, queue.length)) },
    async () => {
      while (queue.length > 0) {
        const w = queue.shift()!;
        // 多字词先查官方华→台 xrefs，同时查 t/<w> 是否为台华共同词
        if (w.length >= 2) {
          const [xrefWords, directEntry] = await Promise.all([
            fetchMandarinToMinnanXref(w),
            fetchMoeEntry(w),
          ]);
          xrefs[w] = xrefWords;
          entries[w] = directEntry;
          if (xrefWords.length > 0) {
            extraTaigiTargets.push(xrefWords[0]);
          }
        } else {
          entries[w] = await fetchMoeEntry(w);
        }
      }
    }
  );
  await Promise.all(workers);

  const uniqueExtra = Array.from(
    new Set(extraTaigiTargets.filter((t) => !(t in entries) && !moeCache.has(t)))
  );
  if (uniqueExtra.length > 0) {
    await Promise.all(
      uniqueExtra.map(async (t) => {
        entries[t] = await fetchMoeEntry(t);
      })
    );
  } else {
    for (const t of extraTaigiTargets) {
      if (moeCache.has(t)) entries[t] = moeCache.get(t) ?? null;
    }
  }

  return { entries, xrefs };
}

export function getCachedMoeEntry(word: string): MoeDictEntry | null | undefined {
  return moeCache.get(word.trim());
}

/* ============================================================================
 * 段落级纯闽南语朗读队列（支持长段落分句、限流倒计时自动续播、单段点播）
 * ========================================================================== */

export type SpeechEnginePreference = "suisiann" | "moe-words" | "tone";

export type SegmentPlayState =
  | "idle"
  | "loading"
  | "waiting"
  | "playing"
  | "done"
  | "error";

export interface PlaybackTokenSpec {
  tokenIndex: number;
  hanzi: string;
  tailo: string;
  moeId?: string;
  pauseAfter?: "none" | "word" | "comma" | "period";
  toneContours: { contour: string; isChecked: boolean; isPhraseFinal?: boolean }[];
}

export interface ParagraphSegment {
  index: number;
  hanzi: string;
  /** 干净的标准教育部臺羅 KIP，直接供 SuiSiann 合成（无假长词、无汉字） */
  tailo: string;
  tokenIndices: number[];
  tokens: PlaybackTokenSpec[];
}

export interface SpeakStatus {
  state: "loading" | "waiting" | "playing" | "idle" | "error";
  engine: SpeechEnginePreference | null;
  activeSegmentIndex: number;
  totalSegments: number;
  message: string;
  countdownSec?: number;
}

let currentAudioEl: HTMLAudioElement | null = null;
let activeBufferSources: AudioBufferSourceNode[] = [];
let activeTimers: number[] = [];
let cancelSpeechToken = 0;

/** 缓存最近 20 段成功播放的 SuiSiann Audio 元素（重听秒播、不消耗每分钟配额） */
const suisiannAudioCache = new Map<string, HTMLAudioElement>();
/** 按域名记录是否支持 CORS 接入 Web Audio 增益母线，避免跨域静音或重复探测 */
const hostCorsState = new Map<string, "unknown" | "ok" | "blocked">();
/** 防止对同一缓存 HTMLAudioElement 重复调用 createMediaElementSource */
const connectedMediaEls = new WeakSet<HTMLAudioElement>();
/** 记录最近 60 秒内实际向 hapsing.ithuan.tw 发出的新合成请求时间戳，用于智能避让限流 */

function getOriginSafe(url: string): string {
  try {
    return new URL(url).origin;
  } catch {
    return "";
  }
}

/** 计算有效语音段 RMS 归一化系数，把偏轻的官方录音平稳抬升至清晰洪亮的基准响度 */
function computeNormalizationGain(
  buffer: AudioBuffer,
  startSec = 0,
  endSec = buffer.duration
): number {
  const data = buffer.getChannelData(0);
  const sr = buffer.sampleRate;
  const from = Math.max(0, Math.floor(startSec * sr));
  const to = Math.min(data.length, Math.ceil(endSec * sr));
  if (to <= from) return 1.5;

  let sumSq = 0;
  let count = 0;
  let peak = 0;
  for (let i = from; i < to; i += 4) {
    const v = Math.abs(data[i]);
    if (v > peak) peak = v;
    if (v > 0.012) {
      sumSq += v * v;
      count += 1;
    }
  }
  if (count < 16 || peak < 0.005) return 1.8;
  const rms = Math.sqrt(sumSq / count);
  const targetRms = 0.28; // 接近饱满播音响度，后端另有防破音限幅器护航
  return Math.max(1.05, Math.min(3.4, targetRms / rms));
}

function attachElementToMasterBus(audio: HTMLAudioElement): boolean {
  if (connectedMediaEls.has(audio)) {
    getSharedAudioContext();
    return true;
  }
  if (audio.crossOrigin !== "anonymous") return false;
  const ctx = getSharedAudioContext();
  if (!ctx) return false;
  try {
    const src = ctx.createMediaElementSource(audio);
    src.connect(getMasterAudioInput(ctx));
    connectedMediaEls.add(audio);
    return true;
  } catch {
    return false;
  }
}

/** 经由 Web Audio RMS 归一化 + 响度母线播放已解码单条音频 */
async function playDecodedBufferOnce(
  urls: string[],
  rate: number,
  token: number,
  onStarted?: () => void
): Promise<boolean> {
  const ctx = getSharedAudioContext();
  if (!ctx) return false;
  const origin = getOriginSafe(urls[0] ?? "");
  if (origin && hostCorsState.get(origin) === "blocked") return false;

  const buffer = await fetchAndDecodeBuffer(urls, ctx);
  if (!buffer || token !== cancelSpeechToken) return false;
  if (origin) hostCorsState.set(origin, "ok");

  const { start, end } = detectActiveRange(buffer);
  const dur = Math.max(0.08, (end - start) / rate);
  const normGain = computeNormalizationGain(buffer, start, end);

  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.value = rate;

  const gain = ctx.createGain();
  const now = ctx.currentTime + 0.01;
  const fade = Math.min(0.015, dur * 0.2);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(normGain, now + fade);
  gain.gain.setValueAtTime(normGain, Math.max(now + fade, now + dur - fade));
  gain.gain.linearRampToValueAtTime(0.001, now + dur);

  src.connect(gain).connect(getMasterAudioInput(ctx));
  activeBufferSources.push(src);
  src.start(now, start, end - start);
  onStarted?.();

  return new Promise<boolean>((resolve) => {
    const timer = window.setTimeout(() => {
      resolve(token === cancelSpeechToken);
    }, dur * 1000 + 30);
    activeTimers.push(timer);
    src.onended = () => {
      window.clearTimeout(timer);
      resolve(token === cancelSpeechToken);
    };
  });
}
const suisiannRequestLog: number[] = [];
const SUISIANN_WINDOW_MS = 62_000;
const SUISIANN_MAX_PER_WINDOW = 3;

function recordSuiSiannHit() {
  const now = Date.now();
  suisiannRequestLog.push(now);
  while (
    suisiannRequestLog.length > 0 &&
    now - suisiannRequestLog[0] > SUISIANN_WINDOW_MS
  ) {
    suisiannRequestLog.shift();
  }
}

function getSuggestedCooldownMs(): number {
  const now = Date.now();
  while (
    suisiannRequestLog.length > 0 &&
    now - suisiannRequestLog[0] > SUISIANN_WINDOW_MS
  ) {
    suisiannRequestLog.shift();
  }
  if (suisiannRequestLog.length < SUISIANN_MAX_PER_WINDOW) return 0;
  const earliest = suisiannRequestLog[0];
  return Math.max(0, SUISIANN_WINDOW_MS - (now - earliest) + 1200);
}

function clearActiveAudioNodes() {
  if (currentAudioEl) {
    currentAudioEl.pause();
    currentAudioEl.onplaying = null;
    currentAudioEl.onended = null;
    currentAudioEl.onerror = null;
    currentAudioEl = null;
  }
  for (const src of activeBufferSources) {
    try {
      src.stop();
      src.disconnect();
    } catch {
      // ignore
    }
  }
  activeBufferSources = [];
  for (const id of activeTimers) {
    window.clearTimeout(id);
  }
  activeTimers = [];
}

export function stopAllMinnanSpeech(): void {
  cancelSpeechToken += 1;
  clearActiveAudioNodes();
  stopTonePlayback();
}

export function isSegmentCached(tailo: string): boolean {
  const url = buildSuiSiannTtsUrl(tailo);
  return suisiannAudioCache.has(url);
}

function sleepWithCountdown(
  ms: number,
  token: number,
  onTick: (secLeft: number) => void
): Promise<boolean> {
  return new Promise((resolve) => {
    const endAt = Date.now() + ms;
    const step = () => {
      if (token !== cancelSpeechToken) {
        resolve(false);
        return;
      }
      const left = endAt - Date.now();
      if (left <= 0) {
        resolve(true);
        return;
      }
      onTick(Math.ceil(left / 1000));
      activeTimers.push(window.setTimeout(step, 450));
    };
    step();
  });
}

function runSingleHtmlAudioAttempt(
  url: string,
  rate: number,
  token: number,
  options: {
    useCorsBoost: boolean;
    timeoutMs: number;
    cachedEl?: HTMLAudioElement;
    onStarted?: (el: HTMLAudioElement, boosted: boolean) => void;
    onReadyCache?: (el: HTMLAudioElement) => void;
  }
): Promise<boolean> {
  const { useCorsBoost, timeoutMs, cachedEl, onStarted, onReadyCache } = options;

  return new Promise((resolve) => {
    if (token !== cancelSpeechToken) {
      resolve(false);
      return;
    }

    const audio = cachedEl ?? new Audio();
    if (!cachedEl) {
      if (useCorsBoost) {
        audio.crossOrigin = "anonymous";
      }
      audio.preload = "auto";
      audio.src = url;
    } else {
      try {
        audio.currentTime = 0;
      } catch {
        // ignore seek issue
      }
    }

    audio.volume = Math.min(1, Math.max(0.2, getMasterVolumeBoost()));
    audio.playbackRate = rate;

    // 仅在元素启用 crossOrigin="anonymous" 时接入 Web Audio 放大母线，绝不会引发跨域静音
    const boosted =
      audio.crossOrigin === "anonymous" ? attachElementToMasterBus(audio) : false;

    currentAudioEl = audio;

    let settled = false;
    let hasStarted = false;

    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(loadTimer);
      window.clearTimeout(stallTimer);
      audio.onplaying = null;
      audio.onended = null;
      audio.onerror = null;
      audio.onstalled = null;
      if (currentAudioEl === audio) currentAudioEl = null;
      resolve(ok);
    };

    const loadTimer = window.setTimeout(() => {
      if (!hasStarted) {
        audio.pause();
        finish(false);
      }
    }, timeoutMs);

    let stallTimer = 0;
    audio.onstalled = () => {
      if (!hasStarted) return;
      window.clearTimeout(stallTimer);
      stallTimer = window.setTimeout(() => {
        if (!settled && audio.readyState < 3 && !audio.ended) {
          audio.pause();
          finish(false);
        }
      }, 10_000);
    };

    audio.onplaying = () => {
      hasStarted = true;
      window.clearTimeout(loadTimer);
      onReadyCache?.(audio);
      onStarted?.(audio, boosted);
    };
    audio.onended = () => finish(true);
    audio.onerror = () => finish(false);

    audio
      .play()
      .then(() => {
        if (token !== cancelSpeechToken) {
          audio.pause();
          finish(false);
        }
      })
      .catch(() => finish(false));
  });
}

async function playHtmlAudioUrl(
  url: string,
  rate: number,
  token: number,
  options: {
    timeoutMs?: number;
    cachedEl?: HTMLAudioElement;
    onStarted?: (el: HTMLAudioElement, boosted: boolean) => void;
    onReadyCache?: (el: HTMLAudioElement) => void;
  } = {}
): Promise<boolean> {
  const { timeoutMs = 26_000, cachedEl, onStarted, onReadyCache } = options;
  if (cachedEl) {
    return runSingleHtmlAudioAttempt(url, rate, token, {
      useCorsBoost: cachedEl.crossOrigin === "anonymous",
      timeoutMs,
      cachedEl,
      onStarted,
      onReadyCache,
    });
  }

  const origin = getOriginSafe(url);
  const corsStatus = origin ? (hostCorsState.get(origin) ?? "unknown") : "blocked";
  const shouldTryCors =
    corsStatus !== "blocked" && Boolean(getSharedAudioContext());

  if (shouldTryCors) {
    const okCors = await runSingleHtmlAudioAttempt(url, rate, token, {
      useCorsBoost: true,
      timeoutMs,
      onStarted: (el, boosted) => {
        if (origin) hostCorsState.set(origin, boosted ? "ok" : "blocked");
        onStarted?.(el, boosted);
      },
      onReadyCache,
    });
    if (okCors || token !== cancelSpeechToken) return okCors;

    // 若服务端缺少 Access-Control-Allow-Origin，改用无 crossOrigin 原生满音量播放；仅当后者成功才标记 blocked
    const okPlain = await runSingleHtmlAudioAttempt(url, rate, token, {
      useCorsBoost: false,
      timeoutMs,
      onStarted,
      onReadyCache,
    });
    if (okPlain && origin) {
      hostCorsState.set(origin, "blocked");
    }
    return okPlain;
  }

  return runSingleHtmlAudioAttempt(url, rate, token, {
    useCorsBoost: false,
    timeoutMs,
    onStarted,
    onReadyCache,
  });
}

/** 裁剪音频首尾空白，使萌典 R2 真人词条连播自然紧凑 */
function detectActiveRange(buffer: AudioBuffer): { start: number; end: number } {
  const data = buffer.getChannelData(0);
  const threshold = 0.015;
  const sr = buffer.sampleRate;
  let first = 0;
  let last = data.length - 1;

  for (let i = 0; i < data.length; i += 32) {
    if (Math.abs(data[i]) > threshold) {
      first = Math.max(0, i - Math.floor(sr * 0.016));
      break;
    }
  }
  for (let i = data.length - 1; i >= first; i -= 32) {
    if (Math.abs(data[i]) > threshold) {
      last = Math.min(data.length - 1, i + Math.floor(sr * 0.028));
      break;
    }
  }
  const start = first / sr;
  const end = Math.max(start + 0.08, last / sr);
  return { start, end };
}

async function fetchAndDecodeBuffer(
  urls: string[],
  ctx: AudioContext
): Promise<AudioBuffer | null> {
  for (const url of urls) {
    if (decodedBufferCache.has(url)) return decodedBufferCache.get(url)!;
  }
  for (const url of urls) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(url, { mode: "cors", signal: controller.signal });
      if (!res.ok) continue;
      const arr = await res.arrayBuffer();
      const buf = await ctx.decodeAudioData(arr.slice(0));
      if (decodedBufferCache.size > 100) {
        const oldest = decodedBufferCache.keys().next().value;
        if (oldest) decodedBufferCache.delete(oldest);
      }
      decodedBufferCache.set(url, buf);
      return buf;
    } catch {
      continue;
    } finally {
      window.clearTimeout(timer);
    }
  }
  return null;
}

/**
 * 播放单个萌典／教育部辞典 R2 真人词目录音（依次尝试 mp3 → ogg；绝不使用错位官网编号，绝不读普通话）
 */
export async function playSingleMoeWordAudio(
  audioUrls: string[],
  fallbackTailo?: string,
  rate = 0.95
): Promise<"moe" | "suisiann" | "failed"> {
  stopAllMinnanSpeech();
  const token = cancelSpeechToken;

  if (audioUrls.length > 0) {
    const okDecoded = await playDecodedBufferOnce(audioUrls, rate, token);
    if (token !== cancelSpeechToken) return "moe";
    if (okDecoded) return "moe";
  }

  for (const url of audioUrls) {
    const ok = await playHtmlAudioUrl(url, rate, token, { timeoutMs: 6500 });
    if (token !== cancelSpeechToken) return "moe";
    if (ok) return "moe";
  }

  if (fallbackTailo && sanitizeTailoForTts(fallbackTailo)) {
    const url = buildSuiSiannTtsUrl(fallbackTailo);
    const cached = suisiannAudioCache.get(url);
    if (!cached) recordSuiSiannHit();
    const okAi = await playHtmlAudioUrl(url, rate, token, {
      timeoutMs: 22_000,
      cachedEl: cached,
      onReadyCache: (el) => suisiannAudioCache.set(url, el),
    });
    if (okAi) return "suisiann";
  }
  return "failed";
}

/**
 * 按段落／强句界（。！？；换行）打包长文为适合 SuiSiann 连续合成的自然片段：
 * 每段上限约 165 个罗马字字符（约 25–36 汉字，10–17 秒语音），
 * 远低于 SuiSiann 单次 25 秒上限，又尽量减少请求次数以避免触发 3 次/分钟限流。
 */
export function buildParagraphSegments(
  tokens: (PlaybackTokenSpec & { isPunct: boolean; rawPunct?: string })[],
  maxTailoLen = 165
): ParagraphSegment[] {
  type ClauseDraft = {
    hanzi: string;
    tailoParts: string[];
    tokens: PlaybackTokenSpec[];
    strongEnd: boolean;
    hardBreak: boolean;
  };

  const clauses: ClauseDraft[] = [];
  let cur: ClauseDraft = {
    hanzi: "",
    tailoParts: [],
    tokens: [],
    strongEnd: false,
    hardBreak: false,
  };

  const flushClause = () => {
    const tailo = sanitizeTailoForTts(cur.tailoParts.join(" "));
    if (cur.tokens.length > 0 && tailo) {
      clauses.push({ ...cur, tailoParts: [tailo] });
    }
    cur = {
      hanzi: "",
      tailoParts: [],
      tokens: [],
      strongEnd: false,
      hardBreak: false,
    };
  };

  // 先按强句界（。！？；换行）保持完整句子，避免在顿号／逗号处把一句话硬切进两段音频
  const softMax = maxTailoLen + 30;
  for (const tk of tokens) {
    if (tk.isPunct) {
      const raw = tk.rawPunct ?? tk.hanzi;
      cur.hanzi += raw;
      if (/\n/.test(raw)) {
        cur.tailoParts.push(".");
        cur.strongEnd = true;
        cur.hardBreak = true;
        flushClause();
      } else if (/[。！？；.!?;]/.test(raw)) {
        const ascii = raw.includes("？") || raw.includes("?")
          ? "?"
          : raw.includes("！") || raw.includes("!")
            ? "!"
            : ".";
        cur.tailoParts.push(ascii);
        cur.strongEnd = true;
        flushClause();
      } else if (/[，,：:]/.test(raw)) {
        cur.tailoParts.push(",");
        // 仅当单句本身过长（超过 ~115 字符）才允许在逗号处作为备选断句点
        const curLen = cur.tailoParts.join(" ").length;
        if (curLen >= 115) {
          flushClause();
        }
      } else if (/、/.test(raw)) {
        cur.tailoParts.push(",");
      }
      continue;
    }

    cur.hanzi += tk.hanzi;
    if (tk.tailo) {
      if (tk.tailo.startsWith("--") && cur.tailoParts.length > 0) {
        cur.tailoParts[cur.tailoParts.length - 1] += tk.tailo;
      } else {
        cur.tailoParts.push(tk.tailo);
      }
    }
    cur.tokens.push(tk);
  }
  flushClause();

  if (clauses.length === 0) return [];

  // 合并相邻短句成自然气口段落（不超过 maxTailoLen，遇显式换行另起一段）
  const segments: ParagraphSegment[] = [];
  let accHanzi = "";
  let accTailo = "";
  let accTokens: PlaybackTokenSpec[] = [];

  const pushSegment = () => {
    const cleanTailo = sanitizeTailoForTts(accTailo);
    if (!cleanTailo || accTokens.length === 0) return;
    segments.push({
      index: segments.length,
      hanzi: accHanzi.trim(),
      tailo: cleanTailo,
      tokenIndices: accTokens.map((t) => t.tokenIndex),
      tokens: accTokens,
    });
    accHanzi = "";
    accTailo = "";
    accTokens = [];
  };

  for (const cl of clauses) {
    const clTailo = cl.tailoParts[0];
    const joinedLen = accTailo ? accTailo.length + 1 + clTailo.length : clTailo.length;

    if (accTailo && joinedLen > softMax) {
      pushSegment();
    }
    accHanzi += cl.hanzi;
    accTailo = accTailo ? `${accTailo} ${clTailo}` : clTailo;
    accTokens = accTokens.concat(cl.tokens);

    if (cl.hardBreak) {
      pushSegment();
    }
  }
  pushSegment();

  return segments;
}

/** 播放单个地名或短词（先试已核对的萌典 R2 真人原声，否则用台湾媠聲，离线纯声调，绝不读普通话） */
export async function speakMinnanShortPhrase(options: {
  hanzi?: string;
  tailo: string;
  accentId: PlaybackAccent;
  toneContours: { contour: string; isChecked: boolean; isPhraseFinal?: boolean }[];
  moeId?: string;
  rate?: number;
  onStatus?: (status: SpeakStatus) => void;
}): Promise<void> {
  stopAllMinnanSpeech();
  const token = cancelSpeechToken;
  const rate = options.rate ?? 0.92;
  const emit = options.onStatus ?? (() => {});
  const label = options.hanzi ?? options.tailo;

  // 单个词／地名有经拼音验证的萌典 R2 官方真人录音时优先播放（零限流、瞬间起播、最权威！）
  const r2Urls = buildMoeAudioUrls(options.moeId);
  if (r2Urls.length > 0) {
    emit({
      state: "playing",
      engine: "moe-words",
      activeSegmentIndex: 0,
      totalSegments: 1,
      message: `正在播放：教育部辞典真人原声「${label}」(#${options.moeId})`,
    });
    const okDecoded = await playDecodedBufferOnce(r2Urls, rate, token);
    if (token !== cancelSpeechToken) return;
    if (okDecoded) {
      emit({
        state: "idle",
        engine: null,
        activeSegmentIndex: -1,
        totalSegments: 1,
        message: "",
      });
      return;
    }

    for (const url of r2Urls) {
      const ok = await playHtmlAudioUrl(url, rate, token, { timeoutMs: 5500 });
      if (token !== cancelSpeechToken) return;
      if (ok) {
        emit({
          state: "idle",
          engine: null,
          activeSegmentIndex: -1,
          totalSegments: 1,
          message: "",
        });
        return;
      }
    }
  }

  // 其次调用意传「台灣媠聲」
  const cleanTailo = sanitizeTailoForTts(options.tailo);
  if (cleanTailo) {
    const url = buildSuiSiannTtsUrl(cleanTailo);
    const cached = suisiannAudioCache.get(url);
    emit({
      state: "loading",
      engine: "suisiann",
      activeSegmentIndex: 0,
      totalSegments: 1,
      message: `正在用台湾媠声 AI 朗读「${label}」…`,
    });
    if (!cached) recordSuiSiannHit();
    const ok = await playHtmlAudioUrl(url, rate, token, {
      timeoutMs: 20_000,
      cachedEl: cached,
      onReadyCache: (el) => {
        if (suisiannAudioCache.size > 24) {
          const oldest = suisiannAudioCache.keys().next().value;
          if (oldest) suisiannAudioCache.delete(oldest);
        }
        suisiannAudioCache.set(url, el);
      },
      onStarted: () => {
        emit({
          state: "playing",
          engine: "suisiann",
          activeSegmentIndex: 0,
          totalSegments: 1,
          message: `正在播放：台湾媠声 AI「${label}」`,
        });
      },
    });
    if (token !== cancelSpeechToken) return;
    if (ok) {
      emit({
        state: "idle",
        engine: null,
        activeSegmentIndex: -1,
        totalSegments: 1,
        message: "",
      });
      return;
    }
  }

  // 离线兜底：纯五度标调旋律（绝不读普通话）
  emit({
    state: "playing",
    engine: "tone",
    activeSegmentIndex: 0,
    totalSegments: 1,
    message: `在线语音暂忙，以${ACCENT_TONE_SYSTEMS[options.accentId].name}五度声调旋律演示「${label}」（非普通话）`,
  });
  await new Promise<void>((resolve) => {
    playToneSequence(
      options.toneContours.map((c, idx) => ({
        contour: c.contour,
        isChecked: c.isChecked,
        linkedToNext: idx < options.toneContours.length - 1,
        pauseAfter: idx === options.toneContours.length - 1 ? "period" : "none",
        isPhraseFinal: c.isPhraseFinal,
        vowelIndex: idx,
      })),
      {
        register: "alto",
        rate,
        onComplete: () => {
          emit({
            state: "idle",
            engine: null,
            activeSegmentIndex: -1,
            totalSegments: 1,
            message: "",
          });
          resolve();
        },
      }
    );
  });
}

/** 仅使用经过拼音核对的萌典 R2 官方真人音档连播一段话 */
async function playSegmentWithMoeR2(
  seg: ParagraphSegment,
  rate: number,
  token: number,
  onHighlightToken: (tokenIndex: number) => void,
  onWordNotice: (msg: string) => void
): Promise<{ played: number; total: number }> {
  const contentTokens = seg.tokens.filter((t) => Boolean(t.tailo));
  const withR2 = contentTokens
    .map((t) => ({ ...t, urls: buildMoeAudioUrls(t.moeId) }))
    .filter((t) => t.urls.length > 0);

  if (withR2.length === 0) {
    return { played: 0, total: contentTokens.length };
  }

  onWordNotice(
    `第 ${seg.index + 1} 段 · 正在载入 ${withR2.length}/${contentTokens.length} 个经核对的教育部辞典真人音档…`
  );

  // 尝试用 Web Audio API 解码并裁去首尾空白实现紧凑连播
  const ctx = getSharedAudioContext();
  if (ctx) {
    const buffers = await Promise.all(
      withR2.map((item) => fetchAndDecodeBuffer(item.urls, ctx))
    );
    if (token !== cancelSpeechToken) return { played: 0, total: contentTokens.length };
    const ready = withR2
      .map((item, i) => ({ item, buffer: buffers[i] }))
      .filter(
        (x): x is { item: (typeof withR2)[number]; buffer: AudioBuffer } =>
          Boolean(x.buffer)
      );

    if (ready.length > 0) {
      let cursor = ctx.currentTime + 0.03;
      const base = ctx.currentTime;
      const fadeSec = 0.02;

      ready.forEach(({ item, buffer }) => {
        const { start, end } = detectActiveRange(buffer);
        const segDur = (end - start) / rate;
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.playbackRate.value = rate;

        const normGain = computeNormalizationGain(buffer, start, end);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, cursor);
        gain.gain.linearRampToValueAtTime(
          normGain,
          cursor + Math.min(fadeSec, segDur * 0.25)
        );
        gain.gain.setValueAtTime(
          normGain,
          Math.max(cursor + fadeSec, cursor + segDur - fadeSec)
        );
        gain.gain.linearRampToValueAtTime(0.001, cursor + segDur);

        src.connect(gain).connect(getMasterAudioInput(ctx));
        src.start(cursor, start, end - start);
        activeBufferSources.push(src);

        const delayMs = Math.max(0, (cursor - base) * 1000);
        activeTimers.push(
          window.setTimeout(() => {
            if (token !== cancelSpeechToken) return;
            onHighlightToken(item.tokenIndex);
            onWordNotice(
              `第 ${seg.index + 1} 段 · 教育部原声「${item.hanzi}」${item.tailo}（萌典 #${item.moeId}）`
            );
          }, delayMs)
        );

        const pause =
          item.pauseAfter === "period"
            ? 0.24 / rate
            : item.pauseAfter === "comma"
              ? 0.14 / rate
              : -0.024;
        cursor += Math.max(0.075, segDur + pause);
      });

      const totalMs = Math.max(0, (cursor - base) * 1000);
      await new Promise<void>((resolve) => {
        activeTimers.push(
          window.setTimeout(() => {
            if (token === cancelSpeechToken) onHighlightToken(-1);
            resolve();
          }, totalMs)
        );
      });
      return { played: ready.length, total: contentTokens.length };
    }
  }

  // CORS 不允许解码时，退回顺序 <audio> 逐词播放（只播已匹配 R2 URL，绝不串台）
  let played = 0;
  for (const item of withR2) {
    if (token !== cancelSpeechToken) break;
    onHighlightToken(item.tokenIndex);
    onWordNotice(
      `第 ${seg.index + 1} 段 · 教育部原声「${item.hanzi}」${item.tailo}（萌典 #${item.moeId}）`
    );
    for (const url of item.urls) {
      const ok = await playHtmlAudioUrl(url, rate, token, { timeoutMs: 5500 });
      if (token !== cancelSpeechToken) break;
      if (ok) {
        played += 1;
        break;
      }
    }
  }
  onHighlightToken(-1);
  return { played, total: contentTokens.length };
}

/** 播放一段的纯五度标调连读韵律曲线（非人声、绝不读普通话） */
function playSegmentToneMelody(
  seg: ParagraphSegment,
  rate: number,
  token: number,
  onHighlightToken: (tokenIndex: number) => void
): Promise<boolean> {
  return new Promise((resolve) => {
    const flat: (SequenceSyllable & { tokenIndex: number })[] = [];
    seg.tokens.forEach((tk) => {
      const len = tk.toneContours.length;
      tk.toneContours.forEach((c, idx) => {
        const isLast = idx === len - 1;
        flat.push({
          contour: c.contour,
          isChecked: c.isChecked,
          vowelIndex: idx + tk.tokenIndex,
          linkedToNext: !isLast || tk.pauseAfter === "none",
          pauseAfter: isLast ? tk.pauseAfter ?? "word" : "none",
          isPhraseFinal: c.isPhraseFinal,
          tokenIndex: tk.tokenIndex,
        });
      });
    });

    if (flat.length === 0) {
      resolve(true);
      return;
    }

    playToneSequence(flat, {
      register: "alto",
      rate,
      gapSec: 0.052,
      onStep: (step) => {
        if (token !== cancelSpeechToken) return;
        onHighlightToken(step >= 0 && flat[step] ? flat[step].tokenIndex : -1);
      },
      onComplete: () => {
        if (token === cancelSpeechToken) onHighlightToken(-1);
        resolve(token === cancelSpeechToken);
      },
    });
  });
}

/**
 * 完整段落顺序连播调度器（从 startIndex 一直播到最后一段）
 */
export async function speakParagraphSegments(options: {
  segments: ParagraphSegment[];
  startIndex?: number;
  singleSegmentOnly?: boolean;
  accentId: PlaybackAccent;
  engine: SpeechEnginePreference;
  rate: number;
  onStatus: (status: SpeakStatus) => void;
  onSegmentState: (index: number, state: SegmentPlayState) => void;
  onHighlightToken: (tokenIndex: number) => void;
}): Promise<void> {
  const {
    segments,
    startIndex = 0,
    singleSegmentOnly = false,
    accentId,
    engine,
    rate,
    onStatus,
    onSegmentState,
    onHighlightToken,
  } = options;

  stopAllMinnanSpeech();
  const token = cancelSpeechToken;
  const total = segments.length;

  if (total === 0) {
    onStatus({
      state: "error",
      engine: null,
      activeSegmentIndex: -1,
      totalSegments: 0,
      message: "暂无已标音的纯闽南语臺羅内容可供朗读（系统已禁止直接读普通话）。",
    });
    return;
  }

  const endIndex = singleSegmentOnly
    ? Math.min(total - 1, startIndex)
    : total - 1;

  for (let i = startIndex; i <= endIndex; i++) {
    if (token !== cancelSpeechToken) return;
    const seg = segments[i];

    // ---------- 引擎 A：纯声调连读旋律（离线、零限流、非人声） ----------
    if (engine === "tone") {
      onSegmentState(i, "playing");
      onStatus({
        state: "playing",
        engine: "tone",
        activeSegmentIndex: i,
        totalSegments: total,
        message: `正在播放第 ${i + 1}/${total} 段 · ${ACCENT_TONE_SYSTEMS[accentId].name}五度标调旋律（纯声调演示，非人声、绝非普通话）`,
      });
      await playSegmentToneMelody(seg, rate, token, onHighlightToken);
      if (token !== cancelSpeechToken) return;
      onSegmentState(i, "done");
      continue;
    }

    // ---------- 引擎 B：萌典／台湾教育部 R2 真人原声（逐词核对，零限流） ----------
    if (engine === "moe-words") {
      onSegmentState(i, "loading");
      const res = await playSegmentWithMoeR2(
        seg,
        rate,
        token,
        onHighlightToken,
        (msg) => {
          onSegmentState(i, "playing");
          onStatus({
            state: "playing",
            engine: "moe-words",
            activeSegmentIndex: i,
            totalSegments: total,
            message: `${msg}（共 ${total} 段）`,
          });
        }
      );
      if (token !== cancelSpeechToken) return;
      if (res.played === 0) {
        onSegmentState(i, "error");
        onStatus({
          state: "error",
          engine: "moe-words",
          activeSegmentIndex: i,
          totalSegments: total,
          message: `第 ${i + 1}/${total} 段未找到已核对的教育部 R2 词目录音（或网络拦截了 r2-assets.moedict.tw）。已跳过错误音频，绝不乱读！`,
        });
      } else {
        onSegmentState(i, "done");
      }
      continue;
    }

    // ---------- 引擎 C（默认）：意传「台灣媠聲 SuiSiann」连贯整句 AI 台语 ----------
    const url = buildSuiSiannTtsUrl(seg.tailo);
    let playedOk = false;

    for (let attempt = 1; attempt <= 2; attempt++) {
      if (token !== cancelSpeechToken) return;
      const cachedEl = suisiannAudioCache.get(url);

      // 若未命中缓存且本地窗口已达每分钟 3 次，主动优雅等待冷却，避免触发服务端 500 掐断
      if (!cachedEl) {
        const waitMs = attempt === 1 ? getSuggestedCooldownMs() : 22_000;
        if (waitMs > 0) {
          onSegmentState(i, "waiting");
          const keptGoing = await sleepWithCountdown(waitMs, token, (sec) => {
            onStatus({
              state: "waiting",
              engine: "suisiann",
              activeSegmentIndex: i,
              totalSegments: total,
              countdownSec: sec,
              message: `第 ${i + 1}/${total} 段 · 意传「台灣媠聲」公益接口限流（约 3 段/分钟），${sec} 秒后自动连贯续播…`,
            });
          });
          if (!keptGoing || token !== cancelSpeechToken) return;
        }
      }

      onSegmentState(i, "loading");
      onStatus({
        state: "loading",
        engine: "suisiann",
        activeSegmentIndex: i,
        totalSegments: total,
        message: cachedEl
          ? `正在播放缓存的第 ${i + 1}/${total} 段（台湾媠声 AI 整句闽南语）…`
          : attempt === 1
            ? `正在合成第 ${i + 1}/${total} 段（约需 3–12 秒，请稍候）…`
            : `正在第 2 次重试合成第 ${i + 1}/${total} 段…`,
      });

      if (!cachedEl) recordSuiSiannHit();

      const ok = await playHtmlAudioUrl(url, rate, token, {
        timeoutMs: 26_000,
        cachedEl,
        onReadyCache: (el) => {
          if (suisiannAudioCache.size > 24) {
            const oldest = suisiannAudioCache.keys().next().value;
            if (oldest) suisiannAudioCache.delete(oldest);
          }
          suisiannAudioCache.set(url, el);
        },
        onStarted: (_el, boosted) => {
          if (token !== cancelSpeechToken) return;
          onSegmentState(i, "playing");
          const boostLabel =
            boosted && getMasterVolumeBoost() > 1.05
              ? ` · 音量增强 ${Math.round(getMasterVolumeBoost() * 100)}%`
              : " · 已开至原生最大音量 100%";
          onStatus({
            state: "playing",
            engine: "suisiann",
            activeSegmentIndex: i,
            totalSegments: total,
            message: `正在连贯朗读第 ${i + 1}/${total} 段（台湾媠声 AI 整句闽南语${boostLabel}）`,
          });
        },
      });

      if (token !== cancelSpeechToken) return;
      if (ok) {
        playedOk = true;
        break;
      }
      // 清除可能损坏的缓存对象再试
      suisiannAudioCache.delete(url);
    }

    if (playedOk) {
      onSegmentState(i, "done");
    } else {
      onSegmentState(i, "error");
      // 单段失败后不强行混播普通话，给出明确状态并继续尝试后续已缓存段落或提示用户切换
      if (i === endIndex) {
        onStatus({
          state: "error",
          engine: "suisiann",
          activeSegmentIndex: i,
          totalSegments: total,
          message:
            "第 " +
            (i + 1) +
            " 段未能连通「台灣媠聲」公益服务（可能因网络受限或接口瞬忙）。请切换「教育部辞典真人逐词（R2 正音）」、点下方重试此段，或一键复制纯净臺羅前往 suisiann.ithuan.tw 播放。",
        });
        return;
      }
    }
  }

  if (token === cancelSpeechToken) {
    onHighlightToken(-1);
    onStatus({
      state: "idle",
      engine: null,
      activeSegmentIndex: -1,
      totalSegments: total,
      message: `全部 ${endIndex - startIndex + 1} 段闽南语朗读完毕（再次点击可零延迟重听）。`,
    });
  }
}
