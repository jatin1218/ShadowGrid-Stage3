import { levels } from './config.js'
import { setWidth, key } from './grid.js'
import { distances } from './ai/pathfinding.js'
import { visible } from './ai/vision.js'
export function validate(m) {
  const { width, height, start, goal, grid, guards } = m
  setWidth(width)
  const spots = [start, goal, ...guards.map(([x, y]) => key(x, y))]
  if (
    width * height !== grid.length ||
    guards.length !== 4 ||
    new Set(spots).size !== 6 ||
    spots.some((i) => grid[i] !== 0) ||
    grid.some(
      (v, i) =>
        !v &&
        (i < width ||
          i >= grid.length - width ||
          !(i % width) ||
          i % width === width - 1),
    )
  )
    throw Error(m.name + ' invalid layout')
  for (const [x, y, d] of guards)
    if (visible(grid, { p: key(x, y), d }, start))
      throw Error(m.name + ' exposed spawn')
  const a = distances(grid, start),
    b = distances(grid, goal)
  if (grid.some((v, i) => !v && !Number.isFinite(a[i] + b[i])))
    throw Error(m.name + ' disconnected floor')
  return a[goal]
}
export async function loadMaps() {
  const maps = await Promise.all(
    levels.map(async (id) =>
      (
        await fetch(new URL('../levels/' + id + '.json', import.meta.url))
      ).json(),
    ),
  )
  maps.forEach(validate)
  setWidth()
  return maps
}
