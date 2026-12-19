import { SplineCurve, Vector2 } from 'three'

// Coordinates in metres around the shell centre. Sample by arc length so
// tight curves get the same spark density as long straight edges.
const cream = 0xffedbf, gold = 0xffcd35, amber = 0xff993e, rose = 0xff497d
const ice = 0x90faff, blue = 0x429aff, leaf = 0x39ee83, lime = 0xcfff69
const sides = [-1, 1]

function portrait(name) {
  const sparks = []
  function dot(x, y, color, size = 2.5) {
    sparks.push({ x, y, color, size })
  }
  function stroke(color, coords, size = 2.5) {
    const curve = new SplineCurve(coords.map(([x, y]) => new Vector2(x, y)))
    const count = Math.ceil(curve.getLength() / 0.72)
    for (let i = 0; i < count; i++) {
      const p = curve.getPointAt(i / count)
      dot(p.x, p.y, color, size)
    }
  }
  function oval(color, x, y, w, h, size) {
    const count = Math.ceil(Math.PI * (w + h) / 0.72)
    for (let i = 0; i < count; i++) {
      const a = i * 2 * Math.PI / count
      dot(x + w * Math.cos(a), y + h * Math.sin(a), color, size)
    }
  }
  function eyes(dx, y, happy = false) {
    for (const s of sides) {
      const x = dx * s
      if (happy) stroke(ice, [[x - 1.6, y - 0.4], [x, y + 0.8], [x + 1.6, y - 0.4]], 2.9)
      else oval(ice, x, y, 0.55, 0.94, 3)
      stroke(rose, [[x + s, y - 2.6], [x + 3 * s, y - 2.6]], 3.5)
    }
  }

  if (name === '菜花') {
    stroke(leaf, [[-8, 1], [-13, 2], [-15, 6], [-13, 10], [-10, 10], [-8, 14], [-5, 15],
      [-3, 14], [0, 17], [4, 16], [6, 13], [10, 13], [12, 9], [15, 7], [14, 3], [8, 1]])
    stroke(leaf, [[-9, 6], [-6, 8], [-3, 7], [0, 10], [4, 8], [7, 9], [10, 6]])
    stroke(lime, [[-9, 2], [-6, 3], [-3, 2], [0, 4], [4, 2], [7, 3], [9, 2],
      [10, -5], [8, -12], [0, -14], [-8, -12], [-10, -5], [-9, 2]])
    eyes(4.4, -4)
    for (const s of sides) stroke(gold, [[3 * s, -1], [4.5 * s, -0.4], [6 * s, -1]], 2)
    stroke(gold, [[0, -4], [0, -6], [-1, -6]], 2)
    stroke(rose, [[-3, -8], [0, -10], [3, -8]])
  } else if (name === '胡萝卜') {
    stroke(amber, [[-11, -8], [-9, 1], [-4, 12], [1, 16], [5, 15], [7, 8], [11, -5],
      [10, -11], [0, -13], [-9, -12], [-11, -8]], 3)
    for (const [x, y] of [[2, 11], [-2, 7], [4, 3], [-6, 1]]) stroke(gold, [[x - 1.7, y], [x + 1.7, y + 0.4]])
    eyes(5, -4)
    stroke(rose, [[-3, -7], [0, -9], [3, -7]])
    stroke(leaf, [[-10, -13], [-8, -16], [0, -17], [9, -16], [10, -13]])
    for (const x of [-6, -3, 0, 3, 6]) stroke(lime, [[x, -14], [x, -16]], 2)
  } else {
    // Rounded teddy cheeks or long puppy ears. Leave room above the
    // forehead for the family's ear clips and hats from home-actors.
    const pup = name === '小笨笨', baby = name === '宝宝熊', chef = name === '熊哥哥'
    const bubu = name === '布布'
    const fur = pup ? cream : chef ? 0xff7438 : baby ? gold : amber
    const width = baby ? 11 : chef ? 14 : 13
    dot(0, -12, fur)
    for (const s of sides) {
      const half = (color, points, size) => stroke(color, points.map(([x, y]) => [s * x, y]), size)
      half(fur, [[9, 6], [width, 0], [width-1, -7], [7, -11], [0, -12]])
      if (pup) {
        half(gold, [[9, 6], [12, 5], [17, 1], [17, -7], [14, -8], [12, -6]], 3)
      } else {
        half(fur, [[width-1, 3], [width + 1, 8], [width-2, 12], [width-6, 12], [baby ? 6 : width-8, 8]])
        if (name !== '萌萌' || s > 0) half(rose, [[width-2, 6], [width-2, 9], [width-5, 9]], 2.3)
      }
      if (chef || baby) half(fur, [[6, 8], [9, 6]])
      else half(fur, [[0, 10], [5, 9], [9, 6]])
    }
    eyes(bubu ? 4.3 : baby ? 4.8 : 6, 1.8, baby || pup)
    oval(cream, 0, -5, bubu ? 7 : 5.8, 4.6, 2)
    oval(rose, 0, -3.2, 1.45, 0.74, 2.8)
    stroke(gold, [[0, -4], [0, -6.6]], 2)
    if (bubu) stroke(gold, [[-4, -5], [0, -7], [4, -5]])
    else for (const s of sides) stroke(gold, [[0, -6], [s * 1.7, -7], [s * 3.3, -6]], 2.3)

    if (chef) {
      stroke(cream, [[-6, 8], [-6, 11], [-8, 14], [-6, 17], [-3, 17], [0, 19],
        [3, 17], [6, 17], [8, 14], [6, 11], [6, 8]])
      stroke(rose, [[-6, 8], [0, 7.5], [6, 8]], 3)
    } else if (baby) {
      stroke(blue, [[-6, 8], [-6, 12], [-8, 17], [0, 15], [6, 8]], 3.3)
      stroke(cream, [[-6, 8], [0, 7], [6, 8]], 3)
      oval(gold, -9, 18, 1.5, 1.5, 3)
    } else if (pup) {
      for (let j = -2; j <= 2; j++) stroke(rose, [[13, 4], [13 + j * 1.7, 10-Math.abs(j)*0.75]], 2)
      stroke(rose, [[9.6, 8.5], [13, 10], [16.4, 8.5]], 2)
      dot(13, 4, cream, 4)
      stroke(gold, [[-9, -10], [0, -15], [9, -10]], 3)
    } else if (bubu) {
      stroke(rose, [[16, 2], [13, 5], [14, 7], [16, 6], [18, 7], [19, 5], [16, 2]], 3)
      for (const s of sides) stroke(rose, [[0, -14], [6 * s, -12], [6 * s, -17], [0, -14], [3 * s, -18]], 3)
    } else {
      const star = Array.from({ length: 11 }, (_, i) => {
        const r = i % 2 ? 1.2 : 2.85, a = i * Math.PI / 5
        return [-10 + r*Math.sin(a), 8.9 + r*Math.cos(a)]
      })
      for (let i = 0; i < 10; i++) stroke(gold, star.slice(i, i + 2), 2)
      for (const s of sides) stroke(blue, [[10 * s, -10], [11 * s, -14], [5 * s, -16], [0, -13]], 3.4)
    }
  }
  return sparks
}

export const portraits = ['萌萌', '菜花', '小笨笨', '宝宝熊', '胡萝卜', '熊哥哥', '布布'].map(portrait)
