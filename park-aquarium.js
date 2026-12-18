import * as T from 'three'
import { group, box, disc, ball, paint } from './art.js'
import { AQUARIUM_PORTAL } from './park-layout.js'

const { sin, cos, PI } = Math
const tau = PI * 2

const EXTERIOR_WATER_FRAG = `
  varying vec3 vLocal;
  uniform float uTime;
  void main(){
    float h = clamp(vLocal.y / 21.0, 0.0, 1.0);
    vec3 deep = vec3(0.05, 0.25, 0.48);
    vec3 mid  = vec3(0.10, 0.56, 0.78);
    vec3 glow = vec3(0.36, 0.92, 1.00);
    vec3 col = mix(deep, mid, smoothstep(0.0, 0.55, h));
    col = mix(col, glow, smoothstep(0.55, 1.0, h) * 0.45);
    float ang = atan(vLocal.z, vLocal.x);
    float wave = sin(ang * 12.0 + uTime * 1.1 + h * 8.0) * 0.5 + 0.5;
    col += glow * wave * smoothstep(0.25, 0.95, h) * 0.16;
    gl_FragColor = vec4(col, 0.92);
    #include <colorspace_fragment>
  }
`

/**
 * Exterior Oceanarium Crystal Wave Dome Landmark + Relocated Dolphin Fountain (43.0, 4.5)
 * + Luminous Walk-Up & Clickable Entrance Portal (45.8, 16.0) transitioning seamlessly to ./aquarium.html.
 */
