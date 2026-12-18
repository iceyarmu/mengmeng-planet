import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { group, box, disc, ball, paint } from './art.js'
import { createInstancedBatch } from './world-stream.js'
import { ISLAND_RADIUS, PLAZA_SPOTS, KART_TRACK, ZONES } from './park-layout.js'

/**
 * Merges static untextured MeshStandardMaterial meshes across the park by (material, castShadow)
 * while preserving every dynamic/animated/clickable subtree (tagged with userData.dynamic = true).
 * Dramatically cuts draw calls from ~950 down to <220 for silky 60fps desktop & mobile rendering!
 */
export function mergeStaticParkMeshes(root) {
  root.updateMatrixWorld(true)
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
    if (hasDynamicAncestor(obj)) return
    const mat = obj.material
    if (!mat || Array.isArray(mat) || !mat.isMeshStandardMaterial) return
    if (mat.transparent || mat.map || mat.bumpMap || mat.normalMap) return
    const geo = obj.geometry
    if (!geo || !geo.attributes?.position) return
    const key = `${mat.id}_${obj.castShadow ? 1 : 0}_${obj.receiveShadow ? 1 : 0}`
    if (!buckets.has(key)) buckets.set(key, { mat, cast: obj.castShadow, recv: obj.receiveShadow, list: [] })
    buckets.get(key).list.push(obj)
  })

  for (const { mat, cast, recv, list } of buckets.values()) {
    if (list.length < 2) continue
    const geos = []
    for (const mesh of list) {
      const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()
      g.applyMatrix4(mesh.matrixWorld)
      // Keep only position + normal so mergeGeometries never mismatches UV/tangent attributes
      for (const attr of Object.keys(g.attributes)) {
        if (attr !== 'position' && attr !== 'normal') g.deleteAttribute(attr)
      }
      if (!g.attributes.normal) g.computeVertexNormals()
      geos.push(g)
    }
    const merged = mergeGeometries(geos, false)
    geos.forEach(g => g.dispose())
    if (!merged) continue
    const batch = new T.Mesh(merged, mat)
    batch.castShadow = cast
    batch.receiveShadow = recv
    root.add(batch)
    for (const mesh of list) mesh.removeFromParent()
  }
}

