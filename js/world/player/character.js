/* The voxel Boyet: an articulated figure whose feet are placed by a stride
   planner and solved with two-bone IK, so planted feet never slide. */
import * as THREE from "../../vendor/three.module.min.js";
import { geo } from "../engine/batch.js";
import { voxelMaterial } from "../engine/materials.js";
import { settings, bus } from "../core/state.js";
import { damp, clamp, lerp, smooth, angleDelta } from "../engine/noise.js";

const SCALE = 0.92, THIGH = 0.43, SHIN = 0.43, ANKLE = 0.1, HIP = 0.95;
const SKIN = 0xc98d5e, SKIN_D = 0xb57a4d, HAIR = 0x15161c, PANTS = 0x20242e, PANTS_D = 0x181b23, SHOE = 0xf6f7f9, SOLE = 0xd4dae2;
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return c.getHex(); };

/* pose channels */
const N = 21, [HY, HP, HR, SX, SY, SZ, NX, NY, ALX, ALZ, EL, ARX, ARZ, ER, TL, KL, FL, TR, KR, FR, HYAW] = Array.from({ length: N }, (_, i) => i);
const pose = () => new Float32Array(N);

function ik(z, y, pitch, out, t) {
  const d = Math.min(Math.hypot(z, y), THIGH + SHIN - 0.004), a = Math.atan2(z, -y);
  const A = Math.acos(clamp((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d), -1, 1)), K = Math.PI - Math.acos(clamp((THIGH * THIGH + SHIN * SHIN - d * d) / (2 * THIGH * SHIN), -1, 1));
  out[t] = -(a + A); out[t + 1] = K; out[t + 2] = a + A - K + pitch;
}

