import { distances } from './pathfinding.js'
import { neighbors, step } from '../grid.js'
import { patrolMemory, waypoint, lookAround } from './patrol.js'

export function memory(id, seed) {
  return {
    state: 'Patrol',
    since: 0,
    lastSeen: null,
    lastSound: null,
    target: null,
    ...patrolMemory(id, seed),
  }
}
export function change(m, state, tick) {
  if (m.state === state) return
  m.state = state
  m.since = tick
  m.turns = 0
  m.scanning = false
  m.blocked = 0
  m.target = null
  if (state === 'Chase') m.next = Math.min(m.next, tick + 1)
}

export function patrol(grid, zones, visited, g, m, tick, reserved, home) {
  if (m.state === 'Return') {
    // Regain the home sector before picking another patrol destination.
    if (zones[g.p] !== g.id || tick === m.since) {
      m.target = home
      return
    }
    change(m, 'Patrol', tick)
  }
  if (m.target === g.p || m.steps >= m.profile.range + 5 || m.blocked >= 2) {
    m.turns = m.random() < m.profile.scan ? m.profile.turns : 0
    m.target = null
  }
  if (m.target == null) {
    m.target = waypoint(grid, zones, visited, g, m, tick, reserved)
    m.blocked = 0
    m.steps = 0
  }
  reserved.add(m.target)
}

export function walk(grid, g, m, occupied, tick) {
  if (m.state === 'Suspicious') {
    if (tick !== m.since || m.target === g.p) return g
    const d = distances(grid, m.target)
    return {
      ...g,
      d: [0, 1, 2, 3].find((i) => d[step(g.p, i)] < d[g.p]) ?? g.d,
    }
  }
  if (tick < m.next) return g
  const patrolling = m.state === 'Patrol'
  const stride = patrolling ? m.profile.stride : 3
  m.next =
    tick +
    stride +
    Math.floor(m.random() * (patrolling ? 3 : 2)) -
    Number(patrolling)
  m.scanning = false
  if (patrolling && m.turns > 0) {
    m.turns--
    m.scanning = true
    return lookAround(grid, g, m)
  }
  if (m.target == null || m.target === g.p) return lookAround(grid, g, m)
  // Plan around occupied squares instead of waiting behind a teammate.
  let mask = grid, d = distances(grid,m.target)
  // A free descending edge is already a legal shortest step.
  if (!neighbors(grid,g.p).some(n=>!occupied.has(n) && d[n]<d[g.p])) {
    mask = grid.slice()
    for (const p of occupied) if (p !== m.target) mask[p] = 1
    d = distances(mask, m.target, false)
  }
  const forward = neighbors(mask, g.p).filter(
    (p) => !occupied.has(p) && d[p] < d[g.p],
  )
  let best
  if (forward.length) {
    const straight = step(g.p, g.d)
    best =
      forward.includes(straight) && m.random() < 0.55
        ? straight
        : forward[Math.floor(m.random() * forward.length)]
  } else {
    m.blocked++
    if (m.blocked >= 2) {
      const detours = neighbors(mask, g.p).filter((n) => !occupied.has(n))
      best = detours[Math.floor(m.random() * detours.length)]
    }
    if (best == null) return lookAround(grid, g, m)
  }
  m.blocked = 0
  m.steps++
  return { p: best, d: [0, 1, 2, 3].find((i) => step(g.p, i) === best) }
}
