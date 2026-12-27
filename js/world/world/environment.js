/* Sky, sun, day–night cycle, clouds, stars, ambient particles, night glows. */
import * as THREE from "../../vendor/three.module.min.js";
import { U, ATMOS_PARS } from "../engine/materials.js";
import { rng, clamp, lerp, smooth } from "../engine/noise.js";

/* hour, zenith, horizon, glow, glowAmt, sun colour, sun power, sky fill, ground fill, fill power, night, exposure */
const KEYS = [
  [0, 0x070f2b, 0x15264d, 0x2c4a86, 0.25, 0x8fb0ff, 0.62, 0x4a6bb5, 0x1c2747, 1.0, 1, 1.12],
  [4.6, 0x0c1a40, 0x32406f, 0x6a4a7a, 0.4, 0x9db4ff, 0.5, 0x5a72b0, 0x232c4a, 1.0, 0.95, 1.1],
  [5.9, 0x3b5fa6, 0xf3b08a, 0xff9a5a, 0.85, 0xffb27a, 1.2, 0x9db3dd, 0x6a5a5a, 1.3, 0.35, 1.04],
  [7.6, 0x3f8ad6, 0xcfe4ee, 0xffe0a8, 0.55, 0xffe2b4, 2.5, 0xb9d8f5, 0x8a8468, 1.5, 0, 1.0],
  [12, 0x2f84dd, 0xc4e6f7, 0xfff3d0, 0.35, 0xfff5e2, 3.0, 0xc4e2fa, 0x98916f, 1.6, 0, 0.98],
  [15.4, 0x3a86d4, 0xd8e6e4, 0xffe3a6, 0.5, 0xffe9bd, 2.9, 0xc0dbf2, 0x9a8c68, 1.5, 0, 1.0],
  [17.2, 0x4a7fc4, 0xffd9a0, 0xffb155, 0.85, 0xffc98a, 2.7, 0xb6c6e6, 0x9c7f62, 1.35, 0.06, 1.02],
  [18.2, 0x4b5fa8, 0xffa468, 0xff7a3c, 1.0, 0xff9a5c, 2.1, 0xa7a6d6, 0x8a6258, 1.25, 0.35, 1.05],
  [18.9, 0x2a3a7c, 0xd9718a, 0xff6a4a, 0.85, 0xe08aa0, 0.9, 0x7f86c4, 0x4c4060, 1.15, 0.72, 1.1],
  [20, 0x0e1a42, 0x2c3c70, 0x54508c, 0.35, 0x9db4ff, 0.6, 0x5571b8, 0x212b4c, 1.05, 1, 1.12],
  [24, 0x070f2b, 0x15264d, 0x2c4a86, 0.25, 0x8fb0ff, 0.62, 0x4a6bb5, 0x1c2747, 1.0, 1, 1.12],
];
const cA = new THREE.Color(), cB = new THREE.Color();
const mixc = (out, a, b, t) => out.copy(cA.set(a)).lerp(cB.set(b), t);

export const TIME_PRESETS = { morning: 8.2, noon: 12.2, golden: 17.15, sunset: 18.15, night: 21.5 };

