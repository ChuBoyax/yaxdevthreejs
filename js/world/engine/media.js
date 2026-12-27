/* One atlas for every picture and sign in the world: project screenshots, tech
   logos, workspace photos and pixel-type signage all draw in a single call. */
import * as THREE from "../../vendor/three.module.min.js";
import { ATMOS_PARS, U } from "./materials.js";
import { drawPixelText, textWidth } from "./pixelfont.js";

const SIZE = 2048;

export class MediaAtlas {
  constructor() {
    this.canvas = document.createElement("canvas");
    this.canvas.width = this.canvas.height = SIZE;
    this.ctx = this.canvas.getContext("2d", { willReadFrequently: false });
    this.ctx.imageSmoothingQuality = "high";
    this.x = 0; this.y = 0; this.rowH = 0;
    this.regions = {};
    this.quads = [];
  }
  alloc(w, h) {
    if (this.x + w > SIZE) { this.x = 0; this.y += this.rowH + 2; this.rowH = 0; }
    if (this.y + h > SIZE) throw new Error("media atlas full");
    const r = { x: this.x, y: this.y, w, h };
    this.x += w + 2; this.rowH = Math.max(this.rowH, h);
    return r;
  }
  image(key, img, w, h, { bg = "#0c1624", contain = false, pad = 0 } = {}) {
    if (this.regions[key]) return this.regions[key];
    const r = this.alloc(w, h), c = this.ctx;
    c.fillStyle = bg; c.fillRect(r.x, r.y, w, h);
    if (img) {
      const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
      const s = contain ? Math.min((w - pad * 2) / iw, (h - pad * 2) / ih) : Math.max(w / iw, h / ih);
      const dw = iw * s, dh = ih * s;
      c.save(); c.beginPath(); c.rect(r.x, r.y, w, h); c.clip();
      c.drawImage(img, r.x + (w - dw) / 2, contain ? r.y + (h - dh) / 2 : r.y, dw, dh);
      c.restore();
    }
    return (this.regions[key] = r);
  }
  /** pixel-type sign board; lines: string | string[] */
  sign(lines, { bg = "#16324f", fg = "#fdf3da", px = 3, pad = 4, accent = null, minW = 0, align = "center" } = {}) {
    lines = [].concat(lines);
    const key = `s:${lines.join("|")}:${bg}:${fg}:${px}:${pad}:${accent}:${minW}`;
    if (this.regions[key]) return this.regions[key];
    const tw = Math.max(...lines.map(textWidth), minW);
    const w = (tw + pad * 2) * px, h = (lines.length * 9 - 2 + pad * 2) * px;
    const r = this.alloc(w, h), c = this.ctx;
    c.fillStyle = bg; c.fillRect(r.x, r.y, w, h);
    if (accent) { c.fillStyle = accent; c.fillRect(r.x, r.y + h - px * 1.5, w, px * 1.5); }
    lines.forEach((l, i) => {
      const off = align === "center" ? (tw - textWidth(l)) / 2 : 0;
      drawPixelText(c, l, r.x + (pad + off) * px, r.y + (pad + i * 9) * px, px, fg);
    });
    return (this.regions[key] = r);
  }
  /** arbitrary painted panel */
  paint(key, w, h, fn) {
    if (this.regions[key]) return this.regions[key];
    const r = this.alloc(w, h), c = this.ctx;
    c.save(); c.translate(r.x, r.y); c.beginPath(); c.rect(0, 0, w, h); c.clip();
    fn(c, w, h); c.restore();
    return (this.regions[key] = r);
  }
  /** queue a textured quad. rot: 0 faces +z, 1 +x, 2 −z, 3 −x (or `yaw`/`pitch` in radians) */
  quad(region, x, y, z, w, h, rot = 0, { glow = 0.0, fx = 0, yaw = null, pitch = 0, light = null, spin = 0 } = {}) {
    const y0 = yaw ?? (rot * Math.PI) / 2;
    this.quads.push({ r: region, x, y, z, w, h, yaw: y0, pitch, glow, fx, light, spin });
    if (spin) this.quads.push({ r: region, x, y, z, w, h, yaw: y0 + Math.PI, pitch, glow, fx, light, spin });
  }
  finalize(grid) {
    const tex = new THREE.CanvasTexture(this.canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.flipY = false;
    tex.anisotropy = 8;
    tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
    this.texture = tex;
    this.material = new THREE.ShaderMaterial({
      uniforms: { ...U, uMap: { value: tex }, uSunCol: { value: new THREE.Color(1, 1, 1) }, uAmb: { value: new THREE.Color(1, 1, 1) } },
      vertexShader: /* glsl */`
        attribute vec3 aInfo; attribute vec2 aLit; attribute vec4 aRect; attribute vec4 aSpin; uniform float uTime;
        varying vec2 vUv; varying vec3 vInfo; varying vec2 vLit; varying vec3 vWPos; varying vec3 vN; varying vec4 vRect;
        void main(){ vUv = uv; vInfo = aInfo; vLit = aLit; vRect = aRect; vec3 p = position, nn = normal;
          if ( aSpin.w > 0. ) { float a = uTime * aSpin.w + aSpin.x, c = cos( a ), s = sin( a ); vec3 d = p - aSpin.xyz; p = aSpin.xyz + vec3( d.x * c + d.z * s, d.y + sin( uTime * 1.4 + aSpin.x ) * .07, d.z * c - d.x * s ); nn = vec3( nn.x * c + nn.z * s, nn.y, nn.z * c - nn.x * s ); }
          vN = normalize( mat3( modelMatrix ) * nn );
          vec4 w = modelMatrix * vec4( p, 1. ); vWPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uMap; uniform vec3 uSunCol, uAmb, uBlockCol; uniform float uBlockGain;
        varying vec2 vUv; varying vec3 vInfo; varying vec2 vLit; varying vec3 vWPos; varying vec3 vN; varying vec4 vRect;
        ${ATMOS_PARS}
        void main(){
          vec2 uv = vUv;
          if ( vInfo.y > .5 ) { uv.y = fract( uv.y - uTime * .05 ); }
          vec2 px = 1. / vRect.zw;
          uv = clamp( uv, px * .75, 1. - px * .75 );
          vec4 t = texture2D( uMap, ( vRect.xy + uv * vRect.zw ) / ${SIZE}. );
          vec3 lit = uAmb * ( .12 + .88 * vLit.x * vLit.x ) + uSunCol * max( dot( vN, uSunDir ), 0. ) * smoothstep( .3, .9, vLit.x )
            + uBlockCol * vLit.y * vLit.y * mix( max( uBlockGain, 1.15 ), uBlockGain, vLit.x );
          vec3 c = t.rgb * mix( lit, vec3( 1.05 ), vInfo.x );
          gl_FragColor = vec4( atmosphere( c, vWPos ), 1. );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(this.geometry(this.quads, grid), this.material);
    this.mesh.matrixAutoUpdate = false;
    return this.mesh;
  }
  geometry(quads, grid = null) {
    const n = quads.length, pos = [], nor = [], uv = [], info = [], lit = [], rect = [], spin = [], idx = [];
    const v = new THREE.Vector3(), e = new THREE.Euler(0, 0, 0, "YXZ");
    quads.forEach((q, i) => {
      e.set(q.pitch, q.yaw, 0);
      const N = new THREE.Vector3(0, 0, 1).applyEuler(e);
      const L = q.light || (grid ? grid.lightAt(q.x + N.x * 0.6, q.y, q.z + N.z * 0.6, [1, 0]) : [1, 0]);
      for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) {
        v.set(a * q.w, b * q.h, 0).applyEuler(e);
        pos.push(q.x + v.x, q.y + v.y, q.z + v.z); nor.push(N.x, N.y, N.z);
        uv.push(a + 0.5, 0.5 - b); info.push(q.glow, q.fx, 0); lit.push(L[0], L[1]);
        rect.push(q.r.x, q.r.y, q.r.w, q.r.h); spin.push(q.x, q.y, q.z, q.spin || 0);
      }
      idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute("aInfo", new THREE.Float32BufferAttribute(info, 3));
    g.setAttribute("aLit", new THREE.Float32BufferAttribute(lit, 2));
    g.setAttribute("aRect", new THREE.Float32BufferAttribute(rect, 4));
    g.setAttribute("aSpin", new THREE.Float32BufferAttribute(spin, 4));
    g.setIndex(n * 4 > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
    return g;
  }
}
