import * as T from 'three'
import { group, box, disc, ball, paint } from './art.js'
import { createInstancedBatch } from './world-stream.js'

const { sin, cos, PI, hypot, atan2, max, min, abs, sqrt } = Math
const tau = PI * 2
const DEG = PI / 180

// Beach sector bounds (south-facing bay: theta in [38 deg, 142 deg])
const BEACH_THETA_MIN = 38 * DEG
const BEACH_THETA_MAX = 142 * DEG
const BOARDWALK_THETA_MIN = 42 * DEG
const BOARDWALK_THETA_MAX = 138 * DEG
const BEACH_R_IN = 76.5
const BEACH_R_FLAT_END = 102.0
const BEACH_R_OUT = 114.5
const BOARDWALK_R = 77.5
const BOARDWALK_HALF_W = 1.8

// Pier geometry constants
const YACHT_PIER = {
  x0: 47.0, z0: 90.0,
  x1: 56.0, z1: 108.0,
  halfW: 2.1,
  deckY: 0.55,
  rampLen: 3.4
}
const PARASAIL_PIER = {
  x0: -47.0, z0: 90.0,
  x1: -56.0, z1: 108.0,
  halfW: 2.1,
  deckY: 0.55,
  rampLen: 3.4
}

function initPierMetrics(p) {
  const dx = p.x1 - p.x0
  const dz = p.z1 - p.z0
  p.len = hypot(dx, dz)
  p.ux = dx / p.len
  p.uz = dz / p.len
  p.rx = -p.uz
  p.rz = p.ux
  p.cx = (p.x0 + p.x1) * 0.5
  p.cz = (p.z0 + p.z1) * 0.5
  p.rotY = atan2(dx, dz)
}
initPierMetrics(YACHT_PIER)
initPierMetrics(PARASAIL_PIER)

function sandSurfaceY(r) {
  if (r <= BEACH_R_FLAT_END) return 0.06
  const t = min(1, max(0, (r - BEACH_R_FLAT_END) / (BEACH_R_OUT - BEACH_R_FLAT_END)))
  const curve = 0.42 * t + 0.58 * t * t
  return 0.06 + (-1.35 - 0.06) * curve
}

function queryPierHeight(p, x, z, padW = 0.12) {
  const dx = x - p.x0
  const dz = z - p.z0
  const along = dx * p.ux + dz * p.uz
  const across = dx * p.rx + dz * p.rz
  if (along < -0.45 || along > p.len + 0.35 || abs(across) > p.halfW + padW) return null
  if (along <= 0) return 0.08
  if (along < p.rampLen) {
    const t = along / p.rampLen
    return 0.08 + (p.deckY - 0.08) * (t * t * (3 - 2 * t))
  }
  return p.deckY
}

