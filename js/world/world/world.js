/* WorldManager — generates the island in small steps (so the loading screen
   stays alive), bakes light, meshes chunks and owns every world subsystem. */
import * as THREE from "../../vendor/three.module.min.js";
import { Grid, W, D } from "../engine/grid.js";
import { buildTileTexture, TILE, TILE_AVG } from "../engine/tiles.js";
import { BLOCKS } from "../engine/blocks.js";
import { U, buildNoiseTexture, voxelMaterial } from "../engine/materials.js";
import { meshChunk, CHUNK } from "../engine/mesher.js";
import { Batch } from "../engine/batch.js";
import { Colliders } from "../engine/site.js";
import { MediaAtlas } from "../engine/media.js";
import { generateTerrain } from "./terrain.js";
import { Environment } from "./environment.js";
import { Water } from "./water.js";
import { Vegetation } from "./vegetation.js";
import { Life } from "./life.js";
import { buildPlaza, buildHouse, buildLab } from "../buildings/landmarks.js";
import { buildCity } from "../buildings/city.js";
import { buildAcademy, buildTower, buildHall, buildLibrary, buildArchive, buildCommunity, buildComms } from "../buildings/civic.js";
import { buildNature } from "../buildings/nature.js";
import { voxelizeLogo } from "../core/assets.js";
import { fbm, rng } from "../engine/noise.js";

const breathe = () => new Promise((r) => setTimeout(r, 0));

export class World {
  constructor(scene, renderer, data, images) { Object.assign(this, { scene, renderer, data, images }); this.chunks = []; this.details = []; }

  async build(progress) {
    const { scene } = this;
    U.uTiles.value = buildTileTexture(); U.uNoise.value = buildNoiseTexture();
    this.grid = new Grid(); this.colliders = new Colliders();
    progress(0.04, "Raising the island"); await breathe(); generateTerrain(this.grid);
    const ctx = this.ctx = this.makeContext();
    const steps = [["Paving the plaza", buildPlaza], ["Furnishing the house", buildHouse], ["Powering the laboratory", buildLab], ["Opening Project City", buildCity], ["Ringing the academy bell", buildAcademy], ["Lifting the tower", buildTower], ["Polishing the trophy", buildHall], ["Shelving the library", buildLibrary], ["Sealing the archive", buildArchive], ["Lighting the bonfire", buildCommunity], ["Raising the antenna", buildComms], ["Hiding a few secrets", buildNature]];
    for (let i = 0; i < steps.length; i++) { progress(0.12 + (i / steps.length) * 0.2, steps[i][0]); await breathe(); steps[i][1](ctx); }
    progress(0.34, "Letting the light in"); await breathe(); this.grid.bakeLight();
    this.mats = { solid: voxelMaterial({}), glass: voxelMaterial({ glass: true }) };
    const n = (W / CHUNK) * (D / CHUNK); let done = 0, t0 = performance.now();
    for (let cz = 0; cz < D / CHUNK; cz++) for (let cx = 0; cx < W / CHUNK; cx++) {
      for (const glass of [false, true]) {
        const g = meshChunk(this.grid, cx, cz, glass); if (!g) continue;
        const m = new THREE.Mesh(g, glass ? this.mats.glass : this.mats.solid); m.castShadow = !glass; m.receiveShadow = !glass; m.matrixAutoUpdate = false; if (glass) m.renderOrder = 4; scene.add(m);
        this.chunks.push({ m, glass, x: (cx + 0.5) * CHUNK, z: (cz + 0.5) * CHUNK });
      }
      done++; if (performance.now() - t0 > 24) { progress(0.38 + (done / n) * 0.3, "Cutting voxels"); await breathe(); t0 = performance.now(); }
    }
    progress(0.7, "Placing furniture"); await breathe(); this.buildDetails(ctx.boxes);
    scene.add(ctx.media.finalize(this.grid)); this.media = ctx.media;
    progress(0.78, "Planting coconut trees"); await breathe(); this.vegetation = new Vegetation(scene, this.grid, this.colliders);
    progress(0.86, "Filling the sea"); await breathe();
    this.env = new Environment(scene, this.renderer); this.env.buildGlows(ctx.glows);
    this.water = new Water(scene, this.grid); this.water.addPools(ctx.pools); this.water.buildFalls(ctx.sprays);
    progress(0.92, "Waking the animals"); await breathe(); this.life = new Life(ctx, scene); this.distant();
    this.hotspots = ctx.hotspots; this.badges = this.life.badgeM;
    this.buildMapTable();
  }

