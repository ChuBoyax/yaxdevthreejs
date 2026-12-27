/* Project City — eleven real projects, eleven different buildings. */
import { B } from "../engine/blocks.js";
import { LOTS } from "../world/layout.js";
import { Site } from "../engine/site.js";
import * as F from "./furniture.js";
import { shell, glaze, nameBoard, totem, projectTerminal, ball, flagpole } from "./kit.js";

const lot = (ctx, id, y = 16) => { const l = LOTS[id]; return new Site(ctx, l.at[0], y, l.at[1], l.rot); };
const steps = (s, u0, u1, w, id = B.sidewalk) => s.fill(u0, -1, w, u1, -1, w + 2, id);

/* LTS PB — municipal hall with a session hall */
function lts(ctx) {
  const s = lot(ctx, "lts"), { u0, u1, w0, w1, h } = shell(s, 7, 6, 6, { wall: "white", floor: "marble_floor", base: "stonework", corner: "stonework", door: 2 });
  for (const u of [-6, -4, 3, 5]) { s.fill(u, 1, w1, u, 4, w1, B.glass); } s.row("w", -4, 3, 3, u0, 2, B.window, 2); s.row("w", -4, 3, 3, u1, 2, B.window, 2);
  steps(s, -5, 4, w1 + 1, B.stonework); s.door(-1, 0, w1, { color: 0x2c5e45 });
  for (const u of [-4.6, -2, 2, 4.6]) { s.c(u, 0.2, w1 + 3, 1.05, 0.4, 1.05, 0xe9e2d2); s.c(u, 3, w1 + 3, 0.7, 5.4, 0.7, 0xfaf6ec, { solid: true, tile: "marble" }); s.c(u, 5.8, w1 + 3, 1.05, 0.4, 1.05, 0xe9e2d2); }
  s.slab(-5.8, w1 + 1, 5.8, w1 + 3.9, 6, 0.6, 0xf4f0e6, { tile: "white" }); s.gable(-5, w1 + 1, 5, w1 + 3.2, 6.6, "roof_green", { axis: "w", over: 0.6, rise: 0.4, run: 0.95 });
  s.hip(u0, w0, u1 + 1, w1 + 1, h + 1, "roof_green", { over: 0.5, top: 4 });
  // clock tower
  s.p(-1.6, 9, -3.2, 3.2, 4.2, 3.2, 0xffffff, { tile: "white", solid: true }); s.hip(-1.6, -3.2, 1.6, 0, 13.2, "roof_green", { over: 0.4, run: 0.5 });
  s.c(0, 11.6, 0.02, 1.9, 1.9, 0.08, 0x2c5e45); s.c(0, 11.6, 0.07, 1.6, 1.6, 0.06, 0xfff6da, { e: 0.7 }); s.c(0, 11.85, 0.12, 0.1, 0.6, 0.03, 0x20303f); s.c(0.2, 11.6, 0.12, 0.5, 0.1, 0.03, 0x20303f);
  nameBoard(s, "MUNICIPAL COUNCIL", 0, 6.3, w1 + 3.9, { px: 0.058, bg: "#1f4d38", glow: 0.6 });
  // session hall
  s.fill(-5, -1, w0 + 1, 4, -1, w0 + 3, B.carpet_green); s.p(-5, 0, w0 + 1, 10, 0.3, 2.6, 0x6b4630, { tile: "wood_dark", solid: true });
  F.desk(s.at(0, 0.3, w0 + 2.6), 6, { top: 0x7a4a2c, leg: 0x5d3d27 }); for (const u of [-2, 0, 2]) F.chair(s.at(u, 0.3, w0 + 1.6), 0x2c5e45);
  s.board(ctx.media.regions.seal, 0, 3.6, w0 + 1, 1.8, 1.8, 0, { frame: 0xf0bb3f, glow: 0.3 });
  for (const u of [-4.2, 3.2]) for (const w of [-0.6, 1.2]) { F.desk(s.at(u + 0.5, 0, w, 2), 2.2, { top: 0x9a6a42 }); F.chair(s.at(u + 0.5, 0, w + 0.9, 2), 0x2c5e45); }
  projectTerminal(s.at(4.4, 0, 3.6, 3), "lts", { label: "Legislative Tracking System", accent: 0x6ee7a0 });
  totem(s, "lts", 7.4, w1 + 3.4, { accent: 0x6ee7a0 }); flagpole(s, -7.6, w1 + 3, 8, [0x2c5e45, 0xfdf6e8, 0xffb43a]);
}

