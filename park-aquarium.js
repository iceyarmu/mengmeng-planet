import * as T from 'three'
import { group, box, disc, ball, paint } from './art.js'
import { createInstancedBatch } from './world-stream.js'
import { AQUARIUM_BOUNDS } from './park-layout.js'

const { sin, cos, PI, hypot, atan2, max, min } = Math
const tau = PI * 2

const AURORA_THEMES = [
  { name: '碧蓝深海', primary: 0x22d8ff, secondary: 0x1680ff, jelly: 0x62f2ff, fog: 0x0c3c68 },
  { name: '极光幻紫', primary: 0xc26eff, secondary: 0x45b8ff, jelly: 0xe68aff, fog: 0x20154d },
  { name: '珊瑚星粉', primary: 0xff6ea8, secondary: 0x3ef0d8, jelly: 0xff94c8, fog: 0x3d1942 },
  { name: '黄金海韵', primary: 0xffd24c, secondary: 0x2de0e0, jelly: 0xffe47c, fog: 0x173e4c }
]

const CAUSTIC_FRAG = `
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uColor;
  void main(){
    float beam = sin(vUv.x * 16.0 + uTime * 1.35) * 0.5 + 0.5;
    float beam2 = sin(vUv.x * 29.0 - uTime * 1.85 + vUv.y * 2.5) * 0.5 + 0.5;
    float vertFade = smoothstep(0.0, 0.32, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
    float edgeFade = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
    float a = (beam * 0.55 + beam2 * 0.45) * vertFade * edgeFade * 0.26;
    gl_FragColor = vec4(uColor, a);
    #include <colorspace_fragment>
  }
`

const DEEP_DOME_FRAG = `
  varying vec3 vLocal;
  uniform float uTime;
  uniform vec3 uDeep;
  uniform vec3 uGlow;
  void main(){
    float h = clamp(vLocal.y / 20.6, 0.0, 1.0);
    vec3 col = mix(uDeep * 0.55, uDeep, smoothstep(0.0, 0.42, h));
    col = mix(col, mix(uDeep, uGlow, 0.42), smoothstep(0.42, 0.98, h));
    float ang = atan(vLocal.z, vLocal.x);
    float wave = sin(ang * 14.0 + uTime * 0.9 + h * 9.0) * 0.5 + 0.5;
    float shimmer = smoothstep(0.35, 1.0, h) * wave * 0.16;
    col += uGlow * shimmer;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`

