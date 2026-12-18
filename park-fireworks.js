import * as T from 'three'
import { group, box, disc, ball, paint } from './art.js'

const { sin, cos, PI, max, min, abs, sqrt, pow, random } = Math
const tau = PI * 2

const SHOW_DURATION = 28.0
const MAX_PARTICLES = 4000
const STYLES = ['chrysanthemum', 'willow', 'heart', 'ring', 'crossette']

// Fairytale Disney color palettes (primary, secondary, accent/glitter)
const PALETTES = [
  [0xff6ba9, 0xffe07d, 0xfff8e0], // Sakura Pink & Champagne Gold
  [0x4ae6ff, 0x9b7cff, 0xe8fbff], // Starlight Cyan & Royal Violet
  [0xffd55a, 0xff9b42, 0xfff6c2], // Imperial Warm Gold Willow
  [0xff5e7a, 0x4ef5c4, 0xfff2a8], // Coral Rose & Mint Spark
  [0xc77dff, 0xff7ad9, 0xfff0ff], // Fairy Lavender & Magenta
  [0x56b8ff, 0xffe566, 0xffffff]  // Cinderella Sky Blue & Gold
]

function makeGlowSpriteTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const c = canvas.getContext('2d')
  c.clearRect(0, 0, 128, 128)
  // Soft outer luminous halo
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 62)
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)')
  g.addColorStop(0.18, 'rgba(255,255,255,0.92)')
  g.addColorStop(0.42, 'rgba(255,255,255,0.42)')
  g.addColorStop(0.75, 'rgba(255,255,255,0.08)')
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)

  // Subtle 4-point star sparkle diffraction cross
  c.save()
  c.translate(64, 64)
  for (let i = 0; i < 2; i++) {
    c.rotate(PI / 2)
    const sg = c.createLinearGradient(-52, 0, 52, 0)
    sg.addColorStop(0, 'rgba(255,255,255,0)')
    sg.addColorStop(0.5, 'rgba(255,255,255,0.45)')
    sg.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = sg
    c.fillRect(-52, -2.5, 104, 5)
  }
  c.restore()

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

function makeConsoleSignTexture() {
  return paint(c => {
    const g = c.createLinearGradient(0, 0, 0, 512)
    g.addColorStop(0, '#1e1b52')
    g.addColorStop(0.55, '#432578')
    g.addColorStop(1, '#7c338a')
    c.fillStyle = g
    c.fillRect(0, 0, 512, 512)

    // Gold royal frame
    c.strokeStyle = '#ffd966'
    c.lineWidth = 22
    c.strokeRect(18, 18, 476, 476)
    c.strokeStyle = 'rgba(255,244,194,0.55)'
    c.lineWidth = 6
    c.strokeRect(36, 36, 440, 440)

    // Twinkling stars in header
    c.fillStyle = '#ffe98c'
    for (const [sx, sy, sr] of [[86, 92, 9], [426, 92, 9], [140, 68, 5], [372, 68, 5], [256, 62, 11]]) {
      c.beginPath(); c.arc(sx, sy, sr, 0, tau); c.fill()
    }

    c.fillStyle = '#ffe878'
    c.font = 'bold 58px "Microsoft YaHei", sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('🎆 城堡烟花秀', 256, 200)
    c.fillStyle = '#ffd4f0'
    c.font = 'bold 36px "Microsoft YaHei", sans-serif'
    c.fillText('按下星光按钮 · 点亮梦境夜空', 256, 316)
    c.fillStyle = '#9be8ff'
    c.font = 'bold 30px "Microsoft YaHei", sans-serif'
    c.fillText('28秒 四乐章迪士尼高空大秀', 256, 396)
  })
}

const FW_VERT = `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aAlpha;
  varying vec3 vColor;
  varying float vAlpha;
  uniform float uPixelRatio;
  void main(){
    vColor = aColor;
    vAlpha = aAlpha;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    float dist = max(1.0, -mvPos.z);
    gl_PointSize = clamp(aSize * uPixelRatio * (340.0 / dist), 1.5, 96.0);
    gl_Position = projectionMatrix * mvPos;
  }
`

const FW_FRAG = `
  uniform sampler2D uTex;
  varying vec3 vColor;
  varying float vAlpha;
  void main(){
    if(vAlpha <= 0.008) discard;
    vec4 tex = texture2D(uTex, gl_PointCoord);
    float a = tex.a * vAlpha;
    if(a <= 0.006) discard;
    // White-hot luminous center transitioning to rich firework tint
    vec3 col = mix(vColor, vec3(1.0, 0.99, 0.96), smoothstep(0.55, 0.98, tex.a) * 0.52);
    gl_FragColor = vec4(col * 1.35, a);
  }
`

