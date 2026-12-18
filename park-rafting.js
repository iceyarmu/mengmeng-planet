import * as T from 'three'
import { group, box, disc, ball, paint } from './art.js'
import { createInstancedBatch } from './world-stream.js'

const { sin, cos, PI, hypot, max, min, abs, atan2 } = Math
const tau = PI * 2

const RIVER_VERT = `
  varying vec2 vUv;
  varying float vSlope;
  attribute float aSlope;
  void main(){
    vUv = uv;
    vSlope = aSlope;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const RIVER_FRAG = `
  varying vec2 vUv;
  varying float vSlope;
  uniform float uTime;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  void main(){
    float flow = uTime * (1.35 + vSlope * 1.4);
    float n1 = noise(vec2(vUv.x * 5.0, vUv.y * 55.0 - flow));
    float n2 = noise(vec2(vUv.x * 11.0 + 1.7, vUv.y * 110.0 - flow * 1.65));
    float edge = abs(vUv.x - 0.5) * 2.0;
    vec3 shallow = vec3(0.22, 0.86, 0.84);
    vec3 deep = vec3(0.08, 0.54, 0.78);
    vec3 col = mix(deep, shallow, smoothstep(0.2, 0.95, edge) * 0.65 + n1 * 0.25);
    // White rapid foam along banks & steep chutes (preserve vibrant turquoise streaks!)
    float bankFoam = smoothstep(0.74, 0.98, edge) * (0.48 + 0.42 * n2);
    float rapidFoam = smoothstep(0.48, 0.86, n1 * 0.52 + n2 * 0.48 + vSlope * 0.34) * (0.24 + min(0.56, vSlope * 0.46));
    float glint = smoothstep(0.78, 0.96, n2) * 0.28;
    col = mix(col, vec3(0.92, 0.99, 1.0), clamp(bankFoam + rapidFoam + glint, 0.0, 0.82));
    gl_FragColor = vec4(col, 0.94);
    #include <colorspace_fragment>
  }
