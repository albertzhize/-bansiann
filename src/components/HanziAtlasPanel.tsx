import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Search,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { DialectAccentId } from "../data/minnanData";
import {
  HANZI_SOURCE_LABELS,
  HANZI_STATS,
  HanziAtlasRecord,
  ensureAtlasLoaded,
  getLoadedAtlas,
} from "../utils/hanziCorpus";
import {
  stripToneMarks,
  tailoPhraseToContours,
  tailoToNumeric,
  tailoToPoj,
} from "../utils/minnanTranslator";
import {
  speakMinnanShortPhrase,
  stopAllMinnanSpeech,
} from "../utils/moeDictService";

type AtlasFilterId =
  | "all"
  | "moe"
  | "multi"
  | "entering"
  | "nasal"
  | "bilabial-m"
  | "kam";

const ATLAS_FILTERS: { id: AtlasFilterId; label: string }[] = [
  { id: "all", label: `全部汉字 (${HANZI_STATS.totalTraditional.toLocaleString()})` },
  { id: "moe", label: `教育部常用字 (${HANZI_STATS.moeCharCount.toLocaleString()})` },
  { id: "multi", label: `文白／多音 (${HANZI_STATS.multiReadingCount.toLocaleString()})` },
  { id: "entering", label: "古入声 (-p/-t/-k/-h)" },
  { id: "nasal", label: "鼻化韵 (-nn)" },
  { id: "bilabial-m", label: "闭口尾 (-m)" },
  { id: "kam", label: `甘字典古籍字 (${HANZI_STATS.kamCharCount.toLocaleString()})` },
];

const PINYIN_LETTERS = [
  "全部",
  "A", "B", "C", "D", "E", "F", "G",
  "H", "J", "K", "L", "M", "N",
  "O", "P", "Q", "R", "S", "T",
  "W", "X", "Y", "Z",
];

const PAGE_SIZE = 60;

interface HanziAtlasPanelProps {
  accentId: DialectAccentId;
  speechRate: number;
  onInspectInContrast: (word: string) => void;
  onSendToTranslator: (text: string) => void;
}

