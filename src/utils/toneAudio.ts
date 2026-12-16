/**
 * 闽南话五度标调连读韵律共振峰合成引擎（纯 Web Audio API）
 * - 精准呈现赵元任五度制调值曲线（44 / 53 / 24 / 21 / 22 / 32 / 4 / 13 / 121）
 * - 支持意群内紧密连读（coarticulation）、自然语调渐降（declination）与标点停顿呼吸感
 * - 纯声调旋律演示，绝不调用任何普通话／国语浏览器语音
 */

export type VoiceRegister = "alto" | "baritone";

const VOLUME_STORAGE_KEY = "bansiann_volume_boost_v1";

export const VOLUME_BOOST_PRESETS = [
  { value: 1.0, label: "音量 标准" },
  { value: 1.8, label: "音量 放大" },
  { value: 2.6, label: "音量 洪亮" },
  { value: 3.8, label: "音量 超大" },
] as const;

function loadSavedVolumeBoost(): number {
  if (typeof window === "undefined") return 2.6;
  try {
    const raw = window.localStorage.getItem(VOLUME_STORAGE_KEY);
    const num = raw ? Number(raw) : NaN;
    if (Number.isFinite(num) && num >= 0.5 && num <= 4.5) return num;
  } catch {
    // 忽略隐私模式读取异常
  }
  return 2.6;
}

let sharedCtx: AudioContext | null = null;
let masterBusCtx: AudioContext | null = null;
let masterInputNode: AudioNode | null = null;
let masterGainNode: GainNode | null = null;
let currentVolumeBoost = loadSavedVolumeBoost();
let activeCancelToken = 0;

export function getMasterVolumeBoost(): number {
  return currentVolumeBoost;
}

export function setMasterVolumeBoost(nextGain: number): number {
  const clamped = Math.max(0.5, Math.min(4.5, Number(nextGain) || 2.6));
  currentVolumeBoost = clamped;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(VOLUME_STORAGE_KEY, String(clamped));
    } catch {
      // 忽略存储限制
    }
  }
  if (masterGainNode && masterBusCtx) {
    try {
      masterGainNode.gain.setTargetAtTime(clamped, masterBusCtx.currentTime, 0.02);
    } catch {
      masterGainNode.gain.value = clamped;
    }
  }
  return clamped;
}

