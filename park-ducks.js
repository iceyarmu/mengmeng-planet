import { MathUtils, Vector3 } from 'three'

const { sin, cos, hypot, atan2, PI, min, max } = Math
const launch = [[-4, 3], [4, 3], [0, -0.5], [-5, -2], [5, -2], [0, -5.6]]

// The castle spires reach z = -30.05, x = ±9.15 and y = 16.2.
// Ease into a shorter boom only where the sightline crosses their silhouette.
export function clearDuckCamera(eye, target, rider) {
  const limit = -31.5
  const over = eye.z - limit
  if (over <= -2) return
  const dz = eye.z - rider.z
  const t = (limit - rider.z) / dz
  const x = rider.x + (eye.x - rider.x) * t
  const y = rider.y + 2 + (eye.y - rider.y - 2) * t
  const weight = (1 - MathUtils.smoothstep(Math.abs(x), 10.5, 16)) *
    (1 - MathUtils.smoothstep(y, 18, 22))
  // Quadratic transition matches both slopes at the ends of the 4 m band.
  const pull = weight * (over >= 2 ? over : (over + 2) ** 2 / 8) / dz
  eye.x += (rider.x - eye.x) * pull
  eye.z -= dz * pull
  eye.y += (rider.y + 2 - eye.y) * pull
  target.y += (rider.y + 2 - target.y) * pull
}

// The lake is circular except for the south pier, which starts at z = 8.2.
function confine({ p, radius }, lakeR) {
  const limit = lakeR - radius - 0.12
  const r = hypot(p.x, p.z)
  if (r > limit) {
    p.x *= limit / r
    p.z *= limit / r
  }
  const dx = p.x - min(1.9, max(-1.9, p.x))
  const dz = min(0, p.z - 8.2)
  const d = hypot(dx, dz)
  if (d < radius) {
    if (d === 0) p.z = 8.2 - radius
    else {
      p.x += dx * (radius / d - 1)
      p.z += dz * (radius / d - 1)
    }
  }
}

