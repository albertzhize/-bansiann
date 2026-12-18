import {useAccent} from "../useAccent";
import {accentName,accentReading,regionOf,type Accent} from "../accents";
import {displayChinese,taiwan,useLanguage} from "../siteLanguage";
import {useSpeechSettings} from "./SpeechControls";
import type {VoiceOptions} from "./NaturalSpeech";
import {NaturalDesk} from "./NaturalDesk";
import {localReverse,englishPhrase} from "../natural";
import {regional,definition} from "../reference";
import "./reading.css";
import notices from "../../EXTRA-NOTICES.txt?raw";
import {translateMandarinToMinnan,tailoPhraseToContours} from "../utils/minnanTranslator";
import {translateEnglishToChinese} from "../utils/englishBridge";
import {speakMinnanShortPhrase,stopAllMinnanSpeech as stopSound} from "../utils/moeDictService";
function forward(s:string){
 const r=translateMandarinToMinnan(s,"amoy");
 return {choices:[],missing:r.unmatchedWords,han:r.outputHanzi,tl:r.outputTailo,zh:s,en:""};
}
async function listen(tl:string,han:string,accentId:Accent,done:(b:boolean)=>void){
 let melody=false;
 try{await speakMinnanShortPhrase({hanzi:han,tailo:tl,accentId,toneContours:tailoPhraseToContours(tl,accentId),onStatus:s=>{if(s.engine==="tone")melody=true}});done(melody)}catch{done(true)}
}

import {useEffect,useRef,useState} from "react";
import {readHokkien,findWord,poj,numeric} from "../reading";

