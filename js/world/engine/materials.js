/* Shared world shading. Every voxel surface uses a Lambert material patched with
   the tile array, baked light, height-aware atmosphere and a filmic grade, all
   driven by one set of uniforms that the Environment animates. */
import * as THREE from "../../vendor/three.module.min.js";
import { rng } from "./noise.js";

export const U = {
  uTiles: { value: null },
  uNoise: { value: null },
  uTime: { value: 0 },
  uSunDir: { value: new THREE.Vector3(0.5, 0.7, 0.3) },
  uZenith: { value: new THREE.Color(0x3f8fd8) },
  uHorizon: { value: new THREE.Color(0xcfe8f5) },
  uGlow: { value: new THREE.Color(0xffd9a0) },
  uGlowAmt: { value: 0.4 },
  uFog: { value: 0.0024 },
  uNight: { value: 0 },
  uBlockCol: { value: new THREE.Color(0xffb560) },
  uBlockGain: { value: 0.6 },
  uEmis: { value: 0.3 },
  uClouds: { value: 0.35 },
  uWind: { value: 1 },
  uLampPos: { value: new THREE.Vector4(0, -99, 0, 1) }, // xyz + radius
  uLampCol: { value: new THREE.Color(0x4fb6ff) },
  uFocus: { value: new THREE.Vector3() }, // what the camera is looking at (foliage fades around it)
};

/* one soft tiling noise texture: terrain tint, cloud shadows, water, waterfalls */
export function buildNoiseTexture() {
  const N = 64, r = rng(77), base = [];
  const grids = [8, 16, 32, 64].map((g) => Float32Array.from({ length: g * g }, () => r()));
  const samp = (g, n, x, y) => {
    const fx = (x / N) * n, fy = (y / N) * n, xi = Math.floor(fx), yi = Math.floor(fy);
    const u = fx - xi, v = fy - yi, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
    const at = (a, b) => g[((b + n) % n) * n + ((a + n) % n)];
    return (at(xi, yi) * (1 - su) + at(xi + 1, yi) * su) * (1 - sv) + (at(xi, yi + 1) * (1 - su) + at(xi + 1, yi + 1) * su) * sv;
  };
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const a = samp(grids[0], 8, x, y), b = samp(grids[1], 16, x, y), c = samp(grids[2], 32, x, y), d = grids[3][y * N + x];
    const i = (y * N + x) * 4;
    data[i] = (a * 0.55 + b * 0.3 + c * 0.15) * 255; // clouds / tint
    data[i + 1] = (b * 0.6 + c * 0.4) * 255;         // ripples
    data[i + 2] = d * 255;                           // white noise
    data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

/* filmic grade: soft shoulder, gentle toe, a touch of extra colour */
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
  /vec3 CustomToneMapping\( vec3 color \) \{ return color; \}/,
  `vec3 CustomToneMapping( vec3 c ) {
    c *= toneMappingExposure;
    c = max( vec3( 0. ), c );
    c = ( c * ( 2.45 * c + .1 ) ) / ( c * ( 2.3 * c + .72 ) + .2 );
    float l = dot( c, vec3( .2126, .7152, .0722 ) );
    c = mix( vec3( l ), c, 1.2 );
    return clamp( c, 0., 1. );
  }`
);

export const ATMOS_PARS = /* glsl */`
  uniform vec3 uSunDir, uZenith, uHorizon, uGlow;
  uniform float uGlowAmt, uFog, uNight, uTime;
  vec3 skyColor( vec3 dir ) {
    float h = max( dir.y, 0. );
    vec3 c = mix( uHorizon, uZenith, 1. - pow( 1. - h, 3.2 ) );
    float s = max( dot( dir, uSunDir ), 0. );
    float low = 1. - smoothstep( 0., .55, h );
    c = mix( c, uGlow, clamp( pow( s, 5. ) * uGlowAmt * ( .35 + .65 * low ), 0., 1. ) );
    return c;
  }
  vec3 atmosphere( vec3 col, vec3 wpos ) {
    vec3 v = wpos - cameraPosition;
    float d = length( v );
    vec3 dir = v / max( d, .001 );
    float f = 1. - exp( -pow( d * uFog, 1.45 ) );
    f *= mix( 1., .55, smoothstep( 14., 70., wpos.y ) );
    dir.y = abs( dir.y ) * .35;
    return mix( col, skyColor( normalize( dir ) ), clamp( f, 0., 1. ) );
  }`;

