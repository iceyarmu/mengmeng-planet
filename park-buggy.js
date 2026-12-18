import * as T from 'three'
import { group, box, disc, ball, paint } from './art.js'

const { sin, cos, PI, hypot, atan2, max, min, abs } = Math
const tau = PI * 2

// Exact 5 rental station coordinates from Design Contract Section 2.3
const STATION_SPECS = [
  { id: 'buggy-plaza',    name: '星光广场代步车点',   nearStation: '星光广场美食站', x: -11.8, z: 18.2,  rotY: 0.15 },
  { id: 'buggy-coaster',  name: '云霄过山车代步车点', nearStation: '云霄过山车站',   x: -30.5, z: -26.5, rotY: 0.85 },
  { id: 'buggy-rafting',  name: '翡翠漂流代步车点',   nearStation: '翡翠漂流峡谷站', x: 16.2,  z: -35.8, rotY: -2.45 },
  { id: 'buggy-aquarium', name: '奇幻海洋馆代步车点', nearStation: '奇幻海洋馆站',   x: 31.5,  z: 29.5,  rotY: 2.35 },
  { id: 'buggy-beach',    name: '黄金沙滩代步车点',   nearStation: '黄金沙滩主入口', x: 15.5,  z: 78.5,  rotY: -0.35 }
]

function makeAwningStripeTex() {
  return paint(c => {
    const stripes = 10
    const w = 512 / stripes
    for (let i = 0; i < stripes; i++) {
      c.fillStyle = i % 2 === 0 ? '#5adbb5' : '#fff8e8'
      c.fillRect(i * w, 0, w + 1, 512)
    }
    // Cute soft scalloped pastel border
    c.fillStyle = '#ffe384'
    c.fillRect(0, 466, 512, 46)
  })
}

function makeRentalSignTex(stationName) {
  return paint(c => {
    const g = c.createLinearGradient(0, 0, 0, 512)
    g.addColorStop(0, '#1fa688')
    g.addColorStop(1, '#12706b')
    c.fillStyle = g
    c.fillRect(0, 0, 512, 512)

    c.strokeStyle = '#fff3b0'
    c.lineWidth = 22
    c.strokeRect(18, 18, 476, 476)

    c.fillStyle = 'rgba(255,255,255,0.16)'
    c.fillRect(36, 36, 440, 172)

    c.fillStyle = '#fff59d'
    c.font = 'bold 62px "Microsoft YaHei", sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('🛺 代步车租赁', 256, 128)

    c.fillStyle = '#ffffff'
    c.font = 'bold 42px "Microsoft YaHei", sans-serif'
    c.fillText(stationName, 256, 286)

    c.fillStyle = '#b9ffe8'
    c.font = 'bold 34px "Microsoft YaHei", sans-serif'
    c.fillText('4 座携伴 · 全园免费自驾', 256, 396)
  })
}

function makeBayFloorTex() {
  return paint(c => {
    c.fillStyle = '#eef8f2'
    c.fillRect(0, 0, 512, 512)
    c.strokeStyle = '#53cfa9'
    c.lineWidth = 26
    c.strokeRect(24, 24, 464, 464)
    c.strokeStyle = '#ffd15c'
    c.setLineDash([28, 18])
    c.lineWidth = 14
    c.strokeRect(64, 64, 384, 384)
    c.setLineDash([])
    c.fillStyle = '#2da888'
    c.font = 'bold 74px "Microsoft YaHei", sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('EV 🛺', 256, 256)
  })
}

