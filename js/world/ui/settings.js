/* Settings panel: graphics, time of day, sound, camera, avatar. */
import { h, px, btn } from "./dom.js";
import { settings, setSetting, isTouch } from "../core/state.js";
import { PRESETS } from "../core/performance.js";
import { TIME_PRESETS } from "../world/environment.js";

const seg = (name, opts, get, set) => { const g = h("div.seg", { role: "radiogroup", "aria-label": name }); const paint = () => [...g.children].forEach((b) => { const on = b.dataset.v === String(get()); b.setAttribute("aria-checked", String(on)); }); g.append(...opts.map(([v, l]) => h("button", { type: "button", role: "radio", "data-v": v, on: { click: () => { set(v); paint(); } } }, l))); paint(); return g; };
const toggle = (label, key, note) => { const i = h("input", { type: "checkbox", checked: !!settings[key], on: { change: () => setSetting(key, i.checked) } }); return h("label.tog", {}, i, h("i"), h("span", {}, label, note && h("small", {}, note))); };
const range = (label, key, min, max, step, fmt) => { const out = h("output", {}, fmt(settings[key])), i = h("input", { type: "range", min: String(min), max: String(max), step: String(step), value: String(settings[key]), on: { input: () => { setSetting(key, +i.value); out.textContent = fmt(+i.value); } } }); return h("label.rng", {}, h("span", {}, label), i, out); };
const swatches = (label, key, colors) => { const g = h("div.sw", { role: "radiogroup", "aria-label": label }); const paint = () => [...g.children].forEach((b) => b.setAttribute("aria-checked", String(b.dataset.v === settings[key]))); g.append(...colors.map(([c, n]) => h("button", { type: "button", role: "radio", "aria-label": n, title: n, "data-v": c, style: `--c:${c}`, on: { click: () => { setSetting(key, c); paint(); } } }))); paint(); return h("div.swrow", {}, h("span", {}, label), g); };
const pct = (v) => `${Math.round(v * 100)}%`;

export function settingsPanel(app) {
  const status = h("p.note"), tick = () => { const p = app.perf; if (p) status.textContent = `Running ${PRESETS[p.tier].label.toLowerCase()}${p.auto ? " (auto)" : ""}, about ${Math.round(p.fps)} FPS.`; }; tick(); const t = setInterval(tick, 800);
  const nearest = () => Object.entries(TIME_PRESETS).find(([, v]) => Math.abs((app.world.env.target ?? app.world.env.time) - v) < 0.4)?.[0];
  return { where: "Settings", unmount: () => clearInterval(t), kids: [h("div.panel__head", {}, px("Settings", "h2")),
    h("section.cat", {}, h("h3", {}, "Graphics"), seg("Graphics quality", [["auto", "Auto"], ...Object.entries(PRESETS).map(([k, v]) => [k, v.label])], () => settings.quality, (v) => setSetting("quality", v)), status),
    h("section.cat", {}, h("h3", {}, "Time of day"), seg("Time of day", Object.keys(TIME_PRESETS).map((k) => [k, k[0].toUpperCase() + k.slice(1)]), nearest, (v) => app.world.env.setTime(TIME_PRESETS[v])), toggle("Let time pass", "cycle", "A full day takes 15 minutes")),
    h("section.cat", {}, h("h3", {}, "Sound"), range("Volume", "volume", 0, 1, 0.05, pct), toggle("Mute everything", "muted"), toggle("Island ambience", "ambience"), toggle("Footsteps", "footsteps")),
    h("section.cat", {}, h("h3", {}, "Camera and motion"), range("Look sensitivity", "sensitivity", 0.3, 2.5, 0.1, (v) => `${v.toFixed(1)}×`), toggle("Invert vertical look", "invertY"), toggle("Reduce motion", "reducedMotion", "Cuts replace camera flights"), !isTouch && toggle("Show control hints", "hints"), toggle("Show minimap", "minimap")),
    h("section.cat", {}, h("h3", {}, "Your character"), swatches("Hoodie", "hoodie", [["#1c2029", "Black"], ["#1d3557", "Navy"], ["#7a2530", "Maroon"], ["#2f6b4f", "Forest"], ["#e8e2d2", "Cream"]]), swatches("Accent", "accent", [["#59c6ff", "Blue"], ["#ffb43a", "Mango"], ["#ff6f91", "Pink"], ["#6ee7a0", "Mint"]]), toggle("Backpack", "backpack")),
    h("div.row", {}, btn("Controls", () => app.showPanel({ type: "help" })), btn("Discoveries", () => app.showPanel({ type: "discoveries" })), btn("Classic Portfolio", () => app.toClassic()))] };
}
