// Standalone Indoor Scene Controller for "蔚蓝秘境 · 奇幻海洋馆" (Azure Sanctuary · Fantasy Aquarium)
import * as T from 'three'
import { box, disc } from './art.js'
import { buildAquariumInterior } from './aquarium-world.js'
import { createAquariumSound } from './aquarium-sound.js'
import { travelActor, travelParty } from './travel-actors.js'
import { createTravelLiving } from './travel-living.js'
import {
  readSave, savePark, recordParkFun, recordTrip, addBond,
  addDiaryEntry, names, getMuted, setMuted
} from './world-save.js'
import { createStoryBgm } from './story-bgm.js'
import { upgradeScene, syncCollectionBadges, isCinemaOverlayOpen } from './cinema.js'

const ui = id => document.getElementById(id)
const clamp = T.MathUtils.clamp
const tau = Math.PI * 2
const { sin, cos, hypot, abs, atan2, min, max } = Math

// ===== 1. Renderer, Scene & Indoor Deep-Sea Lighting =====
const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
const canvas = renderer.domElement
document.body.append(canvas)
renderer.shadowMap.enabled = false

let contextLost = false
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault()
  contextLost = true
  say('画面恢复中，请稍候…', 3.5)
})
canvas.addEventListener('webglcontextrestored', () => {
  contextLost = false
  resize()
  say('深海画面已恢复 ✨', 2.4)
})

const scene = new T.Scene()
scene.background = new T.Color(0x051833)
scene.fog = new T.FogExp2(0x07264a, 0.0105)
upgradeScene(renderer, scene, { exposure: 0.98, envIntensity: 0.22 })

