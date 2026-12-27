/* CompanionManager — Yax AI as a small hovering robot. */
import * as THREE from "../../vendor/three.module.min.js";
import { geo } from "../engine/batch.js";
import { voxelMaterial, U } from "../engine/materials.js";
import { damp, angleDelta, smooth } from "../engine/noise.js";
import { bus } from "../core/state.js";

const W = 0xf3f7fb, G = 0xc7d2de, D = 0x101a2b, B = 0x59c6ff, E = { e: 1 };
export class Companion {
  constructor(app, scene) {
    this.app = app; this.root = new THREE.Group(); scene.add(this.root); this.mat = voxelMaterial({ dyn: true }); const add = (p, l) => { const m = new THREE.Mesh(geo(l), this.mat); m.castShadow = true; p.add(m); return m; };
    this.body = new THREE.Group(); this.root.add(this.body);
    add(this.body, [[0, 0, 0, 0.6, 0.52, 0.52, W], [0, 0, 0, 0.64, 0.36, 0.44, W], [0, -0.28, 0, 0.44, 0.08, 0.38, G], [0, -0.33, 0, 0.26, 0.05, 0.22, B, E], [0, 0.01, 0.262, 0.5, 0.36, 0.03, D], [0, 0.27, 0, 0.46, 0.04, 0.38, G], [0.33, 0, 0, 0.05, 0.2, 0.2, B, E], [-0.33, 0, 0, 0.05, 0.2, 0.2, B, E], [0, 0.36, 0, 0.05, 0.16, 0.05, G], [0, 0.46, 0, 0.11, 0.09, 0.11, 0xffb43a, E], [0, 0.02, -0.28, 0.3, 0.26, 0.06, G], [-0.07, 0.02, -0.315, 0.05, 0.1, 0.02, B, E], [0.07, 0.02, -0.315, 0.05, 0.1, 0.02, B, E]]);
    const eye = [[0, 0, 0, 0.1, 0.15, 0.02, B, E]]; this.eyeL = add(this.body, eye); this.eyeR = add(this.body, eye); this.mouth = add(this.body, [[0, 0, 0, 0.1, 0.03, 0.02, B, E]]); this.mouth.position.set(0, -0.11, 0.285);
    const arm = [[0, -0.08, 0, 0.08, 0.2, 0.1, W], [0, -0.2, 0, 0.1, 0.07, 0.12, G]]; this.armL = add(this.body, arm); this.armR = add(this.body, arm); this.armL.position.set(0.4, -0.04, 0); this.armR.position.set(-0.4, -0.04, 0);
    this.p = new THREE.Vector3(130, 18, 141); this.v = new THREE.Vector3(); this.yaw = 0; this.t = 0; this.blink = 2; this.talk = 0; this.mood = "idle"; this.moodT = 0; this.goal = new THREE.Vector3(); this.bubble = null; this.bubbleT = 0; this.light = [1, 0]; this.scale = 1;
  }
  warp() { const b = this.app.body, y = this.app.cam.yaw; this.p.set(b.x - Math.cos(y) * 1.5, b.y + 2.1, b.z + Math.sin(y) * 1.5); this.v.set(0, 0, 0); }
  say(text, time = 6) { this.bubble = text; this.bubbleT = time; this.talk = Math.min(2.4, text.length * 0.035); bus.emit("bubble", text); this.app.audio.play("robot"); }
  hush() { this.bubble = null; bus.emit("bubble", null); }
  cheer() { this.mood = "happy"; this.moodT = 2.4; }
  update(dt, night, inHouse) {
    this.t += dt; const { body: b, cam, camera, mode } = this.app, t = this.t, y = cam.yaw, chat = this.app.chatOpen, g = this.goal;
    // beside and slightly ahead of the player, on the side with more room; front and centre when chatting
    const side = chat ? 0.95 : 1.55, fwd = chat ? 1.5 : 0.35; g.set(b.x - Math.cos(y) * side + Math.sin(y) * fwd, b.vis + 1.75 + Math.sin(t * 1.7) * 0.09, b.z + Math.sin(y) * side + Math.cos(y) * fwd); const grid = this.app.world.grid;
    if (grid.solid(Math.floor(g.x), Math.floor(g.y), Math.floor(g.z)) || grid.solid(Math.floor((g.x + b.x) / 2), Math.floor(g.y), Math.floor((g.z + b.z) / 2))) g.set(b.x + Math.sin(y) * 0.2, b.vis + 2.25 + Math.sin(t * 1.7) * 0.05, b.z + Math.cos(y) * 0.2);
    if (this.p.distanceToSquared(g) > 900) this.p.copy(g); const k = 26, c = 9; this.v.addScaledVector(this.v, -Math.min(1, c * dt)).addScaledVector(g.sub(this.p), k * dt); this.p.addScaledVector(this.v, dt); this.root.position.copy(this.p);
    const sp = Math.hypot(this.v.x, this.v.z), cp = camera.position, face = chat || this.bubble || (sp < 1.2 && Math.sin(t * 0.23) > 0) ? Math.atan2(cp.x - this.p.x, cp.z - this.p.z) : sp > 0.8 ? Math.atan2(this.v.x, this.v.z) : this.yaw; this.yaw += angleDelta(this.yaw, face) * damp(6, dt); const s = Math.sin(this.yaw), o = Math.cos(this.yaw), f = this.v.x * s + this.v.z * o, r = this.v.x * o - this.v.z * s;
    this.body.rotation.set(Math.max(-0.4, Math.min(0.45, f * 0.05)), this.yaw, Math.max(-0.35, Math.min(0.35, -r * 0.05)) + Math.sin(t * 1.1) * 0.03, "YXZ");
    this.moodT -= dt; if (this.moodT < 0) this.mood = chat ? "listen" : "idle"; this.talk = Math.max(0, this.talk - dt); this.blink -= dt; if (this.blink < -0.13) this.blink = 1.8 + Math.random() * 3.4;
    const shut = this.blink < 0 ? 0.1 : 1, happy = this.mood === "happy", gx = Math.sin(t * 0.6) * 0.02; for (const [e, d] of [[this.eyeL, 1], [this.eyeR, -1]]) { e.position.set(d * 0.12 + gx, 0.045 + (happy ? 0.03 : 0), 0.285); e.scale.set(happy ? 1.25 : 1, happy ? 0.35 : shut, 1); e.rotation.z = happy ? d * -0.3 : 0; } this.mouth.scale.set(this.talk > 0 ? 1 + Math.sin(t * 17) * 0.4 : happy ? 1.7 : 1, this.talk > 0 ? 1.4 + Math.sin(t * 23) * 1.2 : 1, 1);
    this.armL.rotation.set(Math.sin(t * 2.1) * 0.12 - f * 0.05, 0, 0.18 + (happy ? 2.2 + Math.sin(t * 12) * 0.3 : 0)); this.armR.rotation.set(-Math.sin(t * 2.1) * 0.12 - f * 0.05, 0, -0.18 - (happy || this.talk > 0.2 ? 1.2 + Math.sin(t * 9) * 0.35 : 0));
    if (this.bubble && (this.bubbleT -= dt) < 0) this.hush(); const vis = mode !== "menu" && mode !== "tour" && !cam.first && this.p.distanceTo(cp) > (mode === "intro" ? 2.6 : 1.5) && !this.app.bodyHidden; this.scale += ((vis ? 1 : 0) - this.scale) * damp(9, dt); this.root.visible = this.scale > 0.03; this.root.scale.setScalar(Math.max(0.03, this.scale) * 0.82);
    const l = grid.lightAt(this.p.x, this.p.y, this.p.z, this._l || (this._l = [1, 0])), lk = damp(6, dt); this.light[0] += (l[0] - this.light[0]) * lk; this.light[1] += (l[1] - this.light[1]) * lk; this.mat.userData.light.value.set(this.light[0], Math.max(this.light[1], 0.35));
    // the one free dynamic light: Yax's glow, or the house's bias lighting when switched on
    const H = this.app.world.ctx.houseLight; if (inHouse && this.app.houseOn && H) { U.uLampPos.value.set(H.x, H.y, H.z, 9); U.uLampCol.value.setHSL((t * 0.03) % 1, 0.85, 0.55).multiplyScalar(1.5); } else { U.uLampPos.value.set(this.p.x, this.p.y - 0.2, this.p.z, 5.5); U.uLampCol.value.setHex(0x4fb6ff).multiplyScalar(this.root.visible ? 0.1 + night * 0.75 + smooth(0.7, 0.2, this.light[0]) * 0.4 : 0); }
  }
}
