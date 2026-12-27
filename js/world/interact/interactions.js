/* InteractionManager — finds what the player is standing in front of, shows one
   prompt, and floats a marker over it. What happens next is the app's call. */
import * as THREE from "../../vendor/three.module.min.js";
import { bus } from "../core/state.js";
import { damp, angleDelta } from "../engine/noise.js";

export class Interactions {
  constructor(world, scene) {
    this.list = world.hotspots; this.grid = world.grid; this.current = null; this.t = 0; this.k = 0;
    const g = new THREE.OctahedronGeometry(0.16, 0); g.scale(1, 1.5, 1);
    this.marker = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffb43a, transparent: true, depthWrite: false })); this.marker.visible = false; this.marker.renderOrder = 9; scene.add(this.marker);
  }
  /** a wall between the player and the object means it is not reachable */
  clear(x, y, z, p) { const dx = p.x - x, dy = p.y - y, dz = p.z - z, n = Math.ceil(Math.hypot(dx, dy, dz) / 0.3); for (let i = 1; i < n - 2; i++) if (this.grid.solid(Math.floor(x + (dx * i) / n), Math.floor(y + (dy * i) / n), Math.floor(z + (dz * i) / n))) return false; return true; }
  find(b, face) {
    let best = null, bs = 1e9; for (const h of this.list) { if (h.off) continue; const dx = h.pos.x - b.x, dz = h.pos.z - b.z, d = Math.hypot(dx, dz); if (d > h.r || Math.abs(h.pos.y - 1.3 - b.y) > 2.2) continue; const a = Math.abs(angleDelta(face, Math.atan2(dx, dz))), s = d + (d > 0.9 ? a * 0.75 : 0) + (h === this.current ? -0.35 : 0) + (h.quiet ? 0.5 : 0); if (a > 2.3 && d > 1.3) continue; if (s < bs && this.clear(b.x, b.y + 1.4, b.z, h.pos)) { bs = s; best = h; } } return best;
  }
  update(dt, b, face, active) {
    this.t += dt; const h = active ? this.find(b, face) : null; if (h !== this.current) { this.current = h; if (h) this.last = h; bus.emit("prompt", h); }
    this.k += ((h ? 1 : 0) - this.k) * damp(12, dt); const m = this.marker; m.visible = this.k > 0.02; if (m.visible && this.last) { const p = this.last.look || this.last.pos; m.position.set(p.x, Math.max(this.last.pos.y + 1.15, p.y + 1.05) + Math.sin(this.t * 3) * 0.07, p.z); m.rotation.y = this.t * 2; m.scale.setScalar(this.k); m.material.opacity = this.k; }
  }
  drop() { if (this.current) { this.current = null; bus.emit("prompt", null); } this.marker.visible = false; this.k = 0; }
}
