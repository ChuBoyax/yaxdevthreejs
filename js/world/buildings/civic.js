/* Academy, Corporate Tower, Achievement Hall, Digital Library, Archive,
   Community Plaza, Communication Tower */
import { B } from "../engine/blocks.js";
import { LOC } from "../world/layout.js";
import { Site } from "../engine/site.js";
import * as F from "./furniture.js";
import { shell, glaze, nameBoard, flagpole } from "./kit.js";
import { dish } from "./landmarks.js";

const site = (ctx, id, y, rot, x = LOC[id].at[0], z = LOC[id].at[1]) => new Site(ctx, x, y, z, rot);

/** textual exhibit panel generated from portfolio data */
function plaque(s, lines, w = 2, opts = {}) {
  const r = s.ctx.media.sign(lines, { bg: opts.bg || "#16324f", fg: opts.fg || "#fdf3da", accent: opts.accent || "#ffb43a", px: 2, pad: 5, align: "center" });
  const h = w * (r.h / r.w); s.c(0, 0, 0, w + 0.14, h + 0.14, 0.1, opts.frame || 0x4a3020); s.pic(r, 0, 0, 0.06, w, h, 0, { glow: 0.55 });
}

export function buildAcademy(ctx) {
  const s = site(ctx, "academy", 16, 2), { data } = ctx, ed = data.education;
  // main block + two wings around a courtyard that opens north
  const wing = (o, hw, hd, h) => shell(o, hw, hd, h, { wall: "cream", floor: "tile_check", ceil: "white", base: "roof_green", door: 0 });
  const main = s.at(0, 0, -7); wing(main, 16, 5, 6); const L = s.at(-11, 0, 3); wing(L, 5, 6, 5); const R = s.at(11, 0, 3); wing(R, 5, 6, 5);
  main.clear(-1, 0, 4, 0, 3, 4); L.clear(4, 0, 0, 4, 2, 1); R.clear(-5, 0, 0, -5, 2, 1);
  main.at(0, 0, 0).door(-1, 0, 4, { color: 0x3f7f5f, height: 4, glass: true });
  main.row("u", -6, 5, 3, 4, 2, B.window, 2); main.row("u", -14, 13, 3, -5, 2, B.window, 2); L.row("w", -4, 3, 3, -5, 2, B.window, 2); R.row("w", -4, 3, 3, 4, 2, B.window, 2); glaze(L, "u", 5, 1, 3, [[-3, 6]]); glaze(R, "u", 5, 1, 3, [[-3, 6]]); for (const w of [-4, 3]) { glaze(L, "w", 4, 1, 2, [[w, 1]]); glaze(R, "w", -5, 1, 2, [[w, 1]]); }
  main.hip(-16, -5, 16, 5, 7, "roof_green", { over: 0.9, run: 0.85 }); L.hip(-5, -6, 5, 6, 6, "roof_green", { over: 0.8, run: 0.9 }); R.hip(-5, -6, 5, 6, 6, "roof_green", { over: 0.8, run: 0.9 });
  // portico with bell gable
  for (const u of [-3.4, -1.7, 1.7, 3.4]) s.c(u, 2.4, 0.6, 0.55, 4.8, 0.55, 0xfaf6ec, { solid: true, tile: "marble" }); s.slab(-4.2, -2.1, 4.2, 1.2, 4.8, 0.5, 0xf4f0e6); s.gable(-4, -2, 4, 1, 5.3, "roof_green", { axis: "w", over: 0.4, rise: 0.42, run: 0.75 });
  nameBoard(s, "ACADEMY", 0, 5.05, 1.22, { px: 0.07, bg: "#1f4d38", glow: 0.7 });
  // courtyard
  for (let u = -5; u < 5; u++) for (let w = -1; w < 14; w++) s.b(u, -1, w, Math.abs(u + 0.5) < 2 ? B.path : B.grass); flagpole(s, 0, 10.5, 10, [0x3b6ea5, 0xfdf6e8, 0xc94f43]); s.c(0, 0.2, 10.5, 2.6, 0.4, 2.6, 0xe9e2d2, { solid: true });
  for (const u of [-3.8, 3.8]) { F.bench(s.at(u, 0, 5, u < 0 ? 1 : 3)); F.planter(s.at(u, 0, 2.2), 1.6, 1.4, 0xffb43a); F.streetLamp(s.at(u, 0, 8), { arm: false, h: 3, color: 0xffe0a0 }); }
  // central hall: graduation display
  main.fill(-2, -1, -3, 1, -1, 3, B.carpet_green); main.c(0, 0.2, -2.6, 5, 0.4, 2.6, 0x7a4a2c, { solid: true, tile: "wood" });
  const g = main.at(0, 0.4, -2.8); g.c(0, 0.9, 0, 0.9, 1.6, 0.5, 0x1d3557); g.c(0, 1.5, 0.26, 0.24, 0.9, 0.04, 0xffb43a); g.c(0, 1.95, 0, 0.4, 0.4, 0.4, 0xd9a878); g.c(0, 2.2, 0, 0.5, 0.14, 0.5, 0x14213a); g.c(0, 2.3, 0, 0.85, 0.06, 0.85, 0x14213a); g.c(0.36, 2.12, 0.3, 0.05, 0.36, 0.05, 0xffb43a); g.c(1.2, 0.5, 0.2, 0.8, 1.0, 0.6, 0x6b4630, { solid: true }); g.c(1.2, 1.1, 0.2, 0.7, 0.16, 0.16, 0xfdf6e8); g.c(1.2, 1.1, 0.2, 0.1, 0.18, 0.18, 0xc94f43);
  const rec = (o, i, cam) => { const e = ed[i]; if (!e) return; const words = e.title.toUpperCase().split(" "), ls = [""]; for (const w of words) { if ((ls[ls.length - 1] + " " + w).length > 18) ls.push(w); else ls[ls.length - 1] = (ls[ls.length - 1] + " " + w).trim(); } plaque(o.at(0, 2.6, 0), [...ls.slice(0, 4), e.date], 2.8, { bg: "#1f4d38" }); o.hot({ id: `edu:${i}`, label: e.sub.split("·")[0].trim() + " record", verb: "Read", u: 0, v: 1.6, w: 1.4, r: 2.8, cam, look: [0, 2.4, 0], data: { type: "education", index: i } }); };
  rec(main.at(-3.4, 0, -3.9), 0, [0, 2.3, 4]); rec(L.at(0, 0, -4.9), 2, [0, 2.3, 4]); rec(R.at(0, 0, -4.9), 1, [0, 2.3, 4]);
  for (const u of [-2.6, 0, 2.6]) for (const w of [-1.4, 1.2]) F.schoolDesk(L.at(u - 0.6, 0, w, 2)); L.board(ctx.media.regions.chalk, -3.0, 2.3, -5, 1.4, 1.1, 0, { frame: 0x9a6a42, glow: 0.15 });
  for (const u of [-2, 1.2]) for (const w of [-1.6, 1.4]) { F.desk(R.at(u + 0.8, 0, w), 1.8); F.monitor(R.at(u + 0.8, 0, w - 0.1), ctx.media.regions.code, { w: 1, h: 0.6, fx: 1 }); F.chair(R.at(u + 0.8, 0, w + 0.95, 2), 0x3f7f5f); }
  F.bookcase(main.at(-10, 0, -3.6), 3, 3, 2); F.bookcase(main.at(10, 0, -3.6), 3, 3, 8); F.table(main.at(-10, 0, 0), 3, 1.3); F.table(main.at(10, 0, 0), 3, 1.3); F.plant(main.at(4.5, 0, 2.6), 1.4); F.plant(main.at(-4.5, 0, 2.6), 1.4);
}

