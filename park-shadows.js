import { Vector3 } from 'three'

// A caster outside the view can still shadow a visible surface. Sweep its
// bounding sphere along the sunlight and only reject if no distance along
// that ray satisfies all six camera half-spaces simultaneously.
export function limitParkShadows(sun, view) {
  const lightVolume = sun.shadow.getFrustum()
  const original = lightVolume.intersectsSphere.bind(lightVolume)
  const slopes = new Float64Array(6)
  const direction = new Vector3()
  let padding = 0
  let ready = false

  // Only this light's frustum is extended. Three still applies its normal
  // light-space test and supplies the already transformed world sphere.
  lightVolume.intersectsSphere = sphere => {
    if (!original(sphere)) return false
    if (!ready) return true
    let enter = 0, leave = Infinity
    const radius = sphere.radius + padding
    for (let i = 0; i < 6; i++) {
      const distance = view.planes[i].distanceToPoint(sphere.center) + radius
      const slope = slopes[i]
      if (slope < 0) leave = Math.min(leave, -distance / slope)
      else if (distance < 0) {
        if (slope === 0) return false
        enter = Math.max(enter, -distance / slope)
      }
      if (enter > leave) return false
    }
    return true
  }

  return function update() {
    // Sun and target are direct children of the park scene.
    direction.subVectors(sun.target.position, sun.position).normalize()
    for (let i = 0; i < 6; i++) slopes[i] = view.planes[i].normal.dot(direction)
    const { camera, mapSize, normalBias, bias } = sun.shadow
    // Cover PCFSoft's sample footprint, depth/normal biases and rounding.
    padding = 4 * (camera.right - camera.left) / mapSize.x +
      Math.abs(normalBias) + Math.abs(bias) * (camera.far - camera.near)
    ready = true
  }
}
