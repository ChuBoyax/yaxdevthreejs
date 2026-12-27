/* Tropical planting. Species are little box models; placement follows biome,
   slope and distance to paths, water and buildings, so nothing blocks a door. */
import * as THREE from "../../vendor/three.module.min.js";
import { Batch } from "../engine/batch.js";
import { voxelMaterial } from "../engine/materials.js";
import { W, D, SEA } from "../engine/grid.js";
import { B } from "../engine/blocks.js";
import { rng, fbm } from "../engine/noise.js";
import { PADS, LOTS } from "./layout.js";

const L = { tile: "leaf" }, T = { tile: "log" };

function palm(seed, h, lean) {
  const r = rng(seed), b = new Batch(), n = Math.round(h / 0.9); let x = 0, z = 0;
  for (let i = 0; i < n; i++) { const t = i / n, w = 0.52 - t * 0.2; x = lean * t * t * 1.6; b.box(x, i * 0.9 + 0.4, z, w, 0.94, w, i & 1 ? 0xb39a7a : 0x9c8262, i ? {} : { ao: 140 }); b.box(x, i * 0.9 + 0.82, z, w + 0.08, 0.1, w + 0.08, 0x826a4e); }
  const top = n * 0.9; for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.4; b.box(x + Math.cos(a) * 0.32, top - 0.22, z + Math.sin(a) * 0.32, 0.36, 0.38, 0.36, i & 1 ? 0x7a9a3c : 0x8a5a34); }
  const g = [0x6fb23f, 0x5a9e38, 0x86c44c];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + r() * 0.3, up = 0.42 + r() * 0.35, len = 3.1 + r() * 0.8; let px = x, py = top, pz = z, pitch = up;
    for (let k = 0; k < 5; k++) { const s = len / 5, c = Math.cos(pitch) * s, d = Math.sin(pitch) * s; px += Math.cos(a) * c; pz += Math.sin(a) * c; py += d; b.box(px - Math.cos(a) * c / 2, py - d / 2, pz - Math.sin(a) * c / 2, s * 1.12, 0.11, [0.5, 0.92, 1.0, 0.78, 0.42][k], g[(i + (k > 2 ? 1 : 0)) % 3], { yaw: -a, roll: pitch, tile: "leaf" }); pitch -= 0.42 + k * 0.05; }
  }
  return b.build();
}
function tree(seed, h, r0, cols, trunk = 0x7a5638) {
  const r = rng(seed), b = new Batch(); b.box(0, h / 2, 0, 0.62, h, 0.62, trunk, { ...T, ao: 140 }); b.box(0, 0.2, 0, 1.0, 0.4, 1.0, trunk, T); for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(); b.box(Math.cos(a) * 0.7, h * 0.82, Math.sin(a) * 0.7, 1.5, 0.3, 0.3, trunk, { yaw: -a, roll: 0.5, tile: "log" }); }
  const blobs = [[0, h + r0 * 0.35, 0, r0 * 1.9, r0 * 1.15, r0 * 1.9], [0, h + r0 * 1.05, 0, r0 * 1.25, r0 * 0.7, r0 * 1.25]];
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + r() * 0.6, d = r0 * (0.75 + r() * 0.4), s = r0 * (0.72 + r() * 0.5); blobs.push([Math.cos(a) * d, h + (r() - 0.25) * r0 * 0.75, Math.sin(a) * d, s, s * 0.72, s]); }
  blobs.forEach(([x, y, z, sx, sy, sz], i) => { const q = (v) => Math.round(v * 2) / 2; b.box(q(x), q(y), q(z), Math.max(1, q(sx)), Math.max(0.5, q(sy)), Math.max(1, q(sz)), cols[i % cols.length], { ...L, ao: 150 }); });
  for (let i = 0; i < 9; i++) { const a = r() * 6.3, d = r0 * (0.9 + r() * 0.35); b.box(Math.cos(a) * d, h + (r() * 1.1) * r0, Math.sin(a) * d, 0.5, 0.5, 0.5, cols[i % cols.length], L); }
  return b.build();
}
function bamboo(seed) { const r = rng(seed), b = new Batch(); for (let i = 0; i < 9; i++) { const x = (r() - 0.5) * 1.8, z = (r() - 0.5) * 1.8, h = 5 + r() * 3.4, lx = (r() - 0.5) * 0.24, lz = (r() - 0.5) * 0.24; for (let k = 0; k < h; k++) { b.box(x + lx * k, k + 0.5, z + lz * k, 0.17, 1, 0.17, k & 1 ? 0x9ab84c : 0x87a742); } for (let k = 2; k < h; k += 1.1) { const a = r() * 6.3; b.box(x + lx * k + Math.cos(a) * 0.45, k + 0.6, z + lz * k + Math.sin(a) * 0.45, 0.95, 0.08, 0.3, r() > 0.5 ? 0x7fb544 : 0x95c653, { yaw: -a, roll: -0.35 }); } } return b.build(); }
function banana(seed) { const r = rng(seed), b = new Batch(); b.box(0, 1.1, 0, 0.42, 2.2, 0.42, 0x9db25a, { ao: 140 }); for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.28 + r() * 0.4; let p = 1.0, d = 0, y = 2.1; for (let k = 0; k < 4; k++) { const s = 0.62; const nd = d + Math.cos(p) * s, ny = y + Math.sin(p) * s; b.box(Math.cos(a) * (d + nd) / 2, (y + ny) / 2, Math.sin(a) * (d + nd) / 2, s * 1.1, 0.07, [0.4, 0.68, 0.7, 0.4][k], k & 1 ? 0x8fcf4a : 0x7dbd42, { yaw: -a, roll: p, tile: "leaf" }); d = nd; y = ny; p -= 0.52; } } b.box(0.3, 1.8, 0.1, 0.34, 0.5, 0.34, 0xf2c53d); return b.build(); }
function bush(seed, cols, flower) { const r = rng(seed), b = new Batch(); for (let i = 0; i < 6; i++) { const s = 0.55 + r() * 0.6; b.box((r() - 0.5) * 1.1, s * 0.42 + r() * 0.2, (r() - 0.5) * 1.1, s, s * 0.85, s, cols[i % cols.length], { ...L, ao: 140 }); } if (flower) for (let i = 0; i < 11; i++) b.box((r() - 0.5) * 1.6, 0.35 + r() * 0.7, (r() - 0.5) * 1.6, 0.19, 0.19, 0.19, flower[i % flower.length], { e: 0.05 }); return b.build(); }
function tuft(seed, cols, bloom) { const r = rng(seed), b = new Batch(); for (let i = 0; i < 5; i++) { const h = 0.28 + r() * 0.4; b.box((r() - 0.5) * 0.7, h / 2, (r() - 0.5) * 0.7, 0.09, h, 0.09, cols[i % cols.length], { ao: 165, roll: (r() - 0.5) * 0.4 }); } if (bloom) for (let i = 0; i < 3; i++) { const x = (r() - 0.5) * 0.6, z = (r() - 0.5) * 0.6, h = 0.42 + r() * 0.25; b.box(x, h / 2, z, 0.06, h, 0.06, 0x5da04a); b.box(x, h, z, 0.22, 0.12, 0.22, bloom[i % bloom.length]); b.box(x, h + 0.05, z, 0.09, 0.1, 0.09, 0xffe08a); } return b.build(); }
function rock(seed) { const r = rng(seed), b = new Batch(); for (let i = 0; i < 4; i++) { const s = 0.7 + r() * 1.1; b.box((r() - 0.5) * 1.3, s * 0.3, (r() - 0.5) * 1.3, s, s * 0.7, s * (0.7 + r() * 0.5), 0xffffff, { tile: r() > 0.45 ? "stone" : "moss", ao: 130 }); } return b.build(); }

