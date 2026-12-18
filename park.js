import * as T from 'three'
import { box, disc } from './art.js'
import { createShadowFollower } from './world-stream.js'
import { buildParkWorld, TIME_MODES, mergeStaticParkMeshes } from './park-world.js'
import { buildClassicRides, pawMarker } from './park-classic.js'
import { buildRollerCoaster } from './park-coaster.js'
import { buildRiverRafting } from './park-rafting.js'
import { buildOceanarium } from './park-aquarium.js'
import { createParkInteract } from './park-interact.js'
import { createParkChart } from './park-chart.js'
import { createParkSound } from './park-sound.js'
import {
  ATTRACTIONS, ATTRACTION_BY_ID, FRIEND_SPOTS, SPAWN_POS,
  WALK_RADIUS, KART_TRACK, ZONES, AQUARIUM_BOUNDS, isInsideAquarium
} from './park-layout.js'
import { travelActor } from './travel-actors.js'
import { createTravelLiving } from './travel-living.js'
import {
  readSave, savePark, saveWheelPhoto, recordTrip, names,
  parkStampName, parkStampIds, getMuted, setMuted
} from './world-save.js'
import { createStoryBgm } from './story-bgm.js'
import { parkSunset } from './park-sunset.js'
import { rememberMoment } from './memories.js'
import { makeStar } from './levels.js'
import {
  upgradeScene, mountFloatingCinemaBar, MEDIA, createStoryCard,
  playCinema, syncCollectionBadges, isCinemaOverlayOpen
} from './cinema.js'

const ui = id => document.getElementById(id)
const clamp = T.MathUtils.clamp
const tau = Math.PI * 2
const { sin, cos, hypot, abs, atan2, min, max } = Math

// ===== 1. Renderer, Scene & Dynamic Shadow Follower =====
const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
const canvas = renderer.domElement
document.body.append(canvas)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap

let contextLost = false
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault()
  contextLost = true
  say('画面恢复中，请稍候…', 3.5)
})
canvas.addEventListener('webglcontextrestored', () => {
  contextLost = false
  resize()
  say('画面已恢复 ✨', 2.4)
})

const scene = new T.Scene()
scene.background = new T.Color(0x78cbf5)
scene.fog = new T.FogExp2(0xb6e8ff, 0.0034)
upgradeScene(renderer, scene, { exposure: 0.92, envIntensity: 0.14 })
mountFloatingCinemaBar({ videoKey: 'wheel', videoLabel: '🎬 摩天轮短片', galleryTab: 'cinema' })

