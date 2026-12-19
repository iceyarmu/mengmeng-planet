import * as T from 'three'
import { group, box, disc, ball, paint } from './art.js'
import { createInstancedBatch } from './world-stream.js'
import { TRAIN_WAYPOINTS, TRAIN_STATIONS, KART_TRACK } from './park-layout.js'

const { sin, cos, PI, atan2, hypot } = Math
const tau = PI * 2
const red = 0xf55446, blue = 0x358dce, teal = 0x11ac99, pink = 0xff7b91
const cream = 0xfff3c6, gold = 0xffb32a, wood = 0xb35a36, ink = 0x38314a
const palette = [red, gold, teal, pink, blue, 0xb278ff]
const sphere = new T.SphereGeometry(1, 14, 10)
const mats = new Map()

function getMat(color) {
  if (color.isMaterial) return color
  if (!mats.has(color)) mats.set(color, new T.MeshStandardMaterial({ color, roughness: 0.52 }))
  return mats.get(color)
}
function shape(parent, geo, color, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, getMat(color))
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  parent.add(m)
  return m
}
function puff(parent, color, x, y, z, w, h = w, d = w) {
  const m = shape(parent, sphere, color, x, y, z)
  m.scale.set(w, h, d)
  return m
}
function ring(parent, color, x, y, z, r, w, seg = 56) {
  return shape(parent, new T.TorusGeometry(r, w, 8, seg), color, x, y, z)
}
function cone(parent, color, x, y, z, r, h, seg = 16) {
  return shape(parent, new T.ConeGeometry(r, h, seg), color, x, y, z)
}
function addWheels(node) {
  for (const s of [-1, 1]) {
    for (const e of [-1, 1]) {
      disc(node, ink, s * 0.86, 0.4, e * 0.8, 0.39, 0.22).rotation.z = PI / 2
      disc(node, gold, s * 0.99, 0.4, e * 0.8, 0.18, 0.06).rotation.z = PI / 2
    }
  }
}

// ===== 0. Giant 20.5m Panoramic Ferris Wheel (-24, 0, -10) =====
function buildFerrisWheel(world, registerNeon) {
  const cx = -24, cz = -10
  const stand = group(world, cx, 0, cz)
  // Boarding wooden platform on +Z side
  disc(stand, teal, 0, 0.14, 0, 5.2, 0.28).castShadow = false
  box(stand, 0xd88c4f, 0, 0.24, 3.6, 5.4, 0.48, 3.2, 0.08)
  box(stand, cream, 0, 0.52, 5.1, 5.6, 0.12, 0.26, 0.04)
  for (const s of [-1, 1]) {
    disc(stand, gold, s * 2.4, 1.3, 4.9, 0.1, 1.8)
    ball(stand, 0xffe484, s * 2.4, 2.3, 4.9, 0.22)
  }

  // Twin steel A-frame support towers (front z=+2.25, back z=-2.25 — >=0.85m clear of rims, lights & cabins!)
  const hubY = 11.4, R = 8.2
  for (const zOff of [-2.25, 2.25]) {
    for (const s of [-1, 1]) {
      const leg = box(stand, cream, s * 2.25, hubY * 0.5, zOff, 0.46, hubY + 1.0, 0.46, 0.06)
      leg.rotation.z = s * 0.37
    }
    // Cross bracing bars strictly in tower plane (z = ±2.25), completely clear of rotating wheel & cabins
    box(stand, teal, 0, 4.2, zOff, 5.6, 0.28, 0.28, 0.04)
    box(stand, gold, 0, 7.6, zOff, 3.3, 0.24, 0.24, 0.04)
  }
  // Hub axle spanning cleanly across both widened A-frame towers
  disc(stand, gold, 0, hubY, 0, 0.72, 5.2).rotation.x = PI / 2

  const spin = group(stand, 0, hubY, 0)
  spin.userData.dynamic = true
  // Double-rimmed steel wheel
  for (const zOff of [-0.72, 0.72]) {
    ring(spin, red, 0, 0, zOff, R, 0.22, 64)
    ring(spin, gold, 0, 0, zOff, R - 1.15, 0.11, 64)
  }
  const cabins = []
  const cabinCount = 12
  const glassMat = new T.MeshStandardMaterial({
    color: 0xbef2ff, transparent: true, opacity: 0.42, roughness: 0.12, metalness: 0.1, depthWrite: false
  })
  for (let i = 0; i < cabinCount; i++) {
    const a = tau * i / cabinCount
    const spoke = group(spin)
    spoke.rotation.z = a
    for (const zOff of [-0.72, 0.72]) {
      box(spoke, cream, 0, -R / 2, zOff, 0.13, R, 0.13, 0)
    }
    // Cross bar supporting cabin between rims
    disc(spoke, gold, 0, -R, 0, 0.1, 1.65).rotation.x = PI / 2
    const seat = group(spoke, 0, -R, 0)
    const color = palette[i % palette.length]
    box(seat, color, 0, -0.45, 0, 1.95, 0.85, 1.55, 0.26)
    box(seat, cream, 0, 0.02, 0, 2.02, 0.14, 1.62, 0.06)
    // Corner window posts & panoramic glass
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        disc(seat, cream, sx * 0.82, 1.05, sz * 0.62, 0.055, 2.05)
      }
    }
    const gBox = new T.Mesh(new T.BoxGeometry(1.62, 1.1, 1.24), glassMat)
    gBox.position.y = 1.05
    seat.add(gBox)
    box(seat, color, 0, 2.15, 0, 2.12, 0.26, 1.72, 0.11)
    disc(seat, gold, 0, -0.42, 0.8, 0.2, 0.1).rotation.x = PI / 2
    cabins.push(seat)
  }

  // 36 chasing neon rim lights (1 single InstancedMesh draw call!)
  const wheelBulbMat = new T.MeshStandardMaterial({
    color: 0xfff6c4, emissive: 0xffd250, emissiveIntensity: 0.75, roughness: 0.2
  })
  registerNeon(wheelBulbMat, 0.55, 2.2)
  const wheelBulbItems = []
  for (let i = 0; i < 36; i++) {
    const a = tau * i / 36
    wheelBulbItems.push({ x: cos(a) * R, y: sin(a) * R, z: 0.94, sx: 0.18, sy: 0.18, sz: 0.18, color: palette[i % palette.length] })
  }
  spin.add(createInstancedBatch(sphere, wheelBulbMat, wheelBulbItems))

  // Ornate center star hub medallion mounted cleanly outside front A-frame tower apex (z > 2.50)
  disc(spin, teal, 0, 0, 2.62, 1.75, 0.22).rotation.x = PI / 2
  disc(spin, cream, 0, 0, 2.76, 1.32, 0.18).rotation.x = PI / 2
  disc(spin, gold, 0, 0, 2.88, 0.86, 0.16).rotation.x = PI / 2
  disc(spin, teal, 0, 0, -2.62, 1.35, 0.2).rotation.x = PI / 2

  let wheelSparkle = 0
  return {
    cabins,
    topY: hubY + R,
    getSpinAngle: () => spin.rotation.z,
    sparkle() { wheelSparkle = 2.2 },
    update(t) {
      spin.rotation.z = t * 0.36
      for (let i = 0; i < cabinCount; i++) {
        cabins[i].rotation.z = -spin.rotation.z - tau * i / cabinCount
      }
      if (wheelSparkle > 0) wheelSparkle = Math.max(0, wheelSparkle - 0.016)
      wheelBulbMat.emissiveIntensity += wheelSparkle * (1.1 + 0.7 * sin(t * 14))
    }
  }
}