export function buildTower(ctx) {
  const s = site(ctx, "tower", 16, 2), { data } = ctx;
  s.fill(-9, -1, -9, 8, -1, 10, B.sidewalk);
  const { w1 } = shell(s, 8, 8, 6, { wall: "concrete_dark", floor: "marble_floor", ceil: "white", door: 2, doorH: 4 });
  for (const [a, n] of [[-7, 5], [2, 5]]) glaze(s, "u", 7, 0, 4, [[a, n]]); glaze(s, "w", -8, 0, 4, [[-6, 5], [1, 5]]); glaze(s, "w", 7, 0, 4, [[-6, 5], [1, 5]]);
  s.door(-1, 0, w1, { height: 4, color: 0xcfe3f2, glass: true, slide: true });
  // stepped glass shaft
  const tier = (a, b, c, d, v0, v1) => { s.fill(a, v0, b, c, v1, d, B.curtain); for (let v = v0 + 3; v <= v1; v += 4) s.walls(a, v, b, c, v, d, B.white); for (const u of [a, c]) for (const w of [b, d]) s.fill(u, v0, w, u, v1 + 1, w, B.concrete); s.fill(a, v1 + 1, b, c, v1 + 1, d, B.concrete); };
  tier(-8, -8, 7, 7, 7, 16); tier(-7, -7, 5, 6, 18, 26); tier(-5, -6, 3, 4, 28, 34);
  s.fill(-1, 7, 8, 0, 11, 8, B.neon_blue); s.fill(-1, 15, 8, 0, 26, 8, B.neon_blue); s.fill(-1, 27, 7, 0, 34, 7, B.neon_blue); s.fill(-8, 17, -8, 7, 17, 7, B.hedge); s.fill(-7, 18, -7, 5, 18, 6, B.curtain);
  s.c(-1, 38, -1, 0.4, 6, 0.4, 0xd7dde3); s.c(-1, 41, -1, 0.7, 0.7, 0.7, 0xff5f4a, { e: 1 }); s.light(-1, 41, 0.6, 9, 0xff5f4a, 3); dish(s.at(1.6, 36, -3), 0.9); s.p(-4, 36, -5, 3, 1.6, 3, 0x9ba6b3, { tile: "metal" });
  const co = (data.experience[0]?.sub || "").split("·")[0].replace(/company/i, "").trim() || "CAREER";
  nameBoard(s, co, 0, 13.4, 8.05, { px: 0.15, bg: "#0f1c2e", accent: "#59c6ff", glow: 1, frame: 0x59c6ff }); nameBoard(s, "CORPORATE TOWER", 0, 5.6, 8.05, { px: 0.07, bg: "#0f1c2e", glow: 0.8 });
  s.slab(-3.4, 8, 3.4, 10.6, 4.5, 0.3, 0x2b3646); for (const u of [-3.1, 3.1]) s.c(u, 2.2, 10.2, 0.24, 4.5, 0.24, 0xd7dde3, { solid: true });
  // lobby
  F.counter(s.at(0, 0, -2.4), 4.6, { body: 0x28374b, top: 0xe9eef3, accent: 0x59c6ff }); const e0 = data.experience[0];
  s.p(-3.4, 0, -4.6, 6.8, 4.6, 0.3, 0x1d2c42, { solid: true }); if (e0) { plaque(s.at(0, 3.0, -4.2), [e0.title.toUpperCase(), co.toUpperCase(), e0.date.toUpperCase()], 4.6, { bg: "#0f1c2e", accent: "#59c6ff" }); }
  s.hot({ id: "career", label: "Career timeline", verb: "Open", u: 0, v: 1.6, w: -0.9, r: 3, cam: [0, 2.4, 2.6], look: [0, 2.6, -4], data: { type: "experience" } });
  for (const u of [-5.6, 4.6]) for (const w of [-5, -2]) { F.desk(s.at(u, 0, w, u < 0 ? 1 : 3), 2.2); F.monitor(s.at(u + (u < 0 ? -0.1 : 0.1), 0, w, u < 0 ? 1 : 3), ctx.media.regions.code, { w: 1.1, h: 0.66, fx: 1 }); F.gamingChair(s.at(u + (u < 0 ? 1.1 : -1.1), 0, w, u < 0 ? 3 : 1), 0x27303c); }
  F.sofa(s.at(-5.2, 0, 4, 1), 2.6, 0x3a6ea8); F.sofa(s.at(4.4, 0, 4, 3), 2.6, 0x3a6ea8); for (const u of [-6.2, 5.4]) F.plant(s.at(u, 0, 6), 1.7, 0xe9eef3);
  for (const u of [-6, 6]) { F.planter(s.at(u, 0, 9.6), 4, 1.2, 0x59c6ff, 0x9ba6b3); F.streetLamp(s.at(u * 0.62, 0, 11.2), { arm: false, h: 3.2, color: 0xcfe8ff }); }
}

