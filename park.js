import * as T from 'three'
import { box, disc } from './art.js'
import { createShadowFollower } from './world-stream.js'
import { buildParkWorld, mergeStaticParkMeshes } from './park-world.js'
import { buildClassicRides, pawMarker } from './park-classic.js'
import { buildRollerCoaster } from './park-coaster.js'
import { buildRiverRafting } from './park-rafting.js'
import { createAquarium } from './aquarium.js'
import { createAquariumSound } from './aquarium-sound.js'
import { buildOceanarium } from './park-aquarium.js'
import { buildBeachAndWaterSports } from './park-beach.js'
import { buildCastleFireworks } from './park-fireworks.js'
import { buildBuggyRentals } from './park-buggy.js'
import { createParkInteract } from './park-interact.js'
import { createParkChart } from './park-chart.js'
import { createParkSound } from './park-sound.js'
import {
  ATTRACTIONS, ATTRACTION_BY_ID, FRIEND_SPOTS, SPAWN_POS,
  WALK_RADIUS, KART_TRACK, ZONES, AQUARIUM_PORTAL, AQUARIUM_RETURN_SPAWN,
  BUGGY_STATIONS, BEACH_ZONE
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

// Attractions locked for a full round (ending in completion settlement modal)
const LOCKED_RIDES = new Set([0, 1, 3, 4, 6, 8, 12, 13, 15, 16])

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

// A portrait panorama can back past the beach. Keep the opposite side
// of the 360 m sky dome within the far plane.
const camera = new T.PerspectiveCamera(50, 1, 0.12, 680)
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
const beach = buildBeachAndWaterSports(world, parkWorld.registerNeon)
const fireworks = buildCastleFireworks(scene, world, { x: 0, z: -26 }, parkWorld.registerNeon, beginPanorama)
const buggy = buildBuggyRentals(world, parkWorld.registerNeon)

// Batch all static untextured meshes across the entire park by material (preserving userData.dynamic subtrees!)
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
  ...rafting.dockPlatforms,
  ...beach.platforms
]

const sharedSeats = {
  0: classic.cabins,
  1: classic.ponies,
  2: classic.train.slice(1),
  12: coaster.seatAnchors,
  13: rafting.seatAnchors,
  15: beach.yacht.seatAnchors,
  16: beach.parasail.seatAnchors
}
const seatHeight = { 0: 0.08, 1: 0.45, 2: 0.86, 12: 0, 13: 0.05, 15: 0.02, 16: 0, buggy: 0.02 }
const seatOrder = [0, 1, 2, 3, 4, 5, 6]

// ===== 3. Save Data, Plush Actors, Standby Kart Racers & Sunset Wish =====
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
const spawnedIndices = new Set(friends.map(f => f.actor.index))
let extraGuestIdx = 0
for (const gid of guests) {
  if (gid === player || spawnedIndices.has(gid)) continue
  spawnedIndices.add(gid)
  const actor = travelActor(world, gid)
  const side = extraGuestIdx % 2 === 0 ? 1 : -1
  const row = Math.floor(extraGuestIdx / 2)
  const ex = side * (2.0 + row * 1.15)
  const ez = SPAWN_POS.z + 0.5 + row * 0.95
  actor.root.position.set(ex, 0.08, ez)
  friends.push({ actor, name: names[gid], id: -1, x: ex, z: ez, place: '', marker: null, invited: true, following: true })
  extraGuestIdx++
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
const aqSound = createAquariumSound()
aqSound.setPaused(true)
let indoor = null
let indoorScene = null
let switching = false
let panorama = null
const sound = freq => parkSound.beep(freq)

function syncMute() {
  const m = getMuted()
  parkBgm.setMuted(m)
  parkSound.setMuted(m)
  aqSound.setMuted(m)
  const b = ui('mute')
  if (b) b.textContent = m ? '🔇' : '🔊'
}
syncMute()
ui('mute')?.addEventListener('click', () => {
  const next = !getMuted()
  setMuted(next)
  syncMute()
  if (!next) unlockAudio()
})
function unlockAudio() {
  if (indoor) aqSound.unlock()
  else parkSound.unlock()
  if (!getMuted()) parkBgm.start()
}

// Train station arrival announcement & bell!
classic.setStationArriveHook((arrived, nextSt) => {
  if (ride?.id === 2 || distance(arrived.x, arrived.z) < 16) {
    parkSound.stationBell()
    if (ride?.id === 2) {
      say(`🚂 叮铃——「${arrived.name}」到站啦！按 E 可随时平稳下车，下一站「${nextSt.name}」`, 3.2)
    }
  }
})

// ===== 5. Confetti, Stamp Earning & Race Stars =====
const streamers = Array.from({ length: 42 }, (_, i) => {
  const bit = box(scene, [0xf64436, 0xffcf36, 0xfffcec, 0x47bbdc, 0xff7ca8][i % 5], 0, 0, 0, 0.12, 0.22, 0.05, 0)
  bit.visible = bit.castShadow = false
  return bit
})
const wonOrigin = new T.Vector3()
let wonAt = -10, firstStamp

function earn(id) {
  if (found.has(id)) return false
  const attr = ATTRACTION_BY_ID.get(id)
  if (attr && !ATTRACTIONS.some(a => found.has(a.id))) firstStamp = parkStampName(id) || attr.short
  found.add(id)
  updateScore()
  wonAt = time
  wonOrigin.copy(pos)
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
      travelLiving.cheer(friend.actor, '找到我啦！一起去坐过山车、看海滩烟花和海洋馆吧 ♥', { mood: 'happy', voice: 'greet', fx: '♥', duration: 3.4 })
    }
  }
  if (ATTRACTIONS.every(a => found.has(a.id)) && FRIEND_SPOTS.every(f => found.has(f.id))) {
    say('🎆 巨型游乐场全收集大团圆！回家打开背包欣赏全套纪念品吧', 5.5)
  }
  if (!savePark([...found])) say('本次进度仅保存在当前页面')
  syncCollectionBadges()
  return true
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

// ===== 6. Core Ride, Settlement, Race, Beach-Sit, Navigation & Input State =====
const keys = new Set(), stick = new T.Vector2()
const dialog = document.querySelector('dialog')
let yaw = 0, pitch = 0.28, zoom = 11.4, vy = 0, jumps = 0, rolling = 0
let coasterCamYaw = 0, parasailCamYaw = 0
let ride = null, nearest = null, nearestToy = null, nearestStation = null, nearestBuggyEntry = null
let beachSit = null // { spotId, node } for relaxing on Sea-View Swing / Sun Lounger
let rideFinished = null // { id, summary } when completion settlement modal is open
let navTarget = null // { x, z, name } active route guidance destination (ZERO teleport!)
let lockToastCd = 0, bumpCd = 0
let bounces = 0, carGoal = 0, carLapStart = 0, carTurbo = 0, burnerBoost = 0
let raceCountdown = 0, raceLastStage = 0, raceRank = 1, raceFinishedCount = 0
let raceActiveActors = [] // 3 friends mapped to aiKarts during kart Grand Prix
let gliding = false, airFlip = 0, lastStepIdx = -1
let coasterFpv = true, shakeTimer = 0, coasterSpeedNow = 0, coasterLiftNow = false, coasterBoostActive = false
let raftNearNow = 0, raftRapidsNow = 0
let parkInteract = null
let bestLap = 0
try { bestLap = Number(localStorage.getItem('mengmeng.park.bestLap.v2')) || 0 } catch {}
let jumpRequested = false

const pTouches = new Map()
let pPinch = null, camId = null, camMoved = 0
let padId = null
function clearInput() {
  for (const id of pTouches.keys()) {
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
  }
  pTouches.clear()
  pPinch = camId = null
  if (padId !== null && ui('pad').hasPointerCapture(padId)) ui('pad').releasePointerCapture(padId)
  padId = null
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
  if (ride?.id === 15) beach.yacht.stopRide()
  if (ride?.id === 16) beach.parasail.stopRide()
  if (ride?.id === 'buggy') buggy.dismount()
  ride = nearest = beachSit = rideFinished = null
  raceActiveActors = []
  raceCountdown = raceLastStage = raceFinishedCount = 0
  vy = bounces = rolling = carGoal = jumps = carLapStart = carTurbo = burnerBoost = airFlip = 0
  gliding = false; lastStepIdx = -1; shakeTimer = 0
  yaw = 0; pitch = 0.28; zoom = 11.4
  coasterCamYaw = 0; parasailCamYaw = 0
  camera.up.set(0, 1, 0)
  camera.fov = 50
  camera.updateProjectionMatrix()
  ui('speedLines').hidden = true
  ui('viewToggle').hidden = true
  ui('rideProgress').hidden = true
  ui('raceHud').hidden = true
  ui('balloonChoice').hidden = true
  classic.balloon.position.y = 0.28
  if (classic.balloonFlame) classic.balloonFlame.visible = false
  classic.lotusLamps.forEach(ll => { ll.node.visible = false; ll.collected = false })
  classic.resetKartGrid()
  if (toSpawn) {
    pos.set(SPAWN_POS.x, SPAWN_POS.y, SPAWN_POS.z)
    gatherPartyNear(SPAWN_POS.x, SPAWN_POS.y, SPAWN_POS.z)
  }
  bear.root.rotation.set(0, 0, 0)
  bear.pivot.rotation.set(0, 0, 0)
  bear.root.scale.setScalar(1)
  parkInteract?.reset()
  wonAt = -10
  for (const bit of streamers) bit.visible = false
  clearInput()
  if (dialog.open) dialog.close()
  shadowFollower.update(pos, 0.016, true)
}

// Internal QA/debug positioning helper (NEVER exposed to player UI!)
function debugTeleport(x, z, targetYaw = 0) {
  if (ride) leave(true)
  beachSit = null
  wonAt = -10
  for (const bit of streamers) bit.visible = false
  const y = floor(x, z)
  pos.set(x, y, z)
  yaw = targetYaw
  pitch = 0.26
  vy = 0; jumps = 0; gliding = false
  parkInteract?.setParachute(false)
  gatherPartyNear(x, y, z)
  if (dialog.open) dialog.close()
  shadowFollower.update(pos, 0.016, true)
}

