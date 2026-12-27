/* InputManager — keyboard, mouse and touch reduced to one small state object.
   Pointer lock is only ever requested from a click on the world. */
import { bus, isTouch } from "../core/state.js";

const MOVE = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const typing = (e) => e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable]");

export class Input {
  constructor(canvas) {
    this.canvas = canvas; this.enabled = false; this.down = new Set(); this.stick = { x: 0, y: 0 }; this.jumpQ = false; this.jumpHeld = false; this.touchJump = false; this.locked = false; this.dx = this.dy = 0; this.drag = null; this.releasing = false; this.lockOk = true;
    addEventListener("keydown", (e) => {
      if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === "Escape") { bus.emit("key", "escape"); return; }
      if (!this.enabled) { if (e.code === "KeyM" && !e.repeat) bus.emit("key", "map"); return; }
      // a focused HUD button keeps its own Space/Enter behaviour
      const onButton = e.target instanceof Element && e.target.closest("button, a"); if (onButton && (e.code === "Space" || e.code === "Enter")) return;
      if (MOVE[e.code] || e.code === "Space") e.preventDefault(); this.down.add(e.code); if (e.repeat) return;
      if (e.code === "Space") this.jumpQ = true; else if (e.code === "KeyE" || e.code === "Enter") bus.emit("key", "interact"); else if (e.code === "KeyM") bus.emit("key", "map"); else if (e.code === "KeyF") bus.emit("key", "view"); else if (e.code === "KeyT") { e.preventDefault(); bus.emit("key", "talk"); } else if (e.code === "KeyQ") bus.emit("key", "wave"); else if (e.code === "KeyC") bus.emit("key", "sit"); else if (e.code === "KeyH") bus.emit("key", "help");
    });
    addEventListener("keyup", (e) => this.down.delete(e.code)); addEventListener("blur", () => this.reset());
    document.addEventListener("visibilitychange", () => document.hidden && this.reset());
    canvas.addEventListener("pointerdown", (e) => { if (!this.enabled || e.pointerType === "touch") return; document.activeElement?.blur?.(); if (this.locked) { if (e.button === 0) bus.emit("key", "interact"); return; } this.drag = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId }; canvas.setPointerCapture?.(e.pointerId); });
    canvas.addEventListener("pointermove", (e) => { if (!this.enabled || !this.drag || this.locked || e.pointerType === "touch") return; const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y; this.drag.x = e.clientX; this.drag.y = e.clientY; this.drag.moved += Math.abs(dx) + Math.abs(dy); this.dx += dx * 1.6; this.dy += dy * 1.6; });
    const up = (e) => { if (!this.drag || e.pointerType === "touch") return; const click = this.drag.moved < 6; this.drag = null; if (click && e.type === "pointerup" && e.button === 0 && this.enabled) { if (this.pick?.(e.clientX, e.clientY)) return; this.lock(); } };
    canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
    document.addEventListener("mousemove", (e) => { if (this.locked && this.enabled && Math.abs(e.movementX) < 320 && Math.abs(e.movementY) < 320) { this.dx += e.movementX; this.dy += e.movementY; } });
    canvas.addEventListener("wheel", (e) => { if (!this.enabled) return; e.preventDefault(); bus.emit("zoom", Math.sign(e.deltaY) * 0.09); }, { passive: false }); canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    document.addEventListener("pointerlockchange", () => { const was = this.locked; this.locked = document.pointerLockElement === canvas; document.documentElement.classList.toggle("is-locked", this.locked); if (was && !this.locked && !this.releasing && this.enabled && document.hasFocus()) bus.emit("key", "escape"); this.releasing = false; bus.emit("lock", this.locked); });
    document.addEventListener("pointerlockerror", () => { this.lockOk = false; });
  }
  lock() { if (isTouch || !this.lockOk || !this.canvas.requestPointerLock || this.locked) return; try { const p = this.canvas.requestPointerLock(); p?.catch?.(() => {}); } catch { this.lockOk = false; } }
  unlock() { if (document.pointerLockElement) { this.releasing = true; document.exitPointerLock(); } }
  enable(on) { this.enabled = on; this.reset(); if (!on) this.unlock(); bus.emit("controls", on); }
  reset() { this.down.clear(); this.stick.x = this.stick.y = 0; this.jumpQ = false; this.touchJump = false; this.dx = this.dy = 0; this.drag = null; }
  /** movement wish in camera space: x right, y forward, both -1..1 */
  read(out) {
    let x = this.stick.x, y = this.stick.y; for (const k of this.down) if (MOVE[k]) { x += MOVE[k][0]; y += MOVE[k][1]; } const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    out.x = this.enabled ? x : 0; out.y = this.enabled ? y : 0; out.run = this.enabled && (this.down.has("ShiftLeft") || this.down.has("ShiftRight") || Math.hypot(this.stick.x, this.stick.y) > 0.94); out.jump = this.enabled && this.jumpQ; out.held = this.down.has("Space") || this.touchJump; out.dx = this.dx; out.dy = this.dy; this.jumpQ = false; this.dx = this.dy = 0; return out;
  }
}

