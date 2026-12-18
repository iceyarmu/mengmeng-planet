// Live Radar Minimap & Illustrated Full-Park Atlas with Golden Beach, Water Sports, Buggy Rentals & Route Guidance.
import {
  ISLAND_RADIUS, ATTRACTIONS, KART_TRACK,
  PLAZA_SPOTS, VENDING_MACHINES, ZONES, BUGGY_STATIONS, BEACH_ZONE
} from './park-layout.js'

const SPAN = 304
const DENSITY = 3.5
const tau = Math.PI * 2

function dot(c, x, z, r, fill, stroke, lw = 0.5) {
  c.beginPath()
  c.arc(x, z, r, 0, tau)
  c.fillStyle = fill
  c.fill()
  if (stroke) {
    c.lineWidth = lw
    c.strokeStyle = stroke
    c.stroke()
  }
}

export function createParkChart({ trainCurve, coasterCurve, riverCurve, stationMeta, yachtCurve, parasailCurve }) {
  const base = document.createElement('canvas')
  base.width = base.height = Math.round(SPAN * DENSITY)
  const c = base.getContext('2d')
  c.translate(base.width / 2, base.height / 2)
  c.scale(DENSITY, DENSITY)
  c.lineCap = c.lineJoin = 'round'

  // Ocean backdrop
  const sea = c.createRadialGradient(0, 0, 92, 0, 0, 160)
  sea.addColorStop(0, '#5fd4e8')
  sea.addColorStop(1, '#1d7db5')
  c.fillStyle = sea
  c.fillRect(-SPAN / 2, -SPAN / 2, SPAN, SPAN)

  // Sand shore + lush theme park island
  dot(c, 0, 0, ISLAND_RADIUS + 4, '#fde3a8')
  dot(c, 0, 0, ISLAND_RADIUS, '#92d66e', '#fff4d6', 1.4)

  // Golden Beach southern coastal arc (theta in [38deg, 142deg], r in [76.5, 113])
  c.save()
  c.beginPath()
  c.arc(0, 0, BEACH_ZONE.rOut - 1.5, BEACH_ZONE.thetaMin, BEACH_ZONE.thetaMax)
  c.arc(0, 0, BEACH_ZONE.rIn, BEACH_ZONE.thetaMax, BEACH_ZONE.thetaMin, true)
  c.closePath()
  c.fillStyle = '#ffe092'
  c.fill()
  // Wooden Beach Boardwalk inner edge
  c.beginPath()
  c.arc(0, 0, 77.5, 42 * Math.PI / 180, 138 * Math.PI / 180)
  c.strokeStyle = '#c88046'
  c.lineWidth = 3.2
  c.stroke()
  // Yacht & Parasailing wooden piers
  c.strokeStyle = '#b96d38'
  c.lineWidth = 4.2
  c.beginPath(); c.moveTo(47, 90); c.lineTo(56, 108); c.stroke()
  c.beginPath(); c.moveTo(-47, 90); c.lineTo(-56, 108); c.stroke()
  c.restore()

  // Yacht & Parasailing Ocean Routes
  if (yachtCurve) {
    c.save()
    c.beginPath()
    for (let i = 0; i <= 80; i++) {
      const p = yachtCurve.getPointAt(i / 80)
      if (i === 0) c.moveTo(p.x, p.z); else c.lineTo(p.x, p.z)
    }
    c.closePath()
    c.strokeStyle = '#fff5b8'
    c.lineWidth = 1.6
    c.setLineDash([3.2, 2.6])
    c.stroke()
    c.restore()
  }
  if (parasailCurve) {
    c.save()
    c.beginPath()
    for (let i = 0; i <= 80; i++) {
      const p = parasailCurve.getPointAt(i / 80)
      if (i === 0) c.moveTo(p.x, p.z); else c.lineTo(p.x, p.z)
    }
    c.closePath()
    c.strokeStyle = '#ff98be'
    c.lineWidth = 1.5
    c.setLineDash([2.8, 2.8])
    c.stroke()
    c.restore()
  }

  // Zone subtle theme tints
  dot(c, ZONES.coaster.x, ZONES.coaster.z, 32, '#ffd8d055')
  dot(c, ZONES.rafting.x, ZONES.rafting.z, 33, '#d9b58455')
  dot(c, ZONES.aquarium.x, ZONES.aquarium.z, 23, '#72dcff66', '#4dc8f5', 1.2)

  // Paved boulevards + East/West Beach Boulevards + central Starlight Plaza
  c.strokeStyle = '#ffe0a3'
  c.lineWidth = 4.6
  const roads = [
    [[0, -52], [0, 34]],
    [[-28, -8], [44, 16]],
    [[0, 0], [-48, -14]],
    [[0, 0], [30, -37]],
    [[0, 0], [-22, 16]],
    [[0, 0], [22, 16]],
    [[30, 26], [44, 48], [42, 68], [20, 78]],
    [[-28, 26], [-44, 48], [-42, 68], [-20, 78]]
  ]
  for (const pts of roads) {
    c.beginPath()
    pts.forEach((pt, idx) => { if (idx === 0) c.moveTo(pt[0], pt[1]); else c.lineTo(pt[0], pt[1]) })
    c.stroke()
  }
  dot(c, 0, 0, 15.2, '#ffe5ae', '#fff7dc', 1.0)
  dot(c, 0, 0, 4.1, '#40d0ed', '#fff6dc', 0.8)

  // Go-Kart Grand Prix oval
  c.save()
  c.strokeStyle = '#5c6b86'
  c.lineWidth = 7.4
  c.beginPath()
  c.ellipse(KART_TRACK.cx, KART_TRACK.cz, KART_TRACK.rx, KART_TRACK.rz, 0, 0, tau)
  c.stroke()
  c.strokeStyle = '#fff5d8'
  c.lineWidth = 0.8
  c.setLineDash([2.4, 2.4])
  c.stroke()
  c.restore()

  // Lotus Duck Lake
  dot(c, 0, -47, 10.5, '#3ecceb', '#fff1cc', 1.1)

  // Roller Coaster crimson 3D track silhouette
  if (coasterCurve) {
    c.beginPath()
    for (let i = 0; i <= 140; i++) {
      const p = coasterCurve.getPointAt(i / 140)
      if (i === 0) c.moveTo(p.x, p.z); else c.lineTo(p.x, p.z)
    }
    c.closePath()
    c.strokeStyle = '#ffffff'
    c.lineWidth = 3.2
    c.stroke()
    c.strokeStyle = '#f23d4c'
    c.lineWidth = 1.9
    c.stroke()
  }

  // Canyon River Rafting turquoise waterway
  if (riverCurve) {
    c.beginPath()
    for (let i = 0; i <= 120; i++) {
      const p = riverCurve.getPointAt(i / 120)
      if (i === 0) c.moveTo(p.x, p.z); else c.lineTo(p.x, p.z)
    }
    c.closePath()
    c.strokeStyle = '#c4784d'
    c.lineWidth = 8.4
    c.stroke()
    c.strokeStyle = '#25c4db'
    c.lineWidth = 5.4
    c.stroke()
  }

  // Oceanarium glass dome & tunnel footprint
  dot(c, 67, 16, 20.5, '#34a9e6aa', '#c9f8ff', 1.6)
  c.fillStyle = '#18365c'
  c.fillRect(46.5, 13, 19.5, 6)
  dot(c, 73, 16, 8.2, '#1f4a7c', '#6ff5ff', 1.0)

  // Shuttle Train Scenic Loop (dashed warm railway!)
  if (trainCurve) {
    c.save()
    c.beginPath()
    for (let i = 0; i <= 140; i++) {
      const p = trainCurve.getPointAt(i / 140)
      if (i === 0) c.moveTo(p.x, p.z); else c.lineTo(p.x, p.z)
    }
    c.closePath()
    c.strokeStyle = '#5c4132'
    c.lineWidth = 2.1
    c.stroke()
    c.strokeStyle = '#ffe594'
    c.lineWidth = 1.1
    c.setLineDash([2.2, 2.2])
    c.stroke()
    c.restore()
  }

  // 5 Shuttle Train Stations (golden diamond badges)
  if (stationMeta) {
    for (const st of stationMeta) {
      c.save()
      c.translate(st.x, st.z)
      c.rotate(Math.PI / 4)
      c.fillStyle = '#ffbe32'
      c.strokeStyle = '#ffffff'
      c.lineWidth = 0.8
      c.fillRect(-2.1, -2.1, 4.2, 4.2)
      c.strokeRect(-2.1, -2.1, 4.2, 4.2)
      c.restore()
    }
  }

  // 5 Electric Buggy Rental Stations (mint-green badges)
  for (const bs of BUGGY_STATIONS) {
    c.fillStyle = '#25d49c'
    c.strokeStyle = '#ffffff'
    c.lineWidth = 0.8
    c.beginPath()
    c.roundRect(bs.x - 2.2, bs.z - 2.2, 4.4, 4.4, 1.1)
    c.fill()
    c.stroke()
  }

  // 4 Gourmet & Fun Stalls + 3 Vending Machines dots
  const foodDots = [
    [PLAZA_SPOTS.snackPavilion, '#e65a3e'],
    [PLAZA_SPOTS.iceCreamCart, '#ff7da8'],
    [PLAZA_SPOTS.cottonCandyCart, '#5cccf5'],
    [PLAZA_SPOTS.balloonCart, '#ff5975']
  ]
  for (const [pt, col] of foodDots) {
    dot(c, pt.x, pt.z, 2.3, col, '#fffdf4', 0.7)
  }
  for (const vm of VENDING_MACHINES) {
    c.fillStyle = '#38e8ff'
    c.strokeStyle = '#1b3556'
    c.lineWidth = 0.7
    c.fillRect(vm.x - 1.6, vm.z - 1.6, 3.2, 3.2)
    c.strokeRect(vm.x - 1.6, vm.z - 1.6, 3.2, 3.2)
  }

  function draw(canvas, { big = false, pos, yaw = 0, found, trainPos, buggyPos = null, navTarget = null, friends }) {
    const ctx = canvas.getContext('2d')
    const size = canvas.width
    ctx.save()
    ctx.clearRect(0, 0, size, size)
    ctx.translate(size / 2, size / 2)
    const viewSpan = big ? 288 : 108
    const scale = size / viewSpan
    ctx.scale(scale, scale)
    if (!big) ctx.translate(-pos.x, -pos.z)
    else ctx.translate(0, -14) // frame north canyon & south yacht bay nicely
    ctx.drawImage(base, -SPAN / 2, -SPAN / 2, SPAN, SPAN)

    // Dashed route line & pulsing beacon when player selects a navigation target
    if (navTarget) {
      ctx.save()
      ctx.strokeStyle = '#ffe252'
      ctx.lineWidth = big ? 1.8 : 1.5
      ctx.setLineDash([4.0, 3.2])
      ctx.beginPath()
      ctx.moveTo(pos.x, pos.z)
      ctx.lineTo(navTarget.x, navTarget.z)
      ctx.stroke()
      ctx.setLineDash([])
      const pulse = 5.2 + Math.sin(performance.now() * 0.006) * 2.0
      dot(ctx, navTarget.x, navTarget.z, pulse, 'rgba(255,220,72,0.34)', '#ffe866', 1.3)
      ctx.restore()
    }

    // Attraction dots (green if stamped, coral/gold if uncollected)
    for (const a of ATTRACTIONS) {
      const done = found.has(a.id)
      dot(ctx, a.x, a.z, big ? 3.8 : 2.8, done ? '#118f82' : '#ff6b52', '#fffdf6', big ? 1.2 : 0.85)
    }

    // Unfound friend pawprints
    if (friends) {
      for (const f of friends) {
        if (f.id >= 0 && !found.has(f.id)) {
          dot(ctx, f.x, f.z, big ? 3.2 : 2.4, '#ffb32a', '#ffffff', 0.9)
        }
      }
    }

    // Live moving shuttle train marker
    if (trainPos) {
      dot(ctx, trainPos.x, trainPos.z, big ? 3.3 : 2.5, '#ff3d54', '#ffe878', 0.95)
    }

    // Live active Electric Buggy marker
    if (buggyPos) {
      dot(ctx, buggyPos.x, buggyPos.z, big ? 3.2 : 2.4, '#24e0a0', '#ffffff', 0.95)
    }

    // Zone labels on full atlas
    if (big) {
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = 'bold 6.8px "Microsoft YaHei", sans-serif'
      const labels = [
        [0, 3, '星光美食广场'],
        [-68, -26, '🎢 高空过山车'],
        [58, -64, '🌊 翡翠大漂流'],
        [67, 16, '🐋 奇幻海洋馆'],
        [0, 53, '🏎️ 卡丁车大奖赛'],
        [-24, -10, '🎡 摩天轮'],
        [24, -10, '🎠 旋转木马'],
        [0, -26, '🏰 糖果城堡'],
        [0, -47, '🦆 莲花湖'],
        [2, 92, '🏖️ 黄金日光海滩'],
        [54, 122, '🚤 水上游艇'],
        [-54, 122, '🪂 水上滑翔伞']
      ]
      for (const [lx, lz, txt] of labels) {
        const w = ctx.measureText(txt).width + 6
        ctx.fillStyle = 'rgba(34, 24, 44, 0.76)'
        ctx.beginPath()
        ctx.roundRect(lx - w / 2, lz - 5.2, w, 10.4, 4.8)
        ctx.fill()
        ctx.fillStyle = '#fff9e6'
        ctx.fillText(txt, lx, lz)
      }
    }

    // Player directional marker
    ctx.save()
    ctx.translate(pos.x, pos.z)
    ctx.rotate(-yaw + Math.PI)
    ctx.fillStyle = '#1888ff'
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = big ? 1.4 : 1.0
    ctx.beginPath()
    ctx.moveTo(0, -5.8)
    ctx.lineTo(4.0, 4.2)
    ctx.lineTo(0, 2.0)
    ctx.lineTo(-4.0, 4.2)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()

    ctx.restore()
  }

  return { draw, viewSpanBig: 288, bigOffsetZ: -14 }
}