/* IBIS — barangay hall with an open covered porch */
function ibis(ctx) {
  const s = lot(ctx, "ibis"), { u0, u1, w0, w1, h } = shell(s, 6, 6, 5, { wall: "mango", floor: "tile_check", ceil: "white", base: "concrete", door: 2 });
  s.walls(u0, 3, w0, u1, 3, w1, B.white); s.clear(-1, 0, w1, 0, 2, w1); glaze(s, "u", w1, 1, 2, [[-5, 3], [2, 3]]); s.row("w", -4, 3, 3, u0, 1, B.window, 2); s.row("w", -4, 3, 3, u1, 1, B.window, 2);
  steps(s, -6, 5, w1 + 1); s.door(-1, 0, w1, { color: 0x2a5282, glass: true });
  s.gable(u0, w0, u1 + 1, w1 + 3.4, h + 1, "roof_blue", { axis: "u", rise: 0.45, run: 1.05 });
  for (const u of [-5.6, -2.4, 2.4, 5.6]) s.c(u, 3, w1 + 3, 0.34, 6, 0.34, 0xfaf6ec, { solid: true });
  nameBoard(s, "BARANGAY HALL", 0, 4.55, w1 + 1, { px: 0.062, bg: "#1d3557" });
  F.railing(s.at(-5.6, 0, w1 + 3.1), 3.2, { h: 0.9 }); F.railing(s.at(2.4, 0, w1 + 3.1), 3.2, { h: 0.9 });
  // service counters
  F.counter(s.at(0.5, 0, w0 + 3.6), 7, { accent: 0xffb43a }); ["RECORDS", "CERTIFICATES", "RESIDENTS"].forEach((t, i) => { const r = ctx.media.sign(t, { bg: "#1d3557", px: 3 }); s.pic(r, -1.8 + i * 2.3, 3.1, w0 + 3.6, Math.min(2.1, r.w / 3 * 0.032), 0.42, 0, { glow: 0.7 }); s.c(-1.8 + i * 2.3, 3.1, w0 + 3.55, 2.2, 0.5, 0.08, 0x20303f); });
  for (const u of [-1.8, 2.6]) { F.desk(s.at(u, 0, w0 + 1.9), 1.8); F.monitor(s.at(u, 0, w0 + 1.8), ctx.media.regions.docs, { w: 0.9, h: 0.55 }); }
  for (let i = 0; i < 3; i++) F.chair(s.at(-4.2, 0, 0.6 + i * 1.1, 1), 0x3b6ea5);
  projectTerminal(s.at(3.9, 0, 2.2, 3), "ibis", { label: "IBIS records terminal", accent: 0xffb43a });
  totem(s, "ibis", 7.2, w1 + 2.6, { accent: 0xffb43a }); F.plant(s.at(-7, 0, w1 + 2), 1.5);
}

/* HNVS — two-storey school with classrooms, computer lab and enrolment office */
function hnvs(ctx) {
  const s = lot(ctx, "hnvs"), { u0, u1, w0, w1 } = shell(s, 10, 6, 9, { wall: "cream", floor: "tile_check", ceil: "concrete", base: "brick", door: 0, lamps: false });
  s.fill(u0, 4, w0, u1, 4, w1, B.concrete); // first-floor slab
  s.fill(u0 + 1, 4, w0 + 1, u1 - 1, 4, w1 - 1, B.floor_wood);
  // recessed ground-floor corridor
  s.clear(u0 + 1, 0, w1 - 1, u1 - 1, 3, w1); s.fill(u0 + 1, 0, w1 - 2, u1 - 1, 3, w1 - 2, B.cream);
  for (const d of [-8, -1, 6]) s.clear(d, 0, w1 - 2, d + 1, 2, w1 - 2);
  for (const u of [-6, -5, -4, 1, 2, 3, 4]) s.fill(u, 1, w1 - 2, u, 2, w1 - 2, B.glass);
  for (const u of [-10, -5, 0, 4, 9]) s.fill(u, 0, w1, u, 3, w1, B.brick);
  s.fill(-4, 0, w0 + 1, -4, 3, w1 - 3, B.white); s.fill(3, 0, w0 + 1, 3, 3, w1 - 3, B.white);
  for (const u of [-7, 0, 6]) s.b(u, 4, -1, B.lamp);
  s.row("u", -8, 7, 3, w1, 6, B.window, 2); s.row("u", -7, 8, 3, w1, 6, B.window, 2); s.row("w", -4, 3, 3, u0, 6, B.window, 2); s.row("w", -4, 3, 3, u1, 6, B.window, 2); s.row("u", -8, 7, 3, w0, 6, B.window, 2); s.row("u", -8, 7, 3, w0, 2, B.window, 1);
  s.hip(u0, w0, u1 + 1, w1 + 1, 10, "roof_clay", { over: 0.9, run: 0.95 }); steps(s, -10, 9, w1 + 1);
  // entrance gable
  s.p(-3.2, 5, w1 + 0.6, 6.4, 5.4, 0.7, 0xffffff, { tile: "brick", solid: true }); s.gable(-3.2, w1 + 0.4, 3.2, w1 + 1.2, 10.4, "roof_clay", { axis: "w", over: 0.4, rise: 0.4, run: 0.7 });
  nameBoard(s, ["HNVS", "PORTAL"], 0, 7.6, w1 + 1.32, { px: 0.1, bg: "#7a2a22", glow: 0.7 }); s.board(ctx.media.regions.bell, 0, 9.55, w1 + 1.32, 0.7, 0.7, 0, { glow: 0.5 });
  const label = (t, u) => { const r = ctx.media.sign(t, { bg: "#7a2a22", px: 3 }); s.pic(r, u, 3.45, w1 - 0.98, Math.min(3.4, r.w / 3 * 0.035), 0.44, 0, { glow: 0.6 }); };
  label("CLASSROOM", -6.8); label("ENROLLMENT OFFICE", 0); label("COMPUTER LAB", 6.8);
  for (const u of [-8, -6]) for (const w of [-2.6, -0.6, 1.2]) F.schoolDesk(s.at(u + 0.3, 0, w, 2)); s.board(ctx.media.regions.chalk, -7, 2, w0 + 1, 3.6, 1.6, 0, { frame: 0x9a6a42, glow: 0.15 });
  F.counter(s.at(-0.2, 0, -1.4), 5.4, { accent: 0xc9623f }); F.monitor(s.at(-1.4, 0.05, -1.5, 0), ctx.media.regions.docs, { w: 0.9, h: 0.55 }); F.bookcase(s.at(0.6, 0, w0 + 1.4), 3, 2.6, 9);
  for (const w of [-3.6, -1.2]) for (const u of [5.2, 7.6]) { F.desk(s.at(u, 0, w), 1.7); F.monitor(s.at(u, 0, w - 0.1), ctx.media.regions.code, { w: 0.95, h: 0.58, fx: 1 }); F.chair(s.at(u, 0, w + 0.95, 2), 0x2f5d94); }
  projectTerminal(s.at(2.0, 0, 1.4, 3), "hnvs", { label: "HNVS enrollment terminal", w: 1.6, h: 0.86, accent: 0xffb43a });
  totem(s, "hnvs", -8.4, w1 + 3.6, { accent: 0xff8a5c }); flagpole(s, 5.4, w1 + 3.8, 9, [0x3b6ea5, 0xfdf6e8, 0xc94f43]); F.planter(s.at(9, 0, w1 + 3.2), 2, 1.2, 0xff8a5c);
}

