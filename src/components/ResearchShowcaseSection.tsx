import {useToneAccent} from "../useAccent";
import React, { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AudioWaveform,
  BookMarked,
  CheckCircle2,
  Cpu,
  ExternalLink,
  Play,
  RotateCw,
  Volume2,
} from "lucide-react";
import {
  ACCENT_HEX,
  ACCENT_TONE_SYSTEMS,
  DialectAccentId,
  FIFTEEN_INITIALS,
  ToneSlot,
  WENBAI_PAIRS,
} from "../data/minnanData";
import {
  VoiceRegister,
  parseContour,
  playSingleTone,
  playToneSequence,
  stopTonePlayback,
} from "../utils/toneAudio";
import {
  EditorialReveal,
  OPTICAL_EASE,
  ParallaxFrame,
} from "./MotionPrimitives";

type CurveDisplayMode = "both" | "citation" | "sandhi";
type ResearchTab = "initials" | "wenbai" | "meta-ai";

function buildSvgPoints(contour: string, isChecked: boolean) {
  const digits = parseContour(contour);
  const xStart = 44;
  const xEnd = isChecked ? 156 : 256;
  const levelToY = (lvl: number) => 166 - ((lvl - 1) / 4) * 136; // 5→30, 1→166

  return digits.map((lvl, idx) => ({
    x:
      digits.length === 1
        ? xStart
        : xStart + ((xEnd - xStart) * idx) / (digits.length - 1),
    y: levelToY(lvl),
  }));
}

function interpolateAlongPoints(
  pts: { x: number; y: number }[],
  progress: number
) {
  if (pts.length === 0) return { x: 44, y: 98 };
  if (pts.length === 1) return pts[0];
  const scaled = progress * (pts.length - 1);
  const seg = Math.min(pts.length - 2, Math.floor(scaled));
  const localT = scaled - seg;
  return {
    x: pts[seg].x + (pts[seg + 1].x - pts[seg].x) * localT,
    y: pts[seg].y + (pts[seg + 1].y - pts[seg].y) * localT,
  };
}

