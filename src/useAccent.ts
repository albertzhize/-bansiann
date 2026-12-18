import {useSyncExternalStore} from "react";
import {stopAllMinnanSpeech} from "./utils/moeDictService";
import type {Accent} from "./accents";

const key = "bansiann:accent";
const listeners = new Set<() => void>();
function initial(): Accent {
  try {
    const id = localStorage.getItem(key);
    if (id === "quanzhou" || id === "zhangzhou") return id;
  } catch { /* Use the session value when storage is blocked. */ }
  return "amoy";
}
let current = initial();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function selectAccent(accent: Accent) {
  if (current === accent) return;
  stopAllMinnanSpeech();
  current = accent;
  try { localStorage.setItem(key, accent); } catch { /* Session only. */ }
  listeners.forEach(notify => notify());
}
export function useAccent() {
  return [useSyncExternalStore(subscribe, () => current), selectAccent] as const;
}
