/* PerformanceManager — quality presets, adaptive resolution and frame pacing. */
import { bus, settings, isTouch } from "./state.js";

export const PRESETS = {
  low:    { label: "Low",    ratio: 1,    shadow: 0,    every: 3, half: 40, grass: 34,  detail: 90,  trees: 300,  density: 0.35, motes: false, far: 900 },
  medium: { label: "Medium", ratio: 1.25, shadow: 1024, every: 2, half: 42, grass: 52,  detail: 130, trees: 460,  density: 0.65, motes: true, far: 1600 },
  high:   { label: "High",   ratio: 1.6,  shadow: 2048, every: 1, half: 50, grass: 74,  detail: 180, trees: 760,  density: 1,    motes: true, far: 2600 },
  ultra:  { label: "Ultra",  ratio: 2,    shadow: 4096, every: 1, half: 66, grass: 110, detail: 260, trees: 1100, density: 1,    motes: true, far: 2600 },
};
const ORDER = ["low", "medium", "high", "ultra"];

function guess(renderer) {
  const gl = renderer.getContext(), ext = gl.getExtension("WEBGL_debug_renderer_info");
  const gpu = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  if (/swiftshader|llvmpipe|basic render|software/i.test(gpu)) return "low";
  if (isTouch) return (navigator.hardwareConcurrency || 4) >= 8 ? "medium" : "low";
  if (/nvidia|geforce|rtx|radeon rx|apple m\d/i.test(gpu)) return "high";
  return "medium";
}

export class Performance {
  constructor(renderer, world) {
    this.renderer = renderer; this.world = world; this.scale = 1; this.frame = 0; this.fps = 60;
    this.acc = 0; this.n = 0; this.hold = 2.5; this.good = 0; this.top = 3; this.q = {};
    this.auto = settings.quality === "auto"; this.tier = this.auto ? guess(renderer) : settings.quality;
    this.apply();
    bus.on("setting", ({ key, value }) => { if (key !== "quality") return; this.auto = value === "auto"; this.tier = this.auto ? guess(renderer) : value; this.scale = 1; this.top = 3; this.hold = 2.5; this.apply(); });
    addEventListener("resize", () => this.resize());
  }
  apply() {
    const p = PRESETS[this.tier] || PRESETS.medium; Object.assign(this.q, p); const { env } = this.world;
    this.renderer.shadowMap.enabled = p.shadow > 0; this.renderer.shadowMap.autoUpdate = false; if (env.sun.castShadow !== p.shadow > 0) { env.sun.castShadow = p.shadow > 0; this.world.scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); }
    if (p.shadow) env.setShadow(p.shadow);
    env.motes.visible = p.motes; this.resize(); bus.emit("quality", { tier: this.tier, auto: this.auto });
  }
  resize() {
    const ratio = Math.min(devicePixelRatio || 1, this.q.ratio) * this.scale, w = innerWidth, h = innerHeight;
    this.renderer.setPixelRatio(ratio); this.renderer.setSize(w, h, false);
    this.world.env.moteMat.uniforms.uPx.value = ratio; this.world.env.glowMat.uniforms.uH.value = h * ratio * 0.9; bus.emit("resize", { w, h });
  }
  /** call once per rendered frame with the real elapsed seconds */
  tick(raw) {
    this.frame++; if (this.q.shadow && this.frame % this.q.every === 0) this.renderer.shadowMap.needsUpdate = true;
    if (raw > 0.25) return; // tab switch or a hitch, not a trend
    this.acc += raw; this.n++; if (this.acc < 0.75) return;
    this.fps = this.n / this.acc; this.acc = this.n = 0;
    if (this.hold > 0) { this.hold -= 0.75; return; }
    if (!this.auto) return;
    const goal = isTouch ? 30 : 60, slow = goal * (isTouch ? 0.9 : 0.8);
    if (this.fps < slow) {
      this.good = 0;
      if (this.scale > 0.72) { this.scale = Math.max(0.7, this.scale - 0.14); this.resize(); this.hold = 1.5; }
      else { const i = ORDER.indexOf(this.tier); if (i > 0) { this.top = i - 1; this.tier = ORDER[i - 1]; this.scale = 0.9; this.apply(); this.hold = 3; } }
    } else if (this.fps > goal * 0.95) {
      if (++this.good > 8) { this.good = 0; if (this.scale < 1) { this.scale = Math.min(1, this.scale + 0.1); this.resize(); this.hold = 3; } else { const i = ORDER.indexOf(this.tier); if (i < Math.min(this.top, 2) && this.fps > goal * 0.98) { this.tier = ORDER[i + 1]; this.scale = 0.8; this.apply(); this.hold = 3; } } }
    }
  }
}
