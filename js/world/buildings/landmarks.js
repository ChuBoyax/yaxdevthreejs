/* Spawn Plaza, Developer's House, Technology Laboratory */
import { B } from "../engine/blocks.js";
import { LOC } from "../world/layout.js";
import { Site } from "../engine/site.js";
import * as F from "./furniture.js";
import { shell, glaze, nameBoard, ball, flagpole } from "./kit.js";

export function buildPlaza(ctx) {
  const [cx, cz] = LOC.plaza.at, s = new Site(ctx, cx, 16, cz, 0), { data } = ctx;
  // inlaid floor: rings, compass spokes and a glowing inner circle
  for (let u = -19; u < 19; u++) for (let w = -19; w < 19; w++) {
    const x = u + 0.5, z = w + 0.5, d = Math.hypot(x, z);
    if (d > 18.4) continue;
    let id = B.plaza;
    if (d > 17.2) id = B.stonework;
    else if (d > 13 && d < 14.2) id = B.plaza_blue;
    else if (d > 6.4 && d < 7.4) id = (Math.round((Math.atan2(z, x) / Math.PI) * 12) & 1) ? B.glowpath : B.plaza_blue;
    else if ((Math.abs(x) < 1 || Math.abs(z) < 1) && d < 17.2) id = B.plaza_sand;
    s.b(u, -1, w, id);
  }
  // tiered fountain
  for (let u = -5; u < 5; u++) for (let w = -5; w < 5; w++) {
    const d = Math.hypot(u + 0.5, w + 0.5);
    if (d < 5.1 && d >= 4) s.b(u, 0, w, B.marble);
    else if (d < 4) s.b(u, -1, w, B.plaza_blue);
  }
  s.c(0, 0.9, 0, 1.6, 1.8, 1.6, 0xf1ebdd, { tile: "marble", solid: true }); s.c(0, 1.9, 0, 3.4, 0.35, 3.4, 0xf1ebdd, { tile: "marble", solid: true }); s.c(0, 1.72, 0, 2.6, 0.2, 2.6, 0xd9cfba);
  s.c(0, 2.3, 0, 0.5, 0.5, 0.5, 0x59c6ff, { e: 0.9 });
  ctx.pools.push({ x: cx, y: 16.62, z: cz, w: 7.6, d: 7.6, round: 4.1 }, { x: cx, y: 18.12, z: cz, w: 3.1, d: 3.1 });
  ctx.sprays.push({ x: cx, y: 18.5, z: cz, r: 1.5, up: 1.7, n: 60 }, { x: cx, y: 18.1, z: cz, r: 3.1, up: 0.8, n: 50 });
  s.light(0, 2.4, 2.4, 9, 0x59c6ff, 2.2); s.light(0, 2.4, -2.4, 9, 0x59c6ff, 0);

  // the YaxDev monument — voxelised from the real logo
  const m0 = s.at(0, 0, -12.5), m = m0.at(0, 1.6, 0); m0.c(0, 0.8, 0, 14.6, 1.6, 5.6, 0xffffff, { tile: "stonework", solid: true });
  m.c(0, 0.5, 0, 13.4, 1, 4.6, 0xffffff, { tile: "stonework", solid: true }); m.c(0, 1.25, 0, 12.2, 0.5, 3.4, 0xffffff, { tile: "marble", solid: true });
  m.c(0, 0.86, 2.31, 12.8, 0.12, 0.04, 0x59c6ff, { e: 1 });
  const L = ctx.logoCells, k = 11 / L.w, top = 1.75 + L.h * k;
  // a stepped navy slab carries the mark so it reads from every side
  m.c(0, 1.5 + (top - 1.2) / 2, 0, 12, top - 1.2, 0.7, 0x1b3a5f); m.c(0, 1.5 + (top - 1.8) / 2, 0, 12.8, top - 1.8, 0.7, 0x1b3a5f);
  m.c(0, top + 0.42, 0, 11.2, 0.24, 0.8, 0x59c6ff, { e: 0.9 }); for (const u of [-6.5, 6.5]) m.c(u, 4.6, 0, 0.2, 5.4, 0.8, 0x59c6ff, { e: 0.9 });
  for (const [x, y, run, side] of L.runs) for (const f of [1, -1]) m.c(f * (x + run / 2 - L.w / 2) * k, 1.5 + (L.h - y - 0.5) * k + 0.3, f * 0.42, run * k, k, side ? 0.36 : 0.24, side ? 0xffb43a : 0xfdf6e8, { e: side ? 0.6 : 0.35 });
  m.col(-6.4, 1.5, -0.6, 12.8, 8, 1.2);
  nameBoard(m, "YAXDEV", 0, 0.52, 2.3, { px: 0.09, accent: null, bg: "#1d3557", frame: 0xf0bb3f, glow: 0.7 });
  for (const u of [-7.4, 7.4]) m.light(u, 0.6, 2.4, 10, 0xffc46b, 1.2);

  // planters, lamps, benches on a clean radial plan
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8, u = Math.cos(a) * 11, w = Math.sin(a) * 11;
    if (w < -9.5) continue;
    F.parolLamp(s.at(u, 0, w));
    const q = s.at(Math.cos(a) * 15.6, 0, Math.sin(a) * 15.6, Math.abs(Math.cos(a)) > 0.7 ? 1 : 0);
    F.planter(q, 3.4, 1.3, [0xf0648c, 0xffb43a, 0xff8a5c, 0xc77dff][i % 4]);
  }
  for (const [u, w, r] of [[-8.6, 5.4, 1], [8.6, 5.4, 3], [-8.6, -4.6, 1], [8.6, -4.6, 3]]) F.bench(s.at(u, 0, w, r));

  // welcome board + island map table beside the spawn point
  const wb = s.at(6.2, 0, 11.4, 3);
  const wr = ctx.media.sign(["WELCOME TO", "YAXDEV WORLD"], { bg: "#0f2a45", fg: "#fdf3da", accent: "#ffb43a", px: 4, pad: 6 });
  F.signPost(wb.at(0, 0, 0, 3), wr, 3.6, 1.35, { y: 1.75 });
  s.hot({ id: "welcome", label: `Meet ${data.name.split(" ")[0]}`, verb: "Read", u: 6.2, v: 1.6, w: 12.4, r: 3, cam: [6.2, 1.9, 15.4], look: [6.2, 1.7, 11.4], data: { type: "welcome" } });
  const mt = s.at(-6.2, 0, 11.4);
  mt.c(0, 0.5, 0, 3, 1, 2, 0xd0a57a, { tile: "wood", solid: true }); mt.c(0, 1.06, 0, 3.3, 0.12, 2.3, 0x8a5a38);
  ctx.mapTable = { ...mt.world(0, 1.14, 0), w: 2.9, d: 1.95 };
  mt.light(0, 2, 0, 9, 0x59c6ff, 0);
  s.hot({ id: "worldmap", label: "Island map", verb: "Open", u: -6.2, v: 1.2, w: 12.2, r: 2.8, cam: [-6.2, 4.4, 13.6], look: [-6.2, 1, 11.2], data: { type: "map" } });

  // finger-posts at each exit
  const posts = [
    [-15, 4.6, [["← DEVELOPER'S HOUSE", -Math.PI / 2]]], [4.6, -15.6, [["↑ TECH LAB", 0]]],
    [15, 4.6, [["PROJECT CITY →", 0]]], [10.4, 13.6, [["ACADEMY · TOWER →", 0], ["LIBRARY · HALL ↑", 0], ["← ARCHIVE", 0]]],
  ];
  for (const [u, w, arms] of posts) {
    const p = s.at(u, 0, w); p.c(0, 1.7, 0, 0.18, 3.4, 0.18, 0x6b4630); p.c(0, 3.48, 0, 0.32, 0.16, 0.32, 0xffb43a); p.col(-0.12, 0, -0.12, 0.24, 3.4, 0.24);
    arms.forEach(([t], i) => { const r = ctx.media.sign(t, { bg: "#7a4a2c", fg: "#fff4d8", px: 3, pad: 3 }); const wd = (r.w / 3) * 0.032, hd = (r.h / 3) * 0.032; p.c(0, 2.9 - i * 0.52, 0, wd + 0.1, hd + 0.08, 0.24, 0x5a3520); p.pic(r, 0, 2.9 - i * 0.52, 0.13, wd, hd, 0, { glow: 0.2 }); p.pic(r, 0, 2.9 - i * 0.52, -0.13, wd, hd, 2, { glow: 0.2 }); });
  }
  flagpole(s, -13.6, -9.4, 9, [0x1d3557, 0x59c6ff, 0xfdf6e8]); flagpole(s, 13.6, -9.4, 9, [0xffb43a, 0xfdf6e8, 0x1d3557]);
}