export function buildOceanarium(world, registerNeon) {
  const root = group(world)
  const cx = AQUARIUM_PORTAL.domeCenterX // 67
  const cz = AQUARIUM_PORTAL.domeCenterZ // 16

  // ===== 1. Raised Coastal Plaza Deck under the Oceanarium Complex =====
  const baseDeck = disc(root, 0xd8f3ff, cx, 0.07, cz, 22.8, 0.14)
  baseDeck.castShadow = false

  // Welcome glowing sea-wave carpet leading straight West -> East to the entrance doors (unobstructed!)
  const carpetMat = new T.MeshStandardMaterial({
    color: 0x199ed6, emissive: 0x1278b8, emissiveIntensity: 0.42, roughness: 0.45
  })
  registerNeon(carpetMat, 0.3, 1.1)
  const carpet = new T.Mesh(new T.BoxGeometry(8.2, 0.032, 4.8), carpetMat)
  carpet.position.set(42.2, 0.02, cz)
  carpet.receiveShadow = true
  root.add(carpet)
  const trimStripMat = new T.MeshStandardMaterial({
    color: 0x8ef8ff, emissive: 0x3ce4ff, emissiveIntensity: 0.95, roughness: 0.2
  })
  registerNeon(trimStripMat, 0.7, 1.9)
  for (const s of [-1, 1]) {
    const strip = new T.Mesh(new T.BoxGeometry(8.2, 0.04, 0.16), trimStripMat)
    strip.position.set(42.2, 0.03, cz + s * 2.35)
    root.add(strip)
  }

  // ===== 2. Relocated Leaping Dolphin Courtyard Fountain at (43.0, 0, 4.5) =====
  // Moved north of the entrance axis so players walk straight into the Oceanarium with ZERO obstruction!
  const court = group(root, AQUARIUM_PORTAL.fountainX, 0, AQUARIUM_PORTAL.fountainZ)
  disc(court, 0xfff5dc, 0, 0.24, 0, 3.55, 0.48)
  disc(court, 0x2cc8eb, 0, 0.42, 0, 3.15, 0.22)
  const dolSculptMat = new T.MeshStandardMaterial({ color: 0x38b8f5, roughness: 0.22, metalness: 0.2 })
  const dolphinGroup = group(court, 0, 1.45, 0)
  dolphinGroup.userData.dynamic = true
  for (const s of [-1, 1]) {
    const dg = group(dolphinGroup, 0, 0.1, s * 0.68)
    dg.rotation.z = s * 0.45
    dg.rotation.y = s * 0.28
    ball(dg, dolSculptMat, 0, 0, 0, 1.12, 0.42, 0.36)
    ball(dg, dolSculptMat, 0.9, -0.1, 0, 0.44, 0.22, 0.22)
    ball(dg, dolSculptMat, -0.92, -0.22, 0, 0.46, 0.16, 0.54)
    ball(dg, 0xcff8ff, 0.05, 0.36, 0, 0.16, 0.32, 0.12).rotation.z = -0.35
  }

  // ===== 3. Grand Exterior Crystal Wave Dome Shell (R = 21.4) =====
  const domeCoreUniforms = { uTime: { value: 0 } }
  const domeCoreMat = new T.ShaderMaterial({
    vertexShader: `varying vec3 vLocal; void main(){ vLocal = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: EXTERIOR_WATER_FRAG,
    uniforms: domeCoreUniforms,
    transparent: true
  })
  const innerCore = new T.Mesh(
    new T.SphereGeometry(20.4, 36, 20, 0, tau, 0, PI * 0.47),
    domeCoreMat
  )
  innerCore.position.set(cx, 0.15, cz)
  innerCore.userData.dynamic = true
  root.add(innerCore)

  const domeGlassMat = new T.MeshStandardMaterial({
    color: 0x62dcff,
    emissive: 0x1678b8,
    emissiveIntensity: 0.46,
    transparent: true,
    opacity: 0.34,
    roughness: 0.1,
    metalness: 0.2,
    depthWrite: false
  })
  registerNeon(domeGlassMat, 0.35, 1.4)
  const outerDome = new T.Mesh(
    new T.SphereGeometry(21.45, 36, 20, 0, tau, 0, PI * 0.475),
    domeGlassMat
  )
  outerDome.position.set(cx, 0.2, cz)
  outerDome.renderOrder = 4
  outerDome.userData.dynamic = true
  outerDome.userData.aquariumPortal = true
  root.add(outerDome)

  // Sweeping luminous white/aqua architectural wave ribs hugging the dome
  const ribMat = new T.MeshStandardMaterial({
    color: 0xf4fcff, emissive: 0x42d8ff, emissiveIntensity: 0.5, roughness: 0.22
  })
  registerNeon(ribMat, 0.4, 1.8)
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    const rib = new T.Mesh(new T.TorusGeometry(21.58, 0.32, 8, 36, PI * 0.94), ribMat)
    rib.position.set(cx, 0.2, cz)
    rib.rotation.y = a
    rib.rotation.z = 0.09
    root.add(rib)
  }
  // Glowing crown ring & crystal pearl finial at top of dome
  const crownRing = new T.Mesh(new T.TorusGeometry(7.2, 0.38, 10, 36), ribMat)
  crownRing.rotation.x = PI / 2
  crownRing.position.set(cx, 19.9, cz)
  root.add(crownRing)
  const pearlMat = new T.MeshStandardMaterial({
    color: 0xdcfaff, emissive: 0x4ce8ff, emissiveIntensity: 1.0, roughness: 0.15
  })
  registerNeon(pearlMat, 0.7, 2.2)
  const topPearl = new T.Mesh(new T.SphereGeometry(1.45, 16, 12), pearlMat)
  topPearl.position.set(cx, 21.6, cz)
  topPearl.userData.dynamic = true
  root.add(topPearl)

  // Decorative exterior swimming silhouette ring circling inside the glowing glass dome!
  const silhouetteRing = group(root, cx, 7.6, cz)
  silhouetteRing.userData.dynamic = true
  const silMat = new T.MeshBasicMaterial({ color: 0xbef9ff, transparent: true, opacity: 0.48 })
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10
    const fish = new T.Mesh(new T.SphereGeometry(0.45, 8, 6), silMat)
    fish.scale.set(0.55, 0.7, 1.9)
    fish.position.set(cos(a) * 18.8, sin(i * 1.7) * 2.4, sin(a) * 18.8)
    fish.rotation.y = -a
    silhouetteRing.add(fish)
  }

  // ===== 4. Grand Clickable & Walk-Up Entrance Portal at (45.8, 0, 16.0) facing West (-X) =====
  const portal = group(root, AQUARIUM_PORTAL.x, 0, AQUARIUM_PORTAL.z)
  portal.rotation.y = -PI / 2
  portal.userData.dynamic = true
  portal.userData.aquariumPortal = true

  const portalArchMat = new T.MeshStandardMaterial({
    color: 0x16a8d8, emissive: 0x22c8ff, emissiveIntensity: 0.65, roughness: 0.22
  })
  registerNeon(portalArchMat, 0.48, 1.9)
  const waveArch = new T.Mesh(new T.TorusGeometry(4.5, 0.58, 10, 32, PI), portalArchMat)
  waveArch.position.y = 2.1
  portal.add(waveArch)

  // Glowing portal doorway glass vestibule (inviting glowing aqua-blue interior glimpse!)
  const doorGlowMat = new T.MeshStandardMaterial({
    color: 0x58ecff,
    emissive: 0x1ac8ff,
    emissiveIntensity: 0.95,
    transparent: true,
    opacity: 0.58,
    roughness: 0.1
  })
  registerNeon(doorGlowMat, 0.85, 2.2)
  const doorPanel = new T.Mesh(new T.BoxGeometry(6.6, 5.2, 0.35), doorGlowMat)
  doorPanel.position.set(0, 2.65, -0.45)
  portal.add(doorPanel)

  // Double sliding glass doors frame
  for (const s of [-1, 1]) {
    box(portal, 0xeefaff, s * 4.5, 2.0, 0, 1.25, 4.0, 1.5, 0.16)
    ball(portal, 0x62f2ff, s * 4.5, 4.3, 0, 0.52)
    // Door jamb posts
    box(portal, 0xdff8ff, s * 3.35, 2.5, 0.15, 0.24, 5.0, 0.36, 0.04)
  }

  // Prominent Neon Entrance Signboard
  const aquaSignTex = paint(c => {
    const gr = c.createLinearGradient(0, 0, 512, 256)
    gr.addColorStop(0, '#072754'); gr.addColorStop(1, '#0e78a8')
    c.fillStyle = gr; c.fillRect(0, 0, 512, 256)
    c.strokeStyle = '#74f8ff'; c.lineWidth = 14; c.strokeRect(12, 12, 488, 232)
    c.fillStyle = '#ffffff'; c.font = 'bold 56px "Microsoft YaHei", sans-serif'
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText('🐋 进入蔚蓝奇幻海洋馆', 256, 94)
    c.fillStyle = '#8ef8ff'; c.font = 'bold 34px "Microsoft YaHei", sans-serif'
    c.fillText('点击大门 / 靠近按 E · 探索深海展厅', 256, 178)
  })
  const signMesh = new T.Mesh(
    new T.BoxGeometry(7.2, 2.15, 0.32),
    new T.MeshStandardMaterial({ map: aquaSignTex, emissive: 0x16527c, emissiveIntensity: 0.55, roughness: 0.28 })
  )
  signMesh.position.set(0, 7.5, 0.25)
  portal.add(signMesh)

  // Floating glowing beacon gem right above doorway inviting interaction
  const beaconMat = new T.MeshStandardMaterial({
    color: 0x8efaff, emissive: 0x2de0ff, emissiveIntensity: 1.4, roughness: 0.15
  })
  const beacon = new T.Mesh(new T.OctahedronGeometry(0.45, 0), beaconMat)
  beacon.position.set(0, 5.4, 0.85)
  portal.add(beacon)

  const portalPos = new T.Vector3(AQUARIUM_PORTAL.x, 0.2, AQUARIUM_PORTAL.z)
  const portalHitTargets = [portal, outerDome]

  function update(dt, time) {
    domeCoreUniforms.uTime.value = time
    silhouetteRing.rotation.y = time * 0.28
    dolphinGroup.rotation.y = sin(time * 0.65) * 0.25
    dolphinGroup.position.y = 1.45 + sin(time * 2.2) * 0.1
    topPearl.position.y = 21.6 + sin(time * 2.0) * 0.18
    beacon.rotation.y = time * 2.4
    beacon.position.y = 5.4 + sin(time * 3.1) * 0.22
    return { portalPos }
  }

  return {
    root,
    portal,
    portalPos,
    portalHitTargets,
    update
  }
}