export const ResearchShowcaseSection: React.FC = () => {
  const [accentId, setAccentId] = useToneAccent();
  const [selectedToneNum, setSelectedToneNum] = useState<ToneSlot["num"]>(2);
  const [displayMode, setDisplayMode] = useState<CurveDisplayMode>("both");
  const [register, setRegister] = useState<VoiceRegister>("alto");
  const [playingTrack, setPlayingTrack] = useState<"citation" | "sandhi" | null>(null);
  const [traceProgress, setTraceProgress] = useState(0);
  const [circleRunning, setCircleRunning] = useState(false);
  const [researchTab, setResearchTab] = useState<ResearchTab>("initials");

  const cancelRef = useRef<(() => void) | null>(null);

  const system = ACCENT_TONE_SYSTEMS[accentId];
  const activeTone =
    system.tones.find((t) => t.num === selectedToneNum) ?? system.tones[0];

  const stopAll = () => {
    cancelRef.current?.();
    cancelRef.current = null;
    stopTonePlayback();
    setPlayingTrack(null);
    setCircleRunning(false);
  };

  React.useEffect(() => { stopAll(); }, [accentId]);

  const triggerTonePlay = (
    tone: ToneSlot,
    track: "citation" | "sandhi" = "citation"
  ) => {
    const contour = track === "citation" ? tone.citation : tone.sandhi;
    if (!contour) return;
    stopAll();
    setPlayingTrack(track);
    setTraceProgress(0);
    cancelRef.current = playSingleTone(contour, {
      isChecked: tone.isChecked,
      register,
      onProgress: (p) => setTraceProgress(p),
      onComplete: () => {
        setPlayingTrack(null);
      },
    });
  };

  const handleTileClick = (tone: ToneSlot) => {
    setSelectedToneNum(tone.num);
    if (tone.citation) {
      triggerTonePlay(tone, displayMode === "sandhi" ? "sandhi" : "citation");
    } else {
      stopAll();
    }
  };

  const handlePlayComparePair = () => {
    if (!activeTone.citation || !activeTone.sandhi) return;
    const sandhiContour = activeTone.sandhi;
    const isChecked = activeTone.isChecked;
    stopAll();
    let canceled = false;
    let gapTimer: number | null = null;
    let innerCancel = () => {};

    setPlayingTrack("citation");
    setTraceProgress(0);
    innerCancel = playSingleTone(activeTone.citation, {
      isChecked,
      register,
      onProgress: (p) => {
        if (!canceled) setTraceProgress(p);
      },
      onComplete: () => {
        if (canceled) return;
        gapTimer = window.setTimeout(() => {
          if (canceled) return;
          setPlayingTrack("sandhi");
          setTraceProgress(0);
          innerCancel = playSingleTone(sandhiContour, {
            isChecked,
            register,
            onProgress: (p) => {
              if (!canceled) setTraceProgress(p);
            },
            onComplete: () => {
              if (!canceled) setPlayingTrack(null);
            },
          });
        }, 220);
      },
    });

    cancelRef.current = () => {
      canceled = true;
      if (gapTimer !== null) window.clearTimeout(gapTimer);
      innerCancel();
    };
  };

  const handlePlaySandhiCircle = () => {
    if (circleRunning) {
      stopAll();
      return;
    }
    stopAll();
    const order = system.sandhiCircleOrder;
    const seq = order.map((num, idx) => {
      const slot = system.tones.find((t) => t.num === num)!;
      return {
        contour: slot.citation ?? "33",
        isChecked: slot.isChecked,
        vowelIndex: idx,
      };
    });
    setCircleRunning(true);
    cancelRef.current = playToneSequence(seq, {
      register,
      gapSec: 0.24,
      onStep: (idx) => {
        if (idx >= 0 && order[idx]) {
          setSelectedToneNum(order[idx]);
          setPlayingTrack("citation");
          setTraceProgress(0.5);
        }
      },
      onComplete: () => {
        setCircleRunning(false);
        setPlayingTrack(null);
      },
    });
  };

  const citationPts = useMemo(
    () =>
      activeTone.citation
        ? buildSvgPoints(activeTone.citation, activeTone.isChecked)
        : [],
    [activeTone]
  );
  const sandhiPts = useMemo(
    () =>
      activeTone.sandhi
        ? buildSvgPoints(activeTone.sandhi, activeTone.isChecked)
        : [],
    [activeTone]
  );

  const tracerDot = useMemo(() => {
    if (!playingTrack) return null;
    const pts = playingTrack === "citation" ? citationPts : sandhiPts;
    if (!pts.length) return null;
    return interpolateAlongPoints(pts, traceProgress);
  }, [playingTrack, citationPts, sandhiPts, traceProgress]);

  const ptsToPath = (pts: { x: number; y: number }[]) =>
    pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");

  return (
    <section
      id="phonology"
      className="scroll-mt-16 border-b border-[#E8EAED] bg-white py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <EditorialReveal>
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="font-mono-num text-xs font-medium tracking-[0.14em] text-[#1F7A54] uppercase">
                04 · PHONOLOGY & TONE LAB
              </p>
              <h2 className="mt-2.5 font-serif-editorial text-3xl font-semibold tracking-tight text-[#202124] sm:text-[38px]">
                八音七调与连读变调实验室
              </h2>
              <p className="mt-4 text-[15.5px] leading-[1.78] text-[#5F6368]">
                点击任意传统声调格，即可通过 Web Audio
                共振峰引擎聆听该调类的{" "}
                <strong className="font-medium text-[#202124]">
                  赵元任五度制音高轮廓
                </strong>
                ，并实时对比泉州、厦门、漳州三地的单字本调与连读变调曲线。这里仅演示音高，不改变全站朗读。泉州腔和漳州腔暂不支持人声朗读。
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-full border border-[#DADCE0] bg-white p-0.5 text-xs">
                {(["amoy", "quanzhou", "zhangzhou"] as DialectAccentId[]).map(
                  (id) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={accentId === id}
                      onClick={() => {
                        stopAll();
                        setAccentId(id);
                      }}
                      className={`rounded-full px-3 py-1.5 font-medium transition-colors ${
                        accentId === id
                          ? "bg-[#202124] text-white"
                          : "text-[#5F6368] hover:text-[#202124]"
                      }`}
                    >
                      {id === "amoy"
                        ? "厦门腔"
                        : id === "quanzhou"
                          ? "泉州腔"
                          : "漳州腔"}
                    </button>
                  )
                )}
              </div>

              <div className="inline-flex rounded-full border border-[#DADCE0] bg-white p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setRegister("alto")}
                  className={`rounded-full px-2.5 py-1.5 font-medium transition-colors ${
                    register === "alto"
                      ? "bg-[#EAF2FA] text-[#134978]"
                      : "text-[#5F6368]"
                  }`}
                >
                  中高音域
                </button>
                <button
                  type="button"
                  onClick={() => setRegister("baritone")}
                  className={`rounded-full px-2.5 py-1.5 font-medium transition-colors ${
                    register === "baritone"
                      ? "bg-[#EAF2FA] text-[#134978]"
                      : "text-[#5F6368]"
                  }`}
                >
                  低沉音域
                </button>
              </div>
            </div>
          </div>
        </EditorialReveal>

        {/* 实验室主面板：8 调矩阵 + 五度曲线 SVG 示波图 + 变调圈 */}
        <EditorialReveal delay={0.07}>
          <div className="mt-9 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* 左：传统平上去入×阴阳 8 宫格 */}
            <div className="rounded-2xl border border-[#DADCE0] bg-white p-5 sm:p-6 lg:col-span-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[#202124]">
                    {system.name} · 传统八音矩阵
                  </h3>
                  <p className="mt-0.5 text-xs text-[#5F6368]">
                    {system.activeCount} · 点击试听调值
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handlePlaySandhiCircle}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    circleRunning
                      ? "bg-[#C83E2B] text-white"
                      : "border border-[#DADCE0] bg-[#FAF9F7] text-[#202124] hover:border-[#C83E2B]/50 hover:text-[#C83E2B]"
                  }`}
                >
                  <RotateCw
                    className={`h-3.5 w-3.5 ${circleRunning ? "animate-spin" : ""}`}
                  />
                  <span>{circleRunning ? "演播中…" : "演示变调环"}</span>
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center text-[11px] font-medium text-[#70757A]">
                <div>平声</div>
                <div>上声</div>
                <div>去声</div>
                <div>入声（促）</div>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {system.tones.map((tone) => {
                  const isSelected = tone.num === activeTone.num;
                  const isMerged = tone.citation === null;
                  return (
                    <button
                      key={`${accentId}-${tone.num}`}
                      type="button"
                      onClick={() => handleTileClick(tone)}
                      className={`relative flex flex-col items-start rounded-xl border p-3 text-left transition-all ${
                        isSelected
                          ? "border-[#1A5F9C] bg-[#F2F7FC] ring-1 ring-[#1A5F9C]/25"
                          : isMerged
                            ? "border-dashed border-[#DADCE0] bg-[#F8F9FA] opacity-70 hover:opacity-95"
                            : "border-[#E8EAED] bg-white hover:border-[#DADCE0] hover:bg-[#FAF9F7]"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span
                          className="font-mono-num text-[11px] font-semibold"
                          style={{
                            color: isMerged ? "#80868B" : ACCENT_HEX[tone.color],
                          }}
                        >
                          第 {tone.num} 调
                        </span>
                        {!isMerged && (
                          <Volume2 className="h-3 w-3 text-[#9AA0A6]" />
                        )}
                      </div>
                      <div className="mt-1 text-xs font-semibold text-[#202124]">
                        {tone.traditionalName}
                      </div>
                      <div className="font-serif-editorial mt-0.5 text-[15px] font-semibold text-[#3C4043]">
                        {tone.exampleChar.split(" / ")[0]}
                      </div>
                      <div className="font-mono-num mt-1.5 text-[11px] text-[#5F6368]">
                        {isMerged ? (
                          <span>空位 / 合流</span>
                        ) : (
                          <span>
                            {tone.citation}
                            <span className="text-[#C83E2B]">
                              {" "}
                              → {tone.sandhi}
                            </span>
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <p className="mt-4 rounded-xl bg-[#FAF9F7] px-3.5 py-2.5 text-xs leading-relaxed text-[#5F6368]">
                <strong className="font-medium text-[#202124]">
                  变调规律：
                </strong>
                {system.sandhiSummary}
              </p>
            </div>

            {/* 右：赵元任五度标调 SVG 图谱与双轨试听 */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#DADCE0] bg-white p-5 sm:p-6 lg:col-span-6">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num rounded bg-[#EAF2FA] px-2 py-0.5 text-xs font-semibold text-[#134978]">
                        第 {activeTone.num} 调 · {activeTone.traditionalName}
                      </span>
                      <span className="font-mono-num text-xs text-[#70757A]">
                        调号：{activeTone.diacriticDesc}
                      </span>
                    </div>
                    <h3 className="mt-2 font-serif-editorial text-xl font-semibold text-[#202124]">
                      例字：<span translate="no">{activeTone.exampleChar}</span>{" "}
                      <span className="font-mono-num text-sm font-normal text-[#5F6368]">
                        {activeTone.exampleTailo}
                      </span>
                    </h3>
                  </div>

                  <div className="inline-flex rounded-full border border-[#E8EAED] bg-[#F8F9FA] p-0.5 text-[11px]">
                    {(
                      [
                        { id: "both", label: "双轨对比" },
                        { id: "citation", label: "仅本调" },
                        { id: "sandhi", label: "仅变调" },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setDisplayMode(m.id)}
                        className={`rounded-full px-2.5 py-1 font-medium transition-colors ${
                          displayMode === m.id
                            ? "bg-white text-[#202124] shadow-2xs"
                            : "text-[#5F6368]"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 五度标调坐标系 */}
                <div className="mt-4 rounded-xl border border-[#E8EAED] bg-[#FCFCFD] p-3">
                  {activeTone.citation ? (
                    <svg
                      viewBox="0 0 300 192"
                      className="h-44 w-full"
                      role="img"
                      aria-label={`${system.name}第${activeTone.num}调五度标调曲线图`}
                    >
                      {[5, 4, 3, 2, 1].map((lvl) => {
                        const y = 166 - ((lvl - 1) / 4) * 136;
                        const label =
                          lvl === 5
                            ? "5 高"
                            : lvl === 3
                              ? "3 中"
                              : lvl === 1
                                ? "1 低"
                                : `${lvl}`;
                        return (
                          <g key={lvl}>
                            <line
                              x1={40}
                              y1={y}
                              x2={272}
                              y2={y}
                              stroke={lvl === 3 ? "#DADCE0" : "#ECEEF1"}
                              strokeWidth={1}
                              strokeDasharray={lvl % 2 === 0 ? "3 3" : undefined}
                            />
                            <text
                              x={32}
                              y={y + 4}
                              textAnchor="end"
                              fill="#70757A"
                              fontSize="10"
                              fontFamily="JetBrains Mono, monospace"
                            >
                              {label}
                            </text>
                          </g>
                        );
                      })}

                      {/* 时间标尺 */}
                      <text x={44} y={185} fill="#80868B" fontSize="9.5">
                        起音 0ms
                      </text>
                      <text
                        x={activeTone.isChecked ? 156 : 256}
                        y={185}
                        textAnchor="middle"
                        fill="#80868B"
                        fontSize="9.5"
                      >
                        {activeTone.isChecked
                          ? "促音收尾 ~180ms（入声）"
                          : "舒音收尾 ~460ms"}
                      </text>

                      {/* 变调虚线 */}
                      {(displayMode === "both" || displayMode === "sandhi") &&
                        sandhiPts.length > 0 && (
                          <>
                            <path
                              d={ptsToPath(sandhiPts)}
                              fill="none"
                              stroke="#C83E2B"
                              strokeWidth={3.2}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeDasharray="6 5"
                              opacity={playingTrack === "citation" ? 0.35 : 0.95}
                            />
                            <text
                              x={sandhiPts[sandhiPts.length - 1].x + 8}
                              y={sandhiPts[sandhiPts.length - 1].y + 4}
                              fill="#C83E2B"
                              fontSize="10.5"
                              fontWeight="600"
                              fontFamily="JetBrains Mono, monospace"
                            >
                              变 {activeTone.sandhi}
                            </text>
                          </>
                        )}

                      {/* 本调实线 */}
                      {(displayMode === "both" || displayMode === "citation") &&
                        citationPts.length > 0 && (
                          <>
                            <path
                              d={ptsToPath(citationPts)}
                              fill="none"
                              stroke="#1A5F9C"
                              strokeWidth={3.8}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              opacity={playingTrack === "sandhi" ? 0.35 : 1}
                            />
                            <text
                              x={citationPts[0].x}
                              y={Math.max(16, citationPts[0].y - 10)}
                              fill="#1A5F9C"
                              fontSize="10.5"
                              fontWeight="600"
                              fontFamily="JetBrains Mono, monospace"
                            >
                              本 {activeTone.citation}
                            </text>
                          </>
                        )}

                      {/* 实时追踪光点 */}
                      {tracerDot && (
                        <g>
                          <circle
                            cx={tracerDot.x}
                            cy={tracerDot.y}
                            r={10}
                            fill={
                              playingTrack === "citation"
                                ? "rgba(26, 95, 156, 0.22)"
                                : "rgba(200, 62, 43, 0.22)"
                            }
                          />
                          <circle
                            cx={tracerDot.x}
                            cy={tracerDot.y}
                            r={5}
                            fill={
                              playingTrack === "citation" ? "#1A5F9C" : "#C83E2B"
                            }
                            stroke="#FFFFFF"
                            strokeWidth={1.8}
                          />
                        </g>
                      )}
                    </svg>
                  ) : (
                    <div className="flex h-44 flex-col items-center justify-center px-6 text-center">
                      <span className="font-mono-num text-xs font-semibold text-[#8F6100]">
                        历史调类合流说明
                      </span>
                      <p className="mt-2 text-sm leading-relaxed text-[#5F6368]">
                        {activeTone.mergedNote}
                      </p>
                    </div>
                  )}
                </div>

                {activeTone.sandhiGlottal && (
                  <p className="mt-3 text-xs leading-relaxed text-[#155C3E]">
                    入声尾音分化：{activeTone.sandhiGlottal}
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#E8EAED] pt-4">
                <button
                  type="button"
                  disabled={!activeTone.citation}
                  onClick={() => triggerTonePlay(activeTone, "citation")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1A5F9C] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#134978] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Play className="h-3 w-3 fill-current" />
                  <span>听本调 ({activeTone.citation ?? "—"})</span>
                </button>
                <button
                  type="button"
                  disabled={!activeTone.sandhi}
                  onClick={() => triggerTonePlay(activeTone, "sandhi")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#C83E2B] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#A63121] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Play className="h-3 w-3 fill-current" />
                  <span>听变调 ({activeTone.sandhi ?? "—"})</span>
                </button>
                <button
                  type="button"
                  disabled={!activeTone.citation || !activeTone.sandhi}
                  onClick={handlePlayComparePair}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#DADCE0] bg-white px-3.5 py-2 text-xs font-medium text-[#202124] transition-colors hover:bg-[#F8F9FA] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <AudioWaveform className="h-3.5 w-3.5 text-[#5F6368]" />
                  <span>连听对比</span>
                </button>
              </div>
            </div>
          </div>
        </EditorialReveal>

        {/* 下半部：三大音韵与 AI 研究专题 + 古籍声学摄影 */}
        <div className="mt-14 grid grid-cols-1 items-start gap-8 border-t border-[#DADCE0] pt-14 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <EditorialReveal delay={0.08}>
              <div className="overflow-hidden rounded-2xl border border-[#DADCE0] bg-white">
                <ParallaxFrame
                  src="./images/phonology-archive.jpg"
                  alt="传统朱墨套印线装韵书旁置精密哑光音叉与三棱镜折射四色光谱的极简摄影"
                  className="aspect-[4/3] w-full"
                />
                <div className="border-t border-[#E8EAED] p-5">
                  <div className="flex items-center justify-between text-xs text-[#5F6368]">
                    <span className="font-medium text-[#202124]">
                      从朱墨套印韵书到神经声学单元
                    </span>
                    <span className="font-mono-num text-[11px]">1800 → 2024</span>
                  </div>
                  <p className="mt-2 text-[13px] leading-relaxed text-[#5F6368]">
                    清代学者以红黑刻版区分文白异读、用“三推成字法”开启切音先声；两百年后，现代实验语音学与自监督
                    AI 语音模型延续了同一份记录乡音的精密精神。
                  </p>
                </div>
              </div>
            </EditorialReveal>
          </div>

          <div className="lg:col-span-7">
            <div
              role="tablist"
              aria-label="前沿音韵与技术专题"
              className="flex flex-wrap gap-2 border-b border-[#DADCE0] pb-4"
            >
              {(
                [
                  { id: "initials", label: "十五音声母总表", icon: BookMarked, color: "#C83E2B" },
                  { id: "wenbai", label: "文白异读与古音层", icon: AudioWaveform, color: "#1F7A54" },
                  { id: "meta-ai", label: "Meta AI 口语翻译研究", icon: Cpu, color: "#1A5F9C" },
                ] as const
              ).map((tab) => {
                const active = researchTab === tab.id;
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setResearchTab(tab.id)}
                    className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13.5px] font-medium transition-all ${
                      active
                        ? "bg-[#202124] text-white shadow-xs"
                        : "border border-[#DADCE0] bg-white text-[#5F6368] hover:border-[#202124]/30 hover:text-[#202124]"
                    }`}
                  >
                    <Icon
                      className="h-3.5 w-3.5"
                      style={{ color: active ? "#FFFFFF" : tab.color }}
                    />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              {researchTab === "initials" && (
                <motion.div
                  key="initials"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.26, ease: OPTICAL_EASE }}
                  className="pt-6"
                >
                  <h3 className="font-serif-editorial text-xl font-semibold text-[#202124]">
                    传统“十五音”声母歌诀对照（柳边求气地 · 普他争入时 · 英文语出喜）
                  </h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-[#5F6368]">
                    因“柳 [l]、文 [b]、语 [g]”三组浊声母在遇到鼻化韵母时会自动变为鼻音
                    [n]、[m]、[ŋ]，故 15 个韵书代表字实际涵盖{" "}
                    <strong className="font-medium text-[#202124]">18 个口语音素</strong>。
                  </p>
                  <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {FIFTEEN_INITIALS.map((row) => (
                      <div
                        key={row.char}
                        className="rounded-xl border border-[#E8EAED] bg-white p-2.5 text-center"
                      >
                        <div className="font-serif-editorial text-lg font-semibold text-[#202124]">
                          <span translate="no">{row.char}</span>
                        </div>
                        <div className="font-mono-num text-[11px] font-semibold text-[#C83E2B]">
                          [{row.ipa}]
                        </div>
                        <div className="font-mono-num mt-0.5 text-[10px] text-[#5F6368]">
                          TL {row.tailo} · POJ {row.poj}
                        </div>
                        {row.nasalAlt && (
                          <div className="mt-1 rounded bg-[#FDF5E2] px-1 py-0.5 text-[9.5px] text-[#8F6100]">
                            {row.nasalAlt}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {researchTab === "wenbai" && (
                <motion.div
                  key="wenbai"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.26, ease: OPTICAL_EASE }}
                  className="pt-6"
                >
                  <h3 className="font-serif-editorial text-xl font-semibold text-[#202124]">
                    “红文黑白”：双层历史音韵的活态叠加
                  </h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-[#5F6368]">
                    同一个汉字在日常口语（白读）与诗文成语（文读）中常截然不同，清晰刻印着汉魏晋南迁底层与唐代中原读书音的叠合历史。
                  </p>
                  <div className="mt-4 overflow-x-auto rounded-xl border border-[#DADCE0] bg-white">
                    <table className="w-full min-w-[480px] text-left text-xs">
                      <thead className="border-b border-[#E8EAED] bg-[#FAF9F7] text-[#5F6368]">
                        <tr>
                          <th className="px-3.5 py-2.5 font-medium">汉字</th>
                          <th className="px-3.5 py-2.5 font-medium">白读音（墨字·口语）</th>
                          <th className="px-3.5 py-2.5 font-medium">文读音（朱字·书面）</th>
                          <th className="px-3.5 py-2.5 font-medium">历史音韵解析</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E8EAED]">
                        {WENBAI_PAIRS.map((item) => (
                          <tr key={item.char} className="hover:bg-[#FCFCFD]">
                            <td className="font-serif-editorial px-3.5 py-2.5 text-base font-semibold text-[#202124]">
                              <span translate="no">{item.char}</span>
                            </td>
                            <td className="px-3.5 py-2.5 font-medium text-[#202124]">
                              {item.colloquial}
                            </td>
                            <td className="px-3.5 py-2.5 font-medium text-[#C83E2B]">
                              {item.literary}
                            </td>
                            <td className="px-3.5 py-2.5 text-[#5F6368]">
                              {item.stratum}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </motion.div>
              )}

              {researchTab === "meta-ai" && (
                <motion.div
                  key="meta-ai"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.26, ease: OPTICAL_EASE }}
                  className="pt-6"
                >
                  <p className="text-xs font-semibold tracking-wide text-[#1A5F9C]">
                    ACL 2023 · Universal Speech Translator (UST)
                  </p>
                  <h3 className="mt-1.5 font-serif-editorial text-2xl font-semibold text-[#202124]">
                    全球首个面向口语闽南语的端到端 AI 语音翻译系统
                  </h3>
                  <p className="mt-3 text-[14.5px] leading-[1.82] text-[#5F6368]">
                    2022 年 10 月，Meta AI（由台湾籍工程师陈鹏仁与研究科学家范蕙蕙等参与领导）开源了绕过传统书写文本限制的英语↔闽南语语音直译系统，旨在为全球约 40% 以口传为主的语言开辟保护新路径。
                  </p>
                  <ul className="mt-5 space-y-2.5 text-[14px] text-[#202124]">
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1A5F9C]" />
                      <span>
                        <strong>S2UT 语音转离散声学单元：</strong>借助自监督 HuBERT 模型将闽南语音频编码为离散整数单元，直接预测并重构波形，规避无统一日常书写瓶颈。
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1A5F9C]" />
                      <span>
                        <strong>UnitY 双通道普通话桥梁：</strong>先以高资源亲属语言普通话文本作辅助解码支架，再生成目标闽南语声学单元，并采用臺羅音节自动评测 ASR-BLEU。
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1A5F9C]" />
                      <span>
                        <strong>开源基准 TAT-S2ST：</strong>依托 <em>Taiwanese Across Taiwan</em> 语料库与改良 LASER 语音挖掘管线，累计挖掘约 8,100 小时闽→英弱对齐语音并开源评测集。
                      </span>
                    </li>
                  </ul>

                  <div className="mt-6 grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-[#E8EAED] bg-white p-3.5">
                      <div className="text-[11px] text-[#5F6368]">自动化挖掘语音</div>
                      <div className="font-mono-num mt-1 text-lg font-semibold text-[#202124]">
                        ~8.1k 小时
                      </div>
                      <div className="text-[10.5px] text-[#70757A]">闽→英跨语种对齐</div>
                    </div>
                    <div className="rounded-xl border border-[#E8EAED] bg-white p-3.5">
                      <div className="text-[11px] text-[#5F6368]">人工听感自然度</div>
                      <div className="font-mono-num mt-1 text-lg font-semibold text-[#202124]">
                        3.5–3.7 MOS
                      </div>
                      <div className="text-[10.5px] text-[#70757A]">满分 5 分制评估</div>
                    </div>
                    <div className="rounded-xl border border-[#E8EAED] bg-white p-3.5">
                      <div className="text-[11px] text-[#5F6368]">主要技术瓶颈</div>
                      <div className="font-mono-num mt-1 text-lg font-semibold text-[#202124]">
                        连读变调
                      </div>
                      <div className="text-[10.5px] text-[#70757A]">与多地域口音覆盖</div>
                    </div>
                  </div>

                  <div className="mt-5">
                    <a
                      href="https://ai.meta.com/blog/ai-translation-hokkien/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A5F9C] underline-offset-4 hover:underline"
                    >
                      <span>阅读 Meta AI 官方英文研究博客</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
};
