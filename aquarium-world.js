// Standalone Indoor "蔚蓝秘境 · 奇幻海洋馆" (Azure Sanctuary · Fantasy Aquarium)
// 5 Interconnected Indoor Halls:
//   1. Welcome Deep-Sea Atrium (迎宾深海大厅) + Central Coral Reef Cylinder + Exit Portal
//   2. 180° Acrylic Underwater Tunnel (海底全景玻璃隧道) + Whale Shark, Manta Rays, Sea Turtle, 180 Tropical Fish, Shipwreck & Treasure
//   3. Bioluminescent Jellyfish Sanctuary (梦幻水母圣殿) + 4 Tall Jellyfish Columns, Overhead Canopy & 4-Theme Aurora Light Show
//   4. Dolphin Splash Theater (海豚跃水表演剧场) + GLSL Rippled Pool, Rainbow Hoop & 3 Leaping Dolphins
//   5. Tide Touch Pool & Penguin Ice Reef (潮汐触摸池 & 企鹅冰礁) + Starfish/Turtles & 5 Sliding Penguins

import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { group, box, disc, ball, paint } from './art.js'
import { createInstancedBatch } from './world-stream.js'

const { sin, cos, PI, hypot, atan2, max, min, abs, sqrt } = Math
const tau = PI * 2
const clamp = T.MathUtils.clamp
const smoothstep = T.MathUtils.smoothstep

const AURORA_THEMES = [
  { name: '蔚蓝秘境', primary: 0x22d8ff, secondary: 0x1680ff, jelly: 0x62f2ff, fog: 0x07264a, bg: 0x051833 },
  { name: '紫罗兰极光', primary: 0xc26eff, secondary: 0x45b8ff, jelly: 0xe68aff, fog: 0x1d1246, bg: 0x120a30 },
  { name: '珊瑚玫瑰', primary: 0xff6ea8, secondary: 0x3ef0d8, jelly: 0xff98cc, fog: 0x38153d, bg: 0x230c29 },
  { name: '黄金深海', primary: 0xffd24c, secondary: 0x2de0e0, jelly: 0xffe47c, fog: 0x123846, bg: 0x0a2330 }
]

const TOUCH_LINES = [
  '⭐ 你轻轻碰了碰珊瑚粉海星，它微微卷起小腕足向你打招呼！海星其实有 5 只微小“眼点”感知光线哦~',
  '🐢 小绿海龟摇着小鳍游到掌心旁！小海龟天生就能记住出生地的磁场方向，长大后千里回乡呢~',
  '🐚 珍珠大贝壳在浅蓝水波里微微闪耀，里面悄悄藏着一颗会发光的小珍珠 ✨',
  '🌊 潮汐池模拟温柔的涨潮与退潮，轻轻拂过水面就会泛起一片星光涟漪！'
]

const PENGUIN_LINES = [
  '🐧 企鹅小队排好队形啦！肚皮贴地“咻——”地滑下冰山滑道，噗通溅起雪白浪花 ❄️',
  '🐧 呆萌小企鹅摇摇摆摆拍着小翅膀冲向冰池，集体翻滚跳水赢得满堂喝彩！',
  '🐧 你知道吗？企鹅在冰面上用肚皮滑行（Tobogganing）比摇摆走路省力又快好几倍呢 ✨'
]

// ===== Custom GLSL Shaders =====

const ABYSS_DOME_FRAG = `
  varying vec3 vWorldPos;
  uniform float uTime;
  uniform vec3 uDeep;
  uniform vec3 uGlow;
  uniform vec3 uSec;
  void main() {
    float h = clamp((vWorldPos.y + 1.0) / 22.0, 0.0, 1.0);
    vec3 col = mix(uDeep * 0.55, uDeep, smoothstep(0.0, 0.35, h));
    col = mix(col, mix(uDeep, uGlow, 0.45), smoothstep(0.35, 0.95, h));
    float ang = atan(vWorldPos.z, vWorldPos.x);
    float ribbon1 = sin(ang * 7.0 + vWorldPos.y * 0.35 + uTime * 0.55) * 0.5 + 0.5;
    float ribbon2 = sin(ang * 13.0 - vWorldPos.y * 0.5 - uTime * 0.85) * 0.5 + 0.5;
    float aurora = pow(ribbon1 * ribbon2, 1.4) * smoothstep(0.22, 0.92, h);
    col += mix(uGlow, uSec, ribbon1) * aurora * 0.42;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`

const CAUSTIC_FRAG = `
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uColor;
  void main() {
    float b1 = sin(vUv.x * 16.0 + uTime * 1.25) * 0.5 + 0.5;
    float b2 = sin(vUv.x * 29.0 - uTime * 1.75 + vUv.y * 2.8) * 0.5 + 0.5;
    float vertFade = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.14, vUv.y);
    float edgeFade = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
    float a = (b1 * 0.55 + b2 * 0.45) * vertFade * edgeFade * 0.24;
    gl_FragColor = vec4(uColor, a);
    #include <colorspace_fragment>
  }
`

