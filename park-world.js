import * as T from 'three'
import { limitParkShadows } from './park-shadows.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { group, box, disc, ball, paint } from './art.js'
import { createInstancedBatch } from './world-stream.js'
import { ISLAND_RADIUS, PLAZA_SPOTS, KART_TRACK, ZONES } from './park-layout.js'

/**
 * Merges static untextured MeshStandardMaterial meshes across the park by (material, castShadow)
 * while preserving every dynamic/animated/clickable subtree (tagged with userData.dynamic = true).
 * Keep indexed triangles indexed, including when combining with non-indexed shapes.
 */
export function mergeStaticParkMeshes(root, rigidParts = []) {
  root.updateMatrixWorld(true)
  // A moving ride can still batch the rigid pieces attached to its seat.
  // Keep its anchor, glass, moving descendants and interaction nodes intact.
  const rigid = new Set(rigidParts)
  const buckets = new Map()

  function hasDynamicAncestor(obj) {
    let cur = obj
    while (cur) {
      if (cur.userData?.dynamic) return true
      cur = cur.parent
    }
    return false
  }

  root.traverse(obj => {
    if (!obj.isMesh || obj.isInstancedMesh || obj.isSkinnedMesh) return
    const local = rigid.has(obj.parent) && !obj.children.length && !obj.userData.dynamic
    if (!local && hasDynamicAncestor(obj)) return
    const parent = local ? obj.parent : root
    const mat = obj.material
    if (!mat || Array.isArray(mat) || !mat.isMeshStandardMaterial) return
    if (mat.transparent || mat.map || mat.bumpMap || mat.normalMap) return
    const geo = obj.geometry
    if (!geo || !geo.attributes?.position) return
    const key = `${parent.id}_${mat.id}_${obj.castShadow ? 1 : 0}_${obj.receiveShadow ? 1 : 0}`
    if (!buckets.has(key)) buckets.set(key, { parent, mat, cast: obj.castShadow, recv: obj.receiveShadow, list: [] })
    buckets.get(key).list.push(obj)
  })

  for (const { parent, mat, cast, recv, list } of buckets.values()) {
    if (list.length < 2) continue
    const geos = []
    for (const mesh of list) {
      const g = mesh.geometry.clone()
      g.applyMatrix4(parent === root ? mesh.matrixWorld : mesh.matrix)
      // Keep only position + normal so mergeGeometries never mismatches UV/tangent attributes
      for (const attr of Object.keys(g.attributes)) {
        if (attr !== 'position' && attr !== 'normal') g.deleteAttribute(attr)
      }
      if (!g.attributes.normal) g.computeVertexNormals()
      if (!g.index) {
        const count = g.attributes.position.count
        const indices = count > 65535 ? new Uint32Array(count) : new Uint16Array(count)
        for (let i = 0; i < count; i++) indices[i] = i
        g.setIndex(new T.BufferAttribute(indices, 1))
      }
      geos.push(g)
    }
    const merged = mergeGeometries(geos, false)
    geos.forEach(g => g.dispose())
    if (!merged) continue
    const batch = new T.Mesh(merged, mat)
    batch.castShadow = cast
    batch.receiveShadow = recv
    parent.add(batch)
    for (const mesh of list) mesh.removeFromParent()
  }
}

const { sin, cos, PI, hypot, atan2, max, min, abs } = Math
const tau = PI * 2

export const TIME_MODES = [
  {
    id: 'day', label: '晴天', icon: '☀',
    horizon: 0xc2f0ff, zenith: 0x3b9cf2, fog: 0xb6e8ff, fogDensity: 0.0034,
    sun: 0xfff0cf, sunIntensity: 2.35, sunPos: [-42, 68, 34],
    hemiSky: 0xf4f8ff, hemiGround: 0xdca580, hemiIntensity: 1.12,
    glint: 0xfff4ca, night: 0, neon: 0.45,
    seaShallow: 0x38d7c6, seaDeep: 0x1678c4, seaFoam: 0xeaffff
  },
  {
    id: 'sunset', label: '晚霞', icon: '🌅',
    horizon: 0xffb77c, zenith: 0x7e5499, fog: 0xf6a98b, fogDensity: 0.0042,
    sun: 0xffb366, sunIntensity: 2.55, sunPos: [-58, 24, -44],
    hemiSky: 0xffd5e0, hemiGround: 0xc6886c, hemiIntensity: 1.05,
    glint: 0xffb04b, night: 0.25, neon: 1.05,
    seaShallow: 0x57a9a8, seaDeep: 0x454f94, seaFoam: 0xffe4c4
  },
  {
    id: 'night', label: '星夜', icon: '🌙',
    horizon: 0x0d1538, zenith: 0x030512, fog: 0x080f28, fogDensity: 0.0031,
    sun: 0x8db4ff, sunIntensity: 0.56, sunPos: [34, 60, -48],
    hemiSky: 0x3b549c, hemiGround: 0x1a1434, hemiIntensity: 0.44,
    glint: 0xe6f2ff, night: 1.0, neon: 3.5,
    seaShallow: 0x0d3d5e, seaDeep: 0x050c24, seaFoam: 0x62b2e0
  }
]