export function buildHouse(ctx) {
  const [cx, cz] = LOC.house.at, s = new Site(ctx, cx, 16, cz, 1);
  const { u0, u1, w0, w1, h } = shell(s, 9, 7, 5, { wall: "white", floor: "floor_wood", ceil: "wood_light", base: "stonework", door: 2, lamps: false });
  // timber feature wall, big glazing on the garden side
  s.fill(u0, 0, w1, -3, h, w1, B.wood); glaze(s, "u", w1, 1, 3, [[-8, 4], [3, 5]]);
  s.fill(2, 0, w1, 2, h, w1, B.wood_dark); glaze(s, "w", u1, 1, 3, [[-4, 3], [1, 3]]);
  s.fill(-2, 3, w1, 1, h, w1, B.wood_dark);
  s.door(-1, 0, w1, { color: 0x8a5a34, glass: true });
  // upper volume cantilevered over the porch
  s.clear(u0, 6, w0, u1, 11, w1 + 2);
  s.fill(u0, 6, w0, 0, 6, w1 + 2, B.concrete); s.walls(u0, 7, w0, 0, 9, w1 + 1, B.brick_navy); s.fill(u0, 10, w0, 0, 10, w1 + 1, B.concrete);
  for (const [a, b] of [[-8, -6], [-4, -2]]) s.fill(a, 7, w1 + 1, b, 8, w1 + 1, B.window_dark);
  s.row("w", -5, 4, 3, u0, 8, B.window_dark); s.row("w", -5, 4, 3, 0, 8, B.window_dark);
  s.slab(u0 - 0.6, w0 - 0.6, 1.6, w1 + 2.8, 11, 0.35, 0x2b3646); s.slab(u0 - 0.6, w0 - 0.6, 1.6, w1 + 2.8, 11.35, 0.12, 0xf0e6d2);
  // roof terrace with pergola
  s.fill(1, 5, w0, u1, 5, w1, B.boardwalk);
  F.railing(s.at(1.2, 6, w1 + 0.8), 7.6, { color: 0xd8a56c, post: 0x4a3020 }); F.railing(s.at(u1 + 0.8, 6, w1 + 0.8, 1), 13.4, { color: 0xd8a56c, post: 0x4a3020 });
  for (const u of [2.5, 7.5]) for (const w of [-5.5, -0.5]) s.c(u, 7.3, w, 0.2, 2.6, 0.2, 0x7a4a2c);
  for (let i = 0; i < 7; i++) s.c(5, 8.7, -5.7 + i * 0.9, 6.2, 0.16, 0.22, 0xb98455);
  F.sofa(s.at(5, 6, -4.4), 2.6, 0xe58469); F.plant(s.at(2.2, 6, 4.6), 1.5); F.plant(s.at(7.8, 6, 4.8), 1.3, 0x3f76b5); F.waterTank(s.at(-7, 11.4, -4));
  s.light(5, 8.3, -3, 11, 0xffc46b, 1.1);
  // porch
  for (const u of [-8.5, 1.4]) s.c(u, 3, w1 + 2.6, 0.32, 6, 0.32, 0x2b3646, { solid: true });
  s.fill(-9, -1, w1 + 1, 1, -1, w1 + 3, B.boardwalk); F.bench(s.at(-6, 0, w1 + 1.7, 0), 2.6); F.plant(s.at(-3, 0, w1 + 1.7), 1.2); s.light(-1, 5.2, w1 + 2, 12, 0xffc46b, 1.2);
  nameBoard(s, "BOYET'S HOUSE", -5.4, 4.65, w1 + 1, { px: 0.055, bg: "#4a3020", accent: "#ffb43a" });

  // ---- interior: the real workspace, in voxels ----
  const wk = s.at(-2.5, 0, w0 + 1.75);
  F.desk(wk, 5, { top: 0xe6e1d8, leg: 0x20242c, depth: 1.3 });
  const code = ctx.media.regions.code, doc = ctx.media.regions.docs;
  F.monitor(wk.at(0, 0, -0.25), code, { w: 1.9, h: 1.0, fx: 1 });
  F.monitor(wk.at(-1.72, 0, -0.05), code, { w: 1.1, h: 1.15, fx: 1, yaw: 0.42 }); F.monitor(wk.at(1.72, 0, -0.05), doc, { w: 1.1, h: 1.15, yaw: -0.42 });
  F.keyboard(wk.at(0, 0, 0.3)); wk.c(0, 1.075, 0.32, 2.2, 0.015, 0.6, 0x14181f);
  wk.c(2.2, 1.2, 0.3, 0.34, 0.24, 0.3, 0x2f5fd0); wk.c(-2.2, 1.18, 0.35, 0.5, 0.22, 0.34, 0xe9b52f); // soldering station from the photos
  F.gamingChair(wk.at(0, 0, 1.5, 2));
  wk.c(3.1, 0.75, 0, 0.7, 1.5, 1.2, 0x12161d, { solid: true }); wk.c(3.1, 0.8, 0.61, 0.5, 1.1, 0.02, 0x2f8fff, { e: 1 }); // PC tower
  // blinds + blue bias light
  for (let i = 0; i < 9; i++) wk.c(0, 2.35 + i * 0.28, -0.68, 7, 0.17, 0.07, i & 1 ? 0x20242c : 0xdfe6ee, { e: i & 1 ? 0 : 0.25 });
  wk.c(0, 0.98, -0.66, 5.4, 0.08, 0.06, 0x2f6bff, { e: 1 }); wk.light(-1.4, 1.4, 0.2, 12, 0x2f6bff, 0); wk.light(1.6, 1.4, 0.2, 12, 0x2f6bff, 0);
  ctx.houseLight = { ...wk.world(0, 2.6, 1.2) };
  s.hot({ id: "about", label: "Boyet's computer", verb: "Use", u: -2.5, v: 1.6, w: w0 + 3.1, r: 2.8, cam: [-2.5, 1.95, w0 + 4.0], look: [-2.5, 1.75, w0 + 1.4], data: { type: "about" } });
  // living side
  F.sofa(s.at(5.6, 0, 3.6, 2), 2.8); F.table(s.at(5.6, 0, 1.6), 1.7, 0.9, 0x7a4a2c, 0.5); s.p(3.4, 0.005, -0.4, 4.4, 0.03, 5, 0x35598c);
  F.plant(s.at(7.2, 0, -5.4), 1.7); F.plant(s.at(-0.2, 0, -5.4), 1.2, 0x3f76b5);
  // framed photographs from the portfolio
  const ph = ["programmer", "highangle", "itopa"];
  ph.forEach((k, i) => s.board(ctx.photo(k), 2.4 + i * 2.1, 2.7, w0 + 1.0, 1.7, 1.13, 0, { glow: 0.35 }));
  s.board(ctx.photo("dedalb"), u1 - 0.0, 2.6, -5.2, 1.3, 1.3, 3, { frame: 0xf0bb3f, glow: 0.35 });
  s.hot({ id: "photos", label: "Workspace photographs", verb: "Look at", u: 4.6, v: 2.4, w: w0 + 2, r: 2.4, cam: [4.5, 2.6, w0 + 6.4], look: [4.5, 2.6, w0 + 1], data: { type: "gallery" } });
  // lo-fi radio — plays the tracks that already live in /music
  const rd = s.at(7.3, 0, -1.6, 3); F.table(rd, 1.4, 0.7, 0x7a4a2c, 0.8); rd.c(0, 1.08, 0, 0.95, 0.52, 0.34, 0x9c3d33); rd.c(-0.26, 1.08, 0.18, 0.3, 0.3, 0.02, 0x20242c); rd.c(0.26, 1.08, 0.18, 0.3, 0.3, 0.02, 0x20242c); rd.c(0, 1.24, 0.18, 0.2, 0.08, 0.02, 0xffb43a, { e: 1 }); rd.c(0, 1.42, 0, 0.7, 0.05, 0.05, 0xd7dde3);
  s.hot({ id: "radio", label: "Lo-fi radio", verb: "Play", u: 6.6, v: 1.1, w: -1.6, r: 2.2, data: { type: "radio" }, quiet: true });
  // light switch by the door
  s.c(2.6, 1.5, w1 - 0.06, 0.2, 0.3, 0.08, 0xf4f0e6); s.c(2.6, 1.55, w1 - 0.12, 0.08, 0.12, 0.06, 0x2f8fff, { e: 0.7 });
  s.hot({ id: "switch", label: "Bias lighting", verb: "Toggle", u: 2.6, v: 1.5, w: w1 - 0.6, r: 1.7, data: { type: "switch" }, quiet: true });
  // bookcases; the last one hides something
  F.bookcase(s.at(u0 + 1.4, 0, 3.4, 1), 2.6, 3.2, 3);
  s.clear(u0, 0, -2, u0, 2, -1);
  ctx.secretDoor = { ...s.world(u0 + 1.3, 0, -1), yaw: (s.rot * Math.PI) / 2, seed: 5 };
  s.hot({ id: "secretdoor", label: "A slightly loose bookcase", verb: "Pull", u: u0 + 2, v: 1.4, w: -1, r: 1.9, data: { type: "secretdoor" }, quiet: true });
  // secret developer room
  s.fill(u0 - 6, -1, -5, u0 - 1, 4, 3, B.brick_navy); s.clear(u0 - 5, 0, -4, u0 - 1, 3, 2); s.clear(u0 - 1, 0, -2, u0 - 1, 2, -1);
  s.fill(u0 - 1, 0, -4, u0 - 1, 3, -3, B.brick_navy); s.fill(u0 - 1, 0, 0, u0 - 1, 3, 2, B.brick_navy); s.fill(u0 - 1, 3, -4, u0 - 1, 3, 2, B.brick_navy);
  s.fill(u0 - 5, -1, -4, u0 - 1, -1, 2, B.carpet_blue); s.fill(u0 - 6, 5, -5, u0 - 1, 5, 3, B.hedge); for (const [u, w] of [[-4, -3], [-2, -3], [-4, 1], [-2, 1]]) s.b(u0 + u, 4, w, B.lamp); s.light(u0 - 3, 2.6, -1, 14, 0xffc46b, 0); s.light(u0 - 4.2, 1.6, -1, 13, 0xffc46b, 0);
  const sr = s.at(u0 - 4.6, 0, -1, 1), hr = ctx.media.sign("HELLO, WORLD;", { bg: "#0b1220", fg: "#ffb43a", px: 3 });
  sr.pic(hr, 0, 2.4, 0.12 - 0.5, 3.2, 3.2 * (hr.h / hr.w), 0, { glow: 1 }); F.desk(sr.at(0, 0, 0.2), 2.6, { top: 0x5d3d27 }); F.monitor(sr.at(0, 0, 0.1), code, { w: 1.3, h: 0.8, fx: 1 }); F.gamingChair(sr.at(0, 0, 1.5, 2), 0x7c2626, 0xffb43a);
  F.serverRack(s.at(u0 - 4.4, 0, 2.2 - 0.2, 2)); arcade(s.at(u0 - 2, 0, 2.2, 2), ctx);
  ctx.badges.push(s.world(u0 - 4, 1.2, -3.2));
  s.hot({ id: "puzzle", label: "Debug arcade", verb: "Play", u: u0 - 2, v: 1.4, w: 1.0, r: 2, cam: [u0 - 2, 1.7, -0.9], look: [u0 - 2, 1.55, 2], data: { type: "puzzle" } });
  // garden
  F.planter(s.at(6, 0, w1 + 2), 5, 1.2, 0xffb43a); F.streetLamp(s.at(4, 0, w1 + 6.5, 1), { arm: false, h: 3 }); F.streetLamp(s.at(-4.5, 0, w1 + 6.5), { arm: false, h: 3 });
  const mb = s.at(3.2, 0, w1 + 8.4); mb.c(0, 0.6, 0, 0.14, 1.2, 0.14, 0x4a3020); mb.c(0, 1.35, 0, 0.5, 0.42, 0.8, 0x2f6fb5); mb.c(0.3, 1.5, 0.2, 0.06, 0.32, 0.2, 0xe85d4a);
}