const camera = new T.PerspectiveCamera(50, 1, 0.12, 430)
const isMobile = matchMedia('(pointer:coarse),(max-width:700px)').matches
function resize() {
  renderer.setPixelRatio(Math.min(isMobile ? 1.3 : 1.45, devicePixelRatio))
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
onresize = resize
addEventListener('orientationchange', () => { setTimeout(resize, 90); setTimeout(resize, 280) }, { passive: true })
resize()

const sun = new T.DirectionalLight(0xfff0cf, 2.35)
const hemi = new T.HemisphereLight(0xf4f8ff, 0xdca580, 1.12)
scene.add(sun, sun.target, hemi)
const shadowFollower = createShadowFollower(sun, {
  offset: new T.Vector3(-42, 68, 34),
  halfSize: 38,
  mapSize: isMobile ? 1024 : 2048,
  near: 4,
  far: 185,
  normalBias: 0.04,
  bias: -0.00025
})

// ===== 2. Assemble Mega Theme Park World & All Attractions =====
const world = new T.Group()
scene.add(world)

const parkWorld = buildParkWorld(scene, world, sun, hemi)
const classic = buildClassicRides(world, parkWorld.registerNeon)
const coaster = buildRollerCoaster(world, parkWorld.registerNeon)
const rafting = buildRiverRafting(world, parkWorld.registerNeon)
const aquarium = buildOceanarium(world, parkWorld.registerNeon)

// Batch all static architectural/scenery meshes by material into merged BufferGeometries!
mergeStaticParkMeshes(world)

// Combined park handle for park-interact.js compatibility
const park = {
  ...classic,
  trees: parkWorld.trees,
  flowerSpots: parkWorld.flowerSpots
}

const allPlatforms = [
  ...classic.platforms,
  ...classic.stationPlatforms,
  ...coaster.stationPlatforms,
  ...rafting.dockPlatforms
]

const sharedSeats = {
  0: classic.cabins,
  1: classic.ponies,
  2: classic.train.slice(1),
  12: coaster.seatAnchors,
  13: rafting.seatAnchors
}
const seatHeight = { 0: 0.08, 1: 0.45, 2: 0.86, 12: 0.06, 13: 0.05 }
const seatOrder = [0, 1, 2, 3]

// ===== 3. Save Data, Plush Actors & Sunset Wish =====
const { player, guests, park: progress, wishes } = readSave()
const found = new Set(progress)
const bear = travelActor(scene, player)
const pos = bear.root.position
const shade = disc(scene, new T.MeshBasicMaterial({ color: 0x3b2434, transparent: true, opacity: 0.22 }), 0, 0, 0, 0.52, 0.012)
shade.castShadow = false

const distance = (x, z) => hypot(pos.x - x, pos.z - z)

const friends = FRIEND_SPOTS.map((spot, i) => {
  const index = player === i + 1 ? 0 : i + 1
  const actor = travelActor(world, index)
  const invited = guests.includes(index)
  const marker = pawMarker(world, spot.x, spot.z)
  return { actor, name: names[index], id: spot.id, x: spot.x, z: spot.z, place: spot.place, marker, invited, following: invited || found.has(spot.id) }
})
if (player !== 4 && guests.includes(4)) {
  const actor = travelActor(world, 4)
  actor.root.position.set(2.0, 0.08, SPAWN_POS.z + 0.5)
  friends.push({ actor, name: '布布', id: -1, x: 2.0, z: SPAWN_POS.z + 0.5, place: '', marker: null, invited: true, following: true })
}
const companion = player === 1 ? (guests.includes(0) ? 0 : guests[0]) : 1
const partner = friends.find(f => f.invited && f.actor.index === companion)
const sunset = wishes.wheel === 'active' && partner ? parkSunset(scene, sun) : null
const travelLiving = createTravelLiving([bear, ...friends.map(f => f.actor)])
recordTrip('park')

ui('meetUp').hidden = wishes.wheel !== 'active' || !!partner
ui('viewPhoto').hidden = !wishes.photo

function updateScore() {
  const rides = ATTRACTIONS.filter(a => found.has(a.id)).length
  const paws = FRIEND_SPOTS.filter(f => found.has(f.id)).length
  ui('score').textContent = `印章 ${rides}/${ATTRACTIONS.length}　爪印 ${paws}/3`
}
updateScore()

// ===== 4. Audio Engine (BGM + Procedural Park Sound) =====
let time = 0, messageUntil = 0
function say(text, seconds = 2.6) {
  ui('notice').textContent = text
  messageUntil = time + seconds
}

const parkBgm = createStoryBgm('park', { volume: 0.25 })
const parkSound = createParkSound()
const sound = freq => parkSound.beep(freq)

function syncMute() {
  const m = getMuted()
  parkBgm.setMuted(m)
  parkSound.setMuted(m)
  const b = ui('mute')
  if (b) b.textContent = m ? '🔇' : '🔊'
}
syncMute()
ui('mute')?.addEventListener('click', () => {
  const next = !getMuted()
  setMuted(next)
  syncMute()
  if (!next) { parkBgm.start(); parkSound.unlock() }
})
function unlockAudio() {
  parkSound.unlock()
  if (!getMuted()) parkBgm.start()
}

// Train station arrival announcement & bell!
classic.setStationArriveHook((arrived, nextSt) => {
  if (ride?.id === 2 || distance(arrived.x, arrived.z) < 16) {
    parkSound.stationBell()
    if (ride?.id === 2) {
      say(`🚂 叮铃——「${arrived.name}」到站啦！停靠片刻，按 E 可平稳下车，下一站「${nextSt.name}」`, 3.2)
    }
  }
})

// ===== 5. Confetti, Stamp Earning & Race Stars =====
const streamers = Array.from({ length: 42 }, (_, i) => {
  const bit = box(scene, [0xf64436, 0xffcf36, 0xfffcec, 0x47bbdc, 0xff7ca8][i % 5], 0, 0, 0, 0.12, 0.22, 0.05, 0)
  bit.visible = bit.castShadow = false
  return bit
})
let wonAt = -10, firstStamp

function earn(id) {
  if (found.has(id)) return
  const attr = ATTRACTION_BY_ID.get(id)
  if (attr && !ATTRACTIONS.some(a => found.has(a.id))) firstStamp = parkStampName(id) || attr.short
  found.add(id)
  updateScore()
  wonAt = time
  sound(740)
  if (parkStampIds.has(id)) {
    const label = parkStampName(id) || attr?.name || '游乐设施'
    say(`${label}印章到手！回家打开背包即可摆上展架 ✨`, 4.2)
    recordTrip('park', label)
    const speaker = friends.find(f => f.following)?.actor ?? bear
    travelLiving.cheer(speaker, `耶！${label}印章到手啦 ✨`, { mood: 'happy', voice: 'happy', fx: '✨', duration: 3.4 })
  } else {
    const friend = friends.find(f => f.id === id)
    if (friend) {
      friend.following = true
      say(friend.invited ? `和${friend.name}一起收集了爪印！` : `找到${friend.name}啦，收到了伙伴爪印！`)
      travelLiving.cheer(friend.actor, '找到我啦！一起去坐过山车和看海洋馆吧 ♥', { mood: 'happy', voice: 'greet', fx: '♥', duration: 3.4 })
    }
  }
  if (ATTRACTIONS.every(a => found.has(a.id)) && FRIEND_SPOTS.every(f => found.has(f.id))) {
    say('🎆 巨型游乐场全收集大团圆！回家打开背包欣赏全套纪念品吧', 5.5)
  }
  if (!savePark([...found])) say('本次进度仅保存在当前页面')
  syncCollectionBadges()
}

// 5 Grand Prix Go-Kart Stars + 1 Castle Top Star!
const stars = KART_TRACK.stars.map(([x, z]) => {
  const star = makeStar()
  scene.add(star)
  star.position.set(x, 1.35, z)
  star.scale.setScalar(1.85)
  return star
})
const castleStar = makeStar()
scene.add(castleStar)
castleStar.position.set(0, 7.2, -26)
castleStar.scale.setScalar(1.85)

// ===== 6. Core Ride, Camera, Teleport & Input State =====
const keys = new Set(), stick = new T.Vector2()
const dialog = document.querySelector('dialog')
let yaw = 0, pitch = 0.28, zoom = 11.4, vy = 0, jumps = 0, rolling = 0
let ride = null, nearest = null, nearestToy = null, nearestStation = null
let bounces = 0, carGoal = 0, carLapStart = 0, carNextAt = 0
let carTurbo = 0, burnerBoost = 0, gliding = false, airFlip = 0, lastStepIdx = -1
let coasterFpv = true, shakeTimer = 0, coasterSpeedNow = 0, coasterLiftNow = false, coasterBoostActive = false
let raftNearNow = 0, raftRapidsNow = 0, insideAquaNow = false
let parkInteract = null
let bestLap = 0
try { bestLap = Number(localStorage.getItem('mengmeng.park.bestLap.v2')) || 0 } catch {}
let jumpRequested = false

function clearInput() {
  keys.clear()
  stick.set(0, 0)
  ui('pad').firstChild.style.transform = ''
  jumpRequested = false
}

function gatherPartyNear(x, y, z) {
  friends.forEach(({ actor, x: fx, z: fz, following }, i) => {
    if (following) {
      const a = i * 1.15 - 1.2
      actor.root.position.set(x + sin(a) * 1.85, y, z + cos(a) * 1.85)
    } else {
      actor.root.position.set(fx, 0.08, fz)
    }
    actor.root.rotation.set(0, 0, 0)
  })
}

function reset(toSpawn = true) {
  if (ride?.pair) endSunset()
  if (ride?.id === 8) classic.setBoatManual(false)
  if (ride?.id === 12) coaster.stopRide()
  if (ride?.id === 13) rafting.stopRide()
  ride = nearest = null
  vy = bounces = rolling = carGoal = jumps = carLapStart = carNextAt = carTurbo = burnerBoost = airFlip = 0
  gliding = false; lastStepIdx = -1; shakeTimer = 0
  yaw = 0; pitch = 0.28; zoom = 11.4
  camera.up.set(0, 1, 0)
  camera.fov = 50
  camera.updateProjectionMatrix()
  ui('speedLines').hidden = true
  ui('viewToggle').hidden = true
  classic.balloon.position.y = 0.28
  if (classic.balloonFlame) classic.balloonFlame.visible = false
  if (toSpawn) {
    pos.set(SPAWN_POS.x, SPAWN_POS.y, SPAWN_POS.z)
    gatherPartyNear(SPAWN_POS.x, SPAWN_POS.y, SPAWN_POS.z)
  }
  classic.car.position.set(0, 0.06, KART_TRACK.cz - KART_TRACK.rz)
  classic.car.rotation.y = Math.PI / 2
  bear.root.rotation.set(0, 0, 0)
  bear.pivot.rotation.set(0, 0, 0)
  bear.root.scale.setScalar(1)
  parkInteract?.reset()
  clearInput()
  if (dialog.open) dialog.close()
  shadowFollower.update(pos, 0.016, true)
}

function teleportTo(x, z, targetYaw = 0, label = '') {
  if (ride) leave(true)
  const y = floor(x, z)
  pos.set(x, y, z)
  yaw = targetYaw
  pitch = 0.26
  vy = 0; jumps = 0; gliding = false
  parkInteract?.setParachute(false)
  gatherPartyNear(x, y, z)
  parkSound.teleportWhoosh()
  parkInteract?.spawnSparks(pos, [0x6ef6ff, 0xffe46b, 0xff7ca8], 18, { speed: 3.8, up: 4.5 })
  if (dialog.open) dialog.close()
  shadowFollower.update(pos, 0.016, true)
  if (label) say(`✨ 已快捷传送至「${label}」`, 2.6)
}

reset(true)

// ===== 7. Time-of-Day Toggle, Minimap & Full Atlas Dialog =====
const parkChart = createParkChart({
  trainCurve: classic.trainCurve,
  coasterCurve: coaster.trackCurve,
  riverCurve: rafting.riverCurve,
  stationMeta: classic.stationMeta
})

function cycleTimeMode() {
  const next = parkWorld.setTimeMode(parkWorld.getModeIndex() + 1)
  ui('timeBtn').textContent = `${next.icon} ${next.label}`
  sound(620 + parkWorld.getModeIndex() * 110)
  say(`已切换至「${next.icon} ${next.label}嘉年华」氛围 ✨`, 2.4)
}
ui('timeBtn').onclick = () => { unlockAudio(); cycleTimeMode() }

function showPhoto() {
  clearInput()
  ui('parkMap').hidden = true
  ui('souvenir').hidden = false
  ui('sunsetPrint').src = wishes.photo
  const speaker = partner?.name ?? (player === 1 ? names[0] : names[1])
  ui('photoText').textContent = speaker + '说「快看，整个巨型游乐场都变成蜂蜜色了！」'
  ui('framePhoto').textContent = wishes.wheel === 'done' ? '回家看合照' : '回家挂合照'
  if (wishes.wheel === 'done' && !ui('watchWheelFilm')) {
    const btn = document.createElement('button')
    btn.id = 'watchWheelFilm'
    btn.type = 'button'
    btn.textContent = '🎬 重播摩天轮纪念短片'
    btn.onclick = () => { dialog.close(); playCinema('wheel') }
    ui('keepPlaying').before(btn)
  }
  dialog.showModal()
}
ui('viewPhoto').onclick = showPhoto
ui('keepPlaying').onclick = () => dialog.close()
dialog.addEventListener('close', () => {
  parkSound.setPaused(false)
  if (ride?.pair && ride.captured) {
    endSunset()
    ride.pair = false
    say('合照已珍藏，按 E 或跳跃即可下摩天轮 ✨', 3.2)
  }
})

function openGuide() {
  clearInput()
  parkSound.setPaused(true)
  ui('parkMap').hidden = false
  ui('souvenir').hidden = true
  if (found.size > 0 && !ui('parkHeroArt')) {
    const card = createStoryCard({ img: MEDIA.worlds.park.img, caption: MEDIA.worlds.park.caption, video: 'wheel' })
    card.id = 'parkHeroArt'
    ui('tip').before(card)
  }
  const missing = friends.filter(f => f.id >= 0 && !found.has(f.id))
  ui('tip').textContent = missing.length
    ? missing.map(f => f.invited ? `和${f.name}去${f.place}收爪印` : `去${f.place}找${f.name}`).join('，') + '。点击下方任意项目一键快捷传送！'
    : '伙伴都到齐啦！点击任意项目或火车站台立即快捷传送体验 ✨'

  const grid = ui('tpGrid')
  grid.replaceChildren()
  for (const attr of ATTRACTIONS) {
    const btn = document.createElement('button')
    const isDone = found.has(attr.id)
    const isMega = attr.id >= 12
    btn.textContent = `${isDone ? '✓ ' : attr.icon + ' '}${attr.short}`
    btn.title = attr.hint
    btn.className = (isMega ? 'mega ' : '') + (isDone ? 'done' : '')
    if (attr.id === 0 && sunset && !wishes.photo) {
      btn.className = 'sunset'
      ui('tip').textContent = `和${partner.name}坐上巨型摩天轮，升到 20 米最高处会自动拍下夕阳合照！`
    }
    btn.onmouseenter = () => { ui('tip').textContent = `${attr.icon} ${attr.name}：${attr.hint}` }
    btn.onclick = () => teleportTo(attr.tpX, attr.tpZ, attr.tpYaw, attr.name)
    grid.append(btn)
  }

  const stBtns = ui('stationBtns')
  stBtns.replaceChildren()
  classic.stationMeta.forEach(st => {
    const b = document.createElement('button')
    b.textContent = st.short
    b.onclick = () => teleportTo(st.x, st.z, 0, st.name)
    stBtns.append(b)
  })

  parkChart.draw(ui('atlasMap'), {
    big: true, pos, yaw, found, trainPos: classic.train[0].position, friends
  })
  dialog.showModal()
}

// Click directly on the Full Atlas Canvas to teleport to the closest point!
ui('atlasMap').addEventListener('click', e => {
  const rect = e.target.getBoundingClientRect()
  const wx = ((e.clientX - rect.left) / rect.width - 0.5) * 228
  const wz = ((e.clientY - rect.top) / rect.height - 0.5) * 228
  // Snap to nearest attraction if clicked close to one
  for (const attr of ATTRACTIONS) {
    if (hypot(wx - attr.x, wz - attr.z) < 13) {
      return teleportTo(attr.tpX, attr.tpZ, attr.tpYaw, attr.name)
    }
  }
  const r = hypot(wx, wz)
  const scale = r > WALK_RADIUS - 4 ? (WALK_RADIUS - 4) / r : 1
  teleportTo(wx * scale, wz * scale, 0, '选定位置')
})

ui('book').onclick = ui('map').onclick = ui('miniMapBtn').onclick = () => { unlockAudio(); openGuide() }
ui('close').onclick = () => dialog.close()
ui('back').onclick = () => teleportTo(SPAWN_POS.x, SPAWN_POS.z, 0, '星光庆典广场')

// ===== 8. Context Prompts, Ride Boarding & Leaving =====
function updatePrompt() {
  nearest = null
  nearestToy = null
  nearestStation = null
  function offer(id, d, r, node = null) {
    if (d <= r && pos.y < 3.4 && (!nearest || d < nearest.d)) nearest = { id, d, node }
  }
  if (!ride) {
    offer(0, distance(-24, -6.2), 4.6)
    offer(1, distance(24, -10), 6.8)
    offer(3, distance(classic.car.position.x, classic.car.position.z), 3.4)
    offer(4, distance(-22, 16), 4.6)
    offer(6, distance(-31, 4), 4.2)
    offer(8, distance(0, -36.5), 4.8)
    offer(12, distance(-45.5, -14), 5.6) // Coaster boarding deck
    offer(13, distance(28.2, -35.8), 6.2) // Rafting wooden dock
    // Oceanarium feeding console
    offer(14, distance(aquarium.consolePos.x, aquarium.consolePos.z), 4.6)
    // Shuttle train wagons OR any of the 5 stations!
    for (const wagon of sharedSeats[2]) offer(2, distance(wagon.position.x, wagon.position.z), 3.8, wagon)
    const nearSt = classic.nearestStation(pos, 5.2)
    if (nearSt && !nearest) {
      nearestStation = nearSt
      nearest = { id: 2, d: 1.5, node: sharedSeats[2][0], station: nearSt }
    }
    if (!nearest) nearestToy = parkInteract?.nearestSpot(pos) ?? null
  }

  const action = ui('action')
  action.hidden = !ride && !nearest && !nearestToy
  let title = ''
  if (ride) {
    const attr = ATTRACTION_BY_ID.get(ride.id)
    title = '离开' + (attr?.short || parkStampName(ride.id))
  } else if (nearest) {
    if (nearest.id === 14) title = '投喂深海鱼群与海豚 🐋'
    else if (nearest.id === 2 && nearest.station) {
      const stStatus = classic.getTrainStatus()
      title = stStatus.dockedStation?.idx === nearest.station.idx
        ? `登车出发（${nearest.station.short}）🚂`
        : `在${nearest.station.short}召车上小火车 🚂`
    } else if (nearest.id === 0 && sunset && !wishes.photo) {
      title = '和' + partner.name + '坐摩天轮拍夕阳'
    } else {
      const attr = ATTRACTION_BY_ID.get(nearest.id)
      title = '体验' + (attr?.name || parkStampName(nearest.id))
    }
  } else if (nearestToy) {
    title = nearestToy.prompt
  }
  const wantAction = 'E · ' + title
  if (action.textContent !== wantAction) action.textContent = wantAction

  // Shuttle Train Station HUD bar (visible when riding train OR waiting at a station)
  const trainHud = ui('trainHud')
  const showTrainHud = ride?.id === 2 || !!nearestStation
  trainHud.hidden = !showTrainHud
  if (showTrainHud) {
    const st = classic.getTrainStatus()
    trainHud.textContent = st.dwelling && st.dockedStation
      ? `🚂 停靠中：${st.dockedStation.name}（${st.dwellLeft.toFixed(1)}s 后发车 → ${st.nextStation.name}）`
      : `🚂 环园穿梭快线行驶中 · 下一站：${st.nextStation.name}`
  }

  ui('viewToggle').hidden = ride?.id !== 12
  if (ride?.id === 12) {
    ui('viewToggle').textContent = coasterFpv ? 'V · 🎥 切第三人称' : 'V · 👁️ 切第一人称'
  }

  const funBtn = ui('funBtn')
  const funLabel = insideAquaNow && !ride ? 'F · ✨ 深海极光秀'
    : ride?.id === 12 ? 'F · ⚡ 举手星焰加速'
      : ride?.id === 13 ? 'F · 💦 全员泼水狂欢'
        : ride?.id === 0 ? 'F · 🔔 摩天轮许愿铃'
          : ride?.id === 1 ? 'F · 🎠 加速旋转'
            : ride?.id === 2 ? 'F · 🚂 拉响汽笛'
              : ride?.id === 3 ? 'F · 🔥 涡轮加速'
                : ride?.id === 6 ? 'F · 🔥 喷火升空'
                  : ride?.id === 8 ? 'F · 🦆 嘎嘎喷水'
                    : 'F · 🎈 放气球'
  if (funBtn.textContent !== funLabel) funBtn.textContent = funLabel
}

const point = new T.Vector3()
function endSunset() {
  if (ride?.node) ride.node.scale.setScalar(1)
  sunset?.light(0)
}

function leave(silent = false) {
  if (!ride) return
  const prevId = ride.id
  if (ride.pair) endSunset()
  if (prevId === 8) {
    classic.setBoatManual(false)
    // Safely land back onto wooden lotus pier!
    pos.set(0, 0.45, -35.8)
  }
  if (prevId === 2) {
    const safe = classic.safeExitPos(pos)
    pos.copy(safe)
  }
  if (prevId === 12) {
    coaster.stopRide()
    bear.root.visible = true
    pos.copy(coaster.exitPos)
    camera.up.set(0, 1, 0)
    camera.fov = 50
    camera.updateProjectionMatrix()
    ui('speedLines').hidden = true
  }
  if (prevId === 13) {
    rafting.stopRide()
    pos.copy(rafting.exitPos)
  }
  if (prevId === 6) {
    if (pos.y >= 16) earn(6)
    if (pos.y >= 6.5 && !silent) {
      gliding = true
      parkInteract?.setParachute(true)
      say('🪂 撑开彩色降落伞！用方向键滑翔俯瞰并空降任意新区~', 3.4)
    }
  }
  bear.root.rotation.set(0, bear.root.rotation.y, 0)
  carNextAt = 0; carTurbo = 0; burnerBoost = 0
  ride = null
  if (!silent && prevId !== 12 && prevId !== 13 && prevId !== 2 && prevId !== 8) {
    vy = gliding ? 2.4 : 5.5
    jumps = 1
  } else {
    vy = 0; jumps = 0
    gatherPartyNear(pos.x, pos.y, pos.z)
  }
  jumpRequested = false
}

function interact() {
  if (dialog.open) return
  if (ride) return leave(false)
  if (!nearest && nearestToy && parkInteract?.triggerSpot(nearestToy, time)) return
  if (!nearest) return

  const { id } = nearest
  // Oceanarium Interactive Feeding & Stamp 14!
  if (id === 14) {
    aquarium.triggerFeed()
    parkSound.auroraChime()
    parkInteract?.spawnSparks(aquarium.consolePos, [0x6ef6ff, 0xffd24c, 0xff85c0], 20, { speed: 3.4, up: 4.5, grav: 4 })
    earn(14)
    say('🐋 撒下魔法荧光鱼食！鲸鲨、海豚和 120 尾热带鱼欢快跃舞起来 ✨（按 F 开启极光灯光秀）', 4.0)
    const speaker = friends.find(f => f.following)?.actor ?? bear
    travelLiving.cheer(speaker, '哇！海豚转圈跳起来啦，太梦幻咯 🐋✨', { mood: 'happy', voice: 'cheer', fx: '✨', duration: 3.4 })
    return
  }

  let node = nearest.node
  if (id === 0) node = classic.cabins.reduce((a, b) => a.getWorldPosition(point).y < b.getWorldPosition(point).y ? a : b)
  if (id === 1) node = classic.ponies.reduce((a, b) => a.getWorldPosition(point).distanceTo(pos) < b.getWorldPosition(point.clone()).distanceTo(pos) ? a : b)
  if (id === 2 && nearest.station) {
    const ready = classic.summonToStation(nearest.station.idx)
    node = sharedSeats[2][0]
    if (!ready) say(`🚂 已召车！穿梭小火车正快马加鞭驶入「${nearest.station.name}」并接上大家~`, 2.8)
  }
  if (id === 8) classic.setBoatManual(true)
  if (id === 12) {
    coaster.startRide()
    node = sharedSeats[12][0]
    say('🎢 星际云霄过山车发车！按 V 随时切换第一/三人称，按 F 举手星焰加速 ⚡', 4.0)
  }
  if (id === 13) {
    rafting.startRide(() => {
      parkSound.splash(true)
      shakeTimer = 0.65
      say('🌊 哗啦——！！10 米大瀑布激流俯冲水花炸裂，太爽啦 💦', 3.4)
      const pal = friends.find(f => f.following)?.actor ?? bear
      travelLiving.cheer(pal, '哇啊啊——好凉快的大水花呀 🌊💦', { mood: 'happy', voice: 'cheer', fx: '✨', duration: 3.0 })
    })
    node = sharedSeats[13][0]
    say('🌊 翡翠峡谷大漂流起航！WASD/摇杆可划桨微调，按 F 全员泼水 💦', 4.0)
  }

  const seats = sharedSeats[id]
  ride = { id, node, start: time, seats, first: seats ? max(0, seats.indexOf(node)) : 0 }
  gliding = false; parkInteract?.setParachute(false)
  if (id === 0 && sunset && !wishes.photo) {
    ride.pair = true
    node.scale.set(1.5, 1.06, 1)
    say(partner.name + '「坐稳啦，升到 20 米最高处一起看蜂蜜晚霞！」', 3.4)
  }
  rolling = 0
  bear.pivot.rotation.x = 0
  jumpRequested = false
  sound(390)
  const attr = ATTRACTION_BY_ID.get(id)
  const speaker = ride.pair && partner ? partner.actor : (friends.find(f => f.following)?.actor ?? bear)
  travelLiving.cheer(speaker, attr?.cheer || '好好玩呀！ ✨', { mood: 'happy', voice: 'happy', fx: '♪', duration: 3.2 })
  if (id === 3) {
    if (carGoal === stars.length) carGoal = 0
    carNextAt = 0
    if (carGoal === 0) carLapStart = time
    say(bestLap ? `沿大奖赛道追逐 5 枚星标 · 最佳 ${bestLap.toFixed(1)} 秒` : '驾驶卡丁车冲过大奖赛道，收集 5 枚金色星标 🏁', 3.2)
  }
  if (id === 6) say('升向 28 米云端！按 F 喷火加速，高空按空格撑开降落伞滑翔空降全园 🪂', 3.8)
  if (id === 8) say('🦆 用 WASD 自由划动大黄鸭船游荷花湖，按 F 嘎嘎喷水花！', 3.4)
}

function triggerFun() {
  const res = parkInteract?.triggerRideFun(ride, insideAquaNow)
  if (res?.turbo) carTurbo = max(carTurbo, res.turbo)
  if (res?.burnerBoost) burnerBoost = max(burnerBoost, res.burnerBoost)
}

function toggleCoasterView() {
  if (ride?.id !== 12) return
  coasterFpv = !coasterFpv
  sound(coasterFpv ? 720 : 540)
  say(coasterFpv ? '👁️ 已切换为第一人称驾驶座视角' : '🎥 已切换为第三人称电影追尾视角', 2.0)
}

ui('action').onclick = () => { unlockAudio(); interact() }
ui('funBtn').onclick = () => { unlockAudio(); triggerFun() }
ui('viewToggle').onclick = () => { unlockAudio(); toggleCoasterView() }
addEventListener('pointerdown', unlockAudio, { passive: true })

addEventListener('keydown', e => {
  if (dialog.open || isCinemaOverlayOpen() || e.repeat) return
  if (e.code === 'Space') e.preventDefault()
  unlockAudio()
  keys.add(e.code)
  if (e.code === 'KeyE') interact()
  if (e.code === 'KeyF') triggerFun()
  if (e.code === 'KeyM') openGuide()
  if (e.code === 'KeyT') cycleTimeMode()
  if (e.code === 'KeyV') toggleCoasterView()
  if (e.code === 'Space') jumpRequested = true
  if (e.key === 'Shift' && !ride) rolling = 0.58
})
addEventListener('keyup', e => keys.delete(e.code))
addEventListener('blur', clearInput)
ui('jump').onpointerdown = () => { unlockAudio(); jumpRequested = true }
ui('roll').onpointerdown = () => { unlockAudio(); if (!ride) rolling = 0.58 }

const pad = ui('pad')
pad.onpointerdown = e => { unlockAudio(); pad.setPointerCapture(e.pointerId); pad.onpointermove(e) }
pad.onpointermove = e => {
  if (!pad.hasPointerCapture(e.pointerId)) return
  const rect = pad.getBoundingClientRect()
  const r = max(22, rect.width * 0.28)
  stick.set(e.clientX - rect.left - rect.width / 2, e.clientY - rect.top - rect.height / 2).divideScalar(r).clampLength(0, 1)
  pad.firstChild.style.transform = `translate(${stick.x * r}px,${stick.y * r}px)`
}
pad.onlostpointercapture = () => { stick.set(0, 0); pad.firstChild.style.transform = '' }

const pTouches = new Map()
let pPinch = null, camId = null, camMoved = 0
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
  const dx = e.clientX - prev.x, dy = e.clientY - prev.y
  prev.x = e.clientX; prev.y = e.clientY
  if (pTouches.size >= 2) {
    const [a, b] = [...pTouches.values()]
    const d = hypot(a.x - b.x, a.y - b.y)
    if (pPinch) zoom = clamp(zoom - (d - pPinch) * 0.04, 4.5, 26)
    pPinch = d
    return
  }
  if (e.pointerId === camId) camMoved += hypot(dx, dy)
  yaw -= dx * 0.006
  pitch = clamp(pitch + dy * 0.005, 0.06, 1.32)
}
canvas.onpointerup = e => {
  pTouches.delete(e.pointerId)
  if (pTouches.size < 2) pPinch = null
  if (e.pointerId === camId) {
    if (camMoved < 9) parkInteract?.petAt(e.clientX, e.clientY, camera, time)
    camId = null
  }
}
canvas.onpointercancel = canvas.onlostpointercapture = e => {
  pTouches.delete(e.pointerId)
  if (pTouches.size < 2) pPinch = null
  if (e.pointerId === camId) camId = null
}
canvas.onwheel = e => { zoom = clamp(zoom + e.deltaY * 0.008, 4.5, 26) }

