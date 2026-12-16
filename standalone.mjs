import fs from "node:fs";
const variant=fs.existsSync("public/data/hanzi-atlas.json")?"Gemini":"Claude";
let html=fs.readFileSync("dist/index.html","utf8").replace(/<link\s+[^>]*fonts\.(googleapis|gstatic)[^>]*>/g,"");
for(const folder of ["images","data"]){
 if(!fs.existsSync("public/"+folder)) continue;
 for(const file of fs.readdirSync("public/"+folder)){
  const src="/"+folder+"/"+file;
  const uri="data:"+(folder==="data"?"application/json":"image/jpeg")+";base64,"+fs.readFileSync("public"+src).toString("base64");
  const from=folder==="data"?'fetch(".'+src+'")':(variant==="Gemini"?".":"")+src;
  if(!html.includes(from))throw Error("Unresolved "+src);
  html=html.replaceAll(from,folder==="data"?'fetch("'+uri+'")':uri);
 }
}
if(html.includes('src="/images/')||html.includes('fetch("./data/')||html.includes("api.deepseek.com")||html.includes("localhost:11434"))throw Error("external dependencies");
const dest="../闽南话-"+variant+"-自然版.html";
fs.writeFileSync(dest,html);
console.log(dest,fs.statSync(dest).size);