const { sin, cos, PI, hypot, atan2, max, min } = Math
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
    horizon: 0x16224c, zenith: 0x05081a, fog: 0x0d1636, fogDensity: 0.0046,
    sun: 0x7ca6ff, sunIntensity: 0.52, sunPos: [38, 56, 30],
    hemiSky: 0x3b549c, hemiGround: 0x1a1434, hemiIntensity: 0.44,
    glint: 0xe6f0ff, night: 1.0, neon: 3.4,
    seaShallow: 0x104464, seaDeep: 0x07102c, seaFoam: 0x6cb8e6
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
  void main(){
    vec3 dir = normalize(vWorld - cameraPosition);
    vec3 col = mix(uHorizon, uZenith, smoothstep(-0.08, 0.48, dir.y));
    float d = distance(normalize(uSunDir), dir);
    col += uGlint * ((1.0 - smoothstep(0.042, 0.052, d)) + 0.28 * exp(-8.5 * d));
    if(uNight > 0.12 && dir.y > 0.03){
      vec2 tile = dir.xz * 96.0 / (dir.y + 0.85);
      vec2 cell = floor(tile);
      float id = fract(52.982 * fract(dot(cell, vec2(0.06711, 0.00584))));
      float dotSize = length(fract(tile) - 0.5);
      float star = 1.0 - smoothstep(0.02, 0.24, dotSize);
      float twinkle = 0.65 + 0.35 * sin(2.6 * uTime + id * 390.0);
      vec3 starCol = mix(vec3(0.85, 0.92, 1.0), vec3(1.0, 0.93, 0.72), fract(id * 17.3));
      col += starCol * star * step(0.915, id) * twinkle * 1.65 * smoothstep(0.03, 0.22, dir.y) * uNight;
      // Subtle aurora shimmer band high in the starry night sky
      float aurora = sin(dir.x * 7.5 + uTime * 0.45) * cos(dir.z * 5.2 - uTime * 0.3);
      float band = smoothstep(0.18, 0.42, dir.y) * smoothstep(0.68, 0.35, dir.y) * smoothstep(0.1, 0.9, aurora);
      col += vec3(0.12, 0.38, 0.55) * band * 0.28 * uNight;
    }
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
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
    float swell = noise(p * 0.09 + vec2(uTime * 0.22, uTime * 0.17));
    float ripple = noise(p * 0.28 - vec2(uTime * 0.45, -uTime * 0.31) + swell * 1.4);
    float depth = smoothstep(1.0, 48.0, edge + swell * 6.0);
    vec3 col = mix(uShallow, uDeep, depth);
    col *= 0.84 + 0.16 * swell + 0.10 * ripple;
    float shoreFoam = (1.0 - smoothstep(0.0, 5.2, edge + sin(uTime * 2.2 + r * 0.4) * 1.4)) * (0.55 + 0.45 * ripple);
    col = mix(col, uFoam, shoreFoam * 0.72);
    vec3 v = normalize(cameraPosition - vWorld);
    float fresnel = pow(1.0 - max(0.0, v.y), 3.6);
    col = mix(col, uHorizon, fresnel * 0.45);
    float spec = pow(max(0.0, dot(reflect(-normalize(uSunDir), normalize(vec3((ripple-0.5)*0.22, 1.0, (swell-0.5)*0.22))), v)), 28.0);
    col += uGlint * spec * 0.42;
    float distFade = smoothstep(155.0, 310.0, r);
    col = mix(col, uHorizon, distFade * 0.85);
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
  skyDome.renderOrder = -200
  scene.add(skyDome)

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
  world.add(seaMesh)

  // ===== 3. Giant Theme Park Island Base (R = 108m) =====
  const sandRim = new T.Mesh(
    new T.CylinderGeometry(ISLAND_RADIUS + 3.2, ISLAND_RADIUS + 8.5, 1.8, 72),
    new T.MeshStandardMaterial({ color: 0xfbe0a1, roughness: 0.85 })
  )
  sandRim.position.y = -0.95
  sandRim.receiveShadow = true
  world.add(sandRim)

  const lawnMat = new T.MeshStandardMaterial({ map: makeLawnTexture(), roughness: 0.92 })
  const lawn = new T.Mesh(new T.CylinderGeometry(ISLAND_RADIUS, ISLAND_RADIUS + 1.5, 0.52, 72), lawnMat)
  lawn.position.y = -0.26
  lawn.receiveShadow = true
  world.add(lawn)

  // Subtle decorative stone promenade border around island edge
  const seawallMat = new T.MeshStandardMaterial({ color: 0xfff0d0, roughness: 0.65 })
  const seawall = new T.Mesh(new T.TorusGeometry(ISLAND_RADIUS - 1.2, 0.42, 8, 96), seawallMat)
  seawall.rotation.x = PI / 2
  seawall.position.y = 0.22
  seawall.receiveShadow = true
  world.add(seawall)

  // ===== 4. Central Starlight Plaza & Main Boulevards =====
  const plazaDisc = new T.Mesh(
    new T.CylinderGeometry(15.2, 15.6, 0.05, 64),
    new T.MeshStandardMaterial({ map: makePlazaTexture(), roughness: 0.72 })
  )
  plazaDisc.position.y = 0.025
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
    [16, 12, 3.8, 16, 0.78]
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

  // ===== 6. Grand Welcome Rainbow Arch at (0, 0, 23.6) (cleanly behind spawn camera!) =====
  const arch = group(world, 0, 0, 23.6)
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
      map: makeSignTexture('全园导览传送', ['点我 / 按 E 传送', '🎢 过山车  🌊 漂流', '🐋 海洋馆  🎡 摩天轮'], '#008b83'),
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

  // Check if a point is clear of zones/avenues/tracks
  function isClearForTree(x, z) {
    const r = hypot(x, z)
    if (r < 42 || r > ISLAND_RADIUS - 4.5) return false
    if (hypot(x - ZONES.coaster.x, z - ZONES.coaster.z) < 33) return false
    if (hypot(x - ZONES.rafting.x, z - ZONES.rafting.z) < 35) return false
    if (hypot(x - ZONES.aquarium.x, z - ZONES.aquarium.z) < 25) return false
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
  // Inner scenic park groves between zones
  const groveCenters = [
    [-40, 32], [-56, 36], [-72, 26], [42, 54], [58, 52],
    [-18, -68], [-40, -68], [14, -74], [-28, -32], [18, -28], [32, 34]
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

  // Meadow flower clusters (InstancedMesh, 2 draw calls total)
  const petalItems = []
  const centerItems = []
  const flowerColors = [0xff7da0, 0xfff5d4, 0xffd250, 0x7bd8ff, 0xd49eff]
  for (let i = 0; i < 160; i++) {
    const a = i * 2.39996
    const r = 16.5 + (i % 19) * 3.8
    const fx = cos(a) * r, fz = sin(a) * r
    if (hypot(fx, fz) > 95) continue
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
  if (petalItems.length) {
    world.add(createInstancedBatch(sphUnit, new T.MeshStandardMaterial({ roughness: 0.6 }), petalItems))
    world.add(createInstancedBatch(sphUnit, new T.MeshStandardMaterial({ color: 0xffc83b, roughness: 0.5 }), centerItems))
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

  // ===== 10. Distant Scenic Isles & Fluffy Floating Clouds (InstancedMesh) =====
  const hillItems = []
  const cloudItems = []
  for (let i = 0; i < 28; i++) {
    const a = tau * i / 28
    const dist = 165 + (i % 3) * 28
    const hx = cos(a) * dist, hz = sin(a) * dist
    hillItems.push({
      x: hx, y: -2.2, z: hz,
      sx: 18 + (i % 4) * 7, sy: 10 + 7 * sin(i * 2.1), sz: 18 + (i % 3) * 6,
      color: i % 2 ? 0x67b892 : 0x8ad59b
    })
  }
  world.add(createInstancedBatch(sphUnit, new T.MeshStandardMaterial({ roughness: 0.9 }), hillItems))

  const cloudGroup = group(world)
  cloudGroup.userData.dynamic = true
  for (let i = 0; i < 26; i++) {
    const a = tau * i / 26
    const dist = 95 + (i % 4) * 35
    const cx = cos(a) * dist, cz = sin(a) * dist, cy = 44 + (i % 5) * 6
    for (let k = -1; k <= 1; k++) {
      cloudItems.push({
        x: cx + k * 4.5, y: cy + (k === 0 ? 1.4 : 0), z: cz + (k * 1.2),
        sx: k === 0 ? 6.5 : 4.4, sy: k === 0 ? 3.5 : 2.3, sz: 4.2
      })
    }
  }
  const cloudMat = new T.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.95 })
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
    sunOffset.lerp(new T.Vector3(...m.sunPos), rate)

    skyUniforms.uTime.value = time
    skyUniforms.uHorizon.value.copy(curHorizon)
    skyUniforms.uZenith.value.copy(curZenith)
    skyUniforms.uGlint.value.copy(curGlint)
    skyUniforms.uSunDir.value.copy(sunOffset).normalize()
    skyUniforms.uNight.value += (m.night - skyUniforms.uNight.value) * rate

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
    registerNeon,
    setTimeMode,
    getTimeMode: () => TIME_MODES[modeIndex],
    getModeIndex: () => modeIndex,
    update
  }
}
