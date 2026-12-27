/* Structures that belong to the landscape: bridges, fishing village, terraces,
   lighthouse, summit viewpoint, waterfall laboratory */
import { B } from "../engine/blocks.js";
import { Site } from "../engine/site.js";
import { WATERFALL } from "../world/layout.js";
import * as F from "./furniture.js";
import { ball } from "./kit.js";
import { telescope } from "./civic.js";

/** arched timber bridge along x (or rotated), deck collides as steps */
function bridge(ctx, x, z, len, y0, y1, rot = 0, width = 4.6, rise = 1.1) {
  const s = new Site(ctx, x, 0, z, rot), n = Math.round(len / 0.75);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, u = (t - 0.5) * len, y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * rise;
    s.c(u, y - 0.14, 0, len / n + 0.02, 0.28, width, i & 1 ? 0xb98455 : 0xc69262, { solid: true }); for (const w of [-width / 2 + 0.12, width / 2 - 0.12]) { s.c(u, y + 0.98, w, len / n + 0.04, 0.14, 0.2, 0x7a4a2c); if (i % 3 === 0) { s.c(u, y + 0.46, w, 0.16, 1.05, 0.16, 0x5d3d27); } s.col(u - len / n / 2, y, w - 0.1, len / n, 1.4, 0.2); }
  }
  for (const k of [-0.3, 0.3]) for (const w of [-width / 2 + 0.3, width / 2 - 0.3]) s.c(k * len, (y0 + y1) / 2 - 3, w, 0.5, 6.4, 0.5, 0x6b4630, { tile: "log" });
  for (const k of [-0.46, 0.46]) for (const w of [-width / 2, width / 2]) { const y = k < 0 ? y0 : y1; s.c(k * len, y + 1.1, w, 0.3, 2.2, 0.3, 0x5d3d27); s.c(k * len, y + 2.42, w, 0.42, 0.44, 0.42, 0xffb43a, { e: 1 }); s.light(k * len, y + 2.2, w, 11, 0xffb85c, 1.2); }
}

/** bahay kubo — raised bamboo house with a deep thatch roof */
function kubo(ctx, x, y, z, rot, k = 0) {
  const s = new Site(ctx, x, y, z, rot); for (const u of [-3, 0, 3]) for (const w of [-2.4, 2.4]) s.c(u, 0.9, w, 0.3, 2.4, 0.3, 0x7a5638, { solid: true });
  s.p(-3.6, 1.9, -3, 7.2, 0.25, 7.6, 0xffffff, { tile: "bamboo", solid: true }); s.p(-3.2, 2.15, -2.7, 6.4, 2.5, 0.2, 0xffffff, { tile: "sawali", solid: true }); for (const u of [-3.2, 3]) s.p(u, 2.15, -2.7, 0.2, 2.5, 5, 0xffffff, { tile: "sawali", solid: true });
  s.p(-3.2, 2.15, 2.1, 2.3, 2.5, 0.2, 0xffffff, { tile: "sawali", solid: true }); s.p(0.9, 2.15, 2.1, 2.3, 2.5, 0.2, 0xffffff, { tile: "sawali", solid: true }); s.p(-0.9, 4.1, 2.1, 1.8, 0.55, 0.2, 0xffffff, { tile: "sawali" });
  for (const u of [-2.05, 2.05]) { s.c(u, 3.4, 2.33, 1.1, 1.0, 0.06, 0x3a2a1c); s.c(u, 3.85, 2.6, 1.2, 0.08, 0.7, 0xffffff, { tile: "bamboo", pitch: 0.5 }); }
  s.gable(-3.4, -2.9, 3.4, 2.5, 4.65, "thatch", { axis: "u", rise: 0.42, run: 0.5, over: 1.1 }); for (let i = 0; i < 5; i++) s.p(-0.8, 1.6 - i * 0.38, 4.6 + i * 0.4, 1.6, 0.16, 0.42, 0xffffff, { tile: "bamboo", solid: true });
  F.railing(s.at(-3.5, 2.15, 4.5), 2.6, { h: 0.8, color: 0xcdb566, post: 0x9c8443 }); F.railing(s.at(0.9, 2.15, 4.5), 2.6, { h: 0.8, color: 0xcdb566, post: 0x9c8443 }); s.c(2.6, 4.2, 4.2, 0.4, 0.5, 0.4, 0xffb43a, { e: 1 }); s.light(2.6, 3.9, 4.6, 12, 0xffb85c, 1.2);
  if (k & 1) F.plant(s.at(-4.6, 0, 3.4), 1.6); else { F.barrel(s.at(4.4, 0, 2.2), 0x8a5a34); F.crate(s.at(4.5, 0, 0.8), 0.8); }
}

