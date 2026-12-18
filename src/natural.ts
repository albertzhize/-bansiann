import {accentReading,type Accent} from "./accents";
import {everyday,everydayAliases} from "./everyday";
import {supplementalWord} from "./reference";
import {translateMandarinToMinnan} from "./utils/minnanTranslator";
import {corpusTradToSimp as simple,lookupInlineHanzi,lookupMoeHoaBunWord} from "./utils/hanziCorpus";
import {CORE_DICT} from "./data/minnanDictionary";
import {MINNAN_PLACES} from "./data/minnanPlaces";
import {traditional} from "./reference";
const single=(s:string)=>lookupInlineHanzi(s)?.tailo;
const places=MINNAN_PLACES.map(p=>[p.zh,p.hanzi,p.tailo]);
function base(s:string){
 return translateMandarinToMinnan(s,"amoy").tokens.map(t=>({src:t.sourceText,han:t.hanzi,tl:t.tailo,missing:t.source==="unmatched",place:t.source==="place",char:t.source==="char-dict"}));
}
function alternatives(s:string){
 const found=lookupMoeHoaBunWord(s);
 const opts=CORE_DICT.filter(d=>d.zh===s||d.altZh?.includes(s)).map(d=>entry(d.hanzi,d.tailo));
 if(found)opts.push(entry(found.hanzi,found.tailo,"教育部辞典对照","MOE entry"));
 return opts;
}

import {rules,bilingual} from "./phraseRules";
import {readHokkien,findWord,poj,numeric} from "./reading";
export type Style="auto"|"standard"|"casual";

