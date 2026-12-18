import {accentName} from "../accents";
import {useCallback, useEffect, useRef, useState} from "react";
import type {DialectAccentId} from "../data/minnanData";
import type {Choice, Part} from "../natural";
import {lookupAtlasCharSync, lookupCompoundHeadword} from "../utils/hanziCorpus";
import {tailoPhraseToContours} from "../utils/minnanTranslator";
import {buildParagraphSegments, speakParagraphSegments, stopAllMinnanSpeech, type SpeakStatus, type ParagraphSegment} from "../utils/moeDictService";
import {getSharedAudioContext} from "../utils/toneAudio";
import {SpeechControls, type SpeechSettings} from "./SpeechControls";

export type VoiceOptions = {accentId: DialectAccentId; settings: SpeechSettings};

function recording(han: string, tl: string) {
  const normalize = (s: string) => s.normalize("NFC").toLowerCase().replace(/\s+/g, "-");
  const word = lookupCompoundHeadword(han);
  if (word?.moeId && normalize(word.tailo) === normalize(tl)) return word.moeId;
  const char = han.length === 1 ? lookupAtlasCharSync(han) : undefined;
  if (char?.moeId && normalize(char.primaryTailo) === normalize(tl)) return char.moeId;
}

// Read the selected pronunciation directly, including edits and alternate translations.
function segmentsFor(parts: Part[], choices: Choice[], accentId: DialectAccentId) {
  return buildParagraphSegments(choices.map(({han,tl}, i) => {
    const isPunct = parts[i].pos === "标点";
    const next = parts[i+1]?.pos === "标点" ? choices[i+1].han : "";
    return {
      tokenIndex: i, hanzi: han, tailo: isPunct ? "" : tl, isPunct,
      pauseAfter: /[。！？；.!?;\n]/.test(next) ? "period" : /[，、：,:]/.test(next) ? "comma" : "word",
      moeId: !isPunct && tl ? recording(han, tl) : undefined,
      toneContours: isPunct ? [] : tailoPhraseToContours(tl, accentId),
    };
  }));
}

type Playback = {id: string; status?: SpeakStatus; failed?: boolean};

export function useNaturalSpeech({accentId, settings}: VoiceOptions, text: string, style: string, compare: boolean) {
  const [playback, setPlayback] = useState<Playback>();
  const generation = useRef(0);
  const cancel = useCallback(() => {
    generation.current++;
    stopAllMinnanSpeech();
  }, []);
  const hush = useCallback(() => {cancel(); setPlayback(undefined)}, [cancel]);
  useEffect(() => {hush(); return cancel}, [hush, cancel, text, style, compare, accentId]);

  async function toggle(id: string, segments: ParagraphSegment[], pitchOnly = false) {
    hush();
    if (playback?.id === id && playback.status) return;
    const token = generation.current;
    getSharedAudioContext();
    let failed = false;
    try {
      await speakParagraphSegments({
        segments, accentId, engine: pitchOnly ? "tone" : settings.enginePref, rate: settings.speechRate,
        onStatus: status => {
          if (generation.current === token && status.state !== "idle" && status.state !== "error")
            setPlayback({id, status});
        },
        onSegmentState: (_, state) => {if (state === "error") failed = true},
        onHighlightToken: () => {},
      });
    } catch {
      failed = true;
    }
    if (generation.current === token) setPlayback(failed ? {id, failed} : undefined);
  }
  return {hush, toggle, playback, settings, accentId};
}

export function NaturalSpeech({reader, id, parts, choices, en}: {
  reader: ReturnType<typeof useNaturalSpeech>; id: string; parts: Part[]; choices: Choice[]; en: boolean;
}) {
  const {playback, settings, accentId, hush} = reader;
  const current = playback?.id === id ? playback : undefined;
  const segments = segmentsFor(parts, choices, accentId);
  const missing = parts.some(p=>p.missing);
  return <>
    {accentId!=="amoy"&&<div className="nat-tools nat-pitch">
      <button type="button" disabled={missing||!segments.length} onClick={()=>void reader.toggle(id,segments,true)}>
        {current?.status?(en?"Stop":"停止"):(en?"Play pitch · ":"听声调 · ")+accentName(accentId,en)}
      </button>
      <small>{en?"Unmatched words keep the common reading. Online voices use Taiwan references.":"未匹配的词保留通行音。在线人声为台湾参考音。"}</small>
    </div>}
    <div className="nat-speech">
      <SpeechControls settings={settings} count={segments.length} en={en}
        disabled={missing || !segments.length} status={current?.status}
        stop={hush} toggle={()=>void reader.toggle(id, segments)} />
    </div>
    {current?.failed && <small role="status">{en
      ? "Some audio was unavailable. Try a different voice or the offline pitch demo."
      : "部分语音未能播放，请切换语音引擎或试用离线声调演示。"}</small>}
  </>;
}
