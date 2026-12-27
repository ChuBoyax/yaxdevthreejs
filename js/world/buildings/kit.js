/* Shared architectural moves used by several buildings. */
import { B } from "../engine/blocks.js";

/** a room: floor, four walls, ceiling, front doorway, ceiling lamps */
export function shell(s, hw, hd, h, { wall, floor = "floor_wood", ceil = wall, door = 2, doorH = 3, base = null, corner = null, lamps = true, foundation = "stonework" } = {}) {
  const u0 = -hw, u1 = hw - 1, w0 = -hd, w1 = hd - 1;
  s.fill(u0, -1, w0, u1, -1, w1, B[foundation]);
  s.clear(u0, 0, w0, u1, h + 1, w1);
  s.walls(u0, 0, w0, u1, h, w1, B[wall]);
  if (base) s.walls(u0, 0, w0, u1, 0, w1, B[base]);
  if (corner) for (const u of [u0, u1]) for (const w of [w0, w1]) s.fill(u, 0, w, u, h, w, B[corner]);
  s.fill(u0 + 1, -1, w0 + 1, u1 - 1, -1, w1 - 1, B[floor]);
  s.fill(u0, h, w0, u1, h, w1, B[ceil]);
  if (door) {
    const d0 = -(door >> 1);
    s.clear(d0, 0, w1, d0 + door - 1, doorH - 1, w1);
    s.fill(d0, -1, w1, d0 + door - 1, -1, w1, B[floor]);
  }
  if (lamps) for (let u = u0 + 3; u <= u1 - 2; u += 5) for (let w = w0 + 3; w <= w1 - 2; w += 5) s.b(u, h, w, B.lamp);
  return { u0, u1, w0, w1, h };
}

/** glazed openings: list of [u or w start, length] on a side */
export function glaze(s, side, fixed, v0, v1, spans, id = B.glass) {
  for (const [a, n] of spans) for (let k = a; k < a + n; k++) for (let v = v0; v <= v1; v++) side === "u" ? s.b(k, v, fixed, id) : s.b(fixed, v, k, id);
}

/** rounded voxel ball from stacked slabs */
export function ball(s, u, v, w, r, color, o = {}) {
  const n = Math.max(3, Math.round(r / 0.28)), step = (r * 2) / n;
  for (let i = 0; i < n; i++) {
    const y = -r + step * (i + 0.5), k = Math.sqrt(Math.max(0, r * r - y * y)) * 2;
    s.c(u, v + y, w, k, step, k * 0.72, color, o); s.c(u, v + y, w, k * 0.72, step * 0.999, k, color, o);
  }
}

/** a framed name-board with pixel type, lit at night */
export function nameBoard(s, text, u, v, w, { px = 0.075, bg = "#16324f", fg = "#fdf3da", accent = "#ffb43a", face = 0, frame = 0x20303f, glow = 0.5, minW = 0 } = {}) {
  const r = s.ctx.media.sign(text, { bg, fg, accent, px: 4, minW });
  s.board(r, u, v, w, (r.w / 4) * px, (r.h / 4) * px, face, { frame, glow, depth: 0.16 });
}

/** free-standing project totem beside an entrance; doubles as the outdoor hotspot */
export function totem(s, id, u, w, { face = 0, color = 0x1d2c42, accent = 0xffb43a } = {}) {
  const { ctx } = s, p = ctx.project(id), t = s.at(u, 0, w, face);
  const shot = ctx.shot(id), sign = ctx.media.sign(p.name, { bg: "#0f1c2e", fg: "#fdf3da", accent: "#ffb43a", px: 3, minW: 58 });
  t.c(0, 0.12, 0, 2.5, 0.24, 0.8, color); t.c(0, 1.72, 0, 2.4, 3.0, 0.3, color);
  t.pic(shot, 0, 1.55, 0.165, 2.16, 1.16, 0, { glow: 0.9 });
  const sw = Math.min(2.16, (sign.w / 3) * 0.032 * 1.15), sh = sw * (sign.h / sign.w);
  t.pic(sign, 0, 2.62, 0.165, sw, sh, 0, { glow: 0.8 });
  t.c(0, 0.72, 0.16, 2.16, 0.06, 0.03, accent, { e: 1 });
  t.col(-1.25, 0, -0.4, 2.5, 3.2, 0.8); t.light(0, 1.6, 1.0, 8, accent, 0);
  t.hot({ id: `totem:${id}`, label: p.name, verb: "Explore", u: 0, v: 1.6, w: 0.9, r: 3, cam: [0, 1.75, 3.1], look: [0, 1.7, 0], data: { type: "project", id } });
}

/** interior terminal that opens a project */
export function projectTerminal(s, id, { label, w = 1.9, h = 1.02, color = 0x1d2c42, accent = 0x59c6ff } = {}) {
  const p = s.ctx.project(id);
  s.c(0, 0.08, 0, w * 0.8, 0.16, 0.8, color); s.c(0, 0.6, -0.05, w * 0.42, 1.0, 0.32, color); s.c(0, 0.18, 0.41, w * 0.7, 0.04, 0.02, accent, { e: 1 });
  s.c(0, 1.6, 0, w + 0.16, h + 0.16, 0.12, color); s.pic(s.ctx.shot(id), 0, 1.6, 0.075, w, h, 0, { glow: 0.95 });
  s.c(0, 1.6 + h / 2 + 0.14, 0, w + 0.16, 0.05, 0.14, accent, { e: 1 });
  s.col(-w / 2, 0, -0.4, w, 2.2, 0.8); s.light(0, 1.6, 0.9, 9, accent, 0);
  s.hot({ id: `project:${id}`, label: label || p.name, verb: "Explore", u: 0, v: 1.5, w: 0.8, r: 3, cam: [0, 1.7, 2.7], look: [0, 1.6, 0], data: { type: "project", id } });
}

export function flagpole(s, u, w, h, colors) {
  s.c(u, h / 2, w, 0.14, h, 0.14, 0xd7dde3); s.c(u, h + 0.1, w, 0.26, 0.2, 0.26, 0xf0bb3f); s.c(u, 0.15, w, 0.9, 0.3, 0.9, 0xc9c6bf, { solid: true });
  const p = s.world(u, h - 0.85, w); s.ctx.flags.push({ ...p, colors, yaw: (s.rot * Math.PI) / 2 });
}
