// Live Radar Minimap & Illustrated Full-Park Atlas with Shuttle Stations, Gourmet Street & Quick Teleport.
import {
  ISLAND_RADIUS, ATTRACTIONS, TRAIN_WAYPOINTS, KART_TRACK,
  PLAZA_SPOTS, VENDING_MACHINES, ZONES
} from './park-layout.js'

const SPAN = 236
const DENSITY = 4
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

export function createParkChart({ trainCurve, coasterCurve, riverCurve, stationMeta }) {
  const base = document.createElement('canvas')
  base.width = base.height = SPAN * DENSITY
  const c = base.getContext('2d')
  c.translate(base.width / 2, base.height / 2)
  c.scale(DENSITY, DENSITY)
  c.lineCap = c.lineJoin = 'round'

  // Ocean backdrop
  const sea = c.createRadialGradient(0, 0, 88, 0, 0, 126)
  sea.addColorStop(0, '#5fd4e8')
  sea.addColorStop(1, '#2287bd')
  c.fillStyle = sea
  c.fillRect(-SPAN / 2, -SPAN / 2, SPAN, SPAN)

  // Sand shore + lush theme park island
  dot(c, 0, 0, ISLAND_RADIUS + 4, '#fde3a8')
  dot(c, 0, 0, ISLAND_RADIUS, '#92d66e', '#fff4d6', 1.4)

  // Zone subtle theme tints
  dot(c, ZONES.coaster.x, ZONES.coaster.z, 32, '#ffd8d055')
  dot(c, ZONES.rafting.x, ZONES.rafting.z, 33, '#d9b58455')
  dot(c, ZONES.aquarium.x, ZONES.aquarium.z, 23, '#72dcff66', '#4dc8f5', 1.2)

  // Paved boulevards + central Starlight Plaza
  c.strokeStyle = '#ffe0a3'
  c.lineWidth = 4.6
  const roads = [
    [[0, -52], [0, 34]],
    [[-28, -8], [44, 16]],
    [[0, 0], [-48, -14]],
    [[0, 0], [30, -37]],
    [[0, 0], [-22, 16]],
    [[0, 0], [22, 16]]
  ]
  for (const [a, b] of roads) {
    c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke()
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

  function draw(canvas, { big = false, pos, yaw = 0, found, trainPos, friends }) {
    const ctx = canvas.getContext('2d')
    const size = canvas.width
    ctx.save()
    ctx.clearRect(0, 0, size, size)
    ctx.translate(size / 2, size / 2)
    const scale = size / (big ? 228 : 96)
    ctx.scale(scale, scale)
    if (!big) ctx.translate(-pos.x, -pos.z)
    ctx.drawImage(base, -SPAN / 2, -SPAN / 2, SPAN, SPAN)

    // Attraction dots (green if stamped, coral/gold if uncollected)
    for (const a of ATTRACTIONS) {
      const done = found.has(a.id)
      dot(ctx, a.x, a.z, big ? 3.5 : 2.6, done ? '#118f82' : '#ff6b52', '#fffdf6', big ? 1.1 : 0.8)
    }

    // Unfound friend pawprints
    if (friends) {
      for (const f of friends) {
        if (f.id >= 0 && !found.has(f.id)) {
          dot(ctx, f.x, f.z, big ? 3.0 : 2.3, '#ffb32a', '#ffffff', 0.9)
        }
      }
    }

    // Live moving shuttle train marker
    if (trainPos) {
      dot(ctx, trainPos.x, trainPos.z, big ? 3.0 : 2.4, '#ff3d54', '#ffe878', 0.95)
    }

    // Zone labels on full atlas
    if (big) {
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = 'bold 6.2px "Microsoft YaHei", sans-serif'
      const labels = [
        [0, 3, '星光美食广场'],
        [-68, -26, '🎢 高空过山车'],
        [58, -64, '🌊 翡翠大漂流'],
        [67, 16, '🐋 奇幻海洋馆'],
        [0, 53, '🏎️ 卡丁车大奖赛'],
        [-24, -10, '🎡 摩天轮'],
        [24, -10, '🎠 旋转木马'],
        [0, -26, '🏰 糖果城堡'],
        [0, -47, '🦆 莲花湖']
      ]
      for (const [lx, lz, txt] of labels) {
        const w = ctx.measureText(txt).width + 5
        ctx.fillStyle = 'rgba(34, 24, 44, 0.72)'
        ctx.beginPath()
        ctx.roundRect(lx - w / 2, lz - 4.8, w, 9.6, 4.5)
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
    ctx.lineWidth = big ? 1.3 : 1.0
    ctx.beginPath()
    ctx.moveTo(0, -5.2)
    ctx.lineTo(3.6, 3.8)
    ctx.lineTo(0, 1.8)
    ctx.lineTo(-3.6, 3.8)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()

    ctx.restore()
  }

  return { draw }
}