export function startDuckFleet(classic, bear, friends, effects) {
  const lake = classic.lake
  const riders = [bear, ...friends.filter(f => f.following).map(f => f.actor)]
  classic.setBoatManual(true)
  classic.boat.position.set(0, 0.24, 5.2)
  classic.boat.rotation.set(0, PI, 0)
  classic.lakeFountain.visible = riders.length === 1
  classic.lotusLamps.forEach(ll => { ll.collected = false; ll.node.visible = true })
  const boats = riders.map((actor, i) => {
    const node = i ? classic.boat.clone() : classic.boat
    if (i) {
      const [x, z] = launch[i - 1]
      node.scale.setScalar(1)
      node.position.set(x, 0.24, z)
      node.rotation.set(0, atan2(-x, 5.2 - z) - PI / 2, 0)
      lake.add(node)
    }
    return {
      actor, node, p: node.position, radius: i ? 1.65 : 1.9,
      vx: 0, vz: 0, kickX: 0, kickZ: 0, rock: 0, retreat: 0,
      cooldown: new Float32Array(i)
    }
  })
  const player = boats[0].p
  const splash = new Vector3()

  function steer(b, i, dt, age, dir) {
    const { p, node } = b
    b.rock = max(0, b.rock - dt)
    b.retreat = max(0, b.retreat - dt)
    if (!i) {
      const speed = dir.length() > 0.05 ? 5.2 : 0
      b.vx = dir.x * speed
      b.vz = dir.y * speed
    } else {
      p.y = 0.26 + 0.07 * cos(age * 4.8 + i)
    }
    if (i && b.retreat < 1.9) {
      // Take turns visiting the player. Between visits cross the lake on different arcs.
      const turn = (age + (i - 1) * 9 / (boats.length - 1)) % 9
      const approach = turn < 3.5 && !b.retreat
      const a = i * 2.4 + age * (i % 2 ? 0.54 : -0.47)
      const dx = (approach ? player.x : 6.6 * sin(a)) - p.x
      const dz = (approach ? player.z : 5.8 * cos(a)) - p.z
      const speed = (approach ? 3.8 : 3.1) / max(1, hypot(dx, dz))
      b.vx += (dx * speed - b.vx) * dt * 3
      b.vz += (dz * speed - b.vz) * dt * 3
    }
    if (hypot(b.vx, b.vz) > 0.26) {
      const diff = atan2(b.vx, b.vz) - PI / 2 - node.rotation.y
      node.rotation.y += atan2(sin(diff), cos(diff)) * min(1, dt * (i ? 4 : 8))
    }
    p.x += (b.vx + b.kickX) * dt
    p.z += (b.vz + b.kickZ) * dt
    b.kickX *= Math.exp(-5 * dt)
    b.kickZ *= Math.exp(-5 * dt)
    for (let j = 0; j < i; j++) b.cooldown[j] -= dt
    confine(b, classic.lakeR)
  }

  function bump(a, b, j, nx, nz) {
    const closing = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz
    if (a.cooldown[j] > 0 || closing < 0.35) return
    a.cooldown[j] = 0.85
    const force = min(7, 3 + closing * 0.65)
    a.kickX = nx * force
    a.kickZ = nz * force
    b.kickX = -nx * force * (j ? 1 : 0.72)
    b.kickZ = -nz * force * (j ? 1 : 0.72)
    a.rock = b.rock = 0.55
    a.retreat = b.retreat = 2.4
    // Steer across the contact normal so a pair at the rim can slide apart.
    a.vx = -nz * 2.5
    a.vz = nx * 2.5
    if (j) {
      b.vx = -a.vx
      b.vz = -a.vz
    }
    splash.set(b.p.x + nx * b.radius, b.p.y, b.p.z + nz * b.radius)
    lake.localToWorld(splash)
    effects?.spawnSparks(splash, [0xffffff, 0x86f7ff, 0x47cbff], 9,
      { speed: 2.8, up: 4.6, grav: 14, life: 0.55 })
  }

  function step(dt, age, dir) {
    boats.forEach((b, i) => steer(b, i, dt, age, dir))
    // Resolve chains against the shore without repeating the impact impulse.
    for (let pass = 0; pass < 12; pass++) {
      let overlap = 0
      for (let i = 1; i < boats.length; i++) {
        const a = boats[i]
        for (let j = 0; j < i; j++) {
          const b = boats[j]
          const dx = a.p.x - b.p.x, dz = a.p.z - b.p.z
          const d = hypot(dx, dz), depth = a.radius + b.radius + 0.025 - d
          if (depth <= 0) continue
          overlap = max(overlap, depth)
          const nx = d ? dx / d : 1, nz = d ? dz / d : 0
          const shift = j ? 0.5 : 0.65
          a.p.x += nx * depth * shift
          a.p.z += nz * depth * shift
          b.p.x -= nx * depth * (1 - shift)
          b.p.z -= nz * depth * (1 - shift)
          confine(a, classic.lakeR)
          confine(b, classic.lakeR)
          if (!pass) bump(a, b, j, nx, nz)
        }
      }
      if (overlap < 0.001) break
    }
    for (const { actor, node, rock } of boats) {
      const tilt = rock * 0.28 * sin((0.55 - rock) * 18)
      node.rotation.z = tilt
      const root = actor.root
      node.localToWorld(root.position.set(-0.28, 0.53, 0))
      root.rotation.set(-tilt, node.rotation.y + PI / 2, 0, 'YXZ')
    }
  }

  function stop() {
    for (const { actor, node } of boats) {
      actor.root.rotation.order = 'XYZ'
      if (node !== classic.boat) node.removeFromParent()
    }
    classic.boat.rotation.z = 0
    classic.lakeFountain.visible = true
    classic.setBoatManual(false)
    classic.lotusLamps.forEach(ll => { ll.node.visible = false; ll.collected = false })
  }
  return { step, stop }
}