// ===== 9. Floor Height & Lightweight Collision Functions =====
function floor(x, z) {
  let h = 0.08
  // Trampoline bounce deck
  if (hypot(x - 22, z - 16) < 3.2) h = 0.72
  // Carousel stepped deck
  if (hypot(x - 24, z + 10) < 5.65) h = 0.56
  // Oceanarium interior walkway & rotunda floor
  if (isInsideAquarium(x, z)) h = Math.max(h, 0.34)
  for (const p of allPlatforms) {
    if (abs(x - p.x) < p.w / 2 + 0.14 && abs(z - p.z) < p.d / 2 + 0.14) h = max(h, p.h)
  }
  return h
}

function direction() {
  const pressed = (a, b) => Number(keys.has(a) || keys.has(b))
  const dir = new T.Vector2(
    stick.x + pressed('KeyD', 'ArrowRight') - pressed('KeyA', 'ArrowLeft'),
    stick.y + pressed('KeyS', 'ArrowDown') - pressed('KeyW', 'ArrowUp')
  )
  return dir.clampLength(0, 1).rotateAround(new T.Vector2(), -yaw)
}

function blockedWalk(x, z, y) {
  // Central Fountain basin
  if (y < 1.2 && hypot(x, z) < 4.25) return true
  // Carousel central pillar
  if (y < 6.5 && hypot(x - 24, z + 10) < 1.3) return true
  // Slide central tower
  if (y < 7.0 && hypot(x + 22, z - 16) < 2.1) return true
  // Castle flanking solid walls (central archway x in [-2.3, 2.3] stays open to walk right through!)
  if (y < 5.4 && abs(z + 26) < 3.1 && abs(x) > 2.3 && abs(x) < 8.6) return true
  // Lotus Duck Lake interior (keep south pier clear for boarding!)
  if (y < 0.7 && hypot(x, z + 47) < 10.1 && !(z > -39.5 && abs(x) < 2.2)) return true
  // Oceanarium exterior shell & aquarium glass walls (allow smooth walking through West doorway, tunnel, and rotunda!)
  const distDome = hypot(x - AQUARIUM_BOUNDS.domeCenterX, z - AQUARIUM_BOUNDS.domeCenterZ)
  if (distDome < AQUARIUM_BOUNDS.domeOuterR + 0.5 && y < 16) {
    const inDoorway = x >= 44 && x <= 47.2 && abs(z - AQUARIUM_BOUNDS.centerZ) < 3.1
    const inTunnel = x >= AQUARIUM_BOUNDS.tunnelMinX && x <= AQUARIUM_BOUNDS.tunnelMaxX && abs(z - AQUARIUM_BOUNDS.centerZ) < AQUARIUM_BOUNDS.tunnelHalfW
    const inRotunda = hypot(x - AQUARIUM_BOUNDS.rotundaX, z - AQUARIUM_BOUNDS.rotundaZ) < AQUARIUM_BOUNDS.rotundaR
    // Block inside dome EXCEPT walkable doorway, 180° glass tunnel, and rotunda!
    if (!inDoorway && !inTunnel && !inRotunda) return true
    // Rotunda central console pedestal
    if (inRotunda && hypot(x - aquarium.consolePos.x, z - aquarium.consolePos.z) < 1.35) return true
  }
  // Dolphin courtyard fountain
  if (y < 1.4 && hypot(x - 41.5, z - 16) < 3.7) return true
  // Rafting canyon core mountain & river (keep boarding dock at (29,-35) open!)
  if (y < 4.5 && x > 32.5 && z < -37.5 && hypot(x - 58, z + 62) < 31) return true
  // Gourmet stalls & vending machines
  if (parkInteract && y < 3.0) {
    for (const [sx, sz, sr] of parkInteract.solidCircles) {
      if (hypot(x - sx, z - sz) < sr) return true
    }
  }
  // Perimeter trees
  if (y < 4.5 && hypot(x, z) > 40) {
    for (const [tx, tz, tr] of parkWorld.trees) {
      if (hypot(x - tx, z - tz) < tr) return true
    }
  }
  return false
}