const camera = new T.PerspectiveCamera(52, 1, 0.12, 140)
const isMobile = matchMedia('(pointer:coarse),(max-width:700px)').matches
function resize() {
  renderer.setPixelRatio(Math.min(isMobile ? 1.3 : 1.5, devicePixelRatio))
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
onresize = resize
addEventListener('orientationchange', () => { setTimeout(resize, 90); setTimeout(resize, 280) }, { passive: true })
resize()

const hemi = new T.HemisphereLight(0x78dcff, 0x0c2444, 1.38)
const keyLight = new T.DirectionalLight(0xc2f2ff, 1.25)
keyLight.position.set(10, 26, 14)
scene.add(hemi, keyLight)

// ===== 2. Build Standalone Indoor Aquarium World =====
const world = new T.Group()
scene.add(world)
const aq = buildAquariumInterior(scene, world)

// ===== 3. Save Data, Player Actor, Companion Party & Living Bubbles =====
const save = readSave()
const { player, guests } = save
const found = new Set(save.park)

const bear = travelActor(scene, player)
const pos = bear.root.position
pos.copy(aq.spawnPos)
bear.root.rotation.y = Math.PI // Face North (-Z) into the grand Atrium & 180° Tunnel!

const shade = disc(scene, new T.MeshBasicMaterial({ color: 0x031126, transparent: true, opacity: 0.34 }), 0, 0, 0, 0.5, 0.012)
shade.castShadow = false

const partyFloor = (x, z) => aq.blockedWalk(x, z, 0.08) ? -10 : aq.floor(x, z)
const party = travelParty(scene, bear, guests, partyFloor)
party.reset()

const travelLiving = createTravelLiving([bear, ...party.members])
recordTrip('park', '蔚蓝奇幻海洋馆')

function updateStampBadge() {
  const el = ui('stampBadge')
  if (!el) return
  if (found.has(14)) {
    el.textContent = '🏅 印章 14 · 奇幻海洋馆已解锁 ✨'
    el.classList.add('done')
  } else {
    el.textContent = '🏅 印章 14 · 互动任意展区解锁'
    el.classList.remove('done')
  }
}
updateStampBadge()

// ===== 4. Audio Engine (Ocean BGM + Procedural Aquarium Sound) =====
let time = 0
let messageUntil = 0
function say(text, seconds = 3.2) {
  ui('notice').textContent = text
  messageUntil = time + seconds
}

const bgm = createStoryBgm('ocean', { volume: 0.24 })
const aqSound = createAquariumSound()

function syncMute() {
  const m = getMuted()
  bgm.setMuted(m)
  aqSound.setMuted(m)
  const b = ui('mute')
  if (b) b.textContent = m ? '🔇' : '🔊'
}
syncMute()

ui('mute')?.addEventListener('click', () => {
  const next = !getMuted()
  setMuted(next)
  syncMute()
  if (!next) { bgm.start(); aqSound.unlock() }
})

function unlockAudio() {
  aqSound.unlock()
  if (!getMuted()) bgm.start()
}

aq.setEventHooks({
  onDolphinLeap() {
    aqSound.dolphinChirp()
  },
  onDolphinSplash() {
    aqSound.splash(true)
  }
})

// ===== 5. Celebratory Confetti Streamers & Stamp 14 Unlock =====
const streamers = Array.from({ length: 32 }, (_, i) => {
  const bit = box(scene, [0x45e8ff, 0xffcf36, 0xff7ca8, 0xc77dff, 0x6effc8][i % 5], 0, 0, 0, 0.11, 0.2, 0.04, 0)
  bit.visible = bit.castShadow = false
  return bit
})
const wonOrigin = new T.Vector3()
let wonAt = -10

function speakerActor() {
  return party.members[0] ?? bear
}

function unlockAquariumStamp(activityKey) {
  recordParkFun(`aquarium-${activityKey}`)
  if (found.has(14)) return
  found.add(14)
  savePark([14])
  recordTrip('park', '奇幻海洋馆')
  guests.forEach(id => addBond(id, 2))
  addDiaryEntry({
    icon: '🐋',
    actorId: player,
    text: '走进蔚蓝秘境奇幻海洋馆，漫步 180° 海底隧道、水母圣殿、海豚剧场与企鹅冰礁，解锁了奇幻海洋馆印章！'
  })
  syncCollectionBadges()
  updateStampBadge()
  wonAt = time
  wonOrigin.copy(pos)
  aqSound.auroraChime()
  say('🏅 恭喜解锁游乐场印章 14「奇幻海洋馆」！回家打开背包就能摆上展架 ✨', 4.8)
  travelLiving.cheer(speakerActor(), '耶！！奇幻海洋馆印章到手啦 🐋✨', { mood: 'happy', voice: 'happy', fx: '✨', duration: 3.8 })
}

// ===== 6. Smooth Exit Transition to ./park.html#aquarium =====
let leaving = false
function exitToPark() {
  if (leaving) return
  leaving = true
  aqSound.bubble(4)
  aqSound.beep(660)
  say('🌊 正在返回萌萌奇幻游乐场…', 2.0)
  ui('fadeMask')?.classList.add('show')
  setTimeout(() => {
    location.href = './park.html#aquarium'
  }, 350)
}

ui('backPark')?.addEventListener('click', () => {
  unlockAudio()
  exitToPark()
})

// Fade in smoothly on arrival
requestAnimationFrame(() => {
  setTimeout(() => ui('fadeMask')?.classList.remove('show'), 60)
})

// ===== 7. Spot Interactions & Aurora Light Show =====
let currentZone = '🏛️ 迎宾大厅'
let currentTheme = '蔚蓝秘境'
let nearestSpot = null
const seenZones = new Set([currentZone])

const ZONE_CHEERS = {
  '🐋 海底隧道': '哇！！抬头看，巨型鲸鲨和蝠鲼正从头顶玻璃游过 🐋✨',
  '🪼 水母圣殿': '好梦幻的发光水母圣殿！按 E 或 F 开启深海极光秀吧 🌌',
  '🐬 海豚剧场': '海豚表演剧场到啦！快按 E 看海豚跃水穿彩虹环 🐬💦',
  '🐧 潮汐与企鹅冰礁': '浅水池里有发光海星和小海龟，那边还有会滑冰的小企鹅 🐧⭐'
}

function runAuroraShow() {
  const th = aq.triggerAuroraShow()
  currentTheme = th.name
  const btn = ui('auroraBtn')
  if (btn) btn.textContent = `🌌 ${th.name}`
  aqSound.auroraChime()
  say(`🌌 深海极光灯光秀切换至「${th.name}」，全馆漫天泡泡雨绽放 ✨`, 3.6)
  travelLiving.cheer(speakerActor(), `哇！海洋馆变成「${th.name}」极光色啦 🌌✨`, { mood: 'happy', voice: 'cheer', fx: '✨', duration: 3.2 })
  unlockAquariumStamp('aurora')
  return th.name
}

function executeSpot(id) {
  switch (id) {
    case 'feed':
      aq.triggerFeed()
      aqSound.bubble(5)
      aqSound.beep(680)
      say('🐠 撒下璀璨魔法鱼食！180 尾热带鱼群与大海龟立刻汇聚环游欢舞 ✨', 3.6)
      travelLiving.cheer(speakerActor(), '快看！鱼群全都游到头顶抢魔法鱼食啦 🐠✨', { mood: 'happy', voice: 'happy', fx: '✨', duration: 3.2 })
      unlockAquariumStamp('feed')
      return true
    case 'aurora':
      runAuroraShow()
      return true
    case 'dolphinShow':
      aq.triggerDolphinShow()
      aqSound.dolphinChirp()
      say('🐬 海豚跃水穿环大秀开场！3 只海豚依次高跃翻腾穿过彩虹光环 🌈💦', 4.0)
      travelLiving.cheer(speakerActor(), '哇啊啊——海豚跳得好高，还穿过彩虹环啦 🐬🌈', { mood: 'happy', voice: 'cheer', fx: '♪', duration: 3.4 })
      unlockAquariumStamp('dolphin')
      return true
    case 'touchPool': {
      const line = aq.triggerTouchPool()
      aqSound.bubble(3)
      aqSound.beep(780)
      say(line, 4.2)
      travelLiving.cheer(speakerActor(), '海星和小海龟软软凉凉的，好可爱呀 ⭐🐢', { mood: 'happy', voice: 'greet', fx: '♥', duration: 3.2 })
      unlockAquariumStamp('touch')
      return true
    }
    case 'penguins': {
      const line = aq.triggerPenguins()
      aqSound.splash(false)
      aqSound.beep(620)
      say(line, 4.2)
      travelLiving.cheer(speakerActor(), '哈哈哈！小企鹅用肚皮滑冰跳水太萌啦 🐧❄️', { mood: 'happy', voice: 'happy', fx: '✨', duration: 3.2 })
      unlockAquariumStamp('penguins')
      return true
    }
    case 'exit':
      exitToPark()
      return true
    default:
      return false
  }
}

function interact() {
  if (leaving) return
  if (nearestSpot) {
    executeSpot(nearestSpot.id)
    return
  }
  // If no specific spot right beside player, give helpful gentle bubble + hint
  aqSound.bubble(2)
  say('💡 靠近发光展台、海底隧道中央、水母圣殿、海豚剧场或出口大门按 E（或直接点击展台）互动 ✨', 2.8)
}

ui('action').onclick = () => { unlockAudio(); interact() }
ui('funBtn').onclick = () => { unlockAudio(); runAuroraShow() }
ui('auroraBtn').onclick = () => { unlockAudio(); runAuroraShow() }

// ===== 8. Controls: Desktop Keyboard/Mouse + Mobile Touch Joystick & Pinch =====
const keys = new Set()
const stick = new T.Vector2()
let yaw = 0
let pitch = 0.22
let zoom = 7.4
let vy = 0
let jumps = 0
let rolling = 0
let jumpRequested = false

function clearInput() {
  keys.clear()
  stick.set(0, 0)
  const knob = ui('pad')?.firstElementChild
  if (knob) knob.style.transform = ''
  jumpRequested = false
}

addEventListener('pointerdown', unlockAudio, { passive: true })
addEventListener('keydown', e => {
  if (leaving || isCinemaOverlayOpen() || e.repeat) return
  if (e.code === 'Space') e.preventDefault()
  unlockAudio()
  keys.add(e.code)
  if (e.code === 'KeyE') interact()
  if (e.code === 'KeyF') runAuroraShow()
  if (e.code === 'Space') jumpRequested = true
  if (e.key === 'Shift') rolling = 0.56
})
addEventListener('keyup', e => keys.delete(e.code))
addEventListener('blur', clearInput)
ui('jump').onpointerdown = () => { unlockAudio(); jumpRequested = true }
ui('roll').onpointerdown = () => { unlockAudio(); rolling = 0.56 }

const pad = ui('pad')
pad.onpointerdown = e => { unlockAudio(); pad.setPointerCapture(e.pointerId); pad.onpointermove(e) }
pad.onpointermove = e => {
  if (!pad.hasPointerCapture(e.pointerId)) return
  const rect = pad.getBoundingClientRect()
  const r = max(22, rect.width * 0.28)
  stick.set(e.clientX - rect.left - rect.width / 2, e.clientY - rect.top - rect.height / 2).divideScalar(r).clampLength(0, 1)
  pad.firstElementChild.style.transform = `translate(${stick.x * r}px,${stick.y * r}px)`
}
pad.onlostpointercapture = () => { stick.set(0, 0); pad.firstElementChild.style.transform = '' }

// Click-to-interact raycaster (supports clicking Exit Portal + every Exhibit!)
const raycaster = new T.Raycaster()
const pointerNdc = new T.Vector2()

function spotIdFromObject(obj) {
  let cur = obj
  while (cur) {
    if (cur.userData?.spotId) return cur.userData.spotId
    for (const sp of aq.spots) {
      if (sp.hitNode && cur === sp.hitNode) return sp.id
    }
    cur = cur.parent
  }
  return null
}

function handleTapClick(clientX, clientY) {
  if (leaving) return
  pointerNdc.set((clientX / innerWidth) * 2 - 1, -(clientY / innerHeight) * 2 + 1)
  raycaster.setFromCamera(pointerNdc, camera)

  // 1. Check exit portal hit targets first
  const exitHits = raycaster.intersectObjects(aq.exitHitTargets, true)
  if (exitHits.length && exitHits[0].distance < 26) {
    exitToPark()
    return
  }

  // 2. Check all exhibit hit nodes & tagged nodes
  const targets = []
  for (const sp of aq.spots) if (sp.hitNode) targets.push(sp.hitNode)
  aq.root.traverse(obj => {
    if (obj.userData?.spotId && !targets.includes(obj)) targets.push(obj)
  })
  const hits = raycaster.intersectObjects(targets, true)
  if (hits.length && hits[0].distance < 28) {
    const id = spotIdFromObject(hits[0].object)
    if (id) {
      executeSpot(id)
      return
    }
  }
}

const pTouches = new Map()
let pPinch = null
let camId = null
let camMoved = 0

canvas.onpointerdown = e => {
  unlockAudio()
  canvas.setPointerCapture(e.pointerId)
  pTouches.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (pTouches.size === 2) {
    const [a, b] = [...pTouches.values()]
    pPinch = hypot(a.x - b.x, a.y - b.y)
    camId = null
  } else if (pTouches.size === 1) {
    camId = e.pointerId
    camMoved = 0
  }
}
canvas.onpointermove = e => {
  const prev = pTouches.get(e.pointerId)
  if (!prev) return
  const dx = e.clientX - prev.x
  const dy = e.clientY - prev.y
  prev.x = e.clientX
  prev.y = e.clientY
  if (pTouches.size >= 2) {
    const [a, b] = [...pTouches.values()]
    const d = hypot(a.x - b.x, a.y - b.y)
    if (pPinch) zoom = clamp(zoom - (d - pPinch) * 0.035, 4.2, 14.5)
    pPinch = d
    return
  }
  if (e.pointerId === camId) camMoved += hypot(dx, dy)
  yaw -= dx * 0.006
  pitch = clamp(pitch + dy * 0.005, -0.26, 0.92)
}
canvas.onpointerup = e => {
  pTouches.delete(e.pointerId)
  if (pTouches.size < 2) pPinch = null
  if (e.pointerId === camId) {
    if (camMoved < 9) handleTapClick(e.clientX, e.clientY)
    camId = null
  }
}
canvas.onpointercancel = canvas.onlostpointercapture = e => {
  pTouches.delete(e.pointerId)
  if (pTouches.size < 2) pPinch = null
  if (e.pointerId === camId) camId = null
}
canvas.onwheel = e => {
  zoom = clamp(zoom + e.deltaY * 0.007, 4.2, 14.5)
}

// ===== 9. Movement, Proximity Prompts & World Step =====
function direction() {
  const pressed = (a, b) => Number(keys.has(a) || keys.has(b))
  const dir = new T.Vector2(
    stick.x + pressed('KeyD', 'ArrowRight') - pressed('KeyA', 'ArrowLeft'),
    stick.y + pressed('KeyS', 'ArrowDown') - pressed('KeyW', 'ArrowUp')
  )
  return dir.clampLength(0, 1).rotateAround(new T.Vector2(), -yaw)
}

function updateNearestSpot() {
  let best = null
  let bestD = Infinity
  for (const sp of aq.spots) {
    const d = hypot(pos.x - sp.x, pos.z - sp.z)
    if (d <= sp.r && d < bestD) {
      bestD = d
      best = sp
    }
  }
  nearestSpot = best
  const btn = ui('action')
  if (best) {
    btn.hidden = false
    btn.textContent = best.prompt
  } else {
    btn.hidden = true
  }
}

function step(dt) {
  time += dt
  rolling = max(0, rolling - dt)
  const dir = direction()

  if (jumpRequested && jumps < 2) {
    vy = 7.6
    aqSound.beep(310 + 130 * jumps++)
  }
  jumpRequested = false

  if (dir.length() > 0.04) {
    const angle = atan2(dir.x, dir.y) - bear.root.rotation.y
    bear.root.rotation.y += atan2(sin(angle), cos(angle)) * min(1, dt * 18)
  }
  if (rolling && dir.length() < 0.04) {
    dir.set(sin(bear.root.rotation.y), cos(bear.root.rotation.y))
  }

  const speed = rolling ? 10.6 : 6.8
  vy -= 19 * dt
  pos.y += vy * dt

  const nx = pos.x + dir.x * speed * dt
  const nz = pos.z + dir.y * speed * dt
  if (aq.floor(nx, pos.z) <= pos.y + 0.14 && !aq.blockedWalk(nx, pos.z, pos.y)) pos.x = nx
  if (aq.floor(pos.x, nz) <= pos.y + 0.14 && !aq.blockedWalk(pos.x, nz, pos.y)) pos.z = nz

  const h = aq.floor(pos.x, pos.z)
  if (pos.y <= h) {
    pos.y = h
    jumps = 0
    vy = 0
    if (dir.length() > 0.14) aqSound.footstep(rolling > 0)
  }

  bear.animate(time, dt, dir.length() > 0.05, pos.y > h + 0.04 || !!rolling, false, '')
  bear.pivot.rotation.x = rolling ? tau * (1 - rolling / 0.56) : 0
  bear.root.scale.setScalar(rolling ? 0.82 : 1)

  shade.position.set(pos.x, h + 0.015, pos.z)

  party.update(time, dt, null)
  aqSound.update(dt)

  const res = aq.update(dt, time, pos)
  if (res.zoneName !== currentZone) {
    currentZone = res.zoneName
    ui('zoneBadge').textContent = currentZone
    if (!seenZones.has(currentZone)) {
      seenZones.add(currentZone)
      const cheerLine = ZONE_CHEERS[currentZone]
      if (cheerLine) {
        travelLiving.cheer(speakerActor(), cheerLine, { mood: 'happy', voice: 'greet', fx: '✨', duration: 3.6 })
      }
    }
  }
  currentTheme = res.themeName
}

// ===== 10. Camera & Render Loop =====
const target = new T.Vector3()
function render() {
  if (contextLost) return
  updateNearestSpot()
  if (time > messageUntil) ui('notice').textContent = ''

  for (const [i, bit] of streamers.entries()) {
    const age = time - wonAt
    bit.visible = age < 1.5
    if (!bit.visible) continue
    bit.position.copy(wonOrigin)
    bit.position.x += 2.0 * cos(i * 2.4) * age
    bit.position.z += 2.0 * sin(i * 2.4) * age
    bit.position.y += 1.0 + age * (4.2 + (i % 4) - 5.2 * age)
    bit.rotation.set(age * 6, i, age * 5)
  }

  const inTunnel = abs(pos.x) < 4.5 && pos.z > -15.35 && pos.z < 10.1
  target.set(pos.x, pos.y + (inTunnel ? 1.48 : 1.72), pos.z)
  let range = zoom * (camera.aspect < 1 ? 1.15 : 1.0)
  if (inTunnel) range = min(range, 5.4)
  const effPitch = inTunnel ? clamp(pitch, -0.24, 0.34) : pitch

  camera.position.setFromSphericalCoords(range, Math.PI / 2 - effPitch, yaw).add(target)
  aq.clampCamera(camera.position, target)
  camera.lookAt(target)

  renderer.render(scene, camera)
}

// ===== 11. QA Verification Debug Hook (Strict Design Contract!) =====
window.__AQUARIUM_DEBUG__ = {
  getStats: () => ({
    calls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    pos: { x: +pos.x.toFixed(2), y: +pos.y.toFixed(2), z: +pos.z.toFixed(2) },
    zone: currentZone,
    theme: currentTheme,
    stamps: [...found]
  }),
  teleport: (x, z, yw = 0, pt = 0.22, zm = 7.4) => {
    wonAt = -10
    for (const bit of streamers) bit.visible = false
    pos.set(x, aq.floor(x, z), z)
    vy = 0
    jumps = 0
    rolling = 0
    yaw = yw
    pitch = pt
    zoom = zm
    party.reset()
    const res = aq.update(0.016, time, pos)
    currentZone = res.zoneName
    ui('zoneBadge').textContent = currentZone
    updateNearestSpot()
    render()
  },
  triggerSpot: id => executeSpot(id),
  triggerAurora: () => runAuroraShow(),
  triggerDolphinShow: () => {
    aq.triggerDolphinShow()
    aqSound.dolphinChirp()
  },
  stepSim: (seconds = 0.1) => {
    let rem = max(0, seconds)
    while (rem > 1e-6) {
      const dt = min(0.014, rem)
      step(dt)
      rem -= dt
    }
    render()
  }
}

// ===== 12. Start Main Loop & Welcome Greeting =====
let last = performance.now()
function frame(now) {
  let remaining = clamp((now - last) / 1000, 0, 0.1)
  const frameDt = remaining
  last = now
  const paused = isCinemaOverlayOpen()
  aqSound.setPaused(paused)
  if (!paused) {
    while (remaining > 0) {
      const dt = min(0.014, remaining)
      step(dt)
      remaining -= dt
    }
    render()
  }
  travelLiving.render(frameDt, camera, paused)
  requestAnimationFrame(frame)
}

say(
  guests.length
    ? `${names[player]}和${guests.map(id => names[id]).join('、')}来到「蔚蓝秘境 · 奇幻海洋馆」！漫步五大深海展区 ✨`
    : '欢迎来到「蔚蓝秘境 · 奇幻海洋馆」！穿过 180° 海底隧道探索五大梦幻展区 ✨',
  4.4
)

setTimeout(() => {
  travelLiving.cheer(
    speakerActor(),
    '哇！！这里就是独立深海海洋馆呀，快去海底隧道、水母圣殿、海豚剧场和企鹅冰礁看看吧 🐋✨',
    { mood: 'happy', voice: 'greet', fx: '✨', duration: 3.8 }
  )
}, 900)

requestAnimationFrame(frame)
