/* Landing menu: DOM controls over the live island, with the YAXDEV wordmark
   built from real voxels that hang in front of the camera. */
import * as THREE from "../../vendor/three.module.min.js";
import { h, btn } from "./dom.js";
import { bus, settings, setSetting, isTouch, progress } from "../core/state.js";
import { gsap } from "../core/gsap.js";
import { layout, textWidth } from "../engine/pixelfont.js";
import { geo } from "../engine/batch.js";
import { voxelMaterial } from "../engine/materials.js";

const WORD = "YAXDEV", DIST = 10;
export class Menu {
  constructor(app, root) {
    this.app = app; const d = app.data; this.snd = h("button.sq", { type: "button", on: { click: () => { app.audio.unlock(); setSetting("muted", !settings.muted); } } }); const b = (l, f, o) => btn(l, () => { app.audio.unlock(); app.audio.play("press"); f(); }, o);
    const enter = b(progress.intro ? "Continue exploring" : "Enter World", () => app.enter(), { cls: isTouch ? "" : "btn--main" }), tour = b("Guided Tour", () => app.startTour(), { cls: isTouch ? "btn--main" : "" });
    this.enterBtn = enter; this.el = h("div.home", {}, h("div.home__txt", {}, h("h1", {}, h("span.sr", {}, `YaxDev, the developer world of ${d.name}`)), h("p.home__tag", {}, "Welcome to my digital universe."), h("p.home__who", {}, h("strong", {}, d.name), d.role)),
      h("nav.home__nav", { "aria-label": "Main menu" }, isTouch ? [tour, enter] : [enter, tour], b("Classic Portfolio", () => app.toClassic()), b("Settings", () => app.showPanel({ type: "settings" })), isTouch && h("small", {}, "On a phone, the guided tour is the easiest way around.")), h("div.home__foot", {}, this.snd)); root.append(this.el);
    const sync = () => { this.snd.replaceChildren(h("span", { icon: settings.muted ? "mute" : "sound" })); this.snd.setAttribute("aria-label", settings.muted ? "Turn sound on" : "Turn sound off"); }; sync(); bus.on("setting", sync); this.word();
  }
  word() {
    this.g = new THREE.Group(); this.letters = []; const mat = this.mat = voxelMaterial({ dyn: true }), total = textWidth(WORD); let x = -total / 2; this.w = total;
    for (const [i, ch] of [...WORD].entries()) { const { cells, width } = layout(ch), front = i < 3 ? 0xfdf6e3 : 0xffb43a, list = []; for (const [cx, cy] of cells) { const X = cx - width / 2 + 0.5, Y = 3 - cy; list.push([X, Y, 0.35, 1, 1, 0.7, front, { e: i < 3 ? 0.1 : 0.16, ao: 235 }], [X, Y, -0.55, 1.02, 1.02, 1.1, i < 3 ? 0x1d4e7a : 0x8a3f1c, { ao: 220 }]); } const m = new THREE.Mesh(geo(list), mat); m.position.x = x + width / 2; m.frustumCulled = false; m.renderOrder = 20; m.userData.x = m.position.x; this.g.add(m); this.letters.push(m); x += width + 1; }
    this.app.camera.add(this.g); this.g.visible = false; this.mx = this.my = 0; addEventListener("pointermove", (e) => { this.tx = e.clientX / innerWidth - 0.5; this.ty = e.clientY / innerHeight - 0.5; });
  }
  show(first) {
    this.on = true; this.el.classList.add("is-on"); this.el.inert = false; this.g.visible = true; this.enterBtn.querySelector(".btn__t").textContent = progress.intro ? "Continue exploring" : "Enter World"; gsap.killTweensOf([this.g.scale, ...this.letters.map((l) => l.position)]);
    const still = settings.reducedMotion; this.letters.forEach((l, i) => { gsap.set(l.position, { y: 0, z: 0 }); if (!still) gsap.from(l.position, { y: 16 + i * 2, z: 6, duration: 0.95, delay: (first ? 0.35 : 0.1) + i * 0.075, ease: "bounce.out" }); }); gsap.fromTo(this.el.querySelectorAll(".home__tag, .home__who, .home__nav > *, .home__foot > *"), { autoAlpha: 0, y: still ? 0 : 18 }, { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.06, delay: first && !still ? 0.95 : 0.2, ease: "power2.out", overwrite: true });
  }
  hide() { this.on = false; this.el.classList.remove("is-on"); this.el.inert = true; if (settings.reducedMotion) { this.g.visible = false; return; } this.letters.forEach((l, i) => gsap.to(l.position, { y: 14, duration: 0.55, delay: i * 0.035, ease: "back.in(1.4)" })); gsap.delayedCall(0.85, () => { if (!this.on) this.g.visible = false; }); }
  update(dt) {
    if (!this.g.visible) return; const c = this.app.camera, vh = 2 * Math.tan((c.fov * Math.PI) / 360) * DIST, vw = vh * c.aspect, tall = c.aspect < 1, box = this.el.querySelector(".home__txt").getBoundingClientRect(), tag = this.el.querySelector(".home__tag").getBoundingClientRect().top, pxu = vw / innerWidth, w = Math.min(box.width * (tall ? 1 : 1.02), innerWidth * 0.9) * pxu * (tall ? 1 : 0.93), s = w / this.w, hh = 7 * s; this.mx += ((this.tx || 0) - this.mx) * Math.min(1, dt * 3); this.my += ((this.ty || 0) - this.my) * Math.min(1, dt * 3);
    this.g.position.set((box.left + box.width / 2 - innerWidth / 2) * pxu, (innerHeight / 2 - tag + 26) * pxu + hh * 0.56, -DIST); this.g.scale.setScalar(s); this.g.rotation.set(0.08 + this.my * 0.16, (tall ? 0 : 0.2) + this.mx * 0.26, 0); this.mat.userData.light.value.set(1, 0.4 + this.app.world.env.night * 0.6);
  }
}
