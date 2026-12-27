/* Keyframe track with shape-preserving cubic interpolation (PCHIP): the camera
   glides through every key and never overshoots into a wall between two keys. */
export class Track {
  /** keys: [t, px,py,pz, lx,ly,lz] */
  constructor(keys) {
    this.k = keys; const n = keys.length, D = keys[0].length - 1; this.m = keys.map(() => new Float64Array(D));
    for (let d = 0; d < D; d++) { const s = []; for (let i = 0; i < n - 1; i++) s.push((keys[i + 1][d + 1] - keys[i][d + 1]) / (keys[i + 1][0] - keys[i][0]));
      for (let i = 0; i < n; i++) { if (i === 0 || i === n - 1) { this.m[i][d] = 0; continue; } const a = s[i - 1], b = s[i]; if (a * b <= 0) { this.m[i][d] = 0; continue; } const h0 = keys[i][0] - keys[i - 1][0], h1 = keys[i + 1][0] - keys[i][0], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; this.m[i][d] = (w1 + w2) / (w1 / a + w2 / b); } }
    this.D = D; this.out = new Float64Array(D);
  }
  at(t) { const K = this.k; let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], u = Math.min(1, Math.max(0, (t - a[0]) / h)), u2 = u * u, u3 = u2 * u; for (let d = 0; d < this.D; d++) this.out[d] = (2 * u3 - 3 * u2 + 1) * a[d + 1] + (u3 - 2 * u2 + u) * h * this.m[i][d] + (-2 * u3 + 3 * u2) * b[d + 1] + (u3 - u2) * h * this.m[i + 1][d]; return this.out; }
}