// ===== 1. Royal Double-Decker Carousel (24, 0, -10) =====
function buildCarousel(world, registerNeon) {
  const base = group(world, 24, 0, -10)
  // Wide stepped golden platform (R = 5.6)
  disc(base, red, 0, 0.22, 0, 5.65, 0.44)
  disc(base, cream, 0, 0.48, 0, 5.42, 0.12)
  disc(base, gold, 0, 0.55, 0, 4.95, 0.04)
  // Central ornate fluted pillar
  disc(base, teal, 0, 3.8, 0, 1.05, 6.8)
  disc(base, gold, 0, 1.4, 0, 1.28, 0.34)
  disc(base, gold, 0, 4.2, 0, 1.28, 0.34)
  // Double-tier striped canopy roof
  disc(base, gold, 0, 5.45, 0, 5.75, 0.38)
  for (let i = 0; i < 20; i++) {
    const a = i * tau / 20
    const geo = new T.ConeGeometry(5.95, 2.3, 4, 1, true, a, tau / 20)
    shape(base, geo, i % 2 ? cream : red, 0, 6.72, 0)
    puff(base, i % 2 ? cream : red, 5.5 * sin(a), 5.3, 5.5 * cos(a), 0.72, 0.44, 0.72)
  }
  // Upper lantern crown tier
  disc(base, teal, 0, 7.85, 0, 2.35, 0.8)
  cone(base, gold, 0, 8.95, 0, 2.5, 1.45, 16)
  ball(base, 0xffe46b, 0, 9.8, 0, 0.42)

  // Rim fairy lights (24 bulbs in 1 InstancedMesh!)
  const carBulbMat = new T.MeshStandardMaterial({
    color: 0xfff8d2, emissive: 0xffc845, emissiveIntensity: 0.75
  })
  registerNeon(carBulbMat, 0.5, 2.1)
  const carBulbItems = []
  for (let i = 0; i < 24; i++) {
    const a = i * tau / 24
    carBulbItems.push({ x: cos(a) * 5.75, y: 5.45, z: sin(a) * 5.75, sx: 0.16, sy: 0.16, sz: 0.16, color: i % 2 ? 0xffd254 : 0xff7aa8 })
  }
  base.add(createInstancedBatch(sphere, carBulbMat, carBulbItems))

  const spin = group(base)
  spin.userData.dynamic = true
  const ponies = []
  // 8 sculpted pastel carousel ponies
  for (let i = 0; i < 8; i++) {
    const arm = group(spin)
    arm.rotation.y = tau * i / 8
    const r = i % 2 === 0 ? 3.85 : 2.85
    disc(arm, gold, 0, 2.95, r, 0.075, 5.1)
    const pony = group(arm, 0, 1.35, r)
    const color = palette[i % palette.length]
    const bodyCol = i % 3 === 0 ? 0xfff5e0 : i % 3 === 1 ? 0xffe3ef : 0xe3f4ff
    puff(pony, bodyCol, 0, 0, 0, 0.85, 0.42, 0.36)
    puff(pony, color, -0.06, 0.28, 0, 0.5, 0.22, 0.39)
    puff(pony, bodyCol, 0.62, 0.48, 0, 0.32, 0.58, 0.28).rotation.z = 0.39
    puff(pony, bodyCol, 0.86, 0.8, 0, 0.44, 0.3, 0.26)
    // Flowing pastel mane & tail
    puff(pony, color, 0.44, 0.66, 0, 0.16, 0.36, 0.18).rotation.z = 0.45
    puff(pony, color, -0.82, 0.08, 0, 0.26, 0.16, 0.14).rotation.z = -0.5
    cone(pony, gold, 0.68, 1.15, 0, 0.11, 0.36)
    for (const s of [-1, 1]) {
      puff(pony, ink, 0.9, 0.86, 0.24 * s, 0.055)
      puff(pony, bodyCol, s * 0.45, -0.38, 0, 0.14, 0.38, 0.13).rotation.z = s * 0.48
    }
    ponies.push(pony)
  }

  let boostVal = 0, angle = 0, lastT = 0
  return {
    ponies,
    boost() { boostVal = 1.8 },
    update(t) {
      const dt = lastT ? Math.min(0.05, Math.max(0, t - lastT)) : 0
      lastT = t
      if (boostVal > 0) boostVal = Math.max(0, boostVal - dt * 0.45)
      angle += dt * (0.78 + boostVal * 1.15)
      spin.rotation.y = angle
      for (let i = 0; i < ponies.length; i++) {
        ponies[i].position.y = 1.45 + (0.34 + boostVal * 0.16) * sin(t * (2.8 + boostVal * 2) + i * 0.9)
      }
    }
  }
}

