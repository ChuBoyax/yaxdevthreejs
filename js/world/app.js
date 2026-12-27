/* GameManager — owns the renderer, the loop and the current mode, and connects
   player, camera, interactions, panels, map, tour and Yax AI to each other. */
import * as THREE from "../vendor/three.module.min.js";
import { gsap } from "./core/gsap.js";
import { bus, settings, progress, isTouch } from "./core/state.js";
import { readPortfolio } from "./core/data.js";
import { loadImages } from "./core/assets.js";
import { Performance } from "./core/performance.js";
import { AudioManager } from "./core/audio.js";
import { World } from "./world/world.js";
import { TIME_PRESETS } from "./world/environment.js";
import { LOC, locationAt } from "./world/layout.js";
import { U } from "./engine/materials.js";
import { B } from "./engine/blocks.js";
import { smooth } from "./engine/noise.js";
import { Body } from "./player/physics.js";
import { Character } from "./player/character.js";
import { PlayerCamera, CameraRig, makePose, aim } from "./player/camera.js";
import { Input, TouchControls } from "./player/input.js";
import { Interactions } from "./interact/interactions.js";
import { Companion } from "./interact/companion.js";
import { Travel } from "./interact/travel.js";
import { Discovery } from "./interact/discovery.js";
import { matchCommand, SUGGESTIONS, SECTION_PLACE } from "./interact/commands.js";
import { Hud } from "./ui/hud.js";
import { MapUI } from "./ui/map.js";
import { Menu } from "./ui/menu.js";
import { Panels } from "./ui/panels.js";
import { h, btn, px, trap } from "./ui/dom.js";
import { playIntro } from "./cinematic/intro.js";
import { Tour } from "./cinematic/tour.js";

const PLACE_SECTION = { plaza: "home", house: "about", lab: "resume", city: "projects", academy: "resume", tower: "experience", hall: "projects", library: "blog", archive: "resume", community: "testimonials", comms: "contact" };

export class App {
  constructor(root) { this.root = root; this.mode = "loading"; this.running = false; this.houseOn = false; this.chatOpen = false; this.overlay = null; this.closedAt = 0; this.wish = {}; }

