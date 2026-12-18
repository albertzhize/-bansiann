import { Converter } from "opencc-js/cn2t";
import { useSyncExternalStore } from "react";

export type SiteLanguage = "zh-CN" | "zh-TW" | "en";
const preference = "bansiann:language";

export function readLanguage(): SiteLanguage {
  if (location.hash.toLowerCase() === "#en") return "en";
  const query = new URLSearchParams(location.search).get("lang");
  if (query === "zh-TW" || query === "zh-CN" || query === "en") return query;
  try {
    const saved = localStorage.getItem(preference);
    if (saved === "zh-TW" || (saved === "en" && !location.hash)) return saved;
  } catch { /* Storage can be disabled. */ }
  return "zh-CN";
}

function subscribe(refresh: () => void) {
  window.addEventListener("popstate", refresh);
  window.addEventListener("hashchange", refresh);
  return () => {
    window.removeEventListener("popstate", refresh);
    window.removeEventListener("hashchange", refresh);
  };
}

export function useLanguage() {
  return useSyncExternalStore(subscribe, readLanguage);
}

export function languageURL(lang: SiteLanguage) {
  const url = new URL(location.href);
  url.searchParams.set("lang", lang);
  if (lang === "en") url.hash = "en";
  else if (url.hash.toLowerCase() === "#en") url.hash = "overview";
  return url.href;
}

export function changeLanguage(lang: SiteLanguage) {
  // Preserve the previous language on Back even when the original URL had no query.
  if (!new URLSearchParams(location.search).has("lang")) {
    history.replaceState(history.state, "", languageURL(readLanguage()));
  }
  try { localStorage.setItem(preference, lang); } catch { /* URL still works. */ }
  history.pushState(null, "", languageURL(lang));
  window.dispatchEvent(new PopStateEvent("popstate"));
}

// Keep conversion outside the dictionary, speech and editing pipelines.
let convert: ReturnType<typeof Converter> | undefined;
export function taiwan(text: string) {
  if (!/\p{Script=Han}/u.test(text)) return text;
  convert ??= Converter({ from: "cn", to: "twp" });
  return convert(text)
    .replace(/數字檔案/g, "數位檔案")
    .replace(/識別場景/g, "辨識情境")
    .replace(/檢測語言/g, "偵測語言")
    .replace(/資料非遺/g, "資料與非遺")
    .replace(/普通話/g, "華語")
    .replace(/地道口語/g, "道地口語")
    .replace(/對比譯文/g, "比較譯文")
    .replace(/恢復預設/g, "還原預設")
    .replace(/線上翻譯不可用/g, "無法使用線上翻譯");
}

export function displayChinese(text: string) {
  return readLanguage() === "zh-TW" ? taiwan(text) : text;
}

// Translate only display nodes. Keep React's nodes and event handlers intact,
// and restore the original string only if it is still the one we rendered.
export function localizePage(root: HTMLElement) {
  const attrs = ["title", "placeholder", "aria-label", "alt", "aria-description"];
  const originals = new WeakMap<Node, Map<string, [string, string]>>();
  function render(node: Node, attribute: string, restore: boolean) {
    const value = attribute ? (node as Element).getAttribute(attribute) : node.nodeValue;
    if (!value) return;
    const saved = originals.get(node)?.get(attribute);
    if (restore ? saved?.[1] !== value : saved?.[1] === value) return;
    const next = restore ? saved![0] : taiwan(value);
    if (next === value) return;
    if (!restore) {
      if (!originals.has(node)) originals.set(node, new Map());
      originals.get(node)!.set(attribute, [value, next]);
    }
    if (attribute) (node as Element).setAttribute(attribute, next);
    else node.nodeValue = next;
  }
  function visit(node: Node, restore = false) {
    if (node.nodeType === Node.TEXT_NODE) {
      render(node, "", restore);
    } else if (node instanceof Element && !node.matches('[translate="no"],script,style')) {
      for (const name of attrs) if (node.hasAttribute(name)) render(node, name, restore);
      if (!node.matches("textarea,[contenteditable=true]")) {
        node.childNodes.forEach(child => visit(child, restore));
      }
    }
  }
  visit(root);
  const observer = new MutationObserver(records => {
    observer.disconnect();
    for (const record of records) {
      const target = record.target;
      const parent = target instanceof Element ? target : target.parentElement;
      if (!parent || !root.contains(parent) || parent.closest('[translate="no"],script,style,[contenteditable=true]')) continue;
      if (record.attributeName) render(target, record.attributeName, false);
      else if (!parent.closest("textarea")) {
        if (record.type === "characterData") visit(target);
        else record.addedNodes.forEach(child => { if (child.parentNode === target) visit(child); });
      }
    }
    observe();
  });
  function observe() {
    observer.observe(root, {childList: true, characterData: true, subtree: true, attributeFilter: attrs});
  }
  observe();
  return () => { observer.disconnect(); visit(root, true); };
}