export function getSharedAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtor) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtor();
  }
  if (sharedCtx.state === "suspended") {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

/**
 * 统一音频响度增强母线：
 * 人声清晰度激励 (+3.5 dB @ 2.5kHz) → 可调主增益 (默认 2.6×) → 广播级防破音限幅压缩器 → 补偿输出
 */
export function getMasterAudioInput(ctx: AudioContext): AudioNode {
  if (masterInputNode && masterBusCtx === ctx) {
    return masterInputNode;
  }

  const presenceEq = ctx.createBiquadFilter();
  presenceEq.type = "peaking";
  presenceEq.frequency.value = 2500;
  presenceEq.Q.value = 0.85;
  presenceEq.gain.value = 3.5;

  const gain = ctx.createGain();
  gain.gain.value = currentVolumeBoost;

  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -12;
  limiter.knee.value = 10;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.0025;
  limiter.release.value = 0.13;

  const makeup = ctx.createGain();
  makeup.gain.value = 1.24;

  presenceEq.connect(gain).connect(limiter).connect(makeup).connect(ctx.destination);

  masterBusCtx = ctx;
  masterInputNode = presenceEq;
  masterGainNode = gain;
  return presenceEq;
}

/** 将赵元任五度标调数字（1–5）映射至自然人声音域基频（Hz） */
export function chaoLevelToHz(
  level: number,
  register: VoiceRegister,
  declinationFactor = 1
): number {
  const clamped = Math.max(1, Math.min(5, level));
  const minHz = register === "alto" ? 198 : 130; // ~G3 / C3
  const maxHz = register === "alto" ? 326 : 214; // ~E4 / A3
  const ratio = (clamped - 1) / 4;
  return minHz * Math.pow(maxHz / minHz, ratio) * declinationFactor;
}

/** 解析调值字符串（例如 "44", "53", "121", "4", "32"） */
export function parseContour(contour: string): number[] {
  const digits = contour.replace(/[^1-5]/g, "").split("").map(Number);
  if (digits.length === 0) return [3, 3];
  if (digits.length === 1) return [digits[0], digits[0]];
  return digits;
}

function scheduleVowelTone(
  ctx: AudioContext,
  contourDigits: number[],
  startTime: number,
  duration: number,
  isChecked: boolean,
  register: VoiceRegister,
  vowelIndex = 0,
  options: {
    declination?: number;
    prevEndHz?: number | null;
    linkedFromPrev?: boolean;
    linkedToNext?: boolean;
    isPhraseFinal?: boolean;
  } = {}
) {
  const {
    declination = 1,
    prevEndHz = null,
    linkedFromPrev = false,
    linkedToNext = false,
    isPhraseFinal = false,
  } = options;

  // 柔和自然元音共振峰色泽交替，减少机械重复听感
  const formants = [
    { f1: 680, f2: 1160 }, // /a/
    { f1: 500, f2: 940 },  // /o/
    { f1: 520, f2: 1620 }, // /e/
    { f1: 410, f2: 1020 }, // /u/
    { f1: 360, f2: 1920 }, // /i/
  ];
  const { f1, f2 } = formants[vowelIndex % formants.length];
  const shift = register === "alto" ? 1.1 : 0.93;

  const oscPrimary = ctx.createOscillator();
  const oscSubtle = ctx.createOscillator();
  oscPrimary.type = "triangle";
  oscSubtle.type = "sawtooth";

  // 细微自然颤音（仅在较长舒声音节中显现）
  let lfo: OscillatorNode | null = null;
  if (!isChecked && duration >= 0.28) {
    lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(5.1, startTime);
    lfoGain.gain.setValueAtTime(register === "alto" ? 1.4 : 0.9, startTime);
    lfo.connect(lfoGain);
    lfoGain.connect(oscPrimary.frequency);
    lfoGain.connect(oscSubtle.frequency);
  }

  const mixPrimary = ctx.createGain();
  const mixSubtle = ctx.createGain();
  mixPrimary.gain.value = 0.92;
  mixSubtle.gain.value = 0.28;

  const filterF1 = ctx.createBiquadFilter();
  filterF1.type = "bandpass";
  filterF1.frequency.setValueAtTime(f1 * shift, startTime);
  filterF1.Q.value = 2.15;

  const filterF2 = ctx.createBiquadFilter();
  filterF2.type = "bandpass";
  filterF2.frequency.setValueAtTime(f2 * shift, startTime);
  filterF2.Q.value = 3.2;

  const warmthLowpass = ctx.createBiquadFilter();
  warmthLowpass.type = "lowpass";
  warmthLowpass.frequency.setValueAtTime(register === "alto" ? 2350 : 1800, startTime);

  const envelope = ctx.createGain();
  const attack = isChecked ? 0.014 : linkedFromPrev ? 0.022 : 0.032;
  const release = isChecked
    ? 0.032
    : linkedToNext
      ? 0.042
      : isPhraseFinal
        ? 0.095
        : 0.062;
  const sustainPeak = isChecked ? 0.78 : isPhraseFinal ? 0.72 : 0.66;

  envelope.gain.setValueAtTime(0.0001, startTime);
  envelope.gain.linearRampToValueAtTime(sustainPeak, startTime + attack);
  envelope.gain.setValueAtTime(
    sustainPeak * (isChecked ? 0.92 : linkedToNext ? 0.86 : 0.82),
    Math.max(startTime + attack + 0.01, startTime + duration - release)
  );
  envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  const targetStartHz = chaoLevelToHz(contourDigits[0], register, declination);
  if (linkedFromPrev && prevEndHz && !isChecked) {
    // 从前一个音节尾音平滑滑入，消除僵硬断阶
    const bridgeHz = prevEndHz * 0.42 + targetStartHz * 0.58;
    oscPrimary.frequency.setValueAtTime(bridgeHz, startTime);
    oscSubtle.frequency.setValueAtTime(bridgeHz, startTime);
    oscPrimary.frequency.exponentialRampToValueAtTime(
      targetStartHz,
      startTime + Math.min(0.045, duration * 0.18)
    );
    oscSubtle.frequency.exponentialRampToValueAtTime(
      targetStartHz,
      startTime + Math.min(0.045, duration * 0.18)
    );
  } else {
    oscPrimary.frequency.setValueAtTime(targetStartHz, startTime);
    oscSubtle.frequency.setValueAtTime(targetStartHz, startTime);
  }

  let endHz = targetStartHz;
  const segmentCount = contourDigits.length - 1;
  for (let i = 1; i <= segmentCount; i++) {
    const t = startTime + (duration * 0.88 * i) / segmentCount;
    const hz = chaoLevelToHz(
      contourDigits[i],
      register,
      isPhraseFinal && i === segmentCount ? declination * 0.97 : declination
    );
    oscPrimary.frequency.exponentialRampToValueAtTime(hz, t);
    oscSubtle.frequency.exponentialRampToValueAtTime(hz, t);
    endHz = hz;
  }

  const sourceBus = ctx.createGain();
  oscPrimary.connect(mixPrimary).connect(sourceBus);
  oscSubtle.connect(mixSubtle).connect(sourceBus);

  const f1Gain = ctx.createGain();
  const f2Gain = ctx.createGain();
  const bodyGain = ctx.createGain();
  f1Gain.gain.value = 2.05;
  f2Gain.gain.value = 0.92;
  bodyGain.gain.value = 0.88;

  sourceBus.connect(filterF1).connect(f1Gain).connect(warmthLowpass);
  sourceBus.connect(filterF2).connect(f2Gain).connect(warmthLowpass);
  sourceBus.connect(bodyGain).connect(warmthLowpass);

  warmthLowpass.connect(envelope).connect(getMasterAudioInput(ctx));

  oscPrimary.start(startTime);
  oscSubtle.start(startTime);
  lfo?.start(startTime);
  oscPrimary.stop(startTime + duration + 0.025);
  oscSubtle.stop(startTime + duration + 0.025);
  lfo?.stop(startTime + duration + 0.025);

  return endHz;
}

export function stopTonePlayback(): void {
  activeCancelToken += 1;
}

/** 播放单个声调轮廓，并通过回调报告 0~1 的实时扫频进度用于 SVG 轨迹动效 */
export function playSingleTone(
  contour: string,
  options: {
    isChecked?: boolean;
    register?: VoiceRegister;
    onProgress?: (progress: number) => void;
    onComplete?: () => void;
  } = {}
): () => void {
  const ctx = getSharedAudioContext();
  if (!ctx) {
    options.onComplete?.();
    return () => {};
  }

  const token = ++activeCancelToken;
  const isChecked = Boolean(options.isChecked);
  const register = options.register ?? "alto";
  const digits = parseContour(contour);
  const duration = isChecked ? 0.2 : 0.46;
  const now = ctx.currentTime + 0.02;

  scheduleVowelTone(ctx, digits, now, duration, isChecked, register, 0, {
    isPhraseFinal: true,
  });

  const startMs = performance.now() + 20;
  const durationMs = duration * 1000;
  let rafId = 0;

  const tick = (t: number) => {
    if (token !== activeCancelToken) return;
    const progress = Math.max(0, Math.min(1, (t - startMs) / durationMs));
    options.onProgress?.(progress);
    if (progress < 1) {
      rafId = requestAnimationFrame(tick);
    } else {
      options.onComplete?.();
    }
  };
  rafId = requestAnimationFrame(tick);

  return () => {
    if (token === activeCancelToken) activeCancelToken += 1;
    cancelAnimationFrame(rafId);
  };
}

export interface SequenceSyllable {
  contour: string;
  isChecked?: boolean;
  vowelIndex?: number;
  /** 同词紧密连读（几乎无缝滑过） */
  linkedToNext?: boolean;
  /** 停顿级别：词界 / 逗号 / 句号 */
  pauseAfter?: "none" | "word" | "comma" | "period";
  /** 句尾轻微延展加重（呼应闽南语右重型变调节律） */
  isPhraseFinal?: boolean;
}

/** 依次播放连贯的词句连读声调序列，带句内渐降与意群停顿 */
export function playToneSequence(
  syllables: SequenceSyllable[],
  options: {
    register?: VoiceRegister;
    gapSec?: number;
    rate?: number;
    onStep?: (index: number) => void;
    onComplete?: () => void;
  } = {}
): () => void {
  const ctx = getSharedAudioContext();
  if (!ctx || syllables.length === 0) {
    options.onComplete?.();
    return () => {};
  }

  const token = ++activeCancelToken;
  const register = options.register ?? "alto";
  const rate = Math.max(0.65, Math.min(1.4, options.rate ?? 1));
  const defaultWordGap = (options.gapSec ?? 0.058) / rate;
  const timers: number[] = [];

  let cursor = ctx.currentTime + 0.025;
  const baseTime = ctx.currentTime;
  let prevEndHz: number | null = null;
  let prevLinked = false;
  let posInClause = 0;

  syllables.forEach((syl, idx) => {
    const isFinal = Boolean(syl.isPhraseFinal || syl.pauseAfter === "comma" || syl.pauseAfter === "period" || idx === syllables.length - 1);
    const baseDur = syl.isChecked
      ? isFinal
        ? 0.165
        : 0.135
      : isFinal
        ? 0.31
        : syl.linkedToNext
          ? 0.22
          : 0.255;
    const dur = baseDur / rate;

    // 意群自然微降（最多降约 7%），让长句听感圆润舒展
    const declination = Math.max(0.93, 1.03 - posInClause * 0.012);
    const digits = parseContour(syl.contour);

    prevEndHz = scheduleVowelTone(
      ctx,
      digits,
      cursor,
      dur,
      Boolean(syl.isChecked),
      register,
      syl.vowelIndex ?? idx,
      {
        declination,
        prevEndHz,
        linkedFromPrev: prevLinked,
        linkedToNext: Boolean(syl.linkedToNext),
        isPhraseFinal: isFinal,
      }
    );

    const delayMs = Math.max(0, (cursor - baseTime) * 1000);
    timers.push(
      window.setTimeout(() => {
        if (token === activeCancelToken) {
          options.onStep?.(idx);
        }
      }, delayMs)
    );

    let gap = defaultWordGap;
    if (syl.pauseAfter === "period") {
      gap = 0.28 / rate;
      posInClause = 0;
      prevEndHz = null;
      prevLinked = false;
    } else if (syl.pauseAfter === "comma") {
      gap = 0.16 / rate;
      posInClause = 0;
      prevEndHz = null;
      prevLinked = false;
    } else if (syl.linkedToNext || syl.pauseAfter === "none") {
      gap = (syl.isChecked ? 0.026 : 0.012) / rate;
      posInClause += 1;
      prevLinked = !syl.isChecked;
    } else {
      gap = defaultWordGap;
      posInClause += 1;
      prevLinked = false;
    }

    cursor += dur + gap;
  });

  const totalMs = Math.max(0, (cursor - baseTime) * 1000);
  timers.push(
    window.setTimeout(() => {
      if (token === activeCancelToken) {
        options.onStep?.(-1);
        options.onComplete?.();
      }
    }, totalMs)
  );

  return () => {
    if (token === activeCancelToken) activeCancelToken += 1;
    timers.forEach((id) => window.clearTimeout(id));
  };
}
