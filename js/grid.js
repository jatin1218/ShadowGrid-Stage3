export let W = 23
export function setWidth(w = 23) {
  W = w
}
export const key = (x, y) => y * W + x,
  xy = (i) => [i % W, Math.floor(i / W)]
export const step = (p, d) => p + [1, W, -1, -W][d]
// Layout changes use a new array, so old lookup tables expire with the map.
const links = new WeakMap()
export function neighbors(grid,p) {
  let rows=links.get(grid)
  if(!rows) links.set(grid,rows=[])
  return rows[p] ??= [p+1,p+W,p-1,p-W].filter(n=>grid[n]===0)
}
