/* ScrollTour — GSAP ScrollTrigger scrubs one long camera track through the
   whole portfolio. Scrolling back plays it backwards; every stop has HTML text. */
import * as THREE from "../../vendor/three.module.min.js";
import { gsap, ScrollTrigger } from "../core/gsap.js";
import { h, px, btn } from "../ui/dom.js";
import { settings } from "../core/state.js";
import { makePose, aim } from "../player/camera.js";
import { Track } from "./track.js";
import { LOC } from "../world/layout.js";

export const TOUR_KEYS = [
  [0.000, 206, 72, 238, 126, 14, 122], [0.045, 158, 64, 250, 120, 14, 132], [0.075, 108, 46, 214, 104, 16, 136],
  [0.105, 101, 30, 166, 78, 18, 134], [0.13, 91, 22, 138.5, 66, 19.5, 134], [0.15, 79, 18.6, 134, 62, 18.4, 134.4], [0.163, 71, 17.8, 134, 58.6, 17.8, 136.2], [0.178, 64.2, 17.9, 135.6, 58.4, 17.85, 136.5], [0.19, 63.6, 18.3, 133.2, 58, 18.4, 130], [0.2, 67, 17.9, 134, 58, 18, 133.6],
  [0.21, 75, 18.6, 134, 60, 18.4, 134], [0.224, 92, 27, 122, 98, 20, 90], [0.238, 112, 29, 106, 126, 22, 84], [0.25, 130, 23.6, 97, 134, 22.4, 76], [0.262, 134, 21.6, 90, 134, 21.4, 74], [0.27, 134, 21.4, 85, 133, 21.2, 72], [0.281, 139.2, 21.7, 77.4, 129, 20.9, 69], [0.292, 134.6, 21.9, 79.6, 133.6, 21.2, 68], [0.302, 134, 21.5, 87, 134, 21.4, 74],
  [0.316, 140, 27, 97, 165, 20, 103], [0.333, 151.5, 20.6, 106, 163, 19.4, 96], [0.355, 159, 20.4, 102, 163.4, 19.4, 112], [0.376, 171.5, 20.4, 106.2, 180, 19.4, 96], [0.397, 176.6, 20.4, 102, 181, 19.4, 112], [0.418, 188.5, 20.8, 106.4, 200, 19.8, 96], [0.438, 194.6, 20.4, 102, 199, 19.4, 112], [0.457, 206.4, 19.8, 103.4, 220, 18.6, 104.4],
  [0.473, 209.4, 21.8, 119, 204, 18.8, 134], [0.488, 206.6, 20.4, 140.2, 199, 19.4, 131], [0.505, 189, 20.4, 139.8, 181, 19.4, 131], [0.522, 170.8, 20.4, 139.6, 163, 19.4, 131], [0.54, 157.4, 20.4, 137, 166, 19.2, 147], [0.555, 154, 27, 146, 180, 19, 170],
  [0.572, 172, 25.5, 153, 187, 19, 176], [0.59, 184, 20.6, 161, 187, 19, 180], [0.604, 174, 25, 156, 150, 24, 174], [0.624, 158, 21.4, 157.4, 148, 25, 171], [0.644, 148.4, 19, 161.4, 148, 18.8, 176],
  [0.662, 161, 24, 163, 165, 20, 196], [0.678, 163.4, 23, 182, 168, 19, 204], [0.692, 168, 18.8, 194, 168, 18, 210], [0.706, 168, 17.7, 200.5, 168, 17.6, 211], [0.722, 168.6, 17.9, 205.6, 168, 17.6, 211.4], [0.737, 167.4, 17.8, 204.4, 168, 17.6, 211.4], [0.748, 168, 17.7, 199, 168, 17.7, 210],
  [0.761, 158, 23, 189, 130, 19, 198], [0.775, 133, 19.4, 184.4, 128, 17.6, 198], [0.786, 128, 17, 189.4, 128, 17, 202], [0.796, 128, 16.9, 193.6, 128, 17, 203], [0.81, 131.4, 17.5, 197.4, 129.6, 16.9, 203], [0.826, 124.8, 17.5, 197.4, 125.6, 16.9, 203], [0.838, 128, 16.9, 193.8, 128, 17, 203], [0.848, 128, 17, 189.2, 128, 17.2, 201],
  [0.862, 119, 21, 184, 102, 16, 200], [0.88, 106, 19.4, 196, 88, 15, 209], [0.9, 97.6, 17, 204, 79, 15, 209], [0.922, 88.4, 16.6, 212.4, 78, 15.2, 209], [0.94, 84, 20, 219, 70, 20, 204], [0.957, 76, 28, 212, 46, 27, 191], [0.976, 66, 29.4, 203, 44, 29, 189], [1.0, 60.4, 26.6, 196.6, 42, 30.6, 187.6],
];
const HOURS = new Track([[0, 9], [0.3, 11.2], [0.55, 14.4], [0.75, 16.2], [0.88, 17.2], [0.96, 18.0], [1, 18.25]].map(([t, v]) => [t, v]));
const LEN = 1900; // scroll length in vh