/* ID Maker — photo & print studio with a camera on the roof */
function idmaker(ctx) {
  const s = lot(ctx, "idmaker"), { u0, u1, w0, w1, h } = shell(s, 6, 5, 5, { wall: "sky", floor: "lab_floor", ceil: "white", base: "navy", door: 2 });
  glaze(s, "u", w1, 0, 3, [[-5, 4], [1, 4]]); s.fill(u0, 4, w1, u1, 5, w1, B.navy); s.row("w", -3, 2, 3, u0, 2, B.window, 1); s.row("w", -3, 2, 3, u1, 2, B.window, 1);
  s.door(-1, 0, w1, { color: 0x2f5d94, glass: true, slide: true }); steps(s, -4, 3, w1 + 1); s.slab(u0 - 0.4, w0 - 0.4, u1 + 1.4, w1 + 1.8, h + 1, 0.4, 0xf4f8fb);
  nameBoard(s, "ID MAKER STUDIO", 0, 5.1, w1 + 1, { px: 0.066, bg: "#0f2a45", accent: "#59c6ff", glow: 0.8 });
  // rooftop camera sculpture
  const c = s.at(0, 6.4, 0); c.c(0, 1.7, 0, 5.4, 3.2, 2.4, 0x28374b); c.c(0, 3.5, -0.1, 2, 0.7, 1.6, 0x1a2535); c.c(-1.9, 3.5, 0, 0.7, 0.4, 0.7, 0xe85d4a, { e: 0.5 }); c.c(0, 1.7, 1.32, 5.5, 0.5, 0.1, 0x59c6ff, { e: 0.8 });
  c.c(0, 1.6, 1.6, 2.5, 2.5, 0.9, 0x9ba6b3); c.c(0, 1.6, 2.2, 2.0, 2.0, 0.7, 0x1a2535); c.c(0, 1.6, 2.6, 1.4, 1.4, 0.1, 0x59c6ff, { e: 0.9 }); c.c(-0.35, 1.95, 2.68, 0.3, 0.3, 0.05, 0xffffff, { e: 1 }); c.c(1.9, 2.8, 1.25, 0.8, 0.5, 0.1, 0xfff2cf, { e: 1 }); s.light(0, 8, 3.4, 9, 0x59c6ff, 2);
  // studio: backdrop, tripod, printer, workstation
  s.p(-4.8, 0, w0 + 1.05, 4.6, 3.6, 0.1, 0x3f8fe0); s.p(-4.8, 0, w0 + 1.1, 4.6, 0.04, 2.2, 0x3f8fe0); F.chair(s.at(-2.5, 0, w0 + 2), 0xf4f0e6);
  for (const u of [-4.4, -0.7]) { s.c(u, 1.3, w0 + 3.2, 0.07, 2.6, 0.07, 0x20242c); s.c(u, 2.7, w0 + 3.1, 0.8, 0.7, 0.24, 0xfff6e0, { e: 0.95 }); }
  const cam = s.at(-2.5, 0, 0.4, 2); for (const a of [0, 2.1, 4.2]) cam.c(Math.cos(a) * 0.3, 0.7, Math.sin(a) * 0.3, 0.06, 1.45, 0.06, 0x20242c, { roll: Math.cos(a) * 0.35, pitch: -Math.sin(a) * 0.35 }); cam.c(0, 1.6, 0, 0.6, 0.42, 0.34, 0x14181f); cam.c(0, 1.6, 0.28, 0.28, 0.28, 0.26, 0x3b4654); cam.c(0.2, 1.85, 0, 0.16, 0.1, 0.12, 0xe85d4a, { e: 0.6 }); cam.col(-0.3, 0, -0.3, 0.6, 1.8, 0.6);
  F.desk(s.at(3.6, 0, w0 + 1.8), 2.6); F.monitor(s.at(3.2, 0, w0 + 1.7), ctx.shot("idmaker"), { w: 1.2, h: 0.68 }); s.c(4.5, 1.3, w0 + 1.8, 0.7, 0.46, 0.7, 0xdfe6ee); s.c(4.5, 1.2, w0 + 2.2, 0.5, 0.05, 0.3, 0xffffff); s.c(4.5, 1.24, w0 + 2.32, 0.3, 0.02, 0.2, 0x59c6ff, { e: 0.6 });
  s.board(ctx.media.regions.idcards, 1.6, 2.8, w0 + 1, 1.5, 1.2, 0, { glow: 0.4 });
  projectTerminal(s.at(4, 0, 1.4, 3), "idmaker", { label: "ID Maker station" }); totem(s, "idmaker", 6.6, w1 + 2, {});
}

