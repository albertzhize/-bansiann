import {useState} from "react";
import {Clock, Loader2, Square, Volume2} from "lucide-react";
import type {SpeakStatus, SpeechEnginePreference} from "../utils/moeDictService";
import {getMasterVolumeBoost, setMasterVolumeBoost, VOLUME_BOOST_PRESETS} from "../utils/toneAudio";

export function useSpeechSettings() {
  const [enginePref, setEnginePref] = useState<SpeechEnginePreference>("suisiann");
  const [speechRate, setSpeechRate] = useState(0.96);
  const [volumeBoost, setVolumeBoost] = useState(getMasterVolumeBoost);
  return {enginePref, setEnginePref, speechRate, setSpeechRate, volumeBoost, setVolumeBoost};
}
export type SpeechSettings = ReturnType<typeof useSpeechSettings>;

type Props = {
  settings: SpeechSettings;
  status?: SpeakStatus;
  count: number;
  toggle: () => void;
  stop: () => void;
  disabled?: boolean;
  en?: boolean;
};

export function SpeechControls({settings, status, count, toggle, stop, disabled, en}: Props) {
  const {enginePref, setEnginePref, speechRate, setSpeechRate, volumeBoost, setVolumeBoost} = settings;
  const busy = status && ["loading", "waiting", "playing"].includes(status.state);
  const t = (english: string, chinese: string) => en ? english : chinese;
  const selectClass = "rounded-full border border-[#DADCE0] bg-white px-2.5 py-2 text-xs font-medium text-[#3C4043] focus:border-[#1A5F9C] focus:outline-none";
  return <>
    <button type="button" onClick={toggle} disabled={!busy && disabled}
      className={`speech-main inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition-all sm:text-[13px] ${
        busy ? "bg-[#202124] hover:bg-[#3C4043]" : "bg-[#1A5F9C] hover:bg-[#134978] active:scale-[0.99]"
      }`} data-busy={!!busy}>
      {status?.state === "loading" ? <>
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        <span>{t("Preparing (stop)", "合成中（停止）")}</span>
      </> : status?.state === "waiting" ? <>
        <Clock className="h-3.5 w-3.5" />
        <span>{t("Resuming in", "续播倒计时")} {status.countdownSec ?? ""}s</span>
      </> : status?.state === "playing" ? <>
        <Square className="h-3 w-3 fill-current" />
        <span>{t("Stop", "停止")} ({status.activeSegmentIndex+1}/{status.totalSegments})</span>
      </> : <>
        <Volume2 className="h-4 w-4" />
        <span>{count > 1 ? t(`Read all (${count} parts)`, `连贯朗读全文（${count} 段）`) : t("Listen in Hokkien", "朗读闽南话")}</span>
      </>}
    </button>
    <select value={enginePref} className={selectClass}
      onChange={e=>{stop(); setEnginePref(e.target.value as SpeechEnginePreference)}}
      aria-label={t("Hokkien voice", "选择纯闽南朗读语音引擎")}>
      <option value="suisiann">{t("SuiSiann · continuous speech", "台灣媠聲 AI（连贯整段推荐）")}</option>
      <option value="moe-words">{t("MOE dictionary · word recordings", "教育部辞典真人（R2 正音逐词）")}</option>
      <option value="tone">{t("Offline pitch demo · no speech", "离线五度声调旋律（非人声）")}</option>
    </select>
    <select value={speechRate} className={selectClass} onChange={e=>setSpeechRate(Number(e.target.value))}
      aria-label={t("Playback speed", "选择朗读语速")}>
      <option value={0.82}>{t("Slow 0.82×", "慢速 0.82×")}</option>
      <option value={0.96}>{t("Normal speed", "自然语速")}</option>
      <option value={1.1}>{t("Fast 1.10×", "稍快 1.10×")}</option>
    </select>
    <select value={volumeBoost} className={selectClass}
      onChange={e=>setVolumeBoost(setMasterVolumeBoost(Number(e.target.value)))}
      aria-label={t("Volume boost", "选择朗读音量增益")}
      title={t("Adjust playback volume immediately", "经 Web Audio 防破音限幅放大，调节立即生效")}>
      {VOLUME_BOOST_PRESETS.map((preset,i)=><option key={preset.value} value={preset.value}>
        {en ? ["Standard volume","Boosted","Loud","Extra loud"][i] : preset.label}
      </option>)}
    </select>
  </>;
}
