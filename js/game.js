import { setWidth } from './grid.js'
import { key } from './grid.js'
import { applyInput } from './player.js'
import { observe } from './sensors.js'
import { STEP } from './config.js'
import { environment } from './environment.js'
import {layout} from './sitePhysics.js'
export function createRound(map, mode, realistic=false, tactical=false) {
  setWidth(map.width)
  return {
    mode, realistic, tiles: realistic ? environment(map) : null,
    tactical,speed:0,travel:0,
    ...(tactical ? layout(map) : {}),
    exposure:[0,0,0,0], dwell:map.guards.map(()=>new Map()),
    width: map.width,
    grid: map.grid,
    goal: map.goal,
    player: map.start,
    tick: 0,
    facing: 0,
    stones: 0,
    runTicks: 0,
    hiddenTicks: 0,
    escapes: 0,
    distance: 0,
    waves: [],
    confidence: 0,
    moveAt: 0,
    throwAt: 0,
    impact: -1,
    guards: map.guards.map(([x, y, d], id) => ({
      id,
      p: key(x, y),
      d,
      state: 'Patrol',
      suspicion: 0,
    })),
    weights: map.grid.map(() => 0),
    alerts: 0,
    detections: 0,
    spotted: false,
    log: [],
    outcome: null,
    paused: false,
  }
}
export function check(r) {
  const hit = r.guards.find((g) => g.p === r.player)
  if (hit) {
    r.outcome = 'Caught'
    r.catcher = hit.id + 1
  } else if (r.player === r.goal) r.outcome = 'Escaped'
  return r.outcome
}
export function startStep(r, input = {}) {
  if (r.paused || r.outcome) return
  r.tick++
  r.running = false
  const events = applyInput(r, input)
  r.waves = r.waves.filter((e) => r.tick - e.tick < 5).concat(events)
  if (check(r)) return
  const observation = observe(r.grid, r.guards, r.player, r.tick, events, r.realistic ? r : null)
  const spotted = observation.seen.length > 0
  if (spotted && !r.spotted) {
    r.detections++
    r.lastDetection =
      'G0' + (observation.seen[0].id + 1) + ' at ' + stamp(r.tick)
  }
  if (!spotted) r.hiddenTicks++
  if (!spotted && r.spotted) r.escapes++
  r.spotted = spotted
  return observation
}
export function finishStep(r, response) {
  r.escapeRoutes=response.escapeRoutes
  r.guards = response.guards
  r.weights = response.weights
  r.confidence = response.confidence
  r.lastSeen = response.lastSeen
  if (response.messages.length) {
    r.radioAt = r.tick
    r.sender = response.sender
  }
  for (const msg of response.messages) {
    r.log.push([stamp(r.tick), msg])
    r.alerts++
  }
  check(r)
}
export function stamp(tick) {
  const secs = Math.floor((tick * STEP) / 1000)
  return [Math.floor(secs / 60), secs % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
}