export function buildNature(ctx) {
  const { grid } = ctx;
  bridge(ctx, 96.6, 134, 13, 15, 15, 0); bridge(ctx, 67, 201.6, 14, 14.4, 13.4, 0, 4, 0.8); bridge(ctx, 92.4, 148.6, 11, 14.4, 14.4, 0, 3.2, 0.9);
  for (const [x, z, r, k] of [[36, 137, 1, 0], [34, 148, 1, 1], [42, 157, 2, 2], [45, 135, 3, 3]]) kubo(ctx, x, 13, z, r, k);
  // net racks, drying fish, village fire ring
  const v = new Site(ctx, 40, 13, 147, 0); for (const u of [-1.4, 1.4]) v.c(u, 1, 3, 0.12, 2, 0.12, 0x7a5638); v.c(0, 1.95, 3, 3, 0.1, 0.1, 0x7a5638); for (let i = 0; i < 7; i++) v.c(-1.2 + i * 0.4, 1.6 - (i % 2) * 0.1, 3, 0.1, 0.6, 0.05, 0xb9c6d2); F.parolLamp(v.at(0, 0, -2)); F.bench(v.at(2.6, 0, 0, 3), 2);
  // rice terraces with flooded paddies
  for (const [x0, z0, x1, z1, y] of [[52, 158, 68, 164, 17], [52, 167, 67, 173, 15]]) { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const rim = x === x0 || x === x1 || z === z0 || z === z1 || x === ((x0 + x1) >> 1); if (grid.ground(x, z) !== y) continue; grid.set(x, y - 1, z, rim ? B.grass : B.paddy); if (rim) grid.set(x, y, z, 0); } ctx.pools.push({ x: (x0 + x1 + 1) / 2, y: y + 0.12, z: (z0 + z1 + 1) / 2, w: x1 - x0 - 1, d: z1 - z0 - 1, still: true }); }
  // summit viewpoint
  const t = new Site(ctx, 74, 48, 56, 1); for (let u = -5; u < 5; u++) for (let w = -5; w < 5; w++) if (Math.hypot(u + 0.5, w + 0.5) < 5) t.b(u, -1, w, B.boardwalk); telescope(t.at(2.6, 0, 2.4)); F.bench(t.at(-1, 0, -2.6), 2.6); F.parolLamp(t.at(-3.4, 0, 2.6)); t.c(-3.2, 1.7, -3.2, 0.24, 3.4, 0.24, 0x5d3d27); for (const [u, w] of [[3.2, -3.2], [-3.2, -3.2], [3.2, 3.4]]) t.c(u, 1.7, w, 0.24, 3.4, 0.24, 0x5d3d27, { solid: true }); t.hip(-3.4, -3.4, 3.4, 3.6, 3.4, "thatch", { over: 0.7, run: 0.6, rise: 0.4 }); ctx.badges.push(t.world(0, 1.1, 0)); t.hot({ id: "summit", label: "Summit telescope", verb: "Look through", u: 2.6, v: 1.4, w: 1.4, r: 2.4, data: { type: "vista" } });
  // lighthouse islet with the hidden mini monument
  const l = new Site(ctx, 206, 17, 36, 0); for (let k = 0; k < 13; k++) { const a = 3 - k * 0.11; l.c(0, k + 0.5, 0, a * 2, 1, a * 1.5, k % 4 < 2 ? 0xf4f0e6 : 0xe2504a, { solid: k < 4 }); l.c(0, k + 0.5, 0, a * 1.5, 0.999, a * 2, k % 4 < 2 ? 0xf4f0e6 : 0xe2504a, { solid: k < 4 }); } l.c(0, 13.2, 0, 4.6, 0.4, 4.6, 0x28374b); l.c(0, 14.4, 0, 2.2, 2, 2.2, 0xfff0c0, { e: 1 }); l.c(0, 15.7, 0, 3.4, 0.5, 3.4, 0xe2504a); l.c(0, 16.3, 0, 1.8, 0.7, 1.8, 0xe2504a); l.light(0, 14, 2, 14, 0xffe0a0, 6); ctx.lighthouse = l.world(0, 14.4, 0);
  const mm = l.at(0, 0, 5); mm.c(0, 0.3, 0, 3, 0.6, 1.2, 0xffffff, { tile: "marble", solid: true }); const LG = ctx.logoCells, q = 2.6 / LG.w; for (const [x, y, run, side] of LG.runs) mm.c((x + run / 2 - LG.w / 2) * q, 0.62 + (LG.h - y - 0.5) * q, 0, run * q, q, 0.3, side ? 0xffb43a : 0xf0bb3f, { e: 0.35 }); mm.hot({ id: "minimonument", label: "A very small monument", verb: "Inspect", u: 0, v: 1.2, w: 1, r: 2.4, data: { type: "minimonument" } }); ctx.badges.push(l.world(-3.8, 1, 2));
  // the laboratory behind the waterfall
  const c = new Site(ctx, WATERFALL.x, 13, 61, 0); F.desk(c.at(0, 0, -3.8), 5, { top: 0xcdd6e0, leg: 0x1a2535 }); for (const u of [-1.5, 0, 1.5]) F.monitor(c.at(u, 0, -3.9), ctx.media.regions.code, { w: 1.35, h: 0.8, fx: 1 }); F.gamingChair(c.at(0, 0, -2.5, 2), 0x28374b); const r = ctx.media.sign(["SECRET LAB", "DO NOT DEPLOY"], { bg: "#0b1220", fg: "#6ee7a0", accent: "#6ee7a0", px: 3 }); c.pic(r, 0, 3.6, -4.94, 5, 5 * (r.h / r.w), 0, { glow: 1 }); c.c(4.4, 0.5, 0, 2, 1, 2, 0x28374b, { solid: true }); ball(c, 4.4, 2.1, 0, 0.85, 0x59c6ff, { e: 0.8 }); ctx.holos.push({ ...c.world(4.4, 1, 0), r: 1, h: 3.6, color: 0x59c6ff, a: 0.4 }); c.light(4.4, 2.2, 1.4, 12, 0x59c6ff, 1.2); c.hot({ id: "secretlab", label: "Unlabelled experiment", verb: "Poke", u: 3.2, v: 1.4, w: 0.4, r: 2.4, data: { type: "secretlab" } }); ctx.badges.push(c.world(-3.6, 1, 3));
  // stepping stones across the plunge pool
  for (const [x, z] of [[102, 80.6], [102.8, 83], [104.2, 85.4], [104.8, 88], [105.4, 90.6], [106, 93.2]]) { const st = new Site(ctx, x, 11.3, z, 0); st.c(0, 0.45, 0, 2, 1.3, 1.9, 0xffffff, { tile: "moss", solid: true }); }
  // more collectible badges in fair, visible-from-somewhere places
  for (const [x, z] of [[128, 107], [40, 143], [221, 128], [60, 166], [88, 222], [36, 181]]) ctx.badges.push({ x, y: grid.ground(x, z) + 1.2, z });
}