function makeSandTexture() {
  const tex = paint(c => {
    const grad = c.createLinearGradient(0, 0, 0, 512)
    grad.addColorStop(0, '#fae09e')
    grad.addColorStop(0.55, '#f6d58b')
    grad.addColorStop(1, '#e8be74')
    c.fillStyle = grad
    c.fillRect(0, 0, 512, 512)

    // Soft wind-sculpted golden sand ripples
    c.strokeStyle = 'rgba(255, 245, 210, 0.28)'
    c.lineWidth = 4
    for (let y = 16; y < 512; y += 26) {
      c.beginPath()
      for (let x = 0; x <= 512; x += 32) {
        const wy = y + sin((x / 512) * tau * 2 + y * 0.05) * 4
        if (x === 0) c.moveTo(x, wy)
        else c.lineTo(x, wy)
      }
      c.stroke()
    }

    // Fine warm sand grains & glistening sunlight flecks
    for (let i = 0; i < 3600; i++) {
      const x = (i * 197.31 + (i % 19) * 13.7) % 512
      const y = (i * 311.73 + (i % 23) * 17.3) % 512
      const r = 0.8 + (i % 3) * 0.65
      if (i % 17 === 0) {
        c.fillStyle = 'rgba(255, 253, 236, 0.72)'
      } else if (i % 5 === 0) {
        c.fillStyle = 'rgba(216, 166, 98, 0.32)'
      } else {
        c.fillStyle = 'rgba(255, 234, 174, 0.38)'
      }
      c.fillRect(x, y, r, r)
    }

    // Tiny crushed pastel shell specks
    const shellCols = ['#fff0e6', '#ffd2dc', '#ffe9c6', '#d8f6ff']
    for (let i = 0; i < 95; i++) {
      const x = (i * 419.17) % 512
      const y = (i * 257.89) % 512
      c.fillStyle = shellCols[i % shellCols.length]
      c.globalAlpha = 0.45
      c.beginPath()
      c.arc(x, y, 1.5 + (i % 2), 0, tau)
      c.fill()
    }
    c.globalAlpha = 1
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(14, 7)
  return tex
}

function makeBeachSignTex(title, subtitle, bgTop, bgBot, borderCol) {
  return paint(c => {
    const g = c.createLinearGradient(0, 0, 0, 512)
    g.addColorStop(0, bgTop)
    g.addColorStop(1, bgBot)
    c.fillStyle = g
    c.fillRect(0, 0, 512, 512)
    c.strokeStyle = borderCol
    c.lineWidth = 24
    c.strokeRect(20, 20, 472, 472)
    c.fillStyle = 'rgba(255,255,255,0.16)'
    c.fillRect(36, 36, 440, 190)
    c.fillStyle = '#fff9d4'
    c.font = 'bold 58px "Microsoft YaHei", sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(title, 256, 190)
    c.fillStyle = '#ffffff'
    c.font = 'bold 34px "Microsoft YaHei", sans-serif'
    c.fillText(subtitle, 256, 330)
  })
}

function makeSurfboardTex(style) {
  return paint(c => {
    if (style === 0) {
      c.fillStyle = '#ff6b8b'
      c.fillRect(0, 0, 512, 512)
      c.fillStyle = '#fff7e0'
      c.fillRect(216, 0, 80, 512)
      c.fillStyle = '#ffd159'
      c.fillRect(242, 0, 28, 512)
    } else if (style === 1) {
      const g = c.createLinearGradient(0, 0, 0, 512)
      g.addColorStop(0, '#32e0cf')
      g.addColorStop(0.5, '#3aa8ff')
      g.addColorStop(1, '#1d54b8')
      c.fillStyle = g
      c.fillRect(0, 0, 512, 512)
      c.strokeStyle = '#ffffff'
      c.lineWidth = 22
      for (let y = 90; y < 440; y += 90) {
        c.beginPath()
        for (let x = 0; x <= 512; x += 32) {
          const wy = y + sin(x * 0.03) * 26
          if (x === 0) c.moveTo(x, wy); else c.lineTo(x, wy)
        }
        c.stroke()
      }
    } else if (style === 2) {
      const g = c.createLinearGradient(0, 0, 0, 512)
      g.addColorStop(0, '#ffe36e')
      g.addColorStop(0.5, '#ff9854')
      g.addColorStop(1, '#ff5b7f')
      c.fillStyle = g
      c.fillRect(0, 0, 512, 512)
      c.fillStyle = '#fff8d4'
      c.beginPath()
      c.arc(256, 220, 96, 0, tau)
      c.fill()
    } else {
      c.fillStyle = '#7de6b8'
      c.fillRect(0, 0, 512, 512)
      c.fillStyle = '#ff7da8'
      for (let i = 0; i < 6; i++) {
        const y = 75 + i * 74
        c.beginPath()
        c.arc(256 + (i % 2 ? 55 : -55), y, 36, 0, tau)
        c.fill()
        c.fillStyle = '#fff394'
        c.beginPath()
        c.arc(256 + (i % 2 ? 55 : -55), y, 14, 0, tau)
        c.fill()
        c.fillStyle = '#ff7da8'
      }
    }
  })
}

function makeUmbrellaStripeTex(colA, colB) {
  return paint(c => {
    const slices = 12
    const w = 512 / slices
    for (let i = 0; i < slices; i++) {
      c.fillStyle = i % 2 === 0 ? colA : colB
      c.fillRect(i * w, 0, w + 1, 512)
    }
    c.fillStyle = 'rgba(255,255,255,0.22)'
    c.fillRect(0, 448, 512, 64)
  })
}

const SHORE_FOAM_VERT = `
  varying vec2 vUv;
  varying vec3 vWorld;
  void main(){
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const SHORE_FOAM_FRAG = `
  varying vec2 vUv;
  varying vec3 vWorld;
  uniform float uTime;
  uniform float uNight;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  void main(){
    // vUv.x along arc (0..1), vUv.y radial (0 = inner wet sand, 1 = outer turquoise sea)
    float arcFade = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
    float n1 = noise(vec2(vUv.x * 26.0, vUv.y * 6.0 - uTime * 0.55));
    float n2 = noise(vec2(vUv.x * 54.0 + 3.1, vUv.y * 12.0 - uTime * 0.92));

    // Two gentle overlapping swash wave cycles washing onto golden sand
    float wavePhaseA = fract(uTime * 0.24 + sin(vUv.x * 12.566) * 0.08);
    float wavePosA = 0.78 - sin(wavePhaseA * 3.14159) * 0.56;
    float crestA = exp(-pow((vUv.y - wavePosA) * 9.5, 2.0)) * (0.55 + 0.45 * n2);

    float wavePhaseB = fract(uTime * 0.24 + 0.5 + cos(vUv.x * 9.42) * 0.07);
    float wavePosB = 0.86 - sin(wavePhaseB * 3.14159) * 0.48;
    float crestB = exp(-pow((vUv.y - wavePosB) * 11.0, 2.0)) * (0.5 + 0.5 * n1);

    // Subtle lacy foam behind wave edge
    float lace = smoothstep(0.42, 0.82, n1 * 0.55 + n2 * 0.45) * smoothstep(0.08, 0.35, vUv.y) * smoothstep(0.96, 0.55, vUv.y) * 0.42;
    float foamAmt = clamp(crestA * 0.92 + crestB * 0.72 + lace, 0.0, 1.0);

    vec3 shallowTint = mix(vec3(0.24, 0.88, 0.86), vec3(0.11, 0.36, 0.54), uNight);
    vec3 foamCol = mix(vec3(0.96, 0.99, 1.0), vec3(0.68, 0.86, 1.0), uNight * 0.75);
    vec3 col = mix(shallowTint, foamCol, smoothstep(0.16, 0.62, foamAmt));

    float shallowAlpha = smoothstep(0.05, 0.32, vUv.y) * smoothstep(1.0, 0.72, vUv.y) * 0.46;
    float alpha = clamp(shallowAlpha + foamAmt * 0.78, 0.0, 0.92) * arcFade;
    if (alpha < 0.015) discard;
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`

/**
 * 构建黄金沙滩、沙滩游乐设施、水上游艇码头与航线、水上滑翔伞浮台与高空航线。
 * @param {THREE.Group} world - 园区世界根节点
 * @param {(mat: THREE.Material, base?: number, boost?: number) => void} registerNeon
 */
export function buildBeachAndWaterSports(world, registerNeon) {
  const root = group(world)
  const solidCircles = []
  const platforms = []
  const regNeon = (mat, base = 0.6, boost = 1.6) => {
    if (typeof registerNeon === 'function') registerNeon(mat, base, boost)
  }

  // Shared static materials (merged cleanly by mergeStaticParkMeshes)
  const woodWarmMat = new T.MeshStandardMaterial({ color: 0xc9834b, roughness: 0.78 })
  const woodDarkMat = new T.MeshStandardMaterial({ color: 0x8b522c, roughness: 0.84 })
  const woodLightMat = new T.MeshStandardMaterial({ color: 0xe6b57c, roughness: 0.74 })
  const creamMat = new T.MeshStandardMaterial({ color: 0xfff4da, roughness: 0.62 })
  const ropeMat = new T.MeshStandardMaterial({ color: 0xd9b37c, roughness: 0.9 })
  const coralMat = new T.MeshStandardMaterial({ color: 0xff7c8a, roughness: 0.55 })
  const aquaMat = new T.MeshStandardMaterial({ color: 0x35d4cc, roughness: 0.48 })
  const goldSandMat = new T.MeshStandardMaterial({ color: 0xf0c97a, roughness: 0.88 })
  const thatchMat = new T.MeshStandardMaterial({ color: 0xd9a756, roughness: 0.92 })

  // =========================================================================
  // 1. GOLDEN SUNLIT BEACH TERRAIN + DYNAMIC SHORE FOAM WAVE RIBBON
  // =========================================================================
  {
    const segTheta = 76
    const segR = 24
    const positions = []
    const uvs = []
    const indices = []

    for (let ir = 0; ir <= segR; ir++) {
      const vr = ir / segR
      const r = BEACH_R_IN + (BEACH_R_OUT - BEACH_R_IN) * vr
      const baseY = sandSurfaceY(r)
      for (let it = 0; it <= segTheta; it++) {
        const vt = it / segTheta
        const th = BEACH_THETA_MIN + (BEACH_THETA_MAX - BEACH_THETA_MIN) * vt
        const x = cos(th) * r
        const z = sin(th) * r
        // Gentle blend at angular ends & inner lawn rim so there is zero cliff seam
        const angEdge = min(vt, 1 - vt)
        const angBlend = angEdge < 0.04 ? angEdge / 0.04 : 1
        const innerBlend = r < 77.6 ? (r - BEACH_R_IN) / 1.1 : 1
        const duneRipple = r < 101 ? sin(th * 16 + r * 0.35) * 0.015 : 0
        let y = baseY + duneRipple
        if (r < BEACH_R_FLAT_END) {
          y = T.MathUtils.lerp(-0.02, y, angBlend * innerBlend)
        } else {
          y = T.MathUtils.lerp(min(baseY, -0.02), baseY, angBlend)
        }
        positions.push(x, y, z)
        uvs.push(vt * 2.0, vr)
      }
    }

    const row = segTheta + 1
    for (let ir = 0; ir < segR; ir++) {
      for (let it = 0; it < segTheta; it++) {
        const a = ir * row + it
        const b = a + 1
        const c = a + row
        const d = c + 1
        indices.push(a, b, c, b, d, c)
      }
    }

    const beachGeo = new T.BufferGeometry()
    beachGeo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    beachGeo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
    beachGeo.setIndex(indices)
    beachGeo.computeVertexNormals()
    const beachMat = new T.MeshStandardMaterial({
      map: makeSandTexture(),
      roughness: 0.88,
      metalness: 0.02
    })
    const beachMesh = new T.Mesh(beachGeo, beachMat)
    beachMesh.receiveShadow = true
    root.add(beachMesh)
  }

  // Animated GLSL breaking shoreline white-foam wave band
  const shoreUniforms = {
    uTime: { value: 0 },
    uNight: { value: 0 }
  }
  {
    const segTheta = 72
    const segR = 12
    const rStart = 107.8
    const rEnd = 121.0
    const pos = []
    const uvs = []
    const idx = []
    for (let ir = 0; ir <= segR; ir++) {
      const vr = ir / segR
      const r = rStart + (rEnd - rStart) * vr
      const sy = sandSurfaceY(min(r, BEACH_R_OUT))
      const y = max(-1.20, sy + 0.045)
      for (let it = 0; it <= segTheta; it++) {
        const vt = it / segTheta
        const th = BEACH_THETA_MIN + (BEACH_THETA_MAX - BEACH_THETA_MIN) * vt
        pos.push(cos(th) * r, y, sin(th) * r)
        uvs.push(vt, vr)
      }
    }
    const row = segTheta + 1
    for (let ir = 0; ir < segR; ir++) {
      for (let it = 0; it < segTheta; it++) {
        const a = ir * row + it
        const b = a + 1
        const c = a + row
        const d = c + 1
        idx.push(a, b, c, b, d, c)
      }
    }
    const foamGeo = new T.BufferGeometry()
    foamGeo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    foamGeo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
    foamGeo.setIndex(idx)
    const foamMat = new T.ShaderMaterial({
      vertexShader: SHORE_FOAM_VERT,
      fragmentShader: SHORE_FOAM_FRAG,
      uniforms: shoreUniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide
    })
    const foamMesh = new T.Mesh(foamGeo, foamMat)
    foamMesh.renderOrder = 3
    foamMesh.userData.dynamic = true
    root.add(foamMesh)
  }

  // =========================================================================
  // 2. CURVED WARM-WOOD SEASIDE BOARDWALK (R=77.5, width 3.6m, y=0.14)
  // =========================================================================
  {
    const plankCount = 116
    const plankItems = []
    const railPostItems = []
    const lanternPositions = []
    const plankColors = [0xd18e54, 0xc78149, 0xd89960, 0xc07a44]

    for (let i = 0; i < plankCount; i++) {
      const f = (i + 0.5) / plankCount
      const th = BOARDWALK_THETA_MIN + (BOARDWALK_THETA_MAX - BOARDWALK_THETA_MIN) * f
      const x = cos(th) * BOARDWALK_R
      const z = sin(th) * BOARDWALK_R
      // Orient plank radial across boardwalk width
      const rotY = -th
      plankItems.push({
        x, y: 0.08, z,
        ry: rotY,
        sx: 3.6, sy: 0.12, sz: 0.96,
        color: plankColors[i % plankColors.length]
      })

      // Decorative warm rope-lamp posts along inner edge of boardwalk (skip arch center)
      if (i % 11 === 4 && abs(x) > 5.0) {
        const px = cos(th) * (BOARDWALK_R - 1.65)
        const pz = sin(th) * (BOARDWALK_R - 1.65)
        railPostItems.push({ x: px, y: 0.95, z: pz, sx: 0.14, sy: 1.9, sz: 0.14 })
        lanternPositions.push([px, 1.98, pz])
      }
    }

    root.add(createInstancedBatch(
      new T.BoxGeometry(1, 1, 1),
      new T.MeshStandardMaterial({ roughness: 0.78 }),
      plankItems,
      { receiveShadow: true }
    ))
    root.add(createInstancedBatch(
      new T.CylinderGeometry(0.9, 1.15, 1, 8),
      woodDarkMat,
      railPostItems,
      { castShadow: true }
    ))

    const lampGlowMat = new T.MeshStandardMaterial({
      color: 0xffe9a8, emissive: 0xffb347, emissiveIntensity: 0.85, roughness: 0.22
    })
    regNeon(lampGlowMat, 0.55, 2.2)
    const lanternGeo = new T.SphereGeometry(0.22, 10, 8)
    for (const [lx, ly, lz] of lanternPositions) {
      const bulb = new T.Mesh(lanternGeo, lampGlowMat)
      bulb.position.set(lx, ly, lz)
      root.add(bulb)
    }

    // Populate boardwalk platforms (16 contiguous segments along arc)
    const platSegs = 16
    for (let i = 0; i < platSegs; i++) {
      const f = (i + 0.5) / platSegs
      const th = BOARDWALK_THETA_MIN + (BOARDWALK_THETA_MAX - BOARDWALK_THETA_MIN) * f
      const x = cos(th) * BOARDWALK_R
      const z = sin(th) * BOARDWALK_R
      platforms.push({ x, z, w: 3.6, d: 3.6, h: 0.14, rotY: -th })
    }
  }

  // =========================================================================
  // 3. 14 TROPICAL COCONUT PALM TREES + SHELLS + STARFISH
  // =========================================================================
  {
    // 14 verified palm positions (all > 5.5m clear of every beach facility & pier!)
    const palmCoords = [
      [-55.5, 68.5, 0.14, 1.04],
      [-48.0, 66.5, -0.11, 0.96],
      [-37.5, 86.0, 0.16, 1.08],
      [-33.5, 76.0, -0.12, 0.94],
      [-18.0, 81.5, 0.15, 1.02],
      [-13.5, 92.5, -0.14, 1.10],
      [-5.5, 84.0, 0.11, 0.92],
      [12.5, 87.0, -0.15, 1.05],
      [18.5, 93.0, 0.13, 0.98],
      [23.5, 82.0, -0.12, 1.06],
      [44.5, 80.5, 0.15, 1.02],
      [47.0, 72.5, -0.13, 0.95],
      [28.0, 94.5, 0.14, 1.00],
      [-26.5, 97.5, -0.15, 0.97]
    ]

    const trunkSegItems = []
    const frondItems = []
    const coconutItems = []

    // Build graceful arched feathered palm frond geometry (curved leaf blade tapering to soft tip)
    const frondGeo = (() => {
      const segL = 7
      const pos = []
      const idx = []
      for (let i = 0; i <= segL; i++) {
        const f = i / segL
        const z = f * 3.15
        // Graceful upward rise then soft tropical droop
        const y = sin(f * PI * 0.88) * 0.48 - f * f * 0.72
        // Leaf blade widens quickly then tapers to a feathered point
        const halfW = sin(Math.pow(f, 0.65) * PI) * 0.54
        const droopSide = halfW * 0.26
        pos.push(-halfW, y - droopSide, z, 0, y + 0.04, z, halfW, y - droopSide, z)
      }
      for (let i = 0; i < segL; i++) {
        const r = i * 3
        idx.push(r, r + 3, r + 1, r + 1, r + 3, r + 4)
        idx.push(r + 1, r + 4, r + 2, r + 2, r + 4, r + 5)
      }
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      g.setIndex(idx)
      g.computeVertexNormals()
      return g
    })()

    for (let i = 0; i < palmCoords.length; i++) {
      const [px, pz, lean, sc] = palmCoords[i]
      const r = hypot(px, pz)
      const baseY = sandSurfaceY(r)
      const leanDir = atan2(pz, px) + (i % 2 === 0 ? 0.35 : -0.35)
      // Smooth 7-segment gracefully curved coconut trunk
      const segs = 7
      const totalH = 6.2 * sc
      let cx = px, cy = baseY, cz = pz
      for (let s = 0; s < segs; s++) {
        const f0 = s / segs
        const f1 = (s + 1) / segs
        const curve0 = lean * Math.pow(f0, 1.55) * 4.4 * sc
        const curve1 = lean * Math.pow(f1, 1.55) * 4.4 * sc
        const x0 = px + cos(leanDir) * curve0
        const z0 = pz + sin(leanDir) * curve0
        const y0 = baseY + f0 * totalH
        const x1 = px + cos(leanDir) * curve1
        const z1 = pz + sin(leanDir) * curve1
        const y1 = baseY + f1 * totalH
        const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0
        const segLen = sqrt(dx * dx + dy * dy + dz * dz)
        const radius = (0.30 - ((f0 + f1) * 0.5) * 0.14) * sc
        trunkSegItems.push({
          x: (x0 + x1) * 0.5,
          y: (y0 + y1) * 0.5,
          z: (z0 + z1) * 0.5,
          rx: dz / max(0.01, dy),
          ry: 0,
          rz: -dx / max(0.01, dy),
          sx: radius, sy: segLen * 1.12, sz: radius,
          color: s % 2 === 0 ? 0xa3643c : 0x8e522e
        })
        cx = x1; cy = y1; cz = z1
      }

      // Lush 10-frond dual-tier arching tropical palm crown (6 outer graceful drooping + 4 upper buoyant fronds)
      for (let f = 0; f < 6; f++) {
        const a = (f / 6) * tau + i * 0.65
        frondItems.push({
          x: cx,
          y: cy + 0.05,
          z: cz,
          rx: 0.12 + (f % 2) * 0.08,
          ry: a,
          rz: 0,
          sx: 1.02 * sc, sy: 1.0 * sc, sz: 1.08 * sc,
          color: f % 2 === 0 ? 0x35b85a : 0x4fd06b
        })
      }
      for (let f = 0; f < 4; f++) {
        const a = (f / 4) * tau + i * 0.65 + 0.42
        frondItems.push({
          x: cx,
          y: cy + 0.18,
          z: cz,
          rx: -0.24,
          ry: a,
          rz: 0,
          sx: 0.88 * sc, sy: 0.95 * sc, sz: 0.88 * sc,
          color: f % 2 === 0 ? 0x5ad870 : 0x3ec464
        })
      }

      // 3 coconuts clustered under the crown
      for (let k = 0; k < 3; k++) {
        const ca = k * (tau / 3) + i
        coconutItems.push({
          x: cx + cos(ca) * 0.30 * sc,
          y: cy - 0.14,
          z: cz + sin(ca) * 0.30 * sc,
          sx: 0.21 * sc, sy: 0.24 * sc, sz: 0.21 * sc,
          color: k === 0 ? 0x5e3a1e : 0x724926
        })
      }

      solidCircles.push([px, pz, 0.45])
    }

    root.add(createInstancedBatch(
      new T.CylinderGeometry(0.84, 1.08, 1, 8),
      new T.MeshStandardMaterial({ roughness: 0.88 }),
      trunkSegItems,
      { castShadow: true, receiveShadow: true }
    ))
    root.add(createInstancedBatch(
      frondGeo,
      new T.MeshStandardMaterial({ roughness: 0.62, side: T.DoubleSide }),
      frondItems,
      { castShadow: true }
    ))
    root.add(createInstancedBatch(
      new T.SphereGeometry(1, 8, 6),
      new T.MeshStandardMaterial({ roughness: 0.8 }),
      coconutItems
    ))

    // Scattered seashells & coral starfish along the beach
    const shellItems = []
    const shellCols = [0xfff0e0, 0xffa6bd, 0xffd278, 0xb8f0ff, 0xff7b7b]
    for (let i = 0; i < 42; i++) {
      const th = (44 + ((i * 37.3) % 92)) * DEG
      const r = 82 + ((i * 19.7) % 21)
      const sx = cos(th) * r, sz = sin(th) * r
      shellItems.push({
        x: sx, y: sandSurfaceY(r) + 0.05, z: sz,
        rx: 0.1, ry: i * 1.1, rz: 0,
        sx: 0.24 + (i % 3) * 0.08, sy: 0.08, sz: 0.24 + (i % 2) * 0.09,
        color: shellCols[i % shellCols.length]
      })
    }
    root.add(createInstancedBatch(
      new T.DodecahedronGeometry(1, 0),
      new T.MeshStandardMaterial({ roughness: 0.55 }),
      shellItems
    ))
  }

  // =========================================================================
  // 4. GOLDEN BEACH WELCOME ARCH (0, 79)
  // =========================================================================
  {
    const arch = group(root, 0, 0.06, 79.0)
    for (const side of [-1, 1]) {
      disc(arch, woodDarkMat, side * 3.6, 2.55, 0, 0.34, 5.2)
      disc(arch, creamMat, side * 3.6, 0.32, 0, 0.56, 0.62)
      // Giant decorative seashell & coral starfish accents on arch pillars
      ball(arch, coralMat, side * 3.6, 4.9, 0.28, 0.45, 0.42, 0.25)
      ball(arch, aquaMat, side * 3.6, 1.5, 0.36, 0.28, 0.28, 0.14)
      solidCircles.push([side * 3.6, 79.0, 0.58])
    }
    // Curved driftwood beam + festive bulb string
    box(arch, woodWarmMat, 0, 5.1, 0, 8.2, 0.44, 0.55, 0.1)
    const archBulbCols = [0xffe066, 0xff7eb3, 0x56f0e8, 0xffb35c]
    for (let i = 0; i < 9; i++) {
      const bx = -3.2 + i * 0.8
      const bCol = archBulbCols[i % archBulbCols.length]
      const bMat = new T.MeshStandardMaterial({ color: bCol, emissive: bCol, emissiveIntensity: 0.9, roughness: 0.2 })
      regNeon(bMat, 0.65, 2.4)
      const b = new T.Mesh(new T.SphereGeometry(0.16, 8, 6), bMat)
      b.position.set(bx, 4.78 - abs(bx) * 0.04, 0.34)
      arch.add(b)
    }
    // Main Welcome Sign
    const archSignTex = makeBeachSignTex('🏖️ 黄金日光海滩', '沙滩排球 · 梦幻沙堡 · 游艇 & 滑翔伞', '#ff9259', '#ff6484', '#fff2a6')
    const archSign = new T.Mesh(
      new T.BoxGeometry(5.6, 1.65, 0.26),
      new T.MeshStandardMaterial({ map: archSignTex, roughness: 0.35 })
    )
    archSign.position.set(0, 6.0, 0)
    archSign.castShadow = true
    arch.add(archSign)
  }

  // =========================================================================
  // 5. FIVE INTERACTIVE BEACH SPOTS
  // =========================================================================
  const beachSpots = []

  // --- 5A. Beach Volleyball Court (34, 84, 13m x 7m, rotY = -0.35) ---
  const vbCenter = new T.Vector3(34.0, 0.06, 84.0)
  const vbRotY = -0.35
  const vbGroup = group(root, vbCenter.x, vbCenter.y, vbCenter.z)
  vbGroup.rotation.y = vbRotY
  vbGroup.userData.dynamic = true

  // Crisp court lines (length 13m along local X, width 7m along local Z)
  const lineMat = new T.MeshStandardMaterial({ color: 0xfffdf5, roughness: 0.65 })
  box(vbGroup, lineMat, 0, 0.03, -3.5, 13.0, 0.03, 0.14, 0)
  box(vbGroup, lineMat, 0, 0.03, 3.5, 13.0, 0.03, 0.14, 0)
  box(vbGroup, lineMat, -6.5, 0.03, 0, 0.14, 0.03, 7.1, 0)
  box(vbGroup, lineMat, 6.5, 0.03, 0, 0.14, 0.03, 7.1, 0)
  box(vbGroup, lineMat, 0, 0.025, 0, 0.1, 0.025, 7.0, 0)

  // Net posts & woven translucent net
  for (const sz of [-3.75, 3.75]) {
    disc(vbGroup, woodDarkMat, 0, 1.45, sz, 0.11, 2.9)
    ball(vbGroup, 0xffd252, 0, 2.95, sz, 0.16)
    const wx = vbCenter.x + sin(vbRotY) * sz
    const wz = vbCenter.z + cos(vbRotY) * sz
    solidCircles.push([wx, wz, 0.3])
  }
  const netTex = paint(c => {
    c.clearRect(0, 0, 512, 256)
    c.strokeStyle = 'rgba(255,255,255,0.92)'
    c.lineWidth = 6
    for (let x = 0; x <= 512; x += 32) { c.beginPath(); c.moveTo(x, 16); c.lineTo(x, 240); c.stroke() }
    for (let y = 16; y <= 240; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke() }
    c.fillStyle = '#ff6b78'
    c.fillRect(0, 0, 512, 26)
    c.fillStyle = '#fff9d6'
    c.fillRect(0, 232, 512, 24)
  })
  const netMesh = new T.Mesh(
    new T.PlaneGeometry(7.4, 1.15),
    new T.MeshStandardMaterial({ map: netTex, transparent: true, side: T.DoubleSide, roughness: 0.7 })
  )
  netMesh.rotation.y = PI / 2
  netMesh.position.set(0, 2.15, 0)
  vbGroup.add(netMesh)

  // Striped Beach Volleyball (dynamic physics in court-local coords!)
  const vbBallTex = paint(c => {
    const cols = ['#fffef8', '#ff5f7e', '#ffcf48', '#3ac7ff', '#fffef8', '#52dc99']
    const w = 512 / cols.length
    cols.forEach((col, i) => { c.fillStyle = col; c.fillRect(i * w, 0, w + 1, 512) })
  })
  const vbBall = new T.Mesh(
    new T.SphereGeometry(0.42, 18, 14),
    new T.MeshStandardMaterial({ map: vbBallTex, roughness: 0.35 })
  )
  vbBall.castShadow = true
  vbBall.position.set(-2.6, 0.48, 0.4)
  vbGroup.add(vbBall)
  const vbShadow = new T.Mesh(
    new T.CircleGeometry(0.46, 16),
    new T.MeshBasicMaterial({ color: 0x7c582c, transparent: true, opacity: 0.32, depthWrite: false })
  )
  vbShadow.rotation.x = -PI / 2
  vbShadow.position.set(-2.6, 0.04, 0.4)
  vbGroup.add(vbShadow)

  const vbState = {
    x: -2.6, y: 0.48, z: 0.4,
    vx: 0, vy: 0, vz: 0,
    score: 0,
    hitCd: 0,
    justScored: false,
    lastSide: -1
  }

  function spikeVolleyball(fromWorldPos) {
    // Convert player world pos to court-local X so we always spike cleanly across the net!
    let targetDir = vbState.x < 0 ? 1 : -1
    if (fromWorldPos) {
      const dx = fromWorldPos.x - vbCenter.x
      const dz = fromWorldPos.z - vbCenter.z
      const lx = dx * cos(-vbRotY) - dz * sin(-vbRotY)
      targetDir = lx <= 0 ? 1 : -1
    }
    vbState.vx = targetDir * (5.6 + Math.random() * 1.4)
    vbState.vy = 7.4 + Math.random() * 1.1
    vbState.vz = (Math.random() - 0.5) * 3.4
    vbState.hitCd = 0.65
    vbState.score++
    vbState.justScored = true
  }

  beachSpots.push({
    id: 'beachVolleyball',
    x: vbCenter.x, y: vbCenter.y + 1.0, z: vbCenter.z, r: 6.8,
    prompt: '🏐 E · 垫球/扣杀沙滩排球',
    hitNode: vbGroup
  })

  // --- 5B. Giant Fairytale Sandcastle (4, 91, R=4.6m) ---
  const scCenter = new T.Vector3(4.0, 0.06, 91.0)
  const scGroup = group(root, scCenter.x, scCenter.y, scCenter.z)
  scGroup.userData.dynamic = true

  // Stepped moat mound & fortress walls
  disc(scGroup, 0xe8bd6d, 0, 0.14, 0, 3.6, 0.28)
  box(scGroup, goldSandMat, 0, 0.82, 0, 3.2, 1.35, 3.2, 0.16)
  // Central tall keep & conical roof
  disc(scGroup, 0xf3cf82, 0, 1.95, 0, 1.05, 1.8)
  const keepRoof = new T.Mesh(new T.ConeGeometry(1.22, 1.35, 16), goldSandMat)
  keepRoof.position.set(0, 3.45, 0)
  keepRoof.castShadow = true
  scGroup.add(keepRoof)

  // 4 Corner Turrets + escalating buildable flags!
  const castleFlags = []
  const flagCols = [0xff5f84, 0x39d5ff, 0xffce45, 0x62e69c, 0xc37cff]
  const turretCoords = [[-1.45, -1.45], [1.45, -1.45], [-1.45, 1.45], [1.45, 1.45]]
  for (let i = 0; i < 4; i++) {
    const [tx, tz] = turretCoords[i]
    disc(scGroup, 0xf2cb7c, tx, 1.25, tz, 0.58, 2.1)
    const cone = new T.Mesh(new T.ConeGeometry(0.68, 0.82, 12), goldSandMat)
    cone.position.set(tx, 2.66, tz)
    cone.castShadow = true
    scGroup.add(cone)
    // Collectible rising colorful flag on each turret
    const fl = group(scGroup, tx, 3.05, tz)
    disc(fl, creamMat, 0, 0.42, 0, 0.04, 0.85)
    box(fl, flagCols[i], 0.28, 0.68, 0, 0.54, 0.34, 0.05, 0.02)
    fl.visible = i === 0 // starts with 1 flag, players add more!
    castleFlags.push(fl)
  }
  // Crown main flag on center spire (unlocks on upgrades)
  const mainFlag = group(scGroup, 0, 4.05, 0)
  disc(mainFlag, creamMat, 0, 0.55, 0, 0.05, 1.1)
  box(mainFlag, flagCols[4], 0.38, 0.86, 0, 0.72, 0.42, 0.06, 0.02)
  mainFlag.visible = false
  castleFlags.push(mainFlag)

  // Cute beach bucket & shovel beside the sandcastle
  const bucket = new T.Mesh(new T.CylinderGeometry(0.32, 0.24, 0.48, 12), coralMat)
  bucket.position.set(2.55, 0.32, 1.65)
  bucket.castShadow = true
  scGroup.add(bucket)
  box(scGroup, aquaMat, 2.95, 0.16, 1.9, 0.14, 0.06, 0.75, 0.02).rotation.y = 0.55
  // Embedded decorative shell gate
  ball(scGroup, 0xffe4d6, 0, 0.65, 1.66, 0.52, 0.62, 0.18)
  solidCircles.push([scCenter.x, scCenter.z, 2.3])

  let sandcastleLevel = 1
  beachSpots.push({
    id: 'sandcastle',
    x: scCenter.x, y: scCenter.y + 1.4, z: scCenter.z, r: 4.8,
    prompt: '🏰 E · 一起堆梦幻沙堡插彩旗',
    hitNode: scGroup
  })

  // --- 5C. Romantic Ocean-View Double Swing (-26, 88, rotY = 0.28) ---
  const swCenter = new T.Vector3(-26.0, 0.06, 88.0)
  const swRotY = 0.28
  const swGroup = group(root, swCenter.x, swCenter.y, swCenter.z)
  swGroup.rotation.y = swRotY
  swGroup.userData.dynamic = true

  // Driftwood A-frame legs
  for (const sx of [-2.15, 2.15]) {
    const legF = new T.Mesh(new T.CylinderGeometry(0.11, 0.15, 4.1, 8), woodDarkMat)
    legF.position.set(sx, 1.9, 0.65)
    legF.rotation.x = -0.32
    legF.castShadow = true
    swGroup.add(legF)
    const legB = new T.Mesh(new T.CylinderGeometry(0.11, 0.15, 4.1, 8), woodDarkMat)
    legB.position.set(sx, 1.9, -0.65)
    legB.rotation.x = 0.32
    legB.castShadow = true
    swGroup.add(legB)
    const wx = swCenter.x + sx * cos(swRotY)
    const wz = swCenter.z - sx * sin(swRotY)
    solidCircles.push([wx, wz, 0.55])
  }
  // Top beam with flower garland & fairy lights
  const topBeam = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 4.8, 10), woodWarmMat)
  topBeam.rotation.z = PI / 2
  topBeam.position.set(0, 3.72, 0)
  topBeam.castShadow = true
  swGroup.add(topBeam)
  const flowerCols = [0xff88b5, 0xffe478, 0xffffff, 0xff9f6e]
  for (let i = 0; i < 11; i++) {
    const fx = -2.0 + i * 0.4
    ball(swGroup, flowerCols[i % flowerCols.length], fx, 3.84, 0.12, 0.17, 0.15, 0.14)
    const fGlow = new T.MeshStandardMaterial({ color: 0xffe99a, emissive: 0xffb84d, emissiveIntensity: 0.8 })
    regNeon(fGlow, 0.5, 2.0)
    const bulb = new T.Mesh(new T.SphereGeometry(0.08, 6, 6), fGlow)
    bulb.position.set(fx, 3.6, 0.16)
    swGroup.add(bulb)
  }

  // Swinging bench pivot + seat anchor facing south toward ocean (+Z)
  const swingPivot = group(swGroup, 0, 3.68, 0)
  for (const rx of [-1.05, 1.05]) {
    disc(swingPivot, ropeMat, rx, -1.38, 0, 0.04, 2.75)
  }
  box(swingPivot, woodLightMat, 0, -2.75, 0, 2.35, 0.16, 0.72, 0.05)
  box(swingPivot, coralMat, 0, -2.62, 0, 2.1, 0.12, 0.62, 0.05) // plush cushion
  const swingSitNode = new T.Group()
  swingSitNode.position.set(0, -2.52, 0.05)
  swingPivot.add(swingSitNode)

  let swingExcite = 0
  beachSpots.push({
    id: 'beachSwing',
    x: swCenter.x, y: swCenter.y + 1.3, z: swCenter.z, r: 4.0,
    prompt: '🌊 E · 坐上海景双人秋千看海',
    hitNode: swGroup
  })

  // --- 5D. Striped Umbrella Loungers & Twin Hammocks (-45, 79, R=6m) ---
  const lgCenter = new T.Vector3(-45.0, 0.06, 79.0)
  const lgGroup = group(root, lgCenter.x, lgCenter.y, lgCenter.z)
  lgGroup.userData.dynamic = true

  const umbrellaStyles = [
    ['#ff758f', '#fff9eb'],
    ['#42d6be', '#fff9eb'],
    ['#ffcf52', '#fff9eb']
  ]
  const loungerOffsets = [
    [-2.4, -0.5, 0.35],
    [0.2, 0.4, 0.42],
    [2.7, -0.4, 0.28]
  ]
  let loungerSitNode = null

  for (let i = 0; i < 3; i++) {
    const [ox, oz, ry] = loungerOffsets[i]
    const set = group(lgGroup, ox, 0, oz)
    set.rotation.y = ry
    // Striped umbrella
    disc(set, woodLightMat, -0.85, 1.4, -0.45, 0.07, 2.8)
    const canopyMat = new T.MeshStandardMaterial({
      map: makeUmbrellaStripeTex(umbrellaStyles[i][0], umbrellaStyles[i][1]),
      side: T.DoubleSide,
      roughness: 0.62
    })
    const canopy = new T.Mesh(new T.ConeGeometry(1.75, 0.68, 14, 1, true), canopyMat)
    canopy.position.set(-0.85, 2.68, -0.45)
    canopy.castShadow = true
    set.add(canopy)
    // Slatted wooden sun lounger + cushion
    box(set, woodWarmMat, 0.15, 0.34, 0.15, 0.92, 0.12, 2.05, 0.04)
    box(set, creamMat, 0.15, 0.44, 0.25, 0.82, 0.1, 1.5, 0.04)
    const backrest = box(set, woodWarmMat, 0.15, 0.64, -0.68, 0.88, 0.1, 0.72, 0.04)
    backrest.rotation.x = 0.62
    // Side table with chilled coconut drink
    disc(set, woodLightMat, -0.65, 0.45, 0.35, 0.34, 0.08)
    disc(set, woodDarkMat, -0.65, 0.22, 0.35, 0.07, 0.45)
    ball(set, 0x7b4c28, -0.65, 0.62, 0.35, 0.15, 0.17, 0.15)
    disc(set, 0xff6b8b, -0.6, 0.8, 0.35, 0.02, 0.28).rotation.z = -0.25

    if (i === 1) {
      loungerSitNode = new T.Group()
      loungerSitNode.position.set(0.15, 0.56, 0.12)
      set.add(loungerSitNode)
    }
    solidCircles.push([lgCenter.x + ox - 0.7, lgCenter.z + oz - 0.4, 0.38])
  }

  // 2 Cozy Swaying Beach Hammocks slightly behind loungers
  const hammockMeshes = []
  const hammockConfigs = [[-2.6, -3.4, 0.2], [2.4, -3.2, -0.22]]
  for (let i = 0; i < 2; i++) {
    const [hx, hz, hry] = hammockConfigs[i]
    const hg = group(lgGroup, hx, 0, hz)
    hg.rotation.y = hry
    for (const sx of [-1.7, 1.7]) {
      disc(hg, woodDarkMat, sx, 1.05, 0, 0.12, 2.1)
    }
    const sling = new T.Mesh(
      new T.CylinderGeometry(0.55, 0.55, 3.1, 12, 1, true, 0.3, PI - 0.6),
      new T.MeshStandardMaterial({ color: i === 0 ? 0xff9f7c : 0x72dec4, side: T.DoubleSide, roughness: 0.8 })
    )
    sling.rotation.z = PI / 2
    sling.rotation.x = PI
    sling.position.set(0, 1.18, 0)
    hg.add(sling)
    hammockMeshes.push(sling)
  }

  beachSpots.push({
    id: 'beachLounger',
    x: lgCenter.x, y: lgCenter.y + 1.0, z: lgCenter.z, r: 5.4,
    prompt: '⛱️ E · 躺沙滩椅晒太阳喝椰汁',
    hitNode: lgGroup
  })

  // --- 5E. Tropical Thatched Coconut Tiki Bar & Surfboard Rack (54, 71, rotY = -0.68) ---
  const tkCenter = new T.Vector3(54.0, 0.06, 71.0)
  const tkRotY = -0.68
  const tkGroup = group(root, tkCenter.x, tkCenter.y, tkCenter.z)
  tkGroup.rotation.y = tkRotY
  tkGroup.userData.dynamic = true

  // Bamboo counter & posts
  box(tkGroup, woodWarmMat, 0, 0.6, 0, 4.2, 1.2, 1.85, 0.08)
  box(tkGroup, woodLightMat, 0, 1.24, 0.15, 4.5, 0.14, 2.15, 0.05)
  for (const [px, pz] of [[-1.9, -0.75], [1.9, -0.75], [-1.9, 0.75], [1.9, 0.75]]) {
    disc(tkGroup, woodDarkMat, px, 1.85, pz, 0.12, 3.6)
  }
  // Tropical conical thatched roof
  const tikiRoof = new T.Mesh(new T.ConeGeometry(3.45, 1.75, 12), thatchMat)
  tikiRoof.position.set(0, 4.15, 0)
  tikiRoof.castShadow = true
  tkGroup.add(tikiRoof)
  // Hanging warm tiki lanterns
  const tikiLanMat = new T.MeshStandardMaterial({ color: 0xffe488, emissive: 0xff9a36, emissiveIntensity: 0.9 })
  regNeon(tikiLanMat, 0.65, 2.2)
  for (const lx of [-1.3, 0, 1.3]) {
    const lan = new T.Mesh(new T.SphereGeometry(0.22, 8, 6), tikiLanMat)
    lan.position.set(lx, 3.05, 0.95)
    tkGroup.add(lan)
  }
  // Fresh coconut cups on the bar counter
  for (let i = 0; i < 4; i++) {
    const cx = -1.2 + i * 0.8
    ball(tkGroup, i % 2 === 0 ? 0x7b4c26 : 0x58ba56, cx, 1.48, 0.55, 0.16, 0.18, 0.16)
    disc(tkGroup, i % 2 === 0 ? 0xff6b8b : 0xffe45e, cx + 0.05, 1.72, 0.55, 0.02, 0.3).rotation.z = -0.25
  }
  // Tiki Neon Sign
  const tikiSignTex = makeBeachSignTex('🥥 海滨椰汁吧', '冰镇鲜椰 · 热带果汁 · 冲浪打卡', '#1f7a7c', '#104954', '#ffe066')
  const tikiSign = new T.Mesh(
    new T.BoxGeometry(3.4, 1.1, 0.18),
    new T.MeshStandardMaterial({ map: tikiSignTex, roughness: 0.35 })
  )
  tikiSign.position.set(0, 3.65, 1.75)
  tkGroup.add(tikiSign)

  // Surfboard Photo Rack (4 colorful upright surfboards next to bar)
  const rack = group(tkGroup, 3.55, 0, 0.4)
  rack.rotation.y = -0.35
  box(rack, woodWarmMat, 0, 0.12, 0, 3.1, 0.22, 0.72, 0.04)
  box(rack, woodDarkMat, 0, 1.15, -0.26, 3.0, 0.14, 0.14, 0.03)
  for (let i = 0; i < 4; i++) {
    const sbGeo = new T.BoxGeometry(0.58, 2.35, 0.09)
    const sbMat = new T.MeshStandardMaterial({ map: makeSurfboardTex(i), roughness: 0.32 })
    const sb = new T.Mesh(sbGeo, sbMat)
    sb.position.set(-1.05 + i * 0.7, 1.35, 0.02)
    sb.rotation.x = -0.14
    sb.rotation.z = (i - 1.5) * 0.04
    sb.castShadow = true
    rack.add(sb)
  }

  solidCircles.push([tkCenter.x, tkCenter.z, 2.45])
  beachSpots.push({
    id: 'beachTiki',
    x: tkCenter.x, y: tkCenter.y + 1.4, z: tkCenter.z, r: 4.8,
    prompt: '🥥 E · 来一杯冰镇热带椰子水',
    hitNode: tkGroup
  })

  // =========================================================================
  // 6. WOODEN PIERS (SE YACHT PIER + SW PARASAIL FLOATING PIER)
  // =========================================================================
  function buildPierStructure(pierCfg, title, subtitle, accentTop, accentBot, isFloating) {
    const pg = group(root, pierCfg.x0, 0, pierCfg.z0)
    pg.rotation.y = pierCfg.rotY
    const plankCount = 34
    const plankItems = []
    const pilingItems = []
    const bollardItems = []

    for (let i = 0; i < plankCount; i++) {
      const f = (i + 0.5) / plankCount
      const along = f * pierCfg.len
      let y = pierCfg.deckY
      let rx = 0
      if (along < pierCfg.rampLen) {
        const t = along / pierCfg.rampLen
        y = 0.08 + (pierCfg.deckY - 0.08) * (t * t * (3 - 2 * t))
        rx = -atan2(pierCfg.deckY - 0.08, pierCfg.rampLen) * 0.85
      }
      plankItems.push({
        x: 0, y: y - 0.08, z: along,
        rx, ry: 0, rz: 0,
        sx: pierCfg.halfW * 2, sy: 0.16, sz: 0.54,
        color: i % 2 === 0 ? 0xcf894e : 0xc07b42
      })
    }

    // Pilings (or buoyant floating pontoons) + side bollards
    for (let along = 2.5; along <= pierCfg.len - 0.5; along += 3.5) {
      for (const side of [-1, 1]) {
        const px = side * (pierCfg.halfW - 0.25)
        if (isFloating) {
          pilingItems.push({ x: px, y: -0.45, z: along, sx: 0.42, sy: 1.8, sz: 0.42, color: 0x39b8d4 })
        } else {
          pilingItems.push({ x: px, y: -0.95, z: along, sx: 0.24, sy: 3.1, sz: 0.24, color: 0x7b4827 })
        }
        bollardItems.push({ x: px, y: pierCfg.deckY + 0.38, z: along, sx: 0.18, sy: 0.76, sz: 0.18, color: 0xfff3d4 })
      }
    }

    pg.add(createInstancedBatch(
      new T.BoxGeometry(1, 1, 1),
      new T.MeshStandardMaterial({ roughness: 0.78 }),
      plankItems,
      { castShadow: true, receiveShadow: true }
    ))
    pg.add(createInstancedBatch(
      new T.CylinderGeometry(0.95, 1.0, 1, 10),
      new T.MeshStandardMaterial({ roughness: 0.78 }),
      pilingItems,
      { castShadow: true }
    ))
    pg.add(createInstancedBatch(
      new T.CylinderGeometry(0.9, 1.05, 1, 10),
      new T.MeshStandardMaterial({ roughness: 0.6 }),
      bollardItems,
      { castShadow: true }
    ))

    // Glowing pier entry sign arch at along = 3.8m
    const gate = group(pg, 0, pierCfg.deckY, 3.8)
    for (const side of [-1, 1]) {
      disc(gate, woodDarkMat, side * (pierCfg.halfW - 0.15), 1.85, 0, 0.14, 3.7)
      const gMat = new T.MeshStandardMaterial({ color: 0xffe88c, emissive: 0xffaa38, emissiveIntensity: 0.9 })
      regNeon(gMat, 0.6, 2.2)
      const orb = new T.Mesh(new T.SphereGeometry(0.24, 8, 6), gMat)
      orb.position.set(side * (pierCfg.halfW - 0.15), 3.75, 0)
      gate.add(orb)
    }
    const signTex = makeBeachSignTex(title, subtitle, accentTop, accentBot, '#fff2a6')
    const signBoard = new T.Mesh(
      new T.BoxGeometry(4.0, 1.25, 0.2),
      new T.MeshStandardMaterial({ map: signTex, roughness: 0.35 })
    )
    signBoard.position.set(0, 3.9, 0)
    gate.add(signBoard)

    // Wide boarding platform apron at sea end
    box(pg, woodWarmMat, 0, pierCfg.deckY - 0.1, pierCfg.len - 1.4, pierCfg.halfW * 2 + 1.4, 0.2, 3.4, 0.06)

    // Lifebuoy ring accent
    const buoyRing = new T.Mesh(new T.TorusGeometry(0.36, 0.11, 8, 16), coralMat)
    buoyRing.position.set(pierCfg.halfW - 0.12, pierCfg.deckY + 0.6, pierCfg.len - 4.2)
    buoyRing.rotation.y = PI / 2
    pg.add(buoyRing)

    // Register smooth stepped platforms along pier centerline
    const steps = 6
    for (let i = 0; i < steps; i++) {
      const along = ((i + 0.5) / steps) * pierCfg.len
      const wx = pierCfg.x0 + pierCfg.ux * along
      const wz = pierCfg.z0 + pierCfg.uz * along
      const h = along < pierCfg.rampLen
        ? 0.08 + (pierCfg.deckY - 0.08) * (along / pierCfg.rampLen)
        : pierCfg.deckY
      platforms.push({ x: wx, z: wz, w: 3.4, d: 3.4, h, rotY: pierCfg.rotY })
    }

    return pg
  }

  buildPierStructure(YACHT_PIER, '🚤 豪华游艇码头', '海上星环巡游 · 印章 15', '#1576c4', '#0b447c', false)
  const parasailPierGroup = buildPierStructure(PARASAIL_PIER, '🪂 水上滑翔伞浮台', '32m 高空环海 · 印章 16', '#ff6f85', '#cc3e78', true)

  // Fluttering rainbow windsock on parasail pier
  const windsockPole = group(parasailPierGroup, -PARASAIL_PIER.halfW + 0.2, PARASAIL_PIER.deckY, PARASAIL_PIER.len - 2.2)
  disc(windsockPole, creamMat, 0, 1.9, 0, 0.06, 3.8)
  const windsockCone = new T.Mesh(
    new T.CylinderGeometry(0.12, 0.32, 1.55, 10, 1, true),
    new T.MeshStandardMaterial({ map: makeUmbrellaStripeTex('#ff627d', '#fff4d4'), side: T.DoubleSide, roughness: 0.5 })
  )
  windsockCone.rotation.z = PI / 2
  windsockCone.position.set(0.85, 3.55, 0)
  windsockCone.userData.dynamic = true
  windsockPole.add(windsockCone)

  // =========================================================================
  // 7. WATER YACHT (STAMP 15) — 6-SEAT STREAMLINED LUXURY YACHT + 6 STAR BUOYS
  // =========================================================================
  const yachtCurve = new T.CatmullRomCurve3([
    new T.Vector3(54, -1.15, 114),
    new T.Vector3(60, -1.15, 128),
    new T.Vector3(38, -1.15, 141),
    new T.Vector3(8, -1.15, 142),
    new T.Vector3(-10, -1.15, 134),
    new T.Vector3(4, -1.15, 120),
    new T.Vector3(32, -1.15, 115)
  ], true, 'catmullrom', 0.45)

  const yachtMoorPos = new T.Vector3(55.5, -1.12, 111.2)
  const yachtMoorYaw = 0.42

  const yachtGroup = group(root, yachtMoorPos.x, yachtMoorPos.y, yachtMoorPos.z)
  yachtGroup.rotation.y = yachtMoorYaw
  yachtGroup.userData.dynamic = true

  // Sleek white & ocean-blue hull (facing +Z)
  const hullWhite = new T.MeshStandardMaterial({ color: 0xf8fbff, roughness: 0.25, metalness: 0.1 })
  const hullBlue = new T.MeshStandardMaterial({ color: 0x1680d4, roughness: 0.28, metalness: 0.12 })
  const glassMat = new T.MeshStandardMaterial({ color: 0x8be9ff, roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.62 })
  const chromeMat = new T.MeshStandardMaterial({ color: 0xe6eff7, roughness: 0.22, metalness: 0.72 })

  box(yachtGroup, hullWhite, 0, 0.45, -0.3, 2.75, 0.88, 4.9, 0.22)
  // Tapered sculpted bow (+Z)
  const bowCone = new T.Mesh(new T.ConeGeometry(1.42, 2.35, 4), hullWhite)
  bowCone.rotation.x = PI / 2
  bowCone.rotation.y = PI / 4
  bowCone.scale.set(1.0, 1.0, 0.46)
  bowCone.position.set(0, 0.48, 3.15)
  bowCone.castShadow = true
  yachtGroup.add(bowCone)
  // Ocean-blue racing accent hull stripe & teak swim deck
  box(yachtGroup, hullBlue, 0, 0.56, -0.1, 2.86, 0.24, 4.65, 0.08)
  box(yachtGroup, woodWarmMat, 0, 0.92, -0.45, 2.35, 0.1, 4.1, 0.04)
  box(yachtGroup, woodWarmMat, 0, 0.55, -2.95, 2.45, 0.14, 0.85, 0.04) // stern swim platform

  // Wraparound tinted windshield + captain helm & steering wheel
  const windshield = new T.Mesh(new T.CylinderGeometry(1.18, 1.28, 0.82, 16, 1, true, -PI * 0.42, PI * 0.84), glassMat)
  windshield.position.set(0, 1.38, 1.05)
  yachtGroup.add(windshield)
  box(yachtGroup, hullWhite, 0, 1.18, 1.45, 1.9, 0.48, 0.65, 0.12)
  const helmWheel = new T.Mesh(new T.TorusGeometry(0.24, 0.04, 8, 16), chromeMat)
  helmWheel.position.set(-0.48, 1.42, 1.08)
  helmWheel.rotation.x = 0.55
  yachtGroup.add(helmWheel)

  // Open-air bimini sun canopy on slender chrome arches
  for (const [cx, cz] of [[-1.12, 0.35], [1.12, 0.35], [-1.12, -1.95], [1.12, -1.95]]) {
    disc(yachtGroup, chromeMat, cx, 1.75, cz, 0.04, 1.75)
  }
  box(yachtGroup, 0x25a6eb, 0, 2.66, -0.8, 2.55, 0.12, 2.65, 0.06)
  box(yachtGroup, 0xfff8e2, 0, 2.72, -0.8, 2.15, 0.06, 2.25, 0.04)

  // Twin stern outboard engines & spinning props
  const yachtProps = []
  for (const ex of [-0.62, 0.62]) {
    box(yachtGroup, 0x26354d, ex, 0.85, -3.28, 0.38, 0.85, 0.55, 0.08)
    const prop = new T.Mesh(new T.BoxGeometry(0.42, 0.08, 0.08), chromeMat)
    prop.position.set(ex, 0.32, -3.58)
    yachtGroup.add(prop)
    yachtProps.push(prop)
  }

  // Navigation lights (port red, starboard green, bow warm headlight)
  const navRedMat = new T.MeshStandardMaterial({ color: 0xff4c5b, emissive: 0xff3b4d, emissiveIntensity: 1.0 })
  const navGrnMat = new T.MeshStandardMaterial({ color: 0x45f088, emissive: 0x2be072, emissiveIntensity: 1.0 })
  const navWarmMat = new T.MeshStandardMaterial({ color: 0xfff2b2, emissive: 0xffd25a, emissiveIntensity: 0.9 })
  regNeon(navRedMat, 0.7, 2.2)
  regNeon(navGrnMat, 0.7, 2.2)
  regNeon(navWarmMat, 0.6, 2.4)
  ball(yachtGroup, navRedMat, 1.32, 0.96, 1.55, 0.1)
  ball(yachtGroup, navGrnMat, -1.32, 0.96, 1.55, 0.1)
  ball(yachtGroup, navWarmMat, 0, 0.92, 3.65, 0.16)

  // Cushioned seats + 5 seatAnchors (0 = captain, 1 = co-pilot, 2..4 = rear lounge)
  const seatCushionMat = new T.MeshStandardMaterial({ color: 0xfff6e5, roughness: 0.55 })
  box(yachtGroup, seatCushionMat, -0.52, 1.05, 0.45, 0.76, 0.24, 0.66, 0.08)
  box(yachtGroup, seatCushionMat, 0.52, 1.05, 0.45, 0.76, 0.24, 0.66, 0.08)
  box(yachtGroup, seatCushionMat, 0, 1.05, -1.55, 2.15, 0.26, 0.78, 0.08)

  const yachtSeatAnchors = []
  const yachtSeatCoords = [
    [-0.52, 1.15, 0.42],
    [0.52, 1.15, 0.42],
    [-0.68, 1.15, -1.52],
    [0.0, 1.15, -1.58],
    [0.68, 1.15, -1.52]
  ]
  for (const [sx, sy, sz] of yachtSeatCoords) {
    const anc = new T.Group()
    anc.position.set(sx, sy, sz)
    yachtGroup.add(anc)
    yachtSeatAnchors.push(anc)
  }

  // 6 Charming Red-White Maritime Pontoon Buoys + Hovering Golden 5-Pointed Star & Sea-Blue Glow Halo
  const starShape = new T.Shape()
  for (let k = 0; k < 10; k++) {
    const sa = (k * PI) / 5 - PI / 2
    const sr = k % 2 === 0 ? 0.76 : 0.34
    const sx = cos(sa) * sr, sy = sin(sa) * sr
    if (k === 0) starShape.moveTo(sx, sy); else starShape.lineTo(sx, sy)
  }
  starShape.closePath()
  const buoyStarGeo = new T.ExtrudeGeometry(starShape, {
    depth: 0.22, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2
  })
  buoyStarGeo.center()

  const buoyRedMat = new T.MeshStandardMaterial({ color: 0xf24646, roughness: 0.38 })
  const buoyWhiteMat = new T.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.42 })
  const buoyHaloMat = new T.MeshStandardMaterial({
    color: 0x5cf2ff, emissive: 0x18c8ff, emissiveIntensity: 1.05, roughness: 0.18
  })
  regNeon(buoyHaloMat, 0.75, 2.2)

  const yachtBuoys = []
  const buoyUs = [0.14, 0.27, 0.41, 0.56, 0.71, 0.85]
  const buoyLatOffs = [1.9, -2.1, 2.2, -1.8, 2.0, -1.9]
  const _bPos = new T.Vector3(), _bTan = new T.Vector3(), _bSide = new T.Vector3()
  for (let i = 0; i < buoyUs.length; i++) {
    yachtCurve.getPointAt(buoyUs[i], _bPos)
    yachtCurve.getTangentAt(buoyUs[i], _bTan).normalize()
    _bSide.set(-_bTan.z, 0, _bTan.x).normalize()
    const bx = _bPos.x + _bSide.x * buoyLatOffs[i]
    const bz = _bPos.z + _bSide.z * buoyLatOffs[i]

    const bg = group(root, bx, -1.16, bz)
    bg.rotation.y = atan2(_bTan.x, _bTan.z)
    bg.userData.dynamic = true

    // Floating red-and-white maritime pontoon base sitting cleanly on the water
    const floatRing = new T.Mesh(new T.TorusGeometry(0.95, 0.28, 10, 24), buoyRedMat)
    floatRing.rotation.x = PI / 2
    floatRing.position.y = 0.16
    bg.add(floatRing)
    disc(bg, buoyWhiteMat, 0, 0.26, 0, 0.78, 0.36)
    disc(bg, buoyRedMat, 0, 0.56, 0, 0.62, 0.24)
    disc(bg, buoyWhiteMat, 0, 0.86, 0, 0.42, 0.36)
    // Slim maritime beacon mast
    disc(bg, buoyRedMat, 0, 1.38, 0, 0.11, 0.75)

    // Hovering rotating 5-pointed golden star + orbiting sea-blue glowing halo ring!
    const ringMat = new T.MeshStandardMaterial({
      color: 0xffda46, emissive: 0xffae1e, emissiveIntensity: 1.05, roughness: 0.2, metalness: 0.25
    })
    regNeon(ringMat, 0.7, 2.4)
    const star = new T.Mesh(buoyStarGeo, ringMat)
    star.position.set(0, 2.55, 0)
    bg.add(star)

    const halo = new T.Mesh(new T.TorusGeometry(1.12, 0.085, 8, 28), buoyHaloMat)
    halo.position.set(0, 2.55, 0)
    halo.rotation.x = 0.42
    bg.add(halo)

    // Subtle sea-surface white water-line foam collar around the floating buoy
    const waterCollar = new T.Mesh(
      new T.RingGeometry(1.05, 1.55, 24),
      new T.MeshBasicMaterial({ color: 0xe6fbff, transparent: true, opacity: 0.48, side: T.DoubleSide, depthWrite: false })
    )
    waterCollar.rotation.x = -PI / 2
    waterCollar.position.y = 0.06
    bg.add(waterCollar)

    yachtBuoys.push({
      group: bg,
      star,
      halo,
      ringMat,
      x: bx,
      z: bz,
      hit: false,
      flash: 0
    })
  }

  // =========================================================================
  // 8. WATER PARASAIL (STAMP 16) — TOW BOAT + TAUT CABLE + RAINBOW PARASAIL
  // =========================================================================
  const parasailBoatCurve = new T.CatmullRomCurve3([
    new T.Vector3(-56, -1.15, 114),
    new T.Vector3(-62, -1.15, 128),
    new T.Vector3(-34, -1.15, 141),
    new T.Vector3(2, -1.15, 142),
    new T.Vector3(26, -1.15, 132),
    new T.Vector3(8, -1.15, 119),
    new T.Vector3(-28, -1.15, 115)
  ], true, 'catmullrom', 0.45)

  // Elevated scenic flightCurve exposed for map & trajectory visualization
  const parasailFlightPts = []
  for (let i = 0; i < 16; i++) {
    const f = i / 16
    const p = parasailBoatCurve.getPointAt(f)
    const alt = sin(f * PI) > 0 ? 1.5 + min(1, sin(f * PI) * 2.1) * 30.5 : 1.5
    parasailFlightPts.push(new T.Vector3(p.x, alt, p.z))
  }
  const parasailFlightCurve = new T.CatmullRomCurve3(parasailFlightPts, true, 'catmullrom', 0.45)

  // Towing Speedboat
  const towMoorPos = new T.Vector3(-56.2, -1.12, 112.5)
  const towBoat = group(root, towMoorPos.x, towMoorPos.y, towMoorPos.z)
  towBoat.rotation.y = -0.45
  towBoat.userData.dynamic = true
  box(towBoat, 0xffffff, 0, 0.4, -0.2, 2.2, 0.72, 4.1, 0.18)
  box(towBoat, 0x29d4c4, 0, 0.52, -0.1, 2.3, 0.2, 3.9, 0.06)
  const towBow = new T.Mesh(new T.ConeGeometry(1.15, 1.85, 4), hullWhite)
  towBow.rotation.x = PI / 2
  towBow.rotation.y = PI / 4
  towBow.scale.set(1, 1, 0.44)
  towBow.position.set(0, 0.42, 2.65)
  towBoat.add(towBow)
  box(towBoat, glassMat, 0, 1.02, 0.95, 1.65, 0.5, 0.14, 0.04)
  // Chrome tow pylon on stern
  disc(towBoat, chromeMat, 0, 1.32, -1.9, 0.08, 1.25)
  const towPylonTip = new T.Group()
  towPylonTip.position.set(0, 1.92, -1.9)
  towBoat.add(towPylonTip)

  // Giant Rainbow Inflatable Parasail Canopy + Rigging + 4-Seat Aerial Harness
  const parasailDockPos = new T.Vector3(-55.2, 1.15, 106.8)
  const parasailRig = group(root, parasailDockPos.x, parasailDockPos.y, parasailDockPos.z)
  parasailRig.rotation.y = -0.45
  parasailRig.userData.dynamic = true

  // 9-panel curved rainbow canopy high above the harness (at y = +6.4m)
  const canopyGroup = group(parasailRig, 0, 6.2, -0.35)
  const rainbowCols = [0xff5c7a, 0xff944d, 0xffe052, 0x5ee08a, 0x3ad6f0, 0x5a95ff, 0x9b75ff, 0xff75c8, 0xff5c7a]
  const panelCount = rainbowCols.length
  const arcSpan = PI * 0.76
  const canopyR = 5.4
  for (let i = 0; i < panelCount; i++) {
    const a0 = -arcSpan * 0.5 + (i / panelCount) * arcSpan
    const a1 = -arcSpan * 0.5 + ((i + 1) / panelCount) * arcSpan
    const aMid = (a0 + a1) * 0.5
    const segW = canopyR * (a1 - a0) * 1.06
    const panel = new T.Mesh(
      new T.BoxGeometry(segW, 0.52, 3.6),
      new T.MeshStandardMaterial({ color: rainbowCols[i], roughness: 0.42 })
    )
    panel.position.set(sin(aMid) * canopyR, cos(aMid) * canopyR - canopyR + 1.1, 0)
    panel.rotation.z = -aMid
    panel.castShadow = true
    canopyGroup.add(panel)
  }

  // Suspension cords from canopy down to spreader bar
  const cordVerts = []
  const cordAnchorsX = [-3.6, -2.5, -1.3, -0.4, 0.4, 1.3, 2.5, 3.6]
  for (let i = 0; i < cordAnchorsX.length; i++) {
    const ax = cordAnchorsX[i]
    const aMid = (ax / 4.2) * (arcSpan * 0.45)
    const topY = 6.2 + cos(aMid) * canopyR - canopyR + 0.9
    const botX = ax < 0 ? -0.95 : 0.95
    cordVerts.push(ax, topY, 0.9, botX, 1.55, 0)
    cordVerts.push(ax, topY, -1.2, botX, 1.55, 0)
  }
  const cordGeo = new T.BufferGeometry()
  cordGeo.setAttribute('position', new T.Float32BufferAttribute(cordVerts, 3))
  const cordLines = new T.LineSegments(cordGeo, new T.LineBasicMaterial({ color: 0xf7f2e8 }))
  parasailRig.add(cordLines)

  // Aerial spreader bar & colorful padded multi-seat harness
  box(parasailRig, chromeMat, 0, 1.55, 0, 2.75, 0.1, 0.12, 0.04)
  box(parasailRig, coralMat, 0, 0.35, -0.05, 2.55, 0.16, 0.68, 0.06)
  box(parasailRig, aquaMat, 0, 0.85, -0.34, 2.55, 0.92, 0.12, 0.05)
  for (const sx of [-1.05, 1.05]) {
    disc(parasailRig, ropeMat, sx, 0.96, 0, 0.04, 1.2)
  }
  const parasailTowRing = new T.Group()
  parasailTowRing.position.set(0, 1.55, 0.32)
  parasailRig.add(parasailTowRing)

  const parasailSeatAnchors = []
  const psCoords = [
    [-0.45, 0.45, 0.02],
    [0.45, 0.45, 0.02],
    [-1.08, 0.45, -0.02],
    [1.08, 0.45, -0.02]
  ]
  for (const [px, py, pz] of psCoords) {
    const anc = new T.Group()
    anc.position.set(px, py, pz)
    parasailRig.add(anc)
    parasailSeatAnchors.push(anc)
  }

  // Real dynamic taut tow cable connecting towBoat pylon <-> parasailRig (12 curved catenary segments)
  const CABLE_PTS = 13
  const cablePositions = new Float32Array(CABLE_PTS * 3)
  const cableGeo = new T.BufferGeometry()
  cableGeo.setAttribute('position', new T.BufferAttribute(cablePositions, 3))
  const towCable = new T.Line(cableGeo, new T.LineBasicMaterial({ color: 0xfff3d4 }))
  towCable.frustumCulled = false
  towCable.userData.dynamic = true
  root.add(towCable)

  // =========================================================================
  // 9. POOLED WAKE FOAM & PARASAIL RAINBOW SMOKE PARTICLES
  // =========================================================================
  const foamGeo = new T.SphereGeometry(0.45, 8, 6)
  const wakeMat = new T.MeshBasicMaterial({ color: 0xf0fdff, transparent: true, opacity: 0.72, depthWrite: false })
  const wakePool = Array.from({ length: 52 }, () => {
    const m = new T.Mesh(foamGeo, wakeMat)
    m.visible = false
    m.userData.dynamic = true
    root.add(m)
    return { mesh: m, age: 99, life: 1.0, vx: 0, vy: 0, vz: 0, grav: 4.5, size: 1 }
  })

  function emitWake(origin, count = 2, { speed = 2.4, up = 1.6, size = 0.75, life = 0.9, grav = 4.2 } = {}) {
    let n = 0
    for (const p of wakePool) {
      if (n >= count) break
      if (p.age < p.life) continue
      p.age = 0
      p.life = life * (0.75 + Math.random() * 0.45)
      p.mesh.position.set(
        origin.x + (Math.random() - 0.5) * 1.1,
        origin.y + Math.random() * 0.25,
        origin.z + (Math.random() - 0.5) * 1.1
      )
      const a = Math.random() * tau
      const sp = speed * (0.4 + Math.random() * 0.7)
      p.vx = cos(a) * sp
      p.vz = sin(a) * sp
      p.vy = up * (0.5 + Math.random() * 0.7)
      p.grav = grav
      p.size = size * (0.7 + Math.random() * 0.6)
      p.mesh.visible = true
      n++
    }
  }

  // Rainbow aerial smoke trail pool for parasail F-key
  const smokeCols = [0xff6b94, 0xffbe4f, 0xfff066, 0x5eeea8, 0x56d8ff, 0xc28cff]
  const smokeMats = smokeCols.map(c => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.78, depthWrite: false }))
  const smokePool = Array.from({ length: 54 }, (_, i) => {
    const m = new T.Mesh(foamGeo, smokeMats[i % smokeMats.length])
    m.visible = false
    m.userData.dynamic = true
    root.add(m)
    return { mesh: m, age: 99, life: 1.8, vx: 0, vy: 0, vz: 0, size: 1 }
  })

  function emitSmoke(origin, count = 2) {
    let n = 0
    for (const p of smokePool) {
      if (n >= count) break
      if (p.age < p.life) continue
      p.age = 0
      p.life = 1.65 + Math.random() * 0.65
      p.mesh.position.set(
        origin.x + (Math.random() - 0.5) * 1.2,
        origin.y + (Math.random() - 0.5) * 0.5,
        origin.z + (Math.random() - 0.5) * 1.2
      )
      p.vx = (Math.random() - 0.5) * 1.2
      p.vy = 0.35 + Math.random() * 0.6
      p.vz = (Math.random() - 0.5) * 1.2
      p.size = 0.85 + Math.random() * 0.65
      p.mesh.visible = true
      n++
    }
  }

  // =========================================================================
  // 10. RIDE STATE MACHINES (YACHT + PARASAIL)
  // =========================================================================
  const YACHT_LAP_DURATION = 26.0
  let yachtRiding = false
  let yachtProgress = 0
  let yachtLat = 0
  let yachtBoostTimer = 0
  let yachtBuoysHit = 0
  let yachtElapsed = 0
  let yachtWakeCd = 0

  function startYachtRide() {
    yachtRiding = true
    yachtProgress = 0
    yachtLat = 0
    yachtBoostTimer = 0
    yachtBuoysHit = 0
    yachtElapsed = 0
    for (const b of yachtBuoys) {
      b.hit = false
      b.flash = 0
      b.ringMat.color.setHex(0xffda57)
      b.ringMat.emissive.setHex(0xffb326)
    }
  }

  function stopYachtRide() {
    yachtRiding = false
    yachtBoostTimer = 0
  }

  function triggerHornBoost() {
    yachtBoostTimer = 2.2
    emitWake(yachtGroup.position, 16, { speed: 5.5, up: 4.8, size: 1.05, life: 1.05, grav: 8.5 })
  }

  const PARASAIL_LAP_DURATION = 24.0
  let parasailRiding = false
  let parasailProgress = 0
  let parasailSway = 0
  let parasailAlt = 1.15
  let parasailMaxAlt = 0
  let parasailElapsed = 0
  let parasailSmokeTimer = 0
  let parasailSmokeCd = 0
  let parasailWakeCd = 0

  function startParasailRide() {
    parasailRiding = true
    parasailProgress = 0
    parasailSway = 0
    parasailMaxAlt = 0
    parasailElapsed = 0
    parasailSmokeTimer = 0
  }

  function stopParasailRide() {
    parasailRiding = false
    parasailSmokeTimer = 0
  }

  function triggerSmokeTrail() {
    parasailSmokeTimer = 3.6
  }

  // Reusable scratch vectors
  const _pA = new T.Vector3()
  const _pB = new T.Vector3()
  const _tA = new T.Vector3()
  const _sA = new T.Vector3()
  const _camPos = new T.Vector3()
  const _camLook = new T.Vector3()
  const _pylonW = new T.Vector3()
  const _ringW = new T.Vector3()
  const _forward = new T.Vector3()

  function applyParasailCamera(camera, yawOffset = 0) {
    // Romantic wide aerial vista behind & slightly above the parasail harness
    const heading = parasailRig.rotation.y + (yawOffset || 0)
    const dist = 12.8
    const height = 4.4
    _camPos.set(
      parasailRig.position.x - sin(heading) * dist,
      parasailRig.position.y + height,
      parasailRig.position.z - cos(heading) * dist
    )
    // Strictly prevent camera from dipping near/below ocean surface (y = -1.25)
    _camPos.y = max(1.4, _camPos.y)
    _camLook.set(
      parasailRig.position.x + sin(parasailRig.rotation.y) * 5.0,
      max(0.5, parasailRig.position.y + 1.6),
      parasailRig.position.z + cos(parasailRig.rotation.y) * 5.0
    )
    camera.up.set(0, 1, 0)
    camera.position.copy(_camPos)
    camera.lookAt(_camLook)
  }

  // =========================================================================
  // 11. FLOOR HEIGHT, WALKABILITY & BEACH INTERACTION DISPATCH
  // =========================================================================
  function getFloorHeight(x, z) {
    const yp = queryPierHeight(YACHT_PIER, x, z, 0.16)
    if (yp !== null) return yp
    const pp = queryPierHeight(PARASAIL_PIER, x, z, 0.16)
    if (pp !== null) return pp

    const r = hypot(x, z)
    if (r < BEACH_R_IN - 0.5 || r > BEACH_R_OUT + 0.5) return null
    const th = atan2(z, x)
    if (th < BEACH_THETA_MIN || th > BEACH_THETA_MAX) return null

    if (th >= BOARDWALK_THETA_MIN && th <= BOARDWALK_THETA_MAX && abs(r - BOARDWALK_R) <= BOARDWALK_HALF_W + 0.12) {
      return 0.14
    }
    return max(sandSurfaceY(r), -1.35)
  }

  function isExtendedWalkable(x, z) {
    if (queryPierHeight(YACHT_PIER, x, z, 0.12) !== null) return true
    if (queryPierHeight(PARASAIL_PIER, x, z, 0.12) !== null) return true
    const r = hypot(x, z)
    if (r >= 74.5 && r <= 112.2) {
      const th = atan2(z, x)
      if (th >= 39 * DEG && th <= 141 * DEG) return true
    }
    return false
  }

  function triggerBeachSpot(spotId, playerPos, time) {
    if (spotId === 'beachVolleyball') {
      spikeVolleyball(playerPos)
      const worldBall = new T.Vector3()
      vbBall.getWorldPosition(worldBall)
      return {
        banner: `🏐 漂亮扣球过网！沙滩排球连击得分：${vbState.score} 分 ✨`,
        palLine: '好厉害的一记扣杀！沙滩排球太痛快啦 🏐☀️',
        funKey: 'beachVolleyball',
        sparksAt: worldBall,
        sitNode: null
      }
    }
    if (spotId === 'sandcastle') {
      sandcastleLevel = sandcastleLevel >= 5 ? 1 : sandcastleLevel + 1
      for (let i = 0; i < castleFlags.length; i++) {
        castleFlags[i].visible = i < sandcastleLevel
      }
      return {
        banner: sandcastleLevel === 5
          ? '🏰 终极梦幻五旗大沙堡完工！海鸥都在为你鼓掌啦 🚩✨'
          : `🏰 一起堆高梦幻沙堡，升起第 ${sandcastleLevel} 面缤纷小彩旗！`,
        palLine: '金沙软绵绵的，我们的海滨城堡越来越华丽啦 🏰💛',
        funKey: 'sandcastle',
        sparksAt: new T.Vector3(scCenter.x, scCenter.y + 3.4, scCenter.z),
        sitNode: null
      }
    }
    if (spotId === 'beachSwing') {
      swingExcite = 1.0
      return {
        banner: '🌊 坐上浪漫海景双人秋千，听海风轻柔摇曳 ✨',
        palLine: '荡起来看蔚蓝大海和阳光沙滩，超级治愈呀 🌊💕',
        funKey: 'beachSwing',
        sparksAt: new T.Vector3(swCenter.x, swCenter.y + 2.1, swCenter.z),
        sitNode: swingSitNode
      }
    }
    if (spotId === 'beachLounger') {
      return {
        banner: '⛱️ 在条纹遮阳伞下惬意小憩，晒着暖阳喝冰镇椰汁 🥥',
        palLine: '海风吹得好舒服，这才是满分海岛假期呀 ⛱️☀️',
        funKey: 'beachLounger',
        sparksAt: new T.Vector3(lgCenter.x, lgCenter.y + 1.4, lgCenter.z),
        sitNode: loungerSitNode
      }
    }
    if (spotId === 'beachTiki') {
      return {
        banner: '🥥 干杯！拿到热带茅草吧的冰镇鲜切椰子水 🍹✨',
        palLine: '哇好清甜冰爽！冲浪板打卡架拍照也超好看 🏄‍♂️🥥',
        funKey: 'beachTiki',
        sparksAt: new T.Vector3(tkCenter.x, tkCenter.y + 2.0, tkCenter.z),
        sitNode: null
      }
    }
    return null
  }

  // =========================================================================
  // 12. PER-FRAME UPDATE LOOP
  // =========================================================================
  function update(dt, time, {
    playerPos = null,
    yachtActive = false,
    yachtSteer = 0,
    parasailActive = false,
    parasailSteer = 0,
    isNight = false
  } = {}) {
    const safeDt = min(dt || 0.016, 0.05)

    // Update shoreline wave shader
    shoreUniforms.uTime.value = time
    const nightTarget = isNight ? 1 : 0
    shoreUniforms.uNight.value += (nightTarget - shoreUniforms.uNight.value) * min(1, safeDt * 3)

    // Windsock fluttering in sea breeze
    windsockCone.rotation.y = sin(time * 4.2) * 0.24
    windsockCone.rotation.z = PI / 2 + cos(time * 5.8) * 0.09

    // Swing gentle breeze + excited swinging
    swingExcite = max(0, swingExcite - safeDt * 0.22)
    const swingAmp = 0.14 + swingExcite * 0.34
    swingPivot.rotation.x = sin(time * 2.1) * swingAmp
    swingPivot.updateMatrixWorld(true)

    // Hammocks gentle sway
    for (let i = 0; i < hammockMeshes.length; i++) {
      hammockMeshes[i].rotation.x = PI + sin(time * 1.7 + i * 1.4) * 0.1
    }

    // Sandcastle flags flutter
    for (let i = 0; i < castleFlags.length; i++) {
      if (castleFlags[i].visible) {
        castleFlags[i].rotation.y = sin(time * 4.5 + i * 0.9) * 0.28
      }
    }

    // --- Beach Volleyball physics & player collision bump ---
    let volleyballScored = vbState.justScored
    vbState.justScored = false
    vbState.hitCd = max(0, vbState.hitCd - safeDt)

    if (playerPos && vbState.hitCd <= 0) {
      const worldBall = _pA
      vbBall.getWorldPosition(worldBall)
      if (hypot(playerPos.x - worldBall.x, playerPos.z - worldBall.z) < 1.85 && abs(playerPos.y - worldBall.y) < 2.2) {
        spikeVolleyball(playerPos)
        volleyballScored = true
      }
    }

    // Integrate volleyball gravity, ground bounce, net clearance & court bounds
    vbState.vy -= 14.5 * safeDt
    vbState.x += vbState.vx * safeDt
    vbState.y += vbState.vy * safeDt
    vbState.z += vbState.vz * safeDt
    if (vbState.y < 0.44) {
      vbState.y = 0.44
      if (abs(vbState.vy) > 1.3) {
        vbState.vy = abs(vbState.vy) * 0.56
        vbState.vx *= 0.84
        vbState.vz *= 0.84
      } else {
        vbState.vy = 0
        vbState.vx *= 0.92
        vbState.vz *= 0.92
      }
    }
    if (abs(vbState.x) > 6.1) { vbState.x = Math.sign(vbState.x) * 6.1; vbState.vx *= -0.65 }
    if (abs(vbState.z) > 3.2) { vbState.z = Math.sign(vbState.z) * 3.2; vbState.vz *= -0.65 }
    vbBall.position.set(vbState.x, vbState.y, vbState.z)
    vbBall.rotation.x += vbState.vz * safeDt * 1.4
    vbBall.rotation.z -= vbState.vx * safeDt * 1.4
    vbShadow.position.set(vbState.x, 0.04, vbState.z)
    const shScale = max(0.35, 1 - (vbState.y - 0.44) * 0.14)
    vbShadow.scale.setScalar(shScale)

    // --- Water Yacht update ---
    let yachtLapCompleted = false
    let yachtBuoyJustHit = false
    const isYachtActive = !!(yachtActive || yachtRiding)

    // Animate maritime buoys gently bobbing & swaying on sea waves with spinning 5-point stars & sea-blue halos
    for (let i = 0; i < yachtBuoys.length; i++) {
      const b = yachtBuoys[i]
      b.group.position.y = -1.16 + sin(time * 2.3 + i * 1.1) * 0.12
      b.group.rotation.x = sin(time * 1.9 + i * 1.4) * 0.08
      b.group.rotation.z = cos(time * 1.7 + i * 0.9) * 0.08
      b.star.rotation.y = time * 2.4 + i
      b.star.position.y = 2.55 + sin(time * 3.0 + i) * 0.14
      if (b.halo) {
        b.halo.rotation.z = time * 1.6 + i
        b.halo.rotation.y = -time * 1.1 + i
        b.halo.position.y = b.star.position.y
      }
      if (b.flash > 0) {
        b.flash = max(0, b.flash - safeDt * 1.8)
        b.star.scale.setScalar(1 + b.flash * 0.7)
      } else {
        b.star.scale.setScalar(1)
      }
    }

    if (isYachtActive) {
      if (!yachtRiding) startYachtRide()
      yachtBoostTimer = max(0, yachtBoostTimer - safeDt)
      const speedMult = yachtBoostTimer > 0 ? 1.45 : 1.0
      yachtElapsed += safeDt
      yachtProgress += (safeDt * speedMult) / YACHT_LAP_DURATION

      if (yachtProgress >= 1.0) {
        yachtProgress = 1.0
        yachtLapCompleted = true
        yachtRiding = false
      }

      const u = min(0.9999, max(0, yachtProgress))
      yachtCurve.getPointAt(u, _pA)
      yachtCurve.getTangentAt(u, _tA).normalize()
      _sA.set(-_tA.z, 0, _tA.x).normalize()

      const steerClamped = T.MathUtils.clamp(yachtSteer || 0, -1, 1)
      yachtLat = T.MathUtils.clamp(yachtLat + steerClamped * safeDt * 7.2, -3.4, 3.4)
      // Gently return toward centerline near start/end of lap for clean docking
      const dockBlend = u < 0.08 ? u / 0.08 : u > 0.9 ? (1 - u) / 0.1 : 1
      const effLat = yachtLat * dockBlend

      const targetX = _pA.x + _sA.x * effLat
      const targetZ = _pA.z + _sA.z * effLat
      const moorEase = u < 0.06 ? u / 0.06 : u > 0.94 ? (1 - u) / 0.06 : 1
      const wx = T.MathUtils.lerp(yachtMoorPos.x, targetX, moorEase)
      const wz = T.MathUtils.lerp(yachtMoorPos.z, targetZ, moorEase)
      const bob = sin(time * 4.4) * 0.12
      yachtGroup.position.set(wx, -1.12 + bob, wz)

      const heading = atan2(_tA.x, _tA.z) - steerClamped * 0.16 * dockBlend
      yachtGroup.rotation.order = 'YXZ'
      yachtGroup.rotation.y = heading
      yachtGroup.rotation.x = -(yachtBoostTimer > 0 ? 0.12 : 0.04) + sin(time * 3.8) * 0.05
      yachtGroup.rotation.z = -steerClamped * 0.18 * dockBlend + cos(time * 3.2) * 0.04

      // Spin twin propellers & emit foam wake
      for (const pr of yachtProps) pr.rotation.z += safeDt * (yachtBoostTimer > 0 ? 36 : 22)
      yachtWakeCd -= safeDt
      if (yachtWakeCd <= 0) {
        yachtWakeCd = yachtBoostTimer > 0 ? 0.045 : 0.08
        _pB.set(wx - sin(heading) * 3.4, -1.05, wz - cos(heading) * 3.4)
        emitWake(_pB, yachtBoostTimer > 0 ? 3 : 2, {
          speed: yachtBoostTimer > 0 ? 3.8 : 2.1,
          up: yachtBoostTimer > 0 ? 2.6 : 1.1,
          size: yachtBoostTimer > 0 ? 0.95 : 0.72,
          life: 0.95
        })
      }

      // Check star-ring buoy gates
      for (const b of yachtBuoys) {
        if (!b.hit && hypot(wx - b.x, wz - b.z) < 4.5) {
          b.hit = true
          b.flash = 1.0
          b.ringMat.color.setHex(0x52ffbb)
          b.ringMat.emissive.setHex(0x28e89e)
          yachtBuoysHit++
          yachtBuoyJustHit = true
          emitWake(new T.Vector3(b.x, 0.2, b.z), 10, { speed: 4.5, up: 4.2, size: 0.85, life: 0.9, grav: 7.5 })
        }
      }
    } else {
      // Gracefully moored beside SE pier waiting for guests
      yachtGroup.position.lerp(yachtMoorPos, min(1, safeDt * 3.5))
      yachtGroup.position.y = yachtMoorPos.y + sin(time * 2.2) * 0.08
      yachtGroup.rotation.order = 'YXZ'
      yachtGroup.rotation.y += (yachtMoorYaw - yachtGroup.rotation.y) * min(1, safeDt * 3)
      yachtGroup.rotation.x = sin(time * 1.9) * 0.03
      yachtGroup.rotation.z = cos(time * 2.1) * 0.035
    }
    yachtGroup.updateMatrixWorld(true)

    // --- Water Parasail update ---
    let parasailLapCompleted = false
    const isParasailActive = !!(parasailActive || parasailRiding)

    if (isParasailActive) {
      if (!parasailRiding) startParasailRide()
      parasailElapsed += safeDt
      parasailProgress += safeDt / PARASAIL_LAP_DURATION

      if (parasailProgress >= 1.0) {
        parasailProgress = 1.0
        parasailLapCompleted = true
        parasailRiding = false
      }

      const u = min(0.9999, max(0, parasailProgress))
      parasailBoatCurve.getPointAt(u, _pA)
      parasailBoatCurve.getTangentAt(u, _tA).normalize()
      _sA.set(-_tA.z, 0, _tA.x).normalize()

      // Tow boat smoothly leaves pier, cruises bay, and returns
      const boatEase = u < 0.07 ? u / 0.07 : u > 0.93 ? (1 - u) / 0.07 : 1
      const bx = T.MathUtils.lerp(towMoorPos.x, _pA.x, boatEase)
      const bz = T.MathUtils.lerp(towMoorPos.z, _pA.z, boatEase)
      towBoat.position.set(bx, -1.12 + sin(time * 4.8) * 0.1, bz)
      const boatHeading = atan2(_tA.x, _tA.z)
      towBoat.rotation.order = 'YXZ'
      towBoat.rotation.y = boatHeading
      towBoat.rotation.x = -0.05 + sin(time * 4.2) * 0.04
      towBoat.rotation.z = cos(time * 3.6) * 0.04

      // Tow boat wake
      parasailWakeCd -= safeDt
      if (parasailWakeCd <= 0) {
        parasailWakeCd = 0.08
        _pB.set(bx - sin(boatHeading) * 2.4, -1.06, bz - cos(boatHeading) * 2.4)
        emitWake(_pB, 2, { speed: 2.0, up: 1.0, size: 0.65, life: 0.85 })
      }

      // Altitude envelope: smooth launch 0..0.16 -> soaring 32.0m 0.16..0.82 -> smooth winch landing 0.82..1.0
      let climbFrac = 1.0
      if (u < 0.16) {
        const t = u / 0.16
        climbFrac = t * t * (3 - 2 * t)
      } else if (u > 0.82) {
        const t = (1 - u) / 0.18
        climbFrac = t * t * (3 - 2 * t)
      }
      const thermalWave = sin(time * 1.45) * 0.75 * climbFrac
      parasailAlt = 1.15 + climbFrac * 30.85 + thermalWave
      parasailMaxAlt = max(parasailMaxAlt, parasailAlt)

      // Smooth player aerial sway control
      const steerC = T.MathUtils.clamp(parasailSteer || 0, -1, 1)
      parasailSway = T.MathUtils.clamp(parasailSway + steerC * safeDt * 6.5, -4.5, 4.5)
      if (abs(steerC) < 0.05) parasailSway *= max(0, 1 - safeDt * 1.5)

      // Parasail trails behind the tow boat on the taut tow line
      const trailDist = 6.5 + climbFrac * 15.5
      const airX = bx - _tA.x * trailDist + _sA.x * parasailSway * climbFrac
      const airZ = bz - _tA.z * trailDist + _sA.z * parasailSway * climbFrac
      const dockBlend = u < 0.12 ? u / 0.12 : u > 0.86 ? (1 - u) / 0.14 : 1
      const px = T.MathUtils.lerp(parasailDockPos.x, airX, dockBlend)
      const pz = T.MathUtils.lerp(parasailDockPos.z, airZ, dockBlend)

      parasailRig.position.set(px, parasailAlt, pz)
      parasailRig.rotation.order = 'YXZ'
      parasailRig.rotation.y = boatHeading + steerC * 0.14 * climbFrac
      parasailRig.rotation.z = -steerC * 0.22 * climbFrac + sin(time * 1.6) * 0.04
      parasailRig.rotation.x = -0.06 * climbFrac + cos(time * 1.3) * 0.03

      // Optional F-key rainbow aerial smoke trail
      if (parasailSmokeTimer > 0) {
        parasailSmokeTimer = max(0, parasailSmokeTimer - safeDt)
        parasailSmokeCd -= safeDt
        if (parasailSmokeCd <= 0) {
          parasailSmokeCd = 0.055
          emitSmoke(parasailRig.position, 2)
        }
      }
    } else {
      // Idle docked state: tow boat gently bobs, rainbow canopy floats ready over SW dock
      towBoat.position.lerp(towMoorPos, min(1, safeDt * 3))
      towBoat.position.y = towMoorPos.y + sin(time * 2.1 + 0.7) * 0.08
      towBoat.rotation.set(sin(time * 1.8) * 0.03, -0.45, cos(time * 2.0) * 0.03)

      parasailRig.position.lerp(parasailDockPos, min(1, safeDt * 3))
      parasailAlt = parasailDockPos.y + 0.25 + sin(time * 2.0) * 0.18
      parasailRig.position.y = parasailAlt
      parasailRig.rotation.set(0, -0.45 + sin(time * 0.9) * 0.06, sin(time * 1.5) * 0.05)
    }

    towBoat.updateMatrixWorld(true)
    parasailRig.updateMatrixWorld(true)

    // Update taut catenary tow cable vertices between tow boat pylon & parasail tow ring
    towPylonTip.getWorldPosition(_pylonW)
    parasailTowRing.getWorldPosition(_ringW)
    const sag = isParasailActive ? 1.4 : 0.45
    for (let i = 0; i < CABLE_PTS; i++) {
      const f = i / (CABLE_PTS - 1)
      const cx = T.MathUtils.lerp(_pylonW.x, _ringW.x, f)
      const cy = T.MathUtils.lerp(_pylonW.y, _ringW.y, f) - sin(f * PI) * sag
      const cz = T.MathUtils.lerp(_pylonW.z, _ringW.z, f)
      cablePositions[i * 3] = cx
      cablePositions[i * 3 + 1] = cy
      cablePositions[i * 3 + 2] = cz
    }
    cableGeo.attributes.position.needsUpdate = true

    // Update wake foam particles
    for (const p of wakePool) {
      if (p.age >= p.life) continue
      p.age += safeDt
      if (p.age >= p.life) { p.mesh.visible = false; continue }
      p.vy -= p.grav * safeDt
      p.mesh.position.x += p.vx * safeDt
      p.mesh.position.y = max(-1.18, p.mesh.position.y + p.vy * safeDt)
      p.mesh.position.z += p.vz * safeDt
      const frac = 1 - p.age / p.life
      p.mesh.scale.setScalar(p.size * (0.45 + (1 - frac) * 1.15) * max(0.05, frac))
    }

    // Update rainbow parasail smoke particles
    for (const p of smokePool) {
      if (p.age >= p.life) continue
      p.age += safeDt
      if (p.age >= p.life) { p.mesh.visible = false; continue }
      p.mesh.position.x += p.vx * safeDt
      p.mesh.position.y += p.vy * safeDt
      p.mesh.position.z += p.vz * safeDt
      const frac = 1 - p.age / p.life
      p.mesh.scale.setScalar(p.size * (0.65 + (1 - frac) * 1.65) * max(0.05, frac))
    }

    return {
      yachtLapCompleted,
      yachtBuoyJustHit,
      yachtProgress: isYachtActive ? min(1, yachtProgress) : 0,
      parasailLapCompleted,
      parasailAlt,
      parasailProgress: isParasailActive ? min(1, parasailProgress) : 0,
      volleyballScored
    }
  }

  // Expose full Contract B1 handle
  return {
    root,
    solidCircles,
    platforms,
    isExtendedWalkable,
    getFloorHeight,
    beachSpots,
    triggerBeachSpot,
    yacht: {
      boardPos: new T.Vector3(55.0, 0.55, 106.5),
      boardR: 5.5,
      exitPos: new T.Vector3(53.8, 0.58, 104.2),
      seatAnchors: yachtSeatAnchors,
      cruiseCurve: yachtCurve,
      startRide: startYachtRide,
      stopRide: stopYachtRide,
      triggerHornBoost,
      getProgress: () => (yachtRiding ? min(1, yachtProgress) : 0),
      getSummary: () => ({
        duration: Number(max(1, yachtElapsed || YACHT_LAP_DURATION).toFixed(1)),
        buoysHit: yachtBuoysHit,
        totalBuoys: yachtBuoys.length
      })
    },
    parasail: {
      boardPos: new T.Vector3(-55.0, 0.55, 106.5),
      boardR: 5.5,
      exitPos: new T.Vector3(-53.8, 0.58, 104.2),
      seatAnchors: parasailSeatAnchors,
      flightCurve: parasailFlightCurve,
      startRide: startParasailRide,
      stopRide: stopParasailRide,
      triggerSmokeTrail,
      applyCamera: applyParasailCamera,
      getProgress: () => (parasailRiding ? min(1, parasailProgress) : 0),
      getSummary: () => ({
        duration: Number(max(1, parasailElapsed || PARASAIL_LAP_DURATION).toFixed(1)),
        maxAlt: Math.round(max(32, parasailMaxAlt))
      })
    },
    update
  }
}