// ===== 2 & 3. Grand Scenic Train Loop + Grand Prix Go-Kart Speedway =====
function buildTransport(world, registerNeon) {
  // --- A. Grand Scenic Train Track (~350m closed CatmullRom) ---
  const curvePts = TRAIN_WAYPOINTS.map(([x, z]) => new T.Vector3(x, 0.16, z))
  const trainCurve = new T.CatmullRomCurve3(curvePts, true, 'catmullrom', 0.45)
  const samples = 240
  const railMat = new T.MeshStandardMaterial({ color: 0x515b75, metalness: 0.55, roughness: 0.35 })
  const leftPts = [], rightPts = []
  const sleeperItems = []
  const up = new T.Vector3(0, 1, 0)
  const side = new T.Vector3()
  for (let i = 0; i < samples; i++) {
    const u = i / samples
    const p = trainCurve.getPointAt(u)
    const tang = trainCurve.getTangentAt(u).normalize()
    side.crossVectors(up, tang).normalize()
    leftPts.push(p.clone().addScaledVector(side, -0.66).setY(0.11))
    rightPts.push(p.clone().addScaledVector(side, 0.66).setY(0.11))
    sleeperItems.push({
      x: p.x, y: 0.05, z: p.z,
      ry: atan2(tang.x, tang.z),
      sx: 1.95, sy: 0.08, sz: 0.34
    })
  }
  const railL = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(leftPts, true), 180, 0.065, 5, true), railMat)
  const railR = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(rightPts, true), 180, 0.065, 5, true), railMat)
  world.add(railL, railR)
  world.add(createInstancedBatch(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: wood, roughness: 0.85 }), sleeperItems, { receiveShadow: true }))

  // 5 Charming Scenic Shuttle Train Stations aligned seamlessly to curve tangents!
  function makeStationSignTex(name) {
    return paint(c => {
      c.fillStyle = '#233054'; c.fillRect(0, 0, 512, 160)
      c.strokeStyle = '#ffcf46'; c.lineWidth = 12; c.strokeRect(10, 10, 492, 140)
      c.fillStyle = '#fff9df'; c.font = 'bold 50px "Microsoft YaHei", sans-serif'
      c.textAlign = 'center'; c.textBaseline = 'middle'
      c.fillText('🚂 ' + name, 256, 82)
    })
  }
  const stationMeta = []
  const stationPlatforms = []
  for (let si = 0; si < TRAIN_STATIONS.length; si++) {
    const st = TRAIN_STATIONS[si]
    // Find exact closest parameter u on trainCurve!
    let bestU = 0, bestD = Infinity
    for (let k = 0; k < 400; k++) {
      const uu = k / 400
      const pt = trainCurve.getPointAt(uu)
      const d = hypot(pt.x - st.x, pt.z - st.z)
      if (d < bestD) { bestD = d; bestU = uu }
    }
    const pCurve = trainCurve.getPointAt(bestU)
    const tang = trainCurve.getTangentAt(bestU).normalize()
    const outSide = new T.Vector3(-tang.z, 0, tang.x).normalize()
    // Put platform on the inner (plaza-facing) side of the track for super natural access!
    const toCenter = new T.Vector3(-pCurve.x, 0, -pCurve.z).normalize()
    const sideDir = outSide.dot(toCenter) >= 0 ? outSide.clone() : outSide.clone().negate()
    const deckPos = pCurve.clone().addScaledVector(sideDir, 2.85)
    deckPos.y = 0.36

    const g = group(world, deckPos.x, 0, deckPos.z)
    g.rotation.y = atan2(tang.x, tang.z)
    box(g, 0xd48549, 0, 0.18, 0, 2.6, 0.36, 7.6, 0.06)
    box(g, cream, 0, 0.38, 0, 2.7, 0.06, 7.7, 0.03)
    for (const sz of [-3.0, 0, 3.0]) {
      disc(g, cream, 0.72, 1.65, sz, 0.1, 2.8)
    }
    box(g, red, 0.25, 3.15, 0, 3.2, 0.28, 8.2, 0.08)
    box(g, gold, 0.25, 3.42, 0, 3.35, 0.14, 8.35, 0.05)
    // Crisp station nameboard visible from both sides!
    const sTex = makeStationSignTex(st.name)
    const sMat = new T.MeshStandardMaterial({ map: sTex, emissive: 0x223355, emissiveIntensity: 0.4, roughness: 0.35 })
    registerNeon(sMat, 0.3, 1.1)
    const board = new T.Mesh(new T.BoxGeometry(0.22, 1.05, 4.4), [sMat, sMat, sMat, sMat, sMat, sMat])
    board.position.set(0.25, 4.15, 0)
    g.add(board)
    // Arrival indicator lamp (turns bright emerald when train is docked!)
    const lampMat = new T.MeshStandardMaterial({ color: 0xffd858, emissive: 0xffaa22, emissiveIntensity: 0.85 })
    const lamp = new T.Mesh(sphere, lampMat)
    lamp.position.set(-1.1, 2.7, 0)
    lamp.scale.setScalar(0.26)
    lamp.userData.dynamic = true
    g.add(lamp)

    stationPlatforms.push({ x: deckPos.x, z: deckPos.z, w: 3.4, d: 7.4, h: 0.36 })
    stationMeta.push({
      idx: si,
      name: st.name,
      short: st.short,
      u: bestU,
      x: deckPos.x,
      z: deckPos.z,
      deckPos,
      lampMat
    })
  }
  // Sort stationMeta in ascending curve u order so train visits them sequentially!
  stationMeta.sort((a, b) => a.u - b.u)
  stationMeta.forEach((s, i) => { s.idx = i })

  // Rainbow Light Tunnel Arches along North-West & East straights
  for (const uBase of [0.22, 0.77]) {
    for (let k = 0; k < 5; k++) {
      const u = (uBase + k * 0.012) % 1
      const p = trainCurve.getPointAt(u)
      const tang = trainCurve.getTangentAt(u)
      const arch = group(world, p.x, 0, p.z)
      arch.rotation.y = atan2(tang.x, tang.z)
      const m = new T.MeshStandardMaterial({
        color: palette[k % palette.length], emissive: palette[k % palette.length], emissiveIntensity: 0.4
      })
      registerNeon(m, 0.35, 1.8)
      const tMesh = new T.Mesh(new T.TorusGeometry(2.35, 0.16, 8, 24, PI), m)
      tMesh.position.y = 0.8
      arch.add(tMesh)
    }
  }

  // 5-Car Deluxe Steam Train
  const train = []
  const headlampMat = new T.MeshStandardMaterial({ color: 0xfff9cc, emissive: 0xffe478, emissiveIntensity: 1.0 })
  registerNeon(headlampMat, 0.8, 2.2)
  for (let i = 0; i < 5; i++) {
    const wagon = group(world)
    wagon.userData.dynamic = true
    train.push(wagon)
    const color = palette[i % palette.length]
    box(wagon, color, 0, 0.72, 0, 1.86, 0.56, 2.85, 0.18)
    addWheels(wagon)
    if (i === 0) {
      disc(wagon, teal, 0, 1.3, 0.55, 0.68, 1.56).rotation.x = PI / 2
      disc(wagon, gold, 0, 1.3, 1.36, 0.58, 0.14).rotation.x = PI / 2
      const lamp = new T.Mesh(sphere, headlampMat)
      lamp.position.set(0, 1.3, 1.48)
      lamp.scale.setScalar(0.24)
      wagon.add(lamp)
      disc(wagon, ink, 0, 2.08, 0.86, 0.28, 0.9)
      disc(wagon, red, 0, 2.52, 0.86, 0.38, 0.18)
      box(wagon, red, 0, 1.78, -0.78, 1.58, 1.72, 1.12, 0.08)
      box(wagon, 0x8ce8ff, 0, 2.08, -0.78, 1.64, 0.72, 0.72)
      box(wagon, gold, 0, 2.68, -0.78, 2.08, 0.28, 1.55, 0.08)
    } else {
      for (const s of [-1, 1]) {
        box(wagon, color, 0, 1.16, s * 1.22, 1.78, 0.64, 0.24, 0.06)
        disc(wagon, cream, s * 0.76, 2.05, 0, 0.06, 2.1)
      }
      box(wagon, cream, 0, 3.08, 0, 1.94, 0.16, 2.74, 0.06)
    }
  }

  // --- B. Grand Prix Go-Kart Speedway (South Oval) ---
  const { cx, cz, rx, rz, halfWidth } = KART_TRACK

  // Exact ellipse frame with true outward unit normal (outX, outZ) & tangent yaw ry
  function kartEllipseFrame(a) {
    const x = cx + cos(a) * rx
    const z = cz + sin(a) * rz
    const tx = -sin(a) * rx
    const tz = cos(a) * rz
    const tLen = hypot(tx, tz) || 1
    return { x, z, outX: tz / tLen, outZ: -tx / tLen, ry: atan2(tx, tz), ds: tLen }
  }

  // Arc-length cumulative table around the ellipse for 100% uniform-spacing dashes, guardrails & kerb UVs
  const ARC_SAMPLES = 360
  const arcTable = new Float32Array(ARC_SAMPLES + 1)
  {
    let acc = 0
    let prev = kartEllipseFrame(0)
    for (let i = 1; i <= ARC_SAMPLES; i++) {
      const cur = kartEllipseFrame((tau * i) / ARC_SAMPLES)
      acc += hypot(cur.x - prev.x, cur.z - prev.z)
      arcTable[i] = acc
      prev = cur
    }
  }
  const totalTrackArc = arcTable[ARC_SAMPLES]
  function angleAtArc(s) {
    const target = ((s % totalTrackArc) + totalTrackArc) % totalTrackArc
    let lo = 0, hi = ARC_SAMPLES
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1
      if (arcTable[mid] <= target) lo = mid; else hi = mid
    }
    const segLen = Math.max(1e-5, arcTable[hi] - arcTable[lo])
    const f = (target - arcTable[lo]) / segLen
    return (tau * (lo + f)) / ARC_SAMPLES
  }

  // Helper to build a smooth continuous oval ribbon BufferGeometry with guaranteed +Y normals
  function buildOvalRibbonGeo(innerOff, outerOff, segs = 144, uvPerMeter = 0.25) {
    const positions = []
    const normals = []
    const uvs = []
    const indices = []
    for (let i = 0; i <= segs; i++) {
      const s = (totalTrackArc * i) / segs
      const a = angleAtArc(s)
      const f = kartEllipseFrame(a)
      const x0 = f.x + f.outX * innerOff, z0 = f.z + f.outZ * innerOff
      const x1 = f.x + f.outX * outerOff, z1 = f.z + f.outZ * outerOff
      positions.push(x0, 0, z0, x1, 0, z1)
      normals.push(0, 1, 0, 0, 1, 0)
      const v = s * uvPerMeter
      uvs.push(0, v, 1, v)
    }
    for (let i = 0; i < segs; i++) {
      const b = i * 2
      // Winding (b, b+2, b+1) and (b+1, b+2, b+3): verify upward +Y normal:
      // inner->outer is +out, i->i+1 is +tan. In XZ, tan × out = (tx,0,tz) × (tz,0,-tx) -> y = tz*tz - tx*(-tx) = +1 (+Y)!
      indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
    geo.setIndex(indices)
    return geo
  }

  // Dark Charcoal Asphalt Texture (#343948) with realistic mineral aggregate grain & subtle racing groove
  const asphaltTex = paint(c => {
    c.fillStyle = '#343948'
    c.fillRect(0, 0, 512, 512)
    // Subtle dark rubber racing lanes along center-left and center-right
    const gL = c.createLinearGradient(0, 0, 512, 0)
    gL.addColorStop(0.0, 'rgba(255,255,255,0.06)')
    gL.addColorStop(0.08, 'rgba(0,0,0,0.0)')
    gL.addColorStop(0.28, 'rgba(18,22,30,0.22)')
    gL.addColorStop(0.5, 'rgba(255,255,255,0.03)')
    gL.addColorStop(0.72, 'rgba(18,22,30,0.22)')
    gL.addColorStop(0.92, 'rgba(0,0,0,0.0)')
    gL.addColorStop(1.0, 'rgba(255,255,255,0.06)')
    c.fillStyle = gL
    c.fillRect(0, 0, 512, 512)
    // Fine asphalt aggregate speckles
    for (let i = 0; i < 4200; i++) {
      const px = (i * 197.3 + (i % 29) * 11.1) % 512
      const py = (i * 311.7 + (i % 31) * 13.7) % 512
      c.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.08)' : i % 3 === 1 ? 'rgba(14,17,24,0.16)' : 'rgba(110,122,148,0.10)'
      c.fillRect(px, py, 2 + (i % 2), 2 + (i % 2))
    }
    // Crisp thin white track edge lines right inside kerb borders
    c.fillStyle = 'rgba(255, 250, 236, 0.85)'
    c.fillRect(10, 0, 8, 512)
    c.fillRect(494, 0, 8, 512)
  })
  asphaltTex.wrapS = asphaltTex.wrapT = T.RepeatWrapping

  // Raised Charcoal Asphalt Oval Surface at y = 0.045 (polygonOffset prevents any Z-fighting with grass!)
  const roadMat = new T.MeshStandardMaterial({
    map: asphaltTex,
    roughness: 0.84,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  })
  const roadMesh = new T.Mesh(buildOvalRibbonGeo(-halfWidth - 0.05, halfWidth + 0.05, 160, 0.12), roadMat)
  roadMesh.position.y = 0.045
  roadMesh.receiveShadow = true
  world.add(roadMesh)

  // Seamless Continuous Red & White Racing Kerbs strictly inside guardrails at y = 0.056!
  const kerbTex = paint(c => {
    const blocks = 4
    const bh = 512 / blocks
    for (let i = 0; i < blocks; i++) {
      c.fillStyle = i % 2 === 0 ? '#f2433a' : '#fff7e0'
      c.fillRect(0, i * bh, 512, bh + 1)
    }
    // Subtle bevel edge shading
    const eg = c.createLinearGradient(0, 0, 512, 0)
    eg.addColorStop(0, 'rgba(0,0,0,0.18)')
    eg.addColorStop(0.18, 'rgba(255,255,255,0.08)')
    eg.addColorStop(0.82, 'rgba(255,255,255,0.08)')
    eg.addColorStop(1, 'rgba(0,0,0,0.18)')
    c.fillStyle = eg
    c.fillRect(0, 0, 512, 512)
  })
  kerbTex.wrapS = kerbTex.wrapT = T.RepeatWrapping
  const kerbMat = new T.MeshStandardMaterial({
    map: kerbTex,
    roughness: 0.56,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3
  })
  const innerKerb = new T.Mesh(buildOvalRibbonGeo(-halfWidth - 0.72, -halfWidth - 0.02, 160, 0.14), kerbMat)
  innerKerb.position.y = 0.056
  innerKerb.receiveShadow = true
  const outerKerb = new T.Mesh(buildOvalRibbonGeo(halfWidth + 0.02, halfWidth + 0.72, 160, 0.14), kerbMat)
  outerKerb.position.y = 0.056
  outerKerb.receiveShadow = true
  world.add(innerKerb, outerKerb)

  // Uniform arc-length dashed centerline (y = 0.068) + continuous aligned inner/outer guardrails & tire walls
  const dashItems = []
  const tireItems = []
  const railPostItems = []
  const railBarItems = []

  const dashCount = 56
  for (let i = 0; i < dashCount; i++) {
    const a = angleAtArc((totalTrackArc * i) / dashCount)
    const f = kartEllipseFrame(a)
    dashItems.push({ x: f.x, y: 0.068, z: f.z, ry: f.ry, sx: 0.24, sy: 0.018, sz: 1.32 })
  }

  for (const edge of [-1, 1]) {
    const railOff = edge * (halfWidth + 0.96) // ±5.16m, strictly outside kerbs (±4.92m)!
    const railSegs = edge > 0 ? 112 : 84
    const pts = []
    for (let i = 0; i < railSegs; i++) {
      const a = angleAtArc((totalTrackArc * i) / railSegs)
      const f = kartEllipseFrame(a)
      pts.push({ x: f.x + f.outX * railOff, z: f.z + f.outZ * railOff, outX: f.outX, outZ: f.outZ })
    }
    for (let i = 0; i < railSegs; i++) {
      const p0 = pts[i]
      const p1 = pts[(i + 1) % railSegs]
      const mx = (p0.x + p1.x) * 0.5
      const mz = (p0.z + p1.z) * 0.5
      const segLen = hypot(p1.x - p0.x, p1.z - p0.z)
      const ry = atan2(p1.x - p0.x, p1.z - p0.z)
      const col = i % 2 === 0 ? red : cream
      railBarItems.push({ x: mx, y: 0.62, z: mz, ry, sx: 0.18, sy: 0.36, sz: segLen + 0.06, color: col })
      if (i % 2 === 0) {
        railPostItems.push({ x: p0.x, y: 0.42, z: p0.z, sx: 0.12, sy: 0.84, sz: 0.12 })
      }
      if (i % 4 === 0) {
        const tx = p0.x + p0.outX * edge * 0.65
        const tz = p0.z + p0.outZ * edge * 0.65
        tireItems.push({ x: tx, y: 0.35, z: tz, sx: 0.5, sy: 0.6, sz: 0.5, color: i % 8 === 0 ? 0x2f3042 : red })
      }
    }
  }
  const unitBox = new T.BoxGeometry(1, 1, 1)
  const unitCyl = new T.CylinderGeometry(1, 1, 1, 12)
  world.add(createInstancedBatch(unitBox, new T.MeshStandardMaterial({ roughness: 0.45 }), railBarItems, { castShadow: true, receiveShadow: true }))
  world.add(createInstancedBatch(unitCyl, new T.MeshStandardMaterial({ color: 0x3b4259, roughness: 0.5 }), railPostItems))
  world.add(createInstancedBatch(unitBox, new T.MeshStandardMaterial({ color: 0xfff9e6, roughness: 0.5 }), dashItems))
  world.add(createInstancedBatch(unitCyl, new T.MeshStandardMaterial({ roughness: 0.7 }), tireItems, { castShadow: true }))

  // Start / Finish Checkered Gantry Arch at (0, 37.5) with 3 Racing Start Lights!
  const gantry = group(world, 0, 0, cz - rz)
  gantry.rotation.y = PI / 2
  for (const s of [-1, 1]) {
    box(gantry, cream, s * (halfWidth + 0.7), 2.8, 0, 0.72, 5.6, 0.72, 0.08)
    box(gantry, red, s * (halfWidth + 0.7), 5.6, 0, 0.88, 0.6, 0.88, 0.08)
  }
  const checkerTex = paint(c => {
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 16; x++) {
        c.fillStyle = (x + y) % 2 === 0 ? '#1f2336' : '#fffdf4'
        c.fillRect(x * 32, y * 128, 32, 128)
      }
    }
  })
  const gantryBanner = new T.Mesh(
    new T.BoxGeometry((halfWidth + 0.8) * 2, 1.3, 0.45),
    new T.MeshStandardMaterial({ map: checkerTex, roughness: 0.4 })
  )
  gantryBanner.position.set(0, 5.2, 0)
  gantry.add(gantryBanner)

  // 3 Racing Start Lights mounted on gantry
  const startLightMats = [0xff3b4e, 0xffbe2e, 0x32f58c].map(hex => new T.MeshStandardMaterial({
    color: 0x2a2d3d, emissive: hex, emissiveIntensity: 0.08, roughness: 0.25
  }))
  const startLightsGroup = group(gantry, 0, 4.18, 0)
  startLightsGroup.userData.dynamic = true
  box(startLightsGroup, 0x222638, 0, 0, 0, 2.5, 0.62, 0.46, 0.08)
  for (let i = 0; i < 3; i++) {
    const bulb = new T.Mesh(sphere, startLightMats[i])
    bulb.scale.setScalar(0.22)
    bulb.position.set((i - 1) * 0.74, 0, 0.24)
    startLightsGroup.add(bulb)
    const bulbBack = new T.Mesh(sphere, startLightMats[i])
    bulbBack.scale.setScalar(0.22)
    bulbBack.position.set((i - 1) * 0.74, 0, -0.24)
    startLightsGroup.add(bulbBack)
  }
  function setStartLight(stage) {
    // 0=idle, 1=red(3), 2=red+amber(2..1), 3=green(GO!)
    startLightMats[0].emissiveIntensity = stage === 1 || stage === 2 ? 2.4 : 0.1
    startLightMats[1].emissiveIntensity = stage === 2 ? 2.4 : 0.1
    startLightMats[2].emissiveIntensity = stage === 3 ? 2.6 : 0.1
  }

  // 3 Rainbow Boost Strips on the Track
  const boostPads = [
    { x: rx, z: cz, ry: 0 },
    { x: 0, z: cz + rz, ry: PI / 2 },
    { x: -rx, z: cz, ry: 0 }
  ]
  const boostMat = new T.MeshStandardMaterial({
    color: 0x3ef0ff, emissive: 0x20d6ff, emissiveIntensity: 0.75, roughness: 0.2
  })
  registerNeon(boostMat, 0.6, 1.6)
  for (const bp of boostPads) {
    const pad = new T.Mesh(new T.BoxGeometry(3.4, 0.028, 3.8), boostMat)
    pad.position.set(bp.x, 0.068, bp.z)
    pad.rotation.y = bp.ry
    world.add(pad)
  }

  // Helper to build sporty Go-Karts (1 player + 3 colorful partner AI racers!)
  function makeKartMesh(bodyColor, accentColor, wingColor) {
    const k = group(world, 0, 0.06, cz - rz)
    k.userData.dynamic = true
    box(k, bodyColor, 0, 0.68, 0, 1.88, 0.58, 2.75, 0.24)
    box(k, cream, 0, 1.05, -1.04, 1.85, 0.48, 0.36, 0.14)
    box(k, accentColor, 0, 0.94, 0.08, 1.38, 0.24, 1.55, 0.06)
    box(k, wingColor, 0, 1.35, -1.16, 1.98, 0.12, 0.42, 0.04)
    for (const s of [-1, 1]) {
      const hl = new T.Mesh(sphere, headlampMat)
      hl.position.set(0.54 * s, 0.74, 1.35)
      hl.scale.set(0.2, 0.2, 0.1)
      k.add(hl)
    }
    addWheels(k)
    const seat = new T.Group()
    seat.position.set(0, 1.0, -0.05)
    k.add(seat)
    return { node: k, seat }
  }

  // Player Deluxe Sporty Go-Kart parked at Start Line
  const playerKart = makeKartMesh(red, teal, gold)
  const car = playerKart.node
  car.rotation.y = PI / 2

  // 3 Colorful Partner AI Karts sharing the Grand Prix grid (leaving >= 1.5m clearance to guardrails!)
  const aiSpecs = [
    { body: 0x3b9eff, accent: 0xffe46b, wing: 0xff6b84, lane: -1.65, baseSpd: 14.3, startAng: -PI / 2 - 0.11 },
    { body: 0xffc438, accent: 0x35d0ba, wing: 0xf55446, lane: 1.60, baseSpd: 13.7, startAng: -PI / 2 - 0.19 },
    { body: 0xff78a8, accent: 0x9c7cff, wing: 0xffe46b, lane: -0.20, baseSpd: 13.1, startAng: -PI / 2 - 0.27 }
  ]
  const aiKarts = aiSpecs.map((sp, i) => {
    const built = makeKartMesh(sp.body, sp.accent, sp.wing)
    return {
      idx: i,
      node: built.node,
      seat: built.seat,
      lane: sp.lane,
      baseSpd: sp.baseSpd,
      startAng: sp.startAng,
      angle: sp.startAng,
      progress: 0,
      speed: 0,
      finished: false,
      finishTime: 0,
      name: '',
      actor: null
    }
  })

  // Exact concentric ellipse guardrail constraint (>= 1.1m clearance from guardrails, ZERO escaping!)
  const DRIVE_HALF_W = 3.05
  const A_IN = rx - DRIVE_HALF_W
  const B_IN = rz - DRIVE_HALF_W
  const A_OUT = rx + DRIVE_HALF_W
  const B_OUT = rz + DRIVE_HALF_W

  function constrainKartToTrack(vec) {
    const dx = vec.x - cx
    const dz = vec.z - cz
    const normOut = hypot(dx / A_OUT, dz / B_OUT)
    if (normOut > 1) {
      vec.x = cx + dx / normOut
      vec.z = cz + dz / normOut
      return true
    }
    const normIn = hypot(dx / A_IN, dz / B_IN)
    if (normIn < 1) {
      if (normIn < 0.0001) {
        vec.x = cx
        vec.z = cz - B_IN
      } else {
        vec.x = cx + dx / normIn
        vec.z = cz + dz / normIn
      }
      return true
    }
    return false
  }

  function placeAiKartAt(k, ang) {
    const f = kartEllipseFrame(ang)
    const x = f.x + f.outX * k.lane
    const z = f.z + f.outZ * k.lane
    k.node.position.set(x, 0.065, z)
    k.node.rotation.y = f.ry
    k.node.updateMatrixWorld(true)
  }

  function resetKartGrid() {
    car.position.set(cx + 0.8, 0.065, cz - rz + 1.35)
    car.rotation.y = PI / 2
    car.updateMatrixWorld(true)
    setStartLight(0)
    aiKarts.forEach(k => {
      k.angle = k.startAng
      k.progress = 0
      k.speed = 0
      k.finished = false
      k.finishTime = 0
      placeAiKartAt(k, k.angle)
    })
  }
  resetKartGrid()

  // Compute player's clockwise lap progress in [0, 1) starting from top gantry (-PI/2) moving +X (increasing angle)
  function kartProgressFromPos(x, z) {
    const ang = atan2((z - cz) / rz, (x - cx) / rx)
    return (((ang - (-PI / 2)) % tau) + tau) % tau / tau
  }

  function updateAiKarts(dt, time, raceActive, racingGo, playerProg) {
    for (const k of aiKarts) {
      if (!raceActive) {
        // Park cleanly beside start grid when player isn't racing
        placeAiKartAt(k, k.startAng)
        continue
      }
      if (!racingGo) {
        // Revving gently on starting grid during 3-2-1 countdown
        placeAiKartAt(k, k.startAng)
        k.node.position.y = 0.06 + Math.abs(sin(time * 26 + k.idx * 2)) * 0.03
        k.node.updateMatrixWorld(true)
        continue
      }
      if (k.finished) {
        // Decelerate smoothly past finish gantry
        k.speed = Math.max(0, k.speed - dt * 11)
      } else {
        // Competitive yet friendly rubber-banding around player's lap progress
        const leadErr = k.progress - playerProg
        const rubber = leadErr > 0.06 ? 0.90 : leadErr < -0.06 ? 1.09 : 1.0
        const wave = 1 + 0.06 * sin(time * 1.9 + k.idx * 2.1)
        const targetSpd = k.baseSpd * rubber * wave
        k.speed += (targetSpd - k.speed) * Math.min(1, dt * 4.2)
      }
      // Convert linear speed (m/s) to angular increment along ellipse
      const rX = rx + k.lane, rZ = rz + k.lane * 0.82
      const ds = Math.hypot(-sin(k.angle) * rX, cos(k.angle) * rZ)
      const dAng = (k.speed * dt) / Math.max(8, ds)
      k.angle += dAng
      k.progress = Math.max(0, (k.angle - (-PI / 2)) / tau)
      if (!k.finished && k.progress >= 1.0) {
        k.finished = true
        k.finishTime = time
      }
      placeAiKartAt(k, k.angle)
    }
  }

  // Shuttle Express State Machine (smooth decel -> station bell -> 2.8s stop -> accel!)
  let trainU = stationMeta[0]?.u ?? 0
  let trainSpeedU = 0
  let nextStationIdx = 1 % stationMeta.length
  let dockedStationIdx = 0
  let dwellTimer = 2.4
  let fastSummonTarget = -1
  let lastT = 0
  let onStationArrive = null

  function setStationArriveHook(fn) { onStationArrive = fn }

  function summonToStation(stIdx) {
    if (stIdx < 0 || stIdx >= stationMeta.length) return
    const target = stationMeta[stIdx]
    const distU = ((target.u - trainU) % 1 + 1) % 1
    if (distU < 0.02 || distU > 0.98) {
      // Already right here! Reset dwell timer so player boards calmly.
      trainU = target.u
      dockedStationIdx = stIdx
      dwellTimer = 3.0
      return true
    }
    // Bring shuttle swiftly to station arrival approach so wait is crisp and playful!
    trainU = (target.u - 0.022 + 1) % 1
    dockedStationIdx = -1
    dwellTimer = 0
    nextStationIdx = stIdx
    fastSummonTarget = stIdx
    trainSpeedU = 0.035
    return false
  }

  function nearestStation(pos, maxDist = 5.4) {
    let best = null, bd = maxDist
    for (const st of stationMeta) {
      const d = hypot(pos.x - st.x, pos.z - st.z)
      if (d < bd) { bd = d; best = st }
    }
    return best
  }

  function safeExitPos(pos) {
    const st = nearestStation(pos, 10.5)
    if (st) return st.deckPos.clone().setY(0.42)
    // Otherwise step safely inward toward plaza center away from rails
    const toC = new T.Vector3(-pos.x, 0, -pos.z).normalize()
    return new T.Vector3(pos.x + toC.x * 2.6, 0.14, pos.z + toC.z * 2.6)
  }

  function getTrainStatus() {
    const docked = dockedStationIdx >= 0 ? stationMeta[dockedStationIdx] : null
    const next = stationMeta[nextStationIdx]
    return {
      dockedStation: docked,
      nextStation: next,
      dwelling: dwellTimer > 0,
      dwellLeft: dwellTimer,
      u: trainU
    }
  }

  return {
    car,
    aiKarts,
    constrainKartToTrack,
    resetKartGrid,
    setStartLight,
    kartProgressFromPos,
    updateAiKarts,
    train,
    trainCurve,
    stationMeta,
    stationPlatforms,
    boostPads,
    setStationArriveHook,
    summonToStation,
    nearestStation,
    safeExitPos,
    getTrainStatus,
    update(t) {
      const dt = lastT ? Math.min(0.05, Math.max(0, t - lastT)) : 0.016
      lastT = t
      const cruiseU = 0.022 // ~45s full scenic park tour
      if (dwellTimer > 0) {
        dwellTimer -= dt
        trainSpeedU = 0
        if (dwellTimer <= 0) {
          dwellTimer = 0
          dockedStationIdx = -1
          fastSummonTarget = -1
        }
      } else {
        const nextSt = stationMeta[nextStationIdx]
        const distU = ((nextSt.u - trainU) % 1 + 1) % 1
        const maxSpd = fastSummonTarget >= 0 ? 0.044 : cruiseU
        const targetSpd = distU < 0.045 ? Math.max(0.004, (distU / 0.045) * maxSpd) : maxSpd
        trainSpeedU += (targetSpd - trainSpeedU) * Math.min(1, dt * 4.5)
        const step = trainSpeedU * dt
        if (distU <= step + 0.0018) {
          trainU = nextSt.u
          dockedStationIdx = nextStationIdx
          nextStationIdx = (nextStationIdx + 1) % stationMeta.length
          dwellTimer = 2.8
          fastSummonTarget = -1
          onStationArrive?.(nextSt, stationMeta[nextStationIdx])
        } else {
          trainU = (trainU + step) % 1
        }
      }
      // Update station lamps (bright emerald while docked, warm amber otherwise)
      for (let i = 0; i < stationMeta.length; i++) {
        const active = i === dockedStationIdx
        stationMeta[i].lampMat.color.setHex(active ? 0x52ff9b : 0xffd858)
        stationMeta[i].lampMat.emissive.setHex(active ? 0x1ee874 : 0xffa624)
      }
      for (let i = 0; i < train.length; i++) {
        const u = ((trainU - i * 0.0108) % 1 + 1) % 1
        const p = trainCurve.getPointAt(u)
        const tang = trainCurve.getTangentAt(u)
        train[i].position.set(p.x, 0.16, p.z)
        train[i].rotation.y = atan2(tang.x, tang.z)
      }
    }
  }
}

