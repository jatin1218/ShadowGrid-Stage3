import { distances } from './pathfinding.js'
import { neighbors, step } from '../grid.js'

// All timing is in simulation ticks. Both game modes share these profiles.
export const profiles = [
  { name: 'Scout', stride: 3, range: 8, scan: 0.22, turns: 1 },
  { name: 'Sentry', stride: 5, range: 4, scan: 0.72, turns: 2 },
  { name: 'Rover', stride: 4, range: 10, scan: 0.28, turns: 1 },
  { name: 'Tracker', stride: 4, range: 5, scan: 0.48, turns: 2 },
]

// Separate random streams keep one guard's turns from advancing anyone else's clock.
export function generator(seed, id) {
  let s = (seed ^ Math.imul(id + 1, 0x9e3779b9)) >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), s | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Use walking distance, so walls and bottlenecks influence zone boundaries.
export function sectors(grid, homes) {
  const paths = homes.map((home) => distances(grid, home))
  return grid.map((wall, p) => {
    if (wall) return -1
    let best = 0
    for (let id = 1; id < paths.length; id++)
      if (paths[id][p] < paths[best][p]) best = id
    return best
  })
}

export function patrolMemory(id, seed) {
  const random = generator(seed, id)
  return {
    random,
    profile: profiles[id],
    next: 1 + id,
    turns: 0,
    blocked: 0,
    scanning: false,
    steps: 0,
  }
}

// Sample a small set of good destinations. Repeated visits fall behind older cells.
export function waypoint(grid, zones, visited, g, m, tick, reserved) {
  const d = distances(grid, g.p),
    choices = []
  for (let p = 0; p < grid.length; p++) {
    if (
      zones[p] !== g.id ||
      !Number.isFinite(d[p]) ||
      d[p] < 2 ||
      reserved.has(p)
    )
      continue
    const age = visited[p] < 0 ? 200 : Math.min(170, tick - visited[p])
    const freshness = age / 30
    const rangeCost = Math.abs(d[p] - m.profile.range) * 0.52
    const junction = neighbors(grid, p).length >= 3
    const preference =
      g.id === 1 && junction ? 2 : g.id === 3 && !junction ? 1 : 0
    choices.push({
      p,
      score: freshness - rangeCost + preference + m.random() * 3,
    })
  }
  choices.sort((a, b) => b.score - a.score)
  return (
    choices[Math.floor(m.random() * Math.min(5, choices.length))]?.p ?? null
  )
}

export function lookAround(grid, g, m) {
  const open = [0, 1, 2, 3].filter((d) => d !== g.d && !grid[step(g.p, d)])
  return {
    p: g.p,
    d: open.length ? open[Math.floor(m.random() * open.length)] : (g.d + 2) % 4,
  }
}