function arcade(s, ctx) {
  s.p(-0.55, 0, -0.5, 1.1, 1.0, 0.95, 0xa33038, { solid: true }); s.p(-0.55, 1.0, -0.5, 1.1, 1.15, 0.55, 0xa33038, { solid: true });
  s.c(0, 1.05, 0.2, 1.0, 0.1, 0.5, 0x20242c); s.c(-0.25, 1.18, 0.2, 0.06, 0.2, 0.06, 0xd7dde3); s.c(-0.25, 1.3, 0.2, 0.12, 0.12, 0.12, 0xffb43a); for (const u of [0.1, 0.28]) s.c(u, 1.12, 0.2, 0.1, 0.05, 0.1, 0x59c6ff, { e: 1 });
  s.pic(ctx.media.regions.arcade, 0, 1.6, 0.06, 0.86, 0.66, 0, { glow: 1 });
  const r = ctx.media.sign("DEBUG", { bg: "#ffb43a", fg: "#3a1a10", px: 3, pad: 3 }); s.c(0, 2.05, 0.05, 1.1, 0.3, 0.3, 0x20242c); s.pic(r, 0, 2.05, 0.21, 0.9, 0.27, 0, { glow: 1 });
  s.light(0, 1.6, 0.8, 7, 0xffb43a, 0);
}