// ===== 4, 5, 6, 7, 8. Castle, Spiral Slide, Trampoline Park, Cloud Balloon, Lotus Duck Lake =====
function buildPlayground(world, registerNeon) {
  const platforms = []
  function addPlat(x, z, w, d, h) {
    platforms.push({ x, z, w, d, h })
  }

  // --- 7. Grand 5-Tower Candy Castle (0, 0, -26) with Fairytale Night Facade Illumination ---
  const castleX = 0, castleZ = -26
  const castleGoldNeon = new T.MeshStandardMaterial({
    color: 0xffe488, emissive: 0xffb838, emissiveIntensity: 0.45, roughness: 0.25
  })
  const castleRoseNeon = new T.MeshStandardMaterial({
    color: 0xffa6d0, emissive: 0xff5a9c, emissiveIntensity: 0.35, roughness: 0.28
  })
  const castleWinMat = new T.MeshStandardMaterial({
    color: 0xfff0aa, emissive: 0xffc64a, emissiveIntensity: 0.55, roughness: 0.2
  })
  registerNeon(castleGoldNeon, 0.22, 2.15)
  registerNeon(castleRoseNeon, 0.18, 1.85)
  registerNeon(castleWinMat, 0.32, 2.25)

  const castleFairyItems = []
  function addTowerLights(tx, tz, baseY, coneBaseR, coneH, ringY, colHex) {
    // Glowing golden collar ring around turret eaves
    const collar = new T.Mesh(new T.TorusGeometry(coneBaseR * 0.94, 0.11, 8, 28), castleGoldNeon)
    collar.rotation.x = PI / 2
    collar.position.set(tx, ringY, tz)
    world.add(collar)
    // Spiral fairy-light bulbs climbing up the spire cone!
    for (let k = 0; k < 10; k++) {
      const f = k / 9
      const a = f * PI * 2.5 + tx * 0.4
      const r = coneBaseR * (1 - f * 0.86) + 0.08
      const y = baseY + f * coneH * 0.88
      castleFairyItems.push({
        x: tx + cos(a) * r, y, z: tz + sin(a) * r,
        sx: 0.13, sy: 0.13, sz: 0.13, color: k % 2 === 0 ? 0xffe67a : colHex
      })
    }
  }

  // Main castle body with walkable central archway (x in [-2.4, 2.4] open under y=3.6!)
  for (const s of [-1, 1]) {
    box(world, cream, s * 4.4, 2.8, castleZ, 4.2, 5.6, 5.8, 0.18)
    addPlat(s * 4.4, castleZ, 4.2, 5.8, 5.6)
    // Grand inner flanking towers (h = 9.4)
    disc(world, cream, s * 4.5, 4.7, castleZ, 2.1, 9.4)
    disc(world, red, s * 4.5, 9.5, castleZ, 2.32, 0.42)
    cone(world, blue, s * 4.5, 11.75, castleZ, 2.48, 4.2)
    ball(world, castleGoldNeon, s * 4.5, 13.95, castleZ, 0.36)
    addTowerLights(s * 4.5, castleZ, 9.7, 2.46, 4.1, 9.55, 0xff7eb8)
    // Outer pastel turrets (h = 7.2)
    disc(world, pink, s * 7.4, 3.6, castleZ + 0.6, 1.45, 7.2)
    cone(world, teal, s * 7.4, 8.55, castleZ + 0.6, 1.75, 2.9)
    ball(world, castleGoldNeon, s * 7.4, 10.1, castleZ + 0.6, 0.28)
    addTowerLights(s * 7.4, castleZ + 0.6, 7.2, 1.72, 2.8, 7.15, 0x62f2ff)
    // Glowing stained-glass windows on inner tower, main facade & outer turret
    const wMesh = new T.Mesh(new T.BoxGeometry(0.84, 1.5, 0.16), castleWinMat)
    wMesh.position.set(s * 4.5, 6.9, castleZ + 2.12)
    world.add(wMesh)
    const wLower = new T.Mesh(new T.BoxGeometry(0.92, 1.45, 0.16), castleWinMat)
    wLower.position.set(s * 4.4, 3.3, castleZ + 2.92)
    world.add(wLower)
    const wTurret = new T.Mesh(new T.BoxGeometry(0.62, 1.2, 0.14), castleWinMat)
    wTurret.position.set(s * 7.4, 4.8, castleZ + 2.06)
    world.add(wTurret)
    // Vertical warm-rose facade accent trim strips framing the central archway
    const strip = new T.Mesh(new T.BoxGeometry(0.18, 5.2, 0.18), castleRoseNeon)
    strip.position.set(s * 2.45, 2.8, castleZ + 2.94)
    world.add(strip)
  }
  // Central Royal Terrace Bridge over walkable archway (y = 3.6..5.6)
  box(world, red, castleX, 4.6, castleZ, 5.6, 2.0, 5.8, 0.16)
  addPlat(castleX, castleZ, 5.6, 5.8, 5.6)
  // Glowing golden archway outline & terrace facade light strip
  const archGlow = new T.Mesh(new T.TorusGeometry(2.38, 0.14, 8, 28, PI), castleGoldNeon)
  archGlow.position.set(castleX, 1.45, castleZ + 2.95)
  world.add(archGlow)
  const terraceGlow = new T.Mesh(new T.BoxGeometry(12.2, 0.18, 0.2), castleGoldNeon)
  terraceGlow.position.set(castleX, 5.62, castleZ + 2.96)
  world.add(terraceGlow)
  // Battlements along terrace
  for (let i = -3; i <= 3; i++) {
    box(world, cream, i * 1.45, 5.95, castleZ + 2.65, 0.75, 0.7, 0.55, 0.06)
    box(world, cream, i * 1.45, 5.95, castleZ - 2.65, 0.75, 0.7, 0.55, 0.06)
  }
  // Central towering fairytale spire behind terrace
  disc(world, cream, castleX, 7.6, castleZ - 1.8, 1.85, 6.2)
  cone(world, red, castleX, 12.6, castleZ - 1.8, 2.25, 4.1)
  addTowerLights(castleX, castleZ - 1.8, 10.6, 2.22, 4.0, 10.65, 0xffd250)
  const centerWin = new T.Mesh(new T.BoxGeometry(0.95, 1.85, 0.16), castleWinMat)
  centerWin.position.set(castleX, 8.2, castleZ - 1.8 + 1.86)
  world.add(centerWin)
  disc(world, gold, castleX, 15.1, castleZ - 1.8, 0.08, 2.2)
  const castleFlag = box(world, gold, castleX + 0.85, 15.75, castleZ - 1.8, 1.65, 0.85, 0.12, 0.04)
  castleFlag.userData.dynamic = true

  // All 50 castle spire fairy-light bulbs in 1 single InstancedMesh!
  const castleFairyMat = new T.MeshStandardMaterial({
    color: 0xffffff, emissive: 0xffd268, emissiveIntensity: 0.7, roughness: 0.2
  })
  registerNeon(castleFairyMat, 0.3, 2.5)
  world.add(createInstancedBatch(sphere, castleFairyMat, castleFairyItems))

  // 8 Wide Musical Xylophone Steps ascending from z=-14.6 to z=-22.6 up to y=5.6
  const stepBlocks = []
  for (let i = 1; i <= 8; i++) {
    const bx = (i % 2 === 0 ? 1 : -1) * 1.25
    const bz = -13.8 - i * 1.15
    const bh = 0.7 * i
    const mesh = box(world, palette[(i - 1) % palette.length], bx, bh / 2, bz, 3.2, bh, 1.12, 0.14)
    mesh.userData.dynamic = true
    addPlat(bx, bz, 3.2, 1.12, bh)
    stepBlocks.push({ mesh, x: bx, z: bz, baseY: bh / 2, h: bh, bounce: 0, idx: i - 1 })
  }

  // --- 4. High Spiral Rainbow Slide Tower (-22, 0, 16) ---
  const sx = -22, sz = 16
  const slideGroup = group(world, sx, 0, sz)
  disc(slideGroup, teal, 0, 3.6, 0, 1.9, 7.2)
  disc(slideGroup, gold, 0, 7.35, 0, 2.45, 0.35)
  cone(slideGroup, red, 0, 9.2, 0, 2.7, 3.4)
  ball(slideGroup, gold, 0, 11.0, 0, 0.32)
  // Build true 3D 270-degree spiral chute curve
  const spiralPts = []
  for (let i = 0; i <= 28; i++) {
    const f = i / 28
    const ang = -0.3 + f * PI * 1.62
    const rad = 2.6 + f * 1.55
    const hy = 7.2 * (1 - f) * (1 - f * 0.12) + 0.38
    spiralPts.push(new T.Vector3(cos(ang) * rad, hy, sin(ang) * rad))
  }
  const slideCurveLocal = new T.CatmullRomCurve3(spiralPts)
  const slideChute = new T.Mesh(
    new T.TubeGeometry(slideCurveLocal, 44, 0.86, 10, false),
    new T.MeshStandardMaterial({ color: gold, roughness: 0.28, metalness: 0.12 })
  )
  slideChute.castShadow = slideChute.receiveShadow = true
  slideGroup.add(slideChute)
  // Colorful neon rings framing the spiral slide
  for (let i = 1; i < 8; i++) {
    const u = i / 8
    const p = slideCurveLocal.getPointAt(u)
    const tang = slideCurveLocal.getTangentAt(u)
    const rMat = new T.MeshStandardMaterial({
      color: palette[i % palette.length], emissive: palette[i % palette.length], emissiveIntensity: 0.35
    })
    registerNeon(rMat, 0.3, 1.5)
    const hoop = new T.Mesh(new T.TorusGeometry(1.02, 0.1, 8, 18), rMat)
    hoop.position.copy(p)
    hoop.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), tang)
    slideGroup.add(hoop)
  }
  // Soft starlight landing mat at chute exit
  const exitLocal = slideCurveLocal.getPointAt(1)
  disc(slideGroup, pink, exitLocal.x, 0.12, exitLocal.z, 2.2, 0.24).castShadow = false
  // World-space sampler for smooth riding down the spiral!
  const slideWorldAt = (t) => {
    const pt = slideCurveLocal.getPointAt(T.MathUtils.clamp(t, 0, 1))
    const tg = slideCurveLocal.getTangentAt(T.MathUtils.clamp(t, 0, 1))
    return {
      x: sx + pt.x, y: pt.y + 0.52, z: sz + pt.z,
      yaw: atan2(tg.x, tg.z)
    }
  }

  // --- 5. Starlight Trampoline Party Park (22, 0, 16) ---
  const tx = 22, tz = 16
  const mat = group(world, tx, 0, tz)
  mat.userData.dynamic = true
  disc(mat, blue, 0, 0.34, 0, 3.25, 0.68)
  const trampRimMat = new T.MeshStandardMaterial({ color: pink, emissive: pink, emissiveIntensity: 0.3 })
  registerNeon(trampRimMat, 0.25, 1.6)
  const trampRim = new T.Mesh(new T.TorusGeometry(3.15, 0.26, 10, 40), trampRimMat)
  trampRim.rotation.x = PI / 2
  trampRim.position.y = 0.68
  mat.add(trampRim)
  // Painted star bounce canvas
  const starMat = new T.MeshStandardMaterial({
    map: paint(c => {
      c.fillStyle = '#2c76d8'; c.fillRect(0, 0, 512, 512)
      c.translate(256, 256); c.fillStyle = '#ffe052'
      c.beginPath()
      for (let i = 0; i < 10; i++) {
        const a = i * PI / 5 - PI / 2, r = i % 2 === 0 ? 190 : 85
        c.lineTo(cos(a) * r, sin(a) * r)
      }
      c.closePath(); c.fill()
    }),
    roughness: 0.55
  })
  const bounceSurface = new T.Mesh(new T.CylinderGeometry(2.85, 2.85, 0.08, 36), starMat)
  bounceSurface.position.y = 0.7
  mat.add(bounceSurface)
  // Surrounding festive poles & glowing star orbs
  for (let i = 0; i < 8; i++) {
    const a = tau * i / 8
    disc(mat, cream, cos(a) * 3.55, 1.45, sin(a) * 3.55, 0.09, 2.9)
    ball(mat, palette[i % palette.length], cos(a) * 3.55, 2.95, sin(a) * 3.55, 0.22)
  }

  // --- 6. Cloud Hot-Air Balloon Helipad (-31, 0, 4), climbs to y = 28m! ---
  const bx = -31, bz = 4
  const pad = group(world, bx, 0, bz)
  disc(pad, 0xd48c4e, 0, 0.14, 0, 4.3, 0.28).castShadow = false
  ring(pad, gold, 0, 0.3, 0, 3.85, 0.12, 42).rotation.x = PI / 2
  // Windsock pole on pad rim
  disc(pad, cream, -3.6, 2.2, 1.6, 0.08, 4.4)
  const windsock = cone(pad, red, -2.9, 4.1, 1.6, 0.28, 1.35, 10)
  windsock.rotation.z = -PI / 2
  windsock.userData.dynamic = true

  const balloon = group(world, bx, 0.28, bz)
  balloon.userData.dynamic = true
  // 16 plump colorful stripes forming a grand hot-air balloon envelope
  for (let i = 0; i < 16; i++) {
    const a = i * tau / 16
    const col = i % 2 === 0 ? cream : palette[(i >> 1) % palette.length]
    puff(balloon, col, 1.55 * sin(a), 7.2, 1.55 * cos(a), 1.05, 3.05, 1.05)
  }
  disc(balloon, gold, 0, 4.35, 0, 1.15, 0.32)
  const flameMat = new T.MeshBasicMaterial({ color: 0xffa629, transparent: true, opacity: 0.95 })
  const balloonFlame = new T.Mesh(new T.ConeGeometry(0.54, 1.45, 12), flameMat)
  balloonFlame.position.set(0, 3.65, 0)
  balloonFlame.visible = false
  balloon.add(balloonFlame)
  // Woven gondola basket + 4 ropes
  box(balloon, wood, 0, 0.65, 0, 2.1, 1.15, 2.0, 0.16)
  box(balloon, gold, 0, 1.24, 0, 2.24, 0.22, 2.14, 0.08)
  for (const sx of [-0.88, 0.88]) {
    for (const sz of [-0.82, 0.82]) {
      disc(balloon, cream, sx, 2.8, sz, 0.045, 3.2)
    }
  }

  // --- 8. Lotus Duck Lake (0, 0, -47), R = 10.5m ---
  const lx = 0, lz = -47, lakeR = 10.5
  const lake = group(world, lx, 0, lz)
  // Stone rim & animated shader water
  ring(lake, 0xfff0ce, 0, 0.16, 0, lakeR + 0.35, 0.42, 64).rotation.x = PI / 2
  const lakeUniforms = { uTime: { value: 0 } }
  const lakeWater = new T.Mesh(
    new T.CircleGeometry(lakeR, 56),
    new T.ShaderMaterial({
      uniforms: lakeUniforms,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        varying vec2 vUv; uniform float uTime;
        void main(){
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          float w = sin(r * 22.0 - uTime * 3.0) * 0.5 + 0.5;
          float w2 = sin((p.x * 9.0 + p.y * 7.0) + uTime * 2.2) * 0.5 + 0.5;
          vec3 col = mix(vec3(0.18, 0.78, 0.92), vec3(0.36, 0.90, 0.96), w * 0.35 + w2 * 0.25);
          col = mix(col, vec3(0.86, 0.99, 1.0), smoothstep(0.88, 1.0, r) * 0.55);
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }
      `
    })
  )
  lakeWater.rotation.x = -PI / 2
  lakeWater.position.y = 0.12
  lake.add(lakeWater)

  // Wooden boarding pier on south shore (z = +lakeR)
  box(lake, 0xc97b42, 0, 0.25, lakeR - 0.6, 3.8, 0.32, 3.4, 0.06)
  for (const s of [-1.6, 1.6]) {
    disc(lake, wood, s, 0.78, lakeR - 2.0, 0.12, 1.2)
    ball(lake, 0xffe480, s, 1.48, lakeR - 2.0, 0.2)
  }

  // Floating lotus pads & pink waterlilies around the perimeter
  for (let i = 0; i < 14; i++) {
    const a = i * tau / 14 + 0.25
    const rr = 5.4 + (i % 3) * 1.45
    const px = cos(a) * rr, pz = sin(a) * rr
    if (pz > 7.2 && Math.abs(px) < 2.6) continue // keep pier clear
    disc(lake, 0x3eb368, px, 0.15, pz, 0.82 + (i % 2) * 0.22, 0.05).castShadow = false
    if (i % 2 === 0) {
      ball(lake, i % 4 === 0 ? 0xff8bb2 : 0xfff6d6, px, 0.24, pz, 0.24, 0.18, 0.24)
    }
  }
  // Center bubbling mini fountain
  const lakeFountain = group(lake)
  lakeFountain.userData.dynamic = true
  disc(lakeFountain, 0xfff2d2, 0, 0.35, 0, 1.3, 0.5)
  const lakeJet = new T.Mesh(
    new T.CylinderGeometry(0.14, 0.32, 2.2, 10),
    new T.MeshStandardMaterial({ color: 0xc2f6ff, transparent: true, opacity: 0.75 })
  )
  lakeJet.position.y = 1.4
  lakeFountain.add(lakeJet)

  // Steerable Giant Duck Boat + 3 bobbing baby ducklings
  function makeDuck(scale = 1) {
    const d = new T.Group()
    d.userData.dynamic = true
    puff(d, gold, 0, 0.18, 0, 1.25, 0.4, 0.74)
    puff(d, cream, 0.85, 0.76, 0, 0.54)
    puff(d, red, 1.32, 0.72, 0, 0.32, 0.12, 0.32)
    for (const s of [-1, 1]) puff(d, ink, 1.0, 0.9, 0.46 * s, 0.08)
    d.scale.setScalar(scale)
    return d
  }
  const boat = makeDuck(1.15)
  boat.position.set(0, 0.24, 5.2)
  lake.add(boat)

  const babyDucks = [0, 1, 2].map(i => {
    const bd = makeDuck(0.42)
    lake.add(bd)
    return { node: bd, r: 3.4 + i * 1.4, phase: i * 2.1, spd: 0.48 - i * 0.08 }
  })

  // 5 Glowing Floating Lotus Lanterns for Duck Lake 1-round collection experience!
  const lotusLampMat = new T.MeshStandardMaterial({
    color: 0xff9ec8, emissive: 0xffc84e, emissiveIntensity: 1.15, roughness: 0.25
  })
  registerNeon(lotusLampMat, 0.7, 2.0)
  const lotusLamps = [
    [-5.8, -1.5], [-4.2, -5.8], [0.5, -6.8], [5.4, -4.6], [6.0, 1.2]
  ].map(([fx, fz], i) => {
    const g = group(lake, fx, 0.24, fz)
    g.userData.dynamic = true
    disc(g, 0x3eb368, 0, -0.06, 0, 0.88, 0.06).castShadow = false
    const lamp = new T.Mesh(sphere, lotusLampMat)
    lamp.scale.set(0.42, 0.36, 0.42)
    lamp.position.y = 0.24
    g.add(lamp)
    const core = ball(g, 0xfff8c2, 0, 0.56, 0, 0.18)
    core.castShadow = false
    g.visible = false
    return { node: g, lx: fx, lz: fz, wx: lx + fx, wz: lz + fz, collected: false, phase: i * 1.3 }
  })

  return {
    platforms,
    balloon,
    balloonFlame,
    windsock,
    boat,
    lake,
    lakeR,
    lakeFountain,
    lotusLamps,
    trampolineMat: mat,
    stepBlocks,
    castleFlag,
    slideWorldAt,
    updateLake(t, boatManual) {
      lakeUniforms.uTime.value = t
      lakeJet.scale.y = 0.85 + 0.22 * sin(t * 5.6)
      windsock.rotation.y = sin(t * 2.6) * 0.28
      castleFlag.rotation.y = sin(t * 3.1) * 0.18
      for (const ll of lotusLamps) {
        if (!ll.node.visible) continue
        ll.node.position.y = 0.26 + 0.08 * sin(t * 3.4 + ll.phase)
        ll.node.rotation.y = t * 1.2 + ll.phase
      }
      if (!boatManual) {
        boat.position.set(5.4 * sin(t * 0.48), 0.26 + 0.08 * cos(t * 3.8), 5.4 * cos(t * 0.48))
        boat.rotation.y = t * 0.48
      } else {
        boat.position.y = 0.26 + 0.07 * cos(t * 4.8)
      }
      for (const bd of babyDucks) {
        const a = t * bd.spd + bd.phase
        bd.node.position.set(sin(a) * bd.r, 0.2 + 0.05 * sin(t * 4.5 + bd.phase), cos(a) * bd.r)
        bd.node.rotation.y = a
      }
    }
  }
}

export function pawMarker(world, x, z) {
  const badge = group(world, x, 0, z)
  disc(badge, gold, 0, 0, 0, 0.52, 0.12).rotation.x = PI / 2
  disc(badge, cream, 0, 0, 0.03, 0.42, 0.12).rotation.x = PI / 2
  puff(badge, red, 0, -0.11, 0.1, 0.18, 0.14, 0.045)
  for (const side of [-1, 1]) {
    puff(badge, red, side * 0.22, 0.06, 0.1, 0.07, 0.09, 0.04)
    puff(badge, red, side * 0.09, 0.18, 0.1, 0.068, 0.095, 0.04)
  }
  return badge
}

export function buildClassicRides(world, registerNeon) {
  const ferris = buildFerrisWheel(world, registerNeon)
  const roundabout = buildCarousel(world, registerNeon)
  const transport = buildTransport(world, registerNeon)
  const toys = buildPlayground(world, registerNeon)
  let boatManual = false
  return {
    ...toys,
    ...transport,
    cabins: ferris.cabins,
    wheelTopY: ferris.topY,
    getWheelSpinAngle: ferris.getSpinAngle,
    ponies: roundabout.ponies,
    sparkleWheel: ferris.sparkle,
    boostCarousel: roundabout.boost,
    setBoatManual(on) { boatManual = !!on },
    update(t) {
      ferris.update(t)
      roundabout.update(t)
      transport.update(t)
      toys.updateLake(t, boatManual)
    }
  }
}