/* NaturoDoc — a clinic wrapped in greenery */
function naturodoc(ctx) {
  const s = lot(ctx, "naturodoc"), { u0, u1, w0, w1, h } = shell(s, 6, 5, 5, { wall: "mint", floor: "wood_light", ceil: "white", base: "stonework", door: 2 });
  s.fill(u0, 0, w1, u0 + 2, h, w1, B.wood_light); glaze(s, "u", w1, 1, 3, [[-3, 2], [2, 3]]); s.row("w", -3, 2, 3, u0, 2, B.window, 2); s.row("w", -3, 2, 3, u1, 2, B.window, 2);
  s.door(-1, 0, w1, { color: 0xe0bb85, glass: true }); steps(s, -3, 2, w1 + 1, B.path); s.slab(-2.6, w1 + 1, 2.6, w1 + 3.2, 3.6, 0.3, 0xe0bb85, { tile: "wood_light" });
  // green roof
  s.fill(u0, h + 1, w0, u1, h + 1, w1, B.hedge); s.clear(u0 + 1, h + 1, w0 + 1, u1 - 1, h + 1, w1 - 1); for (const [u, w, k] of [[-3, -2, 1.5], [2, 1, 1.8], [3.5, -3, 1.3], [-1, 1.5, 1.2]]) F.plant(s.at(u, h + 1, w), k, 0xe9e2d2);
  // leaf-cross emblem
  s.c(-4.5, 4.1, w1 + 1.1, 0.7, 2.1, 0.2, 0x3aa66b, { e: 0.75 }); s.c(-4.5, 4.1, w1 + 1.1, 2.1, 0.7, 0.2, 0x3aa66b, { e: 0.75 }); s.c(-3.7, 5.0, w1 + 1.1, 0.6, 0.6, 0.18, 0x8fd87a, { e: 0.6, roll: 0.78 }); s.light(-4.5, 3.8, w1 + 2, 8, 0x6ee7a0, 1.4);
  nameBoard(s, "NATURODOC", 1.6, 4.65, w1 + 1, { px: 0.07, bg: "#1f4d38", accent: "#8fd87a", glow: 0.7 });
  F.counter(s.at(-2.6, 0, -0.6, 1), 3.4, { body: 0xf3efe4, accent: 0x3aa66b }); F.plant(s.at(-4.2, 0, 2.8), 1.4, 0xf4f0e6);
  // consultation nook
  s.p(0.8, 0, w0 + 1, 0.1, 2.6, 3.4, 0xe9f5ec, { solid: true }); F.bed(s.at(3.4, 0, w0 + 2.6, 0), 0x9fdcc0); F.desk(s.at(-1.4, 0, w0 + 1.8), 2.2, { top: 0xe0bb85 }); F.monitor(s.at(-1.4, 0, w0 + 1.7), ctx.shot("naturodoc"), { w: 1.1, h: 0.62 }); s.board(ctx.media.regions.leaf, 3.4, 3.2, w0 + 1, 1.4, 1.4, 0, { glow: 0.3 });
  projectTerminal(s.at(4, 0, 1.6, 3), "naturodoc", { label: "NaturoDoc patient terminal", accent: 0x6ee7a0 }); totem(s, "naturodoc", 6.8, w1 + 2, { accent: 0x6ee7a0 }); F.planter(s.at(-5, 0, w1 + 2.2), 3, 1.1, 0xffffff);
}

