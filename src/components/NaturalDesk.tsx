import {accentName,regionOf} from "../accents";
import {displayChinese} from "../siteLanguage";
import {NaturalSpeech, useNaturalSpeech, type VoiceOptions} from "./NaturalSpeech";
import {useEffect,useMemo,useRef,useState} from "react";
import {analyze,compose,localReading,idOf,transcribe,englishPhrase,scenes,type Style,type Saved,type Part,type Choice} from "../natural";
import {regional,definition} from "../reference";
import "./natural.css";
type Label=(a:string,b:string)=>string;
type Star={source:string;han:string;tl:string;scene:string;word:boolean};
type Collection={stars:Star[];prefs:Saved};
type Props={en:boolean;text:string;setText:(s:string)=>void;isEnglish:boolean;bridge:(s:string)=>Promise<{chinese:string}>;voice:VoiceOptions;onOutput:(s:string)=>void;onAdvanced?:(s:string)=>void;initialRegion?:string};
const storeKey="minnan:gemini:natural:1";
const names={auto:["Auto","自动"],standard:["Modern standard","现代标准"],casual:["Everyday speech","地道口语"]};
const get=(key:string)=>{try{return localStorage.getItem(key)}catch{return null}};
function safeData(obj:unknown):Collection{
 if(!obj||typeof obj!=="object")throw Error();
 const {stars,prefs}=obj as Collection;
 if(!Array.isArray(stars)||stars.length>1500||!prefs||typeof prefs!=="object"||Array.isArray(prefs)||Object.keys(prefs).length>3000)throw Error();
 for(const item of stars)if(!item||typeof item.word!=="boolean"||[item.source,item.han,item.tl,item.scene].some(s=>typeof s!=="string"||s.length>24000))throw Error();
 const clean:Saved=Object.create(null);
 for(const [k,v] of Object.entries(prefs)){
   if(k.length>512||!k.includes("|")||typeof v!=="string"||v.length>1024)throw Error();
   clean[k]=v;
 }
 return {stars,prefs:clean};
}
function initial():Collection{
 try{return safeData(JSON.parse(get(storeKey)||""))}catch{return {stars:[],prefs:{}}}
}
const same=(a:Star,b:Star)=>a.han===b.han&&a.source===b.source&&a.word===b.word&&a.tl===b.tl;
const posNames:Record<string,string>={"专名":"Proper name","词语":"Word","短语":"Phrase","名词":"Noun","动词":"Verb","地名":"Place","问候":"Greeting","时间":"Time","数量":"Quantity","副词":"Adverb","方位":"Position","称呼":"Address","形容词":"Adjective","待查":"Unresolved","字音":"Reading","句型":"Sentence","原文":"Original","编辑":"Edited"};
const sceneLabel=(s:string,en:boolean)=>en?scenes.find(r=>r[0]===s)?.[1]||s:s;
async function copy(s:string){
 try{await navigator.clipboard.writeText(s)}catch{
  const el=document.createElement("textarea");el.value=s;el.style.position="fixed";el.style.opacity="0";document.body.append(el);
  try{el.select();if(!document.execCommand("copy"))throw Error()}finally{el.remove()}
 }
}
export function NaturalDesk({en,text,setText,isEnglish,bridge,voice,onOutput,onAdvanced,initialRegion}:Props){
 const t:Label=(a,b)=>en?a:b;
 const [style,setStyle]=useState<Style>(()=>{const v=get(storeKey+":style");return v==="standard"||v==="casual"?v:"auto"});
 const [compare,toggle]=useState(false);
 const [data,setData]=useState(initial);
 const [library,open]=useState(false);
 const [filter,search]=useState("");
 const [category,group]=useState("");
 const [info,notify]=useState("");
 const [pivot,setPivot]=useState("");
 const [busy,wait]=useState(false);
 const [region,setRegion]=useState(initialRegion||regionOf(voice.accentId));
 useEffect(()=>setRegion(regionOf(voice.accentId)),[voice.accentId]);
 const version=useRef(0);
 const chinese=isEnglish?pivot:text;
 const scene=useMemo(()=>analyze(chinese,style).scene,[chinese,style]);
 const reader=useNaturalSpeech(voice,chinese,style,compare);
 useEffect(()=>{
   version.current++;wait(false);notify("");setPivot(isEnglish?displayChinese(englishPhrase(text)||""):"");
   return ()=>{version.current++}
 },[text,isEnglish]);
 function save(next:Collection){
  try{safeData(next);localStorage.setItem(storeKey,JSON.stringify(next));setData(next);notify(t("Saved on this device.","已保存在本机。"))}
  catch{notify(t("Could not save. Check browser storage or library size.","未保存，请检查本地存储或词库大小。"))}
 }
 function star(item:Star){
  const stars=data.stars.some(s=>same(item,s))?data.stars.filter(s=>!same(item,s)):[item,...data.stars];
  save({...data,stars});
 }
 async function importData(file:File){
  try{
   if(file.size>4000000)throw Error();
   const parsed=safeData(JSON.parse(await file.text()));
   const stars=[...data.stars];for(const x of parsed.stars)if(!stars.some(s=>same(s,x)))stars.push(x);
   save({stars,prefs:{...parsed.prefs,...data.prefs}});
  }catch{notify(t("Invalid library. Existing data was kept.","文件格式无效，原词库未改动。"))}
 }
 function download(){
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));a.download="Hokkien-gemini.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 async function translate(){
  const id=++version.current;wait(true);notify("");
  try{
   const zh=englishPhrase(text)||(await bridge(text)).chinese;
   if(!zh)throw Error();
   if(version.current===id)setPivot(displayChinese(zh));
  }catch{if(version.current===id)notify(t("Online translation unavailable. Edit the Mandarin bridge below.","在线翻译不可用，可在下方填写中文中间译文。"))}
  finally{if(version.current===id)wait(false)}
 }
 const styles:Style[]=compare?["standard","casual"]:[style];
 const visible=data.stars.filter(s=>(!category||s.scene===category)&&[s.source,s.han,s.tl].join(" ").toLowerCase().includes(filter.toLowerCase()));
 const controls=<>
  <div className="nat-controls">
   <div className="nat-styles">{(Object.keys(names) as Style[]).map(v=><button key={v} type="button" aria-pressed={!compare&&style===v} onClick={()=>{toggle(false);setStyle(v);try{localStorage.setItem(storeKey+":style",v)}catch{notify(t("Session only","仅本次有效"))}}}>{names[v][en?0:1]}</button>)}</div>
   <button type="button" aria-pressed={compare} onClick={()=>toggle(!compare)}>{t("Compare","对比译文")}</button>
   <button type="button" aria-expanded={library} onClick={()=>open(!library)}>☆ {t("Saved","收藏与偏好")} · {data.stars.length}</button>
  </div>
  {library&&<div className="nat-library">
    <div className="nat-tools"><input type="search" value={filter} onChange={e=>search(e.target.value)} placeholder={t("Search saved items","搜索收藏")}/><select aria-label={t("Category","按场景筛选")} value={category} onChange={e=>group(e.target.value)}><option value="">{t("All contexts","全部场景")}</option>{scenes.map(([s])=><option key={s} value={s}>{sceneLabel(s,en)}</option>)}</select>
    <button onClick={download}>{t("Export JSON","导出词库")}</button>
    <label>{t("Import JSON","导入词库")}<input type="file" accept=".json" onChange={e=>{const f=e.target.files?.[0];if(f)void importData(f);e.target.value=""}}/></label>
    <button disabled={!Object.keys(data.prefs).length} onClick={()=>{if(confirm(displayChinese(t("Clear remembered choices?","清除所有选词偏好？收藏会保留。"))))save({...data,prefs:{}})}}>{t("Clear choices","清除偏好")} ({Object.keys(data.prefs).length})</button></div>
    {!visible.length&&<p>{t("Save a word from its menu, or star a full sentence.","点词语菜单里的星号收藏单词，也可收藏整句。")}</p>}
    {visible.map((s,i)=><div key={i} className="nat-saved"><span>{sceneLabel(s.scene,en)} · {s.word?t("Word","单词"):t("Sentence","整句")}</span><div translate="no">{s.source} → {s.han}<small>{s.tl}</small></div><button onClick={()=>void copy(s.han).then(()=>notify(t("Copied","已复制"))).catch(()=>notify(t("Copy failed","复制失败")))}>{t("Copy","复制")}</button><button onClick={()=>star(s)}>{t("Remove","移除")}</button></div>)}
  </div>}
 </>;
 return <div className="nat">
  {compare&&controls}
  <div className={"nat-layout"+(compare?" comparing":"")}>
   <div className="nat-entry">
    <textarea aria-label={isEnglish?"English":t("Mandarin","中文原文")} value={text} maxLength={1500} rows={8} placeholder={isEnglish?"Enter English text":t("Enter Mandarin","输入中文，试试一句报站广播")} onChange={e=>setText(e.target.value)}/>
    <div className="nat-tools nat-input-tools"><small>{text.length} / 1500</small><button onClick={()=>setText("")}>{t("Clear","清空")}</button>{isEnglish&&<button className="nat-primary" disabled={busy||!text.trim()} onClick={translate}>{busy?"…":t("Translate","翻译")}</button>}</div>
    {isEnglish&&<><small>{t("Mandarin bridge · editable. Outside local examples, text is sent to Google / MyMemory.","中文中间译文 · 可编辑。例句以外的英文会提交给 Google / MyMemory。")}</small><textarea aria-label="Mandarin bridge" rows={2} disabled={busy} value={pivot} onChange={e=>setPivot(e.target.value)}/></>}
    <div className="nat-examples"><small>{t("Try a phrase","试译")}</small>{(isEnglish?["Passengers, the next stop is Xiamen Station.","Thank you","A novel idea"]:["各位旅客，下一站是厦门站。","请站起来。","我明天下午下班。","火车站，吃饭，喝茶。"]).map(s=><button key={s} onClick={()=>setText(displayChinese(s))}>{s}</button>)}</div>
    {chinese&&<p className="nat-note">{t("Context","识别场景")} · {sceneLabel(scene[0],en)}</p>}
   </div>
   {styles.map((v,i)=><Output controls={compare?undefined:controls} key={v+":"+chinese} {...{en,t,chinese,data,save,star,style:v,reader,notify,region,setRegion}} publish={i===0?onOutput:undefined}/>)}
  </div>
  <div className="nat-tools"><span role="status">{info}</span>{onAdvanced&&<button onClick={()=>onAdvanced(chinese)}>{t("Open original study tools","打开原版研读工具")} ↗</button>}</div>
 </div>
}
type OutputProps={controls?:import("react").ReactNode;t:Label;en:boolean;chinese:string;data:Collection;save:(d:Collection)=>void;star:(s:Star)=>void;style:Style;reader:ReturnType<typeof useNaturalSpeech>;notify:(s:string)=>void;publish?:(s:string)=>void;region:string;setRegion:(s:string)=>void};
type Snapshot={picks:Saved;edit:string|null};