const VERT_PARS = /* glsl */`
  attribute vec4 aTex;
  attribute vec4 aCol;
  varying vec2 vTUv; varying float vLayer; varying vec3 vBaked; varying vec4 vTint; varying vec3 vWPos;
  uniform float uTime, uWind;
  #ifdef DYNLIGHT
    uniform vec2 uLight;
  #endif
`;
const FRAG_PARS = /* glsl */`
  precision highp sampler2DArray;
  uniform sampler2DArray uTiles;
  uniform sampler2D uNoise;
  uniform vec3 uBlockCol, uLampCol, uFocus;
  uniform vec4 uLampPos;
  uniform float uBlockGain, uEmis, uClouds;
  #ifdef FLASH
    uniform vec3 uFlash;
  #endif
  varying vec2 vTUv; varying float vLayer; varying vec3 vBaked; varying vec4 vTint; varying vec3 vWPos;
  ${ATMOS_PARS}
`;

/**
 * @param {object} o
 *  sway   – vertex wind for foliage
 *  flag   – cloth wave
 *  dyn    – light comes from a uniform (moving objects)
 *  fade   – screen-door fade near the camera (foliage never blocks the view)
 *  glass  – transparent pane
 */
export function voxelMaterial(o = {}) {
  const m = new THREE.MeshLambertMaterial({
    color: 0xffffff,
    transparent: !!o.glass,
    opacity: o.glass ? 0.3 : 1,
    depthWrite: !o.glass,
    side: o.double ? THREE.DoubleSide : THREE.FrontSide,
    fog: false,
  });
  const defs = {};
  if (o.sway) defs.SWAY = o.sway.toFixed(3);
  if (o.flag) defs.FLAG = 1;
  if (o.dyn) defs.DYNLIGHT = 1;
  if (o.fade) defs.FADE = 1;
  if (o.glass) defs.GLASS = 1;
  if (o.flash) defs.FLASH = 1;
  m.defines = { ...(m.defines || {}), ...defs };
  m.userData.light = { value: new THREE.Vector2(1, 0) };
  m.userData.flash = { value: new THREE.Color(0, 0, 0) };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { uLight: m.userData.light, uFlash: m.userData.flash });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\n${VERT_PARS}`)
      .replace("#include <begin_vertex>", /* glsl */`
        vec3 transformed = vec3( position );
        vec3 an = abs( normal );
        vTUv = an.x > .57 ? position.zy : ( an.y > .57 ? position.xz : position.xy );
        vLayer = aTex.x;
        vBaked = aTex.yzw / 255.;
        #ifdef DYNLIGHT
          vBaked.yz = uLight;
        #endif
        vTint = vec4( aCol.rgb * aCol.rgb, aCol.a );
        #ifdef SWAY
          #ifdef USE_INSTANCING
            vec2 seed = instanceMatrix[3].xz;
          #else
            vec2 seed = vec2( 0. );
          #endif
          float sw = max( position.y, 0. ) * SWAY * uWind;
          float ph = uTime * 1.3 + dot( seed, vec2( .11, .07 ) );
          transformed.x += ( sin( ph ) + .45 * sin( ph * 2.7 + position.z ) ) * sw;
          transformed.z += ( cos( ph * .8 ) + .35 * sin( ph * 3.1 + position.x ) ) * sw * .7;
        #endif
        #ifdef FLAG
          float fx = max( position.x, 0. );
          transformed.z += sin( position.x * 2.6 - uTime * 5. ) * fx * .13 * uWind;
          transformed.y += sin( position.x * 1.7 - uTime * 3.6 ) * fx * .035;
        #endif`)
      .replace("#include <project_vertex>", `#include <project_vertex>
        vec4 wPosV = vec4( transformed, 1. );
        #ifdef USE_INSTANCING
          wPosV = instanceMatrix * wPosV;
        #endif
        vWPos = ( modelMatrix * wPosV ).xyz;`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${FRAG_PARS}`)
      .replace("#include <map_fragment>", /* glsl */`
        #ifdef FADE
          {
            vec3 cv = vWPos - cameraPosition;
            float cd = length( cv );
            float keep = smoothstep( 1.4, 4.2, cd );
            // clear a cone between the camera and whatever it is following
            vec3 tf = uFocus - cameraPosition; float tl = length( tf );
            float along = dot( cv, tf / max( tl, .01 ) );
            float off = length( cv - tf / max( tl, .01 ) * along );
            if ( along > 0. && along < tl - .6 ) keep = min( keep, smoothstep( .7, 2.1, off ) + .12 );
            vec2 b = mod( floor( gl_FragCoord.xy ), 4. );
            float bayer = fract( ( b.x * 3. + b.y * 5. + mod( b.x * b.y, 4. ) * 2. ) / 16. + .03 );
            if ( keep < bayer ) discard;
          }
        #endif
        vec4 tx = texture( uTiles, vec3( vTUv, floor( vLayer + .5 ) ) );
        float tintN = texture2D( uNoise, vWPos.xz * .0085 ).r;
        diffuseColor.rgb *= tx.rgb * vTint.rgb * ( .9 + .2 * tintN );
        float emisMask = max( 1. - tx.a, vTint.a );`)
      .replace("#include <aomap_fragment>", /* glsl */`
        float aoF = vBaked.x, skyL = vBaked.y, blkL = vBaked.z;
        float cloudSh = 1. - uClouds * smoothstep( .5, .68, texture2D( uNoise, vWPos.xz * .0042 + vec2( uTime * .0035, uTime * .0012 ) ).r );
        reflectedLight.directDiffuse *= smoothstep( .05, .5, skyL ) * mix( 1., aoF, .45 ) * cloudSh;
        reflectedLight.indirectDiffuse *= ( .1 + .9 * skyL * skyL ) * aoF;
        reflectedLight.indirectDiffuse += diffuseColor.rgb * mix( vec3( .98, .86, .68 ), uBlockCol, .25 + .75 * skyL ) * ( blkL * blkL * mix( max( uBlockGain, 1.15 ), uBlockGain, skyL ) ) * mix( 1., aoF, .7 );
        {
          vec3 lv = uLampPos.xyz - vWPos; float ld = length( lv );
          float la = max( 0., 1. - ld / uLampPos.w );
          reflectedLight.indirectDiffuse += diffuseColor.rgb * uLampCol * la * la;
        }
        totalEmissiveRadiance += diffuseColor.rgb * emisMask * uEmis;
        #ifdef FLASH
          totalEmissiveRadiance += uFlash;
        #endif
        #ifdef GLASS
          vec3 gv = normalize( vWPos - cameraPosition );
          float fr = pow( 1. - abs( dot( gv, normalize( vNormalW ) ) ), 3. );
          totalEmissiveRadiance += skyColor( normalize( vec3( gv.x, abs( gv.y ) + .1, gv.z ) ) ) * ( .1 + .55 * fr );
          diffuseColor.a = mix( .2, .62, fr );
        #endif`)
      .replace("#include <opaque_fragment>", "#include <opaque_fragment>\n gl_FragColor.rgb = atmosphere( gl_FragColor.rgb, vWPos );");
    if (o.glass) {
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vNormalW;")
        .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n vNormalW = normal;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vNormalW;");
    }
  };
  const key = `yax:${Object.entries(defs).map(([k, v]) => k + v).join(",")}`;
  m.customProgramCacheKey = () => key;
  return m;
}

/** soft unlit material for glows, holograms and beams */
export function glowMaterial(opts = {}) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { ...U, uColor: { value: new THREE.Color(opts.color ?? 0x59c6ff) }, uAlpha: { value: opts.alpha ?? 0.6 } },
    vertexShader: /* glsl */`varying vec2 vUv; varying vec3 vWPos;
      void main(){ vUv = uv; vec4 w = modelMatrix * vec4( position, 1. ); vWPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: opts.fragment || /* glsl */`
      uniform vec3 uColor; uniform float uAlpha, uTime; varying vec2 vUv;
      void main(){ float a = pow( 1. - vUv.y, 1.6 ) * uAlpha * ( .85 + .15 * sin( uTime * 3. + vUv.y * 20. ) ); gl_FragColor = vec4( uColor * a, a ); }`,
  });
}
