import { controller } from '../js/ai/stateMachine.js'
import { createRound, startStep, finishStep } from '../js/game.js'
import { terrainMessage } from '../js/sensors.js'
import { field } from '../js/ai/vision.js'
import { neighbors, step } from '../js/grid.js'
// Offline test fixture generator. Replay each path with real sensors in play().
export function plan(m, seed, realistic=false,tactical=false) {
  const d = controller(terrainMessage(m, 0, seed,realistic,tactical))
  const world=createRound(m,0,realistic,tactical)
  let poses = createRound(m, 0).guards,
    paths = new Map([[m.start, '']])
  for (let tick = 1; tick <= (realistic?420:240); tick++) {
    const blocked = new Set(poses.flatMap((g) => field(world.optical||m.grid, g)))
    const loud = new Set(poses.flatMap((g) => neighbors(m.grid, g.p)))
    const next = d({
      tick,
      poses,
      seen: [],
      empty: [...blocked],
      heard: [],
    }).guards
    const moves = new Map()
    for (const [p, t] of paths) {
      for (const k of (tick-1)%(realistic?3:2)===0 ? [0, 3, 4, 1, 2] : [4]) {
        const n = k === 4 ? p : step(p, k)
        if (
          m.grid[n] ||
          blocked.has(n) ||
          moves.has(n) ||
          next.some((g) => g.p === n) ||
          (k !== 4 && loud.has(n))
        )
          continue
        const trace = t + 'RDLU-'[k]
        if (n === m.goal) return trace
        moves.set(n, trace)
      }
    }
    paths = moves
    poses = next
  }
}
export function play(m, mode, seed, trace, realistic=false,tactical=false) {
  const r = createRound(m, mode, realistic,tactical),
    decide = controller(terrainMessage(m, mode, seed, realistic,tactical))
  for (const ch of trace) {
    const o = startStep(r, {
      crouch:realistic,
      direction: ch === '-' ? undefined : 'RDLU'.indexOf(ch),
    })
    if (o) finishStep(r, decide(o))
    if (r.outcome) break
  }
  return r
}