function blockedCar(x, z) {
  if (hypot(x, z) > WALK_RADIUS - 3 || floor(x, z) >= 0.65) return true
  if (blockedWalk(x, z, 0.2)) return true
  return false
}

// ===== 10. Driving, Boarding, Walking & Physics Step =====
function drive(dir, dt) {
  const car = classic.car
  carTurbo = max(0, carTurbo - dt)
  if (carGoal === stars.length && carNextAt && time >= carNextAt) {
    carGoal = 0; carLapStart = time; carNextAt = 0
    say('新一圈开始！全速追逐 5 枚金色星标 🏁', 1.8)
  }
  // Rainbow track boost strips!
  for (const bp of classic.boostPads) {
    if (hypot(car.position.x - bp.x, car.position.z - bp.z) < 2.6 && carTurbo < 0.8) {
      carTurbo = 1.6
      sound(840)
    }
  }
  if (dir.length() > 0.05) {
    const spd = carTurbo > 0 ? 22.5 : 14.5
    const nx = car.position.x + dir.x * spd * dt
    const nz = car.position.z + dir.y * spd * dt
    if (!blockedCar(nx, car.position.z)) car.position.x = nx
    if (!blockedCar(car.position.x, nz)) car.position.z = nz
    car.position.y = 0.06
    car.rotation.y = atan2(dir.x, dir.y)
  }
  pos.copy(car.position)
  pos.y = 1.06
  bear.root.rotation.y = car.rotation.y
  const goal = stars[carGoal]
  if (carGoal < stars.length && distance(goal.position.x, goal.position.z) < 2.4) {
    sound(490 + 80 * carGoal)
    carGoal++
    if (carGoal === stars.length) {
      const lap = max(0.1, time - carLapStart)
      const isBest = !bestLap || lap < bestLap
      if (isBest) {
        bestLap = lap
        try { localStorage.setItem('mengmeng.park.bestLap.v2', lap.toFixed(2)) } catch {}
      }
      const hadStamp = found.has(3)
      earn(3)
      carNextAt = time + (hadStamp ? 2.6 : 4.2)
      say(isBest ? `🏆 新纪录！大奖赛单圈 ${lap.toFixed(1)} 秒 🏁` : `完成一圈！用时 ${lap.toFixed(1)} 秒（最佳 ${bestLap.toFixed(1)}s）`, 3.4)
    } else {
      say(`赛车星标 ${carGoal} / ${stars.length} · ${(time - carLapStart).toFixed(1)}s`, 1.2)
    }
  }
}