reset(true)

function returnToDoor() {
  const { x, y, z, yaw: angle } = AQUARIUM_RETURN_SPAWN
  pos.set(x, y, z)
  yaw = angle
  pitch = 0.24
  const count = friends.filter(f => f.following).length
  const halfWidth = 1 + Math.ceil(count / 2) * 1.2
  zoom = clamp(halfWidth / (0.46 * camera.aspect), 11.4, 24)
  bear.root.rotation.set(0, -Math.PI / 2, 0)
  let i = 0
  for (const { following, actor } of friends) {
    if (!following) continue
    const side = i % 2 ? 1 : -1
    const row = Math.floor(i++ / 2)
    actor.root.position.set(x + row * 0.65, y, z + side * (1.3 + row * 1.2))
    actor.root.rotation.set(0, -Math.PI / 2, 0)
  }
  shadowFollower.update(pos, 0.016, true)
  say('🐋 欢迎回到游乐场！', 2.5)
}

function enterAquarium() {
  if (indoor || switching || panorama || ride || dialog.open || isCinemaOverlayOpen()) return
  aqSound.unlock()
  parkSound.auroraChime()
  parkSound.bubble()
  switchAquarium(true)
}

function switchAquarium(entering) {
  if (switching || entering === !!indoor) return
  switching = true
  clearInput()
  document.activeElement?.blur()
  ui('fadeMask').classList.add('show')
  setTimeout(() => {
    const members = friends.filter(f => f.following).map(f => f.actor)
    travelLiving.clear()
    beachSit = null
    gliding = false
    parkInteract.setParachute(false)
    jumps = rolling = vy = airFlip = bounces = 0
    bear.root.scale.setScalar(1)
    bear.pivot.rotation.set(0, 0, 0)
    renderer.shadowMap.enabled = !entering
    renderer.toneMappingExposure = entering ? 0.96 : 0.92
    document.body.classList.toggle('indoor', entering)
    parkBgm.setTrack(entering ? 'ocean' : 'park')
    parkBgm.setMood('default')
    parkSound.setPaused(entering)
    aqSound.setPaused(!entering)
    if (entering) {
      indoorScene ??= createAquarium({
        renderer, environment: scene.environment, bear, found, travelLiving, direction, aqSound,
        onExit: () => switchAquarium(false), onStamp: updateScore
      })
      indoor = indoorScene
      indoor.enter(members)
      window.__AQUARIUM_DEBUG__ = indoor.debug
      ui('funBtn').textContent = 'F · 🌌 极光秀'
      ui('roll').hidden = false
    } else {
      indoor = null
      delete window.__AQUARIUM_DEBUG__
      scene.add(bear.root)
      for (const actor of members) world.add(actor.root)
      returnToDoor()
      updatePrompt()
    }
    switching = false
    ui('fadeMask').classList.remove('show')
  }, 360)
}

ui('backPark').onclick = () => switchAquarium(false)
ui('auroraBtn').onclick = triggerFun

// ===== 7. Time-of-Day Toggle, Minimap & Full Atlas Route Guide (ZERO Player Teleport!) =====
const parkChart = createParkChart({
  trainCurve: classic.trainCurve,
  coasterCurve: coaster.trackCurve,
  riverCurve: rafting.riverCurve,
  stationMeta: classic.stationMeta,
  yachtCurve: beach.yacht.cruiseCurve,
  parasailCurve: beach.parasail.flightCurve
})

function cycleTimeMode() {
  const next = parkWorld.setTimeMode(parkWorld.getModeIndex() + 1)
  ui('timeBtn').textContent = `${next.icon} ${next.label}`
  sound(620 + parkWorld.getModeIndex() * 110)
  say(next.id === 'night'
    ? '🌙 已切换至星夜嘉年华！抬头看繁星明月银河，糖果城堡即将绽放盛大烟花秀 ✨'
    : `已切换至「${next.icon} ${next.label}嘉年华」氛围 ✨`, 3.4)
}
ui('timeBtn').onclick = () => { unlockAudio(); cycleTimeMode() }

function nearestTransportTip(x, z) {
  let bestSt = null, bestStD = Infinity
  for (const st of classic.stationMeta) {
    const d = hypot(x - st.x, z - st.z)
    if (d < bestStD) { bestStD = d; bestSt = st }
  }
  let bestBg = null, bestBgD = Infinity
  for (const bs of BUGGY_STATIONS) {
    const d = hypot(x - bs.x, z - bs.z)
    if (d < bestBgD) { bestBgD = d; bestBg = bs }
  }
  const stPart = bestSt ? `最近火车站「${bestSt.short}」` : ''
  const bgPart = bestBg ? `站旁可租电动代步车（${bestBg.nearStation}）` : ''
  return [stPart, bgPart].filter(Boolean).join('，')
}

function setNavTarget(x, z, name) {
  navTarget = { x, z, name }
  sound(660)
  const d = Math.ceil(distance(x, z))
  const tip = nearestTransportTip(x, z)
  say(`🧭 已设为导航目标「${name}」（约 ${d}m）· ${tip}`, 4.2)
  if (dialog.open) dialog.close()
}

function showPhoto() {
  clearInput()
  ui('parkMap').hidden = true
  ui('rideResult').hidden = true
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

function openRideResult(rideId, { stats = [], cheer = '', newStamp = false } = {}) {
  clearInput()
  rideFinished = { id: rideId }
  const attr = ATTRACTION_BY_ID.get(rideId)
  ui('parkMap').hidden = true
  ui('souvenir').hidden = true
  ui('rideResult').hidden = false
  ui('resultBadge').textContent = attr?.icon || '✨'
  ui('resultTitle').textContent = `${attr?.name || '游乐设施'} · 本轮体验完成！`
  const statsBox = ui('resultStats')
  statsBox.replaceChildren()
  for (const label of stats) {
    const pill = document.createElement('span')
    pill.className = 'result-pill'
    pill.textContent = label
    statsBox.append(pill)
  }
  if (newStamp) {
    const badge = document.createElement('span')
    badge.className = 'result-pill stamp'
    badge.textContent = `🏅 解锁「${attr?.short || '新'}」印章`
    statsBox.append(badge)
  }
  ui('resultCheer').textContent = cheer || attr?.cheer || '这一轮玩得太开心啦！还要再来一轮吗？✨'
  wonAt = time
  wonOrigin.copy(pos)
  parkSound.rideFanfare()
  const speaker = friends.find(f => f.following)?.actor ?? bear
  travelLiving.cheer(speaker, cheer || '哇这一轮超好玩！再来一次吧 ✨', { mood: 'happy', voice: 'cheer', fx: '✨', duration: 3.4 })
  parkSound.setPaused(false)
  if (!dialog.open) dialog.showModal()
}

ui('resultReplay').onclick = () => {
  const replayId = rideFinished?.id
  rideFinished = null
  if (dialog.open) dialog.close()
  if (replayId !== undefined && replayId !== null) {
    leave(true)
    startAttractionRide(replayId)
  }
}

ui('resultLeave').onclick = () => {
  rideFinished = null
  if (dialog.open) dialog.close()
  leave(true)
}

dialog.addEventListener('close', () => {
  parkSound.setPaused(false)
  if (ride?.pair && ride.captured) {
    endSunset()
    ride.pair = false
    say('合照已珍藏！摩天轮正平稳载你转回地面站台 ✨', 3.2)
  }
  if (rideFinished) {
    // Closing result modal via Escape counts as leaving cleanly
    rideFinished = null
    leave(true)
  }
})

function openGuide() {
  if (switching || panorama || indoor) return
  clearInput()
  parkSound.setPaused(true)
  ui('parkMap').hidden = false
  ui('souvenir').hidden = true
  ui('rideResult').hidden = true
  if (found.size > 0 && !ui('parkHeroArt')) {
    const card = createStoryCard({ img: MEDIA.worlds.park.img, caption: MEDIA.worlds.park.caption, video: 'wheel' })
    card.id = 'parkHeroArt'
    ui('tip').before(card)
  }
  const missing = friends.filter(f => f.id >= 0 && !found.has(f.id))
  ui('tip').textContent = missing.length
    ? missing.map(f => f.invited ? `和${f.name}去${f.place}收爪印` : `去${f.place}找${f.name}`).join('，') + '。点击任意项目或地图位置开启路线导航！'
    : '伙伴都到齐啦！点击下方项目、站台或地图任意处开启罗盘路线导航，可搭小火车或租站旁电动观光车畅游 ✨'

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
    btn.onmouseenter = () => {
      ui('tip').textContent = `${attr.icon} ${attr.name}：${attr.hint}（${nearestTransportTip(attr.boardX, attr.boardZ)}）`
    }
    btn.onclick = () => setNavTarget(attr.boardX, attr.boardZ, attr.name)
    grid.append(btn)
  }

  const stBtns = ui('stationBtns')
  stBtns.replaceChildren()
  classic.stationMeta.forEach(st => {
    const b = document.createElement('button')
    b.textContent = `🚂 ${st.short}`
    b.onclick = () => setNavTarget(st.x, st.z, st.name)
    stBtns.append(b)
  })
  BUGGY_STATIONS.forEach(bs => {
    const b = document.createElement('button')
    b.textContent = `🛺 ${bs.nearStation}租车`
    b.onclick = () => setNavTarget(bs.x, bs.z, bs.name)
    stBtns.append(b)
  })

  parkChart.draw(ui('atlasMap'), {
    big: true, pos, yaw, found,
    trainPos: classic.train[0].position,
    buggyPos: buggy.getBuggyPos(),
    navTarget,
    friends
  })
  dialog.showModal()
}

