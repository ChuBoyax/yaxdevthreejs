/* Site — the building DSL. Each building is authored in its own local frame
   (u right, v up, w towards the front door) and dropped anywhere at any
   90° rotation. Blocks go to the voxel grid; fine detail goes to box batches. */
import { B } from "./blocks.js";

const COS = [1, 0, -1, 0], SIN = [0, 1, 0, -1];

export class Site {
  constructor(ctx, x, y, z, rot = 0) {
    this.ctx = ctx; this.x = x; this.y = y; this.z = z; this.rot = ((rot % 4) + 4) % 4;
    this.c_ = COS[this.rot]; this.s_ = SIN[this.rot];
  }
  /** nested frame (furniture, rooms) */
  at(u, v, w, rot = 0) {
    const [x, z] = this.pt(u, w);
    return new Site(this.ctx, x, this.y + v, z, this.rot + rot);
  }
  pt(u, w) { return [this.x + u * this.c_ + w * this.s_, this.z - u * this.s_ + w * this.c_]; }
  world(u, v, w) { const [x, z] = this.pt(u, w); return { x, y: this.y + v, z }; }

  // ---------- blocks ----------
  b(u, v, w, id) {
    const [x, z] = this.pt(u + 0.5, w + 0.5);
    this.ctx.grid.set(Math.floor(x), Math.floor(this.y + v), Math.floor(z), id);
    return this;
  }
  fill(u0, v0, w0, u1, v1, w1, id) {
    for (let u = u0; u <= u1; u++) for (let w = w0; w <= w1; w++) for (let v = v0; v <= v1; v++) this.b(u, v, w, id);
    return this;
  }
  clear(...a) { return this.fill(...a, 0); }
  /** hollow rectangle of walls */
  walls(u0, v0, w0, u1, v1, w1, id) {
    this.fill(u0, v0, w0, u1, v1, w0, id); this.fill(u0, v0, w1, u1, v1, w1, id);
    this.fill(u0, v0, w0, u0, v1, w1, id); this.fill(u1, v0, w0, u1, v1, w1, id);
    return this;
  }
  /** repeat a block along a wall: axis 'u' or 'w' */
  row(axis, from, to, step, fixed, v, id, vh = 1) {
    for (let k = from; k <= to; k += step) for (let h = 0; h < vh; h++) axis === "u" ? this.b(k, v + h, fixed, id) : this.b(fixed, v + h, k, id);
    return this;
  }

  // ---------- detail boxes ----------
  /** min-corner box */
  p(u, v, w, su, sv, sw, color, o) { return this.c(u + su / 2, v + sv / 2, w + sw / 2, su, sv, sw, color, o); }
  /** centre box; o: {yaw,pitch,roll,e,tile,solid} */
  c(u, v, w, su, sv, sw, color, o = {}) {
    const [x, z] = this.pt(u, w), y = this.y + v;
    const odd = this.rot & 1, free = o.yaw || o.pitch || o.roll;
    if (free) this.ctx.boxes.push([x, y, z, su, sv, sw, color, { ...o, yaw: (o.yaw || 0) + (this.rot * Math.PI) / 2 }]);
    else this.ctx.boxes.push([x, y, z, odd ? sw : su, sv, odd ? su : sw, color, o]);
    if (o.solid) {
      const hx = (odd ? sw : su) / 2, hz = (odd ? su : sw) / 2;
      this.ctx.colliders.add(x - hx, y - sv / 2, z - hz, x + hx, y + sv / 2, z + hz);
    }
    return this;
  }
  /** invisible collider (min corner + size) */
  col(u, v, w, su, sv, sw) {
    const a = this.pt(u, w), b = this.pt(u + su, w + sw);
    this.ctx.colliders.add(Math.min(a[0], b[0]), this.y + v, Math.min(a[1], b[1]), Math.max(a[0], b[0]), this.y + v + sv, Math.max(a[1], b[1]));
    return this;
  }
  /** stepped gable roof made of tiled courses; ridge along 'u' or 'w' */
  gable(u0, w0, u1, w1, v, tile, { axis = "u", rise = 0.5, run = 0.8, over = 0.7, cap = 0xffffff } = {}) {
    let a0 = (axis === "u" ? w0 : u0) - over, a1 = (axis === "u" ? w1 : u1) + over;
    const b0 = (axis === "u" ? u0 : w0) - over, b1 = (axis === "u" ? u1 : w1) + over;
    let y = v;
    while (a1 - a0 > 0.2) {
      const w = a1 - a0;
      if (axis === "u") this.p(b0, y, a0, b1 - b0, rise, w, 0xffffff, { tile, solid: true });
      else this.p(a0, y, b0, w, rise, b1 - b0, 0xffffff, { tile, solid: true });
      a0 += run; a1 -= run; y += rise;
    }
    const m = (a0 + a1) / 2;
    if (axis === "u") this.p(b0 - 0.1, y - 0.08, m - 0.25, b1 - b0 + 0.2, 0.22, 0.5, cap, { tile });
    else this.p(m - 0.25, y - 0.08, b0 - 0.1, 0.5, 0.22, b1 - b0 + 0.2, cap, { tile });
    return y;
  }
  /** hipped roof: shrinks on both axes */
  hip(u0, w0, u1, w1, v, tile, { rise = 0.5, run = 0.8, over = 0.8, top = 0 } = {}) {
    let a = u0 - over, b = u1 + over, c = w0 - over, d = w1 + over, y = v;
    while (b - a > top + 0.3 && d - c > top + 0.3) {
      this.p(a, y, c, b - a, rise, d - c, 0xffffff, { tile, solid: true });
      a += run; b -= run; c += run; d -= run; y += rise;
    }
    return y;
  }
  /** thin flat slab with a contrasting edge */
  slab(u0, w0, u1, w1, v, h, color, o = {}) { return this.p(u0, v, w0, u1 - u0, h, w1 - w0, color, { solid: true, ...o }); }

