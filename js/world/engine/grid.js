/* Voxel storage + baked light.
   Columns are contiguous in memory (y is the fastest axis), which makes
   terrain fills and sky-light passes cheap. */
import { OPAQUE, EMIT } from "./blocks.js";

export const W = 256, D = 256, H = 72;
export const SEA = 12;             // land starts at y ≥ 12
export const SEA_SURFACE = 11.72;  // where the water plane sits

export class Grid {
  constructor() {
    this.id = new Uint8Array(W * D * H);
    this.sky = new Uint8Array(W * D * H);
    this.block = new Uint8Array(W * D * H);
    this.height = new Int16Array(W * D);   // natural ground height (top of surface block)
    this.lights = [];                      // extra emitters from props: [x,y,z,level]
  }
  idx(x, y, z) { return (z * W + x) * H + y; }
  inside(x, y, z) { return x >= 0 && z >= 0 && y >= 0 && x < W && z < D && y < H; }
  get(x, y, z) { return this.inside(x, y, z) ? this.id[(z * W + x) * H + y] : 0; }
  set(x, y, z, id) { if (this.inside(x, y, z)) this.id[(z * W + x) * H + y] = id; }
  solid(x, y, z) {
    if (y < 0) return true;
    return this.inside(x, y, z) && this.id[(z * W + x) * H + y] !== 0;
  }
  ground(x, z) {
    x = Math.max(0, Math.min(W - 1, x | 0)); z = Math.max(0, Math.min(D - 1, z | 0));
    return this.height[z * W + x];
  }
  /** top-most solid block (includes buildings) */
  top(x, z, from = H - 1) {
    x |= 0; z |= 0;
    if (x < 0 || z < 0 || x >= W || z >= D) return 0;
    const c = (z * W + x) * H;
    for (let y = from; y >= 0; y--) if (this.id[c + y]) return y + 1;
    return 0;
  }

  /** Flood-fill sky light and lamp light into every open cell. */
  bakeLight() {
    const { id, sky, block } = this;
    let q = new Int32Array(1 << 20), head = 0, tail = 0;
    const push = (i) => {
      if (tail === q.length) {
        if (head > q.length / 2) { q.copyWithin(0, head, tail); tail -= head; head = 0; }
        else { const n = new Int32Array(q.length * 2); n.set(q); q = n; }
      }
      q[tail++] = i;
    };
    const NX = H, NZ = H * W;
    // vertical pass
    const open = new Int16Array(W * D);
    for (let c = 0; c < W * D; c++) {
      let y = H - 1;
      const b = c * H;
      while (y >= 0 && !OPAQUE[id[b + y]]) sky[b + y--] = 15;
      open[c] = y + 1; // lowest fully lit cell
    }
    // seed only cells that border something darker
    for (let z = 1; z < D - 1; z++) for (let x = 1; x < W - 1; x++) {
      const c = z * W + x;
      const mx = Math.max(open[c - 1], open[c + 1], open[c - W], open[c + W]);
      for (let y = open[c]; y < mx; y++) push(c * H + y);
    }
    const flood = (arr) => {
      while (head < tail) {
        const i = q[head++], l = arr[i];
        if (l < 2) continue;
        const y = i % H, c = (i - y) / H, x = c % W, z = (c - x) / W;
        const n = l - 1;
        if (x > 0 && arr[i - NX] < n && !OPAQUE[id[i - NX]]) { arr[i - NX] = n; push(i - NX); }
        if (x < W - 1 && arr[i + NX] < n && !OPAQUE[id[i + NX]]) { arr[i + NX] = n; push(i + NX); }
        if (z > 0 && arr[i - NZ] < n && !OPAQUE[id[i - NZ]]) { arr[i - NZ] = n; push(i - NZ); }
        if (z < D - 1 && arr[i + NZ] < n && !OPAQUE[id[i + NZ]]) { arr[i + NZ] = n; push(i + NZ); }
        if (y > 0 && arr[i - 1] < n && !OPAQUE[id[i - 1]]) { arr[i - 1] = n; push(i - 1); }
        if (y < H - 1 && arr[i + 1] < n && !OPAQUE[id[i + 1]]) { arr[i + 1] = n; push(i + 1); }
      }
    };
    flood(sky);
    head = tail = 0;
    // lamps
    for (let i = 0; i < id.length; i++) if (id[i] && EMIT[id[i]]) { block[i] = EMIT[id[i]]; push(i); }
    for (const [x, y, z, l] of this.lights) {
      const X = x | 0, Y = y | 0, Z = z | 0;
      if (!this.inside(X, Y, Z)) continue;
      const i = this.idx(X, Y, Z);
      if (block[i] < l) { block[i] = l; push(i); }
    }
    flood(block);
  }
  /** [sky, block] in 0..1 at a world position */
  lightAt(x, y, z, out = [1, 0]) {
    x = Math.floor(x); y = Math.floor(y); z = Math.floor(z);
    if (!this.inside(x, y, z)) { out[0] = 1; out[1] = 0; return out; }
    let i = this.idx(x, y, z);
    if (OPAQUE[this.id[i]] && y < H - 1) i++;
    out[0] = this.sky[i] / 15; out[1] = this.block[i] / 15;
    return out;
  }
}
