/* AudioManager — everything is synthesised with Web Audio (sea, wind, birds,
   crickets, waterfall, footsteps, UI ticks). Nothing plays until the visitor
   has pressed something: `unlock()` is only called from input handlers. */
import { bus, settings } from "./state.js";
import { LOC, WATERFALL } from "../world/layout.js";

const TRACKS = ["apalonbeats-lofi-lofi-music-549425", "fassounds-good-night-lofi-cozy-chill-music-160166", "leberch-lofi-516620", "leberch-lofi-hip-hop-519408", "mirostar-lofi-beats-531504", "mirostar-lofi-lofi-girl-lofi-chill-2-531491", "mirostar-lofi-lofi-music-531487", "mondamusic-lofi-lofi-girl-lofi-music-529555", "mondamusic-lofi-lofi-music-lofi-chill-529558", "pulsebox-lofi-melody-522894", "pulsebox-lofi-mood-522871"];

export class AudioManager {
  constructor() {
    this.ctx = null; this.next = 0; this.track = -1; this.radioOn = false;
    bus.on("setting", ({ key }) => { if (key === "volume" || key === "muted" || key === "ambience") this.level(); });
    document.addEventListener("visibilitychange", () => { if (!this.ctx) return; if (document.hidden) { this.ctx.suspend(); this.el?.pause(); } else { this.ctx.resume(); if (this.radioOn) this.el?.play().catch(() => {}); } });
  }
  unlock() {
    if (this.ctx) { if (this.ctx.state === "suspended" && !document.hidden) this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC(); this.master = c.createGain(); this.master.gain.value = 0; this.master.connect(c.destination);
    this.amb = c.createGain(); this.amb.connect(this.master); this.sfx = c.createGain(); this.sfx.gain.value = 0.9; this.sfx.connect(this.master);
    const len = c.sampleRate * 3, b = this.noise = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.03 * w) / 1.03; d[i] = last * 2.4 + w * 0.12; }
    for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[len - 4000 + i] * (1 - k); }
    this.sea = this.bed(420, 0.4); this.wind = this.bed(900, 0.3, "bandpass"); this.fall = this.bed(1500, 0.3);
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.11; lg.gain.value = 180; lfo.connect(lg).connect(this.sea.f.frequency); lfo.start();
    this.level();
  }
  bed(freq, q, type = "lowpass") { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(this.amb); s.start(0, Math.random() * 2); return { f, g }; }
  level() { if (!this.ctx) return; const t = this.ctx.currentTime; this.master.gain.setTargetAtTime(settings.muted ? 0 : settings.volume, t, 0.12); this.amb.gain.setTargetAtTime(settings.ambience ? 1 : 0, t, 0.3); if (this.el) this.el.volume = settings.muted ? 0 : settings.volume * 0.45 * (this.radioK ?? 1); }
  tone(freq, dur, { type = "square", gain = 0.06, to, delay = 0, out = this.sfx } = {}) { if (!this.ctx || settings.muted) return; const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02); }
  puff(freq, dur, gain, type = "bandpass") { if (!this.ctx || settings.muted) return; const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; f.type = type; f.frequency.value = freq; f.Q.value = 0.8; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(this.sfx); s.start(t, Math.random() * 2, dur + 0.05); }
  play(name) {
    if (!this.ctx) return; const T = (...a) => this.tone(...a);
    if (name === "hover") T(520, 0.04, { gain: 0.018 }); else if (name === "press") { T(300, 0.05, { gain: 0.05 }); T(600, 0.06, { gain: 0.035, delay: 0.035 }); }
    else if (name === "open") { T(392, 0.09, { gain: 0.04, type: "triangle" }); T(587, 0.12, { gain: 0.05, type: "triangle", delay: 0.06 }); } else if (name === "close") { T(494, 0.08, { gain: 0.04, type: "triangle" }); T(330, 0.12, { gain: 0.04, type: "triangle", delay: 0.05 }); }
    else if (name === "discover") [523, 659, 784, 1047].forEach((f, i) => T(f, 0.22, { gain: 0.05, type: "triangle", delay: i * 0.085 })); else if (name === "badge") [784, 988, 1319].forEach((f, i) => T(f, 0.16, { gain: 0.045, delay: i * 0.06 }));
    else if (name === "door") { this.puff(260, 0.25, 0.5); T(140, 0.18, { gain: 0.04, type: "sine", to: 90 }); } else if (name === "switch") { this.puff(2400, 0.03, 0.5); T(900, 0.03, { gain: 0.02 }); } else if (name === "splash") this.puff(900, 0.45, 0.9, "lowpass");
    else if (name === "jump") this.puff(500, 0.1, 0.3); else if (name === "land") this.puff(180, 0.14, 0.9, "lowpass"); else if (name === "whoosh") { this.puff(700, 0.9, 0.35); } else if (name === "wrong") T(170, 0.22, { gain: 0.05, type: "sawtooth", to: 110 }); else if (name === "robot") { T(880, 0.07, { gain: 0.03, type: "sine", to: 1180 }); T(1320, 0.09, { gain: 0.03, type: "sine", delay: 0.09, to: 990 }); }
    else if (name === "secret") [330, 311, 247, 175, 165, 262, 330, 523].forEach((f, i) => T(f, 0.2, { gain: 0.04, type: "triangle", delay: i * 0.1 }));
  }
  step(surface, run) { if (!settings.footsteps) return; const m = { grass: [420, 0.09, 0.28], sand: [700, 0.12, 0.22], wood: [240, 0.08, 0.6], stone: [900, 0.05, 0.3], water: [650, 0.2, 0.5] }[surface] || [800, 0.06, 0.28]; this.puff(m[0] * (0.88 + Math.random() * 0.24), m[1], m[2] * (run ? 1.25 : 0.85)); }
  /** the house radio plays the lo-fi tracks that already ship with the site */
  radio(on = !this.radioOn) {
    this.radioOn = on; if (!on) { this.el?.pause(); bus.emit("radio", null); return; }
    if (!this.el) { this.el = new Audio(); this.el.addEventListener("ended", () => this.radio(true)); }
    this.track = (this.track < 0 ? (Math.random() * TRACKS.length) | 0 : this.track + 1) % TRACKS.length; this.el.src = `music/${TRACKS[this.track]}.mp3`; this.level(); this.el.play().then(() => bus.emit("radio", TRACKS[this.track])).catch(() => { this.radioOn = false; bus.emit("radio", null); });
  }
  update(p, grid, env, indoor) {
    if (!this.ctx) return; const t = this.ctx.currentTime, set = (n, v) => n.g.gain.setTargetAtTime(v, t, 0.4);
    let sea = 0; for (let i = 0; i < 8; i++) for (const r of [10, 24, 44]) { const a = i * 0.785; if (grid.ground(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r) < 12) sea += r < 12 ? 0.07 : r < 30 ? 0.035 : 0.015; }
    const mute = indoor ? 0.3 : 1, fd = Math.hypot(p.x - WATERFALL.x, p.y - 16, p.z - WATERFALL.z); set(this.sea, Math.min(0.42, 0.05 + sea) * mute); set(this.wind, (0.03 + Math.max(0, p.y - 18) * 0.0028) * mute); set(this.fall, Math.max(0, 1 - fd / 46) ** 2 * 0.55 * mute);
    this.sea.f.frequency.setTargetAtTime(indoor ? 260 : 430, t, 0.4);
    const k = this.radioOn ? Math.max(0.15, 1 - Math.hypot(p.x - LOC.house.at[0], p.z - LOC.house.at[1]) / 60) : 1; if (Math.abs(k - (this.radioK ?? 1)) > 0.02) { this.radioK = k; this.level(); }
    if (t > this.next && settings.ambience) { this.next = t + 0.7 + Math.random() * 3.4; if (indoor) return; if (env.night > 0.55) { const f = 3600 + Math.random() * 900; for (let i = 0; i < 4; i++) this.tone(f, 0.05, { gain: 0.007, type: "sine", delay: i * 0.075, out: this.amb }); } else if (Math.random() < 0.6) { const f = 1900 + Math.random() * 1500, n = 2 + ((Math.random() * 4) | 0); for (let i = 0; i < n; i++) this.tone(f * (0.9 + Math.random() * 0.25), 0.09, { gain: 0.011, type: "sine", to: f * (1.1 + Math.random() * 0.3), delay: i * 0.13, out: this.amb }); } }
  }
}