const keys="á à â ǎ ā a̍ é è ê ě ē e̍ í ì î ǐ ī i̍ ó ò ô ǒ ō o̍ ú ù û ǔ ū u̍ oo o͘ nn ⁿ ng chh tsh 佇 袂 毋 欲 阮 恁 伊 啥 咧".split(" ");
const examples=["li ho","to sia","tsiah8 pa2 bue7","食 pa bue","ho"];
const regions=[["x","Xiamen","厦门"],["q","Quanzhou","泉州"],["z","Zhangzhou","漳州"],["tw","Taiwan","台湾"]] as const;
import type {ReactNode} from "react";
type Lang="nan"|"en"|"zh";
type Source=Lang|"auto";
type Native={lang:Lang;value:string;result:string;switchTo:(lang:"en"|"zh",text:string)=>void};
type Props={voice?:VoiceOptions;english?:boolean;initial?:string;native?:Native;children?:ReactNode};
function detect(s:string):Lang{
 if(!s.trim())return "zh";
 if(/[佇袂汝恁阮毋咱欲啥]|食飽|食饱|多謝|啉茶/.test(s))return "nan";
 if(/\p{Script=Han}/u.test(s))return /[a-z]/i.test(s)&&readHokkien(s).choices.length?"nan":"zh";
 return readHokkien(s).choices.length||/[a-z][1-9]|[̍ⁿ͘]/iu.test(s.normalize("NFD"))?"nan":"en";
}
function LanguageBar({source,target,english,onChange}:{source:Source;target:Lang;english:boolean;onChange:(a:Source,b:Lang,swap?:boolean)=>void}){
 const traditional=useLanguage()==="zh-TW";
 const labels=english?{auto:"Detect language",en:"English",nan:"Hokkien",zh:"Chinese (Simplified)"}:{auto:"检测语言",en:"英语",nan:"闽南话",zh:traditional?"中文（繁體）":"中文（简体）"};
 function side(left:boolean){
  const langs:Source[]=left?["auto","en","nan","zh"]:["nan","zh","en"];
  const selected=left?source:target;
  const pick=(id:Source)=>{
   if(id===selected)return;
   if(left)onChange(id,id===target?(source==="auto"?(target==="en"?"zh":"en"):source):target);
   else if(id!=="auto")onChange(id===source?target:source,id);
  };
  const quick:Source[]=selected==="zh"||selected==="en"?["zh","en"]:[selected,"zh","en"];
  const names=english?{...labels,zh:"Mandarin"}:{...labels,zh:"普通话",en:"English"};
  return <div className={left?"langs source-langs":"langs target-langs"}>
   {left&&quick.map(id=><button type="button" key={id} data-lang={id} aria-pressed={id===selected} onClick={()=>pick(id)}>
    {id==="en"&&<svg viewBox="0 0 20 20" width="13" height="13" aria-hidden="true"><circle cx="10" cy="10" r="8"/><ellipse cx="10" cy="10" rx="3.5" ry="8"/><path d="M2 10h16"/></svg>}
    {names[id]}</button>)}
   <label>{!left&&<span>{selected==="nan"?(english?"Hokkien":"闽南话畅读译文"):names[selected]}{selected==="nan"&&<span className="lang-sub">{english?" translation":"（教育部正字）"}</span>}</span>}
    <svg viewBox="0 0 20 20" width="13" height="13" aria-hidden="true"><path d="M4 7l6 6 6-6"/></svg>
    <select aria-label={left?(english?"Source language":"输入语言"):(english?"Target language":"目标语言")} value={selected} onChange={e=>pick(e.target.value as Source)}>
     {langs.map(id=><option key={id} value={id}>{labels[id]}</option>)}
    </select></label></div>
 }
 return <div className="language-bar">{side(true)}
  <button type="button" className="swap" aria-label={english?"Swap languages":"交换语言"} onClick={()=>onChange(target,source==="auto"?"zh":source,true)}>
  <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M20 7H4l4-4M4 17h16l-4 4"/></svg></button>{side(false)}
 </div>
}
export function ReadingDesk({english=false,initial="li ho",native,children,voice}:Props){
 const settings=useSpeechSettings();
 const [accentId]=useAccent();
 const t=(en:string,zh:string)=>english?en:zh;
 const [source,setSource]=useState<Source>(native?.lang??"nan");
 const [target,setTarget]=useState<Lang>(native&&native.lang!=="nan"?"nan":english?"en":"zh");
 const [input,setInput]=useState(native ? (native.value||initial) : initial);
 const [advanced,setAdvanced]=useState(false);
 const [naturalValue,publish]=useState("");
 const [pivot,setPivot]=useState("");
 const [selected,select]=useState(0);
 const [region,choose]=useState<"x"|"q"|"z"|"tw">(regionOf(accentId));
 useEffect(()=>{choose(regionOf(accentId));setAudio("")},[accentId]);
 const [translation,setTranslation]=useState("");
 const [message,report]=useState("");
 const [busy,setBusy]=useState(false);
 const [audio,setAudio]=useState("");
 const ref=useRef<HTMLTextAreaElement>(null);
 const seq=useRef(0);
 const stop=()=>{stopSound();setAudio("")};
 useEffect(()=>()=>{seq.current++;stopSound()},[]);
 function change(value:string){
  seq.current++; setInput(value);select(0);setTranslation("");report("");setPivot("");setBusy(false);stop()
 }
 const mode=source==="auto"?detect(input):source;
 const dest=target===mode?(mode==="nan"?(english?"en":"zh"):"nan"):target;
 useEffect(()=>{if(advanced&&native&&source!=="auto"&&target==="nan"&&source!=="nan") setSource(native.lang)},[native?.lang]);
 const reverse=mode==="nan";
 const chinese=mode==="en"?pivot:input;
 const basic=reverse?readHokkien(input,selected):forward(dest==="nan"?"":chinese);
 const local=reverse&&selected===0?localReverse(input):undefined;
 const words="words" in basic?basic.words:[];
 const localReadings=words.map(w=>accentReading(w,accentId));
 const tl=accentId!=="amoy"&&words.length?words.map((w,i)=>localReadings[i]?.tl||w.tl).join(" ").trim():basic.tl;
 const out={...basic,...(local?{zh:local.zh,en:local.en}:{}),tl};
 const word=reverse?out.choices[selected] as import("../reading").Entry|undefined:findWord(chinese)||findWord(out.han);
 const variant=word?.[region]||regional(out.han.replace(/[。！？.!?]/g,""))?.[region]||regional(chinese)?.[region];
 const chars=Array.from(new Set(Array.from(out.han+(!reverse?chinese:"")).filter(c=>/\p{Script=Han}/u.test(c))));
 const meaning=translation||out.en||(!reverse?findWord(chinese)?.en:"")||(chars.length===1?definition(chars[0]):"");
 async function request(){
  const current=++seq.current;
  setBusy(true);report("");
  try{
   if(reverse||mode==="zh"){
    if(new TextEncoder().encode(out.zh).length>500)throw Error();
    const r=await fetch("https://api.mymemory.translated.net/get?langpair=zh-CN%7Cen&q="+encodeURIComponent(out.zh),{signal:AbortSignal.timeout(10000)});
    const data=await r.json();
    const answer=data.responseData?.translatedText;
    if(!r.ok||Number(data.responseStatus)!==200||!answer||/MYMEMORY WARNING/i.test(answer))throw Error();
    if(current===seq.current)setTranslation(answer);
   }else{
    const result=englishPhrase(input)?{chinese:englishPhrase(input)}:await translateEnglishToChinese(input);
    if(!result.chinese)throw Error();
    if(current===seq.current)setPivot(displayChinese(result.chinese));
   }
  }catch{if(current===seq.current)report(t("Translation unavailable. Try a sample or edit the Mandarin text.","在线翻译不可用，可换用示例或修改中文。"))}
  finally{if(current===seq.current)setBusy(false)}
 }
 function insert(k:string){
  const el=ref.current;if(!el)return;
  const start=el.selectionStart;
  change((input.slice(0,start)+k+input.slice(el.selectionEnd)).slice(0,400));
  requestAnimationFrame(()=>{el.focus();el.setSelectionRange(start+k.length,start+k.length)});
 }
 function play(){
  if(audio==="…"){stop();return}
  const current=seq.current;
  setAudio("…");
  void listen(out.tl,out.han,accentId,(error:boolean)=>{
   if(current===seq.current)setAudio(error?t("Voice unavailable. Check your connection or try again later.","语音服务不可用，请检查网络或稍后重试。"):"")
  });
 }

 const language=useLanguage();
 const mandarin=reverse?out.zh:pivot;
 const answer=dest==="en"?meaning:dest==="zh"?(language==="zh-TW"?taiwan(mandarin):mandarin):out.han;
 const natural=dest==="nan"&&!reverse;
 const showNative=!!native&&advanced&&natural;
 const swapOutput=showNative?native!.result:natural?naturalValue:answer;
 function switchPair(left:Source,right:Lang,swap=false){
   const previous=showNative?native!.value:input;
   if(swap){left=dest;right=mode}
   const text=swap?(swapOutput||previous):previous;
   setAdvanced(false);change(text);
   if(left==="en"&&swap&&!showNative&&out.zh)setPivot(displayChinese(out.zh));
   setSource(left);setTarget(right);

 }
 const credits=<details className="data-notices"><summary>{t("Additional data credits & licences","补充数据来源与授权")}</summary><p translate="no">{notices}</p></details>;
 const bar=<LanguageBar source={source} target={dest} english={english} onChange={switchPair}/>;
 if(natural&&!showNative)return <>{bar}<NaturalDesk en={english} isEnglish={mode==="en"} text={input} setText={change} bridge={translateEnglishToChinese} voice={voice??{settings,accentId}} onOutput={publish} onAdvanced={native?zh=>{native.switchTo("zh",zh);setSource("zh");setAdvanced(true)}:undefined}/>{credits}</>;
 if(showNative){
  const han=native!.result.replace(/[。！？.!?]/g,"").trim();
  const lex=findWord(han),specific=lex?.[region]||regional(han)?.[region];
  return <>{bar}<button className="m-3 rounded-xl border px-4 py-2" onClick={()=>{change(native!.value);setAdvanced(false)}}>{t("← Contextual translation","← 返回自然翻译")}</button>{children}<details className="r-panel"><summary>{t("Regional readings & character meanings","四地读音及逐字释义")}</summary><div className="reader p-5"><div className="r-list">{regions.map(([id,en,zh])=><button type="button" key={id} aria-pressed={region===id} onClick={()=>choose(id)}>{t(en,zh)}</button>)}</div><p>{specific||t("No verified reading for the entire phrase. Check each character below.","暂无整句地区读音，以下仅列逐字参考。")}</p>{Array.from(new Set(Array.from(han).filter(c=>/\p{Script=Han}/u.test(c)))).map(c=><p key={c}><span translate="no">{c}</span> · {regional(c)?.[region]||"—"} · {definition(c)||"—"}</p>)}</div></details>{credits}</>
 }
 return <>{bar}<div className="reader">
  {source==="auto"&&<small className="px-5 pt-3">{t("Detected","识别为")} · {mode==="nan"?t("Hokkien","闽南话"):mode==="zh"?t("Mandarin","中文"):t("English","英语")}</small>}
  <div className="r-grid"><div>
   <label>{reverse?t("Type Hokkien with an English keyboard or Chinese characters","输入闽南话汉字、台罗或白话字，可不标调"):mode==="en"?"English":t("Mandarin","中文")}
   <textarea ref={ref} aria-label={reverse?"Hokkien":mode==="en"?"English":"Mandarin"} value={input} maxLength={400} rows={3} onChange={e=>change(e.target.value)} spellCheck={false}/></label>
   {reverse&&<><div className="r-list">{examples.map(v=><button key={v} onClick={()=>change(v)}>{v}</button>)}</div>
   <details><summary>{t("Tone marks & Hokkien keyboard","声调符号与闽南话键盘")}</summary>
    <div className="r-list">{keys.map(k=><button key={k} type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>insert(k)}>{k}</button>)}</div>
   </details>
   {out.choices.length>1&&<><p>{t("Choose the intended meaning","选择符合原意的词")}</p><div className="r-list">{out.choices.map((w,i)=><button key={i} aria-pressed={selected===i} onClick={()=>{change(input);select(i)}}><span translate="no">{w.han}</span> · {accentReading(w,accentId)?.tl||w.tl} · {english&&w.en?w.en:w.zh}</button>)}</div></>}</>}
   {mode==="en"&&<><button className="r-go" disabled={!input.trim()||busy} onClick={request}>{busy?"…":t("Translate","翻译")}</button>
    <label>{t("Mandarin bridge · editable","中文中间译文 · 可修改")}<input value={pivot} disabled={busy} onChange={e=>{stop();setPivot(e.target.value)}}/></label>
    <small>{t("Beyond local examples, English text goes to ","例句以外的英文发送给 ")}Google / MyMemory.</small></>}
   {dest==="en"&&out.zh&&!meaning&&(!reverse||!out.missing.length)&&<><button className="r-go" disabled={busy} onClick={request}>{busy?"…":t("Translate to English","译成英文")}</button><small>{t("Sends the Mandarin text to MyMemory. Limit 500 bytes.","将中文译文提交给 MyMemory，限 500 字节。")}</small></>}
   {source==="auto"&&<small>{t("Detection is approximate. Choose the source manually if needed.","检测结果仅供参考，汉字或拼音有歧义时请手选语言。")}</small>}
   <p role="status">{message}</p>
  </div>
  <div aria-live="polite" className="r-result">
    <small>{dest==="en"?"English":dest==="zh"?t("Mandarin","普通话"):t("Hokkien","闽南话")}</small>
    <strong translate="no">{answer||"—"}</strong>
    {reverse&&<p><span translate="no">{out.han}</span> {dest==="en"&&out.han!==out.zh&&<> · {t("Mandarin","普通话")} {out.zh}</>}</p>}
    {(reverse||dest==="nan")&&<>
    <dl>{[["Tâi-lô",out.tl],["Pe̍h-ōe-jī",poj(out.tl)],[t("Tone numbers","数字调"),numeric(out.tl)]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value||"—"}</dd></div>)}</dl>
    {accentId!=="amoy"&&<small>{accentName(accentId,english)} · {t("Local readings","有地区标音")} {localReadings.filter(Boolean).length}/{words.filter(w=>/\p{Script=Han}/u.test(w.han)).length} · {t("Other words keep the reference reading.","其余词保留参考音。")}</small>}
    {out.missing.length>0&&<p>{t("Unresolved · any reading shown is a reference only","待核实 · 所列字音仅供参考")} {Array.from(new Set(out.missing)).map(ch=><a key={ch} translate="no" target="_blank" rel="noreferrer" href={"https://www.moedict.tw/'"+encodeURIComponent(ch)}>{ch} ↗ </a>)}</p>}
    {chars.length>0&&<details><summary>{t("Character meanings & regional readings","逐字释义与地区读音")}</summary>{chars.map(ch=><p key={ch}><a href={"https://en.wiktionary.org/wiki/"+encodeURIComponent(ch)} target="_blank" rel="noreferrer" translate="no">{ch}</a> · {regional(ch)?.[region]||"—"} · {definition(ch)||t("Look up online","联网补查")}</p>)}<small>Unihan · WikiHan / Wiktionary · CC BY-SA</small></details>}
    <div className="r-list">{regions.map(([id,en,zh])=><button key={id} aria-pressed={id===region} onClick={()=>choose(id)}>{t(en,zh)}</button>)}</div>
    <p>{variant||t("No verified regional reading. See the transcription above.","暂无该地区读音，请参考上方标音。")}</p>
    <button className="r-go" disabled={!out.tl||!!out.missing.length} onClick={play}>{audio==="…"?t("Stop","停止"):t("Taiwan voice / tone demo","台湾参考音 / 声调演示")}</button>
    <small>{audio==="…"?"":audio}</small></>}
  </div></div>
 </div>{credits}</>
}
