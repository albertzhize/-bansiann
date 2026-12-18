import {useAccent} from "../useAccent";
import {placeReading,accentName} from "../accents";
import {LanguageLinks} from "./LanguageLinks";
import {useEffect,useState} from "react";
import {FourDotMark} from "./MotionPrimitives";
import {ReadingDesk} from "./ReadingDesk";
import {ACCENT_TONE_SYSTEMS,VIDEO_ARCHIVES,type DialectAccentId} from "../data/minnanData";
import {MINNAN_PLACES} from "../data/minnanPlaces";
import {ensureCompoundsLoaded,ensureAtlasLoaded,lookupInlineHanzi,lookupAtlasCharSync} from "../utils/hanziCorpus";
import {playSingleTone,stopTonePlayback} from "../utils/toneAudio";
import {stopAllMinnanSpeech} from "../utils/moeDictService";

const links=["Translate","Places","Tones","Culture","Help"];
const names:Record<string,string>={"泉州":"Quanzhou","厦门":"Xiamen Amoy","漳州":"Zhangzhou","台湾":"Taiwan","台北":"Taipei","台南":"Tainan","高雄":"Kaohsiung","金门":"Kinmen","福建":"Fujian","鼓浪屿":"Gulangyu","台中":"Taichung","新北":"New Taipei","基隆":"Keelung"};
const normalize=(s:string)=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f -]/g,"");
export function EnglishPage(){
 const [filter,setFilter]=useState("");
 const [query,look]=useState("食");
 const [accent,setAccent]=useAccent();
 const [ready,refresh]=useState(false);
 const [count,show]=useState(8);
 const [seed,setSeed]=useState("li ho");
 useEffect(()=>{void Promise.all([ensureCompoundsLoaded(),ensureAtlasLoaded()]).then(()=>refresh(true));return ()=>{stopTonePlayback();stopAllMinnanSpeech()}},[]);
 const places=MINNAN_PLACES.filter(p=>normalize([p.zh,p.hanzi,p.tailo,placeReading(p,accent)?.tl,p.altZh?.join(""),names[p.zh]||""].join(" ")).includes(normalize(filter)));
 const go=(id:string)=>document.getElementById(id)?.scrollIntoView({behavior:"smooth"});
 const heading="font-serif-editorial text-3xl sm:text-4xl mb-6";
 const block="scroll-mt-20 border-t border-[#dadce0] py-12 sm:py-16";
 return <div className="text-[#202124]">
 <header className="sticky top-0 z-20 border-b border-[#e8eaed] bg-white/95"><div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
 <button className="flex items-center gap-3 font-semibold" onClick={()=>window.scrollTo(0,0)}><FourDotMark size={6}/> Bân-siann</button>
 <nav className="hidden gap-6 text-sm md:flex">{links.map(l=><button key={l} onClick={()=>go(l)}>{l}</button>)}</nav>
 <LanguageLinks/></div></header>
 <main className="mx-auto max-w-6xl px-5 sm:px-8">
 <div className="grid items-center gap-8 py-10 md:grid-cols-2 md:py-16"><div>
 <p className="mb-5 text-xs font-semibold uppercase tracking-[.16em] text-[#a73423]">Southern Min sound archive</p>
 <h1 className="font-serif-editorial text-5xl leading-[1.08] sm:text-6xl"><span className="text-[#b63827]">Lí hó.</span><br/>Hello in Hokkien.</h1>
 <p className="my-6 max-w-md text-lg leading-relaxed text-[#50555a]">Type what you hear, explore how a place got its name, or listen to the pitch of a syllable.</p>
 <div className="flex flex-wrap items-center gap-4 text-sm">{links.map((l,i)=><button className={i===0?"rounded-full bg-[#b63827] px-5 py-3 text-white":i>1?"md:hidden":""} key={l} onClick={()=>go(l)}>{l}</button>)}</div>
 </div><img src="./images/minnan-courtyard.jpg" alt="Illustration of a southern Fujian courtyard" className="aspect-[4/3] w-full rounded-3xl object-cover"/></div>
 <section id="Translate" className={block}><h2 className={heading}>Translate a phrase</h2>
 <p className="mb-5">Try <b>li ho</b> or <b>tsiah pa bue</b>. Tone marks are optional. When several words sound alike, choose the meaning you want.</p>
 <label className="mb-4 flex flex-wrap items-center gap-3 text-sm">Reading accent
   <select className="rounded-lg border border-gray-300 p-2" value={accent} onChange={e=>setAccent(e.target.value as DialectAccentId)}>
     {Object.values(ACCENT_TONE_SYSTEMS).map(a=><option key={a.id} value={a.id}>{accentName(a.id,true)}</option>)}
   </select>
 </label>
 <ReadingDesk english key={seed} initial={seed}/>
 <div className="mt-6 flex flex-wrap items-center gap-4"><label>Look up a character <input className="ml-2 w-20 rounded-lg border border-gray-300 p-2 text-xl" value={query} maxLength={4} onChange={e=>look(e.target.value)}/></label>
 {Array.from(query.trim()).map((ch,i)=><a className="text-[#1a5f9c]" key={i} href={"https://www.moedict.tw/'"+encodeURIComponent(ch)} target="_blank" rel="noreferrer">{ch} · {(ready&&lookupAtlasCharSync(ch)?.readings)||lookupInlineHanzi(ch)?.tailo||"Check dictionary"} ↗</a>)}</div></section>
 <section id="Places" className={block}><h2 className={heading}>Place names</h2><p>Search by Tâi-lô, Chinese characters or a major city’s English name. Select a place to open it in the translator.</p>
 <input type="search" aria-label="Search places" className="my-5 w-full rounded-xl border border-gray-300 p-3" placeholder="Try Xiamen, Tâi-pak or 泉州" value={filter} onChange={e=>{setFilter(e.target.value);show(8)}}/>
 <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{places.slice(0,count).map(p=><button key={p.id} onClick={()=>{setSeed(p.hanzi);go("Translate")}} className="rounded-xl bg-[#f6f8fa] p-4 text-left hover:bg-[#edf4fb]"><b className="block text-xl">{p.hanzi}</b><span className="text-[#1a5f9c]">{placeReading(p,accent)?.tl||p.tailo}</span><small className="block">{names[p.zh]}{accent!=="amoy"&&!placeReading(p,accent)&&" · Common"}</small></button>)}</div>
 {!places.length&&<p>No matching place. Try a shorter spelling.</p>}{places.length>count&&<button onClick={()=>show(count+16)} className="mt-5 underline">Show more ({places.length-count} left)</button>}</section>
 <section id="Tones" className={block}><h2 className={heading}>Hear the tones</h2>
 <p>Pitch runs from 1 (low) to 5 (high). Select a syllable to hear its pitch alone. These are generated tones, not voice recordings.</p>
 <select aria-label="Tone system" value={accent} onChange={e=>setAccent(e.target.value as DialectAccentId)} className="my-5 rounded-lg border border-gray-300 p-2">{Object.values(ACCENT_TONE_SYSTEMS).map(a=><option value={a.id} key={a.id}>{a.enName}</option>)}</select>
 <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{ACCENT_TONE_SYSTEMS[accent].tones.map(a=><button key={a.num} disabled={!a.citation} onClick={()=>a.citation&&playSingleTone(a.citation,{isChecked:a.isChecked})} className="rounded-xl border border-gray-200 p-4 text-left hover:border-[#1a5f9c] disabled:opacity-50"><span className="text-xs">Tone {a.num}</span><b className="my-2 block text-xl">{a.exampleChar} {a.exampleTailo}</b>{a.citation?"▶ Pitch "+a.citation:"Merged tone"}</button>)}</div></section>
 <section id="Culture" className={block}><h2 className={heading}>Culture &amp; history</h2>
 <div className="grid gap-7 md:grid-cols-2">{[["./images/nanyin-maritime.jpg","Music across the strait","Nanyin singers preserve a local way of pronouncing words in song. Listen for the long vowels, then compare them with the short syllables of everyday speech."],["./images/phonology-archive.jpg","Two ways to write a sound","Pe̍h-ōe-jī and Tâi-lô use different letters for some of the same sounds. Try the word for eating. Chia̍h in Pe̍h-ōe-jī becomes tsia̍h in Tâi-lô."]].map(([image,title,desc],i)=><article key={title}><img className="mb-4 aspect-video w-full rounded-2xl object-cover" alt="" src={image}/><h3 className="mb-2 text-2xl">{title}</h3><p>{desc}</p><a className="mt-3 inline-block text-[#1a5f9c]" href={VIDEO_ARCHIVES[i].watchUrl} target="_blank" rel="noreferrer">{i?"Watch a tone lesson":"Watch UNESCO’s Nanyin film"} ↗</a></article>)}</div></section>
 <section id="Help" className={block}><h2 className={heading}>Using this archive</h2>
 <p>Offline tools include example translations, character readings, place names and the pitch player. English translation beyond examples uses an online Mandarin bridge. Check the intermediate text before relying on it. A character reading alone cannot establish a word’s meaning.</p>
 <p className="mt-4">Taiwanese recordings and synthesis may differ from regional speech. Missing regional readings are marked. The illustrations are AI-generated.</p>
 <p className="mt-4">Noncommercial educational edition. Data includes the Ministry of Education dictionary, ChhoeTaigi and Taibun. This is an independent project.</p>
 <a href="#/credits" className="mt-4 inline-block text-[#1a5f9c]">Sources &amp; licences (Chinese) ↗</a></section>
 </main></div>
}

