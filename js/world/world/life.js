/* Everything that moves on its own: boats, birds, butterflies, animals, flags,
   bonfire, holograms, doors, floating books and collectible badges. */
import * as THREE from "../../vendor/three.module.min.js";
import { Batch, geo } from "../engine/batch.js";
import { voxelMaterial, glowMaterial } from "../engine/materials.js";
import { SEA_SURFACE, SEA } from "../engine/grid.js";
import { rng, damp } from "../engine/noise.js";

const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(1, 1, 1);
const setM = (im, i, x, y, z, rx, ry, rz, s = 1) => im.setMatrixAt(i, m4.compose(v3.set(x, y, z), q4.setFromEuler(e3.set(rx, ry, rz, "YXZ")), s3.set(s, s, s)));

/** original passenger ferry: white hull, red band, twin yellow life rafts */
export function ferryGeometry() {
  const b = new Batch(), W = 0xfaf7ef, R = 0xc92a34, Y = 0xffc22e, DK = 0x2b3646;
  for (let i = 0; i < 9; i++) { const t = i / 8, w = 4.6 - Math.pow(Math.max(0, t - 0.55) / 0.45, 2) * 3.4, x = -8 + i * 2; b.box(x, 0.3, 0, 2.02, 1.4, w * 0.82, R); b.box(x, 1.35, 0, 2.02, 0.9, w, W); b.box(x, 1.72, 0, 2.03, 0.2, w + 0.1, R); b.box(x, 1.9, 0, 2.02, 0.16, w - 0.1, 0xc69262, { tile: "wood" }); if (i < 8) for (const s of [-1, 1]) { b.box(x, 2.5, s * (w / 2 - 0.1), 2.02, 0.1, 0.1, 0xd7dde3); b.box(x, 2.2, s * (w / 2 - 0.1), 0.1, 0.6, 0.1, 0xd7dde3); } }
  b.box(-2, 3.05, 0, 11, 2.2, 3.5, W); b.box(-2, 3.3, 0, 11.06, 0.9, 3.56, DK, { e: 0.1 }); for (let i = 0; i < 9; i++) b.box(-6.9 + i * 1.22, 3.3, 0, 0.2, 0.92, 3.6, W); b.box(-2, 4.22, 0, 11.6, 0.2, 4.1, R); b.box(-2.6, 4.4, 0, 9.4, 0.16, 3.6, W);
  b.box(2, 5.2, 0, 2.8, 1.6, 2.8, W); b.box(2.2, 5.45, 0, 2.5, 0.7, 2.86, DK, { e: 0.12 }); b.box(2, 6.1, 0, 3.3, 0.18, 3.2, R); b.box(1.6, 7.3, 0, 0.14, 2.4, 0.14, 0xd7dde3); b.box(1.6, 7.6, 0, 0.12, 0.12, 1.8, 0xd7dde3); b.box(1.6, 8.5, 0, 0.26, 0.26, 0.26, 0xff5f4a, { e: 1 });
  for (const x of [-5.6, -3.2]) for (const s of [-1, 1]) { b.box(x, 4.95, s * 1.25, 1.5, 0.8, 0.9, Y); b.box(x, 4.95, s * 1.25, 0.2, 0.86, 0.96, 0xe8912a); } b.box(-1.1, 5.3, 0, 1.0, 1.9, 1.0, R); b.box(-1.1, 6.05, 0, 1.06, 0.3, 1.06, DK);
  for (let i = 0; i < 6; i++) b.box(-6.5 + i * 2, 1.6, 2.36, 0.62, 0.62, 0.14, i & 1 ? 0xff8a3c : W); b.box(9.1, 1.9, 0, 0.3, 0.9, 0.5, W);
  return b.build();
}
/** bangka — outrigger canoe */
function bangka(c) { const b = new Batch(); for (let i = 0; i < 9; i++) { const t = Math.abs(i - 4) / 4; b.box(-3.2 + i * 0.8, 0.12 + t * t * 0.55, 0, 0.82, 0.5, 0.85 - t * 0.5, i === 0 || i === 8 ? 0xfaf7ef : c); b.box(-3.2 + i * 0.8, 0.38 + t * t * 0.55, 0, 0.82, 0.08, 0.95 - t * 0.5, 0xfaf7ef); } for (const s of [-1, 1]) { b.box(0, 0.05, s * 2, 5, 0.14, 0.14, 0xcdb566); for (const x of [-1.6, 1.6]) b.box(x, 0.42, s, 0.1, 0.1, 2.1, 0xcdb566, { pitch: s * 0.18 }); } b.box(-0.4, 0.5, 0, 0.5, 0.08, 0.7, 0x9a6a42); b.box(1.1, 0.5, 0, 0.5, 0.08, 0.7, 0x9a6a42); return b.build(); }

