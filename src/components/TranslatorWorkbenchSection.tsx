import {useAccent} from "../useAccent";
import { displayChinese } from "../siteLanguage";
import {SpeechControls, useSpeechSettings} from "./SpeechControls";
import {ReadingDesk} from "./ReadingDesk";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Brain,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  ExternalLink,
  Globe,
  History,
  ListMusic,
  Loader2,
  MapPin,
  Mic,
  MicOff,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
  X,
} from "lucide-react";
import {
  ACCENT_TONE_SYSTEMS,
  DialectAccentId,
  LexiconEntry,
  PHRASE_CATEGORIES,
  PHRASE_LEXICON,
  PhraseCategory,
  PhraseSyllable,
} from "../data/minnanData";
import {
  CORE_DICT,
  EVERYDAY_PHRASE_GROUPS,
  MOE_QUICK_WORDS,
  SAMPLE_SENTENCES,
} from "../data/minnanDictionary";
import { MINNAN_PLACES } from "../data/minnanPlaces";
import {
  MERGED_DICT_COUNT,
  TranslatedToken,
  WordContrastOption,
  WordContrastResult,
  extractMoeCandidates,
  findPlaceByQuery,
  lookupWordWithMoeContrast,
  simpToTrad,
  stripToneMarks,
  tailoPhraseToContours,
  tailoToNumeric,
  tailoToPoj,
  tradToSimp,
  TranslationResult,
  translateMandarinToMinnan,
  translateMinnanToMandarin,
  transliterateTaigiHanziToResult,
} from "../utils/minnanTranslator";
import {
  MoeDictEntry,
  SegmentPlayState,
  SpeakStatus,
  SpeechEnginePreference,
  batchResolveMoeWords,
  buildSutianSearchUrl,
  fetchMoeEntry,
  getCachedMoeEntry,
  isSegmentCached,
  pickBestHeteronym,
  playSingleMoeWordAudio,
  speakMinnanShortPhrase,
  speakParagraphSegments,
  stopAllMinnanSpeech,
} from "../utils/moeDictService";
import {
  HANZI_STATS,
  ensureCompoundsLoaded,
  getLoadedCompounds,
  subscribeCompoundsReady,
} from "../utils/hanziCorpus";
import {
  getSharedAudioContext,
  playToneSequence,
  stopTonePlayback,
} from "../utils/toneAudio";
import {
  ParallelSentenceMatch,
  RegisterPreference,
  ensureParallelLoaded,
  getParallelCount,
  isParallelReady,
  searchParallelExamples,
  subscribeParallelReady,
} from "../utils/semanticEngine";
import {
  ENGLISH_SAMPLE_SENTENCES,
  EnglishBridgeSource,
  getCachedEnglishBridge,
  looksLikeEnglishInput,
  splitEnglishDisplaySentences,
  translateEnglishToChinese,
} from "../utils/englishBridge";
import { HanziAtlasPanel } from "./HanziAtlasPanel";
import { EditorialReveal, OPTICAL_EASE } from "./MotionPrimitives";

export interface ExternalTranslatorPrompt {
  text: string;
  autoSpeak?: boolean;
  nonce: number;
}

interface TranslatorWorkbenchSectionProps {
  externalPrompt?: ExternalTranslatorPrompt | null;
}

type WorkbenchTab = "translate" | "moe-dict" | "hanzi" | "curated";
type Direction = "zh-to-nan" | "en-to-zh-nan" | "nan-to-zh";
type ReadingLayout = "fluent" | "bilingual" | "ruby";
type RomanFormat = "tailo" | "poj" | "numeric";
type ReadingMode = "sandhi" | "citation";

interface HistoryItem {
  direction: Direction;
  input: string;
  output: string;
  tailo: string;
}

const IDLE_STATUS: SpeakStatus = {
  state: "idle",
  engine: null,
  activeSegmentIndex: -1,
  totalSegments: 0,
  message: "",
};

const HISTORY_STORAGE_KEY = "bansiann_translation_history_v1";

function loadHistory(): HistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 6) : [];
  } catch {
    return [];
  }
}

function saveHistory(items: HistoryItem[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(items.slice(0, 6))
    );
  } catch {
    // 忽略隐私模式配额限制
  }
}

function resolveCuratedSyllableContour(
  syl: PhraseSyllable,
  accentId: DialectAccentId,
  mode: ReadingMode
): { contour: string; shifted: boolean; label: string } {
  const system = ACCENT_TONE_SYSTEMS[accentId];
  let slot = system.tones.find((t) => t.num === syl.toneNum);
  if (!slot?.citation && accentId === "quanzhou" && syl.toneNum === 7) {
    slot = system.tones.find((t) => t.num === 3);
  }
  const citation = slot?.citation ?? "33";
  let sandhi = slot?.sandhi ?? citation;
  if (syl.toneNum === 4 && syl.glottalStop) {
    if (accentId === "amoy") sandhi = "21";
    else if (accentId === "quanzhou") sandhi = "5";
    else if (accentId === "zhangzhou") sandhi = "53";
  }
  const useSandhi = mode === "sandhi" && syl.sandhi;
  const activeContour = useSandhi ? sandhi : citation;
  const shifted = useSandhi && sandhi !== citation;
  return {
    contour: activeContour,
    shifted,
    label: shifted ? `${citation}→${sandhi}` : `${citation}`,
  };
}