/* RFV Hemodialysis — treatment bays with teal curtains, like the real centre */
function rfv(ctx) {
  const s = lot(ctx, "rfv"), { u0, u1, w0, w1, h } = shell(s, 6, 5, 6, { wall: "white", floor: "tile_check", ceil: "white", base: "sky", door: 2 });
  glaze(s, "u", w1, 1, 4, [[-5, 3], [2, 3]]); s.walls(u0, 5, w0, u1, 5, w1, B.sky); s.row("w", -3, 2, 3, u0, 2, B.window, 2); s.row("w", -3, 2, 3, u1, 2, B.window, 2);
  s.door(-1, 0, w1, { color: 0xcfe3f2, glass: true, slide: true }); steps(s, -3, 2, w1 + 1); s.slab(-3, w1 + 1, 3, w1 + 3, 3.7, 0.35, 0x3f8fe0);
  // curved white crown + droplet
  for (let i = 0; i < 4; i++) s.slab(u0 + i * 0.8, w0 + i * 0.5, u1 + 1 - i * 0.8, w1 + 1 - i * 0.5, h + 1 + i * 0.4, 0.4, i & 1 ? 0xdff0fa : 0xffffff);
  const d = s.at(0, 8.8, 0); ball(d, 0, 1.1, 0, 1.1, 0xe2504a, { e: 0.35 }); d.c(0, 2.3, 0, 1.1, 0.6, 1.1, 0xe2504a, { e: 0.35 }); d.c(0, 2.8, 0, 0.6, 0.6, 0.6, 0xe2504a, { e: 0.35 }); d.c(0, 3.2, 0, 0.26, 0.4, 0.26, 0xe2504a, { e: 0.35 });
  nameBoard(s, "RFV HEMODIALYSIS", 0, 5.1, w1 + 1, { px: 0.062, bg: "#1b5fa0", accent: "#e2504a", glow: 0.8 });
  for (let i = 0; i < 4; i++) {
    const b = s.at(-3.9 + i * 2.6, 0, w0 + 2.3); s.p(-5 + i * 2.6 + 2.3, 0.4, w0 + 1, 0.12, 3.2, 2.4, 0x1f8f98);
    b.c(0, 0.45, 0, 0.9, 0.3, 1.5, 0x27303c); b.c(0, 0.95, -0.7, 0.9, 1.0, 0.26, 0x27303c, { pitch: -0.25 }); b.c(0, 0.5, 0.95, 0.8, 0.2, 0.5, 0x27303c, { pitch: 0.3 }); for (const u of [-0.52, 0.52]) b.c(u, 0.72, -0.05, 0.16, 0.14, 1.1, 0x39465a); b.col(-0.5, 0, -0.8, 1, 0.75, 1.9);
    b.c(0.92, 0.8, -0.6, 0.5, 1.6, 0.5, 0xeef3f6); b.c(0.92, 1.3, -0.34, 0.36, 0.3, 0.03, 0x59c6ff, { e: 0.9 }); b.c(0.92, 1.75, -0.6, 0.06, 0.6, 0.06, 0xb9c6d2);
  }
  F.counter(s.at(-3, 0, 1.4, 1), 2.4, { accent: 0x3f8fe0 });
  projectTerminal(s.at(4, 0, 1.6, 3), "rfv", { label: "RFV Hemodialysis site" }); totem(s, "rfv", -6.8, w1 + 2, { accent: 0x59c6ff }); F.planter(s.at(5, 0, w1 + 2.2), 3, 1.1, 0x9fd8ff);
}

/* MLGCL Library — campus library with borrowing counter & scanner */
function mlgcl(ctx) {
  const s = lot(ctx, "mlgcl"), { u0, u1, w0, w1, h } = shell(s, 7, 5, 6, { wall: "brick_navy", floor: "floor_wood", ceil: "wood_light", base: "stonework", corner: "stonework", door: 2 });
  for (const u of [-6, -4, 3, 5]) { s.fill(u, 1, w1, u, 4, w1, B.glass); s.p(u - 0.1, 5, w1 + 1, 1.2, 0.25, 0.3, 0xe9e2d2); s.p(u - 0.1, 0.8, w1 + 1, 1.2, 0.2, 0.3, 0xe9e2d2); } s.row("w", -3, 2, 3, u0, 2, B.window, 2); s.row("w", -3, 2, 3, u1, 2, B.window, 2);
  s.door(-1, 0, w1, { color: 0x5d3d27, glass: true }); steps(s, -3, 2, w1 + 1, B.stonework); s.gable(u0, w0, u1 + 1, w1 + 1, h + 1, "roof_dark", { axis: "u", rise: 0.55, run: 0.8 });
  // giant open book over the door
  const b = s.at(0, 5.2, w1 + 1.25); b.c(-0.95, 0.2, 0, 1.9, 1.3, 0.2, 0xfdf6e8, { yaw: 0.28, e: 0.25 }); b.c(0.95, 0.2, 0, 1.9, 1.3, 0.2, 0xfdf6e8, { yaw: -0.28, e: 0.25 }); b.c(0, 0.15, -0.16, 4, 1.5, 0.12, 0xc94f43);
  nameBoard(s, "MLGCL LIBRARY", 0, 3.75, w1 + 1, { px: 0.05, bg: "#0f1c2e", glow: 0.7 });
  for (const u of [-5, -2.6, 2.6, 5]) F.bookcase(s.at(u + 0.1, 0, w0 + 1.3), 2.2, 3.4, u + 9); F.bookcase(s.at(u0 + 1.3, 0, -0.6, 1), 2.6, 3.0, 4);
  F.table(s.at(-3.4, 0, 0.6), 2.4, 1.2); for (const u of [-4.1, -2.7]) { F.chair(s.at(u, 0, 1.6, 2)); } s.c(-3.4, 1.1, 0.6, 0.16, 0.4, 0.16, 0xf0bb3f); s.c(-3.4, 1.36, 0.6, 0.7, 0.18, 0.3, 0x3f7f5f, { e: 0.5 });
  F.counter(s.at(1.8, 0, -0.4), 3.2, { body: 0x6b4630, accent: 0xffb43a }); s.c(1.2, 1.35, -0.3, 0.3, 0.3, 0.4, 0x20303f); s.c(1.2, 1.22, 0.1, 0.24, 0.03, 0.3, 0xff5f6d, { e: 1 }); s.c(2.2, 1.24, -0.4, 0.5, 0.14, 0.4, 0x3b6ea5); s.c(2.2, 1.38, -0.4, 0.46, 0.12, 0.38, 0xf0b543);
  projectTerminal(s.at(4.9, 0, 1.6, 3), "mlgcl", { label: "MLGCL Library system", accent: 0xffb43a }); totem(s, "mlgcl", -7.6, w1 + 2.2, {}); F.bench(s.at(4.6, 0, w1 + 1.8), 2.4);
}