function buildMiniDisplayBuggy(parent, awningMat) {
  const mini = group(parent, 0, 0.04, 0)
  const mint = new T.MeshStandardMaterial({ color: 0x62dfb8, roughness: 0.35 })
  const cream = new T.MeshStandardMaterial({ color: 0xfff8e6, roughness: 0.45 })
  const tire = new T.MeshStandardMaterial({ color: 0x2b3042, roughness: 0.8 })
  const glass = new T.MeshStandardMaterial({ color: 0x9cf0ff, roughness: 0.15, transparent: true, opacity: 0.58 })

  box(mini, mint, 0, 0.46, 0, 1.38, 0.46, 2.3, 0.14)
  box(mini, cream, 0, 0.72, 0.75, 1.32, 0.34, 0.65, 0.1)
  box(mini, glass, 0, 1.15, 0.62, 1.24, 0.56, 0.08, 0.03).rotation.x = -0.2
  for (const [cx, cz] of [[-0.6, 0.52], [0.6, 0.52], [-0.6, -0.82], [0.6, -0.82]]) {
    disc(mini, cream, cx, 1.22, cz, 0.035, 1.28)
  }
  const roof = new T.Mesh(new T.BoxGeometry(1.44, 0.1, 1.72), awningMat)
  roof.position.set(0, 1.88, -0.12)
  roof.castShadow = true
  mini.add(roof)
  for (const [wx, wz] of [[-0.68, 0.72], [0.68, 0.72], [-0.68, -0.72], [0.68, -0.72]]) {
    const w = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 0.2, 12), tire)
    w.rotation.z = PI / 2
    w.position.set(wx, 0.28, wz)
    mini.add(w)
  }
  return mini
}

function wrapAngleDiff(target, current) {
  let d = (target - current) % tau
  if (d > PI) d -= tau
  if (d < -PI) d += tau
  return d
}

/**
 * 5 处站旁「电动观光代步车租赁点」+ 4 座可携伴全园自驾电动观光车。
 * @param {THREE.Group} world
 * @param {(mat: THREE.Material, base?: number, boost?: number) => void} registerNeon
 */
