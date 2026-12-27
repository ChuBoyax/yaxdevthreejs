/* Greedy mesher with per-vertex ambient occlusion and smooth baked light.
   Coplanar faces merge only while their corner lighting stays uniform along the
   merge axis, so big walls collapse to a few quads without smearing the AO. */
import * as THREE from "../../vendor/three.module.min.js";
import { W, D, H } from "./grid.js";
import { BLOCKS, OPAQUE, GLASS } from "./blocks.js";

export const CHUNK = 32;
const AO = [104, 158, 208, 255];

export class GeoBuffer {
  constructor(cap = 4096) {
    this.n = 0; this.cap = cap;
    this.pos = new Float32Array(cap * 3);
    this.nor = new Int8Array(cap * 4);
    this.tex = new Uint8Array(cap * 4);
    this.col = new Uint8Array(cap * 4);
    this.idx = []; 
  }
  grow() {
    this.cap *= 2;
    for (const [k, T, s] of [["pos", Float32Array, 3], ["nor", Int8Array, 4], ["tex", Uint8Array, 4], ["col", Uint8Array, 4]]) {
      const a = new T(this.cap * s); a.set(this[k]); this[k] = a;
    }
  }
  vert(x, y, z, nx, ny, nz, layer, ao, sky, blk, r = 255, g = 255, b = 255, e = 0) {
    if (this.n === this.cap) this.grow();
    const i = this.n++, p = i * 3, q = i * 4;
    this.pos[p] = x; this.pos[p + 1] = y; this.pos[p + 2] = z;
    this.nor[q] = nx * 127; this.nor[q + 1] = ny * 127; this.nor[q + 2] = nz * 127;
    this.tex[q] = layer; this.tex[q + 1] = ao; this.tex[q + 2] = sky; this.tex[q + 3] = blk;
    this.col[q] = r; this.col[q + 1] = g; this.col[q + 2] = b; this.col[q + 3] = e;
    return i;
  }
  quad(a, b, c, d, flip) {
    if (flip) this.idx.push(b, c, d, b, d, a);
    else this.idx.push(a, b, c, a, c, d);
  }
  build() {
    if (!this.n) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.pos.slice(0, this.n * 3), 3));
    g.setAttribute("normal", new THREE.BufferAttribute(this.nor.slice(0, this.n * 4), 4, true));
    g.setAttribute("aTex", new THREE.BufferAttribute(this.tex.slice(0, this.n * 4), 4));
    g.setAttribute("aCol", new THREE.BufferAttribute(this.col.slice(0, this.n * 4), 4, true));
    g.setIndex(new THREE.BufferAttribute(this.n > 65535 ? new Uint32Array(this.idx) : new Uint16Array(this.idx), 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    this.pos = this.nor = this.tex = this.col = null; this.idx = null;
    return g;
  }
}

/* face directions: axis, sign, and the two tangent axes */
const FACES = [
  { ax: 0, s: 1, u: 2, v: 1, t: 1 }, { ax: 0, s: -1, u: 2, v: 1, t: 1 },
  { ax: 1, s: 1, u: 0, v: 2, t: 0 }, { ax: 1, s: -1, u: 0, v: 2, t: 2 },
  { ax: 2, s: 1, u: 0, v: 1, t: 1 }, { ax: 2, s: -1, u: 0, v: 1, t: 1 },
];
const STEP = [H, 1, H * W]; // memory stride for x, y, z

