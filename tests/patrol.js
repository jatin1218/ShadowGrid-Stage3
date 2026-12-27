import { controller } from '../js/ai/stateMachine.js'
import { sectors } from '../js/ai/patrol.js'
import { createRound } from '../js/game.js'
import { terrainMessage } from '../js/sensors.js'
import { assign } from '../js/ai/heatmap.js'
import { neighbors } from '../js/grid.js'

// No positive evidence. Track the guards in isolation from a player.
export function simulate(map, seed, mode = 0, length = 240) {
  const config = terrainMessage(map, mode, seed),
    decide = controller(config)
  let poses = createRound(map, mode).guards
  const zones = sectors(config.grid, config.homes)
  const cells = poses.map((g) => new Set([g.p])),
    changes = poses.map(() => new Set())
  const scans = poses.map(() => 0),
    moves = poses.map(() => 0)
  const trace = []
  let solo = 0
  for (let tick = 1; tick <= length; tick++) {
    const { guards } = decide({ tick, poses, empty: [], seen: [], heard: [] })
    let moving = 0
    if (new Set(guards.map((g) => g.p)).size !== 4) throw Error('Overlap')
    for (const g of guards) {
      const old = poses[g.id]
      if (map.grid[g.p] || zones[g.target] !== g.id)
        throw Error('Invalid patrol destination')
      if (old.p !== g.p) {
        if (!neighbors(map.grid, old.p).includes(g.p))
          throw Error('Illegal step')
        moving++
        moves[g.id]++
        cells[g.id].add(g.p)
        changes[g.id].add(g.d)
      }
      if (g.scanning && old.p === g.p && old.d !== g.d) scans[g.id]++
    }
    if (moving === 1) solo++
    trace.push(guards.map((g) => [g.p, g.d, g.target]))
    poses = guards
  }
  return {
    trace,
    solo,
    moves,
    scans,
    coverage: cells.map((s) => s.size),
    directions: changes.map((s) => s.size),
  }
}
export function testPatrol(test, maps) {
  for (const map of maps) {
    test(
      map.name + ' · 240 patrol ticks, staggered movement and sector coverage',
      () => {
        const a = simulate(map, 15)
        return (
          a.solo > 20 &&
          a.coverage.every((n) => n >= 10) &&
          a.directions.every((n) => n >= 3) &&
          a.scans.some((n) => n > 0)
        )
      },
    )
  }
  test('Both modes reproduce the same patrol for a shared seed', () => {
    const a = simulate(maps[0], 17, 0, 60),
      b = simulate(maps[0], 17, 1, 60)
    return JSON.stringify(a.trace) === JSON.stringify(b.trace)
  })
  test('Changing seed varies all four paths', () => {
    const a = simulate(maps[0], 23, 0, 60),
      b = simulate(maps[0], 48, 0, 60)
    return a.moves.every((_, i) =>
      a.trace.some((row, j) => row[i][0] !== b.trace[j][i][0]),
    )
  })
  test('Recently cleared cells regain search priority over time', () => {
    const m = maps[0],
      guards = [createRound(m, 0).guards[0]],
      scores = m.grid.map(() => 0),
      last = m.grid.map(() => -Infinity)
    scores[m.start] = 0.55
    scores[m.start + 1] = 0.45
    last[m.start] = 10
    const pick = (t) => assign(m.grid, guards, scores, last, t).get(0)
    return pick(11) === m.start + 1 && pick(35) === m.start
  })
}