export const HanziAtlasPanel: React.FC<HanziAtlasPanelProps> = ({
  accentId,
  speechRate,
  onInspectInContrast,
  onSendToTranslator,
}) => {
  const [records, setRecords] = useState<HanziAtlasRecord[] | null>(() =>
    getLoadedAtlas()
  );
  const [loading, setLoading] = useState(!records);
  const [loadFailed, setLoadFailed] = useState(false);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<AtlasFilterId>("all");
  const [letter, setLetter] = useState("全部");
  const [page, setPage] = useState(1);

  const [selected, setSelected] = useState<HanziAtlasRecord | null>(null);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [audioHint, setAudioHint] = useState("");

  useEffect(() => {
    if (records) return;
    let alive = true;
    setLoading(true);
    setLoadFailed(false);
    void ensureAtlasLoaded().then((list) => {
      if (!alive) return;
      setLoading(false);
      if (list) setRecords(list);
      else setLoadFailed(true);
    });
    return () => {
      alive = false;
    };
  }, [records]);

  const byCharMap = useMemo(() => {
    const map = new Map<string, HanziAtlasRecord>();
    if (!records) return map;
    for (const r of records) {
      if (!map.has(r.trad)) map.set(r.trad, r);
      if (r.simp !== r.trad && !map.has(r.simp)) map.set(r.simp, r);
    }
    return map;
  }, [records]);

  const rawTrimmed = query.trim();
  const pastedHanChars = useMemo(() => {
    const chars = Array.from(rawTrimmed).filter((c) =>
      /[\u3400-\u9FFF\uF900-\uFAFF]/.test(c)
    );
    return chars.length >= 2 ? chars : null;
  }, [rawTrimmed]);

  const filtered = useMemo(() => {
    if (!records) return [];

    // 若用户输入或粘贴了一串多个汉字（如姓名、成语、诗句），按原顺序逐字对照列出！
    if (pastedHanChars) {
      const seen = new Set<string>();
      const out: HanziAtlasRecord[] = [];
      for (const ch of pastedHanChars) {
        if (seen.has(ch)) continue;
        seen.add(ch);
        const hit = byCharMap.get(ch);
        if (hit) out.push(hit);
      }
      return out;
    }

    const qPlain = stripToneMarks(rawTrimmed);
    const singleHan = rawTrimmed.length === 1 ? rawTrimmed : "";

    return records.filter((r) => {
      if (filter === "moe" && r.source !== "m") return false;
      if (filter === "multi" && !r.isMulti) return false;
      if (filter === "entering" && !r.hasEntering) return false;
      if (filter === "nasal" && !r.hasNasalVowel) return false;
      if (filter === "bilabial-m" && !r.hasBilabialM) return false;
      if (filter === "kam" && r.source !== "k") return false;

      if (letter !== "全部" && r.initialLetter !== letter) return false;

      if (!rawTrimmed) return true;
      if (singleHan) {
        return r.trad === singleHan || r.simp === singleHan;
      }

      const pyTokens = r.pinyinPlain.split("/");
      const tlTokens = r.tailoPlain.split(/[\s,/]+/);
      const pojTokens = stripToneMarks(
        tailoToPoj(r.readings.replace(/\([^)]*\)/g, ""))
      ).split(/[\s,/]+/);

      return (
        pyTokens.some((t) => t === qPlain || t.startsWith(qPlain)) ||
        tlTokens.some((t) => t === qPlain || t.startsWith(qPlain)) ||
        pojTokens.some((t) => t === qPlain || t.startsWith(qPlain))
      );
    });
  }, [records, pastedHanChars, byCharMap, rawTrimmed, filter, letter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage]
  );

  useEffect(() => {
    setPage(1);
  }, [query, filter, letter]);

  const handleSpeakReading = async (
    key: string,
    hanzi: string,
    tailo: string,
    moeId?: string
  ) => {
    if (playingKey === key) {
      stopAllMinnanSpeech();
      setPlayingKey(null);
      setAudioHint("");
      return;
    }
    setPlayingKey(key);
    setAudioHint(`正在播报「${hanzi}」${tailo}…`);
    await speakMinnanShortPhrase({
      hanzi,
      tailo,
      accentId,
      moeId: moeId || undefined,
      toneContours: tailoPhraseToContours(tailo, accentId),
      rate: speechRate,
      onStatus: (st) => {
        setAudioHint(st.message);
        if (st.state === "idle") setPlayingKey(null);
      },
    });
    setPlayingKey(null);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-2.5 py-20 text-sm text-[#1A5F9C]">
        <Loader2 className="h-5 w-5 animate-spin" />
        <span>
          正在载入 {HANZI_STATS.totalTraditional.toLocaleString()} 字普闽单字全表（教育部辞典＋台日大辞典＋1913 甘字典）…
        </span>
      </div>
    );
  }

  if (loadFailed || !records) {
    return (
      <div className="p-10 text-center text-sm text-[#5F6368]">
        未能加载扩展单字表文件（<code>./data/hanzi-atlas.json</code>）。左侧「整段畅读翻译」已内置全量{" "}
        {HANZI_STATS.totalTraditional.toLocaleString()} 个汉字主读音，仍可正常离线使用。
      </div>
    );
  }

  return (
    <div className="p-5 sm:p-6">
      {/* 顶部统计概要条 */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#ECEAE6] bg-[#FAF9F7] px-4 py-2.5 text-xs text-[#5F6368]">
        <span>
          收录{" "}
          <strong className="font-mono-num font-semibold text-[#202124]">
            {HANZI_STATS.totalTraditional.toLocaleString()}
          </strong>{" "}
          个汉字（简繁互通{" "}
          <strong className="font-mono-num font-semibold text-[#202124]">
            {HANZI_STATS.s2tPairCount.toLocaleString()}
          </strong>{" "}
          组 · 现代常用一级字{" "}
          <strong className="font-mono-num font-semibold text-[#155C3E]">
            {HANZI_STATS.gbL1Covered}/{HANZI_STATS.gbL1Total}（100%）
          </strong>
          · 含多音文白异读{" "}
          <strong className="font-mono-num font-semibold text-[#202124]">
            {HANZI_STATS.multiReadingCount.toLocaleString()}
          </strong>{" "}
          字）
        </span>
        <span className="font-mono-num text-[11px] text-[#70757A]">
          点击任意字卡即播纯闽南正音
        </span>
      </div>

      {/* 搜索框（支持单字、一串汉字/姓名/诗句、普通话拼音、臺羅/白話字） */}
      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#70757A]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="输入单字、普通话拼音（如 fei / shan）、臺羅（如 pue / tsiah），或粘贴姓名／诗句逐字查音…"
            className="w-full rounded-xl border border-[#DADCE0] bg-white py-2.5 pl-10 pr-9 text-sm text-[#202124] placeholder:text-[#80868B] focus:border-[#1A5F9C] focus:outline-none focus:ring-2 focus:ring-[#1A5F9C]/12"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#70757A] hover:bg-[#F1F3F4]"
              aria-label="清空搜索"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {pastedHanChars && (
          <button
            type="button"
            onClick={() => onSendToTranslator(rawTrimmed)}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#C83E2B] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#A63121]"
          >
            <span>整句代入畅读翻译</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* 特征与来源筛选 */}
      {!pastedHanChars && (
        <div className="mt-3 space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {ATLAS_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`rounded-full px-3 py-1 text-[11.5px] font-medium transition-colors ${
                  filter === f.id
                    ? "bg-[#202124] text-white"
                    : "border border-[#E8EAED] bg-white text-[#5F6368] hover:border-[#DADCE0] hover:text-[#202124]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* 普通话拼音首字母 A-Z 索引 */}
          <div className="flex flex-wrap items-center gap-1 text-[11px]">
            <span className="mr-1 text-[#70757A]">普通话拼音：</span>
            {PINYIN_LETTERS.map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLetter(l)}
                className={`font-mono-num min-w-[26px] rounded-md px-1.5 py-0.5 font-medium transition-colors ${
                  letter === l
                    ? "bg-[#C83E2B] text-white"
                    : "bg-[#F4F5F6] text-[#3C4043] hover:bg-[#E8EAED]"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 当前选中字的多音详情面板 */}
      {selected && (
        <div className="mt-4 rounded-xl border border-[#C9DDF0] bg-[#F5F9FD] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#C9DDF0] bg-white font-serif-editorial text-3xl font-semibold text-[#202124]">
                <span translate="no">{selected.simp}</span>
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {selected.simp !== selected.trad && (
                    <span className="rounded bg-white px-2 py-0.5 font-serif-editorial text-sm font-medium text-[#3C4043] ring-1 ring-[#DCE8F5]">
                      繁體：<span translate="no">{selected.trad}</span>
                    </span>
                  )}
                  {selected.pinyin && (
                    <span className="font-mono-num rounded bg-[#EAF2FA] px-2 py-0.5 font-medium text-[#134978]">
                      普通话 {selected.pinyin}
                    </span>
                  )}
                  <span className="rounded bg-white px-2 py-0.5 text-[11px] text-[#5F6368] ring-1 ring-[#E4EDF7]">
                    来源：{HANZI_SOURCE_LABELS[selected.source]}
                    {selected.moeId ? ` · R2 #${selected.moeId.padStart(5, "0")}` : ""}
                  </span>
                </div>

                {/* 每个读音各自独立的朗读胶囊 */}
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {selected.readings
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .map((piece, idx) => {
                      const tag = piece.match(/\(([^)]+)\)/)?.[1] ?? "";
                      const tl = piece.replace(/\([^)]*\)/g, "").trim();
                      const rKey = `${selected.trad}-${idx}-${tl}`;
                      const active = playingKey === rKey;
                      const id = idx === 0 ? selected.moeId : undefined;
                      return (
                        <button
                          key={rKey}
                          type="button"
                          onClick={() =>
                            void handleSpeakReading(rKey, selected.trad, tl, id)
                          }
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                            active
                              ? "border-[#1A5F9C] bg-[#1A5F9C] text-white"
                              : "border-[#C9DDF0] bg-white text-[#202124] hover:border-[#1A5F9C]"
                          }`}
                        >
                          {active ? (
                            <Square className="h-2.5 w-2.5 fill-current" />
                          ) : (
                            <Volume2 className="h-3 w-3 text-[#1A5F9C]" />
                          )}
                          <span className="font-mono-num font-semibold">
                            {tl}
                          </span>
                          {tag && (
                            <span
                              className={`text-[10.5px] ${
                                active ? "text-white/85" : "text-[#C83E2B]"
                              }`}
                            >
                              {tag}
                            </span>
                          )}
                          <span
                            className={`font-mono-num text-[10px] ${
                              active ? "text-white/75" : "text-[#70757A]"
                            }`}
                          >
                            / {tailoToPoj(tl)} · {tailoToNumeric(tl)}
                          </span>
                        </button>
                      );
                    })}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onInspectInContrast(selected.trad)}
                className="inline-flex items-center gap-1 rounded-full bg-[#1A5F9C] px-3 py-1.5 text-[11.5px] font-medium text-white hover:bg-[#134978]"
              >
                <BookOpen className="h-3 w-3" />
                <span>查完整辞典释义</span>
              </button>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-full p-1 text-[#5F6368] hover:bg-white"
                aria-label="关闭单字详情"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          {audioHint && (
            <p className="mt-2 text-[11.5px] text-[#1A5F9C]">{audioHint}</p>
          )}
        </div>
      )}

      {/* 匹配计数与顶部分页 */}
      <div className="mt-4 flex items-center justify-between text-xs text-[#5F6368]">
        <span>
          {pastedHanChars
            ? `已按输入顺序拆解对照 ${filtered.length} 个不重复汉字`
            : `共匹配 ${filtered.length.toLocaleString()} 个汉字`}
        </span>
        {totalPages > 1 && (
          <span className="font-mono-num">
            第 {safePage} / {totalPages} 页
          </span>
        )}
      </div>

      {/* 单字对照卡片网格 */}
      {pageItems.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-[#DADCE0] py-12 text-center text-sm text-[#5F6368]">
          未在全字库中检索到「<strong className="text-[#202124]">{query}</strong>
          」，可尝试清除拼音首字母筛选或换用无声调拼音。
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {pageItems.map((rec) => {
            const cKey = `card-${rec.trad}`;
            const isSelected = selected?.trad === rec.trad;
            const isPlaying = playingKey === cKey;
            const hasDiffSimp = rec.simp !== rec.trad;
            return (
              <button
                key={rec.trad}
                type="button"
                onClick={() => {
                  setSelected(rec);
                  void handleSpeakReading(
                    cKey,
                    rec.trad,
                    rec.primaryTailo,
                    rec.moeId
                  );
                }}
                className={`group flex flex-col justify-between rounded-xl border p-3 text-left transition-all ${
                  isSelected || isPlaying
                    ? "border-[#1A5F9C] bg-[#F2F7FC] shadow-2xs"
                    : "border-[#E8EAED] bg-white hover:border-[#C83E2B]/45 hover:bg-[#FFFDFC]"
                }`}
              >
                <div className="flex items-start justify-between gap-1">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-serif-editorial text-2xl font-semibold leading-none text-[#202124]">
                      <span translate="no">{rec.simp}</span>
                    </span>
                    {hasDiffSimp && (
                      <span className="font-serif-editorial text-xs text-[#70757A]">
                        <span translate="no">{rec.trad}</span>
                      </span>
                    )}
                  </div>
                  <span className="font-mono-num max-w-[72px] truncate text-[11px] text-[#5F6368]">
                    {rec.pinyin}
                  </span>
                </div>

                <div className="mt-2.5">
                  <div className="font-mono-num truncate text-[13px] font-semibold text-[#C83E2B]">
                    {rec.readings}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[10px] text-[#80868B]">
                    <span className="font-mono-num truncate text-[#1A5F9C]/85">
                      {tailoToPoj(rec.primaryTailo)}
                    </span>
                    <span className="shrink-0 pl-1">
                      {isPlaying ? "播报中" : rec.source === "m" ? "教典" : rec.source === "k" ? "甘典" : rec.source === "t" ? "台日" : "增補"}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* 底部分页 */}
      {totalPages > 1 && (
        <div className="mt-5 flex items-center justify-center gap-2 text-xs">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-3.5 py-1.5 font-medium text-[#202124] hover:bg-[#FAF9F7] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>上一页</span>
          </button>
          <span className="font-mono-num px-3 text-[#5F6368]">
            {safePage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-3.5 py-1.5 font-medium text-[#202124] hover:bg-[#FAF9F7] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>下一页</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