export function meshChunk(grid, cx, cz, glass = false) {
  const { id, sky, block } = grid;
  const x0 = cx * CHUNK, z0 = cz * CHUNK;
  const buf = new GeoBuffer(2048);
  // vertical extent of this chunk (skip empty air above)
  let yMax = 0;
  for (let z = z0; z < z0 + CHUNK; z++) for (let x = x0; x < x0 + CHUNK; x++) {
    const c = (z * W + x) * H;
    for (let y = H - 1; y > yMax; y--) if (id[c + y]) { yMax = y; break; }
  }
  const lo = [x0, 0, z0], hi = [x0 + CHUNK, yMax + 1, z0 + CHUNK];
  const lim = [W, H, D];
  const want = glass ? GLASS : OPAQUE;
  const p = [0, 0, 0];

  for (let f = 0; f < 6; f++) {
    const F = FACES[f], { ax, u, v } = F;
    const nu = hi[u] - lo[u], nv = hi[v] - lo[v];
    const kA = new Int32Array(nu * nv), kB = new Int32Array(nu * nv);
    const sA = STEP[ax] * F.s, sU = STEP[u], sV = STEP[v];
    for (let a = lo[ax]; a < hi[ax]; a++) {
      const na = a + F.s;
      if (na < 0 || na >= lim[ax]) continue;
      let any = false;
      p[ax] = a;
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const m = j * nu + i;
        kA[m] = 0;
        p[u] = lo[u] + i; p[v] = lo[v] + j;
        const o = (p[2] * W + p[0]) * H + p[1], b = id[o];
        if (!b || !want[b]) continue;
        const q = o + sA, nb = id[q];
        if (OPAQUE[nb] || (glass && nb === b)) continue;
        any = true;
        const pu = p[u], pv = p[v];
        const eU0 = pu > 0, eU1 = pu < lim[u] - 1, eV0 = pv > 0, eV1 = pv < lim[v] - 1;
        // 8 neighbours in the open layer in front of the face
        const iL = eU0 ? q - sU : q, iR = eU1 ? q + sU : q, iD = eV0 ? q - sV : q, iT = eV1 ? q + sV : q;
        const oL = OPAQUE[id[iL]], oR = OPAQUE[id[iR]], oD = OPAQUE[id[iD]], oT = OPAQUE[id[iT]];
        const cLD = eU0 && eV0 ? q - sU - sV : q, cRD = eU1 && eV0 ? q + sU - sV : q;
        const cRT = eU1 && eV1 ? q + sU + sV : q, cLT = eU0 && eV1 ? q - sU + sV : q;
        const S0 = sky[q], B0 = block[q];
        let ao = 0, lt = 0;
        const corner = (k, s1, s2, o1, o2, c) => {
          const oc = OPAQUE[id[c]];
          const lvl = o1 && o2 ? 0 : 3 - (o1 + o2 + oc);
          ao |= lvl << (k * 2);
          let n = 1, ss = S0, bb = B0;
          if (!o1) { n++; ss += sky[s1]; bb += block[s1]; }
          if (!o2) { n++; ss += sky[s2]; bb += block[s2]; }
          if (!oc && !(o1 && o2)) { n++; ss += sky[c]; bb += block[c]; }
          lt |= (((ss / n + 0.5) | 0) | (((bb / n + 0.5) | 0) << 4)) << (k * 8);
        };
        corner(0, iL, iD, oL, oD, cLD); corner(1, iR, iD, oR, oD, cRD);
        corner(2, iR, iT, oR, oT, cRT); corner(3, iL, iT, oL, oT, cLT);
        kA[m] = ((BLOCKS[b].tiles[F.t] + 1) << 8) | ao;
        kB[m] = lt;
      }
      if (!any) continue;
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu;) {
        const m = j * nu + i, A = kA[m];
        if (!A) { i++; continue; }
        const L = kB[m];
        const a0 = A & 3, a1 = (A >> 2) & 3, a2 = (A >> 4) & 3, a3 = (A >> 6) & 3;
        const l0 = L & 255, l1 = (L >>> 8) & 255, l2 = (L >>> 16) & 255, l3 = (L >>> 24) & 255;
        let w = 1, h = 1;
        if (a0 === a1 && a3 === a2 && l0 === l1 && l3 === l2) while (i + w < nu && kA[m + w] === A && kB[m + w] === L) w++;
        if (a0 === a3 && a1 === a2 && l0 === l3 && l1 === l2) {
          grow: while (j + h < nv) {
            for (let k = 0; k < w; k++) { const t = m + h * nu + k; if (kA[t] !== A || kB[t] !== L) break grow; }
            h++;
          }
        }
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) kA[m + y * nu + x] = 0;
        const layer = (A >> 8) - 1, plane = a + (F.s > 0 ? 1 : 0);
        const U0 = lo[u] + i, V0 = lo[v] + j;
        const n = [0, 0, 0]; n[ax] = F.s;
        const mk = (du, dv, aa, ll) => {
          const c = [0, 0, 0]; c[ax] = plane; c[u] = U0 + du; c[v] = V0 + dv;
          return buf.vert(c[0], c[1], c[2], n[0], n[1], n[2], layer, AO[aa], (ll & 15) * 17, (ll >> 4) * 17);
        };
        const v0 = mk(0, 0, a0, l0), v1 = mk(w, 0, a1, l1), v2 = mk(w, h, a2, l2), v3 = mk(0, h, a3, l3);
        const flip = a0 + a2 + (l0 + l2) / 64 < a1 + a3 + (l1 + l3) / 64;
        // winding: (u × v) points along +axis for z-faces only; flip the others
        const ccw = ax === 2 ? F.s > 0 : F.s < 0;
        if (ccw) buf.quad(v0, v1, v2, v3, flip); else buf.quad(v3, v2, v1, v0, !flip);
        i += w;
      }
    }
  }
  return buf.build();
}