export function buildHall(ctx) {
  const s = site(ctx, "hall", 15, 2), { data } = ctx;
  s.fill(-12, -1, -9, 11, -1, 11, B.marble_floor);
  const { u0, u1, w0, w1 } = shell(s, 10, 8, 8, { wall: "marble", floor: "marble_floor", ceil: "white", door: 4, doorH: 4, foundation: "marble" });
  s.fill(-1, -1, w0 + 1, 0, -1, w1 + 3, B.carpet_red); s.row("w", -6, 5, 3, u0, 2, B.glass, 4); s.row("w", -6, 5, 3, u1, 2, B.glass, 4);
  for (const u of [-9, -6, -3, 3, 6, 9]) { s.c(u, 0.25, w1 + 2.4, 1.2, 0.5, 1.2, 0xe2dacb, { solid: true }); s.c(u, 3.6, w1 + 2.4, 0.84, 6.6, 0.84, 0xffffff, { solid: true, tile: "marble" }); s.c(u, 7.1, w1 + 2.4, 1.25, 0.5, 1.25, 0xf0bb3f); }
  s.slab(u0 - 0.6, w0 - 0.4, u1 + 1.6, w1 + 3.6, 9, 0.7, 0xf4f0e6, { tile: "marble" }); s.gable(u0, w0, u1 + 1, w1 + 3, 9.7, "roof_dark", { axis: "w", over: 0.5, rise: 0.42, run: 1.35 });
  // gilded pediment star
  s.c(0, 11.2, w1 + 3.6, 1.6, 0.6, 0.2, 0xf4bf3e, { e: 0.5 }); s.c(0, 11.2, w1 + 3.6, 0.6, 1.6, 0.2, 0xf4bf3e, { e: 0.5 }); s.c(0, 11.2, w1 + 3.6, 1.1, 1.1, 0.18, 0xffe08a, { e: 0.6 });
  nameBoard(s, "ACHIEVEMENT HALL", 0, 9.35, w1 + 3.62, { px: 0.075, bg: "#5a2a1c", accent: "#f4bf3e", frame: 0xf0bb3f, glow: 0.7 }); s.door(-2, 0, w1, { width: 4, height: 4, color: 0x7a4a2c });
  for (const u of [-6.6, 6.6]) F.streetLamp(s.at(u, 0, w1 + 4.6), { arm: false, h: 3.2 });
  // the verified award takes the centre of the room
  const top = data.achievements[0], d = s.at(0, 0, -3.4); d.c(0, 0.2, 0, 5.4, 0.4, 4.2, 0xf4f0e6, { solid: true, tile: "marble" }); d.c(0, 0.55, 0, 3.8, 0.3, 3, 0xf4f0e6, { solid: true, tile: "marble" }); d.c(0, 1.25, 0, 1.5, 1.1, 1.5, 0x5a2a1c, { solid: true }); d.c(0, 1.84, 0, 1.7, 0.1, 1.7, 0xf0bb3f); F.trophy(d.at(0, 1.88, 0), 1.35);
  ctx.holos.push({ ...d.world(0, 1.9, 0), r: 1.0, h: 5.4, color: 0xffc46b, a: 0.3 }); d.light(0, 4.4, 1, 14, 0xffd08a, 1.6);
  if (top) { plaque(d.at(0, 1.2, 0.8), [top.title.toUpperCase(), `${top.project.name} · ${top.project.year}`], 1.36, { bg: "#3a1810", accent: "#f4bf3e", frame: 0xf0bb3f }); d.hot({ id: "award", label: top.title, verb: "View", u: 0, v: 1.8, w: 3, r: 3, cam: [0, 2.9, 5.6], look: [0, 2.6, 0], data: { type: "award" } }); s.board(ctx.shot(top.project.id), 0, 5.2, w0 + 1, 5, 2.7, 0, { frame: 0xf0bb3f, glow: 0.6 }); }
  // two supporting exhibits, both quoted from the résumé
  const cs = (u, r, title, sub, data_, prop) => { const c = s.at(u, 0, 1.2, r); F.displayCase(c, 1.6, 1.3); prop(c.at(0, 0.98, 0)); plaque(c.at(0, 0.5, 0.66), [title, sub], 1.4, { bg: "#3a1810", accent: "#f4bf3e", frame: 0xf0bb3f }); c.hot({ id: `exhibit:${title}`, label: title.startsWith("BS") ? "BS in Information Technology" : "Student mentor", verb: "View", u: 0, v: 1.4, w: 1.4, r: 2.4, cam: [0, 1.9, 3], look: [0, 1.3, 0], data: data_ }); c.light(0, 2.6, 0.8, 8, 0xffd08a, 0); };
  if (data.experience[1]) cs(-6.6, 1, "STUDENT MENTOR", "PROGRAMMING", { type: "experience", index: 1 }, (c) => { c.c(0, 0.3, 0, 0.7, 0.5, 0.06, 0x2f5d46, { pitch: -0.2 }); c.c(0, 0.3, 0.05, 0.4, 0.04, 0.02, 0xfdf6e8, { pitch: -0.2 }); c.c(-0.35, 0.1, 0.25, 0.4, 0.12, 0.28, 0x3b6ea5); c.c(-0.35, 0.22, 0.25, 0.36, 0.1, 0.26, 0xf0b543); });
  if (data.education[0]) cs(6.6, 3, "BS INFO TECH", data.education[0].date, { type: "education", index: 0 }, (c) => { c.c(0, 0.25, 0, 0.8, 0.12, 0.12, 0xfdf6e8, { yaw: 0.4 }); c.c(0, 0.25, 0, 0.1, 0.16, 0.16, 0xc94f43, { yaw: 0.4 }); c.c(0, 0.62, 0, 0.6, 0.06, 0.6, 0x14213a, { yaw: 0.4 }); c.c(0, 0.52, 0, 0.34, 0.14, 0.34, 0x14213a); });
  for (const u of [-7.6, 7.6]) for (const w of [-5.6, 5]) F.plant(s.at(u, 0, w), 1.7, 0xf0bb3f); for (const u of [-4.6, 4.6]) F.bench(s.at(u, 0, 4.4, 2), 2.4, 0x7a4a2c);
}