  makeContext() {
    const { data, images } = this, media = new MediaAtlas();
    const ctx = { grid: this.grid, colliders: this.colliders, data, media, boxes: [], hotspots: [], doors: [], glows: [], pools: [], sprays: [], holos: [], rings: [], flags: [], books: [], badges: [], fires: [], logoCells: voxelizeLogo(images.brand) };
    const byId = Object.fromEntries(data.projects.map((p) => [p.id, p])), blank = { name: "—", category: "", year: "", award: "" };
    ctx.project = (id) => byId[id] || blank;
    for (const p of data.projects) media.image(`shot:${p.id}`, images[p.image], 504, 270);
    ctx.shot = (id) => media.regions[`shot:${id}`] || media.image("blank", null, 32, 18);
    for (const t of data.skills) media.image(`logo:${t.name}`, images[t.logo], 128, 128, { contain: true, bg: "#f7f4ec", pad: 14 });
    ctx.logo = (t) => media.regions[`logo:${t.name}`];
    for (const k of ["programmer", "highangle", "itopa"]) media.image(`ph:${k}`, images[`images/opt/${k}.webp`], 252, 168); media.image("ph:dedalb", images["images/opt/dedalb.webp"], 168, 168);
    ctx.photo = (k) => media.regions[`ph:${k}`];
    this.paintScreens(media, data); return ctx;
  }

  /** small original illustrations used on monitors, boards and signs */
  paintScreens(media, data) {
    const r = rng(5), cols = ["#7fd1ff", "#ffb43a", "#c3e88d", "#f78c9c", "#c9a6ff", "#8a9bb0"];
    media.paint("code", 220, 160, (c, w, h) => { c.fillStyle = "#101826"; c.fillRect(0, 0, w, h); c.fillStyle = "#0b111c"; c.fillRect(0, 0, 14, h); for (let y = 5; y < h - 4; y += 8) { let x = 20 + ((r() * 4) | 0) * 9; c.fillStyle = "#3b4a60"; c.fillRect(4, y, 6, 3); if (r() > 0.88) continue; for (let k = 0; k < 2 + r() * 5; k++) { const l = 8 + r() * 30; c.fillStyle = cols[(r() * cols.length) | 0]; c.fillRect(x, y, l, 4); x += l + 5; if (x > w - 30) break; } } });
    media.paint("docs", 180, 130, (c, w, h) => { c.fillStyle = "#f5f3ec"; c.fillRect(0, 0, w, h); c.fillStyle = "#1d3557"; c.fillRect(0, 0, w, 14); c.fillStyle = "#ffb43a"; c.fillRect(8, 5, 26, 4); for (let i = 0; i < 3; i++) { c.fillStyle = "#ffffff"; c.fillRect(8 + i * 57, 22, 50, 26); c.fillStyle = ["#59c6ff", "#6ee7a0", "#ffb43a"][i]; c.fillRect(12 + i * 57, 27, 20, 5); c.fillStyle = "#c9c4b6"; c.fillRect(12 + i * 57, 37, 36, 3); } for (let y = 58; y < h - 6; y += 9) { c.fillStyle = "#d9d4c6"; c.fillRect(8, y, 60 + r() * 100, 4); } });
    media.paint("arcade", 96, 74, (c, w, h) => { c.fillStyle = "#0b1220"; c.fillRect(0, 0, w, h); c.fillStyle = "#59c6ff"; for (let i = 0; i < 12; i++) c.fillRect(6 + ((i * 37) % 84), 8 + ((i * 23) % 40), 4, 4); c.fillStyle = "#ffb43a"; c.fillRect(42, 58, 14, 5); c.fillRect(47, 53, 4, 5); c.fillStyle = "#ff5f6d"; for (const x of [22, 44, 66]) { c.fillRect(x, 18, 10, 8); c.fillRect(x - 3, 22, 3, 8); c.fillRect(x + 10, 22, 3, 8); } });
    media.paint("seal", 96, 96, (c) => { c.fillStyle = "#fdf6e8"; c.fillRect(0, 0, 96, 96); c.fillStyle = "#2c5e45"; c.fillRect(20, 10, 56, 76); c.fillRect(10, 20, 76, 56); c.fillStyle = "#ffb43a"; c.fillRect(26, 18, 44, 60); c.fillRect(18, 26, 60, 44); c.fillStyle = "#fdf6e8"; c.fillRect(32, 36, 32, 30); c.fillStyle = "#2c5e45"; for (const x of [34, 42, 50, 58]) c.fillRect(x, 44, 4, 18); c.fillRect(32, 62, 32, 4); c.fillRect(32, 38, 32, 4); });
    media.paint("bell", 48, 48, (c) => { c.fillStyle = "#7a2a22"; c.fillRect(0, 0, 48, 48); c.fillStyle = "#ffcf5c"; c.fillRect(16, 10, 16, 20); c.fillRect(12, 28, 24, 6); c.fillRect(21, 35, 6, 5); c.fillRect(21, 6, 6, 4); });
    media.paint("chalk", 200, 90, (c, w, h) => { c.fillStyle = "#2f5d46"; c.fillRect(0, 0, w, h); c.fillStyle = "#e8efe6"; c.font = "bold 15px monospace"; c.fillText("for (i = 0; i < n; i++) {", 10, 28); c.fillText("  learn();", 10, 48); c.fillText("}", 10, 68); c.fillStyle = "#ffdf8a"; c.fillRect(10, 76, 70, 2); });
    media.paint("idcards", 120, 96, (c, w, h) => { c.fillStyle = "#dfe8f0"; c.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { const x = 8 + (i % 2) * 56, y = 8 + ((i / 2) | 0) * 42; c.fillStyle = "#fff"; c.fillRect(x, y, 48, 34); c.fillStyle = "#1b5fa0"; c.fillRect(x, y, 48, 8); c.fillStyle = "#b8c6d4"; c.fillRect(x + 4, y + 12, 14, 16); c.fillStyle = "#8a9bb0"; for (let k = 0; k < 3; k++) c.fillRect(x + 22, y + 13 + k * 6, 20 - k * 4, 3); } });
    media.paint("leaf", 64, 64, (c) => { c.fillStyle = "#eef7ee"; c.fillRect(0, 0, 64, 64); c.fillStyle = "#3aa66b"; for (let i = 0; i < 10; i++) c.fillRect(14 + i * 3, 40 - i * 3 - Math.min(i, 9 - i) * 2, 5, 8 + Math.min(i, 9 - i) * 4); c.fillStyle = "#1f6b45"; for (let i = 0; i < 13; i++) c.fillRect(12 + i * 3, 50 - i * 3, 3, 3); });
    media.paint("departures", 240, 102, (c, w, h) => { c.fillStyle = "#10141b"; c.fillRect(0, 0, w, h); c.fillStyle = "#b3202a"; c.fillRect(0, 0, w, 20); c.fillStyle = "#fff"; c.font = "bold 13px monospace"; c.fillText("DEPARTURE INFORMATION", 10, 15); c.fillStyle = "#ffd23e"; c.fillText("ROUTE", 10, 40); c.fillText("STATUS", 150, 40); c.fillStyle = "#f4f0e6"; c.fillText("HILONGOS - UBAY", 10, 62); c.fillText("SEE LMBS", 150, 62); c.fillStyle = "#8a9bb0"; c.fillText("Book at the terminal", 10, 88); });
    media.paint("resume", 150, 196, (c, w, h) => { c.fillStyle = "#fbf8f0"; c.fillRect(0, 0, w, h); const im = this.images["images/opt/dedalb.webp"]; if (im) c.drawImage(im, 12, 12, 38, 38); c.fillStyle = "#1a1d24"; c.font = "bold 13px Georgia, serif"; c.fillText(data.name, 56, 28); c.fillStyle = "#8a8478"; c.fillRect(56, 35, 70, 3); c.fillRect(56, 42, 50, 3); c.fillStyle = "#1a1d24"; c.fillRect(12, 58, w - 24, 1); for (let s = 0; s < 4; s++) { const y = 68 + s * 32; c.fillStyle = "#c98a2c"; c.fillRect(12, y, 34, 3); c.fillStyle = "#b9b3a4"; for (let k = 0; k < 3; k++) c.fillRect(12, y + 8 + k * 6, 70 + ((s * 31 + k * 47) % 56), 3); } });
  }

