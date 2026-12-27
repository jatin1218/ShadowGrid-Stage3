import { controller } from '../js/ai/stateMachine.js'
import { createRound, startStep, finishStep } from '../js/game.js'
import { terrainMessage, observe } from '../js/sensors.js'
import { validate } from '../js/maps.js'
import { hear } from '../js/ai/hearing.js'
import { distances } from '../js/ai/pathfinding.js'
import { updateBelief } from '../js/ai/heatmap.js'
import { traces, inputAt } from '../js/replays.js'
import { score } from '../js/statistics.js'
import { key } from '../js/grid.js'
import { play } from './routes.js'

export function extended(test, maps, routes) {
  for (const m of maps) {
    test(
      m.name +
        ' · dimensions, border, four distinct guards, safe start and exit',
      () => validate(m) > 0,
    )
    test(m.name + ' · quiet escape with both AI modes', () => {
      const { seed, trace } = routes[m.id]
      return [0, 1].every((mode) => {
        const r = play(m, mode, seed, trace)
        return (
          r.tick === trace.length &&
          r.outcome === 'Escaped' &&
          !r.alerts &&
          !r.detections
        )
      })
    })
  }
  const m = maps[0]
  test('Only terrain and sensor fields cross the worker boundary', () => {
    const r = createRound(m, 0)
    return (
      Object.keys(terrainMessage(m, 0)).sort().join() ===
        'grid,homes,mode,seed,width' &&
      Object.keys(startStep(r)).sort().join() === 'empty,heard,poses,seen,tick'
    )
  })
  test('After a real sighting, two hidden positions produce identical search decisions', () => {
    const a = controller(terrainMessage(m, 0)),
      b = controller(terrainMessage(m, 0))
    const r = createRound(m, 0)
    for (let i = 0; i < 19; i++) {
      const o = startStep(r, inputAt(traces.sprint, i))
      const left = a(o),
        right = b(o)
      if (JSON.stringify(left) !== JSON.stringify(right)) return false
      finishStep(r, left)
    }
    if (!r.spotted) return false
    for (let t = 20; t <= 35; t++) {
      const u = observe(m.grid, r.guards, m.start, t, []),
        v = observe(m.grid, r.guards, m.start + 1, t, [])
      if (u.seen.length || JSON.stringify(u) !== JSON.stringify(v)) return false
      const left = a(u),
        right = b(v)
      if (
        JSON.stringify(left) !== JSON.stringify(right) ||
        !left.guards.some((g) => g.state === 'Search')
      )
        return false
      r.guards = left.guards
    }
    return true
  })
  test('Mass cannot cross a wall faster than a legal floor path', () => {
    const src = key(4, 13),
      d = distances(m.grid, src)
    let w = m.grid.map((v, i) => Number(i === src))
    for (let t = 1; t <= 10; t++) {
      w = updateBelief(m.grid, w, { seen: [], empty: [], heard: [] })
      if (
        w.some((n, i) => n && d[i] > t) ||
        Math.abs(w.reduce((a, b) => a + b) - 1) > 1e-8
      )
        return false
    }
    return true
  })
  test('A barrier blocks a short sound and strength drops with path distance', () => {
    const poses = [
      { p: key(3, 13), id: 0 },
      { p: key(6, 13), id: 1 },
    ]
    const e = { cell: key(4, 13), radius: 2 }
    const a = hear(m.grid, poses, e)[0],
      b = hear(m.grid, poses, { ...e, radius: 7 })[0]
    return a.listeners.join() === '0' && b.strength[0] > b.strength[1]
  })
  test('A single impact gives Suspicious, Investigate and eventual patrol recovery', () => {
    const decide = controller(terrainMessage(m, 0))
    let poses = createRound(m, 0).guards
    const states = new Set()
    for (let tick = 1; tick <= 200; tick++) {
      const heard =
        tick === 1
          ? [{ id: 1, cell: key(10, 4), type: 'stone impact', listeners: [0] }]
          : []
      const out = decide({ tick, poses, seen: [], empty: [], heard })
      poses = out.guards
      states.add(poses[0].state)
      if (tick > 80 && (out.confidence || out.weights.some(Boolean)))
        return false
    }
    return ['Suspicious', 'Investigate', 'Return', 'Patrol'].every((s) =>
      states.has(s),
    )
  })
  test('Search replay has four distinct assignments and a prediction miss', () => {
    const r = createRound(m, 0),
      d = controller(terrainMessage(m, 0))
    for (let i = 0; i < 28; i++)
      finishStep(r, d(startStep(r, inputAt(traces.sprint, i))))
    return (
      !r.spotted &&
      r.weights.indexOf(Math.max(...r.weights)) !== r.player &&
      r.guards.every((g) => g.target != null) &&
      new Set(r.guards.map((g) => g.target)).size === 4
    )
  })
  test('Simple AI has no heatmap on the shared trace', () => {
    const r = createRound(m, 1),
      d = controller(terrainMessage(m, 1))
    for (let i = 0; i < 15; i++)
      finishStep(r, d(startStep(r, inputAt(traces.sprint, i))))
    return r.detections > 0 && !r.weights.some(Boolean)
  })
  test('Scoring deductions and lower bound', () =>
    score({ outcome: 'Caught', detections: 3, runTicks: 20 }).score === 32 &&
    score({ outcome: 'Caught', detections: 9, runTicks: 0 }).score === 0)
}