export function buildLibrary(ctx) {
  const s = site(ctx, "library", 15, 2), { data } = ctx;
  const { u0, u1, w0, w1, h } = shell(s, 12, 9, 8, { wall: "brick", floor: "floor_wood", ceil: "wood_dark", base: "stonework", corner: "stonework", door: 2, doorH: 4, lamps: false });
  s.fill(-9, -1, w1 + 1, 8, -1, w1 + 3, B.stonework);
  for (const u of [-10, -7, -4, 3, 6, 9]) { s.fill(u, 1, w1, u, 5, w1, B.glass); s.p(u - 0.2, 6, w1 + 1, 1.4, 0.4, 0.3, 0xe9e2d2); s.p(u - 0.2, 0.7, w1 + 1, 1.4, 0.3, 0.3, 0xe9e2d2); } for (const u of [u0, u1]) s.row("w", -7, 6, 3, u, 2, B.glass, 4);
  s.p(-2.4, 0, w1 + 1, 0.7, 6.4, 0.9, 0xffffff, { tile: "stonework", solid: true }); s.p(1.7, 0, w1 + 1, 0.7, 6.4, 0.9, 0xffffff, { tile: "stonework", solid: true }); s.p(-2.8, 6.4, w1 + 1, 5.6, 0.6, 1.2, 0xffffff, { tile: "stonework" }); s.gable(-2.6, w1 + 0.9, 2.6, w1 + 2, 7, "roof_blue", { axis: "w", over: 0.3, rise: 0.4, run: 0.6 });
  s.door(-1, 0, w1, { height: 4, color: 0x5d3d27, glass: true }); s.gable(u0, w0, u1 + 1, w1 + 1, h + 1, "roof_blue", { axis: "u", rise: 0.55, run: 0.85 });
  // reading lantern on the ridge
  s.p(-1.6, 13.2, -1.6, 3.2, 2.4, 3.2, 0xffffff, { tile: "window" }); s.hip(-1.6, -1.6, 1.6, 1.6, 15.6, "roof_blue", { over: 0.4, run: 0.45 });
  nameBoard(s, "DIGITAL LIBRARY", 0, 5.5, w1 + 1.95, { px: 0.056, bg: "#1d3557", glow: 0.8 });
  // book-lined walls and mezzanine
  s.fill(u0 + 1, 0, w0 + 1, u1 - 1, 5, w0 + 1, B.shelf); s.fill(-3, 0, w0 + 1, 2, 5, w0 + 1, B.wood_dark); for (const u of [u0 + 1, u1 - 1]) s.fill(u, 0, w0 + 2, u, 3, -3, B.shelf);
  s.p(u0 + 1, 3.9, w0 + 2, 22, 0.2, 1.4, 0xffffff, { tile: "wood" }); F.railing(s.at(u0 + 1, 4.1, w0 + 3.4), 22, { h: 0.8, color: 0xb98455, post: 0x6b4630 });
  s.pic(ctx.media.sign("READ · BUILD · SHARE", { bg: "#1d3557", accent: "#ffb43a", px: 3 }), 0, 4.62, w0 + 3.56, 5, 0.86, 0, { glow: 0.6 });
  for (const u of [-6, 0, 6]) for (const w of [-3, 3]) { s.c(u, h - 1.1, w, 0.08, 1.8, 0.08, 0x3a2a1c); s.c(u, h - 2.1, w, 1.1, 0.24, 1.1, 0x3f7f5f); s.c(u, h - 2.28, w, 0.7, 0.14, 0.7, 0xffe0a0, { e: 1 }); s.light(u, h - 2.6, w, 13, 0xffc46b, 0.9); }
  s.p(-9, 0.006, -3.6, 18, 0.03, 7.4, 0x35598c);
  // one lectern per article — the real blog posts, floating open
  data.posts.forEach((p, i) => {
    const n = data.posts.length, l = s.at((i - (n - 1) / 2) * 4.6, 0, -2.6); l.c(0, 0.1, 0, 1.3, 0.2, 1.1, 0x4a3020); l.c(0, 0.65, 0, 0.4, 1.1, 0.4, 0x6b4630); l.c(0, 1.28, 0, 1.6, 0.12, 1.1, 0x7a4a2c, { pitch: 0.35 }); l.col(-0.7, 0, -0.5, 1.4, 1.3, 1);
    ctx.books.push({ ...l.world(0, 2.05, 0), yaw: (l.rot * Math.PI) / 2, img: p.image, i }); l.light(0, 2.2, 0.6, 9, 0xffd08a, 0);
    const words = p.title.toUpperCase().split(" "), ls = [""]; for (const w of words) { if ((ls[ls.length - 1] + " " + w).length > 17) ls.push(w); else ls[ls.length - 1] = (ls[ls.length - 1] + " " + w).trim(); }
    const r = ctx.media.sign(ls, { bg: "#0f1c2e", accent: "#ffb43a", px: 2, pad: 4 }), wd = 2.1, ht = Math.min(1.05, wd * (r.h / r.w)); l.pic(r, 0, 3.35, 0, ht * (r.w / r.h), ht, 0, { glow: 0.85 }); l.pic(r, 0, 3.35, -0.02, ht * (r.w / r.h), ht, 2, { glow: 0.85 });
    l.hot({ id: `post:${p.id}`, label: p.title, verb: "Read", u: 0, v: 1.7, w: 0.9, r: 2.3, cam: [0, 2.5, 2.9], look: [0, 2.1, 0], data: { type: "post", id: p.id } });
  });
  // reading tables + freestanding stacks
  for (const u of [-6, 6]) { F.table(s.at(u, 0, 3), 4, 1.5, 0x7a4a2c); for (const k of [-1.2, 1.2]) { F.chair(s.at(u + k, 0, 4.3, 2), 0x35598c); F.chair(s.at(u + k, 0, 1.7), 0x35598c); } s.c(u, 1.06, 3, 0.14, 0.4, 0.14, 0xf0bb3f); s.c(u, 1.32, 3, 0.8, 0.18, 0.34, 0x3f7f5f, { e: 0.55 }); s.c(u - 1.2, 0.95, 3.2, 0.5, 0.08, 0.36, 0xc94f43); }
  F.plant(s.at(-2.6, 0, 6.6), 1.5); F.plant(s.at(2.6, 0, 6.6), 1.5); for (const u of [-6.5, 6.5]) { F.planter(s.at(u, 0, w1 + 2.4), 5, 1.2, 0xffb43a); F.streetLamp(s.at(u * 0.5, 0, w1 + 4.4), { arm: false, h: 3.1 }); }
}