export class Life {
  constructor(ctx, scene) {
    this.ctx = ctx; this.scene = scene; this.grid = ctx.grid; this.t = 0;
    this.solid = voxelMaterial({}); this.r = rng(808);
    this.boats(); this.birds(); this.critters(); this.flags(); this.holos(); this.doors(); this.books(); this.badges(); this.fires();
  }
  mesh(g, shadow = true, mat = this.solid) { const m = new THREE.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; this.scene.add(m); return m; }
  boats() {
    const g = ferryGeometry(); this.ferry = this.mesh(g); const f = this.ctx.ferryDock; this.ferry.position.set(f.x, f.y, f.z); this.ferry.rotation.y = f.yaw; this.ferryBase = { ...f };
    this.ctx.colliders.add(f.x - 2.4, f.y, f.z - 9, f.x + 2.4, f.y + 2, f.z + 9); this.cruiser = this.mesh(g); this.bangkas = [];
    const cols = [0x2f7fc4, 0xe2504a, 0x3aa66b, 0xffb43a, 0x59c6ff]; [[27, 142, 0.4], [26, 152, -0.3], [29, 161, 0.9], [86, 229, 1.7], [104, 232, 1.2]].forEach(([x, z, a], i) => { let X = x; for (let k = 0; k < 30 && this.grid.ground(X, z) >= SEA - 1; k++) X--; const m = this.mesh(bangka(cols[i])); m.userData = { x: X, z, a, p: i * 1.7 }; this.bangkas.push(m); });
  }
  birds() {
    const n = 16; this.birdN = n; const W = 0xffffff; this.bBody = new THREE.InstancedMesh(geo([[0, 0, 0, 0.26, 0.22, 0.8, W], [0, 0.08, 0.5, 0.2, 0.2, 0.24, W], [0, 0.05, 0.68, 0.08, 0.07, 0.16, 0xffb43a], [0, 0.02, -0.5, 0.3, 0.05, 0.3, 0xc9d2da]]), this.solid, n); this.bWing = new THREE.InstancedMesh(geo([[0.45, 0, 0, 0.9, 0.06, 0.36, W], [1.05, 0, -0.06, 0.5, 0.05, 0.24, 0x5c6673]]), this.solid, n * 2);
    this.flocks = Array.from({ length: n }, (_, i) => { const f = i < 7 ? 0 : i < 12 ? 1 : 2; return { cx: [150, 60, 210][f], cz: [120, 190, 80][f], R: [62, 34, 40][f] + (i % 5) * 2.4, y: [48, 36, 34][f] + (i % 4) * 1.6, sp: [0.1, -0.14, 0.12][f], ph: i * 0.09 + f * 2, fl: this.r() * 6 }; });
    // butterflies share the wing trick near flower beds
    const k = 14, bf = [0xffb43a, 0x59c6ff, 0xf889ad, 0xfdf6e8]; this.flyN = k; this.fWing = new THREE.InstancedMesh(geo([[0.11, 0, 0.03, 0.2, 0.02, 0.17, 0xffffff], [0.09, 0, -0.11, 0.15, 0.02, 0.12, 0xffffff]]), this.solid, k * 2); this.flies = Array.from({ length: k }, (_, i) => { const a = this.r() * 6.28, d = 14 + this.r() * 26, x = 128 + Math.cos(a) * d, z = 134 + Math.sin(a) * d; const c = new THREE.Color(bf[i % 4]); this.fWing.setColorAt(i * 2, c); this.fWing.setColorAt(i * 2 + 1, c); return { x, z, y: this.grid.top(x, z), ph: this.r() * 20 }; });
    for (const m of [this.bBody, this.bWing, this.fWing]) { m.frustumCulled = false; this.scene.add(m); }
  }
  critters() {
    const hen = [[0, 0.36, 0, 0.36, 0.34, 0.5, 0xf4ead6], [0, 0.42, -0.3, 0.2, 0.3, 0.14, 0xb5563f], [0, 0.66, 0.24, 0.2, 0.26, 0.2, 0xf4ead6], [0, 0.82, 0.24, 0.07, 0.1, 0.16, 0xd8303a], [0, 0.64, 0.38, 0.08, 0.07, 0.1, 0xffb43a], [0.2, 0.38, 0, 0.05, 0.22, 0.34, 0xe0cda8], [-0.2, 0.38, 0, 0.05, 0.22, 0.34, 0xe0cda8]];
    const dog = [[0, 0.62, 0, 0.42, 0.4, 0.95, 0xc98f55], [0, 0.55, 0.05, 0.43, 0.2, 0.7, 0xf0dcb8], [0, 0.95, 0.58, 0.4, 0.38, 0.38, 0xc98f55], [0, 0.86, 0.82, 0.22, 0.18, 0.2, 0xf0dcb8], [0, 0.91, 0.93, 0.1, 0.08, 0.05, 0x20242c], [0.15, 1.2, 0.52, 0.11, 0.18, 0.09, 0x8a5a34], [-0.15, 1.2, 0.52, 0.11, 0.18, 0.09, 0x8a5a34], [0.11, 1.0, 0.78, 0.06, 0.07, 0.03, 0x14181f], [-0.11, 1.0, 0.78, 0.06, 0.07, 0.03, 0x14181f], [0, 0.95, -0.58, 0.1, 0.42, 0.1, 0xc98f55, { pitch: -0.5 }]];
    const bull = [[0, 1.15, 0, 1.0, 0.95, 2.0, 0x4d5563], [0, 1.3, 0.95, 0.72, 0.72, 0.5, 0x4d5563], [0, 1.25, 1.45, 0.56, 0.6, 0.72, 0x59626f], [0, 1.02, 1.85, 0.42, 0.32, 0.22, 0x8b929b], [0.5, 1.62, 1.25, 0.62, 0.14, 0.18, 0x2f353f], [-0.5, 1.62, 1.25, 0.62, 0.14, 0.18, 0x2f353f], [0.82, 1.66, 1.05, 0.14, 0.13, 0.5, 0x2f353f], [-0.82, 1.66, 1.05, 0.14, 0.13, 0.5, 0x2f353f], [0.3, 1.36, 1.62, 0.05, 0.1, 0.1, 0x14181f], [-0.3, 1.36, 1.62, 0.05, 0.1, 0.1, 0x14181f], [0, 1.0, -1.04, 0.1, 0.8, 0.08, 0x3b4350]];
    this.packs = [];
    const pack = (g, leg, legs, homes, sp, legH) => { const n = homes.length, body = new THREE.InstancedMesh(geo(g), this.solid, n), L = new THREE.InstancedMesh(geo([[0, -legH / 2, 0, ...leg]]), this.solid, n * legs.length); for (const m of [body, L]) { m.castShadow = true; m.frustumCulled = false; this.scene.add(m); } this.packs.push({ body, L, legs, legH, sp, a: homes.map(([x, z, R]) => ({ x, z, hx: x, hz: z, R, yaw: this.r() * 6, ty: 0, go: 0, w: this.r() * 4, ph: 0, y: this.grid.ground(x, z) })) }); };
    pack(hen, [0.06, 0.22, 0.06, 0xffb43a], [[-0.09, 0], [0.09, 0]], [[80, 141, 6], [82, 144, 6], [79, 145, 5], [41, 142, 5], [43, 150, 5], [38, 153, 5]], 0.9, 0.22); pack(dog, [0.13, 0.46, 0.13, 0xf0dcb8], [[-0.13, 0.34], [0.13, 0.34], [-0.13, -0.34], [0.13, -0.34]], [[84, 130, 9], [122, 152, 9], [94, 196, 6]], 1.5, 0.46); pack(bull, [0.26, 0.72, 0.26, 0x3b4350], [[-0.32, 0.68], [0.32, 0.68], [-0.32, -0.68], [0.32, -0.68]], [[73, 160, 5], [49, 165, 4]], 0.55, 0.72);
  }
  flags() { const fm = voxelMaterial({ flag: true, double: true }); for (const f of this.ctx.flags) { const b = new Batch(); for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) b.box(0.15 + i * 0.24, 0.4 - j * 0.42, 0, 0.24, 0.42, 0.05, f.colors[j]); const m = this.mesh(b.build(), true, fm); m.position.set(f.x, f.y, f.z); m.rotation.y = f.yaw; } }
  holos() {
    const cyl = new THREE.CylinderGeometry(1, 0.86, 1, 8, 1, true).translate(0, 0.5, 0); this.holoM = new Map(); for (const h of this.ctx.holos) { const key = `${h.color}:${h.a ?? 0.4}`; if (!this.holoM.has(key)) this.holoM.set(key, { mat: glowMaterial({ color: h.color, alpha: h.a ?? 0.4 }), l: [] }); this.holoM.get(key).l.push(h); }
    for (const { mat, l } of this.holoM.values()) { const parts = l.map((h) => cyl.clone().scale(h.r, h.h, h.r).translate(h.x, h.y, h.z)), pos = [], uv = [], idx = []; for (const p of parts) { const o = pos.length / 3; pos.push(...p.attributes.position.array); uv.push(...p.attributes.uv.array); for (const i of p.index.array) idx.push(i + o); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv.map((v, i) => v), 2)); g.setIndex(idx); const m = new THREE.Mesh(g, mat); m.renderOrder = 8; this.scene.add(m); }
    this.ringG = new THREE.TorusGeometry(1, 0.045, 4, 8); this.rings = this.ctx.rings.map((r) => { const m = new THREE.Mesh(this.ringG, new THREE.MeshBasicMaterial({ color: r.color, transparent: true, opacity: 0.9 })); m.position.set(r.x, r.y, r.z); m.rotation.x = Math.PI / 2; m.scale.setScalar(r.r); m.userData = r; this.scene.add(m); return m; });
    // the lab's core: a rotating voxel </>
    const c = this.ctx.core; const b = new Batch(); ["..#...#.#..", ".#....#..#.", "#....#....#", ".#...#...#.", "..#.#...#.."].forEach((row, y) => [...row].forEach((ch, x) => { if (ch === "#") b.box((x - 5) * 0.32, (2 - y) * 0.32, 0, 0.31, 0.31, 0.31, x > 3 && x < 8 && y !== 2 ? 0xffb43a : 0x9fe0ff, { e: 0.9 }); })); this.core = this.mesh(b.build(), false, voxelMaterial({ fade: true })); this.core.position.set(c.x, c.y + 0.4, c.z);
    if (this.ctx.lighthouse) { const l = this.ctx.lighthouse; this.beam = new THREE.Mesh(new THREE.ConeGeometry(4, 60, 6, 1, true).rotateZ(Math.PI / 2).translate(30, 0, 0), new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); this.beam.position.set(l.x, l.y, l.z); this.scene.add(this.beam); }
  }
  doors() {
    this.doorList = this.ctx.doors.map((d) => {
      const g = new THREE.Group(); g.position.set(d.x, d.y, d.z); g.rotation.y = d.yaw; const w = d.width / 2, leaves = [];
      for (const s of [-1, 1]) { const b = new Batch(this.grid); b.light = null; const k = -s; const fr = 0.14; if (d.glass) { b.box(k * w / 2, d.height / 2, 0, w, fr, 0.12, d.color); b.box(k * w / 2, d.height - fr / 2, 0, w, fr, 0.14, d.color); b.box(k * w / 2, fr / 2, 0, w, fr, 0.14, d.color); for (const x of [fr / 2, w - fr / 2]) b.box(k * x, d.height / 2, 0, fr, d.height, 0.14, d.color); } else { b.box(k * w / 2, d.height / 2, 0, w - 0.03, d.height - 0.04, 0.16, d.color, { tile: "wood" }); b.box(k * w / 2, d.height * 0.68, 0, w * 0.6, d.height * 0.34, 0.2, d.color); b.box(k * w / 2, d.height * 0.26, 0, w * 0.6, d.height * 0.28, 0.2, d.color); } b.box(k * (w - 0.18), d.height * 0.45, 0, 0.08, 0.3, 0.3, 0xf0bb3f); const m = new THREE.Mesh(b.build(), this.solid); m.castShadow = true; m.receiveShadow = true; m.position.x = s * w; g.add(m); leaves.push(m); }
      this.scene.add(g); const c = Math.abs(Math.cos(d.yaw)) > 0.5, hw = d.width / 2; const col = this.ctx.colliders.add(d.x - (c ? hw : 0.12), d.y, d.z - (c ? 0.12 : hw), d.x + (c ? hw : 0.12), d.y + d.height, d.z + (c ? 0.12 : hw)); return { d, g, leaves, col, k: 0 };
    });
    // the loose bookcase
    const s = this.ctx.secretDoor; if (s) { const b = new Batch(); b.box(0, 1.5, -0.2, 2.3, 3, 0.1, 0x5d3d27); for (const x of [-1.1, 1.1]) b.box(x, 1.5, 0, 0.12, 3, 0.5, 0x6b4630); const cl = [0xc94f43, 0x3b6ea5, 0xf0b543, 0x3f7f5f, 0xe8dcc0]; for (let y = 0; y < 5; y++) { b.box(0, y * 0.72 + 0.05, 0, 2.2, 0.08, 0.5, 0x6b4630); if (y < 4) for (let x = 0; x < 12; x++) b.box(-0.95 + x * 0.17, y * 0.72 + 0.32, 0.02, 0.13, 0.42 + ((x * 5 + y) % 3) * 0.05, 0.3, cl[(x * 3 + y) % 5]); } this.secret = this.mesh(b.build()); this.secret.position.set(s.x, s.y, s.z); this.secret.rotation.y = s.yaw + Math.PI / 2; this.secretK = 0; this.secretOpen = false; const col = this.ctx.colliders.add(s.x - 1.15, s.y, s.z - 0.35, s.x + 1.15, s.y + 3, s.z + 0.35); this.secretCol = col; }
  }
  books() {
    this.bookM = this.ctx.books.map((b) => { const cv = [0xc94f43, 0x3b6ea5, 0x3f7f5f, 0xe08a2c][b.i % 4], t = new Batch(); for (const s of [-1, 1]) { t.box(s * 0.42, 0, 0, 0.84, 0.05, 1.1, cv, { roll: s * 0.22 }); t.box(s * 0.4, 0.07, 0, 0.76, 0.1, 1.0, 0xfdf6e8, { roll: s * 0.22, e: 0.12 }); for (let k = 0; k < 5; k++) t.box(s * 0.4, 0.16 + 0.0, -0.32 + k * 0.15, 0.5 - (k % 2) * 0.12, 0.02, 0.05, 0x8b8272, { roll: s * 0.22 }); } const m = this.mesh(t.build(), false); m.position.set(b.x, b.y, b.z); m.rotation.set(0.6, b.yaw, 0, "YXZ"); m.userData = b; return m; });
  }
  badges() {
    const b = new Batch(), g = 0xffc23d, c = 0x59c6ff; ["  ####  ", " #....# ", "#.<..>.#", "#<....>#", "#.<..>.#", " #....# ", "  ####  "].forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== " ") b.box((x - 3.5) * 0.12, (3 - y) * 0.12, 0, 0.12, 0.12, ch === "." ? 0.1 : 0.2, ch === "#" ? g : ch === "." ? 0x1d3557 : c, { e: ch === "." ? 0.05 : 0.7 }); }));
    this.badgeG = b.build(); this.badgeM = this.ctx.badges.map((p, i) => { const m = this.mesh(this.badgeG, false); m.position.set(p.x, p.y, p.z); m.userData = { ...p, i }; return m; });
  }
  fires() { const g = geo([[0, 0.35, 0, 0.5, 0.7, 0.5, 0xff8a2c, { e: 1 }], [0, 0.65, 0, 0.32, 0.7, 0.32, 0xffc23d, { e: 1 }], [0.2, 0.3, 0.15, 0.26, 0.5, 0.26, 0xff5f2c, { e: 1 }], [-0.2, 0.32, -0.1, 0.26, 0.56, 0.26, 0xff5f2c, { e: 1 }]]); this.fireM = this.ctx.fires.map((f) => { const m = this.mesh(g, false); m.position.set(f.x, f.y, f.z); return m; }); }

  update(dt, focus, night) {
    this.t += dt; const t = this.t, near = (o, d) => Math.abs(o.x - focus.x) < d && Math.abs(o.z - focus.z) < d;
    const f = this.ferry, b = this.ferryBase; f.position.y = b.y + Math.sin(t * 0.9) * 0.1; f.rotation.set(Math.sin(t * 0.7) * 0.012, b.yaw, Math.sin(t * 0.8 + 1) * 0.02, "YXZ");
    const a = t * 0.014 + 1.9, C = this.cruiser; C.position.set(128 + Math.cos(a) * 134, SEA_SURFACE - 0.1 + Math.sin(t) * 0.12, 128 + Math.sin(a) * 126); C.rotation.set(Math.sin(t * 0.9) * 0.02, -a - Math.PI / 2, Math.sin(t * 1.1) * 0.025, "YXZ");
    for (const m of this.bangkas) { const u = m.userData; m.position.set(u.x, SEA_SURFACE - 0.12 + Math.sin(t * 1.2 + u.p) * 0.07, u.z); m.rotation.set(Math.sin(t + u.p) * 0.05, u.a + Math.sin(t * 0.3 + u.p) * 0.08, Math.sin(t * 1.3 + u.p) * 0.03, "YXZ"); }
    const vis = night < 0.8; this.bBody.visible = this.bWing.visible = vis; this.fWing.visible = night < 0.4;
    if (vis) { this.flocks.forEach((k, i) => { const g = t * k.sp + k.ph, x = k.cx + Math.cos(g) * k.R, z = k.cz + Math.sin(g) * k.R * 0.8, y = k.y + Math.sin(t * 0.4 + k.fl) * 1.5, yaw = Math.atan2(-Math.sin(g) * k.sp, Math.cos(g) * 0.8 * k.sp), roll = k.sp > 0 ? 0.25 : -0.25, glide = Math.sin(t * 0.5 + k.fl) > 0.2, fl = glide ? 0.12 : Math.sin(t * 9 + k.fl) * 0.65; setM(this.bBody, i, x, y, z, 0, yaw, roll); setM(this.bWing, i * 2, x, y + 0.05, z, 0, yaw, fl + roll); setM(this.bWing, i * 2 + 1, x, y + 0.05, z, 0, yaw + Math.PI, fl - roll); }); this.bBody.instanceMatrix.needsUpdate = this.bWing.instanceMatrix.needsUpdate = true; }
    if (this.fWing.visible) { this.flies.forEach((k, i) => { const x = k.x + Math.sin(t * 0.5 + k.ph) * 3 + Math.sin(t * 1.7 + k.ph) * 0.5, z = k.z + Math.cos(t * 0.43 + k.ph) * 3, y = k.y + 1.1 + Math.sin(t * 2.1 + k.ph) * 0.45, yaw = t * 0.5 + k.ph, fl = 0.2 + Math.abs(Math.sin(t * 13 + k.ph)) * 1.1; setM(this.fWing, i * 2, x, y, z, 0, yaw, fl); setM(this.fWing, i * 2 + 1, x, y, z, 0, yaw + Math.PI, fl); }); this.fWing.instanceMatrix.needsUpdate = true; }
    for (const p of this.packs) { p.a.forEach((c, i) => { c.w -= dt; if (c.w < 0) { c.go = c.go ? 0 : 1; c.w = c.go ? 1.5 + this.r() * 3 : 1.5 + this.r() * 4; const far = Math.hypot(c.x - c.hx, c.z - c.hz) > c.R; c.ty = far ? Math.atan2(c.hx - c.x, c.hz - c.z) : c.yaw + (this.r() - 0.5) * 2.4; }
      const flee = Math.hypot(c.x - focus.x, c.z - focus.z) < 1.7; if (flee && p.sp < 1) { c.go = 1; c.w = 1; c.ty = Math.atan2(c.x - focus.x, c.z - focus.z); } let d = (c.ty - c.yaw) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; c.yaw += d * damp(4, dt);
      if (c.go) { const sp = p.sp * (flee ? 2.4 : 1), nx = c.x + Math.sin(c.yaw) * sp * dt, nz = c.z + Math.cos(c.yaw) * sp * dt, h = this.grid.top(nx, nz, Math.min(70, Math.ceil(c.y) + 2)); if (Math.abs(h - c.y) < 1.2 && h >= SEA) { c.x = nx; c.z = nz; c.gy = h; c.ph += (sp * dt * 5) / Math.max(p.legH, 0.3); } else c.ty = c.yaw + 2; } c.y += ((c.gy ?? c.y) - c.y) * damp(10, dt);
      const bob = c.go ? Math.abs(Math.sin(c.ph)) * 0.05 : Math.sin(t * 1.6 + i) * 0.012, peck = !c.go && p.sp < 1 && Math.sin(t * 0.7 + i * 2) > 0.5 ? Math.abs(Math.sin(t * 5)) * 0.35 : 0; setM(p.body, i, c.x, c.y + bob, c.z, peck, c.yaw, 0); p.legs.forEach(([lx, lz], k) => { const s = Math.sin(c.yaw), o = Math.cos(c.yaw); setM(p.L, i * p.legs.length + k, c.x + lx * o + lz * s, c.y + p.legH, c.z - lx * s + lz * o, c.go ? Math.sin(c.ph + (k % 3 ? Math.PI : 0)) * 0.6 : 0, c.yaw, 0); }); }); p.body.instanceMatrix.needsUpdate = p.L.instanceMatrix.needsUpdate = true; }
    this.rings.forEach((r, i) => { const u = r.userData; if (u.pulse) { const k = (t * 0.5) % 1; r.scale.setScalar(0.5 + k * u.r * 1.8); r.material.opacity = (1 - k) * 0.8; } else { r.rotation.set(Math.PI / 2 + Math.sin(t * 0.6 + i) * 0.22, Math.cos(t * 0.5 + i) * 0.22, t * 0.4); } });
    this.core.rotation.y = t * 0.6; this.core.position.y = this.ctx.core.y + 0.4 + Math.sin(t * 1.2) * 0.12; if (this.beam) { this.beam.rotation.y = t * 0.5; this.beam.material.opacity = 0.16 * night; }
    this.bookM.forEach((m, i) => { m.position.y = m.userData.y + Math.sin(t * 1.3 + i) * 0.07; }); this.badgeM.forEach((m) => { if (m.visible) { m.rotation.y = t * 1.6 + m.userData.i; m.position.y = m.userData.y + Math.sin(t * 2 + m.userData.i) * 0.1; } }); this.fireM.forEach((m) => { m.scale.set(1 + Math.sin(t * 9) * 0.08, 1 + Math.sin(t * 13) * 0.16 + Math.sin(t * 7.3) * 0.1, 1 + Math.cos(t * 11) * 0.08); m.rotation.y = t * 2; });
    for (const o of this.doorList) { const open = near(o.d, 3.4) && Math.abs(focus.y - o.d.y) < 4 && Math.hypot(o.d.x - focus.x, o.d.z - focus.z) < 3.4; const was = o.k; o.k += ((open ? 1 : 0) - o.k) * damp(open ? 7 : 4, dt); o.col.on = o.k < 0.25; if (open && was < 0.02 && this.onDoor) this.onDoor(o.d); if (Math.abs(o.k - was) > 1e-4) o.leaves.forEach((l, i) => { const s = i ? 1 : -1, w = o.d.width / 2; if (o.d.slide) l.position.x = s * w * (1 + o.k * 0.92); else l.rotation.y = s * o.k * 1.75; }); }
    if (this.secret) { this.secretK += ((this.secretOpen ? 1 : 0) - this.secretK) * damp(2.4, dt); this.secret.position.x = this.ctx.secretDoor.x - this.secretK * 2.5; this.secretCol.on = this.secretK < 0.5; }
  }
}
