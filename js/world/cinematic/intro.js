/* CinematicIntro — clouds, plaza, a hello, then the controls are yours. */
import * as THREE from "../../vendor/three.module.min.js";
import { gsap } from "../core/gsap.js";
import { settings, progress, save } from "../core/state.js";
import { makePose, aim } from "../player/camera.js";
import { smooth } from "../engine/noise.js";
import { Track } from "./track.js";

const T = 10.4;
export async function playIntro(app) {
  const { rig, camera, body, cam, char } = app; body.place(128, 16, 140); char.yaw = Math.PI; cam.first = false; cam.snap(128, body.y, 140, Math.PI); app.companion.warp(); app.setMode("intro");
  const done = () => { progress.intro = true; save(); }; if (settings.reducedMotion) { await app.fade(true, 0.2); rig.drive(app.playerPose); await app.fade(false, 0.2); done(); return; }
  const p = camera.position, d = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(150).add(p), track = new Track([
    [0, p.x, p.y, p.z, d.x, d.y, d.z], [1.7, 178, 73, 243, 128, 22, 134], [3.0, 152, 58, 213, 128, 19, 137], [4.3, 139, 33, 172, 128, 17.6, 139], [5.3, 133.5, 20.4, 145.5, 128, 17.3, 140], [6.3, 129.9, 17.7, 136.0, 128.05, 17.25, 140], [8.0, 129.0, 17.75, 135.7, 128, 17.3, 140], [9.0, 132.4, 18.6, 139.2, 128, 17.6, 139.6], [10.0, 129.4, 19, 146.4, 128, 17.6, 138.6], [T, 128, 19, 146.8, 128, 17.6, 137],
  ]), pose = makePose(), look = new THREE.Vector3(), s = { t: 0 }; let waved = false;
  rig.drive((dt) => { const o = track.at(s.t); pose.pos.set(o[0], o[1], o[2]); aim(pose, look.set(o[3], o[4], o[5])); pose.fov = 55 + smooth(4, 6, s.t) * -7 + smooth(8.2, T, s.t) * 12; const k = smooth(8.9, T, s.t); if (k > 0) { const q = app.playerPose(dt); pose.pos.lerp(q.pos, k); pose.quat.slerp(q.quat, k); pose.fov += (q.fov - pose.fov) * k; } return pose; });
  app.audio.play("whoosh"); const skip = app.skipButton("Skip intro");
  await new Promise((r) => { const tl = gsap.to(s, { t: T, duration: T, ease: "none", onUpdate: () => { if (!waved && s.t > 6.2) { waved = true; char.gesture("wave"); } }, onComplete: r }); skip.then(() => { if (tl.progress() < 1) { app.fade(true, 0.16).then(() => { tl.progress(1); app.fade(false, 0.3); }); } }); });
  app.endSkip(); rig.drive(app.playerPose); done();
}