  async init(progressCb) {
    this.data = readPortfolio(); const { data } = this, map = { brand: "images/opt/logo/yaxdevlogo.webp" }; for (const s of [...data.projects.map((p) => p.image), ...data.skills.map((s) => s.logo), ...["programmer", "highangle", "itopa", "dedalb"].map((k) => `images/opt/${k}.webp`)]) if (s) map[s] = s;
    this.canvas = h("canvas.world__c", { "aria-hidden": "true" }); this.root.append(this.canvas); const canvas = this.canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", stencil: false }); const r = this.renderer; if (!r.capabilities.isWebGL2) throw new Error("WebGL2 unavailable");
    r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.CustomToneMapping; r.setSize(innerWidth, innerHeight, false); canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.stop(); bus.emit("fatal", "The graphics context was lost."); });
    const images = await loadImages(map, (f) => progressCb(f * 0.18, "Unpacking the portfolio"));
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 2600); this.scene.add(this.camera);
    this.world = new World(this.scene, r, data, images); await this.world.build((f, l) => progressCb(0.18 + f * 0.74, l)); progressCb(0.94, "Waking Yax");
    const { grid, colliders } = this.world; this.body = new Body(grid, colliders); this.body.place(128, 16, 140); this.cam = new PlayerCamera(grid, colliders); this.rig = new CameraRig(this.camera); this.char = new Character(this.scene); this.audio = new AudioManager(); this.interactions = new Interactions(this.world, this.scene); this.discovery = new Discovery(this.world); this.companion = new Companion(this, this.scene); this.travel = new Travel(this);
    this.playerPose = (dt) => this.cam.update(dt, this.body, this.moving, this.wish.run && this.moving, this.input.locked); this.veil = h("div.veil"); this.skipB = btn("Skip", () => this.skipR?.(), { cls: "skip" }); this.skipB.hidden = true;
    this.hud = new Hud(this, this.root); this.mapUI = new MapUI(this, this.root); this.menu = new Menu(this, this.root); this.tour = new Tour(this, this.root); this.panels = new Panels(this, this.root); this.root.append(this.veil, this.skipB); this.pauseUI();
    this.input = new Input(canvas); this.input.pick = (x, y) => this.pickRobot(x, y); if (isTouch) this.root.classList.add("is-touch"); this.touch = new TouchControls(this.input, canvas, this.hud.touch); this.perf = new Performance(r, this.world); this.wire(); this.world.env.auto = settings.cycle;
    this.char.onStep = (run) => this.audio.step(this.surface(), run); this.world.life.onDoor = () => { if (this.mode === "play") this.audio.play("door"); };
    this.setMode("menu"); this.rig.drive(() => this.menuPose()); this.tick(0.016); progressCb(0.98, "Opening the gates"); if (r.compileAsync) await r.compileAsync(this.scene, this.camera).catch(() => {}); r.shadowMap.needsUpdate = true; r.render(this.scene, this.camera); progressCb(1, "Welcome");
  }

  // ---------- modes ----------
  setMode(m) { this.mode = m; this.root.dataset.mode = m; this.hud.show(m === "play"); const chat = document.querySelector(".ai"); if (chat) chat.inert = m !== "play"; if (m !== "play" && this.chatOpen) this.toggleChat(false); this.interactions.drop(); }
  menuPose() { const t = (this.menuT = (this.menuT || 0) + (this.dt || 0)), a = 0.94 + Math.sin(t * 0.045) * 0.2, tall = innerWidth < innerHeight, R = tall ? 178 : 148, P = this._mp || (this._mp = makePose()); P.pos.set(128 + Math.sin(a) * R, 62 + Math.sin(t * 0.07) * 5, 126 + Math.cos(a) * R); const rx = Math.cos(a), rz = -Math.sin(a), off = tall ? 0 : -46; aim(P, this._ml || (this._ml = new THREE.Vector3())); this._ml.set(128 + rx * off, tall ? 26 : 12, 122 + rz * off); aim(P, this._ml); P.fov = 48; return P; }
  toMenu() { this.hidePause(); this.closePanel(true); this.input.enable(false); this.setMode("menu"); this.rig.to(() => this.menuPose(), 2.2, { ease: "power2.inOut", arc: 10 }); this.menu.show(); }
  async enter() { if (this.mode !== "menu") return; this.menu.hide(); if (this.played || progress.intro) { this.setMode("travel"); await this.rig.to(this.playerPose, 2.4, { ease: "power2.inOut", arc: 12 }); } else await playIntro(this); this.begin(); }
  begin() { this.played = true; this.rig.drive(this.playerPose); this.setMode("play"); this.input.enable(true); this.hud.tutorial(); const n = this.greeted; this.greeted = true; if (!n) setTimeout(() => this.mode === "play" && !this.chatOpen && this.companion.say(isTouch ? "Hi, I'm Yax AI! Tap me if you need a guide." : "Hi, I'm Yax AI! Press T if you need a guide.", 7), 900); }
  startTour(at = 0) { this.menu.hide(); this.hidePause(); this.closePanel(true); this.input.enable(false); this.envBefore = [this.world.env.time, this.world.env.auto]; this.world.env.auto = false; this.setMode("tour"); this.char.visible = false; this.tour.start(at); this.rig.to(() => this.tour.update(), 1.8, { ease: "power2.inOut" }); }
  async leaveTour(walk) {
    const at = this.tour.here; this.world.env.auto = settings.cycle; if (!walk) { this.tour.stop(); this.char.visible = true; this.toMenu(); return; } await this.fade(true, 0.3); this.tour.stop(); this.char.visible = true; const l = LOC[{ home: "plaza" }[at] || at] || LOC.plaza; this.body.place(l.spawn[0], this.world.grid.ground(l.spawn[0], l.spawn[1]), l.spawn[1]); this.char.yaw = l.spawn[2]; this.cam.snap(this.body.x, this.body.y, this.body.z, l.spawn[2]); this.companion.warp(); progress.intro = true; this.begin(); this.fade(false, 0.5);
  }

  // ---------- interactions ----------
  focusPose(hot) { const P = makePose(); if (hot.cam) { P.pos.set(hot.cam.x, hot.cam.y, hot.cam.z); aim(P, new THREE.Vector3(hot.look.x, hot.look.y, hot.look.z)); P.fov = 52; } return P; }
  interact() {
    if (this.mode !== "play") return; if (this.sitting) { this.stand(); return; } const hot = this.interactions.current; if (!hot) return; const d = hot.data, a = this.audio, L = this.world.life; this.char.gesture("interact"); this.char.yaw = Math.atan2(hot.pos.x - this.body.x, hot.pos.z - this.body.z);
    if (d.type === "map") this.openMap(); else if (d.type === "radio") a.radio(); else if (d.type === "switch") { this.houseOn = !this.houseOn; a.play("switch"); } else if (d.type === "secretdoor") { L.secretOpen = !L.secretOpen; a.play("door"); if (L.secretOpen) { a.play("secret"); bus.emit("egg", "devroom"); bus.emit("toast", { kicker: "Secret found", title: "Hidden dev room" }); } }
    else if (d.type === "sit") this.sit(d); else if (d.type === "minimonument") { a.play("secret"); bus.emit("egg", "tiny"); bus.emit("toast", { kicker: "Easter egg", title: "Tiny monument", text: "Same logo, one quarter of the budget." }); }
    else if (d.type === "secretlab") { a.play("secret"); bus.emit("egg", "falls"); this.companion.say("You found my charging station! Please don't tell the other robots.", 6); this.char.gesture("wave"); } else if (d.type === "vista") this.vista(); else if (d.type === "post") this.openPost(d.id, hot); else if (d.type === "vault") this.focus(hot, () => this.openGate()); else if (d.type === "mail") this.focus(hot, () => this.showPanel({ type: "contact" })); else this.focus(hot, () => this.showPanel(d));
  }
  /** turn the camera to an object, then reveal its content */
  async focus(hot, then, arc = 0) {
    this.input.enable(false); this.setMode("focus"); this.audio.play("open"); this.focusHot = hot; if (hot?.cam) { this.rig.offset(...this.panelShift()); const p = this.rig.to((() => { const P = this.focusPose(hot); return () => P; })(), arc ? 1.7 : 1.15, { arc }); this.bodyHidden = this.inWay(hot); then(); await p; } else then();
  }
  inWay(hot) { const c = hot.cam, l = hot.look, dx = l.x - c.x, dz = l.z - c.z, n = dx * dx + dz * dz || 1, k = Math.max(-0.2, Math.min(1, ((this.body.x - c.x) * dx + (this.body.z - c.z) * dz) / n)); return Math.hypot(this.body.x - c.x - dx * k, this.body.z - c.z - dz * k) < 1.3; }
  panelShift() { return innerWidth < 860 ? [0, 0.27] : [Math.min(0.26, 330 / innerWidth), 0]; }
  hotOf(id) { return this.world.hotspots.find((x) => x.id === id); }
  showPanel(spec) {
    if (this.mode === "play") { this.input.enable(false); this.setMode("focus"); this.audio.play("open"); } if (!this.panels.isOpen) this.returnFocus = document.activeElement; this.hidePause(); this.panels.show(spec); this.root.classList.add("has-panel"); const s = { project: "projects", projects: "projects", about: "about", skills: "resume", tech: "resume", experience: "experience", education: "resume", award: "projects", resume: "resume", testimonials: "testimonials", feedback: "testimonials", contact: "contact", blog: "blog" }[spec.type]; if (s) this.tell("yax:section", { id: s }); if (spec.type === "project") this.tell("yax:project", { name: this.data.projects.find((p) => p.id === spec.id)?.name });
  }
  closePanel(silent) {
    const was = this.panels.isOpen; this.panels.hide(); this.root.classList.remove("has-panel"); this.rig.offset(0, 0); if (was && !silent) this.audio.play("close"); if (silent) { this.bodyHidden = false; return; } if (this.mode === "focus") this.back(); else if (this.mode === "tour") this.tour.scroll.focus({ preventScroll: true }); else if (this.returnFocus?.isConnected) this.returnFocus.focus?.({ preventScroll: true });
  }
  async back() { const far = this.camera.position.distanceTo(this.cam.t); this.rig.to(this.playerPose, far > 24 ? 1.6 : 0.85, { arc: far > 24 ? 12 : 0 }).then(() => { this.bodyHidden = false; }); setTimeout(() => { this.bodyHidden = false; }, 380); this.setMode("play"); this.input.enable(true); this.focusHot = null; }
  /** panel + a camera visit to the thing itself when it can be seen from here */
  visit(hot, spec) { const from = this.mode; if (hot?.cam && (from === "play" || from === "focus")) { const d = Math.hypot(hot.pos.x - this.body.x, hot.pos.z - this.body.z), cd = Math.hypot(hot.pos.x - this.camera.position.x, hot.pos.z - this.camera.position.z), out = this.world.grid.lightAt(hot.cam.x, hot.cam.y, hot.cam.z)[0] > 0.95 && this.world.grid.lightAt(this.camera.position.x, this.camera.position.y, this.camera.position.z)[0] > 0.95; if (d < 16 || out) { this.focus(hot, () => this.showPanel(spec), out && cd > 9 ? Math.min(16, cd * 0.4) : 0); return; } } this.showPanel(spec); }
  openProject(id) { const near = this.hotOf(`project:${id}`), tot = this.hotOf(`totem:${id}`), inside = near && this.focusHot === near; this.visit(inside ? near : tot, { type: "project", id }); }
  openTech(name) { this.visit(this.hotOf(`tech:${name}`), { type: "tech", name }); }
  openPost(id, hot) {
    const go = () => { bus.emit("open", { type: "post", id }); this.tell("yax:section", { id: "blog" }); document.querySelector(`.blog__link[data-post="${id}"]`)?.click(); }; if (hot && this.mode === "play") { this.focus(hot, () => { this.bookFly(hot); setTimeout(go, settings.reducedMotion ? 0 : 950); }); this.rig.offset(0, 0, 0); } else { if (this.mode === "play") { this.input.enable(false); this.setMode("focus"); } this.panels.hide(); this.root.classList.remove("has-panel"); this.rig.offset(0, 0); go(); }
  }
  bookFly(hot) { const i = this.data.posts.findIndex((p) => p.id === hot.data.id), m = this.world.life.bookM.find((b) => b.userData.i === i); if (!m || settings.reducedMotion) return; const y0 = m.userData.y, r = m.rotation.x; gsap.timeline().to(m.userData, { y: y0 + 0.28, duration: 0.5, ease: "power2.out" }).to(m.rotation, { x: 1.25, duration: 0.55, ease: "power2.inOut" }, 0.15).to(m.scale, { x: 1.35, y: 1.35, z: 1.35, duration: 0.5 }, 0.3).to(m.userData, { y: y0, duration: 0.6 }, 1.6).to(m.rotation, { x: r, duration: 0.6 }, 1.6).to(m.scale, { x: 1, y: 1, z: 1, duration: 0.6 }, 1.6); }
  openGate() { document.getElementById("resumeBtn")?.click(); }
  overlayClosed() { this.closedAt = performance.now(); if (this.mode === "focus" && !this.panels.isOpen) { this.rig.offset(0, 0); this.back(); } else if (this.mode === "tour") this.tour.scroll.focus({ preventScroll: true }); }
  sit(d) { this.sitting = d; this.sitFrom = [this.body.x, this.body.y, this.body.z]; this.body.x = d.x; this.body.z = d.z; this.body.y = d.y; this.char.yaw = d.yaw; }
  stand() { if (!this.sitting) return; const [x, y, z] = this.sitFrom; this.sitting = null; this.body.place(x, y, z); }
  vista() { this.audio.play("whoosh"); bus.emit("egg", "summit"); this.input.enable(false); this.setMode("vista"); const P = makePose(), L = new THREE.Vector3(128, 16, 128); let a = -2.4; this.rig.to((dt) => { a += dt * 0.14; P.pos.set(128 + Math.sin(a) * 104, 74, 128 + Math.cos(a) * 104); aim(P, L); P.fov = 56; return P; }, 2.6, { ease: "power2.inOut", arc: 8 }); this.skipButton("Back to the summit").then(() => { if (this.mode === "vista") { this.endSkip(); this.back(); } }); }

  // ---------- travel + map ----------
  travelTo(id) { const l = LOC[id]; if (l) this.flyTo({ x: l.spawn[0] + 0.01, z: l.spawn[1], yaw: l.spawn[2], name: l.name }); }
  travelToProject(id) { const hot = this.hotOf(`totem:${id}`); if (!hot) return; const x = hot.cam.x + (hot.cam.x - hot.look.x) * 0.25, z = hot.cam.z + (hot.cam.z - hot.look.z) * 0.25; this.flyTo({ x, z, yaw: Math.atan2(hot.look.x - x, hot.look.z - z), name: hot.label }); }
  async flyTo(dest) { this.closeMap(true); this.hidePause(); this.closePanel(true); if (this.mode === "menu") this.menu.hide(); if (this.mode === "tour") { this.world.env.auto = settings.cycle; this.tour.stop(); this.char.visible = true; } this.stand(); this.played = true; progress.intro = true; const guided = this.guiding; this.guiding = null; await this.travel.go(dest); this.hud.tutorial(); if (guided) setTimeout(() => this.mode === "play" && this.companion.say(guided, 6), 500); }
  openMap() { if (!["play", "menu"].includes(this.mode) || this.mapUI.open_) return; this.mapFrom = this.mode; this.input.enable(false); this.setMode(this.mode === "menu" ? "menu" : "map"); this.audio.play("open"); this.mapUI.open(); }
  closeMap(silent) { if (!this.mapUI.open_) return; this.mapUI.close(); if (this.mode === "map") { this.setMode("play"); if (!silent) { this.audio.play("close"); } this.input.enable(true); } }

  // ---------- pause ----------
  pauseUI() { const b = (l, f, o) => btn(l, () => { this.audio.play("press"); f(); }, o); this.pauseEl = h("section.pause", { role: "dialog", "aria-modal": "true", "aria-label": "Paused" }, h("div.pause__box", {}, px("Paused", "h2"), b("Resume", () => this.resume(), { cls: "btn--main" }), b("Map and fast travel", () => { this.resume(); this.openMap(); }), b("Guided Tour", () => this.startTour()), b("Discoveries", () => this.sub("discoveries")), b("Controls", () => this.sub("help")), b("Settings", () => this.sub("settings")), b("Classic Portfolio", () => this.toClassic()), b("Main menu", () => this.toMenu()))); this.root.append(this.pauseEl); this.pauseEl.inert = true; this.pauseEl.addEventListener("keydown", (e) => { trap(e, this.pauseEl); const l = [...this.pauseEl.querySelectorAll("button")], i = l.indexOf(document.activeElement); if (e.key === "ArrowDown") { e.preventDefault(); l[(i + 1) % l.length].focus(); } if (e.key === "ArrowUp") { e.preventDefault(); l[(i - 1 + l.length) % l.length].focus(); } }); }
  sub(type) { this.hidePause(); this.mode = "play"; this.showPanel({ type }); }
  pause() { if (this.mode !== "play") return; this.input.enable(false); this.setMode("pause"); this.pauseEl.classList.add("is-open"); this.pauseEl.inert = false; this.audio.play("open"); this.pauseEl.querySelector("button").focus({ preventScroll: true }); }
  hidePause() { this.pauseEl.classList.remove("is-open"); this.pauseEl.inert = true; if (this.mode === "pause") this.setMode("play"); }
  resume() { if (this.mode !== "pause") return; this.hidePause(); this.input.enable(true); this.audio.play("close"); }
  escape() {
    if (performance.now() - this.closedAt < 250 || this.overlay || this.chatOpen) return; if (this.panels.isOpen) { this.closePanel(); return; } if (this.mapUI.open_) { this.closeMap(); return; } if (this.mode === "pause") this.resume(); else if (this.mode === "play") this.pause(); else if (this.mode === "travel") this.travel.skip?.(); else if (this.mode === "tour") this.leaveTour(false); else this.skipR?.();
  }

  // ---------- Yax AI (the existing chat widget, spoken by the robot) ----------
  tell(type, detail) { window.dispatchEvent(new CustomEvent(type, { detail })); }
  toggleChat(on = !this.chatOpen) { if (on && this.mode !== "play") return; if (on) { this.input.unlock(); this.companion.hush(); } this.tell("yax:toggle", { open: on }); }
  pickRobot(x, y) { const p = this.companion.p.clone().project(this.camera); if (p.z > 1 || !this.companion.root.visible) return false; const d = Math.hypot((p.x * 0.5 + 0.5) * innerWidth - x, (-p.y * 0.5 + 0.5) * innerHeight - y), R = Math.max(26, (innerHeight * 0.55) / Math.max(1, this.companion.p.distanceTo(this.camera.position))); if (d < R) { this.audio.unlock(); this.toggleChat(true); return true; } return false; }
  command(text) { if (this.mode !== "play") return null; const m = matchCommand(text, this.data.projects); if (!m) return null; const [act, arg] = m.act; setTimeout(() => this.run(act, arg), 1100); return { say: m.say, chips: SUGGESTIONS }; }
  /** the only actions the assistant can trigger; each one is a fixed app method */
  run(act, arg) { if (this.mode !== "play") return; const close = () => this.toggleChat(false); if (act === "place") { this.guiding = `Here we are, the ${LOC[arg].name}! Press T if you want to ask about it.`; this.travelTo(arg); } else if (act === "project") { this.guiding = "This is the one. Step up to the screen to explore it."; this.travelToProject(arg); } else if (act === "map") { close(); this.openMap(); } else if (act === "tour") { close(); this.startTour(); } else if (act === "classic") this.toClassic(); else if (act === "settings") { close(); this.showPanel({ type: "settings" }); } else if (act === "radio") this.audio.radio(); else if (act === "time") this.world.env.setTime(TIME_PRESETS[arg]); }
  goSection(id) { const p = SECTION_PLACE[id]; if (!p || this.mode !== "play") return false; this.travelTo(p); return true; }

  // ---------- plumbing ----------
  wire() {
    bus.on("key", (k) => { if (k === "escape") return this.escape(); if (k === "interact") return this.interact(); if (k === "map") return this.mapUI.open_ ? this.closeMap() : this.openMap(); if (this.mode !== "play") return; if (k === "view") { const f = this.cam.toggle(); bus.emit("toast", { title: f ? "First person" : "Third person" }); } if (k === "talk") this.toggleChat(true); if (k === "wave") { this.char.gesture("wave"); this.companion.cheer(); } if (k === "help") this.showPanel({ type: "help" }); });
    bus.on("zoom", (d) => this.cam.zoom(d)); bus.on("setting", ({ key, value }) => { if (key === "cycle" && this.mode !== "tour") this.world.env.auto = value; }); bus.on("place", (l) => { if (l && this.mode === "play") this.tell("yax:section", { id: PLACE_SECTION[l.id] }); });
    for (const t of ["pointerdown", "keydown"]) addEventListener(t, () => this.running && this.audio.unlock(), { passive: true }); this.root.addEventListener("pointerover", (e) => { const b = e.target.closest?.("button, a"); if (b && b !== this.hov) { this.hov = b; if (e.pointerType === "mouse") this.audio.play("hover"); } else if (!b) this.hov = null; });
    for (const id of ["reader", "resumeGate"]) { const el = document.getElementById(id); if (el) new MutationObserver(() => { const on = el.classList.contains("is-open"); if (on && !this.overlay) this.overlay = id; else if (!on && this.overlay === id) { this.overlay = null; if (this.running) this.overlayClosed(); } }).observe(el, { attributes: true, attributeFilter: ["class"] }); }
    window.addEventListener("yax:panel", (e) => { this.chatOpen = e.detail.open; this.root.classList.toggle("has-chat", this.chatOpen); if (!this.chatOpen) { this.closedAt = performance.now(); if (this.running) document.activeElement?.blur?.(); } }); window.addEventListener("yax:talk", (e) => { this.companion.talk = Math.min(3, (e.detail?.length || 40) * 0.03); });
    window.yaxWorld = { command: (t) => (this.running ? this.command(t) : null), section: (id) => (this.running ? this.goSection(id) : false), chips: () => (this.running ? SUGGESTIONS : null) }; document.addEventListener("visibilitychange", () => { if (!this.wanted) return; document.hidden ? this.stop(true) : this.start(); });
  }
  surface() { const b = this.body, g = this.world.grid; if (b.swim || (b.y < 12 && g.ground(b.x, b.z) < 12)) return "water"; const id = g.get(Math.floor(b.x), Math.floor(b.y - 0.3), Math.floor(b.z)); if (!id) return "wood"; const n = this.names || (this.names = Object.fromEntries(Object.entries(B).map(([k, v]) => [v, k]))), s = n[id] || ""; return /sand|seabed/.test(s) ? "sand" : /grass|jungle|moss|dirt|path|trail/.test(s) ? "grass" : /wood|board|bamboo|floor|log/.test(s) ? "wood" : "stone"; }
  fade(on, time = 0.3) { return new Promise((r) => gsap.to(this.veil, { autoAlpha: on ? 1 : 0, duration: time, ease: "power1.inOut", overwrite: true, onComplete: r, onInterrupt: r })); }
  skipButton(label) { this.skipB.hidden = false; this.skipB.querySelector(".btn__t").textContent = label; if (!isTouch) this.skipB.focus({ preventScroll: true }); return new Promise((r) => { this.skipR = r; }); }
  endSkip() { this.skipB.hidden = true; this.skipR = null; }
  toClassic(section) { this.hidePause(); this.closeMap(true); this.closePanel(true); if (this.tour.on) { this.tour.stop(); this.char.visible = true; this.world.env.auto = settings.cycle; } this.menu.hide(); this.input.enable(false); this.setMode("menu"); this.leave?.(section); }

  // ---------- loop ----------
  start() { this.wanted = true; if (this.running) return; this.running = true; this.last = performance.now(); const loop = (now) => { if (!this.running) return; this.raf = requestAnimationFrame(loop); const raw = (now - this.last) / 1000; this.last = now; if (raw <= 0) return; this.tick(Math.min(0.05, raw)); this.renderer.render(this.scene, this.camera); this.perf.tick(raw); }; this.raf = requestAnimationFrame(loop); }
  stop(temporary) { this.running = false; cancelAnimationFrame(this.raf); if (!temporary) { this.wanted = false; this.audio.radioOn && this.audio.radio(false); this.audio.ctx?.suspend(); } }
  tick(dt) {
    this.dt = dt; const { body: b, cam, world, camera, mode, wish: w } = this, live = mode === "play"; this.input.read(w); if (w.dx || w.dy) cam.turn(w.dx, w.dy);
    // movement is relative to where the camera looks
    const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), mag = Math.hypot(w.x, w.y); let sp = mag > 0.05 ? (b.swim ? (w.run ? 4.2 : 3) : w.run ? 7.8 : 4.2) * (mag < 0.6 ? 0.55 : 1) : 0, vx = 0, vz = 0; if (sp && live) { vx = ((s * w.y - c * w.x) / mag) * sp; vz = ((c * w.y + s * w.x) / mag) * sp; } this.moving = !!sp && live; if (this.sitting && (this.moving || w.jump)) this.stand();
    let landed = 0; if (!this.sitting) { landed = b.step(dt, vx, vz, live && w.jump, w.held); if (b.jumped) this.audio.play("jump"); if (landed > 6) this.audio.play("land"); if (b.splash) { b.splash = false; if (live) this.audio.play("splash"); } if (b.recovered) { b.recovered = false; cam.snap(b.x, b.y, b.z); } }
    this.char.shadows = this.renderer.shadowMap.enabled; this.hud.tick?.(this.moving, Math.abs(w.dx) + Math.abs(w.dy) > 4); this.char.update(dt, { x: b.x, y: b.vis, z: b.z, vx: this.sitting ? 0 : b.vx, vz: this.sitting ? 0 : b.vz, vy: b.vy, ground: b.ground, swim: b.swim, sit: !!this.sitting, yaw: cam.first && live ? cam.yaw : undefined, look: live ? { yaw: cam.yaw, pitch: -cam.pitch } : null, landed }, world.grid);
    if (this.sitting) { this.char.root.position.y = this.sitting.y + 0.02; }
    this.rig.update(dt); this.menu.update(dt); const cp = camera.position, air = cp.y > 38, tour = mode === "tour" || mode === "menu" || mode === "vista";
    if (mode !== "tour") { this.char.visible = !(this.bodyHidden || (cam.hideBody && this.rig.k >= 1 && live)); } this.companion.update(dt, world.env.night, locationAt(b.x, b.z)?.id === "house");
    // shadows, fog and foliage follow whatever the camera is looking at
    const f = this._f || (this._f = new THREE.Vector3()), dir = this._d || (this._d = new THREE.Vector3()); dir.set(0, 0, -1).applyQuaternion(camera.quaternion); if (air && mode !== "play") { f.set(128, 16, 126); world.env.focus(f, 132); } else if (tour) { f.copy(cp).addScaledVector(dir, 20); world.env.focus(f, this.perf?.q.half || 46); } else { const far = mode === "focus" || mode === "travel"; f.set(far ? cp.x + dir.x * 12 : b.x + s * 10, b.y, far ? cp.z + dir.z * 12 : b.z + c * 10); world.env.focus(f, (this.perf?.q.half || 46) * (air ? 1.8 : 1)); }
    world.env.fogScale = 1 - smooth(30, 70, cp.y) * 0.45; U.uFocus.value.set(b.x, b.y + 1.2, b.z); if (tour || mode === "focus") U.uFocus.value.copy(cp).addScaledVector(dir, 9);
    world.update(dt, camera, tour ? cp : b, this.perf?.q || { grass: 60, detail: 160, trees: 700, density: 1 }); if (live) { this.interactions.update(dt, b, this.moving ? this.char.yaw : cam.yaw, !this.sitting && !this.chatOpen); this.discovery.update(dt, b); } else this.interactions.update(dt, b, 0, false); this.mapUI.update(dt); this.hud.update(camera); if (this.audio.ctx) this.audio.update(tour ? cp : b, world.grid, world.env, world.grid.lightAt(tour ? cp.x : b.x, (tour ? cp.y : b.y) + 1, tour ? cp.z : b.z, this._li || (this._li = [1, 0]))[0] < 0.9);
  }
}
