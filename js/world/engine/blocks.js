/* Block registry. A block = which tile each face uses + how it treats light. */
import { TILE } from "./tiles.js";

export const BLOCKS = [null]; // id 0 = air
export const B = {};

function def(name, top, side = top, bottom = side, o = {}) {
  const id = BLOCKS.length;
  BLOCKS.push({
    id, name,
    tiles: [TILE[top], TILE[side], TILE[bottom]],
    opaque: !o.glass, glass: !!o.glass, light: o.light || 0, solid: true,
  });
  B[name] = id;
  return id;
}

for (const n of ["grass", "jungle"]) def(n, n, n === "grass" ? "grass_side" : "jungle_side", "dirt");
for (const n of [
  "dirt", "sand", "sand_wet", "seabed", "stone", "cliff", "moss", "paddy",
  "path", "trail", "plaza", "plaza_blue", "plaza_sand", "asphalt", "asphalt_line", "sidewalk", "boardwalk",
  "white", "cream", "coral", "teal", "sky", "mint", "mango", "plum", "navy",
  "concrete", "concrete_dark", "brick", "brick_white", "brick_navy", "stonework", "marble", "marble_floor",
  "wood", "wood_dark", "wood_light", "floor_wood", "log", "bamboo", "sawali", "thatch", "hedge",
  "roof_clay", "roof_blue", "roof_green", "roof_dark", "roof_red",
  "panel", "panel_dark", "lab_floor", "metal", "grate", "shelf",
  "carpet_red", "carpet_blue", "carpet_green", "tile_check", "gold",
]) def(n, n);

def("glowpath", "glowpath", "stonework", "stonework", { light: 7 });
def("panel_glow", "panel_dark", "panel_glow", "panel_dark", { light: 8 });
def("server", "panel_dark", "server", "panel_dark", { light: 5 });
def("window", "white", "window", "white", { light: 6 });
def("window_dark", "concrete_dark", "window_dark", "concrete_dark", { light: 6 });
def("curtain", "concrete_dark", "curtain", "concrete_dark", { light: 5 });
def("lantern", "lantern", "lantern", "lantern", { light: 14 });
def("lamp", "lamp", "lamp", "lamp", { light: 14 });
def("neon_blue", "neon_blue", "neon_blue", "neon_blue", { light: 10 });
def("neon_mango", "neon_mango", "neon_mango", "neon_mango", { light: 10 });
def("glass", "glass", "glass", "glass", { glass: true });

/* flat lookup tables for the hot loops */
export const OPAQUE = new Uint8Array(256);
export const GLASS = new Uint8Array(256);
export const EMIT = new Uint8Array(256);
for (const b of BLOCKS) if (b) { OPAQUE[b.id] = b.opaque ? 1 : 0; GLASS[b.id] = b.glass ? 1 : 0; EMIT[b.id] = b.light; }
