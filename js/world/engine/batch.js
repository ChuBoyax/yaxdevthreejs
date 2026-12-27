/* Box batcher — detail props (furniture, signs, boats, trees, characters) are
   authored as little boxes and merged into single geometries. */
import * as THREE from "../../vendor/three.module.min.js";
import { GeoBuffer } from "./mesher.js";
import { TILE } from "./tiles.js";

const _c = new THREE.Color();
const cache = new Map();
/** hex → gamma-2 encoded linear bytes (decoded by squaring in the shader) */
export function packColor(hexColor) {
  let v = cache.get(hexColor);
  if (!v) {
    _c.set(hexColor);
    v = [_c.r, _c.g, _c.b].map((x) => Math.round(Math.sqrt(x) * 255));
    cache.set(hexColor, v);
  }
  return v;
}

const F = [ // normal, 4 corners (ccw), in half-extent units
  [[1, 0, 0], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]]],
  [[-1, 0, 0], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]],
  [[0, 1, 0], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]],
  [[0, -1, 0], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]],
  [[0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]],
  [[0, 0, -1], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]],
];
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _l = [1, 0];

export class Batch {
  /** @param light optional grid used to bake light per face */
  constructor(light = null) { this.buf = new GeoBuffer(1024); this.light = light; }

  /** centre-based box; o: {yaw, pitch, roll, m (Matrix4), e: emissive 0-1, tile, ao} */
  box(cx, cy, cz, sx, sy, sz, color = 0xffffff, o = {}) {
    const [r, g, b] = packColor(color);
    const e = Math.round((o.e || 0) * 255), layer = TILE[o.tile || "plain"];
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    let rot = null;
    if (o.yaw || o.pitch || o.roll) rot = new THREE.Euler(o.pitch || 0, o.yaw || 0, o.roll || 0, "YXZ");
    const lowAO = o.ao ?? 205;
    for (let f = 0; f < 6; f++) {
      const [n, cs] = F[f];
      if (o.skipBottom && f === 3) continue;
      _n.set(n[0], n[1], n[2]);
      if (rot) _n.applyEuler(rot);
      let sky = 255, blk = 0;
      if (this.light) {
        this.light.lightAt(cx + _n.x * (hx + 0.3) * Math.abs(n[0]) + _n.x * 0.05, cy + n[1] * (hy + 0.3), cz + _n.z * (hz + 0.3) * Math.abs(n[2]) + _n.z * 0.05, _l);
        sky = Math.round(_l[0] * 255); blk = Math.round(_l[1] * 255);
      }
      const id = [];
      for (const c of cs) {
        _v.set(c[0] * hx, c[1] * hy, c[2] * hz);
        if (rot) _v.applyEuler(rot);
        let x = _v.x + cx, y = _v.y + cy, z = _v.z + cz;
        let nx = _n.x, ny = _n.y, nz = _n.z;
        if (o.m) { _v.set(x, y, z).applyMatrix4(o.m); x = _v.x; y = _v.y; z = _v.z; const k = new THREE.Vector3(nx, ny, nz).transformDirection(o.m); nx = k.x; ny = k.y; nz = k.z; }
        id.push(this.buf.vert(x, y, z, nx, ny, nz, layer, f === 3 ? 150 : c[1] < 0 ? lowAO : 255, sky, blk, r, g, b, e));
      }
      this.buf.quad(id[0], id[1], id[2], id[3], false);
    }
    return this;
  }
  get empty() { return !this.buf || this.buf.n === 0; }
  build() { return this.buf.build(); }
}

/** shorthand: build one geometry from a list of [cx,cy,cz,sx,sy,sz,color,opts] */
export function geo(list) {
  const b = new Batch();
  for (const a of list) b.box(...a);
  return b.build();
}