function Output({controls,t,en,chinese,data,save,star,style,reader,notify,publish,region,setRegion}:OutputProps){
 const {hush}=reader;
 const model=useMemo(()=>analyze(chinese,style),[chinese,style]);
 const [history,record]=useState<Snapshot[]>([{picks:{},edit:null}]);
 const [draft,write]=useState<string|null>(null);
 const [active,mark]=useState(-1),[menu,open]=useState(-1);
 const [remember,keep]=useState(false);
 const [expanded,expand]=useState<number[]>([]);
 const [defaults,reset]=useState(false);
 const ref=useRef<HTMLDivElement>(null);
 const context=model.scene[0]+"|"+style;
 const current=history[history.length-1];
 const edited=current.edit!==null;
 const parts=useMemo(()=>current.edit===null?model.parts:transcribe(current.edit,model.parts),[current.edit,model]);
 const value=compose(parts,current.picks,defaults||edited?{}:data.prefs,context,reader.accentId);
 const checks=parts.filter(p=>p.missing);
 const words=parts.map((p,i)=>({p,i})).filter(o=>o.p.pos!=="标点");
 const more=words.filter(o=>o.p.items.length>1);
 const sentence={source:chinese,han:value.han,tl:value.tl,word:false,scene:model.scene[0]};
 const translatePos=(p:Part)=>en?(posNames[p.pos]||"Word"):p.pos;
 const pinned=(s:Star)=>data.stars.some(f=>same(s,f));
 const selected=menu>=0?menu:active;
 useEffect(()=>{publish?.(value.han)},[value.han,publish]);
 useEffect(()=>{
   if(menu<0)return;
   const dismiss=(e:PointerEvent)=>{if(!ref.current?.contains(e.target as Node))open(-1)};
   const close=(e:KeyboardEvent)=>{if(e.key==="Escape")open(-1)};
   document.addEventListener("pointerdown",dismiss);document.addEventListener("keydown",close);
   return ()=>{document.removeEventListener("pointerdown",dismiss);document.removeEventListener("keydown",close)}
 },[menu]);
 function update(snapshot:Snapshot){
   hush();record(h=>[...h.slice(-29),snapshot]);open(-1);mark(-1);write(null);
 }
 function choose(i:number,item:Choice){
   const p=parts[i];
   if(remember&&p.id)save({...data,prefs:{...data.prefs,[context+"|"+p.id]:idOf(item)}});
   update({edit:null,picks:{...current.picks,[i]:idOf(item)}});keep(false);
 }
 const rememberBox=<label className="nat-remember"><input type="checkbox" checked={remember} onChange={e=>keep(e.target.checked)}/>{t("Remember for this context and style","记住此场景和风格下的选择")}</label>;
 function options(i:number){
  const part=parts[i];
  const original=part.src;
  const currentItem=value.choices[i];
  const item={source:original,han:currentItem.han,tl:currentItem.tl,word:true,scene:model.scene[0]};
  return <div className="nat-options">
   <div className="nat-tools"><b translate="no">{original}</b><small>{translatePos(part)}</small>
    <button aria-pressed={pinned(item)} onClick={()=>star(item)}>{pinned(item)?"★":"☆"} {t("Word","收藏单词")}</button>
    {menu===i&&<button onClick={()=>open(-1)} aria-label={t("Close","关闭")}>×</button>}</div>
   {part.items.length>1&&rememberBox}
   {part.items.map((opt,index)=><button className="nat-choice" type="button" key={index} aria-pressed={idOf(opt)===idOf(value.baseChoices[i])} onClick={()=>choose(i,opt)}>
     <span>{idOf(opt)===idOf(value.baseChoices[i])?"✓":""}</span>
     <span><b translate="no">{opt.han}</b>　{localReading(opt,reader.accentId)?.tl||opt.tl}<small>{index===0?t("Suggested","推荐")+" · "+sceneLabel(model.scene[0],en)+" · ":""}{en?opt.en:opt.why}</small></span>
   </button>)}
   <div className="nat-context">{t("In this sentence","本句示例")}　<span translate="no">{value.han}</span></div>
   <div className="nat-tools"><a target="_blank" rel="noreferrer" href={"https://sutian.moe.edu.tw/zh-hant/tshiau/?lui=tai_su&tsha="+encodeURIComponent(item.han)}>{t("Check MOE dictionary","查教育部辞典")} ↗</a>
    {data.prefs[context+"|"+part.id]&&<button onClick={()=>{const prefs={...data.prefs};delete prefs[context+"|"+part.id];save({...data,prefs});update({picks:{},edit:null})}}>{t("Forget choice","忘记此偏好")}</button>}</div>
  </div>
 }
 function line(which:"src"|"han"|"tl"){
  return <div translate="no" className={"nat-line nat-"+which} onMouseLeave={()=>mark(-1)}>
    {parts.map((p,i)=>{
      const text=which==="src"?p.src:value.choices[i][which];
      if(p.pos==="标点")return <span key={i}>{text}</span>;
      return <button key={i} className={(selected===i?"lit ":"")+(p.items.length>1?"multi ":"")+(p.missing?"missing":"")} onFocus={()=>mark(i)} onBlur={()=>mark(-1)} onMouseEnter={()=>mark(i)}
       onClick={e=>{keep(false);if(edited)return;open(menu===i?-1:i);const x=e.currentTarget.getBoundingClientRect();const parent=ref.current;if(parent){const b=parent.getBoundingClientRect();parent.style.setProperty("--left",Math.max(0,Math.min(x.left-b.left,b.width-332))+"px");parent.style.setProperty("--top",x.bottom-b.top+5+"px")}}}>{text||"□"}</button>
    })}
   </div>
 }
 function copyResult(text:string){void copy(text).then(()=>notify(t("Copied","已复制"))).catch(()=>notify(t("Copy blocked. Select text manually.","浏览器拒绝复制，请手动选择文本。")))}
 return <div className="nat-column"><section className="nat-output" data-mode={style}>
   {controls}
   <div className="nat-tools nat-meta">{!controls&&<b>{names[style][en?0:1]}</b>}<small>{edited?t("Edited","已编辑"):sceneLabel(model.scene[0],en)}</small>
   {value.han&&<button onClick={()=>star(sentence)} aria-pressed={pinned(sentence)}>{pinned(sentence)?"★":"☆"} {t("Sentence","收藏整句")}</button>}</div>
   {!chinese?<p className="nat-empty">{t("Your Hokkien translation will appear here.","闽南话译文将在这里显示。")}</p>:<>
   <div ref={ref} className="nat-align">
    <div className="nat-scroll" onScroll={()=>{if(menu>=0)open(-1)}}>
    {draft===null?line("han"):<><textarea aria-label={t("Edit translation","编辑译文")} value={draft} rows={3} maxLength={2200} onChange={e=>write(e.target.value)}/><div className="nat-tools"><button className="nat-primary" disabled={!draft.trim()} onClick={()=>update({picks:{},edit:draft.trim()})}>{t("Apply","应用")}</button><button onClick={()=>write(null)}>{t("Cancel","取消")}</button></div></>}
    {draft===null&&<>{line("tl")}
     <div className="nat-original"><span>{t("Source","原文对照")}</span>{!edited?line("src"):<small translate="no">{chinese}</small>}</div></>}
    </div>
    {menu>=0&&parts[menu]&&!edited&&<div className="nat-pop" role="dialog" aria-label={t("Word choices","候选译法")}>{options(menu)}</div>}
   </div>
   {draft===null&&<>
   <small className="nat-hint">{edited?t("Reference readings from the edited text.","编辑后按新文字查音。"):t("Select a word. Dotted words have alternatives.","点词查看释义，虚线表示有其他译法。")}</small>
   {reader.accentId!=="amoy"&&<details className="nat-accent">
    <summary>{accentName(reader.accentId,en)} · {t("Local readings","有地区标音")} {value.readings.filter(Boolean).length}/{words.length}</summary>
    <div className="accent-table">
      <b>{t("Word","词语")}</b><b>{t("Common","通行音")}</b><b>{accentName(reader.accentId,en)}</b>
      {words.map(({i})=><div key={i} translate="no"><span>{value.choices[i].han}</span><span>{value.baseChoices[i].tl||"—"}</span><span>{value.readings[i]?.tl||"—"}</span></div>)}
    </div>
    <small>{t("Sources: built-in dictionary and WikiHan. A dash means no unique match. The original reading or an unresolved marker is retained.","来源为内置词典与 WikiHan。破折号表示没有唯一匹配，保留原读音或待确认标记。")}</small>
   </details>}
   <NaturalSpeech reader={reader} id={style} en={en} parts={parts} choices={value.choices}/>
   <div className="nat-tools nat-actions">
    <button className="nat-copy" onClick={()=>copyResult(value.han)}>{t("Copy","复制")}</button>
    <button onClick={()=>copyResult([value.han,value.tl,value.poj,value.numeric].join("\n"))}>{t("With readings","连同拼音复制")}</button>
    <button onClick={()=>{open(-1);write(value.han);hush()}}>{t("Edit","编辑译文")}</button>
    <button disabled={history.length<2} onClick={()=>{open(-1);hush();record(h=>h.slice(0,-1));reset(true)}}>{t("Undo","撤销")}</button>
    <button onClick={()=>{hush();reset(true);record([{picks:{},edit:null}]);open(-1);expand([])}}>{t("Restore default","恢复默认")}</button>
   </div>
   </>}
   </>}
  </section>
  {chinese&&draft===null&&<div className="nat-extra">
   <details><summary>{t("Pronunciation & regions","拼音与四地读音")}</summary>
    <div className="nat-detail"><p>Tâi-lô　{value.tl}</p><p>Pe̍h-ōe-jī　{value.poj}</p><p>{t("Numbers","数字调")}　{value.numeric}</p>
    <div className="nat-tools">{[["x","Xiamen","厦门"],["q","Quanzhou","泉州"],["z","Zhangzhou","漳州"],["tw","Taiwan","台湾"]].map(([id,a,b])=><button key={id} aria-pressed={region===id} onClick={()=>setRegion(id)}>{t(a,b)}</button>)}</div>
    <small>{t("Character readings are for comparison only. Online voices use Taiwan references. The offline demo plays pitch only.","逐字读音仅供对照。在线朗读使用台湾参考音，离线演示只播放声调。")}</small>
    {Array.from(new Set(Array.from(value.han).filter(ch=>/\p{Script=Han}/u.test(ch)))).map(ch=><p key={ch}><span translate="no">{ch}</span> · {regional(ch)?.[region as "x"|"q"|"z"|"tw"]||"—"} · {definition(ch)||"—"}</p>)}</div>
   </details>
   <div className="nat-review"><strong>{t("Translation check","翻译检查")}</strong>
    <span>{t("Phrases","短语")} {words.filter(({p})=>Array.from(p.src).length>1&&!p.missing&&!p.approx&&p.pos!=="原文"&&!edited).length}</span>
    <span>{t("Places","地名")} {parts.filter(p=>p.pos==="地名").length}</span>
    <span>{t("Choices","可选译法")} {more.length}</span>
    <span>{t("To check","待确认")} {checks.length}</span>
    {checks.length>0&&<p><span translate="no">{checks.map(p=>p.src).join("、")}</span> · {t("Verify names and unknown readings before playback.","请核实专名或缺字读音，暂不朗读整句。")}</p>}
   </div>
   {!edited&&more.length>0&&<div className="nat-more">
    <div className="nat-tools"><b>{t("More translations","更多翻译")}</b><button onClick={()=>expand(expanded.length===more.length?[]:more.map(o=>o.i))}>{expanded.length===more.length?t("Collapse all","全部收起"):t("Expand all","全部展开")}</button></div>
    {more.map(({p,i})=><div key={i}><button className="nat-row" aria-expanded={expanded.includes(i)} onClick={()=>{open(-1);expand(expanded.includes(i)?expanded.filter(n=>n!==i):[...expanded,i])}}><b translate="no">{p.src}</b><small>{translatePos(p)}</small><span translate="no">{p.items.map(o=>o.han).join("　")}</span><span>{expanded.includes(i)?"⌃":"⌄"}</span></button>{expanded.includes(i)&&options(i)}</div>)}
   </div>}
  </div>}
 </div>
}