const _seatQuat = new T.Quaternion()
function board(root, offset) {
  const { id, seats, first } = ride
  const together = ride.pair && (root === bear.root || root === partner.actor.root)
  const seat = together ? ride.node : seats[(first + (seatOrder[offset] ?? offset) + seats.length) % seats.length]
  seat.getWorldPosition(root.position)
  if (id === 12) {
    // Coaster seat follows full 3D loop orientation!
    seat.getWorldQuaternion(_seatQuat)
    root.quaternion.copy(_seatQuat)
    root.position.addScaledVector(coaster.leadFrame.norm, seatHeight[12])
    return
  }
  root.position.y += seatHeight[id] ?? 0.1
  if (together) {
    const side = root === bear.root ? -1 : 1
    root.position.x += side * 0.58
    root.rotation.set(0, -side * 0.15, 0)
  } else if (id === 0) {
    root.rotation.set(0, yaw, 0)
  } else if (id === 1) {
    root.rotation.set(0, atan2(root.position.z + 10, 24 - root.position.x), 0)
  } else if (id === 2) {
    root.rotation.set(0, seat.rotation.y, 0)
  } else if (id === 13) {
    seat.getWorldQuaternion(_seatQuat)
    root.quaternion.copy(_seatQuat)
  }
}

function rideStep(dt, dir) {
  const { id, start } = ride
  const age = time - start
  if (ride.seats) board(bear.root, 0)
  switch (id) {
    case 0:
      if (pos.y > 18.4) earn(0)
      break
    case 1:
      if (age > 3.6) earn(1)
      break
    case 2:
      if (age > 4.5) earn(2)
      break
    case 3:
      drive(dir, dt)
      break
    case 4: {
      const t = min(1, age / 2.2)
      const pt = classic.slideWorldAt(t * t * 0.4 + t * 0.6)
      pos.set(pt.x, pt.y, pt.z)
      bear.root.rotation.set(0, pt.yaw, 0)
      if (t >= 1) {
        earn(4)
        leave(false)
        return
      }
      break
    }
    case 6: {
      burnerBoost = max(0, burnerBoost - dt)
      const climbRate = burnerBoost > 0 ? 7.8 : 4.2
      classic.balloon.position.y = min(28.0, classic.balloon.position.y + climbRate * dt)
      if (classic.balloonFlame) {
        classic.balloonFlame.visible = true
        const sc = burnerBoost > 0 ? 1.55 : 1
        classic.balloonFlame.scale.set(sc, sc * (0.85 + 0.25 * sin(time * 28)), sc)
      }
      pos.copy(classic.balloon.position)
      pos.y += 1.25
      bear.root.rotation.set(0, yaw, 0)
      if (classic.balloon.position.y >= 24) earn(6)
      break
    }
    case 8: {
      const bp = classic.boat.position
      if (dir.length() > 0.05) {
        const nx = bp.x + dir.x * 4.6 * dt, nz = bp.z + dir.y * 4.6 * dt
        const r = hypot(nx, nz)
        const maxR = classic.lakeR - 1.6
        if (r <= maxR) { bp.x = nx; bp.z = nz }
        else { bp.x = nx / r * maxR; bp.z = nz / r * maxR }
        const targetRot = atan2(dir.x, dir.y) - Math.PI / 2
        const diff = targetRot - classic.boat.rotation.y
        classic.boat.rotation.y += atan2(sin(diff), cos(diff)) * min(1, dt * 8)
      }
      classic.boat.getWorldPosition(pos)
      pos.y += 0.56
      bear.root.rotation.set(0, classic.boat.rotation.y + Math.PI / 2, 0)
      if (age > 1.5) earn(8)
      break
    }
    case 12: {
      if (age > 5.0 || coaster.leadFrame.pos.y > 28) earn(12)
      break
    }
    case 13: {
      if (age > 5.0) earn(13)
      break
    }
  }
  const actionPose = id === 6 ? '' : id === 12 ? (coasterSpeedNow > 16 ? 'wave' : 'sit') : 'sit'
  bear.animate(time, dt, false, id === 4, false, actionPose)
  if (jumpRequested && ride) leave(false)
}

