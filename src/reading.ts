import {accentReading} from "./accents";
import {everyday} from "./everyday";
import {supplementalWord} from "./reference";
import {getLoadedCompounds} from "./utils/hanziCorpus";
import {regional,traditional} from "./reference";
import {CORE_DICT} from "./data/minnanDictionary";
import {MINNAN_PLACES} from "./data/minnanPlaces";
import {corpusTradToSimp as simplify,lookupInlineHanzi} from "./utils/hanziCorpus";
const single=(c:string)=>lookupInlineHanzi(c)?.tailo;
const vocabulary:Entry[]=[...CORE_DICT,...MINNAN_PLACES].map(r=>({tl:r.tailo,zh:r.zh,han:r.hanzi,q:r.quanzhou,z:r.zhangzhou}));

export type Entry = { han:string; tl:string; zh:string; en?:string; q?:string; z?:string; tw?:string; x?:string; aliases?:string[] };
const phrases: Entry[] = [
 {han:"閩南語",zh:"闽南话",tl:"Bân-lâm-gú",q:"Bân-lâm-gír",z:"Bân-lâm-gí",en:"Hokkien",aliases:["闽南话","闽南语"]},
 {han:"你好",tl:"lí hó",zh:"你好",en:"Hello",q:"lír hó",tw:"lí hó",x:"lí hó",z:"lí hó",aliases:["汝好"]},
 {han:"你好無",tl:"lí hó--bô",zh:"你好吗",en:"How are you?"},
 {han:"多謝",tl:"to-siā",zh:"谢谢",en:"Thank you",tw:"to-siā",x:"to-siā",q:"to-siǎ",z:"to-siā",aliases:["多谢"]},
 {han:"多謝你",tl:"to-siā lí",zh:"谢谢你",en:"Thank you",aliases:["多謝汝"]},
 {han:"食飽未",tl:"tsia̍h-pá--buē",zh:"吃饱了吗",x:"tsia̍h-pá-buē / bē",q:"tsia̍h-pá-bə̄e",z:"tsia̍h-pá-buē",tw:"tsia̍h-pá--buē",en:"Have you eaten yet?",aliases:["食饱未","食 pa bue","tsia̍h pá--bē","chia̍h-pá--bōe"]},
 {han:"你食飽未",tl:"lí tsia̍h pá--buē",zh:"你吃饱了吗",en:"Have you eaten yet?",aliases:["汝食飽未","lí tsia̍h pá--bē"]},
 {han:"我愛你",tl:"guá ài lí",zh:"我爱你",en:"I love you",aliases:["我愛汝","我爱你"]},
 {han:"食飯",tl:"tsia̍h-pn̄g",zh:"吃饭",en:"Eat a meal",aliases:["食饭"]},
 {han:"啉茶",tl:"lim tê",zh:"喝茶",en:"Drink tea"},
 {han:"再會",tl:"tsài-huē",zh:"再见",en:"Goodbye",aliases:["再会"]},
 {han:"早安",tl:"tsá-an",zh:"早安",en:"Good morning"},
 {han:"歹勢",tl:"pháinn-sè",zh:"不好意思",en:"Sorry",aliases:["歹势"]},
 {han:"我",tl:"guá",zh:"我",en:"I"},{han:"你",tl:"lí",zh:"你",en:"You",aliases:["汝"]},
 {han:"好",tl:"hó",zh:"好",en:"Good"},{han:"雨",tl:"hōo",zh:"雨",en:"Rain"},
 {han:"河",tl:"hô",zh:"河",en:"River"},{han:"愛",tl:"ài",zh:"爱",en:"Love"},
 {han:"食",tl:"tsia̍h",zh:"吃",en:"Eat"},{han:"水",tl:"tsuí",zh:"水",en:"Water"},
 {han:"茶",tl:"tê",zh:"茶",en:"Tea"},{han:"飯",tl:"pn̄g",zh:"饭",en:"Rice"},
 {han:"人",tl:"lâng",zh:"人",en:"Person"},{han:"家己",tl:"ka-kī",zh:"自己",en:"Oneself"},
 {han:"啥物",tl:"siánn-mih",zh:"什么",en:"What"},{han:"佇佗位",tl:"tī tó-uī",zh:"在哪里",en:"Where"},
 {han:"臺灣",tl:"Tâi-uân",zh:"台湾",en:"Taiwan",aliases:["台灣","台湾"]},
 {han:"廈門",tl:"Ē-mn̂g",zh:"厦门",en:"Xiamen",aliases:["厦门"]},
 {han:"泉州",tl:"Tsuân-tsiu",zh:"泉州",en:"Quanzhou"},
 {han:"漳州",tl:"Tsiang-tsiu",zh:"漳州",en:"Zhangzhou"}
];
const marks:Record<string,string>={"́":"2","̀":"3","̂":"5","̌":"6","̄":"7","̍":"8","̋":"9"};
export function numeric(s:string){
 return s.normalize("NFD").replace(/[a-zA-ZəƏ\u0300-\u036fⁿ]+/g,part=>{
  const tone=Array.from(part).find(c=>marks[c]);
  const body=part.replace(/[̀́̂̌̄̍̋]/g,"");
  return body+(tone ? marks[tone] : /[ptkh]$/i.test(body)?"4":"1");
 });
}
export function poj(text: string): string {
  return text
    .split(/(\s+|--|-|[,，。！？；：、!?;:()（）「」])/)
    .map((part) => {
      if (!/[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]/.test(part)) return part;
      let s = part.normalize("NFD");
      s = s.replace(/^Tsh/, "Chh").replace(/^tsh/, "chh");
      s = s.replace(/^Ts/, "Ch").replace(/^ts/, "ch");
      s = s.replace(/([Oo])([\u0300-\u036f]?)[Oo]/g, "$1$2\u0358");
      // 传统白话字 oa / oe 声调落于首字母 o 上（如 guá→góa、buē→bōe、hué→hóe）
      s = s
        .replace(/U([AaEe])([\u0300-\u036f]?)/g, "O$2$1")
        .replace(/u([AaEe])([\u0300-\u036f]?)/g, "o$2$1");
      s = s.replace(/([Ii])([\u0300-\u036f]?)(ng|k)$/i, (_, v, tone, tail) => {
        const mapped = v === "I" ? "E" : "e";
        return `${mapped}${tone}${tail}`;
      });
      s = s.replace(/nn(?=[hptk]?$)/i, "ⁿ");
      return s.normalize("NFC");
    })
    .join("");
}
function key(s:string){
 return s.toLowerCase().normalize("NFD").replace(/o\u0358/g,"oo").replace(/ⁿ/g,"nn").replace(/[\u0300-\u036f\s'’\-0-9]/g,"").replace(/chh/g,"tsh").replace(/ch/g,"ts").replace(/oe/g,"ue").replace(/oa/g,"ua").replace(/eng/g,"ing").replace(/ek/g,"ik");
}
const byKey=new Map<string,Entry[]>(), byWord=new Map<string,Entry>();
function add(e:Entry){
 if(!e.han||!e.tl)return;
 const forms=[e.han,simplify(e.han),e.tl,poj(e.tl),...(e.aliases||[])];
 for(const id of ["amoy","quanzhou","zhangzhou"] as const){
  const local=accentReading(e,id);
  if(local)forms.push(local.tl,poj(local.tl));
 }
 const parts=e.tl.split(/[\s-]+/);
 const han=Array.from(e.han);
 if(parts.length===han.length && parts.length<=6 && parts.length>1){
  for(let i=1;i<parts.length;i++){
   const a=han.slice(0,i).join("")+parts.slice(i).join("");
   const b=parts.slice(0,i).join("")+han.slice(i).join("");
   forms.push(a,b,simplify(a),simplify(b));
  }
 }
 for(const w of [e.han,e.zh,simplify(e.han)])if(!byWord.has(w))byWord.set(w,e);
 for(const f of forms){
  const k=key(f);
  if(!k)continue;
  const rows=byKey.get(k)||[];
  if(!rows.some(r=>r.han===e.han&&r.tl.toLowerCase()===e.tl.toLowerCase()))rows.push(e);
  byKey.set(k,rows);
 }
}
phrases.forEach(add);
everyday.forEach(add);
vocabulary.forEach(add);
export function findWord(w:string):Entry|undefined{const text=w.trim().replace(/[!?。！？.]+$/,"");return byWord.get(text)??supplementalWord(text)}
let loaded=false;
export function readHokkien(input:string,selection=0){
 const dict=getLoadedCompounds();
 if(dict&&!loaded){
  loaded=true;
  for(const [zh,value] of Object.entries(dict.zh)){const [han,tl]=value.split("|");if(han&&tl)add({zh,han,tl})}
 }
 const words:Entry[]=[], missing:string[]=[],choices:Entry[]=[];
 const groups=input.trim().split(/([.,!?;:，。！？；：、\n]+)/).filter(s=>s.trim());
 for(const group of groups){
  if(/^[.,!?;:，。！？；：、\n]+$/.test(group)){words.push({zh:group,tl:group,han:group,en:group});continue}
  const whole=byKey.get(key(group))||byKey.get(key(traditional(group)));
  if(whole){
   const numberForm=(s:string)=>s.toLowerCase().replace(/[\s-]/g,"");
   const normalized=numberForm(/\d/.test(group)?group:numeric(group));
   const ranked=[...whole];
   if(/[0-9\u0300-\u036f]/.test(group.normalize("NFD"))){
    const score=(r:Entry)=>[r.tl,accentReading(r,"amoy")?.tl,accentReading(r,"quanzhou")?.tl,accentReading(r,"zhangzhou")?.tl].some(tl=>tl&&(numberForm(numeric(tl))===normalized||numberForm(numeric(poj(tl)))===normalized))?1:0;
    ranked.sort((a,b)=>score(b)-score(a));
   }
   if(groups.length===1)choices.push(...ranked);
   words.push(ranked[groups.length===1?selection:0]||ranked[0]);continue;
  }
  // Prefer complete phrases. Never turn an unrecognised spelling into a made-up sound.
  const units=group.trim().match(/\p{Script=Han}|[\p{L}\p{M}0-9]+|[^\s-]/gu)||[];
  for(let i=0;i<units.length;){
   let hit:Entry|undefined, n=Math.min(units.length-i,10);
   for(;n>0;n--){
    const form=units.slice(i,i+n).join("");
    const rows=byKey.get(key(form));
    if(!rows&&n>1&&n<=6&&/^\p{Script=Han}+$/u.test(form)){
      hit=supplementalWord(form);if(hit)break;
    }
    if(rows){hit=rows[0];break}
   }
   if(hit){words.push(hit);i+=n;continue}
   const s=units[i++];
   const reading=single(s);
   words.push({han:s,zh:s,tl:reading||regional(s)?.tl||""}); missing.push(s);
  }
 }
 return {words,choices,missing,zh:words.map(w=>w.zh).join(""),han:words.map(w=>w.han).join(""),tl:words.map(w=>w.tl).join(" ").trim(),en:words.length&&words.every(w=>w.en)?words.map(w=>w.en).join(" ").replace(/\s+([。？！?!,.])/g,"$1").replace(/\?([?？])/g,"?"):""};
}