/**
 * 迪士尼级糖果城堡高空烟花秀引擎（GPU Points 柔光粒子 + 5 发射位 + 4 乐章自动/手动编排）。
 * @param {THREE.Scene} scene
 * @param {THREE.Group} world
 * @param {{ x?: number, z?: number }} [castleCenter={ x: 0, z: -26 }]
 * @param {(mat: THREE.Material, base?: number, boost?: number) => void} [registerNeon]
 */
export function buildCastleFireworks(scene, world, castleCenter = { x: 0, z: -26 }, registerNeon) {
  const cx = castleCenter?.x ?? 0
  const cz = castleCenter?.z ?? -26
  const root = group(world)
  root.userData.dynamic = true

  const regNeon = (mat, base = 0.6, boost = 1.8) => {
    if (typeof registerNeon === 'function') registerNeon(mat, base, boost)
  }

  // =========================================================================
  // 1. FIVE CASTLE LAUNCH PADS (exact Section 2.6 coordinates)
  // =========================================================================
  const pads = [
    { x: cx + 0.0,   y: 14.5, z: cz - 3.2, minBurst: 42, maxBurst: 58, fanX: 0.0 },   // 0: Central main spire
    { x: cx - 5.8,   y: 12.0, z: cz - 2.6, minBurst: 34, maxBurst: 48, fanX: -2.6 },  // 1: Left inner tower
    { x: cx + 5.8,   y: 12.0, z: cz - 2.6, minBurst: 34, maxBurst: 48, fanX: 2.6 },   // 2: Right inner tower
    { x: cx - 11.5,  y: 6.0,  z: cz - 1.5, minBurst: 28, maxBurst: 40, fanX: -5.4 },  // 3: Left outer wing
    { x: cx + 11.5,  y: 6.0,  z: cz - 1.5, minBurst: 28, maxBurst: 40, fanX: 5.4 }    // 4: Right outer wing
  ]

  const mortarMat = new T.MeshStandardMaterial({ color: 0x4b3f72, roughness: 0.45, metalness: 0.45 })
  const mortarGoldMat = new T.MeshStandardMaterial({ color: 0xffd25a, emissive: 0xff9b26, emissiveIntensity: 0.7, roughness: 0.25 })
  regNeon(mortarGoldMat, 0.55, 2.0)

  for (const pad of pads) {
    const pg = group(root, pad.x, pad.y, pad.z)
    disc(pg, mortarMat, 0, 0.35, 0, 0.34, 0.72)
    const rim = new T.Mesh(new T.TorusGeometry(0.36, 0.07, 8, 16), mortarGoldMat)
    rim.rotation.x = PI / 2
    rim.position.y = 0.7
    pg.add(rim)
  }

  // =========================================================================
  // 2. SOUTH PLAZA FIREWORKS CONSOLE AT (0, 0, -11.5)
  // =========================================================================
  const consolePos = new T.Vector3(cx, 0, cz + 14.5)
  const consoleNode = group(root, consolePos.x, consolePos.y, consolePos.z)
  consoleNode.userData.dynamic = true
  const solidCircles = [[consolePos.x, consolePos.z, 1.0]]

  const royalBlue = new T.MeshStandardMaterial({ color: 0x3b4894, roughness: 0.4 })
  const pearlWhite = new T.MeshStandardMaterial({ color: 0xfff6e8, roughness: 0.5 })
  const roseGold = new T.MeshStandardMaterial({ color: 0xffb86c, roughness: 0.3, metalness: 0.4 })
  const starGlowMat = new T.MeshStandardMaterial({
    color: 0xfff08a, emissive: 0xffb830, emissiveIntensity: 1.0, roughness: 0.18
  })
  regNeon(starGlowMat, 0.8, 2.6)

  // Stepped fairytale marble pedestal
  disc(consoleNode, pearlWhite, 0, 0.14, 0, 1.05, 0.28)
  disc(consoleNode, roseGold, 0, 0.3, 0, 0.86, 0.1)
  disc(consoleNode, royalBlue, 0, 0.82, 0, 0.56, 0.96)
  disc(consoleNode, pearlWhite, 0, 1.32, 0, 0.72, 0.14)

  // Glowing rotating golden star button atop console
  const starButton = group(consoleNode, 0, 1.66, 0)
  const starCore = new T.Mesh(new T.OctahedronGeometry(0.32, 0), starGlowMat)
  starCore.scale.set(1.0, 1.25, 0.45)
  starButton.add(starCore)
  const starHalo = new T.Mesh(new T.TorusGeometry(0.46, 0.055, 8, 24), starGlowMat)
  starButton.add(starHalo)

  // Twin side neon celebration bollards
  const neonPinkMat = new T.MeshStandardMaterial({ color: 0xff80c0, emissive: 0xff4fa8, emissiveIntensity: 0.9 })
  regNeon(neonPinkMat, 0.65, 2.4)
  for (const sx of [-0.95, 0.95]) {
    disc(consoleNode, royalBlue, sx, 0.55, -0.25, 0.12, 1.1)
    const orb = new T.Mesh(new T.SphereGeometry(0.18, 10, 8), neonPinkMat)
    orb.position.set(sx, 1.22, -0.25)
    consoleNode.add(orb)
  }

  // Crisp glowing sign placard facing south toward approaching players (+Z)
  const consoleSign = new T.Mesh(
    new T.BoxGeometry(1.55, 0.95, 0.12),
    new T.MeshStandardMaterial({ map: makeConsoleSignTexture(), roughness: 0.32 })
  )
  consoleSign.position.set(0, 0.92, 0.58)
  consoleSign.rotation.x = -0.22
  consoleNode.add(consoleSign)

  // =========================================================================
  // 3. TWO DYNAMIC CASTLE FACADE ILLUMINATION LIGHTS
  // =========================================================================
  const lightLeft = new T.PointLight(0xffb8d4, 0, 68, 1.45)
  lightLeft.position.set(cx - 7.5, 23, cz + 6.5)
  root.add(lightLeft)

  const lightRight = new T.PointLight(0x7cd8ff, 0, 68, 1.45)
  lightRight.position.set(cx + 7.5, 26, cz + 4.5)
  root.add(lightRight)

  let lightLIntensity = 0
  let lightRIntensity = 0
  const tmpColor = new T.Color()
  const tmpColor2 = new T.Color()

  function flashCastleLights(hexColor, strength = 1.0, sideX = 0) {
    tmpColor.setHex(hexColor)
    if (sideX <= 0) {
      lightLeft.color.lerp(tmpColor, 0.72)
      lightLIntensity = max(lightLIntensity, 34 * strength)
    }
    if (sideX >= 0) {
      lightRight.color.lerp(tmpColor, 0.72)
      lightRIntensity = max(lightRIntensity, 34 * strength)
    }
  }

  // =========================================================================
  // 4. GPU THREE.Points ZERO-GC PARTICLE POOL (4000 PARTICLES)
  // =========================================================================
  const posArr = new Float32Array(MAX_PARTICLES * 3)
  const colArr = new Float32Array(MAX_PARTICLES * 3)
  const sizeArr = new Float32Array(MAX_PARTICLES)
  const alphaArr = new Float32Array(MAX_PARTICLES)

  // Parallel SoA simulation state (zero heap allocation during show!)
  const pActive = new Uint8Array(MAX_PARTICLES)
  const pAge = new Float32Array(MAX_PARTICLES)
  const pLife = new Float32Array(MAX_PARTICLES)
  const pVx = new Float32Array(MAX_PARTICLES)
  const pVy = new Float32Array(MAX_PARTICLES)
  const pVz = new Float32Array(MAX_PARTICLES)
  const pDrag = new Float32Array(MAX_PARTICLES)
  const pGrav = new Float32Array(MAX_PARTICLES)
  const pBaseSize = new Float32Array(MAX_PARTICLES)
  const pR0 = new Float32Array(MAX_PARTICLES)
  const pG0 = new Float32Array(MAX_PARTICLES)
  const pB0 = new Float32Array(MAX_PARTICLES)
  const pR1 = new Float32Array(MAX_PARTICLES)
  const pG1 = new Float32Array(MAX_PARTICLES)
  const pB1 = new Float32Array(MAX_PARTICLES)
  const pTwinkle = new Float32Array(MAX_PARTICLES)
  const pTrailCd = new Float32Array(MAX_PARTICLES)
  const pKind = new Uint8Array(MAX_PARTICLES) // 0=normal, 1=willow streamer, 2=crossette mother

  let cursor = 0

  function allocParticle() {
    for (let tries = 0; tries < 24; tries++) {
      const idx = cursor
      cursor = (cursor + 1) % MAX_PARTICLES
      if (!pActive[idx]) return idx
    }
    const idx = cursor
    cursor = (cursor + 1) % MAX_PARTICLES
    return idx
  }

  function spawnParticle(x, y, z, vx, vy, vz, {
    life = 1.8,
    size = 1.6,
    drag = 0.965,
    grav = 5.2,
    hex0 = 0xffe07d,
    hex1 = null,
    twinkle = 0.25,
    kind = 0
  } = {}) {
    const i = allocParticle()
    pActive[i] = 1
    pAge[i] = 0
    pLife[i] = life
    posArr[i * 3] = x
    posArr[i * 3 + 1] = y
    posArr[i * 3 + 2] = z
    pVx[i] = vx
    pVy[i] = vy
    pVz[i] = vz
    pDrag[i] = drag
    pGrav[i] = grav
    pBaseSize[i] = size
    tmpColor.setHex(hex0)
    pR0[i] = tmpColor.r; pG0[i] = tmpColor.g; pB0[i] = tmpColor.b
    if (hex1 !== null) {
      tmpColor2.setHex(hex1)
      pR1[i] = tmpColor2.r; pG1[i] = tmpColor2.g; pB1[i] = tmpColor2.b
    } else {
      pR1[i] = tmpColor.r; pG1[i] = tmpColor.g; pB1[i] = tmpColor.b
    }
    colArr[i * 3] = pR0[i]
    colArr[i * 3 + 1] = pG0[i]
    colArr[i * 3 + 2] = pB0[i]
    sizeArr[i] = size
    alphaArr[i] = 1.0
    pTwinkle[i] = twinkle
    pTrailCd[i] = 0.04 + random() * 0.04
    pKind[i] = kind
    return i
  }

  const pointsGeo = new T.BufferGeometry()
  pointsGeo.setAttribute('position', new T.BufferAttribute(posArr, 3))
  pointsGeo.setAttribute('aColor', new T.BufferAttribute(colArr, 3))
  pointsGeo.setAttribute('aSize', new T.BufferAttribute(sizeArr, 1))
  pointsGeo.setAttribute('aAlpha', new T.BufferAttribute(alphaArr, 1))

  const pointsMat = new T.ShaderMaterial({
    vertexShader: FW_VERT,
    fragmentShader: FW_FRAG,
    uniforms: {
      uTex: { value: makeGlowSpriteTexture() },
      uPixelRatio: { value: min(2, typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1) }
    },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending
  })
  const pointsMesh = new T.Points(pointsGeo, pointsMat)
  pointsMesh.frustumCulled = false
  pointsMesh.renderOrder = 15
  pointsMesh.userData.dynamic = true
  ;(scene || root).add(pointsMesh)

  // =========================================================================
  // 5. FIVE DISNEY FIREWORK BURST GENERATORS + ASCENDING COMET ROCKETS
  // =========================================================================
  const rockets = []

  function burstShell(x, y, z, style, palette, scale = 1.0, isFinale = false) {
    const [colA, colB, colC] = palette
    flashCastleLights(colA, isFinale ? 1.55 : 1.05, x - cx)

    // Bright initial flash core burst
    for (let i = 0; i < 14; i++) {
      const a = random() * tau
      const e = (random() - 0.5) * PI
      const sp = (2.5 + random() * 4.5) * scale
      spawnParticle(x, y, z, cos(e) * cos(a) * sp, sin(e) * sp, cos(e) * sin(a) * sp, {
        life: 0.45 + random() * 0.25,
        size: 2.8 * scale,
        drag: 0.9,
        grav: 1.5,
        hex0: 0xffffff,
        hex1: colC,
        twinkle: 0.0
      })
    }

    if (style === 'chrysanthemum') {
      // Uniform 3D Fibonacci spherical bloom with dual-color transition + glittering tips
      const count = Math.round(145 * min(1.35, scale))
      const speedBase = 16.5 * scale
      for (let i = 0; i < count; i++) {
        const yUnit = 1 - (i / (count - 1)) * 2
        const rad = sqrt(max(0, 1 - yUnit * yUnit))
        const theta = i * 2.3999632
        const jitter = 0.88 + random() * 0.24
        const sp = speedBase * jitter
        spawnParticle(x, y, z, cos(theta) * rad * sp, yUnit * sp, sin(theta) * rad * sp, {
          life: 1.75 + random() * 0.55,
          size: (1.85 + random() * 0.7) * scale,
          drag: 0.955,
          grav: 4.4,
          hex0: i % 3 === 0 ? colB : colA,
          hex1: i % 2 === 0 ? colC : colB,
          twinkle: 0.55,
          kind: i % 4 === 0 ? 1 : 0
        })
      }
      // Inner secondary peony core sphere
      const innerCount = 46
      for (let i = 0; i < innerCount; i++) {
        const yUnit = 1 - (i / (innerCount - 1)) * 2
        const rad = sqrt(max(0, 1 - yUnit * yUnit))
        const theta = i * 2.3999632 + 0.5
        const sp = speedBase * 0.48 * (0.9 + random() * 0.2)
        spawnParticle(x, y, z, cos(theta) * rad * sp, yUnit * sp, sin(theta) * rad * sp, {
          life: 1.35 + random() * 0.4,
          size: 1.55 * scale,
          drag: 0.948,
          grav: 3.6,
          hex0: colC,
          hex1: colB,
          twinkle: 0.7
        })
      }
    } else if (style === 'willow') {
      // Grand cascading golden willow waterfall draping down toward castle spires
      const count = Math.round(155 * min(1.35, scale))
      const speedBase = 15.2 * scale
      for (let i = 0; i < count; i++) {
        const yUnit = 1 - (i / (count - 1)) * 2
        const rad = sqrt(max(0, 1 - yUnit * yUnit))
        const theta = i * 2.3999632
        const sp = speedBase * (0.78 + random() * 0.36)
        spawnParticle(x, y, z, cos(theta) * rad * sp, yUnit * sp + 2.2, sin(theta) * rad * sp, {
          life: 2.75 + random() * 0.85,
          size: (2.05 + random() * 0.65) * scale,
          drag: 0.962,
          grav: 6.4,
          hex0: 0xffe99a,
          hex1: i % 3 === 0 ? 0xffa64d : 0xffd268,
          twinkle: 0.42,
          kind: 1 // spawns cascading trailing golden ember sparks!
        })
      }
    } else if (style === 'heart') {
      // Romantic 3D Heart parametric bloom facing South Plaza (+Z)
      const count = 136
      const heartScale = 0.92 * scale
      for (let i = 0; i < count; i++) {
        const t = (i / count) * tau
        const hx = 16 * pow(sin(t), 3)
        const hy = 13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)
        const depthJit = (random() - 0.5) * 3.2
        spawnParticle(x, y, z, hx * heartScale, hy * heartScale + 1.5, depthJit * scale, {
          life: 2.15 + random() * 0.55,
          size: (2.15 + random() * 0.55) * scale,
          drag: 0.946,
          grav: 2.4,
          hex0: 0xff6da8,
          hex1: i % 3 === 0 ? 0xffe484 : 0xffa8d4,
          twinkle: 0.65,
          kind: i % 5 === 0 ? 1 : 0
        })
      }
      // Inner delicate champagne-gold heart outline
      for (let i = 0; i < 56; i++) {
        const t = (i / 56) * tau
        const hx = 16 * pow(sin(t), 3) * 0.58 * heartScale
        const hy = (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) * 0.58 * heartScale
        spawnParticle(x, y, z, hx, hy + 1.5, (random() - 0.5) * 1.4, {
          life: 1.8 + random() * 0.45,
          size: 1.6 * scale,
          drag: 0.942,
          grav: 2.1,
          hex0: 0xfff3b2,
          hex1: 0xff82bc,
          twinkle: 0.8
        })
      }
    } else if (style === 'ring') {
      // Twin-ring Saturn / Star-Ring halo + sparkling central starburst
      const tiltA = 0.42
      const tiltB = -0.52
      const outerN = 86
      const outerSp = 17.5 * scale
      for (let i = 0; i < outerN; i++) {
        const a = (i / outerN) * tau
        const lx = cos(a) * outerSp
        const ly = sin(a) * outerSp * sin(tiltA)
        const lz = sin(a) * outerSp * cos(tiltA)
        spawnParticle(x, y, z, lx, ly, lz, {
          life: 2.0 + random() * 0.45,
          size: 2.1 * scale,
          drag: 0.952,
          grav: 3.1,
          hex0: colA,
          hex1: colC,
          twinkle: 0.6,
          kind: i % 4 === 0 ? 1 : 0
        })
      }
      const innerN = 58
      const innerSp = 11.2 * scale
      for (let i = 0; i < innerN; i++) {
        const a = (i / innerN) * tau
        const lx = cos(a) * innerSp
        const ly = sin(a) * innerSp * sin(tiltB)
        const lz = sin(a) * innerSp * cos(tiltB)
        spawnParticle(x, y, z, lx, ly, lz, {
          life: 1.8 + random() * 0.4,
          size: 1.85 * scale,
          drag: 0.95,
          grav: 3.1,
          hex0: colB,
          hex1: 0xffffff,
          twinkle: 0.72
        })
      }
      // Starburst center diamond
      for (let i = 0; i < 36; i++) {
        const a = random() * tau
        const e = (random() - 0.5) * PI
        const sp = (4.5 + random() * 5.0) * scale
        spawnParticle(x, y, z, cos(e) * cos(a) * sp, sin(e) * sp, cos(e) * sin(a) * sp, {
          life: 1.4 + random() * 0.4,
          size: 2.0 * scale,
          drag: 0.94,
          grav: 2.8,
          hex0: 0xfff8cf,
          hex1: colA,
          twinkle: 0.85
        })
      }
    } else {
      // 'crossette': 16 high-speed comet stars that split mid-air after 0.52s into secondary multicolor bursts!
      const motherCount = 16
      const speedBase = 17.0 * scale
      for (let i = 0; i < motherCount; i++) {
        const yUnit = 1 - (i / (motherCount - 1)) * 2
        const rad = sqrt(max(0, 1 - yUnit * yUnit))
        const theta = i * 2.3999632
        const sp = speedBase * (0.9 + random() * 0.2)
        spawnParticle(x, y, z, cos(theta) * rad * sp, yUnit * sp + 1.8, sin(theta) * rad * sp, {
          life: 0.54 + random() * 0.14,
          size: 2.75 * scale,
          drag: 0.972,
          grav: 4.0,
          hex0: i % 2 === 0 ? colA : colB,
          hex1: colC,
          twinkle: 0.2,
          kind: 2 // triggers secondary 6-way crossette split when life ends!
        })
      }
    }
  }

  function splitCrossette(x, y, z, r, g, b) {
    tmpColor.setRGB(r, g, b)
    const baseHex = tmpColor.getHex()
    const dirs = [
      [1, 0, 0], [-1, 0, 0],
      [0, 1, 0], [0, -1, 0],
      [0, 0, 1], [0, 0, -1]
    ]
    const rotA = random() * tau
    const ca = cos(rotA), sa = sin(rotA)
    for (const [dx, dy, dz] of dirs) {
      const rx = dx * ca - dz * sa
      const rz = dx * sa + dz * ca
      const sp = 7.8 + random() * 2.4
      spawnParticle(x, y, z, rx * sp, dy * sp + 1.2, rz * sp, {
        life: 1.05 + random() * 0.35,
        size: 1.95,
        drag: 0.945,
        grav: 4.5,
        hex0: baseHex,
        hex1: 0xfff8dc,
        twinkle: 0.85,
        kind: 0
      })
    }
  }

  let pendingLaunches = 0

  function launchShell(padIndex, style, opts = {}) {
    const idx = padIndex !== undefined
      ? ((padIndex % pads.length) + pads.length) % pads.length
      : Math.floor(random() * pads.length)
    const pad = pads[idx]
    const chosenStyle = style && STYLES.includes(style)
      ? style
      : STYLES[Math.floor(random() * STYLES.length)]
    const palette = opts.palette || PALETTES[Math.floor(random() * PALETTES.length)]
    const targetY = opts.targetY ?? (pad.minBurst + random() * (pad.maxBurst - pad.minBurst))
    const flightTime = opts.flightTime ?? (1.05 + (targetY - pad.y) / 36)
    const grav = 11.5
    const vy0 = (targetY - pad.y + 0.5 * grav * flightTime * flightTime) / flightTime
    const vx0 = (pad.fanX + (random() - 0.5) * 3.8) / flightTime
    const vz0 = ((random() - 0.5) * 3.2 - 1.2) / flightTime

    rockets.push({
      x: pad.x,
      y: pad.y + 0.75,
      z: pad.z,
      vx: vx0,
      vy: vy0,
      vz: vz0,
      grav,
      age: 0,
      fuse: flightTime,
      style: chosenStyle,
      palette,
      scale: opts.scale ?? (idx === 0 ? 1.18 : 1.0),
      isFinale: !!opts.isFinale,
      trailCd: 0
    })
    pendingLaunches++
  }

  // =========================================================================
  // 6. 28-SECOND 4-ACT DISNEY CHOREOGRAPHED SCRIPT
  // =========================================================================
  // [timeSec, padIndex, style, paletteIdx, scale, isFinale]
  const SHOW_CUE_SHEET = [
    // --- ACT 1 (0~7s): Overture — Symmetric fan golden willows & pastel chrysanthemums ---
    [0.0,  0, 'willow',        2, 1.15, false],
    [0.8,  3, 'chrysanthemum', 0, 0.95, false],
    [0.8,  4, 'chrysanthemum', 0, 0.95, false],
    [2.1,  1, 'chrysanthemum', 1, 1.05, false],
    [2.1,  2, 'chrysanthemum', 1, 1.05, false],
    [3.5,  0, 'willow',        2, 1.22, false],
    [4.6,  3, 'ring',          5, 0.95, false],
    [4.8,  4, 'ring',          5, 0.95, false],
    [5.9,  1, 'willow',        2, 1.08, false],
    [5.9,  2, 'willow',        2, 1.08, false],

    // --- ACT 2 (7~15s): Fairytale Theme — Giant central Hearts & twin Star Rings ---
    [7.2,  0, 'heart',         0, 1.28, false],
    [8.2,  1, 'ring',          1, 1.05, false],
    [8.2,  2, 'ring',          4, 1.05, false],
    [9.6,  3, 'chrysanthemum', 4, 0.95, false],
    [9.9,  4, 'chrysanthemum', 0, 0.95, false],
    [11.0, 0, 'heart',         0, 1.32, false],
    [11.4, 1, 'chrysanthemum', 5, 1.05, false],
    [11.4, 2, 'chrysanthemum', 5, 1.05, false],
    [12.8, 3, 'willow',        2, 1.0,  false],
    [12.8, 4, 'willow',        2, 1.0,  false],
    [13.9, 0, 'ring',          1, 1.25, false],

    // --- ACT 3 (15~22s): Dream Climax — Crossette splits & 5-pad sweeping salvos ---
    [15.2, 1, 'crossette',     3, 1.08, false],
    [15.5, 2, 'crossette',     1, 1.08, false],
    [16.6, 3, 'chrysanthemum', 0, 0.98, false],
    [16.85,1, 'chrysanthemum', 5, 1.05, false],
    [17.1, 0, 'crossette',     4, 1.22, false],
    [17.35,2, 'chrysanthemum', 3, 1.05, false],
    [17.6, 4, 'chrysanthemum', 2, 0.98, false],
    [18.8, 0, 'heart',         0, 1.28, false],
    [19.2, 3, 'crossette',     5, 1.0,  false],
    [19.2, 4, 'crossette',     0, 1.0,  false],
    [20.4, 1, 'ring',          4, 1.12, false],
    [20.4, 2, 'ring',          3, 1.12, false],
    [21.2, 0, 'chrysanthemum', 1, 1.25, false],

    // --- ACT 4 (22~28s): DISNEY GRAND FINALE — 5-Pad Volley + Giant Golden Willow Canopy! ---
    [22.1, 3, 'chrysanthemum', 0, 1.05, true],
    [22.1, 4, 'chrysanthemum', 5, 1.05, true],
    [22.5, 1, 'crossette',     4, 1.12, true],
    [22.5, 2, 'crossette',     3, 1.12, true],
    [22.9, 0, 'heart',         0, 1.35, true],
    [23.5, 3, 'willow',        2, 1.15, true],
    [23.5, 4, 'willow',        2, 1.15, true],
    [23.9, 1, 'chrysanthemum', 1, 1.15, true],
    [23.9, 2, 'chrysanthemum', 0, 1.15, true],
    [24.3, 0, 'willow',        2, 1.38, true],
    [24.8, 3, 'crossette',     2, 1.1,  true],
    [24.8, 1, 'willow',        2, 1.22, true],
    [24.8, 2, 'willow',        2, 1.22, true],
    [24.8, 4, 'crossette',     2, 1.1,  true],
    [25.5, 0, 'willow',        2, 1.45, true],
    [25.7, 1, 'heart',         0, 1.18, true],
    [25.7, 2, 'heart',         0, 1.18, true],
    [26.1, 3, 'willow',        2, 1.25, true],
    [26.1, 4, 'willow',        2, 1.25, true],
    [26.3, 0, 'chrysanthemum', 2, 1.42, true]
  ]

  let showRunning = false
  let showElapsed = 0
  let nextCueIdx = 0
  let justStartedFlag = false
  let nightAutoTimer = 26.0
  let wasNight = false

  function startShow(opts = {}) {
    if (showRunning) {
      // Bonus celebratory shell if manually nudged mid-show, while honoring running state
      if (!opts?.auto) {
        launchShell(0, 'heart', { scale: 1.25 })
      }
      return false
    }
    showRunning = true
    showElapsed = 0
    nextCueIdx = 0
    justStartedFlag = true
    nightAutoTimer = 75.0
    return true
  }

  function isRunning() {
    return showRunning
  }

  function getShowProgress() {
    return showRunning ? min(1, showElapsed / SHOW_DURATION) : 0
  }

  // =========================================================================
  // 7. PER-FRAME UPDATE LOOP
  // =========================================================================
  function update(dt, time, { isNight = false, playerPos = null } = {}) {
    const safeDt = min(dt || 0.016, 0.05)
    let launchedCount = pendingLaunches
    pendingLaunches = 0
    let burstCount = 0
    let bigFinaleBurst = false
    let showJustStarted = justStartedFlag
    justStartedFlag = false
    let showJustFinished = false

    // Animate console star button
    starButton.rotation.y = time * (showRunning ? 4.2 : 1.5)
    starButton.position.y = 1.66 + sin(time * (showRunning ? 5.5 : 2.4)) * 0.08
    starHalo.rotation.x = sin(time * 1.8) * 0.35

    // Night-mode automatic Disneyland periodic show (~every 75s)
    if (isNight) {
      if (!wasNight && !showRunning) {
        nightAutoTimer = min(nightAutoTimer, 22.0)
      }
      if (!showRunning) {
        nightAutoTimer -= safeDt
        if (nightAutoTimer <= 0) {
          if (startShow({ auto: true })) {
            showJustStarted = true
            justStartedFlag = false
          }
          nightAutoTimer = 75.0
        }
      }
    }
    wasNight = !!isNight

    // Advance 28s 4-Act show timeline & fire scheduled cues
    if (showRunning) {
      showElapsed += safeDt
      while (nextCueIdx < SHOW_CUE_SHEET.length && SHOW_CUE_SHEET[nextCueIdx][0] <= showElapsed) {
        const [, padIdx, style, palIdx, sc, isFin] = SHOW_CUE_SHEET[nextCueIdx]
        launchShell(padIdx, style, {
          palette: PALETTES[palIdx % PALETTES.length],
          scale: sc,
          isFinale: isFin
        })
        launchedCount += pendingLaunches
        pendingLaunches = 0
        nextCueIdx++
      }
      if (showElapsed >= SHOW_DURATION) {
        showRunning = false
        showElapsed = 0
        nextCueIdx = 0
        showJustFinished = true
      }
    }

    // Update ascending comet rockets
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i]
      r.age += safeDt
      r.vy -= r.grav * safeDt
      r.x += r.vx * safeDt
      r.y += r.vy * safeDt
      r.z += r.vz * safeDt

      // Sparkling golden comet head + trailing embers
      r.trailCd -= safeDt
      if (r.trailCd <= 0) {
        r.trailCd = 0.024
        spawnParticle(r.x, r.y, r.z,
          (random() - 0.5) * 1.4 - r.vx * 0.1,
          -1.8 - random() * 1.5,
          (random() - 0.5) * 1.4 - r.vz * 0.1, {
            life: 0.42 + random() * 0.25,
            size: 1.55,
            drag: 0.92,
            grav: 3.5,
            hex0: 0xfff5c0,
            hex1: 0xffa63d,
            twinkle: 0.35
          }
        )
      }

      if (r.age >= r.fuse) {
        burstShell(r.x, r.y, r.z, r.style, r.palette, r.scale, r.isFinale)
        burstCount++
        if (r.isFinale) bigFinaleBurst = true
        rockets.splice(i, 1)
      }
    }

    // Integrate GPU particle pool
    let dirty = false
    for (let i = 0; i < MAX_PARTICLES; i++) {
      if (!pActive[i]) continue
      dirty = true
      pAge[i] += safeDt
      const life = pLife[i]
      if (pAge[i] >= life) {
        if (pKind[i] === 2) {
          // Crossette secondary high-altitude split!
          splitCrossette(
            posArr[i * 3], posArr[i * 3 + 1], posArr[i * 3 + 2],
            pR0[i], pG0[i], pB0[i]
          )
        }
        pActive[i] = 0
        alphaArr[i] = 0
        sizeArr[i] = 0
        continue
      }

      const f = pAge[i] / life
      const damp = pow(pDrag[i], safeDt * 60)
      pVx[i] *= damp
      pVy[i] = pVy[i] * damp - pGrav[i] * safeDt
      pVz[i] *= damp

      const px = posArr[i * 3] + pVx[i] * safeDt
      const py = posArr[i * 3 + 1] + pVy[i] * safeDt
      const pz = posArr[i * 3 + 2] + pVz[i] * safeDt
      posArr[i * 3] = px
      posArr[i * 3 + 1] = py
      posArr[i * 3 + 2] = pz

      // Smooth color transition from initial hue to sparkling tip hue
      colArr[i * 3] = pR0[i] + (pR1[i] - pR0[i]) * f
      colArr[i * 3 + 1] = pG0[i] + (pG1[i] - pG0[i]) * f
      colArr[i * 3 + 2] = pB0[i] + (pB1[i] - pB0[i]) * f

      // Twinkle & graceful fade-out
      const fade = f < 0.12 ? f / 0.12 : pow(max(0, 1 - (f - 0.12) / 0.88), 1.45)
      const strobe = pTwinkle[i] > 0 && f > 0.45
        ? (1 - pTwinkle[i] * 0.65) + pTwinkle[i] * 0.65 * (0.5 + 0.5 * sin(time * 28 + i * 1.9))
        : 1.0
      alphaArr[i] = fade * strobe
      sizeArr[i] = pBaseSize[i] * (0.55 + 0.65 * (1 - f * 0.55))

      // Willow / comet streamers drop soft glowing trail sparks
      if (pKind[i] === 1 && f < 0.78) {
        pTrailCd[i] -= safeDt
        if (pTrailCd[i] <= 0) {
          pTrailCd[i] = 0.085 + random() * 0.05
          spawnParticle(px, py, pz, pVx[i] * 0.15, pVy[i] * 0.15 - 0.6, pVz[i] * 0.15, {
            life: 0.48 + random() * 0.25,
            size: pBaseSize[i] * 0.48,
            drag: 0.93,
            grav: 2.2,
            hex0: 0xffe49e,
            hex1: 0xff9e44,
            twinkle: 0.4,
            kind: 0
          })
        }
      }
    }

    if (dirty || burstCount > 0 || launchedCount > 0) {
      pointsGeo.attributes.position.needsUpdate = true
      pointsGeo.attributes.aColor.needsUpdate = true
      pointsGeo.attributes.aSize.needsUpdate = true
      pointsGeo.attributes.aAlpha.needsUpdate = true
    }

    // Smooth decay of dynamic castle facade flash lights
    const decay = Math.exp(-safeDt * 2.8)
    lightLIntensity *= decay
    lightRIntensity *= decay
    if (lightLIntensity < 0.05) lightLIntensity = 0
    if (lightRIntensity < 0.05) lightRIntensity = 0
    lightLeft.intensity = lightLIntensity
    lightRight.intensity = lightRIntensity

    return {
      running: showRunning,
      launchedCount,
      burstCount,
      bigFinaleBurst,
      showJustStarted,
      showJustFinished
    }
  }

  return {
    root,
    consolePos,
    consoleNode,
    solidCircles,
    startShow,
    launchShell,
    isRunning,
    getShowProgress,
    update
  }
}
