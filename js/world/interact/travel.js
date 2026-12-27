/* FastTravelManager — a drone hop between any two places on the island. */
import * as THREE from "../../vendor/three.module.min.js";
import { gsap } from "../core/gsap.js";
import { settings, bus } from "../core/state.js";
import { makePose, aim } from "../player/camera.js";
import { clamp, smooth } from "../engine/noise.js";

export class Travel {
  constructor(app) { this.app = app; this.busy = false; }
  /** dest: {x, z, yaw, name}. Resolves once the player has landed. */
  async go(dest) {
    const { app } = this, { rig, body, cam, world, camera } = app; if (this.busy) return; this.busy = true; app.input.enable(false); app.interactions.drop(); app.setMode("travel"); bus.emit("travel", dest);
    const y = world.grid.top(dest.x, dest.z, Math.min(71, world.grid.ground(dest.x, dest.z) + 1)), from = camera.position.clone(), dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const land = () => { body.place(dest.x, y, dest.z); app.char.yaw = dest.yaw; cam.first = false; cam.snap(dest.x, body.y, dest.z, dest.yaw); app.companion.warp(); };
    if (settings.reducedMotion) { await app.fade(true); land(); rig.drive(app.playerPose); await app.fade(false); this.done(); return; }
    const dist = Math.hypot(dest.x - body.x, dest.z - body.z), indoor = world.grid.lightAt(body.x, body.y + 1, body.z)[0] < 0.95, high = clamp(24 + dist * 0.24, 30, 58);
    let a = from; if (indoor) { await app.fade(true, 0.28); a = new THREE.Vector3(body.x, Math.max(from.y + 14, 34), body.z).addScaledVector(new THREE.Vector3(dir.x, 0, dir.z).normalize(), -9); }
    const look0 = indoor ? new THREE.Vector3(body.x, body.y, body.z) : from.clone().addScaledVector(dir, 16), to = new THREE.Vector3(dest.x, y + 2, dest.z), end = new THREE.Vector3(dest.x - Math.sin(dest.yaw) * cam.want, y + 3.2, dest.z - Math.cos(dest.yaw) * cam.want);
    const mid = a.clone().lerp(end, 0.32); mid.y = Math.max(a.y, y + high); const mid2 = a.clone().lerp(end, 0.74); mid2.y = y + high * 0.82; const path = new THREE.CatmullRomCurve3([a, mid, mid2, end], false, "centripetal"), P = makePose(), L = new THREE.Vector3(), s = { k: 0 };
    // keep the flight above whatever is underneath it
    const floor = (v) => { let m = 0; for (const [i, j] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) m = Math.max(m, world.grid.top(v.x + i, v.z + j)); return m; };
    rig.drive((dt) => { path.getPoint(s.k, P.pos); if (s.k > 0.05 && s.k < 0.9) P.pos.y = Math.max(P.pos.y, floor(P.pos) + 2.5 * Math.min(1, (0.9 - s.k) * 6)); L.lerpVectors(look0, to, smooth(0, 0.5, s.k)); aim(P, L); P.fov = 60; const e = smooth(0.72, 1, s.k); if (e > 0) { const q = app.playerPose(dt); P.pos.lerp(q.pos, e); P.quat.slerp(q.quat, e); P.fov += (q.fov - P.fov) * e; } return P; });
    if (indoor) app.fade(false, 0.35); app.audio.play("whoosh"); const time = clamp(1.5 + dist * 0.014, 1.7, 3.4);
    await new Promise((r) => { this.skip = () => { this.tw.progress(1); }; let moved = false; this.tw = gsap.to(s, { k: 1, duration: time, ease: "sine.inOut", onUpdate: () => { if (!moved && s.k > 0.45) { moved = true; land(); } }, onComplete: () => { if (!moved) land(); r(); } }); });
    rig.drive(app.playerPose); this.done();
  }
  done() { this.busy = false; this.skip = null; this.app.setMode("play"); this.app.input.enable(true); bus.emit("landed"); }
}