export function buildOceanarium(world, registerNeon) {
  const root = group(world)
  const cx = AQUARIUM_BOUNDS.domeCenterX // 67
  const cz = AQUARIUM_BOUNDS.domeCenterZ // 16
  const rotX = AQUARIUM_BOUNDS.rotundaX  // 73
  const rotZ = AQUARIUM_BOUNDS.rotundaZ  // 16

  // ===== 1. Exterior Landmark: Crystal Wave Dome + Leaping Dolphin Fountain Courtyard =====
  // Raised plaza deck under the entire Oceanarium complex (kept cleanly below seabed to avoid Z-fighting)
  const baseDeck = disc(root, 0xd8f3ff, cx, 0.09, cz, 22.8, 0.18)
  baseDeck.castShadow = false
  // Courtyard fountain plaza on the West entrance side (41.5, 16)
  const court = group(root, 41.5, 0, cz)
  disc(court, 0xfff5dc, 0, 0.24, 0, 3.8, 0.48)
  disc(court, 0x2cc8eb, 0, 0.42, 0, 3.35, 0.22)
  // Sculpted pair of leaping crystal-blue dolphins over the courtyard fountain!
  const dolSculptMat = new T.MeshStandardMaterial({ color: 0x38b8f5, roughness: 0.22, metalness: 0.2 })
  for (const s of [-1, 1]) {
    const dg = group(court, 0, 1.55, s * 0.65)
    dg.rotation.z = s * 0.45
    dg.rotation.y = s * 0.28
    ball(dg, dolSculptMat, 0, 0, 0, 1.15, 0.42, 0.36)
    ball(dg, dolSculptMat, 0.92, -0.1, 0, 0.45, 0.22, 0.22)
    ball(dg, dolSculptMat, -0.95, -0.22, 0, 0.48, 0.16, 0.56)
    ball(dg, 0xcff8ff, 0.05, 0.38, 0, 0.16, 0.34, 0.12).rotation.z = -0.35
  }

  // Grand Exterior Crystal Dome Shell (R = 21.4, arched wave silhouette!)
  const domeGlassMat = new T.MeshStandardMaterial({
    color: 0x54d4ff,
    emissive: 0x106ea8,
    emissiveIntensity: 0.42,
    transparent: true,
    opacity: 0.26,
    roughness: 0.12,
    metalness: 0.18,
    side: T.FrontSide,
    depthWrite: false
  })
  registerNeon(domeGlassMat, 0.32, 1.35)
  // Cut dome azimuth cleanly around the West entrance arch (angle ~ PI)!
  const outerDome = new T.Mesh(
    new T.SphereGeometry(21.4, 36, 20, 0, tau, 0, PI * 0.47),
    domeGlassMat
  )
  outerDome.position.set(cx, 0.2, cz)
  outerDome.renderOrder = 8
  root.add(outerDome)

  // Sweeping luminous white/aqua architectural wave ribs hugging the dome
  const ribMat = new T.MeshStandardMaterial({
    color: 0xf4fcff, emissive: 0x42d8ff, emissiveIntensity: 0.48, roughness: 0.22
  })
  registerNeon(ribMat, 0.38, 1.8)
  for (let i = 0; i < 12; i++) {
    const a = i * tau / 12
    const rib = new T.Mesh(new T.TorusGeometry(21.55, 0.32, 8, 36, PI * 0.94), ribMat)
    rib.position.set(cx, 0.2, cz)
    rib.rotation.y = a
    rib.rotation.z = 0.09
    root.add(rib)
  }
  // Glowing crown ring at top of dome
  const crownRing = new T.Mesh(new T.TorusGeometry(7.2, 0.36, 10, 36), ribMat)
  crownRing.rotation.x = PI / 2
  crownRing.position.set(cx, 19.9, cz)
  root.add(crownRing)

  // Grand Wave Entrance Portal facing West (-X) at x = 46.2, z = 16
  const portal = group(root, 46.2, 0, cz)
  portal.rotation.y = -PI / 2
  const portalArchMat = new T.MeshStandardMaterial({
    color: 0x16a8d8, emissive: 0x22c8ff, emissiveIntensity: 0.55, roughness: 0.25
  })
  registerNeon(portalArchMat, 0.42, 1.7)
  const waveArch = new T.Mesh(new T.TorusGeometry(4.4, 0.55, 10, 32, PI), portalArchMat)
  waveArch.position.y = 2.0
  portal.add(waveArch)
  for (const s of [-1, 1]) {
    box(portal, 0xeefaff, s * 4.4, 1.9, 0, 1.2, 3.8, 1.4, 0.16)
    ball(portal, 0x62f2ff, s * 4.4, 4.1, 0, 0.48)
  }
  const aquaSignTex = paint(c => {
    const gr = c.createLinearGradient(0, 0, 512, 256)
    gr.addColorStop(0, '#092d5c'); gr.addColorStop(1, '#12739e')
    c.fillStyle = gr; c.fillRect(0, 0, 512, 256)
    c.strokeStyle = '#6cf4ff'; c.lineWidth = 14; c.strokeRect(12, 12, 488, 232)
    c.fillStyle = '#ffffff'; c.font = 'bold 58px "Microsoft YaHei", sans-serif'
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText('🐋 蔚蓝奇幻海洋馆', 256, 98)
    c.fillStyle = '#7bf5ff'; c.font = 'bold 34px "Microsoft YaHei", sans-serif'
    c.fillText('海底玻璃隧道 · 鲸鲨 · 水母圣殿', 256, 180)
  })
  const signMesh = new T.Mesh(
    new T.BoxGeometry(6.8, 2.0, 0.3),
    new T.MeshStandardMaterial({ map: aquaSignTex, emissive: 0x164a72, emissiveIntensity: 0.45, roughness: 0.3 })
  )
  signMesh.position.set(0, 7.2, 0.2)
  portal.add(signMesh)

  // ===== 2. Deep-Sea Inner Dome Backdrop (encloses East/North/South/Roof, open ONLY at West doorway!) =====
  // Three.js SphereGeometry phi=0 points toward -X (West doorway), so start at +0.11*PI and sweep 1.78*PI!
  const deepDomeUniforms = {
    uTime: { value: 0 },
    uDeep: { value: new T.Color(AURORA_THEMES[0].fog) },
    uGlow: { value: new T.Color(AURORA_THEMES[0].primary) }
  }
  const deepWaterMat = new T.ShaderMaterial({
    vertexShader: `varying vec3 vLocal; void main(){ vLocal = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: DEEP_DOME_FRAG,
    uniforms: deepDomeUniforms,
    side: T.BackSide,
    fog: false
  })
  const innerBackdrop = new T.Mesh(
    new T.SphereGeometry(20.6, 36, 20, PI * 0.072, PI * 1.856, 0, PI * 0.52),
    deepWaterMat
  )
  innerBackdrop.position.set(cx, 0.1, cz)
  innerBackdrop.renderOrder = 0
  root.add(innerBackdrop)

  // Sandy rippled deep-sea floor covering the aquarium tank zones (cleanly above baseDeck, below walkway!)
  const seabedTex = paint(c => {
    const gr = c.createRadialGradient(256, 256, 30, 256, 256, 256)
    gr.addColorStop(0, '#1c5f87')
    gr.addColorStop(0.65, '#13496e')
    gr.addColorStop(1, '#0b3252')
    c.fillStyle = gr
    c.fillRect(0, 0, 512, 512)
    c.strokeStyle = 'rgba(110, 232, 255, 0.14)'
    c.lineWidth = 4
    for (let r = 24; r < 248; r += 26) {
      c.beginPath(); c.arc(256, 256, r, 0, tau); c.stroke()
    }
  })
  const seabed = new T.Mesh(
    new T.CircleGeometry(20.5, 48),
    new T.MeshStandardMaterial({ map: seabedTex, roughness: 0.88 })
  )
  seabed.rotation.x = -PI / 2
  seabed.position.set(cx, 0.22, cz)
  seabed.receiveShadow = true
  root.add(seabed)

  // ===== 3. Walkable 180° Underwater Acrylic Glass Tunnel (x = 46.5..65.5, z = 16) =====
  const tunnelLen = 19.2
  const tunnelMidX = 56.0
  // Sleek dark-navy illuminated walkway floor with glowing side guide strips
  box(root, 0x122947, tunnelMidX, 0.28, cz, tunnelLen + 2.0, 0.12, 6.2, 0.04).castShadow = false
  const stripMat = new T.MeshStandardMaterial({ color: 0x6ef6ff, emissive: 0x2be0ff, emissiveIntensity: 1.3 })
  registerNeon(stripMat, 1.0, 2.2)
  for (const s of [-1, 1]) {
    const strip = new T.Mesh(new T.BoxGeometry(tunnelLen + 1.5, 0.05, 0.18), stripMat)
    strip.position.set(tunnelMidX, 0.35, cz + s * 2.75)
    root.add(strip)
  }

  // Crystal-clear 180° curved acrylic tunnel glass (low opacity + depthWrite:false so marine life shines vividly!)
  const acrylicMat = new T.MeshStandardMaterial({
    color: 0x9cf4ff,
    emissive: 0x1c78a8,
    emissiveIntensity: 0.22,
    transparent: true,
    opacity: 0.16,
    roughness: 0.06,
    metalness: 0.15,
    side: T.DoubleSide,
    depthWrite: false
  })
  const tunnelArchGeo = new T.CylinderGeometry(3.4, 3.4, tunnelLen, 24, 1, true, 0, PI)
  tunnelArchGeo.rotateZ(PI / 2)
  tunnelArchGeo.rotateX(-PI / 2)
  const tunnelGlass = new T.Mesh(tunnelArchGeo, acrylicMat)
  tunnelGlass.position.set(tunnelMidX, 0.32, cz)
  tunnelGlass.renderOrder = 6
  root.add(tunnelGlass)

  // Metallic cyan tunnel structural arch ribs every 3.2m
  const tunnelRibMat = new T.MeshStandardMaterial({ color: 0xd8f6ff, metalness: 0.45, roughness: 0.28 })
  for (let x = 47.0; x <= 65.0; x += 3.0) {
    const archRib = new T.Mesh(new T.TorusGeometry(3.42, 0.12, 8, 28, PI), tunnelRibMat)
    archRib.position.set(x, 0.32, cz)
    archRib.rotation.y = PI / 2
    root.add(archRib)
  }

  // ===== 4. Jellyfish Sanctuary & Panoramic Deep-Sea Rotunda (center 73, 16, walkable R = 8.6m) =====
  disc(root, 0x112744, rotX, 0.28, rotZ, 8.8, 0.12).castShadow = false
  const rotRing = new T.Mesh(new T.TorusGeometry(8.5, 0.16, 8, 48), stripMat)
  rotRing.rotation.x = PI / 2
  rotRing.position.set(rotX, 0.36, rotZ)
  root.add(rotRing)

  // Panoramic curved floor-to-ceiling viewing glass wrapping the East/North/South rotunda
  const panoGlass = new T.Mesh(
    new T.CylinderGeometry(8.7, 8.7, 9.6, 36, 1, true, -PI * 0.72, PI * 1.44),
    acrylicMat
  )
  panoGlass.position.set(rotX, 5.0, rotZ)
  panoGlass.rotation.y = PI / 2
  panoGlass.renderOrder = 6
  root.add(panoGlass)

  // 4 Tall Glowing Cylindrical Jellyfish Exhibition Columns inside the Rotunda
  const jellyPillars = []
  const pillarCols = [0x45e8ff, 0xc77dff, 0xff78b8, 0x4ef5cc]
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2 + PI / 4
    const px = rotX + cos(a) * 5.6
    const pz = rotZ + sin(a) * 5.6
    disc(root, 0x223b60, px, 0.45, pz, 1.15, 0.5)
    disc(root, 0x223b60, px, 6.2, pz, 1.15, 0.35)
    const pMat = new T.MeshStandardMaterial({
      color: pillarCols[i], emissive: pillarCols[i], emissiveIntensity: 0.45,
      transparent: true, opacity: 0.26, roughness: 0.1, depthWrite: false
    })
    const cyl = new T.Mesh(new T.CylinderGeometry(0.96, 0.96, 5.5, 18, 1, true), pMat)
    cyl.position.set(px, 3.35, pz)
    cyl.renderOrder = 5
    root.add(cyl)
    jellyPillars.push(pMat)
  }

  // Central Starlight Interactive Console (Feed Fish E + Aurora Light Show F)
  const consoleGroup = group(root, rotX + 0.5, 0.3, rotZ)
  disc(consoleGroup, 0x1e4a76, 0, 0.45, 0, 1.15, 0.9)
  const orbMat = new T.MeshStandardMaterial({
    color: 0x7ef8ff, emissive: 0x2ce0ff, emissiveIntensity: 1.4, roughness: 0.15
  })
  const consoleOrb = new T.Mesh(new T.OctahedronGeometry(0.42, 1), orbMat)
  consoleOrb.position.y = 1.42
  consoleOrb.userData.dynamic = true
  consoleGroup.add(consoleOrb)

  // Container for all animated interior marine life, caustics & bubbles (distance-culled when far away!)
  const interiorAnim = group(root)
  interiorAnim.userData.dynamic = true

  // Local soft deep-sea point lights (only active when player is near/inside!)
  const aquaLightA = new T.PointLight(0x2ce0ff, 12, 34, 1.3)
  aquaLightA.position.set(tunnelMidX, 7.5, cz)
  const aquaLightB = new T.PointLight(0x7c78ff, 14, 34, 1.3)
  aquaLightB.position.set(rotX, 8.2, rotZ)
  root.add(aquaLightA, aquaLightB)

  // ===== 5. Vibrant Coral Reefs, Swaying Kelp & Sunken Treasure Chest (flanking tunnel & main tank) =====
  const coralItems = []
  const coralColors = [0xff6b8b, 0xff9f45, 0xc46eff, 0x3ef0c5, 0xffd24c, 0x55b8ff]
  const reefAnchors = [
    // Flanking the glass tunnel on North & South seabed
    [52, 9.5], [56, 8.8], [61, 9.8], [51, 22.5], [57, 23.0], [62, 22.0],
    // Behind the panoramic main tank wall (East/NE/SE)
    [83.5, 16], [82, 10.5], [82, 21.5], [77, 5.5], [77, 26.5], [68, 5.2], [68, 26.8]
  ]
  reefAnchors.forEach(([rx, rz], ri) => {
    for (let k = 0; k < 5; k++) {
      const a = k * tau / 5 + ri
      const ox = rx + cos(a) * (0.8 + (k % 2) * 0.9)
      const oz = rz + sin(a) * (0.8 + (k % 2) * 0.9)
      const sy = 0.75 + ((ri + k) % 4) * 0.48
      coralItems.push({
        x: ox, y: 0.3 + sy * 0.45, z: oz,
        sx: 0.55 + (k % 3) * 0.28, sy, sz: 0.55 + ((k + 1) % 3) * 0.25,
        color: coralColors[(ri + k) % coralColors.length]
      })
    }
  })
  const coralMat = new T.MeshStandardMaterial({ roughness: 0.55, emissive: 0x162238, emissiveIntensity: 0.4 })
  root.add(createInstancedBatch(new T.DodecahedronGeometry(0.8, 0), coralMat, coralItems))

  // Swaying underwater kelp ribbons flanking coral reefs (single InstancedMesh!)
  const kelpItems = []
  reefAnchors.forEach(([rx, rz], ri) => {
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + ri * 0.9
      const h = 1.9 + ((ri + k) % 3) * 0.75
      kelpItems.push({
        x: rx + cos(a) * 1.55, y: 0.25 + h * 0.5, z: rz + sin(a) * 1.55,
        rz: (k % 2 ? 0.14 : -0.14), ry: a,
        sx: 0.28, sy: h, sz: 0.08,
        color: k % 2 ? 0x1ec89a : 0x35e0a8
      })
    }
  })
  root.add(createInstancedBatch(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.5, emissive: 0x0c3d34, emissiveIntensity: 0.5 }), kelpItems))

  // Sunken Golden Treasure Chest Easter Egg visible right through the glass tunnel!
  const chest = group(root, 58.5, 0.32, 9.8)
  chest.rotation.y = 0.4
  box(chest, 0x8f4e28, 0, 0.45, 0, 1.5, 0.85, 1.0, 0.08)
  box(chest, 0xffc83b, 0, 0.88, -0.35, 1.54, 0.32, 0.96, 0.06).rotation.x = -0.65
  const goldGlow = new T.MeshStandardMaterial({ color: 0xffe45c, emissive: 0xffb320, emissiveIntensity: 1.1 })
  for (let i = 0; i < 6; i++) {
    const coin = new T.Mesh(new T.SphereGeometry(0.18, 8, 6), goldGlow)
    coin.position.set((i - 2.5) * 0.22, 0.92 + (i % 2) * 0.1, 0.08)
    chest.add(coin)
  }

  // ===== 6. Underwater Caustics God-Ray Light Shafts =====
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
  const raySpots = [
    [54, 7.6, 13.0, 0.2], [60, 7.8, 19.0, -0.25],
    [73, 8.4, 16, 0.15], [79, 8.0, 11.5, 0.4], [79, 8.0, 20.5, -0.4]
  ]
  for (const [rx, ry, rz, rot] of raySpots) {
    const plane = new T.Mesh(new T.PlaneGeometry(8.2, 16.4), causticMat)
    plane.position.set(rx, ry, rz)
    plane.rotation.y = rot
    plane.rotation.z = 0.16
    plane.renderOrder = 4
    interiorAnim.add(plane)
  }

  // ===== 7. Animated Hero Marine Life: Whale Shark, Dolphins, Manta Rays, Jellyfish & 120 Tropical Fish =====

  // --- A. Giant Spotted Whale Shark (articulated 4-segment swimming body!) ---
  const whaleShark = new T.Group()
  const wsBodyMat = new T.MeshStandardMaterial({ color: 0x20689c, roughness: 0.32, emissive: 0x0a2b4a, emissiveIntensity: 0.45 })
  const wsBellyMat = new T.MeshStandardMaterial({ color: 0xcff5ff, roughness: 0.45 })
  const wsHead = new T.Mesh(new T.SphereGeometry(1, 16, 12), wsBodyMat)
  wsHead.scale.set(1.35, 0.85, 2.25)
  wsHead.position.set(0, 0, 1.4)
  whaleShark.add(wsHead)
  const wsBelly = new T.Mesh(new T.SphereGeometry(0.95, 12, 10), wsBellyMat)
  wsBelly.scale.set(1.25, 0.45, 2.15)
  wsBelly.position.set(0, -0.32, 1.3)
  whaleShark.add(wsBelly)
  // White bioluminescent whale-shark spots on back!
  const spotMat = new T.MeshBasicMaterial({ color: 0xe6fbff })
  for (let i = 0; i < 14; i++) {
    const sp = new T.Mesh(new T.SphereGeometry(0.11, 6, 5), spotMat)
    sp.position.set(((i % 3) - 1) * 0.55, 0.72 - Math.abs((i % 3) - 1) * 0.14, 2.3 - i * 0.25)
    whaleShark.add(sp)
  }
  // Wide pectoral fins & dorsal fin
  for (const s of [-1, 1]) {
    const fin = new T.Mesh(new T.SphereGeometry(1, 10, 8), wsBodyMat)
    fin.scale.set(1.65, 0.16, 0.72)
    fin.position.set(s * 1.65, -0.18, 0.85)
    fin.rotation.y = -s * 0.42
    whaleShark.add(fin)
  }
  const dorsal = new T.Mesh(new T.ConeGeometry(0.55, 1.35, 8), wsBodyMat)
  dorsal.position.set(0, 1.05, 0.15)
  dorsal.rotation.x = -0.35
  whaleShark.add(dorsal)
  // Articulated tail segments
  const wsTail1 = group(whaleShark, 0, 0, -0.7)
  const mT1 = new T.Mesh(new T.SphereGeometry(0.85, 12, 10), wsBodyMat)
  mT1.scale.set(0.85, 0.72, 1.65)
  mT1.position.z = -0.95
  wsTail1.add(mT1)
  const wsTail2 = group(wsTail1, 0, 0, -2.0)
  const mT2 = new T.Mesh(new T.ConeGeometry(0.48, 2.1, 8), wsBodyMat)
  mT2.rotation.x = -PI / 2
  mT2.position.z = -1.0
  wsTail2.add(mT2)
  const fluke = new T.Mesh(new T.BoxGeometry(0.14, 2.2, 0.85), wsBodyMat)
  fluke.position.z = -2.15
  wsTail2.add(fluke)
  interiorAnim.add(whaleShark)

  // --- B. Pair of Playful Dolphins ---
  function makeDolphin(color) {
    const g = new T.Group()
    const mat = new T.MeshStandardMaterial({ color, roughness: 0.25, emissive: 0x0c3452, emissiveIntensity: 0.4 })
    const b = new T.Mesh(new T.SphereGeometry(0.6, 12, 10), mat)
    b.scale.set(0.75, 0.72, 2.35)
    g.add(b)
    const snout = new T.Mesh(new T.ConeGeometry(0.22, 0.85, 8), mat)
    snout.rotation.x = PI / 2
    snout.position.set(0, -0.06, 1.55)
    g.add(snout)
    const fin = new T.Mesh(new T.ConeGeometry(0.24, 0.65, 6), mat)
    fin.position.set(0, 0.5, 0.05)
    fin.rotation.x = -0.35
    g.add(fin)
    const tail = group(g, 0, 0, -1.3)
    const fl = new T.Mesh(new T.BoxGeometry(1.1, 0.1, 0.48), mat)
    fl.position.z = -0.35
    tail.add(fl)
    interiorAnim.add(g)
    return { root: g, tail }
  }
  const dolphins = [makeDolphin(0x45c8ff), makeDolphin(0x78dfff)]

  // --- C. 2 Graceful Flapping Manta Rays ---
  function makeManta() {
    const g = new T.Group()
    const mat = new T.MeshStandardMaterial({ color: 0x264b8c, roughness: 0.35, emissive: 0x163878, emissiveIntensity: 0.45 })
    const body = new T.Mesh(new T.SphereGeometry(0.65, 10, 8), mat)
    body.scale.set(1.0, 0.26, 1.65)
    g.add(body)
    const wings = []
    for (const s of [-1, 1]) {
      const wPivot = group(g, s * 0.45, 0, 0)
      const wing = new T.Mesh(new T.ConeGeometry(1.05, 2.15, 4), mat)
      wing.rotation.z = -s * PI / 2
      wing.scale.set(0.25, 1.0, 1.15)
      wing.position.x = s * 1.0
      wPivot.add(wing)
      wings.push(wPivot)
    }
    const tail = new T.Mesh(new T.CylinderGeometry(0.03, 0.07, 2.2, 6), mat)
    tail.rotation.x = PI / 2
    tail.position.z = -1.85
    g.add(tail)
    interiorAnim.add(g)
    return { root: g, wings }
  }
  const mantas = [makeManta(), makeManta()]

  // --- D. Pulsing Translucent Neon Jellyfish (in Pillars + Overhead Rotunda Canopy) ---
  const jellies = []
  const jellyBellGeo = new T.SphereGeometry(0.55, 14, 10, 0, tau, 0, PI * 0.62)
  const jellyMat = new T.MeshStandardMaterial({
    color: 0x7cf8ff, emissive: 0x3ce0ff, emissiveIntensity: 1.3,
    transparent: true, opacity: 0.72, roughness: 0.15, side: T.DoubleSide, depthWrite: false
  })
  const tentacleGeo = new T.CylinderGeometry(0.025, 0.01, 1.25, 5)
  const jellySpots = [
    // Inside the 4 glowing rotunda columns
    [rotX + cos(PI / 4) * 5.6, 3.2, rotZ + sin(PI / 4) * 5.6, 0.72],
    [rotX + cos(3 * PI / 4) * 5.6, 3.8, rotZ + sin(3 * PI / 4) * 5.6, 0.72],
    [rotX + cos(5 * PI / 4) * 5.6, 2.9, rotZ + sin(5 * PI / 4) * 5.6, 0.72],
    [rotX + cos(7 * PI / 4) * 5.6, 3.5, rotZ + sin(7 * PI / 4) * 5.6, 0.72],
    // Floating serenely above the Jellyfish Sanctuary canopy & in panoramic view!
    [rotX, 7.2, rotZ, 1.38],
    [rotX + 6.4, 5.2, rotZ - 3.6, 1.12],
    [rotX + 6.8, 5.6, rotZ + 3.4, 1.16],
    [rotX - 3.5, 8.6, rotZ - 2.8, 1.05],
    [rotX + 3.2, 8.8, rotZ + 2.6, 1.1],
    [rotX - 2.6, 9.6, rotZ + 3.5, 0.95],
    [rotX + 3.6, 8.2, rotZ - 3.2, 1.0],
    [58, 6.8, cz + 2.2, 0.98],
    [54, 7.2, cz - 2.4, 0.92]
  ]
  jellySpots.forEach(([jx, jy, jz, sc], i) => {
    const jg = group(interiorAnim, jx, jy, jz)
    jg.scale.setScalar(sc)
    const bell = new T.Mesh(jellyBellGeo, jellyMat)
    bell.renderOrder = 5
    jg.add(bell)
    for (let t = 0; t < 4; t++) {
      const ta = t * PI / 2
      const tent = new T.Mesh(tentacleGeo, jellyMat)
      tent.position.set(cos(ta) * 0.22, -0.62, sin(ta) * 0.22)
      jg.add(tent)
    }
    jellies.push({ node: jg, baseY: jy, phase: i * 1.15, sc })
  })

  // --- E. 120 Glowing Tropical Fish School (Single InstancedMesh Draw Call!) ---
  const FISH_COUNT = 120
  const fishGeo = new T.OctahedronGeometry(0.24, 0)
  fishGeo.scale(0.45, 0.85, 1.65)
  const fishMat = new T.MeshStandardMaterial({ roughness: 0.25, emissive: 0x26547c, emissiveIntensity: 0.85 })
  const fishMesh = new T.InstancedMesh(fishGeo, fishMat, FISH_COUNT)
  const fishPalette = [0xff8c38, 0x3ee8ff, 0xffe045, 0xff6fa8, 0x7cff75, 0xb87cff]
  const fishData = []
  const tmpCol = new T.Color()
  for (let i = 0; i < FISH_COUNT; i++) {
    const school = i % 3
    // School 0: circling over glass tunnel; School 1: orbiting panoramic tank; School 2: coral reef darts
    fishData.push({
      school,
      angle: (i / FISH_COUNT) * tau * 3,
      speed: 0.42 + (i % 7) * 0.06,
      rad: school === 0 ? 5.2 + (i % 5) * 0.75 : school === 1 ? 11.4 + (i % 6) * 0.75 : 10.2 + (i % 4) * 1.1,
      yBase: school === 0 ? 5.2 + (i % 5) * 0.85 : 2.2 + (i % 8) * 1.1,
      phase: i * 0.73,
      scale: 0.78 + (i % 4) * 0.22
    })
    tmpCol.setHex(fishPalette[i % fishPalette.length])
    fishMesh.setColorAt(i, tmpCol)
  }
  fishMesh.instanceColor.needsUpdate = true
  interiorAnim.add(fishMesh)

  // --- F. Rising Bubbles InstancedMesh (64 bubbles, single draw call!) ---
  const BUBBLE_COUNT = 64
  const bubMesh = new T.InstancedMesh(
    new T.SphereGeometry(0.14, 7, 6),
    new T.MeshBasicMaterial({ color: 0xd8faff, transparent: true, opacity: 0.62, depthWrite: false }),
    BUBBLE_COUNT
  )
  bubMesh.renderOrder = 5
  const bubData = Array.from({ length: BUBBLE_COUNT }, (_, i) => {
    const a = i * 2.3999
    const r = i < 24 ? 4.2 + (i % 5) * 1.8 : 9.8 + (i % 6) * 1.1
    return {
      x: (i < 24 ? tunnelMidX : rotX) + cos(a) * r * (i < 24 ? 1.1 : 1),
      z: cz + sin(a) * (i < 24 ? 5.8 : r),
      y: (i * 0.45) % 13,
      spd: 1.4 + (i % 5) * 0.35,
      sc: 0.55 + (i % 4) * 0.28
    }
  })
  interiorAnim.add(bubMesh)

  // ===== 8. Interactive Feeding & Aurora Light Show State =====
  let themeIdx = 0
  let feedTimer = 0
  let bubbleRainTimer = 0
  const dummy = new T.Object3D()
  const _curCol = new T.Color(AURORA_THEMES[0].primary)
  const _secCol = new T.Color(AURORA_THEMES[0].secondary)
  const _jelCol = new T.Color(AURORA_THEMES[0].jelly)
  const _fogCol = new T.Color(AURORA_THEMES[0].fog)
  const _tgt = new T.Color()

  function triggerFeed() {
    feedTimer = 7.5
    bubbleRainTimer = Math.max(bubbleRainTimer, 3.5)
  }

  function triggerAuroraShow() {
    themeIdx = (themeIdx + 1) % AURORA_THEMES.length
    bubbleRainTimer = 6.5
    return AURORA_THEMES[themeIdx]
  }

  function update(dt, time, playerPos) {
    const dist = playerPos ? hypot(playerPos.x - cx, playerPos.z - cz) : 0
    const active = dist < 82
    aquaLightA.visible = aquaLightB.visible = interiorAnim.visible = active
    if (!active) return { theme: AURORA_THEMES[themeIdx], feeding: false }

    feedTimer = max(0, feedTimer - dt)
    bubbleRainTimer = max(0, bubbleRainTimer - dt)

    // Smooth Aurora Light Show color transition
    const th = AURORA_THEMES[themeIdx]
    const rate = min(1, dt * 3.2)
    _curCol.lerp(_tgt.setHex(th.primary), rate)
    _secCol.lerp(_tgt.setHex(th.secondary), rate)
    _jelCol.lerp(_tgt.setHex(th.jelly), rate)
    _fogCol.lerp(_tgt.setHex(th.fog), rate)

    deepDomeUniforms.uTime.value = time
    deepDomeUniforms.uDeep.value.copy(_fogCol)
    deepDomeUniforms.uGlow.value.copy(_curCol)
    causticUniforms.uTime.value = time
    causticUniforms.uColor.value.copy(_curCol)
    aquaLightA.color.copy(_curCol)
    aquaLightB.color.copy(_secCol)
    jellyMat.emissive.copy(_jelCol)
    jellyMat.color.copy(_jelCol)
    orbMat.emissive.copy(_curCol)
    for (let i = 0; i < jellyPillars.length; i++) {
      jellyPillars[i].emissive.copy(i % 2 === 0 ? _curCol : _secCol)
    }

    consoleOrb.rotation.y = time * 1.8
    consoleOrb.position.y = 1.42 + sin(time * 3.2) * 0.14

    // 1. Whale Shark graceful panoramic orbit directly overhead across Tunnel & Rotunda!
    const wsA = time * 0.22
    const wsX = cx + cos(wsA) * 13.8
    const wsZ = cz + sin(wsA) * 11.2
    const wsY = 8.4 + sin(wsA * 2) * 1.45
    const wsNextX = cx + cos(wsA + 0.05) * 13.8
    const wsNextZ = cz + sin(wsA + 0.05) * 11.2
    whaleShark.position.set(wsX, wsY, wsZ)
    whaleShark.rotation.y = atan2(wsNextX - wsX, wsNextZ - wsZ)
    whaleShark.rotation.z = -0.14
    wsTail1.rotation.y = sin(time * 2.6) * 0.24
    wsTail2.rotation.y = sin(time * 2.6 - 0.8) * 0.36

    // 2. Dolphins (do joyful rapid spirals & barrel rolls when fed!)
    const dolSpd = feedTimer > 0 ? 1.15 : 0.48
    dolphins.forEach((d, i) => {
      const a = time * dolSpd + i * PI
      const rx = feedTimer > 0 ? 10.2 : 12.2
      const dx = rotX + cos(a) * rx
      const dz = rotZ + sin(a) * rx
      const dy = 5.4 + sin(a * 2 + i) * (feedTimer > 0 ? 2.4 : 1.35)
      const nx = rotX + cos(a + 0.06) * rx
      const nz = rotZ + sin(a + 0.06) * rx
      d.root.position.set(dx, dy, dz)
      d.root.rotation.y = atan2(nx - dx, nz - dz)
      d.root.rotation.x = -cos(a * 2 + i) * 0.25
      d.root.rotation.z = feedTimer > 0 ? sin(time * 5 + i) * 0.65 : 0.12
      d.tail.rotation.x = sin(time * (feedTimer > 0 ? 12 : 7) + i) * 0.35
    })

    // 3. Manta Rays flapping elegantly over the tunnel
    mantas.forEach((m, i) => {
      const a = -time * 0.31 + i * PI
      const mx = 61 + cos(a) * 10.8
      const mz = cz + sin(a) * 9.6
      const my = 7.0 + sin(time * 0.9 + i * 2) * 1.1
      const nx = 61 + cos(a - 0.06) * 10.8
      const nz = cz + sin(a - 0.06) * 9.6
      m.root.position.set(mx, my, mz)
      m.root.rotation.y = atan2(nx - mx, nz - mz)
      const flap = sin(time * 3.1 + i * 1.6) * 0.42
      m.wings[0].rotation.z = flap
      m.wings[1].rotation.z = -flap
    })

    // 4. Pulsing Jellyfish
    for (const j of jellies) {
      const pulse = sin(time * 2.4 + j.phase)
      j.node.position.y = j.baseY + sin(time * 0.85 + j.phase) * 0.48
      j.node.scale.set(j.sc * (1 + pulse * 0.14), j.sc * (1 - pulse * 0.12), j.sc * (1 + pulse * 0.14))
    }

    // 5. 120 Tropical Fish School (converge excitedly near viewing glass during feeding!)
    const feedPull = min(1, feedTimer * 0.5)
    for (let i = 0; i < FISH_COUNT; i++) {
      const fd = fishData[i]
      const spd = fd.speed * (1 + feedPull * 0.85)
      const a = fd.angle + time * spd * (fd.school === 1 ? -1 : 1)
      let fx, fy, fz, nx, nz
      if (fd.school === 0) {
        // Arc over the glass tunnel!
        const r = fd.rad * (1 - feedPull * 0.18)
        fx = tunnelMidX + cos(a) * 7.8
        fz = cz + sin(a) * r
        fy = max(1.8, fd.yBase + sin(time * 2.1 + fd.phase) * 0.75)
        nx = tunnelMidX + cos(a + 0.06) * 7.8
        nz = cz + sin(a + 0.06) * r
      } else {
        const r = fd.rad * (1 - feedPull * 0.16)
        fx = rotX + cos(a) * r
        fz = rotZ + sin(a) * r
        fy = max(1.4, fd.yBase + sin(time * 1.8 + fd.phase) * 0.85 - feedPull * 0.8)
        const da = fd.school === 1 ? -0.06 : 0.06
        nx = rotX + cos(a + da) * r
        nz = rotZ + sin(a + da) * r
      }
      dummy.position.set(fx, fy, fz)
      dummy.rotation.set(0, atan2(nx - fx, nz - fz), sin(time * 8 + fd.phase) * 0.18)
      dummy.scale.setScalar(fd.scale)
      dummy.updateMatrix()
      fishMesh.setMatrixAt(i, dummy.matrix)
    }
    fishMesh.instanceMatrix.needsUpdate = true

    // 6. Rising Bubbles (boosted during Aurora Light Show!)
    const bSpdMult = bubbleRainTimer > 0 ? 2.2 : 1.0
    for (let i = 0; i < BUBBLE_COUNT; i++) {
      const b = bubData[i]
      b.y = (b.y + dt * b.spd * bSpdMult) % 13.5
      dummy.position.set(b.x + sin(time * 2 + i) * 0.22, 0.5 + b.y, b.z + cos(time * 1.7 + i) * 0.22)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(b.sc * (bubbleRainTimer > 0 ? 1.35 : 1.0))
      dummy.updateMatrix()
      bubMesh.setMatrixAt(i, dummy.matrix)
    }
    bubMesh.instanceMatrix.needsUpdate = true

    return { theme: th, feeding: feedTimer > 0 }
  }

  return {
    root,
    consolePos: new T.Vector3(rotX + 0.5, 0.3, rotZ),
    triggerFeed,
    triggerAuroraShow,
    update
  }
}