const SKY_VERT = `
  varying vec3 vWorld;
  void main(){
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const SKY_FRAG = `
  varying vec3 vWorld;
  uniform vec3 uHorizon, uZenith, uGlint, uSunDir;
  uniform float uTime, uNight;

  float hash2(vec2 p){
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float vnoise(vec2 p){
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash2(i);
    float b = hash2(i + vec2(1.0, 0.0));
    float c = hash2(i + vec2(0.0, 1.0));
    float d = hash2(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  float fbm(vec2 p){
    float v = 0.0, amp = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for(int i = 0; i < 4; i++){
      v += amp * vnoise(p);
      p = rot * p * 2.03 + vec2(13.7, 7.3);
      amp *= 0.5;
    }
    return v;
  }

  void main(){
    vec3 dir = normalize(vWorld - cameraPosition);
    vec3 sunDir = normalize(uSunDir);
    vec3 col = mix(uHorizon, uZenith, smoothstep(-0.08, 0.50, dir.y));

    float d = distance(sunDir, dir);

    // Day / Sunset solar disc & warm scatter (fades gracefully out at night)
    float dayWeight = 1.0 - smoothstep(0.35, 0.78, uNight);
    col += uGlint * ((1.0 - smoothstep(0.036, 0.048, d)) * 1.15 + 0.30 * exp(-7.5 * d)) * dayWeight;

    // Night sky: Diagonal Milky Way Nebula Band + Textured Luminous Full Moon + Subtle Aurora
    if(uNight > 0.05){
      float skyMask = smoothstep(-0.02, 0.16, dir.y);

      // 1. Diagonal Milky Way Galactic Band (tilted ~38 deg across zenith)
      vec3 gUp = normalize(vec3(0.42, 0.72, 0.55));
      vec3 gRight = normalize(cross(vec3(0.0, 1.0, 0.0), gUp));
      vec3 gFwd = cross(gUp, gRight);
      float gLat = dot(dir, gUp);
      float gLon = atan(dot(dir, gFwd), dot(dir, gRight));

      float bandCore = exp(-gLat * gLat * 14.5);
      float bandWide = exp(-gLat * gLat * 4.2);
      vec2 mwUv = vec2(gLon * 2.4, gLat * 5.2);
      float dustA = fbm(mwUv + vec2(1.4, -0.8));
      float dustB = fbm(mwUv * 2.35 + vec2(4.2, 2.9));
      float rift = smoothstep(0.38, 0.74, fbm(mwUv * 1.85 + vec2(-2.5, 1.1)));
      float mwDensity = (bandWide * 0.42 * dustA + bandCore * 0.95 * dustB * (1.0 - rift * 0.55)) * skyMask;
      vec3 mwCol = mix(vec3(0.24, 0.34, 0.64), vec3(0.72, 0.78, 0.98), clamp(dustB * 1.15, 0.0, 1.0));
      mwCol += vec3(0.20, 0.12, 0.32) * bandCore * (1.0 - dustA);
      col += mwCol * mwDensity * 0.52 * uNight;

      // 2. Realistic Luminous Full Moon with Lunar Maria & Dual Rayleigh Halos
      vec3 moonDir = normalize(vec3(0.36, 0.62, -0.69));
      float mCos = dot(dir, moonDir);
      float mAng = acos(clamp(mCos, -1.0, 1.0));
      float moonR = 0.044;
      // Soft wide outer moonlit atmosphere glow + crisp inner lunar corona
      col += vec3(0.28, 0.44, 0.76) * exp(-mAng * 5.2) * 0.38 * uNight;
      col += vec3(0.72, 0.84, 1.00) * exp(-mAng * 22.0) * 0.55 * uNight;
      if(mAng < moonR * 1.25){
        vec3 mRight = normalize(cross(vec3(0.0, 1.0, 0.0), moonDir));
        vec3 mUp = cross(moonDir, mRight);
        vec2 mUv = vec2(dot(dir, mRight), dot(dir, mUp)) / moonR;
        float r2 = dot(mUv, mUv);
        float discMask = 1.0 - smoothstep(0.86, 1.04, sqrt(r2));
        float maria = fbm(mUv * 2.8 + vec2(2.3, 4.1));
        float crater = vnoise(mUv * 8.5 + vec2(-1.4, 3.2));
        float limb = sqrt(max(0.0, 1.0 - r2 * 0.72));
        vec3 moonSurf = mix(vec3(0.76, 0.80, 0.88), vec3(1.0, 0.98, 0.90), smoothstep(0.28, 0.72, maria * 0.8 + crater * 0.2));
        moonSurf *= (0.76 + 0.28 * limb);
        col = mix(col, moonSurf * 1.25, discMask * uNight);
      }

      // 3. Delicate high-sky emerald-violet aurora shimmer
      float aur = sin(dir.x * 6.2 + uTime * 0.32 + fbm(dir.xz * 2.5) * 2.2) * cos(dir.z * 4.5 - uTime * 0.24);
      float aurBand = smoothstep(0.20, 0.44, dir.y) * smoothstep(0.70, 0.34, dir.y) * smoothstep(0.22, 0.92, aur);
      col += vec3(0.10, 0.38, 0.56) * aurBand * 0.18 * uNight;
    }

    // 4. Soft Drifting Layered Sky Clouds (white by day, rose-gold sunset, moonlit silver-blue at night)
    if(dir.y > 0.02){
      vec2 cUv = dir.xz / (dir.y + 0.26);
      vec2 drift = vec2(uTime * 0.0085, uTime * 0.0042);
      float c1 = fbm(cUv * 1.15 + drift);
      float c2 = fbm(cUv * 2.45 - drift * 1.3 + vec2(3.1, 1.7));
      float cloud = smoothstep(0.46, 0.78, c1 * 0.68 + c2 * 0.32);
      float horizonFade = smoothstep(0.02, 0.22, dir.y) * smoothstep(0.95, 0.45, dir.y);
      float cloudAlpha = cloud * horizonFade;
      vec3 dayCloud = mix(vec3(0.96, 0.98, 1.0), uHorizon * 1.08, 0.22);
      vec3 nightCloud = mix(vec3(0.08, 0.13, 0.28), vec3(0.24, 0.34, 0.56), smoothstep(0.4, 0.9, c2));
      // Subtle moonlit silver rim on night clouds near the moon
      float moonNear = exp(-distance(normalize(vec3(0.36, 0.62, -0.69)), dir) * 3.8);
      nightCloud += vec3(0.32, 0.46, 0.72) * moonNear * 0.52;
      vec3 cloudCol = mix(dayCloud, nightCloud, uNight);
      col = mix(col, cloudCol, cloudAlpha * mix(0.48, 0.18, uNight));
    }

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`

const STAR_VERT = `
  attribute float aSize;
  attribute float aPhase;
  attribute float aBright;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vBright;
  uniform float uTime;
  uniform float uNight;
  uniform float uPixelRatio;
  void main(){
    vColor = aColor;
    vBright = aBright;
    float twinkle = 0.72 + 0.28 * sin(uTime * (1.35 + aPhase * 0.45) + aPhase * 62.83);
    vAlpha = uNight * twinkle * (0.35 + 0.65 * aBright);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = aSize * uPixelRatio * (0.75 + 0.35 * twinkle);
  }
`

const STAR_FRAG = `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vBright;
  void main(){
    if(vAlpha < 0.01) discard;
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if(d > 0.5) discard;
    // Soft luminous core + delicate airglow halo
    float core = exp(-d * d * 42.0);
    float halo = exp(-d * 6.5) * 0.42;
    // Delicate 4-point star diffraction cross spikes ONLY on top-magnitude bright stars
    float spikeH = exp(-abs(uv.y) * 30.0) * exp(-abs(uv.x) * 5.2);
    float spikeV = exp(-abs(uv.x) * 30.0) * exp(-abs(uv.y) * 5.2);
    float spikes = (spikeH + spikeV) * smoothstep(0.76, 1.0, vBright) * 0.52;
    float lum = (core + halo + spikes) * vAlpha;
    gl_FragColor = vec4(vColor * (1.0 + core * 0.55), clamp(lum, 0.0, 1.0));
  }
`

const SEA_VERT = `
  varying vec3 vWorld;
  void main(){
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const SEA_FRAG = `
  varying vec3 vWorld;
  uniform float uTime;
  uniform vec3 uShallow, uDeep, uFoam, uHorizon, uSunDir, uGlint;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  void main(){
    vec2 p = vWorld.xz;
    float r = length(p);
    float edge = max(0.0, r - 107.0);
    float swell = noise(p * 0.085 + vec2(uTime * 0.22, uTime * 0.17));
    float ripple = noise(p * 0.28 - vec2(uTime * 0.45, -uTime * 0.31) + swell * 1.4);
    float microA = noise(p * 0.78 + vec2(uTime * 0.85, -uTime * 0.62));
    float microB = noise(p * 1.35 - vec2(uTime * 1.15, uTime * 0.92));
    // Lush turquoise-emerald coastal shallows transitioning smoothly into deep sapphire sea
    float depth = smoothstep(0.5, 42.0, edge + swell * 5.5);
    vec3 col = mix(uShallow, uDeep, depth);
    col *= 0.86 + 0.14 * swell + 0.11 * ripple;
    // Soft sun-dappled wave crest sheen across open bay
    float crest = smoothstep(0.62, 0.92, ripple * 0.6 + microA * 0.4) * (1.0 - smoothstep(145.0, 250.0, r));
    col = mix(col, uFoam, crest * 0.14);
    float shoreFoam = (1.0 - smoothstep(0.0, 5.2, edge + sin(uTime * 2.2 + r * 0.4) * 1.4)) * (0.55 + 0.45 * ripple);
    col = mix(col, uFoam, shoreFoam * 0.72);
    vec3 v = normalize(cameraPosition - vWorld);
    float fresnel = pow(1.0 - max(0.0, v.y), 3.4);
    col = mix(col, uHorizon, fresnel * 0.42);
    vec3 sunN = normalize(uSunDir);
    vec3 wNorm = normalize(vec3((ripple - 0.5) * 0.24 + (microA - 0.5) * 0.14, 1.0, (swell - 0.5) * 0.24 + (microB - 0.5) * 0.14));
    vec3 refl = reflect(-sunN, wNorm);
    float broadSpec = pow(max(0.0, dot(refl, v)), 22.0);
    // Shimmering sunlight wave sparkle glints dancing across water ripples!
    float glintCell = pow(max(0.0, dot(refl, v)), 88.0) * smoothstep(0.45, 0.88, microA * 0.55 + microB * 0.45);
    float sparklePin = pow(clamp(microA * microB * 1.45, 0.0, 1.0), 5.5) * smoothstep(0.15, 0.85, max(0.0, dot(normalize(vec3(sunN.x, 0.35, sunN.z)), normalize(vec3(v.x, 0.35, v.z))))) * 0.55;
    col += uGlint * (broadSpec * 0.48 + glintCell * 1.35 + sparklePin * 0.42);
    float distFade = smoothstep(160.0, 315.0, r);
    col = mix(col, uHorizon, distFade * 0.84);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`

function makePlazaTexture() {
  const tex = paint(c => {
    c.fillStyle = '#ffe2ab'
    c.fillRect(0, 0, 512, 512)
    c.translate(256, 256)
    const rings = [245, 210, 165, 115, 68]
    const cols = ['#ffd28c', '#fff0c8', '#ffe0a3', '#fff5d8', '#ffc677']
    rings.forEach((r, i) => {
      c.beginPath(); c.arc(0, 0, r, 0, tau); c.fillStyle = cols[i]; c.fill()
    })
    // Starburst mosaic rays
    c.strokeStyle = '#e7a960'
    c.lineWidth = 3
    for (let i = 0; i < 16; i++) {
      const a = i * tau / 16
      c.beginPath(); c.moveTo(cos(a) * 68, sin(a) * 68); c.lineTo(cos(a) * 244, sin(a) * 244); c.stroke()
    }
    // 8-point star center
    c.fillStyle = '#ff8b78'
    c.beginPath()
    for (let i = 0; i < 16; i++) {
      const a = i * tau / 16
      const r = i % 2 === 0 ? 112 : 66
      c.lineTo(cos(a) * r, sin(a) * r)
    }
    c.closePath(); c.fill()
    c.beginPath(); c.arc(0, 0, 56, 0, tau); c.fillStyle = '#fff5d8'; c.fill()
  })
  return tex
}

function makeLawnTexture() {
  const tex = paint(c => {
    c.fillStyle = '#8ad367'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 900; i++) {
      const x = (i * 197.3) % 512, y = (i * 311.7) % 512
      const r = 6 + (i % 14)
      c.fillStyle = i % 3 === 0 ? '#7cc85a' : i % 3 === 1 ? '#9ae076' : '#a6e582'
      c.globalAlpha = 0.28
      c.beginPath(); c.arc(x, y, r, 0, tau); c.fill()
    }
    c.globalAlpha = 1
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(16, 16)
  return tex
}

function makeSignTexture(title, lines, accent = '#ff6b84') {
  return paint(c => {
    c.fillStyle = '#fff8e2'
    c.fillRect(0, 0, 512, 512)
    c.strokeStyle = accent
    c.lineWidth = 22
    c.strokeRect(20, 20, 472, 472)
    c.fillStyle = accent
    c.fillRect(20, 20, 472, 118)
    c.fillStyle = '#ffffff'
    c.font = 'bold 54px "Microsoft YaHei", sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(title, 256, 82)
    c.fillStyle = '#4c3222'
    c.font = 'bold 36px "Microsoft YaHei", sans-serif'
    lines.forEach((ln, i) => c.fillText(ln, 256, 205 + i * 76))
  })
}

export function buildParkWorld(scene, world, sun, hemi) {
  const neonMaterials = []
  const lampBulbs = []
  const occluders = []

  // ===== 1. Procedural Sky Dome =====
  const skyUniforms = {
    uHorizon: { value: new T.Color(TIME_MODES[0].horizon) },
    uZenith: { value: new T.Color(TIME_MODES[0].zenith) },
    uGlint: { value: new T.Color(TIME_MODES[0].glint) },
    uSunDir: { value: new T.Vector3(...TIME_MODES[0].sunPos).normalize() },
    uTime: { value: 0 },
    uNight: { value: 0 }
  }
  const skyDome = new T.Mesh(
    new T.SphereGeometry(360, 32, 20),
    new T.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      uniforms: skyUniforms,
      side: T.BackSide,
      depthWrite: false,
      fog: false
    })
  )
  // Draw opaque terrain top-down, then ocean and sky. Existing depth can
  // reject covered pixels before their procedural shaders run. Transparent
  // effects (including the stars and sunset) still draw after this pass.
  skyDome.renderOrder = 100
  scene.add(skyDome)

  // ===== 1B. Natural Organic Multi-Magnitude Starfield (2200 Stars, Zero Grid Pattern!) =====
  const STAR_COUNT = 2200
  const starPos = new Float32Array(STAR_COUNT * 3)
  const starSize = new Float32Array(STAR_COUNT)
  const starPhase = new Float32Array(STAR_COUNT)
  const starBright = new Float32Array(STAR_COUNT)
  const starColor = new Float32Array(STAR_COUNT * 3)
  let sSeed = 20261219
  const sRand = () => {
    sSeed = (sSeed * 1664525 + 1013904223) >>> 0
    return sSeed / 4294967296
  }
  const starPalette = [
    new T.Color(0xc8dcff), // O/B blue-white
    new T.Color(0xeef4ff), // A pure white
    new T.Color(0xfffaf0), // F warm white
    new T.Color(0xffe9be), // G soft gold
    new T.Color(0xffcfa0)  // K warm amber
  ]
  for (let i = 0; i < STAR_COUNT; i++) {
    // Uniform spherical distribution above horizon (y in [0.04, 1.0]) + mild Milky Way cluster density
    let sx, sy, sz
    if (i < 550) {
      // Extra fine stars loosely concentrated along the diagonal Milky Way band
      const lon = sRand() * tau
      const lat = (sRand() + sRand() + sRand() - 1.5) * 0.22
      const gUp = new T.Vector3(0.42, 0.72, 0.55).normalize()
      const gRight = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), gUp).normalize()
      const gFwd = new T.Vector3().crossVectors(gUp, gRight)
      const cLat = cos(lat)
      const v = gRight.multiplyScalar(cos(lon) * cLat).addScaledVector(gFwd, sin(lon) * cLat).addScaledVector(gUp, sin(lat))
      if (v.y < 0.05) v.y = abs(v.y) + 0.08
      v.normalize()
      sx = v.x; sy = v.y; sz = v.z
    } else {
      const u = sRand()
      const theta = sRand() * tau
      sy = 0.045 + u * 0.955
      const horiz = Math.sqrt(max(0, 1 - sy * sy))
      sx = cos(theta) * horiz
      sz = sin(theta) * horiz
    }
    const rad = 335
    starPos[i * 3] = sx * rad
    starPos[i * 3 + 1] = sy * rad
    starPos[i * 3 + 2] = sz * rad

    // Astronomical power-law magnitude distribution: many tiny crisp stars, few dazzling 1st-mag stars
    const mag = Math.pow(sRand(), 3.4)
    starBright[i] = 0.22 + mag * 0.78
    starSize[i] = 1.6 + mag * 9.8
    starPhase[i] = sRand() * 10.0

    const col = starPalette[Math.floor(sRand() * starPalette.length)]
    starColor[i * 3] = col.r
    starColor[i * 3 + 1] = col.g
    starColor[i * 3 + 2] = col.b
  }
  const starGeo = new T.BufferGeometry()
  starGeo.setAttribute('position', new T.BufferAttribute(starPos, 3))
  starGeo.setAttribute('aSize', new T.BufferAttribute(starSize, 1))
  starGeo.setAttribute('aPhase', new T.BufferAttribute(starPhase, 1))
  starGeo.setAttribute('aBright', new T.BufferAttribute(starBright, 1))
  starGeo.setAttribute('aColor', new T.BufferAttribute(starColor, 3))
  const starUniforms = {
    uTime: { value: 0 },
    uNight: { value: 0 },
    uPixelRatio: { value: Math.min(2, window.devicePixelRatio || 1) }
  }
  const starPoints = new T.Points(
    starGeo,
    new T.ShaderMaterial({
      vertexShader: STAR_VERT,
      fragmentShader: STAR_FRAG,
      uniforms: starUniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fog: false
    })
  )
  starPoints.renderOrder = -190
  starPoints.frustumCulled = false
  scene.add(starPoints)

  // ===== 2. Dynamic Ocean Surroundings =====
  const seaUniforms = {
    uTime: { value: 0 },
    uShallow: { value: new T.Color(TIME_MODES[0].seaShallow) },
    uDeep: { value: new T.Color(TIME_MODES[0].seaDeep) },
    uFoam: { value: new T.Color(TIME_MODES[0].seaFoam) },
    uHorizon: { value: new T.Color(TIME_MODES[0].horizon) },
    uSunDir: { value: new T.Vector3(...TIME_MODES[0].sunPos).normalize() },
    uGlint: { value: new T.Color(TIME_MODES[0].glint) }
  }
  const seaMesh = new T.Mesh(
    new T.CircleGeometry(340, 72),
    new T.ShaderMaterial({
      vertexShader: SEA_VERT,
      fragmentShader: SEA_FRAG,
      uniforms: seaUniforms,
      fog: false
    })
  )
  seaMesh.rotation.x = -PI / 2
  seaMesh.position.y = -1.25
  seaMesh.renderOrder = 90
  world.add(seaMesh)

  // ===== 3. Giant Theme Park Island Base (R = 108m, cleanly notched at R = 77.5m in Golden Beach [36°, 144°]!) =====
  // Helper builds a watertight custom radial-profile disc+skirt BufferGeometry with exact upward (+Y) top normals
  function buildNotchedIslandGeo(radiusAtAngle, topY, botY, bottomExpand, segs = 180, uvScale = 1 / 13.5) {
    const pos = []
    const norm = []
    const uv = []
    const idx = []

    // Top cap center vertex (index 0)
    pos.push(0, topY, 0)
    norm.push(0, 1, 0)
    uv.push(0, 0)

    // Top cap perimeter vertices (indices 1 .. segs+1)
    for (let i = 0; i <= segs; i++) {
      const th = (tau * i) / segs
      const r = radiusAtAngle(th)
      const x = cos(th) * r, z = sin(th) * r
      pos.push(x, topY, z)
      norm.push(0, 1, 0)
      uv.push(x * uvScale, z * uvScale)
    }
    for (let i = 0; i < segs; i++) {
      // (0, i+2, i+1) gives exact +Y outward normal on XZ plane
      idx.push(0, i + 2, i + 1)
    }

    // Vertical outer skirt wall (top ring & bottom ring)
    const skirtBase = pos.length / 3
    for (let i = 0; i <= segs; i++) {
      const th = (tau * i) / segs
      const rTop = radiusAtAngle(th)
      const rBot = rTop + bottomExpand
      const cx = cos(th), sz = sin(th)
      pos.push(cx * rTop, topY, sz * rTop)
      norm.push(cx, 0.15, sz)
      uv.push((i / segs) * 16, 1)
      pos.push(cx * rBot, botY, sz * rBot)
      norm.push(cx, 0.15, sz)
      uv.push((i / segs) * 16, 0)
    }
    for (let i = 0; i < segs; i++) {
      const b = skirtBase + i * 2
      idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3)
    }

    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(norm, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(idx)
    return geo
  }

  const DEG = PI / 180
  // Truncate green lawn cleanly at R = 77.5m (tucked under boardwalk) across Golden Beach theta in [36°, 144°]!
  function lawnRadiusAt(th) {
    const a = ((th % tau) + tau) % tau
    if (a >= 36 * DEG && a <= 144 * DEG) return 77.5
    if (a > 34 * DEG && a < 36 * DEG) return T.MathUtils.lerp(ISLAND_RADIUS, 77.5, (a - 34 * DEG) / (2 * DEG))
    if (a > 144 * DEG && a < 146 * DEG) return T.MathUtils.lerp(77.5, ISLAND_RADIUS, (a - 144 * DEG) / (2 * DEG))
    return ISLAND_RADIUS
  }
  // Recess outer sandRim inside the sloping Golden Beach shoreline [37°, 143°] so sloped beach sand flows cleanly into sea!
  function sandRimRadiusAt(th) {
    const a = ((th % tau) + tau) % tau
    const rFull = ISLAND_RADIUS + 3.2
    const rBeach = 100.2
    if (a >= 37 * DEG && a <= 143 * DEG) return rBeach
    if (a > 34 * DEG && a < 37 * DEG) return T.MathUtils.lerp(rFull, rBeach, (a - 34 * DEG) / (3 * DEG))
    if (a > 143 * DEG && a < 146 * DEG) return T.MathUtils.lerp(rBeach, rFull, (a - 143 * DEG) / (3 * DEG))
    return rFull
  }

  const sandRim = new T.Mesh(
    buildNotchedIslandGeo(sandRimRadiusAt, -0.05, -1.85, 5.3, 180, 1 / 20),
    new T.MeshStandardMaterial({ color: 0xfbe0a1, roughness: 0.85 })
  )
  sandRim.renderOrder = 80
  sandRim.receiveShadow = true
  world.add(sandRim)

  const lawnMat = new T.MeshStandardMaterial({ map: makeLawnTexture(), roughness: 0.92 })
  const lawn = new T.Mesh(buildNotchedIslandGeo(lawnRadiusAt, 0.0, -0.52, 1.5, 180, 1 / 13.5), lawnMat)
  lawn.renderOrder = 70
  lawn.receiveShadow = true
  world.add(lawn)

  // Decorative stone promenade seawall — cleanly OPEN across the southern Golden Beach arc (37°..143°)!
  const seawallMat = new T.MeshStandardMaterial({ color: 0xfff0d0, roughness: 0.65 })
  const beachOpenStart = (37 * PI) / 180
  const beachOpenEnd = (143 * PI) / 180
  const wallArcLen = tau - (beachOpenEnd - beachOpenStart)
  const seawall = new T.Mesh(new T.TorusGeometry(ISLAND_RADIUS - 1.2, 0.42, 8, 84, wallArcLen), seawallMat)
  seawall.rotation.x = PI / 2
  seawall.rotation.z = beachOpenEnd
  seawall.position.y = 0.22
  seawall.receiveShadow = true
  world.add(seawall)
  // Crisp stone cap bollards framing both beach-seawall transitions
  for (const ang of [beachOpenStart, beachOpenEnd]) {
    const px = cos(ang) * (ISLAND_RADIUS - 1.2)
    const pz = sin(ang) * (ISLAND_RADIUS - 1.2)
    disc(world, 0xfff2d6, px, 0.72, pz, 0.72, 1.44)
    ball(world, 0xffd25a, px, 1.62, pz, 0.34)
  }

  // ===== 4. Central Starlight Plaza & Main Boulevards =====
  const plazaDisc = new T.Mesh(
    new T.CylinderGeometry(16.0, 16.4, 0.05, 64),
    new T.MeshStandardMaterial({ map: makePlazaTexture(), roughness: 0.72 })
  )
  plazaDisc.position.y = 0.025
  plazaDisc.renderOrder = 60
  plazaDisc.receiveShadow = true
  world.add(plazaDisc)

  // Paved boulevards leading cleanly to every zone
  const pathMat = new T.MeshStandardMaterial({ color: 0xffdea3, roughness: 0.78 })
  const trimMat = new T.MeshStandardMaterial({ color: 0xfff6dd, roughness: 0.65 })
  const avenues = [
    // North axis (to Castle & Duck Lake)
    [0, -18, 5.2, 22, 0],
    // South axis (to Welcome Arch, Train Station, Karting)
    [0, 21, 5.2, 26, 0],
    // West axis (to Ferris Wheel & Balloon)
    [-20, -4, 4.4, 22, PI / 2 - 0.28],
    // East axis (to Carousel & Oceanarium courtyard)
    [24, 6, 4.6, 36, PI / 2 + 0.34],
    // Northwest boulevard (straight to Roller Coaster Station!)
    [-31, -13, 4.6, 36, 1.12],
    // Northeast boulevard (straight to River Rafting Dock!)
    [19, -25, 4.6, 32, -0.68],
    // Classic inner ring paths to Slide & Trampoline
    [-16, 12, 3.8, 16, -0.78],
    [16, 12, 3.8, 16, 0.78],
    // East Beach Boulevard (curving cleanly around East side of Kart Track straight to Golden Beach!)
    [36.5, 34.0, 4.4, 21.0, -0.58],
    [44.0, 50.0, 4.4, 20.0, -0.10],
    [41.5, 65.5, 4.4, 18.0, 0.38],
    [29.5, 75.0, 4.4, 22.0, 1.15],
    // West Beach Boulevard (curving cleanly around West side of Kart Track straight to Golden Beach!)
    [-36.5, 34.0, 4.4, 21.0, 0.58],
    [-44.0, 50.0, 4.4, 20.0, 0.10],
    [-41.5, 65.5, 4.4, 18.0, -0.38],
    [-29.5, 75.0, 4.4, 22.0, -1.15]
  ]
  for (const [ax, az, w, len, ry] of avenues) {
    const p = new T.Mesh(new T.BoxGeometry(w, 0.036, len), pathMat)
    p.position.set(ax, 0.018, az)
    p.rotation.y = ry
    p.receiveShadow = true
    world.add(p)
  }

  // ===== 5. Central Musical Starlight Fountain (0, 0, 0) =====
  const fountain = group(world, 0, 0, 0)
  disc(fountain, 0xfff4d8, 0, 0.28, 0, 4.1, 0.56)
  disc(fountain, 0x2ecbe8, 0, 0.45, 0, 3.65, 0.24)
  disc(fountain, 0xffd15c, 0, 0.72, 0, 1.95, 0.38)
  disc(fountain, 0xfff6de, 0, 1.38, 0, 1.15, 0.24)
  disc(fountain, 0x43d4f0, 0, 1.46, 0, 0.96, 0.1)
  disc(fountain, 0xffc13b, 0, 1.95, 0, 0.26, 1.1)
  const fountainStarMat = new T.MeshStandardMaterial({
    color: 0xffe472, emissive: 0xffb328, emissiveIntensity: 0.6, roughness: 0.25, metalness: 0.25
  })
  neonMaterials.push({ mat: fountainStarMat, base: 0.55, boost: 1.5 })
  const fountainTop = new T.Mesh(new T.OctahedronGeometry(0.62, 0), fountainStarMat)
  fountainTop.position.y = 2.95
  fountainTop.userData.dynamic = true
  fountain.add(fountainTop)

  // Fountain animated graceful parabolic water arcs + sparkling crown plume
  const jetMat = new T.MeshStandardMaterial({
    color: 0xcbf7ff, emissive: 0x45d2ff, emissiveIntensity: 0.45, transparent: true, opacity: 0.76, roughness: 0.08, depthWrite: false
  })
  registerNeon(jetMat, 0.35, 1.4)
  const fountainJets = []
  for (let i = 0; i < 8; i++) {
    const a = i * tau / 8
    const arcCurve = new T.QuadraticBezierCurve3(
      new T.Vector3(cos(a) * 0.72, 1.52, sin(a) * 0.72),
      new T.Vector3(cos(a) * 1.95, 2.55, sin(a) * 1.95),
      new T.Vector3(cos(a) * 3.15, 0.52, sin(a) * 3.15)
    )
    const jet = new T.Mesh(new T.TubeGeometry(arcCurve, 14, 0.065, 6, false), jetMat)
    jet.userData.dynamic = true
    fountain.add(jet)
    fountainJets.push(jet)
  }
  const centerPlume = new T.Mesh(new T.CylinderGeometry(0.08, 0.26, 1.15, 10), jetMat)
  centerPlume.position.y = 2.05
  centerPlume.userData.dynamic = true
  fountain.add(centerPlume)

  // Warm plaza & carnival glow lights that illuminate the park magically at dusk & starlight night!
  const nightGlowA = new T.PointLight(0xffcb78, 0, 52, 1.2)
  nightGlowA.position.set(0, 9.5, 0)
  const nightGlowB = new T.PointLight(0xff84b8, 0, 48, 1.2)
  nightGlowB.position.set(-22, 12, -12)
  const nightGlowC = new T.PointLight(0x52dcff, 0, 48, 1.2)
  nightGlowC.position.set(22, 11, -12)
  scene.add(nightGlowA, nightGlowB, nightGlowC)

  // ===== 6. Grand Welcome Rainbow Arch at (0, 0, 25.0) (cleanly behind both desktop & mobile portrait spawn cameras!) =====
  const arch = group(world, 0, 0, 25.0)
  const archCols = [0xff5e78, 0xffb838, 0x35d0ba, 0x4ea5ff, 0xc37cff]
  archCols.forEach((col, i) => {
    const r = 4.9 - i * 0.32
    const m = new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.18, roughness: 0.35 })
    neonMaterials.push({ mat: m, base: 0.15, boost: 1.0 })
    const torus = new T.Mesh(new T.TorusGeometry(r, 0.18, 10, 36, PI), m)
    torus.position.y = 1.6
    torus.castShadow = true
    arch.add(torus)
  })
  for (const s of [-1, 1]) {
    box(arch, 0xfff5db, s * 4.5, 1.4, 0, 1.25, 2.8, 1.25, 0.12)
    ball(arch, 0xffc845, s * 4.5, 3.05, 0, 0.48)
  }
  const signTex = makeSignTexture('萌萌巨型奇幻乐园', ['🎢 西北 · 高空过山车', '🌊 东北 · 翡翠大漂流', '🐋 东南 · 奇幻海洋馆'], '#ff6584')
  const signBoard = new T.Mesh(
    new T.BoxGeometry(5.8, 1.55, 0.24),
    [trimMat, trimMat, trimMat, trimMat,
      new T.MeshStandardMaterial({ map: signTex, roughness: 0.4 }),
      new T.MeshStandardMaterial({ map: signTex, roughness: 0.4 })]
  )
  signBoard.position.set(0, 6.2, 0)
  arch.add(signBoard)

  // ===== 7. Plaza Interactive Guide Signpost Kiosk (-11, -11) =====
  const kiosk = group(world, PLAZA_SPOTS.guideKiosk.x, 0, PLAZA_SPOTS.guideKiosk.z)
  kiosk.rotation.y = 0.78
  disc(kiosk, 0x0f8a82, 0, 0.15, 0, 1.35, 0.3)
  disc(kiosk, 0xfff3d4, 0, 1.45, 0, 0.18, 2.5)
  const kioskBoard = new T.Mesh(
    new T.BoxGeometry(2.2, 1.55, 0.18),
    new T.MeshStandardMaterial({
      map: makeSignTexture('全园导览路线', ['点我 / 按 E 导览', '🚂 小火车 · 🛺 代步车', '🏖️ 黄金沙滩 · 🐋 海洋馆'], '#008b83'),
      roughness: 0.35
    })
  )
  kioskBoard.position.set(0, 2.15, 0)
  kiosk.add(kioskBoard)
  box(kiosk, 0xffbd38, 0, 3.12, 0, 2.48, 0.26, 0.56, 0.08)

  // ===== 8. Instanced Perimeter Trees, Meadow Flowers, Streetlamps, Benches & Distant Isles =====
  const trees = [] // [x, z, radius] for collision & fruit-shaking
  const flowerSpots = []

  const trunkItems = []
  const crownItemsA = []
  const crownItemsB = []
  const fruitItems = []

  // Check if a point is clear of zones/avenues/tracks/Golden Beach
  function inBeachClearance(x, z) {
    const r = hypot(x, z)
    if (r < 68) return false
    const ang = atan2(z, x)
    return ang >= (34 * PI) / 180 && ang <= (146 * PI) / 180
  }
  function isClearForTree(x, z) {
    const r = hypot(x, z)
    if (r < 42 || r > ISLAND_RADIUS - 4.5) return false
    if (inBeachClearance(x, z)) return false
    if (hypot(x - ZONES.coaster.x, z - ZONES.coaster.z) < 33) return false
    if (hypot(x - ZONES.rafting.x, z - ZONES.rafting.z) < 35) return false
    if (hypot(x - ZONES.aquarium.x, z - ZONES.aquarium.z) < 25) return false
    // Clear East & West Beach Boulevards
    if (z > 24 && z < 80 && Math.abs(Math.abs(x) - 43) < 6.5) return false
    // Clear Go-Kart track
    const kx = (x - KART_TRACK.cx) / (KART_TRACK.rx + 7)
    const kz = (z - KART_TRACK.cz) / (KART_TRACK.rz + 7)
    if (kx * kx + kz * kz < 1.0) return false
    // Clear duck pond
    if (hypot(x, z + 47) < 15.5) return false
    // Clear train corridor roughly
    if (absAxisClear(x, z)) return false
    return true
  }
  function absAxisClear(x, z) {
    if (Math.abs(x) < 6 && z > -64 && z < 36) return true
    if (Math.abs(z - 16) < 7 && x > 22 && x < 50) return true
    return false
  }

  // Outer coastal ring of 88 lush fruit trees + scattered scenic clusters
  for (let i = 0; i < 96; i++) {
    const a = tau * i / 96 + (i % 3) * 0.015
    const rad = ISLAND_RADIUS - 6.5 - (i % 4) * 3.8
    const tx = cos(a) * rad, tz = sin(a) * rad
    if (!isClearForTree(tx, tz)) continue
    const s = 0.95 + 0.42 * cos(i * 3.7)
    trees.push([tx, tz, 0.72 * s + 0.28])
    trunkItems.push({ x: tx, y: 1.2 * s, z: tz, sx: 0.32 * s, sy: 2.4 * s, sz: 0.32 * s })
    const targetCrown = i % 2 ? crownItemsA : crownItemsB
    targetCrown.push({ x: tx, y: 3.3 * s, z: tz, sx: 1.65 * s, sy: 2.35 * s, sz: 1.65 * s })
    for (let j = 0; j < 2; j++) {
      fruitItems.push({
        x: tx + cos(j * 2.5 + i) * 1.32 * s,
        y: (3.1 + j * 0.45) * s,
        z: tz + sin(j * 2.5 + i) * 1.32 * s,
        sx: 0.22 * s, sy: 0.22 * s, sz: 0.22 * s
      })
    }
  }
  // Inner scenic park groves between zones (kept cleanly clear of East/West beach boulevards)
  const groveCenters = [
    [-58, 34], [-72, 26], [60, 48],
    [-18, -68], [-40, -68], [14, -74], [-28, -32], [18, -28]
  ]
  groveCenters.forEach(([gx, gz], gi) => {
    for (let k = 0; k < 5; k++) {
      const a = k * tau / 5 + gi
      const tx = gx + cos(a) * (3.5 + (k % 2) * 2.8)
      const tz = gz + sin(a) * (3.5 + (k % 2) * 2.8)
      if (!isClearForTree(tx, tz)) continue
      const s = 0.88 + 0.3 * sin(gi * 3 + k)
      trees.push([tx, tz, 0.65 * s + 0.25])
      trunkItems.push({ x: tx, y: 1.15 * s, z: tz, sx: 0.3 * s, sy: 2.3 * s, sz: 0.3 * s })
      ;(k % 2 ? crownItemsA : crownItemsB).push({ x: tx, y: 3.15 * s, z: tz, sx: 1.55 * s, sy: 2.1 * s, sz: 1.55 * s })
      fruitItems.push({ x: tx + 1.1 * s, y: 3.0 * s, z: tz, sx: 0.22 * s, sy: 0.22 * s, sz: 0.22 * s })
    }
  })

  const cylUnit = new T.CylinderGeometry(1, 1.18, 1, 10)
  const sphUnit = new T.SphereGeometry(1, 12, 9)
  if (trunkItems.length) {
    world.add(createInstancedBatch(cylUnit, new T.MeshStandardMaterial({ color: 0xa65a34, roughness: 0.85 }), trunkItems, { castShadow: true, receiveShadow: true }))
  }
  if (crownItemsA.length) {
    world.add(createInstancedBatch(sphUnit, new T.MeshStandardMaterial({ color: 0x34ad72, roughness: 0.78 }), crownItemsA, { castShadow: true, receiveShadow: true }))
  }
  if (crownItemsB.length) {
    world.add(createInstancedBatch(sphUnit, new T.MeshStandardMaterial({ color: 0x6ac74a, roughness: 0.78 }), crownItemsB, { castShadow: true, receiveShadow: true }))
  }
  if (fruitItems.length) {
    world.add(createInstancedBatch(sphUnit, new T.MeshStandardMaterial({ color: 0xffb329, roughness: 0.4 }), fruitItems))
  }

  // Flowers never cast shadows. Compact the two batches against the final view.
  const petalItems = []
  const centerItems = []
  const flowerColors = [0xff7da0, 0xfff5d4, 0xffd250, 0x7bd8ff, 0xd49eff]
  for (let i = 0; i < 160; i++) {
    const a = i * 2.39996
    const r = 16.5 + (i % 19) * 3.8
    const fx = cos(a) * r, fz = sin(a) * r
    if (hypot(fx, fz) > 95) continue
    if (inBeachClearance(fx, fz)) continue
    if (hypot(fx - ZONES.aquarium.x, fz - ZONES.aquarium.z) < 23) continue
    if (hypot(fx - ZONES.rafting.x, fz - ZONES.rafting.z) < 33) continue
    if (hypot(fx, fz + 47) < 12) continue
    const kx = (fx - KART_TRACK.cx) / (KART_TRACK.rx + 5)
    const kz = (fz - KART_TRACK.cz) / (KART_TRACK.rz + 5)
    if (kx * kx + kz * kz < 1.0 && kx * kx + kz * kz > 0.4) continue
    flowerSpots.push([fx, fz])
    const col = flowerColors[i % flowerColors.length]
    centerItems.push({ x: fx, y: 0.16, z: fz, sx: 0.14, sy: 0.1, sz: 0.14 })
    for (let j = 0; j < 5; j++) {
      const pa = j * tau / 5
      petalItems.push({
        x: fx + cos(pa) * 0.2, y: 0.11, z: fz + sin(pa) * 0.2,
        sx: 0.12, sy: 0.08, sz: 0.12, color: col
      })
    }
  }
  const petals = createInstancedBatch(sphUnit, new T.MeshStandardMaterial({ roughness: 0.6 }), petalItems)
  const centers = createInstancedBatch(sphUnit, new T.MeshStandardMaterial({ color: 0xffc83b, roughness: 0.5 }), centerItems)
  world.add(petals, centers)
  const petalTransformsAttr = petals.instanceMatrix.clone()
  const centerTransformsAttr = centers.instanceMatrix.clone()
  const colorsAttr = petals.instanceColor?.clone()
  const flowerSlots = new Int16Array(centerItems.length).fill(-1)
  const viewProjection = new T.Matrix4()
  const frustum = new T.Frustum()
  const updateShadowVolume = limitParkShadows(sun, frustum)
  // Petal offset .20 + radius .12, plus .05 vertical offset from center.
  const bounds = new T.Sphere(new T.Vector3(), 0.4)
  function prepareView(camera) {
    camera.updateMatrixWorld()
    viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(viewProjection)
    updateShadowVolume()
    // A stationary view usually needs no writes or uploads. A shorter
    // prefix can also reuse the existing data by changing only mesh.count.
    let dirty = false
    let count = 0
    for (let i = 0; i < centerItems.length; i++) {
      bounds.center.copy(centerItems[i])
      if (!frustum.intersectsSphere(bounds)) continue
      const slot = count++
      if (flowerSlots[slot] === i) continue
      flowerSlots[slot] = i
      dirty = true
      centers.instanceMatrix.copyAt(slot, centerTransformsAttr, i)
      for (let k = 0; k < 5; k++) {
        petals.instanceMatrix.copyAt(slot * 5 + k, petalTransformsAttr, i * 5 + k)
        petals.instanceColor.copyAt(slot * 5 + k, colorsAttr, i * 5 + k)
      }
    }
    centers.count = count
    petals.count = count * 5
    if (!dirty) return
    centers.instanceMatrix.needsUpdate = petals.instanceMatrix.needsUpdate = true
    if (petals.instanceColor) petals.instanceColor.needsUpdate = true
  }

  // ===== 9. Vintage Park Streetlamps & Resting Benches (InstancedMesh) =====
  const lampPostItems = []
  const lampHeadItems = []
  const benchSeatItems = []
  const benchLegItems = []

  // Lamps ringing the central plaza + lining main boulevards
  const lampCoords = []
  for (let i = 0; i < 12; i++) {
    const a = i * tau / 12 + 0.15
    lampCoords.push([cos(a) * 15.8, sin(a) * 15.8])
  }
  const extraLamps = [
    [-4, 18], [4, 18], [-4, -14], [4, -14],
    [-16, -8], [-32, -13], [-42, -15],
    [15, -16], [19, -27], [22, -37],
    [18, 6], [30, 12], [40, 11], [40, 21],
    [-12, 32], [12, 32], [-14, -42], [14, -42]
  ]
  for (const pt of extraLamps) lampCoords.push(pt)

  for (const [lx, lz] of lampCoords) {
    lampPostItems.push({ x: lx, y: 1.85, z: lz, sx: 0.09, sy: 3.7, sz: 0.09 })
    lampHeadItems.push({ x: lx, y: 3.85, z: lz, sx: 0.34, sy: 0.38, sz: 0.34 })
  }
  world.add(createInstancedBatch(cylUnit, new T.MeshStandardMaterial({ color: 0x3b3554, metalness: 0.35, roughness: 0.45 }), lampPostItems, { castShadow: true }))
  const lampBulbMat = new T.MeshStandardMaterial({
    color: 0xfff5cf, emissive: 0xffc95c, emissiveIntensity: 0.45, roughness: 0.2
  })
  neonMaterials.push({ mat: lampBulbMat, base: 0.4, boost: 2.3 })
  world.add(createInstancedBatch(sphUnit, lampBulbMat, lampHeadItems))

  // Plaza resting benches (placed diagonally around plaza perimeter — keeping N/S/E/W main boulevards 100% open!)
  const benchAngles = [0.46, 1.12, 2.02, 2.68, -0.46, -2.68]
  for (const a of benchAngles) {
    const bx = cos(a) * 13.8, bz = sin(a) * 13.8
    const ry = atan2(-bx, -bz)
    benchSeatItems.push({ x: bx, y: 0.56, z: bz, ry, sx: 2.1, sy: 0.14, sz: 0.65 })
    benchLegItems.push({ x: bx, y: 0.28, z: bz, ry, sx: 1.8, sy: 0.52, sz: 0.5 })
  }
  const unitBox = new T.BoxGeometry(1, 1, 1)
  world.add(createInstancedBatch(unitBox, new T.MeshStandardMaterial({ color: 0xd07645, roughness: 0.65 }), benchSeatItems, { castShadow: true, receiveShadow: true }))
  world.add(createInstancedBatch(unitBox, new T.MeshStandardMaterial({ color: 0x453d5c, roughness: 0.5 }), benchLegItems))

  // ===== 10. Distant Scenic Isles & Soft Floating Clouds (InstancedMesh) =====
  const hillItems = []
  const cloudItems = []
  for (let i = 0; i < 28; i++) {
    const a = tau * i / 28
    const deg = (a * 180) / PI
    // Keep southern yacht & parasailing bay horizon completely wide open (dist >= 225m)
    const baseDist = (deg >= 32 && deg <= 152) ? 225 + (i % 3) * 26 : 165 + (i % 3) * 28
    const hx = cos(a) * baseDist, hz = sin(a) * baseDist
    hillItems.push({
      x: hx, y: -2.2, z: hz,
      sx: 18 + (i % 4) * 7, sy: 10 + 7 * sin(i * 2.1), sz: 18 + (i % 3) * 6,
      color: i % 2 ? 0x67b892 : 0x8ad59b
    })
  }
  world.add(createInstancedBatch(sphUnit, new T.MeshStandardMaterial({ roughness: 0.9 }), hillItems))

  const cloudGroup = group(world)
  cloudGroup.userData.dynamic = true
  for (let i = 0; i < 24; i++) {
    const a = tau * i / 24
    const dist = 108 + (i % 4) * 36
    const cx = cos(a) * dist, cz = sin(a) * dist, cy = 48 + (i % 5) * 6
    for (let k = -1; k <= 1; k++) {
      cloudItems.push({
        x: cx + k * 5.2, y: cy + (k === 0 ? 1.2 : 0), z: cz + (k * 1.3),
        sx: k === 0 ? 7.6 : 5.2, sy: k === 0 ? 2.8 : 1.9, sz: 4.8
      })
    }
  }
  // Opaque fluffy warm-white 3D clouds for daytime/sunset (zero translucent Venn-diagram dark patches!)
  // Completely hidden in night mode where SKY_FRAG renders silky moonlit FBM clouds!
  const cloudMat = new T.MeshStandardMaterial({
    color: 0xfffaf2, emissive: 0x261d30, emissiveIntensity: 0.0,
    roughness: 0.95, transparent: false, opacity: 1.0, depthWrite: true
  })
  const cloudBatch = createInstancedBatch(sphUnit, cloudMat, cloudItems)
  cloudGroup.add(cloudBatch)

  // ===== 11. Festival Bunting Light Strings radiating from Central Plaza =====
  const buntingItems = []
  const buntingColors = [0xff6082, 0xffd147, 0x3fe0cc, 0x66aeff, 0xd485ff]
  for (let i = 0; i < 8; i++) {
    const a = i * tau / 8
    const r0 = 5.5, r1 = 15.6
    for (let k = 1; k <= 6; k++) {
      const f = k / 7
      const r = r0 + (r1 - r0) * f
      const sag = Math.sin(f * PI) * 0.75
      buntingItems.push({
        x: cos(a) * r, y: 4.5 - sag, z: sin(a) * r,
        sx: 0.16, sy: 0.16, sz: 0.16,
        color: buntingColors[(i + k) % buntingColors.length]
      })
    }
  }
  const buntingMat = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd57a, emissiveIntensity: 0.65, roughness: 0.25 })
  neonMaterials.push({ mat: buntingMat, base: 0.55, boost: 2.2 })
  world.add(createInstancedBatch(sphUnit, buntingMat, buntingItems))

  // ===== 12. Time-of-Day + Aquarium Underwater Mood Blending =====
  let modeIndex = 0
  let underwaterBlend = 0
  const curHorizon = new T.Color(TIME_MODES[0].horizon)
  const curZenith = new T.Color(TIME_MODES[0].zenith)
  const curFog = new T.Color(TIME_MODES[0].fog)
  const curSun = new T.Color(TIME_MODES[0].sun)
  const curHemiSky = new T.Color(TIME_MODES[0].hemiSky)
  const curHemiGround = new T.Color(TIME_MODES[0].hemiGround)
  const curGlint = new T.Color(TIME_MODES[0].glint)
  const curShallow = new T.Color(TIME_MODES[0].seaShallow)
  const curDeep = new T.Color(TIME_MODES[0].seaDeep)
  const curFoam = new T.Color(TIME_MODES[0].seaFoam)
  const aquaFog = new T.Color(0x0c3c68)
  const aquaSky = new T.Color(0x2884c8)
  const aquaGround = new T.Color(0x0a2748)
  const tmpColor = new T.Color()
  const targetSun = new T.Vector3()
  const sunOffset = new T.Vector3(...TIME_MODES[0].sunPos)

  let snapMode = false
  function setTimeMode(idx, instant = false) {
    modeIndex = ((idx % TIME_MODES.length) + TIME_MODES.length) % TIME_MODES.length
    if (instant) snapMode = true
    return TIME_MODES[modeIndex]
  }

  function registerNeon(mat, base = 0.4, boost = 1.8) {
    neonMaterials.push({ mat, base, boost })
  }

  function update(time, dt, { insideAquarium = false, sunsetOverride = 0 } = {}) {
    const m = TIME_MODES[modeIndex]
    const rate = snapMode ? 1 : Math.min(1, dt * 4.5)
    snapMode = false
    underwaterBlend += ((insideAquarium ? 1 : 0) - underwaterBlend) * Math.min(1, dt * 5.0)

    // Lerp sky & lighting towards selected mode
    curHorizon.lerp(tmpColor.setHex(m.horizon), rate)
    curZenith.lerp(tmpColor.setHex(m.zenith), rate)
    curFog.lerp(tmpColor.setHex(m.fog), rate)
    curSun.lerp(tmpColor.setHex(m.sun), rate)
    curHemiSky.lerp(tmpColor.setHex(m.hemiSky), rate)
    curHemiGround.lerp(tmpColor.setHex(m.hemiGround), rate)
    curGlint.lerp(tmpColor.setHex(m.glint), rate)
    curShallow.lerp(tmpColor.setHex(m.seaShallow), rate)
    curDeep.lerp(tmpColor.setHex(m.seaDeep), rate)
    curFoam.lerp(tmpColor.setHex(m.seaFoam), rate)
    sunOffset.lerp(targetSun.fromArray(m.sunPos), rate)

    skyUniforms.uTime.value = time
    skyUniforms.uHorizon.value.copy(curHorizon)
    skyUniforms.uZenith.value.copy(curZenith)
    skyUniforms.uGlint.value.copy(curGlint)
    skyUniforms.uSunDir.value.copy(sunOffset).normalize()
    skyUniforms.uNight.value += (m.night - skyUniforms.uNight.value) * rate

    starUniforms.uTime.value = time
    starUniforms.uNight.value = skyUniforms.uNight.value
    starPoints.visible = starUniforms.uNight.value > 0.04
    // Hide 3D sphere clouds completely at night (SKY_FRAG FBM renders smooth moonlit clouds with zero dark overlap!)
    const nAmt = skyUniforms.uNight.value
    cloudGroup.visible = nAmt < 0.34
    if (cloudGroup.visible) {
      const duskWarm = T.MathUtils.clamp(nAmt / 0.34, 0, 1)
      cloudMat.color.setHex(0xfffaf2).lerp(tmpColor.setHex(0xffd2b8), duskWarm * 0.45)
      cloudMat.emissiveIntensity = duskWarm * 0.12
    }

    seaUniforms.uTime.value = time
    seaUniforms.uShallow.value.copy(curShallow)
    seaUniforms.uDeep.value.copy(curDeep)
    seaUniforms.uFoam.value.copy(curFoam)
    seaUniforms.uHorizon.value.copy(curHorizon)
    seaUniforms.uSunDir.value.copy(sunOffset).normalize()
    seaUniforms.uGlint.value.copy(curGlint)

    // Apply lights (respecting sunsetOverride when riding Ferris wheel with partner)
    if (sunsetOverride <= 0.01) {
      scene.fog.color.copy(curFog).lerp(aquaFog, underwaterBlend * 0.85)
      scene.fog.density = T.MathUtils.lerp(m.fogDensity, 0.011, underwaterBlend)
      sun.color.copy(curSun).lerp(aquaSky, underwaterBlend * 0.55)
      sun.intensity = T.MathUtils.lerp(m.sunIntensity, 0.72, underwaterBlend)
      hemi.color.copy(curHemiSky).lerp(aquaSky, underwaterBlend * 0.72)
      hemi.groundColor.copy(curHemiGround).lerp(aquaGround, underwaterBlend * 0.78)
      hemi.intensity = T.MathUtils.lerp(m.hemiIntensity, 1.15, underwaterBlend)
      // Lower studio IBL intensity at night & inside aquarium so neon & deep-sea lighting pop!
      scene.environmentIntensity = T.MathUtils.lerp(T.MathUtils.lerp(0.14, 0.045, skyUniforms.uNight.value), 0.055, underwaterBlend)
    }

    // Warm night-time carnival point lights
    const nightAmt = skyUniforms.uNight.value * (1 - underwaterBlend)
    nightGlowA.intensity = nightAmt * 22
    nightGlowB.intensity = nightAmt * 18
    nightGlowC.intensity = nightAmt * 16

    // Pulse neon & night lights
    const neonFactor = m.neon
    for (let i = 0; i < neonMaterials.length; i++) {
      const n = neonMaterials[i]
      n.mat.emissiveIntensity = n.base + neonFactor * n.boost * 0.52 * (0.88 + 0.12 * sin(time * 3.1 + i))
    }

    // Animate plaza fountain & clouds
    fountainTop.rotation.y = time * 1.4
    fountainTop.position.y = 2.95 + sin(time * 2.8) * 0.14
    centerPlume.scale.y = 0.85 + 0.22 * sin(time * 6.5)
    for (let i = 0; i < fountainJets.length; i++) {
      const pulse = 0.92 + 0.12 * sin(time * 5.2 + i * 0.8)
      fountainJets[i].scale.set(1, pulse, 1)
    }
    cloudGroup.rotation.y = time * 0.0045
  }

  return {
    trees,
    flowerSpots,
    kiosk,
    occluders,
    sunOffset,
    prepareView,
    registerNeon,
    setTimeMode,
    getTimeMode: () => TIME_MODES[modeIndex],
    getModeIndex: () => modeIndex,
    update
  }
}
