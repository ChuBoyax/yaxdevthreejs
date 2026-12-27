/* Shared state: a tiny event bus, saved settings and saved exploration progress.
   Everything persists in localStorage under one key and degrades to in-memory
   when storage is blocked. */
const handlers = new Map();
export const bus = {
  on(type, fn) { if (!handlers.has(type)) handlers.set(type, new Set()); handlers.get(type).add(fn); return () => handlers.get(type).delete(fn); },
  emit(type, detail) { handlers.get(type)?.forEach((fn) => { try { fn(detail); } catch (e) { console.error(`[world] ${type} handler failed`, e); } }); },
};

const KEY = "yaxdev_world_v1";
const prefersReduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const isTouch = matchMedia("(pointer: coarse)").matches && !matchMedia("(any-pointer: fine)").matches;

const defaults = {
  settings: {
    quality: "auto", volume: 0.7, muted: false, ambience: true, footsteps: true,
    reducedMotion: prefersReduced, sensitivity: 1, invertY: false, distance: 7,
    cycle: true, minimap: true, hints: true,
    hoodie: "#1c2029", accent: "#59c6ff", backpack: true,
  },
  progress: { visited: [], achievements: [], badges: [], projects: [], posts: [], tech: [], eggs: [], intro: false, tutorial: false, best: 0 },
};
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY)) || {}, out = {};
    for (const part of ["settings", "progress"]) {
      out[part] = { ...structuredClone(defaults[part]) };
      for (const k in defaults[part]) if (s[part] && typeof s[part][k] === typeof defaults[part][k] && Array.isArray(s[part][k]) === Array.isArray(defaults[part][k])) out[part][k] = s[part][k];
    }
    return out;
  } catch { return structuredClone(defaults); }
}
const state = load();
let timer = 0;
export function save() {
  clearTimeout(timer);
  timer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: progress lasts for this visit */ } }, 150);
}
export const settings = state.settings;
export const progress = state.progress;
export function setSetting(k, v) { if (settings[k] === v) return; settings[k] = v; save(); bus.emit("setting", { key: k, value: v }); }
/** add to a progress list; returns true the first time */
export function mark(list, id) { if (progress[list].includes(id)) return false; progress[list].push(id); save(); return true; }
export function resetProgress() { Object.assign(progress, structuredClone(defaults.progress), { intro: true, tutorial: true }); save(); bus.emit("progress-reset"); }