export class Environment {
  constructor(scene, renderer) {
    this.scene = scene; this.renderer = renderer;
    this.time = 16.6; this.speed = 24 / 900; this.auto = true; // a full day lasts 15 minutes
    this.target = null;
    this.sun = new THREE.DirectionalLight(0xffffff, 2);
    this.sun.castShadow = true;
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.06;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
    scene.add(this.sun, this.sun.target, this.hemi);
    this.dir = new THREE.Vector3();
    this.shadowHalf = 60; this.shadowFocus = new THREE.Vector3(128, 16, 128);
    this.buildSky(); this.buildClouds(); this.buildMotes();
    this.apply();
  }
  setShadow(size) {
    const s = this.sun.shadow;
    if (s.mapSize.x !== size) { s.mapSize.set(size, size); if (s.map) { s.map.dispose(); s.map = null; } }
  }
  /** frame shadows around a point; `half` is the covered radius */
  focus(p, half) {
    this.shadowFocus.copy(p);
    if (Math.abs(half - this.shadowHalf) > 0.5) this.shadowHalf = half;
  }
  buildSky() {
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: true,
      uniforms: { ...U, uMoon: { value: new THREE.Vector3(0, -1, 0) }, uSunVis: { value: new THREE.Vector3(1, 1, 1) } },
      vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1. ); gl_Position = p.xyww; }`,
      fragmentShader: /* glsl */`
        varying vec3 vDir; uniform vec3 uMoon, uSunVis;
        ${ATMOS_PARS}
        float h21( vec2 p ){ p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
        // square, pixel-true celestial body
        vec2 disc( vec3 d, vec3 c, float s ) { vec3 r = normalize( cross( vec3( 0., 0., 1. ), c ) ), u = cross( c, r ); vec2 q = vec2( dot( d, r ), dot( d, u ) ) / s; return dot( d, c ) > 0. ? q : vec2( 9. ); }
        void main(){
          vec3 d = normalize( vDir );
          vec3 dd = d; dd.y = max( dd.y, -.02 );
          vec3 c = skyColor( normalize( dd ) );
          vec2 q = disc( d, uSunDir, .062 );
          float m = max( abs( q.x ), abs( q.y ) );
          float up = smoothstep( -.06, .02, d.y );
          c = mix( c, uSunVis * 1.9, ( m < 1. ? 1. : 0. ) * ( 1. - uNight ) * up );
          c += uSunVis * exp( -m * 1.1 ) * .38 * ( 1. - uNight ) * up;
          vec2 mq = disc( d, uMoon, .05 ); float mm = max( abs( mq.x ), abs( mq.y ) );
          if ( mm < 1. ) { vec2 g = floor( ( mq + 1. ) * 4. ); float cr = h21( g + 7. ) > .72 ? .78 : 1.; c = mix( c, vec3( .93, .95, 1. ) * cr * 1.25, uNight * up ); }
          c += vec3( .3, .4, .7 ) * exp( -mm * 1.3 ) * .32 * uNight * up;
          if ( d.y > 0. ) {
            vec3 a = abs( d ); vec2 uv = a.y > max( a.x, a.z ) ? d.xz / a.y : ( a.x > a.z ? d.zy / a.x + 7. : d.xy / a.z + 13. );
            vec2 cell = floor( uv * 95. ); float r = h21( cell );
            float tw = .6 + .4 * sin( uTime * ( 1. + r * 3. ) + r * 60. );
            c += step( .9925, r ) * tw * smoothstep( .5, 1., uNight ) * smoothstep( .02, .3, d.y ) * vec3( .85, .92, 1. );
          }
          gl_FragColor = vec4( c, 1. );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.sky = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), mat);
    this.sky.frustumCulled = false; this.sky.renderOrder = -10;
    this.scene.add(this.sky);
  }
  buildClouds() {
    const r = rng(4242), off = [], size = [], ctr = [];
    const add = (cx, cy, cz, s) => {
      const n = 11 + ((r() * 9) | 0);
      for (let i = 0; i < n; i++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 11 * s;
        const w = (4 + r() * 7) * s * (1 - d / (20 * s)), h = (2 + r() * 2.5 + Math.max(0, 5 - d / s) * 0.9) * s;
        off.push(Math.round(Math.cos(a) * d * 1.5), h / 2 + (r() - 0.5) * 1.2, Math.round(Math.sin(a) * d * 0.8));
        size.push(Math.round(w) + 4, h, Math.round(w * 0.8) + 4); ctr.push(cx, cy, cz);
      }
    };
    for (let i = 0; i < 44; i++) add(r() * 900 - 322, 104 + r() * 40, r() * 900 - 322, 0.9 + r() * 0.9);
    for (const [x, y, z] of [[168, 74, 232], [112, 70, 236], [142, 82, 246], [150, 58, 206]]) add(x, y, z, 0.6); // the ones the intro flies between
    const g = new THREE.InstancedBufferGeometry(), box = new THREE.BoxGeometry(1, 1, 1);
    g.index = box.index; g.setAttribute("position", box.attributes.position); g.setAttribute("normal", box.attributes.normal);
    g.setAttribute("aOff", new THREE.InstancedBufferAttribute(new Float32Array(off), 3));
    g.setAttribute("aSize", new THREE.InstancedBufferAttribute(new Float32Array(size), 3));
    g.setAttribute("aCtr", new THREE.InstancedBufferAttribute(new Float32Array(ctr), 3));
    g.instanceCount = off.length / 3;
    this.cloudMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: true,
      uniforms: { ...U, uSunCol: { value: new THREE.Color() }, uSkyCol: { value: new THREE.Color() } },
      vertexShader: /* glsl */`attribute vec3 aOff, aSize, aCtr; uniform float uTime; varying vec3 vN, vW; varying float vH;
        void main(){ vec3 c = aCtr; if ( c.y > 90. ) c.x = mod( c.x + uTime * .9 + 322., 900. ) - 322.;
          vec3 p = c + aOff + position * aSize; vN = normal; vW = p; vH = position.y + .5; gl_Position = projectionMatrix * viewMatrix * vec4( p, 1. ); }`,
      fragmentShader: /* glsl */`uniform vec3 uSunCol, uSkyCol; varying vec3 vN, vW; varying float vH;
        ${ATMOS_PARS}
        void main(){ float d = length( vW - cameraPosition );
          vec3 c = uSkyCol * ( .62 + .38 * vN.y ) + uSunCol * ( max( dot( vN, uSunDir ), 0. ) * .75 + .18 + .12 * vH );
          float back = pow( max( dot( normalize( vW - cameraPosition ), uSunDir ), 0. ), 6. ); c += uGlow * back * .35 * ( 1. - uNight );
          vec3 v = ( vW - cameraPosition ) / d; float f = 1. - exp( -pow( d * uFog * .62, 1.6 ) );
          c = mix( c, skyColor( normalize( vec3( v.x, abs( v.y ) * .5, v.z ) ) ), f );
          float far = max( abs( vW.x - 128. ), abs( vW.z - 128. ) );
          gl_FragColor = vec4( c, .9 * smoothstep( 6., 34., d ) * ( 1. - smoothstep( 400., 448., far ) ) );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.clouds = new THREE.Mesh(g, this.cloudMat); this.clouds.frustumCulled = false; this.clouds.renderOrder = 5;
    this.scene.add(this.clouds);
  }
  /** pollen by day, fireflies by night — one wrapping point cloud around the camera */
  buildMotes() {
    const n = 420, p = new Float32Array(n * 3), s = new Float32Array(n), r = rng(9);
    for (let i = 0; i < n; i++) { p[i * 3] = r() * 60; p[i * 3 + 1] = r() * 22; p[i * 3 + 2] = r() * 60; s[i] = r(); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("aSeed", new THREE.BufferAttribute(s, 1));
    this.moteMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uPx: { value: 1 } },
      vertexShader: /* glsl */`attribute float aSeed; uniform float uTime, uNight, uPx; varying float vA; varying vec3 vC;
        void main(){ vec3 b = vec3( 60., 22., 60. ); vec3 p = position + vec3( uTime * .5, sin( uTime * .4 + aSeed * 40. ) * 1.2, uTime * .28 );
          p = mod( p - cameraPosition + b * .5, b ) - b * .5 + cameraPosition; vec4 mv = viewMatrix * vec4( p, 1. ); gl_Position = projectionMatrix * mv;
          float d = -mv.z; float fly = step( aSeed, .4 ) * uNight; float day = ( 1. - smoothstep( 0., .3, uNight ) ) * step( .7, aSeed );
          vA = ( fly * ( .35 + .65 * max( 0., sin( uTime * 2.2 + aSeed * 90. ) ) ) + day * .3 ) * smoothstep( 30., 12., d ) * smoothstep( .8, 3., d ) * smoothstep( 11.5, 12.4, p.y );
          vC = mix( vec3( 1., .96, .82 ), vec3( 1., .83, .36 ), uNight ); gl_PointSize = uPx * ( fly > 0. ? 70. : 24. ) * ( .5 + aSeed ) / max( d, 1. ); }`,
      fragmentShader: `varying float vA; varying vec3 vC; void main(){ gl_FragColor = vec4( vC * vA, vA ); }`,
    });
    this.motes = new THREE.Points(g, this.moteMat); this.motes.frustumCulled = false; this.motes.renderOrder = 6; this.scene.add(this.motes);
  }
  /** one point sprite per lamp in the world, fading in at dusk */
  buildGlows(list) {
    const n = list.length, p = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n), col = new THREE.Color();
    list.forEach(([x, y, z, h, sz], i) => { p.set([x, y, z], i * 3); col.set(h); c.set([col.r, col.g, col.b], i * 3); s[i] = sz; });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("aCol", new THREE.BufferAttribute(c, 3)); g.setAttribute("aSize", new THREE.BufferAttribute(s, 1));
    this.glowMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uH: { value: 900 } },
      vertexShader: /* glsl */`attribute vec3 aCol; attribute float aSize; uniform float uNight, uH, uTime; varying vec3 vC;
        void main(){ vec4 mv = viewMatrix * vec4( position, 1. ); mv.xyz *= 1. - .6 / max( length( mv.xyz ), 1. ); gl_Position = projectionMatrix * mv; float d = -mv.z;
          vC = aCol * smoothstep( .1, .8, uNight ) * smoothstep( 420., 60., d ) * ( .92 + .08 * sin( uTime * 5. + position.x ) ); gl_PointSize = min( uH * aSize * 1.25 / max( d, 1. ), 260. ); }`,
      fragmentShader: `varying vec3 vC; void main(){ float r = length( gl_PointCoord - .5 ) * 2.; float a = pow( max( 0., 1. - r ), 2.6 ); gl_FragColor = vec4( vC * a * .7, a ); }`,
    });
    const m = new THREE.Points(g, this.glowMat); m.frustumCulled = false; m.renderOrder = 7; this.scene.add(m);
  }
  setTime(t, instant = false) { this.target = instant ? null : t; if (instant) { this.time = t; this.apply(); } }
  apply() {
    const t = ((this.time % 24) + 24) % 24; let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= t) i++;
    const a = KEYS[i], b = KEYS[i + 1], k = clamp((t - a[0]) / (b[0] - a[0])), n = (j) => lerp(a[j], b[j], k);
    mixc(U.uZenith.value, a[1], b[1], k); mixc(U.uHorizon.value, a[2], b[2], k); mixc(U.uGlow.value, a[3], b[3], k); U.uGlowAmt.value = n(4);
    mixc(this.sun.color, a[5], b[5], k); this.sun.intensity = n(6); mixc(this.hemi.color, a[7], b[7], k); mixc(this.hemi.groundColor, a[8], b[8], k); this.hemi.intensity = n(9);
    this.night = U.uNight.value = n(10); this.renderer.toneMappingExposure = n(11);
    // sun rises over the city (east) and sets behind the Communication Tower (west)
    const ang = ((t - 6) / 12) * Math.PI, el = Math.sin(ang), dir = new THREE.Vector3(Math.cos(ang), el * 0.92, 0.36).normalize();
    this.sky.material.uniforms.uMoon.value.set(-Math.cos(ang) * 0.8, Math.max(-el, 0) * 0.8 + 0.12, 0.42).normalize();
    this.sky.material.uniforms.uSunVis.value.set(this.sun.color.r, this.sun.color.g, this.sun.color.b);
    const day = el > -0.13; U.uSunDir.value.copy(day ? dir : this.sky.material.uniforms.uMoon.value);
    this.dir.copy(U.uSunDir.value); this.dir.y = Math.max(this.dir.y, 0.24); this.dir.normalize();
    // cross-fade between sun and moon so shadows never pop
    const sw = Math.min(1, Math.abs(el + 0.13) * 9); this.sun.intensity *= sw;
    U.uBlockGain.value = lerp(0.62, 1.75, this.night); U.uEmis.value = lerp(0.42, 1.55, this.night); U.uClouds.value = 0.42 * (1 - this.night);
    U.uFog.value = lerp(0.00135, 0.0021, this.night) * (this.fogScale || 1);
    this.cloudMat.uniforms.uSunCol.value.copy(this.sun.color).multiplyScalar(0.34 * Math.min(this.sun.intensity, 2.8)); this.cloudMat.uniforms.uSkyCol.value.copy(this.hemi.color).multiplyScalar(0.62 * lerp(1, 0.35, this.night));
    this.ambient = this.ambient || new THREE.Color(); this.ambient.copy(this.hemi.color).multiplyScalar(this.hemi.intensity * 0.36);
    this.sunCol = this.sunCol || new THREE.Color(); this.sunCol.copy(this.sun.color).multiplyScalar(this.sun.intensity * 0.3);
  }
  update(dt, camera) {
    if (this.target !== null) {
      let d = this.target - this.time; if (d > 12) d -= 24; if (d < -12) d += 24;
      this.time += d * (1 - Math.exp(-1.6 * dt)); if (Math.abs(d) < 0.01) this.target = null;
    } else if (this.auto) this.time = (this.time + dt * this.speed) % 24;
    this.apply();
    U.uTime.value += dt;
    // snap the shadow frustum to texels so edges do not shimmer
    const s = this.sun.shadow, h = this.shadowHalf, c = s.camera;
    if (c.right !== h) { c.left = c.bottom = -h; c.right = c.top = h; c.near = 1; c.far = 420; c.updateProjectionMatrix(); }
    const texel = (h * 2) / s.mapSize.x, f = this.shadowFocus;
    const right = new THREE.Vector3(0, 1, 0).cross(this.dir).normalize(), up = new THREE.Vector3().crossVectors(this.dir, right);
    const a = f.dot(right), b = f.dot(up), sa = Math.round(a / texel) * texel - a, sb = Math.round(b / texel) * texel - b;
    this.sun.target.position.copy(f).addScaledVector(right, sa).addScaledVector(up, sb); this.sun.position.copy(this.sun.target.position).addScaledVector(this.dir, 200); this.sun.target.updateMatrixWorld();
    this.sky.position.copy(camera.position);
  }
}
export { smooth };
