import { BoxGeometry, BufferAttribute } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// RoundedBoxGeometry expands the underlying BoxGeometry before rounding.
// Restore that exact topology, keeping the separate normals and UVs per face.
const grid = new BoxGeometry(1, 1, 1, 5, 5, 5)
const source = new Uint16Array(grid.attributes.position.count)
for (let i = 0; i < grid.index.count; i++) source[grid.index.getX(i)] = i

export function roundedBox(w, h, d, radius) {
  const geometry = new RoundedBoxGeometry(w, h, d, 2, radius)
  for (const [key, attr] of Object.entries(geometry.attributes)) {
    const compact = new BufferAttribute(new Float32Array(source.length * attr.itemSize), attr.itemSize)
    for (let i = 0; i < source.length; i++) compact.copyAt(i, attr, source[i])
    geometry.setAttribute(key, compact)
  }
  geometry.setIndex(grid.index.clone())
  return geometry
}
