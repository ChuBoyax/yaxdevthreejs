/* DiscoveryManager — places visited, world achievements and hidden badges.
   Purely for fun: nothing professional is ever locked behind it. */
import { bus, progress, mark, save } from "../core/state.js";
import { LOCATIONS, locationAt } from "../world/layout.js";

export const ACHIEVEMENTS = [
  { id: "first-steps", name: "First Steps", hint: "Go for a short walk." },
  { id: "meet-dev", name: "Meet the Developer", hint: "Use the computer in the Developer's House." },
  { id: "tech", name: "Technology Explorer", hint: "Inspect five pedestals in the lab.", of: 5, now: () => progress.tech.length },
  { id: "hunter", name: "Project Hunter", hint: "Open five projects.", of: 5, now: () => progress.projects.length },
  { id: "bookworm", name: "Bookworm", hint: "Open two articles.", of: 2, now: () => progress.posts.length },
  { id: "explorer", name: "Island Explorer", hint: "Find five floating badges.", of: 5, now: () => progress.badges.length },
  { id: "all-places", name: "Discovered All Locations", hint: "Set foot in every landmark.", of: LOCATIONS.length, now: () => progress.visited.length },
  { id: "debugger", name: "Bug Squasher", hint: "???", secret: true },
  { id: "falls", name: "Behind the Falls", hint: "???", secret: true },
  { id: "summit", name: "High Ground", hint: "???", secret: true },
  { id: "tiny", name: "Attention to Detail", hint: "???", secret: true },
];

export class Discovery {
  constructor(world) {
    this.world = world; this.place = null; this.t = 0; this.walked = 0; this.lx = null; this.syncBadges();
    bus.on("open", ({ type, id, name }) => { if (type === "about") this.award("meet-dev"); if (type === "project" && mark("projects", id) && progress.projects.length >= 5) this.award("hunter"); if (type === "post" && mark("posts", id) && progress.posts.length >= 2) this.award("bookworm"); if (type === "tech" && mark("tech", name) && progress.tech.length >= 5) this.award("tech"); });
    bus.on("egg", (id) => { mark("eggs", id); if (["debugger", "falls", "summit", "tiny"].includes(id)) this.award(id); }); bus.on("progress-reset", () => { this.place = null; this.syncBadges(); });
  }
  syncBadges() { this.world.badges.forEach((m) => { m.visible = !progress.badges.includes(m.userData.i); }); }
  award(id) { if (mark("achievements", id)) { const a = ACHIEVEMENTS.find((x) => x.id === id); bus.emit("achievement", a); bus.emit("progress"); } }
  visit(l) { if (!mark("visited", l.id)) return; bus.emit("discovered", l); bus.emit("progress"); if (progress.visited.length === LOCATIONS.length) setTimeout(() => this.award("all-places"), 2600); }
  update(dt, b) {
    if (this.lx !== null && b.ground) { this.walked += Math.min(2, Math.hypot(b.x - this.lx, b.z - this.lz)); if (this.walked > 14) this.award("first-steps"); } this.lx = b.x; this.lz = b.z;
    this.t -= dt; if (this.t > 0) return; this.t = 0.2; const l = locationAt(b.x, b.z); if (l !== this.place) { this.place = l; bus.emit("place", l); if (l) this.visit(l); }
    for (const m of this.world.badges) if (m.visible && Math.hypot(m.position.x - b.x, m.position.z - b.z) < 1.5 && Math.abs(m.position.y - b.y - 0.9) < 2) { m.visible = false; mark("badges", m.userData.i); save(); bus.emit("badge", progress.badges.length); bus.emit("progress"); if (progress.badges.length >= 5) this.award("explorer"); }
  }
}
export const completion = (badges = 10) => Math.round(((progress.visited.length + progress.achievements.length + progress.badges.length) / (LOCATIONS.length + ACHIEVEMENTS.length + badges)) * 100);