// Click directly on the Full Atlas Canvas to set a Navigation Target (NEVER teleports!)
ui('atlasMap').addEventListener('click', e => {
  const rect = e.target.getBoundingClientRect()
  const span = parkChart.viewSpanBig || 288
  const offZ = parkChart.bigOffsetZ || -14
  const wx = ((e.clientX - rect.left) / rect.width - 0.5) * span
  const wz = ((e.clientY - rect.top) / rect.height - 0.5) * span - offZ
  for (const attr of ATTRACTIONS) {
    if (hypot(wx - attr.x, wz - attr.z) < 14) {
      return setNavTarget(attr.boardX, attr.boardZ, attr.name)
    }
  }
  for (const bs of BUGGY_STATIONS) {
    if (hypot(wx - bs.x, wz - bs.z) < 9) {
      return setNavTarget(bs.x, bs.z, bs.name)
    }
  }
  setNavTarget(wx, wz, '选定目的地')
})

ui('book').onclick = ui('map').onclick = ui('miniMapBtn').onclick = () => { unlockAudio(); openGuide() }
ui('close').onclick = () => dialog.close()
ui('clearNav').onclick = () => {
  navTarget = null
  say('已清除当前路线导航 🧭', 2.0)
  dialog.close()
}

// ===== 8. Context Prompts, Ride Boarding, Locked Round Logic & Leaving =====
function updatePrompt() {
  nearest = null
  nearestToy = null
  nearestStation = null
  nearestBuggyEntry = null

  function offer(id, d, r, node = null) {
    if (d <= r && pos.y < 3.6 && (!nearest || d < nearest.d)) nearest = { id, d, node }
  }

  if (!ride && !beachSit) {
    offer(0, distance(-24, -6.2), 4.6)
    offer(1, distance(24, -10), 6.8)
    offer(3, distance(classic.car.position.x, classic.car.position.z), 3.6)
    offer(4, distance(-22, 16), 4.6)
    offer(6, distance(-31, 4), 4.2)
    offer(8, distance(0, -36.5), 4.8)
    offer(12, distance(-45.5, -14), 5.6)
    offer(13, distance(28.2, -35.8), 6.2)
    offer(14, distance(AQUARIUM_PORTAL.x, AQUARIUM_PORTAL.z), AQUARIUM_PORTAL.r)
    offer(15, distance(beach.yacht.boardPos.x, beach.yacht.boardPos.z), beach.yacht.boardR)
    offer(16, distance(beach.parasail.boardPos.x, beach.parasail.boardPos.z), beach.parasail.boardR)

    // Shuttle train wagons OR any of the 5 stations!
    for (const wagon of sharedSeats[2]) offer(2, distance(wagon.position.x, wagon.position.z), 3.8, wagon)
    const nearSt = classic.nearestStation(pos, 5.2)
    if (nearSt && !nearest) {
      nearestStation = nearSt
      nearest = { id: 2, d: 1.5, node: sharedSeats[2][0], station: nearSt }
    }
    if (!nearest) {
      nearestBuggyEntry = buggy.findNearestEntry(pos, 4.6)
    }
    if (!nearest && !nearestBuggyEntry) {
      nearestToy = parkInteract?.nearestSpot(pos) ?? null
    }
  }

  const isLocked = ride && LOCKED_RIDES.has(ride.id)
  const isBalloonHover = ride?.id === 6 && ride.balloonPhase === 'hovering'
  ui('balloonChoice').hidden = !isBalloonHover

  const action = ui('action')
  const showAction = beachSit || (!isLocked && (ride || nearest || nearestBuggyEntry || nearestToy))
  action.hidden = !showAction
  let title = ''
  if (beachSit) {
    title = '起身继续漫步 🏖️'
  } else if (ride) {
    if (ride.id === 'buggy') title = '停放电动观光车并下车 🛺'
    else {
      const attr = ATTRACTION_BY_ID.get(ride.id)
      title = '下车离开' + (attr?.short || parkStampName(ride.id))
    }
  } else if (nearest) {
    if (nearest.id === 14) title = '进入蔚蓝奇幻海洋馆 🐋'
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
  } else if (nearestBuggyEntry) {
    title = nearestBuggyEntry.prompt
  } else if (nearestToy) {
    title = nearestToy.prompt
  }
  const wantAction = 'E · ' + title
  if (action.textContent !== wantAction) action.textContent = wantAction

  // Locked Ride Progress HUD bar
  const progEl = ui('rideProgress')
  if (isLocked && !rideFinished) {
    progEl.hidden = false
    const attr = ATTRACTION_BY_ID.get(ride.id)
    const pct = Math.round(clamp(ride.progress ?? 0, 0, 1) * 100)
    const label = ride.id === 6
      ? (ride.balloonPhase === 'ascending' ? `🎈 正在升向 28m 云端 · ${pct}%`
        : ride.balloonPhase === 'descending' ? `🛬 热气球平稳降落中 · ${pct}%`
          : '🎈 已抵达 28m 云端！下方选择缓慢降落或跳伞滑翔')
      : `${attr?.icon || '✨'} ${attr?.short || '设施'}本轮体验中 · ${pct}%`
    if (ui('rideProgText').textContent !== label) ui('rideProgText').textContent = label
    ui('rideProgFill').style.width = `${pct}%`
  } else {
    progEl.hidden = true
  }

  // Kart Grand Prix Race HUD
  const raceHud = ui('raceHud')
  if (ride?.id === 3 && !rideFinished) {
    raceHud.hidden = false
    if (raceCountdown > 0) {
      const sec = Math.ceil(raceCountdown / 0.6)
      ui('raceBanner').textContent = sec >= 3 ? '🔴 3' : sec === 2 ? '🟡 2' : '🟡 1'
      ui('raceStats').textContent = '🏎️ 伙伴车队就位 · 准备发车！'
    } else {
      ui('raceBanner').textContent = (time - carLapStart) < 0.85 ? '🟢 GO!!' : ''
      const elapsed = max(0, time - carLapStart).toFixed(1)
      ui('raceStats').textContent = `🏁 第 ${raceRank}/4 名 · 星标 ${carGoal}/${stars.length} · ${elapsed}s`
    }
  } else {
    raceHud.hidden = true
  }

  // Shuttle Train Station HUD bar
  const trainHud = ui('trainHud')
  const showTrainHud = !isLocked && (ride?.id === 2 || !!nearestStation)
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
  const funLabel = ride?.id === 12 ? 'F · ⚡ 举手星焰加速'
    : ride?.id === 13 ? 'F · 💦 全员泼水狂欢'
      : ride?.id === 15 ? 'F · 🚤 汽笛冲浪加速'
        : ride?.id === 16 ? 'F · 🌈 高空彩虹拉烟'
          : ride?.id === 'buggy' ? 'F · 🛺 叮叮铃彩灯'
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
  if (prevId === 0) pos.set(-20.2, floor(-20.2, -3.5), -3.5)
  if (prevId === 1) pos.set(18.0, floor(18.0, -4.5), -4.5)
  if (prevId === 3) {
    classic.resetKartGrid()
    raceActiveActors = []
    pos.set(-4.5, floor(-4.5, 34.0), 34.0)
  }
  if (prevId === 4) {
    const exitPt = classic.slideWorldAt(1)
    pos.set(exitPt.x, floor(exitPt.x, exitPt.z), exitPt.z)
  }
  if (prevId === 8) {
    classic.setBoatManual(false)
    classic.lotusLamps.forEach(ll => { ll.node.visible = false; ll.collected = false })
    pos.set(0, 0.45, -35.8)
  }
  if (prevId === 2) {
    const safe = classic.safeExitPos(pos)
    pos.copy(safe)
  }
  if (prevId === 'buggy') {
    const { exitPos } = buggy.dismount()
    pos.copy(exitPos)
    pos.y = floor(pos.x, pos.z)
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
  if (prevId === 15) {
    beach.yacht.stopRide()
    pos.copy(beach.yacht.exitPos)
  }
  if (prevId === 16) {
    beach.parasail.stopRide()
    pos.copy(beach.parasail.exitPos)
  }
  if (prevId === 6) {
    if (pos.y >= 16) earn(6)
    if (pos.y >= 6.5 && !silent) {
      gliding = true
      parkInteract?.setParachute(true)
      say('🪂 撑开彩色降落伞！用方向键滑翔俯瞰并空降任意新区~', 3.4)
    } else {
      pos.set(-26.8, floor(-26.8, 5.2), 5.2)
    }
  }
  bear.root.rotation.set(0, bear.root.rotation.y, 0)
  carTurbo = 0; burnerBoost = 0
  ride = null
  ui('balloonChoice').hidden = true
  ui('rideProgress').hidden = true
  ui('raceHud').hidden = true
  if (gliding) {
    vy = 2.2
    jumps = 1
  } else {
    vy = 0; jumps = 0
    gatherPartyNear(pos.x, pos.y, pos.z)
  }
  jumpRequested = false
}

// Helper to select 3 AI plushie racers for Kart Grand Prix
function assignKartRaceActors() {
  const followingPals = friends.filter(f => f.following)
  const restPals = friends.filter(f => !f.following)
  const pool = [...followingPals, ...restPals]
  raceActiveActors = classic.aiKarts.map((k, idx) => {
    const f = pool[idx % pool.length]
    k.name = f ? f.name : `车手${idx + 1}`
    return f || null
  })
}

function startAttractionRide(id, optNode = null, optStation = null) {
  beachSit = null
  let node = optNode
  if (id === 0) node = classic.cabins.reduce((a, b) => a.getWorldPosition(point).y < b.getWorldPosition(point).y ? a : b)
  if (id === 1) node = classic.ponies.reduce((a, b) => a.getWorldPosition(point).distanceTo(pos) < b.getWorldPosition(point.clone()).distanceTo(pos) ? a : b)
  if (id === 2 && optStation) {
    const ready = classic.summonToStation(optStation.idx)
    node = sharedSeats[2][0]
    if (!ready) say(`🚂 已召车！穿梭小火车正快马加鞭驶入「${optStation.name}」并接上大家~`, 2.8)
  }
  if (id === 3) {
    classic.resetKartGrid()
    assignKartRaceActors()
    carGoal = 0
    raceCountdown = 1.8
    raceLastStage = 0
    raceRank = 1
    raceFinishedCount = 0
    carLapStart = time + 1.8
    say('🏎️ 大奖赛发车！3 位伙伴驾驶专属赛车同场竞速，准备倒计时 🏁', 3.4)
  }
  if (id === 6) {
    classic.balloon.position.y = 0.28
  }
  if (id === 8) {
    classic.setBoatManual(true)
    classic.boat.position.set(0, 0.24, 5.2)
    classic.boat.rotation.y = Math.PI
    classic.lotusLamps.forEach(ll => { ll.collected = false; ll.node.visible = true })
    say('🦆 用 WASD 自由划动大黄鸭船，收集湖面 5 朵发光荷花灯（或畅游 18 秒）完成本轮！', 4.0)
  }
  if (id === 12) {
    coasterCamYaw = 0
    coaster.startRide()
    node = sharedSeats[12][0]
    say('🎢 星际云霄过山车发车！按 V 切换第一/三人称，按 F 举手星焰加速 ⚡', 4.0)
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
  if (id === 15) {
    beach.yacht.startRide()
    node = sharedSeats[15][0]
    parkSound.yachtHorn()
    say('🚤 蓝湾水上游艇起航！左右控制穿梭 6 个金色星环浮标，按 F 拉响汽笛冲浪 🌊', 4.0)
  }
  if (id === 16) {
    parasailCamYaw = 0
    beach.parasail.startRide()
    node = sharedSeats[16][0]
    say('🪂 水上滑翔伞牵引起飞！即将升至 32 米海景高空俯瞰全园，按 F 放彩虹拉烟 🌈', 4.0)
  }

  const seats = sharedSeats[id]
  ride = {
    id,
    node,
    start: time,
    seats,
    first: seats ? max(0, seats.indexOf(node)) : 0,
    progress: 0,
    wheelStartAngle: id === 0 ? classic.getWheelSpinAngle() : 0,
    balloonPhase: id === 6 ? 'ascending' : '',
    lotusCollected: 0,
    earnedNow: false
  }
  gliding = false
  parkInteract?.setParachute(false)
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
  if (id === 6) say('🎈 升向 28 米云端！抵达顶层后可自由选择「缓慢降落回地面」或「跳伞滑翔」✨', 4.0)
}

function mountBuggyFrom(entry) {
  beachSit = null
  const res = buggy.mount(entry, pos)
  ride = {
    id: 'buggy',
    node: res.seatAnchors[0],
    start: time,
    seats: res.seatAnchors,
    first: 0,
    progress: 0
  }
  parkSound.buggyBell()
  say('🛺 电动观光代步车启动！全员上车自由漫游全园，按 F 响叮叮铃，随时按 E 停放下车 ✨', 3.8)
  const pal = friends.find(f => f.following)?.actor ?? bear
  travelLiving.cheer(pal, '耶！坐电动观光车兜风去沙滩和过山车咯 🛺✨', { mood: 'happy', voice: 'happy', fx: '✨', duration: 3.0 })
}

function triggerBalloonDescend() {
  if (ride?.id !== 6 || ride.balloonPhase !== 'hovering') return
  ride.balloonPhase = 'descending'
  ride.descentStartY = classic.balloon.position.y
  parkSound.balloonVent()
  say('🛬 打开排气阀，热气球正载着大家平稳缓慢降落回地面停机坪…', 3.4)
}

function triggerBalloonParachute() {
  if (ride?.id !== 6 || ride.balloonPhase !== 'hovering') return
  leave(false)
}

ui('balloonLandBtn').onclick = () => { unlockAudio(); triggerBalloonDescend() }
ui('balloonJumpBtn').onclick = () => { unlockAudio(); triggerBalloonParachute() }

function interact() {
  if (switching || panorama || dialog.open) return
  if (indoor) return indoor.interact()
  if (beachSit) {
    beachSit = null
    say('起身继续逛黄金沙滩啦 🏖️', 1.8)
    return
  }
  if (ride) {
    if (ride.id === 6 && ride.balloonPhase === 'hovering') {
      return triggerBalloonDescend()
    }
    if (LOCKED_RIDES.has(ride.id)) {
      if (time > lockToastCd) {
        lockToastCd = time + 2.0
        say('✨ 正在体验中，本轮结束后即可选择「离开设施」或「再来一轮」哦！', 2.4)
      }
      return
    }
    return leave(false)
  }
  if (!nearest && nearestBuggyEntry) {
    return mountBuggyFrom(nearestBuggyEntry)
  }
  if (!nearest && nearestToy && parkInteract?.triggerSpot(nearestToy, time)) return
  if (!nearest) return

  const { id } = nearest
  if (id === 14) {
    return enterAquarium()
  }
  startAttractionRide(id, nearest.node, nearest.station)
}

function triggerFun() {
  if (switching || panorama) return
  if (indoor) return indoor.runAuroraShow()
  const res = parkInteract?.triggerRideFun(ride, false)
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
  if (switching || panorama || dialog.open || isCinemaOverlayOpen() || e.repeat) return
  if (e.code === 'Space') e.preventDefault()
  unlockAudio()
  keys.add(e.code)
  if (e.code === 'KeyE') interact()
  if (e.code === 'KeyF') triggerFun()
  if (indoor) {
    if (e.code === 'Space') indoor.jump()
    if (e.key === 'Shift') indoor.roll()
    return
  }
  if (e.code === 'KeyM') openGuide()
  if (e.code === 'KeyT') cycleTimeMode()
  if (e.code === 'KeyV') toggleCoasterView()
  if (e.code === 'Space') {
    if (ride?.id === 6 && ride.balloonPhase === 'hovering') {
      triggerBalloonParachute()
    } else if (ride && LOCKED_RIDES.has(ride.id)) {
      if (time > lockToastCd) {
        lockToastCd = time + 2.0
        say('✨ 正在体验中，本轮结束后即可选择离开或再来一轮！', 2.2)
      }
    } else {
      jumpRequested = true
    }
  }
  if (e.key === 'Shift' && !ride && !beachSit) rolling = 0.58
})
addEventListener('keyup', e => keys.delete(e.code))
addEventListener('blur', clearInput)
ui('jump').onpointerdown = () => {
  if (switching || panorama) return
  unlockAudio()
  if (indoor) return indoor.jump()
  if (ride?.id === 6 && ride.balloonPhase === 'hovering') triggerBalloonParachute()
  else if (!ride || !LOCKED_RIDES.has(ride.id)) jumpRequested = true
}
ui('roll').onpointerdown = () => {
  if (switching || panorama) return
  unlockAudio()
  if (indoor) indoor.roll()
  else if (!ride && !beachSit) rolling = 0.58
}

const pad = ui('pad')
pad.onpointerdown = e => {
  if (switching || panorama || padId !== null) return
  unlockAudio()
  padId = e.pointerId
  pad.setPointerCapture(padId)
  pad.onpointermove(e)
}
pad.onpointermove = e => {
  if (padId !== e.pointerId || !pad.hasPointerCapture(e.pointerId)) return
  const rect = pad.getBoundingClientRect()
  const r = max(22, rect.width * 0.28)
  stick.set(e.clientX - rect.left - rect.width / 2, e.clientY - rect.top - rect.height / 2).divideScalar(r).clampLength(0, 1)
  pad.firstChild.style.transform = `translate(${stick.x * r}px,${stick.y * r}px)`
}
pad.onlostpointercapture = e => {
  if (e.pointerId !== padId) return
  padId = null
  stick.set(0, 0)
  pad.firstChild.style.transform = ''
}

canvas.onpointerdown = e => {
  if (switching || panorama) return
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
    if (pPinch) zoomBy((pPinch - d) * 0.04)
    pPinch = d
    return
  }
  if (e.pointerId === camId) camMoved += hypot(dx, dy)
  if (indoor) return indoor.drag(dx, dy)
  if (ride?.id === 12) {
    coasterCamYaw = clamp(coasterCamYaw - dx * 0.006, -1.25, 1.25)
  } else if (ride?.id === 16) {
    parasailCamYaw = clamp(parasailCamYaw - dx * 0.006, -1.4, 1.4)
  } else {
    yaw -= dx * 0.006
    pitch = clamp(pitch + dy * 0.005, -0.88, 1.32)
  }
}
canvas.onpointerup = e => {
  pTouches.delete(e.pointerId)
  if (pTouches.size < 2) pPinch = null
  if (e.pointerId === camId) {
    if (camMoved < 9 && !ride) {
      if (indoor) indoor.handleTapClick(e.clientX, e.clientY)
      else parkInteract?.petAt(e.clientX, e.clientY, camera, time)
    }
    camId = null
  }
}
canvas.onpointercancel = canvas.onlostpointercapture = e => {
  pTouches.delete(e.pointerId)
  if (pTouches.size < 2) pPinch = null
  if (e.pointerId === camId) camId = null
}
function zoomBy(delta) {
  if (switching || panorama) return
  if (indoor) indoor.zoomBy(delta)
  else zoom = clamp(zoom + delta, 4.5, 28)
}
canvas.onwheel = e => zoomBy(e.deltaY * 0.008)

