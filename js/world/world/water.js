/* Ocean + river (one plane, coloured by the real seabed depth), still pools,
   the waterfall, and splash droplets. */
import * as THREE from "../../vendor/three.module.min.js";
import { U, ATMOS_PARS } from "../engine/materials.js";
import { W, D, SEA, SEA_SURFACE } from "../engine/grid.js";
import { WATERFALL } from "./layout.js";
import { rng } from "../engine/noise.js";

export class Water {
  constructor(scene, grid) {
    this.scene = scene;
    // depth field: 0 at the shore → 1 in deep water, blurred for soft gradients
    const src = new Float32Array(W * D), px = new Uint8Array(W * D * 4);
    for (let i = 0; i < W * D; i++) src[i] = Math.max(0, Math.min(1, (SEA - grid.height[i]) / 9));
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      let s = 0, n = 0, land = 0;
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const X = x + a, Z = z + b; if (X < 0 || Z < 0 || X >= W || Z >= D) { s += 1; n++; continue; } s += src[Z * W + X]; n++; if (src[Z * W + X] <= 0.001) land++; }
      const i = (z * W + x) * 4, edge = Math.min(x, z, W - 1 - x, D - 1 - z) / 14; px[i] = Math.max(s / n, 1 - Math.min(1, edge)) * 255; px[i + 1] = (land / n) * 255; px[i + 3] = 255;
    }
    const tex = new THREE.DataTexture(px, W, D, THREE.RGBAFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
    this.uniforms = { ...U, uDepth: { value: tex }, uSunCol: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() }, uQual: { value: 1 } };
    const common = /* glsl */`
      uniform sampler2D uNoise, uDepth; uniform vec3 uSunCol, uAmb; uniform float uQual; varying vec3 vW;
      ${ATMOS_PARS}
      float N( vec2 p ){ return texture2D( uNoise, p ).g; }`;
    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: true, uniforms: this.uniforms,
      vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4( position, 1. ); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: common + /* glsl */`
        void main(){
          vec3 vv = vW - cameraPosition; float dist = length( vv ); vec3 v = vv / dist;
          vec2 g = floor( vW.xz * 4. ) / 4.;                       // quarter-block pixels keep it voxel
          float far = smoothstep( 60., 240., dist ); vec2 q = mix( g, vW.xz, far );
          vec2 uv = vW.xz / 256.; bool inside = uv.x > 0. && uv.y > 0. && uv.x < 1. && uv.y < 1.;
          vec4 dm = inside ? texture2D( uDepth, uv ) : vec4( 1., 0., 0., 1. ); float dep = dm.r, land = dm.g;
          float n1 = N( q * .021 + vec2( uTime * .011, uTime * .006 ) ), n2 = N( q * .047 - vec2( uTime * .013, -uTime * .008 ) ), n3 = N( q * .0058 + uTime * .0015 );
          float wave = n1 * .6 + n2 * .4;
          vec3 shallow = vec3( .16, .72, .68 ), mid = vec3( .035, .4, .54 ), deep = vec3( .012, .15, .33 );
          vec3 c = mix( shallow, mid, smoothstep( .05, .42, dep ) ); c = mix( c, deep, smoothstep( .4, 1., dep ) );
          c *= .84 + .34 * n3; c += shallow * smoothstep( .56, .66, wave ) * .2 * ( 1. - far * .6 );
          vec3 lit = uAmb * 1.15 + uSunCol * .95; c *= lit;
          // pseudo normal → sky reflection and sun sparkle
          float e = .035; vec3 nn = normalize( vec3( ( N( q * .047 + vec2( e, 0. ) + uTime * .01 ) - n2 ) * .8, 1., ( N( q * .047 + vec2( 0., e ) + uTime * .01 ) - n2 ) * .8 ) );
          float fr = pow( 1. - max( -v.y, 0. ), 4.2 ); vec3 r = reflect( v, nn ); r.y = abs( r.y ); c = mix( c, skyColor( normalize( r ) ), clamp( .06 + fr * .72, 0., .82 ) );
          float sp = pow( max( dot( r, uSunDir ), 0. ), 90. ); c += uSunCol * ( sp * 1.5 * step( .5, wave ) + sp * .35 );
          // shoreline: animated foam bands
          float band = sin( ( 1. - land ) * 16. + dep * 34. - uTime * 1.5 + n2 * 7. );
          float foam = land > .02 ? smoothstep( .55, .8, band ) * smoothstep( .02, .2, land ) * step( .38, n1 ) : 0.; foam = max( foam, step( .44, land + ( n2 - .5 ) * .35 ) * .85 );
          c = mix( c, ( uAmb * 1.3 + uSunCol * 1.1 ) * vec3( .94, .98, 1. ), foam * .75 );
          float a = mix( .62, .95, smoothstep( .04, .5, dep ) ); a = max( a, foam * .85 ); a = max( a, fr * .9 );
          gl_FragColor = vec4( atmosphere( c, vW ), a );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    this.sea.position.set(128, SEA_SURFACE, 128); this.sea.frustumCulled = false; this.sea.renderOrder = 1; scene.add(this.sea);
    this.poolMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: this.uniforms,
      vertexShader: `attribute float aStill; varying float vS; varying vec3 vW; varying vec2 vUv; void main(){ vUv = uv; vS = aStill; vec4 w = modelMatrix * vec4( position, 1. ); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: common + /* glsl */`varying float vS; varying vec2 vUv;
        void main(){ vec3 v = normalize( vW - cameraPosition ); vec2 g = floor( vW.xz * 5. ) / 5.; float n = N( g * .06 + uTime * .02 * ( 1. - vS * .8 ) ), k = N( g * .1 - uTime * .03 * ( 1. - vS * .8 ) );
          vec3 c = mix( vec3( .06, .5, .62 ), vec3( .32, .8, .84 ), smoothstep( .45, .62, n * .5 + k * .5 ) ) * ( uAmb * 1.15 + uSunCol * .9 ); c += vec3( .05, .3, .5 ) * uNight * .5 * ( 1. - vS );
          float fr = pow( 1. - max( -v.y, 0. ), 3. ); vec3 r = v; r.y = abs( r.y ); c = mix( c, skyColor( r ), .12 + fr * .6 );
          gl_FragColor = vec4( atmosphere( c, vW ), mix( .78, .5 + fr * .4, vS ) );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
  }
  /** flat pools: fountain tiers, paddies, the pond above the falls */
  addPools(list) {
    const pos = [], uv = [], st = [], idx = [];
    const quad = (x0, y, z0, x1, z1, s) => { const i = pos.length / 3; pos.push(x0, y, z0, x0, y, z1, x1, y, z1, x1, y, z0); uv.push(0, 0, 0, 1, 1, 1, 1, 0); st.push(s, s, s, s); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    for (const p of list) {
      if (p.round) for (let a = -5; a < 5; a++) { const w = Math.sqrt(Math.max(0, p.round * p.round - (a + 0.5) ** 2)); if (w > 0.3) quad(p.x - w, p.y, p.z + a, p.x + w, p.z + a + 1, 0); }
      else quad(p.x - p.w / 2, p.y, p.z - p.d / 2, p.x + p.w / 2, p.z + p.d / 2, p.still ? 1 : 0);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("aStill", new THREE.Float32BufferAttribute(st, 1)); g.setIndex(idx);
    const m = new THREE.Mesh(g, this.poolMat); m.renderOrder = 2; this.scene.add(m);
  }
  buildFalls(sprays) {
    const wf = WATERFALL, h = wf.top - wf.bottom + 0.6;
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.uniforms,
      vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4( position, 1. ); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */`uniform sampler2D uNoise; uniform vec3 uSunCol, uAmb; varying vec2 vUv; varying vec3 vW;
        ${ATMOS_PARS}
        void main(){ vec2 p = floor( vec2( vW.x, vW.y ) * 4. ) / 4.; float n = texture2D( uNoise, vec2( p.x * .09, p.y * .013 + uTime * .16 ) ).g, k = texture2D( uNoise, vec2( p.x * .21 + .3, p.y * .03 + uTime * .3 ) ).b;
          float foam = smoothstep( .48, .62, n ) * .7 + step( .8, k ) * .35 + smoothstep( .16, 0., vUv.y ) * .7; float edge = smoothstep( 0., .12, vUv.x ) * smoothstep( 1., .88, vUv.x );
          vec3 c = mix( vec3( .18, .62, .74 ), vec3( .95, 1., 1. ), clamp( foam, 0., 1. ) ) * ( uAmb * 1.25 + uSunCol * .75 );
          gl_FragColor = vec4( atmosphere( c, vW ), ( .72 + foam * .25 ) * ( .35 + .65 * step( .35, edge + k * .5 ) ) );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    for (const [w, off, y] of [[wf.w, 0.45, 0], [wf.w - 1.4, 0.95, -0.4]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(wf.x, wf.bottom + h / 2 + y - 0.3, wf.z + off); m.renderOrder = 3; this.scene.add(m); }
    this.addPools([{ x: wf.x, y: wf.top + 0.28, z: wf.z - 7.4, w: 5, d: 16 }]);
    // ballistic droplets (fountain + plunge pool), all on the GPU
    const r = rng(31), org = [], vel = [], seed = [];
    for (const s of [...sprays, { x: wf.x, y: wf.bottom, z: wf.z + 1.6, r: 3.2, up: 2.4, n: 150, wide: 2.3 }]) for (let i = 0; i < s.n; i++) { const a = r() * Math.PI * 2, q = Math.sqrt(r()) * s.r; org.push(s.x + (s.wide ? (r() - 0.5) * 2 * s.wide : 0), s.y, s.z); vel.push(Math.cos(a) * q * 0.75, s.up * (1.6 + r() * 0.8), Math.sin(a) * q * 0.75); seed.push(r()); }
    const g = new THREE.InstancedBufferGeometry(), b = new THREE.BoxGeometry(0.13, 0.13, 0.13); g.index = b.index; g.setAttribute("position", b.attributes.position); g.setAttribute("aO", new THREE.InstancedBufferAttribute(new Float32Array(org), 3)); g.setAttribute("aV", new THREE.InstancedBufferAttribute(new Float32Array(vel), 3)); g.setAttribute("aS", new THREE.InstancedBufferAttribute(new Float32Array(seed), 1)); g.instanceCount = seed.length;
    this.drops = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: `attribute vec3 aO, aV; attribute float aS; uniform float uTime; varying vec3 vW; void main(){ float t = fract( uTime * ( .55 + aS * .25 ) + aS * 7. ) * 1.25; vec3 p = aO + aV * t + vec3( 0., -5.4 * t * t, 0. ) + position * ( 1.15 - t * .6 ); vW = p; gl_Position = projectionMatrix * viewMatrix * vec4( p, 1. ); }`,
      fragmentShader: `uniform vec3 uSunCol, uAmb; varying vec3 vW; ${ATMOS_PARS} void main(){ gl_FragColor = vec4( atmosphere( vec3( .82, .95, 1. ) * ( uAmb * 1.3 + uSunCol * .9 ), vW ), 1. );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })); this.drops.frustumCulled = false; this.scene.add(this.drops);
  }
  update(env) { this.uniforms.uSunCol.value.copy(env.sunCol); this.uniforms.uAmb.value.copy(env.ambient); }
}