function walk(dt, dir) {
  rolling = max(0, rolling - dt)
  if (jumpRequested && jumps < 2) {
    vy = 8.6
    sound(290 + 140 * jumps++)
  }
  if (dir.length() > 0.04) {
    const angle = atan2(dir.x, dir.y) - bear.root.rotation.y
    bear.root.rotation.y += atan2(sin(angle), cos(angle)) * dt * 19
  }
  if (rolling && dir.length() < 0.04) dir.set(sin(bear.root.rotation.y), cos(bear.root.rotation.y))
  const speed = rolling ? 11.8 : gliding ? 10.5 : 7.2
  vy -= (gliding ? 5.6 : 19) * dt
  if (gliding) vy = max(vy, -2.2)
  pos.y += vy * dt
  const x = pos.x + dir.x * speed * dt, z = pos.z + dir.y * speed * dt
  if (floor(x, pos.z) <= pos.y + 0.14 && !blockedWalk(x, pos.z, pos.y)) pos.x = x
  if (floor(pos.x, z) <= pos.y + 0.14 && !blockedWalk(pos.x, z, pos.y)) pos.z = z
  const r = hypot(pos.x, pos.z)
  if (r > WALK_RADIUS) { pos.x *= WALK_RADIUS / r; pos.z *= WALK_RADIUS / r }
  const h = floor(pos.x, pos.z)
  if (pos.y <= h) {
    pos.y = h
    jumps = 0
    vy = 0
    if (gliding) {
      gliding = false
      parkInteract?.setParachute(false)
      say('🪂 稳稳空降着陆啦！', 1.8)
    }
    airFlip = 0
    if (distance(22, 16) < 3.15) {
      bounces = min(3, bounces + 1)
      sound(335 + bounces * 75)
      vy = 9.8 + bounces * 2.8
      jumps = 1
      airFlip = 1
      parkInteract?.bounceTrampoline(1)
      if (bounces === 3) earn(5)
    } else bounces = 0

    let hitStep = -1
    if (classic.stepBlocks) {
      for (const blk of classic.stepBlocks) {
        if (abs(pos.x - blk.x) < 1.65 && abs(pos.z - blk.z) < 0.65 && abs(h - blk.h) < 0.14) {
          hitStep = blk.idx; break
        }
      }
    }
    if (hitStep !== -1 && hitStep !== lastStepIdx) parkInteract?.triggerStepNote(hitStep)
    lastStepIdx = hitStep
    if (h >= 5.5 && pos.z < -22.5 && abs(pos.x) < 8) earn(7)
    if (dir.length() > 0.15) parkSound.footstep(rolling > 0)
  }
  airFlip = max(0, airFlip - dt * 1.4)
  const eating = parkInteract?.isEating?.(time)
  bear.animate(time, dt, dir.length() > 0.05, pos.y > h + 0.04 || !!rolling, false, eating ? 'eat' : '')
  bear.pivot.rotation.x = rolling ? tau * (1 - rolling / 0.58) : airFlip > 0 ? tau * (1 - airFlip) : 0
  bear.root.scale.setScalar(rolling ? 0.8 : 1)
}

