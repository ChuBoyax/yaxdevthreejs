/* Hand-directed island: a noisy base shape, then authored mountains, river,
   building sites, paths and streets are carved into it in that order. */
import { W, D, H, SEA } from "../engine/grid.js";
import { B } from "../engine/blocks.js";
import { fbm, value2, hash2, clamp, lerp, smooth } from "../engine/noise.js";
import { PADS, PATHS, STREETS, RIVER, WATERFALL, ISLETS } from "./layout.js";

const segDist = (px, pz, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az;
  const t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1));
  return [Math.hypot(px - ax - dx * t, pz - az - dz * t), t];
};

/** signed distance-ish to the coast, positive inland (blocks) */
function coast(x, z) {
  const wob = (fbm(x * 0.03, z * 0.03, 5, 3) - 0.5) * 26 + (fbm(x * 0.09, z * 0.09, 9, 2) - 0.5) * 7;
  const ell = (cx, cz, rx, rz) => {
    const d = Math.hypot((x - cx) / rx, (z - cz) / rz);
    return (1 - d) * Math.min(rx, rz);
  };
  let m = ell(134, 132, 88, 92);
  m = Math.max(m, ell(74, 70, 50, 46), ell(46, 184, 24, 26), ell(52, 146, 30, 34), ell(186, 178, 42, 40), ell(190, 100, 42, 36));
  return m + wob * 0.55;
}