export function buildArchive(ctx) {
  const s = site(ctx, "archive", 15, 1); s.fill(-9, -1, -8, 8, -1, 10, B.stonework);
  const { u0, u1, w0, w1, h } = shell(s, 8, 7, 6, { wall: "stonework", floor: "carpet_red", ceil: "wood_dark", corner: "concrete_dark", base: "concrete_dark", door: 2, doorH: 4 });
  s.row("u", -6, 5, 11, w1, 2, B.glass, 3); s.row("w", -5, 4, 3, u0, 2, B.window_dark, 2); s.row("w", -5, 4, 3, u1, 2, B.window_dark, 2); s.door(-1, 0, w1, { height: 4, color: 0x3a2a1c });
  s.slab(u0 - 0.5, w0 - 0.5, u1 + 1.5, w1 + 1.5, h + 1, 0.5, 0xb0aa9b, { tile: "stonework" }); s.hip(u0 + 1, w0 + 1, u1, w1, h + 1.5, "roof_dark", { over: 0.2, run: 1.1, rise: 0.5, top: 3 });
  for (const u of [-3.2, 3.2]) { s.c(u, 3, w1 + 2.2, 0.9, 6, 0.9, 0xffffff, { tile: "stonework", solid: true }); } s.slab(-4.2, w1 + 1, 4.2, w1 + 3, 6, 0.7, 0xb0aa9b, { tile: "stonework" }); nameBoard(s, "ARCHIVE HALL", 0, 6.35, w1 + 3, { px: 0.07, bg: "#2a2018", accent: "#f0bb3f", glow: 0.7 });
  // document pedestal
  const p = s.at(0, 0, -0.6); p.c(0, 0.15, 0, 2.4, 0.3, 2.4, 0xe2dacb, { solid: true, tile: "marble" }); p.c(0, 0.75, 0, 1.2, 1.0, 1.0, 0x5d3d27, { solid: true }); p.c(0, 1.34, 0.05, 1.7, 0.1, 1.2, 0x7a4a2c, { pitch: 0.4 }); p.pic(ctx.media.regions.resume, 0, 2.35, 0, 1.15, 1.5, 0, { glow: 0.85, spin: 0.35 }); ctx.holos.push({ ...p.world(0, 1.4, 0), r: 0.8, h: 2.6, color: 0xffc46b, a: 0.3 }); p.light(0, 2.4, 1, 12, 0xffd08a, 0);
  s.hot({ id: "resume", label: "The résumé", verb: "Read", u: 0, v: 1.6, w: 1.2, r: 2.7, cam: [0, 2.4, 3.6], look: [0, 2.1, -0.6], data: { type: "resume" } });
  // the vault: owner-only PDF
  const v = s.at(3.4, 0, w0 + 1); v.p(-1.9, 0, 0, 3.8, 3.9, 0.35, 0x6c7580, { solid: true }); v.c(0, 1.9, 0.5, 3, 3, 0.3, 0x9ba6b3); v.c(0, 1.9, 0.68, 2.2, 2.2, 0.16, 0xb9c3ce); v.c(0, 1.9, 0.82, 0.34, 1.5, 0.12, 0xf0bb3f); v.c(0, 1.9, 0.82, 1.5, 0.34, 0.12, 0xf0bb3f); v.c(0, 1.9, 0.9, 0.5, 0.5, 0.14, 0x3b4654); v.c(1.5, 2.2, 0.72, 0.24, 0.5, 0.08, 0xff5f4a, { e: 1 }); v.light(1, 2, 1.4, 8, 0xff8a5c, 0);
  s.hot({ id: "vault", label: "PDF vault (owner only)", verb: "Unlock", u: 3.4, v: 1.6, w: w0 + 2.6, r: 2.2, cam: [3.0, 2, w0 + 5.6], look: [3.4, 1.9, w0 + 1], data: { type: "vault" } });
  for (let i = 0; i < 4; i++) { const c = s.at(-6.2 + i * 1.15, 0, w0 + 1.5); c.p(-0.5, 0, -0.45, 1, 2.6, 0.9, [0x3f7f5f, 0x3b6ea5, 0x8a5a34, 0x7a4f86][i], { solid: true }); for (let k = 0; k < 4; k++) { c.c(0, 0.36 + k * 0.62, 0.46, 0.86, 0.52, 0.04, 0xd8d2c4); c.c(0, 0.4 + k * 0.62, 0.5, 0.3, 0.07, 0.05, 0x59626d); } }
  F.desk(s.at(-5, 0, 2.6, 1), 2.6, { top: 0x5d3d27 }); F.chair(s.at(-6, 0, 2.6, 1), 0x7a2a22); s.c(-5, 1.25, 3.2, 0.12, 0.4, 0.12, 0xf0bb3f); s.c(-5, 1.48, 3.2, 0.34, 0.18, 0.7, 0x3f7f5f, { e: 0.6 }); F.bookcase(s.at(5.8, 0, 2, 3), 3.2, 3.2, 6);
  for (const u of [-5.6, 5.6]) { F.streetLamp(s.at(u, 0, w1 + 2.4), { arm: false, h: 3.2 }); F.planter(s.at(u, 0, w1 + 1.4 - 0), 2.4, 1, 0xc94f43); }
}