function currentZoneName() {
  if (insideAquaNow) return '🐋 奇幻海洋馆内'
  if (ride?.id === 12 || hypot(pos.x - ZONES.coaster.x, pos.z - ZONES.coaster.z) < 35) return '🎢 星际云霄过山车'
  if (ride?.id === 13 || hypot(pos.x - ZONES.rafting.x, pos.z - ZONES.rafting.z) < 36) return '🌊 翡翠峡谷漂流'
  if (hypot(pos.x - ZONES.aquarium.x, pos.z - ZONES.aquarium.z) < 28) return '🐋 海洋馆海豚广场'
  if (pos.z > 32) return '🏎️ 南环卡丁车赛道'
  if (pos.z < -34 && abs(pos.x) < 20) return '🦆 莲花小黄鸭湖'
  if (hypot(pos.x, pos.z) < 18) return '✨ 星光美食广场'
  return '🎠 经典梦幻嘉年华'
}

function step(dt) {
  time += dt
  shakeTimer = max(0, shakeTimer - dt)
  classic.update(time)

  const cRes = coaster.update(dt, time)
  coasterSpeedNow = ride?.id === 12 ? cRes.speed : 0
  coasterLiftNow = cRes.isLift
  coasterBoostActive = cRes.boostActive

  const steerX = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + stick.x
  const rRes = rafting.update(dt, time, ride?.id === 13 ? steerX : 0, pos)
  raftNearNow = rRes.nearFactor
  raftRapidsNow = ride?.id === 13 && rRes.isRapids ? 1 : 0

  aquarium.update(dt, time, pos)

  if (ride?.id !== 6) {
    classic.balloon.position.y = max(0.28, classic.balloon.position.y - dt * 4.5)
    if (classic.balloonFlame) classic.balloonFlame.visible = false
  }

  const dir = direction()
  if (ride) {
    bear.root.scale.setScalar(1)
    rideStep(dt, dir)
  } else {
    walk(dt, dir)
  }
  jumpRequested = false

  insideAquaNow = !ride && isInsideAquarium(pos.x, pos.z)
  parkBgm.setMood(insideAquaNow ? 'night' : ride?.id === 12 && coasterSpeedNow > 16 ? 'flight' : 'default')
  parkSound.update(dt, {
    coasterSpeed: coasterSpeedNow,
    coasterLift: coasterLiftNow,
    raftNear: raftNearNow,
    raftRapids: raftRapidsNow,
    insideAquarium: insideAquaNow
  })

  shade.visible = !ride
  shade.position.set(pos.x, floor(pos.x, pos.z) + 0.025, pos.z)

  // Update companions & pawprint pickup
  const party = [pos]
  let seat = 0
  for (const friend of friends) {
    const { actor, x, z, id, marker } = friend
    const toy = actor.root
    if (id >= 0 && !found.has(id) && distance(x, z) < 2.2 && pos.y < 2.0) earn(id)
    if (marker) {
      marker.visible = !found.has(id)
      marker.position.y = (friend.invited ? 1.25 : actor.height + 0.85) + sin(time * 3) * 0.1
    }
    if (friend.following && ride?.seats) {
      board(toy, ++seat)
      actor.animate(time + seat * 0.71, dt, false, false, false, ride.id === 12 && coasterSpeedNow > 16 ? 'wave' : 'sit')
      continue
    }
    let walking = false
    if (friend.following) {
      const leader = party.at(-1)
      const dx = leader.x - toy.position.x, dz = leader.z - toy.position.z
      const gap = hypot(dx, dz)
      const posing = !ride && distance(SPAWN_POS.x, SPAWN_POS.z) < 0.15
      if (gap > 1.75 && !posing) {
        const stride = min(gap - 1.75, dt * 9.5)
        toy.position.x += stride * dx / gap
        toy.position.z += stride * dz / gap
        toy.rotation.set(0, atan2(dx, dz), 0)
        walking = true
      }
      for (const other of party) {
        const space = hypot(toy.position.x - other.x, toy.position.z - other.z)
        if (space >= 1.15) continue
        const angle = atan2(toy.position.x - other.x, toy.position.z - other.z)
        const shift = min(1.15 - space, dt * 4)
        toy.position.x += shift * sin(angle)
        toy.position.z += shift * cos(angle)
      }
      party.push(toy.position)
    }
    toy.position.y = floor(toy.position.x, toy.position.z)
    actor.animate(time + (id - 8) * 0.71, dt, walking, false)
  }

  parkInteract?.update(dt, time, ride, {
    turbo: carTurbo,
    coasterBoost: coasterBoostActive,
    walking: !ride && dir.length() > 0.05 && pos.y <= floor(pos.x, pos.z) + 0.12
  })

  const sunsetAmt = ride?.pair ? T.MathUtils.smoothstep(pos.y, 2.5, 18.8) : 0
  parkWorld.update(time, dt, { insideAquarium: insideAquaNow, sunsetOverride: sunsetAmt })
  shadowFollower.update(pos, dt)
}

// ===== 11. Camera, Sunset Ride & Render =====
const target = new T.Vector3()
let miniFrame = 0

function sunsetRide() {
  const amount = T.MathUtils.smoothstep(pos.y, 2.5, 18.8)
  sunset.light(amount)
  const blend = T.MathUtils.smoothstep(time - ride.start, 0, 1.4)
  const dist = T.MathUtils.lerp(zoom, 8.6 + 6.5 * amount, blend) * (camera.aspect < 1 ? 1.18 : 1)
  const angle = atan2(sin(yaw), cos(yaw)) * (1 - blend)
  const elevation = T.MathUtils.lerp(pitch, 0.04, blend)
  ride.node.getWorldPosition(target)
  target.y += 0.95
  camera.position.setFromSphericalCoords(dist, Math.PI / 2 - elevation, angle).add(target)
  camera.lookAt(target)
  if (pos.y >= 19.0 && !ride.captured) {
    ride.captured = true
    bear.animate(1, 0, false, false, false, 'sit')
    partner.actor.animate(1.6, 0, false, false, false, 'sit')
    const photo = sunset.snapshot(renderer, ride.node)
    if (saveWheelPhoto(photo)) {
      wishes.photo = photo
      wishes.wheel = 'photo'
      ui('viewPhoto').hidden = false
      sound(988)
      syncCollectionBadges()
      showPhoto()
    } else say('照片保存失败，请回家确认同行伙伴和浏览器存储空间。', 5)
  }
  sunset.aim(camera)
}