/* Christine's Portfolio — a plum gallery with the site's floating pearls */
function christine(ctx) {
  const s = lot(ctx, "christine"), { u0, u1, w0, w1, h } = shell(s, 6, 5, 6, { wall: "plum", floor: "marble_floor", ceil: "plum", base: "marble", door: 2 });
  glaze(s, "u", w1, 0, 4, [[-5, 3], [2, 3]]); s.door(-1, 0, w1, { color: 0xe9c0cf, glass: true }); steps(s, -2, 1, w1 + 1, B.marble); s.slab(u0 - 0.5, w0 - 0.5, u1 + 1.5, w1 + 1.6, h + 1, 0.35, 0xe9a7bb); s.slab(u0 + 0.4, w0 + 0.4, u1 + 0.6, w1 + 0.6, h + 1.35, 0.3, 0x5b2f4a);
  ball(s, -2.4, h + 3.6, -0.5, 2.0, 0xe79bb4, { e: 0.12 }); ball(s, 2.2, h + 2.8, 1, 1.15, 0xf0bfa0, { e: 0.12 }); ball(s, 3.4, h + 2.4, -2.4, 0.8, 0xc7657f, { e: 0.12 });
  nameBoard(s, "CHRISTINE", 0, 5.4, w1 + 1, { px: 0.078, bg: "#3a1c2f", fg: "#f7d5df", accent: "#e79bb4", glow: 0.8, frame: 0xe79bb4 });
  s.board(ctx.shot("christine"), 0, 3, w0 + 1, 4.4, 2.35, 0, { frame: 0xf0bb3f, glow: 0.7 }); for (const u of [-3.8, 3.8]) { F.pedestal(s.at(u, 0, -1.6), 0xf7e6ec, 0xe79bb4); ball(s, u, 1.6, -1.6, 0.42, 0xe79bb4, { e: 0.2 }); } s.p(-0.9, 0.006, -2.8, 1.8, 0.03, 6.4, 0x9c4a68);
  F.sofa(s.at(-3.6, 0, 1.6, 1), 2.2, 0xc7657f);
  projectTerminal(s.at(3.9, 0, 1.8, 3), "christine", { label: "Christine's Portfolio", color: 0x3a1c2f, accent: 0xe79bb4 }); totem(s, "christine", 6.6, w1 + 2.2, { color: 0x3a1c2f, accent: 0xe79bb4 });
}

/* Yax Dedal — the earlier portfolio, as a midnight studio */
function yaxdedal(ctx) {
  const s = lot(ctx, "yaxdedal"), { u0, u1, w0, w1, h } = shell(s, 6, 5, 7, { wall: "navy", floor: "panel_dark", ceil: "navy", base: "panel_glow", door: 2 });
  s.walls(u0, h, w0, u1, h, w1, B.panel_glow); s.fill(u0, 0, w1, u0, h, w1, B.neon_blue); s.fill(u1, 0, w1, u1, h, w1, B.neon_blue); s.clear(-1, 0, w1, 0, 2, w1); glaze(s, "u", w1, 1, 3, [[-4, 2], [2, 2]]);
  s.door(-1, 0, w1, { color: 0x59c6ff, glass: true, slide: true }); steps(s, -2, 1, w1 + 1, B.panel_dark);
  // B. monogram tower
  const m = s.at(-1.6, 8, 0); for (const [u, v, a, b] of [[0, 0, 0.8, 5], [0.8, 0, 1.9, 0.8], [0.8, 2.1, 1.9, 0.8], [0.8, 4.2, 1.9, 0.8], [2.7, 0.8, 0.8, 1.3], [2.7, 2.9, 0.8, 1.3]]) m.p(u, v, 0, a, b, 1.1, 0x59c6ff, { e: 0.75 }); s.light(0, 10, 2, 10, 0x59c6ff, 3);
  nameBoard(s, "YAX DEDAL", 0, 5.3, w1 + 1, { px: 0.08, bg: "#0b1a2e", fg: "#bfeaff", accent: "#59c6ff", glow: 1, frame: 0x59c6ff });
  s.board(ctx.shot("yaxdedal"), 0, 3.1, w0 + 1, 4.6, 2.3, 0, { frame: 0x59c6ff, glow: 0.9 }); s.p(-3, 0, w0 + 1, 6, 0.3, 2, 0x28374b, { solid: true }); s.p(-3, 0.12, w0 + 3, 6, 0.08, 0.04, 0x59c6ff, { e: 1 });
  F.sofa(s.at(-3.5, 0, 0.9, 1), 2.4, 0x2f5d94); F.plant(s.at(4.2, 0, -1), 1.4, 0x28374b);
  projectTerminal(s.at(3.9, 0, 1.8, 3), "yaxdedal", { label: "Yax Dedal portfolio" }); totem(s, "yaxdedal", 6.6, w1 + 2.2, {});
}

