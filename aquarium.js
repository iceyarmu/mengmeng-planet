import * as T from 'three'
import { box, disc } from './art.js'
import { buildAquariumInterior } from './aquarium-world.js'
import { travelFormation } from './travel-actors.js'
import { savePark, recordParkFun, recordTrip, addBond, addDiaryEntry, names } from './world-save.js'
import { syncCollectionBadges } from './cinema.js'

const ui = id => document.getElementById(id)
const clamp = T.MathUtils.clamp
const tau = Math.PI * 2
const { sin, cos, hypot, abs, atan2, min, max } = Math

// The park owns the renderer, animation loop, input, audio and live actors.
export function createAquarium({ renderer, environment, bear, found, travelLiving, direction, aqSound, onExit, onStamp }) {
  const scene = new T.Scene()
  scene.background = new T.Color(0x051833)
  scene.fog = new T.FogExp2(0x07264a, 0.0105)
  scene.environment = environment
  scene.environmentIntensity = 0.18

  const camera = new T.PerspectiveCamera(52, 1, 0.12, 140)
  const hemi = new T.HemisphereLight(0x78dcff, 0x0c2444, 1.38)
  const keyLight = new T.DirectionalLight(0xc2f2ff, 1.25)
  keyLight.position.set(10, 26, 14)
  scene.add(hemi, keyLight)

  // Indoor world and shared actors
  const world = new T.Group()
  scene.add(world)
  const aq = buildAquariumInterior(scene, world)

  const pos = bear.root.position
  const player = bear.index
  let party
  const shade = disc(scene, new T.MeshBasicMaterial({ color: 0x031126, transparent: true, opacity: 0.34 }), 0, 0, 0, 0.5, 0.012)
  shade.castShadow = false

  const partyFloor = (x, z) => aq.blockedWalk(x, z) ? null : aq.floor(x, z)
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

  // Notices and exhibit audio
  let time = 0
  let messageUntil = 0
  function say(text, seconds = 3.2) {
    ui('notice').textContent = text
    messageUntil = time + seconds
  }

  aq.setEventHooks({
    onDolphinLeap() {
      aqSound.dolphinChirp()
    },
    onDolphinSplash() {
      aqSound.splash(true)
    }
  })

  // Celebratory Confetti Streamers & Stamp 14 Unlock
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
    party.members.forEach(actor => addBond(actor.index, 2))
    onStamp()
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


  function exitToPark() {
    aqSound.bubble(4)
    aqSound.beep(660)
    onExit()
  }

  // Spot Interactions & Aurora Light Show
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
    if (nearestSpot) {
      executeSpot(nearestSpot.id)
      return
    }
    // If no specific spot right beside player, give helpful gentle bubble + hint
    aqSound.bubble(2)
    say('💡 靠近发光展台、海底隧道中央、水母圣殿、海豚剧场或出口大门按 E（或直接点击展台）互动 ✨', 2.8)
  }

  let yaw = 0
  let pitch = 0.22
  let zoom = 7.4
  let vy = 0
  let jumps = 0
  let rolling = 0
  let jumpRequested = false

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
    const dir = direction(yaw)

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

  // Camera & Render Loop
  const target = new T.Vector3()
  function render() {
    if (camera.aspect !== innerWidth / innerHeight) {
      camera.aspect = innerWidth / innerHeight
      camera.updateProjectionMatrix()
    }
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
    const rows = Math.ceil(party.members.length / 2)
    if (inTunnel) range = min(range, 5.4 + max(0, rows - 1))
    const effPitch = inTunnel ? clamp(pitch, -0.24, 0.34) : pitch

    camera.position.setFromSphericalCoords(range, Math.PI / 2 - effPitch, yaw).add(target)
    aq.clampCamera(camera.position, target)
    // The atrium wall and tunnel cap the camera distance. Widen the portrait
    // view here so the flanking companions fit even at the door.
    const halfWidth = [1.6, 2.45, 3.4, 4.2][rows]
    const distance = max(2.5, camera.position.distanceTo(target) - (rows >= 2 ? 1.4 : 0.9))
    const fov = clamp(2 * Math.atan(halfWidth / (distance * camera.aspect)) * 180 / Math.PI, 52, rows >= 2 ? 127 : 112)
    if (camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    camera.lookAt(target)

    aq.prepareInstances(camera, time)
    renderer.render(scene, camera)
  }

  // QA hooks
  const debug = {
    getStats: () => ({
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      pos: { x: +pos.x.toFixed(2), y: +pos.y.toFixed(2), z: +pos.z.toFixed(2) },
      zone: currentZone,
      theme: currentTheme,
      stamps: [...found],
      followers: party.members.map(({ index, root }) => ({ index, position: root.position.toArray() }))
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

  function enter(members) {
    aq.resetEffects()
    scene.add(bear.root, ...members.map(actor => actor.root))
    pos.copy(aq.spawnPos)
    bear.root.rotation.set(0, Math.PI, 0)
    bear.animate(time, 0, false, false)
    party = travelFormation(bear, members, partyFloor, {
      // Keep each successive pair within the short tunnel camera boom.
      gap: 0.22 / Math.max(3, members.length),
      slots: members.length > 4
        ? [[-1.1, 0], [1.1, 0], [-2.15, 0], [2.15, 0], [-3.2, 0], [3.2, 0]]
        : [[-1.22, 0], [1.22, 0], [-2.3, 0.3], [2.3, 0.3]]
    })
    party.reset()
    yaw = 0
    pitch = 0.22
    zoom = 7.4
    vy = jumps = rolling = 0
    jumpRequested = false
    wonAt = -10
    seenZones.clear()
    updateStampBadge()
    recordTrip('park', '蔚蓝奇幻海洋馆')
    step(0)
    updateNearestSpot()
    const visitors = [bear, ...members].map(actor => names[actor.index])
    say(visitors.join('、') + '来到「蔚蓝秘境 · 奇幻海洋馆」！漫步五大深海展区 ✨', 4.4)
  }

  return {
    enter, camera, debug, step, render, interact, handleTapClick, runAuroraShow,
    jump() { jumpRequested = true },
    roll() { rolling = 0.56 },
    drag(dx, dy) {
      yaw -= dx * 0.006
      pitch = clamp(pitch + dy * 0.005, -0.26, 0.92)
    },
    zoomBy(delta) { zoom = clamp(zoom + delta, 4.2, 14.5) }
  }
}