export class Tour {
  constructor(app, root) {
    this.app = app; this.track = new Track(TOUR_KEYS); this.p = { v: 0 }; this.pose = makePose(); this.look = new THREE.Vector3(); this.on = false; const d = app.data, P = Object.fromEntries(d.projects.map((p) => [p.id, p]));
    const card = (kicker, title, ...kids) => h("article.stop", {}, kicker && h("small", {}, kicker), px(title, "h2"), ...kids), more = (label, spec) => btn(label, () => app.showPanel(spec), { cls: "btn--main" });
    this.chapters = [
      { id: "home", at: 0, to: 0.1, label: "Island", el: card("Guided tour", "YaxDev World", h("p.lead", {}, `I am ${d.name}.`), h("p", {}, d.intro), h("p.scrollhint", {}, h("i"), "Scroll to fly")) },
      { id: "house", at: 0.115, to: 0.2, label: "About", el: card(LOC.house.name, "About me", h("p.lead", {}, d.lead), more("More about me", { type: "about" })) },
      { id: "lab", at: 0.235, to: 0.305, label: "Skills", el: card(LOC.lab.name, "Skills", h("ul.logos", {}, d.skills.map((s) => h("li", {}, h("button", { type: "button", title: s.name, "aria-label": s.name, on: { click: () => app.showPanel({ type: "tech", name: s.name }) } }, h("img", { src: s.logo, alt: "" }))))), more("Skill matrix", { type: "skills" })) },
      ...[["lts", 0.322, 0.345], ["idmaker", 0.345, 0.366], ["ibis", 0.366, 0.387], ["naturodoc", 0.387, 0.408], ["hnvs", 0.408, 0.428], ["rfv", 0.428, 0.447], ["lmbs", 0.447, 0.47], ["yaxdedal", 0.478, 0.497], ["christine", 0.497, 0.514], ["mlgcl", 0.514, 0.531], ["hsashs", 0.531, 0.552]].filter(([id]) => P[id]).map(([id, at, to], i) => { const p = P[id]; return { id: i ? null : "city", at, to, label: i ? null : "Projects", card: true, el: card(`Project City, ${i + 1} of ${d.projects.length}`, p.name, h("p", {}, [p.category, p.year].filter(Boolean).join(" · ")), p.award && h("p.award", {}, p.award), more("Explore project", { type: "project", id })) }; }),
      { id: "academy", at: 0.565, to: 0.6, label: "Education", el: card(LOC.academy.name, "Education", h("ul.mini-line", {}, d.education.map((e) => h("li", {}, h("strong", {}, e.title), h("span", {}, [e.sub, e.date].filter(Boolean).join(" · "))))), more("Full education", { type: "education" })) },
      { id: "tower", at: 0.606, to: 0.655, label: "Experience", el: card(LOC.tower.name, "Experience", h("ul.mini-line", {}, d.experience.map((e) => h("li", {}, h("strong", {}, e.title), h("span", {}, [e.sub, e.date].filter(Boolean).join(" · "))))), more("Career timeline", { type: "experience" })) },
      { id: "hall", at: 0.675, to: 0.75, label: "Achievements", el: card(LOC.hall.name, d.achievements[0]?.title || "Achievements", d.achievements[0] && h("p", {}, `${d.achievements[0].project.fullName || d.achievements[0].project.name}, ${d.achievements[0].project.year}`), more("View the trophy", { type: "award" })) },
      { id: "library", at: 0.768, to: 0.85, label: "Blog", el: card(LOC.library.name, "Blog", h("ul.mini-line", {}, d.posts.map((p) => h("li", {}, h("button", { type: "button", on: { click: () => app.openPost(p.id) } }, p.title))))) },
      { id: "community", at: 0.872, to: 0.945, label: "Feedback", el: card(LOC.community.name, "Community", h("p", {}, "Read what people say, or leave a message on the board."), h("div.row", {}, more("Testimonials", { type: "testimonials" }), btn("Leave feedback", () => app.showPanel({ type: "feedback" })))) },
      { id: "comms", at: 0.958, to: 1.01, label: "Contact", el: card(LOC.comms.name, "Let's talk", h("p.mail", {}, d.email), h("div.row", {}, btn("Write an email", null, { href: d.mailto, cls: "btn--main" }), d.github && btn("GitHub", null, { href: d.github }), d.linkedin && btn("LinkedIn", null, { href: d.linkedin })), h("div.row", {}, btn("Explore on your own", () => app.leaveTour(true), { ic: "person" }), btn("Fly again", () => this.jump(0)))) },
    ];
    this.scroll = h("div.tour__scroll", { tabindex: "0", role: "region", "aria-label": "Guided tour. Scroll, or use the arrow keys, to move the camera." }, h("div.tour__len", { style: `height:${LEN}vh` })); this.cards = h("div.tour__cards", {}, this.chapters.map((c) => c.el)); this.bar = h("i"); this.navs = this.chapters.filter((c) => c.id).map((c) => { const b = h("button", { type: "button", on: { click: () => this.jump(c.at + (c.card ? 0.012 : (c.to - c.at) * 0.45)) } }, h("i"), h("span", {}, c.label)); b.c = c; return b; });
    this.el = h("section.tour", { "aria-label": "Guided tour" }, this.scroll, this.cards, h("nav.tour__nav", { "aria-label": "Tour chapters" }, this.navs), h("div.tour__bar", {}, this.bar), h("div.tour__top", {}, btn("Exit tour", () => app.leaveTour(false), { ic: "close" }), btn("Walk from here", () => app.leaveTour(true), { ic: "person" }))); root.append(this.el); this.el.inert = true;
    // the wheel should also work while the pointer is over a card or a button
    this.el.addEventListener("wheel", (e) => { if (!this.scroll.contains(e.target)) this.scroll.scrollTop += e.deltaY; }, { passive: true }); this.cards.addEventListener("touchstart", (e) => { this.ty = e.touches[0].clientY; }, { passive: true }); this.cards.addEventListener("touchmove", (e) => { const y = e.touches[0].clientY; this.scroll.scrollTop += (this.ty - y) * 1.4; this.ty = y; }, { passive: true });
  }
  start(at = 0) {
    this.on = true; this.el.classList.add("is-on"); this.el.inert = false; this.p.v = at; this.scroll.scrollTop = at * (this.scroll.scrollHeight - this.scroll.clientHeight); this.tw = gsap.fromTo(this.p, { v: 0 }, { v: 1, ease: "none", paused: true }); this.st = ScrollTrigger.create({ animation: this.tw, scroller: this.scroll, trigger: this.scroll.firstChild, start: "top top", end: "bottom bottom", scrub: settings.reducedMotion ? true : 0.9, invalidateOnRefresh: true }); ScrollTrigger.refresh(); if (at) { this.st.scroll(at * this.st.end); this.land(); } this.scroll.focus({ preventScroll: true }); this.sync(true);
  }
  stop() { this.on = false; this.el.classList.remove("is-on"); this.el.inert = true; this.st?.kill(); this.tw?.kill(); this.st = null; for (const c of this.chapters) c.el.classList.remove("is-on"); }
  /** finish the scrub easing at once (there is none when motion is reduced) */
  land() { this.st.update(); const t = this.st.getTween?.(); if (typeof t?.progress === "function") t.progress(1); }
  async jump(v) { if (!this.st) return; const y = v * this.st.end, far = Math.abs(v - this.p.v) > 0.09; if (far) { await this.app.fade(true, 0.25); this.st.scroll(y); this.land(); this.p.v = v; this.sync(true); await new Promise((r) => setTimeout(r, 120)); this.app.fade(false, 0.4); } else gsap.to(this.scroll, { scrollTop: y, duration: 1.2, ease: "power2.inOut" }); }
  get here() { return this.chapters.filter((c) => c.id && c.at <= this.p.v + 0.008).pop()?.id || "home"; }
  sync() { const v = this.p.v; this.bar.style.transform = `scaleX(${v})`; for (const c of this.chapters) { const on = v >= c.at - 0.006 && v < c.to; if (c.on !== on) { c.on = on; c.el.classList.toggle("is-on", on); c.el.inert = !on; } } const h_ = this.here; for (const b of this.navs) { if (b.c.id === h_) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); } }
  update() { const o = this.track.at(this.p.v), P = this.pose; P.pos.set(o[0], o[1], o[2]); aim(P, this.look.set(o[3], o[4], o[5])); P.fov = 58; this.sync(); this.app.world.env.setTime(HOURS.at(this.p.v)[0], true); return P; }
}
