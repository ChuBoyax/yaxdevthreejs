/* Third/first-person camera: orbit, smoothing, and collision so the view never
   ends up inside a wall. Produces a pose; the CameraRig decides who drives. */
import * as THREE from "../../vendor/three.module.min.js";
import { damp, clamp, lerp, angleDelta } from "../engine/noise.js";
import { settings, bus, setSetting } from "../core/state.js";
import { gsap } from "../core/gsap.js";

const dir = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4();
export const makePose = () => ({ pos: new THREE.Vector3(), quat: new THREE.Quaternion(), fov: 58 });
export function aim(pose, look) { m4.lookAt(pose.pos, look, up); pose.quat.setFromRotationMatrix(m4); return pose; }

export class PlayerCamera {
  constructor(grid, colliders) { this.grid = grid; this.col = colliders; this.yaw = Math.PI; this.pitch = 0.2; this.want = settings.distance; this.dist = this.want; this.cur = this.want; this.first = false; this.fp = 0; this.t = new THREE.Vector3(128, 17.5, 140); this.pose = makePose(); this.look = new THREE.Vector3(); this.q = []; this.idle = 9; bus.on("setting", ({ key, value }) => { if (key === "distance") this.want = value; }); }
  turn(dx, dy) { const s = settings.sensitivity * 0.0024; this.yaw -= dx * s; this.pitch = clamp(this.pitch + dy * s * (settings.invertY ? -1 : 1), this.first ? -1.35 : -0.55, 1.3); this.idle = 0; }
  zoom(d) { this.want = clamp(this.want * (1 + d), 2.6, 14); setSetting("distance", Math.round(this.want * 10) / 10); }
  snap(x, y, z, yaw) { this.t.set(x, y + 1.62, z); if (yaw !== undefined) { this.yaw = yaw; this.pitch = 0.2; } this.cur = this.want; }
  toggle() { this.first = !this.first; this.pitch = clamp(this.pitch, -0.5, 1.2); return this.first; }
  blocked(x, y, z) {
    const r = 0.16, g = this.grid; for (const [a, b, c] of [[0, 0, 0], [r, 0, 0], [-r, 0, 0], [0, r, 0], [0, -r, 0], [0, 0, r], [0, 0, -r]]) if (g.solid(Math.floor(x + a), Math.floor(y + b), Math.floor(z + c))) return true;
    for (const c of this.col.query(x - r, z - r, x + r, z + r, this.q)) if (!c.thin && x > c.x0 - r && x < c.x1 + r && y > c.y0 - r && y < c.y1 + r && z > c.z0 - r && z < c.z1 + r) return true; return false;
  }
  /** distance that is free along a direction from the pivot */
  probe(d, max) { for (let s = 0.3; s <= max; s += 0.16) if (this.blocked(this.t.x + d.x * s, this.t.y + d.y * s, this.t.z + d.z * s)) return Math.max(0.35, s - 0.2); return max; }
  update(dt, b, moving, run, locked) {
    const k = damp(18, dt), ky = damp(12, dt); this.t.x += (b.x - this.t.x) * k; this.t.z += (b.z - this.t.z) * k; this.t.y += (b.vis + (b.swim ? 1.35 : 1.62) - this.t.y) * ky; if (this.t.distanceToSquared({ x: b.x, y: b.vis + 1.62, z: b.z }) > 36) this.t.set(b.x, b.vis + 1.62, b.z);
    // without a mouse the camera drifts behind the walker on its own
    this.idle += dt; if (!locked && moving && this.idle > 1.6 && !this.first) { const d = angleDelta(this.yaw, Math.atan2(b.vx, b.vz)); if (Math.abs(d) < 2.5) this.yaw += d * damp(0.9, dt); this.pitch += (0.24 - this.pitch) * damp(0.4, dt); }
    const p = this.pitch, c = Math.cos(p); dir.set(Math.sin(this.yaw) * c, -Math.sin(p), Math.cos(this.yaw) * c);
    this.fp += ((this.first ? 1 : 0) - this.fp) * damp(9, dt); const max = lerp(this.want, 0.02, this.fp);
    dir.multiplyScalar(-1); const free = this.probe(dir, max); this.cur += (free - this.cur) * (free < this.cur ? 1 : damp(4.5, dt)); if (this.fp > 0.97) this.cur = 0;
    const P = this.pose; P.pos.copy(this.t).addScaledVector(dir, this.cur); if (this.fp > 0.5) P.pos.y += 0.04; dir.multiplyScalar(-1); aim(P, this.look.copy(P.pos).add(dir)); const f = 60 + (run ? 6 : 0) + this.fp * 8; P.fov += (f - P.fov) * damp(5, dt); return P;
  }
  get hideBody() { return this.cur < 0.85; }
}

/** One camera, many drivers. `drive(fn)` sets the live source; `to(fn)` eases
    from wherever the camera is now into another live source. */
export class CameraRig {
  constructor(camera) { this.cam = camera; this.src = null; this.from = makePose(); this.k = 1; this.tw = null; this.arc = 0; this.shift = { x: 0, y: 0 }; }
  drive(fn) { this.tw?.kill(); this.k = 1; this.src = fn; }
  to(fn, time = 1.1, { ease = "power3.inOut", arc = 0 } = {}) {
    this.tw?.kill(); this.from.pos.copy(this.cam.position); this.from.quat.copy(this.cam.quaternion); this.from.fov = this.cam.fov; this.src = fn; this.k = 0; this.arc = arc;
    if (settings.reducedMotion) time = Math.min(time, 0.01); return new Promise((r) => { this.tw = gsap.to(this, { k: 1, duration: time, ease, onComplete: r, onInterrupt: r }); });
  }
  /** slide the picture sideways/up so the subject stays visible beside a panel */
  offset(x, y, time = 0.9) { gsap.to(this.shift, { x, y, duration: settings.reducedMotion ? 0 : time, ease: "power3.inOut", overwrite: true }); }
  update(dt) {
    if (!this.src) return; const p = this.src(dt), c = this.cam;
    if (this.k < 1) { c.position.lerpVectors(this.from.pos, p.pos, this.k); if (this.arc) c.position.y += Math.sin(this.k * Math.PI) * this.arc; c.quaternion.slerpQuaternions(this.from.quat, p.quat, this.k); c.fov = lerp(this.from.fov, p.fov, this.k); }
    else { c.position.copy(p.pos); c.quaternion.copy(p.quat); c.fov = p.fov; }
    // portrait phones get a wider vertical view so buildings still fit
    const w = innerWidth, h = innerHeight; c.aspect = w / h; if (c.aspect < 1) c.fov = Math.min(84, (2 * Math.atan(Math.tan((c.fov * Math.PI) / 360) * Math.min(1.7, 1 / Math.sqrt(c.aspect * 0.86))) * 180) / Math.PI);
    if (Math.abs(this.shift.x) + Math.abs(this.shift.y) > 0.001) c.setViewOffset(w, h, this.shift.x * w, this.shift.y * h, w, h); else if (c.view) c.clearViewOffset(); c.updateProjectionMatrix(); c.updateMatrixWorld();
  }
}
