/* PlayerPhysics — a swept box against the voxel grid and the prop colliders.
   Voxel worlds are axis-aligned, so this is exact, allocation-free and needs no
   WASM (which the site's Content-Security-Policy would block anyway). */
import { SEA, SEA_SURFACE, W, D } from "../engine/grid.js";
import { damp, clamp } from "../engine/noise.js";

const HW = 0.3, TALL = 1.75, STEP = 1.05, G = 27;
export class Body {
  constructor(grid, colliders) {
    this.grid = grid; this.col = colliders; this.q = [];
    this.x = 128; this.y = 16; this.z = 140; this.vx = this.vy = this.vz = 0;
    this.ground = true; this.swim = false; this.lift = 0; this.safe = [128, 16, 140]; this.safeT = 0; this.stuck = 0; this.air = 0; this.fell = 0;
  }
  /** does the player box overlap anything solid here? returns the highest obstacle top, or -1 */
  hit(x, y, z, tall = TALL) {
    const g = this.grid, x0 = x - HW, x1 = x + HW, z0 = z - HW, z1 = z + HW, y1 = y + tall; let top = -1;
    for (let X = Math.floor(x0); X <= Math.floor(x1 - 1e-6); X++) for (let Z = Math.floor(z0); Z <= Math.floor(z1 - 1e-6); Z++) for (let Y = Math.floor(y + 1e-4); Y <= Math.floor(y1 - 1e-4); Y++) if (g.solid(X, Y, Z) && Y + 1 > top) top = Y + 1;
    for (const c of this.col.query(x0, z0, x1, z1, this.q)) if (c.x1 > x0 && c.x0 < x1 && c.z1 > z0 && c.z0 < z1 && c.y1 > y + 1e-4 && c.y0 < y1 && c.y1 > top) top = c.y1;
    return top;
  }
  place(x, y, z) {
    this.x = x; this.z = z; this.vx = this.vy = this.vz = 0; this.lift = 0; this.stuck = 0;
    // find the nearest free standing height at or above the request
    let Y = y; for (let i = 0; i < 80 && this.hit(x, Y, z) >= 0; i++) Y += 0.5; this.y = Y; this.settle(); this.safe = [this.x, this.y, this.z];
  }
  settle() { for (let i = 0; i < 200 && this.hit(this.x, this.y - 0.05, this.z) < 0 && this.y > SEA_SURFACE - 1.2; i++) this.y -= 0.05; }
  slide(dx, dz) {
    for (const [ax, az] of [[dx, 0], [0, dz]]) {
      if (!ax && !az) continue; const nx = this.x + ax, nz = this.z + az, top = this.hit(nx, this.y, nz);
      if (top < 0) { this.x = nx; this.z = nz; continue; }
      const rise = top - this.y, max = this.swim ? 1.7 : STEP;
      if ((this.ground || this.swim) && rise > 0 && rise <= max && this.hit(nx, top + 1e-3, nz) < 0 && this.hit(this.x, top + 1e-3, this.z) < 0) { this.x = nx; this.z = nz; this.lift -= rise; this.y = top + 1e-3; this.vy = Math.max(0, this.vy); this.swim = false; continue; }
      if (ax) this.vx = 0; else this.vz = 0;
    }
  }
  /** wish = desired horizontal velocity; jump = pressed this frame */
  step(dt, wx, wz, jump, held) {
    let landed = 0; this.jumped = false; const n = Math.max(1, Math.ceil(dt / 0.0125)), h = dt / n;
    const wet = this.grid.ground(this.x, this.z) < SEA && this.y < SEA_SURFACE - 0.85; if (wet && !this.swim) this.splash = true; this.swim = wet || (this.swim && this.y < SEA_SURFACE - 0.7);
    const rate = this.ground ? (wx || wz ? 14 : 17) : this.swim ? 4 : 4.5, k = damp(rate, dt); this.vx += (wx - this.vx) * k; this.vz += (wz - this.vz) * k;
    this.buffer = jump ? 0.13 : Math.max(0, (this.buffer || 0) - dt); this.air = this.ground ? 0 : this.air + dt;
    if (this.buffer > 0 && (this.air < 0.11 || this.swim) && this.vy < 2) { this.vy = this.swim ? 6.6 : 9.4; this.ground = false; this.air = 1; this.buffer = 0; this.jumped = true; this.swim = false; }
    for (let i = 0; i < n; i++) {
      this.slide(this.vx * h, this.vz * h);
      if (this.swim) { const want = SEA_SURFACE - 1.28; this.vy += ((want - this.y) * 9 - this.vy * 4.2) * h; }
      else this.vy -= (this.vy > 0 && !held ? G * 1.55 : G) * h;
      this.vy = Math.max(this.vy, -34); const ny = this.y + this.vy * h, top = this.hit(this.x, ny, this.z);
      if (top < 0) { this.y = ny; if (this.ground && this.vy < 0 && !this.swim) { // stay glued to steps when walking down
          let d = 0; for (let s = 0.125; s <= STEP; s += 0.125) if (this.hit(this.x, this.y - s, this.z) >= 0) { d = s; break; }
          if (d) { const t = this.hit(this.x, this.y - d, this.z); this.lift += this.y - t; this.y = t + 1e-3; this.vy = 0; } else this.ground = false; } }
      else if (this.vy <= 0) { if (!this.ground) landed = Math.max(landed, -this.vy); if (top - this.y < 0.6) this.y = Math.max(ny, top + 1e-3); this.vy = 0; this.ground = true; }
      else this.vy = 0;
    }
    this.lift += -this.lift * damp(13, dt); this.x = clamp(this.x, 5, W - 5); this.z = clamp(this.z, 5, D - 5);
    // recovery: remember good ground, escape anything that swallows the player
    if (this.hit(this.x, this.y + 0.03, this.z, TALL - 0.08) >= 0) { this.stuck += dt; if (this.stuck > 0.35) { let ok = false; for (let r = 0; r < 4 && !ok; r += 0.5) for (let a = 0; a < 8 && !ok; a++) { const X = this.x + Math.cos(a * 0.785) * r, Z = this.z + Math.sin(a * 0.785) * r; if (this.hit(X, this.y + 0.02, Z) < 0) { this.x = X; this.z = Z; ok = true; } } if (!ok) this.recover(); this.stuck = 0; } } else this.stuck = 0;
    if (!(this.y > -4) || !Number.isFinite(this.x + this.z)) this.recover();
    if (this.ground && !this.swim) { this.safeT += dt; if (this.safeT > 1 && !this.stuck) { this.safeT = 0; this.safe = [this.x, this.y, this.z]; } }
    return landed;
  }
  recover() { this.place(...this.safe); this.recovered = true; }
  get vis() { return this.y + this.lift; }
}
