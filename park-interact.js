import * as T from 'three'
import { ball, box, disc, group, paint } from './art.js'
import { recordParkFun, addBond, addDiaryEntry, recordTrip, names } from './world-save.js'
import { PLAZA_SPOTS, VENDING_MACHINES, WALK_RADIUS } from './park-layout.js'

const { sin, cos, PI, hypot, abs, max, min, atan2 } = Math
const colors = [0xff6584, 0xffc745, 0x45d1c6, 0x66a3ff, 0xc882ff, 0xff965a]

function circusBallTexture() {
  const tex = paint(c => {
    c.fillStyle = '#fff6db'
    c.fillRect(0, 0, 512, 512)
    const palette = ['#ff5975', '#2cc7d6', '#ffbf36', '#6e8ef5']
    for (let i = 0; i < 8; i++) {
      c.fillStyle = palette[i % palette.length]
      c.fillRect(i * 64, 0, 64, 512)
    }
    c.fillStyle = '#fffaf0'
    for (let y = 64; y < 512; y += 128) {
      for (let x = 32; x < 512; x += 64) {
        c.beginPath(); c.arc(x, y, 14, 0, PI * 2); c.fill()
      }
    }
  })
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

function makeStallSign(bg, border, title, sub) {
  return paint(c => {
    c.fillStyle = bg
    c.fillRect(0, 0, 512, 220)
    c.strokeStyle = border
    c.lineWidth = 14
    c.strokeRect(12, 12, 488, 196)
    c.fillStyle = '#ffffff'
    c.font = 'bold 58px "Microsoft YaHei", sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(title, 256, 86)
    c.fillStyle = '#fff4c8'
    c.font = 'bold 34px "Microsoft YaHei", sans-serif'
    c.fillText(sub, 256, 158)
  })
}

const VENDING_DRINKS = [
  { icon: '🍊', name: '冰镇橘子汽水', color: 0xff9f2e, line: '咕嘟咕嘟——橘子汽水气泡好足呀 🍊✨' },
  { icon: '🍓', name: '粉红草莓牛奶', color: 0xff7da6, line: '香香甜甜的草莓牛奶，幸福感满分 🍓♥' },
  { icon: '🫧', name: '蔚蓝海盐气泡水', color: 0x3ed8ff, line: '哇！像把海洋馆的清凉装进罐子里啦 🫧' },
  { icon: '🍯', name: '蜂蜜柚子热茶', color: 0xffcf48, line: '暖呼呼的蜂蜜柚子茶，好温柔的味道 🍯' },
  { icon: '🍮', name: '焦糖布丁杯', color: 0xe69538, line: 'duang duang 的焦糖布丁，太好吃啦 🍮' },
  { icon: '🍵', name: '抹茶奶油小泡芙', color: 0x62cc75, line: '酥酥软软的抹茶泡芙，分伙伴一口 🍵✨' }
]

export function createParkInteract({
  scene, world, park, bear, friends, floor, blockedWalk,
  sound, parkSound, say, travelLiving, playerIndex, triggerConfetti,
  onOpenGuide, registerNeon, onRideSpecial,
  fireworks = null, beach = null, buggy = null, aquarium = null,
  onEnterAquarium = null, onSitBeachSpot = null, onMountBuggy = null
}) {
  const root = group(scene)
  const solidCircles = [] // [x, z, r] exported for clean walk/car blocking

  // ===== Particle Pools =====
  const balloonPool = []
  const balloonGeo = new T.SphereGeometry(0.32, 14, 12)
  const stringGeo = new T.CylinderGeometry(0.012, 0.012, 0.75, 5)
  const stringMat = new T.MeshBasicMaterial({ color: 0xfff7e2 })
  const balloonMats = colors.map(c => new T.MeshStandardMaterial({ color: c, roughness: 0.25, metalness: 0.08 }))
  for (let i = 0; i < 32; i++) {
    const g = new T.Group()
    const b = new T.Mesh(balloonGeo, balloonMats[i % balloonMats.length])
    b.scale.set(1, 1.18, 1)
    const s = new T.Mesh(stringGeo, stringMat)
    s.position.y = -0.65
    g.add(b, s)
    g.visible = false
    root.add(g)
    balloonPool.push({ node: g, age: 99, life: 6, vx: 0, vy: 2.2, vz: 0, phase: i * 1.7 })
  }

  const steamGeo = new T.SphereGeometry(0.24, 9, 7)
  const steamMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, depthWrite: false })
  const steamPool = Array.from({ length: 28 }, () => {
    const m = new T.Mesh(steamGeo, steamMat)
    m.visible = false
    root.add(m)
    return { mesh: m, age: 99, life: 1.8, vx: 0, vy: 2, vz: 0, scale0: 0.55 }
  })

  const sparkGeo = new T.SphereGeometry(0.12, 8, 6)
  const sparkPool = Array.from({ length: 48 }, () => {
    const mat = new T.MeshBasicMaterial({ color: 0xffd858, transparent: true, opacity: 1 })
    const m = new T.Mesh(sparkGeo, mat)
    m.visible = false
    root.add(m)
    return { mesh: m, mat, age: 99, life: 1, vx: 0, vy: 0, vz: 0, grav: 10, size: 1 }
  })

  const rippleGeo = new T.TorusGeometry(0.42, 0.035, 6, 22)
  const ripplePool = Array.from({ length: 12 }, () => {
    const mat = new T.MeshBasicMaterial({ color: 0xe8fbff, transparent: true, opacity: 0.75, depthWrite: false })
    const m = new T.Mesh(rippleGeo, mat)
    m.rotation.x = PI / 2
    m.visible = false
    root.add(m)
    return { mesh: m, mat, age: 99, life: 1.1 }
  })

  const fruitPool = Array.from({ length: 9 }, () => {
    const g = new T.Group()
    ball(g, 0xffad29, 0, 0, 0, 0.22)
    ball(g, 0x49a64f, 0.06, 0.21, 0, 0.1, 0.04, 0.06).rotation.z = 0.35
    g.visible = false
    root.add(g)
    return { node: g, age: 99, life: 3.2, vx: 0, vy: 0, vz: 0 }
  })

  function spawnSparks(origin, colorList, count = 10, { speed = 3.5, up = 4.2, grav = 11, size = 1, life = 0.9 } = {}) {
    let n = 0
    for (const p of sparkPool) {
      if (n >= count) break
      if (p.age < p.life) continue
      p.age = 0; p.life = life * (0.75 + Math.random() * 0.45)
      p.mesh.position.set(origin.x + (Math.random() - 0.5) * 0.45, origin.y + 0.35, origin.z + (Math.random() - 0.5) * 0.45)
      const a = Math.random() * PI * 2
      const sp = speed * (0.45 + Math.random() * 0.75)
      p.vx = cos(a) * sp; p.vz = sin(a) * sp; p.vy = up * (0.6 + Math.random() * 0.6)
      p.grav = grav; p.size = size * (0.7 + Math.random() * 0.55)
      p.mat.color.setHex(colorList[n % colorList.length])
      p.mat.opacity = 1
      p.mesh.visible = true
      n++
    }
  }

  function spawnRipple(x, z) {
    const r = ripplePool.find(item => item.age >= item.life)
    if (!r) return
    r.age = 0; r.life = 1.15
    r.mesh.position.set(x, 0.16, z)
    r.mesh.scale.setScalar(0.7)
    r.mat.opacity = 0.78
    r.mesh.visible = true
  }

  function puffSteam(origin, count = 5, scale0 = 0.55) {
    let n = 0
    for (const s of steamPool) {
      if (n >= count) break
      if (s.age < s.life) continue
      s.age = 0
      s.life = 1.2 + Math.random() * 0.7
      s.mesh.position.set(origin.x + (Math.random() - 0.5) * 0.35, origin.y + 0.25, origin.z + (Math.random() - 0.5) * 0.35)
      s.vx = (Math.random() - 0.5) * 0.75
      s.vy = 1.6 + Math.random() * 1.1
      s.vz = (Math.random() - 0.5) * 0.75
      s.scale0 = scale0
      s.mesh.scale.setScalar(scale0)
      s.mesh.visible = true
      n++
    }
  }

  function releaseBalloons(origin, count = 6) {
    let n = 0
    for (const b of balloonPool) {
      if (n >= count) break
      if (b.age < b.life) continue
      b.age = 0
      b.life = 5 + Math.random() * 2.5
      const a = Math.random() * PI * 2
      b.node.position.set(origin.x + cos(a) * 0.65, origin.y + 1.2 + Math.random() * 0.5, origin.z + sin(a) * 0.65)
      b.vx = cos(a) * (0.6 + Math.random() * 0.8)
      b.vy = 2.4 + Math.random() * 1.4
      b.vz = sin(a) * (0.6 + Math.random() * 0.8)
      b.node.visible = true
      n++
    }
  }

  // ===== Wearable & Handheld 3D Props on Player Plushie! =====
  // 1) Wearable Flower Crown
  const flowerCrown = group(bear.head, 0, 0.44, 0)
  for (let i = 0; i < 8; i++) {
    const a = i * PI * 2 / 8
    const fl = group(flowerCrown, cos(a) * 0.46, 0, sin(a) * 0.46)
    ball(fl, colors[i % colors.length], 0, 0, 0, 0.11, 0.08, 0.11)
    ball(fl, 0xfff6c2, 0, 0.04, 0, 0.045)
  }
  flowerCrown.visible = false

  // 2) Tethered Floating Helium Balloon (from 宝宝熊气球车!)
  const handBalloon = group(bear.root, 0.62, 1.55, 0.22)
  const hbSphere = new T.Mesh(balloonGeo, balloonMats[0])
  hbSphere.scale.set(0.86, 1.04, 0.86)
  hbSphere.position.y = 0.96
  const hbString = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.96, 5), stringMat)
  hbString.position.y = 0.48
  handBalloon.add(hbSphere, hbString)
  handBalloon.visible = false
  let handBalloonColor = 0

  // 3) Handheld Treat Group (Steaming Baozi/Cookie, Double-Scoop Ice Cream, Fluffy Cotton Candy, or Fizzy Can!)
  const handTreat = group(bear.root, -0.52, 1.05, 0.42)
  const treatBao = group(handTreat)
  ball(treatBao, 0xfff9eb, 0, 0.08, 0, 0.22, 0.17, 0.22)
  ball(treatBao, 0xf2e4c4, 0, 0.22, 0, 0.07, 0.05, 0.07)
  const treatIce = group(handTreat)
  const icCone = new T.Mesh(new T.ConeGeometry(0.14, 0.34, 10), new T.MeshStandardMaterial({ color: 0xe8a85c }))
  icCone.rotation.x = PI
  icCone.position.y = 0.02
  treatIce.add(icCone)
  ball(treatIce, 0xff8ab8, 0, 0.24, 0, 0.16)
  ball(treatIce, 0x7ef0ff, 0.04, 0.38, 0, 0.13)
  const treatCotton = group(handTreat)
  disc(treatCotton, 0xfff4d4, 0, -0.02, 0, 0.025, 0.32)
  ball(treatCotton, 0xffa6d0, 0, 0.26, 0, 0.22, 0.24, 0.22)
  ball(treatCotton, 0x8deaff, 0.1, 0.32, 0.05, 0.16)
  const treatCan = group(handTreat)
  const canMat = new T.MeshStandardMaterial({ color: 0xff9f2e, roughness: 0.25, metalness: 0.35 })
  const canMesh = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.26, 12), canMat)
  canMesh.position.y = 0.12
  treatCan.add(canMesh)
  const treats = { bao: treatBao, ice: treatIce, cotton: treatCotton, can: treatCan }
  let activeTreatUntil = 0
  function showTreat(kind, time, duration = 6.5, canHex = 0xff9f2e) {
    Object.entries(treats).forEach(([k, g]) => { g.visible = k === kind })
    if (kind === 'can') canMat.color.setHex(canHex)
    handTreat.visible = true
    activeTreatUntil = time + duration
  }
  handTreat.visible = false

  // 4) High-Altitude Colorful 3D Parachute
  const parachute = group(bear.root, 0, 2.25, 0)
  const canopy = group(parachute, 0, 0.95, 0)
  for (let i = 0; i < 8; i++) {
    const slice = new T.Mesh(
      new T.SphereGeometry(1.42, 10, 8, i * PI / 4, PI / 4, 0, PI * 0.48),
      new T.MeshStandardMaterial({ color: i % 2 ? 0xfff6de : colors[i % colors.length], side: T.DoubleSide, roughness: 0.5 })
    )
    canopy.add(slice)
  }
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2 + PI / 4
    const cord = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 1.35, 5), stringMat)
    cord.position.set(cos(a) * 0.55, 0.55, sin(a) * 0.55)
    cord.rotation.set(sin(a) * 0.42, 0, -cos(a) * 0.42)
    parachute.add(cord)
  }
  parachute.visible = false

  // =========================================================================
  // ===== GOURMET & FUN STREET STALLS (Character Favorite Easter Eggs!) =====
  // =========================================================================

  // ===== A. 小吃亭（卖热包子、蜂蜜曲奇 —— 熊哥哥最爱！）(-12.2, 8.8) =====
  const spSnack = PLAZA_SPOTS.snackPavilion
  const snackPav = group(world, spSnack.x, 0, spSnack.z)
  snackPav.rotation.y = atan2(-spSnack.x, -spSnack.z)
  solidCircles.push([spSnack.x, spSnack.z, 2.1])
  // Cozy warm wooden kiosk counter & tiled eaves
  box(snackPav, 0xc76b3c, 0, 0.68, 0, 2.8, 1.36, 1.85, 0.1)
  box(snackPav, 0xfff2d2, 0, 1.4, 0, 3.05, 0.14, 2.05, 0.06)
  for (const sx of [-1.22, 1.22]) {
    for (const sz of [-0.78, 0.78]) disc(snackPav, 0x8f4526, sx, 2.25, sz, 0.09, 2.0)
  }
  // Curved warm pagoda-style pitched eaves + glowing red lanterns!
  const roofMat = new T.MeshStandardMaterial({ color: 0xd94538, roughness: 0.48 })
  const pavRoof = new T.Mesh(new T.ConeGeometry(2.45, 1.3, 4), roofMat)
  pavRoof.rotation.y = PI / 4
  pavRoof.position.y = 3.72
  pavRoof.castShadow = true
  snackPav.add(pavRoof)
  ball(snackPav, 0xffc83b, 0, 4.45, 0, 0.24)
  const lanternMat = new T.MeshStandardMaterial({ color: 0xff5a45, emissive: 0xff7034, emissiveIntensity: 0.85 })
  registerNeon?.(lanternMat, 0.65, 2.0)
  for (const sx of [-1.42, 1.42]) {
    const lan = new T.Mesh(new T.SphereGeometry(0.24, 10, 8), lanternMat)
    lan.scale.set(1, 1.25, 1)
    lan.position.set(sx, 2.85, 1.05)
    snackPav.add(lan)
  }
  // Menu Signboard
  const snackSign = new T.Mesh(
    new T.BoxGeometry(2.55, 0.85, 0.14),
    new T.MeshStandardMaterial({ map: makeStallSign('#8a3520', '#ffd052', '🥟 暖心小吃亭', '热气包子 · 蜂蜜曲奇'), roughness: 0.4 })
  )
  snackSign.position.set(0, 3.12, 1.15)
  snackPav.add(snackSign)
  // Large stacked bamboo steamer with plump white Baozi + golden chocolate-chip cookies display!
  const steamerPos = new T.Vector3()
  const steamer = group(snackPav, -0.68, 1.48, 0.15)
  disc(steamer, 0xdba058, 0, 0.2, 0, 0.55, 0.36)
  disc(steamer, 0xc78b44, 0, 0.45, 0, 0.56, 0.22)
  for (let i = 0; i < 5; i++) {
    const a = i * PI * 2 / 5
    const r = i === 0 ? 0 : 0.26
    ball(steamer, 0xfffaf0, cos(a) * r, 0.6, sin(a) * r, 0.15, 0.12, 0.15)
  }
  // Cookie tray on right side
  box(snackPav, 0xf2c98a, 0.62, 1.52, 0.15, 0.95, 0.08, 0.72, 0.03)
  for (let i = 0; i < 6; i++) {
    const cx = 0.32 + (i % 3) * 0.3, cz = -0.02 + Math.floor(i / 3) * 0.32
    disc(snackPav, 0xdc8c38, cx, 1.59, cz, 0.12, 0.05)
    ball(snackPav, 0x5c2f18, cx + 0.03, 1.62, cz, 0.03)
    ball(snackPav, 0x5c2f18, cx - 0.04, 1.62, cz + 0.03, 0.025)
  }

  // ===== B. 冰淇淋车（萌萌最爱！）(12.2, 8.8) =====
  const spIce = PLAZA_SPOTS.iceCreamCart
  const iceCart = group(world, spIce.x, 0, spIce.z)
  iceCart.rotation.y = atan2(-spIce.x, -spIce.z)
  solidCircles.push([spIce.x, spIce.z, 2.0])
  // Pastel pink & mint truck body + wheels
  box(iceCart, 0xff9ec4, 0, 0.85, 0, 2.65, 1.25, 1.55, 0.16)
  box(iceCart, 0xfff8e8, 0, 1.52, 0, 2.75, 0.16, 1.66, 0.06)
  for (const sx of [-0.92, 0.92]) {
    disc(iceCart, 0x3b334f, sx, 0.34, 0.78, 0.34, 0.16).rotation.x = PI / 2
    disc(iceCart, 0xfff4c8, sx, 0.34, 0.87, 0.15, 0.05).rotation.x = PI / 2
    disc(iceCart, 0x3b334f, sx, 0.34, -0.78, 0.34, 0.16).rotation.x = PI / 2
  }
  // Frosted display freezer filled with colorful ice-cream scoops!
  const caseGlass = new T.Mesh(
    new T.BoxGeometry(1.75, 0.56, 0.88),
    new T.MeshStandardMaterial({ color: 0xd6f8ff, transparent: true, opacity: 0.42, roughness: 0.1, depthWrite: false })
  )
  caseGlass.position.set(0, 1.86, 0.25)
  iceCart.add(caseGlass)
  const scoopCols = [0xff8ab8, 0x7ef0ff, 0xffe46b, 0xa8f09c, 0xd49eff]
  for (let i = 0; i < 5; i++) {
    ball(iceCart, scoopCols[i], -0.64 + i * 0.32, 1.78, 0.25, 0.15)
  }
  // Striped pastel awning & GIANT roof double-scoop spiral cone sculpture!
  for (const sx of [-1.2, 1.2]) disc(iceCart, 0xfff6e0, sx, 2.32, -0.45, 0.07, 1.65)
  for (let i = 0; i < 7; i++) {
    box(iceCart, i % 2 ? 0xff7da6 : 0xfff9ee, -1.2 + i * 0.4, 3.05, 0.1, 0.4, 0.16, 1.95, 0.04)
  }
  const giantCone = group(iceCart, 0, 3.35, 0)
  const gConeMesh = new T.Mesh(new T.ConeGeometry(0.44, 1.05, 14), new T.MeshStandardMaterial({ color: 0xeaa95e, roughness: 0.55 }))
  gConeMesh.rotation.x = PI
  gConeMesh.position.y = 0.48
  giantCone.add(gConeMesh)
  ball(giantCone, 0xff85b8, 0, 1.15, 0, 0.5)
  ball(giantCone, 0x7cf0ff, 0.12, 1.62, 0.05, 0.4)
  ball(giantCone, 0xff4662, 0.12, 2.04, 0.05, 0.14) // Cherry on top!
  const iceSign = new T.Mesh(
    new T.BoxGeometry(2.3, 0.72, 0.12),
    new T.MeshStandardMaterial({ map: makeStallSign('#ff6ea6', '#fff5cc', '🍦 萌萌冰淇淋车', '缤纷双球 · 梦幻甜筒'), roughness: 0.35 })
  )
  iceSign.position.set(0, 0.88, 0.84)
  iceCart.add(iceSign)

  // ===== C. 独立棉花糖车（小笨笨最爱！）(12.2, -8.8) =====
  const spCotton = PLAZA_SPOTS.cottonCandyCart
  const cottonCart = group(world, spCotton.x, 0, spCotton.z)
  cottonCart.rotation.y = atan2(-spCotton.x, -spCotton.z)
  solidCircles.push([spCotton.x, spCotton.z, 1.85])
  box(cottonCart, 0x5cccf5, 0, 0.68, 0, 2.15, 0.92, 1.32, 0.14)
  box(cottonCart, 0xfff5dc, 0, 1.18, 0, 2.32, 0.14, 1.48, 0.06)
  for (const sx of [-0.82, 0.82]) {
    disc(cottonCart, 0x3b334f, sx, 0.3, 0.68, 0.3, 0.14).rotation.x = PI / 2
    disc(cottonCart, 0xffcf46, sx, 0.3, 0.76, 0.13, 0.04).rotation.x = PI / 2
    disc(cottonCart, 0xfff5dc, sx, 2.02, 0, 0.06, 1.65)
  }
  box(cottonCart, 0xff94c8, 0, 2.86, 0, 2.46, 0.24, 1.65, 0.08)
  // Transparent spinning sugar-floss bowl dome!
  disc(cottonCart, 0xffd058, -0.45, 1.38, 0, 0.44, 0.28)
  const sugarDome = new T.Mesh(
    new T.SphereGeometry(0.46, 14, 10, 0, PI * 2, 0, PI * 0.55),
    new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.38, roughness: 0.1, depthWrite: false })
  )
  sugarDome.position.set(-0.45, 1.48, 0)
  cottonCart.add(sugarDome)
  const sugarSpinner = ball(cottonCart, 0xffa6d4, -0.45, 1.62, 0, 0.28, 0.22, 0.28)
  // Rainbow fluffy cotton-candy display rack on right side!
  const cottonRack = group(cottonCart, 0.56, 1.45, 0)
  const ccCols = [0xff94c8, 0x7cecff, 0xffe478, 0xd49eff]
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2
    disc(cottonRack, 0xfff6e0, cos(a) * 0.22, 0.22, sin(a) * 0.22, 0.02, 0.45)
    ball(cottonRack, ccCols[i], cos(a) * 0.22, 0.54 + (i % 2) * 0.12, sin(a) * 0.22, 0.22, 0.26, 0.22)
  }
  const cottonSign = new T.Mesh(
    new T.BoxGeometry(2.05, 0.68, 0.12),
    new T.MeshStandardMaterial({ map: makeStallSign('#359be8', '#ffd8f0', '☁️ 云朵棉花糖车', '小笨笨最爱 · 蓬松彩虹糖'), roughness: 0.35 })
  )
  cottonSign.position.set(0, 0.72, 0.72)
  cottonCart.add(cottonSign)

  // ===== D. 独立气球车（宝宝熊最爱！）(-12.2, -8.8) =====
  const spBal = PLAZA_SPOTS.balloonCart
  const balloonCart = group(world, spBal.x, 0, spBal.z)
  balloonCart.rotation.y = atan2(-spBal.x, -spBal.z)
  solidCircles.push([spBal.x, spBal.z, 1.85])
  box(balloonCart, 0xff6b84, 0, 0.65, 0, 2.05, 0.88, 1.28, 0.14)
  box(balloonCart, 0xfff3d4, 0, 1.14, 0, 2.22, 0.14, 1.44, 0.06)
  for (const sx of [-0.78, 0.78]) {
    disc(balloonCart, 0x3b334f, sx, 0.3, 0.66, 0.3, 0.14).rotation.x = PI / 2
    disc(balloonCart, 0xffcf46, sx, 0.3, 0.74, 0.13, 0.04).rotation.x = PI / 2
    disc(balloonCart, 0xfff3d4, sx, 1.92, 0, 0.055, 1.55)
  }
  box(balloonCart, 0x19a99d, 0, 2.72, 0, 2.32, 0.22, 1.56, 0.08)
  // Lush bouquet of 12 swaying colorful balloons towering above the cart!
  const cartBalloons = group(balloonCart, 0, 2.85, 0)
  for (let i = 0; i < 12; i++) {
    const a = i * PI * 2 / 12
    const r = 0.35 + (i % 3) * 0.28
    const by = 0.65 + (i % 4) * 0.28
    const bMesh = new T.Mesh(balloonGeo, balloonMats[i % balloonMats.length])
    bMesh.scale.set(0.88, 1.05, 0.88)
    bMesh.position.set(cos(a) * r, by, sin(a) * r)
    cartBalloons.add(bMesh)
  }
  const balSign = new T.Mesh(
    new T.BoxGeometry(1.98, 0.66, 0.12),
    new T.MeshStandardMaterial({ map: makeStallSign('#e84d6a', '#ffe885', '🎈 七彩气球花车', '宝宝熊最爱 · 牵气球逛园'), roughness: 0.35 })
  )
  balSign.position.set(0, 0.68, 0.7)
  balloonCart.add(balSign)

  // ===== E. 3 Glowing Park Vending Machines (自动售卖机!) =====
  const vendingNodes = []
  for (const vm of VENDING_MACHINES) {
    const g = group(world, vm.x, 0, vm.z)
    g.rotation.y = vm.ry
    solidCircles.push([vm.x, vm.z, 1.25])
    box(g, vm.color, 0, 1.25, 0, 1.48, 2.5, 1.05, 0.12)
    box(g, 0xfff7e2, 0, 2.54, 0, 1.56, 0.14, 1.12, 0.06)
    // Luminous drink showcase window (3 rows of colorful cans!)
    const winMat = new T.MeshStandardMaterial({
      color: 0xe6fbff, emissive: 0x62d8ff, emissiveIntensity: 0.72, roughness: 0.18
    })
    registerNeon?.(winMat, 0.6, 1.9)
    const win = new T.Mesh(new T.BoxGeometry(0.92, 1.28, 0.08), winMat)
    win.position.set(-0.14, 1.62, 0.51)
    g.add(win)
    // Mini drink cans arranged neatly inside display window
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        disc(g, colors[(r * 4 + c) % colors.length], -0.44 + c * 0.2, 1.96 - r * 0.36, 0.56, 0.06, 0.18)
      }
    }
    // Neon keypad panel & glowing pickup chute
    const btnMat = new T.MeshStandardMaterial({ color: 0xffe066, emissive: 0xffb329, emissiveIntensity: 1.0 })
    registerNeon?.(btnMat, 0.75, 2.0)
    const padPanel = new T.Mesh(new T.BoxGeometry(0.26, 0.72, 0.08), btnMat)
    padPanel.position.set(0.48, 1.56, 0.52)
    g.add(padPanel)
    box(g, 0x24263b, 0, 0.48, 0.5, 1.08, 0.42, 0.12, 0.04)
    vendingNodes.push({ spec: vm, node: g })
  }

  // ===== F. Upgraded Classic Toys: Castle Cannon, Music Box, Flower Bench, Soccer Goal + Ball =====
  const spCan = PLAZA_SPOTS.cannon
  const cannon = group(world, spCan.x, spCan.y, spCan.z)
  disc(cannon, 0x38314a, 0, 0.14, 0, 0.52, 0.28)
  const barrel = group(cannon, 0, 0.36, 0)
  barrel.rotation.x = -0.55
  disc(barrel, 0xffbd38, 0, 0.48, 0, 0.26, 1.05)
  disc(barrel, 0xf55446, 0, 1.0, 0, 0.32, 0.16)

  const spMusic = PLAZA_SPOTS.musicBox
  const musicBox = group(world, spMusic.x, 0, spMusic.z)
  solidCircles.push([spMusic.x, spMusic.z, 1.1])
  disc(musicBox, 0x358dce, 0, 0.45, 0, 0.64, 0.9)
  disc(musicBox, 0xffcf46, 0, 0.96, 0, 0.7, 0.14)
  const crank = group(musicBox, 0, 1.3, 0)
  ball(crank, 0xff7b91, 0, 0, 0, 0.26)
  box(crank, 0xffcf46, 0, 0.24, 0, 0.48, 0.08, 0.12, 0.02)
  const musicRing = new T.Mesh(
    new T.TorusGeometry(1.2, 0.07, 8, 32),
    new T.MeshBasicMaterial({ color: 0xffe478, transparent: true, opacity: 0, depthWrite: false })
  )
  musicRing.rotation.x = PI / 2
  musicRing.position.y = 0.24
  musicBox.add(musicRing)
  let musicPulse = 0, musicSongIdx = 0

  const spFlower = PLAZA_SPOTS.flowerBench
  const flowerBench = group(world, spFlower.x, 0, spFlower.z)
  solidCircles.push([spFlower.x, spFlower.z, 1.1])
  disc(flowerBench, 0xc97b42, 0, 0.32, 0, 0.72, 0.64)
  disc(flowerBench, 0xfff3d4, 0, 0.66, 0, 0.78, 0.08)
  for (let i = 0; i < 7; i++) {
    const a = i * PI * 2 / 7
    ball(flowerBench, colors[i % colors.length], cos(a) * 0.38, 0.8, sin(a) * 0.38, 0.15, 0.13, 0.15)
  }
  ball(flowerBench, 0xffe478, 0, 0.86, 0, 0.18, 0.15, 0.18)

  const spGoal = PLAZA_SPOTS.soccerGoal
  const goalPos = new T.Vector3(spGoal.x, 0, spGoal.z)
  const goalYaw = spGoal.yaw
  const goalGroup = group(world, goalPos.x, 0, goalPos.z)
  goalGroup.rotation.y = goalYaw
  for (const s of [-1, 1]) {
    disc(goalGroup, 0xfff6de, s * 1.65, 1.25, 0, 0.1, 2.5)
    disc(goalGroup, 0xfff6de, s * 1.65, 0.95, -1.05, 0.08, 1.9)
    box(goalGroup, 0x45d1c6, s * 1.65, 2.1, -0.52, 0.12, 0.12, 1.12, 0.03)
  }
  box(goalGroup, 0xff6584, 0, 2.48, 0, 3.48, 0.2, 0.2, 0.06)
  const netBack = new T.Mesh(
    new T.PlaneGeometry(3.2, 2.3, 10, 7),
    new T.MeshBasicMaterial({ color: 0xfff9e6, transparent: true, opacity: 0.35, side: T.DoubleSide, wireframe: true })
  )
  netBack.position.set(0, 1.2, -1.05)
  goalGroup.add(netBack)
  let goalCount = 0, goalCooldown = 0

  const ballR = 0.68
  const plazaBallMesh = new T.Mesh(
    new T.SphereGeometry(ballR, 22, 16),
    new T.MeshStandardMaterial({ map: circusBallTexture(), roughness: 0.35 })
  )
  plazaBallMesh.castShadow = plazaBallMesh.receiveShadow = true
  plazaBallMesh.position.set(PLAZA_SPOTS.soccerBall.x, ballR + 0.08, PLAZA_SPOTS.soccerBall.z)
  root.add(plazaBallMesh)
  const pBall = { mesh: plazaBallMesh, vx: 0, vy: 0, vz: 0, cd: 0 }
  const rollAxis = new T.Vector3()

  // ===== Interactive Spots Registry =====
  const spots = [
    { id: 'snackPavilion', x: spSnack.x, z: spSnack.z, y: 0, r: 3.4, prompt: '在小吃亭吃热包子与曲奇 🥟' },
    { id: 'iceCreamCart', x: spIce.x, z: spIce.z, y: 0, r: 3.4, prompt: '买一支萌萌最爱双球冰淇淋 🍦' },
    { id: 'cottonCandyCart', x: spCotton.x, z: spCotton.z, y: 0, r: 3.2, prompt: '领一支彩虹云朵棉花糖 ☁️' },
    { id: 'balloonCart', x: spBal.x, z: spBal.z, y: 0, r: 3.2, prompt: '牵一只七彩悬浮气球 🎈' },
    { id: 'flowerBench', x: spFlower.x, z: spFlower.z, y: 0, r: 2.8, prompt: '编戴游乐场鲜花环 🌸' },
    { id: 'musicBox', x: spMusic.x, z: spMusic.z, y: 0, r: 2.8, prompt: '摇响游乐场八音盒 🎵' },
    { id: 'cannon', x: spCan.x, z: spCan.z, y: spCan.y, r: 3.0, prompt: '启动糖果城堡迪士尼烟花大秀 🎆' },
    { id: 'guideKiosk', x: PLAZA_SPOTS.guideKiosk.x, z: PLAZA_SPOTS.guideKiosk.z, y: 0, r: 3.0, prompt: '打开全园导览与路线导航 🗺️' },
    ...(fireworks ? [{
      id: 'fireworkConsole',
      x: fireworks.consolePos.x,
      z: fireworks.consolePos.z,
      y: fireworks.consolePos.y,
      r: 3.4,
      prompt: '点亮迪士尼级城堡烟花秀 🎆'
    }] : []),
    ...(beach?.beachSpots ? beach.beachSpots.map(bs => ({
      id: bs.id,
      isBeach: true,
      x: bs.x,
      z: bs.z,
      y: bs.y ?? 0,
      r: bs.r ?? 3.6,
      prompt: bs.prompt,
      hitNode: bs.hitNode
    })) : []),
    ...VENDING_MACHINES.map(vm => ({
      id: vm.id, isVending: true, x: vm.x, z: vm.z, y: 0, r: 3.0, prompt: `投币购买饮品（${vm.name}）🥤`
    }))
  ]

  // Floating subtle golden indicator gems above interactive stalls
  const gemGeo = new T.OctahedronGeometry(0.22, 0)
  const spotGems = spots.filter(s => !s.isBeach && s.id !== 'fireworkConsole').map(s => {
    const m = new T.Mesh(gemGeo, new T.MeshBasicMaterial({ color: s.isVending ? 0x6ef6ff : 0xffe066 }))
    const gh = s.id === 'cannon' ? 1.65 : s.id === 'flowerBench' ? 1.85 : s.isVending ? 3.15 : 4.25
    m.position.set(s.x, s.y + gh, s.z)
    root.add(m)
    return { spot: s, mesh: m, baseY: m.position.y }
  })

  // Helper: Trigger Character-Favorite Easter Egg (works whether playing as that plushie or with them in party!)
  function triggerFavoriteEasterEgg(favId, favLines, normalLine, icon, diaryText) {
    const favFriend = friends.find(f => f.actor.index === favId)
    const isPlayerFav = playerIndex === favId
    const res = addBond(favId, 3)
    const bondTag = res.leveledUp ? ` ♥ 羁绊升级：${res.title}` : `（${names[favId]}好感 +3 ♥）`

    if (isPlayerFav) {
      travelLiving.cheer(bear, favLines.self, { mood: 'happy', voice: 'cheer', fx: '♥', duration: 3.8 })
      spawnSparks(bear.root.position, [0xff6ea8, 0xffe066, 0xffffff], 18, { speed: 3.8, up: 5.2 })
      say(`${icon} 【${names[favId]}最爱彩蛋！】${favLines.banner}${bondTag}`, 4.2)
    } else if (favFriend && favFriend.following) {
      favFriend.actor.root.position.y += 0.35
      travelLiving.cheer(favFriend.actor, favLines.pal, { mood: 'happy', voice: 'cheer', fx: '♥', duration: 3.8 })
      spawnSparks(favFriend.actor.root.position, [0xff6ea8, 0xffe066, 0x66e8ff], 18, { speed: 3.8, up: 5.2 })
      say(`${icon} 【${names[favId]}最爱彩蛋！】${names[favId]}开心地蹦起来啦！${bondTag}`, 4.2)
    } else {
      const speaker = friends.find(f => f.following)?.actor ?? bear
      travelLiving.cheer(speaker, normalLine, { mood: 'happy', voice: 'happy', fx: '✨', duration: 3.2 })
      say(`${icon} ${normalLine}（提示：带${names[favId]}来还能触发专属最爱彩蛋哦 ♥）`, 3.8)
    }
    if (diaryText) addDiaryEntry({ icon, actorId: isPlayerFav ? favId : playerIndex, text: diaryText })
  }

  function dropFruitsFromTree(tx, tz) {
    let n = 0
    for (const f of fruitPool) {
      if (n >= 3) break
      if (f.age < f.life) continue
      f.age = 0; f.life = 3.2
      const a = Math.random() * PI * 2
      f.node.position.set(tx + cos(a) * 0.85, 2.8 + Math.random() * 0.5, tz + sin(a) * 0.85)
      f.vx = cos(a) * (1.3 + Math.random() * 1.2)
      f.vz = sin(a) * (1.3 + Math.random() * 1.2)
      f.vy = 1.8 + Math.random() * 1.4
      f.node.visible = true
      n++
    }
  }

  function nearestSpot(pos) {
    let best = null, bestD = Infinity
    for (const s of spots) {
      if (abs(pos.y - s.y) > 2.2) continue
      const d = hypot(pos.x - s.x, pos.z - s.z)
      if (d < s.r && d < bestD) { bestD = d; best = s }
    }
    if (best) return best
    if (pos.y < 1.6 && park.trees) {
      let bestTree = null, td = 3.2
      for (const [tx, tz] of park.trees) {
        const d = hypot(pos.x - tx, pos.z - tz)
        if (d < td) { td = d; bestTree = { id: 'fruitTree', x: tx, z: tz, y: 0, prompt: '摇晃果树摘金果子 🍊' } }
      }
      if (bestTree) return bestTree
    }
    return null
  }

  const MUSIC_MELODIES = [
    ['星光乐园华尔兹', [523, 659, 784, 1046, 880, 784, 659, 523]],
    ['旋转木马圆舞曲', [659, 784, 880, 1046, 988, 880, 784, 659]],
    ['云霄梦幻进行曲', [523, 523, 784, 784, 880, 880, 784, 698]]
  ]

  let eatUntil = 0
  let snackSteamCd = 0

  function triggerSpot(spot, time) {
    if (!spot) return false
    if (spot.id === 'guideKiosk') {
      sound(660)
      onOpenGuide?.()
      return true
    }
    if (spot.id === 'snackPavilion') {
      eatUntil = time + 2.4
      showTreat('bao', time, 7.0)
      steamer.getWorldPosition(steamerPos)
      puffSteam(steamerPos, 8, 0.45)
      spawnSparks(bear.root.position, [0xfff5d6, 0xffb84c, 0xff7b54], 14, { speed: 2.8, up: 4.0 })
      parkSound?.eatWarm?.()
      const isNew = recordParkFun('snackPavilion')
      recordTrip('park', '小吃亭品尝热包子与饼干')
      triggerFavoriteEasterEgg(
        1,
        {
          self: '哇！！刚出笼的白胖热包子和香脆曲奇，这可是熊哥哥最爱的美味呀 🥟🍪♥',
          pal: '哇塞！是我最爱的热气大包子和蜂蜜曲奇！快分我一个，太香啦 🥟🍪♥',
          banner: '刚出笼的热包子配香脆曲奇，熊哥哥幸福得直转圈！'
        },
        '热腾腾的白胖包子和香脆曲奇饼干，闻起来太香啦 🥟🍪',
        '🥟',
        isNew ? '在巨型游乐场暖心小吃亭享用了刚出笼的热包子和蜂蜜曲奇，熊哥哥开心得跳了起来！' : ''
      )
      return true
    }
    if (spot.id === 'iceCreamCart') {
      eatUntil = time + 2.4
      showTreat('ice', time, 7.0)
      spawnSparks(bear.root.position, [0xff94c8, 0x7ef0ff, 0xffffff, 0xffe46b], 16, { speed: 3.1, up: 4.4 })
      parkSound?.iceCreamJingle?.()
      const isNew = recordParkFun('iceCreamCart')
      recordTrip('park', '冰淇淋车品尝双球蛋筒')
      triggerFavoriteEasterEgg(
        0,
        {
          self: '耶——！草莓配海盐双球冰淇淋！！这是萌萌全宇宙最爱的甜品啦 🍦✨♥',
          pal: '哇！萌萌最爱的双球冰淇淋车来啦！冰冰凉凉超级甜 🍦♥',
          banner: '冰爽绵密的双球螺旋冰淇淋，萌萌眼睛都亮成小星星啦！'
        },
        '拿到了冰爽绵密的双球彩虹冰淇淋，夏天感拉满 🍦✨',
        '🍦',
        isNew ? '在游乐场粉彩冰淇淋车买到了双球螺旋蛋筒，萌萌超级满足！' : ''
      )
      return true
    }
    if (spot.id === 'cottonCandyCart') {
      eatUntil = time + 2.3
      showTreat('cotton', time, 7.0)
      spawnSparks(bear.root.position, [0xffa6d4, 0x8deaff, 0xffe478, 0xffffff], 15, { speed: 2.9, up: 4.1 })
      sound(680); setTimeout(() => sound(920), 110)
      const isNew = recordParkFun('cottonCandyCart')
      recordTrip('park', '棉花糖车领彩虹云朵棉花糖')
      triggerFavoriteEasterEgg(
        2,
        {
          self: '软绵绵像云朵一样的彩虹棉花糖！！小笨笨最最喜欢啦 ☁️🍭♥',
          pal: '汪呼！是我最爱的软绵绵彩虹棉花糖，耳朵都要甜得翘起来啦 ☁️♥',
          banner: '入口即化的云朵彩虹棉花糖，小笨笨开心得直摇尾巴！'
        },
        '领了一支蓬松软绵绵的彩虹云朵棉花糖 ☁️🍭',
        '☁️',
        isNew ? '在游乐场棉花糖车卷了一大朵彩虹棉花糖，小笨笨吃得满脸甜甜的！' : ''
      )
      return true
    }
    if (spot.id === 'balloonCart') {
      releaseBalloons(new T.Vector3(spBal.x, 1.8, spBal.z), 8)
      handBalloon.visible = true
      handBalloonColor = (handBalloonColor + 1) % balloonMats.length
      hbSphere.material = balloonMats[handBalloonColor]
      spawnSparks(bear.root.position, colors, 14, { speed: 2.8, up: 4.2 })
      sound(660); setTimeout(() => sound(880), 115); setTimeout(() => sound(1046), 230)
      const isNew = recordParkFun('balloonCart')
      recordTrip('park', '气球花车牵彩色氦气球')
      triggerFavoriteEasterEgg(
        3,
        {
          self: '哇啊！五颜六色会飞的大气球！！宝宝熊最喜欢牵着气球逛游乐场啦 🎈♥',
          pal: '哇——大气球飘在头顶上！宝宝熊最喜欢气球花车啦，好漂亮 🎈♥',
          banner: '牵上了亮晶晶的悬浮氦气球，宝宝熊高兴得拍起小手！'
        },
        '在气球花车牵了一只彩色悬浮氦气球，还放飞了一群庆祝气球 🎈',
        '🎈',
        isNew ? '在游乐场七彩气球花车牵了最喜欢的彩色气球，宝宝熊舍不得放手！' : ''
      )
      return true
    }
    if (spot.isVending) {
      const drink = VENDING_DRINKS[Math.floor(Math.random() * VENDING_DRINKS.length)]
      eatUntil = time + 2.2
      showTreat('can', time, 6.5, drink.color)
      parkSound?.vendingDispense?.()
      spawnSparks(new T.Vector3(spot.x, 1.1, spot.z), [drink.color, 0xffffff, 0x7ef8ff], 15, { speed: 3.2, up: 4.2 })
      const isNew = recordParkFun('vendingMachine')
      if (isNew) addDiaryEntry({ icon: '🥤', actorId: playerIndex, text: `在巨型游乐场自动售卖机投币买到了${drink.name}，伙伴们围在一起干杯！` })
      recordTrip('park', `自动售卖机 · ${drink.name}`)
      say(`🪙 咔哒嘶——！自动售卖机掉出「${drink.icon} ${drink.name}」！${drink.line}`, 4.0)
      // Cheer player + companions (including Bubu!)
      const activePals = friends.filter(f => f.following)
      if (activePals.length) {
        const pick = activePals[Math.floor(Math.random() * activePals.length)]
        addBond(pick.actor.index, 2)
        travelLiving.cheer(pick.actor, `哇！是${drink.name}呀，好冰爽好喝 ${drink.icon}✨`, { mood: 'happy', voice: 'happy', fx: '✨', duration: 3.4 })
      } else {
        travelLiving.cheer(bear, drink.line, { mood: 'happy', voice: 'happy', fx: '✨', duration: 3.2 })
      }
      return true
    }
    if (spot.id === 'flowerBench') {
      flowerCrown.visible = !flowerCrown.visible
      spawnSparks(bear.root.position, colors, 14, { speed: 2.8, up: 3.8 })
      sound(587); setTimeout(() => sound(784), 100); setTimeout(() => sound(1046), 200)
      if (flowerCrown.visible) {
        const isNew = recordParkFun('flowerCrown')
        if (isNew) addDiaryEntry({ icon: '🌸', actorId: playerIndex, text: '在星光广场花环工坊编了一顶七彩小花环戴在头上，伙伴们都夸好看！' })
        recordTrip('park', '编戴鲜花环')
        const hasBroccoli = playerIndex === 5 || friends.some(f => f.following && f.actor.index === 5)
        if (hasBroccoli) {
          triggerFavoriteEasterEgg(
            5,
            {
              self: '哇！！鲜花环戴在蓬松绿花球上，简直像开花的春之菜花精灵 🌸🥦♥',
              pal: '哇塞！七彩鲜花环和我蓬松的大花球超级配呀，快帮我也编一顶 🌸🥦♥',
              banner: '鲜花环配蓬松绿花球，菜花美得像移动的小花园！'
            },
            '编好了一顶七彩鲜花环戴在头上！再按一次可摘下 ✨',
            '🌸',
            ''
          )
        } else {
          say('🌸 编好了一顶七彩鲜花环戴在头上！再按一次可摘下 ✨', 3.4)
          const pal = friends.find(f => f.following)?.actor ?? bear
          travelLiving.cheer(pal, '哇！戴上鲜花环超级可爱呀 🌸♥', { mood: 'happy', voice: 'happy', fx: '♥', duration: 3.0 })
        }
      } else {
        say('🌸 轻轻摘下了小花环放回花篮里~', 2.4)
      }
      return true
    }
    if (spot.id === 'fruitTree') {
      dropFruitsFromTree(spot.x, spot.z)
      eatUntil = time + 1.9
      spawnSparks(new T.Vector3(spot.x, 2.8, spot.z), [0xffad29, 0x67c348, 0xffe478], 12, { speed: 2.6, up: 3.2 })
      sound(440); setTimeout(() => sound(659), 110); setTimeout(() => sound(880), 220)
      const isNew = recordParkFun('fruitTree')
      if (isNew) addDiaryEntry({ icon: '🍊', actorId: playerIndex, text: '晃了晃巨型乐园外圈的果树，接住甜甜的金橘子和伙伴们一起分着吃！' })
      recordTrip('park', '摇晃果树摘果子')
      const hasCarrot = playerIndex === 6 || friends.some(f => f.following && f.actor.index === 6)
      if (hasCarrot) {
        triggerFavoriteEasterEgg(
          6,
          {
            self: '哗啦啦——接住三颗金灿灿的小橘子！和橘红胡萝卜颜色超配呀 🍊🥕♥',
            pal: '哇哈哈！满地金橘子滚过来啦！橘红战队大丰收，快分我一颗 🍊🥕♥',
            banner: '阳光果树大丰收，胡萝卜捧着金橘子开心得直蹦跶！'
          },
          '哗啦啦摇下三颗金灿灿的小果子！咔哧咬一口超甜 ✨',
          '🍊',
          ''
        )
      } else {
        say('🍊 哗啦啦摇下三颗金灿灿的小果子！咔哧咬一口超甜 ✨', 3.4)
        const pal = friends.find(f => f.following)?.actor ?? bear
        travelLiving.cheer(pal, '哇掉金橘子啦！分我一颗嘛 🍊', { mood: 'happy', voice: 'giggle', fx: '✨', duration: 3.0 })
      }
      return true
    }
    if (spot.id === 'cannon' || spot.id === 'fireworkConsole') {
      if (spot.id === 'cannon') {
        barrel.scale.set(1.25, 0.8, 1.25)
        releaseBalloons(new T.Vector3(spCan.x, spCan.y + 1.0, spCan.z), 10)
        spawnSparks(new T.Vector3(spCan.x, spCan.y + 1.2, spCan.z), colors, 22, { speed: 5.5, up: 7.5 })
      } else if (fireworks) {
        spawnSparks(fireworks.consolePos, [0xffd858, 0xff6ea8, 0x6ef6ff], 18, { speed: 4.0, up: 5.2 })
      }
      const started = fireworks?.startShow?.({ auto: false })
      if (!started) fireworks?.launchShell?.(0, 'heart')
      triggerConfetti?.()
      sound(523); setTimeout(() => sound(784), 110); setTimeout(() => sound(1046), 220)
      const isNew = recordParkFun('cannon')
      if (isNew) addDiaryEntry({ icon: '🎆', actorId: playerIndex, text: '在糖果梦幻城堡前点亮了迪士尼级盛大高空烟花秀，漫天星火照亮整座乐园！' })
      recordTrip('park', '糖果城堡烟花大秀')
      say(started ? '🎆 糖果城堡迪士尼级烟花大秀璀璨启幕！抬头欣赏漫天心形与黄金垂柳礼花 ✨' : '🎆 加放一枚璀璨心形城堡礼花弹！✨', 4.2)
      const pal = friends.find(f => f.following)?.actor ?? bear
      travelLiving.cheer(pal, '哇啊！！城堡上空绽放出漫天大烟花啦，太浪漫咯 🎆✨', { mood: 'happy', voice: 'cheer', fx: '✨', duration: 3.6 })
      return true
    }
    if (spot.isBeach && beach) {
      const res = beach.triggerBeachSpot(spot.id, bear.root.position, time)
      if (!res) return false
      if (res.sparksAt) spawnSparks(res.sparksAt, [0xffe066, 0x62f2ff, 0xff82a8, 0xffffff], 14, { speed: 3.2, up: 4.2 })
      if (spot.id === 'beachTiki') {
        eatUntil = time + 2.2
        showTreat('can', time, 6.5, 0x45d8b8)
        parkSound?.vendingDispense?.()
      } else {
        sound(620); setTimeout(() => sound(840), 100)
      }
      if (res.funKey) {
        const isNew = recordParkFun(res.funKey)
        if (isNew) addDiaryEntry({ icon: '🏖️', actorId: playerIndex, text: `在黄金日光海滩体验了「${spot.prompt.replace(/[^\u4e00-\u9fa5]/g, '')}」，海风暖洋洋的！` })
      }
      recordTrip('park', '黄金日光海滩游玩')
      say(res.banner, 3.6)
      const pal = friends.find(f => f.following)?.actor ?? bear
      travelLiving.cheer(pal, res.palLine, { mood: 'happy', voice: 'happy', fx: '✨', duration: 3.2 })
      if (res.sitNode) onSitBeachSpot?.(spot.id, res.sitNode)
      return true
    }
    if (spot.id === 'musicBox') {
      musicPulse = 1
      const [mName, notes] = MUSIC_MELODIES[musicSongIdx++ % MUSIC_MELODIES.length]
      notes.forEach((hz, i) => setTimeout(() => sound(hz), i * 130))
      spawnSparks(new T.Vector3(spMusic.x, 1.2, spMusic.z), colors, 12, { speed: 2.8, up: 4.0 })
      const isNew = recordParkFun('musicBox')
      if (isNew) addDiaryEntry({ icon: '🎵', actorId: playerIndex, text: '在星光广场摇响了八音盒，和伙伴们一起跟着旋律转圈！' })
      recordTrip('park', '游乐场八音盒')
      say('叮咚叮咚~八音盒奏响《' + mName + '》 🎵', 3.6)
      friends.filter(f => f.following).slice(0, 3).forEach(f => {
        travelLiving.cheer(f.actor, '这首《' + mName + '》超轻快，转圈圈啦 🎶', { mood: 'happy', voice: 'giggle', fx: '♪', duration: 3.2 })
      })
      return true
    }
    return false
  }

  // Ride-specific fun actions (hotkey F or #funBtn)
  function triggerRideFun(ride, inAquarium = false) {
    const pos = bear.root.position
    if (inAquarium && !ride) {
      return onRideSpecial?.('aquariumAurora') ?? {}
    }
    if (ride?.id === 12) {
      spawnSparks(pos, [0xff5478, 0x3ef0ff, 0xffe066, 0xc37cff], 20, { speed: 5.0, up: 4.5, grav: 4, life: 0.9 })
      sound(784); setTimeout(() => sound(1046), 90); setTimeout(() => sound(1318), 180)
      recordParkFun('coasterCheer')
      say('🎢 举起双手欢呼——！！星际过山车释放彩虹星焰加速 ✨⚡', 3.0)
      travelLiving.cheer(bear, '哇啊啊——太爽啦！！ 🎢⚡', { mood: 'happy', voice: 'cheer', fx: '✨', duration: 2.8 })
      return onRideSpecial?.('coasterBoost') ?? {}
    }
    if (ride?.id === 15) {
      parkSound?.yachtHorn?.()
      spawnSparks(pos, [0x7ceeff, 0xffffff, 0xffe46b], 18, { speed: 4.8, up: 4.8 })
      recordParkFun('yachtHorn')
      say('🚤 呜——！游艇汽笛拉响，乘风破浪涡轮加速冲浪啦 🌊✨', 2.8)
      travelLiving.cheer(bear, '乘风破浪冲鸭！海上白浪花太爽啦 🚤🌊', { mood: 'happy', voice: 'cheer', fx: '✨', duration: 2.6 })
      return onRideSpecial?.('yachtBoost') ?? {}
    }
    if (ride?.id === 16) {
      sound(740); setTimeout(() => sound(988), 100)
      spawnSparks(pos, [0xff7da8, 0xffe066, 0x5cecff, 0xc37cff], 20, { speed: 4.2, up: 3.6, grav: 3 })
      recordParkFun('parasailSmoke')
      say('🪂 释放 32 米高空彩虹拉烟！整片蓝湾都成了画布 ✨🌈', 2.8)
      travelLiving.cheer(bear, '哇塞！我在大海天空中画出彩虹啦 🪂🌈', { mood: 'happy', voice: 'cheer', fx: '✨', duration: 2.8 })
      return onRideSpecial?.('parasailSmoke') ?? {}
    }
    if (ride?.id === 'buggy') {
      parkSound?.buggyBell?.()
      spawnSparks(pos, [0x45f0c5, 0xffe066, 0xff7da8], 12, { speed: 3.4, up: 3.2 })
      recordParkFun('buggyBell')
      say('🛺 叮叮——！电动观光车彩虹跑马灯亮起，轻快巡航加速 ✨', 2.4)
      return onRideSpecial?.('buggyHorn') ?? {}
    }
    if (ride?.id === 13) {
      parkSound?.splash?.(false)
      spawnSparks(pos, [0x7ceeff, 0xffffff, 0x34d4f0], 18, { speed: 4.4, up: 5.5 })
      recordParkFun('raftSplash')
      say('🌊 全员泼水大狂欢！亮晶晶峡谷水花四溅 💦', 2.8)
      const pal = friends.find(f => f.following)?.actor ?? bear
      travelLiving.cheer(pal, '哈哈别泼我呀，看我的水花反击 💦😆', { mood: 'happy', voice: 'giggle', fx: '✨', duration: 2.6 })
      return onRideSpecial?.('raftSplash') ?? {}
    }
    if (ride?.id === 0) {
      park.sparkleWheel?.()
      releaseBalloons(pos, 6)
      sound(784); setTimeout(() => sound(1046), 130); setTimeout(() => sound(1318), 260)
      recordParkFun('wheelBell')
      say('🔔 叮铃——敲响巨型摩天轮许愿铃，整圈 36 盏彩灯闪烁起来 ✨', 3.2)
      const pal = friends.find(f => f.following)?.actor ?? bear
      travelLiving.cheer(pal, '哇！整圈摩天轮彩灯亮起来啦，许个心愿吧 ✨', { mood: 'happy', voice: 'happy', fx: '✨', duration: 3.0 })
      return {}
    }
    if (ride?.id === 1) {
      park.boostCarousel?.()
      spawnSparks(pos, colors, 12, { speed: 3.2, up: 3.8 })
      ;[523, 659, 784, 1046].forEach((hz, i) => setTimeout(() => sound(hz), i * 95))
      recordParkFun('carouselBoost')
      say('🎠 双层旋转木马奏响圆舞曲，小马欢快地加速跃起啦 🎶', 3.0)
      travelLiving.cheer(bear, '驾驾！小马飞起来咯 🎠✨', { mood: 'happy', voice: 'giggle', fx: '♪', duration: 2.8 })
      return {}
    }
    if (ride?.id === 2) {
      puffSteam(park.train[0].position.clone().add(new T.Vector3(0, 2.3, 0)), 8, 0.65)
      sound(330); setTimeout(() => sound(440), 160)
      recordParkFun('trainWhistle')
      say('呜——呜——！环园蒸汽小火车拉响汽笛，喷出软绵绵白烟 🚂', 2.8)
      travelLiving.cheer(bear, '呜呜——全园环游出发咯！ 🚂', { mood: 'happy', voice: 'cheer', fx: '♪', duration: 2.6 })
      return {}
    }
    if (ride?.id === 3) {
      sound(540); setTimeout(() => sound(740), 85); setTimeout(() => sound(988), 170)
      spawnSparks(park.car.position, [0xffd858, 0xff6b54, 0xffffff], 14, { speed: 4.5, up: 3.8 })
      recordParkFun('carHorn')
      say('🔥 嘀嘀——大奖赛涡轮氮气开启！全速冲刺 🏎️💨', 2.6)
      return { turbo: 2.4 }
    }
    if (ride?.id === 6) {
      releaseBalloons(pos, 5)
      spawnSparks(new T.Vector3(pos.x, pos.y + 2.2, pos.z), [0xffa834, 0xffe478], 12, { speed: 2.4, up: 3.8 })
      sound(460); setTimeout(() => sound(680), 120)
      recordParkFun('balloonBurner')
      say('🔥 呼呼喷火冲向 28 米云端！按空格跳出展开降落伞滑翔空降全园 🪂', 3.4)
      return { burnerBoost: 1.8 }
    }
    if (ride?.id === 8) {
      const bp = new T.Vector3()
      park.boat.getWorldPosition(bp)
      spawnRipple(bp.x, bp.z)
      spawnSparks(bp, [0x7ce8ff, 0xffffff, 0x4ec8f0], 12, { speed: 2.8, up: 4.0 })
      sound(580); setTimeout(() => sound(460), 110); setTimeout(() => sound(620), 210)
      recordParkFun('duckQuack')
      say('🦆 嘎嘎——！大黄鸭船喷出亮晶晶水花（WASD 自由划船游荷花湖哦）💦', 3.2)
      travelLiving.cheer(bear, '嘎嘎嘎！荷叶间的水花好凉快 🦆💦', { mood: 'happy', voice: 'giggle', fx: '✨', duration: 2.6 })
      return {}
    }
    releaseBalloons(pos, ride ? 6 : 4)
    sound(740); setTimeout(() => sound(988), 110)
    recordParkFun('balloonJoy')
    const pal = friends.find(f => f.following)?.actor ?? bear
    say('噗噗~放飞彩色气球，巨型乐园更热闹啦 🎈✨', 2.8)
    travelLiving.cheer(pal, '耶！气球和微风一起飞起来啦 🎈', { mood: 'happy', voice: 'happy', fx: '✨', duration: 2.6 })
    return {}
  }

  // Direct click on companions OR park gourmet stalls / vending machines!
  const ray = new T.Raycaster()
  const ndc = new T.Vector2()
  let lastPet = 0
  const clickableToys = [
    [snackPav, 'snackPavilion'],
    [iceCart, 'iceCreamCart'],
    [cottonCart, 'cottonCandyCart'],
    [balloonCart, 'balloonCart'],
    [flowerBench, 'flowerBench'],
    [musicBox, 'musicBox'],
    [cannon, 'cannon'],
    ...(fireworks?.consoleNode ? [[fireworks.consoleNode, 'fireworkConsole']] : []),
    ...(beach?.beachSpots ? beach.beachSpots.filter(bs => bs.hitNode).map(bs => [bs.hitNode, bs.id]) : []),
    ...vendingNodes.map(v => [v.node, v.spec.id])
  ]

  function petAt(clientX, clientY, camera, time) {
    if (time - lastPet < 0.42) return false
    ndc.set((clientX / innerWidth) * 2 - 1, -(clientY / innerHeight) * 2 + 1)
    ray.setFromCamera(ndc, camera)
    // 1. Direct click on Oceanarium building / glowing entrance portal -> smooth transition to ./aquarium.html!
    if (aquarium?.portalHitTargets?.length && onEnterAquarium) {
      const hits = ray.intersectObjects(aquarium.portalHitTargets, true)
      if (hits.length && hits[0].distance < 72) {
        lastPet = time
        onEnterAquarium()
        return true
      }
    }
    // 2. Direct click on Buggy Rental Stations -> board nearby buggy!
    if (buggy?.stations?.length && onMountBuggy) {
      for (const st of buggy.stations) {
        if (!st.hitNode) continue
        const hits = ray.intersectObject(st.hitNode, true)
        if (!hits.length || hits[0].distance > 28) continue
        lastPet = time
        onMountBuggy(st)
        return true
      }
    }
    for (const f of friends) {
      const hits = ray.intersectObject(f.actor.root, true)
      if (!hits.length || hits[0].distance > 24) continue
      lastPet = time
      sound(660)
      const res = addBond(f.actor.index, 2)
      const line = f.following ? '嘻嘻，巨型游乐场超好玩，带我去坐过山车和看鲸鲨嘛 ♥' : '找到我啦！快来和我一起玩遍整座游乐场 ✨'
      travelLiving.cheer(f.actor, line, { mood: 'happy', voice: 'giggle', fx: '♥', duration: 3.0 })
      say('轻轻摸了摸' + f.name + (res.leveledUp ? ' ♥ 羁绊升级：' + res.title : ' ♥'), 2.6)
      return true
    }
    for (const [node, id] of clickableToys) {
      const hits = ray.intersectObject(node, true)
      if (!hits.length || hits[0].distance > 26) continue
      lastPet = time
      const sp = spots.find(s => s.id === id)
      if (sp) return triggerSpot(sp, time)
    }
    return false
  }

  function setParachute(on) { parachute.visible = !!on }
  function bounceTrampoline(power = 1) {
    trampBounce = Math.max(trampBounce, power)
    spawnSparks(new T.Vector3(22, 0.9, 16), colors, 12, { speed: 3.6, up: 5.2 })
  }
  function triggerStepNote(idx) {
    const notes = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5]
    sound(notes[idx % notes.length])
    const blk = park.stepBlocks?.[idx]
    if (blk) {
      blk.bounce = 1
      spawnSparks(new T.Vector3(blk.x, blk.h, blk.z), [colors[idx % colors.length], 0xfff7cc], 6, { speed: 2.0, up: 2.6 })
    }
  }

  let trampBounce = 0, petalCd = 0, rippleCd = 0, turboSparkCd = 0, coasterSparkCd = 0

  function update(dt, time, ride, opts = {}) {
    // Animate gourmet stalls!
    giantCone.rotation.y = time * 0.95
    sugarSpinner.rotation.y = time * 4.2
    cartBalloons.position.y = 2.85 + 0.14 * sin(time * 2.5)
    cartBalloons.rotation.z = 0.06 * sin(time * 1.9)
    barrel.scale.lerp(new T.Vector3(1, 1, 1), min(1, dt * 8))

    // Ambient warm steam rising from Baozi Steamer when player is near plaza!
    if (hypot(bear.root.position.x - spSnack.x, bear.root.position.z - spSnack.z) < 35) {
      snackSteamCd -= dt
      if (snackSteamCd <= 0) {
        snackSteamCd = 0.55
        steamer.getWorldPosition(steamerPos)
        puffSteam(steamerPos.add(new T.Vector3(0, 0.45, 0)), 1, 0.28)
      }
    }

    if (handTreat.visible && time > activeTreatUntil) handTreat.visible = false
    if (handBalloon.visible) {
      handBalloon.position.y = 1.48 + 0.12 * sin(time * 3.2)
      handBalloon.rotation.z = 0.1 * sin(time * 2.2)
    }
    if (parachute.visible) parachute.rotation.z = sin(time * 2.8) * 0.12

    if (trampBounce > 0) {
      trampBounce = max(0, trampBounce - dt * 3.2)
      const dip = sin(trampBounce * PI)
      park.trampolineMat.scale.set(1 + dip * 0.08, 1 - dip * 0.22, 1 + dip * 0.08)
    } else if (park.trampolineMat) {
      park.trampolineMat.scale.set(1, 1, 1)
    }

    if (park.stepBlocks) {
      for (const blk of park.stepBlocks) {
        if (blk.bounce > 0) {
          blk.bounce = max(0, blk.bounce - dt * 4.5)
          blk.mesh.position.y = blk.baseY - sin(blk.bounce * PI) * 0.15
        } else blk.mesh.position.y = blk.baseY
      }
    }

    if (opts.turbo > 0 && ride?.id === 3) {
      turboSparkCd -= dt
      if (turboSparkCd <= 0) {
        turboSparkCd = 0.055
        spawnSparks(park.car.position, [0xffd858, 0xff6b54, 0x3ef0ff], 3, { speed: 2.6, up: 2.2, life: 0.45 })
      }
    }
    if (opts.coasterBoost && ride?.id === 12) {
      coasterSparkCd -= dt
      if (coasterSparkCd <= 0) {
        coasterSparkCd = 0.06
        spawnSparks(bear.root.position, [0x3ef0ff, 0xff6ea8, 0xffe066], 3, { speed: 3.0, up: 2.0, grav: 3, life: 0.5 })
      }
    }
    if (ride?.id === 8) {
      rippleCd -= dt
      if (rippleCd <= 0) {
        rippleCd = 0.3
        const bp = new T.Vector3()
        park.boat.getWorldPosition(bp)
        spawnRipple(bp.x, bp.z)
      }
    }

    petalCd = max(0, petalCd - dt)
    if (!ride && opts.walking && petalCd <= 0 && park.flowerSpots) {
      const bx = bear.root.position.x, bz = bear.root.position.z
      for (const [fx, fz] of park.flowerSpots) {
        if (hypot(bx - fx, bz - fz) < 1.1) {
          petalCd = 0.45
          spawnSparks(new T.Vector3(fx, 0.25, fz), [0xff9ec4, 0xfff6d8, 0xffd858], 6, { speed: 1.9, up: 2.6, grav: 4.5, size: 0.85, life: 0.85 })
          break
        }
      }
    }

    if (musicPulse > 0) {
      musicPulse = max(0, musicPulse - dt * 0.5)
      crank.rotation.y += dt * 8 * musicPulse
      musicRing.material.opacity = 0.75 * musicPulse
      musicRing.scale.setScalar(1 + (1 - musicPulse) * 2.8)
    } else musicRing.material.opacity = 0

    for (const g of spotGems) {
      g.mesh.position.y = g.baseY + 0.18 * sin(time * 2.8 + g.spot.x)
      g.mesh.rotation.y = time * 2
    }

    // Update pools
    for (const b of balloonPool) {
      if (b.age >= b.life) continue
      b.age += dt
      if (b.age >= b.life) { b.node.visible = false; continue }
      b.node.position.x += (b.vx + sin(time * 2.4 + b.phase) * 0.45) * dt
      b.node.position.y += b.vy * dt
      b.node.position.z += (b.vz + cos(time * 2 + b.phase) * 0.45) * dt
      const s = b.age > b.life - 0.6 ? max(0.01, (b.life - b.age) / 0.6) : min(1, b.age * 4)
      b.node.scale.setScalar(s)
    }
    for (const s of steamPool) {
      if (s.age >= s.life) continue
      s.age += dt
      if (s.age >= s.life) { s.mesh.visible = false; continue }
      s.mesh.position.x += s.vx * dt
      s.mesh.position.y += s.vy * dt
      s.mesh.position.z += s.vz * dt
      s.mesh.scale.setScalar(s.scale0 + s.age * 0.95)
    }
    for (const p of sparkPool) {
      if (p.age >= p.life) continue
      p.age += dt
      if (p.age >= p.life) { p.mesh.visible = false; continue }
      p.vy -= p.grav * dt
      p.mesh.position.x += p.vx * dt
      p.mesh.position.y += p.vy * dt
      p.mesh.position.z += p.vz * dt
      const f = 1 - p.age / p.life
      p.mesh.scale.setScalar(p.size * (0.35 + f * 0.85))
      p.mat.opacity = min(1, f * 1.4)
    }
    for (const r of ripplePool) {
      if (r.age >= r.life) continue
      r.age += dt
      if (r.age >= r.life) { r.mesh.visible = false; continue }
      const f = r.age / r.life
      r.mesh.scale.setScalar(0.7 + f * 2.2)
      r.mat.opacity = 0.72 * (1 - f)
    }
    for (const f of fruitPool) {
      if (f.age >= f.life) continue
      f.age += dt
      if (f.age >= f.life) { f.node.visible = false; continue }
      f.vy -= 16 * dt
      f.node.position.x += f.vx * dt
      f.node.position.z += f.vz * dt
      f.node.position.y += f.vy * dt
      const gh = floor(f.node.position.x, f.node.position.z) + 0.22
      if (f.node.position.y < gh) {
        f.node.position.y = gh
        f.vy = abs(f.vy) > 1.4 ? -f.vy * 0.55 : 0
        f.vx *= 0.8; f.vz *= 0.8
      }
      f.node.rotation.z += dt * 4
      f.node.scale.setScalar(f.age > f.life - 0.5 ? max(0.01, (f.life - f.age) / 0.5) : 1)
    }

    // Giant Plaza Circus Ball physics + Rainbow Goal Scoring
    pBall.cd = max(0, pBall.cd - dt)
    goalCooldown = max(0, goalCooldown - dt)
    const bp = pBall.mesh.position
    const kicker = ride?.id === 3 ? park.car.position : bear.root.position
    const hitR = ride?.id === 3 ? 1.65 : 1.15
    const dx = bp.x - kicker.x, dz = bp.z - kicker.z
    const dist = hypot(dx, dz)
    if (dist < hitR && abs(bp.y - (kicker.y + 0.55)) < 1.35 && pBall.cd <= 0) {
      const nx = dist > 0.01 ? dx / dist : sin(bear.root.rotation.y)
      const nz = dist > 0.01 ? dz / dist : cos(bear.root.rotation.y)
      const power = ride?.id === 3 ? 13.5 : 9.2
      pBall.vx = nx * power
      pBall.vz = nz * power
      pBall.vy = 4.8
      pBall.cd = 0.22
      sound(340)
      if (recordParkFun('plazaBall')) {
        addDiaryEntry({ icon: '⚽', actorId: playerIndex, text: '在星光广场把巨型彩色弹力球踢得满场飞奔！' })
        say('砰——！踢飞了游乐场巨型彩球，试着把它踢进旁边的彩虹球门吧 ⚽', 3.6)
      }
    }
    pBall.vy -= 18 * dt
    pBall.vx *= Math.exp(-0.85 * dt)
    pBall.vz *= Math.exp(-0.85 * dt)
    const nx = bp.x + pBall.vx * dt, nz = bp.z + pBall.vz * dt
    if (hypot(nx, nz) > WALK_RADIUS - 3 || blockedWalk(nx, nz, bp.y)) {
      pBall.vx *= -0.75; pBall.vz *= -0.75
    } else { bp.x = nx; bp.z = nz }
    bp.y += pBall.vy * dt
    const h = floor(bp.x, bp.z) + ballR
    if (bp.y < h) {
      bp.y = h
      if (abs(pBall.vy) > 1.6) { pBall.vy = -pBall.vy * 0.65; sound(260) }
      else pBall.vy = 0
    }
    const spd = hypot(pBall.vx, pBall.vz)
    if (spd > 0.06) {
      rollAxis.set(pBall.vz / spd, 0, -pBall.vx / spd)
      pBall.mesh.rotateOnWorldAxis(rollAxis, (spd * dt) / ballR)
    }

    if (goalCooldown <= 0) {
      const gx = bp.x - goalPos.x, gz = bp.z - goalPos.z
      const lx = gx * cos(-goalYaw) - gz * sin(-goalYaw)
      const lz = gx * sin(-goalYaw) + gz * cos(-goalYaw)
      if (abs(lx) < 1.55 && lz > -1.1 && lz < 0.28 && bp.y < 2.5) {
        goalCooldown = 2.4
        goalCount++
        triggerConfetti?.()
        releaseBalloons(goalPos, 6)
        spawnSparks(goalPos, colors, 18, { speed: 4.8, up: 6.2 })
        ;[523, 659, 784, 1046].forEach((hz, i) => setTimeout(() => sound(hz), i * 90))
        if (recordParkFun('soccerGoal')) {
          addDiaryEntry({ icon: '⚽', actorId: playerIndex, text: '把游乐场巨型彩球一脚射进了彩虹球门，全场欢呼礼花齐放！' })
        }
        say(`⚽ 球进啦！！第 ${goalCount} 记彩虹世界波，全园礼花欢呼 🎆`, 3.6)
        const pal = friends.find(f => f.following)?.actor ?? bear
        travelLiving.cheer(pal, '好球！！射得太准啦 ⚽🎉', { mood: 'happy', voice: 'cheer', fx: '✨', duration: 3.2 })
        pBall.vx *= -0.35; pBall.vz *= -0.35; pBall.vy = 5.5
      }
    }
  }

  function reset() {
    pBall.mesh.position.set(PLAZA_SPOTS.soccerBall.x, ballR + 0.08, PLAZA_SPOTS.soccerBall.z)
    pBall.vx = pBall.vy = pBall.vz = 0
    parachute.visible = false
    handTreat.visible = false
  }

  return {
    solidCircles,
    nearestSpot,
    triggerSpot,
    triggerRideFun,
    petAt,
    spawnSparks,
    puffSteam,
    update,
    reset,
    setParachute,
    bounceTrampoline,
    triggerStepNote,
    isEating: t => t < eatUntil
  }
}