  // ---------- light, pictures, gameplay ----------
  light(u, v, w, level = 13, color = 0xffc46b, size = 1) {
    const p = this.world(u, v, w);
    this.ctx.grid.lights.push([p.x, p.y, p.z, level]);
    if (size) this.ctx.glows.push([p.x, p.y, p.z, color, size]);
    return this;
  }
  /** textured quad; face: 0 front(+w) 1 right(+u) 2 back 3 left */
  pic(region, u, v, w, width, height, face = 0, o = {}) {
    const p = this.world(u, v, w);
    this.ctx.media.quad(region, p.x, p.y, p.z, width, height, 0, { ...o, yaw: ((this.rot + face) * Math.PI) / 2 + (o.yaw || 0) });
    return this;
  }
  /** framed picture/board mounted on a wall */
  board(region, u, v, w, width, height, face = 0, { frame = 0x3a2a1c, depth = 0.12, ...o } = {}) {
    const s = this.at(u, v, w, face);
    s.c(0, 0, depth / 2, width + 0.24, height + 0.24, depth, frame);
    s.pic(region, 0, 0, depth + 0.015, width, height, 0, o);
    return this;
  }
  /** interaction hotspot. cam/look are local points for the focus shot */
  hot({ id, label, verb = "Explore", u, v = 1, w, r = 3.2, cam, look, run, loc, data, quiet }) {
    this.ctx.hotspots.push({
      id, label, verb, r, run, loc, data, quiet,
      pos: this.world(u, v, w),
      cam: cam ? this.world(...cam) : null,
      look: look ? this.world(...look) : this.world(u, v + 0.6, w),
    });
    return this;
  }
  /** hinged double door that opens when someone approaches (u,w = opening's left cell) */
  door(u, v, w, { width = 2, height = 3, color = 0x7a4a2c, glass = false, slide = false } = {}) {
    this.ctx.doors.push({
      ...this.world(u + width / 2, v, w + 0.5), yaw: (this.rot * Math.PI) / 2, width, height, color, glass, slide,
    });
    return this;
  }
}

/** simple spatial hash of axis-aligned boxes for props */
export class Colliders {
  constructor(cell = 4) { this.cell = cell; this.map = new Map(); this.stamp = 0; }
  key(x, z) { return x * 4096 + z; }
  add(x0, y0, z0, x1, y1, z1) {
    const c = { x0, y0, z0, x1, y1, z1, on: true, s: 0 }, k = this.cell;
    for (let x = Math.floor(x0 / k); x <= Math.floor(x1 / k); x++) for (let z = Math.floor(z0 / k); z <= Math.floor(z1 / k); z++) {
      const h = this.key(x, z); let a = this.map.get(h);
      if (!a) this.map.set(h, (a = []));
      a.push(c);
    }
    return c;
  }
  query(x0, z0, x1, z1, out = []) {
    out.length = 0; const s = ++this.stamp, k = this.cell;
    for (let x = Math.floor(x0 / k); x <= Math.floor(x1 / k); x++) for (let z = Math.floor(z0 / k); z <= Math.floor(z1 / k); z++) {
      const a = this.map.get(this.key(x, z));
      if (a) for (const c of a) if (c.s !== s) { c.s = s; if (c.on) out.push(c); }
    }
    return out;
  }
}
export { B };