// ===== 9. Floor Height & Lightweight Collision Functions =====
function floor(x, z) {
  let h = 0.08
  // Trampoline bounce deck
  if (hypot(x - 22, z - 16) < 3.2) h = 0.72
  // Carousel stepped deck
  if (hypot(x - 24, z + 10) < 5.65) h = 0.56
  // Golden Beach sand slope & wooden marina/parasail piers!
  const beachH = beach.getFloorHeight(x, z)
  if (beachH !== null && beachH !== undefined) {
    // Below shoreline slope uses beachH smoothly; piers & boardwalk raise cleanly above lawn
    const r = hypot(x, z)
    h = r > 101.5 ? beachH : max(h, beachH)
  }
  for (const p of allPlatforms) {
    if (p.rotY) {
      const dx = x - p.x, dz = z - p.z
      const c = cos(-p.rotY), s = sin(-p.rotY)
      const lx = dx * c - dz * s
      const lz = dx * s + dz * c
      if (abs(lx) < p.w / 2 + 0.16 && abs(lz) < p.d / 2 + 0.16) h = max(h, p.h)
    } else if (abs(x - p.x) < p.w / 2 + 0.14 && abs(z - p.z) < p.d / 2 + 0.14) {
      h = max(h, p.h)
    }
  }
  return h
}