export function buildCommunity(ctx) {
  const s = site(ctx, "community", 13, 1);
  for (let u = -15; u < 15; u++) for (let w = -15; w < 15; w++) { const d = Math.hypot(u + 0.5, w + 0.5); if (d < 13.4) s.b(u, -1, w, d > 12.3 ? B.wood_dark : d > 5 && d < 6 ? B.plaza_blue : (Math.floor((Math.atan2(w + 0.5, u + 0.5) + Math.PI) * 4) & 1) ? B.boardwalk : B.wood_light); }
  // message boards: one framed board per side, filled live by the testimonials panel
  const bd = s.at(0, 0, -10.6); bd.c(0, 1.9, 0, 9.4, 3.2, 0.3, 0x6b4630, { tile: "wood", solid: true }); bd.c(0, 1.9, 0.17, 8.8, 2.7, 0.06, 0xd8b98a); for (const u of [-4.8, 4.8]) bd.c(u, 2, 0, 0.36, 4, 0.36, 0x4a3020); for (let i = 0; i < 5; i++) bd.c(0, 3.75 + i * 0.2, 0.5 - i * 0.24, 10.4, 0.16, 0.7, 0xffffff, { tile: "thatch", pitch: 0.35 });
  const notes = [0xffe08a, 0xffb3a0, 0xbfe3ff, 0xc8f0c0, 0xf7d5ff]; for (let i = 0; i < 15; i++) { const u = -3.9 + (i % 5) * 1.95 + ((i * 7) % 3) * 0.12, v = 2.75 - ((i / 5) | 0) * 0.85; bd.c(u, v, 0.23, 1.15, 0.66, 0.04, notes[(i * 3) % 5], { roll: ((i * 13) % 7 - 3) * 0.025 }); for (let k = 0; k < 3; k++) bd.c(u - 0.1 + k * 0.03, v + 0.16 - k * 0.16, 0.26, 0.72 - k * 0.14, 0.05, 0.01, 0x6b5a4a); bd.c(u, v + 0.28, 0.28, 0.09, 0.09, 0.06, 0xd8303a); }
  nameBoard(bd, "COMMUNITY BOARD", 0, 4.85, 0.2, { px: 0.072, bg: "#7a4a2c", glow: 0.6 }); s.hot({ id: "testimonials", label: "Testimonials", verb: "Read", u: 0, v: 1.8, w: -9, r: 3.6, cam: [0, 2.3, -4.6], look: [0, 2.1, -10.6], data: { type: "testimonials" } });
  // feedback desk
  const fb = s.at(8.4, 0, -4.6, 3); F.kiosk(fb, ctx.media.sign(["LEAVE A", "FEEDBACK"], { bg: "#0f2a45", accent: "#ffb43a", px: 3, pad: 6 }), { w: 1.8, h: 1.0, accent: 0xffb43a }); s.hot({ id: "feedback", label: "Feedback terminal", verb: "Write on", u: 7.4, v: 1.5, w: -4.6, r: 2.8, cam: [5.4, 1.8, -4.6], look: [8.4, 1.55, -4.6], data: { type: "feedback" } });
  // stage, bonfire, seats, string lights
  s.p(-9.8, 0, -4, 4.6, 0.5, 7, 0x9a6a42, { tile: "wood", solid: true }); for (const w of [-4.2, 3.2]) s.c(-9.6, 2.4, w, 0.3, 4.8, 0.3, 0x4a3020); s.c(-9.6, 4.7, -0.5, 0.3, 0.3, 7.8, 0x4a3020); for (const w of [-3, 2]) s.c(-9, 1.1, w, 0.8, 1.2, 0.8, 0x20242c, { solid: true }); s.c(-7.4, 1.3, -0.5, 0.06, 1.6, 0.06, 0xd7dde3); s.c(-7.4, 2.12, -0.5, 0.16, 0.2, 0.16, 0x20242c);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; s.c(Math.cos(a) * 1.1, 0.16, Math.sin(a) * 1.1, 0.5, 0.32, 0.5, 0x8b929b, { yaw: a }); } s.c(0, 0.2, 0, 1.3, 0.2, 0.26, 0x6b4630, { yaw: 0.6 }); s.c(0, 0.24, 0, 1.3, 0.2, 0.26, 0x6b4630, { yaw: -0.7 }); ctx.fires.push(s.world(0, 0.4, 0)); s.light(0, 0.9, 0, 14, 0xff9a3c, 3); s.col(-1.2, 0, -1.2, 2.4, 0.6, 2.4);
  for (const [u, w, r] of [[0, 4.2, 2], [-3.8, 1.8, 1], [3.8, 1.8, 3], [0, -4, 0]]) F.bench(s.at(u, 0, w, r), 2.8);
  const poles = [[-9, 8], [0, 12], [9, 8], [11, -1]]; for (const [u, w] of poles) { s.c(u, 2.2, w, 0.16, 4.4, 0.16, 0x4a3020); s.col(u - 0.1, 0, w - 0.1, 0.2, 4.4, 0.2); }
  for (let i = 0; i < 3; i++) { const a = poles[i], b = poles[i + 1]; for (let k = 0; k <= 9; k++) { const t = k / 9, sag = Math.sin(t * Math.PI) * 0.9; s.c(a[0] + (b[0] - a[0]) * t, 4.3 - sag, a[1] + (b[1] - a[1]) * t, 0.18, 0.24, 0.18, [0xffb43a, 0xff8a5c, 0x59c6ff, 0x6ee7a0][k % 4], { e: 1 }); } s.light((a[0] + b[0]) / 2, 3.3, (a[1] + b[1]) / 2, 11, 0xffb85c, 0); }
  // snack stall
  const st = s.at(7.6, 0, 5.4, 3); F.counter(st, 3, { body: 0xc08a55, accent: 0xffb43a }); for (const u of [-1.4, 1.4]) st.c(u, 1.5, -0.3, 0.12, 3, 0.12, 0x6b4630); F.awning(st.at(0, 2.9, -0.5), 3.4, 1.8); for (let i = 0; i < 4; i++) st.c(-1 + i * 0.6, 1.28, 0, 0.26, 0.26, 0.26, [0xffb43a, 0x8fd87a, 0xff8a5c, 0xffe08a][i]); st.light(0, 2.2, 0.4, 10, 0xffc46b, 0.8);
}

