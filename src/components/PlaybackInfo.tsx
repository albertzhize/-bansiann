import {Volume2} from "lucide-react";
import {accentReading, type Reading} from "../accents";
import {findWord} from "../reading";

const examples: Reading[] = [
  {han:"閩南語",tl:"Bân-lâm-gú"},
  {han:"火車站",tl:"hué-tshia-tsām"},
  {han:"啉茶",tl:"lim tê"},
];

export function PlaybackInfo({en=false}: {en?:boolean}) {
  return <aside className="voice-guide rounded-2xl border border-[#d8e4ec] bg-[#f5f9fc] p-4 text-sm leading-relaxed text-[#354755] lg:max-w-sm">
    <strong className="flex items-center gap-2 text-[#174f7d]">
      <Volume2 size={17} aria-hidden="true"/>
      {en?"Speech · Xiamen and Taiwan only":"朗读仅支持厦门腔和台湾腔"}
    </strong>
    <p className="mt-1">{en
      ?"Playback uses documented Xiamen readings where available, otherwise common readings. Voices are Taiwanese. Quanzhou and Zhangzhou speech is not available. Compare individual words below."
      :"优先采用有记录的厦门词音，其他词保留通行音。在线人声来自台湾。暂不支持泉州腔和漳州腔朗读，可查看部分词语的读音对比。"}</p>
    <WordComparison en={en}/>
  </aside>;
}

// Comparisons are display-only. Never feed these variants into speech or copies.
export function WordComparison({words=examples,en=false}: {words?:Reading[]; en?:boolean}) {
  const seen=new Set<string>();
  const rows=words.flatMap(word=>{
    const id=word.han+"|"+word.tl;
    if(!word.tl||seen.has(id))return [];
    seen.add(id);
    const entry=findWord(word.han);
    const ref=entry?.han===word.han && entry.tl===word.tl ? entry : word;
    const q=accentReading(ref,"quanzhou")?.tl;
    const z=accentReading(ref,"zhangzhou")?.tl;
    if(!q&&!z)return [];
    const x=accentReading(ref,"amoy")?.tl;
    return [{id,han:word.han,x,q,z}];
  });
  if(!rows.length)return null;
  const sample=words===examples;
  return <details className="word-comparison">
    <summary>{sample?(en?"Compare three example words":"看三组词语对比"):(en?"Compare regional readings":"本句词语读音对比")} {!sample&&("· "+rows.length)}</summary>
    <div className="comparison-scroll">
      <table>
        <thead><tr>{(en?["Word","Xiamen","Quanzhou","Zhangzhou"]:["词语","厦门腔","泉州腔","漳州腔"]).map(h=><th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody translate="no">{rows.map(row=><tr key={row.id}>
          <th scope="row">{row.han}</th>
          <td>{row.x||"—"}</td><td>{row.q||"—"}</td><td>{row.z||"—"}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <small>{en?"Dictionary and WikiHan references only. A dash means no unique match. Comparing words does not change playback.":"标音来自内置词典和 WikiHan。破折号表示未能确定读音。词语对比不改变朗读。"}</small>
  </details>;
}