export function buildBuggyRentals(world, registerNeon) {
  const root = group(world)
  const regNeon = (mat, base = 0.6, boost = 1.8) => {
    if (typeof registerNeon === 'function') registerNeon(mat, base, boost)
  }

  // Shared materials for stations & buggy
  const awningTex = makeAwningStripeTex()
  const awningMat = new T.MeshStandardMaterial({ map: awningTex, roughness: 0.55 })
  const bayFloorMat = new T.MeshStandardMaterial({ map: makeBayFloorTex(), roughness: 0.78 })
  const creamMat = new T.MeshStandardMaterial({ color: 0xfff8e6, roughness: 0.48 })
  const mintMat = new T.MeshStandardMaterial({ color: 0x5adbb5, roughness: 0.36 })
  const coralMat = new T.MeshStandardMaterial({ color: 0xff8299, roughness: 0.42 })
  const sunGoldMat = new T.MeshStandardMaterial({ color: 0xffd25a, roughness: 0.4 })
  const chromeMat = new T.MeshStandardMaterial({ color: 0xe6eff6, roughness: 0.22, metalness: 0.7 })
  const tireMat = new T.MeshStandardMaterial({ color: 0x262c3d, roughness: 0.82 })
  const woodTrimMat = new T.MeshStandardMaterial({ color: 0xd49456, roughness: 0.72 })
  const glassMat = new T.MeshStandardMaterial({
    color: 0x9df0ff, roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.54
  })
  const chargerGlowMat = new T.MeshStandardMaterial({
    color: 0x52ffbc, emissive: 0x22e89c, emissiveIntensity: 0.9, roughness: 0.2
  })
  regNeon(chargerGlowMat, 0.65, 2.2)

  // =========================================================================
  // 1. FIVE STATION-ADJACENT ELECTRIC BUGGY RENTAL PAVILIONS
  // =========================================================================
  const stations = []
  const solidCircles = []
  const stationDisplays = []

  for (let i = 0; i < STATION_SPECS.length; i++) {
    const spec = STATION_SPECS[i]
    const stGroup = group(root, spec.x, 0, spec.z)
    stGroup.rotation.y = spec.rotY
    stGroup.userData.dynamic = true

    // Clean flat charging bay pad (y = 0.035, walkable & drivable)
    const bayPad = new T.Mesh(new T.BoxGeometry(4.3, 0.06, 3.2), bayFloorMat)
    bayPad.position.set(0, 0.03, 0)
    bayPad.receiveShadow = true
    stGroup.add(bayPad)

    // 4 Corner mint-cream pavilion columns
    const colOffsets = [[-1.95, -1.35], [1.95, -1.35], [-1.95, 1.35], [1.95, 1.35]]
    for (const [cx, cz] of colOffsets) {
      disc(stGroup, creamMat, cx, 1.45, cz, 0.11, 2.9)
      disc(stGroup, mintMat, cx, 0.22, cz, 0.18, 0.42)
    }

    // Cream & mint-green striped awning canopy
    const canopy = new T.Mesh(new T.BoxGeometry(4.5, 0.24, 3.4), awningMat)
    canopy.position.set(0, 2.98, 0)
    canopy.rotation.x = 0.07
    canopy.castShadow = true
    stGroup.add(canopy)
    // Cute pastel front valence trim
    box(stGroup, sunGoldMat, 0, 2.82, 1.66, 4.52, 0.16, 0.1, 0.04)

    // Glowing EV charging pedestal at left rear corner
    const charger = group(stGroup, -1.48, 0.06, -1.05)
    box(charger, creamMat, 0, 0.68, 0, 0.46, 1.36, 0.34, 0.08)
    box(charger, mintMat, 0, 0.92, 0.16, 0.34, 0.42, 0.06, 0.02)
    const ledBar = new T.Mesh(new T.BoxGeometry(0.26, 0.08, 0.08), chargerGlowMat)
    ledBar.position.set(0, 1.24, 0.16)
    charger.add(ledBar)
    // Glowing top indicator orb on charger
    const topOrb = new T.Mesh(new T.SphereGeometry(0.14, 10, 8), chargerGlowMat)
    topOrb.position.set(0, 1.48, 0)
    charger.add(topOrb)

    // Rear protective safety bollards (yellow-white striped)
    for (const bx of [-0.75, 0.75]) {
      disc(stGroup, sunGoldMat, bx, 0.38, -1.38, 0.1, 0.76)
      disc(stGroup, creamMat, bx, 0.54, -1.38, 0.106, 0.18)
    }

    // Bright readable rooftop sign「🛺 代步车租赁」
    const signBoard = new T.Mesh(
      new T.BoxGeometry(3.45, 1.18, 0.2),
      new T.MeshStandardMaterial({ map: makeRentalSignTex(spec.name), roughness: 0.32 })
    )
    signBoard.position.set(0, 3.74, 0.25)
    signBoard.castShadow = true
    stGroup.add(signBoard)

    // Display buggy neatly parked inside the pavilion bay
    const displayBuggy = buildMiniDisplayBuggy(stGroup, awningMat)
    displayBuggy.position.set(0.25, 0.06, -0.05)
    stationDisplays.push(displayBuggy)

    // Compute world launch point directly in front of the open bay (+Z in station local frame)
    const fwdX = sin(spec.rotY)
    const fwdZ = cos(spec.rotY)
    const launchX = spec.x + fwdX * 1.45
    const launchZ = spec.z + fwdZ * 1.45

    // Compact collision ONLY on the two rear support columns + charger side (keeps bay entry open!)
    const rearLocal = [[-1.95, -1.35], [1.95, -1.35]]
    for (const [lx, lz] of rearLocal) {
      const wx = spec.x + lx * cos(spec.rotY) + lz * sin(spec.rotY)
      const wz = spec.z - lx * sin(spec.rotY) + lz * cos(spec.rotY)
      solidCircles.push([wx, wz, 0.42])
    }

    stations.push({
      id: spec.id,
      name: spec.name,
      nearStation: spec.nearStation,
      x: spec.x,
      z: spec.z,
      rotY: spec.rotY,
      launchX,
      launchZ,
      hitNode: stGroup
    })
  }

  // =========================================================================
  // 2. 4-SEAT OPEN-AIR ELECTRIC SIGHTSEEING BUGGY (CUTE MACARON STYLE)
  // =========================================================================
  const startStation = stations[0]
  const buggy = group(root, startStation.launchX, 0.08, startStation.launchZ)
  buggy.rotation.y = startStation.rotY
  buggy.userData.dynamic = true
  // Hide initial host station display dummy while buggy sits cleanly at that station
  let hostedStationIdx = 0
  stationDisplays[0].visible = false

  // Chassis tilt/suspension container (wheels remain planted on ground)
  const bodyTilt = group(buggy, 0, 0, 0)

  // Rounded macaron mint & cream lower chassis
  box(bodyTilt, mintMat, 0, 0.56, 0, 1.92, 0.46, 3.45, 0.16)
  box(bodyTilt, creamMat, 0, 0.82, 1.18, 1.84, 0.44, 0.98, 0.14)  // cute rounded front hood
  box(bodyTilt, creamMat, 0, 0.72, -1.35, 1.82, 0.42, 0.65, 0.12) // rear luggage trunk box
  box(bodyTilt, woodTrimMat, 0, 0.42, -0.05, 1.98, 0.14, 2.2, 0.04) // warm wood side step rails
  box(bodyTilt, coralMat, 0, 0.44, 1.72, 1.78, 0.2, 0.24, 0.08)   // cute coral front bumper
  box(bodyTilt, coralMat, 0, 0.44, -1.72, 1.78, 0.2, 0.24, 0.08)  // cute coral rear bumper

  // Smiling chrome grille & dashboard
  box(bodyTilt, chromeMat, 0, 0.66, 1.68, 0.86, 0.18, 0.08, 0.04)
  box(bodyTilt, 0x3b485c, 0, 1.02, 0.96, 1.62, 0.18, 0.36, 0.06)
  const batteryGlow = new T.Mesh(new T.BoxGeometry(0.45, 0.07, 0.06), chargerGlowMat)
  batteryGlow.position.set(0.32, 1.1, 0.8)
  bodyTilt.add(batteryGlow)

  // Rotating steering column & wheel on front-left driver side
  const steerCol = group(bodyTilt, -0.46, 1.14, 0.82)
  steerCol.rotation.x = 0.52
  disc(steerCol, chromeMat, 0, -0.14, 0, 0.045, 0.35)
  const steeringWheel = new T.Mesh(new T.TorusGeometry(0.21, 0.04, 8, 16), coralMat)
  steeringWheel.rotation.x = PI / 2
  steerCol.add(steeringWheel)

  // Curved transparent front windshield with tall roomy frame (+0.55m headroom for all 4 plush companions!)
  const windshield = new T.Mesh(new T.BoxGeometry(1.78, 0.98, 0.07), glassMat)
  windshield.position.set(0, 1.56, 1.04)
  windshield.rotation.x = -0.14
  bodyTilt.add(windshield)
  for (const sx of [-0.93, 0.93]) {
    const pillarF = new T.Mesh(new T.CylinderGeometry(0.045, 0.05, 1.93, 8), creamMat)
    pillarF.position.set(sx, 1.835, 0.96)
    pillarF.rotation.x = -0.10
    bodyTilt.add(pillarF)
    const pillarR = new T.Mesh(new T.CylinderGeometry(0.045, 0.05, 1.97, 8), creamMat)
    pillarR.position.set(sx, 1.855, -1.16)
    bodyTilt.add(pillarR)
  }

  // Open-air striped sightseeing canopy roof raised +0.55m (bottom at y = 2.76m, generous headroom above plush ears!)
  const buggyRoof = new T.Mesh(new T.BoxGeometry(2.04, 0.14, 2.56), awningMat)
  buggyRoof.position.set(0, 2.83, -0.06)
  buggyRoof.castShadow = true
  bodyTilt.add(buggyRoof)
  box(bodyTilt, sunGoldMat, 0, 2.91, -0.06, 1.72, 0.07, 2.22, 0.04)

  // Front LED headlights & Rear LED taillights/hazard blinkers
  const headlightMat = new T.MeshStandardMaterial({
    color: 0xfff8d4, emissive: 0xffe48c, emissiveIntensity: 0.9, roughness: 0.18
  })
  const taillightMat = new T.MeshStandardMaterial({
    color: 0xff5a6e, emissive: 0xff3b52, emissiveIntensity: 0.85, roughness: 0.2
  })
  regNeon(headlightMat, 0.65, 2.3)
  regNeon(taillightMat, 0.55, 2.1)
  for (const sx of [-0.66, 0.66]) {
    const hl = new T.Mesh(new T.SphereGeometry(0.15, 10, 8), headlightMat)
    hl.position.set(sx, 0.74, 1.66)
    bodyTilt.add(hl)
    const tl = new T.Mesh(new T.BoxGeometry(0.28, 0.16, 0.1), taillightMat)
    tl.position.set(sx, 0.72, -1.68)
    bodyTilt.add(tl)
  }

  // Rainbow marquee LED festival light strip wrapping the canopy roof
  const marqueeColors = [0xff5e8a, 0xffbe4f, 0xfff066, 0x52eb9c, 0x4ad8ff, 0xc37eff]
  const marqueeBulbs = []
  const bulbGeo = new T.SphereGeometry(0.085, 8, 6)
  const bulbCoords = []
  for (let k = 0; k < 5; k++) {
    const z = -1.05 + k * 0.52
    bulbCoords.push([-1.03, 2.77, z], [1.03, 2.77, z])
  }
  for (let k = 0; k < 4; k++) {
    const x = -0.68 + k * 0.45
    bulbCoords.push([x, 2.77, 1.24], [x, 2.77, -1.36])
  }
  for (let i = 0; i < bulbCoords.length; i++) {
    const [bx, by, bz] = bulbCoords[i]
    const col = marqueeColors[i % marqueeColors.length]
    const mat = new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.65, roughness: 0.2 })
    regNeon(mat, 0.5, 2.0)
    const b = new T.Mesh(bulbGeo, mat)
    b.position.set(bx, by, bz)
    bodyTilt.add(b)
    marqueeBulbs.push({ mesh: b, mat, baseHex: col })
  }

  // Two plush cushioned bench seats (Front row + Rear row) + 4 roomy inset seatAnchors!
  const cushionMat = new T.MeshStandardMaterial({ color: 0xfff0d4, roughness: 0.6 })
  // Front bench
  box(bodyTilt, cushionMat, 0, 0.64, 0.32, 1.64, 0.18, 0.66, 0.08)
  box(bodyTilt, coralMat, 0, 0.98, 0.0, 1.62, 0.56, 0.16, 0.07)
  // Rear bench
  box(bodyTilt, cushionMat, 0, 0.70, -0.68, 1.64, 0.20, 0.68, 0.08)
  box(bodyTilt, coralMat, 0, 1.06, -1.04, 1.62, 0.58, 0.16, 0.07)

  const seatAnchors = []
  const seatSpecs = [
    [-0.40, 0.70, 0.36],  // 0: Front-left driver
    [0.40,  0.70, 0.36],  // 1: Front-right co-pilot
    [-0.42, 0.76, -0.62], // 2: Rear-left companion
    [0.42,  0.76, -0.62]  // 3: Rear-right companion
  ]
  for (const [sx, sy, sz] of seatSpecs) {
    const anc = new T.Group()
    anc.position.set(sx, sy, sz)
    bodyTilt.add(anc)
    seatAnchors.push(anc)
  }

  // Four real rolling wheels (front two mounted inside steerable yaw pivots!)
  const WHEEL_RADIUS = 0.36
  const frontSteerPivots = []
  const rollingWheels = []
  const wheelConfigs = [
    [-0.96, WHEEL_RADIUS, 1.08, true],
    [0.96,  WHEEL_RADIUS, 1.08, true],
    [-0.96, WHEEL_RADIUS, -1.05, false],
    [0.96,  WHEEL_RADIUS, -1.05, false]
  ]
  for (const [wx, wy, wz, isFront] of wheelConfigs) {
    const pivot = group(buggy, wx, wy, wz)
    const wheelGroup = group(pivot, 0, 0, 0)
    const tire = new T.Mesh(new T.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, 0.26, 16), tireMat)
    tire.rotation.z = PI / 2
    tire.castShadow = true
    wheelGroup.add(tire)
    const hub = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.28, 12), creamMat)
    hub.rotation.z = PI / 2
    wheelGroup.add(hub)
    const spoke = new T.Mesh(new T.BoxGeometry(0.3, 0.28, 0.07), mintMat)
    wheelGroup.add(spoke)

    if (isFront) frontSteerPivots.push(pivot)
    rollingWheels.push(wheelGroup)
  }

  // =========================================================================
  // 3. ENTRY LOOKUP, MOUNT / DISMOUNT & HORN-LIGHTS LOGIC
  // =========================================================================
  let isBuggyMounted = false
  let heading = startStation.rotY
  let speed = 0
  let steerVisual = 0
  let wheelSpin = 0
  let hornLightTimer = 0
  let boostTimer = 0
  let hopTimer = 0

  function findNearestEntry(playerPos, maxDist = 4.6) {
    if (!playerPos) return null
    let best = null

    // Check active parked buggy first
    const dBuggy = hypot(playerPos.x - buggy.position.x, playerPos.z - buggy.position.z)
    if (dBuggy <= maxDist) {
      best = {
        kind: 'buggy',
        prompt: '🛺 E · 坐上电动观光代步车（携伴自驾）',
        distance: dBuggy
      }
    }

    // Check all 5 station pavilions
    for (let i = 0; i < stations.length; i++) {
      const st = stations[i]
      const d = hypot(playerPos.x - st.x, playerPos.z - st.z)
      if (d <= maxDist && (!best || d < best.distance - 0.35)) {
        best = {
          kind: 'station',
          station: st,
          prompt: `🛺 E · 在${st.name}免费租用观光车`,
          distance: d
        }
      }
    }
    return best
  }

  function mount(entry, playerPos) {
    if (entry?.kind === 'station' && entry.station) {
      const idx = stations.findIndex(s => s.id === entry.station.id)
      const st = idx >= 0 ? stations[idx] : entry.station
      // Restore previously hosted station display dummy
      if (hostedStationIdx >= 0 && hostedStationIdx < stationDisplays.length) {
        stationDisplays[hostedStationIdx].visible = true
      }
      hostedStationIdx = idx
      if (idx >= 0) stationDisplays[idx].visible = false

      buggy.position.set(st.launchX ?? st.x, 0.08, st.launchZ ?? st.z)
      heading = st.rotY ?? 0
      buggy.rotation.y = heading
    } else if (!entry && playerPos) {
      // Fallback: keep buggy where it is
      heading = buggy.rotation.y
    }

    isBuggyMounted = true
    speed = 0
    buggy.updateMatrixWorld(true)
    return {
      buggy,
      seatAnchors,
      heading
    }
  }

  function dismount() {
    isBuggyMounted = false
    speed = 0
    // Place safe dismount position to the left side of the buggy
    const leftX = -cos(heading) * 1.75
    const leftZ = sin(heading) * 1.75
    const exitPos = new T.Vector3(
      buggy.position.x + leftX,
      max(0.08, buggy.position.y),
      buggy.position.z + leftZ
    )
    return { exitPos }
  }

  function triggerHornAndLights() {
    hornLightTimer = 2.6
    boostTimer = 1.8
    hopTimer = 0.38
  }

  function getBuggyPos() {
    return buggy.position.clone()
  }

  function isMounted() {
    return isBuggyMounted
  }

  // =========================================================================
  // 4. SMOOTH PARK-WIDE DRIVING PHYSICS & WALL-SLIDING COLLISION
  // =========================================================================
  function isPathBlocked(nx, nz, curY, blockedFn, floorFn) {
    if (typeof blockedFn === 'function') {
      if (blockedFn(nx, nz)) return true
      // Light bumper clearance check forward & sides so buggy never clips into walls/fences
      const fx = sin(heading) * 0.65
      const fz = cos(heading) * 0.65
      if (blockedFn(nx + fx, nz + fz)) return true
    }
    if (typeof floorFn === 'function') {
      const fh = floorFn(nx, nz)
      if (fh !== null && fh !== undefined) {
        // Allow gentle ramps/boardwalks while blocking high ledges (>0.42m jump) & deep water (<-0.55m)
        if (fh > curY + 0.42 || fh < -0.55) return true
      }
    }
    return false
  }

  function update(dt, time, {
    mounted = false,
    moveDir = null,
    floorFn = null,
    blockedFn = null
  } = {}) {
    const safeDt = min(dt || 0.016, 0.05)
    isBuggyMounted = !!mounted

    hornLightTimer = max(0, hornLightTimer - safeDt)
    boostTimer = max(0, boostTimer - safeDt)
    hopTimer = max(0, hopTimer - safeDt)

    // If buggy moves away from its host station, restore that station's display dummy
    if (hostedStationIdx >= 0) {
      const st = stations[hostedStationIdx]
      if (hypot(buggy.position.x - st.x, buggy.position.z - st.z) > 6.5) {
        stationDisplays[hostedStationIdx].visible = true
        hostedStationIdx = -1
      }
    }

    let targetSteer = 0
    if (isBuggyMounted && moveDir) {
      const mag = min(1, hypot(moveDir.x, moveDir.y))
      if (mag > 0.06) {
        const desiredHeading = atan2(moveDir.x, moveDir.y)
        const angleErr = wrapAngleDiff(desiredHeading, heading)
        const turnRate = 5.4
        const maxStep = turnRate * safeDt
        const appliedTurn = T.MathUtils.clamp(angleErr, -maxStep, maxStep)
        heading += appliedTurn
        targetSteer = T.MathUtils.clamp(angleErr * 0.85, -0.46, 0.46)

        // Smooth acceleration, easing slightly during sharp hairpins
        const maxSpd = boostTimer > 0 ? 16.2 : 13.5
        const turnSlow = max(0.55, 1 - abs(angleErr) * 0.25)
        const targetSpd = maxSpd * mag * turnSlow
        speed += (targetSpd - speed) * min(1, safeDt * 5.8)
      } else {
        speed = max(0, speed - 14.5 * safeDt)
      }
    } else {
      speed = max(0, speed - 18.0 * safeDt)
    }

    // Integrate planar movement with silky wall-sliding collision
    if (speed > 0.02) {
      const vx = sin(heading) * speed
      const vz = cos(heading) * speed
      const curX = buggy.position.x
      const curZ = buggy.position.z
      const curY = buggy.position.y
      const nx = curX + vx * safeDt
      const nz = curZ + vz * safeDt

      if (!isPathBlocked(nx, nz, curY, blockedFn, floorFn)) {
        buggy.position.x = nx
        buggy.position.z = nz
      } else if (!isPathBlocked(nx, curZ, curY, blockedFn, floorFn)) {
        buggy.position.x = nx
        speed *= 0.86
      } else if (!isPathBlocked(curX, nz, curY, blockedFn, floorFn)) {
        buggy.position.z = nz
        speed *= 0.86
      } else {
        speed *= 0.35
      }
    }

    // Track ground height smoothly (boardwalk, beach sand, plaza)
    const sampledFloor = typeof floorFn === 'function' ? floorFn(buggy.position.x, buggy.position.z) : 0.08
    const targetY = sampledFloor !== null && sampledFloor !== undefined ? sampledFloor : 0.08
    buggy.position.y += (targetY - buggy.position.y) * min(1, safeDt * 12)
    buggy.rotation.y = heading

    // Animate wheel spin, front wheel steering & steering wheel rotation
    steerVisual += (targetSteer - steerVisual) * min(1, safeDt * 10)
    wheelSpin += (speed * safeDt) / WHEEL_RADIUS
    for (const piv of frontSteerPivots) piv.rotation.y = steerVisual
    for (const wh of rollingWheels) wh.rotation.x = wheelSpin
    steeringWheel.rotation.z = -steerVisual * 2.4

    // Subtle suspension bounce, cornering body roll, and F-key horn celebration hop
    const roadRipple = speed > 0.2 ? sin(time * 18) * 0.018 * min(1, speed / 8) : 0
    const hopY = hopTimer > 0 ? sin((hopTimer / 0.38) * PI) * 0.16 : 0
    bodyTilt.position.y = roadRipple + hopY
    bodyTilt.rotation.z = -steerVisual * min(1, speed / 10) * 0.14
    bodyTilt.rotation.x = -min(0.04, speed * 0.0025)

    // Animate marquee rainbow lights (vivid chasing rainbow during F-key, gentle glow otherwise)
    for (let i = 0; i < marqueeBulbs.length; i++) {
      const mb = marqueeBulbs[i]
      if (hornLightTimer > 0) {
        const hue = ((time * 1.8 + i * 0.08) % 1 + 1) % 1
        mb.mat.color.setHSL(hue, 0.95, 0.65)
        mb.mat.emissive.setHSL(hue, 0.95, 0.55)
        mb.mat.emissiveIntensity = 1.6 + 0.9 * sin(time * 22 + i)
      } else {
        mb.mat.color.setHex(mb.baseHex)
        mb.mat.emissive.setHex(mb.baseHex)
      }
    }

    // Soft standby pulse on taillights when dismounted/parked
    if (!isBuggyMounted) {
      taillightMat.emissiveIntensity = 0.35 + 0.55 * (0.5 + 0.5 * sin(time * 4.2))
    }

    buggy.updateMatrixWorld(true)

    return {
      speed,
      pos: buggy.position.clone(),
      heading,
      seatAnchors
    }
  }

  return {
    root,
    stations,
    solidCircles,
    findNearestEntry,
    mount,
    dismount,
    triggerHornAndLights,
    getBuggyPos,
    isMounted,
    update
  }
}