export class Character {
  constructor(scene) {
    this.root = new THREE.Group(); this.root.scale.setScalar(SCALE); scene.add(this.root);
    this.mat = voxelMaterial({ dyn: true }); this.meshes = [];
    const J = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.order = "YXZ"; p.add(g); return g; };
    this.hips = J(this.root, 0, HIP, 0); this.spine = J(this.hips, 0, 0.06, 0); this.head = J(this.spine, 0, 0.62, 0);
    this.armL = J(this.spine, 0.34, 0.54, 0); this.foreL = J(this.armL, 0, -0.29, 0); this.armR = J(this.spine, -0.34, 0.54, 0); this.foreR = J(this.armR, 0, -0.29, 0);
    this.legL = J(this.hips, 0.135, 0, 0); this.shinL = J(this.legL, 0, -THIGH, 0); this.footL = J(this.shinL, 0, -SHIN, 0); this.legR = J(this.hips, -0.135, 0, 0); this.shinR = J(this.legR, 0, -THIGH, 0); this.footR = J(this.shinR, 0, -SHIN, 0);
    this.dress(); bus.on("setting", ({ key }) => { if (["hoodie", "accent", "backpack"].includes(key)) this.dress(); });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0b1a2b, transparent: true, opacity: 0.32, depthWrite: false })); scene.add(this.blob);
    this.yaw = Math.PI; this.phase = 0; this.t = 0; this.w = { loco: 0, air: 0, swim: 0, sit: 0 }; this.squash = 0; this.act = null; this.actW = 0; this.lookYaw = 0; this.lookPitch = 0; this.light = [1, 0]; this.lean = 0; this.idleT = 0;
    this.p = { idle: pose(), loco: pose(), air: pose(), swim: pose(), sit: pose(), out: pose() };
  }
  /** (re)build the meshes: outfit colours come from settings */
  dress() {
    for (const m of this.meshes) { m.geometry.dispose(); m.parent.remove(m); } this.meshes = [];
    const H = new THREE.Color(settings.hoodie).getHex(), H2 = shade(H, 0.72), H3 = shade(H, 1.5), A = new THREE.Color(settings.accent).getHex(), glow = { e: 0.85 };
    const add = (joint, list) => { const m = new THREE.Mesh(geo(list), this.mat); m.castShadow = true; m.receiveShadow = true; joint.add(m); this.meshes.push(m); };
    add(this.hips, [[0, 0.01, 0, 0.5, 0.18, 0.3, PANTS], [0, 0.09, 0, 0.51, 0.05, 0.31, 0x3a3f4b], [0, 0.09, 0.158, 0.08, 0.06, 0.02, 0xc9ced6]]);
    const torso = [[0, 0.31, 0, 0.54, 0.6, 0.32, H], [0, 0.03, 0, 0.56, 0.08, 0.34, H2], [0, 0.15, 0.165, 0.34, 0.16, 0.03, H2], [0, 0.235, 0.172, 0.34, 0.02, 0.03, H3], // hem, pocket
      [0, 0.6, -0.12, 0.44, 0.16, 0.2, H2], [0, 0.56, -0.21, 0.36, 0.2, 0.1, H], [0, 0.6, 0.09, 0.36, 0.1, 0.16, H2], [0.07, 0.5, 0.168, 0.025, 0.16, 0.02, 0xf2f4f7], [-0.07, 0.48, 0.168, 0.025, 0.2, 0.02, 0xf2f4f7], [0.07, 0.41, 0.17, 0.035, 0.035, 0.025, A, glow], [-0.07, 0.37, 0.17, 0.035, 0.035, 0.025, A, glow], // hood + strings
      [0.275, 0.31, 0, 0.02, 0.56, 0.06, A], [-0.275, 0.31, 0, 0.02, 0.56, 0.06, A]];
    // chest mark: a tiny < Y >
    ["..#.....#..", ".#..#.#..#.", "#....#....#", ".#...#...#.", "..#..#..#.."].forEach((r, y) => [...r].forEach((c, x) => { if (c === "#") torso.push([(5 - x) * 0.026 - 0, 0.38 - y * 0.026, 0.164, 0.024, 0.024, 0.02, x < 3 || x > 7 ? 0xffb43a : 0xf4f8fc, { e: 0.6 }]); }));
    if (settings.backpack) torso.push([0, 0.32, -0.29, 0.42, 0.48, 0.26, 0x2a3342], [0, 0.18, -0.44, 0.32, 0.2, 0.08, 0x36425a], [0, 0.46, -0.425, 0.3, 0.03, 0.02, A, glow], [0, 0.18, -0.485, 0.18, 0.1, 0.012, 0x0f1826], [-0.05, 0.18, -0.494, 0.03, 0.05, 0.006, A, glow], [0.0, 0.18, -0.494, 0.03, 0.05, 0.006, A, glow], [0.05, 0.18, -0.494, 0.03, 0.05, 0.006, 0xffb43a, glow], [0.17, 0.62, -0.32, 0.03, 0.22, 0.03, 0x5a6780], [0.17, 0.74, -0.32, 0.05, 0.05, 0.05, A, glow], [0.18, 0.36, 0.165, 0.07, 0.46, 0.03, 0x36425a], [-0.18, 0.36, 0.165, 0.07, 0.46, 0.03, 0x36425a], [0.18, 0.61, 0.0, 0.07, 0.05, 0.34, 0x36425a], [-0.18, 0.61, 0.0, 0.07, 0.05, 0.34, 0x36425a]);
    add(this.spine, torso);
    const Y = 0.05;
    add(this.head, [[0, 0.02, 0, 0.2, 0.1, 0.2, SKIN_D], [0, 0.25 + Y, 0, 0.44, 0.42, 0.42, SKIN], [0.23, 0.22 + Y, 0, 0.03, 0.1, 0.09, SKIN_D], [-0.23, 0.22 + Y, 0, 0.03, 0.1, 0.09, SKIN_D],
      // hair: short sides, swept quiff like the logo
      [0, 0.45 + Y, -0.02, 0.48, 0.12, 0.47, HAIR], [0, 0.33 + Y, -0.2, 0.47, 0.26, 0.09, HAIR], [0.225, 0.37 + Y, -0.07, 0.04, 0.16, 0.3, HAIR], [-0.225, 0.37 + Y, -0.07, 0.04, 0.16, 0.3, HAIR], [0.02, 0.52 + Y, 0.06, 0.4, 0.08, 0.34, 0x1d1f27], [0.07, 0.55 + Y, 0.14, 0.3, 0.09, 0.2, 0x22242e], [0.03, 0.44 + Y, 0.205, 0.4, 0.09, 0.05, HAIR], [-0.13, 0.4 + Y, 0.215, 0.1, 0.05, 0.03, HAIR],
      // face
      [0.1, 0.23 + Y, 0.212, 0.085, 0.09, 0.012, 0xfaf7f2], [-0.1, 0.23 + Y, 0.212, 0.085, 0.09, 0.012, 0xfaf7f2], [0.09, 0.225 + Y, 0.218, 0.05, 0.075, 0.012, 0x2a1a12], [-0.09, 0.225 + Y, 0.218, 0.05, 0.075, 0.012, 0x2a1a12], [0.1, 0.25 + Y, 0.224, 0.018, 0.02, 0.008, 0xffffff], [-0.08, 0.25 + Y, 0.224, 0.018, 0.02, 0.008, 0xffffff], [0.1, 0.315 + Y, 0.216, 0.11, 0.028, 0.016, HAIR], [-0.1, 0.315 + Y, 0.216, 0.11, 0.028, 0.016, HAIR], [0, 0.175 + Y, 0.22, 0.05, 0.05, 0.03, SKIN_D], [0, 0.105 + Y, 0.213, 0.12, 0.022, 0.01, 0x7a3f2c], [0.07, 0.12 + Y, 0.213, 0.022, 0.022, 0.01, 0x7a3f2c], [-0.07, 0.12 + Y, 0.213, 0.022, 0.022, 0.01, 0x7a3f2c]]);
    for (const [arm, fore, s] of [[this.armL, this.foreL, 1], [this.armR, this.foreR, -1]]) {
      add(arm, [[0, -0.12, 0, 0.17, 0.36, 0.19, H], [s * 0.088, -0.12, 0, 0.012, 0.34, 0.05, A]]);
      add(fore, [[0, -0.09, 0, 0.16, 0.24, 0.18, H], [0, -0.21, 0, 0.17, 0.06, 0.19, H2], [0, -0.285, 0, 0.125, 0.12, 0.14, SKIN], [-s * 0.05, -0.27, 0.075, 0.05, 0.07, 0.05, SKIN_D], ...(s > 0 ? [[0, -0.235, 0, 0.14, 0.04, 0.155, 0x11151d], [0.075, -0.235, 0, 0.02, 0.06, 0.07, A, glow]] : [])]);
    }
    for (const [leg, shin, foot] of [[this.legL, this.shinL, this.footL], [this.legR, this.shinR, this.footR]]) {
      add(leg, [[0, -0.2, 0, 0.21, 0.46, 0.23, PANTS]]); add(shin, [[0, -0.19, 0, 0.195, 0.4, 0.215, PANTS], [0, -0.37, 0, 0.205, 0.06, 0.225, PANTS_D]]);
      add(foot, [[0, -0.03, 0.05, 0.215, 0.12, 0.34, SHOE], [0, -0.085, 0.05, 0.225, 0.035, 0.36, SOLE], [0, 0.035, 0.0, 0.2, 0.05, 0.2, SHOE], [0, 0.035, 0.12, 0.09, 0.03, 0.1, 0xc4ccd6], [0.11, -0.03, 0.03, 0.012, 0.035, 0.14, A], [-0.11, -0.03, 0.03, 0.012, 0.035, 0.14, A]]);
    }
  }
  /** one-shot gesture: "wave" | "interact" */
  gesture(name, time = name === "wave" ? 2.1 : 0.7) { this.act = { name, t: 0, time }; }
  set visible(v) { this.root.visible = v; this.blob.visible = v; }

  update(dt, s, grid) {
    // s: {x, y, z, vx, vz, ground, swim, vy, sit, yaw?, look:{yaw,pitch}|null, landed}
    this.t += dt; const t = this.t, speed = Math.hypot(s.vx, s.vz), P = this.p, W = this.w;
    const want = s.yaw ?? (speed > 0.35 ? Math.atan2(s.vx, s.vz) : this.yaw), turn = angleDelta(this.yaw, want); this.yaw += turn * damp(speed > 5 ? 11 : 14, dt);
    this.lean += (clamp(turn * speed * 0.05, -0.16, 0.16) - this.lean) * damp(8, dt);
    const tw = { loco: s.ground && !s.swim && !s.sit ? smooth(0.15, 1.4, speed) : 0, air: !s.ground && !s.swim ? 1 : 0, swim: s.swim ? 1 : 0, sit: s.sit ? 1 : 0 };
    for (const k in tw) W[k] += (tw[k] - W[k]) * damp(k === "loco" ? 13 : k === "air" ? 15 : 8, dt);
    if (s.landed > 5) this.squash = Math.min(0.3, s.landed * 0.017); this.squash += -this.squash * damp(9, dt); this.idleT = speed > 0.3 ? 0 : this.idleT + dt;

    // idle: breathing, weight shift, and a look around every few seconds
    const br = Math.sin(t * 1.9), I = P.idle; I.fill(0); I[HY] = br * 0.006 - 0.03; I[HR] = Math.sin(t * 0.55) * 0.018; I[SX] = br * 0.014; I[SZ] = -I[HR]; I[ALZ] = 0.09 + br * 0.012; I[ARZ] = -0.09 - br * 0.012; I[ALX] = 0.05; I[ARX] = 0.05; I[EL] = I[ER] = -0.2;
    const la = this.idleT > 4 ? smooth(0, 1, Math.sin((this.idleT - 4) * 0.7) * 1.6) - smooth(0, 1, -Math.sin((this.idleT - 4) * 0.7) * 1.6) : 0; I[NY] = la * 0.62; I[SY] = la * 0.1; I[NX] = -br * 0.012;
    ik(0.03, -(HIP + I[HY] - ANKLE), 0, I, TL); ik(-0.03, -(HIP + I[HY] - ANKLE), 0, I, TR);

    // locomotion: stance feet travel exactly backwards at ground speed
    const v = speed / SCALE, r = smooth(4.6, 7.6, speed), C = v < 4.8 ? lerp(0.95, 1.72, clamp(v / 4.8)) : lerp(1.72, 3.15, clamp((v - 4.8) / 3.6)), duty = lerp(0.53, 0.31, r), S = C * duty, L = P.loco; L.fill(0);
    const before = this.phase; this.phase = (this.phase + (v * dt) / C) % 1; const ph = this.phase, two = Math.PI * 2;
    if (s.ground && W.loco > 0.5) for (const o of [0, 0.5]) { const a = (before + o) % 1, b = (ph + o) % 1; if (b < a) this.onStep?.(r > 0.5); }
    L[HY] = -0.065 - r * 0.03 + Math.cos(ph * two * 2 + (r ? Math.PI * r : 0)) * lerp(0.022, 0.06, r); L[HP] = lerp(0.05, 0.2, r); L[HR] = Math.sin(ph * two) * 0.03; L[HYAW] = Math.sin(ph * two + 1.2) * lerp(0.07, 0.13, r); L[SY] = -L[HYAW] * 2; L[SX] = -0.02; L[NY] = L[HYAW]; L[NX] = -L[HP] * 0.75;
    for (const [o, T] of [[0, TL], [0.5, TR]]) { const p = (ph + o) % 1; let z, up = 0, pit = 0; if (p < duty) { const q = p / duty; z = S * (0.5 - q); pit = q > 0.72 ? (q - 0.72) * lerp(1.7, 2.1, r) : q < 0.12 ? -(0.12 - q) * 2.2 * (1 - r) : 0; up = pit > 0 ? pit * 0.13 : 0; } else { const q = (p - duty) / (1 - duty), e = q * q * (3 - 2 * q); z = S * (-0.5 + e); up = Math.sin(q * Math.PI) * lerp(0.13, 0.36, r) + (1 - q) * 0.06; pit = lerp(0.52, -0.2, e) * (1 + r * 0.6); }
      const hp = L[HP], y = -(HIP + L[HY] - ANKLE) + up, zz = z + r * 0.04; ik(zz * Math.cos(hp) - y * Math.sin(hp), y * Math.cos(hp) + zz * Math.sin(hp), pit - hp, L, T); }
    const sw = Math.cos(ph * two), am = lerp(0.62, 1.05, r); L[ALX] = sw * am; L[ARX] = -L[ALX]; L[EL] = lerp(-0.35, -1.45, r) - Math.max(0, -L[ALX]) * 0.3; L[ER] = lerp(-0.35, -1.45, r) - Math.max(0, -L[ARX]) * 0.3; L[ALZ] = lerp(0.08, 0.16, r); L[ARZ] = -L[ALZ];

    // in the air: tuck on the way up, reach for the ground on the way down
    const up = clamp((s.vy + 6) / 14), A = P.air; A.fill(0); A[SX] = lerp(0.02, 0.12, up); A[NX] = lerp(0.18, -0.12, up); A[ALX] = lerp(-0.5, -0.9, up); A[ARX] = lerp(-0.35, 0.45, up); A[ALZ] = lerp(0.95, 0.35, up); A[ARZ] = -A[ALZ]; A[EL] = A[ER] = -0.45; A[TL] = lerp(-0.25, -1.05, up); A[KL] = lerp(0.35, 1.25, up); A[TR] = lerp(0.12, 0.2, up); A[KR] = lerp(0.35, 0.75, up); A[FL] = A[FR] = 0.35;
    const M = P.swim, st = t * (speed > 0.5 ? 5.4 : 2.6), sk = speed > 0.5 ? 1 : 0.35; M.fill(0); M[HP] = 0.75 * sk; M[HY] = 0.02; M[NX] = -0.7 * sk; M[ALX] = -1.7 * sk - 0.4 + Math.cos(st * 0.7) * 0.75; M[ARX] = -1.7 * sk - 0.4 + Math.cos(st * 0.7) * 0.75; M[ALZ] = 0.55 + Math.sin(st * 0.7) * 0.5; M[ARZ] = -M[ALZ]; M[EL] = M[ER] = -0.35; M[TL] = Math.sin(st) * 0.5 * (0.5 + sk); M[TR] = -M[TL]; M[KL] = 0.4 + Math.sin(st) * 0.2; M[KR] = 0.4 - Math.sin(st) * 0.2; M[FL] = M[FR] = 0.6;
    const Q = P.sit; Q.fill(0); Q[HY] = -0.46; Q[SX] = -0.05 + br * 0.012; Q[TL] = -1.5; Q[TR] = -1.5; Q[KL] = 1.45; Q[KR] = 1.45; Q[ALX] = -0.62; Q[ARX] = -0.62; Q[EL] = Q[ER] = -0.55; Q[ALZ] = 0.04; Q[ARZ] = -0.04; Q[NY] = I[NY] * 0.8;

    const O = P.out, idle = Math.max(0, 1 - W.loco - W.air - W.swim - W.sit), sum = idle + W.loco + W.air + W.swim + W.sit; for (let i = 0; i < N; i++) O[i] = (I[i] * idle + L[i] * W.loco + A[i] * W.air + M[i] * W.swim + Q[i] * W.sit) / sum;
    if (this.squash > 0.004) { const q = this.squash, y = O[HY] - q; O[HY] = y; O[SX] += q * 0.9; O[NX] -= q * 0.6; if (W.loco < 0.4) { ik(0.05, -(HIP + y - ANKLE), 0, O, TL); ik(-0.05, -(HIP + y - ANKLE), 0, O, TR); } O[ALZ] += q; O[ARZ] -= q; }
    // gestures layer over the right arm
    if (this.act) { const a = this.act; a.t += dt; const e = smooth(0, 0.22, a.t) * (1 - smooth(a.time - 0.3, a.time, a.t)); if (a.name === "wave") { O[ARX] = lerp(O[ARX], -0.15, e); O[ARZ] = lerp(O[ARZ], -2.62 + Math.sin(a.t * 11) * 0.1, e); O[ER] = lerp(O[ER], -0.12, e); this.waveK = e * Math.sin(a.t * 11) * 0.5; O[NX] += -0.08 * e; O[SZ] += 0.05 * e; } else { O[ARX] = lerp(O[ARX], -1.42, e); O[ARZ] = lerp(O[ARZ], 0.12, e); O[ER] = lerp(O[ER], -0.12, e); O[SY] += 0.22 * e; O[NX] += 0.1 * e; } if (a.t > a.time) { this.act = null; this.waveK = 0; } }
    const ly = s.look ? clamp(angleDelta(this.yaw, s.look.yaw), -1.05, 1.05) * (Math.abs(angleDelta(this.yaw, s.look.yaw)) > 2.2 ? 0 : 1) : 0; this.lookYaw += (ly * (1 - W.loco * 0.5) - this.lookYaw) * damp(6, dt); this.lookPitch += ((s.look ? clamp(-s.look.pitch * 0.5, -0.4, 0.4) : 0) - this.lookPitch) * damp(6, dt);

    this.root.position.set(s.x, s.y, s.z); this.root.rotation.set(0, this.yaw, 0);
    this.hips.position.y = HIP + O[HY]; this.hips.rotation.set(O[HP], O[HYAW], O[HR] - this.lean); this.spine.rotation.set(O[SX], O[SY], O[SZ]); const nod = this.idleT > 1 ? la * 0.62 : 0; this.head.rotation.set(O[NX] + this.lookPitch * (1 - W.swim), O[NY] + this.lookYaw - (this.lookYaw ? nod * Math.min(1, Math.abs(this.lookYaw)) : 0), 0);
    this.armL.rotation.set(O[ALX], 0, O[ALZ]); this.armR.rotation.set(O[ARX], 0, O[ARZ]); this.foreL.rotation.x = O[EL]; this.foreR.rotation.set(O[ER], 0, this.waveK || 0);
    this.legL.rotation.x = O[TL]; this.shinL.rotation.x = O[KL]; this.footL.rotation.x = O[FL]; this.legR.rotation.x = O[TR]; this.shinR.rotation.x = O[KR]; this.footR.rotation.x = O[FR];
    // ambient light where the player is standing
    const l = grid.lightAt(s.x, s.y + 1.1, s.z, this._l || (this._l = [1, 0])), k = damp(7, dt); this.light[0] += (l[0] - this.light[0]) * k; this.light[1] += (l[1] - this.light[1]) * k; this.mat.userData.light.value.set(this.light[0], this.light[1]);
    const fl = this.root.visible ? grid.top(s.x, s.z, Math.min(71, Math.floor(s.y + 0.5))) : 0, h = clamp((s.y - fl) / 5); this.blob.position.set(s.x, fl + 0.03, s.z); this.blob.material.opacity = (this.shadows ? 0.1 : 0.3) * (1 - h) * (s.swim ? 0 : 1); this.blob.scale.setScalar(1 - h * 0.4);
  }
}
