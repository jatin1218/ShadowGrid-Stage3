import { xy, key } from '../grid.js'
// Trace from cell centre to centre. A ray touching an opaque corner stops.
export function visible(grid, g, p) {
  if (grid[p]) return false
  let [x, y] = xy(g.p),
    [u, v] = xy(p),
    a = u - x,
    b = v - y
  const forward = [a, b, -a, -b][g.d]
  if (forward < Math.max(Math.abs(a), Math.abs(b)) || a * a + b * b > 36)
    return false
  let sx = Math.sign(a),
    sy = Math.sign(b),
    ix = 0,
    iy = 0
  while (x !== u || y !== v) {
    const compare = (2 * ix + 1) * Math.abs(b) - (2 * iy + 1) * Math.abs(a)
    if (compare === 0 && (grid[key(x + sx, y)] || grid[key(x, y + sy)]))
      return false
    if (compare <= 0) {
      x += sx
      ix++
    }
    if (compare >= 0) {
      y += sy
      iy++
    }
    if (grid[key(x, y)]) return false
  }
  return true
}
import { W } from '../grid.js'
const cones = new WeakMap()
export function field(grid, g) {
  let cache = cones.get(grid)
  if (!cache) {
    cache = new Map()
    cones.set(grid, cache)
  }
  const code = 4 * g.p + g.d
  if (cache.has(code)) return cache.get(code)
  const [cx, cy] = xy(g.p),
    cells = []
  for (
    let y = Math.max(0, cy - 6);
    y <= Math.min(grid.length / W - 1, cy + 6);
    y++
  )
    for (let x = Math.max(0, cx - 6); x <= Math.min(W - 1, cx + 6); x++) {
      const i = key(x, y)
      if (visible(grid, g, i)) cells.push(i)
    }
  cache.set(code, cells)
  return cells
}