const CELL = 64;

export class Vegetation {
  constructor(scene, grid, colliders) {
    this.scene = scene; this.grid = grid; this.colliders = colliders; this.groups = [];
    const G = [0x5fa548, 0x4d9140, 0x74b856], G2 = [0x3f8a4a, 0x35763f, 0x55a058], GY = [0x8fbf45, 0x7aad3c, 0xf2c94a], FL = [0xf25c8a, 0xf889ad, 0xffffff], G3 = [0x6aa84a, 0x86c25a, 0xe88a3c];
    this.mats = { tree: voxelMaterial({ sway: 0.011, fade: true }), leaf: voxelMaterial({ sway: 0.03, fade: true }), grass: voxelMaterial({ sway: 0.12 }), rock: voxelMaterial({}) };
    this.species = {
      palm: [[palm(1, 6.4, 1.1), palm(2, 7.6, -0.9), palm(3, 5.4, 1.9)], "tree", true, 0.34, 5], tree: [[tree(4, 3.4, 2.2, G), tree(5, 4.4, 2.7, G2), tree(6, 3.6, 2.3, GY), tree(7, 5.4, 2.6, G), tree(8, 3.2, 2.0, G3)], "tree", true, 0.42, 4],
      bamboo: [[bamboo(9), bamboo(10)], "leaf", true, 0.8, 4], banana: [[banana(11), banana(12)], "leaf", true, 0.25, 2], bush: [[bush(13, G), bush(14, G2, FL), bush(15, G, [0xffb43a, 0xff8a5c]), bush(16, G2, [0xc77dff, 0xe7b0ff])], "leaf", true, 0, 0],
      rock: [[rock(17), rock(18)], "rock", true, 0.6, 0.9], tuft: [[tuft(19, [0x7fbf52, 0x6aa945]), tuft(20, [0x8bc95a, 0x5f9d45])], "grass", false, 0, 0], flower: [[tuft(21, [0x6aa945], [0xffffff, 0xf889ad]), tuft(22, [0x6aa945], [0xffb43a, 0xff6f61]), tuft(23, [0x6aa945], [0x8fb8ff, 0xc77dff])], "grass", false, 0, 0],
    };
    this.place();
  }
  blocked(x, z, pad = 2) {
    for (const p of PADS) { const dx = Math.abs(x - p.x), dz = Math.abs(z - p.z); if (p.r ? Math.hypot(dx, dz) < p.r + pad : dx < p.hx + pad && dz < p.hz + pad) return true; }
    return false;
  }
  place() {
    const { grid } = this, r = rng(2026), items = {}, occ = new Uint8Array(W * D), blk = grid.id;
    for (const k in this.species) items[k] = this.species[k][0].map(() => []);
    const free = (x, z, rad) => { for (let a = -rad; a <= rad; a++) for (let b = -rad; b <= rad; b++) { const X = (x | 0) + a, Z = (z | 0) + b; if (X < 0 || Z < 0 || X >= W || Z >= D || occ[Z * W + X]) return false; } return true; };
    const claim = (x, z, rad) => { for (let a = -rad; a <= rad; a++) for (let b = -rad; b <= rad; b++) { const X = (x | 0) + a, Z = (z | 0) + b; if (X >= 0 && Z >= 0 && X < W && Z < D) occ[Z * W + X] = 1; } };
    const put = (kind, x, z, { s = 0.85 + r() * 0.35, v = null, rad = 1, force = false } = {}) => {
      const X = x | 0, Z = z | 0, h = grid.ground(X, Z); if (!force && (!free(x, z, rad) || grid.top(X, Z) !== h)) return false;
      claim(x, z, rad); const vi = v ?? (r() * items[kind].length) | 0; items[kind][vi].push([x, h, z, s, r() * Math.PI * 2]);
      const [, , , cr, ch] = this.species[kind]; if (cr) this.colliders.add(x - cr * s, h - 1, z - cr * s, x + cr * s, h + ch * s, z + cr * s); return true;
    };
    // composed planting first: avenues and framing trees
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, x = 128 + Math.cos(a) * 21.5, z = 128 + Math.sin(a) * 21.5; if (grid.pathDist[(z | 0) * W + (x | 0)] > 2.4 && z > 112) put("palm", x, z, { s: 1.05, v: i % 3, rad: 1 }); }
    for (const z of [152, 156, 164, 168, 176, 180]) for (const x of [124.2, 132]) if (grid.pathDist[z * W + (x | 0)] > 0.8) put("palm", x, z, { s: 0.95, v: 0 });
    for (const [x, z] of [[84, 126], [84, 143], [48, 124], [47, 144], [57, 152], [72, 119]]) put("palm", x, z, { s: 1.1 });
    for (let x = 158; x < 206; x += 8) for (const z of [107.6, 134.4]) if (grid.pathDist[(z | 0) * W + x] < 2 && grid.get(x, 15, z | 0) === B.sidewalk) put("bush", x + 3.5, z, { s: 0.8, v: 1 + ((x / 8) % 3 | 0), force: true });
    for (const [x, z] of [[115, 63], [153, 63], [114, 86], [154, 86], [112, 74], [156, 74]]) put("tree", x, z, { s: 1.1, rad: 2 });
    for (const [x, z] of [[158, 190], [178, 190], [110, 208], [146, 208], [112, 186], [90, 160], [90, 184], [116, 160]]) put("tree", x, z, { rad: 2 });
    // natural scatter
    for (let i = 0; i < 52000; i++) {
      const small = i > 24000; const x = 6 + r() * (W - 12), z = 6 + r() * (D - 12), X = x | 0, Z = z | 0, k = Z * W + X, h = grid.height[k];
      if (h < SEA || this.blocked(x, z)) continue; const pd = grid.pathDist[k], rd = grid.riverDist[k]; if (pd < 1.6 || rd < 1.2) continue;
      const top = blk[k * 72 + h - 1], dens = fbm(x * 0.05, z * 0.05, 123, 3), q = small ? 0.34 + r() * 0.66 : r() * 0.34, sand = top === B.sand, rockT = top === B.cliff || top === B.moss, green = top === B.grass || top === B.jungle, wild = top === B.jungle;
      if (sand) { if (q < 0.03 && h >= SEA) put("palm", x, z, { rad: 2 }); else if (q < 0.036) put("rock", x, z, { s: 0.8 }); }
      else if (rockT) { if (q < 0.02) put("rock", x, z, { rad: 1 }); else if (q < 0.055 && top === B.moss) put("tree", x, z, { rad: 2, s: 0.8 }); else if (q < 0.12) put("bush", x, z); }
      else if (green) {
        if (dens > 0.47 && q < 0.2) put("tree", x, z, { rad: wild ? 2 : 3 }); else if (q < 0.215) put("palm", x, z, { rad: 2 }); else if (q < 0.24 && (rd < 12 || dens > 0.52)) put("bamboo", x, z, { rad: 2 }); else if (q < 0.262 && h < 22) put("banana", x, z, { rad: 1 }); else if (q < 0.32) put("bush", x, z, { rad: 1 }); else if (q < 0.33) put("rock", x, z, { s: 0.7 });
        else if (q < 0.8) put("tuft", x, z, { rad: 0, s: 0.8 + r() * 0.7 }); else if (q < 0.93 && dens < 0.55) put("flower", x, z, { rad: 0, s: 0.9 + r() * 0.4 });
      }
    }
    // flower beds hugging the paths
    for (let i = 0; i < 9000; i++) { const x = 40 + r() * 170, z = 80 + r() * 140, k = (z | 0) * W + (x | 0), pd = grid.pathDist[k]; if (pd > 0.9 && pd < 2.6 && grid.riverDist[k] > 1.5 && blk[k * 72 + grid.height[k] - 1] === B.grass) put(r() > 0.45 ? "flower" : "tuft", x, z, { rad: 0, s: 0.9 }); }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
    this.count = {};
    for (const kind in items) {
      const [geos, mat, shadow] = this.species[kind], small = kind === "tuft" || kind === "flower", cell = small ? CELL / 2 : CELL; this.count[kind] = items[kind].reduce((a, b) => a + b.length, 0);
      geos.forEach((geo, vi) => {
        const cells = new Map(); for (const it of items[kind][vi]) { const key = ((it[0] / cell) | 0) * 64 + ((it[2] / cell) | 0); if (!cells.has(key)) cells.set(key, []); cells.get(key).push(it); }
        for (const list of cells.values()) {
          const im = new THREE.InstancedMesh(geo, this.mats[mat], list.length); im.castShadow = shadow; im.receiveShadow = true; let cx = 0, cz = 0;
          list.forEach(([x, y, z, s, a], i) => { q.setFromAxisAngle(up, a); im.setMatrixAt(i, m4.compose(v.set(x, y - 0.05, z), q, sc.set(s, s * (0.92 + ((i * 37) % 17) / 100), s))); const j = 0.88 + ((i * 53) % 23) / 100; im.setColorAt(i, c.setRGB(j * (0.97 + ((i * 7) % 9) / 100), j, j * 0.96)); cx += x; cz += z; });
          im.computeBoundingSphere(); im.matrixAutoUpdate = false; this.scene.add(im); this.groups.push({ im, kind, small, full: list.length, x: cx / list.length, z: cz / list.length });
        }
      });
    }
  }
  /** distance culling + density scaling */
  update(cam, q) {
    for (const g of this.groups) {
      const d = Math.hypot(g.x - cam.x, g.z - cam.z) - (g.small ? 23 : 45); const lim = g.small ? q.grass : g.kind === "bush" || g.kind === "rock" || g.kind === "banana" ? q.detail : q.trees;
      g.im.visible = d < lim && (!g.small || cam.y < 70); g.im.count = Math.max(1, Math.round(g.full * (g.small ? q.density : 1)));
    }
  }
}