export function buildComms(ctx) {
  const s = site(ctx, "comms", 23, 1);
  for (let u = -12; u < 12; u++) for (let w = -12; w < 12; w++) { const d = Math.hypot(u + 0.5, w + 0.5); if (d < 11.2) s.b(u, -1, w, d > 10.2 ? B.stonework : d < 5 ? B.concrete : B.path); }
  // lattice mast
  const mast = s.at(-1.5, 0, -2.5); for (const u of [-1, 1]) for (const w of [-1, 1]) mast.c(u * 1.9, 0.4, w * 1.9, 1.1, 0.8, 1.1, 0xb9bcc0, { solid: true, tile: "concrete" });
  const H = 24; for (let k = 0; k < 12; k++) { const v = k * 2, a = 1.9 - k * 0.125, c = k & 1 ? 0xf4f0e6 : 0xe2504a; for (const u of [-1, 1]) for (const w of [-1, 1]) mast.c(u * a, v + 1, w * a, 0.26, 2.05, 0.26, c, k < 2 ? { solid: true } : {}); mast.c(0, v + 2, a, a * 2, 0.14, 0.14, c); mast.c(0, v + 2, -a, a * 2, 0.14, 0.14, c); mast.c(a, v + 2, 0, 0.14, 0.14, a * 2, c); mast.c(-a, v + 2, 0, 0.14, 0.14, a * 2, c); const L = Math.hypot(a * 2, 2), g = Math.atan2(2, a * 2); mast.c(0, v + 1, a, L, 0.1, 0.1, c, { roll: k & 1 ? g : -g }); mast.c(0, v + 1, -a, L, 0.1, 0.1, c, { roll: k & 1 ? -g : g }); }
  mast.c(0, 16.1, 0, 3.4, 0.2, 3.4, 0x4b525d); mast.c(0, H + 1.6, 0, 0.22, 3.4, 0.22, 0xd7dde3); mast.c(0, H + 3.5, 0, 0.6, 0.6, 0.6, 0xff4a3c, { e: 1 }); mast.light(0, H + 3.2, 0.8, 10, 0xff4a3c, 5); dish(mast.at(1.6, 12, 0, 1), 1); dish(mast.at(-1.4, 16.2, 0, 3), 1.1); dish(mast.at(0, 8, 1.4, 0), 0.8);
  ctx.rings.push({ ...mast.world(0, H + 1.4, 0), r: 2.6, color: 0x59c6ff, pulse: true });
  // operator's cabin with a view to the west
  const c = s.at(4, 0, -5); const { w1 } = shell(c, 4, 3, 4, { wall: "white", floor: "lab_floor", ceil: "concrete", base: "teal", door: 2 }); glaze(c, "u", w1, 1, 2, [[-3, 2], [2, 1]]); glaze(c, "w", -4, 1, 2, [[-2, 4]]); c.door(-1, 0, w1, { color: 0x2f9c95 }); c.slab(-4.5, -3.5, 4.5, 3.8, 5, 0.35, 0xe2504a); nameBoard(c, "COMMS", 0, 3.7, w1 + 1, { px: 0.07, bg: "#0f2a45", glow: 0.8 }); F.desk(c.at(1.6, 0, -1.2), 2.4); F.monitor(c.at(1.2, 0, -1.3), ctx.media.regions.docs, { w: 1, h: 0.6 }); F.serverRack(c.at(-2.2, 0, -1.4)); F.acUnit(c.at(3.2, 5.3, 1));
  // contact terminal + the mailbox
  const k = s.at(1.2, 0, 3.4); F.kiosk(k, ctx.media.sign(["SAY HELLO", "→ OPEN CHANNEL"], { bg: "#0f2a45", accent: "#59c6ff", px: 3, pad: 6 }), { w: 2.1, h: 1.05 }); s.hot({ id: "contact", label: "Contact terminal", verb: "Open", u: 1.2, v: 1.6, w: 4.4, r: 2.8, cam: [1.2, 1.9, 6.6], look: [1.2, 1.7, 3.4], data: { type: "contact" } });
  const mb = s.at(5.4, 0, 4.4); mb.c(0, 0.6, 0, 0.18, 1.2, 0.18, 0x4a3020); mb.c(0, 1.45, 0, 0.7, 0.6, 1.1, 0xe2504a); mb.c(0, 1.82, 0, 0.5, 0.16, 1.1, 0xe2504a); mb.c(0, 1.42, 0.56, 0.5, 0.36, 0.03, 0xf4f0e6); mb.c(0.4, 1.7, 0, 0.06, 0.5, 0.2, 0xffb43a); mb.col(-0.35, 0, -0.55, 0.7, 1.9, 1.1); const ml = ctx.media.sign("MAIL", { bg: "#e2504a", fg: "#fff4d8", px: 2, pad: 2 }); mb.pic(ml, 0, 1.44, 0.585, 0.44, 0.2, 0, { glow: 0.5 }); s.hot({ id: "mailbox", label: "Mailbox", verb: "Write an email at", u: 5.4, v: 1.4, w: 5.4, r: 2.1, cam: [5.4, 1.9, 7.6], look: [5.4, 1.5, 4.4], data: { type: "mail" } });
  // sunset terrace
  F.bench(s.at(-6, 0, -7.4, 2), 3); F.bench(s.at(-8.4, 0, -4, 3), 3); telescope(s.at(-8.2, 0, -7.4, 2)); for (const [u, w] of [[-9.6, 1], [0, -10.2], [8.6, 2]]) F.parolLamp(s.at(u, 0, w)); F.railing(s.at(-4.6, 0, -10.6), 8, {});
}

export function telescope(s) { for (const a of [0.4, 2.5, 4.6]) s.c(Math.cos(a) * 0.28, 0.6, Math.sin(a) * 0.28, 0.07, 1.25, 0.07, 0x4a3020, { roll: Math.cos(a) * 0.4, pitch: -Math.sin(a) * 0.4 }); s.c(0, 1.4, 0.2, 0.3, 0.3, 1.3, 0xf0bb3f, { pitch: -0.25 }); s.c(0, 1.56, 0.85, 0.38, 0.38, 0.2, 0x28374b, { pitch: -0.25 }); s.col(-0.3, 0, -0.3, 0.6, 1.5, 0.6); }