/** on-screen joystick + swipe camera + pinch zoom */
export class TouchControls {
  constructor(input, canvas, root) {
    this.stickId = this.lookId = null; const base = root.querySelector(".stick"), knob = root.querySelector(".stick i"); const R = 46; const pts = new Map(); let pinch = 0;
    const setKnob = (x, y) => { knob.style.transform = `translate(${x}px, ${y}px)`; };
    base.addEventListener("pointerdown", (e) => { if (!input.enabled) return; e.preventDefault(); this.stickId = e.pointerId; base.setPointerCapture(e.pointerId); move(e); });
    const move = (e) => { if (e.pointerId !== this.stickId) return; const r = base.getBoundingClientRect(); let x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; const l = Math.hypot(x, y); if (l > R) { x *= R / l; y *= R / l; } setKnob(x, y); const k = Math.min(1, l / R), dead = k < 0.16 ? 0 : 1; input.stick.x = (x / R) * dead; input.stick.y = (-y / R) * dead; base.classList.toggle("is-run", k > 0.94); };
    const end = (e) => { if (e.pointerId !== this.stickId) return; this.stickId = null; input.stick.x = input.stick.y = 0; setKnob(0, 0); base.classList.remove("is-run"); }; base.addEventListener("pointermove", move); base.addEventListener("pointerup", end); base.addEventListener("pointercancel", end); bus.on("controls", (on) => { if (!on) { this.stickId = null; setKnob(0, 0); pts.clear(); } });
    canvas.addEventListener("pointerdown", (e) => { if (e.pointerType !== "touch" || !input.enabled) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY, m: 0 }); canvas.setPointerCapture?.(e.pointerId); });
    canvas.addEventListener("pointermove", (e) => { const p = pts.get(e.pointerId); if (!p || !input.enabled) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; p.m += Math.abs(dx) + Math.abs(dy); if (pts.size === 1) { input.dx += dx * 2.6; input.dy += dy * 2.2; } else if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) bus.emit("zoom", (pinch - d) * 0.004); pinch = d; } });
    const lift = (e) => { const p = pts.get(e.pointerId); pts.delete(e.pointerId); pinch = 0; if (p && p.m < 8 && e.type === "pointerup" && input.enabled) input.pick?.(e.clientX, e.clientY); }; canvas.addEventListener("pointerup", lift); canvas.addEventListener("pointercancel", lift);
    const j = root.querySelector("[data-touch=jump]"); j.addEventListener("pointerdown", (e) => { e.preventDefault(); input.jumpQ = true; input.touchJump = true; }); for (const t of ["pointerup", "pointercancel", "pointerleave"]) j.addEventListener(t, () => { input.touchJump = false; });
  }
}
