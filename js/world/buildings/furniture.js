/* Reusable detail props. Every function draws in the local frame of the Site it
   is given: origin on the floor, facing +w. */
const WOOD = 0x9a6a42, WOOD_L = 0xc99a68, DARK = 0x2a313c, STEEL = 0xaab4c0, INK = 0x151c27;

export function desk(s, width = 3, { top = WOOD_L, leg = DARK, depth = 1.1 } = {}) {
  s.p(-width / 2, 0.95, -depth / 2, width, 0.12, depth, top, { solid: true });
  for (const x of [-width / 2 + 0.08, width / 2 - 0.2]) s.p(x, 0, -depth / 2 + 0.1, 0.12, 0.95, depth - 0.2, leg);
  s.p(-width / 2 + 0.2, 0.35, -depth / 2 + 0.08, width - 0.4, 0.5, 0.06, leg);
  s.col(-width / 2, 0, -depth / 2, width, 1.05, depth);
}
export function monitor(s, region, { w = 1.3, h = 0.78, y = 1.07, frame = INK, fx = 0, yaw = 0 } = {}) {
  s.c(0, y + 0.03, 0, 0.5, 0.05, 0.32, frame);
  s.c(0, y + 0.18, -0.05, 0.1, 0.3, 0.08, frame);
  s.c(0, y + 0.3 + h / 2, 0, w + 0.1, h + 0.1, 0.08, frame, yaw ? { yaw } : {});
  s.pic(region, Math.sin(yaw) * 0.05, y + 0.3 + h / 2, Math.cos(yaw) * 0.055, w, h, 0, { glow: 0.85, fx, yaw });
}
export function keyboard(s, { rgb = true } = {}) {
  s.c(0, 1.09, 0, 0.9, 0.05, 0.3, INK);
  const c = rgb ? [0xff5f6d, 0xffb43a, 0x6ee7a0, 0x59c6ff, 0x9b7bff] : [0x4a5666];
  for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) s.c(-0.39 + i * 0.087, 1.125, -0.09 + j * 0.09, 0.066, 0.03, 0.066, c[(i + j) % c.length], { e: rgb ? 0.55 : 0 });
  s.c(0.62, 1.1, 0.02, 0.14, 0.06, 0.2, INK);
}
export function gamingChair(s, color = 0x20242c, accent = 0x2f8fff) {
  s.c(0, 0.08, 0, 0.9, 0.08, 0.14, DARK); s.c(0, 0.08, 0, 0.14, 0.08, 0.9, DARK);
  s.c(0, 0.3, 0, 0.1, 0.4, 0.1, STEEL);
  s.c(0, 0.56, 0, 0.78, 0.16, 0.74, color);
  s.c(0, 1.12, -0.36, 0.72, 1.1, 0.14, color); s.c(0, 1.55, -0.3, 0.42, 0.22, 0.1, accent);
  s.c(-0.3, 1.0, -0.28, 0.06, 0.8, 0.04, accent); s.c(0.3, 1.0, -0.28, 0.06, 0.8, 0.04, accent);
  for (const x of [-0.45, 0.45]) { s.c(x, 0.78, 0, 0.1, 0.06, 0.5, color); s.c(x, 0.66, -0.1, 0.06, 0.24, 0.06, DARK); }
  s.col(-0.45, 0, -0.45, 0.9, 1.0, 0.85);
}
export function chair(s, color = WOOD) {
  s.c(0, 0.5, 0, 0.62, 0.1, 0.62, color);
  s.c(0, 0.95, -0.27, 0.62, 0.8, 0.08, color);
  for (const x of [-0.25, 0.25]) for (const z of [-0.25, 0.25]) s.c(x, 0.23, z, 0.08, 0.46, 0.08, DARK);
}
export function schoolDesk(s) {
  s.c(0, 0.82, 0.2, 0.95, 0.08, 0.6, WOOD_L); for (const x of [-0.4, 0.4]) s.c(x, 0.4, 0.2, 0.06, 0.8, 0.5, STEEL);
  s.at(0, 0, -0.55).c(0, 0.45, 0, 0.55, 0.08, 0.5, 0x3b6ea5); s.at(0, 0, -0.55).c(0, 0.85, -0.22, 0.55, 0.5, 0.06, 0x3b6ea5);
  s.col(-0.48, 0, -0.1, 0.95, 0.86, 0.6);
}
export function table(s, w = 2, d = 1.2, color = WOOD, h = 0.9) {
  s.p(-w / 2, h - 0.12, -d / 2, w, 0.12, d, color); for (const x of [-w / 2 + 0.1, w / 2 - 0.22]) for (const z of [-d / 2 + 0.1, d / 2 - 0.22]) s.p(x, 0, z, 0.12, h - 0.12, 0.12, color);
  s.col(-w / 2, 0, -d / 2, w, h, d);
}
export function counter(s, w = 4, { body = 0xe9dfc9, top = WOOD, accent = 0x2f8fff, h = 1.15, d = 0.9 } = {}) {
  s.p(-w / 2, 0, -d / 2, w, h - 0.1, d, body); s.p(-w / 2 - 0.1, h - 0.1, -d / 2 - 0.1, w + 0.2, 0.14, d + 0.2, top);
  s.p(-w / 2, h * 0.45, d / 2, w, 0.16, 0.03, accent); s.p(-w / 2, 0, d / 2, w, 0.12, 0.03, 0x4b525d);
  s.col(-w / 2, 0, -d / 2, w, h, d);
}
export function sofa(s, w = 2.4, color = 0x3a6ea8) {
  s.p(-w / 2, 0.12, -0.5, w, 0.36, 1.0, color); s.p(-w / 2, 0.12, -0.55, w, 0.95, 0.26, color);
  for (const x of [-w / 2, w / 2 - 0.22]) s.p(x, 0.12, -0.5, 0.22, 0.62, 1.0, color);
  s.p(-w / 2 + 0.3, 0.48, -0.2, w / 2 - 0.35, 0.1, 0.62, 0xf3ead6); s.p(0.05, 0.48, -0.2, w / 2 - 0.35, 0.1, 0.62, 0xf3ead6);
  s.col(-w / 2, 0, -0.55, w, 0.6, 1.05);
}
export function bed(s, color = 0x2f6fb5) {
  s.p(-0.9, 0, -1.5, 1.8, 0.4, 3, WOOD); s.p(-0.85, 0.4, -1.4, 1.7, 0.25, 2.85, 0xf6f1e6);
  s.p(-0.88, 0.45, -0.5, 1.76, 0.24, 1.98, color); s.p(-0.65, 0.65, -1.25, 1.3, 0.16, 0.5, 0xffffff); s.p(-0.95, 0, -1.6, 1.9, 1.2, 0.14, WOOD);
  s.col(-0.9, 0, -1.5, 1.8, 0.7, 3);
}
export function bookcase(s, w = 2, h = 2.6, seed = 1) {
  s.p(-w / 2, 0, -0.25, w, h, 0.1, 0x5d3d27); s.p(-w / 2, 0, -0.25, 0.1, h, 0.5, 0x6b4630); s.p(w / 2 - 0.1, 0, -0.25, 0.1, h, 0.5, 0x6b4630);
  const cols = [0xc94f43, 0x3b6ea5, 0xf0b543, 0x3f7f5f, 0xe8dcc0, 0x7a4f86, 0x2f9c95]; let k = seed * 7;
  for (let y = 0; y < h - 0.3; y += 0.62) {
    s.p(-w / 2, y, -0.25, w, 0.08, 0.5, 0x6b4630);
    for (let x = -w / 2 + 0.14; x < w / 2 - 0.24; x += 0.15) { k = (k * 31 + 17) % 97; if (k % 9 === 0) continue; const bh = 0.34 + (k % 5) * 0.035; s.p(x, y + 0.08, -0.12, 0.12, bh, 0.3, cols[k % cols.length]); }
  }
  s.p(-w / 2, h - 0.08, -0.25, w, 0.08, 0.5, 0x6b4630);
  s.col(-w / 2, 0, -0.25, w, h, 0.5);
}
export function plant(s, scale = 1, pot = 0xd97b52) {
  s.c(0, 0.22 * scale, 0, 0.5 * scale, 0.44 * scale, 0.5 * scale, pot);
  const g = [0x4f9a45, 0x67b355, 0x3f8238];
  for (let i = 0; i < 7; i++) { const a = i * 0.9, r = 0.2 * scale; s.c(Math.cos(a) * r, (0.72 + (i % 3) * 0.2) * scale, Math.sin(a) * r, 0.14 * scale, 0.62 * scale, 0.14 * scale, g[i % 3], { roll: -Math.cos(a) * 0.5, pitch: Math.sin(a) * 0.5 }); }
}
export function planter(s, w = 3, d = 1, flower = 0xf0648c, box = 0xd9cfba) {
  s.p(-w / 2, 0, -d / 2, w, 0.55, d, box, { solid: true }); s.p(-w / 2 + 0.1, 0.5, -d / 2 + 0.1, w - 0.2, 0.1, d - 0.2, 0x6b4a30);
  const n = Math.round(w * d * 5);
  for (let i = 0; i < n; i++) { const u = -w / 2 + 0.25 + ((i * 0.618) % 1) * (w - 0.5), z = -d / 2 + 0.22 + ((i * 0.387) % 1) * (d - 0.44); const h = 0.25 + (i % 4) * 0.08; s.c(u, 0.58 + h / 2, z, 0.2, h, 0.2, i % 3 ? 0x5da04a : 0x4a8a3c); if (i % 2) s.c(u, 0.62 + h, z, 0.17, 0.15, 0.17, i % 4 === 1 ? flower : 0xffe08a); }
}
export function bench(s, w = 2.4, color = 0xb98455) {
  for (const x of [-w / 2 + 0.2, w / 2 - 0.32]) { s.p(x, 0, -0.3, 0.14, 0.48, 0.62, DARK); s.p(x, 0.48, -0.36, 0.14, 0.62, 0.1, DARK); }
  for (let i = 0; i < 3; i++) s.p(-w / 2, 0.48, -0.26 + i * 0.21, w, 0.08, 0.17, color);
  for (let i = 0; i < 2; i++) s.p(-w / 2, 0.75 + i * 0.22, -0.34, w, 0.16, 0.06, color);
  s.col(-w / 2, 0, -0.32, w, 0.52, 0.66);
  s.hot({ id: `seat:${s.x.toFixed(0)},${s.z.toFixed(0)}`, label: "Bench", verb: "Sit on", u: 0, v: 0.9, w: 0.3, r: 1.7, quiet: true, data: { type: "sit", yaw: (s.rot * Math.PI) / 2, ...s.world(0, 0, 0.12) } });
}
export function streetLamp(s, { h = 4.2, color = 0xffd08a, post = 0x2e3a48, arm = true } = {}) {
  s.c(0, 0.15, 0, 0.5, 0.3, 0.5, post); s.c(0, h / 2, 0, 0.16, h, 0.16, post);
  if (arm) { s.c(0, h, 0.35, 0.12, 0.12, 0.8, post); s.c(0, h - 0.22, 0.65, 0.42, 0.3, 0.42, color, { e: 1 }); s.c(0, h - 0.02, 0.65, 0.54, 0.1, 0.54, post); s.light(0, h - 0.7, 0.65, 13, color, 1.5); }
  else { s.c(0, h + 0.15, 0, 0.44, 0.46, 0.44, color, { e: 1 }); s.c(0, h + 0.44, 0, 0.6, 0.12, 0.6, post); s.light(0, h - 0.3, 0.4, 13, color, 1.5); }
  s.col(-0.12, 0, -0.12, 0.24, h, 0.24);
}
/** paper-and-bamboo lantern on a post — original "parol" star on top for plazas */
export function parolLamp(s, h = 3.4) {
  s.c(0, 0.12, 0, 0.6, 0.24, 0.6, 0x8f7a58); s.c(0, h / 2, 0, 0.15, h, 0.15, 0x7a5638); s.c(0, h, 0, 0.9, 0.1, 0.12, 0x7a5638);
  for (const [x, c] of [[-0.42, 0xffb43a], [0.42, 0xff8a5c]]) { s.c(x, h - 0.42, 0, 0.42, 0.52, 0.42, c, { e: 0.95 }); s.c(x, h - 0.12, 0, 0.24, 0.1, 0.24, 0x5a3b22); s.c(x, h - 0.72, 0, 0.24, 0.08, 0.24, 0x5a3b22); }
  s.light(0, h - 0.6, 0, 13, 0xffb85c, 1.6); s.col(-0.1, 0, -0.1, 0.2, h, 0.2);
}
export function signPost(s, region, w, h, { y = 1.7, post = 0x6b4630, both = true, frame = 0x4a3020 } = {}) {
  for (const x of [-w / 2 + 0.15, w / 2 - 0.15]) s.c(x, (y + h / 2) / 2, 0, 0.16, y + h / 2, 0.16, post);
  s.c(0, y, 0, w + 0.2, h + 0.2, 0.18, frame);
  s.pic(region, 0, y, 0.105, w, h, 0, { glow: 0.18 }); if (both) s.pic(region, 0, y, -0.105, w, h, 2, { glow: 0.18 });
  s.col(-w / 2, 0, -0.12, w, y + h / 2, 0.24);
}
/** a stand-up exhibit: dark plinth with an angled lit screen */
export function kiosk(s, region, { w = 1.7, h = 1.0, color = 0x1d2c42, accent = 0x59c6ff } = {}) {
  s.c(0, 0.08, 0, w * 0.8, 0.16, 0.8, color); s.c(0, 0.6, -0.05, w * 0.4, 1.0, 0.32, color); s.c(0, 0.18, 0.41, w * 0.7, 0.04, 0.02, accent, { e: 1 });
  s.c(0, 1.55, 0, w + 0.16, h + 0.16, 0.12, color); s.pic(region, 0, 1.55, 0.075, w, h, 0, { glow: 0.92 });
  s.c(0, 1.55 + h / 2 + 0.14, 0, w + 0.16, 0.05, 0.14, accent, { e: 1 });
  s.col(-w / 2, 0, -0.4, w, 2.1, 0.8); s.light(0, 1.6, 0.8, 7, accent, 0);
}
export function pedestal(s, color = 0xf1ede2, accent = 0x59c6ff, yaw = 0) {
  s.c(0, 0.1, 0, 1.3, 0.2, 1.3, 0xb8c2ce, { yaw }); s.c(0, 0.55, 0, 0.95, 0.7, 0.95, color, { yaw }); s.c(0, 0.94, 0, 1.15, 0.1, 1.15, 0xb8c2ce, { yaw }); s.c(0, 1.0, 0, 0.8, 0.04, 0.8, accent, { e: 1, yaw });
  s.col(-0.62, 0, -0.62, 1.24, 1.0, 1.24);
}
export function trophy(s, scale = 1) {
  const g = 0xf4bf3e, d = 0xc8922a, k = scale;
  s.c(0, 0.12 * k, 0, 0.8 * k, 0.24 * k, 0.8 * k, 0x3a2a1c); s.c(0, 0.32 * k, 0, 0.5 * k, 0.16 * k, 0.5 * k, d, { e: 0.12 }); s.c(0, 0.6 * k, 0, 0.18 * k, 0.45 * k, 0.18 * k, g, { e: 0.15 });
  s.c(0, 0.92 * k, 0, 0.55 * k, 0.24 * k, 0.55 * k, d, { e: 0.15 }); s.c(0, 1.3 * k, 0, 0.8 * k, 0.6 * k, 0.8 * k, g, { e: 0.2 }); s.c(0, 1.63 * k, 0, 0.92 * k, 0.1 * k, 0.92 * k, 0xffe08a, { e: 0.25 });
  for (const x of [-1, 1]) { s.c(x * 0.56 * k, 1.45 * k, 0, 0.3 * k, 0.1 * k, 0.14 * k, g, { e: 0.15 }); s.c(x * 0.67 * k, 1.25 * k, 0, 0.1 * k, 0.4 * k, 0.14 * k, g, { e: 0.15 }); s.c(x * 0.54 * k, 1.05 * k, 0, 0.3 * k, 0.1 * k, 0.14 * k, g, { e: 0.15 }); }
}
export function displayCase(s, w = 1.4, h = 1.4) {
  s.c(0, 0.45, 0, w, 0.9, w * 0.8, 0x5d3d27, { solid: true }); s.c(0, 0.92, 0, w + 0.1, 0.08, w * 0.8 + 0.1, 0xf0bb3f);
  for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) for (const z of [-w * 0.4 + 0.03, w * 0.4 - 0.03]) s.c(x, 0.95 + h / 2, z, 0.06, h, 0.06, 0xf0bb3f);
  s.c(0, 0.98 + h, 0, w + 0.06, 0.08, w * 0.8 + 0.06, 0xf0bb3f); s.col(-w / 2, 0.9, -w * 0.4, w, h + 0.1, w * 0.8);
}
export function serverRack(s) {
  s.p(-0.5, 0, -0.45, 1, 2.3, 0.9, 0x1a222d, { solid: true });
  for (let y = 0.2; y < 2.1; y += 0.24) { s.p(-0.42, y, 0.45, 0.84, 0.17, 0.03, 0x2d3a4b); s.p(-0.36, y + 0.06, 0.48, 0.05, 0.05, 0.01, 0x5cff9d, { e: 1 }); s.p(-0.26, y + 0.06, 0.48, 0.05, 0.05, 0.01, y % 0.48 > 0.2 ? 0x59c6ff : 0xffb43a, { e: 1 }); }
}
export function crate(s, k = 0.9, c = 0xb98455) { s.c(0, k / 2, 0, k, k, k, c, { tile: "wood", solid: true }); }
export function barrel(s, c = 0x3a78b0) { s.c(0, 0.5, 0, 0.66, 1, 0.66, c, { solid: true }); s.c(0, 0.28, 0, 0.72, 0.08, 0.72, 0x222b36); s.c(0, 0.74, 0, 0.72, 0.08, 0.72, 0x222b36); }
export function railing(s, len, { h = 1.05, color = 0xe9e2d2, post = 0xcfc5b1, gap = 1.5 } = {}) {
  for (let x = 0; x <= len + 0.01; x += gap) s.p(Math.min(x, len) - 0.06, 0, -0.06, 0.12, h, 0.12, post);
  s.p(0, h - 0.06, -0.08, len, 0.12, 0.16, color); s.p(0, h * 0.5, -0.04, len, 0.08, 0.08, color); s.col(0, 0, -0.1, len, h + 0.45, 0.2);
}
export function awning(s, w, d, a = 0xe85d4a, b = 0xfff4dc) {
  const n = Math.round(w / 0.5); for (let i = 0; i < n; i++) s.c(-w / 2 + (i + 0.5) * (w / n), 0, d / 2, w / n, 0.1, d, i & 1 ? b : a, { pitch: 0.32 });
}
export function acUnit(s) { s.c(0, 0.3, 0, 1, 0.6, 0.45, 0xe3e7ea); s.c(0.18, 0.3, 0.23, 0.42, 0.42, 0.02, 0x59626d); s.c(-0.32, 0.3, 0.23, 0.2, 0.4, 0.02, 0xb9c0c7); }
export function waterTank(s, c = 0x3b8fd0) { for (const x of [-0.6, 0.6]) for (const z of [-0.6, 0.6]) s.c(x, 0.5, z, 0.12, 1, 0.12, 0x6b7480); s.c(0, 1.8, 0, 1.6, 1.6, 1.6, c); s.c(0, 2.65, 0, 1.2, 0.14, 1.2, 0x2f74ab); }