function render() {
  if (contextLost) return
  updatePrompt()

  const compass = ui('compass')
  const toWheel = sunset && !wishes.photo && !ride && nearest?.id !== 0
  compass.hidden = !toWheel && (ride?.id !== 3 || carGoal === stars.length)
  compass.classList.toggle('wheel', !!toWheel)
  if (toWheel) {
    const angle = atan2(-6.2 - pos.z, -24 - pos.x) + yaw
    compass.firstElementChild.style.transform = `rotate(${angle}rad)`
    compass.lastElementChild.textContent = `巨型摩天轮 · ${Math.ceil(distance(-24, -6.2))} m`
  } else if (!compass.hidden) {
    const goal = stars[carGoal].position
    const angle = atan2(goal.z - pos.z, goal.x - pos.x) + yaw
    compass.firstElementChild.style.transform = `rotate(${angle}rad)`
    compass.lastElementChild.textContent = `星标 ${carGoal + 1}/${stars.length} · ${(time - carLapStart).toFixed(1)}s`
  }

  ui('roll').hidden = !!ride
  if (time > messageUntil) ui('notice').textContent = ''

  stars.forEach((star, i) => {
    star.rotation.y = time * 2
    star.visible = ride?.id === 3 && i === carGoal
  })
  castleStar.rotation.y = time * 2
  castleStar.visible = !found.has(7)

  for (const [i, bit] of streamers.entries()) {
    const age = time - wonAt
    bit.visible = age < 1.4 && !ride?.pair
    if (!bit.visible) continue
    bit.position.copy(pos)
    bit.position.x += 2.2 * cos(i * 2.4) * age
    bit.position.z += 2.2 * sin(i * 2.4) * age
    bit.position.y += 1.1 + age * (4.5 + (i % 4) - 5 * age)
    bit.rotation.set(age * 6, i, age * 5)
  }

  // Camera positioning (Coaster FPV/TPV, Aquarium cozy interior, Sunset Ferris Wheel, or Standard 3rd-person)
  bear.root.visible = !(ride?.id === 12 && coasterFpv)
  if (ride?.id === 12) {
    coaster.applyCamera(camera, coasterFpv, yaw)
    // Dynamic thrilling FOV expansion & speed lines during high-speed drops!
    const targetFov = coasterFpv ? clamp(54 + (coasterSpeedNow - 10) * 0.95, 52, 72) : clamp(50 + (coasterSpeedNow - 12) * 0.6, 50, 64)
    if (abs(camera.fov - targetFov) > 0.15) {
      camera.fov += (targetFov - camera.fov) * 0.15
      camera.updateProjectionMatrix()
    }
    ui('speedLines').hidden = coasterSpeedNow < 18.5
    if (coasterSpeedNow > 22) {
      camera.position.x += (Math.random() - 0.5) * 0.09
      camera.position.y += (Math.random() - 0.5) * 0.09
    }
  } else {
    ui('speedLines').hidden = true
    if (abs(camera.fov - 50) > 0.2) {
      camera.fov += (50 - camera.fov) * 0.15
      camera.updateProjectionMatrix()
    }
    camera.up.set(0, 1, 0)
    target.set(pos.x, pos.y + (ride?.id === 0 ? 0.45 : insideAquaNow ? 1.55 : 2.0), pos.z)
    let range = zoom * (camera.aspect < 1 ? 1.2 : 1)
    let effPitch = pitch
    if (insideAquaNow) {
      // Keep camera comfortably inside the acrylic glass tunnel & rotunda so glass arch & marine life frame heroically!
      range = min(range, pos.x < 65.5 ? 5.2 : 7.4)
      effPitch = clamp(pitch, -0.22, 0.36)
    }
    camera.position.setFromSphericalCoords(range, Math.PI / 2 - effPitch, yaw).add(target)
    if (insideAquaNow && pos.x < 65.5) {
      camera.position.y = clamp(camera.position.y, 0.85, 3.15)
      camera.position.z = clamp(camera.position.z, AQUARIUM_BOUNDS.centerZ - 2.6, AQUARIUM_BOUNDS.centerZ + 2.6)
    } else if (camera.position.y < 0.75) {
      camera.position.y = 0.75
    }
    if (shakeTimer > 0) {
      camera.position.x += (Math.random() - 0.5) * 0.28 * shakeTimer
      camera.position.y += (Math.random() - 0.5) * 0.28 * shakeTimer
    }
    camera.lookAt(target)
  }

  for (const { marker } of friends) if (marker) marker.quaternion.copy(camera.quaternion)
  if (ride?.pair) sunsetRide()

  if (firstStamp && time - wonAt >= 0.18) {
    renderer.render(scene, camera)
    rememberMoment('park-first', '第一枚印章 · ' + firstStamp, canvas)
    firstStamp = null
  }

  renderer.render(scene, camera)

  // Refresh live minimap every 3 frames (ultra-low CPU cost!)
  if ((++miniFrame % 3) === 0) {
    parkChart.draw(ui('miniMap'), {
      big: false, pos, yaw, found, trainPos: classic.train[0].position, friends
    })
    ui('zoneTag').textContent = currentZoneName()
  }
}

// ===== 12. Wire parkInteract & Expose Debug Hook for Verification =====
parkInteract = createParkInteract({
  scene, world, park, bear, friends, floor, blockedWalk,
  sound, parkSound, say, travelLiving, playerIndex: player,
  triggerConfetti() { wonAt = time },
  onOpenGuide: openGuide,
  registerNeon: parkWorld.registerNeon,
  onRideSpecial(kind) {
    if (kind === 'coasterBoost') { coaster.triggerBoost(); return {} }
    if (kind === 'raftSplash') { rafting.triggerWaterFight(); return {} }
    if (kind === 'aquariumAurora') {
      const th = aquarium.triggerAuroraShow()
      parkSound.auroraChime()
      say(`✨ 深海极光灯光秀切换至「${th.name}」，漫天水母泡泡雨绽放 🌌`, 3.6)
      const pal = friends.find(f => f.following)?.actor ?? bear
      travelLiving.cheer(pal, `哇！！水母圣殿变成${th.name}色啦 🌌✨`, { mood: 'happy', voice: 'cheer', fx: '✨', duration: 3.2 })
      return {}
    }
    return {}
  }
})

// Lightweight read/inspection bridge for automated QA verification
window.__PARK_DEBUG__ = {
  getStats: () => ({
    calls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
    pos: { x: +pos.x.toFixed(2), y: +pos.y.toFixed(2), z: +pos.z.toFixed(2) },
    ride: ride?.id ?? null,
    insideAquarium: insideAquaNow,
    timeMode: parkWorld.getTimeMode().id,
    stamps: [...found]
  }),
  teleport: (x, z, yw = 0, pt = 0.25, zm = 11.4) => {
    teleportTo(x, z, yw, '')
    pitch = pt; zoom = zm
  },
  setCamera: (yw, pt, zm) => { yaw = yw; pitch = pt; zoom = zm },
  setTimeMode: (idx, instant = true) => {
    const m = parkWorld.setTimeMode(idx, instant)
    ui('timeBtn').textContent = `${m.icon} ${m.label}`
  },
  interact: () => { updatePrompt(); interact() },
  leave: () => leave(false),
  toggleCoasterView,
  triggerFun,
  openGuide,
  closeDialog: () => dialog.close(),
  triggerAurora: () => { const th = aquarium.triggerAuroraShow(); return th.name },
  setCoasterProgress: (u) => { coaster.setProgress(u) },
  setRaftProgress: (u) => { rafting.setProgress(u) },
  getStations: () => classic.stationMeta.map(s => ({ name: s.name, x: s.x, z: s.z })),
  getTrainStatus: () => classic.getTrainStatus()
}

// Support direct deep link ./park.html#wheel from Home's Brother Bear Sunset Wish!
function applyWheelHash() {
  if (location.hash === '#wheel') {
    pos.set(-20, floor(-20, -3.5), -3.5)
    yaw = 0.7
    pitch = 0.22
    gatherPartyNear(pos.x, pos.y, pos.z)
    shadowFollower.update(pos, 0.016, true)
  }
}
applyWheelHash()
addEventListener('hashchange', applyWheelHash)

// ===== 13. Start Animation Loop =====
let last = performance.now()
function frame(now) {
  let remaining = clamp((now - last) / 1000, 0, 0.1)
  const frameDt = remaining
  last = now
  const paused = dialog.open || isCinemaOverlayOpen()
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

if (sunset) say(`跟着箭头，和${partner.name}坐巨型摩天轮拍夕阳合照 ✨`, 5)
else say(guests.length ? `${names[player]}和${guests.map(id => names[id]).join('、')}来到巨型奇幻游乐场！` : '欢迎来到巨型奇幻游乐场 · 探索 12 大项目与美食街 ✨', 4.2)

setTimeout(() => {
  const firstPal = friends.find(f => f.following)?.actor ?? bear
  travelLiving.cheer(firstPal, sunset ? '走吧，趁晚霞最美去坐 20 米大摩天轮 ♥' : '哇！游乐场变超大啦！有高空过山车、大漂流、海洋馆和美食街 ✨', { mood: 'happy', voice: 'greet', fx: '✨', duration: 3.8 })
}, 1200)

requestAnimationFrame(frame)