/* Hindang SASHS — senior high with a covered court */
function hsashs(ctx) {
  const s = lot(ctx, "hsashs"), { u0, u1, w0, w1, h } = shell(s, 8, 5, 5, { wall: "white", floor: "tile_check", ceil: "concrete", base: "teal", door: 2 });
  s.walls(u0, 4, w0, u1, 4, w1, B.teal); glaze(s, "u", w1, 1, 3, [[-7, 2], [-4, 2], [3, 2], [6, 1]]); s.row("w", -3, 2, 3, u0, 2, B.window, 2); s.row("w", -3, 2, 3, u1, 2, B.window, 2); s.row("u", -6, 5, 3, w0, 2, B.window, 1);
  s.door(-1, 0, w1, { color: 0x2f9c95 }); steps(s, -4, 3, w1 + 1); s.gable(u0, w0, u1 + 1, w1 + 1, h + 1, "roof_green", { axis: "u", rise: 0.45, run: 0.95 });
  s.p(-2.6, 5.4, w1 + 0.9, 5.2, 2.3, 0.5, 0xffffff, { tile: "teal" }); nameBoard(s, ["HINDANG", "STAND-ALONE SHS"], 0, 6.6, w1 + 1.42, { px: 0.052, bg: "#0f4d49", glow: 0.7 });
  // half-court along the east side
  for (let u = 9; u <= 15; u++) for (let w = -5; w <= 5; w++) s.b(u, -1, w, u === 9 || u === 15 || w === -5 || w === 5 ? B.white : B.plaza_blue); s.fill(11, -1, -5, 13, -1, -2, B.coral);
  for (const u of [9.2, 15.8]) for (const w of [-4.8, 0.5, 5.8]) s.c(u, 3, w, 0.24, 6, 0.24, 0xd7dde3, { solid: true }); for (let i = 0; i < 7; i++) { const a = (i / 6) * Math.PI; s.c(12.5 - Math.cos(a) * 3.6, 6 + Math.sin(a) * 1.5, 0.5, 1.45, 0.2, 11.6, i & 1 ? 0x2f9c95 : 0xe9eef0, { roll: Math.cos(a) * 0.62 }); }
  s.c(12.5, 2.2, -4.7, 0.2, 4.4, 0.2, 0x4b525d); s.c(12.5, 3.9, -4.4, 1.9, 1.2, 0.1, 0xfdf6e8); s.c(12.5, 3.6, -4.32, 0.7, 0.5, 0.04, 0xe85d4a); s.c(12.5, 3.35, -4.0, 0.6, 0.06, 0.6, 0xff8a3c);
  for (const u of [-5.4, -3.2, 3.2]) for (const w of [-2, 0.2]) F.schoolDesk(s.at(u, 0, w, 2)); s.board(ctx.media.regions.chalk, -3.4, 2.4, w0 + 1, 4.2, 1.7, 0, { frame: 0x9a6a42, glow: 0.15 });
  projectTerminal(s.at(5.8, 0, 1.6, 3), "hsashs", { label: "Hindang SASHS portal", accent: 0x6ee7a0 }); totem(s, "hsashs", -8.6, w1 + 1.6, { accent: 0x6ee7a0 }); flagpole(s, 6, w1 + 2.4, 7.5, [0x2f9c95, 0xfdf6e8, 0xffb43a]);
}