/** 台湾教育部辞典官方词条卡片（绑定与萌典 "_" 编号 100% 一致的 Cloudflare R2 真人音档） */
const MoeEntryCard: React.FC<{
  entry: MoeDictEntry;
  highlightTailo?: string;
  rate: number;
  onClose?: () => void;
}> = ({ entry, highlightTailo, rate, onClose }) => {
  const [audioMsg, setAudioMsg] = useState<string>("");
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const matchedHet = pickBestHeteronym(entry, highlightTailo);

  const handlePlayWord = async (
    key: string,
    audioUrls: string[],
    tailo: string
  ) => {
    setPlayingKey(key);
    setAudioMsg("正在载入教育部辞典真人录音（萌典 R2 CDN）…");
    const res = await playSingleMoeWordAudio(audioUrls, tailo, rate);
    setPlayingKey(null);
    if (res === "moe") {
      setAudioMsg("");
    } else if (res === "suisiann") {
      setAudioMsg("R2 暂未收录此词独立录音，已以台湾媠声 AI 语音补播。");
    } else {
      setAudioMsg("当前网络无法直连外部音频源，可点击右侧直达辞典官网收听。");
    }
  };

  const handlePlayExample = async (tailo: string, exKey: string) => {
    setPlayingKey(exKey);
    await speakMinnanShortPhrase({
      hanzi: "例句",
      tailo,
      accentId: "amoy",
      toneContours: tailoPhraseToContours(tailo, "amoy"),
      rate,
      onStatus: (st) => {
        if (st.message) setAudioMsg(st.message);
      },
    });
    setPlayingKey(null);
  };

  return (
    <div className="rounded-xl border border-[#C9DDF0] bg-[#F7FAFE] p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#DCE8F5] pb-3">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#1A5F9C] px-2.5 py-0.5 text-[10.5px] font-medium text-white">
            <BookOpen className="h-3 w-3" />
            臺灣教育部《臺灣台語常用詞辭典》· 萌典 R2 同源正音
          </span>
          <h4 className="mt-2 font-serif-editorial text-2xl font-semibold text-[#202124]">
            {entry.title}
          </h4>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {entry.heteronyms[0]?.moedictUrl && (
            <a
              href={entry.heteronyms[0].moedictUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-[#C9DDF0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#1A5F9C] hover:bg-[#EAF2FA]"
            >
              <span>萌典原页</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
          <a
            href={buildSutianSearchUrl(entry.title, "tai_su")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-[#C9DDF0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#1A5F9C] hover:bg-[#EAF2FA]"
          >
            <span>教典官网</span>
            <ExternalLink className="h-3 w-3" />
          </a>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1 text-[#5F6368] hover:bg-white hover:text-[#202124]"
              aria-label="收起辞典释义"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="mt-3.5 space-y-4">
        {entry.heteronyms.map((het, hIdx) => {
          const isMatchedReading =
            matchedHet?.id === het.id && Boolean(highlightTailo);
          const btnKey = het.id || `h-${hIdx}`;
          return (
            <div
              key={btnKey}
              className={`space-y-2.5 ${
                isMatchedReading
                  ? "rounded-xl bg-white/75 p-3 ring-1 ring-[#1A5F9C]/35"
                  : ""
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-num text-[15px] font-semibold text-[#C83E2B]">
                  {het.tailo}
                </span>
                {het.reading && (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10.5px] font-semibold ${
                      het.reading.includes("白") || het.reading.includes("替")
                        ? "bg-[#E8F4EE] text-[#155C3E]"
                        : "bg-[#FCEBE8] text-[#9A2A1B]"
                    }`}
                  >
                    {het.reading}讀
                  </span>
                )}
                {isMatchedReading && (
                  <span className="rounded bg-[#EAF2FA] px-1.5 py-0.5 text-[10.5px] font-medium text-[#134978]">
                    当前采用此音
                  </span>
                )}
                <span className="font-mono-num text-xs text-[#5F6368]">
                  POJ: {tailoToPoj(het.tailo.split(" / ")[0])}
                </span>
                {het.id && (
                  <span className="font-mono-num rounded bg-white px-1.5 py-0.5 text-[10.5px] text-[#70757A] ring-1 ring-[#DCE8F5]">
                    R2 #{het.id.padStart(5, "0")}
                  </span>
                )}
                {het.audioUrls.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      handlePlayWord(
                        btnKey,
                        het.audioUrls,
                        het.tailo.split(" / ")[0]
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#1A5F9C] px-3 py-1 text-[11.5px] font-medium text-white transition-colors hover:bg-[#134978]"
                  >
                    {playingKey === btnKey ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Volume2 className="h-3 w-3" />
                    )}
                    <span>播真人正音</span>
                  </button>
                )}
              </div>

              {het.synonyms.length > 0 && (
                <p className="text-xs text-[#5F6368]">
                  <span className="font-medium text-[#202124]">近义／对应：</span>
                  {het.synonyms.join("、")}
                </p>
              )}

              <ol className="space-y-2 text-[13.5px] leading-relaxed text-[#202124]">
                {het.definitions.map((def, dIdx) => (
                  <li
                    key={dIdx}
                    className="rounded-lg bg-white/95 px-3.5 py-2.5 ring-1 ring-[#E4EDF7]"
                  >
                    <div className="flex items-start gap-2">
                      {def.type && (
                        <span className="mt-0.5 shrink-0 rounded bg-[#EAF2FA] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#134978]">
                          {def.type}
                        </span>
                      )}
                      <span>{def.gloss}</span>
                    </div>
                    {def.examples.length > 0 && (
                      <div className="mt-2 space-y-1.5 border-l-2 border-[#C83E2B]/40 pl-3 text-xs">
                        {def.examples.slice(0, 2).map((ex, eIdx) => {
                          const exKey = `ex-${hIdx}-${dIdx}-${eIdx}`;
                          return (
                            <div key={eIdx} className="space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-medium text-[#202124]">
                                  <span translate="no">{ex.hanzi}</span>
                                </span>
                                {ex.tailo && (
                                  <button
                                    type="button"
                                    onClick={() => handlePlayExample(ex.tailo, exKey)}
                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1A5F9C] hover:underline"
                                  >
                                    <Volume2 className="h-3 w-3" />
                                    <span>
                                      {playingKey === exKey ? "播放中" : "朗读例句"}
                                    </span>
                                  </button>
                                )}
                              </div>
                              {ex.tailo && (
                                <div className="font-mono-num text-[11px] text-[#C83E2B]">
                                  {ex.tailo}
                                </div>
                              )}
                              {ex.mandarin && (
                                <div className="text-[#5F6368]">{ex.mandarin}</div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          );
        })}
      </div>

      {audioMsg && (
        <p className="mt-3 text-[11.5px] text-[#8F6100]">{audioMsg}</p>
      )}
    </div>
  );
};

/* ============================================================================
 * 主工作台组件
 * ========================================================================== */

export const TranslatorWorkbenchSection: React.FC<
  TranslatorWorkbenchSectionProps
> = ({ externalPrompt }) => {
  const [activeTab, setActiveTab] = useState<WorkbenchTab>("translate");
  const [accentId, setAccentId] = useAccent();

  // ---------- Tab 1：整段双向翻译与畅读状态 ----------
  const [direction, setDirection] = useState<Direction>("zh-to-nan");
  const [inputText, setInputText] = useState<string>(() => displayChinese(SAMPLE_SENTENCES[0].zh));
  const [readingLayout, setReadingLayout] = useState<ReadingLayout>("fluent");
  const [romanFormat, setRomanFormat] = useState<RomanFormat>("tailo");
  const settings = useSpeechSettings();
  const {enginePref, setEnginePref, speechRate} = settings;
  const [showPhraseDrawer, setShowPhraseDrawer] = useState<boolean>(false);
  const [phraseGroupId, setPhraseGroupId] = useState<string>(
    EVERYDAY_PHRASE_GROUPS[0].id
  );
  const [showQueuePanel, setShowQueuePanel] = useState<boolean>(false);

  const [liveMoeCache, setLiveMoeCache] = useState<
    Record<string, MoeDictEntry | null>
  >({});
  const [liveXrefCache, setLiveXrefCache] = useState<Record<string, string[]>>(
    {}
  );
  const [enrichingMoe, setEnrichingMoe] = useState(false);
  const [corpusVersion, setCorpusVersion] = useState(() =>
    getLoadedCompounds() ? 1 : 0
  );
  const [parallelVersion, setParallelVersion] = useState(() =>
    isParallelReady() ? 1 : 0
  );
  const [registerPref, setRegisterPref] = useState<RegisterPreference>("auto");
  const [showSemanticPanel, setShowSemanticPanel] = useState(false);
  const [aiOverride, setAiOverride] = useState<{
    sourceInput: string;
    label: string;
    result: TranslationResult;
  } | null>(null);
  const [useAiOverride, setUseAiOverride] = useState(true);

  // 挂载后静默加载 53,693 条复合词、4,168 条教育部 HoaBun 对照与 9,457 句官方平行例句
  useEffect(() => {
    const unsubComp = subscribeCompoundsReady(() => {
      setCorpusVersion((v) => v + 1);
    });
    const unsubPara = subscribeParallelReady(() => {
      setParallelVersion((v) => v + 1);
    });
    void ensureCompoundsLoaded();
    void ensureParallelLoaded();
    return () => {
      unsubComp();
      unsubPara();
    };
  }, []);

  const [selectedTokenWord, setSelectedTokenWord] = useState<string | null>(null);
  const [selectedMoeLoading, setSelectedMoeLoading] = useState(false);
  const [speakStatus, setSpeakStatus] = useState<SpeakStatus>(IDLE_STATUS);
  const [segmentStates, setSegmentStates] = useState<
    Record<number, SegmentPlayState>
  >({});
  const [highlightTokenIdx, setHighlightTokenIdx] = useState<number>(-1);
  const [copiedMode, setCopiedMode] = useState<
    "all" | "tailo" | "word" | "pivot" | null
  >(null);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [micNote, setMicNote] = useState<string>("");
  const [history, setHistory] = useState<HistoryItem[]>(() => loadHistory());
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  // ---------- 英语 → 中文（桥接）→ 闽南话状态 ----------

  const [pivotChinese, setPivotChinese] = useState<string>("");
  const [pivotSource, setPivotSource] = useState<EnglishBridgeSource>("empty");
  const [pivotSourceLabel, setPivotSourceLabel] = useState<string>("");
  const [pivotLoading, setPivotLoading] = useState<boolean>(false);
  const [pivotNotice, setPivotNotice] = useState<string>("");
  const [pivotIsManual, setPivotIsManual] = useState<boolean>(false);
  const [pivotRefreshNonce, setPivotRefreshNonce] = useState<number>(0);

  // ---------- Tab 2：单字词「教育部辞典对照翻译」状态 ----------
  const [dictQuery, setDictQuery] = useState<string>("番茄");
  const [dictEnBridgeNote, setDictEnBridgeNote] = useState<{
    en: string;
    zh: string;
    label: string;
  } | null>(null);
  const [contrastResult, setContrastResult] =
    useState<WordContrastResult | null>(null);
  const [selectedOptionIdx, setSelectedOptionIdx] = useState<number>(0);
  const [dictLoading, setDictLoading] = useState<boolean>(false);
  const [dictAudioStatus, setDictAudioStatus] = useState<string>("");
  const [dictPlaying, setDictPlaying] = useState<boolean>(false);

  // ---------- Tab 3：精选典藏与诗谚状态 ----------
  const [curatedCategory, setCuratedCategory] = useState<PhraseCategory>("all");
  const [curatedQuery, setCuratedQuery] = useState<string>("");
  const [curatedSelectedId, setCuratedSelectedId] = useState<string>(
    PHRASE_LEXICON[0].id
  );
  const [curatedReadingMode, setCuratedReadingMode] =
    useState<ReadingMode>("sandhi");
  const [curatedPlayingStep, setCuratedPlayingStep] = useState<number>(-1);
  const [curatedPlaying, setCuratedPlaying] = useState<boolean>(false);
  const [curatedCopied, setCuratedCopied] = useState<boolean>(false);
  const curatedCancelRef = useRef<(() => void) | null>(null);

  const isEnglishMode = direction === "en-to-zh-nan";
  const isToMinnan = direction !== "nan-to-zh";

  // 英文模式：将 inputText 自动桥接为简体普通话 pivotChinese（命中精选句/缓存零延迟，其余防抖联网）
  useEffect(() => {
    if (direction !== "en-to-zh-nan") {
      setPivotLoading(false);
      return;
    }
    if (pivotIsManual) return;

    const trimmed = inputText.trim();
    if (!trimmed) {
      setPivotChinese("");
      setPivotSource("empty");
      setPivotSourceLabel("");
      setPivotNotice("");
      setPivotLoading(false);
      return;
    }

    const skipCurated = pivotRefreshNonce > 0;
    if (!skipCurated) {
      const instant = getCachedEnglishBridge(trimmed);
      if (instant) {
        setPivotChinese(instant.chinese);
        setPivotSource(instant.source);
        setPivotSourceLabel(instant.sourceLabel);
        setPivotNotice(instant.notice ?? "");
        setPivotLoading(false);
        return;
      }
    }

    let disposed = false;
    setPivotLoading(true);
    const timer = window.setTimeout(async () => {
      const res = await translateEnglishToChinese(trimmed, { skipCurated });
      if (disposed) return;
      setPivotChinese(res.chinese);
      setPivotSource(res.source);
      setPivotSourceLabel(res.sourceLabel);
      setPivotNotice(res.notice ?? "");
      setPivotLoading(false);
    }, 320);

    return () => {
      disposed = true;
      window.clearTimeout(timer);
    };
  }, [direction, inputText, pivotIsManual, pivotRefreshNonce]);

  const effectiveSourceForMinnan = isEnglishMode ? pivotChinese : inputText;

  // 若用户在「普通话」模式下粘贴了纯英文，温柔提示一键切换三语桥接
  const showEnglishSwitchHint = useMemo(() => {
    if (direction !== "zh-to-nan") return false;
    return looksLikeEnglishInput(inputText);
  }, [direction, inputText]);

  const englishDisplaySentences = useMemo(() => {
    if (!isEnglishMode || !inputText.trim()) return [];
    return splitEnglishDisplaySentences(inputText);
  }, [isEnglishMode, inputText]);

  // 实时计算本地语境语义消歧译文
  const baseResult = useMemo(() => {
    void corpusVersion;
    return isToMinnan
      ? translateMandarinToMinnan(
          effectiveSourceForMinnan,
          accentId,
          liveMoeCache,
          liveXrefCache,
          registerPref
        )
      : translateMinnanToMandarin(inputText, accentId, liveMoeCache);
  }, [
    isToMinnan,
    effectiveSourceForMinnan,
    inputText,
    accentId,
    liveMoeCache,
    liveXrefCache,
    corpusVersion,
    registerPref,
  ]);

  const overrideKey = isEnglishMode ? `${inputText}__${pivotChinese}` : inputText;
  const hasValidOverride =
    aiOverride !== null && aiOverride.sourceInput === overrideKey;
  const result =
    hasValidOverride && useAiOverride ? aiOverride.result : baseResult;

  // 从 9,457 句台湾教育部官方平行例句中毫秒检索 Top-4 语义相似参考句
  const parallelMatches = useMemo(() => {
    void parallelVersion;
    if (!isToMinnan || !effectiveSourceForMinnan.trim()) return [];
    return searchParallelExamples(tradToSimp(effectiveSourceForMinnan), 4);
  }, [isToMinnan, effectiveSourceForMinnan, parallelVersion]);

  const topExactParallel =
    parallelMatches[0] && parallelMatches[0].score >= 0.85
      ? parallelMatches[0]
      : null;


  const resolveEnglishPivotNow = async (rawEn: string): Promise<string> => {
    if (pivotIsManual && pivotChinese.trim()) return pivotChinese;
    const trimmed = rawEn.trim();
    if (!trimmed) return "";
    const cached = getCachedEnglishBridge(trimmed);
    if (cached) {
      setPivotChinese(cached.chinese);
      setPivotSource(cached.source);
      setPivotSourceLabel(cached.sourceLabel);
      setPivotNotice(cached.notice ?? "");
      return cached.chinese;
    }
    setPivotLoading(true);
    const res = await translateEnglishToChinese(trimmed);
    setPivotChinese(res.chinese);
    setPivotSource(res.source);
    setPivotSourceLabel(res.sourceLabel);
    setPivotNotice(res.notice ?? "");
    setPivotLoading(false);
    return res.chinese;
  };


  const handleAdoptParallel = (ex: ParallelSentenceMatch) => {
    handleStopSpeaking();
    const mapped = transliterateTaigiHanziToResult(
      ex.taigi,
      inputText.trim() || ex.zh,
      accentId,
      liveMoeCache,
      "colloquial"
    );
    setAiOverride({
      sourceInput: overrideKey,
      label: "台湾教育部官方辞典原句译文",
      result: {
        ...mapped,
        outputTailo: ex.tailo,
        speechTailo: ex.tailo,
        outputPoj: tailoToPoj(ex.tailo),
        outputNumeric: tailoToNumeric(ex.tailo),
        sentences:
          mapped.sentences.length === 1
            ? [
                {
                  ...mapped.sentences[0],
                  tailo: ex.tailo,
                  poj: tailoToPoj(ex.tailo),
                },
              ]
            : mapped.sentences,
        segments:
          mapped.segments.length === 1
            ? [{ ...mapped.segments[0], tailo: ex.tailo }]
            : mapped.segments,
      },
    });
    setUseAiOverride(true);
  };

  // 检测 Tab 1 输入（或英文桥接后的中文词）是否为独立单词（≤6 汉字且无句读标点）
  const singleWordInspect = useMemo(() => {
    const trimmed = effectiveSourceForMinnan.trim().replace(/[。！？?!.]+$/, "");
    if (!trimmed || trimmed.length > 6) return null;
    if (/[，。！？；,.!?;\s\n]/.test(trimmed)) return null;
    if (!/^[\u3400-\u9FFF\u{20000}-\u{2FA1F}]+$/u.test(trimmed)) return null;
    const place = findPlaceByQuery(trimmed);
    if (place) {
      return { kind: "place" as const, term: trimmed, place };
    }
    return { kind: "word" as const, term: trimmed };
  }, [effectiveSourceForMinnan]);

  // 按换行分组的双语对照句，确保「畅读全文」忠实呈现多段呼吸间距
  const paragraphsOfSentences = useMemo(() => {
    const groups: (typeof result.sentences)[] = [];
    for (const s of result.sentences) {
      if (!groups[s.paragraphIndex]) groups[s.paragraphIndex] = [];
      groups[s.paragraphIndex].push(s);
    }
    return groups.filter(Boolean);
  }, [result.sentences]);

  // 文本变化时重置分段播放徽章
  useEffect(() => {
    setSegmentStates({});
  }, [inputText, direction, accentId]);

  // 后台并发同步非地名词条的萌典（api/a/ 华→台 xrefs + t/ 正音与 R2 ID）
  useEffect(() => {
    if (!inputText.trim()) return;
    const candidates = extractMoeCandidates(result, 60).filter(
      (w) => !(w in liveMoeCache) && !(w in liveXrefCache)
    );
    if (candidates.length === 0) return;

    let disposed = false;
    const timer = window.setTimeout(async () => {
      setEnrichingMoe(true);
      const { entries, xrefs } = await batchResolveMoeWords(candidates, 6);
      if (disposed) return;
      setLiveMoeCache((prev) => ({ ...prev, ...entries }));
      setLiveXrefCache((prev) => ({ ...prev, ...xrefs }));
      setEnrichingMoe(false);
    }, 360);

    return () => {
      disposed = true;
      window.clearTimeout(timer);
    };
  }, [inputText, result, liveMoeCache, liveXrefCache]);

  const ensureParagraphResolved = async (
    targetText: string,
    targetDir: Direction,
    needAllR2Ids: boolean
  ) => {
    await Promise.race([
      ensureCompoundsLoaded(),
      new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 1500)),
    ]);
    const resolvedTargetText =
      targetDir === "en-to-zh-nan"
        ? await resolveEnglishPivotNow(targetText)
        : targetText;
    const draft =
      targetDir !== "nan-to-zh"
        ? translateMandarinToMinnan(
            resolvedTargetText,
            accentId,
            liveMoeCache,
            liveXrefCache,
            registerPref
          )
        : translateMinnanToMandarin(resolvedTargetText, accentId, liveMoeCache);

    const allCandidates = extractMoeCandidates(draft, 80);
    const missing = allCandidates.filter((w) => {
      if (needAllR2Ids) return !(w in liveMoeCache);
      return (
        !(w in liveMoeCache) &&
        (draft.unmatchedWords.some((u) => w.includes(u)) || w.length === 1)
      );
    });

    if (missing.length === 0) return draft;

    setSpeakStatus({
      state: "loading",
      engine: enginePref,
      activeSegmentIndex: 0,
      totalSegments: Math.max(1, draft.segments.length),
      message: `正在同步台湾教育部辞典正音（${missing.length} 词）…`,
    });

    const resolved = await Promise.race([
      batchResolveMoeWords(missing, 8),
      new Promise<null>((resolve) =>
        window.setTimeout(() => resolve(null), needAllR2Ids ? 5500 : 3800)
      ),
    ]);
    if (!resolved) return draft;

    const mergedEntries = { ...liveMoeCache, ...resolved.entries };
    const mergedXrefs = { ...liveXrefCache, ...resolved.xrefs };
    setLiveMoeCache(mergedEntries);
    setLiveXrefCache(mergedXrefs);

    return targetDir !== "nan-to-zh"
      ? translateMandarinToMinnan(
          resolvedTargetText,
          accentId,
          mergedEntries,
          mergedXrefs,
          registerPref
        )
      : translateMinnanToMandarin(resolvedTargetText, accentId, mergedEntries);
  };

  // 接收来自「台闽地名声景志」的一键代入造句并顺滑播报
  useEffect(() => {
    if (!externalPrompt?.text) return;
    setActiveTab("translate");
    setDirection("zh-to-nan");
    setSelectedTokenWord(null);
    setInputText(externalPrompt.text);
    setSegmentStates({});

    if (externalPrompt.autoSpeak) {
      void (async () => {
        const fresh = await ensureParagraphResolved(
          externalPrompt.text,
          "zh-to-nan",
          enginePref === "moe-words"
        );
        await speakParagraphSegments({
          segments: fresh.segments,
          startIndex: 0,
          accentId,
          engine: enginePref,
          rate: speechRate,
          onStatus: setSpeakStatus,
          onSegmentState: (idx, st) =>
            setSegmentStates((prev) => ({ ...prev, [idx]: st })),
          onHighlightToken: setHighlightTokenIdx,
        });
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalPrompt?.nonce]);

  useEffect(() => {
    return () => {
      stopAllMinnanSpeech();
      recognitionRef.current?.stop();
    };
  }, []);

  const recordHistory = () => {
    const src = inputText.trim();
    const out = isToMinnan ? result.outputHanzi : result.outputMandarin;
    if (!src || !out) return;
    setHistory((prev) => {
      const dedup = prev.filter((item) => item.input !== src);
    const next: HistoryItem[] = [
      { direction, input: src, output: out, tailo: result.outputTailo },
      ...dedup,
    ].slice(0, 6);
      saveHistory(next);
      return next;
    });
  };

  const handleStopSpeaking = () => {
    stopAllMinnanSpeech();
    setSpeakStatus(IDLE_STATUS);
    setHighlightTokenIdx(-1);
    setSegmentStates((prev) => {
      const next = { ...prev };
      for (const k of Object.keys(next)) {
        const idx = Number(k);
        if (
          next[idx] === "loading" ||
          next[idx] === "waiting" ||
          next[idx] === "playing"
        ) {
          next[idx] = "idle";
        }
      }
      return next;
    });
  };

  const handleSelectSourceMode = (mode: "zh-to-nan" | "en-to-zh-nan") => {
    if (direction === mode) return;
    handleStopSpeaking();
    setSelectedTokenWord(null);
    setPivotIsManual(false);
    setPivotRefreshNonce(0);
    setPivotNotice("");

    setDirection(mode);

    if (mode === "en-to-zh-nan") {
      setShowPhraseDrawer(false);
      // 若当前还是中文示范句或纯中文，自动填入友好的英文示例方便立即体验
      if (!looksLikeEnglishInput(inputText)) {
        const defaultEn = ENGLISH_SAMPLE_SENTENCES[1];
        setInputText(defaultEn.en);
        setPivotChinese(defaultEn.zh);
        setPivotSource("curated");
        setPivotSourceLabel("精选双语直译");
      }
    } else {
      // 从英文切回普通话时，若已有桥接中文则平滑带入继续编辑！
      if (direction === "en-to-zh-nan" && pivotChinese.trim()) {
        setInputText(pivotChinese.trim());
      } else if (looksLikeEnglishInput(inputText)) {
        setInputText(displayChinese(SAMPLE_SENTENCES[0].zh));
      }
    }
  };


  const startParagraphPlayback = async (options?: {
    startIndex?: number;
    singleOnly?: boolean;
    engineOverride?: SpeechEnginePreference;
  }) => {
    // 在用户点击事件同步栈内预先唤醒 AudioContext，避免异步查词后 Safari/Chrome 挂起增益母线
    getSharedAudioContext();
    const chosenEngine = options?.engineOverride ?? enginePref;
    if (options?.engineOverride) setEnginePref(options.engineOverride);
    const startIdx = options?.startIndex ?? 0;

    recordHistory();
    if (!options?.singleOnly && startIdx === 0) setSegmentStates({});

    const fresh =
      hasValidOverride && useAiOverride
        ? result
        : await ensureParagraphResolved(
            inputText,
            direction,
            chosenEngine === "moe-words"
          );

    await speakParagraphSegments({
      segments: fresh.segments,
      startIndex: startIdx,
      singleSegmentOnly: Boolean(options?.singleOnly),
      accentId,
      engine: chosenEngine,
      rate: speechRate,
      onStatus: setSpeakStatus,
      onSegmentState: (idx, st) =>
        setSegmentStates((prev) => ({ ...prev, [idx]: st })),
      onHighlightToken: setHighlightTokenIdx,
    });
  };

  const isBusySpeaking =
    speakStatus.state === "loading" ||
    speakStatus.state === "waiting" ||
    speakStatus.state === "playing";

  const handleToggleMainSpeak = () => {
    if (isBusySpeaking) {
      handleStopSpeaking();
    } else {
      void startParagraphPlayback({ startIndex: 0, singleOnly: false });
    }
  };

  /** 点击译文中的词语：若是地名则只显示直读注记、不刻意查教育部词典对照；若是普通词则展开教育部官卡 */
  const handleInspectToken = async (tk: TranslatedToken) => {
    if (tk.source === "punct") return;
    const key = tk.hanzi;
    if (selectedTokenWord === key) {
      setSelectedTokenWord(null);
      return;
    }
    setSelectedTokenWord(key);

    if (tk.source === "place") {
      void speakMinnanShortPhrase({
        hanzi: tk.hanzi,
        tailo: tk.tailo,
        accentId,
        toneContours: tk.syllables.map((s, sIdx) => ({
          contour: s.citation,
          isChecked: s.isChecked,
          isPhraseFinal: sIdx === tk.syllables.length - 1,
        })),
        rate: speechRate,
        onStatus: setSpeakStatus,
      });
      return;
    }

    let entry: MoeDictEntry | null | undefined = liveMoeCache[key];
    if (!(key in liveMoeCache)) {
      setSelectedMoeLoading(true);
      entry = await fetchMoeEntry(key);
      setLiveMoeCache((prev) => ({ ...prev, [key]: entry ?? null }));
      setSelectedMoeLoading(false);
    }
    const cached = entry ?? getCachedMoeEntry(key);
    const verifiedId = pickBestHeteronym(cached, tk.tailo)?.id;
    if (verifiedId || tk.tailo) {
      void speakMinnanShortPhrase({
        hanzi: tk.hanzi,
        tailo: tk.tailo,
        accentId,
        moeId: verifiedId,
        toneContours: tk.syllables.map((s, sIdx) => ({
          contour: s.citation,
          isChecked: s.isChecked,
          isPhraseFinal: sIdx === tk.syllables.length - 1,
        })),
        rate: speechRate,
        onStatus: setSpeakStatus,
      });
    }
  };

  const handleToggleMic = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        continuous: boolean;
        onresult: (ev: {
          results: ArrayLike<ArrayLike<{ transcript: string }>>;
        }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        continuous: boolean;
        onresult: (ev: {
          results: ArrayLike<ArrayLike<{ transcript: string }>>;
        }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMicNote("当前浏览器暂不支持麦克风语音识别，建议直接打字或粘贴整段。");
      return;
    }
    setMicNote("");
    const rec = new SpeechRec();
    rec.lang =
      direction === "en-to-zh-nan"
        ? "en-US"
        : direction === "zh-to-nan"
          ? "zh-CN"
          : "zh-TW";
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (ev) => {
      let transcript = "";
      for (let i = 0; i < ev.results.length; i++) {
        transcript += ev.results[i][0].transcript;
      }
      if (transcript.trim()) setInputText(transcript);
    };
    rec.onerror = () => {
      setIsListening(false);
      setMicNote("语音输入中断或未授予麦克风权限。");
    };
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  const handleCopy = async (
    mode: "all" | "tailo" | "word" | "pivot",
    customText?: string
  ) => {
    if (mode !== "word" && mode !== "pivot") recordHistory();
    const text =
      customText ??
      (mode === "pivot"
        ? pivotChinese
        : mode === "tailo"
          ? result.speechTailo || result.outputTailo
          : isEnglishMode
            ? `${result.outputHanzi}\n臺羅：${result.speechTailo}\n白話字：${result.outputPoj}\n數字調：${result.outputNumeric}\n中文桥接：${pivotChinese}\nEnglish: ${inputText.trim()}`
            : direction === "zh-to-nan"
              ? `${result.outputHanzi}\n臺羅：${result.speechTailo}\n白話字：${result.outputPoj}\n數字調：${result.outputNumeric}\n原句：${result.input}`
              : `${result.outputMandarin}\n闽南语：${result.outputHanzi}（${result.speechTailo}）`);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMode(mode);
      setTimeout(() => setCopiedMode(null), 1800);
    } catch {
      setCopiedMode(null);
    }
  };

  // ---------- Tab 2：单字词「教育部辞典对照翻译」逻辑（地名不刻意对照） ----------
  const combinedSearchPool = useMemo(
    () => [
      ...CORE_DICT.filter((c) => c.pos !== "地名").map((c) => ({
        zh: c.zh,
        altZh: c.altZh,
        hanzi: c.hanzi,
        tailo: c.tailo,
        tag: c.pos ?? "常用",
        isPlace: false,
      })),
      ...MINNAN_PLACES.map((p) => ({
        zh: p.zh,
        altZh: [...(p.altZh ?? []), ...(p.oldName ? [p.oldName] : [])],
        hanzi: p.hanzi,
        tailo: p.tailo,
        tag: `地名·${p.regionLabel}`,
        isPlace: true,
      })),
    ],
    []
  );

  const localDictMatches = useMemo(() => {
    const q = dictQuery.trim();
    if (!q) return combinedSearchPool.slice(0, 12);
    const qSimp = tradToSimp(q).toLowerCase();
    const qNorm = stripToneMarks(q);
    return combinedSearchPool
      .filter((item) => {
        const zhAll = `${item.zh} ${(item.altZh ?? []).join(" ")}`.toLowerCase();
        const nanAll = `${item.hanzi} ${tradToSimp(item.hanzi)}`.toLowerCase();
        const rom = stripToneMarks(`${item.tailo} ${tailoToPoj(item.tailo)}`);
        return (
          zhAll.includes(qSimp) ||
          tradToSimp(zhAll).includes(qSimp) ||
          nanAll.includes(qSimp) ||
          rom.includes(qNorm)
        );
      })
      .slice(0, 14);
  }, [dictQuery, combinedSearchPool]);

  const runWordContrastSearch = async (termOverride?: string) => {
    const raw = (termOverride ?? dictQuery).trim();
    if (!raw) return;
    if (termOverride !== undefined) setDictQuery(termOverride);
    stopAllMinnanSpeech();
    setDictPlaying(false);
    setDictAudioStatus("");
    setDictEnBridgeNote(null);
    setDictLoading(true);
    setSelectedOptionIdx(0);

    let lookupTerm = raw;
    // 若用户输入的是英文词（且未直接命中本地罗马字或台闽英文拼写地名），先桥接为简体中文再查台湾教育部辞典
    if (looksLikeEnglishInput(raw) && !findPlaceByQuery(raw)) {
      const rom = stripToneMarks(raw).replace(/--/g, "-").trim();
      const exactRomanHit = combinedSearchPool.some(
        (item) =>
          stripToneMarks(item.tailo).replace(/--/g, "-") === rom ||
          stripToneMarks(tailoToPoj(item.tailo)).replace(/--/g, "-") === rom
      );
      if (!exactRomanHit) {
        const bridged = await translateEnglishToChinese(raw);
        const cleanedZh = bridged.chinese
          .replace(/[。！？?!.]+$/g, "")
          .trim();
        if (cleanedZh && /[\u4e00-\u9fff]/.test(cleanedZh)) {
          lookupTerm = cleanedZh;
          setDictEnBridgeNote({
            en: raw,
            zh: cleanedZh,
            label: bridged.sourceLabel,
          });
        }
      }
    }

    const res = await lookupWordWithMoeContrast(lookupTerm, accentId);
    setContrastResult(res);
    setDictLoading(false);
  };

  useEffect(() => {
    if (activeTab === "moe-dict" && !contrastResult && !dictLoading) {
      void runWordContrastSearch(dictQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  // 切换腔调时刷新当前查词卡片的腔调读音
  useEffect(() => {
    if (activeTab === "moe-dict" && contrastResult) {
      void runWordContrastSearch(contrastResult.query);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accentId]);

  const handleOpenWordContrast = (word: string) => {
    handleStopSpeaking();
    setActiveTab("moe-dict");
    void runWordContrastSearch(word);
  };

  const handleSpeakContrastOption = async (opt: WordContrastOption) => {
    if (dictPlaying) {
      stopAllMinnanSpeech();
      setDictPlaying(false);
      setDictAudioStatus("");
      return;
    }
    setDictPlaying(true);
    await speakMinnanShortPhrase({
      hanzi: opt.hanzi,
      tailo: opt.tailo,
      accentId,
      moeId: opt.moeId,
      toneContours: tailoPhraseToContours(opt.tailo, accentId),
      rate: speechRate,
      onStatus: (st) => {
        setDictAudioStatus(st.message);
        if (st.state === "idle") setDictPlaying(false);
      },
    });
    setDictPlaying(false);
  };

  // ---------- Tab 3：精选典藏 ----------
  const filteredCurated = useMemo(() => {
    const q = curatedQuery.trim();
    const qNorm = stripToneMarks(q);
    return PHRASE_LEXICON.filter((entry) => {
      if (curatedCategory !== "all" && entry.category !== curatedCategory) {
        return false;
      }
      if (!q) return true;
      const m = `${entry.mandarin} ${entry.aliases.join(" ")} ${entry.note}`.toLowerCase();
      const n = stripToneMarks(`${entry.hanzi} ${entry.tailo} ${entry.poj}`);
      return m.includes(q.toLowerCase()) || displayChinese(m).includes(q.toLowerCase()) || n.includes(qNorm);
    });
  }, [curatedCategory, curatedQuery]);

  const activeCurated: LexiconEntry =
    filteredCurated.find((e) => e.id === curatedSelectedId) ??
    filteredCurated[0] ??
    PHRASE_LEXICON[0];

  const handleStopCurated = () => {
    curatedCancelRef.current?.();
    curatedCancelRef.current = null;
    stopTonePlayback();
    setCuratedPlaying(false);
    setCuratedPlayingStep(-1);
  };

  const handlePlayCurated = (entry: LexiconEntry, modeOverride?: ReadingMode) => {
    if (curatedPlaying && !modeOverride) {
      handleStopCurated();
      return;
    }
    handleStopCurated();
    const mode = modeOverride ?? curatedReadingMode;
    const seq = entry.syllables.map((syl, idx) => {
      const r = resolveCuratedSyllableContour(syl, accentId, mode);
      return {
        contour: r.contour,
        isChecked: syl.toneNum === 4 || syl.toneNum === 8,
        linkedToNext: idx < entry.syllables.length - 1,
        pauseAfter:
          idx === entry.syllables.length - 1
            ? ("period" as const)
            : ("none" as const),
        vowelIndex: idx,
      };
    });
    setCuratedPlaying(true);
    curatedCancelRef.current = playToneSequence(seq, {
      register: "alto",
      onStep: setCuratedPlayingStep,
      onComplete: () => {
        setCuratedPlaying(false);
        setCuratedPlayingStep(-1);
      },
    });
  };

  const selectedMoeEntry = selectedTokenWord
    ? liveMoeCache[selectedTokenWord]
    : undefined;
  const selectedTokenObj = selectedTokenWord
    ? result.tokens.find((t) => t.hanzi === selectedTokenWord)
    : undefined;
  const selectedPlaceObj =
    selectedTokenObj?.source === "place"
      ? findPlaceByQuery(selectedTokenObj.hanzi) ??
        findPlaceByQuery(selectedTokenObj.sourceText)
      : null;

  const activeRomanSentence = (tailo: string, poj: string) =>
    romanFormat === "tailo"
      ? tailo
      : romanFormat === "poj"
        ? poj
        : tailoToNumeric(tailo);

  const activePhraseGroup =
    EVERYDAY_PHRASE_GROUPS.find((g) => g.id === phraseGroupId) ??
    EVERYDAY_PHRASE_GROUPS[0];

  const activeContrastOption =
    contrastResult?.kind === "word"
      ? contrastResult.options[selectedOptionIdx] ?? contrastResult.options[0]
      : null;

  return (
    <section
      id="translator"
      className="scroll-mt-16 border-b border-[#E8EAED] bg-[#FAF9F7] py-18 sm:py-22"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        {/* 标题行与腔调切换 */}
        <EditorialReveal>
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="font-mono-num text-xs font-medium tracking-[0.14em] text-[#C83E2B] uppercase">
                01 · BÂN-SIANN TRANSLATOR & MOE DICTIONARY
              </p>
              <h2 className="mt-2 font-serif-editorial text-3xl font-semibold tracking-tight text-[#202124] sm:text-[37px]">
                闽声畅读翻译台 × 教育部词典对照
              </h2>
              <p className="mt-3 text-[15px] leading-[1.78] text-[#5F6368]">
                支持{" "}
                <strong className="font-medium text-[#202124]">
                  普通话／English（经中文可编辑桥接）↔ 闽南话
                </strong>
                ，全量收录{" "}
                <strong className="font-mono-num font-medium text-[#202124]">
                  {HANZI_STATS.totalTraditional.toLocaleString()}
                </strong>{" "}
                个汉字（常用一级字{" "}
                <strong className="font-mono-num font-medium text-[#155C3E]">
                  100% 覆盖
                </strong>
                ）、
                <strong className="font-mono-num font-medium text-[#202124]">
                  {(HANZI_STATS.compoundCount + MERGED_DICT_COUNT).toLocaleString()}+
                </strong>{" "}
                词目、常用语与台闽地名。整段译文以书卷式「畅读全文／逐句双语」排布，单词查词按台湾教育部辞典对照输出，地名保留原名不刻意对照。
              </p>
            </div>

            <div
              className="inline-flex w-fit rounded-full border border-[#DADCE0] bg-white p-1 text-xs"
              role="group"
              aria-label="选择参考腔调"
            >
              {(["amoy", "quanzhou", "zhangzhou"] as DialectAccentId[]).map(
                (id) => {
                  const active = accentId === id;
                  const label =
                    id === "amoy"
                      ? "通行／厦门腔"
                      : id === "quanzhou"
                        ? "泉州腔"
                        : "漳州腔";
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        handleStopSpeaking();
                        handleStopCurated();
                        setAccentId(id);
                      }}
                      className={`rounded-full px-3 py-1.5 font-medium transition-colors ${
                        active
                          ? "bg-[#202124] text-white"
                          : "text-[#5F6368] hover:text-[#202124]"
                      }`}
                    >
                      {label}
                    </button>
                  );
                }
              )}
            </div>
          </div>
        </EditorialReveal>

        {/* 工作台外框卡片 */}
        <EditorialReveal delay={0.07}>
          <div className="mt-8 overflow-hidden rounded-2xl border border-[#DADCE0] bg-white shadow-[0_12px_34px_-22px_rgba(32,33,36,0.2)]">
            {/* 顶部三大模式页签 */}
            <div
              role="tablist"
              aria-label="翻译台功能切换"
              className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8EAED] bg-[#FCFCFB] px-4 py-3 sm:px-6"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "translate", label: "整段畅读翻译", badge: "常用语＋队列" },
                    { id: "moe-dict", label: "查词对照翻译", badge: "教典基准" },
                    { id: "hanzi", label: "普闽单字全表", badge: "1.17万字" },
                    { id: "curated", label: "精选典藏与诗谚", badge: "20 讲" },
                  ] as const
                ).map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      role="tab"
                      type="button"
                      aria-selected={active}
                      onClick={() => {
                        handleStopSpeaking();
                        handleStopCurated();
                        setActiveTab(tab.id);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all sm:text-[13px] ${
                        active
                          ? "bg-[#C83E2B] text-white shadow-2xs"
                          : "border border-[#E8EAED] bg-white text-[#5F6368] hover:border-[#DADCE0] hover:text-[#202124]"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-[#F1F3F4] text-[#5F6368]"
                        }`}
                      >
                        {tab.badge}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 text-[11px] text-[#70757A]">
                {enrichingMoe ? (
                  <span className="inline-flex items-center gap-1 text-[#1A5F9C]">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    正在对照台湾教育部辞典…
                  </span>
                ) : (
                  <span className="hidden items-center gap-1 sm:inline-flex">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#1F7A54]" />
                    纯闽南音源 · 地名保留直读
                  </span>
                )}
              </div>
            </div>

            {/* ==================== TAB 1：整段畅读双向翻译台 ==================== */}
            {activeTab === "translate" && (
              <div>
                <ReadingDesk voice={{accentId,settings}} key={externalPrompt?.nonce} native={{lang:isEnglishMode?"en":isToMinnan?"zh":"nan",value:inputText,result:result.outputHanzi,switchTo:(l,v)=>{handleSelectSourceMode(l==="en"?"en-to-zh-nan":"zh-to-nan");setInputText(v)}}}>
                {/* 主体双栏（5 : 7 给整段阅读更宽裕的版心行宽） */}
                <div className="grid grid-cols-1 divide-y divide-[#E8EAED] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
                  {/* 左：自由段落输入 + 常用语速选 */}
                  <div className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-5">
                    <div>
                      <textarea
                        value={inputText}
                        onChange={(e) => {
                          setInputText(e.target.value);
                          setSelectedTokenWord(null);
                          if (isEnglishMode) {
                            setPivotIsManual(false);
                            setPivotRefreshNonce(0);
                          }
                        }}
                        rows={8}
                        maxLength={1500}
                        placeholder={
                          isEnglishMode
                            ? "Type or paste any English word, sentence, or paragraph (up to 1,500 chars)…\ne.g. Hello! Have you eaten yet? Let's drink tea in Xiamen."
                            : direction === "zh-to-nan"
                              ? "输入任意单词、常用语或一整段普通话（最多 1,500 字）…"
                              : "输入闽南语汉字、臺羅或白話字段落…"
                        }
                        className={`min-h-[195px] w-full resize-y bg-transparent leading-[1.82] text-[#202124] placeholder:font-sans placeholder:text-sm placeholder:text-[#9AA0A6] focus:outline-none ${
                          isEnglishMode
                            ? "text-[16px] tracking-[-0.005em]"
                            : "font-serif-editorial text-[17px]"
                        }`}
                      />

                      {showEnglishSwitchHint && (
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C9DDF0] bg-[#F2F7FC] px-3 py-2 text-xs text-[#134978]">
                          <span className="inline-flex items-center gap-1.5">
                            <Globe className="h-3.5 w-3.5 shrink-0 text-[#1A5F9C]" />
                            <span>检测到英文内容，是否自动桥接中文转闽南话？</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setPivotIsManual(false);
                              setPivotRefreshNonce(0);

                              setDirection("en-to-zh-nan");
                            }}
                            className="shrink-0 rounded-full bg-[#1A5F9C] px-3 py-0.5 text-[11px] font-semibold text-white hover:bg-[#134978]"
                          >
                            切至 English → 中 → 闽
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 space-y-3 border-t border-[#F1F3F4] pt-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handleToggleMic}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                              isListening
                                ? "border-[#C83E2B] bg-[#FCEBE8] text-[#C83E2B]"
                                : "border-[#DADCE0] bg-white text-[#3C4043] hover:border-[#202124]/30"
                            }`}
                          >
                            {isListening ? (
                              <>
                                <MicOff className="h-3.5 w-3.5 animate-pulse" />
                                <span>聆听中…</span>
                              </>
                            ) : (
                              <>
                                <Mic className="h-3.5 w-3.5 text-[#C83E2B]" />
                                <span>语音输入</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => setShowPhraseDrawer((v) => !v)}
                            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                              showPhraseDrawer
                                ? "border-[#C83E2B]/50 bg-[#FCEBE8]/70 text-[#9A2A1B]"
                                : "border-[#DADCE0] bg-white text-[#3C4043] hover:border-[#C83E2B]/40"
                            }`}
                          >
                            <span>常用语速选</span>
                            <ChevronDown
                              className={`h-3.5 w-3.5 transition-transform ${
                                showPhraseDrawer ? "rotate-180" : ""
                              }`}
                            />
                          </button>

                          {inputText && (
                            <button
                              type="button"
                              onClick={() => {
                                handleStopSpeaking();
                                setInputText("");
                                setPivotChinese("");
                                setPivotNotice("");
                                setPivotIsManual(false);
                                setPivotRefreshNonce(0);
                                setSelectedTokenWord(null);
                              }}
                              className="inline-flex items-center gap-1 rounded-full px-2 py-1.5 text-xs text-[#70757A] hover:bg-[#F1F3F4] hover:text-[#202124]"
                            >
                              <X className="h-3.5 w-3.5" />
                              <span>清空</span>
                            </button>
                          )}
                        </div>

                        <span className="font-mono-num text-[11px] text-[#80868B]">
                          {inputText.length} / 1500
                        </span>
                      </div>

                      {micNote && (
                        <p className="text-[11.5px] text-[#8F6100]">{micNote}</p>
                      )}

                      {/* 可展开：36 条高频地道常用语速选抽屉 */}
                      <AnimatePresence initial={false}>
                        {showPhraseDrawer && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.22, ease: OPTICAL_EASE }}
                            className="overflow-hidden"
                          >
                            <div className="rounded-xl border border-[#E8EAED] bg-[#FAF9F7] p-3">
                              <div className="flex flex-wrap gap-1 border-b border-[#E8EAED] pb-2">
                                {EVERYDAY_PHRASE_GROUPS.map((g) => (
                                  <button
                                    key={g.id}
                                    type="button"
                                    onClick={() => setPhraseGroupId(g.id)}
                                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                                      phraseGroupId === g.id
                                        ? "bg-[#202124] text-white"
                                        : "text-[#5F6368] hover:bg-white hover:text-[#202124]"
                                    }`}
                                  >
                                    {g.label}
                                  </button>
                                ))}
                              </div>
                              <div className="mt-2 grid max-h-[168px] grid-cols-1 gap-1.5 overflow-y-auto pr-0.5 sm:grid-cols-2">
                                {activePhraseGroup.items.map((p) => (
                                  <button
                                    key={p.zh}
                                    type="button"
                                    onClick={() => {
                                      handleStopSpeaking();
                                      setSelectedTokenWord(null);
                                      if (activePhraseGroup.id === "contrast") {
                                        handleOpenWordContrast(p.zh);
                                      } else {
                                        setDirection("zh-to-nan");
                                        setInputText(displayChinese(p.zh));
                                      }
                                    }}
                                    className="rounded-lg border border-[#E8EAED] bg-white px-2.5 py-1.5 text-left transition-colors hover:border-[#C83E2B]/45 hover:bg-[#FFFDFC]"
                                  >
                                    <div className="text-[12px] font-medium text-[#202124]">
                                      {p.zh}
                                    </div>
                                    <div className="mt-0.5 truncate text-[11px] text-[#C83E2B]">
                                      <span translate="no">{p.hanzi}</span>{" "}
                                      <span className="font-mono-num text-[10px] text-[#70757A]">
                                        {p.tailo}
                                      </span>
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* 快捷试读长段与例句 */}
                      <div>
                        <p className="mb-1.5 text-[11px] font-medium text-[#70757A]">
                          {isEnglishMode ? "English sample prompts:" : "一键试读："}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {isEnglishMode
                            ? ENGLISH_SAMPLE_SENTENCES.map((s) => {
                                const isPara = s.label.startsWith("Paragraph");
                                return (
                                  <button
                                    key={s.label}
                                    type="button"
                                    onClick={() => {
                                      handleStopSpeaking();
                                      setSelectedTokenWord(null);
                                      setPivotIsManual(false);
                                      setPivotRefreshNonce(0);
                                      setPivotNotice("");
                                      setInputText(s.en);
                                      setPivotChinese(s.zh);
                                      setPivotSource("curated");
                                      setPivotSourceLabel("精选双语直译");
                                    }}
                                    className={`rounded-full border px-2.5 py-1 text-[11.5px] transition-colors ${
                                      isPara
                                        ? "border-[#C9DDF0] bg-[#F2F7FC] font-medium text-[#134978] hover:bg-[#EAF2FA]"
                                        : "border-[#E8EAED] bg-[#FAF9F7] text-[#3C4043] hover:border-[#1A5F9C]/45 hover:bg-[#F2F7FC] hover:text-[#134978]"
                                    }`}
                                  >
                                    {s.label}
                                  </button>
                                );
                              })
                            : SAMPLE_SENTENCES.map((s) => {
                                const isParagraph = s.label.startsWith("整段");
                                return (
                                  <button
                                    key={s.label}
                                    type="button"
                                    onClick={() => {
                                      handleStopSpeaking();
                                      setSelectedTokenWord(null);
                                      setInputText(
                                        direction === "zh-to-nan" ? displayChinese(s.zh) : s.nan
                                      );
                                    }}
                                    className={`rounded-full border px-2.5 py-1 text-[11.5px] transition-colors ${
                                      isParagraph
                                        ? "border-[#F5CEC7] bg-[#FFF8F6] font-medium text-[#9A2A1B] hover:bg-[#FCEBE8]"
                                        : "border-[#E8EAED] bg-[#FAF9F7] text-[#3C4043] hover:border-[#C83E2B]/40 hover:bg-[#FCEBE8]/60 hover:text-[#9A2A1B]"
                                    }`}
                                  >
                                    {s.label}
                                  </button>
                                );
                              })}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 右：舒展书卷式畅读译文区 */}
                  <div className="flex flex-col justify-between bg-[#FDFCFB] p-5 sm:p-6 lg:col-span-7">
                    {!inputText.trim() ? (
                      <div className="flex min-h-[250px] flex-col items-center justify-center text-center text-sm text-[#80868B]">
                        <Sparkles className="mb-2 h-5 w-5 text-[#C83E2B]/60" />
                        在左侧输入普通话常用语或整段文章，此处将以连贯舒适的书卷排版呈现译文与注音。
                      </div>
                    ) : (
                      <div>
                        {/* 英语 → 中文（可编辑桥接）中间层 */}
                        {isEnglishMode && (
                          <div className="mb-3.5 rounded-xl border border-[#DCE8F5] bg-[#F5F9FD] px-3.5 py-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                              <span className="inline-flex items-center gap-1.5 font-semibold text-[#134978]">
                                {pivotLoading ? (
                                  <Loader2 className="h-3 w-3 animate-spin text-[#1A5F9C]" />
                                ) : (
                                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#1A5F9C] font-mono-num text-[9.5px] text-white">
                                    中
                                  </span>
                                )}
                                <span>中文桥接译文（可直接微调字词）</span>
                                {pivotSourceLabel && !pivotLoading && (
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                      pivotSource === "offline-gloss"
                                        ? "bg-[#FDF5E2] text-[#8F6100]"
                                        : "bg-white text-[#5F6368] ring-1 ring-[#DCE8F5]"
                                    }`}
                                  >
                                    {pivotSourceLabel}
                                  </span>
                                )}
                              </span>
                              <div className="flex items-center gap-1.5">
                                {pivotChinese && (
                                  <button
                                    type="button"
                                    onClick={() => void handleCopy("pivot")}
                                    className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10.5px] text-[#3C4043] ring-1 ring-[#DCE8F5] hover:text-[#1A5F9C]"
                                  >
                                    {copiedMode === "pivot" ? (
                                      <>
                                        <Check className="h-2.5 w-2.5 text-[#1F7A54]" />
                                        <span className="text-[#1F7A54]">已复制</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-2.5 w-2.5" />
                                        <span>复制中文</span>
                                      </>
                                    )}
                                  </button>
                                )}
                                {(pivotIsManual || pivotSource === "curated" || pivotSource === "offline-gloss") && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPivotIsManual(false);
                                      setPivotRefreshNonce((n) => n + 1);
                                    }}
                                    title="重新调用在线英译中刷新桥接文本"
                                    className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10.5px] text-[#1A5F9C] ring-1 ring-[#DCE8F5] hover:bg-[#EAF2FA]"
                                  >
                                    <RefreshCw className="h-2.5 w-2.5" />
                                    <span>在线重译</span>
                                  </button>
                                )}
                              </div>
                            </div>
                            <textarea
                              value={pivotChinese}
                              onChange={(e) => {
                                setPivotChinese(e.target.value);
                                setPivotIsManual(true);
                                setPivotSource("manual");
                                setPivotSourceLabel("已手动微调");
                                setPivotNotice("");
                                setSelectedTokenWord(null);
                              }}
                              rows={pivotChinese.length > 52 ? 3 : 1}
                              placeholder={
                                pivotLoading
                                  ? "正在将英文翻译为简体中文…"
                                  : "中文桥接译文将显示于此，修改后下方闽南话实时同步更新"
                              }
                              className="mt-1.5 w-full resize-none rounded-lg border border-transparent bg-white/85 px-2.5 py-1.5 font-serif-editorial text-[14.5px] leading-[1.68] text-[#202124] placeholder:font-sans placeholder:text-xs placeholder:text-[#80868B] focus:border-[#1A5F9C]/45 focus:bg-white focus:outline-none"
                            />
                            {pivotNotice && (
                              <p className="mt-1 text-[11px] text-[#8F6100]">
                                {pivotNotice}
                              </p>
                            )}
                          </div>
                        )}

                        {/* 阅读版式切换条 */}
                        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                          {isToMinnan ? (
                            <div className="inline-flex rounded-full border border-[#E8EAED] bg-white p-0.5 text-[11.5px]">
                              {(
                                [
                                  { id: "fluent", label: "畅读全文" },
                                  {
                                    id: "bilingual",
                                    label: isEnglishMode ? "逐句三语" : "逐句双语",
                                  },
                                  { id: "ruby", label: "逐词注音" },
                                ] as const
                              ).map((m) => (
                                <button
                                  key={m.id}
                                  type="button"
                                  onClick={() => setReadingLayout(m.id)}
                                  className={`rounded-full px-3 py-1 font-medium transition-colors ${
                                    readingLayout === m.id
                                      ? "bg-[#FCEBE8] text-[#9A2A1B]"
                                      : "text-[#5F6368] hover:text-[#202124]"
                                  }`}
                                >
                                  {m.label}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs font-medium text-[#1A5F9C]">
                              对应普通话语义
                            </span>
                          )}

                          <div className="flex items-center gap-2 text-[11px] text-[#70757A]">
                            {isToMinnan &&
                              readingLayout !== "ruby" && (
                                <div className="inline-flex items-center gap-1 rounded-full bg-[#F1F3F4]/85 px-2 py-0.5 text-[10.5px]">
                                  {(
                                    [
                                      { id: "tailo", label: "臺羅" },
                                      { id: "poj", label: "白話字" },
                                      { id: "numeric", label: "數字" },
                                    ] as const
                                  ).map((rf) => (
                                    <button
                                      key={rf.id}
                                      type="button"
                                      onClick={() => setRomanFormat(rf.id)}
                                      className={`rounded-full px-1.5 py-0.5 transition-colors ${
                                        romanFormat === rf.id
                                          ? "bg-white font-semibold text-[#202124] shadow-2xs"
                                          : "text-[#5F6368] hover:text-[#202124]"
                                      }`}
                                    >
                                      {rf.label}
                                    </button>
                                  ))}
                                </div>
                              )}
                            <span className="font-mono-num">
                              覆盖 {result.coverage}%
                            </span>
                            {isToMinnan && (
                              <select
                                value={registerPref}
                                onChange={(e) =>
                                  setRegisterPref(
                                    e.target.value as RegisterPreference
                                  )
                                }
                                aria-label="选择口语或诗文文读体裁"
                                className="rounded-full border border-[#E8EAED] bg-white px-2 py-0.5 text-[10.5px] font-medium text-[#3C4043] focus:border-[#1A5F9C] focus:outline-none"
                              >
                                <option value="auto">
                                  文体：自动（
                                  {baseResult.resolvedRegister === "literary"
                                    ? "诗文"
                                    : "口语"}
                                  ）
                                </option>
                                <option value="colloquial">文体：白话口语</option>
                                <option value="literary">文体：诗文文读</option>
                              </select>
                            )}
                          </div>
                        </div>

                        {/* 官方例句版本对比切换栏 */}
                        {hasValidOverride && (
                          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C9DDF0] bg-[#F2F7FC] px-3 py-1.5 text-[11.5px] text-[#134978]">
                            <span className="inline-flex items-center gap-1.5 font-medium">
                              <Sparkles className="h-3.5 w-3.5" />
                              {useAiOverride
                                ? aiOverride.label
                                : "已切回：本地语境消歧版"}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setUseAiOverride((v) => !v)}
                                className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#1A5F9C] ring-1 ring-[#C9DDF0] hover:bg-[#EAF2FA]"
                              >
                                {useAiOverride ? "对比本地版" : "切回例句版"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setAiOverride(null)}
                                className="rounded-full p-0.5 text-[#5F6368] hover:text-[#202124]"
                                aria-label="清除例句覆盖"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        )}

                        {/* 核心阅读画布（宽裕行距 + 零碎片割裂） */}
                        <div className="max-h-[420px] min-h-[168px] overflow-y-auto rounded-2xl border border-[#ECEAE6] bg-white px-5 py-5 sm:px-6 sm:py-6">
                          {isEnglishMode && pivotLoading && !pivotChinese.trim() ? (
                            <div className="flex min-h-[120px] items-center justify-center gap-2 text-xs text-[#1A5F9C]">
                              <Loader2 className="h-4 w-4 animate-spin" />
                              <span>正在执行 English → 中文 → 闽南话 桥接翻译…</span>
                            </div>
                          ) : direction === "nan-to-zh" ? (
                            <div className="space-y-4">
                              <p className="whitespace-pre-wrap font-serif-editorial text-[20px] leading-[2] text-[#202124]">
                                {result.outputMandarin}
                              </p>
                              {result.speechTailo && (
                                <p className="font-mono-num border-t border-[#F1F3F4] pt-3.5 text-[13px] leading-[1.9] text-[#5F6368]">
                                  {activeRomanSentence(
                                    result.speechTailo,
                                    result.outputPoj
                                  )}
                                </p>
                              )}
                            </div>
                          ) : readingLayout === "fluent" ? (
                            /* ---------- 模式 1：畅读全文（连贯整段正文 + 下方连贯罗马字） ---------- */
                            <div className="space-y-5">
                              <div className="space-y-3.5 font-serif-editorial text-[20.5px] leading-[2.12] tracking-[0.02em] text-[#202124] sm:text-[22px]">
                                {paragraphsOfSentences.map((para, pIdx) => (
                                  <p key={pIdx}>
                                    {para.map((sent) => {
                                      const segActive =
                                        speakStatus.activeSegmentIndex ===
                                        sent.segmentIndex;
                                      const slice = result.tokens.slice(
                                        sent.tokenStart,
                                        sent.tokenEnd
                                      );
                                      return (
                                        <span
                                          key={sent.index}
                                          className={`transition-colors duration-300 ${
                                            segActive
                                              ? "rounded-md bg-[#EAF2FA]/85 py-0.5"
                                              : ""
                                          }`}
                                        >
                                          {slice.map((tk, localIdx) => {
                                            const globalIdx =
                                              sent.tokenStart + localIdx;
                                            if (tk.source === "punct") {
                                              return (
                                                <span
                                                  key={globalIdx}
                                                  className="text-[#5F6368]"
                                                >
                                                  <span translate="no">{tk.hanzi}</span>
                                                </span>
                                              );
                                            }
                                            const isFocused =
                                              highlightTokenIdx === globalIdx ||
                                              selectedTokenWord === tk.hanzi;
                                            const isPlace =
                                              tk.source === "place";
                                            const isUnmatched =
                                              tk.source === "unmatched";
                                            return (
                                              <span
                                                key={globalIdx}
                                                role="button"
                                                tabIndex={0}
                                                onClick={() =>
                                                  void handleInspectToken(tk)
                                                }
                                                onKeyDown={(e) => {
                                                  if (
                                                    e.key === "Enter" ||
                                                    e.key === " "
                                                  ) {
                                                    e.preventDefault();
                                                    void handleInspectToken(tk);
                                                  }
                                                }}
                                                title={
                                                  isPlace
                                                    ? `地名「${tk.hanzi}」${tk.tailo}（保留原名，点击试听）`
                                                    : tk.tailo
                                                      ? `${tk.tailo} · 点击查看教育部辞典释义`
                                                      : "暂未标音 · 点击去教典查证"
                                                }
                                                className={`cursor-pointer rounded px-[0.5px] transition-colors ${
                                                  isFocused
                                                    ? "bg-[#C83E2B]/15 text-[#8E2517]"
                                                    : isUnmatched
                                                      ? "bg-[#FDF5E2] text-[#8F6100]"
                                                      : isPlace
                                                        ? "underline decoration-[#C98A00]/55 decoration-dotted underline-offset-[6px] hover:bg-[#FDF5E2]/65"
                                                        : "hover:bg-[#F3F4F6] hover:text-[#1A5F9C]"
                                                }`}
                                              >
                                                <span translate="no">{tk.hanzi}</span>
                                              </span>
                                            );
                                          })}
                                        </span>
                                      );
                                    })}
                                  </p>
                                ))}
                              </div>

                              {/* 配套一整段舒朗连贯的拼音正文 */}
                              <div className="space-y-2 border-t border-[#F0EEEA] pt-4 font-mono-num text-[13.5px] leading-[1.95] text-[#4A4E54]">
                                {paragraphsOfSentences.map((para, pIdx) => (
                                  <p key={pIdx}>
                                    {para.map((sent, sIdx) => {
                                      const segActive =
                                        speakStatus.activeSegmentIndex ===
                                        sent.segmentIndex;
                                      const roman = activeRomanSentence(
                                        sent.tailo,
                                        sent.poj
                                      );
                                      return (
                                        <span
                                          key={sent.index}
                                          className={`transition-colors duration-300 ${
                                            segActive
                                              ? "rounded bg-[#EAF2FA] px-1 text-[#134978]"
                                              : ""
                                          }`}
                                        >
                                          {sIdx > 0 ? " " : ""}
                                          {roman}
                                        </span>
                                      );
                                    })}
                                  </p>
                                ))}
                              </div>
                            </div>
                          ) : readingLayout === "bilingual" ? (
                            /* ---------- 模式 2：逐句双语对照（原句 · 闽南汉字 · 罗马字 + 播音） ---------- */
                            <div className="divide-y divide-[#F0EEEA]">
                              {result.sentences.map((sent) => {
                                const segActive =
                                  speakStatus.activeSegmentIndex ===
                                  sent.segmentIndex;
                                return (
                                  <div
                                    key={sent.index}
                                    className={`flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0 transition-colors ${
                                      segActive
                                        ? "-mx-3 rounded-xl bg-[#F2F7FC] px-3"
                                        : ""
                                    }`}
                                  >
                                    <div className="min-w-0 flex-1 space-y-1">
                                      {isEnglishMode &&
                                        englishDisplaySentences.length ===
                                          result.sentences.length &&
                                        englishDisplaySentences[sent.index] && (
                                          <p className="text-[12px] leading-relaxed text-[#1A5F9C]">
                                            {englishDisplaySentences[sent.index]}
                                          </p>
                                        )}
                                      <p className="text-[12.5px] leading-relaxed text-[#70757A]">
                                        <span translate="no">{sent.sourceSentence}</span>
                                      </p>
                                      <p className="font-serif-editorial text-[19px] font-medium leading-[1.7] text-[#202124]">
                                        <span translate="no">{sent.hanzi}</span>
                                      </p>
                                      <p className="font-mono-num text-[12.5px] leading-relaxed text-[#C83E2B]/90">
                                        {activeRomanSentence(sent.tailo, sent.poj)}
                                      </p>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        segActive && isBusySpeaking
                                          ? handleStopSpeaking()
                                          : void startParagraphPlayback({
                                              startIndex: sent.segmentIndex,
                                              singleOnly: true,
                                            })
                                      }
                                      title={`朗读所属第 ${sent.segmentIndex + 1} 段`}
                                      aria-label={`朗读：${sent.hanzi}`}
                                      className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
                                        segActive && isBusySpeaking
                                          ? "border-[#1A5F9C] bg-[#1A5F9C] text-white"
                                          : "border-[#E8EAED] bg-[#FAF9F7] text-[#5F6368] hover:border-[#1A5F9C] hover:bg-[#EAF2FA] hover:text-[#1A5F9C]"
                                      }`}
                                    >
                                      {segActive && isBusySpeaking ? (
                                        <Square className="h-2.5 w-2.5 fill-current" />
                                      ) : (
                                        <Play className="ml-0.5 h-3 w-3 fill-current" />
                                      )}
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            /* ---------- 模式 3：逐词注音（无框留白 ruby 排版） ---------- */
                            <div className="flex flex-wrap items-end gap-x-2 gap-y-4 leading-none">
                              {result.tokens.map((tk, idx) => {
                                if (tk.source === "punct") {
                                  if (/\n/.test(tk.sourceText)) {
                                    return <div key={idx} className="h-2.5 basis-full" />;
                                  }
                                  return (
                                    <span
                                      key={idx}
                                      className="pb-0.5 font-serif-editorial text-[20px] text-[#70757A]"
                                    >
                                      <span translate="no">{tk.hanzi}</span>
                                    </span>
                                  );
                                }
                                const isFocused =
                                  highlightTokenIdx === idx ||
                                  selectedTokenWord === tk.hanzi;
                                const isPlace = tk.source === "place";
                                const isUnmatched = tk.source === "unmatched";
                                const isLive = tk.source === "moe-live";
                                return (
                                  <button
                                    key={`${tk.hanzi}-${idx}`}
                                    type="button"
                                    onClick={() => void handleInspectToken(tk)}
                                    className={`inline-flex flex-col items-center rounded-md px-1 py-0.5 transition-colors ${
                                      isFocused
                                        ? "bg-[#EAF2FA]"
                                        : isUnmatched
                                          ? "bg-[#FDF5E2]"
                                          : "hover:bg-[#F5F5F4]"
                                    }`}
                                  >
                                    <span
                                      className={`font-mono-num text-[11px] ${
                                        isUnmatched || isPlace
                                          ? "text-[#8F6100]"
                                          : isLive
                                            ? "text-[#1F7A54]"
                                            : "text-[#C83E2B]"
                                      }`}
                                    >
                                      {tk.tailo || "待译"}
                                    </span>
                                    <span
                                      className={`font-serif-editorial mt-1.5 text-[20px] font-medium text-[#202124] ${
                                        isPlace
                                          ? "underline decoration-[#C98A00]/55 decoration-dotted underline-offset-4"
                                          : ""
                                      }`}
                                    >
                                      <span translate="no">{tk.hanzi}</span>
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* 输入独立单词时的智能对照横幅（地名不刻意对照 / 普通词直达教育部对照） */}
                        {singleWordInspect && (
                          <div
                            className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-xs ${
                              singleWordInspect.kind === "place"
                                ? "border-[#EFE4C8] bg-[#FFFDF7] text-[#7A5608]"
                                : "border-[#D5E4F3] bg-[#F5F9FD] text-[#134978]"
                            }`}
                          >
                            {singleWordInspect.kind === "place" ? (
                              <span className="inline-flex items-center gap-1.5">
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C98A00]" />
                                <span>
                                  <strong>「<span translate="no">{singleWordInspect.place.hanzi}</span>」为地名</strong>
                                  ，已保留原名并按习惯读音输出，不刻意做教育部辞典词义对照。
                                </span>
                              </span>
                            ) : (
                              <>
                                <span className="inline-flex items-center gap-1.5">
                                  <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#1A5F9C]" />
                                  <span>
                                    正在翻译单词「
                                    <strong>{singleWordInspect.term}</strong>
                                    」→ 可查看完整的台湾教育部辞典华台对照、同义说法与双语例句。
                                  </span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOpenWordContrast(singleWordInspect.term)
                                  }
                                  className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#1A5F9C] underline-offset-4 hover:underline"
                                >
                                  <span>打开词典对照输出</span>
                                  <ArrowRight className="h-3 w-3" />
                                </button>
                              </>
                            )}
                          </div>
                        )}

                        {result.unmatchedWords.length > 0 && !enrichingMoe && (
                          <p className="mt-2.5 flex items-center gap-1.5 text-[11.5px] text-[#8F6100]">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                            <span>
                              暂未查得标音的字（朗读跳过，绝不读普通话）：
                              <strong>{result.unmatchedWords.join("、")}</strong>
                            </span>
                          </p>
                        )}

                        {/* 主朗读与操作栏 */}
                        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#ECEAE6] pt-4">
                          <SpeechControls settings={settings} status={speakStatus} count={result.segments.length}
                            toggle={handleToggleMainSpeak} stop={handleStopSpeaking} />


                          <button
                            type="button"
                            onClick={() => void handleCopy("all")}
                            className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-3 py-2 text-xs font-medium text-[#202124] hover:border-[#202124]/30"
                          >
                            {copiedMode === "all" ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-[#1F7A54]" />
                                <span className="text-[#1F7A54]">已复制</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5 text-[#5F6368]" />
                                <span>复制全文</span>
                              </>
                            )}
                          </button>
                        </div>

                        {speakStatus.message && (
                          <div
                            className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-xs ${
                              speakStatus.state === "error"
                                ? "border-[#F5CEC7] bg-[#FFF8F6] text-[#9A2A1B]"
                                : speakStatus.state === "waiting"
                                  ? "border-[#F6E2AE] bg-[#FDF5E2] text-[#8F6100]"
                                  : "border-[#C9DDF0] bg-[#F2F7FC] text-[#134978]"
                            }`}
                          >
                            <span>{speakStatus.message}</span>
                            {(speakStatus.state === "waiting" ||
                              speakStatus.state === "error") &&
                              enginePref === "suisiann" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void startParagraphPlayback({
                                      startIndex: Math.max(
                                        0,
                                        speakStatus.activeSegmentIndex
                                      ),
                                      engineOverride: "moe-words",
                                    })
                                  }
                                  className="shrink-0 rounded-full bg-[#202124] px-3 py-1 text-[11px] font-medium text-white hover:bg-[#3C4043]"
                                >
                                  改用教育部 R2 真人逐词续播
                                </button>
                              )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* 命中高相似度台湾教育部官方平行例句时提示一键套用 */}
                    {topExactParallel && !hasValidOverride && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C6E4D4] bg-[#F2F9F5] px-3.5 py-2 text-xs text-[#155C3E]">
                        <span className="min-w-0 truncate">
                          <strong>命中教育部官方例句：</strong>
                          {topExactParallel.taigi}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAdoptParallel(topExactParallel)}
                          className="shrink-0 rounded-full bg-[#1F7A54] px-3 py-0.5 text-[11px] font-medium text-white hover:bg-[#155C3E]"
                        >
                          一键套用原译
                        </button>
                      </div>
                    )}

                    {/* 底部轻注：语义消歧／官方例句开关 + 分段队列开关 */}
                    {inputText.trim() && (
                      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#ECEAE6] pt-3 text-[11px] text-[#70757A]">
                        <button
                          type="button"
                          onClick={() => setShowSemanticPanel((v) => !v)}
                          className="inline-flex items-center gap-1.5 font-medium text-[#3C4043] hover:text-[#1A5F9C]"
                        >
                          <Brain className="h-3.5 w-3.5 text-[#1A5F9C]" />
                          <span>
                            语义辨析
                            {baseResult.disambiguations.length > 0
                              ? ` (${baseResult.disambiguations.length})`
                              : ""}
                            {parallelMatches.length > 0
                              ? ` · 官方例句 (${parallelMatches.length})`
                              : ""}
                          </span>
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                              result.purity.level === "mixed"
                                ? "bg-[#FDF5E2] text-[#8F6100]"
                                : "bg-[#E8F4EE] text-[#155C3E]"
                            }`}
                          >
                            {result.purity.label}
                          </span>
                          <ChevronDown
                            className={`h-3 w-3 transition-transform ${
                              showSemanticPanel ? "rotate-180" : ""
                            }`}
                          />
                        </button>

                        {result.segments.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setShowQueuePanel((v) => !v)}
                            className="inline-flex items-center gap-1 font-medium text-[#3C4043] hover:text-[#1A5F9C]"
                          >
                            <ListMusic className="h-3.5 w-3.5 text-[#C83E2B]" />
                            <span>
                              {showQueuePanel
                                ? "收起朗读队列"
                                : `分段朗读队列 (${result.segments.length})`}
                            </span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* 可展开：点选译文词语的辞典卡（地名仅呈现简洁直读注记，绝不刻意做词义对照） */}
                <AnimatePresence>
                  {selectedTokenWord && selectedTokenObj && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.24, ease: OPTICAL_EASE }}
                      className="overflow-hidden border-t border-[#E8EAED] bg-white px-5 py-4 sm:px-6"
                    >
                      {selectedTokenObj.source === "place" ? (
                        <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[#EFE4C8] bg-[#FFFDF7] px-4 py-3.5 text-xs">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF5E2] px-2 py-0.5 text-[10.5px] font-semibold text-[#8F6100] ring-1 ring-[#F6E2AE]">
                                <MapPin className="h-3 w-3" />
                                地名保留原名 · 不刻意对照辞典
                              </span>
                              {selectedPlaceObj?.oldName && (
                                <span className="text-[#70757A]">
                                  古称：{selectedPlaceObj.oldName}
                                </span>
                              )}
                            </div>
                            <div className="pt-0.5">
                              <span className="font-serif-editorial text-lg font-semibold text-[#202124]">
                                <span translate="no">{selectedTokenObj.hanzi}</span>
                              </span>
                              <span className="font-mono-num ml-2.5 text-sm font-semibold text-[#C83E2B]">
                                {selectedTokenObj.tailo}
                              </span>
                              <span className="font-mono-num ml-2 text-[#1A5F9C]">
                                POJ: {selectedTokenObj.poj}
                              </span>
                            </div>
                            {(selectedPlaceObj?.note || selectedTokenObj.note) && (
                              <p className="text-[#5F6368]">
                                {selectedPlaceObj?.note ?? selectedTokenObj.note}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedTokenWord(null)}
                            className="rounded-full p-1 text-[#5F6368] hover:bg-white"
                            aria-label="关闭地名提示"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : selectedMoeLoading ? (
                        <div className="flex items-center gap-2 py-4 text-xs text-[#1A5F9C]">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          正在向萌典／台湾教育部辞典查询「{selectedTokenWord}」…
                        </div>
                      ) : selectedMoeEntry ? (
                        <MoeEntryCard
                          entry={selectedMoeEntry}
                          highlightTailo={selectedTokenObj.tailo}
                          rate={speechRate}
                          onClose={() => setSelectedTokenWord(null)}
                        />
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E8EAED] bg-[#FAF9F7] px-4 py-3 text-xs">
                          <div>
                            <span className="font-serif-editorial text-base font-semibold text-[#202124]">
                              <span translate="no">{selectedTokenObj.hanzi}</span>
                            </span>{" "}
                            <span className="font-mono-num font-semibold text-[#C83E2B]">
                              {selectedTokenObj.tailo || "暂未注音"}
                            </span>
                            {selectedTokenObj.note && (
                              <p className="mt-1 text-[#5F6368]">
                                {selectedTokenObj.note}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenWordContrast(selectedTokenObj.sourceText)
                              }
                              className="inline-flex items-center gap-1 rounded-full bg-[#1A5F9C] px-3 py-1 font-medium text-white hover:bg-[#134978]"
                            >
                              <span>去查词对照页核查</span>
                              <ArrowRight className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedTokenWord(null)}
                              className="rounded-full p-1 text-[#5F6368] hover:bg-white"
                              aria-label="关闭"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* 可展开：语境语义消歧记录 + 华语腔检测 + 9,457 句教育部官方相似例句 */}
                <AnimatePresence initial={false}>
                  {inputText.trim() && showSemanticPanel && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.24, ease: OPTICAL_EASE }}
                      className="overflow-hidden border-t border-[#E8EAED] bg-[#F7FAFE]"
                    >
                      <div className="space-y-4 px-5 py-4 sm:px-6">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#134978]">
                            语境语义理解详情（库容 {getParallelCount().toLocaleString()} 句教育部官方平行例句）
                          </span>
                        </div>

                        {baseResult.disambiguations.length > 0 && (
                          <div>
                            <div className="mb-1.5 text-[11px] font-medium text-[#5F6368]">
                              已自动完成的语境词义消歧与句法重组：
                            </div>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {baseResult.disambiguations.map((d, idx) => (
                                <div
                                  key={`${d.source}-${idx}`}
                                  className="rounded-lg border border-[#DCE8F5] bg-white px-3 py-2 text-xs"
                                >
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-medium text-[#3C4043]">
                                      {d.source}
                                    </span>
                                    <ArrowRight className="h-3 w-3 text-[#C83E2B]" />
                                    <span className="font-serif-editorial font-semibold text-[#1A5F9C]">
                                      <span translate="no">{d.resolvedHanzi}</span>
                                    </span>
                                    {d.resolvedTailo !== "—" && (
                                      <span className="font-mono-num text-[10.5px] text-[#C83E2B]">
                                        {d.resolvedTailo}
                                      </span>
                                    )}
                                  </div>
                                  <p className="mt-0.5 text-[11px] text-[#70757A]">
                                    {d.rule}
                                    {d.contrast ? ` · ${d.contrast}` : ""}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {result.purity.leaks.length > 0 && (
                          <div className="rounded-lg border border-[#F6E2AE] bg-[#FDF5E2] px-3 py-2 text-xs text-[#8F6100]">
                            <strong>华语腔检测提醒：</strong>
                            检测到偏书面／华语表达{" "}
                            {result.purity.leaks
                              .map((l) => `「${l.word} → 可改 ${l.suggest}」`)
                              .join("、")}
                            。
                          </div>
                        )}

                        {parallelMatches.length > 0 && (
                          <div>
                            <div className="mb-1.5 text-[11px] font-medium text-[#5F6368]">
                              台湾教育部辞典最相似的地道平行例句参考：
                            </div>
                            <div className="space-y-2">
                              {parallelMatches.map((ex, idx) => (
                                <div
                                  key={`${ex.zh}-${idx}`}
                                  className="flex flex-col justify-between gap-2 rounded-lg border border-[#DCE8F5] bg-white px-3.5 py-2.5 text-xs sm:flex-row sm:items-center"
                                >
                                  <div className="min-w-0 space-y-0.5">
                                    <div className="text-[11.5px] text-[#70757A]">
                                      {ex.zh}
                                    </div>
                                    <div className="font-serif-editorial text-[14.5px] font-medium text-[#202124]">
                                      {ex.taigi}
                                    </div>
                                    <div className="font-mono-num text-[11px] text-[#C83E2B]">
                                      {ex.tailo}
                                    </div>
                                  </div>
                                  <div className="flex shrink-0 items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void speakMinnanShortPhrase({
                                          hanzi: ex.taigi,
                                          tailo: ex.tailo,
                                          accentId,
                                          toneContours: tailoPhraseToContours(
                                            ex.tailo,
                                            accentId
                                          ),
                                          rate: speechRate,
                                          onStatus: setSpeakStatus,
                                        })
                                      }
                                      className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#1A5F9C] hover:border-[#1A5F9C]"
                                    >
                                      <Volume2 className="h-3 w-3" />
                                      <span>试听</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleAdoptParallel(ex)}
                                      className="rounded-full bg-[#F2F7FC] px-2.5 py-1 text-[11px] font-medium text-[#134978] hover:bg-[#EAF2FA]"
                                    >
                                      套用
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* 段落朗读队列（默认可收起保持视觉清爽；朗读多段时或手动点开自动展开） */}
                <AnimatePresence initial={false}>
                  {inputText.trim() &&
                    result.segments.length > 0 &&
                    (showQueuePanel ||
                      (isBusySpeaking && result.segments.length > 1) ||
                      speakStatus.state === "error") && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.24, ease: OPTICAL_EASE }}
                        className="overflow-hidden border-t border-[#E8EAED] bg-[#FAF9F7]"
                      >
                        <div className="px-5 py-4 sm:px-6">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-xs">
                              <ListMusic className="h-4 w-4 text-[#C83E2B]" />
                              <span className="font-semibold text-[#202124]">
                                分段连贯朗读队列（{result.segments.length} 段）
                              </span>
                              <span className="hidden text-[11px] text-[#70757A] sm:inline">
                                按完整句界切分 · 超过 3 段自动倒计时续播
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-[11px]">
                              <button
                                type="button"
                                onClick={() => void handleCopy("tailo")}
                                className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-2.5 py-1 font-medium text-[#3C4043] hover:border-[#1A5F9C] hover:text-[#1A5F9C]"
                              >
                                {copiedMode === "tailo" ? (
                                  <Check className="h-3 w-3 text-[#1F7A54]" />
                                ) : (
                                  <Copy className="h-3 w-3" />
                                )}
                                <span>
                                  {copiedMode === "tailo"
                                    ? "已复制纯净臺羅"
                                    : "复制纯净臺羅"}
                                </span>
                              </button>
                              <a
                                href="https://suisiann.ithuan.tw/"
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => void handleCopy("tailo")}
                                className="inline-flex items-center gap-1 rounded-full border border-[#C9DDF0] bg-white px-2.5 py-1 font-medium text-[#1A5F9C] hover:bg-[#EAF2FA]"
                              >
                                <span>去鬥拍字下载 MP3</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          </div>

                          <div className="mt-3 max-h-[220px] space-y-2 overflow-y-auto pr-0.5">
                            {result.segments.map((seg) => {
                              const st = segmentStates[seg.index] ?? "idle";
                              const cached = isSegmentCached(seg.tailo);
                              const isActive =
                                st === "playing" ||
                                st === "loading" ||
                                st === "waiting";
                              return (
                                <div
                                  key={`${seg.index}-${seg.tailo.slice(0, 20)}`}
                                  className={`flex flex-col justify-between gap-2 rounded-xl border px-3.5 py-2.5 sm:flex-row sm:items-center ${
                                    isActive
                                      ? "border-[#1A5F9C] bg-[#F2F7FC]"
                                      : st === "done"
                                        ? "border-[#C6E4D4] bg-white"
                                        : st === "error"
                                          ? "border-[#F5CEC7] bg-[#FFFDFC]"
                                          : "border-[#E8EAED] bg-white"
                                  }`}
                                >
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                      <span className="font-mono-num font-semibold text-[#202124]">
                                        第 {seg.index + 1} 段
                                      </span>
                                      {st === "playing" && (
                                        <span className="rounded-full bg-[#1A5F9C] px-2 py-0.5 text-[10px] text-white">
                                          朗读中
                                        </span>
                                      )}
                                      {st === "loading" && (
                                        <span className="rounded-full bg-[#EAF2FA] px-2 py-0.5 text-[10px] text-[#134978]">
                                          合成中
                                        </span>
                                      )}
                                      {st === "waiting" && (
                                        <span className="rounded-full bg-[#FDF5E2] px-2 py-0.5 text-[10px] text-[#8F6100]">
                                          冷却续播中
                                        </span>
                                      )}
                                      {st === "done" && (
                                        <span className="inline-flex items-center gap-0.5 rounded-full bg-[#E8F4EE] px-2 py-0.5 text-[10px] text-[#155C3E]">
                                          <CheckCircle2 className="h-2.5 w-2.5" />
                                          已播完
                                        </span>
                                      )}
                                      {st === "error" && (
                                        <span className="rounded-full bg-[#FCEBE8] px-2 py-0.5 text-[10px] text-[#9A2A1B]">
                                          暂未连通
                                        </span>
                                      )}
                                      {cached && st !== "playing" && (
                                        <span className="rounded bg-[#F1F3F4] px-1.5 py-0.5 text-[10px] text-[#5F6368]">
                                          已缓存
                                        </span>
                                      )}
                                    </div>
                                    <p className="font-serif-editorial mt-1 text-[14px] text-[#202124]">
                                      <span translate="no">{seg.hanzi}</span>
                                    </p>
                                    <p className="font-mono-num mt-0.5 truncate text-[11px] text-[#5F6368]">
                                      {seg.tailo}
                                    </p>
                                  </div>

                                  <div className="flex shrink-0 items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        isActive
                                          ? handleStopSpeaking()
                                          : void startParagraphPlayback({
                                              startIndex: seg.index,
                                              singleOnly: true,
                                            })
                                      }
                                      className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#202124] hover:border-[#1A5F9C] hover:text-[#1A5F9C]"
                                    >
                                      {isActive ? (
                                        <>
                                          <Square className="h-2.5 w-2.5 fill-current" />
                                          <span>停</span>
                                        </>
                                      ) : st === "error" ? (
                                        <>
                                          <RotateCcw className="h-2.5 w-2.5" />
                                          <span>重试</span>
                                        </>
                                      ) : (
                                        <>
                                          <Play className="h-2.5 w-2.5 fill-current" />
                                          <span>读此段</span>
                                        </>
                                      )}
                                    </button>
                                    {result.segments.length > 1 &&
                                      seg.index < result.segments.length - 1 && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void startParagraphPlayback({
                                              startIndex: seg.index,
                                              singleOnly: false,
                                            })
                                          }
                                          className="rounded-full px-2 py-1 text-[11px] font-medium text-[#1A5F9C] hover:bg-[#EAF2FA]"
                                        >
                                          从此连播
                                        </button>
                                      )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </motion.div>
                    )}
                </AnimatePresence>

                {/* 最近翻译记录 */}
                {history.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-[#E8EAED] bg-white px-5 py-2.5 text-[11.5px] sm:px-6">
                    <span className="inline-flex items-center gap-1 text-[#70757A]">
                      <History className="h-3 w-3" />
                      最近：
                    </span>
                    {history.map((h) => (
                      <button
                        key={`${h.direction}-${h.input}`}
                        type="button"
                        onClick={() => {
                          handleStopSpeaking();
                          setPivotIsManual(false);
                          setPivotRefreshNonce(0);
                          setDirection(h.direction);
                          setInputText(h.input);
                        }}
                        className="inline-flex max-w-[215px] items-center gap-1 rounded-full bg-[#F1F3F4] px-2.5 py-0.5 text-[#3C4043] hover:bg-[#E8EAED]"
                      >
                        {h.direction === "en-to-zh-nan" && (
                          <span className="font-mono-num shrink-0 rounded bg-[#1A5F9C]/15 px-1 text-[9.5px] font-semibold text-[#134978]">
                            EN
                          </span>
                        )}
                        <span className="truncate"><span translate="no">{h.input}</span></span>
                      </button>
                    ))}
                  </div>
                )}
                </ReadingDesk>
              </div>
            )}

            {/* ==================== TAB 2：单字词「教育部辞典对照翻译」（地名不刻意对照） ==================== */}
            {activeTab === "moe-dict" && (
              <div className="p-5 sm:p-7">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void runWordContrastSearch();
                  }}
                  className="flex flex-col gap-2.5 sm:flex-row"
                >
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#70757A]" />
                    <input
                      type="text"
                      value={dictQuery}
                      onChange={(e) => setDictQuery(e.target.value)}
                      placeholder="输入中文、台语正字、罗马字或英文单词（如 tomato / bicycle），按教育部辞典对照翻译输出…"
                      className="w-full rounded-xl border border-[#DADCE0] bg-white py-2.5 pl-10 pr-4 text-sm text-[#202124] focus:border-[#1A5F9C] focus:outline-none focus:ring-2 focus:ring-[#1A5F9C]/12"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#1A5F9C] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#134978]"
                  >
                    {dictLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Search className="h-4 w-4" />
                    )}
                    <span>对照并翻译</span>
                  </button>
                </form>

                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-[#70757A]">快速体验：</span>
                  {MOE_QUICK_WORDS.map((w) => {
                    const isPlaceChip = Boolean(findPlaceByQuery(w));
                    return (
                      <button
                        key={w}
                        type="button"
                        onClick={() => void runWordContrastSearch(w)}
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 transition-colors ${
                          isPlaceChip
                            ? "border-[#EFE4C8] bg-[#FFFDF7] text-[#8F6100] hover:border-[#C98A00]"
                            : "border-[#E8EAED] bg-[#FAF9F7] text-[#3C4043] hover:border-[#1A5F9C]/50 hover:text-[#1A5F9C]"
                        }`}
                      >
                        {isPlaceChip && <MapPin className="h-2.5 w-2.5" />}
                        <span>{w}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
                  {/* 左：结构化对照翻译输出 + 完整教育部官卡 */}
                  <div className="space-y-4 lg:col-span-7">
                    {dictEnBridgeNote && !dictLoading && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C9DDF0] bg-[#F2F7FC] px-4 py-2 text-xs text-[#134978]">
                        <span className="inline-flex items-center gap-1.5">
                          <Globe className="h-3.5 w-3.5 text-[#1A5F9C]" />
                          <span>
                            英语 <strong>“{dictEnBridgeNote.en}”</strong> → 中文桥接「
                            <strong>{dictEnBridgeNote.zh}</strong>」→ 再按教育部辞典对照：
                          </span>
                        </span>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] text-[#5F6368] ring-1 ring-[#DCE8F5]">
                          {dictEnBridgeNote.label}
                        </span>
                      </div>
                    )}
                    {dictLoading ? (
                      <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#E8EAED] bg-[#FAF9F7] py-16 text-sm text-[#1A5F9C]">
                        <Loader2 className="h-4.5 w-4.5 animate-spin" />
                        <span>正在按台湾教育部辞典对照并翻译「{dictQuery}」…</span>
                      </div>
                    ) : contrastResult?.kind === "place" ? (
                      /* ---- 情况 A：识别为地名 → 保留原名直读，不刻意做辞典对照 ---- */
                      <div className="rounded-2xl border border-[#EFE4C8] bg-[#FFFDF7] p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF5E2] px-3 py-1 text-xs font-semibold text-[#8F6100] ring-1 ring-[#F6E2AE]">
                            <MapPin className="h-3.5 w-3.5" />
                            地名保留原名 · 不刻意对照教育部辞典
                          </span>
                          <span className="text-xs text-[#70757A]">
                            {contrastResult.place.regionLabel}
                          </span>
                        </div>

                        <div className="mt-5 flex flex-wrap items-baseline gap-3">
                          <span className="font-serif-editorial text-3xl font-semibold text-[#202124]">
                            <span translate="no">{contrastResult.place.hanzi}</span>
                          </span>
                          {contrastResult.place.oldName && (
                            <span className="text-xs text-[#70757A]">
                              古称：{contrastResult.place.oldName}
                            </span>
                          )}
                        </div>

                        <div className="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-[#F2E9D2] bg-white p-4 text-xs sm:grid-cols-3">
                          <div>
                            <div className="text-[#70757A]">习惯臺羅 Tâi-lô</div>
                            <div className="font-mono-num mt-1 text-sm font-semibold text-[#C83E2B]">
                              {contrastResult.tailo}
                            </div>
                          </div>
                          <div>
                            <div className="text-[#70757A]">白話字 POJ</div>
                            <div className="font-mono-num mt-1 text-sm font-semibold text-[#1A5F9C]">
                              {contrastResult.poj}
                            </div>
                          </div>
                          <div>
                            <div className="text-[#70757A]">数字调</div>
                            <div className="font-mono-num mt-1 text-sm text-[#3C4043]">
                              {contrastResult.numeric}
                            </div>
                          </div>
                        </div>

                        <p className="mt-3.5 text-[13.5px] leading-[1.8] text-[#5F6368]">
                          {contrastResult.place.note}
                        </p>

                        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#F2E9D2] pt-4">
                          <button
                            type="button"
                            onClick={() => {
                              if (dictPlaying) {
                                stopAllMinnanSpeech();
                                setDictPlaying(false);
                                setDictAudioStatus("");
                                return;
                              }
                              setDictPlaying(true);
                              void speakMinnanShortPhrase({
                                hanzi: contrastResult.place.hanzi,
                                tailo: contrastResult.tailo,
                                accentId,
                                toneContours: tailoPhraseToContours(
                                  contrastResult.tailo,
                                  accentId
                                ),
                                rate: speechRate,
                                onStatus: (st) => {
                                  setDictAudioStatus(st.message);
                                  if (st.state === "idle") setDictPlaying(false);
                                },
                              }).finally(() => setDictPlaying(false));
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#1A5F9C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#134978]"
                          >
                            {dictPlaying ? (
                              <Square className="h-3 w-3 fill-current" />
                            ) : (
                              <Volume2 className="h-3.5 w-3.5" />
                            )}
                            <span>{dictPlaying ? "停止" : "朗读地名"}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setDirection("zh-to-nan");
                              setInputText(displayChinese(contrastResult.place.sampleZh));
                              setActiveTab("translate");
                            }}
                            className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-3.5 py-2 text-xs font-medium text-[#202124] hover:border-[#C83E2B]/50 hover:text-[#C83E2B]"
                          >
                            <span>代入例句朗读</span>
                            <ArrowRight className="h-3 w-3" />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              void handleCopy(
                                "word",
                                `${contrastResult.place.hanzi}（地名 · 臺羅：${contrastResult.tailo} / 白話字：${contrastResult.poj}）`
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-3 py-2 text-xs text-[#3C4043]"
                          >
                            {copiedMode === "word" ? (
                              <Check className="h-3.5 w-3.5 text-[#1F7A54]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5 text-[#5F6368]" />
                            )}
                            <span>{copiedMode === "word" ? "已复制" : "复制"}</span>
                          </button>

                          <a
                            href={buildSutianSearchUrl(
                              contrastResult.place.hanzi,
                              "tai_su"
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-auto inline-flex items-center gap-1 text-[11px] text-[#70757A] hover:text-[#1A5F9C] hover:underline"
                          >
                            <span>仍要查官网附注</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>

                        {dictAudioStatus && (
                          <p className="mt-2.5 text-xs text-[#1A5F9C]">
                            {dictAudioStatus}
                          </p>
                        )}
                      </div>
                    ) : contrastResult?.kind === "word" &&
                      activeContrastOption ? (
                      /* ---- 情况 B：普通词语 → 清晰的「输入词 → 教育部辞典对照译文输出卡」 ---- */
                      <>
                        <div className="rounded-2xl border border-[#DADCE0] bg-[#FDFCFB] p-6">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F4EE] px-3 py-1 text-[11px] font-semibold text-[#155C3E]">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {contrastResult.basisLabel}
                            </span>
                            <span className="rounded bg-[#F1F3F4] px-2 py-0.5 text-[10.5px] text-[#5F6368]">
                              {activeContrastOption.sourceLabel}
                            </span>
                          </div>

                          {/* 并排对照输出主视觉：普通话 → 闽南语 */}
                          <div className="mt-5 flex flex-wrap items-center gap-3 sm:gap-4">
                            <div className="rounded-xl border border-[#E8EAED] bg-white px-4 py-2.5">
                              <div className="text-[10.5px] text-[#70757A]">
                                输入词
                              </div>
                              <div className="font-serif-editorial text-xl font-medium text-[#3C4043]">
                                {contrastResult.query}
                              </div>
                            </div>

                            <ArrowRight className="h-5 w-5 shrink-0 text-[#C83E2B]" />

                            <div className="rounded-xl border border-[#F5CEC7] bg-[#FFF8F6] px-4.5 py-2.5">
                              <div className="flex items-center gap-1.5 text-[10.5px] text-[#9A2A1B]">
                                <span>教育部对照译文</span>
                                {activeContrastOption.reading && (
                                  <span className="rounded bg-white px-1 text-[9.5px] font-semibold">
                                    {activeContrastOption.reading}讀
                                  </span>
                                )}
                              </div>
                              <div className="font-serif-editorial text-2xl font-semibold text-[#202124] sm:text-[28px]">
                                <span translate="no">{activeContrastOption.hanzi}</span>
                              </div>
                            </div>
                          </div>

                          {/* 三套标准拼写对照 */}
                          <div className="mt-4 grid grid-cols-1 gap-2 rounded-xl border border-[#ECEAE6] bg-white px-4 py-3 text-xs sm:grid-cols-3">
                            <div>
                              <span className="text-[#70757A]">標準臺羅</span>
                              <div className="font-mono-num mt-0.5 text-sm font-semibold text-[#C83E2B]">
                                {activeContrastOption.tailo}
                              </div>
                            </div>
                            <div>
                              <span className="text-[#70757A]">白話字 POJ</span>
                              <div className="font-mono-num mt-0.5 text-sm font-semibold text-[#1A5F9C]">
                                {activeContrastOption.poj}
                              </div>
                            </div>
                            <div>
                              <span className="text-[#70757A]">數字調</span>
                              <div className="font-mono-num mt-0.5 text-sm text-[#3C4043]">
                                {activeContrastOption.numeric}
                              </div>
                            </div>
                          </div>

                          {/* 释义对照摘要 */}
                          {(activeContrastOption.gloss ||
                            contrastResult.mandarinDef ||
                            activeContrastOption.note) && (
                            <div className="mt-3.5 space-y-1 text-[13px] leading-relaxed text-[#5F6368]">
                              {activeContrastOption.gloss && (
                                <p>
                                  <strong className="font-medium text-[#202124]">
                                    词典释义：
                                  </strong>
                                  {activeContrastOption.gloss}
                                </p>
                              )}
                              {activeContrastOption.note && (
                                <p className="text-xs text-[#8F6100]">
                                  提示：{activeContrastOption.note}
                                </p>
                              )}
                              {!activeContrastOption.gloss &&
                                contrastResult.mandarinDef && (
                                  <p>
                                    <strong className="font-medium text-[#202124]">
                                      华语参考：
                                    </strong>
                                    {contrastResult.mandarinDef}
                                  </p>
                                )}
                            </div>
                          )}

                          {/* 多个同义教育部对照译法切换（如 腳踏車 → 跤踏車 · 孔明車 · 鐵馬 · 自轉車） */}
                          {contrastResult.options.length > 1 && (
                            <div className="mt-4">
                              <div className="mb-1.5 text-[11px] font-medium text-[#70757A]">
                                辞典其余对照说法（点击切换并输出）：
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {contrastResult.options.map((opt, idx) => (
                                  <button
                                    key={`${opt.hanzi}-${opt.tailo}`}
                                    type="button"
                                    onClick={() => setSelectedOptionIdx(idx)}
                                    className={`inline-flex items-baseline gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors ${
                                      idx === selectedOptionIdx
                                        ? "border-[#C83E2B] bg-[#FCEBE8] font-semibold text-[#9A2A1B]"
                                        : "border-[#E8EAED] bg-white text-[#3C4043] hover:border-[#DADCE0]"
                                    }`}
                                  >
                                    <span className="font-serif-editorial">
                                      <span translate="no">{opt.hanzi}</span>
                                    </span>
                                    <span className="font-mono-num text-[10.5px] opacity-80">
                                      {opt.tailo}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* 操作按钮 */}
                          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#ECEAE6] pt-4">
                            <button
                              type="button"
                              onClick={() =>
                                void handleSpeakContrastOption(
                                  activeContrastOption
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#1A5F9C] px-4.5 py-2 text-xs font-semibold text-white hover:bg-[#134978]"
                            >
                              {dictPlaying ? (
                                <Square className="h-3 w-3 fill-current" />
                              ) : (
                                <Volume2 className="h-3.5 w-3.5" />
                              )}
                              <span>
                                {dictPlaying
                                  ? "停止"
                                  : activeContrastOption.moeId
                                    ? "播教育部真人正音"
                                    : "朗读译文"}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                void handleCopy(
                                  "word",
                                  `${contrastResult.query} → ${activeContrastOption.hanzi}（臺羅：${activeContrastOption.tailo}｜白話字：${activeContrastOption.poj}｜來源：${activeContrastOption.sourceLabel}）`
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-full border border-[#DADCE0] bg-white px-3.5 py-2 text-xs font-medium text-[#202124] hover:border-[#202124]/30"
                            >
                              {copiedMode === "word" ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-[#1F7A54]" />
                                  <span className="text-[#1F7A54]">已复制对照</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5 text-[#5F6368]" />
                                  <span>复制对照译文</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setDirection("zh-to-nan");
                                setInputText(contrastResult.query);
                                setActiveTab("translate");
                              }}
                              className="inline-flex items-center gap-1 rounded-full border border-[#E8EAED] bg-[#FAF9F7] px-3 py-2 text-xs font-medium text-[#3C4043] hover:border-[#C83E2B]/45 hover:text-[#C83E2B]"
                            >
                              <span>代入整段翻译</span>
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          </div>

                          {dictAudioStatus && (
                            <p className="mt-2.5 text-xs text-[#1A5F9C]">
                              {dictAudioStatus}
                            </p>
                          )}
                        </div>

                        {/* 完整台湾教育部辞典词条释义与双语例句 */}
                        {contrastResult.moeEntries.map((entry) => (
                          <MoeEntryCard
                            key={entry.title}
                            entry={entry}
                            highlightTailo={
                              entry.title === activeContrastOption.hanzi
                                ? activeContrastOption.tailo
                                : undefined
                            }
                            rate={speechRate}
                          />
                        ))}
                      </>
                    ) : contrastResult?.kind === "word" ? (
                      <div className="rounded-2xl border border-[#E8EAED] bg-[#FAF9F7] p-7 text-center text-xs leading-relaxed text-[#5F6368]">
                        <p className="text-sm font-medium text-[#202124]">
                          暂未在教育部辞典直接命中「{contrastResult.query}」
                        </p>
                        <p className="mt-1.5">
                          你可以从右侧候选列表点选近义词，或直接前往台湾教育部官方辞典按「对应华语」全文检索：
                        </p>
                        <div className="mt-4 flex flex-wrap justify-center gap-2">
                          <a
                            href={buildSutianSearchUrl(
                              contrastResult.query,
                              "hua_gu"
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full bg-[#1A5F9C] px-4 py-1.5 font-medium text-white hover:bg-[#134978]"
                          >
                            <span>按「对应华语」查官网</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                          <a
                            href={buildSutianSearchUrl(
                              simpToTrad(contrastResult.query),
                              "tai_su"
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-4 py-1.5 font-medium text-[#202124]"
                          >
                            <span>按「台语词目」查官网</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    ) : null}
                  </div>

                  {/* 右：即时模糊候选列表（标注地名 vs 常用词） */}
                  <div className="lg:col-span-5">
                    <div className="mb-2.5 flex items-center justify-between text-xs text-[#5F6368]">
                      <span className="font-semibold text-[#202124]">
                        即时词目候选（点击立即对照翻译）
                      </span>
                      <span className="font-mono-num">
                        {localDictMatches.length} 条
                      </span>
                    </div>
                    <div className="max-h-[480px] space-y-2 overflow-y-auto pr-1">
                      {localDictMatches.map((item, idx) => (
                        <div
                          key={`${item.zh}-${item.hanzi}-${idx}`}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[#E8EAED] bg-white px-3.5 py-2.5 transition-colors hover:border-[#1A5F9C]/45"
                        >
                          <button
                            type="button"
                            onClick={() => void runWordContrastSearch(item.zh)}
                            className="min-w-0 flex-1 text-left"
                          >
                            <div className="flex items-baseline gap-2">
                              <span className="font-serif-editorial text-[15px] font-semibold text-[#202124]">
                                {item.zh}
                              </span>
                              <ArrowRight className="h-3 w-3 shrink-0 text-[#9AA0A6]" />
                              <span className="font-serif-editorial text-[15px] font-medium text-[#1A5F9C]">
                                <span translate="no">{item.hanzi}</span>
                              </span>
                              <span
                                className={`ml-auto shrink-0 rounded px-1.5 py-0.5 text-[10px] ${
                                  item.isPlace
                                    ? "bg-[#FDF5E2] text-[#8F6100]"
                                    : "bg-[#FAF9F7] text-[#70757A] ring-1 ring-[#E8EAED]"
                                }`}
                              >
                                {item.isPlace ? "地名·直读" : item.tag}
                              </span>
                            </div>
                            <div className="font-mono-num mt-0.5 truncate text-[11.5px] text-[#C83E2B]">
                              {item.tailo}
                              <span className="ml-2 text-[#80868B]">
                                {tailoToPoj(item.tailo)}
                              </span>
                            </div>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ==================== TAB 3：普闽单字全表（11,762 字） ==================== */}
            {activeTab === "hanzi" && (
              <HanziAtlasPanel
                accentId={accentId}
                speechRate={speechRate}
                onInspectInContrast={(word) => handleOpenWordContrast(word)}
                onSendToTranslator={(text) => {
                  handleStopSpeaking();
                  setDirection("zh-to-nan");
                  setInputText(text);
                  setSelectedTokenWord(null);
                  setActiveTab("translate");
                }}
              />
            )}

            {/* ==================== TAB 4：精选典藏与诗谚 ==================== */}
            {activeTab === "curated" && (
              <div>
                <div className="flex flex-col gap-3 border-b border-[#E8EAED] px-4 py-3 sm:flex-row sm:items-center sm:px-6">
                  <div className="flex items-center gap-1.5 overflow-x-auto">
                    {PHRASE_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          handleStopCurated();
                          setCuratedCategory(cat.id);
                        }}
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                          curatedCategory === cat.id
                            ? "bg-[#FCEBE8] text-[#9A2A1B] ring-1 ring-[#F5CEC7]"
                            : "text-[#5F6368] hover:bg-[#F1F3F4]"
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                  <div className="relative sm:ml-auto sm:w-56">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#70757A]" />
                    <input
                      type="text"
                      value={curatedQuery}
                      onChange={(e) => setCuratedQuery(e.target.value)}
                      placeholder="筛选典藏条目…"
                      className="w-full rounded-full border border-[#DADCE0] bg-white py-1.5 pl-8 pr-3 text-xs focus:border-[#C83E2B] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 divide-y divide-[#E8EAED] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
                  <div className="max-h-[410px] space-y-1 overflow-y-auto p-3 lg:col-span-4">
                    {filteredCurated.map((entry) => {
                      const active = entry.id === activeCurated.id;
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => {
                            handleStopCurated();
                            setCuratedSelectedId(entry.id);
                          }}
                          className={`w-full rounded-xl px-3.5 py-2.5 text-left transition-all ${
                            active
                              ? "bg-[#FCEBE8]/65 ring-1 ring-[#C83E2B]/30"
                              : "hover:bg-[#F8F9FA]"
                          }`}
                        >
                          <div className="font-serif-editorial text-[14.5px] font-semibold text-[#202124]">
                            {entry.mandarin}
                          </div>
                          <div className="mt-0.5 truncate text-xs text-[#5F6368]">
                            <span translate="no">{entry.hanzi}</span> · {entry.tailo}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="p-5 sm:p-7 lg:col-span-8">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#5F6368]">
                          {activeCurated.mandarin}
                        </p>
                        <h3 className="mt-1 font-serif-editorial text-3xl font-semibold text-[#202124]">
                          <span translate="no">{activeCurated.hanzi}</span>
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(
                              `${activeCurated.mandarin} → ${activeCurated.hanzi} (${activeCurated.tailo})`
                            );
                            setCuratedCopied(true);
                            setTimeout(() => setCuratedCopied(false), 1600);
                          } catch {
                            // ignore
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] px-3 py-1 text-xs text-[#202124]"
                      >
                        {curatedCopied ? (
                          <Check className="h-3.5 w-3.5 text-[#1F7A54]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-[#5F6368]" />
                        )}
                        <span>{curatedCopied ? "已复制" : "复制"}</span>
                      </button>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                      <span className="font-mono-num font-semibold text-[#C83E2B]">
                        臺羅：{activeCurated.tailo}
                      </span>
                      <span className="font-mono-num text-[#1A5F9C]">
                        白話字：{activeCurated.poj}
                      </span>
                      <span className="font-mono-num text-[#5F6368]">
                        IPA：{activeCurated.ipaAmoy}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          void speakMinnanShortPhrase({
                            hanzi: activeCurated.hanzi,
                            tailo: activeCurated.tailo,
                            accentId,
                            toneContours: activeCurated.syllables.map((s) => {
                              const r = resolveCuratedSyllableContour(
                                s,
                                accentId,
                                curatedReadingMode
                              );
                              return {
                                contour: r.contour,
                                isChecked: s.toneNum === 4 || s.toneNum === 8,
                              };
                            }),
                            rate: speechRate,
                            onStatus: setSpeakStatus,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#1A5F9C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#134978]"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>AI 闽南语朗读</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePlayCurated(activeCurated)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#DADCE0] bg-white px-3.5 py-2 text-xs font-medium text-[#202124] hover:bg-[#FAF9F7]"
                      >
                        <span>
                          {curatedPlaying ? "停止调值曲线" : "听五度声调曲线"}
                        </span>
                      </button>
                      <div className="inline-flex rounded-full border border-[#E8EAED] bg-[#F8F9FA] p-0.5 text-[11px] sm:ml-auto">
                        <button
                          type="button"
                          onClick={() => setCuratedReadingMode("sandhi")}
                          className={`rounded-full px-2.5 py-1 font-medium ${
                            curatedReadingMode === "sandhi"
                              ? "bg-white text-[#C83E2B]"
                              : "text-[#5F6368]"
                          }`}
                        >
                          实际连读
                        </button>
                        <button
                          type="button"
                          onClick={() => setCuratedReadingMode("citation")}
                          className={`rounded-full px-2.5 py-1 font-medium ${
                            curatedReadingMode === "citation"
                              ? "bg-white text-[#1A5F9C]"
                              : "text-[#5F6368]"
                          }`}
                        >
                          单字本调
                        </button>
                      </div>
                    </div>

                    {speakStatus.message && (
                      <p
                        className={`mt-2.5 text-xs ${
                          speakStatus.state === "error"
                            ? "text-[#9A2A1B]"
                            : "text-[#1A5F9C]"
                        }`}
                      >
                        {speakStatus.message}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap gap-2 rounded-xl border border-[#E8EAED] bg-[#FAF9F7] p-3.5">
                      {activeCurated.syllables.map((syl, idx) => {
                        const info = resolveCuratedSyllableContour(
                          syl,
                          accentId,
                          curatedReadingMode
                        );
                        return (
                          <div
                            key={`${syl.hanzi}-${idx}`}
                            className={`min-w-[68px] rounded-lg border px-2.5 py-1.5 text-center ${
                              curatedPlayingStep === idx
                                ? "scale-105 border-[#1A5F9C] bg-[#EAF2FA]"
                                : "border-[#E8EAED] bg-white"
                            }`}
                          >
                            <div className="font-serif-editorial text-lg font-semibold text-[#202124]">
                              <span translate="no">{syl.hanzi}</span>
                            </div>
                            <div className="font-mono-num text-[10.5px] text-[#5F6368]">
                              {syl.tailo}
                            </div>
                            <div
                              className={`font-mono-num mt-0.5 rounded px-1 text-[10px] font-semibold ${
                                info.shifted
                                  ? "bg-[#FCEBE8] text-[#9A2A1B]"
                                  : "bg-[#EAF2FA] text-[#134978]"
                              }`}
                            >
                              {info.label}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                      <div className="rounded-xl border border-[#E8EAED] p-3.5">
                        <div className="font-medium text-[#202124]">
                          {activeCurated.accents[accentId]}
                        </div>
                        <p className="mt-1 leading-relaxed text-[#5F6368]">
                          {activeCurated.note}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#E8EAED] p-3.5 text-[#5F6368]">
                        <div className="font-medium text-[#202124]">语源注记</div>
                        <p className="mt-1 leading-relaxed">
                          {activeCurated.etymology}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E8EAED] pt-3.5 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          handleOpenWordContrast(activeCurated.lookupKeyword)
                        }
                        className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] px-3 py-1 font-medium text-[#1A5F9C] hover:border-[#1A5F9C]"
                      >
                        <BookOpen className="h-3 w-3" />
                        <span>站内教育部辞典对照</span>
                      </button>
                      <a
                        href={buildSutianSearchUrl(
                          activeCurated.lookupKeyword,
                          "tai_su"
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] px-3 py-1 font-medium text-[#3C4043] hover:border-[#202124]"
                      >
                        <span>查教典官网</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </EditorialReveal>
      </div>

    </section>
  );
};
