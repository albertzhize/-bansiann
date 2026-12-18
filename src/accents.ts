import { CORE_DICT } from "./data/minnanDictionary";
import { MINNAN_PLACES } from "./data/minnanPlaces";
import type { DialectAccentId } from "./data/minnanData";
import { regional, traditional } from "./reference";

export type Accent = DialectAccentId;
// Regional variants are for study only. Playback always uses the common Xiamen profile.
export const PLAYBACK_ACCENT = "amoy" as const;
export type PlaybackAccent = typeof PLAYBACK_ACCENT;
export type Reading = {han: string; tl: string; x?: string; q?: string; z?: string};
export const regionOf = (id: Accent) => id === "quanzhou" ? "q" : id === "zhangzhou" ? "z" : "x";
export const accentName = (id: Accent, en = false) => ({
  amoy: en ? "Common / Xiamen" : "通行／厦门腔",
  quanzhou: en ? "Quanzhou" : "泉州腔",
  zhangzhou: en ? "Zhangzhou" : "漳州腔",
})[id];

// Compare complete words, retaining lexical tones. Some WikiHan place names
// retain the capitalized POJ initial Ch(h) in otherwise converted data.
const tailo = (s: string) => s.normalize("NFC").replace(/\bChh/g, "Tsh").replace(/\bCh/g, "Ts");
const key = (s: string) => tailo(s).toLowerCase().replace(/[\s-]+/g, "-");
const index = new Map<string, Reading>();
for (const row of [...CORE_DICT, ...MINNAN_PLACES]) {
  if (!row.quanzhou && !row.zhangzhou) continue;
  const id = row.hanzi + "|" + key(row.tailo);
  const prior = index.get(id);
  index.set(id, {han:row.hanzi, tl:row.tailo, q:row.quanzhou || prior?.q, z:row.zhangzhou || prior?.z});
}

export function accentReading(word: Reading, accent: Accent) {
  const {han, tl} = word;
  if (!tl || !/^\p{Script=Han}+$/u.test(han)) return;
  const id = regionOf(accent);
  const form = traditional(han);
  const base = key(tl);
  const explicit = word[id] || index.get(han+"|"+base)?.[id] || index.get(form+"|"+base)?.[id];
  if (explicit && !explicit.includes("/")) return {tl:explicit, source:"dictionary" as const};

  const row = regional(han);
  const candidate = row?.[id];
  if (!row || !candidate || !/^[\p{Script=Latin}\p{M} ⁿ-]+$/u.test(candidate)) return;
  // Do not silently select a heteronym, change a word's sense, or assemble
  // unattested phrases from individual character pronunciations.
  const refs = [row.x, row.tw, row.tl, row.q, row.z];
  if (!refs.some(r => r && !r.includes("/") && key(r) === base)) return;
  if (Array.from(han).length === 1 && ![row.x, row.tw, candidate].some(r => r && key(r) === base)) return;
  if (key(candidate).split("-").length !== base.split("-").length) return;
  if (id === "x" && Array.from(han).length === 1 && key(candidate) !== base) return;
  return {tl:key(candidate) === base ? tl : tailo(candidate), source:"WikiHan" as const};
}

export function playbackTailo(word: Reading) {
  return accentReading(word, PLAYBACK_ACCENT)?.tl ?? word.tl;
}

export function placeReading(place: {hanzi:string;tailo:string;quanzhou?:string;zhangzhou?:string}, accent: Accent) {
  return accentReading({han:place.hanzi,tl:place.tailo,q:place.quanzhou,z:place.zhangzhou}, accent);
}