/* LMBS — harbour terminal, docks, and the ferry itself */
function lmbs(ctx) {
  const s = lot(ctx, "lmbs", 15); // front (+w) faces the city, back (−w) faces the sea
  s.fill(-12, -1, -8, 11, -1, 8, B.sidewalk);
  s.clear(-10, 0, -8, 9, 9, 6);
  // waiting hall: open on the sea side
  s.fill(-9, -1, -5, 8, -1, 4, B.tile_check);
  for (const u of [-9, -4, 3, 8]) for (const w of [-5, 4]) s.fill(u, 0, w, u, 4, w, B.white);
  s.fill(-9, 0, 4, -4, 4, 4, B.white); s.fill(3, 0, 4, 8, 4, 4, B.white); glaze(s, "u", 4, 1, 3, [[-8, 3], [5, 3]]); s.fill(-9, 0, -4, -9, 4, 3, B.white); glaze(s, "w", -9, 1, 3, [[-3, 5]]);
  s.fill(-9, 5, -5, 8, 5, 4, B.roof_red); s.fill(-8, 5, -4, 7, 5, 3, B.white); for (const u of [-6, -1, 4]) for (const w of [-2, 2]) s.b(u, 5, w, B.lamp);
  for (let i = 0; i < 4; i++) s.slab(-10.4 + i * 1.6, -6.4 + i * 1.1, 10.4 - i * 1.6, 6.4 - i * 1.1, 6 + i * 0.5, 0.5, 0xffffff, { tile: i & 1 ? "white" : "roof_red" });
  s.p(-1.4, 8, -1.2, 2.8, 3.4, 2.4, 0xffffff, { tile: "white" }); s.p(-1.6, 11.4, -1.4, 3.2, 0.4, 2.8, 0xffffff, { tile: "roof_red" }); s.c(0, 10.2, 1.24, 1.8, 0.7, 0.06, 0xffd23e, { e: 0.9 }); s.c(0, 10.2, -1.24, 1.8, 0.7, 0.06, 0xffd23e, { e: 0.9 });
  nameBoard(s, "LEOPARDS MOTORBOAT SERVICE", 0, 4.6, 5.05, { px: 0.062, bg: "#b3202a", accent: "#ffd23e", glow: 0.8, frame: 0xfdf6e8 }); nameBoard(s, "LMBS", 0, 5.4, -5.05, { px: 0.12, bg: "#b3202a", accent: "#ffd23e", glow: 0.9, face: 2, frame: 0xfdf6e8 });
  // ticketing counter, departures board, seats
  const tk = s.at(-7.6, 0, 0, 1); F.counter(tk, 5.4, { body: 0xfdf6e8, accent: 0xd8303a, top: 0xb3202a }); const tr = ctx.media.sign("TICKETING", { bg: "#b3202a", accent: "#ffd23e", px: 3 }); tk.c(0, 3.3, 0.1, 3, 0.6, 0.12, 0x20303f); tk.pic(tr, 0, 3.3, 0.18, 2.6, 2.6 * (tr.h / tr.w), 0, { glow: 0.9 });
  s.c(5.7, 3.4, 3.8, 4.2, 1.9, 0.2, 0x14181f); s.pic(ctx.media.regions.departures, 5.7, 3.4, 3.68, 4, 1.7, 2, { glow: 1 });
  for (const w of [-3, -0.9]) for (let i = 0; i < 5; i++) F.chair(s.at(2.2 + i * 1.1, 0, w, 0), i & 1 ? 0xffd23e : 0xd8303a);
  projectTerminal(s.at(-1.6, 0, -1.4, 0), "lmbs", { label: "LMBS booking terminal", accent: 0xffd23e, color: 0x7c1a20 });
  totem(s, "lmbs", -7, 6.8, { color: 0x7c1a20, accent: 0xffd23e }); const aw = ctx.project("lmbs").award; if (aw) { const r = ctx.media.sign(aw.toUpperCase(), { bg: "#f0bb3f", fg: "#3a2408", px: 3 }); s.c(-7, 3.55, 6.8, 2.3, 0.5, 0.2, 0xb98521); s.pic(r, -7, 3.55, 6.92, 2.1, 2.1 * (r.h / r.w), 0, { glow: 0.6 }); }
  // docks
  const dk = (u0, w0, u1, w1) => { s.fill(u0, -2, w0, u1, -2, w1, B.boardwalk); };
  dk(-2, -26, 1, -8); s.fill(-2, -1, -8, 1, -1, -7, B.boardwalk); dk(-12, -26, 11, -23); for (let w = -26; w <= -9; w += 4) for (const u of [-2.1, 2.1]) s.c(u, -2.6, w + 0.5, 0.42, 4.6, 0.42, 0x6b4630, { tile: "log" }); for (let u = -12; u <= 12; u += 4) s.c(u, -2.6, -26.1, 0.42, 4.6, 0.42, 0x6b4630, { tile: "log" });
  for (const w of [-12, -18]) F.streetLamp(s.at(-1.7, -1, w, 1), { h: 3, arm: false }); for (const u of [-11, 11]) F.streetLamp(s.at(u, -1, -23.4), { h: 3, arm: false });
  F.crate(s.at(-9.4, -1, -24), 1); F.crate(s.at(-8.3, -1, -24.4), 0.8); F.barrel(s.at(-10.4, -1, -24.6)); F.barrel(s.at(9.6, -1, -24.4), 0xd8303a); for (const u of [-3.4, 3.4]) s.c(u, -0.8, -23.4, 0.4, 0.5, 0.4, 0x20242c);
  ctx.ferryDock = { ...s.world(7.2, -3.28, -16), yaw: ((s.rot + 1) * Math.PI) / 2 };
}

export function buildCity(ctx) { for (const f of [lts, ibis, hnvs, idmaker, naturodoc, rfv, mlgcl, christine, yaxdedal, hsashs, lmbs]) f(ctx);
  // street furniture
  const g = new Site(ctx, 0, 16, 0, 0);
  for (let x = 160; x <= 204; x += 11) { F.streetLamp(g.at(x + 0.5, 0, 101.2, 0)); F.streetLamp(g.at(x + 6, 0, 107.9, 2)); F.streetLamp(g.at(x + 0.5, 0, 135.2, 0)); F.streetLamp(g.at(x + 6, 0, 141.9, 2)); }
  const arch = g.at(152, 0, 128, 1), r = ctx.media.sign("PROJECT CITY", { bg: "#1d3557", accent: "#ffb43a", px: 4 });
  const ar = arch.at(0, 0, -4.4); for (const u of [-3.4, 3.4]) { ar.c(u, 2.9, 0, 0.8, 5.8, 0.8, 0xffffff, { tile: "brick_navy", solid: true }); ar.c(u, 6, 0, 1.1, 0.4, 1.1, 0xf0bb3f); }
  ar.c(0, 5.4, 0, 6.4, 1.3, 0.5, 0x20303f); ar.pic(r, 0, 5.4, 0.27, 5.6, 5.6 * (r.h / r.w), 0, { glow: 0.9 }); ar.pic(r, 0, 5.4, -0.27, 5.6, 5.6 * (r.h / r.w), 2, { glow: 0.9 });
}
