/* Entry point: loads the 3D world only when it is wanted, reports progress, and
   falls back to the classic portfolio if anything goes wrong. */
const html = document.documentElement, $ = (id) => document.getElementById(id), root = $("world"), loader = $("worldLoader");
let app = null, loading = null, cancelled = false, dead = false;

const remember = (m) => { try { localStorage.setItem("yaxdev_mode", m); } catch { /* storage blocked */ } };
const script = (src) => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => no(new Error(`could not load ${src}`)); document.head.append(s); });
function progress(f, label) { const v = Math.round(f * 100); $("worldBar").style.transform = `scaleX(${f})`; $("worldBar").parentElement.setAttribute("aria-valuenow", v); if (label) $("worldStep").textContent = label; }

function notice(text) { const n = document.createElement("div"); n.className = "wnote"; n.setAttribute("role", "status"); n.textContent = text; document.body.append(n); setTimeout(() => n.classList.add("is-on"), 50); setTimeout(() => { n.classList.remove("is-on"); setTimeout(() => n.remove(), 500); }, 7000); }

export function showClassic(section, save = true) {
  cancelled = true; app?.stop(); html.classList.remove("mode-world"); html.classList.add("mode-classic"); if (save) remember("classic"); document.body.classList.remove("no-scroll");
  requestAnimationFrame(() => { const el = section && $(section); if (el) el.scrollIntoView({ behavior: "instant", block: "start" }); else window.scrollTo(0, 0); window.dispatchEvent(new Event("resize")); });
}

async function load() {
  // start the big downloads now; modules below only run once GSAP is in place
  for (const u of ["js/vendor/three.module.min.js", "js/world/app.js", "js/world/world/world.js"]) { const l = document.createElement("link"); l.rel = "modulepreload"; l.href = u; document.head.append(l); }
  progress(0.01, "Loading the island"); if (!window.gsap) await script("js/vendor/gsap.min.js"); if (!window.ScrollTrigger) await script("js/vendor/ScrollTrigger.min.js");
  const [{ App }, { bus }] = await Promise.all([import("./app.js"), import("./core/state.js")]); const a = new App(root); await a.init(progress); a.leave = (s) => showClassic(s); bus.on("fatal", () => { dead = true; showClassic(null, false); notice("The 3D world stopped because the graphics driver reset, so here is the classic portfolio."); }); return a;
}
export async function enterWorld() {
  if (dead) { remember("world"); location.assign(`${location.pathname}?mode=world`); return; } // a crashed world needs a fresh page
  html.classList.remove("mode-classic"); html.classList.add("mode-world"); cancelled = false; remember("world"); window.scrollTo(0, 0);
  try {
    if (!app) { loader.classList.remove("is-done"); loading = loading || load(); app = await loading; }
    if (cancelled) return; app.start(); if (location.hostname === "localhost") window.__app = app; app.setMode("menu"); app.rig.drive(() => app.menuPose()); app.menu.show(!app.shown); app.shown = true; loader.classList.add("is-done");
    const to = new URLSearchParams(location.search).get("to"); if (to && !app.linked) { app.linked = true; if (to === "tour") app.startTour(); else app.travelTo(to); }
  } catch (e) { console.error("[world]", e); loading = null; app = null; dead = true; showClassic(null, false); notice("The 3D world could not start on this device, so here is the classic portfolio."); }
}
$("worldSkip").addEventListener("click", () => showClassic());
document.querySelectorAll("[data-enter-world]").forEach((b) => b.addEventListener("click", () => { $("menuToggle")?.classList.contains("is-open") && $("menuToggle").click(); enterWorld(); }));
if (html.classList.contains("mode-world")) enterWorld(); else if (html.classList.contains("no-webgl")) notice("Your browser does not support the 3D world, so here is the classic portfolio.");
