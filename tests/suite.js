import {tacticalTests} from './tactical.js'
import { fieldTests } from './field.js'
import { extended } from './extended.js'
import { testPatrol } from './patrol.js'
import { scenarios } from '../js/scenarios.js'
import { createRound, startStep, finishStep, check } from '../js/game.js'
import { applyInput } from '../js/player.js'
import { terrainMessage, observe } from '../js/sensors.js'
import { controller } from '../js/ai/stateMachine.js'
import { visible } from '../js/ai/vision.js'
import { hear } from '../js/ai/hearing.js'
import { updateBelief, assign } from '../js/ai/heatmap.js'
import { distances } from '../js/ai/pathfinding.js'
import { key, setWidth } from '../js/grid.js'
import { csv } from '../js/statistics.js'
import { traces, inputAt } from '../js/replays.js'

export function suite(maps, routes, quiet, tactical) {
  const m = maps[0],
    grid = m.grid,
    results = []
  const test = (name, fn) => {
    try {
      if (!fn()) throw Error('Condition false')
      results.push({ name, pass: true })
    } catch (e) {
      results.push({ name, pass: false, error: e.message })
    }
  }
  for (const [title, , , run] of scenarios) test(title, () => run(m)[0])
  for (const map of maps) {
    test(map.name + ' · every floor cell connects to spawn and exit', () => {
      setWidth(map.width)
      const a = distances(map.grid, map.start),
        b = distances(map.grid, map.goal)
      return (
        a[map.goal] > 0 &&
        map.grid.every((v, i) => v || Number.isFinite(a[i] + b[i])) &&
        map.guards.every(([x, y]) => !map.grid[key(x, y)])
      )
    })
  }
  test('Quiet step and wall collision', () => {
    const r = createRound(m, 0)
    const o = startStep(r, { direction: 2 })
    startStep(r)
    startStep(r, { direction: 2 })
    return r.player === m.start - 1 && !o.heard.length
  })
  test('Stone stops at wall and respects cooldown', () => {
    const r = createRound(m, 0)
    const e = applyInput(r, { throwStone: true })
    return (
      e[0].cell === key(4, 13) && !applyInput(r, { throwStone: true }).length
    )
  })
  test('Cone inclusive edge, rear and radius', () => {
    const clear = grid.map(() => 0),
      g = { p: key(7, 7), d: 0 }
    return (
      visible(clear, g, key(13, 7)) &&
      !visible(clear, g, key(14, 7)) &&
      visible(clear, g, key(10, 10)) &&
      !visible(clear, g, key(10, 11)) &&
      !visible(clear, g, key(6, 7))
    )
  })
  test('Hearing threshold along walkable paths', () => {
    const poses = [{ p: m.start, id: 0 }],
      cell = key(4, 13)
    return (
      hear(grid, poses, { cell, radius: 2 }).length === 1 &&
      !hear(grid, poses, { cell, radius: 1 }).length
    )
  })
  test('No duplicate radio events', () => {
    const f = controller(terrainMessage(m, 0)),
      r = createRound(m, 0)
    const obs = observe(grid, r.guards, r.player, 1, [
      { id: 7, type: 'footsteps', cell: key(5, 4), radius: 4 },
    ])
    return (
      f(obs).messages.length > 0 &&
      !f({ ...obs, tick: 2 }).messages.some((s) => s.includes('heard'))
    )
  })
  test('Probability mass, walls and cleared cells', () => {
    const w = updateBelief(
      grid,
      grid.map((_, i) => +(i === m.start)),
      { seen: [], empty: [m.start], heard: [] },
    )
    return (
      Math.abs(w.reduce((x, y) => x + y, 0) - 1) < 1e-9 &&
      !w[m.start] &&
      w.every((v, i) => !v || !grid[i])
    )
  })
  test('Four distinct high probability targets', () => {
    const a = assign(
      grid,
      createRound(m, 0).guards,
      grid.map((v, i) => (v ? 0 : i)),
    )
    return (
      new Set(a.values()).size === 4 && Math.min(...a.values()) === key(18, 14)
    )
  })
  test('Hidden paths give identical messages and moves for 12 ticks', () => {
    const conf = terrainMessage(m, 0),
      a = controller(conf),
      b = controller(conf)
    if ('start' in conf || 'goal' in conf) return false
    let guards = createRound(m, 0).guards
    for (let tick = 1; tick <= 12; tick++) {
      const o = observe(grid, guards, m.start, tick, []),
        other = observe(grid, guards, m.start + 1, tick, [])
      if (o.seen.length || JSON.stringify(o) !== JSON.stringify(other))
        return false
      const l = a(o),
        r = b(other)
      if (JSON.stringify(l) !== JSON.stringify(r)) return false
      guards = l.guards
    }
    return true
  })
  test('Pause freezes simulation and resume advances once', () => {
    const r = createRound(m, 0)
    r.paused = true
    startStep(r, { direction: 0 })
    if (r.tick || r.player !== m.start) return false
    r.paused = false
    startStep(r)
    return r.tick === 1
  })
  test('Fresh round clears clues, counters and positions', () => {
    const a = createRound(m, 0)
    startStep(a, { run: true, direction: 0 })
    a.weights[5] = 1
    const b = createRound(m, 0)
    return (
      !b.tick && !b.weights.some(Boolean) && b.player === m.start && !b.outcome
    )
  })
  test('CSV escaping and header order', () =>
    csv([{ a: 'x,y', b: '"' }]) === '"a","b"\r\n"x,y",""""')
  for (const [trace, expected] of [
    ['sprint', 'Escaped'],
    ['wait', 'Caught'],
  ]) {
    test('Full Warehouse input replay · ' + expected, () => {
      const r = createRound(m, 0),
        decide = controller(terrainMessage(m, 0))
      for (let i = 0; i < traces[trace].length && !r.outcome; i++) {
        const o = startStep(r, inputAt(traces[trace], i))
        if (o) finishStep(r, decide(o))
        if (new Set(r.guards.map((g) => g.p)).size !== 4) return false
      }
      return r.detections > 0 && r.outcome === expected
    })
  }
  test('Contact takes precedence at exit', () => {
    const r = createRound(m, 0)
    r.player = r.guards[0].p = r.goal
    return check(r) === 'Caught'
  })
  testPatrol(test, maps)
  extended(test, maps, routes)
  fieldTests(test,maps,quiet)
  tacticalTests(test,maps,tactical)
  return results
}
