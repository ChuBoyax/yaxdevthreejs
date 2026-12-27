/* Image loading with progress + graceful failure (a missing picture never
   blocks the world, it just renders as a dark panel). */
export function loadImage(src) {
  return new Promise((res) => {
    const i = new Image(); i.decoding = "async";
    i.onload = () => res(i); i.onerror = () => { console.warn("[world] image missing:", src); res(null); };
    i.src = src;
  });
}
export async function loadImages(map, onProgress) {
  const keys = Object.keys(map), out = {}; let done = 0;
  await Promise.all(keys.map(async (k) => { out[k] = await loadImage(map[k]); onProgress?.(++done / keys.length); }));
  return out;
}
/** turn the real logo into voxel runs: [x, y, runLength, isBracket] */
export function voxelizeLogo(img) {
  const w = 66, h = 44, c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true }), runs = [];
  if (img) {
    const iw = img.naturalWidth, ih = img.naturalHeight;
    g.drawImage(img, iw * 0.155, ih * 0.24, iw * 0.7, ih * 0.462, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w;) {
      const on = (X) => X < w && d[(y * w + X) * 4 + 3] > 110 && d[(y * w + X) * 4] > 100;
      if (!on(x)) { x++; continue; }
      let n = 1; const isSide = (X) => X < 15 || X > 50, side = isSide(x); while (on(x + n) && isSide(x + n) === side) n++;
      runs.push([x, y, n, side]); x += n;
    }
  }
  return { w, h, runs };
}