export function generateTerrain(grid) {
  const hf = new Float32Array(W * D);
  const kind = new Uint8Array(W * D); // surface override (block id)
  const wet = new Float32Array(W * D).fill(99); // distance to river bank

  // 1 — island body + mountains
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    let c = coast(x, z);
    for (const [ix, iz, r] of ISLETS) c = Math.max(c, r - Math.hypot(x - ix, z - iz) + (fbm(x * 0.12, z * 0.12, 21, 2) - 0.5) * 6);
    let h;
    if (c < 0) h = SEA - 0.6 + Math.max(c * 0.34, -8);
    else {
      const inland = smooth(3, 22, c);
      h = SEA + 0.35 + Math.min(c, 5) * 0.16 + inland * (3 + (fbm(x * 0.035, z * 0.035, 31, 3) - 0.4) * 5);
    }
    // mountain massif (north-west), ridged so slopes read as rock faces
    const ridge = 1 - Math.abs(fbm(x * 0.045, z * 0.045, 50, 4) * 2 - 1);
    const peak = (cx, cz, r, amp) => { const d = Math.hypot(x - cx, z - cz) / r; return d < 1 ? amp * Math.pow(1 - d, 1.25) : 0; };
    const mt = Math.max(peak(72, 58, 48, 46), peak(102, 54, 34, 34), peak(50, 84, 28, 20), peak(120, 40, 24, 20));
    if (mt > 0 && c > -4) h += mt * (0.62 + ridge * 0.55) * smooth(-4, 14, c);
    // low southern hills for a layered skyline
    const hill = Math.max(peak(206, 206, 20, 9), peak(110, 224, 14, 5), peak(214, 72, 16, 9));
    if (hill > 0 && c > 0) h += hill * (0.7 + ridge * 0.4) * smooth(2, 9, c);
    hf[z * W + x] = h;
  }

  // 2 — waterfall ledge and plunge pool
  const wf = WATERFALL;
  for (let z = 56; z < 104; z++) for (let x = 84; x < 121; x++) {
    const i = z * W + x, dx = Math.abs(x - wf.x);
    if (z < wf.z && dx < 14) {
      const k = 1 - smooth(6, 14, dx);
      const target = wf.top + (wf.z - z) * 0.35 + (fbm(x * 0.2, z * 0.2, 61, 2) - 0.5) * 3;
      hf[i] = lerp(hf[i], Math.max(hf[i], target), k * smooth(0, 1.2, wf.z - z));
      if (dx <= 2 && z > 62) hf[i] = wf.top - 1; // stream bed feeding the fall
    } else if (z >= wf.z) {
      // clear the amphitheatre in front of the cliff
      const d = Math.hypot((x - wf.x) / 1.15, z - 88);
      if (d < 20) hf[i] = Math.min(hf[i], lerp(14.5, hf[i], smooth(10, 20, d)));
    }
  }

  // 3 — building pads
  for (const p of PADS) {
    const R = (p.r ? p.r : Math.max(p.hx, p.hz)) + p.b + 2;
    for (let z = Math.max(0, (p.z - R) | 0); z < Math.min(D, p.z + R); z++) for (let x = Math.max(0, (p.x - R) | 0); x < Math.min(W, p.x + R); x++) {
      const cx = x + 0.5 - p.x, cz = z + 0.5 - p.z;
      const d = p.r ? Math.hypot(cx, cz) - p.r : Math.hypot(Math.max(Math.abs(cx) - p.hx, 0), Math.max(Math.abs(cz) - p.hz, 0));
      if (d > p.b) continue;
      const i = z * W + x;
      hf[i] = lerp(p.h + 0.01, hf[i], smooth(0, p.b, d));
    }
  }

  // 4 — river
  for (let s = 0; s < RIVER.length - 1; s++) {
    const [ax, az, aw] = RIVER[s], [bx, bz, bw] = RIVER[s + 1];
    for (let z = Math.max(0, Math.min(az, bz) - 14) | 0; z < Math.min(D, Math.max(az, bz) + 14); z++)
      for (let x = Math.max(0, Math.min(ax, bx) - 14) | 0; x < Math.min(W, Math.max(ax, bx) + 14); x++) {
        const [d0, t] = segDist(x + 0.5, z + 0.5, ax, az, bx, bz);
        const d = d0 + (value2(x * 0.25, z * 0.25, 71) - 0.5) * 1.6 - lerp(aw, bw, t);
        const i = z * W + x;
        wet[i] = Math.min(wet[i], d);
        if (d < 0) hf[i] = Math.min(hf[i], SEA - 1.2 - Math.min(-d, 3) * 0.7);
        else if (d < 6) hf[i] = Math.min(hf[i], lerp(SEA + 0.4, hf[i], smooth(0, 6, d)));
      }
  }

  // 5 — paths (bridges are built separately where they cross water)
  const pathD = new Float32Array(W * D).fill(99);
  for (const P of PATHS) for (let s = 0; s < P.p.length - 1; s++) {
    const [ax, az, ay] = P.p[s], [bx, bz, by] = P.p[s + 1], R = P.w + 6;
    for (let z = Math.max(0, Math.min(az, bz) - R) | 0; z <= Math.min(D - 1, Math.max(az, bz) + R); z++)
      for (let x = Math.max(0, Math.min(ax, bx) - R) | 0; x <= Math.min(W - 1, Math.max(ax, bx) + R); x++) {
        const [d, t] = segDist(x + 0.5, z + 0.5, ax, az, bx, bz);
        if (d > P.w + 5) continue;
        const i = z * W + x;
        if (wet[i] < 0.6) continue;
        const y = lerp(ay, by, t) + 0.01;
        const k = 1 - smooth(P.w, P.w + 5, d);
        if (d < pathD[i] || k === 1) hf[i] = lerp(hf[i], y, k);
        if (d <= P.w + (hash2(x, z, 3) - 0.6) * 0.8 && d < pathD[i]) kind[i] = B[P.k];
        pathD[i] = Math.min(pathD[i], d - P.w);
      }
  }

  // 6 — streets with sidewalks and lane markings
  const inRect = (x, z, r, g = 0) => x >= r[0] - g && x <= r[2] + g && z >= r[1] - g && z <= r[3] + g;
  for (let z = 95; z < 146; z++) for (let x = 144; x < 220; x++) {
    const i = z * W + x;
    let road = false, walk = false;
    for (const r of STREETS) { if (inRect(x, z, r)) road = true; else if (inRect(x, z, r, 2)) walk = true; }
    if (road) {
      kind[i] = B.asphalt;
      const mid = (z === 104 && x > 155 && x < 206) || (z === 138 && x > 155 && x < 206);
      if (mid && x % 3 !== 0) kind[i] = B.plaza_sand;
      // crossings
      if (((x >= 157 && x <= 159) || (x >= 203 && x <= 205)) && (z % 2 === 0) && (inRect(x, z, STREETS[0]) || inRect(x, z, STREETS[1]))) kind[i] = B.white;
      hf[i] = 16.01; pathD[i] = 0;
    } else if (walk && hf[i] > 15) { kind[i] = B.sidewalk; hf[i] = 16.01; pathD[i] = 0; }
  }

  // write columns
  const { id, height } = grid;
  const ids = B;
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const i = z * W + x;
    const h = Math.max(2, Math.min(H - 6, Math.floor(hf[i])));
    height[i] = h;
    const o = i * H;
    id.fill(ids.stone, o, o + h);
    // slope → rock faces
    const xl = hf[z * W + Math.max(0, x - 1)], xr = hf[z * W + Math.min(W - 1, x + 1)];
    const zl = hf[Math.max(0, z - 1) * W + x], zr = hf[Math.min(D - 1, z + 1) * W + x];
    const slope = Math.max(Math.abs(xl - xr), Math.abs(zl - zr)) * 0.5;
    let top;
    const n = fbm(x * 0.07, z * 0.07, 90, 3);
    if (kind[i]) { top = kind[i]; id.fill(ids.dirt, o + Math.max(0, h - 3), o + h); }
    else if (h < SEA) top = h < SEA - 2 && n > 0.5 ? ids.seabed : ids.sand_wet;
    else if (h <= SEA + 1 && wet[i] > 3 && coast(x, z) < 11 + n * 6) top = ids.sand;
    else if (h < SEA + 1) top = ids.sand;
    else if (slope > 1.7 || h > 44 + n * 8) top = n > 0.56 && h < 44 ? ids.moss : ids.cliff;
    else if (h > 24) top = n > 0.42 ? ids.jungle : ids.moss;
    else top = n > 0.6 ? ids.jungle : ids.grass;
    if (!kind[i] && (top === ids.grass || top === ids.jungle)) id.fill(ids.dirt, o + Math.max(0, h - 3), o + h);
    else if (top === ids.sand || top === ids.sand_wet) id.fill(ids.sand, o + Math.max(0, h - 3), o + h);
    else if (top === ids.cliff || top === ids.moss) id.fill(ids.cliff, o + Math.max(0, h - 14), o + h);
    id[o + h - 1] = top;
  }
  grid.pathDist = pathD;
  grid.riverDist = wet;
  carveSecrets(grid);
}

