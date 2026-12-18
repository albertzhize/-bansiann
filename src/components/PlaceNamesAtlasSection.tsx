import {useAccent} from "../useAccent";
import {placeReading,accentName} from "../accents";
import { displayChinese } from "../siteLanguage";
import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  Compass,
  ExternalLink,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { DialectAccentId } from "../data/minnanData";
import {
  HISTORIC_RENAMES,
  MINNAN_PLACES,
  PLACE_REGIONS,
  PlaceEntry,
  PlaceRegionId,
  SISTER_TOPONYMS,
} from "../data/minnanPlaces";
import {
  stripToneMarks,
  tailoPhraseToContours,
  tailoToPoj,
  tradToSimp,
} from "../utils/minnanTranslator";
import {
  SpeakStatus,
  buildSutianSearchUrl,
  fetchMoeEntry,
  pickBestHeteronym,
  speakMinnanShortPhrase,
  stopAllMinnanSpeech,
} from "../utils/moeDictService";
import { EditorialReveal } from "./MotionPrimitives";

interface PlaceNamesAtlasSectionProps {
  onSendToTranslator: (sentenceZh: string, autoSpeak: boolean) => void;
}

const DEFAULT_VISIBLE_ALL = 12;

export const PlaceNamesAtlasSection: React.FC<PlaceNamesAtlasSectionProps> = ({
  onSendToTranslator,
}) => {
  const [region, setRegion] = useState<PlaceRegionId>("all");
  const [onlySpecial, setOnlySpecial] = useState(false);
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [accentId, setAccentId] = useAccent();
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string>("");
  const pending = React.useRef(0);
  React.useEffect(() => {
    setPlayingId(null);
    setStatusNote("");
    return () => { pending.current++; };
  }, [accentId]);
  const [featureTab, setFeatureTab] = useState<"sister" | "renames">("sister");

  const regionCounts = useMemo(() => {
    const counts: Record<PlaceRegionId, number> = {
      all: MINNAN_PLACES.length,
      quanzhou: 0,
      "xiamen-kinmen": 0,
      zhangzhou: 0,
      "fujian-other": 0,
      "tw-north": 0,
      "tw-central": 0,
      "tw-south": 0,
      "tw-east-island": 0,
    };
    for (const p of MINNAN_PLACES) counts[p.region] += 1;
    return counts;
  }, []);

  const specialCount = useMemo(
    () => MINNAN_PLACES.filter((p) => p.specialReading).length,
    []
  );

  const filteredPlaces = useMemo(() => {
    const q = query.trim();
    const qSimp = tradToSimp(q).toLowerCase();
    const qNorm = stripToneMarks(q);

    return MINNAN_PLACES.filter((p) => {
      if (region !== "all" && p.region !== region) return false;
      if (onlySpecial && !p.specialReading) return false;
      if (!q) return true;
      const han = `${p.zh} ${p.hanzi} ${p.oldName ?? ""} ${(p.altZh ?? []).join(" ")} ${p.regionLabel} ${p.specialty ?? ""} ${p.note}`.toLowerCase();
      const hanSimp = tradToSimp(han);
      const selected = placeReading(p, accentId)?.tl || p.tailo;
      const rom = stripToneMarks(`${p.tailo} ${tailoToPoj(p.tailo)} ${selected} ${tailoToPoj(selected)}`);
      return han.includes(qSimp) || hanSimp.includes(qSimp) || rom.includes(qNorm);
    });
  }, [region, onlySpecial, query, accentId]);

  const showLimit =
    region === "all" && !onlySpecial && !query.trim() && !expanded
      ? DEFAULT_VISIBLE_ALL
      : filteredPlaces.length;
  const visiblePlaces = filteredPlaces.slice(0, showLimit);

  const handlePlayPlace = async (place: PlaceEntry) => {
    const request = ++pending.current;
    if (playingId === place.id) {
      stopAllMinnanSpeech();
      setPlayingId(null);
      setStatusNote("");
      return;
    }

    setPlayingId(place.id);
    setStatusNote(`正在播报「${place.hanzi}」纯闽南语读音…`);

    const tailo = placeReading(place, accentId)?.tl || place.tailo;

    // 尝试异步查阅萌典辞典 ID，并严格按地名臺羅拼音核对（匹配才播 R2 真人音，绝不串台）
    let moeId: string | undefined;
    try {
      const moe = await fetchMoeEntry(place.hanzi);
      if (tailo === place.tailo) moeId = pickBestHeteronym(moe, tailo)?.id || undefined;
    } catch {
      moeId = undefined;
    }

    if (request !== pending.current) return;
    const handleStatus = (st: SpeakStatus) => {
      if (request !== pending.current) return;
      if (st.state === "idle") {
        setPlayingId(null);
        setStatusNote("");
      } else {
        setStatusNote(st.message);
      }
    };

    await speakMinnanShortPhrase({
      hanzi: place.hanzi,
      tailo,
      accentId,
      moeId,
      toneContours: tailoPhraseToContours(tailo, accentId),
      rate: 0.9,
      onStatus: handleStatus,
    });
    if (request === pending.current) setPlayingId(null);
  };

  const handleUseInSentence = (place: PlaceEntry) => {
    pending.current++;
    stopAllMinnanSpeech();
    setPlayingId(null);
    onSendToTranslator(displayChinese(place.sampleZh), true);
  };

  const handlePlayRawTailo = async (key: string, label: string, tailo: string) => {
    pending.current++;
    if (playingId === key) {
      stopAllMinnanSpeech();
      setPlayingId(null);
      setStatusNote("");
      return;
    }
    setPlayingId(key);
    setStatusNote(`正在播报「${label}」纯闽南语读音…`);
    await speakMinnanShortPhrase({
      tailo: tailo.replace(/\*/g, ""),
      accentId,
      toneContours: tailoPhraseToContours(tailo.replace(/\*/g, ""), accentId),
      rate: 0.9,
      onStatus: (st) => {
        if (st.state === "idle") {
          setPlayingId(null);
          setStatusNote("");
        } else {
          setStatusNote(st.message);
        }
      },
    });
    setPlayingId(null);
  };

  return (
    <section
      id="places"
      className="scroll-mt-16 border-b border-[#E8EAED] bg-white py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        {/* 区块导语 */}
        <EditorialReveal>
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="font-mono-num text-xs font-medium tracking-[0.14em] text-[#C98A00] uppercase">
                02 · TAIWAN–FUJIAN TOPONYM ATLAS
              </p>
              <h2 className="mt-2.5 font-serif-editorial text-3xl font-semibold tracking-tight text-[#202124] sm:text-[38px]">
                台闽地名声景志（{MINNAN_PLACES.length} 处全融合）
              </h2>
              <p className="mt-3.5 text-[15.5px] leading-[1.78] text-[#5F6368]">
                以下福建九市、金马澎湖与台湾北中南东地名及古称已
                <strong className="font-medium text-[#202124]">
                  全面融入上方自由翻译台
                </strong>
                。保留如{" "}
                <span className="font-medium text-[#202124]">
                  基隆 Ke-lâng、艋舺 Báng-kah、打狗 Tá-káu、廈門 Ē-mn̂g、石獅
                  Tsio̍h-sai、漳浦 Tsiunn-phóo、長泰 Tiô-thuà、馬公 Má-king
                </span>{" "}
                等传统古音白读，点击即可纯闽南语朗读或一键代入上方整句翻译。
              </p>
            </div>

            <div className="inline-flex w-fit rounded-full border border-[#DADCE0] bg-[#FAF9F7] p-1 text-xs">
              {(["amoy", "quanzhou", "zhangzhou"] as DialectAccentId[]).map(
                (id) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={accentId === id}
                    onClick={() => {
                      stopAllMinnanSpeech();
                      setPlayingId(null);
                      setAccentId(id);
                    }}
                    className={`rounded-full px-3 py-1.5 font-medium transition-colors ${
                      accentId === id
                        ? "bg-[#202124] text-white"
                        : "text-[#5F6368] hover:text-[#202124]"
                    }`}
                  >
                    {id === "amoy" ? "通行／厦" : id === "quanzhou" ? "泉州腔" : "漳州腔"}
                  </button>
                )
              )}
            </div>
          </div>
        </EditorialReveal>

        {/* 搜索 + 区域筛选栏 */}
        <EditorialReveal delay={0.06}>
          <div className="mt-8 rounded-2xl border border-[#E8EAED] bg-[#FAF9F7] p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#70757A]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="搜地名、古称、小吃或罗马字，如：鼓浪屿、打狗、安海、鹿港、Ke-lang、礁溪、东山…"
                  className="w-full rounded-xl border border-[#DADCE0] bg-white py-2.5 pl-10 pr-9 text-sm text-[#202124] placeholder:text-[#80868B] focus:border-[#C83E2B] focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/12"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#70757A] hover:bg-[#F1F3F4]"
                    aria-label="清空地名搜索"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setOnlySpecial((v) => !v)}
                className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-all ${
                  onlySpecial
                    ? "border-[#C98A00] bg-[#FDF5E2] text-[#8F6100]"
                    : "border-[#DADCE0] bg-white text-[#3C4043] hover:border-[#C98A00]/50"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 text-[#C98A00]" />
                <span>仅看特殊古读（{specialCount}）</span>
              </button>
            </div>

            <div className="mt-3.5 flex flex-wrap gap-1.5" role="tablist" aria-label="按地区筛选台闽地名">
              {PLACE_REGIONS.map((r) => {
                const active = region === r.id;
                const activeTone =
                  r.group === "min"
                    ? "bg-[#C83E2B] text-white"
                    : r.group === "tw"
                      ? "bg-[#1A5F9C] text-white"
                      : "bg-[#202124] text-white";
                return (
                  <button
                    key={r.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setRegion(r.id);
                      setExpanded(false);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                      active
                        ? activeTone
                        : "border border-[#E8EAED] bg-white text-[#5F6368] hover:border-[#DADCE0] hover:text-[#202124]"
                    }`}
                  >
                    <span>{r.label}</span>
                    <span
                      className={`font-mono-num text-[10.5px] ${
                        active ? "text-white/80" : "text-[#80868B]"
                      }`}
                    >
                      {regionCounts[r.id]}
                    </span>
                  </button>
                );
              })}
            </div>

            {statusNote && (
              <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-[#1A5F9C]">
                <Volume2 className="h-3.5 w-3.5 shrink-0" />
                <span>{statusNote}</span>
              </p>
            )}
          </div>
        </EditorialReveal>

        {/* 地名卡片网格 */}
        {visiblePlaces.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-[#DADCE0] py-14 text-center text-sm text-[#5F6368]">
            未找到与「<span className="font-semibold text-[#202124]" translate="no">{query}</span>
            」匹配的地名，试试切换为“全部地名”或直接去{" "}
            <a
              href={buildSutianSearchUrl(query, "tai_su")}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#1A5F9C] underline"
            >
              台湾教育部辞典官网检索
            </a>
            。
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visiblePlaces.map((place) => {
              const isPlaying = playingId === place.id;
              const isMin =
                place.region === "quanzhou" ||
                place.region === "xiamen-kinmen" ||
                place.region === "zhangzhou" ||
                place.region === "fujian-other";
              const local = placeReading(place, accentId);
              const displayTailo = local?.tl || place.tailo;

              return (
                <article
                  key={place.id}
                  className={`flex flex-col justify-between rounded-2xl border bg-white p-4.5 transition-all ${
                    isPlaying
                      ? "border-[#1A5F9C] bg-[#F7FAFE] shadow-sm"
                      : "border-[#E8EAED] hover:border-[#DADCE0] hover:shadow-xs"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium ${
                            isMin
                              ? "bg-[#FCEBE8] text-[#9A2A1B]"
                              : "bg-[#EAF2FA] text-[#134978]"
                          }`}
                        >
                          <MapPin className="h-2.5 w-2.5" />
                          {place.regionLabel}
                        </span>
                        {place.specialReading && (
                          <span className="rounded-full bg-[#FDF5E2] px-2 py-0.5 text-[10.5px] font-medium text-[#8F6100]">
                            特殊古读
                          </span>
                        )}
                      </div>
                      {place.oldName && (
                        <span className="text-[11px] text-[#70757A]">
                          古：{place.oldName}
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex items-baseline justify-between gap-2">
                      <h3 className="font-serif-editorial text-[21px] font-semibold tracking-tight text-[#202124]">
                        <span translate="no">{place.hanzi}</span>
                      </h3>
                      <span className="font-mono-num text-[13.5px] font-semibold text-[#C83E2B]">
                        {displayTailo}
                      </span>
                    </div>
                    {accentId !== "amoy" && <small className="text-[#706451]">
                      {local ? accentName(accentId) : "通行音"} · 台湾参考人声
                    </small>}

                    <div className="mt-0.5 flex items-center justify-between text-[11px] text-[#70757A]">
                      <span className="font-mono-num text-[#1A5F9C]">
                        POJ: {tailoToPoj(displayTailo)}
                      </span>
                      {place.specialty && (
                        <span className="truncate pl-2">{place.specialty}</span>
                      )}
                    </div>

                    <p className="mt-2.5 text-[12.5px] leading-[1.7] text-[#5F6368]">
                      {place.note}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#F1F3F4] pt-3">
                    <button
                      type="button"
                      onClick={() => handlePlayPlace(place)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition-colors ${
                        isPlaying
                          ? "bg-[#202124] text-white"
                          : "bg-[#1A5F9C] text-white hover:bg-[#134978]"
                      }`}
                    >
                      {isPlaying ? (
                        statusNote.includes("播报") ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Square className="h-2.5 w-2.5 fill-current" />
                        )
                      ) : (
                        <Volume2 className="h-3 w-3" />
                      )}
                      <span>{isPlaying ? "停止" : "朗读"}</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleUseInSentence(place)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] bg-[#FAF9F7] px-2.5 py-1.5 text-[11.5px] font-medium text-[#202124] transition-colors hover:border-[#C83E2B]/50 hover:bg-[#FCEBE8]/60 hover:text-[#9A2A1B]"
                        title={`代入例句：${place.sampleZh}`}
                      >
                        <span>代入造句</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>

                      <a
                        href={buildSutianSearchUrl(place.hanzi, "tai_su")}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#E8EAED] text-[#5F6368] transition-colors hover:border-[#1A5F9C] hover:text-[#1A5F9C]"
                        title={`在台湾教育部辞典查阅「${place.hanzi}」`}
                        aria-label={`在台湾教育部辞典查阅${place.hanzi}`}
                      >
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* 展开全部按钮（仅默认“全部”视图显示） */}
        {region === "all" &&
          !onlySpecial &&
          !query.trim() &&
          filteredPlaces.length > DEFAULT_VISIBLE_ALL && (
            <div className="mt-7 text-center">
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="inline-flex items-center gap-2 rounded-full border border-[#DADCE0] bg-white px-6 py-2.5 text-xs font-semibold text-[#202124] transition-all hover:border-[#202124]/40 hover:bg-[#FAF9F7]"
              >
                <span>
                  {expanded
                    ? "收起部分地名"
                    : `展开浏览全部 ${filteredPlaces.length} 处台闽地名`}
                </span>
              </button>
            </div>
          )}

        {/* 专题栏：两岸同名地名 & 古今雅化地名对照 */}
        <EditorialReveal delay={0.09}>
          <div className="mt-14 rounded-2xl border border-[#DADCE0] bg-[#FAF9F7] p-5 sm:p-7">
            <div className="flex flex-col justify-between gap-3 border-b border-[#E8EAED] pb-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2.5">
                <Compass className="h-4.5 w-4.5 text-[#C83E2B]" />
                <div>
                  <h3 className="font-serif-editorial text-lg font-semibold text-[#202124]">
                    海峡地名密码：同名乡愁与百年改名留音
                  </h3>
                  <p className="text-xs text-[#5F6368]">
                    点击任意读音标签，直接以纯闽南语试听
                  </p>
                </div>
              </div>

              <div className="inline-flex w-fit rounded-full border border-[#DADCE0] bg-white p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setFeatureTab("sister")}
                  className={`rounded-full px-3.5 py-1.5 font-medium transition-colors ${
                    featureTab === "sister"
                      ? "bg-[#C83E2B] text-white"
                      : "text-[#5F6368] hover:text-[#202124]"
                  }`}
                >
                  两岸同名地名
                </button>
                <button
                  type="button"
                  onClick={() => setFeatureTab("renames")}
                  className={`rounded-full px-3.5 py-1.5 font-medium transition-colors ${
                    featureTab === "renames"
                      ? "bg-[#1A5F9C] text-white"
                      : "text-[#5F6368] hover:text-[#202124]"
                  }`}
                >
                  1920 古今雅化对照
                </button>
              </div>
            </div>

            {featureTab === "sister" ? (
              <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {SISTER_TOPONYMS.map((pair) => (
                  <div
                    key={pair.name}
                    className="rounded-xl border border-[#E8EAED] bg-white p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif-editorial text-base font-semibold text-[#202124]">
                        {pair.name}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handlePlayRawTailo(
                            `sister-${pair.name}`,
                            pair.name,
                            pair.tailo.split(" / ")[0]
                          )
                        }
                        className="font-mono-num inline-flex items-center gap-1 rounded-full bg-[#FCEBE8] px-2.5 py-0.5 text-[11px] font-semibold text-[#9A2A1B] hover:bg-[#F5CEC7]"
                      >
                        <Volume2 className="h-2.5 w-2.5" />
                        <span>{pair.tailo}</span>
                      </button>
                    </div>
                    <div className="mt-2.5 space-y-1 text-[11.5px] text-[#3C4043]">
                      <div>
                        <span className="text-[#9A2A1B]">西岸：</span>
                        {pair.minLocation}
                      </div>
                      <div>
                        <span className="text-[#134978]">东岸：</span>
                        {pair.twLocation}
                      </div>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#5F6368]">
                      {pair.story}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {HISTORIC_RENAMES.map((item) => (
                  <div
                    key={item.oldName}
                    className="rounded-xl border border-[#E8EAED] bg-white p-3.5"
                  >
                    <div className="flex items-center justify-between text-sm">
                      <button
                        type="button"
                        onClick={() =>
                          handlePlayRawTailo(
                            `old-${item.oldName}`,
                            item.oldName,
                            item.oldTailo
                          )
                        }
                        className="text-left hover:text-[#C83E2B]"
                      >
                        <div className="font-serif-editorial font-semibold text-[#202124]">
                          {item.oldName}
                        </div>
                        <div className="font-mono-num text-[10.5px] text-[#C83E2B]">
                          {item.oldTailo}
                        </div>
                      </button>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#9AA0A6]" />
                      <button
                        type="button"
                        onClick={() =>
                          handlePlayRawTailo(
                            `new-${item.modernName}`,
                            item.modernName,
                            item.modernTailo
                          )
                        }
                        className="text-right hover:text-[#1A5F9C]"
                      >
                        <div className="font-serif-editorial font-semibold text-[#202124]">
                          {item.modernName}
                        </div>
                        <div className="font-mono-num text-[10.5px] text-[#1A5F9C]">
                          {item.modernTailo}
                        </div>
                      </button>
                    </div>
                    <p className="mt-2.5 border-t border-[#F1F3F4] pt-2 text-[11px] text-[#5F6368]">
                      {item.mechanism}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </EditorialReveal>
      </div>
    </section>
  );
};
