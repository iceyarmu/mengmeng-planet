import * as T from 'three'
import { group, box, disc, ball, paint } from './art.js'
import { createInstancedBatch } from './world-stream.js'

const { sin, cos, PI, sqrt, max, min, abs } = Math
const tau = PI * 2

export function buildRollerCoaster(world, registerNeon) {
  const root = group(world)

  // ===== 1. Closed 3D Coaster Track Control Points (x in [-90,-47], z in [-54,+9]) =====
  // Index ranges roughly:
  // 0..2: Station (-48, 2.8, -6 -> -17)
  // 3..7: Chain Lift climbing to y=32.5 summit!
  // 8..10: Panoramic high turn & 75° extreme plunge drop!
  // 11..17: True 360° Clothoid Vertical Loop (x shifts -88 -> -84, apex y=20.6m)
  // 18..21: Airtime Camelback Hill 1 & Valley
  // 22..26: Airtime Hill 2 & Banked S-Curve
  // 27..30: Starlight Neon Tunnel & Magnetic Brake Run into Station
  const ctrl = [
    new T.Vector3(-48, 2.8, -6),
    new T.Vector3(-48, 2.8, -14),
    new T.Vector3(-48, 3.0, -21),
    // Chain lift hill
    new T.Vector3(-48.5, 8.2, -29),
    new T.Vector3(-51.5, 17.8, -39),
    new T.Vector3(-58, 27.6, -49),
    new T.Vector3(-66, 32.5, -53),
    // Summit crest & sweeping drop
    new T.Vector3(-76, 32.2, -51),
    new T.Vector3(-85, 25.5, -42),
    new T.Vector3(-88, 12.2, -32),
    new T.Vector3(-88, 4.0, -23),
    // 360° Vertical Loop (teardrop profile, slight +X shift so rails never intersect)
    new T.Vector3(-88, 3.9, -15.5),
    new T.Vector3(-87.3, 10.6, -9.2),
    new T.Vector3(-86.4, 18.4, -11.4),
    new T.Vector3(-85.8, 20.6, -15.6), // Inverted Apex!
    new T.Vector3(-85.2, 17.8, -19.6),
    new T.Vector3(-84.5, 10.0, -20.6),
    new T.Vector3(-83.8, 4.1, -13.5),
    // Post-loop straight & Airtime Camelback Hill 1
    new T.Vector3(-82.5, 4.8, -4.5),
    new T.Vector3(-76.5, 14.4, 4.8),
    new T.Vector3(-66.5, 6.2, 8.0),
    // Airtime Hill 2 & Sweeping Banked Helix
    new T.Vector3(-60.5, 13.0, 0.5),
    new T.Vector3(-68.5, 10.2, -16.5),
    new T.Vector3(-65.5, 6.6, -29.0),
    new T.Vector3(-56.5, 7.6, -23.5),
    // Starlight Neon Tunnel & Brake Return
    new T.Vector3(-55.5, 4.4, -12.0),
    new T.Vector3(-54.0, 3.2, -2.5),
    new T.Vector3(-50.5, 2.85, 0.6),
    new T.Vector3(-48.0, 2.8, -1.5)
  ]

  const curve = new T.CatmullRomCurve3(ctrl, true, 'catmullrom', 0.45)
  const trackLen = curve.getLength()
  const N = 520

  // ===== 2. Rotation-Minimizing Parallel Transport Frames (ZERO flip across 360° vertical loop!) =====
  const pts = []
  const tangents = []
  const normals = []
  const binormals = []

  for (let i = 0; i < N; i++) {
    const u = i / N
    pts.push(curve.getPointAt(u))
    tangents.push(curve.getTangentAt(u).normalize())
  }

  // Forward parallel transport starting upright at station (i=0)
  const rawN = new Array(N + 1)
  rawN[0] = new T.Vector3(0, 1, 0)
  const qStep = new T.Quaternion()
  for (let i = 0; i < N; i++) {
    const t0 = tangents[i]
    const t1 = tangents[(i + 1) % N]
    qStep.setFromUnitVectors(t0, t1)
    const nextN = rawN[i].clone().applyQuaternion(qStep)
    // Orthonormalize against t1
    nextN.addScaledVector(t1, -nextN.dot(t1)).normalize()
    rawN[i + 1] = nextN
  }

  // Distribute closure twist smoothly over full closed track so frame[N] === frame[0]
  const nStart = rawN[0]
  const nEnd = rawN[N]
  const bStart = new T.Vector3().crossVectors(tangents[0], nStart).normalize()
  const twistErr = Math.atan2(nEnd.dot(bStart), nEnd.dot(nStart))

  // Identify loop parameter window (where normal actually flips upside-down)
  let loopU0 = 1, loopU1 = 0
  for (let i = 0; i < N; i++) {
    if (rawN[i].y < 0.25) {
      loopU0 = Math.min(loopU0, i / N)
      loopU1 = Math.max(loopU1, i / N)
    }
  }
  const inLoop = (u) => u > loopU0 - 0.04 && u < loopU1 + 0.04

  // Smoothly apply closure correction + gentle artistic banking on curved non-loop turns
  const bankAngles = new Float32Array(N)
  for (let i = 0; i < N; i++) {
    const u = i / N
    if (inLoop(u) || u < 0.22 || u > 0.92) {
      bankAngles[i] = 0
      continue
    }
    const tPrev = tangents[(i - 2 + N) % N]
    const tNext = tangents[(i + 2) % N]
    // Horizontal yaw curvature sign
    const yawCross = tPrev.x * tNext.z - tPrev.z * tNext.x
    bankAngles[i] = T.MathUtils.clamp(-yawCross * 7.5, -0.82, 0.82)
  }
  // Box-filter smooth banking angles (3 passes)
  for (let pass = 0; pass < 3; pass++) {
    const copy = bankAngles.slice()
    for (let i = 0; i < N; i++) {
      let sum = 0
      for (let k = -4; k <= 4; k++) sum += copy[(i + k + N) % N]
      bankAngles[i] = sum / 9
    }
  }

  const worldUp = new T.Vector3(0, 1, 0)
  for (let i = 0; i < N; i++) {
    const u = i / N
    const t = tangents[i]
    const n = rawN[i].clone().applyAxisAngle(t, -twistErr * u)
    // Smooth C1 ramp out of upright alignment approaching & leaving the 360° vertical loop (zero twist jump!)
    const loopMargin = 0.055
    const beforeLoop = 1 - T.MathUtils.smoothstep(u, loopU0 - 0.04 - loopMargin, loopU0 - 0.04)
    const afterLoop = T.MathUtils.smoothstep(u, loopU1 + 0.04, loopU1 + 0.04 + loopMargin)
    const uprightWeight = max(beforeLoop, afterLoop) * T.MathUtils.smoothstep(n.y, 0.25, 0.55)
    if (uprightWeight > 0.001) {
      const upright = worldUp.clone().addScaledVector(t, -worldUp.dot(t))
      if (upright.lengthSq() > 0.01) {
        upright.normalize()
        n.lerp(upright, 0.72 * uprightWeight).normalize()
      }
    }
    if (abs(bankAngles[i]) > 0.001) {
      n.applyAxisAngle(t, bankAngles[i]).normalize()
    }
    // Right-handed X axis: bi = norm × tan so det([bi, norm, tan]) === +1 (valid SO(3) rotation!)
    const b = new T.Vector3().crossVectors(n, t).normalize()
    normals.push(n)
    binormals.push(b)
  }

  // Smooth sample helper at any u in [0,1)
  const _p = new T.Vector3(), _t = new T.Vector3(), _n = new T.Vector3(), _b = new T.Vector3()
  function sampleFrame(u, outPos = new T.Vector3(), outTan = new T.Vector3(), outNorm = new T.Vector3(), outBi = new T.Vector3()) {
    const uu = ((u % 1) + 1) % 1
    const f = uu * N
    const i0 = Math.floor(f) % N
    const i1 = (i0 + 1) % N
    const a = f - Math.floor(f)
    outPos.lerpVectors(pts[i0], pts[i1], a)
    outTan.lerpVectors(tangents[i0], tangents[i1], a).normalize()
    outNorm.lerpVectors(normals[i0], normals[i1], a).normalize()
    // Right-handed orthonormal triad: [outBi, outNorm, outTan] with det === +1
    outBi.crossVectors(outNorm, outTan).normalize()
    outNorm.crossVectors(outTan, outBi).normalize()
    return { pos: outPos, tan: outTan, norm: outNorm, bi: outBi }
  }

  // ===== 3. Twin Steel Rails + Central Spine Tube + Instanced Ties & Grounded A-Frame Supports =====
  const railGauge = 0.68
  const leftRailPts = [], rightRailPts = [], spinePts = []
  const tieMatrices = []
  const dummy = new T.Object3D()
  const basisMat = new T.Matrix4()

  for (let i = 0; i < N; i++) {
    const p = pts[i], n = normals[i], b = binormals[i], t = tangents[i]
    leftRailPts.push(p.clone().addScaledVector(b, -railGauge))
    rightRailPts.push(p.clone().addScaledVector(b, railGauge))
    spinePts.push(p.clone().addScaledVector(n, -0.34))
    if (i % 2 === 0) {
      basisMat.makeBasis(b, n, t)
      dummy.position.copy(p).addScaledVector(n, -0.14)
      dummy.quaternion.setFromRotationMatrix(basisMat)
      dummy.scale.set(1.56, 0.14, 0.24)
      dummy.updateMatrix()
      tieMatrices.push(dummy.matrix.clone())
    }
  }

  const railMat = new T.MeshStandardMaterial({ color: 0xf43e48, roughness: 0.28, metalness: 0.45 })
  const spineMat = new T.MeshStandardMaterial({ color: 0xffd046, roughness: 0.32, metalness: 0.42 })
  const railL = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(leftRailPts, true), 260, 0.11, 6, true), railMat)
  const railR = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(rightRailPts, true), 260, 0.11, 6, true), railMat)
  const spine = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(spinePts, true), 240, 0.19, 6, true), spineMat)
  railL.castShadow = railR.castShadow = spine.castShadow = true
  root.add(railL, railR, spine)

  // Instanced track ties (single draw call)
  const tieMesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: 0xfff3d4, roughness: 0.45, metalness: 0.2 }), tieMatrices.length)
  tieMesh.castShadow = true
  tieMatrices.forEach((m, i) => tieMesh.setMatrixAt(i, m))
  tieMesh.instanceMatrix.needsUpdate = true
  root.add(tieMesh)

  // Grounded A-Frame Steel Support Towers & Concrete Footings (InstancedMesh)
  const legMatrices = []
  const footingItems = []
  const crossbarMatrices = []
  const upVec = new T.Vector3(0, 1, 0)
  const pillarQuat = new T.Quaternion()

  function addStrut(pA, pB, radius) {
    const dir = new T.Vector3().subVectors(pB, pA)
    const len = dir.length()
    if (len < 0.3) return
    dummy.position.addVectors(pA, pB).multiplyScalar(0.5)
    pillarQuat.setFromUnitVectors(upVec, dir.clone().normalize())
    dummy.quaternion.copy(pillarQuat)
    dummy.scale.set(radius, len, radius)
    dummy.updateMatrix()
    legMatrices.push(dummy.matrix.clone())
  }

  for (let i = 10; i < N - 8; i += 13) {
    const u = i / N
    const p = pts[i], n = normals[i], b = binormals[i]
    if (p.y < 3.4) continue
    // Skip upper inverted arch of vertical loop so no pillar pierces through the loop interior
    if (inLoop(u) && n.y < 0.35) continue
    const topAnchor = p.clone().addScaledVector(n, -0.38)
    const spread = Math.min(4.2, 1.1 + p.y * 0.13)
    const horizB = new T.Vector3(b.x, 0, b.z)
    if (horizB.lengthSq() < 0.01) horizB.set(1, 0, 0)
    horizB.normalize()
    const baseL = new T.Vector3(topAnchor.x - horizB.x * spread, 0, topAnchor.z - horizB.z * spread)
    const baseR = new T.Vector3(topAnchor.x + horizB.x * spread, 0, topAnchor.z + horizB.z * spread)
    const r = p.y > 16 ? 0.24 : 0.18
    addStrut(baseL, topAnchor, r)
    addStrut(baseR, topAnchor, r)
    footingItems.push({ x: baseL.x, y: 0.28, z: baseL.z, sx: 0.85, sy: 0.56, sz: 0.85 })
    footingItems.push({ x: baseR.x, y: 0.28, z: baseR.z, sx: 0.85, sy: 0.56, sz: 0.85 })
    if (p.y > 9) {
      const midL = new T.Vector3().lerpVectors(baseL, topAnchor, 0.45)
      const midR = new T.Vector3().lerpVectors(baseR, topAnchor, 0.45)
      const dir = new T.Vector3().subVectors(midR, midL)
      dummy.position.addVectors(midL, midR).multiplyScalar(0.5)
      pillarQuat.setFromUnitVectors(upVec, dir.clone().normalize())
      dummy.quaternion.copy(pillarQuat)
      dummy.scale.set(0.14, dir.length(), 0.14)
      dummy.updateMatrix()
      crossbarMatrices.push(dummy.matrix.clone())
    }
  }
  // Dedicated heavy angled struts supporting the vertical loop shoulders cleanly from outside
  for (const frac of [loopU0 + 0.012, loopU1 - 0.012]) {
    const f = sampleFrame(frac)
    const anchor = f.pos.clone().addScaledVector(f.norm, -0.4)
    const outX = frac < (loopU0 + loopU1) * 0.5 ? -5.0 : 5.0
    const groundPt = new T.Vector3(anchor.x + outX, 0, anchor.z)
    addStrut(groundPt, anchor, 0.28)
    footingItems.push({ x: groundPt.x, y: 0.35, z: groundPt.z, sx: 1.2, sy: 0.7, sz: 1.2 })
  }

  const cylUnit = new T.CylinderGeometry(1, 1, 1, 8)
  const legMat = new T.MeshStandardMaterial({ color: 0xeef3ff, roughness: 0.38, metalness: 0.35 })
  const legInst = new T.InstancedMesh(cylUnit, legMat, legMatrices.length)
  legInst.castShadow = true
  legMatrices.forEach((m, i) => legInst.setMatrixAt(i, m))
  legInst.instanceMatrix.needsUpdate = true
  root.add(legInst)

  if (crossbarMatrices.length) {
    const cbInst = new T.InstancedMesh(cylUnit, new T.MeshStandardMaterial({ color: 0x3da8f5, roughness: 0.4, metalness: 0.3 }), crossbarMatrices.length)
    crossbarMatrices.forEach((m, i) => cbInst.setMatrixAt(i, m))
    cbInst.instanceMatrix.needsUpdate = true
    root.add(cbInst)
  }
  if (footingItems.length) {
    root.add(createInstancedBatch(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: 0xc8ccd8, roughness: 0.85 }), footingItems, { receiveShadow: true }))
  }

  // ===== 4. Vertical Loop Neon Chase Rings (1 InstancedMesh!) + Starlight Glowing Tunnel =====
  const loopOrbMat = new T.MeshStandardMaterial({
    color: 0xfff8d6, emissive: 0xff5a8a, emissiveIntensity: 0.95
  })
  registerNeon(loopOrbMat, 0.75, 2.2)
  const loopBulbItems = []
  const loopBulbCount = 24
  for (let i = 0; i < loopBulbCount; i++) {
    const u = T.MathUtils.lerp(loopU0 - 0.01, loopU1 + 0.01, i / (loopBulbCount - 1))
    const f = sampleFrame(u)
    const col = i % 2 === 0 ? 0xff4c78 : 0x32e0ff
    for (const s of [-1, 1]) {
      const op = f.pos.clone().addScaledVector(f.bi, s * 1.15)
      loopBulbItems.push({ x: op.x, y: op.y, z: op.z, sx: 0.26, sy: 0.26, sz: 0.26, color: col })
    }
  }
  root.add(createInstancedBatch(new T.SphereGeometry(1, 8, 6), loopOrbMat, loopBulbItems))

  // Glowing Starlight Arch Tunnel along the final sprint (u in [0.855, 0.945])
  const tunnelColors = [0x3be0ff, 0xa86bff, 0xff5f9e, 0xffcf46, 0x3ef0b8]
  for (let k = 0; k < 10; k++) {
    const u = 0.855 + k * 0.0092
    const f = sampleFrame(u)
    const col = tunnelColors[k % tunnelColors.length]
    const tMat = new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.75, roughness: 0.25 })
    registerNeon(tMat, 0.65, 2.3)
    const hoop = new T.Mesh(new T.TorusGeometry(2.55, 0.19, 8, 28, PI * 1.15), tMat)
    hoop.position.copy(f.pos).addScaledVector(f.norm, 0.45)
    basisMat.makeBasis(f.bi, f.norm, f.tan)
    hoop.quaternion.setFromRotationMatrix(basisMat)
    hoop.rotateZ(-0.22)
    root.add(hoop)
  }

  // ===== 5. Starlight Retro Boarding Station (-48, 0, -14) =====
  const station = group(root, -48, 0, -14)
  // Raised boarding deck on the East (+X) side of the track so players walk smoothly up stairs!
  box(station, 0xc97642, 3.0, 1.15, 0, 3.8, 2.3, 12.6, 0.12)
  box(station, 0xfff2d2, 3.0, 2.36, 0, 4.0, 0.16, 12.8, 0.06)
  // Wide boarding stairs descending East (+X) toward plaza boulevard!
  const stationPlatforms = [
    { x: -45.0, z: -14, w: 4.0, d: 12.6, h: 2.44 }
  ]
  for (let s = 0; s < 5; s++) {
    const sh = 0.48 * (s + 1)
    const sx = 5.5 + (4 - s) * 0.95
    box(station, s % 2 ? 0xffcb57 : 0xfff2d2, sx, sh / 2, 1.0, 1.0, sh, 4.2, 0.06)
    stationPlatforms.push({ x: -48 + sx, z: -13, w: 1.05, d: 4.2, h: sh })
  }
  // Station roof canopy spanning track + deck
  for (const sx of [-1.8, 4.7]) {
    for (const sz of [-5.2, 0, 5.2]) {
      disc(station, 0xfff4d8, sx, 3.4, sz, 0.14, 6.8)
    }
  }
  box(station, 0xf24646, 1.45, 6.75, 0, 7.6, 0.36, 13.6, 0.12)
  box(station, 0xffc83b, 1.45, 7.05, 0, 7.8, 0.18, 13.8, 0.06)
  // Neon Coaster Entrance Sign facing East toward the plaza!
  const signTex = paint(c => {
    c.fillStyle = '#1d1c3d'; c.fillRect(0, 0, 512, 256)
    c.strokeStyle = '#ffcf46'; c.lineWidth = 14; c.strokeRect(12, 12, 488, 232)
    c.fillStyle = '#ff6384'; c.font = 'bold 58px "Microsoft YaHei", sans-serif'
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText('🎢 星际云霄过山车', 256, 98)
    c.fillStyle = '#6ef2ff'; c.font = 'bold 34px "Microsoft YaHei", sans-serif'
    c.fillText('32m 大俯冲 · 360° 霓虹回环', 256, 180)
  })
  const signMat = new T.MeshStandardMaterial({ map: signTex, emissive: 0x334477, emissiveIntensity: 0.45, roughness: 0.3 })
  registerNeon(signMat, 0.35, 1.2)
  const signMesh = new T.Mesh(new T.BoxGeometry(0.28, 2.1, 6.2), [signMat, signMat, signMat, signMat, signMat, signMat])
  signMesh.position.set(5.1, 5.8, 0)
  station.add(signMesh)

  // ===== 6. 4-Car Articulated Streamlined Coaster Train =====
  const carColors = [0xf54251, 0xffbf36, 0x26c7c9, 0x5d8fff]
  const cars = []
  const seatAnchors = []
  const headlightMat = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0x78f4ff, emissiveIntensity: 1.2 })
  registerNeon(headlightMat, 1.0, 2.0)

  for (let i = 0; i < 4; i++) {
    const car = new T.Group()
    car.userData.dynamic = true
    const col = carColors[i]
    box(car, col, 0, 0.56, 0, 1.56, 0.66, 2.25, 0.22)
    box(car, 0xfff5d8, 0, 0.92, -0.82, 1.44, 0.42, 0.32, 0.12)
    // Safety lap bar
    box(car, 0x32304a, 0, 0.98, 0.42, 1.38, 0.1, 0.1, 0.03)
    // Side neon racing stripes
    for (const s of [-1, 1]) {
      const stripe = new T.Mesh(new T.BoxGeometry(0.06, 0.12, 1.95), headlightMat)
      stripe.position.set(s * 0.79, 0.62, 0)
      car.add(stripe)
    }
    if (i === 0) {
      // Streamlined Star-Bear nose cone + headlights
      const nose = new T.Mesh(new T.SphereGeometry(0.74, 14, 10), new T.MeshStandardMaterial({ color: col, roughness: 0.3 }))
      nose.scale.set(1.0, 0.52, 1.15)
      nose.position.set(0, 0.56, 1.18)
      car.add(nose)
      for (const s of [-1, 1]) {
        const hl = new T.Mesh(new T.SphereGeometry(0.16, 8, 6), headlightMat)
        hl.position.set(s * 0.44, 0.64, 1.65)
        car.add(hl)
      }
      // Clear aerodynamic windshield
      const shield = new T.Mesh(
        new T.BoxGeometry(1.36, 0.38, 0.08),
        new T.MeshStandardMaterial({ color: 0xbaf6ff, transparent: true, opacity: 0.45, roughness: 0.1, depthWrite: false })
      )
      shield.position.set(0, 1.04, 0.78)
      shield.rotation.x = -0.45
      car.add(shield)
    }
    const seat = new T.Group()
    seat.position.set(0, 0.54, -0.05)
    car.add(seat)
    seatAnchors.push(seat)
    root.add(car)
    cars.push(car)
  }

  // ===== 7. Physics Simulation (Alive continuous demo loop + On-Demand Ride Start from Station) =====
  let trainU = 0.02
  let speed = 7.5 // m/s
  let maxSpeed = 7.5
  let rideActive = false
  let rideElapsed = 0
  let crestPause = 0
  let lapCompleted = false
  let boostTimer = 0
  const carSpacingU = 2.55 / trackLen

  const _fPos = new T.Vector3(), _fTan = new T.Vector3(), _fNorm = new T.Vector3(), _fBi = new T.Vector3()
  const _m = new T.Matrix4()
  const leadFrame = {
    pos: new T.Vector3(), tan: new T.Vector3(), norm: new T.Vector3(), bi: new T.Vector3(),
    quat: new T.Quaternion()
  }

  function startRide() {
    rideActive = true
    trainU = 0.008 // start cleanly at boarding station
    speed = 7.0
    maxSpeed = 7.0
    rideElapsed = 0
    crestPause = 0
    lapCompleted = false
  }

  function stopRide() {
    rideActive = false
  }

  function triggerBoost() {
    boostTimer = 2.0
  }

  function update(dt, time) {
    const f0 = sampleFrame(trainU, _fPos, _fTan, _fNorm, _fBi)
    const y = f0.pos.y
    const isLift = trainU >= 0.04 && trainU < 0.245
    const isBrake = trainU >= 0.915 || trainU < 0.035

    boostTimer = max(0, boostTimer - dt)

    if (isLift) {
      // Dramatic suspenseful pause right at the 32.5m summit!
      if (trainU > 0.232 && trainU < 0.244 && crestPause < 0.48 && rideActive) {
        crestPause += dt
        speed = 2.2
      } else {
        speed += (7.6 - speed) * min(1, dt * 4)
      }
    } else if (isBrake) {
      crestPause = 0
      speed += (6.6 - speed) * min(1, dt * 3.2)
    } else {
      // Energy-conservation speed curve: exhilarating ~29 m/s at bottom of 32m drop!
      const g = 12.6
      const dropH = max(0, 32.6 - y)
      let targetV = sqrt(128 + 2 * g * dropH)
      if (boostTimer > 0) targetV *= 1.16
      speed += (targetV - speed) * min(1, dt * 3.8)
    }

    const prevU = trainU
    if (rideActive) {
      rideElapsed += dt
      maxSpeed = max(maxSpeed, speed)
    }
    trainU = (trainU + (speed * dt) / trackLen) % 1
    if (rideActive && rideElapsed > 8 && prevU > 0.85 && trainU < 0.15) {
      lapCompleted = true
    }

    // Update all 4 cars with exact right-handed parallel-transport orientation (det === +1)
    for (let i = 0; i < cars.length; i++) {
      const cu = trainU - i * carSpacingU
      const cf = sampleFrame(cu, _fPos, _fTan, _fNorm, _fBi)
      cars[i].position.copy(cf.pos)
      _m.makeBasis(cf.bi, cf.norm, cf.tan)
      cars[i].quaternion.setFromRotationMatrix(_m)
      cars[i].updateMatrixWorld(true)
      if (i === 0) {
        leadFrame.pos.copy(cf.pos)
        leadFrame.tan.copy(cf.tan)
        leadFrame.norm.copy(cf.norm)
        leadFrame.bi.copy(cf.bi)
        leadFrame.quat.copy(cars[0].quaternion)
      }
    }

    // Subtle pulse on vertical loop neon orbs
    loopOrbMat.emissiveIntensity += 0.35 * (0.5 + 0.5 * sin(time * 8))

    return {
      speed,
      maxSpeed,
      isLift: rideActive && isLift,
      lapCompleted,
      boostActive: boostTimer > 0,
      leadFrame,
      progress: trainU
    }
  }

  // First-person and third-person camera poses
  const _camPos = new T.Vector3(), _camLook = new T.Vector3(), _camUp = new T.Vector3()
  const _chasePos = new T.Vector3(), _loopPos = new T.Vector3()
  const _backDir = new T.Vector3(), _horizBi = new T.Vector3()
  const _midPos = new T.Vector3(), _midTan = new T.Vector3(), _midNorm = new T.Vector3(), _midBi = new T.Vector3()

  function loopCamBlend(u) {
    const enter = T.MathUtils.smoothstep(u, loopU0 - 0.08, loopU0 - 0.01)
    const exit = 1 - T.MathUtils.smoothstep(u, loopU1 + 0.01, loopU1 + 0.08)
    const byU = enter * exit
    const byNorm = 1 - T.MathUtils.smoothstep(leadFrame.norm.y, 0.15, 0.82)
    return max(byU, byNorm)
  }

  function applyCamera(camera, fpv = true, yawOffset = 0) {
    if (fpv) {
      // Front-row POV riding along the rails with lead car nose visible; up-vector smoothly tracks normal through 360° loop!
      _camPos.copy(leadFrame.pos)
        .addScaledVector(leadFrame.norm, 1.48)
        .addScaledVector(leadFrame.tan, 0.42)
      const lookAhead = sampleFrame(trainU + 0.024, _fPos, _fTan, _fNorm, _fBi)
      _camLook.copy(lookAhead.pos).addScaledVector(lookAhead.norm, 1.15)
      _camUp.copy(leadFrame.norm)
      camera.position.copy(_camPos)
      camera.up.copy(_camUp)
      camera.lookAt(_camLook)
    } else {
      // Bulletproof cinematic 3rd-person chase camera:
      // Stays strictly behind & above the 4-car train on regular track, and smoothly glides to an
      // unobstructed outer side-rear elevated vantage during the 360° vertical loop (NEVER under track or hitting pillars!)
      const midF = sampleFrame(trainU - 1.15 * carSpacingU, _midPos, _midTan, _midNorm, _midBi)

      // 1) Stable rear-elevated chase pose (clamped vertical tangent prevents plunging under steep climbs/drops)
      _backDir.copy(leadFrame.tan)
      _backDir.y = T.MathUtils.clamp(_backDir.y, -0.32, 0.32)
      if (_backDir.lengthSq() < 0.01) _backDir.set(0, 0, -1)
      _backDir.normalize()

      _horizBi.set(leadFrame.bi.x, 0, leadFrame.bi.z)
      if (_horizBi.lengthSq() < 0.01) _horizBi.set(1, 0, 0)
      _horizBi.normalize()

      const backDist = 8.8 * cos(yawOffset)
      const sideDist = 5.4 * sin(yawOffset)
      _chasePos.copy(leadFrame.pos)
        .addScaledVector(_backDir, -backDist)
        .addScaledVector(worldUp, 3.85)
        .addScaledVector(_horizBi, sideDist)
      _chasePos.y = max(_chasePos.y, leadFrame.pos.y + 2.5, 3.4)

      // 2) Unobstructed outer-west elevated cinematic loop pose (x < -94 is 100% clear of all A-frame & loop struts!)
      const baseOx = -11.4
      const baseOz = 5.8
      const cYaw = cos(yawOffset), sYaw = sin(yawOffset)
      const rotOx = baseOx * cYaw + baseOz * sYaw
      const rotOz = -baseOx * sYaw + baseOz * cYaw
      _loopPos.set(
        leadFrame.pos.x + rotOx,
        max(leadFrame.pos.y + 3.4, 11.2),
        leadFrame.pos.z + rotOz
      )

      const lw = loopCamBlend(trainU)
      _camPos.lerpVectors(_chasePos, _loopPos, lw)
      _camPos.y = max(_camPos.y, leadFrame.pos.y + 2.2, 3.4)

      // Frame streamlined nose + all 4 cars + waving plushies + rails ahead cleanly
      _camLook.copy(leadFrame.pos)
        .lerp(midF.pos, 0.32)
        .addScaledVector(_backDir, 2.4 * (1 - lw * 0.65))
        .addScaledVector(worldUp, 0.72)

      camera.up.set(0, 1, 0)
      camera.position.copy(_camPos)
      camera.lookAt(_camLook)
    }
  }

  return {
    root,
    cars,
    seatAnchors,
    stationPlatforms,
    trackCurve: curve,
    exitPos: new T.Vector3(-44.6, 2.45, -14),
    startRide,
    stopRide,
    triggerBoost,
    applyCamera,
    setProgress: (u) => { trainU = ((u % 1) + 1) % 1 },
    getSummary: () => ({ maxSpeedKmh: Math.round(maxSpeed * 3.6), duration: Number(max(1, rideElapsed).toFixed(1)) }),
    update,
    get leadFrame() { return leadFrame },
    get speed() { return speed }
  }
}