const digits=["khòng","tsi̍t","jī","sann","sì","gōo","la̍k","tshit","peh","káu"];
const units:Record<string,[string,string]>={"年":["年","nî"],"月":["月","gue̍h"],"日":["日","ji̍t"],"号":["號","hō"],"点":["點","tiám"],"点半":["點半","tiám puànn"],"分":["分","hun"],"分钟":["分鐘","hun-tsing"],"秒":["秒","bió"],"张票":["張票","tiunn phiò"],"个人":["个人","ê lâng"],"块钱":["箍","khoo"],"元":["元","guân"],"班":["班","pan"],"次":["擺","pái"],"岁":["歲","huè"],"公里":["公里","kong-lí"]};
function numberReading(raw:string,unit:string){
 const n=Number(raw);
 if(unit==="年"||raw.length>4||raw.startsWith("0"))return Array.from(raw,c=>digits[Number(c)]).join(" ");
 if(n===2&&/^(个人|张票|块钱|点|点半|次|岁)$/.test(unit))return "nn̄g";
 const result:string[]=[];
 for(let power=3;power>=0;power--){
  const digit=Math.floor(n/10**power)%10;
  if(!digit)continue;
  if(power===1&&digit===1&&!result.length)result.push("tsa̍p");
  else result.push(digits[digit]+["","-tsa̍p","-pah","-tshing"][power]);
 }
 return result.join(" ");
}
const aliases:Record<string,string>=Object.fromEntries(Array.from("廈門車站機鐵臺灣轉換後個時點張錢樓傳統話說問員裡麼請謝買賣簡體開關國來這飯終準備為東廣場師醫學陳鄭劉趙網絡軟體發佈報導愛歡遊觀歡見貴電號歲").map((c,i)=>[c,Array.from("厦门车站机铁台湾转换后个时点张钱楼传统话说问员里么请谢买卖简体开关国来这饭终准备为东广场师医学陈郑刘赵网络软体发布报导爱欢游观欢见贵电号岁")[i]]));
const normalize=(s:string)=>Array.from(simple(Array.from(s,c=>everydayAliases[c]||c).join("")),c=>aliases[c]||c).join("");
export const scenes=[
 ["交通广播","Transit",/站台|车站|旅客|乘客|列车|下一站|一站|終點站|终点站|飞机|换乘|上车|下车|机场|火车|地铁|车票|高铁|公交车|码头|登机|列車|廣播|广播|月台|到站/],
 ["正式通知","Notices",/通知|各位|公告|禁止|请注意|通告|务必|暂停开放/],
 ["新闻文章","News",/新闻|记者|报道|表示|据悉|发布|消息/],
 ["旅游出行","Travel",/酒店|景点|旅游|游客|旅行|民宿|旅馆|观光|旅费|行程|护照|行李|订房|住宿/],
 ["商业购物","Shopping",/买|卖|商店|价格|购买|多少钱|付款|订单|商品|购物|账单|帐单|信用卡|发票|零钱/],
 ["餐饮","Dining",/食饭|吃饭|餐厅|点餐|饭店|点菜|喝茶|菜单|早餐|午餐|晚餐|面线糊|沙茶面|结账/],
 ["情感交流","Feelings",/喜欢|想念|爱你|想你|伤心|难过|开心|感情/],
 ["传统文化","Culture",/南音|俗语|文化|庙会|传统|木偶|古厝|庙宇/],
 ["现代科技","Technology",/手机|电脑|科技|网络|软件|人工智能|互联网|网页/],
 ["日常对话","Everyday",/./]
] as const;
export type Choice={han:string;tl:string;why:string;en:string;origin?:string};
export type Part={src:string;pos:string;items:Choice[];id:string;missing?:boolean;approx?:boolean};
export type Saved=Record<string,string>;
export const idOf=(c:Choice)=>c.han+"|"+c.tl;
const indexed=new Map<string,{pos:string;items:Choice[]}>();
for(const row of rules.split("\n")){
 const [zh,pos,...forms]=row.split(";");
 indexed.set(zh,{pos,items:forms.map((f,i)=>{
  const [han,tl,why,en]=f.split("|");
  return {han,tl,why:why||(i?"口语或另一种常见说法":"通用表达"),en:en||(i?"Spoken or alternate form":"General usage")};
 })});
}
for(const {zh,han,tl,en} of everyday){
 if(!indexed.has(zh))indexed.set(zh,{pos:"短语",items:[{han,tl,why:"常用表达",en:en||"Common expression"}]});
}
const trim=(s:string)=>s.trim().replace(/[.?!。？！]+$/g,"").toLowerCase();
export function englishPhrase(s:string){
 const zh=bilingual.find(([en])=>trim(en)===trim(s))?.[1];
 if(!zh)return undefined;
 const end=s.trim().slice(-1);
 return zh+(end==="."?"。":end==="?"?"？":end==="!"?"！":"");
}
export function localReverse(s:string){
 const row=bilingual.find(([, ,han])=>han===trim(s));
 if(row)return {en:row[0],zh:row[1]};
}
const entry=(han:string,tl:string,why="项目词库",en="Local dictionary")=>({han,tl,why,en});
const protectedNames=new Map<string,Choice>();
for(const [name,han,tl] of places)protectedNames.set(simple(name),entry(han,tl,"地名原读","Place name"));
const split=/([，。、！？；：,.?!;:\n“”「」]+)/u;
const pron=/^[\p{Script=Latin}\p{M}\s.,?!'-]+$/u;
const cache=new Map<string,Part[]>();
function unchanged(s:string,kind:string):Part{
 return {src:s,pos:kind,id:"",items:[entry(s,kind==="标点"?s:"","保留原文","Preserved")],missing:kind==="待查"};
}
// Only join consecutive character fallbacks. Never split a translated word, sentence pattern or place.
function compoundAt(raw:ReturnType<typeof base>,start:number){
 let src="",best;
 for(let j=start;j<raw.length&&j<start+6;j++){
  const token=raw[j];
  if(token.place||(!token.char&&!token.missing)||token.src.length!==1)break;
  src+=token.src;
  if(j===start)continue;
  const word=supplementalWord(src)??supplementalWord(normalize(src));
  if(word)best={src,word,end:j};
 }
 return best;
}
function baseParts(s:string):Part[]{
 if(!s)return [];
 const prior=cache.get(s);
 if(prior)return prior;
 const list:Part[]=[];
 for(const chunk of s.match(/\p{Script=Han}+|[^\p{Script=Han}]+/gu)||[]){
  if(!/\p{Script=Han}/u.test(chunk)){list.push(unchanged(chunk,chunk.trim()?"原文":"标点"));continue}
  const raw=base(chunk);
  if(!raw.length){list.push(unchanged(chunk,"待查"));continue}
  const exact=simple(raw.map(x=>x.src).join(""))===simple(chunk);
  if(!exact){
   const missing=raw.some(r=>r.missing);
   list.push({src:chunk,items:[entry(raw.map(r=>r.han).join(""),raw.map(r=>r.tl).join(" "),"整句语序调整","Sentence-level alignment")],pos:"句型",id:"",missing,approx:true});
   continue;
  }
  for(let j=0;j<raw.length;j++){
   const match=compoundAt(raw,j);
   if(match){
    const {src,word,end}=match;
    list.push({src,id:word.zh,pos:"词语",items:[entry(word.han,word.tl,"WikiHan 整词参考音","WikiHan word reading")]});
    j=end;continue;
   }
   const r=raw[j];
   const pos=r.place?"地名":r.missing?"待查":r.char?"字音":"词语";
   const part:Part={src:r.src,pos,items:[entry(r.han||r.src,r.tl)],id:r.src,missing:r.missing||!r.tl};
   if(!r.missing&&!r.place)for(const choice of alternatives(r.src)){
    if(!part.items.some(c=>c.han===choice.han&&c.tl.toLowerCase()===choice.tl.toLowerCase()))part.items.push(choice);
    if(part.items.length===5)break;
   }
   list.push(part);
  }
 }
 if(cache.size>280)cache.delete(cache.keys().next().value!);
 cache.set(s,list);return list;
}
const formal=/交通广播|正式通知|新闻文章|现代科技/;
export function analyze(input:string,style:Style){
 const normalized=normalize(input);
 const scene=scenes.find(([,,re])=>re.test(normalized))||scenes[9];
 const parts:Part[]=[];
 for(const segment of input.split(split)){
  if(!segment)continue;
  if(split.test(segment)){parts.push(unchanged(segment,"标点"));continue}
  const text=normalize(segment);
  if(/把|被|比.{1,6}(更|还|高|大|小|冷|热)/.test(text)&&!/(旅客|车站|下一站)/.test(text)){parts.push(...baseParts(segment));continue}
  const local=scenes.slice(0,-1).find(([,,re])=>re.test(text))||scene;
  const casual=style==="casual"||(style==="auto"&&!formal.test(local[0]));
  let last=0;
  const append=(from:number,to:number)=>parts.push(...baseParts(segment.slice(from,to)));
  for(let i=0;i<text.length;){
   const rest=text.slice(i);
   let key="",pos="",items:Choice[]=[];
   const title=rest.match(/^[《【][^》】]{1,50}[》】]/u)?.[0];
   const name=rest.match(/^(?!我|你|他|她|去|從|从|是|在|到)[\p{Script=Han}]{2,4}(?:有限公司|研究院|大学|医院)/u)?.[0];
   const person=rest.match(/^[陈林王李张黄吴蔡郑谢洪许刘杨赵][\p{Script=Han}]{1,2}(?=先生|女士|老师|教授)/u)?.[0];
   const protectedText=title||person||(name&&!indexed.has(name)?name:"");
   if(protectedText){
    key=protectedText;pos="专名";
    const fixed=Array.from(segment.slice(i,i+key.length),ch=>/\p{Script=Han}/u.test(ch)?traditional(ch):ch).join("");
    items=[entry(fixed,Array.from(fixed,c=>single(c)||"").join(" ").trim(),"保留名称，读音待核","Name preserved, check pronunciation")];
   }
   const number=rest.match(/^([0-9]+)(点半|分钟|张票|块钱|个人|公里|年|月|日|号|分|秒|点|元|班|次|岁)?/);
   if(!key&&number){
    key=number[0];pos="数量";
    const unit=number[2]||"";
    const [label,tl]=units[unit]||["",""];
    items=[entry(number[1]+label,(numberReading(number[1],unit)+" "+tl).trim(),"数字与量词","Numbers and measure words")];
   }
   const time=rest.match(/^([零一二三四五六七八九十两]{1,3})(点半|点钟|点|张票|个人|月|日|年|块钱)/)?.[0];
   for(let n=Math.min(12,rest.length);!key&&n>0;n--){
    const k=rest.slice(0,n),data=indexed.get(k),place=protectedNames.get(k);
    if(!data&&!place)continue;
    if(k==="站台"&&rest.startsWith("站台阶"))continue;
   if(data&&k==="站"&&/^(网站|站点)/.test(text.slice(i-1,i+1)))continue;
    key=k;pos=data?.pos||"地名";items=data?[...data.items]:[place!];
   }
   if(!key&&time){
    key=time;pos="数量";
    const nums:Record<string,string>={零:"khòng",一:"tsi̍t",二:"jī",三:"sann",四:"sì",五:"gōo",六:"la̍k",七:"tshit",八:"peh",九:"káu",十:"tsa̍p",两:"nn̄g"};
    const suffix:Record<string,string>={"点半":"tiám puànn","点钟":"tiám-tsing","点":"tiám","张票":"tiunn phiò","个人":"ê lâng","月":"gue̍h","日":"ji̍t","年":"nî","块钱":"khoo tsînn"};
    const unit=Object.keys(suffix).find(k=>time.endsWith(k))!;
    items=[entry(traditional(time),Array.from(time.slice(0,-unit.length),c=>nums[c]).join(" ")+" "+suffix[unit])];
   }
   if(!key){i+=String.fromCodePoint(text.codePointAt(i)!).length;continue}
   append(last,i);
   const before=text.slice(0,i);
   let prefer=casual&&items.length>1?1:0;
   if(key==="站"){
    const isAction=/^(站[稳好直住到在着起来]|站$)/.test(rest)&&(!before||/[你我他她请要来去别敢得直]/.test(before))&&!/一站/.test(text);
    prefer=isAction||(!before&&!/交通广播/.test(local[0])&&/^站[了得在着好]/.test(rest))?1:0;
    if(prefer)pos="动词";
   }
   if(["谢谢","不想","下个月","下班","车站","火车站","乘客","朋友"].includes(key)&&style==="auto")prefer=0;
   if(key==="旅客"&&local[0]==="交通广播")prefer=0;
   if(key==="不要"||key==="不要下车")prefer=/[我他她]$/.test(before)?1:0;
   if(key==="放下")prefer=/放下(心|感情|过去|执念)/.test(rest)?1:0;
   if(key==="各位"&&/各位旅客/.test(text))prefer=0;
   if(key==="酒店"&&/喝酒|酒吧/.test(text))items.unshift(entry("酒店","tsiú-tiàm"));
   if(prefer>0&&items[prefer])items.unshift(...items.splice(prefer,1));
   parts.push({src:segment.slice(i,i+key.length),pos,items,id:key,missing:pos==="专名"});
   last=i+=key.length;
  }
  append(last,text.length);
 }
 return {parts,scene};
}
export function localReading(choice:Choice,accent:Accent){
 const entry=findWord(choice.han);
 return accentReading(entry?.han===choice.han&&entry.tl===choice.tl?entry:choice,accent);
}
// Without a playback profile, preserve the lexical reading for dictionary use.
export function compose(parts:Part[],picks:Saved={},pref:Saved={},context="",accent?:Accent){
 const baseChoices=parts.map((p,i)=>p.items.find(x=>idOf(x)===(picks[i]||pref[context+"|"+p.id]))||p.items[0]);
 const readings=baseChoices.map((c,i)=>!accent||parts[i].missing||parts[i].approx?undefined:localReading(c,accent));
 const choices=baseChoices.map((c,i)=>readings[i]?{...c,tl:readings[i]!.tl}:c);
 const han=choices.map(c=>c.han).join("");
 const tl=choices.map(c=>c.tl).filter(Boolean).join(" ").replace(/\s+--/g,"--").replace(/\s+([。！？；，、：,.!?;:])/g,"$1").replace(/[ \t]+/g," ").trim();
 return {baseChoices,readings,choices,han,tl,poj:poj(tl),numeric:numeric(tl)};
}
export function transcribe(text:string,parts:Part[]){
 const known=new Map<string,Choice>();
 for(const p of parts)for(const item of p.items)if(item.tl&&p.pos!=="标点"&&!known.has(item.han))known.set(item.han,item);
 const result:Part[]=[];
 for(let i=0;i<text.length;){
  let hit:Choice|undefined;
  for(let n=Math.min(25,text.length-i);n>0&&!hit;n--){
   const key=text.slice(i,i+n);
   hit=known.get(key);
   if(!hit){
    const word=findWord(key);
    if(word?.han===key)hit=entry(key,word.tl);
   }
  }
  const src=hit?.han||String.fromCodePoint(text.codePointAt(i)!);
  if(!hit&&/^[0-9]$/.test(src))hit=entry(src,numberReading(src,""));
  if(!hit&&/\p{Script=Han}/u.test(src)){
   const tl=single(src)||readHokkien(src).tl;
   if(tl&&pron.test(tl))hit=entry(src,tl);
  }
  result.push(hit?{src,pos:"编辑",items:[hit],id:src}:unchanged(src,/^[\s\p{P}]$/u.test(src)?"标点":"待查"));
  i+=src.length;
 }
 return result;
}