/** cave behind the waterfall → the secret underground laboratory */
function carveSecrets(grid) {
  const { x: cx, z: cz } = WATERFALL;
  const floor = 13;
  const clear = (x0, y0, z0, x1, y1, z1, id = 0) => {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) grid.set(x, y, z, id);
  };
  // ledge + tunnel
  clear(cx - 2, floor - 1, cz - 4, cx + 1, floor - 1, cz + 1, B.moss);
  clear(cx - 1, floor, 66, cx, floor + 3, cz + 1);
  // chamber
  clear(cx - 8, floor - 1, 55, cx + 7, floor + 6, 67, B.panel_dark);
  clear(cx - 7, floor, 56, cx + 6, floor + 5, 66);
  clear(cx - 7, floor - 1, 56, cx + 6, floor - 1, 66, B.lab_floor);
  clear(cx - 1, floor, 67, cx, floor + 3, 67);
  for (const x of [cx - 8, cx + 7]) for (let z = 57; z <= 65; z += 4) clear(x, floor + 2, z, x, floor + 2, z + 1, B.panel_glow);
  for (let x = cx - 6; x <= cx + 5; x += 4) grid.set(x, floor + 6, 61, B.lamp);
  for (let z = 57; z <= 65; z += 2) { grid.set(cx - 7, floor, z, B.server); grid.set(cx - 7, floor + 1, z, B.server); grid.set(cx - 7, floor + 2, z, B.server); }
}