export function buildLab(ctx) {
  const [cx, cz] = LOC.lab.at, s = new Site(ctx, cx, 19, cz, 0), { data } = ctx, R = 13;
  // octagonal hall
  const inside = (u, w, r) => Math.max(Math.abs(u + 0.5), Math.abs(w + 0.5)) < r && Math.abs(u + 0.5) + Math.abs(w + 0.5) < r * 1.42;
  for (let u = -R - 1; u <= R; u++) for (let w = -R - 1; w <= R; w++) {
    if (!inside(u, w, R)) continue;
    s.clear(u, 0, w, u, 14, w);
    s.b(u, -1, w, B.lab_floor);
    if (inside(u, w, R - 1)) {
      const d = Math.hypot(u + 0.5, w + 0.5);
      if (d > 5 && d < 6.1) s.b(u, -1, w, B.glowpath);
      if (d > 9.8 && d < 10.9) s.b(u, -1, w, B.panel_dark);
      s.b(u, 8, w, d < 7 ? 0 : B.panel);
      continue;
    }
    for (let v = 0; v <= 8; v++) s.b(u, v, w, v === 0 ? B.panel_dark : v === 7 ? B.panel_glow : v === 8 ? B.panel_dark : v >= 2 && v <= 5 && (u + w * 3 + 90) % 4 !== 0 ? B.glass : B.panel);
  }
  // stepped glass dome + spire
  for (let k = 0; k < 5; k++) { const r = 7.6 - k * 1.45, v = 9 + k; for (let u = -8; u < 8; u++) for (let w = -8; w < 8; w++) { const d = Math.hypot(u + 0.5, w + 0.5); if (d < r && d >= r - 1.6) s.b(u, v, w, (Math.abs(u + 0.5) < 1 || Math.abs(w + 0.5) < 1) ? B.panel : B.glass); } }
  s.fill(-1, 14, -1, 0, 14, 0, B.panel_dark); s.c(0, 17, 0, 0.5, 5, 0.5, 0xc6cfda); s.c(0, 19.6, 0, 1.0, 0.8, 1.0, 0x59c6ff, { e: 1 }); s.light(0, 19.6, 0.8, 12, 0x59c6ff, 4);
  ctx.rings.push({ ...s.world(0, 16.6, 0), r: 3.2, color: 0x59c6ff }, { ...s.world(0, 18.0, 0), r: 2.1, color: 0xffb43a });
  // entrance portal
  s.clear(-2, 0, R - 2, 1, 3, R); s.fill(-3, 0, R - 1, -3, 5, R + 1, B.panel_dark); s.fill(2, 0, R - 1, 2, 5, R + 1, B.panel_dark); s.fill(-3, 5, R - 1, 2, 5, R + 1, B.panel_dark); s.fill(-2, 4, R - 1, 1, 4, R - 1, B.panel);
  s.fill(-2, -1, R - 2, 1, -1, R + 3, B.lab_floor); s.door(-2, 0, R - 1, { width: 4, height: 4, color: 0xcfe3f2, glass: true, slide: true });
  nameBoard(s, "TECHNOLOGY LAB", 0, 5.5, R + 2, { px: 0.075, bg: "#0f1c2e", accent: "#59c6ff", glow: 0.9, frame: 0x59c6ff });
  for (const u of [-3.5, 3]) s.c(u + 0.25, 2.6, R + 2.05, 0.16, 5, 0.06, 0x59c6ff, { e: 1 }); s.light(0, 3, R + 3, 11, 0x59c6ff, 0);
  s.b(-6, 8, 3, B.lamp); s.b(5, 8, 3, B.lamp); s.b(-6, 8, -4, B.lamp); s.b(5, 8, -4, B.lamp); s.light(0, 6.5, 0, 14, 0xbfe6ff, 0);
  // central holo-core
  s.c(0, 0.25, 0, 4.2, 0.5, 4.2, 0xb8c2ce, { solid: true }); s.c(0, 0.6, 0, 3.2, 0.24, 3.2, 0x28374b, { solid: true }); s.c(0, 0.75, 0, 2.4, 0.06, 2.4, 0x59c6ff, { e: 1 });
  ctx.holos.push({ ...s.world(0, 0.8, 0), r: 1.25, h: 4.6, color: 0x59c6ff }); ctx.core = s.world(0, 3, 0);
  s.hot({ id: "skills", label: "Full skill matrix", verb: "Open", u: 0, v: 1.6, w: 2.6, r: 2.6, cam: [0, 2.6, 7.2], look: [0, 2.6, 0], data: { type: "skills" } });
  // one pedestal per technology, straight from the portfolio's own list
  const list = data.skills, n = list.length, gap = 0.62;
  list.forEach((t, i) => {
    const a = Math.PI / 2 + gap / 2 + ((i + 0.5) / n) * (Math.PI * 2 - gap), u = Math.cos(a) * 9.1, w = Math.sin(a) * 9.1;
    const p = s.at(u, 0, w); F.pedestal(p, 0xf1ede2, 0x59c6ff, Math.atan2(-u, -w)); const g = ctx.logo(t);
    p.pic(g, 0, 2.05, 0, 1.25, 1.25, 0, { glow: 0.95, spin: 0.7 }); ctx.holos.push({ ...p.world(0, 1.02, 0), r: 0.42, h: 1.9, color: 0x59c6ff, a: 0.28 });
    const tag = ctx.media.sign(t.name, { bg: "#0f1c2e", fg: "#cfefff", px: 2, pad: 3 }), yaw = Math.atan2(-u, -w), tw = Math.min(1.1, (tag.w / 2) * 0.02);
    p.pic(tag, Math.sin(yaw) * 0.5, 0.66, Math.cos(yaw) * 0.5, Math.min(0.88, tw), Math.min(0.88, tw) * (tag.h / tag.w), 0, { glow: 0.9, yaw });
    const k = 4.6 / 9.1;
    p.hot({ id: `tech:${t.name}`, label: t.name, verb: "Inspect", u: Math.sin(yaw) * 0.9, v: 1.5, w: Math.cos(yaw) * 0.9, r: 2.1, cam: [-u * (1 - k), 2.1, -w * (1 - k)], look: [0, 1.7, 0], data: { type: "tech", name: t.name } });
  });
  // side benches & racks between the window bays
  for (const [u, w, r] of [[-11, -3, 1], [-11, 2, 1], [11, -3, 3], [11, 2, 3]]) F.serverRack(s.at(u + 0.2, 0, w, r));
  // rooftop + grounds
  dish(s.at(-9, 9, -7), 1.4); for (const w of [-4, -1, 2]) s.c(9.5, 9.5, w, 2.6, 0.1, 1.7, 0x1f3f78, { roll: 0.42, e: 0.04 });
  for (const u of [-6.5, 6.5]) { F.streetLamp(s.at(u, 0, R + 3.5), { arm: false, h: 3.2, color: 0x9fe0ff }); F.planter(s.at(u * 1.5, 0, R + 1.6), 4, 1.1, 0x59c6ff, 0xc6cfda); }
}

export function dish(s, k = 1) {
  s.c(0, 0.6 * k, 0, 0.3 * k, 1.2 * k, 0.3 * k, 0x9ba6b3);
  for (let i = 0; i < 4; i++) { const r = (0.7 + i * 0.5) * k; s.c(0, (1.5 + i * 0.16) * k, (0.12 + i * 0.12) * k, r * 1.5, r, 0.16 * k, 0xe9eef3, { pitch: -0.6 }); }
  s.c(0, 2.35 * k, 1.0 * k, 0.12 * k, 0.12 * k, 1.1 * k, 0x5c6673, { pitch: -0.6 }); s.c(0, 2.7 * k, 1.5 * k, 0.24 * k, 0.24 * k, 0.24 * k, 0xe85d4a, { e: 0.8 });
}
export { ball };
