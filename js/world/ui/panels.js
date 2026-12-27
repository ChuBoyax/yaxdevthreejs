/* Content panels. Every word shown here comes from PortfolioData (which reads
   the classic page), so both versions of the site always say the same thing. */
import { h, px, btn, trap } from "./dom.js";
import { bus, progress, resetProgress } from "../core/state.js";
import { LOC, LOCATIONS } from "../world/layout.js";
import { ACHIEVEMENTS, completion } from "../interact/discovery.js";
import { settingsPanel } from "./settings.js";
import { puzzlePanel } from "./puzzle.js";

const ext = { ic: "open" }, hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const facts = (rows) => h("dl.facts", {}, rows.filter(([, v]) => v && v.length !== 0).map(([k, v]) => h("div", {}, h("dt", {}, k), h("dd", {}, v))));
const para = (t, cls) => t && h(`p${cls ? "." + cls : ""}`, {}, t);

export class Panels {
  constructor(app, root) {
    this.app = app; this.data = app.data; this.open_ = null; this.back = [];
    this.el = h("section.panel", { role: "dialog", "aria-modal": "true", "aria-labelledby": "panelTitle", tabindex: "-1" });
    this.where = h("span.panel__where"); this.x = h("button.sq", { type: "button", "aria-label": "Close", icon: "close", on: { click: () => app.closePanel() } }); this.prev = h("button.sq", { type: "button", "aria-label": "Previous", icon: "left" }); this.next = h("button.sq", { type: "button", "aria-label": "Next", icon: "right" });
    this.body = h("div.panel__body"); this.el.append(h("header.panel__bar", {}, this.where, h("span.panel__nav", {}, this.prev, this.next), this.x), this.body); root.append(this.el); this.el.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); app.escape(); } else trap(e, this.el); });
  }
  get isOpen() { return !!this.open_; }
  show(spec) {
    const make = this[spec.type]; if (!make) return false; this.unmount?.(); this.unmount = null; this.nav = null; const c = make.call(this, spec); this.open_ = spec; this.where.textContent = c.where || "YaxDev World"; this.el.className = `panel panel--${spec.type}${c.wide ? " is-wide" : ""}`; this.body.replaceChildren(...c.kids.filter(Boolean)); this.body.scrollTop = 0; this.unmount = c.unmount;
    for (const [b, f] of [[this.prev, c.prev], [this.next, c.next]]) { b.hidden = !f; b.onclick = f || null; if (f?.label) b.setAttribute("aria-label", f.label); }
    const t = this.body.querySelector("h2"); if (t) t.id = "panelTitle"; requestAnimationFrame(() => { this.el.classList.add("is-open"); this.el.focus({ preventScroll: true }); }); bus.emit("open", spec); return true;
  }
  hide() { if (!this.open_) return; this.unmount?.(); this.unmount = null; this.open_ = null; this.el.classList.remove("is-open"); }
  /** link to another panel (keeps the camera where it is) */
  link(label, spec, o) { return btn(label, () => this.app.showPanel(spec), o); }
  goto(label, place, o) { return btn(label, () => this.app.travelTo(place), { ic: "compass", ...o }); }

  // ---------- projects ----------
  project({ id }) {
    const list = this.data.projects, i = Math.max(0, list.findIndex((p) => p.id === id)), p = list[i], at = (n) => list[(i + n + list.length) % list.length], step = (n) => Object.assign(() => this.app.openProject(at(n).id), { label: `${n > 0 ? "Next" : "Previous"} project: ${at(n).name}` });
    return { where: `Project City  ·  ${i + 1} of ${list.length}`, wide: true, prev: step(-1), next: step(1), kids: [
      h("figure.shot", {}, h("img", { src: p.image, alt: `${p.name} interface`, loading: "eager" })),
      h("div.panel__head", {}, px(p.name, "h2"), p.fullName && p.fullName !== p.name ? para(p.fullName, "sub") : null, p.award && h("p.award", {}, h("span", { icon: "trophy" }), p.award)),
      para(p.description, "lead"),
      facts([["Category", p.category], ["Year", p.year], ["Built with", p.stack.join(", ")], ["Live at", hostOf(p.url)]]),
      h("div.row", {}, p.url && btn("Visit live project", null, { href: p.url, cls: "btn--main", ...ext }), this.link("All projects", { type: "projects" })),
      h("button.nextup", { type: "button", on: { click: step(1) } }, h("img", { src: at(1).image, alt: "", loading: "lazy" }), h("span", {}, h("small", {}, "Next building"), h("strong", {}, at(1).name)), h("i", { icon: "right" })) ] };
  }
  projects() { return { where: LOC.city.name, wide: true, kids: [h("div.panel__head", {}, px("Projects", "h2"), para(`${this.data.projects.length} buildings, ${this.data.projects.length} real projects.`, "sub")), h("ul.plist", {}, this.data.projects.map((p) => h("li", {}, h("button", { type: "button", on: { click: () => this.app.openProject(p.id) } }, h("img", { src: p.image, alt: "", loading: "lazy" }), h("span", {}, h("strong", {}, p.name), h("small", {}, [p.category, p.year].filter(Boolean).join(" · ")), p.award && h("em", {}, p.award))))))] }; }

  // ---------- about ----------
  about() {
    const d = this.data; return { where: LOC.house.name, kids: [h("div.who", {}, h("img", { src: "images/opt/dedalb.webp", alt: `Portrait of ${d.name}` }), h("div", {}, px(d.name, "h2"), para(d.role, "sub"), d.location && para(d.location, "sub"))), para(d.lead, "lead"), d.summary !== d.lead && para(d.summary),
      h("div.two", {}, d.focus.length && h("div", {}, h("h3", {}, "Focus"), h("ul.ticks", {}, d.focus.map((x) => h("li", {}, x)))), d.currently.length && h("div", {}, h("h3", {}, "Currently"), h("ul.ticks", {}, d.currently.map((x) => h("li", {}, x))))),
      h("div.row", {}, this.goto("Go see the projects", "city", { cls: "btn--main" }), this.link("Work experience", { type: "experience" }), this.link("Contact", { type: "contact" }))] };
  }
  welcome() { const d = this.data; return { where: LOC.plaza.name, kids: [h("div.panel__head", {}, px("Hello!", "h2")), para(`I am ${d.name}.`, "lead"), para(d.intro), para("Every section of the portfolio is a real place on this island. Walk there, or jump straight in:"), h("ul.places", {}, LOCATIONS.filter((l) => l.id !== "plaza").map((l) => h("li", {}, h("button", { type: "button", on: { click: () => this.app.travelTo(l.id) } }, h("strong", {}, l.name), h("small", {}, l.label)))))] }; }
  gallery() { const l = [["programmer", "Working on code"], ["highangle", "The workspace from above"], ["itopa", "At the desk"], ["dedalb", this.data.name]]; return { where: LOC.house.name, kids: [h("div.panel__head", {}, px("On the wall", "h2")), h("div.gallery", {}, l.map(([k, a]) => h("img", { src: `images/opt/${k}.webp`, alt: a, loading: "lazy" })))] }; }

  // ---------- skills ----------
  skills() {
    const d = this.data; return { where: LOC.lab.name, kids: [h("div.panel__head", {}, px("Skill matrix", "h2"), para("Pick any technology to see where it shows up in the work.", "sub")),
      ...d.skillCategories.map((c) => h("section.cat", {}, h("h3", {}, c.name), h("ul.techs", {}, c.items.map((n) => { const s = d.skills.find((x) => x.name.toLowerCase() === n.toLowerCase()); return h("li", {}, s ? h("button", { type: "button", on: { click: () => this.app.showPanel({ type: "tech", name: s.name }) } }, h("img", { src: s.logo, alt: "" }), s.name) : h("span", {}, n)); }))))] };
  }
  tech({ name }) {
    const d = this.data, list = d.skills, i = Math.max(0, list.findIndex((s) => s.name === name)), s = list[i], e = d.evidence(s.name), step = (n) => { const t = list[(i + n + list.length) % list.length]; return Object.assign(() => this.app.openTech(t.name), { label: `${n > 0 ? "Next" : "Previous"}: ${t.name}` }); }, none = !e.work.length && !e.projects.length && !e.posts.length;
    return { where: LOC.lab.name, prev: step(-1), next: step(1), kids: [h("div.techhead", {}, h("img", { src: s.logo, alt: "" }), h("div", {}, px(s.name, "h2"), s.category && para(s.category, "sub"))),
      e.projects.length ? h("section.cat", {}, h("h3", {}, "Projects built with it"), h("ul.techs", {}, e.projects.map((p) => h("li", {}, h("button", { type: "button", on: { click: () => this.app.openProject(p.id) } }, p.name))))) : null,
      e.work.length ? h("section.cat", {}, h("h3", {}, "At work"), e.work.map((w) => h("blockquote.quote", {}, w.text, h("cite", {}, w.at)))) : null,
      e.posts.length ? h("section.cat", {}, h("h3", {}, "Written about in"), h("ul.links", {}, e.posts.map((p) => h("li", {}, h("button", { type: "button", on: { click: () => this.app.openPost(p.id) } }, p.title))))) : null,
      none && para(`${s.name} is part of the day-to-day toolkit${s.category ? ` under ${s.category.toLowerCase()}` : ""}.`), h("div.row", {}, this.link("Full skill matrix", { type: "skills" }))] };
  }

  // ---------- history ----------
  timeline(list, only) { return h("ol.line", {}, list.map((e, i) => h("li", { class: only === i ? "is-on" : "" }, h("time", {}, e.date), h("h3", {}, e.title), para(e.sub, "sub"), e.bullets.length ? h("ul", {}, e.bullets.map((b) => h("li", {}, b))) : null))); }
  experience({ index }) { return { where: LOC.tower.name, kids: [h("div.panel__head", {}, px("Experience", "h2")), this.timeline(this.data.experience, index), h("div.row", {}, this.link("Education", { type: "education" }), this.goto("Visit Project City", "city"))] }; }
  education({ index }) { return { where: LOC.academy.name, kids: [h("div.panel__head", {}, px("Education", "h2")), this.timeline(this.data.education, index), h("div.row", {}, this.link("Work experience", { type: "experience" }))] }; }
  award() { const a = this.data.achievements; return { where: LOC.hall.name, kids: [h("div.panel__head", {}, px("Achievements", "h2")), ...a.map((x) => h("section.prize", {}, h("span", { icon: "trophy" }), h("h3", {}, x.title), para(`${x.project.fullName || x.project.name}, ${x.project.year}`, "sub"), h("img", { src: x.project.image, alt: `${x.project.name} interface` }), btn(`Explore ${x.project.name}`, () => this.app.openProject(x.project.id), { cls: "btn--main" })))] }; }

  // ---------- résumé: the page's own document, plus the untouched owner gate ----------
  resume() { const doc = document.querySelector(".resume__doc")?.cloneNode(true); doc?.querySelectorAll("#resumeBtn, .resume__btn").forEach((e) => e.remove()); doc?.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id")); return { where: LOC.archive.name, wide: true, kids: [h("div.panel__head", {}, px("Résumé".normalize("NFD").replace(/[\u0300-\u036f]/g, ""), "h2")), doc, h("div.row.row--stick", {}, btn("Download PDF (owner only)", () => this.app.openGate(), { ic: "lock" }), this.link("Contact", { type: "contact" }))] }; }

  // ---------- community ----------
  testimonials() { const t = this.data.testimonials(); return { where: LOC.community.name, kids: [h("div.panel__head", {}, px("Testimonials", "h2"), para("Approved messages from visitors and clients.", "sub")), t?.length ? h("ul.notes", {}, t.map((x) => h("li", {}, h("span.stars", { role: "img", "aria-label": `${x.rating} out of 5 stars` }, "★".repeat(x.rating)), h("blockquote", {}, x.message), h("p", {}, h("strong", {}, x.name), x.role && h("small", {}, x.role))))) : para("No approved messages are loaded right now. The board refreshes when the feedback service is reachable."), h("div.row", {}, this.link("Leave feedback", { type: "feedback" }, { cls: "btn--main" }))] }; }
  feedback() { // the real form is moved in, so its validation and submit handler keep working
    const form = document.querySelector(".tm__form-wrap"), home = form?.parentNode, mark = document.createComment("feedback form"); if (form) { home.insertBefore(mark, form); form.classList.add("is-in"); } return { where: LOC.community.name, kids: [h("div.panel__head", {}, px("Feedback", "h2")), form], unmount: () => { if (form) mark.replaceWith(form); } };
  }
  contact() { const d = this.data, copy = btn("Copy email", async () => { try { await navigator.clipboard.writeText(d.email); copy.querySelector(".btn__t").textContent = "Copied"; } catch { bus.emit("toast", { title: d.email }); } }); return { where: LOC.comms.name, kids: [h("div.panel__head", {}, px("Contact", "h2"), para("Open channel. Pick whichever you like.", "sub")), h("p.mail", {}, d.email), h("div.row", {}, btn("Write an email", null, { href: d.mailto, cls: "btn--main", ...ext }), copy), h("div.row", {}, d.github && btn("GitHub", null, { href: d.github, ...ext }), d.linkedin && btn("LinkedIn", null, { href: d.linkedin, ...ext })), d.location && facts([["Based in", d.location], ["Website", d.site]])] }; }

  // ---------- extras ----------
  puzzle() { return puzzlePanel(this.app); }
  settings() { return settingsPanel(this.app); }
  blog() { return { where: LOC.library.name, kids: [h("div.panel__head", {}, px("Articles", "h2"), para(this.data.blogTagline, "sub")), h("ul.posts", {}, this.data.posts.map((p) => h("li", {}, h("button", { type: "button", on: { click: () => this.app.openPost(p.id) } }, h("small", {}, [p.category, p.date, p.read].filter(Boolean).join(" · ")), h("strong", {}, p.title), h("span", {}, p.excerpt)))))] }; }
  discoveries() {
    const total = this.app.world.badges.length, done = completion(total); return { where: "Exploration log", kids: [h("div.panel__head", {}, px("Discoveries", "h2"), para("Just for fun. Everything in the portfolio is open to you either way.", "sub")), h("div.meter", { role: "progressbar", "aria-valuenow": String(done), "aria-valuemin": "0", "aria-valuemax": "100", "aria-label": "Exploration progress" }, h("i", { style: `width:${done}%` }), h("b", {}, `${done}%`)),
      facts([["Places", `${progress.visited.length} of ${LOCATIONS.length}`], ["Badges", `${progress.badges.length} of ${total}`], ["Projects opened", `${progress.projects.length} of ${this.data.projects.length}`], ["Articles read", `${progress.posts.length} of ${this.data.posts.length}`]]),
      h("ul.ach", {}, ACHIEVEMENTS.map((a) => { const got = progress.achievements.includes(a.id); return h("li", { class: got ? "is-got" : "" }, h("span", { icon: got ? "check" : "lock" }), h("div", {}, h("strong", {}, a.secret && !got ? "Hidden discovery" : a.name), h("small", {}, got ? "Unlocked" : a.secret ? "Keep exploring." : a.of ? `${a.hint} (${Math.min(a.of, a.now())}/${a.of})` : a.hint))); })), h("div.row", {}, btn("Reset progress", () => { resetProgress(); this.app.showPanel({ type: "discoveries" }); }, { cls: "btn--quiet" }))] };
  }
  help() { const k = (...a) => a.map((x) => h("kbd", {}, x)); const rows = [["Move", k("W", "A", "S", "D")], ["Look", "Click the world, then move the mouse (or drag)"], ["Jump / swim up", k("Space")], ["Sprint", k("Shift")], ["Interact", k("E")], ["Map and fast travel", k("M")], ["Talk to Yax AI", k("T")], ["First person", k("F")], ["Wave / sit", k("Q", "C")], ["Camera distance", "Mouse wheel"], ["Pause", k("Esc")]]; return { where: "How to play", kids: [h("div.panel__head", {}, px("Controls", "h2")), facts(rows)] }; }
}