function direction(angle = yaw) {
  const pressed = (a, b) => Number(keys.has(a) || keys.has(b))
  const dir = new T.Vector2(
    stick.x + pressed('KeyD', 'ArrowRight') - pressed('KeyA', 'ArrowLeft'),
    stick.y + pressed('KeyS', 'ArrowDown') - pressed('KeyW', 'ArrowUp')
  )
  return dir.clampLength(0, 1).rotateAround(new T.Vector2(), -angle)
}

function blockedWalk(x, z, y) {
  // Central Fountain basin
  if (y < 1.2 && hypot(x, z) < 4.25) return true
  // Carousel central pillar
  if (y < 6.5 && hypot(x - 24, z + 10) < 1.3) return true
  // Slide central tower
  if (y < 7.0 && hypot(x + 22, z - 16) < 2.1) return true
  // Castle flanking solid walls (central archway x in [-2.3, 2.3] stays open!)
  if (y < 5.4 && abs(z + 26) < 3.1 && abs(x) > 2.3 && abs(x) < 8.6) return true
  // Lotus Duck Lake interior (keep south pier clear!)
  if (y < 0.7 && hypot(x, z + 47) < 10.1 && !(z > -39.5 && abs(x) < 2.2)) return true
  // Exterior Oceanarium Crystal Dome (stop cleanly at portal doorstep x=45.6!)
  if (y < 16 && hypot(x - AQUARIUM_PORTAL.domeCenterX, z - AQUARIUM_PORTAL.domeCenterZ) < AQUARIUM_PORTAL.domeOuterR + 0.3) {
    return true
  }
  // Relocated Dolphin Courtyard Fountain at (43.0, 4.5)
  if (y < 1.4 && hypot(x - AQUARIUM_PORTAL.fountainX, z - AQUARIUM_PORTAL.fountainZ) < AQUARIUM_PORTAL.fountainR) return true
  // Rafting canyon core mountain & river (keep boarding dock at (28.2, -35.8) open!)
  if (y < 4.5 && x > 32.5 && z < -37.5 && hypot(x - 58, z + 62) < 31) return true
  // Gourmet stalls, vending machines, beach props, fireworks console, buggy station posts
  if (y < 3.0) {
    const circleLists = [parkInteract?.solidCircles, beach.solidCircles, fireworks.solidCircles, buggy.solidCircles]
    for (const list of circleLists) {
      if (!list) continue
      for (const [sx, sz, sr] of list) {
        if (hypot(x - sx, z - sz) < sr) return true
      }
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

// Electric Buggy collision check (prevents entering ocean, kart track, lakes, buildings)
function blockedBuggy(x, z) {
  const r = hypot(x, z)
  if (r > 101.5) return true
  // Keep buggy safely outside Go-Kart fenced speedway
  const kx = (x - KART_TRACK.cx) / (KART_TRACK.rx + KART_TRACK.halfWidth + 2.4)
  const kz = (z - KART_TRACK.cz) / (KART_TRACK.rz + KART_TRACK.halfWidth + 2.4)
  if (kx * kx + kz * kz < 1.0) return true
  if (floor(x, z) > 0.65) return true
  return blockedWalk(x, z, 0.25)
}

// ===== 10. Kart Racing, Boarding, Riding, Walking & Physics Step =====
function driveKart(dir, dt) {
  const car = classic.car
  carTurbo = max(0, carTurbo - dt)
  bumpCd = max(0, bumpCd - dt)

  // Handle 1.8s Start Countdown (3 · 2 · 1 · GO!)
  if (raceCountdown > 0) {
    raceCountdown = max(0, raceCountdown - dt)
    const stage = raceCountdown > 1.2 ? 1 : raceCountdown > 0.6 ? 2 : raceCountdown > 0 ? 2 : 3
    if (stage !== raceLastStage) {
      raceLastStage = stage
      classic.setStartLight(stage)
      parkSound.raceBeep(stage === 3)
    }
    if (raceCountdown <= 0) {
      carLapStart = time
      classic.setStartLight(3)
      // #raceBanner already shows prominent "🟢 GO!!", so clear notice to prevent redundant top HUD clutter
      ui('notice').textContent = ''
      messageUntil = 0
    }
    pos.copy(car.position)
    pos.y = 1.06
    bear.root.rotation.y = car.rotation.y
    ride.progress = 0
    return
  }

  // Rainbow track boost strips!
  for (const bp of classic.boostPads) {
    if (hypot(car.position.x - bp.x, car.position.z - bp.z) < 2.8 && carTurbo < 0.8) {
      carTurbo = 1.65
      sound(840)
    }
  }

  if (dir.length() > 0.05) {
    const spd = carTurbo > 0 ? 22.8 : 15.2
    car.position.x += dir.x * spd * dt
    car.position.z += dir.y * spd * dt
    // STRICT concentric ellipse guardrail enforcement — impossible to leave track!
    const hitWall = classic.constrainKartToTrack(car.position)
    if (hitWall && bumpCd <= 0) {
      bumpCd = 0.35
      parkSound.bump()
      parkInteract?.spawnSparks(car.position, [0xffd858, 0xff6b54], 6, { speed: 2.8, up: 2.2, life: 0.4 })
    }
    car.position.y = 0.065
    const targetRot = atan2(dir.x, dir.y)
    const diff = targetRot - car.rotation.y
    car.rotation.y += atan2(sin(diff), cos(diff)) * min(1, dt * 12)
  }

  pos.copy(car.position)
  pos.y = 1.06
  bear.root.rotation.y = car.rotation.y

  // Track continuous lap progress & live rank vs 3 partner AI racers!
  const playerTrackProg = (carGoal + clamp(1 - distance(stars[min(carGoal, stars.length - 1)].position.x, stars[min(carGoal, stars.length - 1)].position.z) / 36, 0, 0.99)) / stars.length
  ride.progress = clamp(playerTrackProg, 0, 1)
  let aheadCount = 0
  for (const k of classic.aiKarts) {
    if (k.finished || k.progress > playerTrackProg) aheadCount++
  }
  raceRank = aheadCount + 1

  const goal = stars[carGoal]
  if (carGoal < stars.length && distance(goal.position.x, goal.position.z) < 3.2) {
    sound(490 + 80 * carGoal)
    carGoal++
    if (carGoal === stars.length) {
      const lap = max(0.1, time - carLapStart)
      const isBest = !bestLap || lap < bestLap
      if (isBest) {
        bestLap = lap
        try { localStorage.setItem('mengmeng.park.bestLap.v2', lap.toFixed(2)) } catch {}
      }
      const isNew = earn(3)
      const medal = raceRank === 1 ? '🥇 冠军' : raceRank === 2 ? '🥈 亚军' : raceRank === 3 ? '🥉 季军' : '🏁 完赛'
      openRideResult(3, {
        newStamp: isNew,
        stats: [
          `${medal}（第 ${raceRank}/4 名）`,
          `⏱️ 单圈 ${lap.toFixed(1)}s`,
          isBest ? '🏆 刷新个人最佳纪录！' : `⭐ 最佳 ${bestLap.toFixed(1)}s`
        ],
        cheer: raceRank === 1
          ? '太强啦！弯道漂移把小伙伴赛车全都甩在身后，夺得大奖赛冠军 🏆🏎️'
          : '好刺激的伙伴车队同场竞速！再来一局冲刺冠军吧 🏎️💨'
      })
    } else {
      say(`🏎️ 赛车星标 ${carGoal} / ${stars.length} · 当前第 ${raceRank} 名`, 1.4)
    }
  }
}

const _seatQuat = new T.Quaternion()
function board(root, offset) {
  const { id, seats, first } = ride
  const together = ride.pair && (root === bear.root || root === partner.actor.root)
  const seat = together ? ride.node : seats[(first + (seatOrder[offset] ?? offset) + seats.length) % seats.length]
  seat.getWorldPosition(root.position)
  if (id === 12 || id === 13 || id === 15 || id === 16 || id === 'buggy') {
    seat.getWorldQuaternion(_seatQuat)
    root.quaternion.copy(_seatQuat)
    const sh = seatHeight[id] ?? 0
    if (sh !== 0) {
      root.position.y += sh
    }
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
  }
}

function rideStep(dt, dir) {
  const { id, start } = ride
  const age = time - start
  if (ride.seats) board(bear.root, 0)

  switch (id) {
    case 0: {
      if (pos.y > 18.4 && !ride.earnedNow) ride.earnedNow = earn(0)
      const rotated = abs(classic.getWheelSpinAngle() - ride.wheelStartAngle)
      ride.progress = clamp(rotated / tau, 0, 1)
      if (rotated >= tau - 0.08 && !ride.pair) {
        openRideResult(0, {
          newStamp: ride.earnedNow,
          stats: ['🎡 完整全景 1 圈', '📏 最高海拔 20.5m'],
          cheer: '从 20 米高空看完整座梦幻游乐场、过山车和黄金海滩，太治愈啦 🎡✨'
        })
        return
      }
      break
    }
    case 1: {
      if (age > 3.6 && !ride.earnedNow) ride.earnedNow = earn(1)
      ride.progress = clamp(age / 15.0, 0, 1)
      if (age >= 15.0) {
        openRideResult(1, {
          newStamp: ride.earnedNow,
          stats: ['🎠 皇家圆舞曲 1 轮', '✨ 15 秒童话旋转'],
          cheer: '彩灯亮晶晶，小马伴着圆舞曲一上一下好梦幻呀 🎠🎶'
        })
        return
      }
      break
    }
    case 2:
      if (age > 4.5) earn(2)
      break
    case 'buggy':
      break
    case 3:
      driveKart(dir, dt)
      break
    case 4: {
      const t = min(1, age / 2.6)
      ride.progress = t
      const pt = classic.slideWorldAt(t * t * 0.4 + t * 0.6)
      pos.set(pt.x, pt.y, pt.z)
      bear.root.rotation.set(0, pt.yaw, 0)
      if (t >= 1) {
        const isNew = earn(4)
        openRideResult(4, {
          newStamp: isNew,
          stats: ['🌈 270° 螺旋彩虹滑道', '⚡ 完美落地'],
          cheer: '咻——转着圈圈滑到底太好玩啦，要不要再去塔顶滑一次呀 🌈✨'
        })
        return
      }
      break
    }
    case 6: {
      burnerBoost = max(0, burnerBoost - dt)
      if (ride.balloonPhase === 'ascending') {
        const climbRate = burnerBoost > 0 ? 7.8 : 4.5
        classic.balloon.position.y = min(28.0, classic.balloon.position.y + climbRate * dt)
        if (classic.balloonFlame) {
          classic.balloonFlame.visible = true
          const sc = burnerBoost > 0 ? 1.55 : 1
          classic.balloonFlame.scale.set(sc, sc * (0.85 + 0.25 * sin(time * 28)), sc)
        }
        ride.progress = clamp((classic.balloon.position.y - 0.28) / (28.0 - 0.28), 0, 1)
        if (classic.balloon.position.y >= 26.5) {
          if (!ride.earnedNow) ride.earnedNow = earn(6)
          ride.balloonPhase = 'hovering'
          say('🎈 已抵达 28 米云端！点击下方按钮选择「E · 缓慢降落回地面」或「空格 · 跳伞滑翔」✨', 4.5)
        }
      } else if (ride.balloonPhase === 'hovering') {
        classic.balloon.position.y = 27.6 + sin(time * 1.4) * 0.35
        if (classic.balloonFlame) classic.balloonFlame.visible = false
        ride.progress = 1
      } else if (ride.balloonPhase === 'descending') {
        if (classic.balloonFlame) classic.balloonFlame.visible = false
        classic.balloon.position.y = max(0.28, classic.balloon.position.y - 4.4 * dt)
        const startY = max(1, ride.descentStartY || 28)
        ride.progress = clamp(1 - (classic.balloon.position.y - 0.28) / (startY - 0.28), 0, 1)
        if (classic.balloon.position.y <= 0.32) {
          classic.balloon.position.y = 0.28
          openRideResult(6, {
            newStamp: ride.earnedNow,
            stats: ['🎈 28m 云端漫步', '🛬 平稳安全降落'],
            cheer: '乘着热气球稳稳升空又平安降落停机坪，风景美得像童话书一样 🎈✨'
          })
          return
        }
      }
      pos.copy(classic.balloon.position)
      pos.y += 1.25
      bear.root.rotation.set(0, yaw, 0)
      break
    }
    case 8: {
      const bp = classic.boat.position
      if (dir.length() > 0.05) {
        const nx = bp.x + dir.x * 5.2 * dt, nz = bp.z + dir.y * 5.2 * dt
        const r = hypot(nx, nz)
        const maxR = classic.lakeR - 1.6
        if (r <= maxR) { bp.x = nx; bp.z = nz }
        else { bp.x = (nx / r) * maxR; bp.z = (nz / r) * maxR }
        const targetRot = atan2(dir.x, dir.y) - Math.PI / 2
        const diff = targetRot - classic.boat.rotation.y
        classic.boat.rotation.y += atan2(sin(diff), cos(diff)) * min(1, dt * 8)
      }
      classic.boat.getWorldPosition(pos)
      pos.y += 0.56
      bear.root.rotation.set(0, classic.boat.rotation.y + Math.PI / 2, 0)
      if (age > 1.5 && !ride.earnedNow) ride.earnedNow = earn(8)
      // Check glowing lotus lamp pickups
      for (const ll of classic.lotusLamps) {
        if (!ll.collected && hypot(pos.x - ll.wx, pos.z - ll.wz) < 2.2) {
          ll.collected = true
          ll.node.visible = false
          ride.lotusCollected++
          sound(580 + ride.lotusCollected * 90)
          parkInteract?.spawnSparks(new T.Vector3(ll.wx, 0.6, ll.wz), [0xff9ec8, 0xffe46b, 0x7ef8ff], 12, { speed: 2.6, up: 3.4 })
          say(`🪷 采到第 ${ride.lotusCollected}/${classic.lotusLamps.length} 朵发光荷花灯！`, 1.8)
        }
      }
      const lampProg = ride.lotusCollected / classic.lotusLamps.length
      ride.progress = clamp(max(age / 18.0, lampProg), 0, 1)
      if (ride.lotusCollected >= classic.lotusLamps.length || age >= 18.0) {
        openRideResult(8, {
          newStamp: ride.earnedNow,
          stats: [`🪷 收集荷花灯 ${ride.lotusCollected}/${classic.lotusLamps.length}`, '🦆 荷花湖环游完成'],
          cheer: '大黄鸭船晃呀晃，荷叶和小鸭子们都围过来陪我们玩啦 🦆✨'
        })
        return
      }
      break
    }
    case 12:
      if ((age > 5.0 || coaster.leadFrame.pos.y > 28) && !ride.earnedNow) ride.earnedNow = earn(12)
      break
    case 13:
      if (age > 5.0 && !ride.earnedNow) ride.earnedNow = earn(13)
      break
    case 15:
      if (age > 4.0 && !ride.earnedNow) ride.earnedNow = earn(15)
      break
    case 16:
      if (age > 4.0 && !ride.earnedNow) ride.earnedNow = earn(16)
      break
  }

  const actionPose = id === 6 ? '' : (id === 12 && coasterSpeedNow > 16) || id === 16 ? 'wave' : 'sit'
  bear.animate(time, dt, false, id === 4, false, actionPose)
  // Free vehicles (train & buggy) still allow jumping off with Space
  if (jumpRequested && ride && !LOCKED_RIDES.has(ride.id)) leave(false)
}

function walk(dt, dir) {
  // Handle relaxing beach seating (Sea-View Swing / Sun Lounger)
  if (beachSit) {
    if (dir.length() > 0.2 || jumpRequested) {
      beachSit = null
    } else {
      beachSit.node.getWorldPosition(pos)
      beachSit.node.getWorldQuaternion(_seatQuat)
      bear.root.quaternion.copy(_seatQuat)
      bear.animate(time, dt, false, false, false, beachSit.spotId === 'beachLounger' ? 'lie' : 'sit')
      return
    }
  }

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
  if (floor(x, pos.z) <= pos.y + 0.16 && !blockedWalk(x, pos.z, pos.y)) pos.x = x
  if (floor(pos.x, z) <= pos.y + 0.16 && !blockedWalk(pos.x, z, pos.y)) pos.z = z

  // Allow walking onto Golden Beach wet shoreline & Yacht / Parasailing piers cleanly!
  const r = hypot(pos.x, pos.z)
  if (r > WALK_RADIUS && !beach.isExtendedWalkable(pos.x, pos.z)) {
    pos.x *= WALK_RADIUS / r
    pos.z *= WALK_RADIUS / r
  }

  const h = floor(pos.x, pos.z)
  if (pos.y <= h) {
    pos.y = h
    jumps = 0
    vy = 0
    if (gliding) {
      gliding = false
      parkInteract?.setParachute(false)
      say('🪂 稳稳空降着陆啦！', 2.2)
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
  if (ride?.id === 15) return '🚤 蓝湾水上游艇'
  if (ride?.id === 16) return '🪂 云海冲浪滑翔伞'
  if (ride?.id === 'buggy') return '🛺 电动观光代步车'
  if (ride?.id === 12 || hypot(pos.x - ZONES.coaster.x, pos.z - ZONES.coaster.z) < 35) return '🎢 星际云霄过山车'
  if (ride?.id === 13 || hypot(pos.x - ZONES.rafting.x, pos.z - ZONES.rafting.z) < 36) return '🌊 翡翠峡谷漂流'
  if (hypot(pos.x - ZONES.aquarium.x, pos.z - ZONES.aquarium.z) < 28) return '🐋 海洋馆水晶广场'
  const ang = atan2(pos.z, pos.x)
  if (hypot(pos.x, pos.z) > 74 && ang >= BEACH_ZONE.thetaMin - 0.1 && ang <= BEACH_ZONE.thetaMax + 0.1) return '🏖️ 黄金日光海滩'
  if (pos.z > 32 && pos.z < 75 && abs(pos.x) < 40) return '🏎️ 南环卡丁车赛道'
  if (pos.z < -34 && abs(pos.x) < 20) return '🦆 莲花小黄鸭湖'
  if (hypot(pos.x, pos.z) < 18) return '✨ 星光美食广场'
  return '🎠 经典梦幻嘉年华'
}

function step(dt) {
  if (switching) return
  if (indoor) return indoor.step(dt)
  time += dt
  shakeTimer = max(0, shakeTimer - dt)
  classic.update(time)

  const dir = direction()
  const steerX = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + stick.x
  const isNightNow = parkWorld.getModeIndex() === 2

  // 1. Update Roller Coaster & check 1-lap completion
  const cRes = coaster.update(dt, time)
  coasterSpeedNow = ride?.id === 12 ? cRes.speed : 0
  coasterLiftNow = cRes.isLift
  coasterBoostActive = cRes.boostActive
  if (ride?.id === 12 && !rideFinished) {
    ride.progress = cRes.progress
    if (cRes.lapCompleted) {
      if (!ride.earnedNow) ride.earnedNow = earn(12)
      const sm = coaster.getSummary()
      openRideResult(12, {
        newStamp: ride.earnedNow,
        stats: [`⚡ 最高时速 ${sm.maxSpeedKmh} km/h`, '🎢 360° 垂直霓虹回环达成', `⏱️ 用时 ${sm.duration}s`],
        cheer: '哇啊啊——32 米俯冲和 360° 大回环太爽啦，心脏还在扑通跳 🎢⚡'
      })
    }
  }

  // 2. Update River Rafting & check 1-lap completion
  const rRes = rafting.update(dt, time, ride?.id === 13 ? steerX : 0, pos)
  raftNearNow = rRes.nearFactor
  raftRapidsNow = ride?.id === 13 && rRes.isRapids ? 1 : 0
  if (ride?.id === 13 && !rideFinished) {
    ride.progress = clamp(rRes.lapCompleted ? 1 : (time - ride.start) / 34.0, 0, 0.99)
    if (rRes.lapCompleted) {
      if (!ride.earnedNow) ride.earnedNow = earn(13)
      openRideResult(13, {
        newStamp: ride.earnedNow,
        stats: ['🌊 10 米瀑布激流俯冲', '💎 穿越水晶溶洞'],
        cheer: '浑身溅满凉爽水花！翡翠峡谷大漂流一圈太刺激咯 🌊💦'
      })
    }
  }

  // 3. Update Oceanarium exterior landmark & Castle Fireworks
  aquarium.update(dt, time)
  const fwRes = fireworks.update(dt, time, { isNight: isNightNow, playerPos: pos })
  if (panorama) {
    const duration = fwRes.running ? 1.25 : 1.45
    panorama.blend = clamp(panorama.blend + (fwRes.running ? dt : -dt) / duration, 0, 1)
    if (!panorama.blend) {
      panorama = null
      document.body.classList.remove('watching')
      clearInput()
    }
  }
  if (fwRes.launchedCount > 0) parkSound.fireworkLaunch()
  if (fwRes.burstCount > 0) parkSound.fireworkBurst(fwRes.bigFinaleBurst)
  if (fwRes.showJustStarted) {
    say('🎆 星夜城堡烟花大秀璀璨开启！✨', 2.0)
  }

  // 4. Update Golden Beach, Yacht & Parasailing
  const bRes = beach.update(dt, time, {
    playerPos: pos,
    yachtActive: ride?.id === 15 && !rideFinished,
    yachtSteer: ride?.id === 15 ? steerX : 0,
    parasailActive: ride?.id === 16 && !rideFinished,
    parasailSteer: ride?.id === 16 ? steerX : 0,
    isNight: isNightNow
  })
  if (bRes.yachtBuoyJustHit) {
    sound(880)
    say('🚤 漂亮！穿越金色海面星环浮标 ✨', 1.5)
  }
  if (bRes.volleyballScored && !ride) {
    sound(640)
  }
  if (ride?.id === 15 && !rideFinished) {
    ride.progress = bRes.yachtProgress
    if (bRes.yachtLapCompleted) {
      if (!ride.earnedNow) ride.earnedNow = earn(15)
      const sm = beach.yacht.getSummary()
      openRideResult(15, {
        newStamp: ride.earnedNow,
        stats: [`🚤 穿越金色浮标 ${sm.buoysHit}/${sm.totalBuoys}`, `⏱️ 环海用时 ${sm.duration}s`],
        cheer: '乘风破浪环海一周，碧海蓝天和海风太惬意啦 🚤🌊'
      })
    }
  }
  if (ride?.id === 16 && !rideFinished) {
    ride.progress = bRes.parasailProgress
    if (bRes.parasailLapCompleted) {
      if (!ride.earnedNow) ride.earnedNow = earn(16)
      const sm = beach.parasail.getSummary()
      openRideResult(16, {
        newStamp: ride.earnedNow,
        stats: [`🪂 最高升空 ${sm.maxAlt} 米`, `⏱️ 环海翱翔 ${sm.duration}s`],
        cheer: '在 32 米海景高空俯瞰整片黄金海滩与童话城堡，像小鸟一样自由 🪂✨'
      })
    }
  }

  // 5. Update Electric Sightseeing Buggy
  buggy.update(dt, time, {
    mounted: ride?.id === 'buggy',
    moveDir: ride?.id === 'buggy' ? dir : null,
    floorFn: floor,
    blockedFn: blockedBuggy
  })

  // 6. Update AI Partner Kart Fleet
  classic.updateAiKarts(dt, time, ride?.id === 3, ride?.id === 3 && raceCountdown <= 0 && !rideFinished, ride?.id === 3 ? (ride.progress ?? 0) : 0)

  if (ride?.id !== 6) {
    classic.balloon.position.y = max(0.28, classic.balloon.position.y - dt * 4.5)
    if (classic.balloonFlame) classic.balloonFlame.visible = false
  }

  // 7. Player Movement / Ride Step
  if (ride) {
    bear.root.scale.setScalar(1)
    if (!rideFinished) rideStep(dt, dir)
  } else if (!panorama) {
    walk(dt, dir)
  }
  jumpRequested = false

  // Auto-clear navigation target upon arrival!
  if (navTarget && distance(navTarget.x, navTarget.z) < 10.5) {
    say(`🎉 已到达「${navTarget.name}」！`, 2.6)
    navTarget = null
  }

  parkBgm.setMood(ride?.id === 12 && coasterSpeedNow > 16 ? 'flight' : isNightNow ? 'night' : 'default')
  parkSound.update(dt, {
    coasterSpeed: coasterSpeedNow,
    coasterLift: coasterLiftNow,
    raftNear: raftNearNow,
    raftRapids: raftRapidsNow,
    insideAquarium: false
  })

  shade.visible = !ride && !beachSit
  shade.position.set(pos.x, floor(pos.x, pos.z) + 0.025, pos.z)

  // 8. Update Companions, AI Kart Seating & Pawprint Pickup
  const party = [pos]
  let seat = 0
  let spectatorIdx = 0
  for (const friend of friends) {
    const { actor, x, z, id, marker } = friend
    const toy = actor.root
    if (id >= 0 && !found.has(id) && distance(x, z) < 2.2 && pos.y < 2.0) earn(id)
    if (marker) {
      marker.visible = !found.has(id)
      marker.position.y = (friend.invited ? 1.25 : actor.height + 0.85) + sin(time * 3) * 0.1
    }
    // During Go-Kart Grand Prix, seat assigned partner racers inside the 3 colorful AI Karts;
    // any extra friends cheer safely from the spectator sidelines outside the guardrail!
    if (ride?.id === 3) {
      const kartIdx = raceActiveActors.indexOf(friend)
      if (kartIdx >= 0) {
        const k = classic.aiKarts[kartIdx]
        k.seat.getWorldPosition(toy.position)
        k.seat.getWorldQuaternion(_seatQuat)
        toy.quaternion.copy(_seatQuat)
        actor.animate(time + kartIdx * 0.8, dt, false, false, false, 'sit')
        continue
      }
      if (friend.following) {
        const sx = (spectatorIdx - 0.5) * 1.4
        spectatorIdx++
        toy.position.set(sx, floor(sx, 32.2), 32.2)
        toy.rotation.set(0, atan2(pos.x - toy.position.x, pos.z - toy.position.z), 0)
        actor.animate(time + spectatorIdx * 0.5, dt, false, false, false, 'wave')
        continue
      }
    }
    if (friend.following && ride?.seats) {
      if (seat + 1 < ride.seats.length || (ride.pair && friend === partner)) {
        board(toy, ++seat)
        actor.animate(time + seat * 0.71, dt, false, false, false, (ride.id === 12 && coasterSpeedNow > 16) || ride.id === 16 ? 'wave' : 'sit')
        continue
      }
    }
    let walking = false
    if (friend.following) {
      const leader = party.at(-1)
      const dx = leader.x - toy.position.x, dz = leader.z - toy.position.z
      const gap = hypot(dx, dz)
      const posing = !ride && (distance(SPAWN_POS.x, SPAWN_POS.z) < 0.15 ||
        distance(AQUARIUM_RETURN_SPAWN.x, AQUARIUM_RETURN_SPAWN.z) < 0.15)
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
    walking: !ride && !beachSit && dir.length() > 0.05 && pos.y <= floor(pos.x, pos.z) + 0.12
  })

  const sunsetAmt = ride?.pair ? T.MathUtils.smoothstep(pos.y, 2.5, 18.8) : 0
  parkWorld.update(time, dt, { insideAquarium: false, sunsetOverride: sunsetAmt })
  shadowFollower.update(pos, dt)
}

// ===== 11. Camera, Sunset Ride & Render =====
const target = new T.Vector3()
let miniFrame = 0

// Manual and night shows acquire the camera before the first launch.
// A due night show waits for the current facility or transition to finish.
function beginPanorama() {
  if (panorama || indoor || switching || ride || beachSit || gliding || dialog.open || isCinemaOverlayOpen()) return false
  clearInput()
  panorama = { blend: 0, position: camera.position.clone(), rotation: camera.quaternion.clone() }
  document.body.classList.add('watching')
  return true
}

function aimPanorama() {
  const t = T.MathUtils.smoothstep(panorama.blend, 0, 1)
  // Frame the full 5-pad fan and spire from the south. Reserve 84 m
  // vertically and at least 66 m horizontally, even in portrait.
  const distance = max(42, 33 / camera.aspect) / Math.tan(T.MathUtils.degToRad(camera.fov / 2))
  camera.position.set(0, clamp(distance * 0.23, 19, 38), distance - 26)
  camera.lookAt(0, 34, -26)
  camera.position.lerp(panorama.position, 1 - t)
  camera.position.y += 9 * sin(Math.PI * t)
  camera.quaternion.slerp(panorama.rotation, 1 - t)
}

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
  if (contextLost || switching) return
  if (indoor) return indoor.render()
  updatePrompt()

  // Live Compass: Sunset Ferris Wheel Wish -> Active Kart Star -> Route Guidance Destination!
  const compass = ui('compass')
  const toWheel = sunset && !wishes.photo && !ride && nearest?.id !== 0
  const toStar = ride?.id === 3 && carGoal < stars.length && raceCountdown <= 0
  const toNav = !ride && !toWheel && !!navTarget
  compass.hidden = !toWheel && !toStar && !toNav
  compass.classList.toggle('wheel', !!toWheel)
  if (toWheel) {
    const angle = atan2(-6.2 - pos.z, -24 - pos.x) + yaw
    compass.firstElementChild.style.transform = `rotate(${angle}rad)`
    compass.lastElementChild.textContent = `巨型摩天轮 · ${Math.ceil(distance(-24, -6.2))} m`
  } else if (toStar) {
    const goal = stars[carGoal].position
    const angle = atan2(goal.z - pos.z, goal.x - pos.x) + yaw
    compass.firstElementChild.style.transform = `rotate(${angle}rad)`
    compass.lastElementChild.textContent = `星标 ${carGoal + 1}/${stars.length} · 第 ${raceRank} 名`
  } else if (toNav) {
    const angle = atan2(navTarget.z - pos.z, navTarget.x - pos.x) + yaw
    compass.firstElementChild.style.transform = `rotate(${angle}rad)`
    compass.lastElementChild.textContent = `🧭 前往 ${navTarget.name} · ${Math.ceil(distance(navTarget.x, navTarget.z))} m`
  }

  ui('roll').hidden = !!ride || !!beachSit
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
    bit.position.copy(wonOrigin)
    bit.position.x += 2.2 * cos(i * 2.4) * age
    bit.position.z += 2.2 * sin(i * 2.4) * age
    bit.position.y += 1.1 + age * (4.5 + (i % 4) - 5 * age)
    bit.rotation.set(age * 6, i, age * 5)
  }

  // Camera positioning (Coaster FPV/TPV, Parasail Aerial, Sunset Ferris Wheel, or Standard 3rd-person)
  bear.root.visible = !(ride?.id === 12 && coasterFpv)
  if (panorama) {
    aimPanorama()
  } else if (ride?.id === 12) {
    coaster.applyCamera(camera, coasterFpv, coasterCamYaw)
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
  } else if (ride?.id === 16) {
    ui('speedLines').hidden = true
    camera.up.set(0, 1, 0)
    beach.parasail.applyCamera(camera, parasailCamYaw)
  } else {
    ui('speedLines').hidden = true
    if (abs(camera.fov - 50) > 0.2) {
      camera.fov += (50 - camera.fov) * 0.15
      camera.updateProjectionMatrix()
    }
    camera.up.set(0, 1, 0)
    const baseTargetY = pos.y + (ride?.id === 0 ? 0.45 : ride?.id === 15 ? 1.4 : 2.0)
    target.set(pos.x, baseTargetY, pos.z)
    const range = (ride?.id === 15 ? max(13.5, zoom) : zoom) * (camera.aspect < 1 ? 1.08 : 1)
    if (pitch >= 0) {
      camera.position.setFromSphericalCoords(range, Math.PI / 2 - pitch, yaw).add(target)
      if (camera.position.y < 0.75) camera.position.y = 0.75
    } else {
      const upAng = -pitch
      const horizRange = range * cos(upAng * 0.55)
      camera.position.set(
        target.x + sin(yaw) * horizRange,
        max(0.85, baseTargetY - 0.55 * sin(upAng)),
        target.z + cos(yaw) * horizRange
      )
      target.y = camera.position.y + Math.tan(upAng) * max(horizRange, 6.0)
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

  // Refresh live minimap every 3 frames
  if ((++miniFrame % 3) === 0) {
    parkChart.draw(ui('miniMap'), {
      big: false, pos, yaw, found,
      trainPos: classic.train[0].position,
      buggyPos: buggy.getBuggyPos(),
      navTarget,
      friends
    })
    ui('zoneTag').textContent = currentZoneName()
  }
}

// ===== 12. Wire parkInteract & Expose Debug Hook for Automated QA Verification =====
parkInteract = createParkInteract({
  scene, world, park, bear, friends, floor, blockedWalk,
  sound, parkSound, say, travelLiving, playerIndex: player,
  fireworks, beach, buggy, aquarium,
  triggerConfetti() { wonAt = time; wonOrigin.copy(pos) },
  onOpenGuide: openGuide,
  registerNeon: parkWorld.registerNeon,
  onEnterAquarium: enterAquarium,
  onSitBeachSpot(spotId, node) {
    beachSit = { spotId, node }
  },
  onMountBuggy(station) {
    if (ride) return
    if (distance(station.x, station.z) < 16) {
      mountBuggyFrom({ kind: 'station', station })
    } else {
      setNavTarget(station.x, station.z, station.name)
    }
  },
  onRideSpecial(kind) {
    if (kind === 'coasterBoost') { coaster.triggerBoost(); return {} }
    if (kind === 'raftSplash') { rafting.triggerWaterFight(); return {} }
    if (kind === 'yachtBoost') { beach.yacht.triggerHornBoost(); return {} }
    if (kind === 'parasailSmoke') { beach.parasail.triggerSmokeTrail(); return {} }
    if (kind === 'buggyHorn') { buggy.triggerHornAndLights(); return {} }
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
    rideProgress: ride?.progress ?? 0,
    rideFinished: rideFinished?.id ?? null,
    balloonPhase: ride?.balloonPhase ?? '',
    raceRank,
    navTarget,
    fireworksRunning: fireworks.isRunning(),
    panorama: panorama?.blend ?? null,
    camera: { position: camera.position.toArray(), rotation: camera.quaternion.toArray(), fov: camera.fov },
    insideAquarium: !!indoor,
    buggyMounted: buggy.isMounted(),
    timeMode: parkWorld.getTimeMode().id,
    stamps: [...found]
  }),
  teleport: (x, z, yw = 0, pt = 0.25, zm = 11.4) => {
    debugTeleport(x, z, yw)
    pitch = pt; zoom = zm
  },
  setCamera: (yw, pt, zm) => { yaw = yw; pitch = pt; zoom = zm },
  setTimeMode: (idx, instant = true) => {
    const m = parkWorld.setTimeMode(idx, instant)
    ui('timeBtn').textContent = `${m.icon} ${m.label}`
  },
  interact: () => { if (!indoor) updatePrompt(); interact() },
  forceLeave: () => leave(true),
  toggleCoasterView,
  triggerFun,
  startFireworks: () => fireworks.startShow({ auto: false }),
  openGuide,
  closeDialog: () => dialog.close(),
  setCoasterProgress: (u) => { coaster.setProgress(u) },
  setRaftProgress: (u) => { rafting.setProgress(u) },
  getCoasterLeadFrame: () => ({
    pos: coaster.leadFrame.pos.toArray(),
    tan: coaster.leadFrame.tan.toArray(),
    norm: coaster.leadFrame.norm.toArray(),
    bi: coaster.leadFrame.bi.toArray(),
    carForward: new T.Vector3(0, 0, 1).applyQuaternion(coaster.cars[0].quaternion).toArray(),
    carMatrix: coaster.cars[0].matrixWorld.elements.slice()
  }),
  getKartState: () => ({
    car: { x: +classic.car.position.x.toFixed(3), y: +classic.car.position.y.toFixed(3), z: +classic.car.position.z.toFixed(3) },
    aiKarts: classic.aiKarts.map(k => ({
      idx: k.idx, name: k.name,
      x: +k.node.position.x.toFixed(3), z: +k.node.position.z.toFixed(3),
      progress: +k.progress.toFixed(4), finished: k.finished
    })),
    friends: friends.map(f => ({
      name: f.name, following: f.following,
      x: +f.actor.root.position.x.toFixed(3), y: +f.actor.root.position.y.toFixed(3), z: +f.actor.root.position.z.toFixed(3)
    })),
    raceCountdown: +raceCountdown.toFixed(2),
    carGoal,
    raceRank,
    stars: KART_TRACK.stars,
    track: KART_TRACK
  }),
  getBeachInfo: () => ({
    spots: beach.beachSpots.map(s => ({ id: s.id, x: s.x, z: s.z, prompt: s.prompt })),
    yachtProgress: +beach.yacht.getProgress().toFixed(4),
    parasailProgress: +beach.parasail.getProgress().toFixed(4)
  }),
  getStations: () => classic.stationMeta.map(s => ({ name: s.name, x: s.x, z: s.z })),
  getBuggyStations: () => buggy.stations.map(s => ({ id: s.id, name: s.name, x: s.x, z: s.z })),
  getTrainStatus: () => classic.getTrainStatus(),
  stepSim: (seconds = 0.1, doRender = true) => {
    let rem = max(0, seconds)
    while (rem > 1e-6) {
      if (dialog.open || isCinemaOverlayOpen()) break
      const dt = min(0.014, rem)
      step(dt)
      rem -= dt
    }
    if (doRender) render()
  }
}

// Support direct deep links: ./park.html#wheel & ./park.html#aquarium!
function applyLocationHash() {
  if (switching || panorama || ride || indoor) return
  if (location.hash === '#inside-aquarium') {
    history.replaceState(null, '', location.pathname + location.search)
    enterAquarium()
  } else if (location.hash === '#wheel') {
    pos.set(-20, floor(-20, -3.5), -3.5)
    yaw = 0.7
    pitch = 0.22
    gatherPartyNear(pos.x, pos.y, pos.z)
    shadowFollower.update(pos, 0.016, true)
  } else if (location.hash === '#aquarium') {
    returnToDoor()
  }
}
applyLocationHash()
addEventListener('hashchange', applyLocationHash)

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
  travelLiving.render(frameDt, indoor?.camera ?? camera, paused || !!panorama || switching)
  requestAnimationFrame(frame)
}

if (sunset) say(`跟着箭头，和${partner.name}坐巨型摩天轮拍夕阳合照 ✨`, 5)
else if (location.hash !== '#aquarium') {
  say(guests.length ? `${names[player]}和${guests.map(id => names[id]).join('、')}来到升级版巨型奇幻游乐场！` : '欢迎来到巨型奇幻游乐场 · 探索 14 大项目、黄金海滩、城堡烟花与海洋馆 ✨', 4.5)
}

setTimeout(() => {
  if (indoor || switching || panorama) return
  const firstPal = friends.find(f => f.following)?.actor ?? bear
  travelLiving.cheer(firstPal, sunset ? '走吧，趁晚霞最美去坐 20 米大摩天轮 ♥' : '哇！游乐场新增了黄金海滩、游艇滑翔伞、站旁代步车和城堡大烟花 ✨', { mood: 'happy', voice: 'greet', fx: '✨', duration: 3.8 })
}, 1200)

requestAnimationFrame(frame)
