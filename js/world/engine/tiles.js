/* Procedural 16×16 pixel tiles → one DataArrayTexture (every block face in the
   world samples a single texture, so chunks share one material).
   The alpha channel stores the emissive mask: 255 = matte, lower = glows. */
import * as THREE from "../../vendor/three.module.min.js";
import { rng } from "./noise.js";

const S = 16;
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];

class Tile {
  constructor(seed) {
    this.p = new Float32Array(S * S * 4);
    this.r = rng(seed * 7919 + 13);
  }
  set(x, y, c, e = 0) {
    if (x < 0 || y < 0 || x >= S || y >= S) return this;
    const i = (y * S + x) * 4, k = typeof c === "number" ? hex(c) : c;
    this.p[i] = k[0]; this.p[i + 1] = k[1]; this.p[i + 2] = k[2]; this.p[i + 3] = 255 - e;
    return this;
  }
  rect(x, y, w, h, c, e = 0) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c, e);
    return this;
  }
  fill(c, e = 0) { return this.rect(0, 0, S, S, c, e); }
  /** per-pixel brightness grain */
  grain(amt) {
    for (let i = 0; i < S * S; i++) {
      const k = 1 + (this.r() - 0.5) * 2 * amt;
      for (let c = 0; c < 3; c++) this.p[i * 4 + c] = Math.min(255, this.p[i * 4 + c] * k);
    }
    return this;
  }
  /** scatter soft clumps of colour */
  clumps(c, n, size = 2) {
    for (let i = 0; i < n; i++) {
      const x = (this.r() * S) | 0, y = (this.r() * S) | 0;
      for (let k = 0; k < size; k++) {
        this.set((x + ((this.r() * size) | 0)) % S, (y + ((this.r() * size) | 0)) % S, c);
      }
    }
    return this;
  }
  mul(x, y, w, h, k) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
      if (i < 0 || j < 0 || i >= S || j >= S) continue;
      const o = (j * S + i) * 4;
      for (let c = 0; c < 3; c++) this.p[o + c] = Math.min(255, this.p[o + c] * k);
    }
    return this;
  }
  /** masonry: rows of blocks with mortar + bevel */
  bricks(w, h, mortar, offset = w >> 1) {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const row = (y / h) | 0, xx = (x + (row & 1 ? offset : 0)) % S;
      if (y % h === h - 1 || xx % w === w - 1) this.set(x, y, mortar);
      else if (y % h === 0) this.mul(x, y, 1, 1, 1.09);
      else if (y % h === h - 2) this.mul(x, y, 1, 1, 0.93);
    }
    return this;
  }
  planks(h, seam, vertical = false) {
    for (let b = 0; b < S / h; b++) {
      const k = 0.92 + this.r() * 0.16, cut = (this.r() * S) | 0;
      for (let i = 0; i < S; i++) for (let j = 0; j < h; j++) {
        const x = vertical ? b * h + j : i, y = vertical ? i : b * h + j;
        this.mul(x, y, 1, 1, k * (0.97 + this.r() * 0.06));
        if (j === h - 1 || i === cut) this.set(x, y, seam);
      }
    }
    return this;
  }
}

