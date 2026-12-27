import { W } from '../grid.js'
const tables = new WeakMap()
export function distances(grid, start, cache = true) {
  let table = tables.get(grid)
  if (cache && !table) {
    table = new Map()
    tables.set(grid, table)
  }
  if (cache && table.has(start)) return table.get(start)
  const queue = new Int32Array(grid.length),
    dist = new Float64Array(grid.length).fill(Infinity)
  dist[start] = 0
  queue[0] = start
  let end = 1
  function add(n, depth) {
    if (grid[n] === 0 && dist[n] === Infinity) {
      dist[n] = depth
      queue[end++] = n
    }
  }
  for (let i = 0; i < end; i++) {
    const p = queue[i],
      depth = dist[p] + 1
    add(p + 1, depth)
    add(p + W, depth)
    add(p - 1, depth)
    add(p - W, depth)
  }
  if (cache) {
    if (table.size >= 64) table.delete(table.keys().next().value)
    table.set(start, dist)
  }
  return dist
}