`

const WATERFALL_FRAG = `
  varying vec2 vUv;
  uniform float uTime;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  void main(){
    float n1 = noise(vec2(vUv.x * 7.0, vUv.y * 8.0 + uTime * 3.8));
    float n2 = noise(vec2(vUv.x * 16.0, vUv.y * 14.0 + uTime * 5.4));
    vec3 col = mix(vec3(0.25, 0.82, 0.95), vec3(0.95, 1.0, 1.0), smoothstep(0.32, 0.82, n1 * 0.6 + n2 * 0.4));
    float alpha = 0.72 + 0.22 * n2;
    alpha *= smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`

export function buildRiverRafting(world, registerNeon) {
  const root = group(world)

  // ===== 1. Closed 3D Canyon River Centerline (x in [33, 90], z in [-88, -41]) =====
  const ctrl = [
    new T.Vector3(34.2, 0.65, -41.5),  // 0: Boarding Wooden Dock Lagoon
    new T.Vector3(33.2, 0.65, -50.0),  // 1: Enter Lift Flume
    new T.Vector3(35.0, 4.4, -60.5),   // 2: Conveyor Water Lift climbing
    new T.Vector3(39.5, 9.4, -72.5),   // 3: High Lift
    new T.Vector3(47.0, 11.4, -82.5),  // 4: Upper Canyon Summit Pool
    new T.Vector3(60.5, 11.2, -87.0),  // 5: Turquoise Gorge Vista
    new T.Vector3(75.5, 10.4, -84.0),  // 6: Rapids Entrance
    new T.Vector3(86.5, 9.4, -73.0),   // 7: Rapids Bend 1
    new T.Vector3(81.5, 8.6, -61.0),   // 8: S-Bend Slalom
    new T.Vector3(87.5, 7.8, -48.5),   // 9: Rapids Bend 2
    new T.Vector3(77.5, 7.3, -40.5),   // 10: Glowing Crystal Mushroom Cave
    new T.Vector3(66.5, 7.1, -43.5),   // 11: Cave Exit & Waterfall Crest
    new T.Vector3(58.5, 6.5, -49.0),   // 12: Plunge Lip!
    new T.Vector3(51.8, 2.3, -47.8),   // 13: 10m Steep Waterfall Plunge!
    new T.Vector3(45.2, 0.65, -45.0),  // 14: Splashdown Pool under Suspension Bridge!
    new T.Vector3(39.8, 0.65, -42.2)   // 15: Gentle Return to Dock
  ]

  const curve = new T.CatmullRomCurve3(ctrl, true, 'catmullrom', 0.45)
  const riverLen = curve.getLength()
  const SEGS = 280
  const halfW = 3.55

  // ===== 2. Extruded Grounded Canyon Trough + Flowing GLSL Water Surface (ZERO floating!) =====
  const waterPos = [], waterUvs = [], waterSlopes = [], waterIdx = []
  const bankPos = [], bankNorm = [], bankIdx = []
  const up = new T.Vector3(0, 1, 0)
  const side = new T.Vector3()
  const samples = []

  for (let i = 0; i <= SEGS; i++) {
    const u = (i % SEGS) / SEGS
    const p = curve.getPointAt(u)
    const tang = curve.getTangentAt(u).normalize()
    side.set(-tang.z, 0, tang.x).normalize()
    const slope = max(0, -tang.y * 2.6) // steeper drop => higher foam!
    samples.push({ p: p.clone(), tang: tang.clone(), side: side.clone(), slope, u })

    // Water ribbon vertices (left & right edge)
    const wl = p.clone().addScaledVector(side, -halfW)
    const wr = p.clone().addScaledVector(side, halfW)
    waterPos.push(wl.x, wl.y, wl.z, wr.x, wr.y, wr.z)
    waterUvs.push(0, i / SEGS, 1, i / SEGS)
    waterSlopes.push(slope, slope)

    // Grounded U-shaped canyon stone embankment extending all the way down to y = -0.35!
    const bankOuter = halfW + 1.55
    const bankRim = halfW + 0.2
    const rimH = p.y + 0.85
    const bedH = max(-0.2, p.y - 0.55)
    // Cross-section profile (6 verts per slice): outerLBase, rimL, bedL, bedR, rimR, outerRBase
    const ptsSlice = [
      [p.x - side.x * (bankOuter + 1.4), -0.3, p.z - side.z * (bankOuter + 1.4)],
      [p.x - side.x * bankRim, rimH, p.z - side.z * bankRim],
      [p.x - side.x * (halfW - 0.4), bedH, p.z - side.z * (halfW - 0.4)],
      [p.x + side.x * (halfW - 0.4), bedH, p.z + side.z * (halfW - 0.4)],
      [p.x + side.x * bankRim, rimH, p.z + side.z * bankRim],
      [p.x + side.x * (bankOuter + 1.4), -0.3, p.z + side.z * (bankOuter + 1.4)]
    ]
    for (const v of ptsSlice) bankPos.push(v[0], v[1], v[2])
  }

  for (let i = 0; i < SEGS; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3
    waterIdx.push(a, c, b, b, c, d)
    const o0 = i * 6, o1 = (i + 1) * 6
    // Outward-and-upward winding for solid grounded canyon embankment!
    for (let k = 0; k < 5; k++) {
      bankIdx.push(o0 + k, o0 + k + 1, o1 + k, o0 + k + 1, o1 + k + 1, o1 + k)
    }
  }

  const waterGeo = new T.BufferGeometry()
  waterGeo.setAttribute('position', new T.Float32BufferAttribute(waterPos, 3))
  waterGeo.setAttribute('uv', new T.Float32BufferAttribute(waterUvs, 2))
  waterGeo.setAttribute('aSlope', new T.Float32BufferAttribute(waterSlopes, 1))
  waterGeo.setIndex(waterIdx)
  waterGeo.computeVertexNormals()

  const riverUniforms = { uTime: { value: 0 } }
  const waterMat = new T.ShaderMaterial({
    vertexShader: RIVER_VERT,
    fragmentShader: RIVER_FRAG,
    uniforms: riverUniforms,
    transparent: true,
    side: T.DoubleSide
  })
  const riverMesh = new T.Mesh(waterGeo, waterMat)
  riverMesh.renderOrder = 2
  root.add(riverMesh)

  const bankGeo = new T.BufferGeometry()
  bankGeo.setAttribute('position', new T.Float32BufferAttribute(bankPos, 3))
  bankGeo.setIndex(bankIdx)
  bankGeo.computeVertexNormals()
  const bankMat = new T.MeshStandardMaterial({ color: 0xc57d52, roughness: 0.88, flatShading: true })
  const bankMesh = new T.Mesh(bankGeo, bankMat)
  bankMesh.castShadow = bankMesh.receiveShadow = true
  root.add(bankMesh)

  // ===== 3. Towering Layered Terracotta Canyon Cliffs, Rock Boulders, Palms & Crystal Cave =====
  const rockGeo = new T.DodecahedronGeometry(1, 1)
  const rockItems = []
  const rockColors = [0xd48354, 0xc36c45, 0xe09b64, 0xa86446, 0x86b868]

  // Canyon cliff clusters flanking the upper gorge & splashdown canyon (carefully outside river width!)
  for (let i = 28; i < SEGS - 25; i += 9) {
    const s = samples[i]
    for (const dir of [-1, 1]) {
      // Keep south-west boarding dock side open
      const rx = s.p.x + s.side.x * dir * (halfW + 4.4 + (i % 3) * 1.4)
      const rz = s.p.z + s.side.z * dir * (halfW + 4.4 + (i % 3) * 1.4)
      if (rx < 36 && rz > -45) continue
      // Don't block nearby river segments!
      let tooClose = false
      for (let j = 0; j < SEGS; j += 8) {
        if (hypot(rx - samples[j].p.x, rz - samples[j].p.z) < halfW + 2.6) { tooClose = true; break }
      }
      if (tooClose) continue
      const h = max(3.5, s.p.y + 3.2 + (i % 4) * 1.8)
      rockItems.push({
        x: rx, y: h * 0.42, z: rz,
        rx: (i % 5) * 0.12, ry: i * 0.7, rz: (i % 3) * 0.1,
        sx: 3.6 + (i % 3) * 1.1, sy: h * 0.58, sz: 3.4 + (i % 2) * 1.3,
        color: rockColors[(i + (dir > 0 ? 1 : 0)) % rockColors.length]
      })
    }
  }
  // Dramatic central mountain plateau filling the core of the canyon ring (59, -64)
  const centralPeaks = [
    [59, 8.0, -66, 13.5, 9.5, 11.5, 0xc97349],
    [66, 10.2, -62, 10.5, 11.5, 9.5, 0xd88856],
    [54, 6.2, -60, 8.8, 7.2, 8.2, 0xb86642],
    [63, 14.2, -66, 6.5, 3.2, 6.2, 0x67b85c] // Lush green canyon mesa top!
  ]
  for (const [x, y, z, sx, sy, sz, color] of centralPeaks) {
    rockItems.push({ x, y, z, sx, sy, sz, color })
  }
  root.add(createInstancedBatch(rockGeo, new T.MeshStandardMaterial({ roughness: 0.88, flatShading: true }), rockItems, { castShadow: true, receiveShadow: true }))

  // Tropical Palm Trees crowning the canyon rims (InstancedMesh)
  const palmTrunks = [], palmFronds = []
  const palmSpots = [
    [42, 11.5, -86], [54, 11.5, -90], [72, 10.5, -89], [89, 9.5, -80],
    [92, 8.2, -55], [60, 15.2, -67], [67, 15.0, -64], [52, 11.0, -56], [42, 1.0, -36]
  ]
  for (let i = 0; i < palmSpots.length; i++) {
    const [px, py, pz] = palmSpots[i]
    palmTrunks.push({ x: px, y: py + 2.6, z: pz, rz: (i % 2 ? 0.14 : -0.14), sx: 0.28, sy: 5.2, sz: 0.28 })
    for (let f = 0; f < 5; f++) {
      const a = f * tau / 5 + i
      palmFronds.push({
        x: px + cos(a) * 1.45, y: py + 5.1, z: pz + sin(a) * 1.45,
        rx: 0.45, ry: -a, rz: 0, sx: 0.65, sy: 0.12, sz: 2.35
      })
    }
  }
  root.add(createInstancedBatch(new T.CylinderGeometry(0.75, 1.15, 1, 8), new T.MeshStandardMaterial({ color: 0x9b5a34, roughness: 0.85 }), palmTrunks, { castShadow: true }))
  root.add(createInstancedBatch(new T.SphereGeometry(0.55, 8, 6), new T.MeshStandardMaterial({ color: 0x3cb85e, roughness: 0.7 }), palmFronds, { castShadow: true }))

  // ===== 4. Glowing Crystal Mushroom Cave Tunnel (u in [0.60, 0.72]) =====
  const caveColors = [0x3fe0ff, 0x9e6bff, 0xff6fb5, 0x4ef5b8]
  for (let k = 0; k < 7; k++) {
    const idx = Math.floor((0.605 + k * 0.017) * SEGS)
    const s = samples[idx]
    const archGroup = group(root, s.p.x, s.p.y, s.p.z)
    archGroup.rotation.y = atan2(s.tang.x, s.tang.z)
    const rockArch = new T.Mesh(
      new T.TorusGeometry(halfW + 0.9, 1.35, 7, 18, PI),
      new T.MeshStandardMaterial({ color: 0x5c4775, roughness: 0.85, flatShading: true })
    )
    rockArch.position.y = 0.2
    archGroup.add(rockArch)
    // Glowing hanging crystals inside the cave!
    const col = caveColors[k % caveColors.length]
    const cryMat = new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.9, roughness: 0.2 })
    registerNeon(cryMat, 0.7, 2.2)
    for (const ang of [0.9, 1.57, 2.24]) {
      const cry = new T.Mesh(new T.OctahedronGeometry(0.45, 0), cryMat)
      cry.position.set(cos(ang) * (halfW - 0.1), sin(ang) * (halfW - 0.1), 0)
      cry.scale.set(0.7, 1.5, 0.7)
      archGroup.add(cry)
    }
  }

  // ===== 5. Grand Cascading Waterfalls + Wooden Suspension Bridge over Splashdown Pool =====
  const waterfallUniforms = { uTime: { value: 0 } }
  const waterfallMat = new T.ShaderMaterial({
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: WATERFALL_FRAG,
    uniforms: waterfallUniforms,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false
  })
  // Main scenic cliff waterfall pouring from central mountain mesa into Splashdown Lagoon
  const mainFalls = new T.Mesh(new T.PlaneGeometry(8.2, 12.2, 1, 1), waterfallMat)
  mainFalls.position.set(52.2, 6.6, -54.0)
  mainFalls.rotation.y = -0.42
  mainFalls.renderOrder = 3
  root.add(mainFalls)
  // Secondary side waterfall curtain
  const sideFalls = new T.Mesh(new T.PlaneGeometry(5.2, 8.0), waterfallMat)
  sideFalls.position.set(47.2, 4.6, -55.2)
  sideFalls.rotation.y = 0.22
  sideFalls.renderOrder = 3
  root.add(sideFalls)

  // Wooden Suspension Bridge arching over the Splashdown Pool (sample ~0.87)
  const brSample = samples[Math.floor(0.875 * SEGS)]
  const bridge = group(root, brSample.p.x, brSample.p.y, brSample.p.z)
  bridge.rotation.y = atan2(brSample.tang.x, brSample.tang.z)
  for (const s of [-1, 1]) {
    disc(bridge, 0x8a4b2b, s * (halfW + 1.1), 2.5, 0, 0.24, 5.4)
    ball(bridge, 0xffd25a, s * (halfW + 1.1), 5.3, 0, 0.34)
  }
  box(bridge, 0xc77742, 0, 3.85, 0, (halfW + 1.2) * 2, 0.26, 2.2, 0.06)
  for (const zOff of [-1.0, 1.0]) {
    box(bridge, 0xfff0cc, 0, 4.75, zOff, (halfW + 1.2) * 2, 0.14, 0.14, 0.03)
  }

  // Spinning white-foam whirlpools on the river surface
  const whirlpools = []
  const whirlTex = paint(c => {
    c.clearRect(0, 0, 512, 512)
    c.translate(256, 256)
    c.strokeStyle = 'rgba(235,252,255,0.85)'
    c.lineWidth = 18
    c.lineCap = 'round'
    for (let arm = 0; arm < 3; arm++) {
      c.beginPath()
      for (let t = 0; t < 40; t++) {
        const a = arm * tau / 3 + t * 0.22
        const r = 20 + t * 5.2
        if (t === 0) c.moveTo(cos(a) * r, sin(a) * r)
        else c.lineTo(cos(a) * r, sin(a) * r)
      }
      c.stroke()
    }
  })
  const whirlMat = new T.MeshBasicMaterial({ map: whirlTex, transparent: true, opacity: 0.72, depthWrite: false })
  for (const wu of [0.46, 0.56, 0.87]) {
    const ws = samples[Math.floor(wu * SEGS)]
    const wm = new T.Mesh(new T.PlaneGeometry(4.6, 4.6), whirlMat)
    wm.rotation.x = -PI / 2
    wm.position.set(ws.p.x, ws.p.y + 0.06, ws.p.z)
    wm.renderOrder = 4
    root.add(wm)
    whirlpools.push(wm)
  }

  // ===== 6. Safe Spacious Boarding Wooden Dock (28.2, 0, -35.8) — cleanly outside river edge! =====
  const dock = group(root, 28.2, 0, -35.8)
  dock.rotation.y = 0.62
  box(dock, 0xc77a42, 0, 0.26, 0, 7.6, 0.52, 4.0, 0.08)
  box(dock, 0xfff1cf, 0, 0.55, 1.85, 7.6, 0.12, 0.3, 0.04)
  // Cozy bamboo/wood shelter roof + glowing lanterns + Rafting Sign on landward edge
  for (const sx of [-3.2, 3.2]) {
    disc(dock, 0x8f4e2b, sx, 2.2, 1.4, 0.16, 4.0)
    const lanMat = new T.MeshStandardMaterial({ color: 0xffe484, emissive: 0xffa634, emissiveIntensity: 0.8 })
    registerNeon(lanMat, 0.6, 2.0)
    const lan = new T.Mesh(new T.SphereGeometry(0.32, 10, 8), lanMat)
    lan.position.set(sx, 3.6, 1.4)
    dock.add(lan)
  }
  box(dock, 0x26b5a5, 0, 4.35, 1.4, 7.4, 0.34, 2.0, 0.1)
  const rSignTex = paint(c => {
    c.fillStyle = '#0e526b'; c.fillRect(0, 0, 512, 256)
    c.strokeStyle = '#5cf0e8'; c.lineWidth = 14; c.strokeRect(12, 12, 488, 232)
    c.fillStyle = '#ffe56b'; c.font = 'bold 58px "Microsoft YaHei", sans-serif'
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText('🌊 翡翠峡谷大漂流', 256, 98)
    c.fillStyle = '#c2fbff'; c.font = 'bold 34px "Microsoft YaHei", sans-serif'
    c.fillText('急流险滩 · 溶洞 · 10米瀑布俯冲', 256, 180)
  })
  const rSign = new T.Mesh(
    new T.BoxGeometry(5.4, 1.65, 0.24),
    new T.MeshStandardMaterial({ map: rSignTex, roughness: 0.35 })
  )
  rSign.position.set(0, 5.2, 1.4)
  dock.add(rSign)

  const dockPlatforms = [
    { x: 28.2, z: -35.8, w: 7.4, d: 4.4, h: 0.52 }
  ]

  // ===== 7. 6-Seat Rainbow Inflatable Raft =====
  const raft = group(root, 34.2, 0.72, -41.5)
  raft.userData.dynamic = true
  const raftRingMat = new T.MeshStandardMaterial({ color: 0xff5a52, roughness: 0.38 })
  const raftTube = new T.Mesh(new T.TorusGeometry(1.75, 0.46, 12, 28), raftRingMat)
  raftTube.rotation.x = PI / 2
  raftTube.position.y = 0.44
  raftTube.castShadow = true
  raft.add(raftTube)
  // Striped colorful buoyancy bumper patches around the rim
  const patchCols = [0xffcf3d, 0x35d4c5, 0x5da4ff, 0xff7ca8, 0xffcf3d, 0x35d4c5]
  const seatAnchors = []
  for (let i = 0; i < 6; i++) {
    const a = i * tau / 6
    const p = new T.Mesh(new T.SphereGeometry(0.42, 10, 8), new T.MeshStandardMaterial({ color: patchCols[i], roughness: 0.35 }))
    p.position.set(cos(a) * 1.78, 0.56, sin(a) * 1.78)
    p.scale.set(1.1, 0.75, 1.1)
    raft.add(p)
    // Seat inside the circular raft
    const seat = new T.Group()
    seat.position.set(cos(a) * 0.92, 0.34, sin(a) * 0.92)
    seat.rotation.y = atan2(-cos(a), -sin(a))
    raft.add(seat)
    seatAnchors.push(seat)
  }
  disc(raft, 0x2a7696, 0, 0.24, 0, 1.65, 0.2)
  disc(raft, 0xffd25a, 0, 0.38, 0, 0.52, 0.24) // Center grab hub

  // ===== 8. Splashdown Spray & Continuous Waterfall Mist Particle Pool =====
  const mistGeo = new T.SphereGeometry(0.42, 8, 6)
  const mistMat = new T.MeshBasicMaterial({ color: 0xebfcff, transparent: true, opacity: 0.72, depthWrite: false })
  const sprayPool = Array.from({ length: 48 }, () => {
    const m = new T.Mesh(mistGeo, mistMat)
    m.visible = false
    m.userData.dynamic = true
    root.add(m)
    return { mesh: m, age: 99, life: 1.2, vx: 0, vy: 0, vz: 0, grav: 12, size: 1 }
  })

  function emitSpray(origin, count = 16, { speed = 5.5, upSpd = 7.5, size = 1.1, life = 1.15 } = {}) {
    let n = 0
    for (const sp of sprayPool) {
      if (n >= count) break
      if (sp.age < sp.life) continue
      sp.age = 0
      sp.life = life * (0.7 + Math.random() * 0.5)
      sp.mesh.position.set(origin.x + (Math.random() - 0.5) * 1.6, origin.y + 0.35, origin.z + (Math.random() - 0.5) * 1.6)
      const a = Math.random() * tau
      const spd = speed * (0.4 + Math.random() * 0.8)
      sp.vx = cos(a) * spd
      sp.vz = sin(a) * spd
      sp.vy = upSpd * (0.65 + Math.random() * 0.6)
      sp.grav = 11.5
      sp.size = size * (0.65 + Math.random() * 0.65)
      sp.mesh.visible = true
      n++
    }
  }

  // ===== 9. Rafting Ride Physics & Splashdown Climax =====
  let raftU = 0.01
  let lateralOffset = 0
  let raftSpin = 0
  let rideActive = false
  let splashedThisLap = false
  let lapCompleted = false
  let mistTimer = 0
  let splashBurstCallback = null

  function startRide(onBigSplash) {
    rideActive = true
    raftU = 0.01
    lateralOffset = 0
    splashedThisLap = false
    lapCompleted = false
    splashBurstCallback = onBigSplash || null
  }

  function stopRide() {
    rideActive = false
  }

  function triggerWaterFight() {
    emitSpray(raft.position, 22, { speed: 6.2, upSpd: 7.4, size: 1.0, life: 0.95 })
  }

  const _curPos = new T.Vector3()
  const _curTan = new T.Vector3()
  const _curSide = new T.Vector3()

  function update(dt, time, steerInput = 0, playerPos = null) {
    riverUniforms.uTime.value = time
    waterfallUniforms.uTime.value = time

    // Rotate whirlpools
    for (let i = 0; i < whirlpools.length; i++) {
      whirlpools[i].rotation.z = time * (i % 2 ? 2.4 : -2.6)
    }

    // Distance check for ambient waterfall mist particles (save CPU when player is far away)
    const nearDist = playerPos ? hypot(playerPos.x - 53, playerPos.z + 52) : 20
    if (nearDist < 85) {
      mistTimer -= dt
      if (mistTimer <= 0) {
        mistTimer = 0.14
        emitSpray(new T.Vector3(52.5, 0.85, -52.5), 2, { speed: 2.2, upSpd: 3.4, size: 1.4, life: 1.35 })
      }
    }

    // Sample current river segment
    const f = ((raftU % 1) + 1) % 1
    const idx = Math.floor(f * SEGS) % SEGS
    const s = samples[idx]
    const isLift = f > 0.04 && f < 0.25
    const isPlunge = f > 0.77 && f < 0.87
    const isRapids = (f > 0.36 && f < 0.62) || isPlunge

    // Speed profile: steady conveyor climb, lively canyon rapids, thrilling 10m plunge!
    let speed = isLift ? 5.8 : isPlunge ? 15.8 : isRapids ? 9.6 : 6.4
    if (!rideActive) speed *= 0.72

    const prevU = raftU
    raftU = (raftU + (speed * dt) / riverLen) % 1

    // Trigger HUGE Splashdown Climax at the bottom of the 10m waterfall drop!
    if (f > 0.845 && f < 0.885 && !splashedThisLap) {
      splashedThisLap = true
      emitSpray(raft.position, 32, { speed: 7.2, upSpd: 9.8, size: 1.35, life: 1.3 })
      if (rideActive) splashBurstCallback?.()
    }
    if (f < 0.15) splashedThisLap = false
    if (rideActive && prevU > 0.88 && raftU < 0.15) {
      lapCompleted = true
    }

    // Smooth lateral steering inside river width (WASD / joystick paddle!)
    const targetLat = rideActive ? T.MathUtils.clamp(lateralOffset + steerInput * dt * 3.8, -2.0, 2.0) : sin(time * 0.9) * 0.8
    lateralOffset += (targetLat - lateralOffset) * min(1, dt * 6)

    // Continuous curve sample for butter-smooth raft motion
    curve.getPointAt(raftU, _curPos)
    curve.getTangentAt(raftU, _curTan).normalize()
    _curSide.set(-_curTan.z, 0, _curTan.x).normalize()

    const bob = sin(time * (isRapids ? 7.5 : 3.6)) * (isRapids ? 0.16 : 0.07)
    raft.position.copy(_curPos).addScaledVector(_curSide, lateralOffset)
    raft.position.y += 0.12 + bob

    // Raft spin + wave pitch & roll
    raftSpin += dt * (isPlunge ? 1.8 : isRapids ? 1.15 : 0.35)
    const slopePitch = -Math.asin(T.MathUtils.clamp(_curTan.y, -0.85, 0.85))
    const heading = atan2(_curTan.x, _curTan.z)
    raft.rotation.order = 'YXZ'
    raft.rotation.y = heading + raftSpin
    raft.rotation.x = slopePitch * cos(raftSpin) + sin(time * 6.2) * (isRapids ? 0.14 : 0.04)
    raft.rotation.z = -slopePitch * sin(raftSpin) + cos(time * 5.4) * (isRapids ? 0.16 : 0.05)

    // Rapids spray kick-up while riding fast
    if (rideActive && isRapids && Math.random() < dt * 7) {
      emitSpray(raft.position, 2, { speed: 3.2, upSpd: 3.8, size: 0.72, life: 0.7 })
    }

    // Update spray/mist particles
    for (const sp of sprayPool) {
      if (sp.age >= sp.life) continue
      sp.age += dt
      if (sp.age >= sp.life) { sp.mesh.visible = false; continue }
      sp.vy -= sp.grav * dt
      sp.mesh.position.x += sp.vx * dt
      sp.mesh.position.y += sp.vy * dt
      sp.mesh.position.z += sp.vz * dt
      const frac = 1 - sp.age / sp.life
      sp.mesh.scale.setScalar(sp.size * (0.4 + (1 - frac) * 0.9))
    }

    return {
      raftPos: raft.position,
      isPlunge,
      isRapids,
      lapCompleted,
      nearFactor: max(0, 1 - nearDist / 58)
    }
  }

  return {
    root,
    raft,
    seatAnchors,
    dockPlatforms,
    riverCurve: curve,
    exitPos: new T.Vector3(27.8, 0.56, -35.2), // Wide safe wooden dock landing!
    startRide,
    stopRide,
    triggerWaterFight,
    setProgress: (u) => { raftU = ((u % 1) + 1) % 1 },
    update
  }
}