/* name → painter. Order defines the layer index. */
const PAINT = {
  // neutral grain for detail props (multiplied by vertex colour)
  plain: (t) => t.fill(0xffffff).grain(0.035),
  leaf: (t) => t.fill(0xf0f0f0).grain(0.06).clumps(0xc4c4c4, 26, 3).clumps(0xffffff, 16, 2).clumps(0xa4a4a4, 9, 2),
  // ---- terrain ----
  grass: (t) => t.fill(0x79b653).grain(0.07).clumps(0x8cc65f, 16).clumps(0x5f9d45, 14).clumps(0xa3d36d, 4, 1),
  grass_side: (t) => {
    t.fill(0x9a6d46).grain(0.08).clumps(0x835a38, 12).clumps(0xb08258, 6);
    for (let x = 0; x < S; x++) {
      const d = 8 + ((t.r() * 4) | 0);
      for (let y = 0; y < d; y++) t.set(x, y, y >= d - 2 ? 0x4c8437 : t.r() > 0.5 ? 0x72ae4e : 0x64a046);
    }
  },
  jungle_side: (t) => {
    t.fill(0x86603c).grain(0.08).clumps(0x6f4e30, 10);
    for (let x = 0; x < S; x++) { const d = 11 + ((t.r() * 5) | 0); for (let y = 0; y < d; y++) t.set(x, y, y >= d - 2 ? 0x3c6f30 : t.r() > 0.5 ? 0x579443 : 0x4a8439); }
  },
  dirt: (t) => t.fill(0x9a6d46).grain(0.08).clumps(0x835a38, 14).clumps(0xb08258, 8),
  sand: (t) => t.fill(0xf1dfae).grain(0.035).clumps(0xe5cd94, 12).clumps(0xfaeec9, 8, 1),
  sand_wet: (t) => t.fill(0xd8c08a).grain(0.04).clumps(0xc7ad76, 12),
  seabed: (t) => t.fill(0xcfc194).grain(0.05).clumps(0xb3a877, 14).clumps(0xe8dcb2, 5, 1),
  stone: (t) => t.fill(0x8b929b).grain(0.05).clumps(0x777e88, 14, 3).clumps(0x9ea5ad, 10),
  cliff: (t) => {
    t.fill(0x7f8791).grain(0.05);
    for (const y of [3, 7, 8, 12]) for (let x = 0; x < S; x++) if (t.r() > 0.22) t.set(x, y, t.r() > 0.5 ? 0x69707b : 0x747c86);
    t.clumps(0x98a0a8, 9);
  },
  moss: (t) => t.fill(0x7f8a80).grain(0.06).clumps(0x5f8f4b, 22, 3).clumps(0x74a657, 12).clumps(0x6b7378, 6),
  jungle: (t) => t.fill(0x5d9a47).grain(0.08).clumps(0x4b8439, 18).clumps(0x74b156, 12).clumps(0x8a6a44, 3, 1),
  paddy: (t) => { t.fill(0x7a6a45).grain(0.07); for (let x = 1; x < S; x += 4) for (let y = 0; y < S; y++) if (t.r() > 0.25) t.set(x + (t.r() > 0.7 ? 1 : 0), y, t.r() > 0.5 ? 0x9ccf4e : 0x7fb83f); },
  // ---- ground works ----
  path: (t) => t.fill(0xd9c7a1).grain(0.03).bricks(8, 8, 0xb9a57e, 4).clumps(0xe9dab8, 6, 1),
  trail: (t) => t.fill(0xb8946a).grain(0.07).clumps(0xa07e56, 14).clumps(0xcbab80, 8).clumps(0x8f979d, 4, 1),
  plaza: (t) => t.fill(0xe9e1cf).grain(0.022).bricks(16, 16, 0xcabfa7, 0).mul(0, 0, 15, 1, 1.04),
  plaza_blue: (t) => t.fill(0x3f76b5).grain(0.03).bricks(8, 8, 0x2f5d94, 0),
  plaza_sand: (t) => t.fill(0xd8b98a).grain(0.03).bricks(8, 8, 0xb99a6c, 0),
  glowpath: (t) => { t.fill(0x2c4a6e).grain(0.03); t.rect(2, 2, 12, 12, 0x6fd3ff, 235).rect(4, 4, 8, 8, 0xc7f0ff, 250); },
  asphalt: (t) => t.fill(0x5c636e).grain(0.05).clumps(0x6b727d, 8, 1),
  asphalt_line: (t) => { t.fill(0x5c636e).grain(0.05); t.rect(6, 0, 4, 10, 0xf2e6c4); },
  sidewalk: (t) => t.fill(0xc9c6bf).grain(0.025).bricks(8, 8, 0xaaa69e, 0),
  boardwalk: (t) => t.fill(0xb98a5a).planks(4, 0x7d5836),
  // ---- walls ----
  white: (t) => t.fill(0xf4f0e6).grain(0.018).mul(0, 15, 16, 1, 0.94),
  cream: (t) => t.fill(0xf0dfb9).grain(0.022).mul(0, 15, 16, 1, 0.93),
  coral: (t) => t.fill(0xe58469).grain(0.024).mul(0, 15, 16, 1, 0.92),
  teal: (t) => t.fill(0x2f9c95).grain(0.024).mul(0, 15, 16, 1, 0.92),
  sky: (t) => t.fill(0x8cc4e6).grain(0.022).mul(0, 15, 16, 1, 0.93),
  mint: (t) => t.fill(0xbfe3cb).grain(0.022).mul(0, 15, 16, 1, 0.94),
  mango: (t) => t.fill(0xf5b63d).grain(0.022).mul(0, 15, 16, 1, 0.93),
  plum: (t) => t.fill(0x5b2f4a).grain(0.03).mul(0, 15, 16, 1, 0.92),
  navy: (t) => t.fill(0x1d3557).grain(0.03).mul(0, 15, 16, 1, 0.9),
  concrete: (t) => t.fill(0xb9bcc0).grain(0.028).bricks(16, 8, 0xa2a5aa, 8),
  concrete_dark: (t) => t.fill(0x4b525d).grain(0.03).bricks(16, 8, 0x3c424c, 8),
  brick: (t) => t.fill(0xb5563f).grain(0.07).bricks(8, 4, 0xd9b79d),
  brick_white: (t) => t.fill(0xece5d8).grain(0.03).bricks(8, 4, 0xcfc5b3),
  brick_navy: (t) => t.fill(0x34507a).grain(0.06).bricks(8, 4, 0x263b5c),
  stonework: (t) => t.fill(0xa9a498).grain(0.05).bricks(8, 8, 0x86816f, 4).clumps(0xbbb6a9, 6),
  marble: (t) => { t.fill(0xf3efe8).grain(0.012); let x = 3; for (let y = 0; y < S; y++) { t.set((x + S) % S, y, 0xd9d3ca); if (t.r() > 0.45) x += t.r() > 0.4 ? 1 : -1; } t.mul(0, 15, 16, 1, 0.95); },
  marble_floor: (t) => { t.fill(0xf0ebe1).grain(0.015); t.rect(0, 0, 8, 8, 0xd8d0c2).rect(8, 8, 8, 8, 0xd8d0c2).grain(0.012); },
  // ---- wood / organic ----
  wood: (t) => t.fill(0xc08a55).planks(4, 0x8b5f38),
  wood_dark: (t) => t.fill(0x6b4630).planks(4, 0x452c1d),
  wood_light: (t) => t.fill(0xe0bb85).planks(4, 0xb98f5c),
  floor_wood: (t) => t.fill(0xb98251).planks(4, 0x93643c, true),
  log: (t) => { t.fill(0x7a5638).grain(0.06); for (let x = 1; x < S; x += 3) for (let y = 0; y < S; y++) if (t.r() > 0.2) t.set(x, y, 0x5c3f28); },
  bamboo: (t) => { t.fill(0xcdb566).grain(0.03); for (let x = 3; x < S; x += 4) for (let y = 0; y < S; y++) t.set(x, y, 0x9c8443); for (let x = 0; x < S; x++) t.set(x, 7 + ((x >> 2) & 1) * 4, 0xa08847); },
  sawali: (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) t.set(x, y, ((x >> 1) + (y >> 1)) & 1 ? 0xd6b679 : 0xb8935a); t.grain(0.05); },
  thatch: (t) => { t.fill(0xb2925a).grain(0.09); for (let y = 3; y < S; y += 4) for (let x = 0; x < S; x++) t.set(x, y + (t.r() > 0.6 ? 0 : -1), 0x87693c); t.clumps(0xcbad73, 14); },
  hedge: (t) => t.fill(0x4f8f3f).grain(0.12).clumps(0x3b7431, 22).clumps(0x6cae50, 14).clumps(0xf06a8a, 2, 1),
  // ---- roofs ----
  roof_clay: (t) => t.fill(0xc9623f).grain(0.05).bricks(4, 4, 0x994429, 2),
  roof_blue: (t) => t.fill(0x3b6ea5).grain(0.05).bricks(4, 4, 0x2a5282, 2),
  roof_green: (t) => t.fill(0x3f7f5f).grain(0.05).bricks(4, 4, 0x2c5e45, 2),
  roof_dark: (t) => t.fill(0x3f4654).grain(0.05).bricks(4, 4, 0x2c323d, 2),
  roof_red: (t) => t.fill(0xa93a3a).grain(0.05).bricks(4, 4, 0x7c2626, 2),
  // ---- tech ----
  panel: (t) => { t.fill(0xe6ebf1).grain(0.012); t.rect(0, 0, 16, 1, 0xf7fafc).rect(0, 15, 16, 1, 0xb8c2ce).rect(15, 0, 1, 16, 0xc6cfda); t.set(2, 2, 0x9aa7b6).set(13, 2, 0x9aa7b6).set(2, 13, 0x9aa7b6).set(13, 13, 0x9aa7b6); },
  panel_dark: (t) => { t.fill(0x28374b).grain(0.02); t.rect(0, 0, 16, 1, 0x3a4d66).rect(0, 15, 16, 1, 0x1a2535).rect(15, 0, 1, 16, 0x1f2c3f); },
  panel_glow: (t) => { t.fill(0x28374b).grain(0.02); t.rect(0, 6, 16, 4, 0x1a2535).rect(0, 7, 16, 2, 0x5cc8ff, 250); },
  lab_floor: (t) => { t.fill(0xcdd6e0).grain(0.012).bricks(16, 16, 0xa9b5c3, 0); },
  metal: (t) => { t.fill(0x9ba6b3).grain(0.02); for (let y = 1; y < S; y += 4) t.mul(0, y, 16, 1, 0.86); },
  grate: (t) => { t.fill(0x39434f).grain(0.03); for (let y = 0; y < S; y += 4) for (let x = 0; x < S; x += 4) t.rect(x, y, 2, 2, 0x222a33); },
  server: (t) => { t.fill(0x1c2430).grain(0.02); for (let y = 1; y < S; y += 5) { t.rect(1, y, 14, 3, 0x2c3848); t.set(3, y + 1, 0x5cff9d, 255).set(5, y + 1, t.r() > 0.5 ? 0x5cc8ff : 0xffc14d, 255).rect(8, y + 1, 6, 1, 0x151c26); } },
  // ---- openings & lights ----
  window: (t) => { t.fill(0xe9e2d2); t.rect(2, 1, 12, 13, 0x6fa3c2, 60).rect(2, 1, 12, 4, 0x9ccbe2, 60).rect(7, 1, 2, 13, 0xe9e2d2).rect(2, 7, 12, 1, 0xe9e2d2); t.rect(0, 15, 16, 1, 0xc9c0ae); },
  window_dark: (t) => { t.fill(0x2b3646); t.rect(1, 1, 14, 14, 0x5d92b4, 60).rect(1, 1, 14, 4, 0x8bbcd8, 60).rect(3, 9, 2, 4, 0x7fb1cd, 60); },
  curtain: (t) => { t.fill(0x5d92b4, 40); t.rect(0, 0, 16, 1, 0x22303f).rect(0, 0, 1, 16, 0x22303f).rect(2, 2, 6, 5, 0x86b9d6, 40).rect(9, 9, 5, 4, 0x74a8c7, 40); },
  glass: (t) => { t.fill(0xcfeaf5); t.rect(0, 0, 16, 1, 0xffffff).rect(0, 0, 1, 16, 0xffffff); t.set(4, 5, 0xffffff).set(5, 4, 0xffffff).set(4, 8, 0xffffff).set(5, 7, 0xffffff).set(6, 6, 0xffffff).set(7, 5, 0xffffff).set(8, 4, 0xffffff); },
  lantern: (t) => { t.fill(0x5a3b22); t.rect(2, 2, 12, 12, 0xffc766, 255).rect(4, 4, 8, 8, 0xffe9b0, 255).rect(7, 2, 2, 12, 0x5a3b22); },
  lamp: (t) => { t.fill(0xfff2cf, 235); t.rect(0, 0, 16, 1, 0xdccfae).rect(0, 15, 16, 1, 0xdccfae); },
  neon_blue: (t) => t.fill(0x59c6ff, 250).rect(3, 3, 10, 10, 0xbfeaff, 255),
  neon_mango: (t) => t.fill(0xffa726, 250).rect(3, 3, 10, 10, 0xffdf9b, 255),
  // ---- interiors ----
  shelf: (t) => {
    t.fill(0x5d3d27);
    const cols = [0xc94f43, 0x3b6ea5, 0xf0b543, 0x3f7f5f, 0xe8dcc0, 0x7a4f86, 0x2f9c95];
    for (const y0 of [1, 9]) for (let x = 1; x < 15; x++) { const h = 4 + ((t.r() * 3) | 0), c = cols[(t.r() * cols.length) | 0]; t.rect(x, y0 + 6 - h, 1, h, c); }
    t.rect(0, 7, 16, 1, 0x7c5437).rect(0, 15, 16, 1, 0x7c5437).rect(0, 0, 16, 1, 0x7c5437);
  },
  carpet_red: (t) => t.fill(0xa83a40).grain(0.05).clumps(0xb84a4e, 8, 1),
  carpet_blue: (t) => t.fill(0x35598c).grain(0.05).clumps(0x4268a0, 8, 1),
  carpet_green: (t) => t.fill(0x4c7d57).grain(0.05).clumps(0x5a8f66, 8, 1),
  tile_check: (t) => { t.fill(0xe9edf0); t.rect(0, 0, 8, 8, 0xc9d8df).rect(8, 8, 8, 8, 0xc9d8df).grain(0.015); },
  gold: (t) => t.fill(0xf0bb3f).grain(0.03).rect(0, 0, 16, 1, 0xffe08a).rect(0, 15, 16, 1, 0xb98521),
};

export const TILE = {};
Object.keys(PAINT).forEach((k, i) => { TILE[k] = i; });

/** average colour of each tile — reused by the map renderer */
export const TILE_AVG = [];

export function buildTileTexture() {
  const names = Object.keys(PAINT);
  const data = new Uint8Array(S * S * 4 * names.length);
  names.forEach((name, layer) => {
    const t = new Tile(layer + 1);
    PAINT[name](t);
    let r = 0, g = 0, b = 0;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const src = (y * S + x) * 4, dst = (layer * S * S + (S - 1 - y) * S + x) * 4; // v up
      for (let c = 0; c < 4; c++) data[dst + c] = Math.max(0, Math.min(255, t.p[src + c]));
      r += data[dst]; g += data[dst + 1]; b += data[dst + 2];
    }
    TILE_AVG[layer] = [r / 256, g / 256, b / 256];
  });
  const tex = new THREE.DataArrayTexture(data, S, S, names.length);
  tex.format = THREE.RGBAFormat;
  tex.type = THREE.UnsignedByteType;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