  /** merge all detail boxes into 32-unit regions so they cull and LOD well */
  buildDetails(boxes) {
    const cells = new Map(); for (const b of boxes) { const k = ((b[0] / 32) | 0) * 100 + ((b[2] / 32) | 0), big = Math.max(b[3], b[4], b[5]) > 1.4 ? 0 : 1, key = k * 2 + big; if (!cells.has(key)) cells.set(key, { b: new Batch(this.grid), small: !!big, x: (((b[0] / 32) | 0) + 0.5) * 32, z: (((b[2] / 32) | 0) + 0.5) * 32 }); cells.get(key).b.box(...b); }
    for (const c of cells.values()) { const m = new THREE.Mesh(c.b.build(), this.mats.solid); m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false; this.scene.add(m); this.details.push({ m, small: c.small, x: c.x, z: c.z }); }
  }

  /** layered mountain silhouettes on the horizon */
  distant() {
    const b = new Batch(), r = rng(99);
    for (let i = 0; i < 13; i++) { const a = (i / 13) * Math.PI * 2 + r() * 0.3; if (a > 2.85 && a < 3.45) continue; const R = 430 + r() * 330, cx = 128 + Math.cos(a) * R, cz = 128 + Math.sin(a) * R, w = 70 + r() * 90, hm = 26 + r() * 48, s = 9; for (let x = -w; x <= w; x += s) for (let z = -w * 0.45; z <= w * 0.45; z += s) { const d = Math.hypot(x / w, z / (w * 0.45)); if (d > 1) continue; const h = Math.round((Math.pow(1 - d, 0.9) * hm * (0.55 + fbm(x * 0.03 + i * 9, z * 0.03, 7, 3) * 0.9)) / 3) * 3; if (h < 2) continue; b.box(cx + x, 11 + h / 2, cz + z, s, h, s, h > hm * 0.55 ? 0x5d7a68 : h > 8 ? 0x4f8a4a : 0xe2d2a0, { ao: 220, skipBottom: true }); } }
    const m = new THREE.Mesh(b.build(), this.mats.solid); m.matrixAutoUpdate = false; m.frustumCulled = false; this.scene.add(m);
  }

