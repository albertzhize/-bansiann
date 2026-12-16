import added from "./data/addedReadings.json";
// Sources, transformations and licensing in EXTRA-NOTICES.txt.
import rows from "./data/regions.json";
import glosses from "./data/definitions.json";
import forms from "./data/aliases.json";
export type RegionRow={tl?:string;x?:string;q?:string;z?:string;tw?:string};
const data:Record<string, RegionRow>=rows;
const aliases:Record<string,string>=forms;
const definitions:Record<string,string>=glosses;
export function traditional(word:string){return Array.from(word,ch=>aliases[ch]||ch).join("")}
export function regional(word:string){return data[word]||data[traditional(word)]}
export function definition(char:string){return definitions[char]||definitions[traditional(char)]}
const charReadings:Record<string,string[]>=added.chars;
const compounds:Record<string,string[]>=added.words;
const written=new Map<string,string>();
for(const [zh,[han]] of Object.entries(compounds))if(han!==zh)written.set(han,zh);

export function supplementalWord(form:string){
 const zh=written.get(form)??form;
 if(!Object.prototype.hasOwnProperty.call(compounds,zh))return;
 const [han,tl]=compounds[zh];
 return {zh,han,tl};
}
export function fallback(char:string){
 const tl=regional(char)?.tl;
 if(tl)return {hanzi:traditional(char),tailo:tl};
 const row=charReadings[char]??charReadings[traditional(char)];
 return row?{hanzi:row[0],tailo:row[1]}:null;
}