// Subtle Crystal-Clear Curved Acrylic Tunnel Glass Shader (BackSide-only, zero glare across characters!)
const ACRYLIC_TUNNEL_VERT = `
  varying vec3 vWorldPos;
  varying vec3 vWorldNorm;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNorm = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const ACRYLIC_TUNNEL_FRAG = `
  varying vec3 vWorldPos;
  varying vec3 vWorldNorm;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uColor;
  void main() {
    // Soft deep-aqua underwater glass tint strictly along outer arch skin (zero bright white horizontal bands!)
    float archCrown = smoothstep(2.6, 4.45, vWorldPos.y);
    float c1 = sin(vWorldPos.z * 0.85 + vWorldPos.x * 0.95 + uTime * 1.45);
    float c2 = cos(vWorldPos.z * 1.35 - vWorldPos.y * 1.15 - uTime * 1.15);
    float glassCaustic = pow(clamp(1.0 - abs(c1 + c2) * 0.48, 0.0, 1.0), 4.0) * archCrown;
    vec3 glassTint = mix(vec3(0.24, 0.68, 0.92), uColor, 0.35);
    vec3 col = glassTint * 0.72 + vec3(0.62, 0.94, 1.0) * (glassCaustic * 0.28);
    float alpha = clamp(0.055 + archCrown * 0.035 + glassCaustic * 0.045, 0.045, 0.135);
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`

// Vivid Dynamic Underwater Caustic Net Shader for Tunnel Walkway & Outer Abyssal Seabed
const FLOOR_CAUSTIC_FRAG = `
  varying vec3 vWorldPos;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uIntensity;
  float causticNet(vec2 p, float t) {
    vec2 q = p + vec2(sin(p.y * 1.4 + t * 1.15), cos(p.x * 1.3 - t * 0.95)) * 0.35;
    float a = sin(q.x * 2.1 + t * 1.45) + cos(q.y * 2.3 - t * 1.25);
    float b = sin((q.x + q.y) * 1.75 - t * 1.1) + cos((q.x - q.y) * 1.9 + t * 1.35);
    float ridgeA = pow(clamp(1.0 - abs(a) * 0.48, 0.0, 1.0), 4.6);
    float ridgeB = pow(clamp(1.0 - abs(b) * 0.48, 0.0, 1.0), 4.6);
    return clamp(ridgeA * 0.65 + ridgeB * 0.62, 0.0, 1.0);
  }
  void main() {
    float c1 = causticNet(vWorldPos.xz * 0.55, uTime);
    float c2 = causticNet(vWorldPos.xz * 0.92 + vec2(3.7, -2.1), -uTime * 0.85);
    float net = clamp(c1 * 0.68 + c2 * 0.48, 0.0, 1.0);
    float edgeFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x)
                   * smoothstep(0.0, 0.10, vUv.y) * smoothstep(1.0, 0.90, vUv.y);
    // Grazing-angle & distance fade so low-angle horizon seabed never compresses into a bright white band
    vec3 toCam = cameraPosition - vWorldPos;
    float dist = length(toCam);
    float viewUp = clamp(toCam.y / max(dist, 0.001), 0.0, 1.0);
    float grazingFade = smoothstep(0.08, 0.34, viewUp);
    float distFade = exp(-dist * 0.065);
    vec3 col = mix(uColor, vec3(0.68, 0.94, 1.0), smoothstep(0.45, 0.98, net));
    float alpha = net * edgeFade * grazingFade * distFade * uIntensity;
    if (alpha < 0.008) discard;
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`

const POOL_WATER_VERT = `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  uniform float uTime;
  uniform vec3 uSplashPos;
  uniform float uSplashAge;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    float wave = sin(wp.x * 1.15 + uTime * 2.2) * cos(wp.z * 1.05 - uTime * 1.8) * 0.045;
    float sd = length(wp.xz - uSplashPos.xz);
    float ring = 0.0;
    if (uSplashAge < 3.0) {
      float waveFront = uSplashAge * 4.2;
      float env = exp(-abs(sd - waveFront) * 1.25) * exp(-uSplashAge * 1.1);
      ring = sin((sd - waveFront) * 5.2) * env * 0.22;
    }
    wp.y += wave + ring;
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const POOL_WATER_FRAG = `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uSplashPos;
  uniform float uSplashAge;
  void main() {
    vec2 p = vWorldPos.xz * 0.52;
    float c1 = sin(p.x * 2.8 + uTime * 1.9 + sin(p.y * 2.2 - uTime * 1.4));
    float c2 = cos(p.y * 3.1 - uTime * 1.6 + cos(p.x * 2.5 + uTime * 1.2));
    float caustic = pow(clamp((c1 + c2) * 0.25 + 0.5, 0.0, 1.0), 2.4);
    vec3 col = mix(uColorA, uColorB, caustic * 0.72 + 0.14);
    // Expanding splash foam ring
    if (uSplashAge < 3.0) {
      float sd = length(vWorldPos.xz - uSplashPos.xz);
      float front = uSplashAge * 4.2;
      float foam = exp(-abs(sd - front) * 2.4) * exp(-uSplashAge * 0.95);
      col += vec3(0.75, 0.96, 1.0) * foam * 0.9;
    }
    // Soft rim glow
    float r = length(vUv - 0.5) * 2.0;
    col += uColorB * smoothstep(0.72, 1.0, r) * 0.28;
    gl_FragColor = vec4(col, 0.84);
    #include <colorspace_fragment>
  }
`

// ===== Walkable Rooms & Solid Obstacles (Bulletproof Indoor Nav) =====

const WALK_RECTS = [
  // 1. Welcome Atrium (South)
  { x0: -14.2, x1: 14.2, z0: 10.2, z1: 25.4 },
  // 2. 180° Underwater Acrylic Tunnel (Center)
  { x0: -3.25, x1: 3.25, z0: -16.0, z1: 11.0 },
  // 3. Dolphin Splash Theater Promenade (North)
  { x0: -15.2, x1: 15.2, z0: -19.35, z1: -15.3 },
  // 4. East Hall: Bioluminescent Jellyfish Sanctuary
  { x0: 18.2, x1: 31.8, z0: -18.8, z1: 14.6 },
  // 5. SE Corridor (Atrium <-> Jellyfish)
  { x0: 13.5, x1: 19.0, z0: 10.8, z1: 14.4 },
  // 6. NE Corridor (Dolphin <-> Jellyfish)
  { x0: 13.5, x1: 19.0, z0: -18.8, z1: -15.5 },
  // 7. West Hall: Tide Touch Pool & Penguin Ice Reef
  { x0: -31.8, x1: -18.2, z0: -18.8, z1: 14.6 },
  // 8. SW Corridor (Atrium <-> Tide/Penguin)
  { x0: -19.0, x1: -13.5, z0: 10.8, z1: 14.4 },
  // 9. NW Corridor (Dolphin <-> Tide/Penguin)
  { x0: -19.0, x1: -13.5, z0: -18.8, z1: -15.5 }
]

const SOLID_CIRCLES = [
  // Atrium central cylindrical coral reef main tank
  [0, 15.8, 2.85],
  // Jellyfish Sanctuary 4 tall columns
  [20.6, 3.7, 1.42],
  [29.4, 3.7, 1.42],
  [20.6, -6.7, 1.42],
  [29.4, -6.7, 1.42],
  // Jellyfish Sanctuary aurora console pedestal
  [25.0, -1.5, 1.05],
  // West Hall: Tide Touch Pool
  [-26.2, 6.2, 3.65],
  // West Hall: Penguin Ice Reef
  [-26.4, -8.2, 5.0],
  // Tunnel slim feeding pedestal on East edge
  [2.55, -2.5, 0.58]
]

function insideWalkRects(x, z) {
  for (let i = 0; i < WALK_RECTS.length; i++) {
    const r = WALK_RECTS[i]
    if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return true
  }
  return false
}

function buildSignMesh(w, h, title, subtitle, accent = '#6cf4ff', bgA = '#092c5c', bgB = '#116d98') {
  const tex = paint(c => {
    const gr = c.createLinearGradient(0, 0, 512, 256)
    gr.addColorStop(0, bgA)
    gr.addColorStop(1, bgB)
    c.fillStyle = gr
    c.fillRect(0, 0, 512, 256)
    c.strokeStyle = accent
    c.lineWidth = 14
    c.strokeRect(12, 12, 488, 232)
    c.fillStyle = '#ffffff'
    c.font = 'bold 54px "Microsoft YaHei", sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(title, 256, subtitle ? 98 : 128)
    if (subtitle) {
      c.fillStyle = accent
      c.font = 'bold 31px "Microsoft YaHei", sans-serif'
      c.fillText(subtitle, 256, 178)
    }
  })
  return new T.Mesh(
    new T.BoxGeometry(w, h, 0.22),
    new T.MeshStandardMaterial({ map: tex, emissive: 0x164a72, emissiveIntensity: 0.5, roughness: 0.28 })
  )
}

export function buildAquariumInterior(scene, world) {
  const root = group(world)
  const spawnPos = new T.Vector3(0, 0.08, 21.5)
  const exitPortalPos = new T.Vector3(0, 0.08, 25.0)
  const exitHitTargets = []

  // ===== 1. Sealed Grand Deep-Sea Dome Enclosure (Zero Exterior Leaks!) =====
  const domeUniforms = {
    uTime: { value: 0 },
    uDeep: { value: new T.Color(AURORA_THEMES[0].fog) },
    uGlow: { value: new T.Color(AURORA_THEMES[0].primary) },
    uSec: { value: new T.Color(AURORA_THEMES[0].secondary) }
  }
  const domeMat = new T.ShaderMaterial({
    vertexShader: `varying vec3 vWorldPos; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vWorldPos = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: ABYSS_DOME_FRAG,
    uniforms: domeUniforms,
    side: T.BackSide,
    fog: false
  })
  const masterDome = new T.Mesh(new T.SphereGeometry(58, 36, 20), domeMat)
  masterDome.position.set(0, 2, -2)
  // Let the opaque halls occlude the expensive full-screen aurora first.
  masterDome.renderOrder = 100
  root.add(masterDome)

  // Shared materials (kept minimal to keep Draw Calls low & crisp)
  const floorTex = paint(c => {
    c.fillStyle = '#0e2444'
    c.fillRect(0, 0, 512, 512)
    c.strokeStyle = 'rgba(84, 216, 255, 0.16)'
    c.lineWidth = 4
    for (let i = 0; i <= 512; i += 64) {
      c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 512); c.stroke()
      c.beginPath(); c.moveTo(0, i); c.lineTo(512, i); c.stroke()
    }
    // Subtle shimmering terrazzo speckles
    c.fillStyle = 'rgba(130, 236, 255, 0.12)'
    for (let k = 0; k < 140; k++) {
      const px = (k * 97) % 512, py = (k * 173) % 512
      c.fillRect(px, py, 5, 5)
    }
  })
  floorTex.wrapS = floorTex.wrapT = T.RepeatWrapping
  floorTex.repeat.set(16, 14)

  const floorMat = new T.MeshStandardMaterial({ map: floorTex, roughness: 0.34, metalness: 0.14 })
  const wallMat = new T.MeshStandardMaterial({ color: 0x0d2648, roughness: 0.55, metalness: 0.12 })
  const trimMat = new T.MeshStandardMaterial({ color: 0xdff8ff, roughness: 0.24, metalness: 0.38 })
  const neonStripMat = new T.MeshStandardMaterial({
    color: 0x76f8ff, emissive: 0x22d8ff, emissiveIntensity: 1.4, roughness: 0.18
  })
  const neonSecMat = new T.MeshStandardMaterial({
    color: 0xc8a4ff, emissive: 0x45b8ff, emissiveIntensity: 1.15, roughness: 0.18
  })
  const acrylicGlassMat = new T.MeshStandardMaterial({
    color: 0x9cf4ff,
    emissive: 0x16689c,
    emissiveIntensity: 0.24,
    transparent: true,
    opacity: 0.15,
    roughness: 0.06,
    metalness: 0.16,
    side: T.DoubleSide,
    depthWrite: false
  })
  const columnGlassMat = new T.MeshStandardMaterial({
    color: 0x62f2ff,
    emissive: 0x22d8ff,
    emissiveIntensity: 0.38,
    transparent: true,
    opacity: 0.22,
    roughness: 0.08,
    side: T.DoubleSide,
    depthWrite: false
  })

  // ===== 2. Seamless Indoor Floor Decks & Structural Walls =====
  // Walkable floor slabs (top surface strictly at y = 0.08!)
  const floorSlabs = [
    [0, 18.0, 30.8, 17.6],       // Atrium
    [0, -2.5, 8.2, 26.8],        // Tunnel walkway
    [0, -17.6, 33.0, 5.4],       // Dolphin theater promenade
    [25.0, -2.1, 15.6, 35.4],    // East Hall (Jellyfish Sanctuary)
    [-25.0, -2.1, 15.6, 35.4],   // West Hall (Tide & Penguin)
    [16.2, 12.6, 6.2, 4.6],      // SE corridor
    [16.2, -17.2, 6.2, 4.4],     // NE corridor
    [-16.2, 12.6, 6.2, 4.6],     // SW corridor
    [-16.2, -17.2, 6.2, 4.4]     // NW corridor
  ]
  for (const [fx, fz, fw, fd] of floorSlabs) {
    const m = new T.Mesh(new T.BoxGeometry(fw, 0.24, fd, 2, 1, fd > 15 ? 16 : 2), floorMat)
    m.position.set(fx, -0.04, fz) // top = +0.08
    m.receiveShadow = true
    root.add(m)
  }

  // Batched opaque interior architectural perimeter walls (1 InstancedMesh draw call!)
  const wallBoxes = [
    // Atrium south wall (solid behind exit portal) & north wall flanking tunnel opening
    { x: 0, y: 6.5, z: 26.7, sx: 31.6, sy: 13.5, sz: 0.8 },
    { x: -9.6, y: 6.5, z: 9.6, sx: 11.4, sy: 13.5, sz: 0.7 },
    { x: 9.6, y: 6.5, z: 9.6, sx: 11.4, sy: 13.5, sz: 0.7 },
    // Atrium east & west walls (south of SE/SW corridors)
    { x: 15.2, y: 6.5, z: 20.8, sx: 0.7, sy: 13.5, sz: 12.0 },
    { x: -15.2, y: 6.5, z: 20.8, sx: 0.7, sy: 13.5, sz: 12.0 },
    // Corridor headers above SE/SW/NE/NW archways
    { x: 16.2, y: 9.2, z: 12.6, sx: 4.0, sy: 7.4, sz: 4.8 },
    { x: -16.2, y: 9.2, z: 12.6, sx: 4.0, sy: 7.4, sz: 4.8 },
    { x: 16.2, y: 9.2, z: -17.2, sx: 4.0, sy: 7.4, sz: 4.6 },
    { x: -16.2, y: 9.2, z: -17.2, sx: 4.0, sy: 7.4, sz: 4.6 },
    // Structural walls separating Abyssal Tank from East/West Halls
    { x: 16.6, y: 6.5, z: -2.4, sx: 1.6, sy: 13.5, sz: 25.0 },
    { x: -16.6, y: 6.5, z: -2.4, sx: 1.6, sy: 13.5, sz: 25.0 },
    // East Hall (Jellyfish Sanctuary) outer perimeter walls
    { x: 32.8, y: 6.5, z: -2.1, sx: 0.8, sy: 13.5, sz: 36.2 },
    { x: 25.0, y: 6.5, z: 15.6, sx: 16.0, sy: 13.5, sz: 0.8 },
    { x: 25.0, y: 6.5, z: -19.8, sx: 16.0, sy: 13.5, sz: 0.8 },
    // West Hall (Tide & Penguin) outer perimeter walls
    { x: -32.8, y: 6.5, z: -2.1, sx: 0.8, sy: 13.5, sz: 36.2 },
    { x: -25.0, y: 6.5, z: 15.6, sx: 16.0, sy: 13.5, sz: 0.8 },
    { x: -25.0, y: 6.5, z: -19.8, sx: 16.0, sy: 13.5, sz: 0.8 },
    // Dolphin Theater north/side outer walls behind bleachers
    { x: 0, y: 7.5, z: -40.2, sx: 36.0, sy: 15.5, sz: 0.9 },
    { x: -17.6, y: 7.5, z: -29.8, sx: 0.9, sy: 15.5, sz: 21.5 },
    { x: 17.6, y: 7.5, z: -29.8, sx: 0.9, sy: 15.5, sz: 21.5 },
    // Dolphin Theater south wall flanking tunnel north mouth
    { x: -9.8, y: 7.0, z: -15.0, sx: 11.6, sy: 14.0, sz: 0.7 },
    { x: 9.8, y: 7.0, z: -15.0, sx: 11.6, sy: 14.0, sz: 0.7 }
  ]
  root.add(createInstancedBatch(new T.BoxGeometry(1, 1, 1), wallMat, wallBoxes))

  // Luminous floor guide strips & architectural wave ribs (batched into 2 InstancedMesh draw calls!)
  const stripItems = [
    // Atrium central pathway guides
    { x: -3.5, y: 0.095, z: 18.0, sx: 0.16, sy: 0.03, sz: 15.0 },
    { x: 3.5, y: 0.095, z: 18.0, sx: 0.16, sy: 0.03, sz: 15.0 },
    // Tunnel side edge guides
    { x: -3.45, y: 0.095, z: -2.6, sx: 0.2, sy: 0.04, sz: 25.4 },
    { x: 3.45, y: 0.095, z: -2.6, sx: 0.2, sy: 0.04, sz: 25.4 },
    // Corridor floor guides
    { x: 16.2, y: 0.095, z: 11.0, sx: 5.5, sy: 0.03, sz: 0.14 },
    { x: 16.2, y: 0.095, z: 14.2, sx: 5.5, sy: 0.03, sz: 0.14 },
    { x: -16.2, y: 0.095, z: 11.0, sx: 5.5, sy: 0.03, sz: 0.14 },
    { x: -16.2, y: 0.095, z: 14.2, sx: 5.5, sy: 0.03, sz: 0.14 },
    { x: 16.2, y: 0.095, z: -15.7, sx: 5.5, sy: 0.03, sz: 0.14 },
    { x: 16.2, y: 0.095, z: -18.7, sx: 5.5, sy: 0.03, sz: 0.14 },
    { x: -16.2, y: 0.095, z: -15.7, sx: 5.5, sy: 0.03, sz: 0.14 },
    { x: -16.2, y: 0.095, z: -18.7, sx: 5.5, sy: 0.03, sz: 0.14 },
    // Dolphin theater balustrade base glow
    { x: 0, y: 0.21, z: -19.65, sx: 30.2, sy: 0.05, sz: 0.22 }
  ]
  root.add(createInstancedBatch(new T.BoxGeometry(1, 1, 1), neonStripMat, stripItems))

  // Sweeping luminous wave ceiling ribs spanning Atrium, East Hall, West Hall & Dolphin Theater!
  const ribItems = []
  for (let z = 11.5; z <= 25.0; z += 3.35) {
    ribItems.push({ x: 0, y: 12.6, z, sx: 1.0, sy: 0.36, sz: 1.0 })
  }
  for (let z = -17.5; z <= 13.0; z += 5.0) {
    ribItems.push({ x: 25.0, y: 12.2, z, sx: 0.52, sy: 0.34, sz: 1.0 })
    ribItems.push({ x: -25.0, y: 12.0, z, sx: 0.52, sy: 0.34, sz: 1.0 })
  }
  for (let z = -37.0; z <= -17.0; z += 4.8) {
    ribItems.push({ x: 0, y: 13.8, z, sx: 1.15, sy: 0.4, sz: 1.0 })
  }
  root.add(createInstancedBatch(new T.TorusGeometry(14.6, 0.22, 8, 36, PI), neonSecMat, ribItems))

  // ===== 3. ZONE 1: Welcome Deep-Sea Atrium (迎宾深海大厅) =====
  // 3A. Central Giant Luminous Cylindrical Coral Reef Main Tank at (0, 15.8)
  const mainTank = group(root, 0, 0.08, 15.8)
  disc(mainTank, 0x163864, 0, 0.36, 0, 2.65, 0.72).castShadow = false
  disc(mainTank, 0x163864, 0, 12.0, 0, 2.65, 0.5).castShadow = false
  const tankTrimRing = new T.Mesh(new T.TorusGeometry(2.62, 0.1, 8, 40), neonStripMat)
  tankTrimRing.rotation.x = PI / 2
  tankTrimRing.position.y = 0.74
  mainTank.add(tankTrimRing)
  const tankGlass = new T.Mesh(new T.CylinderGeometry(2.35, 2.35, 11.2, 32, 1, true), acrylicGlassMat)
  tankGlass.position.y = 6.3
  tankGlass.renderOrder = 6
  mainTank.add(tankGlass)
  // Glowing inner seabed & central coral spire inside welcome cylinder
  disc(mainTank, 0x1b5c8a, 0, 0.74, 0, 2.25, 0.12).castShadow = false
  const spireMat = new T.MeshStandardMaterial({ color: 0x366494, roughness: 0.75, emissive: 0x0e2a4a, emissiveIntensity: 0.5 })
  const spire = new T.Mesh(new T.ConeGeometry(1.45, 7.6, 9), spireMat)
  spire.position.y = 4.4
  mainTank.add(spire)
  const welcomeCoralColors = [0xff6b8b, 0xffa642, 0xc77dff, 0x3ef0c5, 0xffe04a]
  for (let i = 0; i < 10; i++) {
    const a = i * tau / 10
    const h = 1.6 + (i % 5) * 1.15
    const r = 0.45 + (1 - h / 7.5) * 1.15
    const cm = new T.Mesh(
      new T.DodecahedronGeometry(0.42 + (i % 3) * 0.14, 0),
      new T.MeshStandardMaterial({
        color: welcomeCoralColors[i % welcomeCoralColors.length],
        emissive: welcomeCoralColors[i % welcomeCoralColors.length],
        emissiveIntensity: 0.45,
        roughness: 0.45
      })
    )
    cm.position.set(cos(a) * r, h, sin(a) * r)
    mainTank.add(cm)
  }

  // 3B. Glowing Atrium Directional Signs & Welcome Banner
  const tunnelEntranceSign = buildSignMesh(6.2, 1.55, '🐋 180° 海底全景隧道', '鲸鲨 · 双蝠鲼 · 沉船宝藏 · 投喂鱼群')
  tunnelEntranceSign.position.set(0, 6.2, 9.95)
  root.add(tunnelEntranceSign)

  const eastSign = buildSignMesh(4.4, 1.25, '🪼 梦幻水母圣殿 →', '4色极光灯光秀 · 泡泡雨', '#e694ff', '#1c1148', '#421d7c')
  eastSign.position.set(14.8, 5.2, 12.6)
  eastSign.rotation.y = -PI / 2
  root.add(eastSign)

  const westSign = buildSignMesh(4.4, 1.25, '← 🐧 潮汐池 & 企鹅冰礁', '摸海星 · 企鹅冰山滑道', '#8ef8ff', '#0b345c', '#186a8c')
  westSign.position.set(-14.8, 5.2, 12.6)
  westSign.rotation.y = PI / 2
  root.add(westSign)

  // 3C. Grand South Exit Portal at (0, 0.08, 25.0) ("← 返回萌萌游乐场")
  const exitPortal = group(root, 0, 0.08, 26.0)
  const exitArch = new T.Mesh(new T.TorusGeometry(3.2, 0.36, 10, 32, PI), neonStripMat)
  exitArch.position.y = 1.6
  exitPortal.add(exitArch)
  for (const s of [-1, 1]) {
    box(exitPortal, 0xdff8ff, s * 3.2, 1.6, 0, 0.72, 3.2, 0.78, 0.1).castShadow = false
  }
  const exitDoorMat = new T.MeshStandardMaterial({
    color: 0x8ef8ff, emissive: 0x1ea8e8, emissiveIntensity: 0.62,
    transparent: true, opacity: 0.42, roughness: 0.14, depthWrite: false
  })
  const exitDoorMesh = new T.Mesh(new T.BoxGeometry(5.6, 4.4, 0.18), exitDoorMat)
  exitDoorMesh.position.set(0, 2.2, -0.05)
  exitDoorMesh.renderOrder = 6
  exitPortal.add(exitDoorMesh)
  const exitSignMesh = buildSignMesh(5.8, 1.45, '← 返回萌萌游乐场', '靠近按 E 或点击大门平滑返回', '#ffe47c', '#0e355e', '#177a96')
  exitSignMesh.position.set(0, 5.75, -0.25)
  exitSignMesh.rotation.y = PI
  exitPortal.add(exitSignMesh)
  // Glowing welcome mat right at exitPortalPos (0, 0.08, 25.0)
  const exitMatMesh = new T.Mesh(
    new T.BoxGeometry(4.8, 0.04, 2.0),
    new T.MeshStandardMaterial({ color: 0x3ef0ff, emissive: 0x1eb4e8, emissiveIntensity: 0.85 })
  )
  exitMatMesh.position.set(0, 0.02, -1.0)
  exitPortal.add(exitMatMesh)
  exitHitTargets.push(exitDoorMesh, exitSignMesh, exitMatMesh)

  // ===== 4. ZONE 2: 180° Acrylic Underwater Tunnel & Abyssal Ocean Tank =====
  // Tunnel runs along Z from +9.6 to -15.2 (length = 24.8m, center Z = -2.8)
  const tunnelLen = 24.8
  const tunnelMidZ = -2.8
  const tunnelRad = 4.35
  // Place acrylic shell strictly outside the metallic arch ribs (R = tunnelRad + 0.20) & render BackSide only
  // Subdivide along tunnel length (16 segments) so near-plane clipping stays rock-solid near tunnel mouths!
  const tunnelArchGeo = new T.CylinderGeometry(tunnelRad + 0.20, tunnelRad + 0.20, tunnelLen, 36, 16, true, 0, PI)
  tunnelArchGeo.rotateZ(PI / 2)
  tunnelArchGeo.rotateY(PI / 2)
  const acrylicTunnelUniforms = {
    uTime: { value: 0 },
    uColor: { value: new T.Color(AURORA_THEMES[0].primary) }
  }
  const tunnelGlassMat = new T.ShaderMaterial({
    vertexShader: ACRYLIC_TUNNEL_VERT,
    fragmentShader: ACRYLIC_TUNNEL_FRAG,
    uniforms: acrylicTunnelUniforms,
    transparent: true,
    side: T.BackSide,
    depthTest: true,
    depthWrite: false
  })
  const tunnelGlass = new T.Mesh(tunnelArchGeo, tunnelGlassMat)
  tunnelGlass.position.set(0, 0.08, tunnelMidZ)
  tunnelGlass.renderOrder = 2
  root.add(tunnelGlass)

  // Metallic structural tunnel arch ribs every 3.1m + sleek acrylic base curbs & longitudinal mullions
  const tRibItems = []
  for (let z = -14.8; z <= 9.6; z += 3.05) {
    tRibItems.push({ x: 0, y: 0.08, z })
  }
  root.add(createInstancedBatch(new T.TorusGeometry(tunnelRad + 0.06, 0.13, 8, 28, PI), trimMat, tRibItems))
  // Longitudinal steel glazing mullions & acrylic curb ledges framing the curved tunnel glass
  for (const s of [-1, 1]) {
    const curb = new T.Mesh(new T.BoxGeometry(0.32, 0.24, tunnelLen), trimMat)
    curb.position.set(s * (tunnelRad - 0.1), 0.18, tunnelMidZ)
    root.add(curb)
    // Mid-height sleek glass panel seam bar at 45° along the curved acrylic shell
    const ang = PI * 0.25
    const mullion = new T.Mesh(new T.BoxGeometry(0.08, 0.08, tunnelLen), trimMat)
    mullion.position.set(s * cos(ang) * tunnelRad, 0.08 + sin(ang) * tunnelRad, tunnelMidZ)
    root.add(mullion)
  }

  // Subtle Animated Underwater Caustic Net projected onto Tunnel Walkway & Outer Abyssal Seabed!
  // Subdivided grids + NormalBlending + grazing/distance fade prevent any w≈0 clipping depth corruption or glare band!
  const floorCausticUniforms = {
    uTime: { value: 0 },
    uColor: { value: new T.Color(AURORA_THEMES[0].primary) },
    uIntensity: { value: 0.34 }
  }
  const floorCausticMat = new T.ShaderMaterial({
    vertexShader: `varying vec3 vWorldPos; varying vec2 vUv; void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vWorldPos = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: FLOOR_CAUSTIC_FRAG,
    uniforms: floorCausticUniforms,
    transparent: true,
    blending: T.NormalBlending,
    depthTest: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  })
  const walkwayCaustic = new T.Mesh(new T.PlaneGeometry(6.6, tunnelLen - 0.8, 8, 24), floorCausticMat)
  walkwayCaustic.rotation.x = -PI / 2
  walkwayCaustic.position.set(0, 0.098, tunnelMidZ)
  walkwayCaustic.renderOrder = 3
  root.add(walkwayCaustic)

  // Place subdivided outer seabed caustic sheets strictly outside the tunnel corridor (|x| >= 4.4)
  // so they never pass under the walkway or cross the camera near-plane at tunnel entrance!
  const seabedCausticUniforms = {
    uTime: floorCausticUniforms.uTime,
    uColor: floorCausticUniforms.uColor,
    uIntensity: { value: 0.24 }
  }
  const seabedCausticMat = new T.ShaderMaterial({
    vertexShader: floorCausticMat.vertexShader,
    fragmentShader: FLOOR_CAUSTIC_FRAG,
    uniforms: seabedCausticUniforms,
    transparent: true,
    blending: T.NormalBlending,
    depthTest: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  })
  const seabedCausticGeo = new T.PlaneGeometry(11.6, 23.8, 10, 20)
  for (const s of [-1, 1]) {
    const sc = new T.Mesh(seabedCausticGeo, seabedCausticMat)
    sc.rotation.x = -PI / 2
    sc.position.set(s * 10.2, -0.30, -2.9)
    sc.renderOrder = 3
    root.add(sc)
  }

  // Sandy rippled deep-ocean seabed under the Abyssal Tank (subdivided 16x16, strictly below walkway y = 0.08!)
  const seabedTex = paint(c => {
    const gr = c.createRadialGradient(256, 256, 20, 256, 256, 256)
    gr.addColorStop(0, '#1b5f8c')
    gr.addColorStop(0.65, '#12466c')
    gr.addColorStop(1, '#092d4d')
    c.fillStyle = gr
    c.fillRect(0, 0, 512, 512)
    c.strokeStyle = 'rgba(115, 236, 255, 0.18)'
    c.lineWidth = 4
    for (let r = 24; r < 248; r += 26) {
      c.beginPath(); c.arc(256, 256, r, 0, tau); c.stroke()
    }
  })
  const seabed = new T.Mesh(
    new T.PlaneGeometry(33.5, 25.8, 16, 16),
    new T.MeshStandardMaterial({ map: seabedTex, roughness: 0.88 })
  )
  seabed.rotation.x = -PI / 2
  seabed.position.set(0, -0.35, tunnelMidZ)
  root.add(seabed)

  // 4A. Fluorescent Multi-Layer Coral Reefs (1 InstancedMesh draw call!)
  const coralItems = []
  const coralPalette = [0xff6b8b, 0xff9f45, 0xc46eff, 0x3ef0c5, 0xffd24c, 0x55b8ff, 0xff5ca8]
  const reefClusters = [
    [-7.8, 5.5], [-10.5, 1.5], [-8.2, -6.5], [-11.8, -10.5], [-6.8, -12.2],
    [7.8, 5.8], [10.6, 2.2], [7.6, -5.8], [11.5, -10.2], [6.8, -12.0],
    [-12.2, 6.8], [12.4, 6.2]
  ]
  reefClusters.forEach(([rx, rz], ci) => {
    for (let k = 0; k < 7; k++) {
      const a = k * tau / 7 + ci * 0.7
      const dist = 0.7 + (k % 3) * 0.95
      const sy = 0.85 + ((ci + k) % 5) * 0.52
      coralItems.push({
        x: rx + cos(a) * dist,
        y: -0.25 + sy * 0.45,
        z: rz + sin(a) * dist,
        sx: 0.55 + (k % 3) * 0.28,
        sy,
        sz: 0.55 + ((k + 1) % 3) * 0.28,
        ry: a,
        color: coralPalette[(ci + k) % coralPalette.length]
      })
    }
  })
  const coralMat = new T.MeshStandardMaterial({ roughness: 0.48, emissive: 0x182a48, emissiveIntensity: 0.55 })
  root.add(createInstancedBatch(new T.DodecahedronGeometry(0.82, 0), coralMat, coralItems))

  // 4B. Swaying Underwater Kelp Ribbons (1 InstancedMesh + animated vertex sway!)
  const kelpUniforms = { uTime: { value: 0 } }
  const kelpMat = new T.MeshStandardMaterial({
    color: 0x22d6a0, emissive: 0x0b4a3e, emissiveIntensity: 0.55, roughness: 0.5, side: T.DoubleSide
  })
  kelpMat.onBeforeCompile = shader => {
    shader.uniforms.uTime = kelpUniforms.uTime
    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float hFact = clamp((position.y + 0.5), 0.0, 1.0);
       transformed.x += sin(uTime * 2.1 + position.y * 3.5 + instanceMatrix[3][0] * 0.7 + instanceMatrix[3][2] * 0.5) * 0.35 * hFact * hFact;`
    )
  }
  const kelpItems = []
  reefClusters.forEach(([rx, rz], ci) => {
    for (let k = 0; k < 6; k++) {
      const a = k * 1.15 + ci
      const h = 2.4 + ((ci + k) % 4) * 0.95
      kelpItems.push({
        x: rx + cos(a) * 1.85,
        y: -0.3 + h * 0.5,
        z: rz + sin(a) * 1.85,
        ry: a,
        sx: 0.34,
        sy: h,
        sz: 0.08,
        color: k % 2 ? 0x1ed89f : 0x45f0b8
      })
    }
  })
  root.add(createInstancedBatch(new T.BoxGeometry(1, 1, 1, 1, 5, 1), kelpMat, kelpItems))

  // 4C. Sunken Wooden Shipwreck (West side of tunnel, x = -9.6, z = -2.2)
  const ship = group(root, -9.8, -0.1, -2.2)
  ship.rotation.set(0.08, 0.55, -0.18)
  const woodMat = new T.MeshStandardMaterial({ color: 0x6b3e24, roughness: 0.82 })
  box(ship, woodMat, 0, 0.9, 0, 2.5, 1.6, 5.8, 0.14).castShadow = false
  box(ship, woodMat, 0, 1.9, -1.7, 2.3, 1.2, 2.2, 0.1).castShadow = false
  const mast = new T.Mesh(new T.CylinderGeometry(0.12, 0.16, 5.4, 8), woodMat)
  mast.position.set(0, 3.6, 0.4)
  mast.rotation.z = 0.22
  ship.add(mast)
  const crossYard = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 3.0, 6), woodMat)
  crossYard.position.set(0.35, 4.8, 0.4)
  crossYard.rotation.z = PI / 2 + 0.2
  ship.add(crossYard)
  const lantern = new T.Mesh(
    new T.SphereGeometry(0.28, 8, 6),
    new T.MeshStandardMaterial({ color: 0xffe47c, emissive: 0xffb830, emissiveIntensity: 1.5 })
  )
  lantern.position.set(0, 2.75, -2.6)
  ship.add(lantern)

  // 4D. Glowing Golden Treasure Chest (East side of tunnel, x = +8.6, z = -1.6)
  const chest = group(root, 8.6, -0.25, -1.6)
  chest.rotation.y = -0.58
  box(chest, 0x8f4e28, 0, 0.52, 0, 1.85, 1.0, 1.2, 0.08).castShadow = false
  box(chest, 0xffc83b, 0, 1.05, -0.44, 1.9, 0.36, 1.15, 0.06).rotation.x = -0.68
  const goldMat = new T.MeshStandardMaterial({ color: 0xffe864, emissive: 0xffb320, emissiveIntensity: 1.3, roughness: 0.22 })
  const goldPile = new T.Mesh(new T.SphereGeometry(0.75, 10, 8), goldMat)
  goldPile.scale.set(1.05, 0.45, 0.65)
  goldPile.position.set(0, 1.02, 0.05)
  chest.add(goldPile)

  // 4E. Tunnel Feeding Interactive Console at (2.55, 0.08, -2.5)
  const feedConsole = group(root, 2.55, 0.08, -2.5)
  disc(feedConsole, 0x163d6e, 0, 0.42, 0, 0.48, 0.84).castShadow = false
  const feedOrbMat = new T.MeshStandardMaterial({
    color: 0xffe46b, emissive: 0xffb830, emissiveIntensity: 1.4, roughness: 0.16
  })
  const feedOrb = new T.Mesh(new T.OctahedronGeometry(0.32, 1), feedOrbMat)
  feedOrb.position.y = 1.26
  feedConsole.add(feedOrb)

  // 4F. Underwater Caustics God-Ray Light Shafts (Shared ShaderMaterial!)
  const causticUniforms = {
    uTime: { value: 0 },
    uColor: { value: new T.Color(AURORA_THEMES[0].primary) }
  }
  const causticMat = new T.ShaderMaterial({
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: CAUSTIC_FRAG,
    uniforms: causticUniforms,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide
  })
  // Keep all tunnel light shafts strictly outside the R=4.55m acrylic arch shell (inner edge |x| >= 5.6m)
  const causticGeo = new T.PlaneGeometry(5.2, 14.0, 2, 4)
  const causticSpots = [
    [-8.6, 7.8, 2.5, 0.28], [8.6, 7.8, -2.5, -0.32],
    [-8.4, 8.2, -9.2, 0.2], [8.4, 8.0, 4.5, -0.22],
    [25.0, 8.4, -1.5, 0.4],
    [0.0, 9.2, -26.5, 0.1]
  ]
  for (const [cx, cy, cz, rot] of causticSpots) {
    const p = new T.Mesh(causticGeo, causticMat)
    p.position.set(cx, cy, cz)
    p.rotation.set(0, rot, 0.14)
    p.renderOrder = 4
    root.add(p)
  }

  // ===== 5. Hero Tunnel Marine Life =====
  // 5A. Giant Spotted Whale Shark (articulated 4-segment body with luminous spots & top-down skylight!)
  const whaleShark = new T.Group()
  const wsBodyMat = new T.MeshStandardMaterial({ color: 0x2e8ece, roughness: 0.28, emissive: 0x18588c, emissiveIntensity: 0.82 })
  const wsBellyMat = new T.MeshStandardMaterial({ color: 0xe6fbff, emissive: 0x4ca6d8, emissiveIntensity: 0.42, roughness: 0.4 })
  const wsSpotMat = new T.MeshBasicMaterial({ color: 0xf4feff })
  const wsHead = new T.Mesh(new T.SphereGeometry(1, 18, 14), wsBodyMat)
  wsHead.scale.set(1.42, 0.86, 2.38)
  wsHead.position.set(0, 0, 1.45)
  whaleShark.add(wsHead)
  const wsBelly = new T.Mesh(new T.SphereGeometry(0.95, 14, 10), wsBellyMat)
  wsBelly.scale.set(1.32, 0.46, 2.22)
  wsBelly.position.set(0, -0.34, 1.35)
  whaleShark.add(wsBelly)
  // 42 crisp luminous white checkerboard spots & flank markings across back & sides!
  const spotItems = []
  for (let row = 0; row < 8; row++) {
    const z = 2.95 - row * 0.46
    for (let col = -2; col <= 2; col++) {
      if ((row + col) % 2 !== 0 && abs(col) === 2) continue
      const sx = col * 0.46 * (1 - row * 0.04)
      const sy = 0.78 - abs(col) * 0.15 - row * 0.025
      spotItems.push({ x: sx, y: sy, z, sx: 0.115, sy: 0.075, sz: 0.115 })
    }
  }
  // Subtle lower-flank white spots clearly visible when looking UP from inside the glass tunnel!
  for (let i = 0; i < 10; i++) {
    const s = i % 2 === 0 ? -1 : 1
    const k = Math.floor(i / 2)
    spotItems.push({ x: s * (1.22 - k * 0.07), y: -0.05, z: 2.35 - k * 0.65, sx: 0.11, sy: 0.08, sz: 0.14 })
  }
  whaleShark.add(createInstancedBatch(new T.SphereGeometry(1, 6, 5), wsSpotMat, spotItems))
  for (const s of [-1, 1]) {
    const fin = new T.Mesh(new T.SphereGeometry(1, 10, 8), wsBodyMat)
    fin.scale.set(1.75, 0.16, 0.76)
    fin.position.set(s * 1.68, -0.18, 0.9)
    fin.rotation.y = -s * 0.42
    whaleShark.add(fin)
  }
  const wsDorsal = new T.Mesh(new T.ConeGeometry(0.56, 1.42, 8), wsBodyMat)
  wsDorsal.position.set(0, 1.08, 0.15)
  wsDorsal.rotation.x = -0.35
  whaleShark.add(wsDorsal)
  const wsTail1 = group(whaleShark, 0, 0, -0.7)
  const wsT1 = new T.Mesh(new T.SphereGeometry(0.86, 12, 10), wsBodyMat)
  wsT1.scale.set(0.86, 0.74, 1.68)
  wsT1.position.z = -0.95
  wsTail1.add(wsT1)
  const wsTail2 = group(wsTail1, 0, 0, -2.0)
  const wsT2 = new T.Mesh(new T.ConeGeometry(0.5, 2.15, 8), wsBodyMat)
  wsT2.rotation.x = -PI / 2
  wsT2.position.z = -1.0
  wsTail2.add(wsT2)
  const wsFluke = new T.Mesh(new T.BoxGeometry(0.14, 2.35, 0.88), wsBodyMat)
  wsFluke.position.z = -2.18
  wsTail2.add(wsFluke)
  root.add(whaleShark)

  // 5B. Pair of Graceful Flapping Giant Manta Rays
  const mantaMat = new T.MeshStandardMaterial({ color: 0x264e94, roughness: 0.34, emissive: 0x163878, emissiveIntensity: 0.5 })
  function makeManta() {
    const g = new T.Group()
    const body = new T.Mesh(new T.SphereGeometry(0.68, 10, 8), mantaMat)
    body.scale.set(1.05, 0.25, 1.7)
    g.add(body)
    const wings = []
    for (const s of [-1, 1]) {
      const wPivot = group(g, s * 0.45, 0, 0)
      const wing = new T.Mesh(new T.ConeGeometry(1.12, 2.3, 4), mantaMat)
      wing.rotation.z = -s * PI / 2
      wing.scale.set(0.24, 1.0, 1.18)
      wing.position.x = s * 1.05
      wPivot.add(wing)
      wings.push(wPivot)
    }
    const tail = new T.Mesh(new T.CylinderGeometry(0.03, 0.07, 2.3, 6), mantaMat)
    tail.rotation.x = PI / 2
    tail.position.z = -1.9
    g.add(tail)
    root.add(g)
    return { root: g, wings }
  }
  const mantas = [makeManta(), makeManta()]

  // 5C. Giant Leisurely Sea Turtle (swimming in tunnel tank — softly backlit with teal-jade glow!)
  const turtleMat = new T.MeshStandardMaterial({ color: 0x4ed99e, roughness: 0.34, emissive: 0x1e9474, emissiveIntensity: 0.78 })
  const shellMat = new T.MeshStandardMaterial({ color: 0x36ba8e, roughness: 0.32, emissive: 0x187c6a, emissiveIntensity: 0.72 })
  const shellRimMat = new T.MeshStandardMaterial({ color: 0x8ef5c8, roughness: 0.3, emissive: 0x2ec49c, emissiveIntensity: 0.65 })
  function makeSeaTurtle(scale = 1) {
    const g = new T.Group()
    g.scale.setScalar(scale)
    const sh = new T.Mesh(new T.SphereGeometry(0.85, 12, 10), shellMat)
    sh.scale.set(1.0, 0.46, 1.28)
    g.add(sh)
    const rim = new T.Mesh(new T.TorusGeometry(0.76, 0.09, 8, 18), shellRimMat)
    rim.rotation.x = PI / 2
    rim.scale.set(1.02, 1.28, 1.0)
    rim.position.y = -0.05
    g.add(rim)
    const hd = new T.Mesh(new T.SphereGeometry(0.32, 10, 8), turtleMat)
    hd.scale.set(0.88, 0.78, 1.15)
    hd.position.set(0, 0.05, 1.2)
    g.add(hd)
    const flippers = []
    for (const s of [-1, 1]) {
      const fp = group(g, s * 0.72, -0.05, 0.42)
      const fl = new T.Mesh(new T.SphereGeometry(0.42, 8, 6), turtleMat)
      fl.scale.set(1.45, 0.16, 0.56)
      fl.position.x = s * 0.48
      fp.add(fl)
      flippers.push(fp)
      const rear = new T.Mesh(new T.SphereGeometry(0.28, 7, 5), turtleMat)
      rear.scale.set(0.95, 0.15, 0.55)
      rear.position.set(s * 0.56, -0.08, -0.82)
      g.add(rear)
    }
    return { root: g, flippers }
  }
  const giantTurtle = makeSeaTurtle(1.25)
  root.add(giantTurtle.root)

  // 5D. 180 Instanced Streamlined Sculpted Tropical Fish (Body + Forked Tail Fin + Dorsal & Pectoral Fins, 1 Draw Call!)
  const FISH_COUNT = 180
  function buildStreamlinedFishGeo() {
    const parts = []
    // 1. Sleek fusiform fish body (lathed along Z: nose +0.34 -> plump mid -> narrow peduncle -0.26)
    const body = new T.SphereGeometry(1, 12, 8)
    const bp = body.attributes.position
    for (let i = 0; i < bp.count; i++) {
      const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i)
      // Taper tail half (-Z) more sharply than rounded snout (+Z)
      const taper = z < 0 ? 1.0 - (-z) * 0.62 : 1.0 - z * 0.25
      bp.setXYZ(i, x * 0.115 * taper, y * 0.195 * taper, z * 0.34)
    }
    body.computeVertexNormals()
    parts.push(body)

    // 2. Distinct forked V-shaped caudal tail fin (upper & lower lobes extending to -0.58)
    for (const s of [-1, 1]) {
      const lobe = new T.ConeGeometry(0.085, 0.32, 4)
      lobe.scale(0.24, 1.0, 0.9)
      lobe.rotateX(s > 0 ? -PI * 0.66 : -PI * 0.34)
      lobe.translate(0, s * 0.095, -0.40)
      parts.push(lobe)
    }

    // 3. Swept-back dorsal fin atop body
    const dorsal = new T.ConeGeometry(0.09, 0.19, 4)
    dorsal.scale(0.22, 1.0, 1.25)
    dorsal.rotateX(-0.42)
    dorsal.translate(0, 0.20, -0.02)
    parts.push(dorsal)

    // 4. Twin cute side pectoral fins
    for (const s of [-1, 1]) {
      const pec = new T.ConeGeometry(0.06, 0.16, 4)
      pec.scale(0.25, 1.0, 0.75)
      pec.rotateZ(s * 1.15)
      pec.rotateY(-s * 0.35)
      pec.translate(s * 0.12, -0.04, 0.04)
      parts.push(pec)
    }

    // Keep only position + normal so mergeGeometries never mismatches UVs
    for (const g of parts) {
      for (const attr of Object.keys(g.attributes)) {
        if (attr !== 'position' && attr !== 'normal') g.deleteAttribute(attr)
      }
      if (!g.attributes.normal) g.computeVertexNormals()
    }
    const merged = mergeGeometries(parts, false)
    parts.forEach(g => g.dispose())
    return merged
  }

  const fishGeo = buildStreamlinedFishGeo()
  const fishUniforms = { uTime: { value: 0 } }
  const fishMat = new T.MeshStandardMaterial({ roughness: 0.24, emissive: 0x265884, emissiveIntensity: 0.88 })
  fishMat.onBeforeCompile = shader => {
    shader.uniforms.uTime = fishUniforms.uTime
    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float tailMask = clamp((-position.z - 0.04) / 0.52, 0.0, 1.0);
       transformed.x += sin(uTime * 10.5 + instanceMatrix[3][0] * 1.3 + instanceMatrix[3][2] * 0.9) * 0.14 * tailMask * tailMask;`
    )
  }
  const fishMesh = new T.InstancedMesh(fishGeo, fishMat, FISH_COUNT)
  fishMesh.frustumCulled = false
  const fishPalette = [0xff8c38, 0x3ee8ff, 0xffe045, 0xff6fa8, 0x7cff75, 0xb87cff]
  const fishData = []
  const tmpCol = new T.Color()
  for (let i = 0; i < FISH_COUNT; i++) {
    // School 0 (120 fish): tunnel abyssal tank; School 1 (30 fish): welcome coral cylinder; School 2 (30 fish): high tunnel canopy
    const school = i < 120 ? 0 : i < 150 ? 1 : 2
    fishData.push({
      school,
      angle: (i / FISH_COUNT) * tau * 5,
      speed: 0.42 + (i % 8) * 0.065,
      rx: school === 1 ? 1.55 + (i % 4) * 0.14 : 6.4 + (i % 6) * 1.15,
      rz: school === 1 ? 1.55 + (i % 4) * 0.14 : 9.2 + (i % 5) * 1.4,
      yBase: school === 1 ? 2.2 + (i % 7) * 1.25 : school === 2 ? 6.2 + (i % 5) * 0.85 : 2.0 + (i % 6) * 1.1,
      phase: i * 0.67,
      scale: school === 1 ? 0.56 + (i % 3) * 0.12 : 0.76 + (i % 4) * 0.22
    })
    tmpCol.setHex(fishPalette[i % fishPalette.length])
    fishMesh.setColorAt(i, tmpCol)
  }
  fishMesh.instanceColor.needsUpdate = true
  root.add(fishMesh)

  // ===== 6. ZONE 3: Bioluminescent Jellyfish Sanctuary (梦幻水母圣殿 — East Hall) =====
  // 4 Tall Glowing Cylindrical Jellyfish Columns
  const jellyColCoords = [
    [20.6, 3.7], [29.4, 3.7], [20.6, -6.7], [29.4, -6.7]
  ]
  const jellyColMats = []
  const colColors = [0x45e8ff, 0xc77dff, 0xff78b8, 0x4ef5cc]
  jellyColCoords.forEach(([jx, jz], idx) => {
    disc(root, 0x1a345c, jx, 0.34, jz, 1.24, 0.52).castShadow = false
    disc(root, 0x1a345c, jx, 10.6, jz, 1.24, 0.45).castShadow = false
    const mat = columnGlassMat.clone()
    mat.color.setHex(colColors[idx])
    mat.emissive.setHex(colColors[idx])
    const cyl = new T.Mesh(new T.CylinderGeometry(1.04, 1.04, 10.0, 20, 1, true), mat)
    cyl.position.set(jx, 5.55, jz)
    cyl.renderOrder = 6
    root.add(cyl)
    jellyColMats.push(mat)
  })

  // Starlight Photo Stage & Aurora Interactive Prism Console at (25.0, 0.08, -1.5)
  const auroraStage = group(root, 25.0, 0.08, -1.5)
  disc(auroraStage, 0x132b54, 0, 0.04, 0, 3.4, 0.08).castShadow = false
  const stageRing = new T.Mesh(new T.TorusGeometry(3.35, 0.08, 8, 44), neonStripMat)
  stageRing.rotation.x = PI / 2
  stageRing.position.y = 0.09
  auroraStage.add(stageRing)
  const stageRingIn = new T.Mesh(new T.TorusGeometry(1.85, 0.05, 8, 36), neonSecMat)
  stageRingIn.rotation.x = PI / 2
  stageRingIn.position.y = 0.09
  auroraStage.add(stageRingIn)

  const auroraConsole = group(auroraStage, 0, 0, 0)
  disc(auroraConsole, 0x1d4778, 0, 0.45, 0, 0.85, 0.9).castShadow = false
  const auroraOrbMat = new T.MeshStandardMaterial({
    color: 0x7ef8ff, emissive: 0x22d8ff, emissiveIntensity: 1.5, roughness: 0.14
  })
  const auroraPrism = new T.Mesh(new T.OctahedronGeometry(0.46, 0), auroraOrbMat)
  auroraPrism.position.y = 1.48
  auroraConsole.add(auroraPrism)

  // 28 Bioluminescent Pulsing Jellyfish (8 columns + 12 Jellyfish Hall canopy + 8 visible directly ahead in the Tunnel Tank!)
  // Ultra-efficient: 1 InstancedMesh for bells + 1 InstancedMesh for sinusoidal tentacles = 2 Draw Calls!
  const JELLY_SPOTS = [
    // Inside the 4 glowing columns
    [20.6, 3.6, 3.7, 0.72], [20.6, 7.0, 3.7, 0.62],
    [29.4, 4.2, 3.7, 0.72], [29.4, 7.4, 3.7, 0.6],
    [20.6, 3.8, -6.7, 0.72], [20.6, 7.2, -6.7, 0.62],
    [29.4, 4.0, -6.7, 0.72], [29.4, 6.9, -6.7, 0.6],
    // Floating serenely overhead in Jellyfish Sanctuary cathedral canopy
    [25.0, 7.2, -1.5, 1.45],
    [22.4, 6.2, -1.5, 1.15], [27.8, 6.6, -1.5, 1.18],
    [25.0, 6.4, 2.2, 1.12], [25.0, 6.8, -5.2, 1.16],
    [23.2, 8.6, 1.4, 1.02], [27.0, 8.9, -4.4, 1.08],
    [22.2, 8.4, -4.2, 0.96], [27.6, 8.2, 1.6, 1.0],
    [25.0, 9.8, 6.8, 1.12], [25.0, 9.4, -10.8, 1.1],
    [28.5, 7.5, -11.5, 0.94],
    // 8 Luminous Showcase Jellyfish flanking & framing the 180° Underwater Tunnel sightline (outside glass arch!)
    [-5.6, 4.4, -7.8, 1.08], [5.8, 4.8, -7.2, 1.12],
    [-6.6, 5.6, -11.6, 1.18], [6.4, 5.4, -11.4, 1.15],
    [-2.5, 5.6, -13.6, 1.05], [2.6, 5.8, -13.8, 1.08],
    [-5.8, 3.8, -2.6, 0.92], [5.9, 4.1, -3.2, 0.96]
  ]
  const jellyBellMat = new T.MeshStandardMaterial({
    color: 0xffffff, emissive: 0x72d8ff, emissiveIntensity: 1.35,
    transparent: true, opacity: 0.78, roughness: 0.14, side: T.DoubleSide, depthWrite: false
  })
  const jellyBellMesh = new T.InstancedMesh(
    new T.SphereGeometry(0.62, 16, 12, 0, tau, 0, PI * 0.62),
    jellyBellMat,
    JELLY_SPOTS.length
  )
  const jellyPalette = [0xff78dc, 0x56f6ff, 0xc87eff, 0xff98c8, 0x62ffea]
  for (let i = 0; i < JELLY_SPOTS.length; i++) {
    tmpCol.setHex(jellyPalette[i % jellyPalette.length])
    jellyBellMesh.setColorAt(i, tmpCol)
  }
  if (jellyBellMesh.instanceColor) jellyBellMesh.instanceColor.needsUpdate = true
  jellyBellMesh.renderOrder = 5
  jellyBellMesh.frustumCulled = false
  root.add(jellyBellMesh)

  // Sinusoidal swaying tentacles via custom vertex animation (1 InstancedMesh!)
  const TENT_PER_JELLY = 5
  const tentUniforms = { uTime: { value: 0 } }
  const jellyTentMat = new T.MeshStandardMaterial({
    color: 0xffffff, emissive: 0x9cf0ff, emissiveIntensity: 1.25,
    transparent: true, opacity: 0.68, roughness: 0.2, depthWrite: false
  })
  jellyTentMat.onBeforeCompile = shader => {
    shader.uniforms.uTime = tentUniforms.uTime
    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float swayDepth = clamp(0.5 - position.y, 0.0, 1.0);
       transformed.x += sin(uTime * 3.1 + position.y * 4.5 + instanceMatrix[3][0] * 1.3) * 0.24 * swayDepth;
       transformed.z += cos(uTime * 2.7 + position.y * 4.2 + instanceMatrix[3][2] * 1.1) * 0.24 * swayDepth;`
    )
  }
  const jellyTentMesh = new T.InstancedMesh(
    new T.CylinderGeometry(0.03, 0.01, 1.75, 5, 6),
    jellyTentMat,
    JELLY_SPOTS.length * TENT_PER_JELLY
  )
  for (let i = 0; i < JELLY_SPOTS.length; i++) {
    tmpCol.setHex(jellyPalette[i % jellyPalette.length])
    for (let t = 0; t < TENT_PER_JELLY; t++) {
      jellyTentMesh.setColorAt(i * TENT_PER_JELLY + t, tmpCol)
    }
  }
  if (jellyTentMesh.instanceColor) jellyTentMesh.instanceColor.needsUpdate = true
  jellyTentMesh.renderOrder = 5
  jellyTentMesh.frustumCulled = false
  root.add(jellyTentMesh)

  // ===== 7. ZONE 4: Dolphin Splash Theater (海豚跃水表演剧场 — North Hall) =====
  const poolCenter = new T.Vector3(0, 0.08, -29.0)
  const poolRadius = 9.2

  // Pool deep basin floor & curved concrete coping rim
  const poolBasin = new T.Mesh(
    new T.CylinderGeometry(poolRadius + 0.3, poolRadius + 0.3, 2.0, 48, 1, true),
    new T.MeshStandardMaterial({ color: 0x0b4c7a, roughness: 0.55, side: T.DoubleSide })
  )
  poolBasin.position.set(poolCenter.x, -0.7, poolCenter.z)
  root.add(poolBasin)
  const poolFloor = new T.Mesh(
    new T.CircleGeometry(poolRadius + 0.25, 48),
    new T.MeshStandardMaterial({ color: 0x0d5c8c, roughness: 0.7 })
  )
  poolFloor.rotation.x = -PI / 2
  poolFloor.position.set(poolCenter.x, -1.65, poolCenter.z)
  root.add(poolFloor)

  // GLSL Dynamic Ripple Water Surface for Dolphin Performance Pool
  const poolUniforms = {
    uTime: { value: 0 },
    uColorA: { value: new T.Color(0x0b7ec2) },
    uColorB: { value: new T.Color(0x5ef2ff) },
    uSplashPos: { value: new T.Vector3(0, 0.3, -27.2) },
    uSplashAge: { value: 10.0 }
  }
  const poolWaterMat = new T.ShaderMaterial({
    vertexShader: POOL_WATER_VERT,
    fragmentShader: POOL_WATER_FRAG,
    uniforms: poolUniforms,
    transparent: true,
    depthWrite: false
  })
  const poolWater = new T.Mesh(new T.CircleGeometry(poolRadius, 48), poolWaterMat)
  poolWater.rotation.x = -PI / 2
  poolWater.position.set(poolCenter.x, 0.32, poolCenter.z)
  poolWater.renderOrder = 5
  root.add(poolWater)

  // Crystal safety glass balustrade separating walkway (z = -19.4) from pool
  const railGlass = new T.Mesh(new T.BoxGeometry(28.0, 1.05, 0.08), acrylicGlassMat)
  railGlass.position.set(0, 0.72, -19.65)
  railGlass.renderOrder = 6
  root.add(railGlass)
  box(root, trimMat, 0, 1.26, -19.65, 28.2, 0.08, 0.14, 0.02).castShadow = false

  // Curved Tiered Audience Bleachers wrapping North/East/West arc of the pool (1 InstancedMesh!)
  const bleacherItems = []
  const seatCols = [0x1c6eb8, 0x2692d4, 0x34b4e8]
  for (let tier = 0; tier < 3; tier++) {
    const r = poolRadius + 2.2 + tier * 1.45
    const y = 0.7 + tier * 0.92
    for (let s = 0; s < 11; s++) {
      const a = PI + 0.16 + (s / 10) * (PI - 0.32) // North arc (-Z)
      bleacherItems.push({
        x: poolCenter.x + cos(a) * r,
        y,
        z: poolCenter.z + sin(a) * r,
        ry: -a + PI / 2,
        sx: 3.6,
        sy: 0.72,
        sz: 1.25,
        color: seatCols[tier]
      })
    }
  }
  root.add(createInstancedBatch(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.48 }), bleacherItems))

  // Glowing Rainbow Performance Hoop suspended over Dolphin Pool at (0, 4.35, -26.8)
  const hoopGroup = group(root, 0, 4.35, -26.8)
  const rainbowCols = [0xff5e8e, 0xffc845, 0x4ef5b8, 0x3ec8ff, 0xc478ff]
  rainbowCols.forEach((hex, idx) => {
    const seg = new T.Mesh(
      new T.TorusGeometry(2.05, 0.14, 10, 16, tau / 5 + 0.06),
      new T.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 1.25, roughness: 0.18 })
    )
    seg.rotation.z = idx * (tau / 5)
    hoopGroup.add(seg)
  })
  // Support arch holding the Rainbow Hoop
  const hoopStand = new T.Mesh(new T.CylinderGeometry(0.12, 0.16, 4.5, 8), trimMat)
  hoopStand.position.set(0, 4.3, 0)
  hoopGroup.add(hoopStand)

  // Dolphin Theater Banner & Front Show Lectern Console
  const dolphinSign = buildSignMesh(6.6, 1.5, '🐬 海豚跃水表演剧场', '按 E 或点击彩虹光环启动海豚空翻穿环大秀', '#7bf8ff', '#093466', '#1684b0')
  dolphinSign.position.set(0, 9.6, -38.8)
  root.add(dolphinSign)

  const dolphinConsole = group(root, 0, 0.2, -19.25)
  dolphinConsole.userData.spotId = 'dolphinShow'
  disc(dolphinConsole, 0x164272, 0, 0.42, 0, 0.56, 0.84).castShadow = false
  const dolphinBtnMat = new T.MeshStandardMaterial({
    color: 0x5ef8ff, emissive: 0x22d8ff, emissiveIntensity: 1.5, roughness: 0.16
  })
  const dolphinBtn = new T.Mesh(new T.SphereGeometry(0.28, 12, 10), dolphinBtnMat)
  dolphinBtn.position.y = 1.15
  dolphinConsole.add(dolphinBtn)

  // 3 Adorable Performing Dolphins
  function makeDolphin(hex) {
    const g = new T.Group()
    const mat = new T.MeshStandardMaterial({ color: hex, roughness: 0.22, emissive: 0x0b3456, emissiveIntensity: 0.45 })
    const bellyMat = new T.MeshStandardMaterial({ color: 0xe6fbff, roughness: 0.35 })
    const body = new T.Mesh(new T.SphereGeometry(0.56, 12, 10), mat)
    body.scale.set(0.76, 0.74, 2.38)
    g.add(body)
    const belly = new T.Mesh(new T.SphereGeometry(0.48, 10, 8), bellyMat)
    belly.scale.set(0.68, 0.42, 2.05)
    belly.position.set(0, -0.22, 0.1)
    g.add(belly)
    const snout = new T.Mesh(new T.ConeGeometry(0.2, 0.82, 8), mat)
    snout.rotation.x = PI / 2
    snout.position.set(0, -0.06, 1.48)
    g.add(snout)
    const dorsal = new T.Mesh(new T.ConeGeometry(0.22, 0.62, 6), mat)
    dorsal.position.set(0, 0.48, 0.02)
    dorsal.rotation.x = -0.38
    g.add(dorsal)
    const tail = group(g, 0, 0, -1.25)
    const fluke = new T.Mesh(new T.BoxGeometry(1.12, 0.1, 0.48), mat)
    fluke.position.z = -0.34
    tail.add(fluke)
    root.add(g)
    return { root: g, tail, phase: 0 }
  }
  const showDolphins = [
    makeDolphin(0x3ec8ff),
    makeDolphin(0x6ae2ff),
    makeDolphin(0x4cb0ff)
  ]

  // ===== 8. ZONE 5: Tide Touch Pool & Penguin Ice Reef (West Hall) =====
  // 8A. Tide Touch Pool centered at (-26.2, 0.08, 6.2), R = 3.25m
  const touchPool = group(root, -26.2, 0.08, 6.2)
  const poolRimMat = new T.MeshStandardMaterial({ color: 0xd4eefc, roughness: 0.35 })
  const touchRim = new T.Mesh(new T.TorusGeometry(3.22, 0.32, 10, 40), poolRimMat)
  touchRim.rotation.x = PI / 2
  touchRim.position.y = 0.56
  touchPool.add(touchRim)
  const touchWall = new T.Mesh(new T.CylinderGeometry(3.26, 3.38, 0.64, 36, 1, true), new T.MeshStandardMaterial({ color: 0x26658c, roughness: 0.5 }))
  touchWall.position.y = 0.32
  touchPool.add(touchWall)
  disc(touchPool, 0x2382a8, 0, 0.14, 0, 3.15, 0.14).castShadow = false
  const touchWater = new T.Mesh(
    new T.CircleGeometry(3.12, 36),
    new T.MeshStandardMaterial({
      color: 0x52ecff, emissive: 0x168cb8, emissiveIntensity: 0.55,
      transparent: true, opacity: 0.62, roughness: 0.12, depthWrite: false
    })
  )
  touchWater.rotation.x = -PI / 2
  touchWater.position.y = 0.54
  touchWater.renderOrder = 5
  touchPool.add(touchWater)

  // 5 Glowing 5-Pointed Starfish & Pearly Shells inside Tide Touch Pool
  const starCols = [0xff6b8b, 0xffa63b, 0xc878ff, 0xffd24c, 0xff7ca8]
  const starfishNodes = []
  for (let i = 0; i < 5; i++) {
    const a = i * tau / 5 + 0.4
    const r = 1.25 + (i % 2) * 0.85
    const sg = group(touchPool, cos(a) * r, 0.25, sin(a) * r)
    const sm = new T.MeshStandardMaterial({ color: starCols[i], emissive: starCols[i], emissiveIntensity: 0.5, roughness: 0.4 })
    for (let arm = 0; arm < 5; arm++) {
      const aa = arm * tau / 5
      const cone = new T.Mesh(new T.ConeGeometry(0.11, 0.46, 5), sm)
      cone.rotation.z = -PI / 2
      cone.rotation.y = aa
      cone.position.set(cos(aa) * 0.2, 0, -sin(aa) * 0.2)
      sg.add(cone)
    }
    starfishNodes.push(sg)
  }
  // 2 Cute Baby Sea Turtles swimming in Touch Pool
  const babyTurtles = [makeSeaTurtle(0.42), makeSeaTurtle(0.38)]
  babyTurtles.forEach(bt => touchPool.add(bt.root))

  const touchSign = buildSignMesh(4.4, 1.15, '⭐ 潮汐触摸池', '靠近按 E 轻抚海星与小海龟', '#9efaff', '#0c3f64', '#1a88a8')
  touchSign.position.set(-31.8, 3.6, 6.2)
  touchSign.rotation.y = PI / 2
  root.add(touchSign)

  // 8B. Penguin Ice Reef centered at (-26.4, 0.08, -8.2), R = 4.65m
  const penguinReef = group(root, -26.4, 0.08, -8.2)
  // Low arctic base + crystal barrier glass
  const iceBase = new T.Mesh(new T.CylinderGeometry(4.68, 4.78, 0.56, 40), new T.MeshStandardMaterial({ color: 0xbcecff, roughness: 0.28 }))
  iceBase.position.y = 0.28
  penguinReef.add(iceBase)
  const iceGlass = new T.Mesh(new T.CylinderGeometry(4.62, 4.62, 1.35, 36, 1, true), acrylicGlassMat)
  iceGlass.position.y = 1.2
  iceGlass.renderOrder = 6
  penguinReef.add(iceGlass)
  // Arctic cold turquoise swimming pool (East half of reef)
  const arcticWater = new T.Mesh(
    new T.CircleGeometry(4.45, 36),
    new T.MeshStandardMaterial({ color: 0x36c6f0, emissive: 0x106896, emissiveIntensity: 0.48, roughness: 0.12 })
  )
  arcticWater.rotation.x = -PI / 2
  arcticWater.position.y = 0.57
  penguinReef.add(arcticWater)

  // Faceted Snowy Iceberg Shelf & Curved Glacier Slide
  const iceMat = new T.MeshStandardMaterial({ color: 0xe6f9ff, emissive: 0x3aa8df, emissiveIntensity: 0.25, roughness: 0.16, metalness: 0.1 })
  const snowMat = new T.MeshStandardMaterial({ color: 0xf7fdff, roughness: 0.42 })
  const iceShelf = new T.Mesh(new T.CylinderGeometry(3.0, 3.4, 0.82, 12), snowMat)
  iceShelf.scale.set(0.85, 1, 1.15)
  iceShelf.position.set(-1.35, 0.72, -0.3)
  penguinReef.add(iceShelf)

  const bergPeak1 = new T.Mesh(new T.ConeGeometry(1.75, 4.2, 6), iceMat)
  bergPeak1.position.set(-2.3, 2.7, -1.8)
  penguinReef.add(bergPeak1)
  const bergPeak2 = new T.Mesh(new T.ConeGeometry(1.3, 3.1, 6), iceMat)
  bergPeak2.position.set(-2.5, 2.1, 1.2)
  penguinReef.add(bergPeak2)

  // Glistening Ice Slide dipping straight from the ice shelf into the arctic pool!
  const slideMesh = new T.Mesh(new T.BoxGeometry(3.4, 0.18, 1.15), iceMat)
  slideMesh.position.set(0.45, 1.28, -0.35)
  slideMesh.rotation.z = -0.44
  penguinReef.add(slideMesh)
  // Upper launch ledge
  const launchLedge = new T.Mesh(new T.CylinderGeometry(1.05, 1.35, 1.45, 8), snowMat)
  launchLedge.position.set(-1.15, 1.25, -0.35)
  penguinReef.add(launchLedge)

  const penguinSign = buildSignMesh(4.6, 1.15, '🐧 极地企鹅冰礁', '靠近按 E 逗企鹅集体滑冰跳水 ❄️', '#c4f8ff', '#103e66', '#2688b4')
  penguinSign.position.set(-31.8, 3.9, -8.2)
  penguinSign.rotation.y = PI / 2
  root.add(penguinSign)

  // 5 Adorable Chubby Penguins!
  const pengBlack = new T.MeshStandardMaterial({ color: 0x1d2638, roughness: 0.4 })
  const pengWhite = new T.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.45 })
  const pengBeak = new T.MeshStandardMaterial({ color: 0xff9830, roughness: 0.35 })
  function makePenguin(scale = 1) {
    const g = new T.Group()
    g.scale.setScalar(scale)
    const body = new T.Mesh(new T.SphereGeometry(0.42, 12, 10), pengBlack)
    body.scale.set(0.88, 1.22, 0.84)
    body.position.y = 0.5
    g.add(body)
    const belly = new T.Mesh(new T.SphereGeometry(0.36, 10, 8), pengWhite)
    belly.scale.set(0.76, 1.04, 0.56)
    belly.position.set(0, 0.48, 0.18)
    g.add(belly)
    const head = new T.Mesh(new T.SphereGeometry(0.29, 10, 8), pengBlack)
    head.position.set(0, 1.06, 0.02)
    g.add(head)
    const beak = new T.Mesh(new T.ConeGeometry(0.08, 0.24, 6), pengBeak)
    beak.rotation.x = PI / 2
    beak.position.set(0, 1.02, 0.32)
    g.add(beak)
    const flippers = []
    for (const s of [-1, 1]) {
      const fl = new T.Mesh(new T.SphereGeometry(0.14, 7, 6), pengBlack)
      fl.scale.set(0.38, 1.75, 0.65)
      fl.position.set(s * 0.38, 0.56, 0)
      fl.rotation.z = s * 0.26
      g.add(fl)
      flippers.push(fl)
      const foot = new T.Mesh(new T.BoxGeometry(0.16, 0.06, 0.24), pengBeak)
      foot.position.set(s * 0.15, 0.04, 0.08)
      g.add(foot)
    }
    penguinReef.add(g)
    return { root: g, flippers }
  }
  const penguins = [
    { ...makePenguin(1.02), role: 'waddle', homeX: -1.6, homeZ: 1.5, phase: 0 },
    { ...makePenguin(0.92), role: 'waddle', homeX: -1.9, homeZ: -2.0, phase: 1.8 },
    { ...makePenguin(0.88), role: 'waddle', homeX: -0.7, homeZ: 2.3, phase: 3.4 },
    { ...makePenguin(0.98), role: 'slide', phase: 0.0 },
    { ...makePenguin(0.94), role: 'slide', phase: 0.5 }
  ]

  // ===== 9. Rising Bubbles + Aurora Bubble Rain + Magic Food / Splash Particle Pool =====
  // 9A. 160 Rising Bubbles & Bubble Rain (1 InstancedMesh Draw Call!)
  const BUBBLE_COUNT = 160
  const bubMesh = new T.InstancedMesh(
    new T.SphereGeometry(0.13, 7, 6),
    new T.MeshBasicMaterial({ color: 0xdcfaff, transparent: true, opacity: 0.64, depthWrite: false }),
    BUBBLE_COUNT
  )
  bubMesh.renderOrder = 5
  bubMesh.frustumCulled = false
  const bubData = Array.from({ length: BUBBLE_COUNT }, (_, i) => {
    let bx, bz
    if (i < 24) {
      // Atrium central coral cylinder
      const a = i * 2.3999
      bx = cos(a) * (0.8 + (i % 4) * 0.35)
      bz = 15.8 + sin(a) * (0.8 + (i % 4) * 0.35)
    } else if (i < 84) {
      // Abyssal tunnel tank
      bx = (i % 2 ? 1 : -1) * (4.6 + (i % 7) * 1.35)
      bz = -13.5 + ((i * 2.9) % 22.0)
    } else if (i < 130) {
      // Jellyfish Sanctuary & columns
      const a = i * 2.3999
      bx = 25.0 + cos(a) * (2.0 + (i % 7) * 0.9)
      bz = -1.5 + sin(a) * (2.0 + (i % 8) * 1.4)
    } else {
      // Dolphin pool & Atrium overhead rain
      const a = i * 2.3999
      bx = cos(a) * (4.0 + (i % 6) * 1.8)
      bz = i % 2 ? -27.5 + sin(a) * 6.5 : 16.0 + sin(a) * 7.5
    }
    return {
      x: bx, z: bz, y: (i * 0.43) % 12.5,
      spd: 1.25 + (i % 5) * 0.35,
      sc: 0.55 + (i % 4) * 0.28
    }
  })
  root.add(bubMesh)

  // 9B. Unified 64-Particle Burst Pool (Magic Fish Food, Dolphin Water Splashes, Touch Sparkles, Penguin Splashes!)
  const FX_COUNT = 64
  const fxMesh = new T.InstancedMesh(
    new T.SphereGeometry(0.15, 7, 6),
    new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, depthWrite: false }),
    FX_COUNT
  )
  fxMesh.renderOrder = 6
  fxMesh.frustumCulled = false
  const fxPool = Array.from({ length: FX_COUNT }, () => ({
    alive: false, x: 0, y: -20, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, gravity: 7, scale: 1
  }))
  let fxCursor = 0
  function emitBurst(ox, oy, oz, count, colorHex, { speed = 4.2, up = 5.2, gravity = 9.5, life = 1.3, scale = 1.0 } = {}) {
    tmpCol.setHex(colorHex)
    for (let i = 0; i < count; i++) {
      const p = fxPool[fxCursor]
      fxCursor = (fxCursor + 1) % FX_COUNT
      const a = Math.random() * tau
      const sp = speed * (0.35 + Math.random() * 0.85)
      p.alive = true
      p.x = ox + (Math.random() - 0.5) * 0.8
      p.y = oy + (Math.random() - 0.5) * 0.4
      p.z = oz + (Math.random() - 0.5) * 0.8
      p.vx = cos(a) * sp
      p.vy = up * (0.55 + Math.random() * 0.65)
      p.vz = sin(a) * sp
      p.life = 0
      p.maxLife = life * (0.7 + Math.random() * 0.55)
      p.gravity = gravity
      p.scale = scale * (0.7 + Math.random() * 0.6)
      fxMesh.setColorAt(fxCursor === 0 ? FX_COUNT - 1 : fxCursor - 1, tmpCol)
    }
    if (fxMesh.instanceColor) fxMesh.instanceColor.needsUpdate = true
  }
  root.add(fxMesh)

  // ===== 10. Deep-Sea Indoor Lighting (Strategic PointLights + Hero Whale Shark Skylight) =====
  const atriumLight = new T.PointLight(0x45e8ff, 20, 38, 1.25)
  atriumLight.position.set(0, 9.5, 17.5)
  const tunnelLight = new T.PointLight(0x52ecff, 34, 44, 1.15)
  tunnelLight.position.set(0, 11.5, -5.5)
  const whaleSkylight = new T.PointLight(0xccf8ff, 26, 36, 1.15)
  whaleSkylight.position.set(0, 13.0, -9.0)
  const jellyLight = new T.PointLight(0x8a78ff, 24, 38, 1.2)
  jellyLight.position.set(25.0, 9.2, -1.5)
  const dolphinLight = new T.PointLight(0x5ae8ff, 26, 42, 1.2)
  dolphinLight.position.set(0, 10.5, -26.0)
  const westLight = new T.PointLight(0x88ecff, 22, 38, 1.2)
  westLight.position.set(-25.0, 9.2, -1.5)
  root.add(atriumLight, tunnelLight, whaleSkylight, jellyLight, dolphinLight, westLight)

  // ===== 11. Interactive State & Actions =====
  let themeIdx = 0
  let feedTimer = 0
  let bubbleRainTimer = 0
  let touchTimer = 0
  let touchLineIdx = 0
  let penguinShowTimer = 0
  let penguinLineIdx = 0
  let dolphinShowTimer = 0 // 0 = idle swim; >0 counts down 8.2s show
  let autoDolphinCooldown = 20
  const dolphinSoundFlags = [0, 0, 0] // 0=ready, 1=leaped, 2=splashed
  let eventHooks = {}

  const _curCol = new T.Color(AURORA_THEMES[0].primary)
  const _secCol = new T.Color(AURORA_THEMES[0].secondary)
  const _jelCol = new T.Color(AURORA_THEMES[0].jelly)
  const _fogCol = new T.Color(AURORA_THEMES[0].fog)
  const _bgCol = new T.Color(AURORA_THEMES[0].bg)
  const _tgt = new T.Color()
  const dummy = new T.Object3D()

  function setEventHooks(hooks) {
    eventHooks = hooks || {}
  }

  function triggerFeed() {
    feedTimer = 8.5
    bubbleRainTimer = max(bubbleRainTimer, 4.0)
    emitBurst(0, 5.4, -2.5, 22, 0xffe46b, { speed: 2.8, up: 1.8, gravity: 1.4, life: 2.8, scale: 1.15 })
    emitBurst(0, 6.0, 15.8, 10, 0x62f2ff, { speed: 1.6, up: 1.4, gravity: 1.2, life: 2.4, scale: 0.9 })
  }

  function triggerAuroraShow() {
    themeIdx = (themeIdx + 1) % AURORA_THEMES.length
    bubbleRainTimer = 7.5
    const th = AURORA_THEMES[themeIdx]
    emitBurst(25.0, 2.2, -1.5, 20, th.primary, { speed: 3.6, up: 4.5, gravity: 2.2, life: 2.0, scale: 1.0 })
    return { name: th.name, primary: th.primary, secondary: th.secondary }
  }

  function triggerDolphinShow() {
    dolphinShowTimer = 8.2
    autoDolphinCooldown = 26
    dolphinSoundFlags[0] = dolphinSoundFlags[1] = dolphinSoundFlags[2] = 0
  }

  function triggerTouchPool() {
    touchTimer = 5.5
    emitBurst(-26.2, 0.85, 6.2, 18, 0x7ef8ff, { speed: 2.4, up: 2.8, gravity: 3.2, life: 1.4, scale: 0.85 })
    const line = TOUCH_LINES[touchLineIdx % TOUCH_LINES.length]
    touchLineIdx++
    return line
  }

  function triggerPenguins() {
    penguinShowTimer = 7.5
    emitBurst(-25.0, 1.1, -8.2, 18, 0xe8fbff, { speed: 3.2, up: 3.6, gravity: 8.5, life: 1.2, scale: 0.95 })
    const line = PENGUIN_LINES[penguinLineIdx % PENGUIN_LINES.length]
    penguinLineIdx++
    return line
  }

  // ===== 12. Smooth Floor, Collision & Camera Clamp =====
  function floor(x, z) {
    // Gentle Starlight Stage crown in Jellyfish Sanctuary (max +0.08m over 3.4m radius -> slope < 0.03)
    const dj = hypot(x - 25.0, z + 1.5)
    if (dj < 3.6) return 0.08 + (1 - smoothstep(dj, 1.5, 3.6)) * 0.08
    // Gentle Dolphin Theater viewing promenade rise (0.08 -> 0.18 smoothly over z in [-16.2, -19.2])
    if (abs(x) < 15.5 && z < -16.0 && z > -20.0) {
      return 0.08 + smoothstep(-z, 16.0, 19.0) * 0.1
    }
    return 0.08
  }

  function blockedWalk(x, z) {
    if (!insideWalkRects(x, z)) return true
    for (let i = 0; i < SOLID_CIRCLES.length; i++) {
      const [cx, cz, r] = SOLID_CIRCLES[i]
      if (hypot(x - cx, z - cz) < r) return true
    }
    return false
  }

  function clampCamera(cameraPos, targetPos) {
    const tx = targetPos.x
    const tz = targetPos.z
    // 1. Inside 180° Underwater Tunnel
    if (abs(tx) < 4.5 && tz > -15.35 && tz < 10.1) {
      cameraPos.x = clamp(cameraPos.x, -3.55, 3.55)
      cameraPos.z = clamp(cameraPos.z, -18.8, 13.8)
      const archCeiling = 0.08 + sqrt(max(1.2, 3.92 * 3.92 - cameraPos.x * cameraPos.x))
      cameraPos.y = clamp(cameraPos.y, 0.7, min(3.75, archCeiling))
      return
    }
    // 2. Inside SE/SW/NE/NW Corridors
    if (abs(tx) >= 13.8 && abs(tx) <= 18.6) {
      cameraPos.y = clamp(cameraPos.y, 0.72, 5.1)
      if (tz > 0) cameraPos.z = clamp(cameraPos.z, 10.4, 14.8)
      else cameraPos.z = clamp(cameraPos.z, -19.1, -15.2)
      return
    }
    // 3. Inside Welcome Atrium (South)
    if (abs(tx) < 15.2 && tz >= 10.1) {
      cameraPos.x = clamp(cameraPos.x, -14.5, 14.5)
      cameraPos.z = clamp(cameraPos.z, 10.0, 25.8)
      cameraPos.y = clamp(cameraPos.y, 0.72, 11.8)
      return
    }
    // 4. Inside Dolphin Splash Theater (North)
    if (abs(tx) < 16.0 && tz <= -15.2) {
      cameraPos.x = clamp(cameraPos.x, -15.6, 15.6)
      cameraPos.z = clamp(cameraPos.z, -24.5, abs(cameraPos.x) < 3.4 ? -12.0 : -15.3)
      cameraPos.y = clamp(cameraPos.y, 0.72, 12.6)
      return
    }
    // 5. Inside East Hall (Jellyfish Sanctuary)
    if (tx > 17.0) {
      cameraPos.x = clamp(cameraPos.x, 17.6, 32.1)
      cameraPos.z = clamp(cameraPos.z, -19.1, 14.9)
      cameraPos.y = clamp(cameraPos.y, 0.72, 11.6)
      return
    }
    // 6. Inside West Hall (Tide Touch Pool & Penguin Ice Reef)
    if (tx < -17.0) {
      cameraPos.x = clamp(cameraPos.x, -32.1, -17.6)
      cameraPos.z = clamp(cameraPos.z, -19.1, 14.9)
      cameraPos.y = clamp(cameraPos.y, 0.72, 11.4)
      return
    }
    cameraPos.y = clamp(cameraPos.y, 0.72, 11.5)
  }

  function zoneFor(pos) {
    if (!pos) return '🏛️ 迎宾大厅'
    if (pos.x > 16.5) return '🪼 水母圣殿'
    if (pos.x < -16.5) return '🐧 潮汐与企鹅冰礁'
    if (pos.z < -15.3) return '🐬 海豚剧场'
    if (pos.z < 9.9) return '🐋 海底隧道'
    return '🏛️ 迎宾大厅'
  }

  // ===== 13. Interactive Spots Metadata (Strict Contract!) =====
  const spots = [
    {
      id: 'exit',
      x: exitPortalPos.x, y: exitPortalPos.y, z: exitPortalPos.z, r: 3.35,
      prompt: 'E · 🚪 返回萌萌游乐场',
      hitNode: exitPortal
    },
    {
      id: 'feed',
      x: 0, y: 0.08, z: -2.5, r: 4.3,
      prompt: 'E · 🐠 投喂魔法鱼食',
      hitNode: feedConsole
    },
    {
      id: 'aurora',
      x: 25.0, y: 0.08, z: -1.5, r: 4.5,
      prompt: 'E · 🌌 切换深海极光灯光秀',
      hitNode: auroraConsole
    },
    {
      id: 'dolphinShow',
      x: 0, y: 0.08, z: -18.5, r: 4.8,
      prompt: 'E · 🐬 启动海豚跃水穿环大秀',
      hitNode: hoopGroup
    },
    {
      id: 'touchPool',
      x: -21.8, y: 0.08, z: 6.2, r: 4.4,
      prompt: 'E · ⭐ 轻抚潮汐触摸池',
      hitNode: touchPool
    },
    {
      id: 'penguins',
      x: -20.6, y: 0.08, z: -8.2, r: 4.6,
      prompt: 'E · 🐧 逗企鹅冰山滑冰跳水',
      hitNode: penguinReef
    }
  ]

  // ===== 14. Per-Frame World Update =====
  // Absolute-time poses only need the final simulation time for this draw.
  // Keep timers, bubble integration, effects and show events on every substep.
  const viewProjection = new T.Matrix4()
  const frustum = new T.Frustum()
  const bounds = new T.Sphere()
  const fishColors = fishMesh.instanceColor.clone()
  const fishSlots = new Int16Array(FISH_COUNT).fill(-1)
  function prepareInstances(camera, time) {
    camera.updateMatrixWorld()
    viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(viewProjection)
    let fishCount = 0
    let colorsChanged = false
    // 4. 180 Glowing Tropical Fish School (converge excitedly above glass arch during feeding!)
    const feedPull = min(1, feedTimer * 0.55)
    for (let i = 0; i < FISH_COUNT; i++) {
      const fd = fishData[i]
      const spd = fd.speed * (1 + feedPull * 0.85)
      const a = fd.angle + time * spd * (fd.school === 2 ? -1 : 1)
      let fx, fy, fz, nx, nz
      if (fd.school === 1) {
        // Circling inside Welcome Atrium central coral cylinder
        fx = cos(a) * fd.rx
        fz = 15.8 + sin(a) * fd.rz
        fy = fd.yBase + sin(time * 2.0 + fd.phase) * 0.42
        nx = cos(a + 0.06) * fd.rx
        nz = 15.8 + sin(a + 0.06) * fd.rz
      } else {
        // Sweeping around and over the 180° glass tunnel
        const pullScale = 1 - feedPull * 0.34
        const rx = fd.rx * pullScale
        const rz = fd.rz * pullScale
        fx = cos(a) * rx
        fz = tunnelMidZ + sin(a) * rz
        const minTunnelClear = abs(fx) < 4.7 ? sqrt(max(0, 4.75 * 4.75 - fx * fx)) + 0.45 : 1.3
        fy = max(minTunnelClear, fd.yBase + sin(time * 2.2 + fd.phase) * 0.72)
        const da = fd.school === 2 ? -0.06 : 0.06
        nx = cos(a + da) * rx
        nz = tunnelMidZ + sin(a + da) * rz
      }
      // Includes the tail shader displacement and fins.
      bounds.center.set(fx, fy, fz)
      bounds.radius = fd.scale * 0.9
      if (!frustum.intersectsSphere(bounds)) continue
      dummy.position.copy(bounds.center)
      dummy.rotation.set(0, atan2(nx - fx, nz - fz), sin(time * 8.5 + fd.phase) * 0.16)
      dummy.scale.setScalar(fd.scale)
      dummy.updateMatrix()
      if (fishSlots[fishCount] !== i) {
        fishMesh.instanceColor.copyAt(fishCount, fishColors, i)
        fishSlots[fishCount] = i
        colorsChanged = true
      }
      fishMesh.setMatrixAt(fishCount++, dummy.matrix)
    }
    fishMesh.count = fishCount
    if (colorsChanged) fishMesh.instanceColor.needsUpdate = true
    fishMesh.instanceMatrix.needsUpdate = true

    // 5. 20 Pulsing Bioluminescent Jellyfish + 80 Swaying Tentacles
    let tentIdx = 0
    for (let i = 0; i < JELLY_SPOTS.length; i++) {
      const [jx, jy, jz, sc] = JELLY_SPOTS[i]
      const phase = i * 1.17
      const pulse = sin(time * 2.3 + phase)
      const curY = jy + sin(time * 0.85 + phase) * 0.46
      const sx = sc * (1 + pulse * 0.14)
      const sy = sc * (1 - pulse * 0.12)
      dummy.position.set(jx, curY, jz)
      dummy.rotation.set(0, time * 0.25 + phase, 0)
      dummy.scale.set(sx, sy, sx)
      dummy.updateMatrix()
      jellyBellMesh.setMatrixAt(i, dummy.matrix)

      for (let t = 0; t < TENT_PER_JELLY; t++) {
        const ta = t * (tau / TENT_PER_JELLY) + time * 0.25 + phase
        dummy.position.set(jx + cos(ta) * 0.24 * sc, curY - 0.78 * sc, jz + sin(ta) * 0.24 * sc)
        dummy.rotation.set(0, ta, 0)
        dummy.scale.set(sc, sc, sc)
        dummy.updateMatrix()
        jellyTentMesh.setMatrixAt(tentIdx++, dummy.matrix)
      }
    }
    jellyBellMesh.instanceMatrix.needsUpdate = true
    jellyTentMesh.instanceMatrix.needsUpdate = true

    let bubbles = 0
    for (let i = 0; i < BUBBLE_COUNT; i++) {
      const b = bubData[i]
      dummy.position.set(b.x + sin(time * 2.1 + i) * 0.24, 0.4 + b.y, b.z + cos(time * 1.8 + i) * 0.24)
      dummy.rotation.set(0, 0, 0)
      bounds.center.copy(dummy.position)
      bounds.radius = 0.13 * b.sc * 1.38
      if (!frustum.intersectsSphere(bounds)) continue
      dummy.scale.setScalar(b.sc * (bubbleRainTimer > 0 ? 1.38 : 1.0))
      dummy.updateMatrix()
      bubMesh.setMatrixAt(bubbles++, dummy.matrix)
    }
    bubMesh.count = bubbles
    bubMesh.instanceMatrix.needsUpdate = true
  }

  function update(dt, time, playerPos) {
    feedTimer = max(0, feedTimer - dt)
    bubbleRainTimer = max(0, bubbleRainTimer - dt)
    touchTimer = max(0, touchTimer - dt)
    penguinShowTimer = max(0, penguinShowTimer - dt)
    poolUniforms.uSplashAge.value += dt

    // Smooth Aurora Light Show color transition across entire indoor aquarium
    const th = AURORA_THEMES[themeIdx]
    const rate = min(1, dt * 3.0)
    _curCol.lerp(_tgt.setHex(th.primary), rate)
    _secCol.lerp(_tgt.setHex(th.secondary), rate)
    _jelCol.lerp(_tgt.setHex(th.jelly), rate)
    _fogCol.lerp(_tgt.setHex(th.fog), rate)
    _bgCol.lerp(_tgt.setHex(th.bg), rate)

    if (scene.background?.isColor) scene.background.copy(_bgCol)
    if (scene.fog) scene.fog.color.copy(_fogCol)

    domeUniforms.uTime.value = time
    domeUniforms.uDeep.value.copy(_fogCol)
    domeUniforms.uGlow.value.copy(_curCol)
    domeUniforms.uSec.value.copy(_secCol)
    causticUniforms.uTime.value = time
    causticUniforms.uColor.value.copy(_curCol)
    acrylicTunnelUniforms.uTime.value = time
    acrylicTunnelUniforms.uColor.value.copy(_curCol)
    floorCausticUniforms.uTime.value = time
    floorCausticUniforms.uColor.value.copy(_curCol)
    fishUniforms.uTime.value = time
    kelpUniforms.uTime.value = time
    tentUniforms.uTime.value = time
    poolUniforms.uTime.value = time

    atriumLight.color.copy(_curCol)
    tunnelLight.color.copy(_curCol)
    jellyLight.color.copy(_secCol)
    neonStripMat.emissive.copy(_curCol)
    neonSecMat.emissive.copy(_secCol)
    auroraOrbMat.emissive.copy(_curCol)
    jellyBellMat.emissive.copy(_jelCol)
    jellyTentMat.emissive.copy(_curCol)
    for (let i = 0; i < jellyColMats.length; i++) {
      jellyColMats[i].emissive.copy(i % 2 === 0 ? _curCol : _secCol)
    }

    // Console orbs hover
    feedOrb.rotation.y = time * 2.1
    feedOrb.position.y = 1.26 + sin(time * 3.2) * 0.1
    auroraPrism.rotation.y = time * 1.6
    auroraPrism.rotation.x = sin(time * 1.1) * 0.25
    auroraPrism.position.y = 1.48 + sin(time * 2.8) * 0.12
    dolphinBtn.position.y = 1.15 + sin(time * 3.6) * 0.07
    hoopGroup.rotation.z = sin(time * 0.6) * 0.08

    // 1. Giant Spotted Whale Shark hero panoramic orbit centered gracefully over the 180° glass tunnel!
    const wsA = -PI * 0.5 - 0.32 + time * 0.21
    const wsX = cos(wsA) * 7.6
    const wsZ = tunnelMidZ + sin(wsA) * 8.2
    const wsY = 5.85 + sin(wsA * 2) * 0.48
    const wsNX = cos(wsA + 0.05) * 7.6
    const wsNZ = tunnelMidZ + sin(wsA + 0.05) * 8.2
    whaleShark.position.set(wsX, wsY, wsZ)
    whaleShark.rotation.y = atan2(wsNX - wsX, wsNZ - wsZ)
    whaleShark.rotation.z = -0.10
    wsTail1.rotation.y = sin(time * 2.7) * 0.24
    wsTail2.rotation.y = sin(time * 2.7 - 0.85) * 0.36
    whaleSkylight.position.set(wsX * 0.55, wsY + 4.8, wsZ * 0.75)

    // 2. Pair of Giant Manta Rays gliding over and beside the tunnel
    mantas.forEach((m, i) => {
      const a = -time * 0.32 + i * PI
      const mx = cos(a) * 8.4
      const mz = tunnelMidZ + sin(a) * 8.6
      const my = 6.3 + sin(time * 0.95 + i * 2.2) * 0.95
      const nx = cos(a - 0.06) * 8.4
      const nz = tunnelMidZ + sin(a - 0.06) * 8.6
      m.root.position.set(mx, my, mz)
      m.root.rotation.y = atan2(nx - mx, nz - mz)
      const flap = sin(time * 3.0 + i * 1.7) * 0.44
      m.wings[0].rotation.z = flap
      m.wings[1].rotation.z = -flap
    })

    // 3. Giant Sea Turtle leisurely paddling past tunnel glass & reefs (clear of top HUD bar & arch!)
    const tA = time * 0.24 - 0.72
    const tR = feedTimer > 0 ? 5.8 : 7.6
    const tx = cos(tA) * tR
    const tz = tunnelMidZ + sin(tA) * 7.2
    const minTurtleClear = abs(tx) < 5.3 ? sqrt(max(0, 5.3 * 5.3 - tx * tx)) + 0.35 : 2.6
    const ty = max(minTurtleClear, 3.85 + sin(time * 0.85) * 0.48)
    const tnx = cos(tA + 0.06) * tR
    const tnz = tunnelMidZ + sin(tA + 0.06) * 7.2
    giantTurtle.root.position.set(tx, ty, tz)
    giantTurtle.root.rotation.y = atan2(tnx - tx, tnz - tz)
    const row = sin(time * 3.4) * 0.45
    giantTurtle.flippers[0].rotation.z = row
    giantTurtle.flippers[1].rotation.z = -row

    // 6. Dolphin Splash Theater (3 Dolphins — playful orbit or synchronized Rainbow Hoop Leap Show!)
    const nearDolphins = playerPos && playerPos.z < -13.5 && abs(playerPos.x) < 17
    if (dolphinShowTimer <= 0 && nearDolphins) {
      autoDolphinCooldown -= dt
      if (autoDolphinCooldown <= 0) triggerDolphinShow()
    }
    const dolphinShowActive = dolphinShowTimer > 0
    if (dolphinShowActive) {
      const elapsed = 8.2 - dolphinShowTimer
      dolphinShowTimer = max(0, dolphinShowTimer - dt)
      showDolphins.forEach((d, i) => {
        const tStart = i * 1.05
        const dur = 2.45
        const u = (elapsed - tStart) / dur
        if (u >= 0 && u <= 1) {
          if (dolphinSoundFlags[i] === 0 && u > 0.05) {
            dolphinSoundFlags[i] = 1
            eventHooks.onDolphinLeap?.(i)
            emitBurst(-5.6, 0.45, -26.8 + (i - 1) * 0.55, 10, 0xdcfaff, { speed: 2.6, up: 4.0, gravity: 10.5, life: 0.9, scale: 0.85 })
          }
          // Soaring parabolic leap from x = -5.8 to x = +5.8 right through Rainbow Hoop at (0, 4.35, -26.8)!
          const lx = -5.8 + u * 11.6
          const lz = -26.8 + (i - 1) * 0.45
          const ly = 0.05 + sin(u * PI) * 4.55
          const dx = 11.6 / dur
          const dy = cos(u * PI) * PI * 4.55 / dur
          d.root.position.set(lx, ly, lz)
          d.root.rotation.order = 'YXZ'
          d.root.rotation.y = PI / 2
          d.root.rotation.x = -atan2(dy, dx)
          d.root.rotation.z = u * tau // Joyful mid-air barrel roll through the Rainbow Hoop!
          d.tail.rotation.x = sin(time * 16 + i) * 0.42
          if (dolphinSoundFlags[i] === 1 && u > 0.93) {
            dolphinSoundFlags[i] = 2
            poolUniforms.uSplashPos.value.set(5.6, 0.32, lz)
            poolUniforms.uSplashAge.value = 0
            emitBurst(5.6, 0.5, lz, 20, 0xe8fcff, { speed: 4.2, up: 6.2, gravity: 12.5, life: 1.15, scale: 1.1 })
            eventHooks.onDolphinSplash?.(i)
          }
        } else {
          // Graceful underwater approach / recovery circle
          const a = time * 1.15 + i * (tau / 3)
          const rx = 5.4 + (i - 1) * 0.8
          const dx = poolCenter.x + cos(a) * rx
          const dz = poolCenter.z + sin(a) * 5.2
          const nx = poolCenter.x + cos(a + 0.06) * rx
          const nz = poolCenter.z + sin(a + 0.06) * 5.2
          d.root.position.set(dx, 0.1 + sin(time * 3.5 + i) * 0.25, dz)
          d.root.rotation.set(0, atan2(nx - dx, nz - dz), 0.14)
          d.tail.rotation.x = sin(time * 10 + i) * 0.32
        }
      })
    } else {
      showDolphins.forEach((d, i) => {
        const a = time * 0.72 + i * (tau / 3)
        const r = 5.2 + (i % 2) * 1.4
        const dx = poolCenter.x + cos(a) * r
        const dz = poolCenter.z + sin(a) * (r * 0.88)
        const dy = 0.08 + max(0, sin(a * 2 + i)) * 0.52
        const nx = poolCenter.x + cos(a + 0.06) * r
        const nz = poolCenter.z + sin(a + 0.06) * (r * 0.88)
        d.root.position.set(dx, dy, dz)
        d.root.rotation.set(-cos(a * 2 + i) * 0.18, atan2(nx - dx, nz - dz), 0.1)
        d.tail.rotation.x = sin(time * 8 + i) * 0.3
      })
    }

    // 7. Tide Touch Pool Starfish Pulse & Baby Turtles
    const touchBoost = touchTimer > 0 ? 2.4 : 1.0
    starfishNodes.forEach((s, i) => {
      const sc = 1 + sin(time * 2.8 * touchBoost + i) * (touchTimer > 0 ? 0.16 : 0.05)
      s.scale.setScalar(sc)
      s.rotation.y = time * (touchTimer > 0 ? 1.2 : 0.12) + i
    })
    babyTurtles.forEach((bt, i) => {
      const a = time * (0.55 * touchBoost) + i * PI
      const r = 1.65 - i * 0.45
      const bx = cos(a) * r, bz = sin(a) * r
      const nx = cos(a + 0.08) * r, nz = sin(a + 0.08) * r
      bt.root.position.set(bx, 0.42 + sin(time * 3 + i) * 0.04, bz)
      bt.root.rotation.y = atan2(nx - bx, nz - bz)
      const fl = sin(time * 5 * touchBoost + i) * 0.42
      bt.flippers[0].rotation.z = fl
      bt.flippers[1].rotation.z = -fl
    })

    // 8. 5 Cute Penguins (Waddling on Ice + Belly-Sliding down Ice Slide into Arctic Pool!)
    const pengSpeed = penguinShowTimer > 0 ? 1.85 : 1.0
    penguins.forEach((p, i) => {
      if (p.role === 'waddle' && penguinShowTimer <= 0) {
        const a = time * 0.9 + p.phase
        const wx = p.homeX + sin(a) * 0.65
        const wz = p.homeZ + cos(a * 0.8) * 0.55
        p.root.position.set(wx, 1.12, wz)
        p.root.rotation.set(0, atan2(cos(a) * 0.65, -sin(a * 0.8) * 0.44), sin(time * 7.5 + i) * 0.14)
        p.flippers[0].rotation.z = -0.26 - abs(sin(time * 6 + i)) * 0.32
        p.flippers[1].rotation.z = 0.26 + abs(sin(time * 6 + i)) * 0.32
      } else {
        // Belly-slide down the ice slide & swim back in a joyful loop!
        const cyc = (time * 0.24 * pengSpeed + p.phase + i * 0.21) % 1
        if (cyc < 0.36) {
          // Belly-sliding down the glistening ice chute!
          const u = cyc / 0.36
          p.root.position.set(-1.1 + u * 3.15, 2.02 - u * 1.48, -0.35 + (i - 2) * 0.14)
          p.root.rotation.set(1.25, PI / 2, 0)
          p.flippers[0].rotation.z = -0.85
          p.flippers[1].rotation.z = 0.85
        } else if (cyc < 0.72) {
          // Swimming happily around arctic pool!
          const u = (cyc - 0.36) / 0.36
          const ang = -0.2 + u * PI * 1.45
          const px = 0.6 + cos(ang) * 2.15
          const pz = -0.35 + sin(ang) * 2.35
          const nx = 0.6 + cos(ang + 0.08) * 2.15
          const nz = -0.35 + sin(ang + 0.08) * 2.35
          p.root.position.set(px, 0.34 + sin(time * 6 + i) * 0.06, pz)
          p.root.rotation.set(0.75, atan2(nx - px, nz - pz), 0)
          p.flippers[0].rotation.z = -0.5 - sin(time * 12 + i) * 0.4
          p.flippers[1].rotation.z = 0.5 + sin(time * 12 + i) * 0.4
        } else {
          // Waddling eagerly back up onto launch ice ledge!
          const u = (cyc - 0.72) / 0.28
          p.root.position.set(-1.55 + u * 0.45, 1.15 + u * 0.84, -1.6 + u * 1.25)
          p.root.rotation.set(0, 0.35, sin(time * 9 + i) * 0.18)
          p.flippers[0].rotation.z = -0.35
          p.flippers[1].rotation.z = 0.35
        }
      }
    })

    // 9. Rising Bubbles & Aquarium-Wide Aurora Bubble Rain
    const rainBoost = bubbleRainTimer > 0 ? 2.25 : 1.0
    for (let i = 0; i < BUBBLE_COUNT; i++) {
      const b = bubData[i]
      b.y = (b.y + dt * b.spd * rainBoost) % 12.6
    }

    // 10. Unified Particle Burst Pool (Food, Splashes, Sparkles)
    let fxDirty = false
    fxMesh.visible = false
    for (let i = 0; i < FX_COUNT; i++) {
      const p = fxPool[i]
      if (!p.alive) continue
      fxDirty = true
      p.life += dt
      if (p.life >= p.maxLife) {
        p.alive = false
        dummy.position.set(0, -30, 0)
        dummy.scale.setScalar(0.001)
      } else {
        fxMesh.visible = true
        p.vy -= p.gravity * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.z += p.vz * dt
        const k = 1 - p.life / p.maxLife
        dummy.position.set(p.x, p.y, p.z)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.setScalar(p.scale * (0.35 + k * 0.85))
      }
      dummy.updateMatrix()
      fxMesh.setMatrixAt(i, dummy.matrix)
    }
    if (fxDirty) fxMesh.instanceMatrix.needsUpdate = true

    return {
      zoneName: zoneFor(playerPos),
      themeName: th.name,
      dolphinShowActive
    }
  }

  // Reuse the exhibit meshes and selected lighting, clear transient shows.
  function resetEffects() {
    feedTimer = bubbleRainTimer = touchTimer = penguinShowTimer = dolphinShowTimer = 0
    autoDolphinCooldown = 20
    dolphinSoundFlags.fill(0)
    poolUniforms.uSplashAge.value = 100
    dummy.position.set(0, -30, 0)
    dummy.scale.setScalar(0.001)
    dummy.updateMatrix()
    for (let i = 0; i < FX_COUNT; i++) {
      fxPool[i].alive = false
      fxMesh.setMatrixAt(i, dummy.matrix)
    }
    fxMesh.instanceMatrix.needsUpdate = true
  }

  return {
    root,
    spawnPos,
    exitPortalPos,
    exitHitTargets,
    spots,
    floor,
    blockedWalk,
    clampCamera,
    triggerFeed,
    triggerAuroraShow,
    triggerDolphinShow,
    triggerTouchPool,
    triggerPenguins,
    setEventHooks,
    resetEffects,
    prepareInstances,
    update
  }
}