  /** top-down pixel map of the finished island, used by every map UI */
  mapImage() {
    if (this._map) return this._map; const c = document.createElement("canvas"); c.width = W; c.height = D; const g = c.getContext("2d"), im = g.createImageData(W, D), { grid } = this, top = new Int16Array(W * D);
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) top[z * W + x] = grid.top(x, z);
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const i = z * W + x, h = top[i]; let r, gg, b; if (h <= 11) { const d = Math.min(1, (12 - h) / 8); r = 62 - d * 44; gg = 176 - d * 92; b = 190 - d * 60; if ((x * 7 + z * 13) % 29 === 0) { r += 14; gg += 14; b += 14; } } else { const id = grid.get(x, h - 1, z), t = TILE_AVG[BLOCKS[id].tiles[0]]; const nw = top[Math.max(0, z - 1) * W + Math.max(0, x - 1)], k = Math.max(0.62, Math.min(1.32, 1 + (h - nw) * 0.085)) * (0.86 + Math.min(h, 48) * 0.005); r = t[0] * k; gg = t[1] * k; b = t[2] * k; }
      im.data[i * 4] = r; im.data[i * 4 + 1] = gg; im.data[i * 4 + 2] = b; im.data[i * 4 + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    // roofs are detail boxes, so paint the big ones bottom-up on top of the terrain
    const col = new THREE.Color(), roofs = this.ctx.boxes.filter((b) => b[3] * b[5] > 5 && !b[7]?.pitch && !b[7]?.roll && b[1] > 12).sort((a, b) => a[1] + a[4] / 2 - b[1] - b[4] / 2);
    for (const [x, y, z, sx, , sz, c, o = {}] of roofs) { const t = (o.tile && TILE_AVG[TILE[o.tile]]) || [255, 255, 255]; col.set(c); const v = 0.8 + Math.min(0.32, Math.max(0, y - 17) * 0.022), s = [col.getHex() >> 16 & 255, col.getHex() >> 8 & 255, col.getHex() & 255]; g.fillStyle = `rgb(${s.map((k, i) => Math.min(255, (k / 255) * t[i] * v) | 0).join(",")})`; g.fillRect(Math.round(x - sx / 2), Math.round(z - sz / 2), Math.round(sx), Math.round(sz)); }
    const cols = ["#4d9140", "#5fa548", "#74b856"]; for (const v of this.vegetation.groups) if (v.kind === "tree" || v.kind === "palm") { const a = v.im.instanceMatrix.array; for (let i = 0; i < v.full; i++) { g.fillStyle = cols[i % 3]; const x = a[i * 16 + 12] | 0, z = a[i * 16 + 14] | 0; g.fillRect(x - 1, z - 1, 3, 3); g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(x - 1, z - 1, 1, 1); } }
    return (this._map = c);
  }
  buildMapTable() { const t = this.ctx.mapTable, tex = new THREE.CanvasTexture(this.mapImage()); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter; const m = new THREE.Mesh(new THREE.PlaneGeometry(t.w, t.d).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tex })); m.position.set(t.x, t.y, t.z); m.receiveShadow = true; this.scene.add(m); }

  update(dt, camera, focus, q) {
    this.env.update(dt, camera); this.water.update(this.env); const mu = this.media.material.uniforms; mu.uSunCol.value.copy(this.env.sunCol); mu.uAmb.value.copy(this.env.ambient);
    this.life.update(dt, focus, this.env.night); this.vegetation.update(camera.position, q);
    for (const d of this.details) if (d.small) d.m.visible = Math.hypot(d.x - camera.position.x, d.z - camera.position.z) - 22 < q.detail;
    for (const c of this.chunks) if (c.glass) c.m.visible = Math.hypot(c.x - camera.position.x, c.z - camera.position.z) - 22 < q.trees;
  }
}
